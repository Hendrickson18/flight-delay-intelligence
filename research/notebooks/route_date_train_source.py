# Databricks Spark MLlib — route and date arrival-delay classification
# Run this code in a Python notebook attached to an authorized Databricks cluster.
# It reads the existing Gold table, does NOT download the 21M-row source CSV.
# The estimated risk is for a route/calendar pattern, not a specific flight.

from datetime import date
import json
from pyspark.sql import functions as F
from pyspark.ml import Pipeline
from pyspark.ml.feature import StringIndexer, OneHotEncoder, VectorAssembler
from pyspark.ml.classification import LogisticRegression
from pyspark.ml.evaluation import BinaryClassificationEvaluator
from pyspark.ml.functions import vector_to_array

GOLD_TABLE = 'workspace.default.dic_phase3_gold_features'
# Change this to an existing Unity Catalog Volume or another writable Databricks path.
MODEL_ROOT = 'dbfs:/tmp/fdi_route_date_v1'
MODEL_VERSION = 'route-date-logreg-v1'
MIN_TRAIN_ROUTE_RECORDS = 50

source = spark.table(GOLD_TABLE)
required = {'YEAR','MONTH','DAY_OF_MONTH','DAY_OF_WEEK','IS_WEEKEND','ORIGIN','DEST','DISTANCE','label'}
missing = required - set(source.columns)
if missing:
    raise ValueError(f'Missing required Gold fields: {sorted(missing)}')

# Apply the same label definition as the existing Gold table: arrival delay >= 15 minutes.
# The Gold table already excludes cancellations and records with invalid labels.
df = (
    source.select('YEAR','MONTH','DAY_OF_MONTH','DAY_OF_WEEK','IS_WEEKEND',
                  'ORIGIN','DEST','DISTANCE',F.col('label').cast('double'))
    .filter(F.col('label').isin(0.0,1.0))
    .filter(F.col('YEAR').between(2023,2026))
    .filter(F.col('MONTH').between(1,12))
    .filter(F.col('DAY_OF_MONTH').between(1,31))
    .filter(F.col('DAY_OF_WEEK').between(1,7))
    .filter(F.col('DISTANCE').isNotNull() & (F.col('DISTANCE')>0))
    .filter(F.col('ORIGIN').isNotNull() & F.col('DEST').isNotNull())
    .withColumn('flight_date',F.to_date(F.concat_ws('-',
        F.col('YEAR').cast('string'),
        F.lpad(F.col('MONTH').cast('string'),2,'0'),
        F.lpad(F.col('DAY_OF_MONTH').cast('string'),2,'0'))))
    .filter(F.col('flight_date').isNotNull())
    .filter(F.col('ORIGIN') != F.col('DEST'))
    .withColumn('DISTANCE_1000',F.col('DISTANCE') / F.lit(1000.0))
    .withColumn('IS_WEEKEND',F.col('IS_WEEKEND').cast('double'))
    .withColumn('MONTH_CAT',F.col('MONTH').cast('string'))
    .withColumn('WEEKDAY_CAT',F.col('DAY_OF_WEEK').cast('string'))
    .select('flight_date','ORIGIN','DEST','DISTANCE','DISTANCE_1000',
            'MONTH_CAT','WEEKDAY_CAT','IS_WEEKEND','label')
)

# Strict chronological split prevents the training data from seeing future outcomes.
train = df.filter(F.col('flight_date') < F.lit('2026-01-01'))
validation = df.filter(F.col('flight_date').between('2026-01-01','2026-03-31'))
test = df.filter(F.col('flight_date').between('2026-04-01','2026-06-30'))
rows = [train.count(),validation.count(),test.count()]
print('Chronological train / validation / test counts:', rows)
if min(rows) == 0:
    raise ValueError('Empty chronological split — verify the Gold data date coverage')

categorical = ['ORIGIN','DEST','MONTH_CAT','WEEKDAY_CAT']
indexers = [StringIndexer(inputCol=c,outputCol=f'{c}_idx',handleInvalid='keep',stringOrderType='alphabetAsc') for c in categorical]
encoders = [OneHotEncoder(inputCol=f'{c}_idx',outputCol=f'{c}_vec',handleInvalid='keep') for c in categorical]
assembler = VectorAssembler(inputCols=[f'{c}_vec' for c in categorical] + ['DISTANCE_1000','IS_WEEKEND'],
                            outputCol='features',handleInvalid='skip')
classifier = LogisticRegression(featuresCol='features',labelCol='label',maxIter=30,regParam=0.01,
                                elasticNetParam=0.0,threshold=0.5,standardization=True)
pipeline = Pipeline(stages=indexers + encoders + [assembler,classifier])

# Fit only the training split, including category encoders, to avoid data leakage.
model = pipeline.fit(train)

