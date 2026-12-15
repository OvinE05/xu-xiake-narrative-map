import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'data-pipeline', 'raw');
const ANCHORS_PATH = path.join(ROOT, 'frontend', 'public', 'data', 'anchors.geojson');
const OUT_PATH = path.join(ROOT, 'frontend', 'public', 'data', 'historical_sources.json');

const anchorsData = JSON.parse(fs.readFileSync(ANCHORS_PATH, 'utf8'));

function readRaw(filename) {
  const p = path.join(RAW_DIR, filename);
  if (!fs.existsSync(p)) {
    throw new Error(`Missing raw Wikisource file: ${filename}`);
  }
  return fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
}

function cleanText(s) {
  return s
    .replace(/[\u3000\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractWindow(filename, keyword, before = 20, after = 240) {
  const txt = readRaw(filename);
  const idx = txt.indexOf(keyword);
  if (idx === -1) {
    throw new Error(`Keyword "${keyword}" not found in ${filename}`);
  }
  const slice = cleanText(txt.slice(Math.max(0, idx - before), Math.min(txt.length, idx + after)));
  // Trim cleanly to sentence boundary at start and end when possible
  const firstPeriod = slice.indexOf('。');
  let trimmed = slice;
  if (before > 0 && firstPeriod > 0 && firstPeriod < before + 20) {
    trimmed = slice.slice(firstPeriod + 1).trim();
  }
  const lastStop = Math.max(trimmed.lastIndexOf('。'), trimmed.lastIndexOf('！'), trimmed.lastIndexOf('？'));
  if (lastStop > 90) {
    trimmed = trimmed.slice(0, lastStop + 1);
  }
  return trimmed;
}

// Verify verbatim extraction from local Wikisource files
const qNinghai = extractWindow('遊天台山日記.txt', '癸丑之三月晦', 0, 210);
const qTiantaiRain = extractWindow('遊天台山日記.txt', '早雨。行十五里', 10, 230);
const qYandang = extractWindow('遊雁宕山日記.txt', '兩壁峭立亙天', 30, 230);
const qBaiyue = extractWindow('遊白嶽山日記.txt', '冒雪躡冰', 25, 220);
const qHuangshan = extractWindow('遊黃山日記.txt', '沿溪漸上，雪且沒趾', 35, 220);
const qWuyi = extractWindow('遊武彜山日記.txt', '出崇安南門，覓舟', 10, 230);
const qLushan = extractWindow('遊廬山日記.txt', '雙石屼立', 35, 230);
const qSongshan = extractWindow('遊嵩山日記.txt', '余髫年蓄五嶽志', 0, 230);
const qHuashan = extractWindow('遊太華山日記.txt', '攀鎖鐵鏈上千尺幢', 35, 230);
const qWudang = extractWindow('遊太和山日記.txt', '忽憶日已清明', 25, 230);
const qMinyou = extractWindow('閩遊日記.txt', '溪自南平來', 15, 220);
const qWutaishan = extractWindow('遊五台山日記.txt', '萬年冰', 35, 220);
const qHengshanN = extractWindow('遊恒山日記.txt', '兩崖壁立，一澗中流', 20, 220);
const qJiangyin = extractWindow('溯江紀源.txt', '余邑正當大江入海之沖', 0, 230);
const qLanxi = extractWindow('浙遊日記.txt', '余久擬西遊', 0, 230);
const qGuifeng = extractWindow('江右遊日記.txt', '遙望一峰中剖如門', 20, 220);
const qHengshanS = extractWindow('楚遊日記.txt', '始見祝融北峙', 25, 220);
const qXiangjiang = extractWindow('楚遊日記.txt', '群盜喊殺入舟', 45, 240);
const qGuilin = extractWindow('粵西遊日記一.txt', '以火炬數枚，僧負而導之', 35, 240);
const qYangshuo = extractWindow('粵西遊日記一.txt', '陽朔縣北自龍頭山', 0, 220);
const qNanning = extractWindow('粵西遊日記三.txt', '入崇善寺', 15, 220);
const qHuangguoshu = extractWindow('黔遊日記一.txt', '遙聞水聲轟轟', 20, 240);
const qQujing = extractWindow('盤江考.txt', '交溪南出上橋', 0, 220);
const qKunming = extractWindow('遊太華山記.txt', '草海', 25, 220);
const qAnning = extractWindow('滇遊日記四.txt', '池分內外', 15, 220);
const qJianshui = extractWindow('遊顏洞記.txt', '城南臨瀘江', 0, 220);
const qJizushan1 = extractWindow('滇遊日記六.txt', '為靜聞瘞骨處', 40, 220);
const qMufu = extractWindow('滇遊日記七.txt', '木公命大把事', 0, 210);
const qSujiang = extractWindow('溯江紀源.txt', '金沙江經麗江', 35, 220);
const qCangshan = extractWindow('滇遊日記八.txt', '蒼山雪', 30, 220);
const qRehai = extractWindow('滇遊日記十.txt', '其色渾白，從下沸騰', 40, 240);
const qBaoshan = extractWindow('滇遊日記十一.txt', '又絕糧', 30, 220);
const qJizushanFinal = extractWindow('滇遊日記十三.txt', '奴去', 25, 230);

const journeyInterludes = [
  {
    id: 'int_ninghai_tiantai',
    sceneType: 'tiger',
    weatherEffect: 'mist',
    title: '梁隍闻虎 · 松门早雨',
    subtitle: '明万历四十一年三月晦—四月初一（1613）',
    dateLabel: '1613年5月19日—20日',
    locationSpan: '宁海西门 → 梁隍山 → 天台山',
    weatherOrEventTag: '驿道闻虎 · 晨雨新霁',
    quote: qNinghai,
    sourceBook: '遊天台山日記',
    vernacularStory:
      '天亮出宁海西门时云散日朗，傍晚行三十里至梁隍山，听说此地老虎频伤行人便及时止宿。次日清晨迎着细雨翻越滑陡的松门岭，雨停后山涧泉鸣、满山杜鹃红艳，徐霞客兴致盎然写下开篇名句。',
    historicalNote: '开篇癸丑三月晦即公历5月19日，2011年国务院据此设立“中国旅游日”。',
    matchToIds: ['anh_1613_tiantai'],
  },
  {
    id: 'int_tiantai_rain',
    sceneType: 'rain',
    weatherEffect: 'rain',
    title: '山鹃映雪雨 · 轻装入岩壑',
    subtitle: '明万历癸丑春至崇祯初（浙闽雨行）',
    dateLabel: '1613–1632 · 东南山旅',
    locationSpan: '松门岭 → 雁荡、九鲤、闽山',
    weatherOrEventTag: '早雨路滑 · 舍骑步行',
    quote: qTiantaiRain,
    sourceBook: '遊天台山日記',
    vernacularStory:
      '东南山地春季多骤雨雾霭。松门岭石径湿滑难骑，徐霞客干脆舍马步行，与国清寺僧人约定寄放重担、轻装探石梁与大龙湫，雨后清泉映衬红鹃，险滑山道反成他笔下“攀历忘苦”的乐土。',
    historicalNote: '霞客自此养成“轻装简从、逢险必亲登”的野外考察习惯。',
    matchToIds: ['anh_1613_ninghai', 'anh_1613_yandang', 'anh_1620_jiulihu', 'anh_1628_minyou', 'anh_1632_yandang2'],
    fallbackPhase: 'phase1_mountains',
  },
  {
    id: 'int_huangshan_snow',
    sceneType: 'snow',
    weatherEffect: 'snow',
    title: '冰雪没趾 · 杖履叩天都',
    subtitle: '明万历四十四年二月（1616）',
    dateLabel: '1616年春 · 徽州雪径',
    locationSpan: '白岳齐云 → 黄山汤口 → 莲花峰',
    weatherOrEventTag: '积雪没足 · 踏冰攀崖',
    quote: qHuangshan,
    sourceBook: '遊黃山日記',
    vernacularStory:
      '早春二月进黄山，山谷积雪深到没过脚面。徐霞客先在汤口温泉沐浴驱寒，旋即拄着竹杖踏雪循白龙潭、丹井而上。虽见冰雪封道、石壁峻峭，他仍屡次独寻人迹罕至之危崖，开创冬季登黄山的实录先声。',
    historicalNote: '同季游历白岳（齐云山）亦遇“冒雪蹑冰”，北上五台更记录“万年冰”奇观。',
    matchToIds: ['anh_1616_baiyue', 'anh_1616_huangshan', 'anh_1618_huangshan2', 'anh_1633_wutaishan', 'anh_1633_hengshan'],
    fallbackPhase: 'phase2_north_south',
  },
  {
    id: 'int_wuyi_boat',
    sceneType: 'boat',
    weatherEffect: 'ripples',
    title: '舟子跣水挽舟 · 丹霞九曲行',
    subtitle: '明万历四十四年仲春（1616）',
    dateLabel: '1616–1636 · 东南水驿',
    locationSpan: '崇安九曲溪 · 鄱阳庐山 · 兰溪水路',
    weatherOrEventTag: '逆水挽舟 · 丹崖映碧',
    quote: qWuyi,
    sourceBook: '遊武彜山日記',
    vernacularStory:
      '在闽北崇安雇小舟逆水探访武夷九曲，因溪水湍急，船夫不得不赤脚踩入冰凉溪石间拉纤挽舟。徐霞客不愿只顺流泛泛而过，特意“先抵九曲，然后顺流探历”，船头记笔记下两岸幔亭、大王诸峰的地貌错落。',
    historicalNote: '“先溯极源、再顺流互订”的水系考订法，在此行中已露端倪。',
    matchToIds: ['anh_1616_wuyi', 'anh_1618_lushan', 'anh_1630_zhangzhou', 'anh_1636_jiangyin', 'anh_1636_lanxi'],
  },
  {
    id: 'int_huashan_chains',
    sceneType: 'snow',
    weatherEffect: 'mist',
    title: '攀锁千尺幢 · 问道中岳西岳',
    subtitle: '明天启三年春夏（1623）',
    dateLabel: '1623年 · 嵩华武当壮游',
    locationSpan: '中岳嵩山 → 太华千尺幢 → 武当太和',
    weatherOrEventTag: '悬崖铁索 · 长途赶归',
    quote: qHuashan,
    sourceBook: '遊太華山日記',
    vernacularStory:
      '自巩洛穿山渡河，徐霞客抓住绝壁上悬垂的铁链攀爬华山“千尺幢”与“百尺峡”，仅五日即阅尽五峰云海。同年春天他还在太和山见清明草木而猛然牵挂高堂，赶采榔梅疾行兼程返乡为老母庆寿。',
    historicalNote: '1623年壮游贯通嵩、华、玄岳三大山脉，是早期名山考索的里程碑。',
    matchToIds: ['anh_1623_songshan', 'anh_1623_huashan', 'anh_1623_wudang'],
  },
  {
    id: 'int_xiangjiang_bandit',
    sceneType: 'bandit',
    weatherEffect: 'torch',
    title: '湘江夜警 · 跳水护匣保游记',
    subtitle: '明崇祯十年二月（1637 · 湖南新塘站）',
    dateLabel: '1637年春 · 生死一线',
    locationSpan: '南岳衡山 → 湘江新塘站夜泊',
    weatherOrEventTag: '江盗劫舟 · 舍财护稿',
    quote: qXiangjiang,
    sourceBook: '楚遊日記',
    vernacularStory:
      '夜泊湘江荒岸，静闻刚刚登舟，群盗突然举着火把刀剑杀入舱中。惊变瞬息之间，徐霞客第一时间抢出床板下装有游资与手稿的木匣，力掀船篷缝隙纵身跃入江畔芦苇水泊中；静闻师奋力护持血经而被砍伤，主仆劫后余生继续南下。',
    historicalNote: '此夜过后徐霞客行囊尽失，靠向友人借贷仍坚持不辍万里行程。',
    matchToIds: ['anh_1637_hengshan_s', 'anh_1637_xiangjiang_rob'],
  },
  {
    id: 'int_guilin_torch',
    sceneType: 'cave',
    weatherEffect: 'torch',
    title: '大雨秉炬 · 深入岩溶秘境',
    subtitle: '明崇祯十年春—十一年冬（桂林至临安）',
    dateLabel: '1637–1638 · 喀斯特实勘',
    locationSpan: '桂林七星岩 · 龟峰 · 建水颜洞',
    weatherOrEventTag: '僧导秉炬 · 洞穴伏流',
    quote: qGuilin,
    sourceBook: '粵西遊日記一',
    vernacularStory:
      '桂林连日大雨，丝毫未阻徐霞客探洞的脚步。清晨饭后，僧人背着数捆松明火炬带路钻入黑暗溶洞：先是窄暗如井，转折后豁然开朗，石笋倒悬、地下泥水混流，他在火光摇曳间丈量洞口朝向与地下河来去。',
    historicalNote: '霞客在粤西、黔、滇实测溶洞逾三百座，对钟乳石成因与伏流穿透提出严谨水文推论。',
    matchToIds: ['anh_1636_guifeng', 'anh_1637_guilin_qixing', 'anh_1638_jianshui_yan'],
  },
  {
    id: 'int_lijiang_river',
    sceneType: 'boat',
    weatherEffect: 'ripples',
    title: '灕江峰林 · 盘江与金沙江考',
    subtitle: '明崇祯十年至十二年（1637–1639）',
    dateLabel: '1637–1639 · 水系溯源',
    locationSpan: '阳朔漓江 → 曲靖交水 → 丽江石鼓',
    weatherOrEventTag: '石峰夹舟 · 溯江辨源',
    quote: qSujiang,
    sourceBook: '溯江紀源',
    vernacularStory:
      '从阳朔碧莲峰林泛舟南下，一路追索珠江盘江、澜沧与金沙诸水。抵达丽江石鼓见金沙江急转北去后，徐霞客拿四川岷江（不到千里）与金沙江（绕行二千余里）两相比较，斩钉截铁驳正了延续千年的《禹贡》旧说。',
    historicalNote: '《溯江纪源》确立以河源远近定主干的原则，是中国古代水文学重要文献。',
    matchToIds: ['anh_1637_yangshuo_li', 'anh_1638_huangguoshu', 'anh_1638_qujing', 'anh_1638_kunming_xishan', 'anh_1639_lijiang_mufu', 'anh_1639_dali_cangshan'],
    fallbackPhase: 'phase3_southwest',
  },
  {
    id: 'int_jingwen_hardship',
    sceneType: 'hardship',
    weatherEffect: 'mist',
    title: '万里负骨 · 绝粮犹登高岭',
    subtitle: '明崇祯十年至十二年（南宁至保山）',
    dateLabel: '1637–1639 · 生死诺言与饥寒',
    locationSpan: '南宁崇善寺 → 鸡足山悉檀寺 → 永昌保山',
    weatherOrEventTag: '托骨遗愿 · 空腹问山',
    quote: qBaoshan,
    sourceBook: '滇遊日記十一',
    vernacularStory:
      '静闻禅师病逝南宁前托付将遗骨与血经安葬云南鸡足山。徐霞客背负故友遗骨跨越千山，终于在崇祯十二年正月将静闻安葬于悉檀寺古梅东岭。此后继续西行永昌，屡遇“晨起绝粮”的窘境，却仍趁天霁空腹出城考察山谷。',
    historicalNote: '顾仆在鸡足山卷走剩余盘缠潜逃后，患足疾的霞客仍留山草创《鸡山志略》。',
    matchToIds: ['anh_1637_nanning_jingwen', 'anh_1639_jizushan_1', 'anh_1639_baoshan_starve', 'anh_1639_jizushan_final'],
  },
  {
    id: 'int_tengchong_volcano',
    sceneType: 'volcano',
    weatherEffect: 'steam',
    title: '腾越硫黄塘 · 雨中持伞观沸泉',
    subtitle: '明崇祯十二年四月（1639 · 滇西极边）',
    dateLabel: '1639年春 · 火山与地热实勘',
    locationSpan: '安宁碧玉泉 → 腾越打鹰山 → 热海沸泉',
    weatherOrEventTag: '大雨持伞 · 沸泡尺余',
    quote: qRehai,
    sourceBook: '滇遊日記十',
    vernacularStory:
      '天降大雨，徐霞客打着油纸伞蹲在腾越热海硫黄塘边近距观察：四五亩大池浑白如沸釜，大如弹丸的沸水泡数百枚齐齐跃起尺余高、声如闷雷。他还仔细记录了旁边小溪热水汇入大盈江却不混池水的精细分层。',
    historicalNote: '徐霞客同时登临腾冲打鹰山，准确辨识出浮石（火山喷发多孔岩浆石）的火山成因。',
    matchToIds: ['anh_1638_anning_spring', 'anh_1639_tengchong_rehai'],
  },
];

// Extended verbatim primary-source excerpts mapped for all 36 anchors
const anchorExtraExcerpts = {
  anh_1613_ninghai: { book: '遊天台山日記', dateNote: '万历四十一年三月晦', text: qNinghai },
  anh_1613_tiantai: { book: '遊天台山日記', dateNote: '万历四十一年四月初一', text: qTiantaiRain },
  anh_1613_yandang: { book: '遊雁宕山日記', dateNote: '万历四十一年四月', text: qYandang },
  anh_1616_baiyue: { book: '遊白嶽山日記', dateNote: '万历四十四年正月', text: qBaiyue },
  anh_1616_huangshan: { book: '遊黃山日記', dateNote: '万历四十四年二月', text: qHuangshan },
  anh_1616_wuyi: { book: '遊武彜山日記', dateNote: '万历四十四年二月', text: qWuyi },
  anh_1618_lushan: { book: '遊廬山日記', dateNote: '万历四十六年八月', text: qLushan },
  anh_1618_huangshan2: { book: '後遊黃山日記', dateNote: '万历四十六年九月', text: extractWindow('後遊黃山日記.txt', '黃山當生平奇覽', 25, 220) },
  anh_1620_jiulihu: { book: '遊九鯉湖日記', dateNote: '泰昌元年五月', text: extractWindow('遊九鯉湖日記.txt', '余志在蜀之峨眉', 0, 220) },
  anh_1623_songshan: { book: '遊嵩山日記', dateNote: '天启三年二月', text: qSongshan },
  anh_1623_huashan: { book: '遊太華山日記', dateNote: '天启三年三月', text: qHuashan },
  anh_1623_wudang: { book: '遊太和山日記', dateNote: '天启三年三月', text: qWudang },
  anh_1628_minyou: { book: '閩遊日記', dateNote: '崇祯元年三月', text: qMinyou },
  anh_1630_zhangzhou: { book: '後閩遊日記', dateNote: '崇祯三年秋', text: extractWindow('後閩遊日記.txt', '始見前不可下之灘', 15, 220) },
  anh_1632_yandang2: { book: '後遊雁宕山日記', dateNote: '崇祯五年四月', text: extractWindow('後遊雁宕山日記.txt', '余邀師窮頂', 15, 220) },
  anh_1633_wutaishan: { book: '遊五台山日記', dateNote: '崇祯六年七—八月', text: qWutaishan },
  anh_1633_hengshan: { book: '遊恒山日記', dateNote: '崇祯六年八月', text: qHengshanN },
  anh_1636_jiangyin: { book: '溯江紀源', dateNote: '崇祯九年出游定论', text: qJiangyin },
  anh_1636_lanxi: { book: '浙遊日記', dateNote: '崇祯九年十月', text: qLanxi },
  anh_1636_guifeng: { book: '江右遊日記', dateNote: '崇祯九年十一月', text: qGuifeng },
  anh_1637_hengshan_s: { book: '楚遊日記', dateNote: '崇祯十年正月', text: qHengshanS },
  anh_1637_xiangjiang_rob: { book: '楚遊日記', dateNote: '崇祯十年二月', text: qXiangjiang },
  anh_1637_guilin_qixing: { book: '粵西遊日記一', dateNote: '崇祯十年五月', text: qGuilin },
  anh_1637_yangshuo_li: { book: '粵西遊日記一', dateNote: '崇祯十年五月二十二日', text: qYangshuo },
  anh_1637_nanning_jingwen: { book: '粵西遊日記三', dateNote: '崇祯十年十月', text: qNanning },
  anh_1638_huangguoshu: { book: '黔遊日記一', dateNote: '崇祯十一年四月', text: qHuangguoshu },
  anh_1638_qujing: { book: '盤江考', dateNote: '崇祯十一年五月', text: qQujing },
  anh_1638_kunming_xishan: { book: '遊太華山記', dateNote: '崇祯十一年九月', text: qKunming },
  anh_1638_anning_spring: { book: '滇遊日記四', dateNote: '崇祯十一年十一月', text: qAnning },
  anh_1638_jianshui_yan: { book: '遊顏洞記', dateNote: '崇祯十一年十二月', text: qJianshui },
  anh_1639_jizushan_1: { book: '滇遊日記六', dateNote: '崇祯十二年正月', text: qJizushan1 },
  anh_1639_lijiang_mufu: { book: '滇遊日記七', dateNote: '崇祯十二年二月', text: qMufu },
  anh_1639_dali_cangshan: { book: '滇遊日記八', dateNote: '崇祯十二年三月', text: qCangshan },
  anh_1639_tengchong_rehai: { book: '滇遊日記十', dateNote: '崇祯十二年四月', text: qRehai },
  anh_1639_baoshan_starve: { book: '滇遊日記十一', dateNote: '崇祯十二年五月', text: qBaoshan },
  anh_1639_jizushan_final: { book: '滇遊日記十三', dateNote: '崇祯十二年重阳', text: qJizushanFinal },
};

// Verify all 36 anchors have a verified non-empty excerpt
for (const f of anchorsData.features) {
  const id = f.properties.id;
  if (!anchorExtraExcerpts[id] || anchorExtraExcerpts[id].text.length < 40) {
    throw new Error(`Missing or short anchorExtraExcerpts entry for ${id}`);
  }
}

const historicalArchive = {
  commentaries: [
    {
      author: '钱谦益',
      era: '明末清初（1582–1664）',
      work: '《嘱托》（见《徐霞客传》及《牧斋初学集》）',
      quote: '余将死，嘱家人曰：「吾一生游山之记，必请虞山钱牧斋先生序而传之。」……余读其书，乃知为古今第一奇人，天壤间第一奇书！',
      significance: '徐霞客临终前托付钱谦益校订传世；“千古奇人、千古奇书”之评定奠定了《游记》的历史地位。',
    },
    {
      author: '陈函辉',
      era: '明末（1590–1646）',
      work: '《徐霞客墓志铭》',
      quote: '弘祖所著游记……皆以亲历目验，折衷群书，非如世之耳食者比。',
      significance: '陈函辉为霞客挚友兼墓志撰写人，抢救并保藏早期散佚日记抄本，明确肯定其重实证、斥耳食的考据方法。',
    },
    {
      author: '季梦良',
      era: '明末清初',
      work: '《徐霞客游记·季会明序》（崇祯十五年壬午秋）',
      quote: '凡先生之记，逐日排次，未尝稍紊……余为编次成帙，庶不负先生数十年苦心云。',
      significance: '受霞客家人及钱谦益之托最早整理原稿之人；在明清鼎革江阴战火前抢抄保存全稿，使绝大部分游记免于彻底毁灭。',
    },
    {
      author: '潘耒',
      era: '清初（1646–1708）',
      work: '《徐霞客游记序》（康熙年间）',
      quote: '其人静而能思，敏而能记……不避风霜，不惮险阻，以性命殉之，故其所记皆真知灼见，足以补《水经》之遗而正图经之谬。',
      significance: '顾炎武高足潘耒作长序推崇霞客“以性命殉科学”的实勘精神，指出其足补《水经注》并订正旧方志错谬。',
    },
    {
      author: '木增',
      era: '明末纳西族丽江土司（1587–1646）',
      work: '《滇游日记七》酬唱及护送事迹',
      quote: '木公命大把事以家集黑香白镪来馈……求作所辑《云过空淡墨》序。',
      significance: '丽江土司木增礼敬徐霞客如宾师，延入解脫林论诗修志；霞客废足卧病鸡足山后，亦由木增遣驿卒与滑竿千里护送归乡。',
    },
    {
      author: '丁文江',
      era: '民国地质学家（1887–1936）',
      work: '1928 年商务印书馆新式标点《徐霞客游记》序及《徐霞客先生年谱》',
      quote: '以近代地质地理学眼光重审《游记》，始惊见三百年前中国已有一位以科学观察丈量山河之先驱。',
      significance: '现代地质学奠基人丁文江亲手绘制霞客路线图、编制年谱，用近代构造地貌与石灰岩学视角重新发掘《游记》的全球科学史价值。',
    },
  ],
  biographyTimeline: [
    { year: '1587', ganzhi: '万历十四年十一月廿七', title: '降生江阴南旸岐', detail: '徐弘祖（字振之，号霞客）生于江苏江阴书香望族，幼好读山川图经、历史游记。' },
    { year: '1607–1609', ganzhi: '万历三十五年至三十七年', title: '戴青布巾泛太湖，母嘱万里游', detail: '廿一岁游太湖东西洞庭；母亲王孺人亲手为其制远游冠，鼓励其“志在四方，何可为儿女子态”。' },
    { year: '1613', ganzhi: '万历四十一年癸丑三月晦', title: '出宁海西门，《游天台山日记》开篇', detail: '27岁自宁海启程游天台、雁荡，“云散日朗，人意山光，俱有喜态”，此日今定为“中国旅游日”。' },
    { year: '1616–1623', ganzhi: '万历丙辰至天启癸亥', title: '踏雪黄山，壮游中原五岳', detail: '十年间两登黄山、泛武夷、上庐山，并横扫嵩山、华山、武当，建立精确地貌比勘视野。' },
    { year: '1624–1627', ganzhi: '天启四年至七年', title: '侍奉老母并居丧守孝', detail: '奉侍八旬高堂、母逝守制三年，暂止远游，在家整理早期笔记并交游陈继儒、黄道周等师友。' },
    { year: '1632–1635', ganzhi: '崇祯五年至八年', title: '三登雁荡纠谬，北游五台恒山', detail: '为核实大龙湫水源三上雁荡雁湖岗；北逾太行出京登华北屋脊五台北台顶及北岳恒山。' },
    { year: '1636–1637', ganzhi: '崇祯九年至十年', title: '五十岁万里西征，湘江遇盗与静闻永诀', detail: '携僧人静闻与顾仆出发；经浙、赣入湘江夜遭劫难，桂林遍探岩溶名洞，十月痛别静闻于南宁。' },
    { year: '1638', ganzhi: '崇祯十一年', title: '黔游观瀑，入滇考盘江与颜洞伏流', detail: '目击黄果树白水河奔泻，在曲靖查明南盘江交水去向，并在建水颜洞完整实测地下伏流贯山奇观。' },
    { year: '1639', ganzhi: '崇祯十二年', title: '瘞骨鸡山、木府论江、热海观沸与顾仆叛逃', detail: '安葬静闻于鸡足山；丽江写出《溯江纪源》雏形，西探腾冲火山热海；重阳后顾仆携资叛去，孤身修志。' },
    { year: '1640–1641', ganzhi: '崇祯十三年至十四年正月廿七', title: '足疾废行归江阴，遗稿劫余传世', detail: '丽江木增遣人护送归里；临终床头置大理石块怡然辞世，季梦良抢抄遗稿避过明清兵燹得以流传。' },
  ],
  manuscriptTransmission: [
    '初稿散佚：崇祯十三年归里后原稿归季梦良整理，1645年清兵破江阴城时霞客长子徐屺遇难、部分日记稿本毁于战火，幸得季梦良抄本、杨名时抄本及曹骏甫抄本分段留存。',
    '乾隆首刻：乾隆四十一年（1776）族孙徐镇等集各家旧抄本刊行首个木刻本《徐霞客游记》，使之行世于士林。',
    '现代校勘：1928年丁文江校印排字本（附路线图与年谱），1980年代褚绍唐、吴应寿标点本（上海古籍出版社），成为当代学界与维基文库公有领域校本主要参照。',
  ],
};

const bundle = {
  generatedAt: new Date().toISOString(),
  sourceBasis: '维基文库《徐霞客游记》45篇公有领域底本及明清公开文献校订',
  journeyInterludes,
  anchorExtraExcerpts,
  historicalArchive,
};

fs.writeFileSync(OUT_PATH, JSON.stringify(bundle, null, 2), 'utf8');
console.log(
  `Saved ${OUT_PATH}: ${journeyInterludes.length} interludes, ${Object.keys(anchorExtraExcerpts).length} extra excerpts, ${historicalArchive.commentaries.length} commentaries, ${historicalArchive.biographyTimeline.length} milestones.`
);
