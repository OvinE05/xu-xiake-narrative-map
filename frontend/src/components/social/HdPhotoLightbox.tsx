import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { ResponsiveImage } from '../common/ResponsiveImage';
import { ChevronLeft, ChevronRight, ImageOff, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

export interface GalleryPhoto {
  url: string;
  caption: string;
  license: string;
}

interface HdPhotoLightboxProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  photos: GalleryPhoto[];
  initialIndex?: number;
  returnFocus?: HTMLElement;
}

export function HdPhotoLightbox({
  isOpen,
  onClose,
  title,
  photos,
  initialIndex = 0,
  returnFocus,
}: HdPhotoLightboxProps) {
  const clampedInitial = Math.max(0, Math.min(initialIndex, photos.length - 1));
  const [index, setIndex] = useState(clampedInitial);
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  useDialogFocus(closeBtnRef, isOpen, returnFocus);

  // Gesture refs (Track phase writes transform directly to DOM -> zero re-renders per pointermove)
  const panRef = useRef({ x: 0, y: 0 });
  const scaleRef = useRef(1);
  const touchPoints = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; initialScale: number } | null>(null);
  const dragSessionRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    startTime: number;
    mode: 'pan' | 'swipe';
  } | null>(null);

  const applyTransform = useCallback((x: number, y: number, z: number, instant = false) => {
    const img = imgRef.current;
    const stage = stageRef.current;
    if (!img || !stage) return;
    const maxX = Math.max(0, (img.clientWidth * z - stage.clientWidth) / 2);
    const maxY = Math.max(0, (img.clientHeight * z - stage.clientHeight) / 2);
    x = Math.max(-maxX, Math.min(x, maxX));
    y = Math.max(-maxY, Math.min(y, maxY));
    panRef.current = { x, y };
    img.style.transition = instant ? 'none' : 'transform 220ms cubic-bezier(0.23, 1, 0.32, 1)';
    img.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${z})`;
  }, []);

  const setZoomClamped = useCallback(
    (nextZoom: number, instant = false) => {
      const clamped = Math.max(1, Math.min(4.5, Number(nextZoom.toFixed(2))));
      scaleRef.current = clamped;
      setZoom(clamped);
      applyTransform(panRef.current.x, panRef.current.y, clamped, instant);
    },
    [applyTransform]
  );

  const switchPhoto = useCallback(
    (nextIdx: number) => {
      if (photos.length === 0) return;
      touchPoints.current.clear();
      dragSessionRef.current = null;
      pinch.current = null;
      setDragging(false);
      const wrapped = ((nextIdx % photos.length) + photos.length) % photos.length;
      if (wrapped === index) {
        setZoomClamped(1);
        return;
      }
      setIndex(wrapped);
      scaleRef.current = 1;
      setZoom(1);
      setImgError(false);
      setImgLoaded(false);
      panRef.current = { x: 0, y: 0 };
      applyTransform(0, 0, 1, true);
    },
    [photos.length, index, applyTransform, setZoomClamped]
  );

  useLayoutEffect(() => {
    if (isOpen) switchPhoto(clampedInitial);
  }, [clampedInitial, isOpen]);

  useLayoutEffect(() => {
    const image = imgRef.current;
    if (isOpen && image?.complete && image.naturalWidth > 0) {
      setImgError(false);
      setImgLoaded(true);
    }
  }, [isOpen, index, photos[index]?.url]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const image = imgRef.current;
    if (!stage || !image) return;
    const observer = new ResizeObserver(() => {
      const pan = panRef.current;
      applyTransform(pan.x, pan.y, scaleRef.current, true);
    });
    observer.observe(stage);
    observer.observe(image);
    return () => observer.disconnect();
  }, [applyTransform, index, isOpen]);

  useEffect(() => {
    const el = stageRef.current;
    if (!isOpen || !el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.35 : -0.35;
      setZoomClamped(scaleRef.current + delta);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [isOpen, setZoomClamped]);

  // Keyboard navigation (+ / - / 0 / Left / Right)
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowLeft') switchPhoto(index - 1);
      else if (e.key === 'ArrowRight') switchPhoto(index + 1);
      else if (e.key === '+' || e.key === '=') setZoomClamped(zoom + 0.75);
      else if (e.key === '-') setZoomClamped(zoom - 0.5);
      else if (e.key === '0') setZoomClamped(1);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, index, zoom, switchPhoto, setZoomClamped]);

  if (!isOpen || photos.length === 0) return null;

  const safeIdx = Math.min(index, photos.length - 1);
  const current = photos[safeIdx];
  const touchDistance = () => {
    const [a, b] = touchPoints.current.values();
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`图册预览 · ${title}`}
      className="fixed inset-0 z-[70] bg-[var(--text-primary)] [--focus-ring:var(--text-inverse)] flex flex-col justify-between select-none overscroll-contain modal-enter [&_button]:min-h-11 [&_button]:min-w-11"
    >
      {/* 顶部控制栏：标题 + 缩放倍率按钮 + 关闭 */}
      <header className="px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-[#D5CCB9]/25 bg-[var(--text-primary)] text-[#FAF5E8]">
        <div className="min-w-0">
          <div className="font-serif-cn text-sm sm:text-base font-bold truncate">{title}</div>
          <div className="line-clamp-2 text-sm text-[#D5CCB9]" aria-live="polite">
            {current.caption} · {safeIdx + 1} / {photos.length}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setZoomClamped(zoom - 0.5)}
            disabled={zoom <= 1}
            aria-label="缩小"
            className="tactile-press p-2 hover:bg-white/10 disabled:opacity-40 cursor-pointer min-w-[38px] min-h-[38px] flex items-center justify-center"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs w-12 text-center">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoomClamped(zoom + 0.75)}
            disabled={zoom >= 4.5}
            aria-label="放大"
            className="tactile-press p-2 hover:bg-white/10 disabled:opacity-40 cursor-pointer min-w-[38px] min-h-[38px] flex items-center justify-center"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoomClamped(1)}
            aria-label="重置缩放"
            title="重置为 100%"
            className="tactile-press p-2 hover:bg-white/10 cursor-pointer min-w-[38px] min-h-[38px] flex items-center justify-center"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            ref={closeBtnRef} data-dialog-focus
            type="button"
            onClick={onClose}
            aria-label="关闭高清预览"
            className="tactile-press ml-1.5 px-3 py-1.5 rounded-[3px] bg-[var(--accent-cinnabar)] hover:bg-[var(--accent-cinnabar-hover)] text-[#F6F2E9] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer min-h-[38px]"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">关闭</span>
          </button>
        </div>
      </header>

      {/* 中央高清画布区（Track 阶段直写 transform 零重渲染；Release 阶段物理切换或归位） */}
      <div
        ref={stageRef}
        onDoubleClick={() => setZoomClamped(zoom > 1.2 ? 1 : 2.2)}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          if (e.button !== 0 || touchPoints.current.size >= 2 || !imgLoaded) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          touchPoints.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (touchPoints.current.size === 2) {
            pinch.current = { distance: touchDistance(), initialScale: scaleRef.current };
            dragSessionRef.current = null;
            setDragging(true);
            return;
          }
          if (zoom <= 1 && photos.length <= 1) return;
          setDragging(true);
          dragSessionRef.current = {
            active: true,
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            startPanX: panRef.current.x,
            startPanY: panRef.current.y,
            startTime: performance.now(),
            mode: zoom > 1 ? 'pan' : 'swipe',
          };
        }}
        onPointerMove={(e) => {
          if (!touchPoints.current.has(e.pointerId)) return;
          touchPoints.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pinch.current) {
            setZoomClamped(pinch.current.initialScale * touchDistance() / pinch.current.distance, true);
            return;
          }
          const s = dragSessionRef.current;
          if (!s?.active || s.pointerId !== e.pointerId) return;
          const dx = e.clientX - s.startX;
          const dy = e.clientY - s.startY;
          if (s.mode === 'pan') {
            const nx = s.startPanX + dx;
            const ny = s.startPanY + dy;
            applyTransform(nx, ny, zoom, true);
          } else {
            if (imgRef.current) imgRef.current.style.transform = `translateX(${Math.max(-100, Math.min(100, dx * .7))}px)`;
          }
        }}
        onPointerUp={(e) => {
          touchPoints.current.delete(e.pointerId);
          if (pinch.current) {
            pinch.current = null;
            setDragging(false);
            return;
          }
          const s = dragSessionRef.current;
          if (!s?.active || s.pointerId !== e.pointerId) return;
          dragSessionRef.current = null;
          setDragging(false);
          if (s.mode === 'swipe') {
            const dx = e.clientX - s.startX;
            const dt = Math.max(16, performance.now() - s.startTime);
            const velocity = Math.abs(dx) / dt;
            if (Math.abs(dx) > 64 || (Math.abs(dx) > 18 && velocity > 0.38)) {
              switchPhoto(dx < 0 ? safeIdx + 1 : safeIdx - 1);
            } else {
              applyTransform(0, 0, 1, false);
            }
          }
        }}
        onPointerCancel={() => {
          touchPoints.current.clear();
          pinch.current = null;
          dragSessionRef.current = null;
          setDragging(false);
          if (zoom <= 1) applyTransform(0, 0, 1, false);
        }}
        className={`relative min-h-0 flex-1 flex items-center justify-center overflow-hidden touch-none ${
          zoom > 1 ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
        }`}
      >
        {!imgLoaded && !imgError && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-72 h-44 flex items-center justify-center text-xs text-[#D5CCB9]">
              载入中…
            </div>
          </div>
        )}

        {imgError ? (
          <div className="flex flex-col items-center gap-2 px-6 py-8 text-[#D5CCB9] text-xs">
            <ImageOff className="w-6 h-6 text-[#D5CCB9]" />
            <span>照片载入失败</span>
          </div>
        ) : (
          <img
            key={safeIdx}
            ref={imgRef}
            src={current.url}
            alt={current.caption}
            draggable={false}
            decoding="async"
            onLoad={() => setImgLoaded(true)}
            onError={() => { setImgLoaded(false); setImgError(true); }}
            style={{
              transform: `translate3d(${panRef.current.x}px, ${panRef.current.y}px, 0) scale(${zoom})`,
              transition: dragging ? 'none' : 'transform 220ms cubic-bezier(0.23, 1, 0.32, 1)',
              opacity: imgLoaded ? 1 : 0,
            }}
            className="max-w-[92vw] max-h-full object-contain shadow-2xl will-change-transform"
          />
        )}

        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                switchPhoto(safeIdx - 1);
              }}
              aria-label="上一张图像"
              className="tactile-press absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[var(--text-primary)]/80 hover:bg-[var(--accent-cinnabar)] text-[#F6F2E9] border border-[#D5CCB9]/40 flex items-center justify-center cursor-pointer shadow-lg"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                switchPhoto(safeIdx + 1);
              }}
              aria-label="下一张图像"
              className="tactile-press absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[var(--text-primary)]/80 hover:bg-[var(--accent-cinnabar)] text-[#F6F2E9] border border-[#D5CCB9]/40 flex items-center justify-center cursor-pointer shadow-lg"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* 底部缩略图切换带 + 版权出处 */}
      <footer className="px-3 sm:px-6 py-2 border-t border-[#D5CCB9]/20 bg-[var(--text-primary)]/92 text-[#F6F2E9] flex flex-col sm:flex-row items-center justify-between gap-1">
        <div className="flex items-center gap-1 overflow-x-auto max-w-full py-1 px-1 [@media(max-height:440px)]:hidden">
          {photos.map((ph, idx) => (
            <button
              key={ph.url}
              type="button"
              onClick={() => switchPhoto(idx)}
              aria-label={`查看第 ${idx + 1} 张：${ph.caption}`}
              aria-current={idx === safeIdx ? 'true' : undefined}
              className={`relative w-16 h-11 rounded-[2px] overflow-hidden border-2 transition-[transform,opacity,border-color] duration-150 shrink-0 cursor-pointer ${
                idx === safeIdx ? 'border-[var(--text-inverse)] opacity-100' : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <ResponsiveImage src={ph.url} alt={ph.caption} variant="thumb" className="size-full" />
            </button>
          ))}
        </div>

        <div className="text-[12px] text-[#D5CCB9] text-center sm:text-right break-all">
          {current.license}
        </div>
      </footer>
    </div>
  );
}