# One Spark pass creates a small histogram for inexpensive threshold selection.
validation_pred = model.transform(validation).select('label',vector_to_array('probability')[1].alias('score'))
validation_buckets = (
    validation_pred.withColumn('bucket',F.least(F.lit(1000),F.floor(F.col('score')*1000).cast('int')))
    .groupBy('bucket')
    .agg(F.sum(F.when(F.col('label')==1.0,1).otherwise(0)).alias('positive'),
         F.sum(F.when(F.col('label')==0.0,1).otherwise(0)).alias('negative'))
    .collect()
)
hist = {int(r['bucket']):(int(r['positive']),int(r['negative'])) for r in validation_buckets}
all_pos = sum(p for p,n in hist.values())
all_neg = sum(n for p,n in hist.values())
metrics = []
for step in range(50,501,10): # threshold = 0.05 .. 0.50
    tp = sum(p for k,(p,n) in hist.items() if k>=step)
    fp = sum(n for k,(p,n) in hist.items() if k>=step)
    fn = all_pos - tp
    precision = tp/(tp+fp) if tp+fp else 0.0
    recall = tp/all_pos if all_pos else 0.0
    f1 = (2*precision*recall/(precision+recall)) if precision+recall else 0.0
    metrics.append((f1,precision,recall,step/1000.0))
selected_f1,selected_precision,selected_recall,chosen_threshold = max(metrics,key=lambda x:(x[0],x[1]))
print('Validation-selected threshold:',chosen_threshold,'F1:',selected_f1,'P:',selected_precision,'R:',selected_recall)

# Evaluate ONCE on untouched later flights; no changes to threshold after this.
test_pred = model.transform(test).select('label','rawPrediction',vector_to_array('probability')[1].alias('score'))
test_aggregates = test_pred.agg(
    F.sum(F.when((F.col('score')>=chosen_threshold)&(F.col('label')==1.0),1).otherwise(0)).alias('tp'),
    F.sum(F.when((F.col('score')>=chosen_threshold)&(F.col('label')==0.0),1).otherwise(0)).alias('fp'),
    F.sum(F.when((F.col('score')<chosen_threshold)&(F.col('label')==1.0),1).otherwise(0)).alias('fn'),
    F.sum(F.when((F.col('score')<chosen_threshold)&(F.col('label')==0.0),1).otherwise(0)).alias('tn')
).first().asDict()
tp,fp,fn,tn = [int(test_aggregates[k] or 0) for k in ['tp','fp','fn','tn']]
precision = tp/(tp+fp) if tp+fp else 0.0
recall = tp/(tp+fn) if tp+fn else 0.0
f1 = (2*precision*recall/(precision+recall)) if precision+recall else 0.0
accuracy = (tp+tn)/(tp+tn+fp+fn)
auc = BinaryClassificationEvaluator(labelCol='label',rawPredictionCol='rawPrediction',metricName='areaUnderROC').evaluate(test_pred)
print('UNTOUCHED TEMPORAL TEST METRICS:',dict(precision=precision,recall=recall,f1=f1,accuracy=accuracy,roc_auc=auc,confusion=test_aggregates))

# Keep only routes actually seen in training. Distance is a verified route-specific
# median, so visitors never need to enter it manually.
route_support = (train.groupBy('ORIGIN','DEST')
    .agg(F.count('*').alias('training_route_count'),
         F.expr('percentile_approx(DISTANCE,0.5)').cast('double').alias('distance'))
    .filter(F.col('training_route_count')>=MIN_TRAIN_ROUTE_RECORDS))
print('Supported route count:',route_support.count())

# Spark MLlib model artifacts + metadata and route support (all are real training outputs).
model.write().overwrite().save(f'{MODEL_ROOT}/spark_pipeline')
route_support.coalesce(1).write.mode('overwrite').json(f'{MODEL_ROOT}/route_support')
metadata = dict(model_type='spark_mllib_route_date',model_version=MODEL_VERSION,
    threshold=float(chosen_threshold),target='arrival_delay_ge_15m',
    train_rows=rows[0],validation_rows=rows[1],test_rows=rows[2],
    precision=precision,recall=recall,f1=f1,accuracy=accuracy,roc_auc=auc,
    test_tp=tp,test_fp=fp,test_fn=fn,test_tn=tn,
    min_train_route_records=MIN_TRAIN_ROUTE_RECORDS,
    split='train < 2026-01-01; validation 2026-01 to 03; test 2026-04 to 06',
    score_calibrated=False)
# Store metadata in a tiny Spark-readable JSON folder (portable across Spark file systems).
spark.createDataFrame([metadata]).coalesce(1).write.mode('overwrite').json(f'{MODEL_ROOT}/metadata')
print('Artifacts saved to:',MODEL_ROOT)
print('Metadata:',json.dumps(metadata,indent=2))
print('NOTE: The output score is NOT a calibrated probability. Display the binary classification only.')
