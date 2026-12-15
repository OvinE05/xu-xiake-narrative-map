"""核对站点图录，按文件名编目。默认只检查，--write 同步清单和前后端数据。

运行依赖 Pillow。只比较同站图片的像素，不重编码或删除源图，不改动许可。
"""

import argparse
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageStat


ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "data-pipeline" / "output"
PUBLIC = ROOT / "frontend" / "public"
MANIFEST = OUTPUT / "galleries_manifest.json"

# 键为原文件编号，第 1 张不带后缀。逐图核对题名，顺序亦为展示次序。
# 部分图录只有所在地区的资料，不能把它们当作对应古迹的照片。
CATALOG = {
    "1613_ninghai": {2: "旧图 · 《宁海县志》城池坊巷图", 1: "区域风貌 · 宁海县城街景", 3: "旧图 · 县署图附典史署"},
    "1613_tiantai": {1: "天台山的岩峰", 2: "山崖下的院落", 3: "旧影 · 殿前香炉", 4: "旧影 · 石径与石灯"},
    "1613_yandang": {1: "雁荡山的石峰", 3: "古画 · 山水长卷", 4: "区域风貌 · 山麓街道"},
    "1616_baiyue": {1: "齐云山石刻造像", 2: "齐云山殿宇"},
    "1616_huangshan": {1: "黄山石峰与松林", 2: "远眺黄山云海", 3: "雪后山谷", 4: "云雾中的峰影"},
    "1616_wuyi": {1: "武夷山九曲溪", 2: "俯瞰溪流转弯处", 3: "溪畔石壁", 4: "从水面看两岸山峰"},
    "1618_lushan": {1: "庐山云雾", 3: "山脊的层状岩石", 4: "峡谷溪流"},
    "1618_huangshan2": {1: "黄山登山石阶", 2: "摩崖题刻「探奇」", 3: "莲花峰与玉屏峰", 4: "黄山石峰与崖松"},
    "1620_jiulihu": {1: "区域风貌 · 仙游汽车站"},
    "1623_songshan": {2: "嵩山崖间寺院", 3: "区域风貌 · 少林景区入口", 4: "嵩山书册崖"},
    "1623_huashan": {3: "华山群峰与山道", 2: "华山下棋亭", 4: "雪中登山梯道", 1: "林间望华山"},
    "1623_wudang": {3: "武当山雪景", 2: "武当山三清殿", 4: "临水园林"},
    "1628_minyou": {2: "区域风貌 · 南靖土楼群", 3: "区域风貌 · 步云楼门", 4: "区域风貌 · 土楼内院"},
    "1630_zhangzhou": {1: "区域风貌 · 漳州桥梁", 2: "区域风貌 · 渔港与船队"},
    "1632_yandang2": {1: "雁荡山崖壁飞瀑", 2: "从灵岩俯瞰山谷", 3: "雁荡山灵峰", 4: "古画 · 钱维城绘雁荡山"},
    "1633_wutaishan": {2: "五台山雪岭与山谷", 3: "五台山寺院"},
    "1633_hengshan": {1: "恒山悬空寺", 2: "悬空寺摩崖题刻「壮观」", 3: "悬空寺文物保护碑", 4: "悬空寺栈道与岩壁"},
    "1636_jiangyin": {1: "区域风貌 · 江阴长江大桥", 2: "旧图 · 1840 年江阴城图"},
    "1636_lanxi": {1: "兰溪山城与古塔", 2: "兰溪江桥夜景", 3: "区域风貌 · 雨中街道", 4: "区域风貌 · 兰溪城区"},
    "1636_guifeng": {3: "弋阳龟峰", 2: "区域风貌 · 弋阳南岩石窟", 4: "区域风貌 · 弋阳叠山书院一带", 1: "区域风貌 · 上饶城区"},
    "1637_hengshan_s": {2: "南岳衡山群峰", 3: "南岳大庙正殿"},
    "1637_xiangjiang_rob": {1: "示意图 · 湘江流域", 2: "沿江风貌 · 湘江桥梁", 3: "沿江风貌 · 湘江长沙段"},
    "1637_guilin_qixing": {1: "七星岩洞内钟乳石", 2: "区域风貌 · 漓江峰林", 3: "区域风貌 · 桂林七星公园"},
    "1637_yangshuo_li": {1: "漓江峰林倒影", 2: "漓江弯道上的船队", 3: "漓江船尾的灶台", 4: "江滩与两岸峰林"},
    "1637_nanning_jingwen": {1: "区域风貌 · 南宁城区", 3: "区域风貌 · 广西民族博物馆"},
    "1638_huangguoshu": {4: "黄果树瀑布", 2: "俯瞰瀑顶与潭水", 3: "黄果树瀑布与下游河谷"},
    "1638_qujing": {1: "区域风貌 · 曲靖城区", 3: "区域风貌 · 罗平油菜花田"},
    "1638_kunming_xishan": {4: "滇池湖岸与远山", 2: "滇池索道", 3: "卫星影像 · 滇池", 1: "区域风貌 · 昆明铁路沿线"},
    "1638_anning_spring": {1: "黑白照片 ·「天下第一汤」泉池", 2: "区域风貌 · 安宁夜景"},
    "1638_jianshui_yan": {1: "区域风貌 · 建水城区", 2: "区域风貌 · 建水双龙桥", 3: "区域风貌 · 建水曲江镇"},
    "1639_jizushan_1": {2: "区域风貌 · 鸡足山殿宇与白塔"},
    "1639_lijiang_mufu": {1: "丽江木府正门", 2: "区域风貌 · 丽江古城水巷", 3: "区域风貌 · 白沙街巷", 4: "区域风貌 · 大研商铺"},
    "1639_dali_cangshan": {1: "洱海湖面与远山", 3: "洱海岸边的鸬鹚", 4: "洱海渔舟"},
    "1639_tengchong_rehai": {3: "腾冲热海大滚锅", 1: "腾冲地热蒸食", 4: "腾冲火山群景区", 2: "区域风貌 · 北海湿地日落"},
    "1639_baoshan_starve": {3: "区域风貌 · 保山玉皇阁"},
    "1639_jizushan_final": {1: "区域风貌 · 宾川县城", 2: "区域风貌 · 大理古城夜景", 3: "区域风貌 · 大理崇圣寺三塔", 4: "区域风貌 · 冬日洱海"},
}


