"""Checks display-name coverage against exact airports in the preserved Silver export."""
import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
raw = (ROOT / 'assets/js/airport-names.js').read_text()
names = json.loads(re.search(r'Object\.freeze\((\{.*\})\)', raw).group(1))
extra = json.loads((ROOT / 'assets/data/extra-data.json').read_text())
codes = {a['code'] for a in extra['airports']}
assert len(codes) == 363 and len(names) == 363
assert set(names) == codes, f"missing: {sorted(codes-set(names))}, extra: {sorted(set(names)-codes)}"
assert all(', ' in name or any(s in name for s in ('Guam','American Samoa','Northern Mariana Islands','USVI')) for name in names.values())
assert names['ECP']=='Panama City, FL'
assert names['EGE']=='Eagle/Vail, CO'
assert names['EKO']=='Elko, NV'
assert names['ELM']=='Elmira/Corning, NY'
assert names['ELP']=='El Paso, TX'
assert names['ESC']=='Escanaba, MI'
assert names['EWR']=='Newark, NJ'
assert 'precomputed' in (ROOT/'assets/js/route-date-v2.js').read_text()
print(f'PASS: {len(names)} out of {len(codes)} airport codes have readable display locations.')
