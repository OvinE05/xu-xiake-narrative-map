import { resolveAnchorEvent, resolveAnchorSprite } from '../map/symbolMapping.ts';
import type { AnchorFeature, AppMode, SymbolSpriteId, ThemeCategory, TravelPhase } from '../types/xiake';

export type Perspective = 'science' | 'human';
export type LabTab = 'river' | 'karst' | 'elevation' | 'analytics';
export type CompanionFilter = 'all' | 'jingwen' | 'gupu' | 'events';

export interface ExploreFilters {
  maxYear: number;
  visiblePhases: Record<TravelPhase, boolean>;
  activeCategory: ThemeCategory | 'all';
  companionFilter: CompanionFilter;
  selectedSpriteFilter: SymbolSpriteId | null;
  showRoutes: boolean;
  searchQuery: string;
}

export interface StoryState {
  actIndex: number;
  perspective: Perspective;
  cursorSequence: number;
  isEpilogue: boolean;
}

export const ACT_RANGES = [[1, 12], [13, 17], [18, 26], [27, 36]] as const;
export const EPILOGUE_INDEX = ACT_RANGES.length;
export const JIANGYIN_ID = 'anh_1636_jiangyin';

export const DEFAULT_FILTERS: ExploreFilters = {
  maxYear: 1640,
  visiblePhases: { phase1_mountains: true, phase2_north_south: true, phase3_southwest: true },
  activeCategory: 'all',
  companionFilter: 'all',
  selectedSpriteFilter: null,
  showRoutes: true,
  searchQuery: '',
};

// 只折叠本舆图地名、篇名及纪事中的异体字，保留展示和引用底本的字形。
const SEARCH_VARIANTS = new Map(
  ('灕漓 陽阳 曉晓 覽览 臨临 際际 錚铮 筍笋 尋寻 飲饮 從从 頭头 縣县 態态 閱阅 見见 畫画 隱隐 雙双 處处 還还 開开 飛飞 萬万 遊游 記记 紀纪 後后 閩闽 粵粤 寧宁 門门 樑梁 華华 頂顶 靈灵 龍龙 嶽岳 齊齐 雲云 ' +
   '黃黄 蓮莲 湯汤 廬庐 鯉鲤 當当 絕绝 臺台 葉叶 懸悬 飛飞 陰阴 長长 閭闾 蘭兰 陽阳 ' +
   '龜龟 盜盗 灕漓 靜静 聞闻 訣诀 樹树 盤盘 臨临 顏颜 雞鸡 瘞瘗 麗丽 點点 蒼苍 ' +
   '騰腾 鷹鹰 熱热 糧粮 顧顾 僕仆 終终 斷断 訪访 縣县 風风 區区 東东 樂乐 鄭郑 ' +
   '陝陕 漢汉 蘇苏 錫锡 鎮镇 貴贵 順顺 溫温 廣广 園园 興兴 舊旧 賓宾 遺遗 巖岩 ' +
   '灣湾 衝冲 恆恒 峯峰 館馆').split(' ').map((pair) => [pair[0], pair[1]]),
);

export function matchCharacter(char: string) {
  return SEARCH_VARIANTS.get(char) ?? char;
}

export function searchForm(value: string) {
  return Array.from(value.normalize('NFKC').toLowerCase(), matchCharacter)
    .join('').replace(/[《》()、·，。\s]/gu, '')
    .replaceAll('雁宕', '雁荡').replace(/武[彜彝]/gu, '武夷');
}

export function filterAnchors(anchors: AnchorFeature[], filters: ExploreFilters): AnchorFeature[] {
  const terms = filters.searchQuery.split(/\s+/u).map(searchForm).filter(Boolean);
  return anchors.filter(({ properties: p }) => {
    if (p.year > filters.maxYear || !filters.visiblePhases[p.phase]) return false;
    if (filters.activeCategory !== 'all' && !p.categories.includes(filters.activeCategory)) return false;
    if (filters.selectedSpriteFilter && resolveAnchorSprite(p) !== filters.selectedSpriteFilter) return false;
    const entry = resolveAnchorEvent(p);
    const event = entry?.id;
    if (filters.companionFilter === 'jingwen' && p.companion !== 'jingwen' &&
        p.companion !== 'both' && event !== 'farewell' && event !== 'burial') return false;
    if (filters.companionFilter === 'gupu' && p.companion !== 'gupu' &&
        p.companion !== 'both' && event !== 'departure') return false;
    if (filters.companionFilter === 'events' && !event) return false;
    if (!terms.length) return true;
    const fields = [p.ancientName, p.modernName, p.essayTitle, p.year.toString(), entry?.label ?? '',
      ...(p.highlights ?? [])].map(searchForm);
    return terms.every((term) => fields.some((field) => field.includes(term)));
  });
}

