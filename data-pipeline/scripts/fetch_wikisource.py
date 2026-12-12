import urllib.request
import urllib.parse
import json
import os
import re
import time

os.makedirs('data-pipeline/raw', exist_ok=True)
pages = [
    '遊天台山日記', '遊雁宕山日記', '遊白嶽山日記', '遊黃山日記', '遊武彜山日記',
    '遊廬山日記', '後遊黃山日記', '遊九鯉湖日記', '遊嵩山日記', '遊太華山日記',
    '遊太和山日記', '閩遊日記', '後閩遊日記', '後遊天台山日記', '後遊雁宕山日記',
    '遊五台山日記', '遊恒山日記',
    '浙遊日記', '江右遊日記', '楚遊日記',
    '粵西遊日記一', '粵西遊日記二', '粵西遊日記三', '粵西遊日記四',
    '黔遊日記一', '黔遊日記二',
    '滇遊日記一', '滇遊日記二', '滇遊日記三', '滇遊日記四', '滇遊日記五',
    '滇遊日記六', '滇遊日記七', '滇遊日記八', '滇遊日記九', '滇遊日記十',
    '滇遊日記十一', '滇遊日記十二', '滇遊日記十三',
    '溯江紀源', '盤江考', '麗江紀略', '雞山志略一', '遊太華山記', '遊顏洞記'
]

def clean_wikitext(wt: str) -> str:
    wt = re.sub(r'<ref[^>]*>.*?</ref>', '', wt, flags=re.S)
    wt = re.sub(r'\{\{header2?.*?\}\}', '', wt, flags=re.S)
    wt = re.sub(r'\{\{YL\|([^|}]+)(?:\|[^}]*)?\}\}', r'\1', wt)
    wt = re.sub(r'\{\{\*\|.*?\}\}', '', wt, flags=re.S)
    wt = re.sub(r'\{\{[^}]*\}\}', '', wt, flags=re.S)
    wt = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]+)\]\]', r'\1', wt)
    wt = re.sub(r'<[^>]+>', '', wt)
    wt = re.sub(r'Category:.*', '', wt)
    wt = re.sub(r'^=+(.*?)=+$', r'\1', wt, flags=re.M)
    wt = re.sub(r'\n{3,}', '\n\n', wt)
    return wt.strip()

meta = []
for i in range(0, len(pages), 5):
    batch = pages[i:i+5]
    titles = '|'.join([f'徐霞客遊記/{p}' for p in batch])
    url = 'https://zh.wikisource.org/w/api.php?action=query&titles=' + urllib.parse.quote(titles) + '&prop=revisions&rvprop=content&format=json'
    req = urllib.request.Request(url, headers={'User-Agent': 'XiakeMapResearch/1.0'})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.loads(r.read().decode('utf-8'))
        for pid, pinfo in data['query']['pages'].items():
            title = pinfo['title'].split('/', 1)[1]
            raw_wt = pinfo['revisions'][0]['*']
            ym = re.search(r'\|year=([^\n|]*)', raw_wt)
            yls = re.findall(r'\{\{YL\|([^|}]+)\|([^}]+)\}\}', raw_wt)
            cleaned = clean_wikitext(raw_wt)
            with open(f'data-pipeline/raw/{title}.txt', 'w', encoding='utf-8') as f:
                f.write(cleaned)
            meta.append({
                'title': title,
                'header_year': ym.group(1).strip() if ym else '',
                'yl_tags': yls[:3],
                'char_count': len(re.sub(r'\s+', '', cleaned))
            })
    time.sleep(0.2)

with open('data-pipeline/raw/corpus_meta.json', 'w', encoding='utf-8') as f:
    json.dump(meta, f, ensure_ascii=False, indent=2)

for m in sorted(meta, key=lambda x: pages.index(x['title'])):
    print(f"{m['title']:12s} | hdr_yr={m['header_year']:6s} | yl={m['yl_tags']} | chars={m['char_count']}")
