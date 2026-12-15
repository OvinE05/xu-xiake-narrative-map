import type { AnchorProperties, SymbolSpriteId } from '../types/xiake';

export interface SymbolMeta {
  id: SymbolSpriteId;
  label: string;
  category: '自然地貌' | '人文行旅' | '行旅纪事';
  description: string;
  url: string;
}

export const SYMBOL_CATALOG: SymbolMeta[] = [
  { id: '01_karst_cave', label: '岩溶洞穴', category: '自然地貌', description: '钟乳石笋与地下喀斯特溶洞', url: '/assets/symbols/01_karst_cave.png' },
  { id: '02_karst_peaks', label: '峰林山岳', category: '自然地貌', description: '名山、险峰和峰林地貌', url: '/assets/symbols/02_karst_peaks.png' },
  { id: '03_underground_river', label: '瀑布泉源', category: '自然地貌', description: '九鲤湖九漈、黄果树瀑布与曲靖南盘江源考', url: '/assets/symbols/03_underground_river.png' },
  { id: '04_volcano_geothermal', label: '火山温泉', category: '自然地貌', description: '安宁碧玉泉与腾越火山热海', url: '/assets/symbols/04_volcano_geothermal.png' },
  { id: '05_ancient_pass', label: '行旅起点', category: '人文行旅', description: '宁海西门与江阴晴山堂', url: '/assets/symbols/05_ancient_pass.png' },
  { id: '06_mountain_temple', label: '名山寺庵', category: '人文行旅', description: '古刹宿旅与道佛名山坛场', url: '/assets/symbols/06_mountain_temple.png' },
  { id: '07_ancient_postroad', label: '旅途离散', category: '行旅纪事', description: '鸡足山顾仆离去', url: '/assets/symbols/07_ancient_postroad.png' },
  { id: '08_river_ferry', label: '江河行舟', category: '人文行旅', description: '舟楫水路与江源考察', url: '/assets/symbols/08_river_ferry.png' },
  { id: '09_bandit_ambush', label: '湘江遇盗', category: '行旅纪事', description: '新塘站夜泊遇盗', url: '/assets/symbols/09_bandit_ambush.png' },
  { id: '10_starvation_hardship', label: '永昌绝粮', category: '行旅纪事', description: '永昌途中断粮', url: '/assets/symbols/10_starvation_hardship.png' },
  { id: '11_jingwen_stupa', label: '静闻纪事', category: '行旅纪事', description: '南宁永诀与鸡足山瘗骨', url: '/assets/symbols/11_jingwen_stupa.png' },
  { id: '12_famous_revisit', label: '重访名山', category: '行旅纪事', description: '再登黄山、重游雁荡山', url: '/assets/symbols/12_famous_revisit.png' },
];

const EVENT_META = {
  robbery: { id: 'robbery', label: '湘江遇盗', spriteId: '09_bandit_ambush' },
  farewell: { id: 'farewell', label: '南宁永诀', spriteId: '11_jingwen_stupa' },
  burial: { id: 'burial', label: '鸡足山瘗骨', spriteId: '11_jingwen_stupa' },
  departure: { id: 'departure', label: '顾仆叛去', spriteId: '07_ancient_postroad' },
  starvation: { id: 'starvation', label: '永昌断粮', spriteId: '10_starvation_hardship' },
  revisit: { id: 'revisit', label: '重访名山', spriteId: '12_famous_revisit' },
} as const;

export function resolveAnchorEvent({ id, eventBadge }: AnchorProperties) {
  if (id === 'anh_1637_nanning_jingwen') return EVENT_META.farewell;
  if (id === 'anh_1639_jizushan_1') return EVENT_META.burial;
  if (id === 'anh_1639_jizushan_final') return EVENT_META.departure;
  return eventBadge && eventBadge !== 'none' ? EVENT_META[eventBadge] : undefined;
}

export function resolveAnchorSprite(props: AnchorProperties): SymbolSpriteId {
  const event = resolveAnchorEvent(props);
  if (event) return event.spriteId;

  const id = props.id;
  if (id.includes('ninghai') || id.includes('jiangyin')) return '05_ancient_pass';
  if (id.includes('guilin_qixing') || id.includes('jianshui_yan')) return '01_karst_cave';
  if (id.includes('yangshuo')) return '02_karst_peaks';
  if (id.includes('huangguoshu') || id.includes('jiulihu') || id.includes('qujing')) return '03_underground_river';
  if (props.categories.includes('volcano_geothermal')) return '04_volcano_geothermal';
  if (['baiyue', 'songshan', 'wudang', 'xishan', 'hengshan', 'wutaishan'].some((name) => id.includes(name))) return '06_mountain_temple';
  if (id.includes('wuyi') || id.includes('lanxi') || props.categories.includes('river_source')) return '08_river_ferry';
  if (props.categories.includes('karst')) return '01_karst_cave';
  return '02_karst_peaks';
}

export type AnchorImportance = 'backbone' | 'regional' | 'ordinary';

const BACKBONE = new Set([1, 3, 5, 8, 11, 15, 16, 18, 22, 25, 31, 32, 34, 36]);
const REGIONAL = new Set([2, 6, 9, 12, 13, 17, 19, 23, 26, 27, 29, 30, 33]);
const REVISITS: Partial<Record<number, string>> = {
  5: 'huangshan', 8: 'huangshan',
  3: 'yandang', 15: 'yandang',
  31: 'jizushan', 36: 'jizushan',
};

export function anchorSymbolMeta({ sequence }: AnchorProperties) {
  const importance: AnchorImportance = BACKBONE.has(sequence) ? 'backbone'
    : REGIONAL.has(sequence) ? 'regional' : 'ordinary';
  return { importance, placeGroupId: REVISITS[sequence] ?? null };
}

export const PHASE_META = {
  phase1_mountains: {
    label: '阶段一 · 东南与中岳名山',
    shortLabel: '名山初探',
    years: '1613–1623',
    color: '#2E5B4E',
    lightColor: '#2E5B4E',
  },
  phase2_north_south: {
    label: '阶段二 · 闽游重访与北岳',
    shortLabel: '北游纵横',
    years: '1628–1635',
    color: '#2D4D68',
    lightColor: '#2D4D68',
  },
  phase3_southwest: {
    label: '阶段三 · 万里遐征入西南',
    shortLabel: '万里遐征',
    years: '1636–1640',
    color: '#9B2B23',
    lightColor: '#9B2B23',
  },
} as const;
