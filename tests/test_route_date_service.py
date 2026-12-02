"""API contract tests that do not pretend the MLlib pipeline is trained."""
import importlib.util
import os
import sys
from pathlib import Path
from fastapi.testclient import TestClient

SRC = Path(__file__).resolve().parents[1]/'service/main.py'
spec = importlib.util.spec_from_file_location('route_date_service_under_test',SRC)
service = importlib.util.module_from_spec(spec)
spec.loader.exec_module(service)


def test_without_trained_model():
    with TestClient(service.app) as client:
        status=client.get('/health')
        assert status.status_code==200
        assert status.json()['model_ready'] is False
        valid=client.post('/predict',json={'origin':'JFK','destination':'LAX','flight_date':'2027-01-15'})
        assert valid.status_code==503
        assert 'not connected' in valid.json()['detail'].lower()
        assert client.post('/predict',json={'origin':'JFK','destination':'JFK','flight_date':'2027-01-15'}).status_code==422
        assert client.post('/predict',json={'origin':'123','destination':'LAX','flight_date':'2027-01-15'}).status_code==422
        assert client.post('/predict',json={'origin':'JFK','destination':'LAX','flight_date':'not-a-date'}).status_code==422
