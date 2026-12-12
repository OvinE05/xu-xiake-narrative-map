import { useCallback, useEffect, useRef, useState } from 'react';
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
}

export function HdPhotoLightbox({
  isOpen,
  onClose,
  title,
  photos,
  initialIndex = 0,
}: HdPhotoLightboxProps) {
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  // Gesture refs (Track phase writes transform directly to DOM -> zero re-renders per pointermove)
  const panRef = useRef({ x: 0, y: 0 });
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
    if (!img) return;
    img.style.transition = instant ? 'none' : 'transform 220ms cubic-bezier(0.23, 1, 0.32, 1)';
    img.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${z})`;
  }, []);

  const setZoomClamped = useCallback(
    (nextZoom: number) => {
      const clamped = Math.max(1, Math.min(4.5, Number(nextZoom.toFixed(2))));
      setZoom(clamped);
      if (clamped === 1) {
        panRef.current = { x: 0, y: 0 };
        applyTransform(0, 0, 1, false);
      } else {
        applyTransform(panRef.current.x, panRef.current.y, clamped, false);
      }
    },
    [applyTransform]
  );

  const switchPhoto = useCallback(
    (nextIdx: number) => {
      if (photos.length === 0) return;
      const wrapped = ((nextIdx % photos.length) + photos.length) % photos.length;
      setIndex(wrapped);
      setZoom(1);
      setImgError(false);
      setImgLoaded(false);
      panRef.current = { x: 0, y: 0 };
      applyTransform(0, 0, 1, true);
    },
    [photos.length, applyTransform]
  );

  useEffect(() => {
    setIndex(initialIndex);
    setZoom(1);
    setImgError(false);
    setImgLoaded(false);
    panRef.current = { x: 0, y: 0 };
  }, [initialIndex, isOpen]);

  // Focus save/restore on open & close
  useEffect(() => {
    if (!isOpen) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    const raf = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });
    return () => {
      cancelAnimationFrame(raf);
      prevFocusRef.current?.focus?.();
    };
  }, [isOpen]);

  // Non-passive wheel zoom listener
  useEffect(() => {
    const el = stageRef.current;
    if (!isOpen || !el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.35 : -0.35;
      setZoom((prev) => {
        const clamped = Math.max(1, Math.min(4.5, Number((prev + delta).toFixed(2))));
        if (clamped === 1) {
          panRef.current = { x: 0, y: 0 };
          applyTransform(0, 0, 1, false);
        } else {
          applyTransform(panRef.current.x, panRef.current.y, clamped, false);
        }
        return clamped;
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [isOpen, applyTransform]);

  // Keyboard navigation (+ / - / 0 / Left / Right / Esc)
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        switchPhoto(index - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        switchPhoto(index + 1);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoomClamped(zoom + 0.75);
      } else if (e.key === '-') {
        e.preventDefault();
        setZoomClamped(zoom - 0.5);
      } else if (e.key === '0') {
        e.preventDefault();
        setZoomClamped(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, index, zoom, onClose, switchPhoto, setZoomClamped]);

  if (!isOpen || photos.length === 0) return null;

  const safeIdx = Math.min(index, photos.length - 1);
  const current = photos[safeIdx];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`高清实景放大预览：${title}`}
      className="fixed inset-0 z-50 bg-[#1C1610]/96 flex flex-col justify-between select-none overscroll-contain modal-enter"
    >
      {/* 顶部控制栏：标题 + 缩放倍率按钮 + 关闭 */}
      <header className="px-4 sm:px-6 py-3 flex items-center justify-between gap-3 border-b border-[#D5CCB9]/25 bg-[#221A13] text-[#FAF5E8]">
        <div className="min-w-0">
          <div className="font-serif-cn text-sm sm:text-base font-bold truncate">{title}</div>
          <div className="text-[11px] text-[#D5CCB9] truncate">
            {current.caption} · 第 {safeIdx + 1} / {photos.length} 张（滚轮或点击放大 · 左右滑动切图 · 按 +/-/0 快捷缩放）
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setZoomClamped(zoom - 0.5)}
            disabled={zoom <= 1}
            aria-label="缩小"
            className="tactile-press p-2 rounded-[3px] border border-[#D5CCB9]/30 hover:bg-white/10 disabled:opacity-40 cursor-pointer min-w-[38px] min-h-[38px] flex items-center justify-center"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="font-mono-num text-xs w-12 text-center">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoomClamped(zoom + 0.75)}
            disabled={zoom >= 4.5}
            aria-label="放大"
            className="tactile-press p-2 rounded-[3px] border border-[#D5CCB9]/30 hover:bg-white/10 disabled:opacity-40 cursor-pointer min-w-[38px] min-h-[38px] flex items-center justify-center"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoomClamped(1)}
            aria-label="重置缩放"
            title="重置为 100%"
            className="tactile-press p-2 rounded-[3px] border border-[#D5CCB9]/30 hover:bg-white/10 cursor-pointer min-w-[38px] min-h-[38px] flex items-center justify-center"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="关闭高清预览"
            className="tactile-press ml-1.5 px-3 py-1.5 rounded-[3px] bg-[#B83B2A] hover:bg-[#9E2F20] text-[#F6F2E9] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer min-h-[38px]"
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
          if (zoom <= 1 && photos.length <= 1) return;
          e.currentTarget.setPointerCapture(e.pointerId);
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
          const s = dragSessionRef.current;
          if (!s?.active || s.pointerId !== e.pointerId) return;
          const dx = e.clientX - s.startX;
          const dy = e.clientY - s.startY;
          if (s.mode === 'pan') {
            const nx = s.startPanX + dx;
            const ny = s.startPanY + dy;
            panRef.current = { x: nx, y: ny };
            applyTransform(nx, ny, zoom, true);
          } else {
            // 1x horizontal swipe tracking (1:1 finger tracking, slight resistance)
            applyTransform(dx * 0.88, 0, 1, true);
          }
        }}
        onPointerUp={(e) => {
          const s = dragSessionRef.current;
          if (!s?.active || s.pointerId !== e.pointerId) return;
          dragSessionRef.current = null;
          setDragging(false);
          if (s.mode === 'swipe') {
            const dx = e.clientX - s.startX;
            const dt = Math.max(16, performance.now() - s.startTime);
            const velocity = Math.abs(dx) / dt;
            if (Math.abs(dx) > 64 || velocity > 0.38) {
              switchPhoto(dx < 0 ? safeIdx + 1 : safeIdx - 1);
            } else {
              applyTransform(0, 0, 1, false);
            }
          }
        }}
        onPointerCancel={() => {
          dragSessionRef.current = null;
          setDragging(false);
          if (zoom <= 1) applyTransform(0, 0, 1, false);
        }}
        className={`relative flex-1 flex items-center justify-center overflow-hidden touch-none ${
          zoom > 1 ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
        }`}
      >
        {!imgLoaded && !imgError && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-72 h-44 rounded-[4px] bg-[#ECE5D5]/15 border border-[#D5CCB9]/25 animate-pulse flex items-center justify-center text-xs text-[#D5CCB9]">
              正在展卷高清实景大图…
            </div>
          </div>
        )}

        {imgError ? (
          <div className="flex flex-col items-center gap-2 px-6 py-8 rounded-[4px] bg-[#1E2421] border border-[#D5CCB9]/30 text-[#D5CCB9] text-xs">
            <ImageOff className="w-6 h-6 text-[#B83B2A]" />
            <span>此幅实景图片暂未能载入，请切换其它角度或稍后重试。</span>
          </div>
        ) : (
          <img
            ref={imgRef}
            src={current.url}
            alt={current.caption}
            draggable={false}
            decoding="async"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
            style={{
              transform: `translate3d(${panRef.current.x}px, ${panRef.current.y}px, 0) scale(${zoom})`,
              transition: dragging ? 'none' : 'transform 220ms cubic-bezier(0.23, 1, 0.32, 1)',
              opacity: imgLoaded ? 1 : 0,
            }}
            className="max-w-[92vw] max-h-[72vh] object-contain shadow-2xl will-change-transform"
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
              aria-label="上一张实景图"
              className="tactile-press absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#1E2421]/80 hover:bg-[#B83B2A] text-[#F6F2E9] border border-[#D5CCB9]/40 flex items-center justify-center cursor-pointer shadow-lg"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                switchPhoto(safeIdx + 1);
              }}
              aria-label="下一张实景图"
              className="tactile-press absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#1E2421]/80 hover:bg-[#B83B2A] text-[#F6F2E9] border border-[#D5CCB9]/40 flex items-center justify-center cursor-pointer shadow-lg"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* 底部缩略图切换带 + 版权出处 */}
      <footer className="px-4 sm:px-6 py-3 border-t border-[#D5CCB9]/20 bg-[#1E2421]/92 text-[#F6F2E9] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto max-w-full py-1 px-1">
          {photos.map((ph, idx) => (
            <button
              key={ph.url}
              type="button"
              onClick={() => switchPhoto(idx)}
              aria-label={`查看第 ${idx + 1} 张：${ph.caption}`}
              aria-current={idx === safeIdx ? 'true' : undefined}
              className={`relative w-16 h-11 rounded-[2px] overflow-hidden border-2 transition-[transform,opacity,border-color] duration-150 shrink-0 cursor-pointer ${
                idx === safeIdx ? 'border-[#B83B2A] scale-105 opacity-100' : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <img src={ph.url} alt={ph.caption} loading="lazy" decoding="async" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>

        <div className="text-[11px] text-[#D5CCB9] text-center sm:text-right">
          {current.license}
        </div>
      </footer>
    </div>
  );
}
