import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { names } from './waypoints';
import type { Passage } from '../../state/journey';
import { ResponsiveImage } from '../common/ResponsiveImage';
import { BookOpen, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, ChevronsUp, Stamp, Images, Play, Route, Mountain } from 'lucide-react';
import type { AnchorExtraExcerpt, AnchorFeature, HistoricalSourcesBundle, JourneyInterlude } from '../../types/xiake';
import { actForSequence, EPILOGUE_INDEX, isCompanionStop, isScienceStop, type Perspective, type StoryState } from '../../state/atlasState';
import { resolveAnchorEvent } from '../../map/symbolMapping';
import type { ArchiveTab } from '../social/CitationsModal';

interface StoryAct {
  id: string;
  numeral: string;
  title: string;
  years: string;
  dualHelix?: {
    scienceSummary: string;
    humanSummary: string;
  };
  narrative: string;
}

export const STORY_ACTS: StoryAct[] = [
  {
    id: 'act1',
    numeral: '壹',
    title: '东南名山',
    years: '1613–1623',
    narrative:
      '二十七岁那年春末，徐霞客告别江阴晴山堂，从浙江宁海西门跨出万里游历的第一步。十年间他数次踏雪攀登黄山莲花峰与天都峰、探源武夷九曲、并冒风雪奔走中岳嵩山与西岳华山，最后采武当榔梅赶归为老母祝寿。',
  },
  {
    id: 'act2',
    numeral: '贰',
    title: '重游名山',
    years: '1628–1635',
    narrative:
      '面对友人对旧记的疑问，徐霞客毅然三返雁荡山，登上雁湖岗实测查明大龙湫水源，并订正旧记。随后他出京越龙泉关登临华北最高峰五台山北台，并折入恒山金龙峡。',
  },
  {
    id: 'act3',
    numeral: '叁',
    title: '湘桂行旅',
    years: '1636–1638',
    dualHelix: {
      scienceSummary:
        '他举火进入桂林七星岩等洞穴，记录石钟乳、峰林与地下水道。',
      humanSummary:
        '湘江夜泊遇盗焚舟，静闻誓死护血经受创，后病逝南宁崇善寺。霞客悲痛承诺，携其骨灰与血经继续西行。',
    },
    narrative:
      '崇祯九年九月，五十岁的徐霞客携僧人静闻与顾仆自江阴放舟启程。他沿湘江入广西，考察桂林的峰林与洞穴，后继续向西。',
  },
  {
    id: 'act4',
    numeral: '肆',
    title: '滇中行旅',
    years: '1638–1639',
    dualHelix: {
      scienceSummary:
        '在丽江考定金沙江为长江正源；西抵腾越，记下打鹰山的地貌与热海的沸泉。',
      humanSummary:
        '终将静闻遗骨安葬于鸡足山悉檀寺旁；然患难三载的顾仆竟携资潜逃，霞客抱病草创《鸡山志》直至足疾废行。',
    },
    narrative:
      '在云南的一年九个月里，徐霞客走遍十州市，写下二十五万字《滇游日记》，占全书存世篇幅四成以上。他在丽江考察江源，在腾越记录沸泉，最后回到鸡足山。',
  },
  {
    id: 'act5',
    numeral: '伍',
    title: '归乡与成书',
    years: '1640–今',
    narrative:
      '崇祯十三年，双脚俱废的徐霞客由丽江木增派人护送返归江阴，翌年病逝。经陈函辉、季梦良与李寄辗转抢救抄录，《徐霞客游记》终成传世巨著；四百年后，他开篇启程的日子成为全国性的「中国旅游日」。',
  },
];

