import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Passage } from '../../state/journey';
import { X } from 'lucide-react';
import { ResponsiveImage } from '../common/ResponsiveImage';
import type { AnchorExtraExcerpt, AnchorFeature, JourneyInterlude } from '../../types/xiake';
import { PHASE_META, resolveAnchorEvent, resolveAnchorSprite, SYMBOL_CATALOG } from '../../map/symbolMapping';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import type { GalleryPhoto } from '../social/HdPhotoLightbox';

interface AnchorInspectorDrawerProps {
  onStory?:()=>void;
  anchor: AnchorFeature | null;
  extraExcerpt?: AnchorExtraExcerpt | null;
  matchedInterlude?: JourneyInterlude | null;
  isOpen: boolean;
  onClose: () => void;
  passage: Passage | null;
  onSkipPassage: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReplayInterlude: (interlude: JourneyInterlude) => void;
  onReadingChange: (open: boolean) => void;
  onOpenGallery: (index: number) => void;
  returnFocus?: HTMLElement;
  hasPrev: boolean;
  hasNext: boolean;
  stampedIds: string[];
  onToggleStamp: (id: string) => void;
}

const PRECISION_LABEL = {
  exact_poi: '地标定位',
  county_center: '县城参考点',
  approximate_area: '大致范围',
};

const COMPANION_LABEL = {
  alone: '独行',
  jingwen: '静闻同行',
  gupu: '顾仆随行',
  both: '静闻与顾仆同行',
  local_guide: '有人引路',
};

