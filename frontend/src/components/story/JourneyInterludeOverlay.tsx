import { useEffect, useRef, useState } from 'react';
import { BookOpen, FastForward, Pause, Play, Sparkles, X } from 'lucide-react';
import type { AnchorFeature, JourneyInterlude } from '../../types/xiake';
import { JourneySceneStage } from './JourneySceneStage';

interface JourneyInterludeOverlayProps {
  interlude: JourneyInterlude;
  fromAnchor: AnchorFeature | null;
  toAnchor: AnchorFeature;
  onClose: () => void;
}

const AUTO_CLOSE_MS = 4600;

export function JourneyInterludeOverlay({
  interlude,
  fromAnchor,
  toAnchor,
  onClose,
}: JourneyInterludeOverlayProps) {
  const [paused, setPaused] = useState(false);
  const [walkerProgress, setWalkerProgress] = useState(6);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setWalkerProgress(92));
    return () => cancelAnimationFrame(raf);
  }, [interlude.id]);

  useEffect(() => {
    if (paused) {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      return;
    }
    closeTimerRef.current = window.setTimeout(onClose, AUTO_CLOSE_MS);
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, [paused, onClose, interlude.id]);

  const fromLabel = fromAnchor
    ? fromAnchor.properties.ancientName.split('（')[0]
    : '江阴故里';
  const toLabel = toAnchor.properties.ancientName.split('（')[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`旅途过场动画：${interlude.title}`}
      className="fixed inset-0 z-50 bg-[#1C1610]/68 flex items-center justify-center p-3 sm:p-5 overscroll-contain"
    >
      <div className="paper-panel-solid woodblock-frame modal-enter w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* 顶栏：Q版徐霞客行进里程缓冲轨 */}
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="cinnabar-seal-filled px-2 py-0.5 text-[11px] font-bold shrink-0">
                途次见闻
              </span>
              <span className="font-serif-cn text-sm sm:text-base font-bold text-[var(--text-primary)] truncate">
                {interlude.title}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="tactile-press inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-panel-solid)] text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                <span>{paused ? '继续前行' : '驻足细读'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="跳过过场直达目的地"
                className="tactile-press inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-[var(--accent-cinnabar)] hover:bg-[var(--accent-cinnabar-hover)] text-[#FAF5E8] text-[11px] font-semibold cursor-pointer"
              >
                <FastForward className="w-3 h-3" />
                <span>直达此站</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭过场动画"
                className="tactile-press p-1 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-panel-solid)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Q版小霞客行迹进度条 */}
          <div className="flex items-center gap-3 text-xs pt-1">
            <span className="font-serif-cn font-semibold text-[var(--text-secondary)] shrink-0 max-w-[110px] truncate">
              {fromLabel}
            </span>
            <div className="relative flex-1 h-7 flex items-center">
              <div className="w-full h-1.5 rounded-full bg-[var(--paper-surface)] border border-[var(--border-subtle)] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent-cinnabar)]/75"
                  style={{
                    width: paused ? '60%' : `${walkerProgress}%`,
                    transition: paused ? 'none' : `width ${AUTO_CLOSE_MS - 300}ms linear`,
                  }}
                />
              </div>
              <div
                className="absolute top-0 -translate-x-1/2 pointer-events-none"
                style={{
                  left: paused ? '58%' : `${walkerProgress}%`,
                  transition: paused ? 'none' : `left ${AUTO_CLOSE_MS - 300}ms linear`,
                }}
              >
                <img
                  src="/assets/xu_xiake_q.png"
                  alt=""
                  className={`w-7 h-7 object-contain drop-shadow-xs ${
                    paused ? '' : 'xiake-q-hop'
                  }`}
                />
              </div>
            </div>
            <span className="font-serif-cn font-bold text-[var(--accent-cinnabar)] shrink-0 max-w-[115px] truncate">
              {toLabel}
            </span>
          </div>
        </div>

        {/* 主画卷舞台 + 史料考注 */}
        <div className="p-4 sm:p-5 overflow-y-auto scroll-parchment space-y-3.5">
          <div className="relative">
            <JourneySceneStage
              sceneType={interlude.sceneType}
              weatherEffect={interlude.weatherEffect}
              paused={paused}
            />
            <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-[4px] bg-[#FAF5E8]/92 border border-[var(--border-strong)] text-[11px] font-medium text-[var(--text-primary)] shadow-xs">
              {interlude.dateLabel} · <strong className="text-[var(--accent-cinnabar)]">{interlude.weatherOrEventTag}</strong>
            </div>
            <div className="hidden sm:flex absolute bottom-2.5 right-2.5 px-2 py-2 rounded-[3px] bg-[var(--accent-cinnabar)] text-[#FAF5E8] font-serif-cn text-[11px] font-bold writing-vertical-rl shadow-md">
              {interlude.weatherOrEventTag.split(' · ')[0]}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
            <blockquote className="md:col-span-6 p-3 rounded-[4px] bg-[var(--bg-quote)] border border-[var(--border-subtle)] border-l-3 border-l-[var(--accent-cinnabar)] flex flex-col justify-between gap-2">
              <p className="font-serif-cn text-[13.5px] leading-[1.78] text-[var(--text-primary)]">
                「{interlude.quote}」
              </p>
              <footer className="text-[11px] text-[var(--text-secondary)] flex items-center justify-between">
                <span className="inline-flex items-center gap-1 font-medium text-[var(--geo-mountain)]">
                  <BookOpen className="w-3 h-3" />
                  《{interlude.sourceBook}》原典
                </span>
                <span>{interlude.locationSpan}</span>
              </footer>
            </blockquote>

            <div className="md:col-span-6 p-3 rounded-[4px] telemetry-card flex flex-col justify-between gap-2">
              <p className="text-xs sm:text-[13px] text-[var(--text-primary)] leading-[1.72]">
                {interlude.vernacularStory}
              </p>
              <div className="text-[11px] text-[var(--geo-karst)] flex items-start gap-1.5 pt-1.5 border-t border-[var(--border-subtle)]">
                <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--accent-amber)]" />
                <span>{interlude.historicalNote}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
