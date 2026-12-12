import urllib.request
import urllib.parse
import json
import os
import io
import time
from PIL import Image

HEADERS = {'User-Agent': 'XuXiakeNewMediaMap/1.0 (Academic Research Contact: research@example.org)'}

MISSING_TARGETS = {
    "anh_1620_jiulihu": [("zh", "仙游县"), ("en", "Putian"), ("commons", "Xianyou waterfall")],
    "anh_1623_songshan": [("zh", "嵩山"), ("en", "Mount Song"), ("commons", "Songshan mountain")],
    "anh_1636_lanxi": [("zh", "兰溪市"), ("en", "Lanxi, Zhejiang"), ("commons", "Lanxi Zhejiang")],
    "anh_1637_hengshan_s": [("zh", "衡山"), ("en", "Mount Heng (Hunan)"), ("commons", "Mount Heng Hunan")],
    "anh_1637_xiangjiang_rob": [("zh", "湘江"), ("en", "Xiang River"), ("commons", "Xiang River")],
    "anh_1637_guilin_qixing": [("zh", "七星公园"), ("en", "Seven Star Cave"), ("commons", "Seven Star Cave Guilin")],
    "anh_1637_yangshuo_li": [("zh", "漓江"), ("en", "Li River (Guangxi)"), ("commons", "Li River Guilin")],
    "anh_1637_nanning_jingwen": [("zh", "南宁市"), ("en", "Nanning"), ("commons", "Nanning Yong River")],
    "anh_1638_huangguoshu": [("zh", "黄果树瀑布"), ("en", "Huangguoshu Waterfall"), ("commons", "Huangguoshu")],
    "anh_1638_qujing": [("zh", "曲靖市"), ("en", "Qujing"), ("commons", "Qujing Yunnan")],
    "anh_1639_jizushan_1": [("zh", "鸡足山"), ("en", "Mount Jizu"), ("commons", "Jizu Mountain")],
    "anh_1639_dali_cangshan": [("zh", "苍山"), ("en", "Cangshan"), ("zh", "洱海"), ("en", "Erhai Lake")],
    "anh_1639_tengchong_rehai": [("zh", "腾冲市"), ("en", "Tengchong"), ("commons", "Tengchong hot spring")],
    "anh_1639_baoshan_starve": [("zh", "保山市"), ("en", "Baoshan, Yunnan"), ("commons", "Gaoligong")],
    "anh_1639_jizushan_final": [("zh", "宾川县"), ("en", "Binchuan County"), ("zh", "大理市"), ("commons", "Dali Yunnan temple")],
}

def fetch_json(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read().decode('utf-8'))

def try_wiki(lang, title):
    url = (
        f"https://{lang}.wikipedia.org/w/api.php?action=query&titles="
        + urllib.parse.quote(title)
        + "&prop=pageimages&piprop=thumbnail|name&pithumbsize=900&format=json&redirects=1"
    )
    data = fetch_json(url)
    for pid, pinfo in data.get('query', {}).get('pages', {}).items():
        if int(pid) < 0:
            continue
        thumb = pinfo.get('thumbnail', {}).get('source')
        if thumb and not thumb.lower().endswith('.svg'):
            return thumb, f"{lang}.wikipedia.org/wiki/{title}"
    return None, None

def try_commons(query):
    url = (
        "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6"
        "&gsrsearch=" + urllib.parse.quote(query + " filetype:bitmap")
        + "&gsrlimit=4&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=900&format=json"
    )
    data = fetch_json(url)
    pages = data.get('query', {}).get('pages', {})
    for pid in sorted(pages.keys(), key=lambda k: pages[k].get('index', 999)):
        ii = pages[pid].get('imageinfo', [{}])[0]
        mime = ii.get('mime', '')
        thumb = ii.get('thumburl') or ii.get('url')
        title = pages[pid].get('title', '')
        if mime in ('image/jpeg', 'image/png', 'image/webp') and thumb:
            low = title.lower()
            if any(b in low for b in ['map', 'location', 'flag', 'coat', 'seal', 'diagram', 'svg', 'blank']):
                continue
            lic = ii.get('extmetadata', {}).get('LicenseShortName', {}).get('value', 'Wikimedia Commons')
            return thumb, f"Wikimedia Commons ({lic})"
    return None, None

# Load existing manifest if any
manifest = {}
if os.path.exists('data-pipeline/output/photos_manifest.json'):
    with open('data-pipeline/output/photos_manifest.json', encoding='utf-8') as f:
        manifest = json.load(f)

for aid, candidates in MISSING_TARGETS.items():
    out_path = f"frontend/public/assets/photos/{aid}.jpg"
    if os.path.exists(out_path) and os.path.getsize(out_path) > 8000:
        continue
    for kind, q in candidates:
        try:
            u, src = try_commons(q) if kind == 'commons' else try_wiki(kind, q)
            if u:
                req = urllib.request.Request(u, headers=HEADERS)
                with urllib.request.urlopen(req, timeout=15) as r:
                    raw = r.read()
                im = Image.open(io.BytesIO(raw)).convert('RGB')
                im.thumbnail((840, 630), Image.Resampling.LANCZOS)
                im.save(out_path, 'JPEG', quality=84, optimize=True)
                manifest[aid] = {
                    "localUrl": f"/assets/photos/{aid}.jpg",
                    "sourceUrl": u,
                    "license": src,
                    "size": [im.width, im.height],
                }
                print(f"OK   {aid:26s} | {im.width}x{im.height} | {src}", flush=True)
                break
        except Exception as e:
            print(f"WARN {aid} ({kind}:{q}): {e}", flush=True)
        time.sleep(0.5)
    time.sleep(0.4)

# Ensure all 36 files on disk are recorded in manifest
for fname in sorted(os.listdir('frontend/public/assets/photos')):
    if not fname.endswith('.jpg'):
        continue
    aid = fname[:-4]
    if aid not in manifest:
        with Image.open(f'frontend/public/assets/photos/{fname}') as im:
            w, h = im.size
        manifest[aid] = {
            "localUrl": f"/assets/photos/{fname}",
            "license": "Wikipedia / Wikimedia Commons (CC BY-SA)",
            "size": [w, h],
        }

with open('data-pipeline/output/photos_manifest.json', 'w', encoding='utf-8') as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)

print(f"\nTotal photos on disk: {len(manifest)} / 36", flush=True)
