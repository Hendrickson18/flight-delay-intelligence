#!/usr/bin/env python3
"""Build a compact, verifiable *offline* airport coordinate asset.

Requires an internet connection on the computer running this script. Uses publicly
released CC0/Public Domain reference airport coordinates. The website otherwise
runs offline with its original 12 known locations, and optionally enriches the
map online. It never guesses coordinates for unmatched airport codes.

Usage from project folder:
    python scripts/build_airport_map.py
"""
from pathlib import Path
import csv, io, json, re, urllib.request

ROOT=Path(__file__).resolve().parents[1]
NAMES=ROOT/'assets/js/airport-names.js'
OUTPUT=ROOT/'assets/js/airport-coordinates-extra.js'
MATCH=re.search(r'Object.freeze\((\{.*\})\)',NAMES.read_text())
if MATCH is None: raise SystemExit('Airport directory does not have expected format')
CODES=set(json.loads(MATCH.group(1)))
coords={}

def get(url):
    req=urllib.request.Request(url,headers={'User-Agent':'Flight-Delay-Intelligence-research/1.0'})
    with urllib.request.urlopen(req,timeout=45) as f:return f.read()

# Small scheduled-airport list first.
try:
    data=json.loads(get('https://airportmiles.com/downloads/airports.json'))
    for r in data.get('airports',[]):
        code=r.get('iata');country=r.get('country')
        if code not in CODES or country not in {'US','PR','GU','VI','AS','MP'}:continue
        try:lat,lon=float(r['latitude']),float(r['longitude'])
        except (TypeError,ValueError,KeyError):continue
        if -90<=lat<=90 and -180<=lon<=180:coords[code]=[round(lat,5),round(lon,5)]
    print('Coordinates from scheduled-airport directory:',len(coords))
except Exception as exc: print('Scheduled-airport source unavailable:',exc)

# The full public-domain OurAirports data covers smaller airports not found above.
missing=CODES-set(coords)
if missing:
    try:
        csv_bytes=get('https://davidmegginson.github.io/ourairports-data/airports.csv')
        reader=csv.DictReader(io.StringIO(csv_bytes.decode('utf-8-sig')))
        for r in reader:
            code=r.get('iata_code','').strip()
            if code not in missing or r.get('iso_country') not in {'US','PR','GU','VI','AS','MP'} or r.get('type')=='closed':continue
            try:lat,lon=float(r['latitude_deg']),float(r['longitude_deg'])
            except (ValueError,TypeError):continue
            if -90<=lat<=90 and -180<=lon<=180:
                coords[code]=[round(lat,5),round(lon,5)];missing.remove(code)
        print('Total coordinates after OurAirports:',len(coords))
    except Exception as exc: print('OurAirports source unavailable:',exc)

OUTPUT.write_text('/* WGS-84 airport coordinates from public-domain OurAirports / CC0 AirportMiles; non-navigational reference. */\nwindow.FDI_AIRPORT_COORDS = Object.freeze('+json.dumps(dict(sorted(coords.items())),separators=(',',':'))+');\n')
print('Saved:',OUTPUT)
print(f'Available {len(coords)}/{len(CODES)} airport positions; missing:',', '.join(sorted(CODES-set(coords))) or '(none)')
