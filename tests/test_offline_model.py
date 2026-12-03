"""Check archived V2 packed data against the original Databricks export (no UI)."""
import base64,gzip,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
s=(ROOT/'assets/js/route-date-v2.js').read_text();m=json.loads(s[s.index('{'):s.rindex('}')+1]);count=0
with gzip.open(ROOT/'research/exports/route-date-v2-databricks-export.json.gz','rt') as f:
 for line in f:
  r=json.loads(line);n,mask=m['routes'][r['origin']+r['destination']];bit=(r['month']-1)*7+r['weekday']-1
  assert n==r['training_route_count'] and bool(base64.b64decode(mask)[bit//8]&(1<<(bit%8)))==bool(r['delay_class']);count+=1
assert count==550872
print('PASS: 550,872 archived V2 classifications')
