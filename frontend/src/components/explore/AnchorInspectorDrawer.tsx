import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Film,
  MapPin,
  Mountain,
  Sparkles,
  X,
} from 'lucide-react';
import type { AnchorExtraExcerpt, AnchorFeature, JourneyInterlude } from '../../types/xiake';
import { PHASE_META, resolveAnchorSprite, SYMBOL_CATALOG } from '../../map/symbolMapping';
import type { GalleryPhoto } from '../social/HdPhotoLightbox';

const HdPhotoLightbox = lazy(() =>
  import('../social/HdPhotoLightbox').then((m) => ({ default: m.HdPhotoLightbox }))
);

interface AnchorInspectorDrawerProps {
  anchor: AnchorFeature | null;
  extraExcerpt?: AnchorExtraExcerpt | null;
  matchedInterlude?: JourneyInterlude | null;
  isOpen: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReplayInterlude: (interlude: JourneyInterlude, toAnchor: AnchorFeature) => void;
  hasPrev: boolean;
  hasNext: boolean;
  stampedIds: string[];
  onToggleStamp: (id: string) => void;
}

const PRECISION_LABEL = {
  exact_poi: {
    text: '地标精确定位',
    tone: 'text-[var(--geo-mountain)] border-[var(--geo-mountain)]/45 bg-[var(--geo-mountain-bg)]',
  },
  county_center: {
    text: '县域/古城参考点',
    tone: 'text-[var(--geo-water)] border-[var(--geo-water)]/45 bg-[var(--geo-water-bg)]',
  },
  approximate_area: {
    text: '历史区段约略示意',
    tone: 'text-[var(--accent-cinnabar)] border-[var(--accent-cinnabar)]/45 bg-[var(--accent-cinnabar-bg)]',
  },
};

const COMPANION_LABEL = {
  alone: '独行 / 孤身探访',
  jingwen: '静闻禅师同行',
  gupu: '顾仆随行',
  both: '静闻与顾仆同行',
  local_guide: '僧侣 / 当地乡导引路',
};

