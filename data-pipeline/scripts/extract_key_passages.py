import os, re

def search_snippets(filename, keywords, context=120):
    with open(f'data-pipeline/raw/{filename}.txt', encoding='utf-8') as f:
        t = f.read()
    print(f'=== {filename} ===')
    for kw in keywords:
        for m in re.finditer(kw, t):
            s = max(0, m.start() - 40)
            e = min(len(t), m.end() + context)
            snippet = t[s:e].replace('\n', ' ')
            print(f'  [{kw}] ...{snippet}...')
            break

# 1. Print full 溯江紀源
with open('data-pipeline/raw/溯江紀源.txt', encoding='utf-8') as f:
    print('=== 溯江紀源 (FULL) ===')
    print(f.read())
    print()

# 2. Search companion / event / famous landmarks across long diaries
search_snippets('浙遊日記', ['丙子', '靜聞', '蘭溪', '金華'])
search_snippets('江右遊日記', ['戊寅', '丙子', '龜峰', '麻姑'])
search_snippets('楚遊日記', ['湘江', '盜', '靜聞', '衡嶽', '南嶽', '祝融'])
search_snippets('粵西遊日記一', ['七星', '灕', '靜聞', '鐘乳', '伏流'])
search_snippets('粵西遊日記二', ['靜聞', '南寧', '崇善', '病'])
search_snippets('粵西遊日記三', ['靜聞', '南寧', '死', '逝', '骨'])
search_snippets('粵西遊日記四', ['靜聞', '南丹', '真仙'])
search_snippets('黔遊日記一', ['白水', '瀑', '黃果', '打狗'])
search_snippets('黔遊日記二', ['盤江', '白水', '關索'])
search_snippets('滇遊日記一', ['曲靖', '平彝', '沾益'])
search_snippets('滇遊日記二', ['太華', '滇池', '碧玉泉', '溫泉', '安寧'])
search_snippets('滇遊日記三', ['顏洞', '阿迷', '建水', '臨安'])
search_snippets('滇遊日記五', ['雞足', '悉檀', '靜聞', '木公'])
search_snippets('滇遊日記六', ['麗江', '木增', '金沙', '石鼓'])
search_snippets('滇遊日記七', ['麗江', '金沙', '顧'])
search_snippets('滇遊日記八', ['大理', '蒼山', '洱海', '點蒼'])
search_snippets('滇遊日記九', ['永昌', '瀾滄', '怒江', '保山'])
search_snippets('滇遊日記十', ['騰越', '火山', '硫', '熱', '沸', '打鷹'])
search_snippets('滇遊日記十一', ['騰越', '硫', '湯', '温泉', '溫泉'])
search_snippets('滇遊日記十二', ['雞足', '悉檀', '靜聞', '瘞'])
search_snippets('滇遊日記十三', ['顧', '叛', '盜', '悉檀', '雞山'])
