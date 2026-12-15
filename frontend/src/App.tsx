import { StationFilm } from './components/explore/FieldNotes';
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { AnchorFeature, AnchorsCollection, AppMode, CitationsData, HistoricalSourcesBundle, JourneyInterlude, ThemeCategory, UiTheme } from './types/xiake';
import type { MapInsets } from './components/map/XiakeMapCanvas';
import { Finder } from './components/explore/Finder';
import { TopNavBar } from './components/layout/TopNavBar';
import { PrologueOverlay } from './components/story/PrologueOverlay';
import { ElevationTrail } from './components/story/ElevationTrail';
import { StoryTheater } from './components/story/StoryTheater';
import { JourneyInterludeOverlay } from './components/story/JourneyInterludeOverlay';
import { ExploreConsole } from './components/explore/ExploreConsole';
import { AnchorInspectorDrawer } from './components/explore/AnchorInspectorDrawer';
import { musicFor, SCORES } from './state/music';
import { DEFAULT_INTERVAL_MS, MANUAL_TRAVEL_MS, pausePassage, resumePassage, travelDuration, type Passage } from './state/journey';
import { PaintedJourney } from './components/story/PaintedJourney';
import { PassageTitle } from './components/story/PassageTitle';
import { useAmbienceAudio } from './hooks/useAmbienceAudio';
import { useAtlasData } from './hooks/useAtlasData';
import { atlasReducer, filterAnchors, INITIAL_ATLAS, JIANGYIN_ID, EPILOGUE_INDEX, readAtlasHash, type ExploreFilters } from './state/atlasState';
import type { ArchiveTab } from './components/social/CitationsModal';

const XiakeMapCanvas = lazy(() =>
  import('./components/map/XiakeMapCanvas').then((m) => ({ default: m.XiakeMapCanvas }))
);
const EmpiricalLabsModal = lazy(() =>
  import('./components/labs/EmpiricalLabsModal').then((m) => ({ default: m.EmpiricalLabsModal }))
);
const XiakePosterModal = lazy(() =>
  import('./components/social/XiakePosterModal').then((m) => ({ default: m.XiakePosterModal }))
);
const CitationsModal = lazy(() =>
  import('./components/social/CitationsModal').then((m) => ({ default: m.CitationsModal }))
);
const HdPhotoLightbox = lazy(() =>
  import('./components/social/HdPhotoLightbox').then((m) => ({ default: m.HdPhotoLightbox }))
);

const STAMP_STORAGE_KEY = 'xiake_map_stamped_ids_v1';
const THEME_STORAGE_KEY = 'xiake_ui_theme_v3';
type Transit = Passage & { via: 'story' | 'drawer' | 'tour' | 'segment' | 'home' };
type FocusLayer = 'film' | 'lightbox' | 'interlude' | 'poster' | 'archive' | 'prologue' | 'inspector';

// matchToIds 也含跨年代的相似场景，只用于回看。顺读另核对出发站与到达站。
const FEATURED_LEGS: Record<string, [string, string, string]> = {
  int_ninghai_tiantai: ['anh_1613_ninghai', 'anh_1613_tiantai', '聞此於菟'],
  int_huangshan_snow: ['anh_1616_baiyue', 'anh_1616_huangshan', '雪且沒趾'],
  int_huashan_chains: ['anh_1623_songshan', 'anh_1623_huashan', '千尺幢'],
  int_xiangjiang_bandit: ['anh_1637_hengshan_s', 'anh_1637_xiangjiang_rob', '余時未寐'],
  int_guilin_torch: ['anh_1637_xiangjiang_rob', 'anh_1637_guilin_qixing', '火炬數枚'],
  int_lijiang_river: ['anh_1639_jizushan_1', 'anh_1639_lijiang_mufu', '河源屢經尋討'],
  int_tengchong_volcano: ['anh_1639_dali_cangshan', 'anh_1639_tengchong_rehai', '持傘'],
  int_jingwen_hardship: ['anh_1639_tengchong_rehai', 'anh_1639_baoshan_starve', '又絕糧'],
};

type InterludeView = {
  entry: JourneyInterlude;
  variant: 'auto' | 'manual';
  destination?: AnchorFeature;
  banner?: { span: string; date: string; sentence: string };
};

const SEEN_KEY = 'xiake_interludes_seen_v4';
const SILENT_KEY = 'xiake_interludes_silent_v4';
function sessionValue(key: string) {
  try { return sessionStorage.getItem(key) ?? ''; } catch { return ''; }
}

function saveSession(key: string, value: string) {
  try { sessionStorage.setItem(key, value); } catch { /* 仅保留页面内状态 */ }
}

function parseAnchors(data: AnchorsCollection): AnchorsCollection {
  if (!Array.isArray(data?.features) || !data.features.length) throw new Error('缺少古迹数据');
  return { ...data, features: [...data.features].sort((a, b) => a.properties.sequence - b.properties.sequence) };
}

function parseHistory(data: HistoricalSourcesBundle): HistoricalSourcesBundle {
  const archive = data?.historicalArchive;
  if (!Array.isArray(data?.journeyInterludes) || !data.anchorExtraExcerpts ||
      !Array.isArray(archive?.biographyTimeline) || !Array.isArray(archive.commentaries) ||
      !Array.isArray(archive.manuscriptTransmission)) throw new Error('缺少史料数据');
  return data;
}

function parseCitations(data: CitationsData): CitationsData {
  if (!data?.datasetComputed || !Array.isArray(data.institutionalAndPublicCitations)) throw new Error('缺少出处数据');
  return data;
}

const GUTTER = 10;