export function AnchorInspectorDrawer({
  onStory,
  anchor,
  extraExcerpt,
  matchedInterlude,
  isOpen,
  onClose,
  passage, onSkipPassage,
  onPrev,
  onNext,
  onReplayInterlude,
  onReadingChange,
  onOpenGallery,
  returnFocus,
  hasPrev,
  hasNext,
  stampedIds,
  onToggleStamp,
}: AnchorInspectorDrawerProps) {
  const [activeTab, setActiveTab] = useState<'diary' | 'science' | 'modern'>('diary');
  const [showVernacular, setShowVernacular] = useState(true);
  const [heroPhotoIdx, setHeroPhotoIdx] = useState(0);

  const drawerRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const closeTimer = useRef<number | null>(null);
  const sheetDragRef = useRef<{ pointerId: number; startY: number; startTime: number } | null>(null);
  useDialogFocus(closeBtnRef, isOpen && !!anchor, returnFocus);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const drawer = drawerRef.current;
    setHeroPhotoIdx(0);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    return () => {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
      closingRef.current = false;
      sheetDragRef.current = null;
      if (drawer) {
        drawer.style.transition = '';
        drawer.style.transform = '';
      }
    };
  }, [anchor?.properties.id, isOpen]);

  useLayoutEffect(() => () => onReadingChange(false), [anchor, activeTab, onReadingChange]);

  const finishSwipe = () => {
    if (!closingRef.current) return;
    closingRef.current = false;
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
    onClose();
  };

  const resetDrag = (pointerId: number) => {
    if (sheetDragRef.current?.pointerId !== pointerId) return;
    sheetDragRef.current = null;
    if (drawerRef.current) {
      drawerRef.current.style.transition = 'transform 220ms ease-out';
      drawerRef.current.style.transform = '';
    }
  };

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
  const event = resolveAnchorEvent(p);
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
        data-occupied="drawer"
        role="dialog"
        onTransitionEnd={(event) => {
          if (event.target === event.currentTarget && event.propertyName === 'transform') finishSwipe();
        }}
        aria-label={`古迹详录：${p.ancientName}`}
        className="atlas-drawer fixed z-40 paper-panel-solid reading-leaf drawer-enter-right flex flex-col overflow-hidden"
      >
        {/* 移动端 1:1 跟手下滑关闭把手 */}
        <div
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0 || window.innerWidth >= 768 || closingRef.current || sheetDragRef.current) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            sheetDragRef.current = {
              pointerId: e.pointerId,
              startY: e.clientY,
              startTime: performance.now(),
            };
            if (drawerRef.current) drawerRef.current.style.transition = 'none';
          }}
          onPointerMove={(e) => {
            const s = sheetDragRef.current;
            if (!e.isPrimary || !s || s.pointerId !== e.pointerId || !drawerRef.current || closingRef.current) return;
            const dy = Math.max(-18, e.clientY - s.startY);
            const damped = dy < 0 ? dy * 0.25 : dy;
            drawerRef.current.style.transform = `translate3d(0, ${damped}px, 0)`;
          }}
          onPointerUp={(e) => {
            const s = sheetDragRef.current;
            if (!e.isPrimary || !s || s.pointerId !== e.pointerId || !drawerRef.current || closingRef.current) return;
            sheetDragRef.current = null;
            const dy = e.clientY - s.startY;
            const dt = Math.max(16, performance.now() - s.startTime);
            const velocity = dy / dt;
            drawerRef.current.style.transition = 'transform 260ms cubic-bezier(0.32, 0.72, 0, 1)';
            if (dy > 85 || (dy > 24 && velocity > 0.45)) {
              closingRef.current = true;
              drawerRef.current.style.transform = 'translate3d(0, 105%, 0)';
              closeTimer.current = window.setTimeout(finishSwipe, 320);
            } else {
              drawerRef.current.style.transform = '';
            }
          }}
          onPointerCancel={(event) => { if (event.isPrimary) resetDrag(event.pointerId); }}
          onLostPointerCapture={(event) => { if (event.isPrimary) resetDrag(event.pointerId); }}
          className="mobile-only py-2 flex items-center justify-center bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] touch-none cursor-grab active:cursor-grabbing shrink-0"
          aria-hidden="true"
        >
          <span className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
        </div>

        <div className="drawer-heading">
          <span>{p.year} · {p.ancientName.split('（')[0]}</span>
          <button type="button" ref={closeBtnRef} data-dialog-focus onClick={onClose} aria-label="关闭详录" className="folio-close">
            <X size={19} />
          </button>
        </div>
        <div ref={scrollRef} className="relative min-h-0 flex-1 overflow-y-auto scroll-parchment">
          <div className="relative">
            {activeHeroPhoto && (
              <>
                <ResponsiveImage src={activeHeroPhoto.url} alt={activeHeroPhoto.caption} className="h-32 w-full md:h-44" />
                <button type="button" onClick={() => onOpenGallery(heroPhotoIdx)}
                  aria-label={`查看图像：${activeHeroPhoto.caption}`} className="absolute inset-0 cursor-zoom-in" />
                {gallery.length > 1 && (
                  <div className="absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-black/60 to-transparent pt-2">
                    {gallery.map((photo, index) => (
                      <button key={photo.url} type="button" onClick={() => setHeroPhotoIdx(index)}
                        aria-label={`第 ${index + 1} 张图像`} aria-pressed={index === heroPhotoIdx}
                        className="grid size-11 place-items-center">
                        <span className={`size-2 rounded-full border border-white ${index === heroPhotoIdx ? 'bg-white' : 'bg-black/50'}`} />
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

          </div>

          <header className="px-5 pt-4 pb-3 md:px-6">
            <p className="text-[var(--text-secondary)]">{p.year} · {phaseMeta.shortLabel}{event && ' · ' + event.label}</p>
            <h2 className="font-serif-cn text-2xl font-bold">{p.ancientName}</h2>
            <p className="mt-1 text-[var(--text-secondary)]">{p.modernName}{p.ganzhiDate ? ` · ${p.ganzhiDate}` : ''}</p>
            {onStory && <button type="button" className="folio-link" onClick={onStory}>从这里展开行旅长卷 →</button>}
          </header>
          <nav aria-label="详录栏目" className="sticky top-0 z-10 flex border-y border-[var(--border-subtle)] bg-[var(--bg-panel-solid)] px-4 md:px-5">
            {([['diary', '行纪'], ['science', '地貌'], ['modern', '古今']] as const).map(([tab, label]) => (
              <button key={tab} type="button" aria-pressed={activeTab === tab} onClick={e => {
                  const viewport = scrollRef.current;
                  const bar = e.currentTarget.parentElement;
                  if (viewport && bar) viewport.scrollTop = Math.min(viewport.scrollTop, bar.offsetTop);
                  setActiveTab(tab);
                }} className="folio-tab px-4">
                {label}
              </button>
            ))}
          </nav>

          <div className="space-y-5 px-5 py-5 md:px-6">
            {activeTab === 'diary' && (
              <>
                {!!p.highlights?.length && (
                  <ul className="flex flex-wrap gap-2 text-[var(--text-secondary)]">
                    {p.highlights.map((word) => <li key={word} className="border border-[var(--border-subtle)] px-2">{word}</li>)}
                  </ul>
                )}
                {matchedInterlude && (
                  <button type="button" className="folio-button whitespace-normal text-left"
                    onClick={() => onReplayInterlude(matchedInterlude)}>途次见闻 · {matchedInterlude.title}</button>
                )}
                <section>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <h3 className="folio-heading">霞客所记</h3>
                    {p.companion && <p className="text-[var(--text-secondary)]">{COMPANION_LABEL[p.companion]}</p>}
                  </div>
                  <p className="folio-copy mt-2">{p.xiakeDetailedNarrative || p.xiakeObservation}</p>
                </section>
                <section className="folio-rule pt-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3">
                    <h3 className="folio-heading">{p.essayTitle}</h3>
                    {p.modernTranslation && (
                      <button type="button" aria-expanded={showVernacular} className="folio-button"
                        onClick={() => setShowVernacular((visible) => !visible)}>{showVernacular ? '隐藏译文' : '译文'}</button>
                    )}
                  </div>
                  <blockquote className="folio-quote">「{p.originalQuote}」</blockquote>
                  {showVernacular && p.modernTranslation && <p className="folio-copy mt-3 text-[var(--text-secondary)]">{p.modernTranslation}</p>}
                </section>
                {extraExcerpt && (
                  <details key={p.id} onToggle={(event) => onReadingChange(event.currentTarget.open)} className="folio-rule pt-2">
                    <summary className="folio-button w-fit">原文扩读</summary>
                    <p className="my-2 font-serif-cn text-[var(--text-secondary)]">《{extraExcerpt.book}》 · {extraExcerpt.dateNote}</p>
                    <blockquote className="folio-quote">「{extraExcerpt.text}」</blockquote>
                  </details>
                )}
              </>
            )}

            {activeTab === 'science' && (
              <>
                {([
                  ['地貌概况', p.scenicOverview],
                  ['霞客观察', p.xiakeObservation],
                  ['现代地学', p.modernGeoScience],
                ] as const).map(([label, value]) => value && (
                  <section key={label}>
                    <h3 className="folio-heading">{label}</h3>
                    <p className="folio-copy mt-1">{value}</p>
                  </section>
                ))}
                <dl className="folio-rule grid grid-cols-2">
                  <div className="py-2">
                    <dt className="text-[var(--text-secondary)]">参考海拔</dt>
                    <dd>{p.elevationMeters == null ? '—' : `${p.elevationMeters} m`}</dd>
                  </div>
                  <div className="border-l border-[var(--border-subtle)] px-3 py-2">
                    <dt className="text-[var(--text-secondary)]">图例归类</dt>
                    <dd>{spriteMeta?.label} · {spriteMeta?.category}</dd>
                  </div>
                </dl>
              </>
            )}

            {activeTab === 'modern' && (
              <>
                {gallery.length > 0 && (
                  <section>
                    <h3 className="folio-heading mb-2">图像资料</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {gallery.map((photo, index) => (
                        <button key={photo.url} type="button" onClick={() => onOpenGallery(index)}
                          className="cursor-zoom-in text-left leading-relaxed">
                          <ResponsiveImage src={photo.url} alt="" variant="thumb" className="mb-1 aspect-[4/3] w-full" />
                          {photo.caption}
                        </button>
                      ))}
                    </div>
                  </section>
                )}
                <section className="folio-rule pt-3">
                  <h3 className="folio-heading">古今地名</h3>
                  <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3">
                    <dt className="text-[var(--text-secondary)]">古名</dt><dd className="font-serif-cn">{p.ancientName}</dd>
                    <dt className="text-[var(--text-secondary)]">今名</dt><dd>{p.modernName}</dd>
                  </dl>
                </section>
                <section>
                  <h3 className="folio-heading">今日风貌</h3>
                  <p className="folio-copy mt-1">{p.modernComparison.scenicOrTransport}</p>
                </section>
                <section className="folio-rule pt-3">
                  <h3 className="folio-heading">坐标考订</h3>
                  <div className="mt-1 flex flex-wrap gap-x-3">
                    {p.precision !== 'approximate_area' && <span className="font-mono-num">
                      {lng.toFixed(p.precision === 'exact_poi' ? 4 : 2)}°E, {lat.toFixed(p.precision === 'exact_poi' ? 4 : 2)}°N
                    </span>}
                    <span className="text-[var(--text-muted)]">{precisionMeta}</span>
                  </div>
                  <p className="folio-copy mt-1 text-[var(--text-secondary)]">{p.coordSource}</p>
                </section>
              </>
            )}
          </div>
        </div>
        <footer className="folio-rule flex shrink-0 flex-wrap items-center justify-between gap-1 px-3 py-2">
          {passage && <span key={passage.id} aria-hidden="true" className="reading-progress"
            style={{ animationDuration: passage.duration + 'ms' }} />}
          <button type="button" aria-pressed={isStamped} onClick={() => onToggleStamp(p.id)}
            className="folio-button font-serif-cn stamp-toggle">{isStamped ? '已盖印' : '盖印'}</button>
          <div className="flex items-center gap-2">
            <button type="button" disabled={!hasPrev || !!passage} onClick={onPrev} className="folio-button">上一站</button>
            <button type="button" disabled={!hasNext && !passage} onClick={passage ? onSkipPassage : onNext} className="folio-primary">{passage ? '跳过' : '下一站'}</button>
          </div>
        </footer>
      </aside>
    </>
  );
}