export function AnchorInspectorDrawer({
  anchor,
  extraExcerpt,
  matchedInterlude,
  isOpen,
  onClose,
  onPrev,
  onNext,
  onReplayInterlude,
  hasPrev,
  hasNext,
  stampedIds,
  onToggleStamp,
}: AnchorInspectorDrawerProps) {
  const [activeTab, setActiveTab] = useState<'diary' | 'science' | 'modern'>('diary');
  const [showVernacular, setShowVernacular] = useState(true);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [heroPhotoIdx, setHeroPhotoIdx] = useState(0);

  const drawerRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const sheetDragRef = useRef<{
    active: boolean;
    pointerId: number;
    startY: number;
    startTime: number;
  } | null>(null);

  useEffect(() => {
    setHeroPhotoIdx(0);
    setLightboxIndex(null);
  }, [anchor?.properties.id]);

  useEffect(() => {
    if (!isOpen) return;
    if (drawerRef.current) {
      drawerRef.current.style.transform = '';
      drawerRef.current.style.transition = '';
    }
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    const raf = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });
    return () => {
      cancelAnimationFrame(raf);
      prevFocusRef.current?.focus?.();
    };
  }, [isOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && lightboxIndex === null) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, lightboxIndex, onClose]);

  const gallery = useMemo<GalleryPhoto[]>(() => {
    if (!anchor) return [];
    const mc = anchor.properties.modernComparison;
    if (mc.gallery && mc.gallery.length > 0) return mc.gallery;
    if (mc.imageUrl) {
      return [
        {
          url: mc.imageUrl,
          caption: anchor.properties.modernName,
          license: mc.imageLicense || 'Wikipedia / Wikimedia Commons',
        },
      ];
    }
    return [];
  }, [anchor]);

  if (!isOpen || !anchor) return null;

  const p = anchor.properties;
  const spriteId = resolveAnchorSprite(p);
  const spriteMeta = SYMBOL_CATALOG.find((s) => s.id === spriteId);
  const precisionMeta = PRECISION_LABEL[p.precision];
  const phaseMeta = PHASE_META[p.phase];
  const isStamped = stampedIds.includes(p.id);
  const [lng, lat] = anchor.geometry.coordinates;
  const activeHeroPhoto = gallery[Math.min(heroPhotoIdx, Math.max(0, gallery.length - 1))];

  return (
    <>
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={`古籍笺注详情：${p.ancientName}`}
        className="fixed z-40 right-3 left-3 bottom-3 md:left-auto md:top-20 md:bottom-5 md:right-5 md:w-[374px] lg:w-[446px] paper-panel-solid atlas-frame drawer-enter-right flex flex-col max-h-[82vh] md:max-h-full overflow-hidden"
      >
        {/* 移动端 1:1 跟手下滑关闭把手 */}
        <div
          onPointerDown={(e) => {
            if (window.innerWidth >= 768) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            sheetDragRef.current = {
              active: true,
              pointerId: e.pointerId,
              startY: e.clientY,
              startTime: performance.now(),
            };
            if (drawerRef.current) drawerRef.current.style.transition = 'none';
          }}
          onPointerMove={(e) => {
            const s = sheetDragRef.current;
            if (!s?.active || s.pointerId !== e.pointerId || !drawerRef.current) return;
            const dy = Math.max(-18, e.clientY - s.startY);
            const damped = dy < 0 ? dy * 0.25 : dy;
            drawerRef.current.style.transform = `translate3d(0, ${damped}px, 0)`;
          }}
          onPointerUp={(e) => {
            const s = sheetDragRef.current;
            if (!s?.active || s.pointerId !== e.pointerId || !drawerRef.current) return;
            sheetDragRef.current = null;
            const dy = e.clientY - s.startY;
            const dt = Math.max(16, performance.now() - s.startTime);
            const velocity = dy / dt;
            drawerRef.current.style.transition = 'transform 260ms cubic-bezier(0.32, 0.72, 0, 1)';
            if (dy > 85 || velocity > 0.45) {
              drawerRef.current.style.transform = 'translate3d(0, 105%, 0)';
              window.setTimeout(onClose, 180);
            } else {
              drawerRef.current.style.transform = 'translate3d(0, 0, 0)';
            }
          }}
          onPointerCancel={() => {
            sheetDragRef.current = null;
            if (drawerRef.current) {
              drawerRef.current.style.transition = 'transform 220ms cubic-bezier(0.32, 0.72, 0, 1)';
              drawerRef.current.style.transform = 'translate3d(0, 0, 0)';
            }
          }}
          className="md:hidden py-2 flex items-center justify-center bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] touch-none cursor-grab active:cursor-grabbing shrink-0"
          aria-hidden="true"
        >
          <span className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
        </div>

        {/* 顶栏高清实景轮播封面 */}
        <div className="relative shrink-0 border-b border-[var(--border-subtle)]">
          {activeHeroPhoto && (
            <div className="relative h-40 sm:h-44 w-full overflow-hidden bg-[var(--bg-subtle)]">
              <button
                type="button"
                onClick={() => setLightboxIndex(heroPhotoIdx)}
                aria-label={`全屏放大预览第 ${heroPhotoIdx + 1} 张高清实景图片`}
                className="relative block w-full h-full cursor-zoom-in group text-left"
              >
                <img
                  src={activeHeroPhoto.url}
                  alt={activeHeroPhoto.caption}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(24,18,12,0.22) 0%, rgba(24,18,12,0.08) 46%, var(--bg-panel-solid) 100%)',
                  }}
                />
                <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-[3px] bg-[#221A13]/85 group-hover:bg-[var(--accent-cinnabar)] text-[#FAF5E8] border border-[#FAF5E8]/25 text-[10px] inline-flex items-center gap-1 transition-colors shadow-xs">
                  <Camera className="w-3 h-3" />
                  <span>放大看图 ({gallery.length} 张)</span>
                </span>
              </button>

              {gallery.length > 1 && (
                <div className="absolute top-2.5 right-12 flex items-center gap-1 bg-[#221A13]/80 px-2 py-1 rounded-full border border-[#FAF5E8]/20">
                  {gallery.map((g, idx) => (
                    <button
                      key={g.url}
                      type="button"
                      onClick={() => setHeroPhotoIdx(idx)}
                      aria-label={`切换到第 ${idx + 1} 张实景照`}
                      className={`h-1.5 rounded-full transition-[width,background-color] duration-150 cursor-pointer ${
                        idx === heroPhotoIdx ? 'w-4 bg-[#FAF5E8]' : 'w-1.5 bg-[#FAF5E8]/45 hover:bg-[#FAF5E8]/85'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="关闭笺注卡片"
            className="tactile-press absolute top-2.5 right-2.5 p-1.5 rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-panel-solid)] text-[var(--text-primary)] hover:border-[var(--accent-cinnabar)] cursor-pointer min-w-[36px] min-h-[36px] flex items-center justify-center shadow-xs"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="px-4 pb-3 pt-1 flex items-end gap-3 -mt-6 relative z-10">
            {spriteMeta && (
              <div className="w-13 h-13 rounded-[5px] border border-[var(--border-strong)] bg-[#FAF5E8] p-1 shrink-0 flex items-center justify-center shadow-md">
                <img src={spriteMeta.url} alt={spriteMeta.label} className="w-full h-full object-contain" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="px-1.5 py-0.5 text-[10px] font-bold rounded-[3px] text-[#FAF5E8]"
                  style={{ backgroundColor: phaseMeta.color }}
                >
                  {phaseMeta.shortLabel}
                </span>
                <span className="font-mono-num text-[11px] font-semibold text-[var(--accent-cinnabar)]">
                  #{String(p.sequence).padStart(2, '0')} · {p.year}
                </span>
                <span className={`px-1.5 py-0.5 text-[10px] rounded-[3px] border ${precisionMeta.tone}`}>
                  {precisionMeta.text}
                </span>
              </div>
              <h2 className="font-serif-cn text-lg font-bold text-[var(--text-primary)] mt-1 leading-snug truncate">
                {p.ancientName}
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                今：{p.modernName} · {p.ganzhiDate}
              </p>
            </div>
          </div>
        </div>

        {/* 三页签导航 */}
        <div
          role="tablist"
          aria-label="锚点详情分页"
          onKeyDown={(e) => {
            const order: Array<'diary' | 'science' | 'modern'> = ['diary', 'science', 'modern'];
            const idx = order.indexOf(activeTab);
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              setActiveTab(order[(idx + 1) % order.length]);
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              setActiveTab(order[(idx - 1 + order.length) % order.length]);
            }
          }}
          className="grid grid-cols-3 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] shrink-0"
        >
          {[
            { id: 'diary' as const, label: '行纪与史料', icon: BookOpen },
            { id: 'science' as const, label: '地貌与实证', icon: Mountain },
            { id: 'modern' as const, label: '图集与古今', icon: MapPin },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2.5 px-2 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--accent-cinnabar)] text-[var(--accent-cinnabar)] bg-[var(--bg-panel-solid)] font-semibold'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* 页签正文 */}
        <div className="scroll-parchment flex-1 overflow-y-auto p-4 space-y-4 text-sm">
          {activeTab === 'diary' && (
            <>
              {p.highlights && p.highlights.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {p.highlights.map((h) => (
                    <span
                      key={h}
                      className="px-2 py-0.5 text-[11px] rounded-[3px] bg-[var(--geo-mountain-bg)] text-[var(--geo-mountain)] border border-[var(--geo-mountain)]/30 font-medium"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              )}

              {matchedInterlude && (
                <button
                  type="button"
                  onClick={() => onReplayInterlude(matchedInterlude, anchor)}
                  className="tactile-press w-full px-3 py-2 rounded-[4px] border border-[var(--geo-water)]/45 bg-[var(--geo-water-bg)] text-[var(--geo-water)] hover:bg-[var(--geo-water)] hover:text-[#FAF5E8] text-xs font-semibold flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Film className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">观看本段Q版过场：{matchedInterlude.title}</span>
                  </span>
                  <span className="shrink-0">播放 →</span>
                </button>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <h4 className="font-semibold text-[var(--accent-cinnabar)] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>徐霞客实地考察记略</span>
                  </h4>
                  {p.companion && (
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      {COMPANION_LABEL[p.companion]}
                    </span>
                  )}
                </div>
                <p className="text-[13.5px] text-[var(--text-primary)] leading-[1.78]">
                  {p.xiakeDetailedNarrative || p.xiakeObservation}
                </p>
              </div>

              <div className="p-3.5 rounded-[5px] telemetry-card space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--geo-mountain)] font-serif-cn">
                    {p.essayTitle} · 核心摘句
                  </span>
                  {p.modernTranslation && (
                    <button
                      type="button"
                      onClick={() => setShowVernacular((v) => !v)}
                      className="text-[11px] underline text-[var(--geo-water)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {showVernacular ? '收起今译' : '显示今译'}
                    </button>
                  )}
                </div>
                <blockquote className="font-serif-cn text-[14px] leading-[1.85] text-[var(--text-primary)] border-l-3 border-[var(--accent-cinnabar)] pl-3">
                  「{p.originalQuote}」
                </blockquote>
                {showVernacular && p.modernTranslation && (
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed pt-2 border-t border-[var(--border-subtle)]">
                    <strong className="text-[var(--text-primary)]">白话简译：</strong>
                    {p.modernTranslation}
                  </p>
                )}
              </div>

              {extraExcerpt && (
                <div className="p-3.5 rounded-[5px] bg-[var(--bg-quote)] border border-[var(--border-subtle)] space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--geo-karst)] font-serif-cn">
                      典籍史料扩读 ·《{extraExcerpt.book}》
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {extraExcerpt.dateNote}
                    </span>
                  </div>
                  <p className="font-serif-cn text-[13px] leading-[1.85] text-[var(--text-primary)]">
                    「{extraExcerpt.text}」
                  </p>
                </div>
              )}
            </>
          )}

          {activeTab === 'science' && (
            <div className="space-y-3.5">
              {p.scenicOverview && (
                <div className="p-3.5 rounded-[5px] telemetry-card space-y-1.5">
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    名胜地貌与历史概况
                  </div>
                  <p className="text-[13px] text-[var(--text-primary)] leading-[1.75]">
                    {p.scenicOverview}
                  </p>
                </div>
              )}

              <div className="p-3.5 rounded-[5px] bg-[var(--geo-karst-bg)] border border-[var(--geo-karst)]/35">
                <div className="text-[11px] font-semibold text-[var(--geo-karst)] mb-1">
                  古人实勘 · 徐霞客实地观察
                </div>
                <p className="text-[13px] text-[var(--text-primary)] leading-relaxed">
                  {p.xiakeObservation}
                </p>
              </div>

              <div className="p-3.5 rounded-[5px] bg-[var(--geo-mountain-bg)] border border-[var(--geo-mountain)]/35">
                <div className="text-[11px] font-semibold text-[var(--geo-mountain)] mb-1">
                  今人实证 · 现代地理科学解析
                </div>
                <p className="text-[13px] text-[var(--text-primary)] leading-relaxed">
                  {p.modernGeoScience}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-[4px] telemetry-card">
                  <div className="text-[var(--text-secondary)]">参考海拔高程</div>
                  <div className="font-mono-num text-base font-bold text-[var(--text-primary)] mt-0.5">
                    {p.elevationMeters ?? '—'} m
                  </div>
                </div>
                <div className="p-3 rounded-[4px] telemetry-card">
                  <div className="text-[var(--text-secondary)]">古迹图例归类</div>
                  <div className="font-medium text-[var(--text-primary)] mt-1">
                    {spriteMeta?.label}（{spriteMeta?.category}）
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'modern' && (
            <div className="space-y-3.5">
              {gallery.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      今日实景图集（共 {gallery.length} 张 · 点击放大细看）
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {gallery.map((photo, idx) => (
                      <button
                        key={photo.url}
                        type="button"
                        onClick={() => setLightboxIndex(idx)}
                        className={`group relative rounded-[4px] overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-left cursor-zoom-in ${
                          idx === 0 && gallery.length % 2 === 1 ? 'col-span-2 h-40' : 'h-28'
                        }`}
                      >
                        <img
                          src={photo.url}
                          alt={photo.caption}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div
                          className="absolute inset-x-0 bottom-0 px-2 py-1 text-[10px] text-[#FAF5E8] truncate"
                          style={{ background: 'linear-gradient(180deg, transparent, rgba(24,18,12,0.85))' }}
                        >
                          {photo.caption}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-3.5 rounded-[5px] telemetry-card space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">古今地名沿革</span>
                  <strong className="text-[var(--text-primary)] font-serif-cn">
                    {p.ancientName.split('（')[0]} → {p.modernName.split('（')[0]}
                  </strong>
                </div>
                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">经纬度考订</span>
                  <span className="font-mono-num font-semibold text-[var(--geo-mountain)]">
                    {lng.toFixed(4)}°E, {lat.toFixed(4)}°N
                  </span>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)]">坐标出处：</span>
                  <span className="text-[var(--text-primary)]">{p.coordSource}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-[5px] bg-[var(--geo-water-bg)] border border-[var(--geo-water)]/35 space-y-1.5">
                <div className="text-xs font-semibold text-[var(--geo-water)] flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  <span>今日交通与景区风貌对照</span>
                </div>
                <p className="text-[13px] text-[var(--text-primary)] leading-relaxed">
                  {p.modernComparison.scenicOrTransport}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 底部盖印打卡 + 前后站 */}
        <div className="px-4 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onToggleStamp(p.id)}
            className={`tactile-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-semibold cursor-pointer min-h-[38px] ${
              isStamped
                ? 'cinnabar-seal-filled'
                : 'border border-[var(--accent-cinnabar)] text-[var(--accent-cinnabar)] bg-[var(--bg-panel-solid)] hover:bg-[var(--accent-cinnabar-bg)]'
            }`}
          >
            {isStamped ? <Check className="w-3.5 h-3.5" /> : <span className="font-serif-cn">印</span>}
            <span>{isStamped ? '已落印收藏' : '盖印 · 收入行迹签'}</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={onPrev}
              className="tactile-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-panel-solid)] text-[var(--text-primary)] text-xs disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed min-h-[38px]"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>上一站</span>
            </button>
            <button
              type="button"
              disabled={!hasNext}
              onClick={onNext}
              className="tactile-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-panel-solid)] text-[var(--text-primary)] text-xs disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed min-h-[38px]"
            >
              <span>下一站</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      <Suspense fallback={null}>
        {lightboxIndex !== null && (
          <HdPhotoLightbox
            isOpen={lightboxIndex !== null}
            onClose={() => setLightboxIndex(null)}
            title={`${p.ancientName} → ${p.modernName}`}
            photos={gallery}
            initialIndex={lightboxIndex ?? 0}
          />
        )}
      </Suspense>
    </>
  );
}
