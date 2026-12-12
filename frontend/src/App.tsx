import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AnchorFeature,
  AnchorsCollection,
  AppMode,
  CitationsData,
  HistoricalSourcesBundle,
  JourneyInterlude,
  RouteFeature,
  ThemeCategory,
  TravelPhase,
  UiTheme,
} from './types/xiake';
import { XiakeMapCanvas } from './components/map/XiakeMapCanvas';
import { TopNavBar } from './components/layout/TopNavBar';
import { PrologueOverlay } from './components/story/PrologueOverlay';
import { StoryTheater } from './components/story/StoryTheater';
import { JourneyInterludeOverlay } from './components/story/JourneyInterludeOverlay';
import { ExploreConsole } from './components/explore/ExploreConsole';
import { AnchorInspectorDrawer } from './components/explore/AnchorInspectorDrawer';
import { useAmbienceAudio } from './hooks/useAmbienceAudio';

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

export default function App() {
  const [anchors, setAnchors] = useState<AnchorFeature[]>([]);
  const [routes, setRoutes] = useState<RouteFeature[]>([]);
  const [citations, setCitations] = useState<CitationsData | null>(null);
  const [historicalSources, setHistoricalSources] = useState<HistoricalSourcesBundle | null>(null);
  const [loading, setLoading] = useState(true);

  const [uiTheme, setUiTheme] = useState<UiTheme>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'ming-woodblock' ? 'ming-woodblock' : 'antique-silk';
    } catch {
      return 'antique-silk';
    }
  });

  // 默认关闭 3D DEM 地形与晕渲，保证 60fps 丝滑渲染；可按需从顶栏开启
  const [reliefEnabled, setReliefEnabled] = useState(false);
  const [interludeEnabled, setInterludeEnabled] = useState(true);

  const [showPrologue, setShowPrologue] = useState(true);
  const [mode, setMode] = useState<AppMode>('story');
  const [activeAnchor, setActiveAnchor] = useState<AnchorFeature | null>(null);
  const [activeInterlude, setActiveInterlude] = useState<{
    interlude: JourneyInterlude;
    fromAnchor: AnchorFeature | null;
    toAnchor: AnchorFeature;
  } | null>(null);

  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [storyLightboxIdx, setStoryLightboxIdx] = useState<number | null>(null);
  const [posterOpen, setPosterOpen] = useState(false);
  const [citationsOpen, setCitationsOpen] = useState(false);
  const [flyTriggerKey, setFlyTriggerKey] = useState(0);

  // Explore mode filters
  const [maxYear, setMaxYear] = useState(1640);
  const [visiblePhases, setVisiblePhases] = useState<Record<TravelPhase, boolean>>({
    phase1_mountains: true,
    phase2_north_south: true,
    phase3_southwest: true,
  });
  const [activeCategory, setActiveCategory] = useState<ThemeCategory | 'all'>('all');
  const [companionFilter, setCompanionFilter] = useState<'all' | 'jingwen' | 'gupu' | 'events'>('all');
  const [showRoutes, setShowRoutes] = useState(true);

  const [stampedIds, setStampedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STAMP_STORAGE_KEY);
      return saved ? JSON.parse(saved) : ['anh_1613_ninghai'];
    } catch {
      return ['anh_1613_ninghai'];
    }
  });

  const audio = useAmbienceAudio();

  useEffect(() => {
    document.documentElement.dataset.theme = uiTheme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', uiTheme === 'ming-woodblock' ? '#F6F1E5' : '#F3EAD7');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, uiTheme);
    } catch {
      // ignore
    }
  }, [uiTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(STAMP_STORAGE_KEY, JSON.stringify(stampedIds));
    } catch {
      // ignore storage quota errors
    }
  }, [stampedIds]);

  useEffect(() => {
    let mounted = true;
    const rawHash = window.location.hash.replace(/^#/, '');
    const hashParams = new URLSearchParams(rawHash);
    const hashMode = hashParams.get('mode') as AppMode | null;
    const hashAnchor = hashParams.get('anchor');

    Promise.all([
      fetch('/data/anchors.geojson').then((r) => r.json()) as Promise<AnchorsCollection>,
      fetch('/data/routes.geojson').then((r) => r.json()),
      fetch('/data/citations.json').then((r) => r.json()) as Promise<CitationsData>,
      fetch('/data/historical_sources.json').then((r) => r.json()) as Promise<HistoricalSourcesBundle>,
    ])
      .then(([anchData, routeData, citData, histData]) => {
        if (!mounted) return;
        const sorted = [...anchData.features].sort(
          (a, b) => a.properties.sequence - b.properties.sequence
        );
        setAnchors(sorted);
        setRoutes(routeData.features || []);
        setCitations(citData);
        setHistoricalSources(histData);
        const linked = hashAnchor ? sorted.find((a) => a.properties.id === hashAnchor) : undefined;
        setActiveAnchor(linked || sorted[0] || null);
        if (hashMode && (hashMode === 'story' || hashMode === 'explore' || hashMode === 'labs')) {
          setMode(hashMode);
          setShowPrologue(false);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('加载古籍空间数据失败:', err);
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (showPrologue || !activeAnchor) return;
    const params = new URLSearchParams();
    params.set('mode', mode);
    params.set('anchor', activeAnchor.properties.id);
    window.history.replaceState(null, '', `#${params.toString()}`);
  }, [showPrologue, mode, activeAnchor]);

  const resolveInterludeForAnchor = useCallback(
    (anchor: AnchorFeature): JourneyInterlude | null => {
      if (!historicalSources?.journeyInterludes.length) return null;
      const list = historicalSources.journeyInterludes;
      return (
        list.find((it) => it.matchToIds.includes(anchor.properties.id)) ||
        list.find((it) => it.fallbackPhase === anchor.properties.phase) ||
        list[0]
      );
    },
    [historicalSources]
  );

  const handleSelectAnchor = useCallback(
    (anchor: AnchorFeature, openCard = false, triggerInterlude = false) => {
      const prevAnchor = activeAnchor;
      const isDifferentStop = !prevAnchor || prevAnchor.properties.id !== anchor.properties.id;

      setActiveAnchor(anchor);
      setFlyTriggerKey((k) => k + 1);
      if (anchor.properties.audioAmbience) {
        audio.setCurrentType(anchor.properties.audioAmbience);
      }
      if (openCard) {
        setInspectorOpen(true);
      }

      if (triggerInterlude && interludeEnabled && isDifferentStop) {
        const matched = resolveInterludeForAnchor(anchor);
        if (matched) {
          setActiveInterlude({
            interlude: matched,
            fromAnchor: prevAnchor,
            toAnchor: anchor,
          });
        }
      }
    },
    [activeAnchor, audio, interludeEnabled, resolveInterludeForAnchor]
  );

  const handlePreviewInterlude = useCallback(
    (interlude: JourneyInterlude, toAnchor?: AnchorFeature) => {
      const resolvedTarget =
        toAnchor ||
        anchors.find((a) => interlude.matchToIds.includes(a.properties.id)) ||
        activeAnchor;
      if (!resolvedTarget) return;
      if (resolvedTarget.properties.id !== activeAnchor?.properties.id) {
        setActiveAnchor(resolvedTarget);
        setFlyTriggerKey((k) => k + 1);
      }
      setActiveInterlude({
        interlude,
        fromAnchor: activeAnchor,
        toAnchor: resolvedTarget,
      });
    },
    [anchors, activeAnchor]
  );

  const handleToggleStamp = useCallback((id: string) => {
    setStampedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const handlePrologueEnter = (withAudio: boolean) => {
    audio.playSealStampSound();
    if (withAudio) {
      audio.toggleAudio(true);
    }
    setShowPrologue(false);
    if (anchors[0]) {
      handleSelectAnchor(anchors[0], false, false);
    }
  };

  const activeIdx = activeAnchor
    ? anchors.findIndex((a) => a.properties.id === activeAnchor.properties.id)
    : -1;

  const activeExtraExcerpt = useMemo(() => {
    if (!activeAnchor || !historicalSources) return null;
    return historicalSources.anchorExtraExcerpts[activeAnchor.properties.id] || null;
  }, [activeAnchor, historicalSources]);

  const activeMatchedInterlude = useMemo(() => {
    if (!activeAnchor) return null;
    return resolveInterludeForAnchor(activeAnchor);
  }, [activeAnchor, resolveInterludeForAnchor]);

  if (loading || !activeAnchor) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)] gap-4">
        <div className="cinnabar-seal-filled px-3 py-1.5 text-lg font-bold">明刻舆图</div>
        <p className="font-serif-cn text-sm text-[var(--text-secondary)]">
          正在展卷载入《徐霞客游记》三十四载史料舆图…
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* 全屏古籍历史地理 MapLibre 底层（60fps 纯净渲染） */}
      <XiakeMapCanvas
        anchors={anchors}
        routes={routes}
        activeAnchor={activeAnchor}
        maxYear={mode === 'story' ? 1640 : maxYear}
        visiblePhases={
          mode === 'story'
            ? { phase1_mountains: true, phase2_north_south: true, phase3_southwest: true }
            : visiblePhases
        }
        activeCategory={mode === 'story' ? 'all' : activeCategory}
        companionFilter={mode === 'story' ? 'all' : companionFilter}
        showRoutes={mode === 'story' ? true : showRoutes}
        basemapMode={uiTheme}
        reliefEnabled={reliefEnabled}
        hidden={mode === 'labs'}
        onSelectAnchor={(anch) => handleSelectAnchor(anch, true, false)}
        flyTriggerKey={flyTriggerKey}
        leftPanelOccupied={!showPrologue && mode !== 'labs'}
        rightPanelOccupied={!showPrologue && mode !== 'labs' && inspectorOpen}
        bottomBarOccupied={!showPrologue && mode === 'explore'}
      />

      {/* 顶部刻本控制坞 */}
      {!showPrologue && (
        <TopNavBar
          mode={mode}
          onChangeMode={(nextMode) => {
            setMode(nextMode);
            if (nextMode === 'labs') setInspectorOpen(false);
          }}
          uiTheme={uiTheme}
          onToggleTheme={() =>
            setUiTheme((t) => (t === 'antique-silk' ? 'ming-woodblock' : 'antique-silk'))
          }
          reliefEnabled={reliefEnabled}
          onToggleRelief={() => setReliefEnabled((v) => !v)}
          interludeEnabled={interludeEnabled}
          onToggleInterlude={() => setInterludeEnabled((v) => !v)}
          audioEnabled={audio.enabled}
          onToggleAudio={() => audio.toggleAudio()}
          stampedCount={stampedIds.length}
          onOpenPoster={() => setPosterOpen(true)}
          onOpenCitations={() => setCitationsOpen(true)}
          onReplayPrologue={() => setShowPrologue(true)}
        />
      )}

      {/* 模式 A：行纪故事五幕剧场 */}
      {!showPrologue && mode === 'story' && (
        <StoryTheater
          anchors={anchors}
          activeAnchor={activeAnchor}
          extraExcerpt={activeExtraExcerpt}
          matchedInterlude={activeMatchedInterlude}
          onSelectAnchor={(anch, triggerInterlude = true) =>
            handleSelectAnchor(anch, false, triggerInterlude)
          }
          onReplayInterlude={(it, toAnch) => handlePreviewInterlude(it, toAnch)}
          onOpenDetailCard={() => setInspectorOpen(true)}
          onOpenGallery={(startIdx = 0) => setStoryLightboxIdx(startIdx)}
          onJumpToLabs={() => {
            setInspectorOpen(false);
            setMode('labs');
          }}
        />
      )}

      {/* 模式 B：舆图考索名录与时间轴 */}
      {!showPrologue && mode === 'explore' && (
        <ExploreConsole
          anchors={anchors}
          activeAnchor={activeAnchor}
          maxYear={maxYear}
          onChangeMaxYear={setMaxYear}
          visiblePhases={visiblePhases}
          onTogglePhase={(ph) =>
            setVisiblePhases((prev) => ({ ...prev, [ph]: !prev[ph] }))
          }
          activeCategory={activeCategory}
          onChangeCategory={setActiveCategory}
          companionFilter={companionFilter}
          onChangeCompanionFilter={setCompanionFilter}
          showRoutes={showRoutes}
          onToggleRoutes={() => setShowRoutes((v) => !v)}
          onSelectAnchor={(anch, triggerInterlude = false) =>
            handleSelectAnchor(anch, false, triggerInterlude)
          }
          onOpenInspector={() => setInspectorOpen(true)}
        />
      )}

      {/* 模式 C：格物考据斋（四大地理实证互动长卷） */}
      {!showPrologue && mode === 'labs' && (
        <Suspense
          fallback={
            <div className="fixed inset-x-3 bottom-3 top-20 md:inset-x-5 md:bottom-5 z-30 paper-panel-solid flex items-center justify-center text-sm text-[var(--text-secondary)]">
              正在展卷格物考据斋…
            </div>
          }
        >
          <EmpiricalLabsModal
            anchors={anchors}
            uiTheme={uiTheme}
            onClose={() => setMode('story')}
            onJumpToAnchorOnMap={(anch) => {
              setMode('explore');
              setMaxYear(1640);
              handleSelectAnchor(anch, true, false);
            }}
            onJumpToCategoryExplore={(cat) => {
              setActiveCategory(cat);
              setMaxYear(1640);
              setVisiblePhases({
                phase1_mountains: true,
                phase2_north_south: true,
                phase3_southwest: true,
              });
              const firstMatch = anchors.find((a) => cat === 'all' || a.properties.categories.includes(cat));
              setMode('explore');
              if (firstMatch) handleSelectAnchor(firstMatch, false, false);
            }}
          />
        </Suspense>
      )}

      {/* 右侧古籍笺注详情抽屉 */}
      {!showPrologue && mode !== 'labs' && (
        <AnchorInspectorDrawer
          anchor={activeAnchor}
          extraExcerpt={activeExtraExcerpt}
          matchedInterlude={activeMatchedInterlude}
          isOpen={inspectorOpen}
          onClose={() => setInspectorOpen(false)}
          onPrev={() => {
            if (activeIdx > 0) handleSelectAnchor(anchors[activeIdx - 1], true, true);
          }}
          onNext={() => {
            if (activeIdx < anchors.length - 1) handleSelectAnchor(anchors[activeIdx + 1], true, true);
          }}
          onReplayInterlude={(it, toAnch) => handlePreviewInterlude(it, toAnch)}
          hasPrev={activeIdx > 0}
          hasNext={activeIdx < anchors.length - 1}
          stampedIds={stampedIds}
          onToggleStamp={handleToggleStamp}
        />
      )}

      {/* Q版旅途过场动画浮层（纯粹 60fps 绘本缓冲叙事） */}
      {activeInterlude && (
        <JourneyInterludeOverlay
          interlude={activeInterlude.interlude}
          fromAnchor={activeInterlude.fromAnchor}
          toAnchor={activeInterlude.toAnchor}
          onClose={() => setActiveInterlude(null)}
        />
      )}

      {/* 展卷序幕 */}
      {showPrologue && <PrologueOverlay onEnter={handlePrologueEnter} />}

      {/* 藏书票海报 / 典籍史料库 / 实景大图灯箱 */}
      <Suspense fallback={null}>
        {posterOpen && (
          <XiakePosterModal
            isOpen={posterOpen}
            onClose={() => setPosterOpen(false)}
            anchors={anchors}
            stampedIds={stampedIds}
            activeAnchor={activeAnchor}
            uiTheme={uiTheme}
          />
        )}

        {citationsOpen && (
          <CitationsModal
            isOpen={citationsOpen}
            onClose={() => setCitationsOpen(false)}
            citations={citations}
            historicalSources={historicalSources}
            onPreviewInterlude={(it) => handlePreviewInterlude(it)}
          />
        )}

        {storyLightboxIdx !== null && (
          <HdPhotoLightbox
            isOpen={storyLightboxIdx !== null}
            onClose={() => setStoryLightboxIdx(null)}
            title={`${activeAnchor.properties.ancientName} → ${activeAnchor.properties.modernName}`}
            photos={
              activeAnchor.properties.modernComparison.gallery?.length
                ? activeAnchor.properties.modernComparison.gallery
                : activeAnchor.properties.modernComparison.imageUrl
                ? [
                    {
                      url: activeAnchor.properties.modernComparison.imageUrl,
                      caption: activeAnchor.properties.modernName,
                      license: activeAnchor.properties.modernComparison.imageLicense || 'Wikimedia Commons',
                    },
                  ]
                : []
            }
            initialIndex={storyLightboxIdx}
          />
        )}
      </Suspense>
    </div>
  );
}