export function actForSequence(sequence: number): number {
  return ACT_RANGES.findIndex(([start, end]) => sequence >= start && sequence <= end);
}

export function isScienceStop(anchor: AnchorFeature): boolean {
  const { categories, id } = anchor.properties;
  return id !== JIANGYIN_ID &&
    (categories.some((category) => category === 'karst' || category === 'river_source' || category === 'volcano_geothermal') ||
      (categories.includes('famous_mountain') && !categories.includes('human_story')));
}

export function isCompanionStop(anchor: AnchorFeature): boolean {
  const event = resolveAnchorEvent(anchor.properties)?.id;
  return event === 'robbery' || event === 'farewell' || event === 'burial' ||
    event === 'starvation' || event === 'departure';
}

interface AtlasHash {
  mode?: AppMode;
  actIndex?: number;
  anchorId?: string;
  perspective?: Perspective;
  labTab?: LabTab;
}

export function readAtlasHash(hash: string): AtlasHash {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const mode = params.get('mode');
  const act = params.get('act');
  const perspective = params.get('perspective');
  const labTab = params.get('labTab');
  return {
    mode: mode === 'story' || mode === 'explore' || mode === 'labs' ? mode : undefined,
    actIndex: act && /^[1-5]$/.test(act) ? Number(act) - 1 : undefined,
    anchorId: params.get('anchor') || undefined,
    perspective: perspective === 'science' || perspective === 'human' ? perspective : undefined,
    labTab: labTab === 'river' || labTab === 'karst' || labTab === 'elevation' || labTab === 'analytics' ? labTab : undefined,
  };
}

interface AtlasState {
  anchors: AnchorFeature[];
  activeAnchor: AnchorFeature | null;
  mode: AppMode;
  story: StoryState;
  filters: ExploreFilters;
  labTab: LabTab;
  cameraRevision: number;
}

export const INITIAL_ATLAS: AtlasState = {
  anchors: [],
  activeAnchor: null,
  mode: 'story',
  story: { actIndex: 0, perspective: 'science', cursorSequence: 1, isEpilogue: false },
  filters: DEFAULT_FILTERS,
  labTab: 'river',
  cameraRevision: 0,
};

type AtlasAction =
  | { type: 'load'; anchors: AnchorFeature[]; hash: AtlasHash }
  | { type: 'hash'; hash: AtlasHash }
  | { type: 'select'; anchor: AnchorFeature }
  | { type: 'act'; actIndex: number; anchor?: AnchorFeature }
  | { type: 'perspective'; perspective: Perspective }
  | { type: 'filters'; filters: Partial<ExploreFilters> }
  | { type: 'resetFilters' }
  | { type: 'mode'; mode: AppMode }
  | { type: 'labTab'; labTab: LabTab }
  | { type: 'labJump'; anchor?: AnchorFeature; category?: ThemeCategory | 'all' };

function selectAnchor(state: AtlasState, activeAnchor: AnchorFeature | null, recenter = false): AtlasState {
  const sequence = activeAnchor?.properties.sequence;
  const actIndex = sequence === undefined ? -1 : actForSequence(sequence);
  const story = sequence !== undefined && actIndex >= 0
    ? { ...state.story, actIndex, cursorSequence: sequence, isEpilogue: false }
    : state.story;
  const cameraRevision = recenter || activeAnchor !== state.activeAnchor ? state.cameraRevision + 1 : state.cameraRevision;
  return { ...state, activeAnchor, story, cameraRevision };
}

function nearestVisible(state: AtlasState, visible: AnchorFeature[]): AnchorFeature | null {
  const sequence = state.activeAnchor?.properties.sequence ?? state.story.cursorSequence;
  return visible.reduce<AnchorFeature | null>((nearest, anchor) =>
    !nearest || Math.abs(anchor.properties.sequence - sequence) < Math.abs(nearest.properties.sequence - sequence)
      ? anchor : nearest, null);
}