interface StoryTheaterProps {
  onReadSource: (id: string) => void;
  stamped: boolean;
  onToggleStamp: (id: string) => void;
  anchors: AnchorFeature[];
  mobileExpanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  activeAnchor: AnchorFeature | null;
  story: StoryState;
  historicalArchive?: HistoricalSourcesBundle['historicalArchive'];
  onSelectAct: (actIndex: number, anchor?: AnchorFeature) => void;
  onSelectPerspective: (perspective: Perspective) => void;
  onOpenArchive: (tab: ArchiveTab) => void;
  extraExcerpt?: AnchorExtraExcerpt | null;
  matchedInterlude?: JourneyInterlude | null;
  onSelectAnchor: (anchor: AnchorFeature) => void;
  onTravel: (anchor: AnchorFeature) => void;
  onReturnHome: () => void;
  passage: Passage | null;
  onSkipPassage: () => void;
  onReplayInterlude: (interlude: JourneyInterlude) => void;
  onOpenDetailCard: () => void;
  onFilm: () => void;
  onOpenGallery?: (initialIndex?: number) => void;
  onOpenPoster: () => void;
  onReadingChange: (open: boolean) => void;
  onJumpToLabs: () => void;
}

export function StoryTheater({
  onReadSource, stamped, onToggleStamp,
  anchors,
  mobileExpanded,
  onExpandedChange,
  activeAnchor,
  story,
  historicalArchive,
  onSelectAct,
  onSelectPerspective,
  onOpenArchive,
  extraExcerpt,
  matchedInterlude,
  onSelectAnchor, onTravel, onReturnHome, passage, onSkipPassage,
  onReplayInterlude,
  onOpenDetailCard, onFilm,
  onOpenGallery,
  onOpenPoster,
  onReadingChange,
  onJumpToLabs,
}: StoryTheaterProps) {
  const { actIndex, perspective, cursorSequence, isEpilogue } = story;
  const [full, setFull] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  const [showFullSource, setShowFullSource] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const grip = useRef<{ id: number; y: number } | null>(null);
  const dragged = useRef(false);
  const level = !mobileExpanded ? 0 : full ? 2 : 1;
  const setLevel = (next: number) => {
    setFull(next === 2);
    onExpandedChange(next > 0);
  };
  const currentAct = STORY_ACTS[actIndex];
  const actAnchors = anchors.filter(a => actForSequence(a.properties.sequence) === actIndex);
  const cursor = anchors.findIndex(a => a.properties.sequence === cursorSequence);
  const previous = isEpilogue ? anchors.at(-1) : anchors[cursor - 1];
  const next = isEpilogue ? undefined : anchors[cursor + 1];
  const nextInAct = next && actForSequence(next.properties.sequence) === actIndex;
  const nextInPerspective = actAnchors.find(a => a.properties.sequence > cursorSequence &&
    (perspective === 'science' ? isScienceStop(a) : isCompanionStop(a)));
  const milestone = historicalArchive?.biographyTimeline.find(entry => entry.year === '1640–1641');
  const p = activeAnchor?.properties;
  const [name, detail] = p?.ancientName.split('（') ?? [];
  const photos = p?.modernComparison.gallery ?? [];
  const cover = photos[0]?.url || p?.modernComparison.imageUrl;
  const event = p && resolveAnchorEvent(p);

  useLayoutEffect(() => {
    setShowFullSource(false);
    setIndexOpen(false);
    if (content.current) content.current.scrollTop = 0;
  }, [activeAnchor, actIndex]);

  useEffect(() => {
    onReadingChange(mobileExpanded && showFullSource && !!extraExcerpt && !isEpilogue);
    return () => onReadingChange(false);
  }, [mobileExpanded, showFullSource, extraExcerpt, isEpilogue, onReadingChange]);

  return (
    <aside aria-label="行纪" data-occupied="story" data-epilogue={isEpilogue} data-level={level} data-expanded={mobileExpanded}
      className="story-leaf paper-panel fixed z-30 flex flex-col overflow-hidden">
      <div className="mobile-only leaf-handle">
        <button type="button" aria-label={level === 2 ? '缩回半页' : '展开阅读'}
          onClick={e => {
            if (!dragged.current || e.detail === 0) setLevel(level === 2 ? 1 : level + 1);
          }}
          onPointerDown={e => {
            if (!e.isPrimary || e.button !== 0) return;
            dragged.current = false;
            grip.current = { id: e.pointerId, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerCancel={() => { grip.current = null; }}
          onPointerUp={e => {
            if (grip.current?.id !== e.pointerId) return;
            const dy = e.clientY - grip.current.y;
            grip.current = null;
            if (Math.abs(dy) < 18) return;
            setLevel(dy < 0 ? Math.min(level + 1, 2) : Math.max(level - 1, 0));
            // 忽略本轮拖动补发的点击。下一次按下时立即恢复。
            dragged.current = true;
          }}><span /></button>
      </div>
      <div className="story-expanded leaf-top">
        <nav aria-label="行纪五幕">
          {STORY_ACTS.map((act, i) =>
            <button key={act.id} type="button" title={act.years + ' · ' + act.title}
              aria-label={act.numeral + ' ' + act.title + ' ' + act.years}
              aria-current={i === actIndex ? 'page' : undefined}
              onClick={() => { if (i === actIndex) setIndexOpen(!indexOpen); else onSelectAct(i); }}>
              {act.numeral}
            </button>)}
        </nav>
        <button type="button" className="leaf-index" aria-expanded={indexOpen} onClick={() => {setIndexOpen(!indexOpen);if(content.current)content.current.scrollTop=0;}}>
          <Route size={15} /> 卷目
        </button>
        <button type="button" className="mobile-only folio-close" aria-label="收起行纪" onClick={() => setLevel(0)}><ChevronDown size={18} /></button>
      </div>
      <div key={indexOpen ? 'index' : 'stop'} ref={content} className="story-expanded leaf-scroll scroll-parchment">
        <div className="leaf-meta">
          
          <div><strong>卷{currentAct.numeral} · {currentAct.title}</strong><small>{currentAct.years}</small></div>
        </div>
        {indexOpen ? (
          <>
            <h2 className="folio-heading">第{currentAct.numeral}卷 · {currentAct.title}</h2>
            <p className="folio-copy mt-3">{currentAct.narrative}</p>
            <ol className="itinerary mt-4 font-serif-cn">
              {actAnchors.map(stop => (
                <li key={stop.id}>
                  <button type="button" onClick={() => { setIndexOpen(false); onSelectAnchor(stop); }}
                    data-read={stop.properties.sequence < cursorSequence} aria-current={p?.id === stop.id ? 'step' : undefined}>
                    {stop.properties.ancientName.split('（')[0]}
                    <span className="ml-auto">{stop.properties.year}</span>
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => setIndexOpen(false)} className="folio-link mt-3">返回阅读</button>
          </>
        ) : isEpilogue ? (
          <>
            <h2 className="stop-name">归里与遗稿</h2>
            <p className="folio-copy mt-4">{currentAct.narrative}</p>
            {milestone && <p className="folio-quote my-5">{milestone.detail}</p>}
            <p className="folio-copy">乾隆四十一年，徐镇等辑成首部刻本。</p>
            <div className="my-4 flex flex-wrap gap-4">
              <button type="button" className="folio-link" onClick={() => onOpenArchive('timeline')}>生平年谱</button>
              <button type="button" className="folio-link" onClick={() => onOpenArchive('methodology')}>抄本流传</button>
            </div>
            <button type="button" className="folio-button" onClick={onOpenPoster}>收存此行</button>
          </>
        ) : p && (
          <article key={p.id} className="stop-entry">
            <div className="flex items-center gap-2 justify-between">
              <h2 className="stop-name" title={p.ancientName} data-long={names[cursor].length>5}>{names[cursor]}</h2>
              <button type="button" className="leaf-stamp" aria-pressed={stamped} onClick={() => onToggleStamp(p.id)}>
                <Stamp size={16} />{stamped ? '已盖印' : '盖印'}
              </button>
            </div>
            <p className="leaf-byline"><b>{p.year}</b> 年 {event ? '· ' + event.label : detail ? '· ' + detail.replace('）','') : ''}　<Mountain size={16}/> {p.elevationMeters ?? '—'} m</p>
            <blockquote className="leaf-quote">
              {p.originalQuote}
              <cite><button type="button" onClick={()=>onReadSource(p.id)} title="定位到原书引文">
                <BookOpen size={15}/>{p.essayTitle} <ChevronRight size={15}/>
              </button></cite>
            </blockquote>
            <p className="folio-copy">{p.xiakeObservation}</p>
            <div className="leaf-links">
              <button type="button" className="folio-link" onClick={onOpenDetailCard}>古今详录 <ChevronRight size={15} /></button>
              <button type="button" className="folio-link" onClick={onFilm}><Play size={14} />看影像</button>
              {extraExcerpt && <button type="button" className="folio-link" aria-expanded={showFullSource}
                onClick={() => setShowFullSource(!showFullSource)}>
                {showFullSource ? '收起原文' : '原文扩读'} {showFullSource ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>}
            </div>
            {showFullSource && extraExcerpt && (
              <div className="pb-5">
                <p className="font-serif-cn text-[var(--text-secondary)]">《{extraExcerpt.book}》 · {extraExcerpt.dateNote}</p>
                <p className="folio-quote mt-2">{extraExcerpt.text}</p>
              </div>
            )}
            {matchedInterlude && <button type="button" className="leaf-scene" onClick={() => onReplayInterlude(matchedInterlude)}>
              <Play size={16} />{matchedInterlude.title}
            </button>}
            {cover && (
              <div className="leaf-photo">
                <ResponsiveImage src={cover} alt={photos[0]?.caption || p.modernName} className="size-full" />
                <button type="button" onClick={() => onOpenGallery?.(0)} aria-label={'打开' + name + '图册'}>
                  <span><Images size={15} /> 图册 · {photos.length || 1}</span>
                </button>
              </div>
            )}
            {currentAct.dualHelix && (
              <section className="folio-rule mt-5 pt-3">
                {([['science', '地理实勘'], ['human', '同行生死']] as const).map(([choice, label]) => (
                  <button key={choice} type="button" aria-pressed={perspective === choice} className="fold-tab"
                    onClick={() => onSelectPerspective(choice)}>{label}</button>
                ))}
                <p className="folio-copy mt-3">{perspective === 'science' ? currentAct.dualHelix.scienceSummary : currentAct.dualHelix.humanSummary}</p>
                <button type="button" className="folio-link" disabled={!nextInPerspective}
                  onClick={() => nextInPerspective && onTravel(nextInPerspective)}>
                  {nextInPerspective ? (perspective === 'science' ? '下一处实勘' : '下一段同行') : '本卷已读完此线索'}
                </button>
              </section>
            )}
            <details className="chapter-note folio-rule mt-5">
              <summary>本卷提要 · {currentAct.title}</summary>
              <p className="folio-copy">{currentAct.narrative}</p>
            </details>
          </article>
        )}
      </div>
      <footer className="leaf-turn">
        {passage && <span key={passage.id+'-'+passage.startedAt+'-'+passage.pausedAt} aria-hidden="true" className="reading-progress" data-freeze={passage.pausedAt!==undefined}
          style={{ animationDuration: passage.duration + 'ms',animationDelay: '-' + ((passage.pausedAt??performance.now())-passage.startedAt)+'ms',animationPlayState:passage.pausedAt!==undefined?'paused':'running' }} />}
        {!mobileExpanded && (
          <button type="button" className="mobile-only flex min-w-0 items-center gap-1" aria-label="展开行纪"
            onClick={() => setLevel(1)}><ChevronsUp size={17} /><span className="truncate">{isEpilogue ? currentAct.title : name}</span></button>
        )}
        <button type="button" disabled={!previous || !!passage} className="story-expanded leaf-back" aria-label="上一站"
          onClick={() => {
            if (!previous) return;
            if (isEpilogue) onSelectAct(EPILOGUE_INDEX - 1, previous);
            else onTravel(previous);
          }}><ChevronLeft size={16} />上一站</button>
        <span aria-live="polite" className="story-expanded leaf-counter">
          {passage ? '行进中' : isEpilogue ? '尾声' : String(cursorSequence).padStart(2, '0') + ' / ' + anchors.length}
        </span>
        <button type="button" className="folio-primary" title={passage ? '跳过行进动画' : next?.properties.ancientName}
          onClick={() => {
            if (passage) onSkipPassage();
            else if (isEpilogue) onJumpToLabs();
            else if (next) onTravel(next);
            else onReturnHome();
          }}>{passage ? '跳过' : isEpilogue ? '格物考据' : nextInAct ? '下一站' : '下一卷'}<ChevronRight size={16} /></button>
      </footer>
    </aside>
  );
}
