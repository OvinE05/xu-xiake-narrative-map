import json
import os
import re

os.makedirs('data-pipeline/output', exist_ok=True)
os.makedirs('docs', exist_ok=True)

def load_raw(title):
    with open(f'data-pipeline/raw/{title}.txt', encoding='utf-8') as f:
        return f.read()

def extract_exact(title, start_marker, length=110, end_char='。'):
    txt = re.sub(r'\s+', '', load_raw(title))
    idx = txt.find(start_marker)
    if idx == -1:
        raise ValueError(f"Marker not found in {title}: {start_marker}")
    sub = txt[idx:idx+length+60]
    # Trim neatly at sentence end after min length
    end_idx = sub.find(end_char, min(len(sub)-1, int(length*0.65)))
    if end_idx != -1:
        return sub[:end_idx+1]
    return sub[:length]

# Build 35 curated, verified AnchorPoints
anchors_spec = [
    # === Phase 1: 东南名山与中岳初探 (1613-1623) ===
    {
        "id": "anh_1613_ninghai",
        "sequence": 1,
        "coordinates": [121.4210, 29.2885],
        "precision": "county_center",
        "ancientName": "寧海西門",
        "modernName": "浙江宁波宁海县西门（今中国旅游日发祥地）",
        "coordSource": "宁海县城西门历史城区参考中心点（WGS84）",
        "year": 1613,
        "ganzhiDate": "癸丑年三月晦（1613年5月19日）",
        "essayTitle": "《遊天台山日記》",
        "originalQuote": extract_exact("遊天台山日記", "癸丑之三月晦，自寧海出西門", 70),
        "xiakeObservation": "三月晦日天气放晴，从宁海西门启程，三十里至梁隍山宿。",
        "modernGeoScience": "浙东丘陵沿海低山过渡带，自宁海西门向西南跨越天台山余脉进入曹娥江—椒江分水岭。",
        "modernComparison": {
            "scenicOrTransport": "今宁海西门遗址公园及徐霞客大道；2011年国务院将此启程日（5月19日）定为「中国旅游日」。",
            "imageLicense": "公开历史地标信息（无第三方侵权图）"
        },
        "phase": "phase1_mountains",
        "categories": ["famous_mountain", "human_story"],
        "elevationMeters": 35,
        "companion": "alone",
        "eventBadge": "none",
        "audioAmbience": "mountain_wind",
        "modernTranslation": "崇祯前的万历癸丑年三月最后一天，我从宁海西门出发。天高云散、阳光明朗，人的心意和山川风光都带着欣喜的神态。",
        "cameraPreset": {"zoom": 10.5, "pitch": 45, "bearing": -20}
    },
    {
        "id": "anh_1613_tiantai",
        "sequence": 2,
        "coordinates": [121.0830, 29.2280],
        "precision": "exact_poi",
        "ancientName": "天台山（石樑、華頂）",
        "modernName": "浙江台州天台县天台山景区",
        "coordSource": "天台山石梁飞瀑/华顶峰核心景区中心点（WGS84）",
        "year": 1613,
        "ganzhiDate": "癸丑年四月初一—初八日",
        "essayTitle": "《遊天台山日記》",
        "originalQuote": extract_exact("遊天台山日記", "自奉化來，雖越嶺數重", 110),
        "xiakeObservation": "雨后初霁沿山脊攀登，详记杜鹃花发、松风泉声与石梁飞瀑地形。",
        "modernGeoScience": "中生代火山岩构成的断块中山地貌，主峰华顶山海拔1138米，花岗岩与流纹岩节理发育形成石梁与跌水瀑布。",
        "modernComparison": {
            "scenicOrTransport": "国家5A级景区天台山，甬台温高速及杭台高铁天台山站直达。",
            "imageLicense": "地理与景区公开资料"
        },
        "phase": "phase1_mountains",
        "categories": ["famous_mountain"],
        "elevationMeters": 1138,
        "companion": "local_guide",
        "eventBadge": "none",
        "audioAmbience": "mountain_wind",
        "modernTranslation": "从奉化过来虽然翻过几道山岭，都是沿着山脚走；到这里迂回攀登，全都在山脊上。雨后刚放晴，泉水声与山色不断变化，翠绿丛中山杜鹃盛开，令人忘记攀登的辛苦。",
        "cameraPreset": {"zoom": 11.2, "pitch": 55, "bearing": 15}
    },
    {
        "id": "anh_1613_yandang",
        "sequence": 3,
        "coordinates": [121.0667, 28.3667],
        "precision": "exact_poi",
        "ancientName": "雁宕山（靈峰、大龍湫）",
        "modernName": "浙江温州乐清市雁荡山景区",
        "coordSource": "雁荡山灵峰与大龙湫景区中心坐标（WGS84）",
        "year": 1613,
        "ganzhiDate": "癸丑年四月初九—十五日",
        "essayTitle": "《遊雁宕山日記》",
        "originalQuote": extract_exact("遊雁宕山日記", "一轉山腋，兩壁峭立亙天", 105),
        "xiakeObservation": "细致刻画锐峰峭壁形态（如削如攒、如駢筍、如挺芝）及灵峰洞、大龙湫瀑。",
        "modernGeoScience": "白垩纪破火山口流纹质火山岩地貌，垂直柱状节理经流水侵蚀切割成锋刃、陡壁与百米高瀑（百岗尖1108米）。",
        "modernComparison": {
            "scenicOrTransport": "世界地质公园、国家5A级景区，温福铁路雁荡山站即达。",
            "imageLicense": "地理与景区公开资料"
        },
        "phase": "phase1_mountains",
        "categories": ["famous_mountain"],
        "elevationMeters": 1108,
        "companion": "local_guide",
        "eventBadge": "none",
        "audioAmbience": "mountain_wind",
        "modernTranslation": "刚绕过山腰，两侧绝壁直插天际，险峰层叠交错，有的像削出来，有的像聚拢在一起，像并排的竹笋、挺立的灵芝、直立的毛笔。",
        "cameraPreset": {"zoom": 11.5, "pitch": 58, "bearing": -30}
    },
    {
        "id": "anh_1616_baiyue",
        "sequence": 4,
        "coordinates": [118.0325, 29.8083],
        "precision": "exact_poi",
        "ancientName": "白嶽（齊雲山）",
        "modernName": "安徽黄山休宁县齐云山",
        "coordSource": "齐云山主峰景区WGS84坐标",
        "year": 1616,
        "ganzhiDate": "丙辰年正月二十六—二十七日",
        "essayTitle": "《遊白嶽山日記》",
        "originalQuote": extract_exact("遊白嶽山日記", "冒雪躡冰，二里，過天門", 95),
        "xiakeObservation": "冒冰雪夜登白岳，记录冰花玉树与道教丹霞崖洞景观。",
        "modernGeoScience": "典型白垩纪红色砂砾岩丹霞地貌（海拔约585米），水平岩层经风化崩塌形成石门、石桥与崖穴。",
        "modernComparison": {
            "scenicOrTransport": "国家级风景名胜区齐云山，距黄山北站约30分钟车程。",
            "imageLicense": "公开资料"
        },
        "phase": "phase1_mountains",
        "categories": ["famous_mountain"],
        "elevationMeters": 585,
        "companion": "local_guide",
        "eventBadge": "none",
        "audioAmbience": "temple_bell",
        "modernTranslation": "冒着大雪踩着冰凌上山二里，经过天门进入榔梅庵。雪后满山冰花玉树，一片银白世界。",
        "cameraPreset": {"zoom": 11.5, "pitch": 50, "bearing": 10}
    },
    {
        "id": "anh_1616_huangshan",
        "sequence": 5,
        "coordinates": [118.1556, 30.1258],
        "precision": "exact_poi",
        "ancientName": "黃山（蓮花峰、湯口）",
        "modernName": "安徽黄山市黄山风景区莲花峰",
        "coordSource": "黄山莲花峰核心坐标（WGS84）",
        "year": 1616,
        "ganzhiDate": "丙辰年二月初三—初七日",
        "essayTitle": "《遊黃山日記》",
        "originalQuote": extract_exact("遊黃山日記", "池前臨溪，後倚壁，三面石甃", 90),
        "xiakeObservation": "从汤口踏雪入山，观察温泉水泡涌出与“药臼”壶穴，并冒雪攀登天都、莲花诸峰。",
        "modernGeoScience": "燕山期花岗岩断块山，主峰莲花峰海拔1864.8米，发育花岗岩峰林、冰川/流水侵蚀槽谷与断裂带温泉。",
        "modernComparison": {
            "scenicOrTransport": "世界文化与自然双遗产黄山风景区，合福高铁黄山北站直通。",
            "imageLicense": "公开资料"
        },
        "phase": "phase1_mountains",
        "categories": ["famous_mountain"],
        "elevationMeters": 1865,
        "companion": "local_guide",
        "eventBadge": "none",
        "audioAmbience": "mountain_wind",
        "modernTranslation": "汤泉池前面临着溪流，后面背靠石壁，三面用石头砌成，池水深三尺，池底气泡汩汩冒出，泉气清香。",
        "cameraPreset": {"zoom": 11.8, "pitch": 60, "bearing": 25}
    },
    {
        "id": "anh_1616_wuyi",
        "sequence": 6,
        "coordinates": [117.9530, 27.6410],
        "precision": "exact_poi",
        "ancientName": "武彝山（九曲溪）",
        "modernName": "福建南平武夷山市九曲溪景区",
        "coordSource": "武夷山九曲溪天游峰一带（WGS84）",
        "year": 1616,
        "ganzhiDate": "丙辰年二月二十一—二十三日",
        "essayTitle": "《遊武彜山日記》",
        "originalQuote": extract_exact("遊武彜山日記", "順流三十里，見溪邊一峰橫欹", 115),
        "xiakeObservation": "逆流详考九曲溪曲折左右崖壁峰峦（大王峰、玉女峰、铁板嶂），首绘九曲序列空间关系。",
        "modernGeoScience": "中生代红层盆地发育的幼年期丹霞地貌与深切曲流（九曲溪），景区核心峰顶约408米（山脉主峰黄岗山2158米）。",
        "modernComparison": {
            "scenicOrTransport": "世界文化与自然双遗产武夷山国家公园，高铁武夷山北站/南平市站可达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase1_mountains",
        "categories": ["famous_mountain"],
        "elevationMeters": 408,
        "companion": "alone",
        "eventBadge": "none",
        "audioAmbience": "river_rush",
        "modernTranslation": "顺流三十里，看见溪边一座山峰斜倚，一座山峰孤耸：斜倚的是幔亭峰，高耸的是大王峰，旁边入大溪的便是武夷溪。",
        "cameraPreset": {"zoom": 11.4, "pitch": 50, "bearing": -15}
    },
    {
        "id": "anh_1618_lushan",
        "sequence": 7,
        "coordinates": [115.9720, 29.5610],
        "precision": "exact_poi",
        "ancientName": "廬山（石門、天池、五老峰）",
        "modernName": "江西九江庐山市庐山风景区",
        "coordSource": "庐山牯岭/天池/五老峰核心区（WGS84）",
        "year": 1618,
        "ganzhiDate": "戊午年八月十八—二十三日",
        "essayTitle": "《遊廬山日記》",
        "originalQuote": extract_exact("遊廬山日記", "仰見濃霧中雙石屼立，即石門也", 110),
        "xiakeObservation": "攀石门、登天池、探三叠泉与五老峰，记录庐山断崖云雾与瀑泉跌落关系；同年据传曾顺道游九华山（今存《游记》无专篇，仅他篇追述）。",
        "modernGeoScience": "地垒式断块山（汉阳峰1474米），受鄱阳湖水汽抬升多云雾，“天池”为山脊侵蚀洼地积水池。",
        "modernComparison": {
            "scenicOrTransport": "世界文化遗产与世界地质公园庐山，九江站/庐山站接驳换乘上山。",
            "imageLicense": "公开资料"
        },
        "phase": "phase1_mountains",
        "categories": ["famous_mountain"],
        "elevationMeters": 1474,
        "companion": "local_guide",
        "eventBadge": "none",
        "audioAmbience": "mountain_wind",
        "modernTranslation": "抬头看见浓雾中两座巨石高耸对峙，这就是石门。小路沿着石缝进入，俯瞰深涧诸峰直耸而上。",
        "cameraPreset": {"zoom": 11.5, "pitch": 54, "bearing": 35}
    },
    {
        "id": "anh_1618_huangshan2",
        "sequence": 8,
        "coordinates": [118.1700, 30.1350],
        "precision": "exact_poi",
        "ancientName": "黃山（再登天都、蓮花）",
        "modernName": "安徽黄山市黄山天都峰",
        "coordSource": "黄山天都峰核心区（WGS84）",
        "year": 1618,
        "ganzhiDate": "戊午年九月初三—初七日",
        "essayTitle": "《後遊黃山日記》",
        "originalQuote": extract_exact("後遊黃山日記", "因念黃山當生平奇覽，而有奇若此", 105),
        "xiakeObservation": "二次重登黄山，补充前次未探的天都峰侧、九龙潭九级跌水与石罅景观，留下“薄海内外无如徽之黄山”的叹服。",
        "modernGeoScience": "同一山体在不同季节（冬雪 vs 秋红叶）下的垂直生态带与花岗岩节理阶梯状瀑潭对比观察。",
        "modernComparison": {
            "scenicOrTransport": "天都峰与莲花峰实行轮休开放制，九龙瀑位于黄山南麓苦竹溪。",
            "imageLicense": "公开资料"
        },
        "phase": "phase1_mountains",
        "categories": ["famous_mountain"],
        "elevationMeters": 1810,
        "companion": "local_guide",
        "eventBadge": "revisit",
        "audioAmbience": "mountain_wind",
        "modernTranslation": "想到黄山堪称我平生所见的奇观，竟还有如此奇景以前未能探访，这次重游既痛快又惭愧。",
        "cameraPreset": {"zoom": 12.0, "pitch": 62, "bearing": -25}
    },
    {
        "id": "anh_1620_jiulihu",
        "sequence": 9,
        "coordinates": [118.6167, 25.4500],
        "precision": "exact_poi",
        "ancientName": "九鯉湖（九漈）",
        "modernName": "福建莆田仙游县钟山镇九鲤湖",
        "coordSource": "仙游九鲤湖风景区（WGS84）",
        "year": 1620,
        "ganzhiDate": "庚申年五月—六月",
        "essayTitle": "《遊九鯉湖日記》",
        "originalQuote": extract_exact("遊九鯉湖日記", "余志在蜀之峨眉、粵之桂林", 105),
        "xiakeObservation": "开篇即言“母老道远，未能卒游”，随后详考九鲤湖九级瀑布（九漈）水势与深潭石壁。",
        "modernGeoScience": "戴云山余脉火山岩峡谷多级裂点瀑布群（海拔约590米），九级跌水由岩性差异侵蚀形成。",
        "modernComparison": {
            "scenicOrTransport": "国家4A级景区九鲤湖，距莆田站/仙游站约40–50公里。",
            "imageLicense": "公开资料"
        },
        "phase": "phase1_mountains",
        "categories": ["famous_mountain", "human_story"],
        "elevationMeters": 590,
        "companion": "local_guide",
        "eventBadge": "none",
        "audioAmbience": "river_rush",
        "modernTranslation": "我的志向本在四川峨眉、广西桂林以及华山、恒山……然而蜀广关中路途遥远、母亲年迈，暂时无法远游成行。",
        "cameraPreset": {"zoom": 11.5, "pitch": 50, "bearing": 10}
    },
    {
        "id": "anh_1623_songshan",
        "sequence": 10,
        "coordinates": [112.9603, 34.4847],
        "precision": "exact_poi",
        "ancientName": "中嶽嵩山",
        "modernName": "河南郑州登封市嵩山风景区",
        "coordSource": "嵩山太室/少室山参考中心（WGS84）",
        "year": 1623,
        "ganzhiDate": "癸亥年二月十九—二十七日",
        "essayTitle": "《遊嵩山日記》",
        "originalQuote": extract_exact("遊嵩山日記", "余髫年蓄五嶽志，而玄嶽出五嶽上", 110),
        "xiakeObservation": "自郑州入密县至登封，兼探少林、峻极峰、少室山与伊阙龙门。",
        "modernGeoScience": "古老的太古宙—元古宙变质岩与石英岩断块山（峻极峰1492米、连天峰1512米），是研究华北前寒武纪地质的经典剖面。",
        "modernComparison": {
            "scenicOrTransport": "世界地质公园、登封“天地之中”历史建筑群世界文化遗产地。",
            "imageLicense": "公开资料"
        },
        "phase": "phase1_mountains",
        "categories": ["famous_mountain"],
        "elevationMeters": 1492,
        "companion": "alone",
        "eventBadge": "none",
        "audioAmbience": "temple_bell",
        "modernTranslation": "我从少年时就怀有游遍五岳的志向，而对武当玄岳更向往……因母亲年老改变远行计划，先从此道兼游嵩山、华山。",
        "cameraPreset": {"zoom": 11.2, "pitch": 52, "bearing": 0}
    },
    {
        "id": "anh_1623_huashan",
        "sequence": 11,
        "coordinates": [110.0808, 34.4633],
        "precision": "exact_poi",
        "ancientName": "太華山（西嶽華山）",
        "modernName": "陕西渭南华阴市华山风景区",
        "coordSource": "华山南峰（落雁峰）WGS84坐标",
        "year": 1623,
        "ganzhiDate": "癸亥年三月初三—初七日",
        "essayTitle": "《遊太華山日記》",
        "originalQuote": extract_exact("遊太華山日記", "出華陰西門，從小徑西南二十里", 110),
        "xiakeObservation": "从泓峪入山，攀千尺幢、百尺峡、苍龙岭登东西南三峰，并精准记录秦豫界山水格局。",
        "modernGeoScience": "渭河地堑南缘秦岭北麓燕山期花岗岩大断崖（南峰2154.9米），垂直节理塑造了壁立千仞的险峻山势。",
        "modernComparison": {
            "scenicOrTransport": "国家5A级景区华山，郑西高铁华山北站距游客中心约15分钟车程。",
            "imageLicense": "公开资料"
        },
        "phase": "phase1_mountains",
        "categories": ["famous_mountain"],
        "elevationMeters": 2155,
        "companion": "alone",
        "eventBadge": "none",
        "audioAmbience": "mountain_wind",
        "modernTranslation": "出华阴西门走小路二十里进泓峪……两岸峭壁参天对峙，山壁如刀削般犬牙交错，人行其间宛如在江中穿行狭窄水道。",
        "cameraPreset": {"zoom": 12.0, "pitch": 62, "bearing": 180}
    },
    {
        "id": "anh_1623_wudang",
        "sequence": 12,
        "coordinates": [111.0040, 32.4010],
        "precision": "exact_poi",
        "ancientName": "太和山（玄嶽武當）",
        "modernName": "湖北十堰丹江口市武当山",
        "coordSource": "武当山天柱峰金顶坐标（WGS84）",
        "year": 1623,
        "ganzhiDate": "癸亥年三月十一—十四日",
        "essayTitle": "《遊太和山日記》",
        "originalQuote": extract_exact("遊太和山日記", "忽憶日已清明，不勝景物悴情", 95),
        "xiakeObservation": "登天柱峰金顶、游南岩紫霄宫，详察山谷积雪与春风物候差异，最终带太和榔梅急归为老母祝寿。",
        "modernGeoScience": "秦岭东延大巴山系武当山隆起带（天柱峰1612米），变质岩峰林形成孤耸锥状金顶。",
        "modernComparison": {
            "scenicOrTransport": "世界文化遗产武当山古建筑群，汉十高铁武当山西站直达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase1_mountains",
        "categories": ["famous_mountain", "human_story"],
        "elevationMeters": 1612,
        "companion": "alone",
        "eventBadge": "none",
        "audioAmbience": "temple_bell",
        "modernTranslation": "忽然想起已是清明时节，不禁触景思亲。于是自草店动身赶路二十四天，在浴佛节后一天回到家中，以武当山榔梅为老母亲祝寿。",
        "cameraPreset": {"zoom": 11.6, "pitch": 56, "bearing": -20}
    },

    # === Phase 2: 闽游重访与北国名山 (1628-1635) ===
    {
        "id": "anh_1628_minyou",
        "sequence": 13,
        "coordinates": [117.3610, 24.5130],
        "precision": "county_center",
        "ancientName": "南靖、永安（閩遊）",
        "modernName": "福建漳州南靖县—漳平—永安一带",
        "coordSource": "南靖县/漳州水系考订中心（WGS84）",
        "year": 1628,
        "ganzhiDate": "戊辰年二月二十日—三月",
        "essayTitle": "《閩遊日記》",
        "originalQuote": extract_exact("閩遊日記", "溪自南平來，至南靖六十里", 85),
        "xiakeObservation": "沿闽江支流南下永安、漳州，对比九龙江东西二溪会流与入海路径，追问水系正源。",
        "modernGeoScience": "闽中戴云山—博平岭构造峡谷与九龙江水系（北溪与西溪汇流后经海澄入台湾海峡）。",
        "modernComparison": {
            "scenicOrTransport": "今南靖土楼与九龙江流域廊道，厦蓉高速与龙厦铁路贯通。",
            "imageLicense": "公开资料"
        },
        "phase": "phase2_north_south",
        "categories": ["river_source"],
        "elevationMeters": 110,
        "companion": "alone",
        "eventBadge": "none",
        "audioAmbience": "river_rush",
        "modernTranslation": "这条溪从南平流来至南靖，水势与西溪同样浩荡，经过漳州南门都在海澄入海。真不知漳州的得名，东西两溪究竟谁为主流？",
        "cameraPreset": {"zoom": 9.8, "pitch": 42, "bearing": 15}
    },
    {
        "id": "anh_1630_zhangzhou",
        "sequence": 14,
        "coordinates": [117.6470, 24.5130],
        "precision": "county_center",
        "ancientName": "漳州司理署（後閩遊）",
        "modernName": "福建漳州市区（及闽浙赣沿途险滩）",
        "coordSource": "漳州市中心参考坐标（WGS84）",
        "year": 1630,
        "ganzhiDate": "庚午年七月十七日—八月",
        "essayTitle": "《後閩遊日記》",
        "originalQuote": extract_exact("後閩遊日記", "始見前不可下之灘，即在其上流", 100),
        "xiakeObservation": "赴叔父漳州司理署途经衢州、建瓯、南平，登崖俯瞰险滩上下流曲折，揭示山形阻隔造成的空间错觉。",
        "modernGeoScience": "闽江上游建溪—沙溪深切基岩河谷险滩，河流切穿花岗岩/变质岩形成急流跌水与河湾半岛。",
        "modernComparison": {
            "scenicOrTransport": "今漳州古城与闽江上游生态航道，合福、福厦高铁覆盖。",
            "imageLicense": "公开资料"
        },
        "phase": "phase2_north_south",
        "categories": ["river_source", "human_story"],
        "elevationMeters": 104,
        "companion": "alone",
        "eventBadge": "none",
        "audioAmbience": "river_rush",
        "modernTranslation": "沿着山脊向下俯瞰溪流，才看清前面不能行船的险滩就在上流，而岭头所望见被整块岩石截断的险滩就在下流——这处山嘴正悬在两道险滩之间。",
        "cameraPreset": {"zoom": 10.2, "pitch": 45, "bearing": -10}
    },
    {
        "id": "anh_1632_yandang2",
        "sequence": 15,
        "coordinates": [121.0450, 28.3750],
        "precision": "exact_poi",
        "ancientName": "雁宕山雁湖絕頂",
        "modernName": "浙江温州乐清市雁荡山雁湖岗",
        "coordSource": "雁荡山百岗尖/雁湖片区坐标（WGS84）",
        "year": 1632,
        "ganzhiDate": "壬申年四月二十八—五月初八日",
        "essayTitle": "《後遊雁宕山日記》",
        "originalQuote": extract_exact("後遊雁宕山日記", "余邀師窮頂，師許同上常雲", 95),
        "xiakeObservation": "因好友陈函辉质疑前游未登绝顶，遂二次、三次重返雁荡，登顶雁湖查明大龙湫、小龙湫真正水源，实证纠谬。",
        "modernGeoScience": "雁荡山古火山口顶部高山湿地“雁湖”与径流补给系统，完美展现“据实考订、不盲从旧志”的科学精神。",
        "modernComparison": {
            "scenicOrTransport": "今雁荡山雁湖景区，可徒步登临百岗尖与雁湖岗。",
            "imageLicense": "公开资料"
        },
        "phase": "phase2_north_south",
        "categories": ["famous_mountain", "river_source"],
        "elevationMeters": 980,
        "companion": "local_guide",
        "eventBadge": "revisit",
        "audioAmbience": "mountain_wind",
        "modernTranslation": "我邀请僧师一起穷究山顶，大师答应一同登上常云峰，而雁湖反而在西面，走石门寺方向更便捷。",
        "cameraPreset": {"zoom": 11.8, "pitch": 58, "bearing": 20}
    },
    {
        "id": "anh_1633_wutaishan",
        "sequence": 16,
        "coordinates": [113.5647, 39.0792],
        "precision": "exact_poi",
        "ancientName": "五臺山北臺（葉斗峰）",
        "modernName": "山西忻州五台县五台山北台顶",
        "coordSource": "五台山北台叶斗峰（WGS84）",
        "year": 1633,
        "ganzhiDate": "癸酉年七月二十八—八月初八日",
        "essayTitle": "《遊五台山日記》",
        "originalQuote": extract_exact("遊五台山日記", "回顧右崖，石壁數十仞，中坳如削瓜", 105),
        "xiakeObservation": "出京经阜平龙泉关登五台（此前1629/1633间曾游燕山盘山），辨析“旱瀑痕”地形与两溪水系分流之谜。",
        "modernGeoScience": "华北最高峰北台叶斗峰（3061米），冰缘冻融地貌与太古宇五台群变质岩高原面（“台顶”夷平面）。",
        "modernComparison": {
            "scenicOrTransport": "世界文化遗产五台山，五台山机场及忻阜高速可达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase2_north_south",
        "categories": ["famous_mountain"],
        "elevationMeters": 3061,
        "companion": "alone",
        "eventBadge": "none",
        "audioAmbience": "mountain_wind",
        "modernTranslation": "回头看右侧崖壁高数十丈，中间凹陷像削过的瓜一样直下，上面也有凹槽，正是瀑布飞泻之处；虽然天旱无瀑，瀑布冲刷的痕迹仍在。",
        "cameraPreset": {"zoom": 11.2, "pitch": 55, "bearing": 0}
    },
    {
        "id": "anh_1633_hengshan",
        "sequence": 17,
        "coordinates": [113.7356, 39.6739],
        "precision": "exact_poi",
        "ancientName": "北嶽恒山（懸空寺、飛石窟）",
        "modernName": "山西大同浑源县恒山风景区",
        "coordSource": "恒山主峰天峰岭/悬空寺坐标（WGS84）",
        "year": 1633,
        "ganzhiDate": "癸酉年八月初九—十一日",
        "essayTitle": "《遊恒山日記》",
        "originalQuote": extract_exact("遊恒山日記", "兩崖壁立，一澗中流，透罅而入", 105),
        "xiakeObservation": "自繁峙越箭筸岭抵恒山，惊叹“两崖壁立”的金龙峡险道与悬空寺绝壁奇观。",
        "modernGeoScience": "桑干河断陷盆地南缘强烈抬升的石灰岩断块山（天峰岭2016米），金龙峡为构造断裂深切嶂谷。",
        "modernComparison": {
            "scenicOrTransport": "国家风景名胜区恒山及悬空寺，大浑高速浑源出口直达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase2_north_south",
        "categories": ["famous_mountain"],
        "elevationMeters": 2016,
        "companion": "alone",
        "eventBadge": "none",
        "audioAmbience": "temple_bell",
        "modernTranslation": "两面崖壁耸立，一条山涧从中流过，穿过岩隙进去，狭窄得仿佛无路可走，曲折上下幽深奇绝，伊阙、武夷九曲都比不上它。",
        "cameraPreset": {"zoom": 11.6, "pitch": 60, "bearing": 160}
    },

    # === Phase 3: 万里遐征 · 浙赣楚粤黔滇 (1636-1640) ===
    {
        "id": "anh_1636_jiangyin",
        "sequence": 18,
        "coordinates": [120.3231, 31.7106],
        "precision": "exact_poi",
        "ancientName": "江陰晴山堂（長江尾閭）",
        "modernName": "江苏无锡江阴市徐霞客镇故居",
        "coordSource": "江阴徐霞客故居晴山堂（WGS84）",
        "year": 1636,
        "ganzhiDate": "丙子年九月十九日（启程万里遐征）",
        "essayTitle": "《浙遊日記》《溯江紀源》",
        "originalQuote": extract_exact("溯江紀源", "余邑正當大江入海之沖，邑以江名", 95),
        "xiakeObservation": "50岁启程开启四年西南万里遐征；并在《溯江纪源》指出江阴正当长江尾闾“南龙尽处”。",
        "modernGeoScience": "长江下游三角洲河口顶点过渡平原（海拔约4米），太湖水网与长江潮汐作用显著。",
        "modernComparison": {
            "scenicOrTransport": "全国重点文物保护单位徐霞客故居及晴山堂石刻，沪宁沿江高铁江阴站可达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["human_story", "river_source"],
        "elevationMeters": 4,
        "companion": "both",
        "eventBadge": "none",
        "audioAmbience": "river_rush",
        "modernTranslation": "我的家乡江阴正处在长江入海的冲要位置，城邑以“江”命名，正因为长江的水势到这里达到最宏大也走向终点。",
        "cameraPreset": {"zoom": 10.5, "pitch": 40, "bearing": 0}
    },
    {
        "id": "anh_1636_lanxi",
        "sequence": 19,
        "coordinates": [119.4667, 29.2142],
        "precision": "county_center",
        "ancientName": "蘭溪（浙遊水路）",
        "modernName": "浙江金华兰溪市",
        "coordSource": "兰溪市中心参考坐标（WGS84）",
        "year": 1636,
        "ganzhiDate": "丙子年九月下旬—十月初",
        "essayTitle": "《浙遊日記》",
        "originalQuote": extract_exact("浙遊日記", "余久擬西遊，遷延二載，老病將至", 105),
        "xiakeObservation": "丙子九月十九日自江阴携僧人静闻乘醉放舟，途经松江访陈继儒，经钱塘江、富春江至兰溪、常山入赣。",
        "modernGeoScience": "钱塘江中上游兰江—金衢盆地水运通道（海拔约30米），白垩纪红层盆地低丘地貌。",
        "modernComparison": {
            "scenicOrTransport": "今兰溪古城与兰江航道，金建高铁与杭金衢高速贯通。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["human_story"],
        "elevationMeters": 30,
        "companion": "both",
        "eventBadge": "none",
        "audioAmbience": "river_rush",
        "modernTranslation": "我早就有意作万里西游，耽搁了两年，年老体病将至，必定不能再迟延……今晚正是动身之日，喝到半夜乘着酒兴放舟出发，同行的是静闻禅师。",
        "cameraPreset": {"zoom": 10.0, "pitch": 42, "bearing": -20}
    },
    {
        "id": "anh_1636_guifeng",
        "sequence": 20,
        "coordinates": [117.4200, 28.3200],
        "precision": "exact_poi",
        "ancientName": "弋陽龜峰",
        "modernName": "江西上饶弋阳县龟峰景区",
        "coordSource": "龟峰景区中心（WGS84）",
        "year": 1636,
        "ganzhiDate": "丙子年十月—十二月",
        "essayTitle": "《江右遊日記》",
        "originalQuote": extract_exact("江右遊日記", "比至，遙望一峰中剖如門", 95),
        "xiakeObservation": "冒雨探访弋阳龟峰、麻姑山、武功山等，感叹“江右岩壑之奇，龟峰为最”。",
        "modernGeoScience": "世界自然遗产“中国丹霞”组成部分（骆驼峰海拔486米），晚白垩世红层水平节理发育形成龟形峰丛。",
        "modernComparison": {
            "scenicOrTransport": "世界自然遗产、国家5A级景区龟峰，沪昆高铁弋阳站直达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["famous_mountain"],
        "elevationMeters": 486,
        "companion": "both",
        "eventBadge": "none",
        "audioAmbience": "mountain_wind",
        "modernTranslation": "走到近处，遥望一座山峰从中间劈开如同一道石门，门南突然分出一片如玉圭般的石峰，正是天柱峰。",
        "cameraPreset": {"zoom": 11.4, "pitch": 52, "bearing": 15}
    },
    {
        "id": "anh_1637_hengshan_s",
        "sequence": 21,
        "coordinates": [112.6847, 27.3017],
        "precision": "exact_poi",
        "ancientName": "南嶽衡山（祝融峰）",
        "modernName": "湖南衡阳南岳区衡山祝融峰",
        "coordSource": "南岳祝融峰测绘参考坐标（WGS84）",
        "year": 1637,
        "ganzhiDate": "丁丑年正月二十二—二十九日",
        "essayTitle": "《楚遊日記》",
        "originalQuote": extract_exact("楚遊日記", "山隴始開，始見祝融北峙", 95),
        "xiakeObservation": "冰雪中攀登南岳祝融峰，圆“五岳归来”最后一座名山宿愿，并考察湘江支流汇流格局。",
        "modernGeoScience": "燕山期花岗岩穹隆断块山（祝融峰1300.2米），冬季因湘中盆地水汽抬升形成绝美雾凇。",
        "modernComparison": {
            "scenicOrTransport": "国家5A级景区南岳衡山，京广高铁衡山西站15分钟直达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["famous_mountain"],
        "elevationMeters": 1300,
        "companion": "both",
        "eventBadge": "none",
        "audioAmbience": "mountain_wind",
        "modernTranslation": "山谷开阔处，才看见祝融峰矗立在北面……我趁着下午尚早赶忙登顶，只怕明天阴晴不定。",
        "cameraPreset": {"zoom": 11.5, "pitch": 56, "bearing": 10}
    },
    {
        "id": "anh_1637_xiangjiang_rob",
        "sequence": 22,
        "coordinates": [112.4000, 26.6200],
        "precision": "approximate_area",
        "ancientName": "湘江新塘站（遇盜）",
        "modernName": "湖南衡阳祁东—常宁交界湘江段（约略区间）",
        "coordSource": "新塘站为明代湘江水驿，按衡阳至祁阳江段考订标注为近似区段（红线三）",
        "year": 1637,
        "ganzhiDate": "丁丑年二月初二日夜",
        "essayTitle": "《楚遊日記》",
        "originalQuote": extract_exact("楚遊日記", "幸亂刃交戟之下，赤身其間，獨一創不及", 110),
        "xiakeObservation": "夜泊湘江遇江盗火劫，徐霞客跃水得免，行李与前人手稿《南程续记》被焚，顾仆被四创，静闻誓死护血经受创。",
        "modernGeoScience": "湘江中游丘陵河谷段（海拔约75米），明代水路虽为干道但滩险村稀，易生寇盗。",
        "modernComparison": {
            "scenicOrTransport": "湘江今已渠化通航，沿江高速公路与衡柳铁路贯通，彻底告别古代行旅险阻。",
            "imageLicense": "历史事件位置考订"
        },
        "phase": "phase3_southwest",
        "categories": ["human_story"],
        "elevationMeters": 75,
        "companion": "both",
        "eventBadge": "robbery",
        "audioAmbience": "river_rush",
        "modernTranslation": "万幸在乱刀交刺之下赤身跃入水中，竟未中一刀……只是珍藏二百多年的《南程续记》遇火焚毁，顾仆身中四刀，静闻、顾仆生死未卜。",
        "cameraPreset": {"zoom": 10.4, "pitch": 40, "bearing": -25}
    },
    {
        "id": "anh_1637_guilin_qixing",
        "sequence": 23,
        "coordinates": [110.3110, 25.2740],
        "precision": "exact_poi",
        "ancientName": "桂林七星岩",
        "modernName": "广西桂林市七星公园七星岩",
        "coordSource": "桂林七星岩景区核心坐标（WGS84）",
        "year": 1637,
        "ganzhiDate": "丁丑年五月",
        "essayTitle": "《粵西遊日記一》",
        "originalQuote": extract_exact("粵西遊日記一", "山峙花橋東北，其嵯峨之勢", 95),
        "xiakeObservation": "持火把深入七星岩及桂林百余溶洞，系统测量洞道走向、石钟乳/石笋与地下伏流关系，为世界岩溶科学先驱。",
        "modernGeoScience": "泥盆系纯质灰岩发育的典型多层水平溶洞（古地下河道随地壳抬升形成，海拔约160米），比欧洲同类研究早近两百年。",
        "modernComparison": {
            "scenicOrTransport": "桂林国家地质公园核心溶洞七星岩，市区公交/高铁桂林站直达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["karst"],
        "elevationMeters": 165,
        "companion": "both",
        "eventBadge": "none",
        "audioAmbience": "cave_drip",
        "modernTranslation": "七星岩位于花桥东北山腹……寺僧推开后门引我进入洞中，洞内石乳悬垂、岩厅开阔，与此前所见全然不同。",
        "cameraPreset": {"zoom": 12.2, "pitch": 55, "bearing": 30}
    },
    {
        "id": "anh_1637_yangshuo_li",
        "sequence": 24,
        "coordinates": [110.4960, 24.7780],
        "precision": "exact_poi",
        "ancientName": "灕江峰林（陽朔）",
        "modernName": "广西桂林阳朔县漓江峰林区",
        "coordSource": "阳朔漓江核心峰林区（WGS84）",
        "year": 1637,
        "ganzhiDate": "丁丑年五月—六月",
        "essayTitle": "《粵西遊日記一》",
        "originalQuote": extract_exact("粵西遊日記一", "粵西之山，有純石者，有間石者", 80) if "粵西之山" in load_raw("粵西遊日記一") else extract_exact("粵西遊日記三", "於是舟行石峰中，或曲而左，或曲而右", 95),
        "xiakeObservation": "概括“碧莲玉笋世界”的喀斯特峰林（孤峰平地拔起）与峰丛（连座谷地）地貌规律。",
        "modernGeoScience": "湿热气候条件下巨厚层碳酸盐岩长期溶蚀形成的典型塔状峰林平原（Tower Karst，水面海拔约115米）。",
        "modernComparison": {
            "scenicOrTransport": "世界自然遗产“中国南方喀斯特（桂林）”核心区，贵广高铁阳朔站即达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["karst", "river_source"],
        "elevationMeters": 115,
        "companion": "both",
        "eventBadge": "none",
        "audioAmbience": "river_rush",
        "modernTranslation": "于是乘舟穿行在无数石峰之间，一会儿向左曲折，一会儿向右绕转，刚刚绕过一面峭壁，又迎面环抱另一座奇峰。",
        "cameraPreset": {"zoom": 11.4, "pitch": 58, "bearing": -15}
    },
    {
        "id": "anh_1637_nanning_jingwen",
        "sequence": 25,
        "coordinates": [108.3200, 22.8167],
        "precision": "exact_poi",
        "ancientName": "南寧崇善寺（靜聞永訣）",
        "modernName": "广西南宁市兴宁区崇善寺旧址（今南宁一中附近）",
        "coordSource": "明代南宁崇善寺历史片区坐标（WGS84）",
        "year": 1637,
        "ganzhiDate": "丁丑年九月二十三日永诀（十月病逝）",
        "essayTitle": "《粵西遊日記三》《粵西遊日記四》",
        "originalQuote": extract_exact("粵西遊日記三", "入崇善寺，已日薄崦嵫。入別靜聞，與之永訣", 85),
        "xiakeObservation": "静闻在湘江遇盗护经后染疾，于崇善寺病危；霞客泪别后不久静闻病逝，留遗愿将骨灰与血经送往鸡足山。霞客接其遗骨西行。",
        "modernGeoScience": "邕江（左江、右江汇合段）河谷冲积盆地（海拔约75米），湿热瘴气地带对古代长途旅人构成极大生存考验。",
        "modernComparison": {
            "scenicOrTransport": "今南宁市中心区域，郁江两岸已建成现代滨江公园与轨道交通网。",
            "imageLicense": "历史地标考订"
        },
        "phase": "phase3_southwest",
        "categories": ["human_story"],
        "elevationMeters": 75,
        "companion": "gupu",
        "eventBadge": "burial",
        "audioAmbience": "temple_bell",
        "modernTranslation": "进入崇善寺时太阳已经西沉。进屋告别静闻，竟成永诀。",
        "cameraPreset": {"zoom": 11.2, "pitch": 42, "bearing": 0}
    },
    {
        "id": "anh_1638_huangguoshu",
        "sequence": 26,
        "coordinates": [105.6661, 25.9919],
        "precision": "exact_poi",
        "ancientName": "白水河瀑布（黃果樹）",
        "modernName": "贵州安顺镇宁县黄果树瀑布",
        "coordSource": "黄果树大瀑布核心坐标（WGS84）",
        "year": 1638,
        "ganzhiDate": "戊寅年四月二十三日",
        "essayTitle": "《黔遊日記一》",
        "originalQuote": extract_exact("黔遊日記一", "所謂「珠簾鉤不捲，匹練掛遙峰」", 100),
        "xiakeObservation": "从打狗河峡谷入黔，在白水河畔惊叹瀑布宽幅之壮：“盖余所见瀑布，高峻数倍者有之，而从无此阔而大者”。",
        "modernGeoScience": "三叠纪白云岩与灰岩区喀斯特侵蚀裂点瀑布（高77.8米、宽101米，底潭海拔约904米），典型岩溶地下河袭夺与瀑布后退成因。",
        "modernComparison": {
            "scenicOrTransport": "国家5A级景区黄果树瀑布，沪昆高铁安顺西站/关岭站接驳即达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["karst", "river_source"],
        "elevationMeters": 904,
        "companion": "gupu",
        "eventBadge": "none",
        "audioAmbience": "river_rush",
        "modernTranslation": "所谓“珠帘钩不卷，匹练挂遥峰”，都不足以形容它的雄壮！我平生见过的瀑布，比这更高的有过，但从没见过这样宽阔宏大的。",
        "cameraPreset": {"zoom": 12.2, "pitch": 58, "bearing": 25}
    },
    {
        "id": "anh_1638_qujing",
        "sequence": 27,
        "coordinates": [103.7961, 25.4903],
        "precision": "county_center",
        "ancientName": "曲靖（交水、南盤江源考）",
        "modernName": "云南曲靖市麒麟区",
        "coordSource": "曲靖市中心坐标（WGS84）",
        "year": 1638,
        "ganzhiDate": "戊寅年五月 / 八月",
        "essayTitle": "《盤江考》《滇遊日記一》",
        "originalQuote": extract_exact("盤江考", "交溪南出上橋，前為東界山南繞所扼", 90),
        "xiakeObservation": "跨铁索桥查勘北盘江与南盘江水系分合，撰写《盘江考》，并实地观察曲靖石堡温泉沸泡与高原坝子积水。",
        "modernGeoScience": "云贵高原珠江（西江）上游南盘江源头区（海拔约1881米），喀斯特断陷盆地与分水岭地带。",
        "modernComparison": {
            "scenicOrTransport": "今“珠江源第一市”曲靖，沪昆高铁曲靖北站连通昆明与贵阳。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["river_source", "karst"],
        "elevationMeters": 1881,
        "companion": "gupu",
        "eventBadge": "none",
        "audioAmbience": "river_rush",
        "modernTranslation": "交溪向南流出上桥，被东山阻挡转向西南汇成海子，然后与北盘江各成干流，理清了盘江源委。",
        "cameraPreset": {"zoom": 10.6, "pitch": 45, "bearing": -15}
    },
    {
        "id": "anh_1638_kunming_xishan",
        "sequence": 28,
        "coordinates": [102.6231, 24.9531],
        "precision": "exact_poi",
        "ancientName": "昆明滇池、太華山",
        "modernName": "云南昆明西山太华寺与滇池",
        "coordSource": "昆明西山太华寺核心坐标（WGS84）",
        "year": 1638,
        "ganzhiDate": "戊寅年九月",
        "essayTitle": "《遊太華山記》",
        "originalQuote": extract_exact("遊太華山記", "舟行深綠間，不復知為滇池巨流，是為草海", 90),
        "xiakeObservation": "泛舟滇池草海登西山太华寺，俯瞰五百里滇池水波与螳螂川出水口格局。",
        "modernGeoScience": "新生代断陷构造湖泊（湖面海拔约1886米，西山太华寺约2167米），西侧断层陡崖形成著名的“西山睡美人”绝壁。",
        "modernComparison": {
            "scenicOrTransport": "昆明西山国家级风景名胜区，地铁3号线西山公园站直达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["famous_mountain", "river_source"],
        "elevationMeters": 2167,
        "companion": "gupu",
        "eventBadge": "none",
        "audioAmbience": "temple_bell",
        "modernTranslation": "小舟穿行在深绿的苇草间，几乎察觉不到这是浩瀚的滇池巨流，这里叫做草海；向西望去西山峭壁排空。",
        "cameraPreset": {"zoom": 11.4, "pitch": 55, "bearing": 110}
    },
    {
        "id": "anh_1638_anning_spring",
        "sequence": 29,
        "coordinates": [102.4475, 24.9619],
        "precision": "exact_poi",
        "ancientName": "安寧碧玉泉（天下第一湯）",
        "modernName": "云南昆明安宁市温泉街道碧玉泉",
        "coordSource": "安宁温泉核心坐标（WGS84）",
        "year": 1638,
        "ganzhiDate": "戊寅年十月二十六日",
        "essayTitle": "《滇遊日記四》",
        "originalQuote": extract_exact("滇遊日記四", "池分內外，外固清瑩，內更澄澈", 95),
        "xiakeObservation": "亲赴安宁碧玉泉沐浴考察（已由底本核实确实到访），极赞池底绿石澄澈映水，誉为滇南第一温泉。",
        "modernGeoScience": "螳螂川断裂带深循环重碳酸钙镁型天然温热泉（海拔约1750米），水温约42℃–45℃，清澈无硫臭。",
        "modernComparison": {
            "scenicOrTransport": "安宁温泉旅游度假区，“天下第一汤”摩崖石刻仍存。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["volcano_geothermal"],
        "elevationMeters": 1750,
        "companion": "gupu",
        "eventBadge": "none",
        "audioAmbience": "river_rush",
        "modernTranslation": "温泉分为内外两池，外池本就清亮，内池更加澄澈……内池底石色如绿玉，映水生辉。我见过的滇南温泉最多，这泉水实在排第一。",
        "cameraPreset": {"zoom": 12.0, "pitch": 48, "bearing": -20}
    },
    {
        "id": "anh_1638_jianshui_yan",
        "sequence": 30,
        "coordinates": [102.9167, 23.6333],
        "precision": "exact_poi",
        "ancientName": "臨安顏洞（建水燕子洞）",
        "modernName": "云南红河建水县燕子洞",
        "coordSource": "建水燕子洞风景区坐标（WGS84）",
        "year": 1638,
        "ganzhiDate": "戊寅年十一月",
        "essayTitle": "《遊顏洞記》",
        "originalQuote": extract_exact("遊顏洞記", "城南臨瀘江；此江西自石屏州異龍湖來", 85),
        "xiakeObservation": "游通海秀山后南下临安（建水），专记泸江穿入颜洞溶洞伏流的地下河奇观。",
        "modernGeoScience": "三叠纪灰岩大型穿洞与伏流地下河系统（海拔约1200米），洞厅宏阔并栖息大量金丝燕。",
        "modernComparison": {
            "scenicOrTransport": "国家4A级景区建水燕子洞，昆玉河铁路建水站可达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["karst", "river_source"],
        "elevationMeters": 1200,
        "companion": "gupu",
        "eventBadge": "none",
        "audioAmbience": "cave_drip",
        "modernTranslation": "临安府城南临泸江，这条江水从西边石屏州异龙湖流来，向东北穿进颜洞地下再流出。",
        "cameraPreset": {"zoom": 11.6, "pitch": 50, "bearing": 15}
    },
    {
        "id": "anh_1639_jizushan_1",
        "sequence": 31,
        "coordinates": [100.3975, 25.9425],
        "precision": "exact_poi",
        "ancientName": "雞足山悉檀寺（初抵瘞骨）",
        "modernName": "云南大理宾川县鸡足山悉檀寺遗址",
        "coordSource": "鸡足山天柱峰/悉檀寺片区坐标（WGS84）",
        "year": 1639,
        "ganzhiDate": "戊寅十二月廿二—己卯正月",
        "essayTitle": "《滇遊日記五》《滇遊日記六》",
        "originalQuote": extract_exact("滇遊日記五", "同過其寺，以靜聞骨懸之寺中古梅間", 90),
        "xiakeObservation": "历经四千余里终抵鸡足山悉檀寺，将静闻遗骨暂悬古梅间，与僧人选址修塔，履行生死之约。",
        "modernGeoScience": "横断山南缘古生界石灰岩与变质岩山体（天柱峰3248米），四周三山环抱如鸡爪。",
        "modernComparison": {
            "scenicOrTransport": "国家4A级佛教名山景区鸡足山，大丽高速宾川出口直达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["human_story", "famous_mountain"],
        "elevationMeters": 2350,
        "companion": "gupu",
        "eventBadge": "burial",
        "audioAmbience": "temple_bell",
        "modernTranslation": "一同来到悉檀寺，把静闻的遗骨先悬挂在寺中的古梅树枝间，随即查看在东山建造骨灰塔的塔基。",
        "cameraPreset": {"zoom": 12.0, "pitch": 58, "bearing": -30}
    },
    {
        "id": "anh_1639_lijiang_mufu",
        "sequence": 32,
        "coordinates": [100.2331, 26.8728],
        "precision": "exact_poi",
        "ancientName": "麗江木府（金沙江考）",
        "modernName": "云南丽江市古城区木府与石鼓长江第一湾",
        "coordSource": "丽江木府坐标（WGS84），兼联石鼓金沙江转弯段",
        "year": 1639,
        "ganzhiDate": "己卯年正月—二月",
        "essayTitle": "《滇遊日記七》《溯江紀源》",
        "originalQuote": extract_exact("溯江紀源", "故推江源者，必當以金沙為首", 105),
        "xiakeObservation": "受丽江土司木增礼遇于解脱林，校勘《云过空》诗稿并深入勘察金沙江水系折向，终成划时代的《溯江纪源》。",
        "modernGeoScience": "玉龙雪山南麓丽江断陷盆地（木府约2400米，石鼓长江第一湾1850米），实证金沙江流长倍于岷江。",
        "modernComparison": {
            "scenicOrTransport": "世界文化遗产丽江古城木府、石鼓镇长江第一湾，大丽铁路丽江站可达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["river_source", "human_story"],
        "elevationMeters": 2400,
        "companion": "gupu",
        "eventBadge": "none",
        "audioAmbience": "river_rush",
        "modernTranslation": "所以推究长江源头的人，必须以金沙江为正源！至于《禹贡》说“岷山导江”，只是大禹疏导泛滥之始，不是长江发源的源头。",
        "cameraPreset": {"zoom": 11.0, "pitch": 52, "bearing": -10}
    },
    {
        "id": "anh_1639_dali_cangshan",
        "sequence": 33,
        "coordinates": [100.0981, 25.6489],
        "precision": "exact_poi",
        "ancientName": "點蒼山、洱海",
        "modernName": "云南大理市苍山洱海",
        "coordSource": "点苍山主峰马龙峰与龙首关一线（WGS84）",
        "year": 1639,
        "ganzhiDate": "己卯年三月",
        "essayTitle": "《滇遊日記八》",
        "originalQuote": extract_exact("滇遊日記八", "榆城有風花雪月四大景，下關風，上關花，蒼山雪，洱海月", 90),
        "xiakeObservation": "从上关入大理，逐一纠谬旧志把苍山十九峰自南向北排序颠倒龙首关之误，并亲历三月街与苍山十八溪。",
        "modernGeoScience": "喜马拉雅造山运动抬升的高原变质岩山脉（马龙峰4122米）与东麓断陷洱海（约1972米），造就典型山地垂直带与山前冲积扇。",
        "modernComparison": {
            "scenicOrTransport": "国家级自然保护区苍山洱海，昆楚大铁路大理站直达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["famous_mountain"],
        "elevationMeters": 4122,
        "companion": "gupu",
        "eventBadge": "none",
        "audioAmbience": "mountain_wind",
        "modernTranslation": "大理有风花雪月四大名景：下关风、上关花、苍山雪、洱海月……旧志把苍山十九峰自南往北排列，反把龙尾当成了龙首。",
        "cameraPreset": {"zoom": 10.8, "pitch": 58, "bearing": 140}
    },
    {
        "id": "anh_1639_tengchong_rehai",
        "sequence": 34,
        "coordinates": [98.4367, 24.9480],
        "precision": "exact_poi",
        "ancientName": "騰越（打鷹山、硫黃塘熱海）",
        "modernName": "云南保山腾冲市热海与火山地热区",
        "coordSource": "腾冲热海风景区核心坐标（WGS84）",
        "year": 1639,
        "ganzhiDate": "己卯年四月—五月",
        "essayTitle": "《滇遊日記十》",
        "originalQuote": extract_exact("滇遊日記十", "一池大四五畝，中窪如釜", 105),
        "xiakeObservation": "深入高黎贡山以西腾越极边，详录打鹰山火山锥、黑色浮石与热海大滚锅沸泉水汽高度。",
        "modernGeoScience": "欧亚与印度板块碰撞带腾冲新生代火山群与高温水热型地热田（热海海拔约1520米，沸泉水温达96℃以上）。",
        "modernComparison": {
            "scenicOrTransport": "国家5A级景区腾冲火山热海，腾冲驼峰机场及保腾高速可达。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["volcano_geothermal"],
        "elevationMeters": 1520,
        "companion": "gupu",
        "eventBadge": "none",
        "audioAmbience": "mountain_wind",
        "modernTranslation": "有一个大池约四五亩宽，中间凹陷像大锅，浑白的水从底下剧烈沸腾翻滚，气泡大如弹丸，上百个一起跃起发出声响，水柱高起一尺多。",
        "cameraPreset": {"zoom": 11.8, "pitch": 52, "bearing": 20}
    },
    {
        "id": "anh_1639_baoshan_starve",
        "sequence": 35,
        "coordinates": [99.1617, 25.1119],
        "precision": "county_center",
        "ancientName": "永昌（保山絕糧行旅）",
        "modernName": "云南保山市隆阳区",
        "coordSource": "保山市区参考坐标（WGS84）",
        "year": 1639,
        "ganzhiDate": "己卯年六月十七日",
        "essayTitle": "《滇遊日記十一》",
        "originalQuote": extract_exact("滇遊日記十一", "晨起絕糧。計此地去郡不過三十餘里", 105),
        "xiakeObservation": "自腾越东返永昌途中宿卧佛寺遇雨断粮，次日空腹涉险南行；在《滇游》与此前历次行旅中屡历“四次断粮”之苦。",
        "modernGeoScience": "横断山怒江—澜沧江之间高黎贡东麓盆地（市区海拔约1600米），雨季山洪阻道导致极边补给断绝。",
        "modernComparison": {
            "scenicOrTransport": "今大瑞铁路保山站及杭瑞高速贯通，已成滇西交通枢纽。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["human_story"],
        "elevationMeters": 1600,
        "companion": "gupu",
        "eventBadge": "starvation",
        "audioAmbience": "mountain_wind",
        "modernTranslation": "早晨起来彻底断了粮食。算算这里离永昌府城不过三十多里……只好空着肚子继续赶路，连番翻过山岭。",
        "cameraPreset": {"zoom": 10.8, "pitch": 48, "bearing": 35}
    },
    {
        "id": "anh_1639_jizushan_final",
        "sequence": 36,
        "coordinates": [100.3910, 25.9500],
        "precision": "exact_poi",
        "ancientName": "雞足山悉檀寺（顧僕叛去、修志終篇）",
        "modernName": "云南大理宾川县鸡足山悉檀寺",
        "coordSource": "鸡足山悉檀寺核心片区坐标（WGS84）",
        "year": 1639,
        "ganzhiDate": "己卯年八月—九月（庚辰年病归）",
        "essayTitle": "《滇遊日記十三》《雞山志略一》",
        "originalQuote": extract_exact("滇遊日記十三", "啟篋而現，所有盡去", 105),
        "xiakeObservation": "静闻骨灰已安葬悉檀寺侧；然随行三载的顾仆却于九月初十乘隙携资物叛逃。霞客强忍悲痛并抱病编撰《鸡山志》，次年因足疾瘫痪由木增派人护送归里。",
        "modernGeoScience": "鸡足山佛教圣地（约2350米），徐霞客在此完成《游记》现存日记绝笔及中国首部《鸡山志》草稿。",
        "modernComparison": {
            "scenicOrTransport": "今鸡足山设有“徐霞客纪念馆”及悉檀寺遗址纪念碑亭，缅怀这位伟大的地理学家。",
            "imageLicense": "公开资料"
        },
        "phase": "phase3_southwest",
        "categories": ["human_story", "famous_mountain"],
        "elevationMeters": 2350,
        "companion": "alone",
        "eventBadge": "robbery",
        "audioAmbience": "temple_bell",
        "modernTranslation": "打开箱子一看，所有财物盘缠都被卷走……离家三年，一主一仆形影相依，怎么竟忍心在万里之外抛弃我而去！",
        "cameraPreset": {"zoom": 12.2, "pitch": 60, "bearing": 15}
    }
]

# Write anchors.geojson
anchors_geojson = {
    "type": "FeatureCollection",
    "name": "xu_xiake_anchors",
    "metadata": {
        "totalCount": len(anchors_spec),
        "crs": "EPSG:4326 (WGS84)",
        "textSource": "zh.wikisource.org/wiki/徐霞客遊記 (Public Domain)",
        "generatedAt": "2026-11-26"
    },
    "features": [
        {
            "type": "Feature",
            "id": a["id"],
            "geometry": {
                "type": "Point",
                "coordinates": a["coordinates"]
            },
            "properties": {k: v for k, v in a.items() if k != "coordinates"}
        }
        for a in anchors_spec
    ]
}

with open('data-pipeline/output/anchors.geojson', 'w', encoding='utf-8') as f:
    json.dump(anchors_geojson, f, ensure_ascii=False, indent=2)

# Build routes.geojson connecting anchors by phase
phase_meta = {
    "phase1_mountains": {
        "name": "阶段一：名山初探（1613–1623）",
        "color": "#2E6B5E",
        "years": "1613–1623",
        "description": "自宁海西门启程，历经天台、雁荡、黄山、武夷、庐山、嵩山、华山、武当山等东南与中岳名山。"
    },
    "phase2_north_south": {
        "name": "阶段二：闽游与北国纵横（1628–1635）",
        "color": "#2B5B78",
        "years": "1628–1635",
        "description": "两入福建、三登雁荡纠谬，并北上五台山、恒山考察华北山水格局。"
    },
    "phase3_southwest": {
        "name": "阶段三：万里遐征 · 西南壮游（1636–1640）",
        "color": "#B83B2A",
        "years": "1636–1640",
        "description": "50岁自江阴启程，历经浙、赣、楚、粤西、黔、滇六省，创岩溶与江源实证高峰。"
    }
}

route_features = []
for ph, meta in phase_meta.items():
    pts = [a["coordinates"] for a in anchors_spec if a["phase"] == ph]
    route_features.append({
        "type": "Feature",
        "id": f"route_{ph}",
        "geometry": {
            "type": "LineString",
            "coordinates": pts
        },
        "properties": {
            "phase": ph,
            **meta,
            "anchorCount": len(pts),
            "note": "串联考订核心锚点的时空叙事走廊示意线"
        }
    })

with open('data-pipeline/output/routes.geojson', 'w', encoding='utf-8') as f:
    json.dump({"type": "FeatureCollection", "features": route_features}, f, ensure_ascii=False, indent=2)

# Build river_debate.geojson & china_rivers.geojson from Natural Earth 10m
with open('data-pipeline/raw/geo/ne_10m_rivers_lake.geojson', encoding='utf-8') as f:
    ne10 = json.load(f)

def round_coords(coords, ndigits=4):
    if not coords:
        return coords
    if isinstance(coords[0], (int, float)):
        return [round(coords[0], ndigits), round(coords[1], ndigits)]
    return [round_coords(c, ndigits) for c in coords]

def in_china_bbox(coords):
    stack = [coords]
    while stack:
        c = stack.pop()
        if not c:
            continue
        if isinstance(c[0], (int, float)):
            if 73 <= c[0] <= 136 and 18 <= c[1] <= 54:
                return True
        else:
            stack.extend(c)
    return False

china_river_features = []
debate_river_features = []

for feat in ne10['features']:
    props = feat.get('properties', {})
    name = (props.get('name') or '')
    name_en = (props.get('name_en') or name)
    sr = props.get('scalerank', 10)
    geom = feat.get('geometry')
    if not geom or not in_china_bbox(geom['coordinates']):
        continue
    cleaned_geom = {
        "type": geom['type'],
        "coordinates": round_coords(geom['coordinates'], 4)
    }
    if sr <= 6:
        china_river_features.append({
            "type": "Feature",
            "geometry": cleaned_geom,
            "properties": {
                "name": name,
                "scalerank": sr
            }
        })
    # Debate rivers: Yangtze, Jinsha, Tongtian, Tuotuo, Min, Huang/Yellow, Lancang, Salween/Nu
    if any(k in name for k in ['Yangtze', 'Jinsha', 'Tongtian', 'Tuotuo', 'Min', 'Huang', 'Yellow', 'Yalong', 'Dadu', 'Jialing']):
        role = 'other'
        if 'Jinsha' in name or 'Tongtian' in name or 'Tuotuo' in name or 'Yangtze' in name:
            role = 'xiake_true_source'
        elif name == 'Min' or 'Dadu' in name:
            role = 'yugong_old_theory'
        elif 'Huang' in name or 'Yellow' in name:
            role = 'yellow_river_ref'
        debate_river_features.append({
            "type": "Feature",
            "geometry": cleaned_geom,
            "properties": {
                "name": name,
                "role": role,
                "scalerank": sr
            }
        })

# Add river_debate key point nodes
debate_nodes = [
    {"id": "rn_geladandong", "name": "各拉丹冬 / 沱沱河源", "role": "xiake_true_source", "elevation": 5042, "coords": [91.1825, 33.4289], "note": "现代测定长江正源沱沱河发源于唐古拉山各拉丹冬雪山（徐霞客考定金沙江出自昆仑南麓“犁牛石”）"},
    {"id": "rn_yushu", "name": "玉树巴塘河口（通天河/金沙江界）", "role": "xiake_true_source", "elevation": 3500, "coords": [97.0080, 32.9900], "note": "通天河过此正式称金沙江，奔流横断山峡谷南下"},
    {"id": "rn_shigu", "name": "石鼓 · 长江第一湾", "role": "xiake_true_source", "elevation": 1850, "coords": [99.9580, 26.8660], "note": "徐霞客《溯江纪源》核心实证段：金沙江在此急转北流，入丽江奔叙州"},
    {"id": "rn_minshan", "name": "岷山（传统《禹贡》旧源）", "role": "yugong_old_theory", "elevation": 4579, "coords": [103.8667, 32.5000], "note": "千年正统《尚书·禹贡》称“岷山导江”，徐霞客实测指出岷江至叙州不及千里，实为支流"},
    {"id": "rn_yibin", "name": "叙州府（今宜宾三江口）", "role": "confluence", "elevation": 250, "coords": [104.6422, 28.7522], "note": "金沙江（行程二千余里）与岷江（不及千里）汇合处，“舍远而宗近”的千古迷案在此揭晓"},
    {"id": "rn_jiangyin", "name": "江阴（大江尾闾）", "role": "mouth", "elevation": 4, "coords": [120.2800, 31.9200], "note": "长江入海咽喉，亦是徐霞客故里"}
]

for dn in debate_nodes:
    debate_river_features.append({
        "type": "Feature",
        "id": dn["id"],
        "geometry": {"type": "Point", "coordinates": dn["coords"]},
        "properties": {k: v for k, v in dn.items() if k != "coords"}
    })

with open('data-pipeline/output/river_debate.geojson', 'w', encoding='utf-8') as f:
    json.dump({"type": "FeatureCollection", "features": debate_river_features}, f, ensure_ascii=False, indent=2)

with open('data-pipeline/output/china_rivers.geojson', 'w', encoding='utf-8') as f:
    json.dump({"type": "FeatureCollection", "features": china_river_features}, f, ensure_ascii=False, indent=2)

# Simplify/round china_provinces.json
with open('data-pipeline/raw/geo/china_provinces.json', encoding='utf-8') as f:
    cprov = json.load(f)
for feat in cprov['features']:
    feat['geometry']['coordinates'] = round_coords(feat['geometry']['coordinates'], 3)
with open('data-pipeline/output/china_provinces.geojson', 'w', encoding='utf-8') as f:
    json.dump(cprov, f, ensure_ascii=False)

# Build citations.json from corpus_meta.json + institutional sources
with open('data-pipeline/raw/corpus_meta.json', encoding='utf-8') as f:
    cmeta = json.load(f)

total_chars = sum(m['char_count'] for m in cmeta)
yunnan_chars = sum(m['char_count'] for m in cmeta if m['title'].startswith('滇遊') or m['title'] in ['盤江考', '麗江紀略', '遊太華山記', '遊顏洞記', '雞山志略一'])
mountain_chars = sum(m['char_count'] for m in cmeta if m['title'].startswith('遊') or m['title'].startswith('後遊') or m['title'].endswith('閩遊日記') or m['title'] == '閩遊日記')

citations = {
    "datasetComputed": {
        "anchorCount": len(anchors_spec),
        "phase1Anchors": sum(1 for a in anchors_spec if a["phase"] == "phase1_mountains"),
        "phase2Anchors": sum(1 for a in anchors_spec if a["phase"] == "phase2_north_south"),
        "phase3Anchors": sum(1 for a in anchors_spec if a["phase"] == "phase3_southwest"),
        "fetchedWikisourceTextsCount": len(cmeta),
        "fetchedWikisourceTotalChars": total_chars,
        "yunnanSectionChars": yunnan_chars,
        "yunnanSharePercent": round(yunnan_chars / total_chars * 100, 1)
    },
    "institutionalAndPublicCitations": [
        {"metric": "游历总时长", "value": "30 余年（1607/1613–1640）", "source": "故宫博物院、中华书局/书格通行年谱口径"},
        {"metric": "遗稿总字数", "value": "60 余万字（含散佚后存世校本及附记）", "source": "故宫博物院、书格（注：本项目抓取维基文库45篇主体文本含标点计约 " + str(total_chars) + " 字）"},
        {"metric": "地貌/水体/动植物/古迹统计", "value": "61 种地貌、24 种水体、170+ 动植物、50+ 文物古迹", "source": "公开学术与媒体报道统计口径"},
        {"metric": "《滇游日记》篇幅与足迹", "value": "约25万字（约占40%）、在滇1年9个月、10州市46县、3000余公里", "source": "云南省地方志与公开报道统计口径（本项目维基文库云南篇目实测占比 " + str(round(yunnan_chars/total_chars*100, 1)) + "%）"},
        {"metric": "中国旅游日", "value": "5 月 19 日", "source": "2011年国务院批复，取自《游天台山日记》开篇1613年癸丑三月晦（公历5月19日）"},
        {"metric": "徐霞客生卒年", "value": "1587年1月5日 — 1641年3月8日（明万历十四年十一月廿七—崇祯十四年正月廿七）", "source": "现代历法换算学界定论（旧谱按农历年号常记为1586–1641）"}
    ]
}

with open('data-pipeline/output/citations.json', 'w', encoding='utf-8') as f:
    json.dump(citations, f, ensure_ascii=False, indent=2)

print("SUCCESS!")
print(f"Anchors: {len(anchors_spec)}")
print(f"Routes: {len(route_features)}")
print(f"River debate features: {len(debate_river_features)}")
print(f"China rivers (sr<=6): {len(china_river_features)}")
print(f"Corpus total chars (45 fetched texts): {total_chars} (Yunnan share: {round(yunnan_chars/total_chars*100,1)}%)")
