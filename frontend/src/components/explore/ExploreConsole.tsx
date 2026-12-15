import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, ChevronUp, ListFilter, Minus, Pause, Play, Plus, RotateCcw, Search, X } from 'lucide-react';
import { paintPosition } from '../story/waypoints';
import { DEFAULT_FILTERS, type ExploreFilters } from '../../state/atlasState';
import { DEFAULT_INTERVAL_MS, travelDuration, travelProgress, type Passage } from '../../state/journey';
import type { AnchorFeature, ThemeCategory, TravelPhase } from '../../types/xiake';
import { PHASE_META, resolveAnchorEvent, SYMBOL_CATALOG } from '../../map/symbolMapping';
import './explore.css';

interface ExploreConsoleProps {
  anchors: AnchorFeature[];
  activeAnchor: AnchorFeature | null;
  passage: Passage | null;
  filters: ExploreFilters;
  onChangeFilters: (filters: Partial<ExploreFilters>) => void;
  onReset: () => void;
  panelOpen: boolean;
  onPanelOpenChange: (open: boolean) => void;
  onSelectAnchor: (anchor: AnchorFeature) => void;
  onSeek?: (anchor: AnchorFeature) => void;
  onOpenInspector: () => void;
  isPlaying: boolean;
  canPlay: boolean;
  speedMs: number;
  onChangeSpeed: (speed: number) => void;
  onTogglePlaying: () => void;
}

const CATEGORY_OPTIONS: Record<ThemeCategory | 'all', string> = {
  all: '全部专题', karst: '喀斯特岩溶', river_source: '江河源流',
  volcano_geothermal: '火山地热', famous_mountain: '名山岳峙', human_story: '人文行旅',
};
const COMPANION_OPTIONS = {
  all: '全部', jingwen: '静闻相关', gupu: '顾仆相关', events: '途次纪事',
};
const phases = Object.keys(PHASE_META) as TravelPhase[];
const speeds = [0.5, 1, 2];
const stationName = (anchor: AnchorFeature) => anchor.properties.ancientName.split('（')[0];

// 将散落在侧栏、图例和搜索框中的筛选条件汇入播放栏，收起名录也能逐项移除。
function activeFilters(filters: ExploreFilters) {
  const { maxYear, visiblePhases, activeCategory, companionFilter, searchQuery, selectedSpriteFilter } = filters;
  const result: Array<{ key: keyof ExploreFilters; label: string }> = [];
  const symbol = SYMBOL_CATALOG.find(({ id }) => id === selectedSpriteFilter);
  if (symbol) result.push({ key: 'selectedSpriteFilter', label: symbol.label });
  if (activeCategory !== 'all') result.push({ key: 'activeCategory', label: CATEGORY_OPTIONS[activeCategory] });
  if (companionFilter !== 'all') result.push({ key: 'companionFilter', label: COMPANION_OPTIONS[companionFilter] });
  if (maxYear !== DEFAULT_FILTERS.maxYear) result.push({ key: 'maxYear', label: '截至 ' + maxYear + ' 年' });
  const periods = phases.filter((phase) => visiblePhases[phase]).map((phase) => PHASE_META[phase].shortLabel);
  if (periods.length < phases.length) result.push({ key: 'visiblePhases', label: periods.join('、') || '未选分期' });
  if (searchQuery.trim()) result.push({ key: 'searchQuery', label: '“' + searchQuery.trim() + '”' });
  return result;
}

