import type { AnchorProperties, SymbolSpriteId } from '../types/xiake';

export interface SymbolMeta {
  id: SymbolSpriteId;
  label: string;
  category: '自然地貌' | '人文行旅' | '生死事件';
  description: string;
  url: string;
}

export const SYMBOL_CATALOG: SymbolMeta[] = [
  { id: '01_karst_cave', label: '岩溶洞穴', category: '自然地貌', description: '钟乳石笋与地下喀斯特溶洞', url: '/assets/symbols/01_karst_cave.png' },
  { id: '02_karst_peaks', label: '峰林峻岳', category: '自然地貌', description: '喀斯特峰林与名山险峰群', url: '/assets/symbols/02_karst_peaks.png' },
  { id: '03_underground_river', label: '伏流暗河', category: '自然地貌', description: '岩层伏流与瀑布水文构造', url: '/assets/symbols/03_underground_river.png' },
  { id: '04_volcano_geothermal', label: '火山热海', category: '自然地貌', description: '新生代火山锥与地热沸泉', url: '/assets/symbols/04_volcano_geothermal.png' },
  { id: '05_ancient_pass', label: '城门关隘', category: '人文行旅', description: '明代城关与启程要冲', url: '/assets/symbols/05_ancient_pass.png' },
  { id: '06_mountain_temple', label: '名山寺庵', category: '人文行旅', description: '古刹宿旅与道佛名山坛场', url: '/assets/symbols/06_mountain_temple.png' },
  { id: '07_ancient_postroad', label: '古道驿程', category: '人文行旅', description: '明代山道、石碑与行旅里程', url: '/assets/symbols/07_ancient_postroad.png' },
  { id: '08_river_ferry', label: '江河渡口', category: '人文行旅', description: '舟楫水路与江源津渡考察', url: '/assets/symbols/08_river_ferry.png' },
  { id: '09_bandit_ambush', label: '遇盗险境', category: '生死事件', description: '湘江夜劫与箱箧失物险途', url: '/assets/symbols/09_bandit_ambush.png' },
  { id: '10_starvation_hardship', label: '绝粮危途', category: '生死事件', description: '断粮涉险与极致生存考验', url: '/assets/symbols/10_starvation_hardship.png' },
  { id: '11_jingwen_stupa', label: '静闻莲塔', category: '生死事件', description: '静闻病逝永诀与千里负骨瘞葬', url: '/assets/symbols/11_jingwen_stupa.png' },
  { id: '12_famous_revisit', label: '重登绝顶', category: '生死事件', description: '再访名山、攀越雪峰与实证纠谬', url: '/assets/symbols/12_famous_revisit.png' },
];

export function resolveAnchorSprite(props: AnchorProperties): SymbolSpriteId {
  // Priority 1: Event badges
  if (props.eventBadge === 'robbery') return '09_bandit_ambush';
  if (props.eventBadge === 'starvation') return '10_starvation_hardship';
  if (props.eventBadge === 'burial') return '11_jingwen_stupa';
  if (props.eventBadge === 'revisit') return '12_famous_revisit';

  // Priority 2: Specific landmark semantic overrides for rich visual variety
  const id = props.id;
  if (id.includes('ninghai') || id.includes('jiangyin')) return '05_ancient_pass';
  if (id.includes('guilin_qixing') || id.includes('jianshui_yan')) return '01_karst_cave';
  if (id.includes('yangshuo') || id.includes('huangshan') || id.includes('huashan') || id.includes('guifeng')) return '02_karst_peaks';
  if (id.includes('huangguoshu') || id.includes('jiulihu') || id.includes('qujing')) return '03_underground_river';
  if (props.categories.includes('volcano_geothermal')) return '04_volcano_geothermal';
  if (id.includes('baiyue') || id.includes('songshan') || id.includes('wudang') || id.includes('xishan') || id.includes('hengshan')) return '06_mountain_temple';
  if (id.includes('wuyi') || id.includes('minyou') || id.includes('zhangzhou') || id.includes('lanxi') || id.includes('lijiang')) return '08_river_ferry';
  if (id.includes('dali_cangshan') || id.includes('wutaishan')) return '12_famous_revisit';
  if (id.includes('tiantai') || id.includes('yandang') || id.includes('lushan')) return '07_ancient_postroad';

  // Fallback
  if (props.categories.includes('karst')) return '01_karst_cave';
  if (props.categories.includes('river_source')) return '08_river_ferry';
  return '07_ancient_postroad';
}

export const PHASE_META = {
  phase1_mountains: {
    label: '阶段一 · 东南与中岳名山',
    shortLabel: '名山初探',
    years: '1613–1623',
    color: '#28594B',
    lightColor: '#28594B',
  },
  phase2_north_south: {
    label: '阶段二 · 闽游重访与北岳',
    shortLabel: '北游纵横',
    years: '1628–1635',
    color: '#284966',
    lightColor: '#284966',
  },
  phase3_southwest: {
    label: '阶段三 · 万里遐征入西南',
    shortLabel: '万里遐征',
    years: '1636–1640',
    color: '#9E2A22',
    lightColor: '#9E2A22',
  },
} as const;
