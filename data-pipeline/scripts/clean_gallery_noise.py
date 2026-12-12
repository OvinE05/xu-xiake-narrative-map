import json
import os

BAD_PATTERNS = [
    'division',
    'administrative',
    'prefectural',
    'txu-oclc',
    'walden pond',
    'chinawuxijiangyin',
]

with open('data-pipeline/output/galleries_manifest.json', encoding='utf-8') as f:
    manifest = json.load(f)

removed = []
for aid, items in manifest.items():
    kept = []
    for item in items:
        cap_low = item.get('caption', '').lower()
        if any(b in cap_low for b in BAD_PATTERNS):
            removed.append((aid, item['url'], item['caption']))
            fp = os.path.join('frontend/public', item['url'].lstrip('/'))
            if os.path.exists(fp):
                os.remove(fp)
        else:
            kept.append(item)
    manifest[aid] = kept

with open('data-pipeline/output/galleries_manifest.json', 'w', encoding='utf-8') as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)

for path in ['data-pipeline/output/anchors.geojson', 'frontend/public/data/anchors.geojson']:
    with open(path, encoding='utf-8') as f:
        geo = json.load(f)
    for feat in geo['features']:
        aid = feat['properties']['id']
        if aid in manifest:
            feat['properties']['modernComparison']['gallery'] = manifest[aid]
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(geo, f, ensure_ascii=False, indent=2)

total = sum(len(v) for v in manifest.values())
print(f"Removed {len(removed)} off-topic/map images:")
for r in removed:
    print(" ", r)
print(f"Remaining clean HD gallery photos: {total}")
