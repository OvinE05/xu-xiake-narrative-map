import { ChevronDown, Maximize2, Minimize2, Pause, Play, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { JourneyInterlude } from '../../types/xiake';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { JourneySceneStage } from './JourneySceneStage';
import './journey.css';

// 用原文选句定位摘录。史料更新后若文字有变，直接呈现整段。
const EXCERPTS: Record<string, string> = {
  int_ninghai_tiantai: '三十里，至梁隍山。聞此於菟夾道，月傷數十人，遂止宿。',
  int_tiantai_rain: '而雨後新霽，泉聲山色，往復創變，翠叢中山鵑映發，令人攀歷忘苦。',
  int_huangshan_snow: '折而入山，沿溪漸上，雪且沒趾。',
  int_wuyi_boat: '流甚駛，舟子跣行溪間以挽舟。',
  int_huashan_chains: '五里，過寥陽橋，路遂絕。攀鎖鐵鏈上千尺幢，再上百尺峽。',
  int_xiangjiang_bandit: '入水余最後，足為竹纖所絆，竟同篷倒翻而下，首先及江底，耳鼻灌水一口，急踴而起。',
  int_guilin_torch: '余攀隙披窾而入，轉崖之東，則兩壁裂而成門，其內上夾參九天，或合或離，俱不過咫尺；下夾墜九淵，或乾或水，俱憑臨數丈。',
  int_lijiang_river: '余按岷江經成都至敘今之宜賓，不及千里，金沙江經麗江、雲南、烏蒙至敘，共二千餘里，舍遠而宗近，豈其源獨與河異乎？',
  int_jingwen_hardship: '不及待，往拜吳氏昆仲，不遇，即乘霽出龍泉門，為乾海子之游。',
  int_tengchong_volcano: '作滾湧之狀，而勢更厲，沸泡大如彈丸，百枚齊躍而有聲，其中高且尺餘，亦異觀也。',
};

interface JourneyInterludeOverlayProps {
  interlude: JourneyInterlude;
  variant: 'auto' | 'manual';
  banner?: { span: string; date: string; sentence: string };
  onExpand: () => void;
  onSilence: () => void;
  onClose: () => void;
  returnFocus?: HTMLElement;
}

export function JourneyInterludeOverlay({
  interlude, variant, banner, onClose, onExpand, onSilence, returnFocus,
}: JourneyInterludeOverlayProps) {
  const first = useRef<HTMLButtonElement>(null);
  const [paused, setPaused] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [fullText, setFullText] = useState(false);
  useDialogFocus(first, variant === 'manual', returnFocus);

  useEffect(() => {
    if (variant !== 'auto' || paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setTimeout(onClose, 10000);
    return () => window.clearTimeout(timer);
  }, [variant, paused, onClose]);

  if (variant === 'auto' && banner) {
    return (
      <section className="travel-note paper-panel-solid" aria-label="途次见闻" aria-live="polite"
        onMouseEnter={() => setPaused(true)} onMouseLeave={(event) => setPaused(event.currentTarget.matches(':focus-within'))}
        onFocus={() => setPaused(true)} onBlur={(event) => setPaused(event.currentTarget.matches(':hover'))}>
        <button type="button" className="travel-expand" onClick={onExpand} aria-label={'观看途次动画，' + interlude.title}>
          <span><Play size={14} fill="currentColor" />{banner.span}</span>
          <span>{banner.date}</span>
          <q>{banner.sentence}</q>
        </button>
        <div className="flex items-center justify-between">
          <button type="button" className="folio-link" onClick={onExpand}>观看动画</button>
          <button type="button" className="folio-link" onClick={onSilence}>本次不再提示</button>
          <button type="button" className="folio-close" aria-label="关闭见闻" onClick={onClose}><X size={17} /></button>
        </div>
      </section>
    );
  }

  const passage = interlude.quote.trim().replace(/^。/, '');
  const excerpt = EXCERPTS[interlude.id];
  const start = excerpt ? passage.indexOf(excerpt) : -1;
  const playback = paused ? '播放动画' : '暂停动画';
  const zoom = expanded ? '还原画面' : '放大画面';
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="interlude-heading"
      className="journey-curtain" data-expanded={expanded}>
      <div className="journey-folio paper-panel-solid modal-enter">
        <header>
          <h2 id="interlude-heading">{interlude.title}</h2>
          <div className="scene-place">
            <span>{interlude.dateLabel}</span>
            <span>{interlude.locationSpan}</span>
          </div>
          <div className="scene-controls">
            <button type="button" className="folio-close journey-play" title={playback} aria-label={playback} onClick={() => setPaused(!paused)}>
              {paused ? <Play size={18} /> : <Pause size={18} />}
            </button>
            <button type="button" className="folio-close journey-zoom" title={zoom} aria-label={zoom} onClick={() => setExpanded(!expanded)}>
              {expanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
            </button>
            <button ref={first} data-dialog-focus type="button" onClick={onClose} className="folio-close" aria-label="关闭途次见闻" title="关闭">
              <X size={21} />
            </button>
          </div>
        </header>
        <div className="journey-spread scroll-parchment">
          <JourneySceneStage paused={paused} sceneId={interlude.id} sceneType={interlude.sceneType} weatherEffect={interlude.weatherEffect} />
          <article className="journey-reading" aria-label="见闻与出处">
            <div className="scroll-parchment" tabIndex={0}>
              <div className="journey-source">
                <cite>《{interlude.sourceBook}》</cite>
                {start >= 0 && (
                  <button type="button" className="folio-link" aria-expanded={fullText} aria-controls="journey-quote"
                    onClick={() => setFullText(!fullText)}>
                    {fullText ? '收起原文' : '展开原文'} <ChevronDown size={15} />
                  </button>
                )}
              </div>
              <blockquote id="journey-quote" lang="zh-Hant">
                {start < 0 ? passage : fullText
                  ? <>{passage.slice(0, start)}<mark>{excerpt}</mark>{passage.slice(start + excerpt.length)}</>
                  : excerpt}
              </blockquote>
              <p className="folio-copy">{interlude.vernacularStory}</p>
              <p className="journey-note"><strong>笺记</strong>{interlude.historicalNote}</p>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
