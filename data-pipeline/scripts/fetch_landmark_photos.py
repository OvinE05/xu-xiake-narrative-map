import urllib.request
import urllib.parse
import json
import os
import io
from concurrent.futures import ThreadPoolExecutor, as_completed
from PIL import Image

os.makedirs('frontend/public/assets/photos', exist_ok=True)

LANDMARK_QUERIES = {
    "anh_1613_ninghai": ["宁海县", "Ninghai County", "Qiantong"],
    "anh_1613_tiantai": ["天台山 (浙江)", "Guoqing Temple", "Mount Tiantai"],
    "anh_1613_yandang": ["雁荡山", "Yandang Mountains"],
    "anh_1616_baiyue": ["齐云山", "Qiyun Mountain"],
    "anh_1616_huangshan": ["黄山", "Huangshan"],
    "anh_1616_wuyi": ["武夷山", "Wuyi Mountains"],
    "anh_1618_lushan": ["庐山", "Mount Lu"],
    "anh_1618_huangshan2": ["莲花峰 (黄山)", "Tiandu Peak", "Huangshan"],
    "anh_1620_jiulihu": ["九鲤湖", "Jiuli Lake", "Xianyou", "Putian"],
    "anh_1623_songshan": ["嵩山", "Mount Song", "Shaolin Monastery"],
    "anh_1623_huashan": ["华山", "Mount Hua"],
    "anh_1623_wudang": ["武当山", "Wudang Mountains"],
    "anh_1628_minyou": ["南靖县", "Nanjing Tulou", "Jiulong River"],
    "anh_1630_zhangzhou": ["漳州", "Zhangzhou"],
    "anh_1632_yandang2": ["大龙湫", "Dalongqiu", "Yandang Mountain"],
    "anh_1633_wutaishan": ["五台山", "Mount Wutai"],
    "anh_1633_hengshan": ["悬空寺", "Mount Heng (Shanxi)", "Hanging Temple"],
    "anh_1636_jiangyin": ["江阴", "Jiangyin", "Xu Xiake"],
    "anh_1636_lanxi": ["兰溪", "Lanxi", "Jinhua"],
    "anh_1636_guifeng": ["弋阳龟峰", "Mount Guifeng", "Danxia Jiangxi", "Shangrao"],
    "anh_1637_hengshan_s": ["衡山", "Mount Heng (Hunan)"],
    "anh_1637_xiangjiang_rob": ["湘江", "Xiang River", "Hengyang"],
    "anh_1637_guilin_qixing": ["七星岩 (桂林)", "Seven Star Park", "Guilin cave"],
    "anh_1637_yangshuo_li": ["漓江", "Li River", "Yangshuo"],
    "anh_1637_nanning_jingwen": ["南宁", "Nanning", "Qingxiu Mountain"],
    "anh_1638_huangguoshu": ["黄果树瀑布", "Huangguoshu Waterfall"],
    "anh_1638_qujing": ["曲靖", "Qujing", "Pearl River source"],
    "anh_1638_kunming_xishan": ["昆明西山", "Dianchi Lake", "Western Hills Kunming"],
    "anh_1638_anning_spring": ["安宁温泉", "Anning, Yunnan", "Kunming hot spring"],
    "anh_1638_jianshui_yan": ["建水", "Jianshui County", "Swallow Cave Jianshui"],
    "anh_1639_jizushan_1": ["鸡足山", "Mount Jizu", "Binchuan"],
    "anh_1639_lijiang_mufu": ["木府", "Old Town of Lijiang", "First Bend of Yangtze"],
    "anh_1639_dali_cangshan": ["苍山 (云南)", "Erhai Lake", "Cangshan"],
    "anh_1639_tengchong_rehai": ["腾冲热海", "Tengchong", "Rehai Tengchong"],
    "anh_1639_baoshan_starve": ["保山", "Baoshan, Yunnan", "Gaoligong Mountains"],
    "anh_1639_jizushan_final": ["鸡足山", "Jizu Mountain", "Dali Yunnan"]
}

