# Databricks Python notebook source
# Run in the workspace containing the SAVED Phase 3 model, not on GitHub Pages.
# Exports a portable fitted RF, not a retrained approximation. No credentials needed.
import json, math
from datetime import date
from pathlib import Path
from pyspark.sql import SparkSession, functions as F, Window
from pyspark.ml import PipelineModel
from pyspark.ml.classification import RandomForestClassificationModel
from pyspark.ml.functions import vector_to_array

spark = SparkSession.builder.getOrCreate()
ROOT = '/Volumes/workspace/default/dic_phase3_data/ml_models'
OUT = '/Volumes/workspace/default/dic_phase3_data/advanced-rf-data.js'
C = ['OP_UNIQUE_CARRIER','ORIGIN','DEST','MONTH','DAY_OF_WEEK']
N = ['YEAR','DAY_OF_MONTH','DISTANCE','IS_WEEKEND','CRS_DEP_MINUTES','CRS_ARR_MINUTES']
THRESHOLD = .20


def export():
    rf = RandomForestClassificationModel.load(ROOT+'/random_forest_improved')
    pre = PipelineModel.load(ROOT+'/rf_preprocessing_improved')
    assert len(rf.trees)==10 and rf.getMaxDepth()==6 and rf.numClasses==2, 'Unexpected saved RF; verify notebook cell 40 and final evaluation.'
    assert len(pre.stages)==7 and list(pre.stages[-1].getInputCols())==[c+'_encoded' for c in C]+N
    assert [s.getInputCol() for s in pre.stages[:5]]==C
    assert all(float(w)==1 for w in rf.treeWeights), 'Unexpected tree weights'
    gold = spark.table('workspace.default.dic_phase3_gold_features')
    # Reproduce notebook cell 37 split exactly, using the Gold table column order.
    split = gold.withColumn('_split_bucket', F.pmod(F.xxhash64(*[F.col(c) for c in gold.columns]),F.lit(10000)))
    train=split.filter('_split_bucket < 8000').drop('_split_bucket')
    train=train.filter(F.pmod(F.xxhash64(F.lit('rf_validation_2026'),*[F.col(c) for c in train.columns if c!='label']),F.lit(100))<80)
    base=train.select(*(C+N)).first().asDict()
    schema=train.select(*(C+N)).schema
    # Ask the actual fitted pipeline how each category is encoded, including offsets.
    probes=[]; tags=[]
    for i,c in enumerate(C):
        for label in pre.stages[i].labels:
            row=dict(base);row[c]=int(label) if c in ('MONTH','DAY_OF_WEEK') else label
            probes.append(row);tags.append((c,label))
    # Attach stable probe IDs to avoid any assumption about Spark collection order.
    # Use explicit category tag instead of relying on distributed row order.
    from pyspark.sql.types import StructType, StructField, StringType
    tagged_schema=StructType(list(schema.fields)+[StructField('_category',StringType()),StructField('_label',StringType())])
    tagged=[dict(r,_category=c,_label=l) for r,(c,l) in zip(probes,tags)]
    transformed=pre.transform(spark.createDataFrame(tagged,schema=tagged_schema))
    encoded=transformed.select('_category','_label','features',*[c+'_encoded' for c in C]).collect()
    widths=[len(encoded[0][c+'_encoded']) for c in C]
    offsets=[sum(widths[:i]) for i in range(len(C))]
    assert sum(widths)+len(N)==rf.numFeatures
    categories={c:{} for c in C}
    for r in encoded:
        c=r['_category'];i=C.index(c);v=r[c+'_encoded'];active=[j for j,x in enumerate(v) if x!=0]
        assert len(active)<=1 and all(v[j]==1 for j in active)
        categories[c][r['_label']]=offsets[i]+active[0] if active else None
    # Spark persists the exact split and impurity statistics in its tree-node parquet.
    # Schema is deliberately checked; incompatible Spark serialization fails closed.
    tree_rows=spark.read.parquet(ROOT+'/random_forest_improved/data').collect()
    by_tree={}
    for r in tree_rows:
        t=int(r['treeID']);node=r['nodeData'].asDict(recursive=True);by_tree.setdefault(t,{})[int(node['id'])]=node
    def build(nodes,i):
        n=nodes[i];left=int(n['leftChild']);right=int(n['rightChild'])
        if left==-1 and right==-1:
            stats=list(map(float,n['impurityStats']));assert len(stats)==2 and min(stats)>=0 and sum(stats)>0
            return {'leaf':stats}
        sp=n['split'];feature=int(sp['featureIndex']);values=list(map(float,sp['leftCategoriesOrThreshold']));assert 0<=feature<rf.numFeatures
        ret={'feature':feature,'left':build(nodes,left),'right':build(nodes,right)}
        if int(sp['numCategories'])==-1:
            assert len(values)==1;ret['threshold']=values[0]
        else:ret['categories']=values
        return ret
    assert sorted(by_tree)==list(range(10))
    trees=[build(by_tree[i],0) for i in range(10)]
    # Historical modal distance for each carrier/route, with deterministic tie-breaking.
    group=['OP_UNIQUE_CARRIER','ORIGIN','DEST']
    counts=train.groupBy(*group,'DISTANCE').count()
    w=Window.partitionBy(*group);order=w.orderBy(F.desc('count'),F.asc('DISTANCE'))
    modal=counts.withColumn('total',F.sum('count').over(w)).withColumn('rank',F.row_number().over(order)).filter('rank=1')
    support={'|'.join(r[c] for c in group):[float(r.DISTANCE),int(r.total)] for r in modal.collect() if r.DISTANCE>0 and all(str(r[c]) in categories[c] for c in group)}
    assert support
    # Select genuine training examples; deterministic per carrier/route, up to 10.
    example_rows=train.filter('ORIGIN != DEST').select(*(C+N)).dropDuplicates().orderBy(F.xxhash64(*[F.col(c) for c in C+N])).limit(40).collect()
    def clock(v):
        assert 0<=v<1440;return f'{v//60:02d}:{v%60:02d}'
    examples=[]
    for r in example_rows:
        if '|'.join(r[c] for c in group) not in support:continue
        examples.append(dict(origin=r.ORIGIN,destination=r.DEST,airline=r.OP_UNIQUE_CARRIER,date=date(r.YEAR,r.MONTH,r.DAY_OF_MONTH).isoformat(),departure=clock(r.CRS_DEP_MINUTES),arrival=clock(r.CRS_ARR_MINUTES)))
        if len(examples)==10:break
    assert len(examples)==10
    # Validate portable preprocessing and forest against actual Spark probabilities.
    def vector(row):
        x=[0.]*rf.numFeatures
        for c in C:
            i=categories[c][str(row[c])]
            if i is not None:x[i]=1.
        x[-len(N):]=[float(row[c]) for c in N];return x
    def score(x):
        vals=[]
        for t in trees:
            while 'leaf' not in t:
                v=x[t['feature']];left=v in t['categories'] if 'categories' in t else v<=t['threshold'];t=t['left' if left else 'right']
            vals.append([a/sum(t['leaf']) for a in t['leaf']])
        return sum(v[1] for v in vals)/sum(sum(v) for v in vals)
    # Sample held-out flights plus exact user-facing example inputs with modal distances.
    test=split.filter('_split_bucket >= 8000').select(*(C+N)).sample(False,.0001,seed=42).limit(150)
    ui_rows=[]
    for r in examples:
        d=date.fromisoformat(r['date']);dep,arr=[int(t[:2])*60+int(t[3:]) for t in (r['departure'],r['arrival'])]
        ui_rows.append(dict(OP_UNIQUE_CARRIER=r['airline'],ORIGIN=r['origin'],DEST=r['destination'],MONTH=d.month,DAY_OF_WEEK=d.isoweekday(),YEAR=d.year,DAY_OF_MONTH=d.day,DISTANCE=support['|'.join([r['airline'],r['origin'],r['destination']])][0],IS_WEEKEND=int(d.isoweekday()>=6),CRS_DEP_MINUTES=dep,CRS_ARR_MINUTES=arr))
    # Cast UI rows to exactly the notebook's feature types.
    ui=spark.createDataFrame(ui_rows,schema=schema)
    rows=rf.transform(pre.transform(test.unionByName(ui))).select(*(C+N),'features',vector_to_array('probability').alias('p')).collect()
    parity=[]
    for r in rows:
        row={c:r[c] for c in C+N}
        if not all(str(row[c]) in categories[c] for c in C):continue
        x=vector(row);actual=list(r.features);p=float(r.p[1]);local=score(x)
        assert all(abs(a-b)<1e-9 for a,b in zip(x,actual)) and len(x)==len(actual),'Feature parity failed'
        assert abs(local-p)<1e-9 and (local>=THRESHOLD)==(p>=THRESHOLD),'Forest parity failed'
        parity.append(dict(row=row,features=actual,score=p))
    assert len(parity)>=50,'Insufficient supported parity samples'
    payload=dict(version='phase3-rf-improved-v1',threshold=THRESHOLD,numFeatures=rf.numFeatures,categories=categories,trees=trees,support=support,examples=examples,parity=parity)
    Path(OUT).write_text('window.FDI_ADVANCED_RF = '+json.dumps(payload,separators=(',',':'),allow_nan=False)+';\n',encoding='utf-8')
    print(f'Export ready: {OUT}. Spark parity passed on {len(parity)} rows. Download the JS file and replace assets/js/advanced-rf-data.js.')

if __name__=='__main__':export()
