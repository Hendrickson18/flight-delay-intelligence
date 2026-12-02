"""Deterministically repack exact Spark V2 model classifications into an offline browser lookup.

Usage: python scripts/pack_mllib_export.py

Input is the preserved Databricks-export JSON Lines gzip, NOT the original 18M flights.
No Spark, API or network required; verification rejects duplicate/missing combinations.
"""
from pathlib import Path
from collections import defaultdict
import gzip, json, base64, hashlib

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'research/exports/route-date-v2-databricks-export.json.gz'
TARGET = ROOT / 'assets/js/route-date-v2.js'
source_hash = hashlib.sha256(SOURCE.read_bytes()).hexdigest()
rows = {}
count = 0
with gzip.open(SOURCE, 'rt') as input_file:
    for line in input_file:
        record = json.loads(line)
        key = record['origin'] + record['destination']
        month, weekday = record['month'], record['weekday']
        assert 1 <= month <= 12 and 1 <= weekday <= 7
        mask = rows.setdefault(key, [record['training_route_count'], bytearray(11), set()])
        assert mask[0] == record['training_route_count']
        index = (month - 1)*7 + weekday - 1
        assert index not in mask[2], (key, month, weekday)
        mask[2].add(index)
        assert record['delay_class'] in (0,1)
        if record['delay_class'] == 1:
            mask[1][index // 8] |= 1 << (index % 8)
        count += 1
assert count == 550872 and len(rows) == 6558
assert all(len(v[2]) == 84 for v in rows.values())
packed = {k: [v[0], base64.b64encode(v[1]).decode('ascii')] for k,v in sorted(rows.items())}
content = {
    'modelVersion':'route-date-logreg-v2',
    'target':'arrival_delay_ge_15m',
    'threshold':0.21,
    'metrics':{'accuracy':0.4601169232728018,'precision':0.2573051773669479,'recall':0.7448807732016469,'f1':0.3824872606867796,'rocAuc':0.5913531329049269},
    'scoreCalibrated':False,
    'routeCount':len(rows),'predictionCount':count,'sourceSha256':source_hash,
    'airportCodes':sorted({key[:3] for key in rows}|{key[3:] for key in rows}),
    'routes':packed
}
header = ('/* Reproducible, precomputed Spark MLlib V2 classifications (not probabilities).\n'
    '   Built from the exact preserved Databricks export: research/exports/route-date-v2-databricks-export.json.gz.\n'
    '   Route key is ORIGIN+DEST, mask bit i=(month-1)*7+(ISO weekday-1), 84 bits packed LSB-first.\n'
    '   Support count is training observations, not the number of flights on the requested day. */\n')
TARGET.write_text(header+'window.FDI_ROUTE_DATE_V2 = Object.freeze('+json.dumps(content,separators=(',',':'))+');\n')
print('Packed',count,'model outputs for',len(rows),'routes into',TARGET,'SHA256',source_hash)
