"""Source-derived data consistency checks; no third-party dependencies."""
from pathlib import Path
import json
D=json.loads((Path(__file__).resolve().parents[1]/'assets/data/research.json').read_text())
assert len(D['airlines'])==15
assert len(D['hours'])==24
assert [r['hour'] for r in D['hours']]==list(range(24))
assert len(set(x['code'] for x in D['airlines']))==15
assert sum(r['eligible'] for r in D['airlines'])==18_779_894
assert sum(r['delayed'] for r in D['airlines'])==4_050_075
assert sum(r['eligible'] for r in D['hours'])==18_779_894
assert sum(r['delayed'] for r in D['hours'])==4_050_075
assert D['meta']['goldRecords']==18_729_374
assert D['meta']['goldDelayedArrival']+D['meta']['goldOnTimeArrival']==D['meta']['goldRecords']
for r in D['airlines']:
    assert abs(100*r['delayed']/r['eligible']-r['rate'])<.011, r['code']
for r in D['hours']:
    assert abs(100*r['delayed']/r['eligible']-r['rate'])<.011, r['hour']
rf=next(m for m in D['models']['phase3'] if m['key']=='rf3')
assert rf['recall']==.704 and rf['precision']==.277 and rf['f1']==.3976
print('ALL RESEARCH DATA CHECKS PASSED')

# Additional Silver aggregate export supplied from the Databricks notebook.
E=json.loads((Path(__file__).resolve().parents[1]/'assets/data/extra-data.json').read_text())
assert len(E['airports'])==363 and len(E['routes'])==4000 and len(E['heatmap'])==168
assert E['metadata']['sourceTable']=='workspace.default.dic_phase3_silver'
assert sum(a['departuresEligible'] for a in E['airports'])==18_779_894
assert sum(a['departuresDelayed'] for a in E['airports'])==4_050_075
assert sum(a['arrivalsEligible'] for a in E['airports'])==18_729_374
assert sum(a['arrivalsDelayed'] for a in E['airports'])==4_065_260
assert sum(h['eligible'] for h in E['heatmap'])==18_779_894
assert sum(h['delayed'] for h in E['heatmap'])==4_050_075
assert {(h['day'],h['hour']) for h in E['heatmap']}=={(d,h) for d in range(1,8) for h in range(24)}
assert len({a['code'] for a in E['airports']})==363
assert len({(r['origin'],r['dest']) for r in E['routes']})==4000
assert all(r['eligible']>=50 and r['delayed']<=r['eligible'] for r in E['routes'])
print('SILVER EXPORT VALIDATION PASSED')