HEADERS = {'User-Agent': 'XuXiakeNewMediaMap/1.0 (Educational Cartography Project)'}

def fetch_json(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=8) as r:
        return json.loads(r.read().decode('utf-8'))

def try_wikipedia_image(lang, title):
    url = (
        f"https://{lang}.wikipedia.org/w/api.php?action=query&titles="
        + urllib.parse.quote(title)
        + "&prop=pageimages&piprop=thumbnail|name&pithumbsize=900&format=json&redirects=1"
    )
    data = fetch_json(url)
    pages = data.get('query', {}).get('pages', {})
    for pid, pinfo in pages.items():
        if int(pid) < 0:
            continue
        thumb = pinfo.get('thumbnail', {}).get('source')
        img_name = pinfo.get('pageimage')
        if thumb and not thumb.lower().endswith('.svg'):
            return thumb, img_name, f"{lang}.wikipedia.org/wiki/{title}"
    return None, None, None

def try_commons_search(query):
    url = (
        "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6"
        "&gsrsearch=" + urllib.parse.quote(query + " filetype:bitmap")
        + "&gsrlimit=5&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=900&format=json"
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
            if any(bad in low for bad in ['map', 'location', 'flag', 'coat', 'seal', 'chart', 'diagram', 'svg', 'locator', 'blank']):
                continue
            meta = ii.get('extmetadata', {})
            lic = meta.get('LicenseShortName', {}).get('value', 'Wikimedia Commons')
            return thumb, title, f"Wikimedia Commons ({lic})"
    return None, None, None

def process_one(aid, queries):
    out_path = f"frontend/public/assets/photos/{aid}.jpg"
    found_url = None
    found_title = None
    found_src = None

    for q in queries:
        for fn in (
            lambda x: try_wikipedia_image('zh', x),
            lambda x: try_wikipedia_image('en', x),
            lambda x: try_commons_search(x),
        ):
            try:
                u, t, s = fn(q)
                if u:
                    found_url, found_title, found_src = u, t, s
                    break
            except Exception:
                continue
        if found_url:
            break

    if not found_url:
        return aid, None

    try:
        # Skip re-downloading image file if already saved and valid (>8KB), just return manifest
        if os.path.exists(out_path) and os.path.getsize(out_path) > 8000:
            with Image.open(out_path) as im:
                w, h = im.size
            return aid, {
                "localUrl": f"/assets/photos/{aid}.jpg",
                "sourceUrl": found_url,
                "sourceTitle": found_title,
                "license": found_src,
                "size": [w, h]
            }
        req = urllib.request.Request(found_url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=12) as r:
            raw = r.read()
        im = Image.open(io.BytesIO(raw)).convert('RGB')
        im.thumbnail((840, 630), Image.Resampling.LANCZOS)
        im.save(out_path, 'JPEG', quality=84, optimize=True)
        return aid, {
            "localUrl": f"/assets/photos/{aid}.jpg",
            "sourceUrl": found_url,
            "sourceTitle": found_title,
            "license": found_src,
            "size": [im.width, im.height]
        }
    except Exception as e:
        print(f"ERR  {aid}: {e}", flush=True)
        return aid, None

manifest = {}
with ThreadPoolExecutor(max_workers=6) as ex:
    futs = {ex.submit(process_one, aid, qs): aid for aid, qs in LANDMARK_QUERIES.items()}
    for fut in as_completed(futs):
        aid, info = fut.result()
        if info:
            manifest[aid] = info
            print(f"OK   {aid:26s} | {info['size']} | {info['license']}", flush=True)
        else:
            print(f"MISS {aid:26s}", flush=True)

with open('data-pipeline/output/photos_manifest.json', 'w', encoding='utf-8') as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)

print(f"\nManifest complete: {len(manifest)} / {len(LANDMARK_QUERIES)}", flush=True)