function useAtlasLayout(loaded: boolean, mode: AppMode, drawer: boolean, directory: boolean) {
  const frame = useRef<HTMLDivElement>(null);
  // 地图异步挂载后，工具栏才会进入可测量的面板集合。
  const [toolsElement, setToolsElement] = useState<HTMLDivElement | null>(null);
  const [padding, setPadding] = useState<MapInsets>({ top: 0, right: 0, bottom: 0, left: 0 });

  useLayoutEffect(() => {
    const host = frame.current;
    if (!loaded || !host) return;
    const root = document.documentElement;
    const panels = new Map(Array.from(host.querySelectorAll<HTMLElement>('[data-occupied]'),
      (el) => [el.dataset.occupied!, el]));
    const rect = (name: string) => {
      const el = panels.get(name);
      return el?.getClientRects().length ? el.getBoundingClientRect() : null;
    };
    const setPx = (el: HTMLElement, key: string, value: number) => {
      const px = Math.ceil(value) + 'px';
      if (el.style.getPropertyValue(key) !== px) el.style.setProperty(key, px);
    };

    const measure = () => {
      const { width, height } = host.getBoundingClientRect();
      const mobile = width < 768;
      const header = Math.ceil((rect('top')?.bottom ?? 0) + GUTTER);
      setPx(root, '--app-top', header);
      const tools = rect('tools');
      const toolBottom = tools ? Math.ceil(tools.bottom + GUTTER) : header;
      setPx(host, '--tools-bottom', toolBottom);

      const story = rect('story');
      const list = directory ? rect('directory') : null;
      const detail = rect('drawer');
      const side = story ?? list;
      const left = !mobile && detail && mode === 'story'
        ? Math.ceil(detail.width + 20 + GUTTER)
        : !mobile && side ? Math.ceil(side.right + GUTTER) : GUTTER;
      // 抽屉入场和手势会平移边缘，尺寸与固定停靠边距仍对应最终占位。
      const drawerStyle = detail && getComputedStyle(panels.get('drawer')!);
      const right = !mobile && mode !== 'story' && detail && drawerStyle
        ? Math.ceil(detail.width + parseFloat(drawerStyle.right) + GUTTER) : GUTTER;
      setPx(host, '--map-left', left);
      setPx(host, '--map-right', right);
      // 时间轴先按两侧净空排版，换行之后再读底边占位。
      const timeline = rect('timeline');
      const bottom = Math.ceil(Math.max(
        timeline ? height - timeline.top : 0,
        mobile && story ? height - story.top : 0,
        mobile && detail && drawerStyle ? detail.height + parseFloat(drawerStyle.bottom) : 0,
      ) + GUTTER);
      setPx(host, '--map-bottom', bottom);
      const top = mobile && list ? Math.ceil(list.bottom + GUTTER) : toolBottom;
      const next = { top: Math.min(top, Math.max(0, height - bottom - 1)), right, bottom, left };
      setPadding((prev) => prev.top === next.top && prev.right === right &&
        prev.bottom === bottom && prev.left === left ? prev : next);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(host);
    panels.forEach((panel) => observer.observe(panel, { box: 'border-box' }));
    window.addEventListener('resize', measure);
    measure();
    return () => {
      window.removeEventListener('resize', measure);
      observer.disconnect();
      root.style.removeProperty('--app-top');
    };
  }, [loaded, mode, drawer, directory, toolsElement]);

  return { frame, padding, setToolsElement };
}

export default function App() {
  const startup = useAtlasData<AnchorsCollection>('/data/anchors.geojson', true, parseAnchors);
  const history = useAtlasData<HistoricalSourcesBundle>('/data/historical_sources.json', true, parseHistory);
  const [atlas, dispatch] = useReducer(atlasReducer, INITIAL_ATLAS);
  const { anchors, mode, activeAnchor, story, filters, labTab, cameraRevision } = atlas;
  const [showPrologue, setShowPrologue] = useState(() => {
    const hash = readAtlasHash(window.location.hash);
    return !(hash.mode || hash.actIndex !== undefined || hash.perspective || hash.labTab);
  });
  const [finding, setFinding] = useState<boolean | string>(false);
  const [bookmark, setBookmark] = useState(() => {
    try { return localStorage.getItem('xiake_bookmark') ?? ''; } catch { return ''; }
  });
  useEffect(() => {
    if (mode !== 'story' || showPrologue || !activeAnchor) return;
    setBookmark(activeAnchor.id);
    try { localStorage.setItem('xiake_bookmark', activeAnchor.id); } catch { /* session only */ }
  }, [mode, showPrologue, activeAnchor]);
  const [mapRequested, setMapRequested] = useState(!showPrologue);
  const prepared = useRef(false);
  const prepareMap = useCallback(() => {
    if(prepared.current)return;
    prepared.current=true;
    for(const name of ['places','east','west']){
      const image=new Image();
      image.src='/assets/'+name+'.webp';
      void image.decode().catch(()=>{});
    }
    void import('./components/map/XiakeMapCanvas').catch(() => {});
  }, []);
  const returnMode = useRef<'story' | 'explore'>('story');
  useLayoutEffect(() => {
    if (mode !== 'labs') returnMode.current = mode;
  }, [mode]);
  const [uiTheme, setUiTheme] = useState<UiTheme>(() =>
    document.documentElement.dataset.theme === 'ming-woodblock' ? 'ming-woodblock' : 'antique-silk');
  const [reliefEnabled, setReliefEnabled] = useState(false);
  const [interludeEnabled, setInterludeEnabled] = useState(() => sessionValue(SILENT_KEY) !== '1');
  const [seen, setSeen] = useState(() => new Set(sessionValue(SEEN_KEY).split(',').filter(Boolean)));
  const [storyReading, setStoryReading] = useState(false);
  const [drawerReading, setDrawerReading] = useState(false);
  const [activeInterlude, setActiveInterlude] = useState<InterludeView | null>(null);
  const [film, setFilm] = useState<AnchorFeature | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [lightbox, setLightbox] = useState<{ anchor: AnchorFeature; index: number } | null>(null);
  const [posterAnchor, setPosterAnchor] = useState<AnchorFeature | null>(null);
  const [archiveTab, setArchiveTab] = useState<ArchiveTab | null>(null);
  const citations = useAtlasData<CitationsData>('/data/citations.json', archiveTab !== null, parseCitations);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [measureMode, setMeasureMode] = useState(false);
  const [regionsOpen, setRegionsOpen] = useState(false);
  const [legendExpanded, setLegendExpanded] = useState(false);
  const [stopPickerOpen, setStopPickerOpen] = useState(false);
  const [directoryOpen, setDirectoryOpen] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  const [storyExpanded, setStoryExpanded] = useState(true);
  const restoreStoryAfterTool = useRef(false);
  const [overviewRevision, setOverviewRevision] = useState(() => {
    const hash = readAtlasHash(window.location.hash);
    return hash.mode === 'explore' && !hash.anchorId ? 1 : 0;
  });
  const [roaming, setRoaming] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(DEFAULT_INTERVAL_MS);
  const [travelEnabled, setTravelEnabled] = useState(() => sessionValue('xiake_no_motion') !== '1');
  const [passage, setPassage] = useState<Transit | null>(null);
  const serial = useRef(0);
  const firstLeg = useRef(false);
  const stopTravel = useCallback(() => {
    setRoaming(false);
    setPassage(null);
    setIsPlaying(false);
  }, []);
  const pauseTour = useCallback(() => {
    const at = performance.now();
    setIsPlaying(false);
    setPassage(prev => prev?.via === 'tour' ? { ...prev, ...pausePassage(prev, at) } : null);
  }, []);
  const focusOrigins = useRef<Partial<Record<FocusLayer, HTMLElement>>>({});
  const [stampedIds, setStampedIds] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(STAMP_STORAGE_KEY) ?? '[]');
      return Array.isArray(saved) ? [...new Set(saved.filter((id): id is string => typeof id === 'string'))] : [];
    } catch {
      return [];
    }
  });
  const scene = activeInterlude?.variant === 'manual' ? activeInterlude.entry.sceneType : undefined;
  const sound = showPrologue ? 'ridge'
    : musicFor(activeAnchor, scene, mode === 'labs' ? labTab : undefined);
  const audio = useAmbienceAudio(sound, !!archiveTab || !!finding || !!scene || (mode === 'story' && storyReading) ||
    (inspectorOpen && drawerReading), !!film);
  useEffect(() => saveSession('xiake_no_motion', travelEnabled ? '0' : '1'), [travelEnabled]);
  useEffect(() => saveSession(SILENT_KEY, interludeEnabled ? '0' : '1'), [interludeEnabled]);
  const closeInterlude = useCallback(() => setActiveInterlude(null), []);
  const leavePrologue = useCallback(() => {
    setShowPrologue(false);
    setMapRequested(true);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = uiTheme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content', uiTheme === 'ming-woodblock' ? '#F7F3EA' : '#F3ECE0',
    );
    try { localStorage.setItem(THEME_STORAGE_KEY, uiTheme); } catch { /* Optional storage. */ }
  }, [uiTheme]);

  useEffect(() => {
    try { localStorage.setItem(STAMP_STORAGE_KEY, JSON.stringify(stampedIds)); } catch { /* Optional storage. */ }
  }, [stampedIds]);

  useEffect(() => {
    if (!startup.data) return;
    const loaded = startup.data.features;
    const hash = readAtlasHash(window.location.hash);
    dispatch({ type: 'load', anchors: loaded, hash });
    if (hash.mode || hash.actIndex !== undefined || hash.perspective || hash.labTab ||
        loaded.some((anchor) => anchor.properties.id === hash.anchorId)) leavePrologue();
  }, [startup.data, leavePrologue]);

  useEffect(() => {
    const onHashChange = () => {
      setActiveInterlude(null);
      setFinding(false);
      setArchiveTab(null);
      setPosterAnchor(null);
      setSettingsOpen(false);
      leavePrologue();
      const hash = readAtlasHash(window.location.hash);
      setOverviewRevision(value => hash.mode === 'explore' && !hash.anchorId ? value + 1 : 0);
      dispatch({ type: 'hash', hash });
      stopTravel();
      closeMapTools();
      setLightbox(null);
      setInspectorOpen(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (showPrologue || !anchors.length) return;
    const params = new URLSearchParams({ mode, act: String(story.actIndex + 1) });
    if (activeAnchor) params.set('anchor', activeAnchor.properties.id);
    params.set('perspective', story.perspective);
    params.set('labTab', labTab);
    const hash = '#' + params.toString();
    if (window.location.hash !== hash) window.history.replaceState(null, '', hash);
  }, [showPrologue, anchors, mode, story.actIndex, story.perspective, activeAnchor, labTab]);

  const exploreAnchors = useMemo(() => filterAnchors(anchors, filters), [anchors, filters]);
  const navigationAnchors = mode === 'explore' ? exploreAnchors : story.isEpilogue
    ? anchors.filter((anchor) => anchor.properties.id !== JIANGYIN_ID)
    : anchors;
  const activeIndex = activeAnchor ? navigationAnchors.indexOf(activeAnchor) : -1;

  const interludes = history.data?.journeyInterludes;
  const findInterlude = (anchor: AnchorFeature) =>
    interludes?.find((entry) => FEATURED_LEGS[entry.id]?.[1] === anchor.id);
  // 其他地点的相似场景收在典籍，本站只推荐能对应到原文的途次。
  const activeMatchedInterlude = activeAnchor && interludes?.find(entry =>
    FEATURED_LEGS[entry.id]?.[1] === activeAnchor.id ||
    (entry.id === 'int_wuyi_boat' && activeAnchor.id === 'anh_1616_wuyi') ||
    (entry.id === 'int_tiantai_rain' && activeAnchor.id === 'anh_1613_ninghai'));
  const activeExtraExcerpt = activeAnchor && history.data?.anchorExtraExcerpts[activeAnchor.properties.id];

  const saveFocus = (layer: FocusLayer) => {
    const active = document.activeElement;
    focusOrigins.current[layer] = active?.closest('#atlas-settings')
      ? document.getElementById('atlas-settings-trigger') ?? undefined
      : active instanceof HTMLElement ? active : undefined;
  };

  const posterDefault = activeAnchor ?? (mode === 'story' && story.isEpilogue ? anchors.at(-1) : null);
  const openPoster = () => {
    if (!posterDefault) return;
    saveFocus('poster');
    stopTravel();
    setPosterAnchor(posterDefault);
  };

  const selectAnchor = (anchor: AnchorFeature, openInspector = false, sequential = false) => {
    
    if (!sequential) stopTravel();
    setOverviewRevision(0);
    dispatch({ type: 'select', anchor });
    setStopPickerOpen(false);
    if (openInspector) {
      if (!inspectorOpen) saveFocus('inspector');
      setInspectorOpen(true);
    }
    if (!sequential || !interludeEnabled || mode !== 'story' || !activeAnchor ||
        anchor.properties.sequence !== activeAnchor.properties.sequence + 1) return;

    const entry = findInterlude(anchor);
    const leg = entry && FEATURED_LEGS[entry.id];
    if (!entry || !leg || seen.has(entry.id) || leg[0] !== activeAnchor.properties.id ||
        leg[1] !== anchor.properties.id) return;
    const sentence = entry.quote.match(/[^。！？]+[。！？]/gu)?.find((line) => line.includes(leg[2]));
    if (!sentence) return;
    // 日记节录的日次可与锚点代表日不同（如永昌绝粮），优先采用本句自带的日次。
    const diaryDay = sentence.trim().match(/^([初一二三四五六七八九十廿]+日)\s+/u)?.[1];
    const viewed = new Set(seen).add(entry.id);
    setSeen(viewed);
    saveSession(SEEN_KEY, [...viewed].join(','));
    saveFocus('interlude');
    const shortName = (a: AnchorFeature) => a.properties.ancientName.split('（')[0];
    setActiveInterlude({
      entry, variant: 'auto', destination: anchor,
      banner: {
        span: shortName(activeAnchor) + ' 至 ' + shortName(anchor),
        date: entry.id === 'int_ninghai_tiantai' ? '1613 · 癸丑年三月晦'
          : diaryDay ? anchor.properties.year + ' · ' + diaryDay : entry.dateLabel,
        sentence: diaryDay ? sentence.trim().slice(diaryDay.length).trim() : sentence.trim(),
      },
    });
  };

  const previewInterlude = (entry: JourneyInterlude) => {
    saveFocus('interlude');
    stopTravel();
    const id = FEATURED_LEGS[entry.id]?.[1] ?? entry.matchToIds[0];
    const destination = !archiveTab && activeAnchor && entry.matchToIds.includes(activeAnchor.properties.id)
      ? activeAnchor : anchors.find((anchor) => anchor.properties.id === id);
    setActiveInterlude({ entry, variant: 'manual', destination });
  };

  const changeMode = (next: AppMode) => {
    if(next==='story')setStoryExpanded(true);
    stopTravel();
    closeMapTools();
    setSettingsOpen(false);
    setOverviewRevision(n => next === 'explore' ? n + 1 : 0);
    if (next !== mode) {
      setInspectorOpen(false);
      dispatch({ type: 'mode', mode: next });
    }
  };

  const jumpFromLab = (anchor?: AnchorFeature, category?: ThemeCategory | 'all') => {
    changeMode('explore');
    if (anchor) { setOverviewRevision(0); saveFocus('inspector'); }
    setInspectorOpen(Boolean(anchor));
    dispatch({ type: 'labJump', anchor, category });
  };

  const changeFilters = (patch: Partial<ExploreFilters>) => {
    stopTravel();
    setStopPickerOpen(false);
    if (patch.showRoutes === undefined) setOverviewRevision(n => n + 1);
    dispatch({ type: 'filters', filters: patch });
  };

  const openFilm = () => {
    if (!activeAnchor) return;
    stopTravel();
    saveFocus('film');
    setFilm(activeAnchor);
  };

  const openInspector = () => {
    if (!activeAnchor) return;
    if (!inspectorOpen) saveFocus('inspector');
    stopTravel();
    setInspectorOpen(true);
  };

  const openGallery = (index = 0) => {
    if (!activeAnchor) return;
    saveFocus('lightbox');
    stopTravel();
    setLightbox({ anchor: activeAnchor, index });
  };

  const openArchive = (tab: ArchiveTab) => {
    saveFocus('archive');
    stopTravel();
    setArchiveTab(tab);
  };

  const drawerVisible = mode !== 'labs' && inspectorOpen && !!activeAnchor;
  const frameReady = anchors.length > 0 && mapRequested;
  const { frame, padding, setToolsElement } = useAtlasLayout(frameReady, mode, drawerVisible, directoryOpen);

  const closeMapTools = () => {
    if (restoreStoryAfterTool.current) {
      restoreStoryAfterTool.current = false;
      setStoryExpanded(true);
    }
    setRegionsOpen(false);
    setLegendExpanded(false);
    setMeasureMode(false);
    setStopPickerOpen(false);
  };
  const toggleTool = (tool: 'measure' | 'legend' | 'regions', open: boolean) => {
    const wasReading = storyExpanded || restoreStoryAfterTool.current;
    stopTravel();
    closeMapTools();
    if (!open) return;
    if (window.innerWidth < 768) {
      setDirectoryOpen(false);
      if (mode === 'story' && tool !== 'regions') {
        restoreStoryAfterTool.current = wasReading;
        setStoryExpanded(false);
      }
    }
    if (tool === 'regions') setRegionsOpen(true);
    else if (tool === 'measure') setMeasureMode(true);
    else setLegendExpanded(true);
  };

  useEffect(() => {
    const mobile = window.matchMedia('(width < 768px)');
    const syncPanels = () => {
      setRegionsOpen(false);
      if (mobile.matches) {
        setDirectoryOpen(false);
        closeMapTools();
      }
    };
    mobile.addEventListener('change', syncPanels);
    return () => mobile.removeEventListener('change', syncPanels);
  }, []);

  useEffect(() => {
    if (drawerVisible) closeMapTools();
  }, [drawerVisible]);

  const toggleStamp = (id: string) => {
    if (!stampedIds.includes(id) && audio.enabled) audio.playSealStampSound();
    setStampedIds((previous) => previous.includes(id) ? previous.filter((value) => value !== id) : [...previous, id]);
  };

  const modalOpen = !!(film || finding || lightbox || activeInterlude?.variant === 'manual' || posterAnchor || archiveTab || showPrologue);
  useEffect(() => {
    if (activeInterlude?.variant === 'auto' && (mode !== 'story' || activeAnchor !== activeInterlude.destination ||
        modalOpen || settingsOpen || measureMode || legendExpanded || regionsOpen || !interludeEnabled)) closeInterlude();
  }, [activeInterlude, mode, activeAnchor, modalOpen, settingsOpen, measureMode, legendExpanded, regionsOpen, interludeEnabled, closeInterlude]);
  const canPlay = mode === 'explore' && !modalOpen && !drawerVisible && !measureMode &&
    !legendExpanded && !regionsOpen && !stopPickerOpen && exploreAnchors.length > 1;

  // 出发与到达分开。相机、行者、进度尺共用一个时钟，到站后才更新原文、印记与地址。
  const arrive = (to: AnchorFeature, via: Transit['via']) => {
    setPassage(null);
    if (via === 'tour' || via === 'segment') {
      dispatch({ type: 'select', anchor: to });
      if (to === exploreAnchors.at(-1)) setIsPlaying(false);
    } else if (via === 'home') {
      setRoaming(false);
      dispatch({ type: 'act', actIndex: EPILOGUE_INDEX });
    } else {
      selectAnchor(to, via === 'drawer', true);
    }
  };
  const depart = (to: AnchorFeature, via: Transit['via']) => {
    if (via === 'home') setRoaming(false);
    closeInterlude();
    closeMapTools();
    setOverviewRevision(0);
    if (!activeAnchor || to === activeAnchor || !travelEnabled ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      arrive(to, via);
      return;
    }
    setPassage({
      from: activeAnchor, to, via, id: ++serial.current, startedAt: performance.now(),
      duration: via === 'tour' ? travelDuration(speedMs) : via === 'home' ? 2600 : MANUAL_TRAVEL_MS,
    });
  };
  const skipPassage = () => {
    if (passage) arrive(passage.to, passage.via);
  };
  const actions = useRef({ depart, arrive });
  useLayoutEffect(() => { actions.current = { depart, arrive }; });
  useLayoutEffect(() => {
    if (!passage || passage.pausedAt !== undefined) return;
    const left = Math.max(0, passage.startedAt + passage.duration - performance.now());
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finish = () => actions.current.arrive(passage.to, passage.via);
    if (motion.matches) { finish(); return; }
    const timeout = window.setTimeout(finish, left);
    motion.addEventListener('change', finish);
    return () => {
      window.clearTimeout(timeout);
      motion.removeEventListener('change', finish);
    };
  }, [passage]);

  useEffect(() => {
    const onVisibilityChange = () => { if (document.hidden && isPlaying) pauseTour(); };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [pauseTour, isPlaying]);

  useEffect(() => {
    if (!activeAnchor) setInspectorOpen(false);
    if (!canPlay && isPlaying) stopTravel();
    if (passage && (activeAnchor !== passage.from || modalOpen || stopPickerOpen ||
        (passage.via === 'drawer' && !drawerVisible))) stopTravel();
  }, [activeAnchor, canPlay, isPlaying, passage, modalOpen, stopPickerOpen, drawerVisible, stopTravel]);

  useEffect(() => {
    if (!isPlaying || !canPlay || passage) return;
    const next = exploreAnchors[activeIndex + 1];
    if (!next) { setIsPlaying(false); return; }
    const motion = travelEnabled && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dwell = firstLeg.current && motion ? 650 : speedMs - (motion ? travelDuration(speedMs) : 0);
    const timer = window.setTimeout(() => {
      firstLeg.current = false;
      if (document.hidden) pauseTour();
      else actions.current.depart(next, 'tour');
    }, dwell);
    return () => window.clearTimeout(timer);
  }, [isPlaying, canPlay, passage, exploreAnchors, activeIndex, speedMs, travelEnabled, pauseTour]);

  // The automatic scroll waits at each page. Manual scrubbing pauses at an exact point.
  useEffect(() => {
    if (!roaming || passage || modalOpen || settingsOpen || drawerVisible || mode !== 'story' || story.isEpilogue) return;
    const timer = window.setTimeout(() => {
      const next = anchors[story.cursorSequence];
      const home = anchors.find(a => a.id === JIANGYIN_ID);
      if (next) actions.current.depart(next,'story');
      else if (home) actions.current.depart(home,'home');
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [roaming, passage, modalOpen, settingsOpen, drawerVisible, mode, story, anchors]);
  useEffect(() => {
    const hide = () => {
      if (!document.hidden) return;
      setRoaming(false);
      setPassage(prev => prev && prev.via === 'story' ? {...prev,...pausePassage(prev,performance.now())} : prev);
    };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);
  const scrub = (value?:number) => {
    const now = performance.now();
    setPassage(prev => prev && (value!==undefined ? {...prev, startedAt: now - prev.duration*value, pausedAt:now}
      : {...prev,...(prev.pausedAt===undefined?pausePassage(prev,now):resumePassage(prev,now))}));
  };

  const togglePlaying = () => {
    if (isPlaying) { pauseTour(); return; }
    if (!canPlay || document.hidden) return;
    closeMapTools();
    setOverviewRevision(0);
    if (window.innerWidth < 768) setDirectoryOpen(false);
    if (passage?.pausedAt !== undefined) {
      setPassage({ ...passage, ...resumePassage(passage, performance.now()) });
    } else {
      firstLeg.current = true;
      if (activeIndex === exploreAnchors.length - 1) {
        dispatch({ type: 'select', anchor: exploreAnchors[0] });
      }
    }
    setIsPlaying(true);
  };

  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (finding || film) return;
      if (event.key === '/' && !event.isComposing && !event.altKey && !event.metaKey && !event.ctrlKey
          && !lightbox && !activeInterlude && !posterAnchor && !archiveTab && !settingsOpen
          && !(event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[contenteditable]'))) {
        event.preventDefault();
        stopTravel();
        setFinding(true);
        return;
      }
      if (event.key !== 'Escape' || event.isComposing || event.keyCode === 229 || event.repeat) return;
      if (lightbox) setLightbox(null);
      else if (activeInterlude) closeInterlude();
      else if (posterAnchor) setPosterAnchor(null);
      else if (archiveTab) setArchiveTab(null);
      else if (showPrologue && document.querySelector('.scroll-menu[aria-expanded=true]')) {
        document.querySelector<HTMLButtonElement>('.scroll-menu')?.click();
      }
      else if (showPrologue && anchors.length) leavePrologue();
      else if (settingsOpen) {
        if (document.activeElement?.closest('#atlas-settings')) document.getElementById('atlas-settings-trigger')?.focus();
        setSettingsOpen(false);
      }
      else if (passage || isPlaying || roaming) stopTravel();
      else if (drawerVisible) setInspectorOpen(false);
      else if (stopPickerOpen && mode !== 'labs') setStopPickerOpen(false);
      else if (regionsOpen) setRegionsOpen(false);
      else if (measureMode && mode !== 'labs') closeMapTools();
      else if (legendExpanded && mode !== 'labs') closeMapTools();
      else if (directoryOpen && mode === 'explore') setDirectoryOpen(false);
      else if (mode === 'labs') changeMode(returnMode.current);
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('keydown', onEscape, true);
    return () => window.removeEventListener('keydown', onEscape, true);
  }, [film, finding, lightbox, activeInterlude, posterAnchor, archiveTab, passage, isPlaying, roaming, stopTravel, showPrologue, anchors.length, settingsOpen,
    drawerVisible, stopPickerOpen, regionsOpen, measureMode, legendExpanded, directoryOpen, mode, closeInterlude, leavePrologue]);

  if (!anchors.length && (!showPrologue || startup.failed)) {
    return (
      <div className="flex h-dvh w-full flex-col items-center justify-center gap-4 bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <p role="status" className="font-serif-cn">{startup.failed ? '舆图载入失败' : '展卷中…'}</p>
        {startup.failed && <button type="button" className="folio-button" onClick={startup.retry}>重试</button>}
      </div>
    );
  }

  const knownStamps = anchors.filter((anchor) => stampedIds.includes(anchor.properties.id)).map((anchor) => anchor.properties.id);
  const photos = lightbox?.anchor.properties.modernComparison;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {frameReady && !modalOpen && <a className="atlas-skip" href="#atlas-reading" onClick={e => {
        e.preventDefault();
        const target = frame.current?.querySelector<HTMLElement>(
          drawerVisible ? '.atlas-drawer' : '.story-leaf, .atlas-directory, [aria-label="格物考据"]',
        );
        if (target) { target.tabIndex = -1; target.focus(); }
      }}>跳到阅读区</a>}
      {frameReady && <div ref={frame} id="atlas-reading" inert={modalOpen} data-drawer={drawerVisible} data-mode={mode} className="atlas-frame size-full">
        {mode === 'story' && <PaintedJourney anchors={anchors} index={story.isEpilogue?anchors.length:story.cursorSequence-1}
          leg={passage} onProgress={scrub} onSkip={skipPassage} playing={roaming}
          onPlay={()=>{
            if(roaming)stopTravel();
            else {
              if(!story.isEpilogue && anchors[story.cursorSequence]) {
                depart(anchors[story.cursorSequence],'story');
                setRoaming(true);
              } else {
                const home=anchors.find(a=>a.id===JIANGYIN_ID);
                if(home)depart(home,'home');
              }
            }
          }}
          onCancel={()=>{closeInterlude();stopTravel();}} onInspect={()=>{if(!passage)openInspector();}}
          onMap={()=>{
            changeMode('explore');
            dispatch({type:'resetFilters'});
            const target=story.isEpilogue ? anchors.find(a=>a.id===JIANGYIN_ID) : activeAnchor;
            if(target)selectAnchor(target);
          }}
          onGo={(i,animate)=>{
            stopTravel();closeInterlude();setInspectorOpen(false);
            if(i===anchors.length){
              const home=anchors.find(a=>a.id===JIANGYIN_ID);
              if(animate&&home)depart(home,'home');
              else dispatch({type:'act',actIndex:EPILOGUE_INDEX});
            } else if(animate)depart(anchors[i],'story');
            else dispatch({type:'select',anchor:anchors[i]});
          }}/>}
        {mode === 'explore' && <Suspense fallback={<div className="map-loading" role="status">正在铺开舆图…</div>}>
          <XiakeMapCanvas
            anchors={anchors} passage={passage}
            onTrace={(from,to)=>{
              closeMapTools();
              setOverviewRevision(0);
              setInspectorOpen(false);
              if (!travelEnabled || matchMedia('(prefers-reduced-motion: reduce)').matches) {
                selectAnchor(to);return;
              }
              dispatch({type:'select',anchor:from});
              setPassage({from,to,via:'segment',id:++serial.current,startedAt:performance.now(),duration:4800});
            }}
            visibleAnchors={exploreAnchors}
            activeAnchor={activeAnchor}
            story={null}
            showRoutes={filters.showRoutes}
            basemapMode={uiTheme}
            reliefEnabled={reliefEnabled}
            onReliefFailure={() => setReliefEnabled(false)}
            toolsRef={setToolsElement}
            onSelectAnchor={(anchor) => selectAnchor(anchor, true)}
            overviewRevision={overviewRevision}
            playbackMs={isPlaying ? speedMs : undefined}
            onManualInteraction={stopTravel}
            flyTriggerKey={cameraRevision}
            padding={padding}
            rightPanelOccupied={drawerVisible}
            regionsOpen={regionsOpen}
            onRegionsOpenChange={(open) => toggleTool('regions', open)}
            measureMode={measureMode}
            onMeasureModeChange={(open) => toggleTool('measure', open)}
            legendExpanded={legendExpanded}
            onLegendExpandedChange={(open) => toggleTool('legend', open)}
            stopPickerOpen={stopPickerOpen}
            onStopPickerOpenChange={setStopPickerOpen}
            selectedSpriteFilter={mode === 'explore' ? filters.selectedSpriteFilter : null}
            onSelectSprite={mode === 'explore' ? (value) => changeFilters({ selectedSpriteFilter: value }) : undefined}
          />
        </Suspense>}

        <TopNavBar onSearch={() => { stopTravel(); setFinding(true); }} mode={mode} onChangeMode={changeMode} uiTheme={uiTheme}
          onToggleTheme={() => {
            stopTravel();
            setUiTheme(theme => theme === 'antique-silk' ? 'ming-woodblock' : 'antique-silk');
          }}
          reliefEnabled={reliefEnabled} onToggleRelief={() => { stopTravel(); setReliefEnabled(value => !value); }}
          interludeEnabled={interludeEnabled} onToggleInterlude={() => setInterludeEnabled((value) => !value)}
          music={audio} travelEnabled={travelEnabled} onToggleTravel={() => {
            if (travelEnabled && passage) skipPassage();
            setTravelEnabled(v => !v);
          }}
          stampedCount={knownStamps.length}
          posterDisabled={!posterDefault}
          settingsOpen={settingsOpen} onSettingsOpenChange={setSettingsOpen}
          onOpenPoster={openPoster}
          onOpenCitations={() => openArchive('commentaries')}
          onReplayPrologue={() => { saveFocus('prologue'); setSettingsOpen(false); closeMapTools(); stopTravel(); setShowPrologue(true); }}
        />

        {mode === 'story' && <ElevationTrail anchors={anchors} current={story.isEpilogue ? anchors.length : story.cursorSequence}
          onSeek={anchor=>{ closeMapTools(); setInspectorOpen(false); stopTravel(); setOverviewRevision(0); dispatch({ type: 'select', anchor }); }} />}
        {mode === 'story' && (
          <StoryTheater onFilm={openFilm} onReadSource={id=>{stopTravel(); setFinding(id);}} passage={passage} onSkipPassage={skipPassage} stamped={!!activeAnchor && knownStamps.includes(activeAnchor.id)}
            onToggleStamp={toggleStamp} onOpenPoster={openPoster} onReadingChange={setStoryReading} mobileExpanded={storyExpanded}
            onExpandedChange={(open) => {
              closeInterlude();
              if (open) closeMapTools();
              setStoryExpanded(open);
            }}
            anchors={anchors} activeAnchor={activeAnchor} story={story}
            extraExcerpt={activeExtraExcerpt} matchedInterlude={activeMatchedInterlude}
            historicalArchive={history.data?.historicalArchive}
            onSelectAct={(actIndex, anchor) => {
              stopTravel();
              closeInterlude();
              setInspectorOpen(false);
              closeMapTools();
              dispatch({ type: 'act', actIndex, anchor });
            }}
            onSelectPerspective={(perspective) => dispatch({ type: 'perspective', perspective })}
            onSelectAnchor={anchor => selectAnchor(anchor)}
            onTravel={anchor => depart(anchor, 'story')}
            onReturnHome={() => {
              const home = anchors.find(a => a.id === JIANGYIN_ID);
              if (home) depart(home, 'home');
              else dispatch({ type: 'act', actIndex: EPILOGUE_INDEX });
            }}
            onReplayInterlude={previewInterlude} onOpenDetailCard={openInspector} onOpenGallery={openGallery}
            onOpenArchive={openArchive} onJumpToLabs={() => changeMode('labs')}
          />
        )}

        {mode === 'explore' && (
          <ExploreConsole passage={passage} anchors={exploreAnchors} activeAnchor={activeAnchor} filters={filters}
            onSeek={(anchor) => { closeMapTools(); selectAnchor(anchor); }}
            onChangeFilters={changeFilters}
            onReset={() => { stopTravel(); setOverviewRevision(n => n + 1); dispatch({ type: 'resetFilters' }); }}
            panelOpen={directoryOpen} onPanelOpenChange={(open) => {
              if (open && window.innerWidth < 768) { stopTravel(); closeMapTools(); }
              setDirectoryOpen(open);
            }}
            onSelectAnchor={(anchor) => selectAnchor(anchor, true)} onOpenInspector={openInspector}
            isPlaying={isPlaying} canPlay={canPlay} speedMs={speedMs} onChangeSpeed={setSpeedMs}
            onTogglePlaying={passage?.via==='segment'?()=>scrub():togglePlaying}
          />
        )}

        {mode === 'labs' && (
          <Suspense fallback={<p className="paper-panel-solid fixed app-top inset-x-3 bottom-3 z-30 grid place-items-center">载入中…</p>}>
            <EmpiricalLabsModal anchors={anchors} biographyTimeline={history.data?.historicalArchive.biographyTimeline} labTab={labTab}
              onChangeLabTab={(labTab) => dispatch({ type: 'labTab', labTab })}
              onClose={() => changeMode(returnMode.current)}
              onJumpToAnchorOnMap={(anchor) => jumpFromLab(anchor)}
              onJumpToCategoryExplore={(category) => jumpFromLab(undefined, category)}
            />
          </Suspense>
        )}

        {mode === 'explore' && passage && <PassageTitle key={passage.id} passage={passage} returning={passage.via === 'home'} onSkip={skipPassage} />}
        {activeInterlude?.variant === 'auto' && (
          <JourneyInterludeOverlay key={activeInterlude.entry.id} interlude={activeInterlude.entry} variant="auto"
            banner={activeInterlude.banner} onClose={closeInterlude}
            onSilence={() => { setInterludeEnabled(false); closeInterlude(); }}
            onExpand={() => { stopTravel(); setActiveInterlude({ ...activeInterlude, variant: 'manual' }); }} />
        )}
        {drawerVisible && (
          <AnchorInspectorDrawer onFilm={openFilm} onStory={mode==='explore'?()=>{
              stopTravel();changeMode('story');setStoryExpanded(true);selectAnchor(activeAnchor);
            }:undefined} onReadingChange={setDrawerReading} anchor={activeAnchor} extraExcerpt={activeExtraExcerpt} returnFocus={focusOrigins.current.inspector}
            matchedInterlude={activeMatchedInterlude} isOpen={drawerVisible} onClose={() => { stopTravel(); setInspectorOpen(false); }}
            passage={passage} onSkipPassage={skipPassage}
            onPrev={() => depart(navigationAnchors[activeIndex - 1], 'drawer')}
            onNext={() => depart(navigationAnchors[activeIndex + 1], 'drawer')}
            onReplayInterlude={previewInterlude} onOpenGallery={openGallery}
            hasPrev={activeIndex > 0} hasNext={activeIndex >= 0 && activeIndex < navigationAnchors.length - 1}
            stampedIds={knownStamps} onToggleStamp={toggleStamp}
          />
        )}
      </div>}

      {showPrologue && (
        <PrologueOverlay anchors={anchors} resume={anchors.find(a=>a.id===bookmark)}
          hiddenBehindDialog={!!(finding || archiveTab || activeInterlude)} onSearch={() => setFinding(true)}
          onArchive={() => openArchive('timeline')} onPrepare={prepareMap} audioEnabled={audio.enabled}
          audioLabel={audio.status === 'failed' ? '配乐重试' : audio.status === 'loading' ? '载入中…'
            : audio.enabled ? '暂停 · ' + SCORES[audio.track].name : '开启配乐'}
          returnFocus={focusOrigins.current.prologue} onAudioChange={(enabled) => {
          if (enabled !== audio.enabled) audio.toggleAudio(enabled);
        }} onEnter={(next, actIndex, stop) => {
          if (next) changeMode(next);
          setInspectorOpen(false);
          if (stop) {
            setStoryExpanded(true);
            selectAnchor(stop);
          } else if (actIndex !== undefined) {
            setStoryExpanded(true);
            dispatch({ type: 'act', actIndex });
          }
          if (next === 'explore') dispatch({ type: 'resetFilters' });
          leavePrologue();
        }} onClose={leavePrologue} />
      )}

      {finding && <Finder citation={typeof finding === "string" ? finding : undefined} anchors={anchors} stamps={knownStamps} onClose={() => setFinding(false)}
        onOpen={stop => {
          setFinding(false);
          leavePrologue();
          changeMode('story');
          setInspectorOpen(false);
          setStoryExpanded(true);
          selectAnchor(stop);
        }} />}

      <Suspense fallback={null}>
        {archiveTab && (
          <div inert={!!(posterAnchor || activeInterlude || lightbox)}>
            <CitationsModal isOpen tab={archiveTab}
              onJourney={n=>{
                setArchiveTab(null);
                leavePrologue();
                changeMode('story');
                setInspectorOpen(false);
                setStoryExpanded(true);
                dispatch(n>anchors.length ? {type:'act',actIndex:EPILOGUE_INDEX} : {type:'select', anchor:anchors[n-1]});
              }} onChangeTab={setArchiveTab} onClose={() => setArchiveTab(null)}
              returnFocus={focusOrigins.current.archive}
              citations={citations.data} citationsFailed={citations.failed} onRetryCitations={citations.retry}
              historicalSources={history.data} historyFailed={history.failed} onRetryHistory={history.retry}
              onPreviewInterlude={previewInterlude} />
          </div>
        )}
        {posterAnchor && (
          <div inert={!!(activeInterlude || lightbox)}>
            <XiakePosterModal isOpen onClose={() => setPosterAnchor(null)} anchors={anchors}
              returnFocus={focusOrigins.current.poster}
              stampedIds={knownStamps} activeAnchor={posterAnchor} uiTheme={uiTheme} />
          </div>
        )}
        {activeInterlude?.variant === 'manual' && (
          <div inert={!!lightbox}>
            <JourneyInterludeOverlay key={activeInterlude.entry.id + activeInterlude.variant}
              interlude={activeInterlude.entry} variant={activeInterlude.variant} banner={activeInterlude.banner}
              onClose={closeInterlude} onSilence={() => { setInterludeEnabled(false); closeInterlude(); }}
              onExpand={() => { stopTravel(); setActiveInterlude({ ...activeInterlude, variant: 'manual' }); }}
              returnFocus={focusOrigins.current.interlude} />
          </div>
        )}
        {lightbox && photos && (
          <HdPhotoLightbox key={lightbox.anchor.properties.id} isOpen onClose={() => setLightbox(null)}
            returnFocus={focusOrigins.current.lightbox}
            title={lightbox.anchor.properties.ancientName + ' · ' + lightbox.anchor.properties.modernName}
            photos={photos.gallery?.length ? photos.gallery : photos.imageUrl ? [{
              url: photos.imageUrl, caption: lightbox.anchor.properties.modernName,
              license: photos.imageLicense || 'Wikimedia Commons',
            }] : []}
            initialIndex={lightbox.index}
          />
        )}
      </Suspense>
      {film && <StationFilm returnFocus={focusOrigins.current.film} anchor={film} onClose={() => setFilm(null)} />}
    </div>
  );
}