function FilterPanel({ filters, onChangeFilters }: Pick<ExploreConsoleProps, 'filters' | 'onChangeFilters'>) {
  const { maxYear, visiblePhases, activeCategory, companionFilter, showRoutes } = filters;
  return (
    <div className="directory-filters scroll-parchment">
      <fieldset>
        <legend>行旅分期</legend>
        <label className="flex items-center gap-2">
          <span>1613</span>
          <input type="range" min={1613} max={1640} value={maxYear} aria-label="收录截止年份"
            aria-valuetext={'截至 ' + maxYear + ' 年'} className="min-w-0 flex-1"
            onChange={(event) => onChangeFilters({ maxYear: Number(event.target.value) })} />
          <span>至 {maxYear} 年</span>
        </label>
        {phases.map((phase) => {
          const meta = PHASE_META[phase];
          return (
            <label key={phase} className="flex items-center gap-2">
              <input type="checkbox" checked={visiblePhases[phase]}
                onChange={() => onChangeFilters({ visiblePhases: { ...visiblePhases, [phase]: !visiblePhases[phase] } })} />
              <span className="w-5 border-t-2" style={{ borderColor: meta.color }} />
              <span>{meta.shortLabel}</span>
              <span className="ml-auto text-[var(--text-secondary)]">{meta.years}</span>
            </label>
          );
        })}
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={showRoutes} onChange={() => onChangeFilters({ showRoutes: !showRoutes })} />
          显示游线
        </label>
      </fieldset>
      <fieldset>
        <legend>专题</legend>
        <div className="flex flex-wrap gap-x-1">
          {(Object.keys(CATEGORY_OPTIONS) as Array<keyof typeof CATEGORY_OPTIONS>).map((id) => (
            <button key={id} type="button" aria-pressed={activeCategory === id} className="folio-tab"
              onClick={() => onChangeFilters({ activeCategory: id })}>{CATEGORY_OPTIONS[id]}</button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>人物与纪事</legend>
        <div className="flex flex-wrap gap-x-1">
          {(Object.keys(COMPANION_OPTIONS) as Array<keyof typeof COMPANION_OPTIONS>).map((id) => (
            <button key={id} type="button" aria-pressed={companionFilter === id} className="folio-tab"
              onClick={() => onChangeFilters({ companionFilter: id })}>{COMPANION_OPTIONS[id]}</button>
          ))}
        </div>
        <p className="mt-2 text-[var(--text-muted)]">人物相关地点含同行各站，以及诀别、瘗骨和离去处。</p>
      </fieldset>
    </div>
  );
}

function JourneyControls({
  anchors, activeAnchor, passage, onOpenInspector, onSeek, isPlaying, canPlay, speedMs, onChangeSpeed, onTogglePlaying,
}: Pick<ExploreConsoleProps, 'anchors' | 'activeAnchor' | 'passage' | 'onOpenInspector' | 'onSeek' |
  'isPlaying' | 'canPlay' | 'speedMs' | 'onChangeSpeed' | 'onTogglePlaying'>) {
  const [preview,setPreview]=useState<number>();
  const rail = useRef<HTMLDivElement>(null);
  const current = passage?.from ?? activeAnchor;
  const currentIndex = anchors.findIndex((item) => item.id === current?.id);
  const destinationIndex = anchors.findIndex((item) => item.id === passage?.to.id);
  const lastIndex = anchors.length - 1;
  const next = passage?.to ?? anchors[currentIndex + 1];
  const speed = DEFAULT_INTERVAL_MS / speedMs;
  const speedIndex = speeds.indexOf(speed);
  const pendingSpeed = isPlaying && !!passage && travelDuration(speedMs) !== passage.duration;
  const replay = lastIndex > 0 && currentIndex === lastIndex;
  const paused = passage?.pausedAt !== undefined;
  const running = isPlaying || (!!passage && !paused);
  const label = current ? current.properties.year + ' · ' + stationName(current) : '无匹配地点';
  const nextLabel = next ? (passage ? '前往 ' : '下一站 ') + stationName(next) :
    replay ? '已至终站' : current ? '仅此一站' : '';

  useLayoutEffect(() => {
    const bar = rail.current;
    if (!bar) return;
    let frame = 0;
    // 保留原生滑块的逐站键盘操作。只更新刻度上的朱点，不让整份名录逐帧渲染。
    const paint = () => {
      const t = passage && destinationIndex >= 0 ? travelProgress(passage, performance.now()) : 1;
      const index = passage && destinationIndex >= 0
        ? currentIndex + (destinationIndex - currentIndex) * t : currentIndex;
      const percent = lastIndex > 0 ? Math.max(index, 0) * 100 / lastIndex : 0;
      bar.style.setProperty('--journey-progress', percent + '%');
      if (t < 1 && !paused) frame = requestAnimationFrame(paint);
    };
    paint();
    return () => cancelAnimationFrame(frame);
  }, [passage, currentIndex, destinationIndex, lastIndex]);

  const pause = () => {
    if (isPlaying || canPlay) onTogglePlaying();
    else if (passage) onSeek?.(passage.from);
  };
  const toggleLabel = running ? '暂停' : paused ? '继续' : replay ? '重播' : '播放';
  const ToggleIcon = running ? Pause : replay ? RotateCcw : Play;
  return (
    <div className="journey-controls" data-moving={!!passage && !paused}>
      <button type="button" className="folio-primary" disabled={!running && !canPlay}
        onClick={running ? pause : onTogglePlaying} title={toggleLabel}>
        <ToggleIcon size={16} fill={!running && replay ? 'none' : 'currentColor'} aria-hidden="true" />
        <span>{toggleLabel}</span>
      </button>
      <button type="button" className="journey-place" onClick={onOpenInspector} disabled={!current}
        title={current ? '查看' + current.properties.ancientName + '详录' : undefined}
        aria-label={current ? '查看' + label + '详录' : label}>
        <span className="journey-current"><span className="truncate">{label}</span><ChevronRight size={14} /></span>
        {nextLabel && <span className="journey-next truncate">{nextLabel}</span>}
      </button>
      <span className="sr-only" role="status">{label}，{nextLabel}</span>
      <div className="journey-progress">
        <div className="journey-rail" ref={rail} onPointerLeave={()=>setPreview(undefined)}
          onPointerMove={e=>{
            if(e.pointerType!=='mouse'||e.buttons||lastIndex<1||passage)return;
            const rect=e.currentTarget.getBoundingClientRect();
            setPreview(Math.max(0,Math.min(lastIndex,Math.round((e.clientX-rect.left-9)/(rect.width-18)*lastIndex))));
          }}>
          {preview!==undefined && anchors[preview]&&!passage&&lastIndex>0&&<output style={{left:preview/lastIndex*100+'%'}}>
            {anchors[preview].properties.year} · {stationName(anchors[preview])}
          </output>}
          <input type="range" min={0} max={Math.max(1, lastIndex)} value={Math.max(0, currentIndex)}
            aria-label="按站浏览行迹" aria-valuetext={current ? '第' + (currentIndex + 1) + '站，' + label : label}
            disabled={!onSeek || lastIndex < 1}
            onPointerDown={(event) => { setPreview(undefined);if (event.button === 0 && (running || paused) && current) onSeek?.(current); }}
            onChange={(event) => onSeek?.(anchors[Number(event.target.value)])} />
          <span className="journey-rule" aria-hidden="true" />
        </div>
        <span className="journey-count"><strong>{currentIndex + 1}</strong> / {anchors.length} 站</span>
      </div>
      <div className="journey-speed" role="group" aria-label="播放速度">
        <button type="button" aria-label="减速" title="减速" disabled={speedIndex <= 0 || lastIndex < 1}
          onClick={() => onChangeSpeed(DEFAULT_INTERVAL_MS / speeds[speedIndex - 1])}>
          <Minus size={16} aria-hidden="true" />
        </button>
        <output aria-label="播放倍速" title={passage ? '调整倍速从下一段生效' : '播放倍速'}>
          {pendingSpeed && <small>下段</small>}{speed}×
        </output>
        <button type="button" aria-label="加速" title="加速" disabled={speedIndex >= speeds.length - 1 || lastIndex < 1}
          onClick={() => onChangeSpeed(DEFAULT_INTERVAL_MS / speeds[speedIndex + 1])}>
          <Plus size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function ExploreConsole({
  anchors, activeAnchor, filters, onChangeFilters, onReset, panelOpen, onPanelOpenChange,
  onSelectAnchor, ...controls
}: ExploreConsoleProps) {
  const [panelTab, setPanelTab] = useState<'filters' | 'directory'>('directory');
  const [composing, setComposing] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchBox = useRef<HTMLInputElement>(null);
  const current = activeAnchor?.properties;
  const conditions = activeFilters(filters);
  const isDirectory = panelTab === 'directory';
  useLayoutEffect(() => {
    if (!panelOpen || !isDirectory) setComposing(null);
  }, [panelOpen, isDirectory]);

  useLayoutEffect(() => {
    const list = listRef.current;
    const row = list?.querySelector<HTMLButtonElement>('[aria-current="location"]');
    const leaf = list?.closest<HTMLElement>('.directory-leaf');
    const heading = leaf?.querySelector<HTMLElement>('.directory-heading');
    if (!list || !row || !leaf) return;
    const follow = () => {
      if (!list.clientHeight) return;
      // 矮屏横置时，标题、搜索和名录共享滚动容器。输入期间不要把搜索框推走。
      const viewport = getComputedStyle(list).overflowY === 'visible' ? leaf : list;
      if (viewport === leaf && searchBox.current === document.activeElement) return;
      const pinned = viewport === leaf ? heading?.offsetHeight ?? 0 : 0;
      const height = viewport.clientHeight - pinned;
      const offset = row.getBoundingClientRect().top - viewport.getBoundingClientRect().top - pinned;
      if (offset < 0 || offset + row.offsetHeight > height) {
        viewport.scrollTop += offset - Math.max(0, (height - row.offsetHeight) / 2);
      }
    };
    follow();
    // 详录关闭或横竖屏切换后，CSS 才可能恢复列表的实际高度。
    const observer = new ResizeObserver(follow);
    observer.observe(list);
    observer.observe(leaf);
    return () => observer.disconnect();
  }, [current?.id, anchors, panelOpen, isDirectory]);

  return (
    <>
      <aside aria-label="舆图名录与筛选" data-occupied="directory" data-expanded={panelOpen} className="atlas-directory fixed z-30">
        <div className={panelOpen ? 'directory-leaf paper-panel reading-leaf' : ''}>
          {panelOpen&&<div className="atlas-rubric"><h2>山河舆图</h2><span>点选路线，可重走此段</span></div>}
          <div className={panelOpen ? 'directory-heading' : ''}>
            {panelOpen && (
              <>
                <button type="button" aria-pressed={isDirectory} className="folio-tab"
                  onClick={() => setPanelTab('directory')}>名录</button>
                <button type="button" aria-pressed={!isDirectory} className="folio-tab inline-flex items-center gap-1"
                  onClick={() => setPanelTab('filters')}><ListFilter size={15} aria-hidden="true" />筛选</button>
                <span className="ml-auto text-[var(--text-muted)]" role="status">{anchors.length} 站</span>
              </>
            )}
            <button type="button" aria-expanded={panelOpen} onClick={() => onPanelOpenChange(!panelOpen)}
              className={panelOpen ? 'folio-close' : 'folio-button directory-trigger'}
              aria-label={panelOpen ? '收起侧栏' : '展开名录与筛选'}>
              {panelOpen ? <ChevronUp size={17} /> : <>名录 <ChevronDown size={15} /></>}
            </button>
          </div>
          {panelOpen && (isDirectory ? (
            <>
              <div className="directory-search">
                <Search size={16} className="shrink-0" aria-hidden="true" />
                <input ref={searchBox} value={composing ?? filters.searchQuery}
                  onCompositionStart={(event) => setComposing(event.currentTarget.value)}
                  onCompositionEnd={(event) => {
                    setComposing(null);
                    onChangeFilters({ searchQuery: event.currentTarget.value });
                  }}
                  onChange={(event) => {
                    // 拼音尚未上屏时不触发地图飞行或清空匹配项。
                    if (composing !== null) setComposing(event.target.value);
                    else onChangeFilters({ searchQuery: event.target.value });
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.keyCode !== 229 && anchors.length) {
                      onSelectAnchor(anchors[0]);
                    }
                  }}
                  placeholder="搜地名、篇目或年份" aria-label="搜索地名、篇目或年份" />
                {filters.searchQuery && <button type="button" className="folio-close" aria-label="清空搜索"
                  onClick={() => { setComposing(null); onChangeFilters({ searchQuery: '' }); searchBox.current?.focus(); }}>
                  <X size={16} />
                </button>}
              </div>
              <div className="directory-list scroll-parchment" ref={listRef}>
                {anchors.length === 0 ? (
                  <div className="px-4 py-5 text-center text-[var(--text-secondary)]">
                    <p role="status">没有符合条件的地点</p>
                    <button type="button" className="folio-link" onClick={onReset}>查看全部行迹</button>
                  </div>
                ) : anchors.map((item) => {
                  const p = item.properties;
                  const event = resolveAnchorEvent(p);
                  return (
                    <button key={p.id} type="button" aria-current={p.id === current?.id ? 'location' : undefined}
                      onClick={() => onSelectAnchor(item)} className="directory-entry">
                      <span aria-hidden className="directory-sequence">{String(p.sequence).padStart(2,'0')}</span>
                      <span aria-hidden className="directory-art" style={{backgroundPosition:paintPosition(p.sequence-1)}}/>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate font-serif-cn text-base font-bold">{p.ancientName.split('（')[0]}</span>
                          <span className="directory-year">{p.year}</span>
                        </span>
                        <span className="block truncate text-[var(--text-secondary)]">
                          {event && event.id !== 'revisit' ? event.label + ' · ' : ''}{p.modernName.split('（')[0]}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : <FilterPanel filters={filters} onChangeFilters={onChangeFilters} />)}
        </div>
      </aside>

      <div data-occupied="timeline" className="atlas-timeline paper-panel fixed z-30">
        {conditions.length > 0 && (
          <div className="journey-conditions">
            <div className="scroll-parchment">
              {conditions.map(({ key, label }) => (
                <button key={key} type="button" aria-label={'移除筛选 ' + label}
                  onClick={() => onChangeFilters({ [key]: DEFAULT_FILTERS[key] })}>
                  <span className="truncate">{label}</span><X size={13} className="shrink-0" />
                </button>
              ))}
            </div>
            <button type="button" onClick={onReset} className="folio-link shrink-0">
              <RotateCcw size={13} aria-hidden="true" />清空
            </button>
          </div>
        )}
        <JourneyControls anchors={anchors} activeAnchor={activeAnchor} {...controls} />
      </div>
    </>
  );
}
