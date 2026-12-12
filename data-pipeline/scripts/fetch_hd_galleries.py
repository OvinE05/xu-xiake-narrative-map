import urllib.request
import urllib.parse
import json
import os
import io
import re
import time
from PIL import Image

HEADERS = {'User-Agent': 'XuXiakeNewMediaMap/1.0 (https://github.com/xiake-map; research@example.org)'}

WIKI_PAGES = {
    "anh_1613_ninghai": [("zh", "宁海县"), ("en", "Ninghai County")],
    "anh_1613_tiantai": [("zh", "天台山 (浙江)"), ("en", "Mount Tiantai")],
    "anh_1613_yandang": [("zh", "雁荡山"), ("en", "Yandang Mountains")],
    "anh_1616_baiyue": [("zh", "齐云山"), ("en", "Mount Qiyun")],
    "anh_1616_huangshan": [("zh", "黄山"), ("en", "Huangshan")],
    "anh_1616_wuyi": [("zh", "武夷山"), ("en", "Wuyi Mountains")],
    "anh_1618_lushan": [("zh", "庐山"), ("en", "Mount Lu")],
    "anh_1618_huangshan2": [("zh", "天都峰"), ("en", "Huangshan")],
    "anh_1620_jiulihu": [("zh", "仙游县"), ("en", "Putian")],
    "anh_1623_songshan": [("zh", "嵩山"), ("en", "Mount Song"), ("zh", "龙门石窟")],
    "anh_1623_huashan": [("zh", "华山"), ("en", "Mount Hua")],
    "anh_1623_wudang": [("zh", "武当山"), ("en", "Wudang Mountains")],
    "anh_1628_minyou": [("zh", "南靖县"), ("en", "Fujian tulou")],
    "anh_1630_zhangzhou": [("zh", "漳州市"), ("en", "Zhangzhou")],
    "anh_1632_yandang2": [("zh", "大龙湫"), ("en", "Yandang Mountains")],
    "anh_1633_wutaishan": [("zh", "五台山"), ("en", "Mount Wutai")],
    "anh_1633_hengshan": [("zh", "悬空寺"), ("en", "Hanging Temple"), ("zh", "北岳恒山")],
    "anh_1636_jiangyin": [("zh", "江阴市"), ("en", "Jiangyin")],
    "anh_1636_lanxi": [("zh", "兰溪市"), ("en", "Lanxi, Zhejiang")],
    "anh_1636_guifeng": [("zh", "弋阳县"), ("en", "China Danxia")],
    "anh_1637_hengshan_s": [("zh", "衡山"), ("en", "Mount Heng (Hunan)")],
    "anh_1637_xiangjiang_rob": [("zh", "湘江"), ("en", "Xiang River")],
    "anh_1637_guilin_qixing": [("zh", "桂林七星岩"), ("en", "Seven Star Cave"), ("en", "Reed Flute Cave")],
    "anh_1637_yangshuo_li": [("zh", "漓江"), ("en", "Li River (Guangxi)"), ("en", "Yangshuo County")],
    "anh_1637_nanning_jingwen": [("zh", "南宁市"), ("en", "Nanning")],
    "anh_1638_huangguoshu": [("zh", "黄果树瀑布"), ("en", "Huangguoshu Waterfall")],
    "anh_1638_qujing": [("zh", "曲靖市"), ("en", "Qujing"), ("en", "Luoping County")],
    "anh_1638_kunming_xishan": [("zh", "昆明西山"), ("zh", "滇池"), ("en", "Dianchi Lake")],
    "anh_1638_anning_spring": [("zh", "安宁市"), ("en", "Anning, Yunnan")],
    "anh_1638_jianshui_yan": [("zh", "建水县"), ("en", "Jianshui County")],
    "anh_1639_jizushan_1": [("zh", "鸡足山"), ("en", "Mount Jizu")],
    "anh_1639_lijiang_mufu": [("zh", "丽江古城"), ("zh", "长江第一湾"), ("en", "Old Town of Lijiang")],
    "anh_1639_dali_cangshan": [("zh", "苍山"), ("zh", "洱海"), ("en", "Erhai Lake")],
    "anh_1639_tengchong_rehai": [("zh", "腾冲市"), ("en", "Tengchong")],
    "anh_1639_baoshan_starve": [("zh", "保山市"), ("zh", "高黎贡山"), ("en", "Gaoligong Mountains")],
    "anh_1639_jizushan_final": [("zh", "宾川县"), ("en", "Dali City")]
}

BAD_NAME_TOKENS = [
    'map', 'location', 'flag', 'coat', 'seal', 'diagram', 'svg', 'blank', 'locator',
    'chart', 'metro', 'station', 'icon', 'logo', 'commons-logo', 'wikisource',
    'ambox', 'question', 'edit', 'padlock', 'crystal', 'nuvola', 'gnome', 'portal',
    'stub', 'symbol', 'emblem', 'sign', 'plate', 'poster', 'book', 'cover'
]

def fetch_json(url, retries=2):
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=12) as r:
                return json.loads(r.read().decode('utf-8'))
        except Exception as e:
            if '429' in str(e) and attempt < retries:
                time.sleep(2.5 * (attempt + 1))
                continue
            raise