def sample(url):
    with Image.open(PUBLIC / url.lstrip("/")) as image:
        return image.convert("RGB").resize((96, 96), Image.Resampling.LANCZOS)


def distance(a, b):
    return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3


def curate(anchor_id, entries):
    names = CATALOG[anchor_id.removeprefix("anh_")]
    by_url = {item["url"]: item for item in entries}
    photos = {url: sample(url) for url in by_url}
    result = []
    # 优先保留有明确署名的版本。只有人工核过且像素接近的同站副本才能跳过。
    for number, caption in names.items():
        suffix = "" if number == 1 else f"_{number}"
        url = f"/assets/photos/{anchor_id}{suffix}.jpg"
        if any(distance(photos[url], photos[prev["url"]]) < 4 for prev in result):
            raise ValueError(f"Review possible duplicate in catalog: {url}")
        result.append({**by_url.pop(url), "caption": caption})
    for url in by_url:
        difference = min(distance(photos[url], photos[item["url"]]) for item in result)
        if difference >= 4:
            raise ValueError(f"Review uncatalogued photo: {url}")
        print(f"Near duplicate: {url} (mean RGB difference {difference:.2f}/255)")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="应用编目结果")
    args = parser.parse_args()
    before = json.loads(MANIFEST.read_bytes())
    curated = {key: curate(key, entries) for key, entries in before.items()}
    updates = {MANIFEST: curated}
    for path in [OUTPUT / "anchors.geojson", PUBLIC / "data" / "anchors.geojson"]:
        data = json.loads(path.read_bytes())
        for feature in data["features"]:
            aid = feature["id"]
            comparison = feature["properties"]["modernComparison"]
            if comparison["gallery"] not in (before[aid], curated[aid]):
                raise ValueError(f"Gallery has independent edits: {path}, {aid}")
            comparison["gallery"] = curated[aid]
        updates[path] = data

    print(f"{len(curated)} stops, {sum(map(len, curated.values()))} images")
    for path, obj in updates.items():
        payload = json.dumps(obj, ensure_ascii=False, indent=2).encode()
        if json.loads(path.read_bytes()) == obj:
            continue
        if not args.write:
            raise SystemExit("Pending changes, use --write to update.")
        path.write_bytes(payload)


if __name__ == "__main__":
    main()
