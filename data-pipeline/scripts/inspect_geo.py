import json, urllib.request, os

with open('data-pipeline/raw/geo/ne_rivers_lake.geojson', encoding='utf-8') as f:
    rivers = json.load(f)

for feat in rivers['features']:
    n = feat['properties'].get('name') or ''
    if n in ['Yangtze', 'Jinsha', 'Min', 'Yellow', 'Huang', 'Lancang', 'Mekong', 'Salween', 'Gan', 'Xiang', 'Yuan', 'Han']:
        geom = feat['geometry']
        pts = geom['coordinates'] if geom['type']=='LineString' else [p for line in geom['coordinates'] for p in line]
        print(n, geom['type'], 'pts:', len(pts), 'start:', pts[0], 'end:', pts[-1])

# Try downloading 10m China/Asia rivers subset or 10m rivers file if needed
u10 = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_rivers_lake_centerlines.geojson'
try:
    req = urllib.request.Request(u10, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=25) as r:
        raw = r.read()
    with open('data-pipeline/raw/geo/ne_10m_rivers_lake.geojson', 'wb') as f:
        f.write(raw)
    print('OK ne_10m_rivers_lake.geojson:', len(raw), 'bytes')
except Exception as e:
    print('10m download skipped/failed:', e)