function reconcile(state: AtlasState): AtlasState {
  if (state.mode === 'labs') return state;
  if (state.mode === 'explore') {
    const visible = filterAnchors(state.anchors, state.filters);
    if (state.activeAnchor && visible.includes(state.activeAnchor)) return state;
    const nearest = selectAnchor(state, nearestVisible(state, visible));
    // 打开舆图时的自动定位不打断尾声。点站、拖动时间轴、播放或考据跳转才继续行纪。
    return state.story.isEpilogue ? { ...nearest, story: state.story } : nearest;
  }
  if (state.story.isEpilogue) {
    return state.activeAnchor ? selectAnchor(state, null) : state;
  }
  if (state.activeAnchor) return state;
  return selectAnchor(state, nearestVisible(state, state.anchors));
}

function enterAct(state: AtlasState, actIndex: number, anchor?: AnchorFeature): AtlasState {
  if (actIndex === EPILOGUE_INDEX) {
    return {
      ...state,
      activeAnchor: null,
      story: { ...state.story, actIndex, isEpilogue: true },
      cameraRevision: state.cameraRevision + 1,
    };
  }
  const range = ACT_RANGES[actIndex];
  if (!range) return state;
  const target = anchor ?? state.anchors.find((item) => actForSequence(item.properties.sequence) === actIndex);
  return selectAnchor({
    ...state,
    story: { ...state.story, actIndex, cursorSequence: range[0], isEpilogue: false },
  }, target ?? null, true);
}

function applyHash(state: AtlasState, hash: AtlasHash): AtlasState {
  let next = {
    ...state,
    mode: hash.mode ?? state.mode,
    labTab: hash.labTab ?? state.labTab,
    story: { ...state.story, perspective: hash.perspective ?? state.story.perspective },
  };
  const linked = next.anchors.find((anchor) => anchor.properties.id === hash.anchorId);
  if (hash.actIndex === EPILOGUE_INDEX) {
    if (!next.story.isEpilogue) next = enterAct(next, EPILOGUE_INDEX);
    if (next.mode === 'story') return selectAnchor(next, null);
  } else if (hash.actIndex !== undefined && (next.story.isEpilogue || !linked)) {
    next = enterAct(next, hash.actIndex);
  }
  if (linked) {
    if (next.mode === 'explore' && !filterAnchors([linked], next.filters).length) {
      next = { ...next, filters: DEFAULT_FILTERS };
    }
    next = selectAnchor(next, linked, true);
  }
  return reconcile(next);
}

export function atlasReducer(state: AtlasState, action: AtlasAction): AtlasState {
  switch (action.type) {
    case 'load':
      return applyHash(selectAnchor({ ...state, anchors: action.anchors }, action.anchors[0] ?? null), action.hash);
    case 'hash':
      return applyHash(state, action.hash);
    case 'select':
      return selectAnchor(state, action.anchor, true);
    case 'act':
      return enterAct(state, action.actIndex, action.anchor);
    case 'perspective':
      return { ...state, story: { ...state.story, perspective: action.perspective } };
    case 'filters':
      return reconcile({ ...state, filters: { ...state.filters, ...action.filters } });
    case 'resetFilters':
      return reconcile({ ...state, filters: DEFAULT_FILTERS });
    case 'mode':
      return reconcile({ ...state, mode: action.mode, cameraRevision: state.cameraRevision + 1 });
    case 'labTab':
      return { ...state, labTab: action.labTab };
    case 'labJump': {
      const filters = { ...DEFAULT_FILTERS, activeCategory: action.category ?? 'all' };
      const next = { ...state, mode: 'explore' as const, filters };
      const target = action.anchor ?? filterAnchors(state.anchors, filters)[0];
      return selectAnchor(next, target ?? null, true);
    }
  }
}

/** Read results by name relevance. Map playback keeps the original chronological order. */
export function findStops(anchors:AnchorFeature[], query:string):AnchorFeature[] {
  const terms = query.trim().split(/\s+/).map(searchForm).filter(Boolean);
  if (!terms.length) return anchors;
  const matches = filterAnchors(anchors,{...DEFAULT_FILTERS, searchQuery:query});
  const rank = ({properties:p}: AnchorFeature) => {
    const name = searchForm(p.ancientName.split('（')[0]);
    if (name===terms[0]) return 0;
    if (terms.some(term=>name.includes(term))) return 1;
    return 2;
  };
  return anchors.filter(anchor => {
    if (matches.includes(anchor)) return true;
    const text=searchForm(anchor.properties.originalQuote + anchor.properties.xiakeObservation);
    return terms.every(term=>text.includes(term));
  }).sort((a,b)=>rank(a)-rank(b));
}