def get_article_images(lang, title):
    # Query all bitmap image filenames embedded in the Wikipedia page, then get their 1440px thumb URLs
    url = (
        f"https://{lang}.wikipedia.org/w/api.php?action=query&titles="
        + urllib.parse.quote(title)
        + "&generator=images&gimlimit=15&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1440&format=json&redirects=1"
    )
    data = fetch_json(url)
    pages = data.get('query', {}).get('pages', {})
    hits = []
    for pid, pinfo in pages.items():
        ftitle = pinfo.get('title', '').replace('File:', '')
        low = ftitle.lower()
        if any(b in low for b in BAD_NAME_TOKENS):
            continue
        ii = pinfo.get('imageinfo', [{}])[0]
        mime = ii.get('mime', '')
        w = ii.get('width', 0)
        h = ii.get('height', 0)
        thumb = ii.get('thumburl') or ii.get('url')
        if mime not in ('image/jpeg', 'image/png', 'image/webp') or not thumb:
            continue
        # Ensure good scenic landscape/portrait dimensions (skip thin strips / tiny icons)
        if w < 700 or h < 420 or (w / max(1, h) > 3.2):
            continue
        meta = ii.get('extmetadata', {})
        lic = meta.get('LicenseShortName', {}).get('value', f'{lang}.wikipedia.org')
        artist = re.sub(r'<[^>]+>', '', meta.get('Artist', {}).get('value', '')).strip()[:36]
        caption = ftitle.rsplit('.', 1)[0].replace('_', ' ')[:58]
        hits.append({
            "url": thumb,
            "caption": caption,
            "license": f"{lic}" + (f" · {artist}" if artist else ""),
            "score": w * h
        })
    hits.sort(key=lambda x: x['score'], reverse=True)
    return hits

# Remove thin/invalid cached files if any (like yandang_3 1440x116)
for fname in os.listdir('frontend/public/assets/photos'):
    if fname.endswith('.jpg'):
        fp = os.path.join('frontend/public/assets/photos', fname)
        try:
            with Image.open(fp) as im:
                if im.height < 300 or im.width / max(1, im.height) > 3.2:
                    os.remove(fp)
                    print(f"Removed thin strip: {fname} ({im.size})")
        except Exception:
            pass

base_manifest = {}
if os.path.exists('data-pipeline/output/photos_manifest.json'):
    with open('data-pipeline/output/photos_manifest.json', encoding='utf-8') as f:
        base_manifest = json.load(f)

galleries_manifest = {}

for aid, wiki_list in WIKI_PAGES.items():
    gallery = []
    p1 = f"frontend/public/assets/photos/{aid}.jpg"
    if os.path.exists(p1):
        gallery.append({
            "url": f"/assets/photos/{aid}.jpg",
            "caption": "核心实景写真",
            "license": base_manifest.get(aid, {}).get("license", "Wikipedia / Wikimedia Commons")
        })

    # Collect already-downloaded valid extra slots first
    existing_slots = []
    for slot in (2, 3, 4):
        fp = f"frontend/public/assets/photos/{aid}_{slot}.jpg"
        if os.path.exists(fp) and os.path.getsize(fp) > 12000:
            existing_slots.append((slot, fp))

    if len(existing_slots) >= 2:
        for slot, fp in existing_slots:
            gallery.append({
                "url": f"/assets/photos/{aid}_{slot}.jpg",
                "caption": f"风光实景图 {slot}",
                "license": "Wikimedia Commons · 开源实景图库"
            })
        galleries_manifest[aid] = gallery
        print(f"CACHED {aid:25s} -> {len(gallery)} photos", flush=True)
        continue

    candidates = []
    seen = set()
    for lang, title in wiki_list:
        try:
            hits = get_article_images(lang, title)
            for h in hits:
                if h['url'] not in seen:
                    seen.add(h['url'])
                    candidates.append(h)
        except Exception as e:
            print(f"WARN {aid} ({lang}:{title}): {e}", flush=True)
        time.sleep(0.35)
        if len(candidates) >= 6:
            break

    # Fill slots 2..4
    slot = 2
    for cand in candidates:
        if slot > 4:
            break
        out_fp = f"frontend/public/assets/photos/{aid}_{slot}.jpg"
        if os.path.exists(out_fp) and os.path.getsize(out_fp) > 12000:
            gallery.append({
                "url": f"/assets/photos/{aid}_{slot}.jpg",
                "caption": cand["caption"],
                "license": cand["license"]
            })
            slot += 1
            continue
        try:
            req = urllib.request.Request(cand['url'], headers=HEADERS)
            with urllib.request.urlopen(req, timeout=14) as r:
                raw = r.read()
            im = Image.open(io.BytesIO(raw)).convert('RGB')
            if im.width < 500 or im.height < 350 or (im.width / max(1, im.height) > 3.2):
                continue
            im.thumbnail((1440, 1080), Image.Resampling.LANCZOS)
            im.save(out_fp, 'JPEG', quality=86, optimize=True)
            gallery.append({
                "url": f"/assets/photos/{aid}_{slot}.jpg",
                "caption": cand["caption"],
                "license": cand["license"]
            })
            print(f"HD   {aid}_{slot}.jpg | {im.width}x{im.height} | {cand['caption'][:30]}", flush=True)
            slot += 1
        except Exception as e:
            print(f"ERR  {aid}_{slot}: {e}", flush=True)
        time.sleep(0.2)

    galleries_manifest[aid] = gallery
    print(f"DONE {aid:25s} -> {len(gallery)} photos", flush=True)

with open('data-pipeline/output/galleries_manifest.json', 'w', encoding='utf-8') as f:
    json.dump(galleries_manifest, f, ensure_ascii=False, indent=2)

for path in ['data-pipeline/output/anchors.geojson', 'frontend/public/data/anchors.geojson']:
    with open(path, encoding='utf-8') as f:
        geo = json.load(f)
    for feat in geo['features']:
        aid = feat['properties']['id']
        if aid in galleries_manifest and galleries_manifest[aid]:
            feat['properties']['modernComparison']['gallery'] = galleries_manifest[aid]
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(geo, f, ensure_ascii=False, indent=2)

total_photos = sum(len(v) for v in galleries_manifest.values())
print(f"\nALL DONE! Total HD photos across 36 landmarks: {total_photos}", flush=True)
