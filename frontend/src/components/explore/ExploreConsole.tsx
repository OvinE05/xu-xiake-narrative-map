import { useEffect, useState } from 'react';
import {
  BookMarked,
  Compass,
  Layers,
  ListTree,
  Pause,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { AnchorFeature, ThemeCategory, TravelPhase } from '../../types/xiake';
import { PHASE_META, resolveAnchorSprite, SYMBOL_CATALOG } from '../../map/symbolMapping';

interface ExploreConsoleProps {
  anchors: AnchorFeature[];
  activeAnchor: AnchorFeature;
  maxYear: number;
  onChangeMaxYear: (y: number) => void;
  visiblePhases: Record<TravelPhase, boolean>;
  onTogglePhase: (phase: TravelPhase) => void;
  activeCategory: ThemeCategory | 'all';
  onChangeCategory: (cat: ThemeCategory | 'all') => void;
  companionFilter: 'all' | 'jingwen' | 'gupu' | 'events';
  onChangeCompanionFilter: (f: 'all' | 'jingwen' | 'gupu' | 'events') => void;
  showRoutes: boolean;
  onToggleRoutes: () => void;
  onSelectAnchor: (anchor: AnchorFeature, triggerInterlude?: boolean) => void;
  onOpenInspector: () => void;
}

const CATEGORY_OPTIONS: Array<{ id: ThemeCategory | 'all'; label: string }> = [
  { id: 'all', label: '全部专题' },
  { id: 'karst', label: '喀斯特岩溶' },
  { id: 'river_source', label: '江河源流' },
  { id: 'volcano_geothermal', label: '火山地热' },
  { id: 'famous_mountain', label: '名山岳峙' },
  { id: 'human_story', label: '人文行旅' },
];

export function ExploreConsole({
  anchors,
  activeAnchor,
  maxYear,
  onChangeMaxYear,
  visiblePhases,
  onTogglePhase,
  activeCategory,
  onChangeCategory,
  companionFilter,
  onChangeCompanionFilter,
  showRoutes,
  onToggleRoutes,
  onSelectAnchor,
  onOpenInspector,
}: ExploreConsoleProps) {
  const [panelOpen, setPanelOpen] = useState(true);
  const [panelTab, setPanelTab] = useState<'filters' | 'directory'>('directory');
  const [showLegend, setShowLegend] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(2600);

  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanelOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panelOpen]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      const idx = anchors.findIndex((a) => a.properties.id === activeAnchor.properties.id);
      const nextIdx = idx + 1;
      if (nextIdx >= anchors.length) {
        setIsPlaying(false);
        return;
      }
      const nextAnchor = anchors[nextIdx];
      onChangeMaxYear(Math.max(maxYear, nextAnchor.properties.year));
      onSelectAnchor(nextAnchor, false);
    }, speedMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, speedMs, anchors, activeAnchor, maxYear, onChangeMaxYear, onSelectAnchor]);

  const filteredDirectory = anchors.filter((a) => {
    const p = a.properties;
    if (!visiblePhases[p.phase]) return false;
    if (activeCategory !== 'all' && !p.categories.includes(activeCategory)) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        p.ancientName.toLowerCase().includes(q) ||
        p.modernName.toLowerCase().includes(q) ||
        p.essayTitle.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleReset = () => {
    setIsPlaying(false);
    onChangeMaxYear(1640);
    onChangeCategory('all');
    onChangeCompanionFilter('all');
    setSearchQuery('');
    onSelectAnchor(anchors[0], false);
  };

  const age = activeAnchor.properties.year - 1587 + 1;
  const yearPct = Math.round(((maxYear - 1613) / (1640 - 1613)) * 100);

  return (
    <>
      <aside
        aria-label="舆图考索控制面板"
        className="fixed z-30 left-3 md:left-5 top-20 w-[calc(100vw-24px)] sm:w-[354px] pointer-events-none"
      >
        <div className="pointer-events-auto">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPanelOpen((v) => !v)}
              className="tactile-press paper-panel px-3 py-2 flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer min-h-[38px]"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--geo-mountain)]" />
              <span>{panelOpen ? '收起名录' : '展开名录与图层'}</span>
            </button>

            {panelOpen && (
              <div className="paper-panel p-1 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPanelTab('directory')}
                  className={`tactile-press inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-xs font-medium cursor-pointer ${
                    panelTab === 'directory'
                      ? 'bg-[var(--text-primary)] text-[#FAF5E8] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <ListTree className="w-3.5 h-3.5" />
                  <span>古迹名录 ({filteredDirectory.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPanelTab('filters')}
                  className={`tactile-press inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-xs font-medium cursor-pointer ${
                    panelTab === 'filters'
                      ? 'bg-[var(--text-primary)] text-[#FAF5E8] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>分期筛选</span>
                </button>
              </div>
            )}
          </div>

          {panelOpen && (
            <div className="paper-panel atlas-frame mt-2 p-3.5 space-y-3 max-h-[54vh] md:max-h-[64vh] overflow-y-auto scroll-parchment">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[var(--text-secondary)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="检索地名或篇目（如：腾越、七星岩、安宁）…"
                  aria-label="检索地名或篇目"
                  className="w-full pl-8 pr-8 py-1.5 text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-[4px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--geo-mountain)] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="清空搜索关键词"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {panelTab === 'directory' ? (
                <div className="space-y-2">
                  {filteredDirectory.length === 0 ? (
                    <div
                      role="status"
                      className="py-8 px-3 text-center space-y-2.5 rounded-[4px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]"
                    >
                      <Compass className="w-6 h-6 text-[var(--geo-karst)] mx-auto opacity-85" aria-hidden="true" />
                      <p className="text-xs text-[var(--text-secondary)]">
                        未找到符合当前检索或筛选条件的考订古迹
                      </p>
                      <button
                        type="button"
                        onClick={handleReset}
                        className="tactile-press inline-flex items-center gap-1 px-3 py-1.5 rounded-[4px] border border-[var(--geo-mountain)] text-[var(--geo-mountain)] hover:bg-[var(--geo-mountain)] hover:text-[#FAF5E8] text-xs font-medium cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>重置全部筛选</span>
                      </button>
                    </div>
                  ) : (
                    filteredDirectory.map((item) => {
                      const p = item.properties;
                      const isSel = p.id === activeAnchor.properties.id;
                      const sprId = resolveAnchorSprite(p);
                      const spr = SYMBOL_CATALOG.find((s) => s.id === sprId);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            onChangeMaxYear(1640);
                            onSelectAnchor(item, true);
                            onOpenInspector();
                          }}
                          className={`tactile-press w-full p-2 rounded-[4px] border text-left cursor-pointer flex items-center gap-2.5 ${
                            isSel
                              ? 'bg-[var(--accent-cinnabar-bg)] border-[var(--accent-cinnabar)] shadow-xs'
                              : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {p.modernComparison.imageUrl ? (
                            <img
                              src={p.modernComparison.imageUrl}
                              alt={p.modernName}
                              loading="lazy"
                              className="w-14 h-11 object-cover rounded-[3px] border border-[var(--border-subtle)] shrink-0"
                            />
                          ) : spr ? (
                            <div className="w-10 h-10 rounded-full bg-[#FAF5E8] p-1 shrink-0 flex items-center justify-center border border-[var(--border-subtle)]">
                              <img src={spr.url} alt="" className="w-full h-full object-contain" />
                            </div>
                          ) : null}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-serif-cn text-xs font-bold text-[var(--text-primary)] truncate">
                                {p.ancientName.split('（')[0]}
                              </span>
                              <span className="font-mono-num text-[10px] text-[var(--accent-cinnabar)] shrink-0">
                                {p.year} · {p.elevationMeters ?? '—'}m
                              </span>
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                              {p.modernName}
                            </div>
                            {p.highlights && p.highlights[0] && (
                              <span className="inline-block mt-1 px-1.5 py-0.2 text-[9.5px] bg-[var(--geo-mountain-bg)] text-[var(--geo-mountain)] rounded-[3px]">
                                {p.highlights[0]}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                      <span>三大行旅分期路线</span>
                      <button
                        type="button"
                        onClick={onToggleRoutes}
                        className="text-[11px] underline text-[var(--geo-water)] cursor-pointer"
                      >
                        {showRoutes ? '隐藏游线' : '显示游线'}
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {(['phase1_mountains', 'phase2_north_south', 'phase3_southwest'] as TravelPhase[]).map(
                        (ph) => {
                          const meta = PHASE_META[ph];
                          const checked = visiblePhases[ph];
                          return (
                            <label
                              key={ph}
                              className="flex items-center justify-between px-2.5 py-1.5 rounded-[4px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs cursor-pointer hover:border-[var(--border-strong)]"
                            >
                              <span className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => onTogglePhase(ph)}
                                  className="accent-[var(--geo-mountain)] w-3.5 h-3.5"
                                />
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: meta.color }}
                                />
                                <span className="text-[var(--text-primary)] font-medium">
                                  {meta.shortLabel}
                                </span>
                              </span>
                              <span className="font-mono-num text-[10px] text-[var(--text-secondary)]">
                                {meta.years}
                              </span>
                            </label>
                          );
                        }
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                      专题考察门类
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {CATEGORY_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeCategory(opt.id)}
                          className={`tactile-press px-2.5 py-1 text-[11px] rounded-[4px] border cursor-pointer ${
                            activeCategory === opt.id
                              ? 'bg-[var(--geo-mountain)] text-[#FAF5E8] border-[var(--geo-mountain)] font-semibold'
                              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                      同行人与险阻典故
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { id: 'all' as const, label: '全部行迹' },
                        { id: 'jingwen' as const, label: '静闻护经段' },
                        { id: 'gupu' as const, label: '顾仆随行段' },
                        { id: 'events' as const, label: '遇盗/绝粮/重登' },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onChangeCompanionFilter(item.id)}
                          className={`tactile-press px-2 py-1.5 text-[11px] rounded-[4px] border text-center cursor-pointer ${
                            companionFilter === item.id
                              ? 'bg-[var(--accent-cinnabar)] text-[#FAF5E8] border-[var(--accent-cinnabar)] font-semibold'
                              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => setShowLegend((v) => !v)}
                      className="tactile-press w-full py-1.5 px-2.5 rounded-[4px] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] flex items-center justify-between cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <BookMarked className="w-3.5 h-3.5 text-[var(--geo-karst)]" />
                        <span>古迹符号图鉴（12 枚）</span>
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        {showLegend ? '收起' : '展开'}
                      </span>
                    </button>

                    {showLegend && (
                      <div className="mt-2 grid grid-cols-3 gap-1.5">
                        {SYMBOL_CATALOG.map((sym) => (
                          <div
                            key={sym.id}
                            title={sym.description}
                            className="p-1.5 rounded-[4px] telemetry-card flex flex-col items-center text-center"
                          >
                            <div className="w-9 h-9 rounded-full bg-[#FAF5E8] p-0.5 flex items-center justify-center border border-[var(--border-subtle)]">
                              <img src={sym.url} alt={sym.label} className="w-full h-full object-contain" />
                            </div>
                            <span className="text-[10px] font-medium text-[var(--text-primary)] mt-1 leading-tight">
                              {sym.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* 底部 1613–1640 编年回放轨 */}
      <div className="fixed z-30 bottom-3 left-3 right-3 md:left-1/2 md:-translate-x-1/2 md:w-[650px] lg:w-[700px] pointer-events-auto">
        <div className="paper-panel px-4 py-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!isPlaying && activeAnchor.properties.sequence >= anchors.length) {
                    onSelectAnchor(anchors[0], false);
                  }
                  setIsPlaying((p) => !p);
                }}
                aria-label={isPlaying ? '暂停编年巡游' : '依年巡游1613至1640行迹'}
                className="tactile-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[var(--accent-cinnabar)] hover:bg-[var(--accent-cinnabar-hover)] text-[#FAF5E8] text-xs font-semibold cursor-pointer min-h-[34px]"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? '暂停巡游' : '依年巡游'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSpeedMs((s) => (s === 2600 ? 1600 : s === 1600 ? 950 : 2600))}
                className="tactile-press px-2.5 py-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-mono-num text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer min-h-[34px]"
                title="切换巡游节律"
              >
                {speedMs === 2600 ? '1× 细览' : speedMs === 1600 ? '2× 中速' : '3× 疾行'}
              </button>

              <button
                type="button"
                onClick={handleReset}
                aria-label="重置筛选与编年时间轴"
                className="tactile-press p-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer min-w-[34px] min-h-[34px] flex items-center justify-center"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <div className="font-mono-num">
                <span className="text-[var(--text-secondary)]">编年止于 </span>
                <strong className="text-[var(--accent-cinnabar)] text-sm">{maxYear}</strong>
              </div>
              <div className="hidden sm:block text-[var(--text-secondary)]">
                驻足：
                <button
                  type="button"
                  onClick={onOpenInspector}
                  className="font-serif-cn font-bold text-[var(--text-primary)] underline decoration-[var(--accent-cinnabar)]/70 hover:text-[var(--accent-cinnabar)] cursor-pointer ml-1"
                >
                  {activeAnchor.properties.ancientName.split('（')[0]}
                </button>
                <span className="font-mono-num text-[11px] ml-1.5 text-[var(--geo-mountain)]">
                  （{age}岁）
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono-num text-[11px] text-[var(--text-secondary)]">1613</span>
            <div className="relative flex-1 flex items-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-[var(--geo-mountain)]/35"
                style={{ width: `${yearPct}%` }}
              />
              <input
                type="range"
                min={1613}
                max={1640}
                step={1}
                value={maxYear}
                onChange={(e) => {
                  setIsPlaying(false);
                  onChangeMaxYear(Number(e.target.value));
                }}
                aria-label="编年年份滑块（1613至1640）"
                className="relative z-10 w-full accent-[var(--accent-cinnabar)] h-1.5 cursor-pointer"
              />
            </div>
            <span className="font-mono-num text-[11px] text-[var(--text-secondary)]">1640</span>
          </div>
        </div>
      </div>
    </>
  );
}
