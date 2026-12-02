"""Read-only route/date inference service for a separately trained Spark MLlib PipelineModel.

This service DOES NOT simulate prediction, use historical route rates as model outputs,
or expose a Databricks credential to the browser. It requires the real model artifacts
produced by research/notebooks/05_route_date_mllib.ipynb.

Run where MODEL_ROOT is accessible to Spark (Databricks or compatible Spark filesystem).
For public deployment use TLS, configured CORS origins, access controls and rate limiting.
"""

from datetime import date
from functools import lru_cache
import os
from threading import Lock
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator, model_validator

app = FastAPI(title="Flight Delay Intelligence — Spark MLlib Route/Date API", version="1.0")
allowed = os.getenv('FDI_ALLOWED_ORIGINS', 'http://localhost:8000,http://127.0.0.1:8000').split(',')
app.add_middleware(CORSMiddleware, allow_origins=allowed, allow_credentials=False,
                   allow_methods=['GET', 'POST'], allow_headers=['Content-Type'])

MODEL_ROOT = os.getenv('FDI_MODEL_ROOT', '').rstrip('/')
_pipeline = None
_spark = None
_meta = None
_support = None
_init_lock = Lock()
_score_lock = Lock()

class PredictionRequest(BaseModel):
    origin: str = Field(min_length=3,max_length=3)
    destination: str = Field(min_length=3,max_length=3)
    flight_date: date

    @field_validator('origin','destination')
    @classmethod
    def airport_format(cls, value: str) -> str:
        code = value.upper()
        if not code.isascii() or not code.isalpha():
            raise ValueError('Airport codes must contain three Latin letters')
        return code

    @model_validator(mode='after')
    def distinct_airports(self):
        if self.origin == self.destination:
            raise ValueError('Origin and destination must be different')
        return self

def _get_model():
    global _pipeline, _meta, _support, _spark
    if _pipeline is not None:
        return True
    if not MODEL_ROOT:
        return False
    with _init_lock:
        if _pipeline is not None:
            return True
        try:
            from pyspark.sql import SparkSession
            from pyspark.ml import PipelineModel
            sp = SparkSession.builder.appName('FDI-route-date-inference').getOrCreate()
            model = PipelineModel.load(f'{MODEL_ROOT}/spark_pipeline')
            metadata = sp.read.json(f'{MODEL_ROOT}/metadata').first().asDict()
            if metadata.get('model_type') != 'spark_mllib_route_date' or metadata.get('score_calibrated') is not False:
                raise RuntimeError('Unexpected model artifact metadata')
            coverage = {(r['ORIGIN'],r['DEST']): (float(r['distance']),int(r['training_route_count']))
                        for r in sp.read.json(f'{MODEL_ROOT}/route_support').collect()}
            if not coverage:
                raise RuntimeError('Empty route support file')
        except Exception as exc:
            # Keep unavailable status explicit; do not ever return fake classifications.
            app.state.model_error = f'{type(exc).__name__}: {exc}'
            return False
        _pipeline,_meta,_support,_spark = model,metadata,coverage,sp
        return True

@app.get('/health')
def health():
    available = _get_model()
    return {'model_ready':available,'model_version':_meta.get('model_version') if available else None,
            'note':'Trained model connected' if available else 'Trained route/date MLlib model not configured'}

@lru_cache(maxsize=4096)
def _predict_cached(origin: str, dest: str, month: int, weekday: int):
    # Identical route/month/weekday requests have identical inputs, so cached
    # predictions avoid repeated Spark jobs while retaining actual MLlib inference.
    distance, route_count = _support[(origin,dest)]
    row = dict(ORIGIN=origin,DEST=dest,DISTANCE_1000=distance/1000.0,
               MONTH_CAT=str(month),WEEKDAY_CAT=str(weekday),
               IS_WEEKEND=float(weekday>=6))
    # Using a lock protects the shared Spark session under concurrent requests.
    with _score_lock:
        scoring_df = _spark.createDataFrame([row])
        scored = _pipeline.transform(scoring_df).select('probability').first()
    score = float(scored['probability'][1])
    return score >= float(_meta['threshold']),route_count

@app.post('/predict')
def predict(request: PredictionRequest):
    if not _get_model():
        raise HTTPException(status_code=503,detail='A trained Spark MLlib route/date model is not connected.')
    if (request.origin,request.destination) not in _support:
        raise HTTPException(status_code=404,detail='This airport pair has insufficient eligible training observations. This does not prove there is no nonstop service.')
    # BTS DAY_OF_WEEK convention is 1=Monday ... 7=Sunday.
    month=request.flight_date.month
    weekday=request.flight_date.isoweekday()
    delayed,training_count=_predict_cached(request.origin,request.destination,month,weekday)
    return {'model_type':'spark_mllib_route_date','model_version':_meta['model_version'],
            'origin':request.origin,'destination':request.destination,
            'flight_date':request.flight_date.isoformat(),'delayed':bool(delayed),
            'threshold':float(_meta['threshold']),'training_route_count':training_count,
            'score_calibrated':False,'target':'arrival_delay_ge_15m'}
