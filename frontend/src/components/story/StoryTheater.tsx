import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Film,
  Mountain,
  Sparkles,
  Users,
  ZoomIn,
} from 'lucide-react';
import type { AnchorExtraExcerpt, AnchorFeature, JourneyInterlude } from '../../types/xiake';
import { resolveAnchorSprite, SYMBOL_CATALOG } from '../../map/symbolMapping';

interface StoryAct {
  id: string;
  numeral: string;
  title: string;
  years: string;
  subtitle: string;
  anchorId: string;
  dualHelix?: {
    scienceLabel: string;
    scienceAnchorId: string;
    scienceSummary: string;
    humanLabel: string;
    humanAnchorId: string;
    humanSummary: string;
  };
  narrative: string;
}

const STORY_ACTS: StoryAct[] = [
  {
    id: 'act1',
    numeral: '壹',
    title: '意气初征 · 东南名山',
    years: '1613–1623',
    subtitle: '以双足丈量天台、雁荡、黄山与五岳脊梁',
    anchorId: 'anh_1613_ninghai',
    narrative:
      '二十七岁那年春末，徐霞客告别江阴晴山堂，从浙江宁海西门跨出万里游历的第一步。十年间他数次踏雪攀登黄山莲花峰与天都峰、探源武夷九曲、并冒风雪奔走中岳嵩山与西岳华山，最后采武当榔梅赶归为老母祝寿。',
  },
  {
    id: 'act2',
    numeral: '贰',
    title: '山河壮游 · 重游纠谬',
    years: '1628–1635',
    subtitle: '二游闽地、三登雁荡绝顶、北上五台与恒山',
    anchorId: 'anh_1632_yandang2',
    narrative:
      '面对友人对旧记的疑问，徐霞客毅然三返雁荡山，登上雁湖岗实测查明大龙湫水源，立下“不盲从旧志、惟实地互订”的科考准则。随后他出京越龙泉关登临华北最高峰五台山北台，并折入恒山金龙峡。',
  },
  {
    id: 'act3',
    numeral: '叁',
    title: '万里遐征 · 科学 × 生死双线',
    years: '1636–1638',
    subtitle: '湘江夜劫、桂林探洞与南宁永诀',
    anchorId: 'anh_1637_guilin_qixing',
    dualHelix: {
      scienceLabel: '科学线：桂林岩溶实证',
      scienceAnchorId: 'anh_1637_guilin_qixing',
      scienceSummary:
        '持火把深入桂林七星岩等百余溶洞，实测石钟乳、峰林与地下伏流关系，比欧洲同类岩溶专论早近两百年。',
      humanLabel: '人文线：遇盗与静闻托骨',
      humanAnchorId: 'anh_1637_nanning_jingwen',
      humanSummary:
        '湘江夜泊遇盗焚舟，静闻誓死护血经受创，后病逝南宁崇善寺。霞客悲痛承诺，携其骨灰与血经继续西行。',
    },
    narrative:
      '崇祯九年九月，五十岁的徐霞客携僧人静闻与顾仆自江阴放舟启程。这段西南壮游交织着中国古代地理学最辉煌的喀斯特考察，与最沉痛的生死同行记忆。点击下方开关可即时切换两种视角。',
  },
  {
    id: 'act4',
    numeral: '肆',
    title: '天涯滇游 · 极边实证巅峰',
    years: '1638–1639',
    subtitle: '四成篇幅所在：江源辩证、火山热海与鸡山修志',
    anchorId: 'anh_1639_lijiang_mufu',
    dualHelix: {
      scienceLabel: '科学线：溯江纪源与火山热海',
      scienceAnchorId: 'anh_1639_tengchong_rehai',
      scienceSummary:
        '在丽江考定金沙江为长江正源，颠覆千年《禹贡》旧说；西抵腾越亲测打鹰山火山与热海沸泉滚涌奇观。',
      humanLabel: '人文线：鸡足山瘞骨与顾仆叛去',
      humanAnchorId: 'anh_1639_jizushan_final',
      humanSummary:
        '终将静闻遗骨安葬于鸡足山悉檀寺旁；然患难三载的顾仆竟携资潜逃，霞客抱病草创《鸡山志》直至足疾废行。',
    },
    narrative:
      '在云南的一年九个月里，徐霞客走遍十州市，写下二十五万字《滇游日记》，占全书存世篇幅四成以上。这里既是《溯江纪源》与地热考察的科学高峰，也是他一生行旅的灵魂终点。',
  },
  {
    id: 'act5',
    numeral: '伍',
    title: '大江尾闾 · 四百年回响',
    years: '1640–今',
    subtitle: '从一部手抄奇书到 5 月 19 日中国旅游日',
    anchorId: 'anh_1636_jiangyin',
    narrative:
      '崇祯十三年，双脚俱废的徐霞客由丽江木增派人护送返归江阴，翌年病逝。经陈函辉、季梦良与李寄辗转抢救抄录，《徐霞客游记》终成传世巨著；四百年后，他开篇启程的日子成为全国性的「中国旅游日」。',
  },
];

interface StoryTheaterProps {
  anchors: AnchorFeature[];
  activeAnchor: AnchorFeature;
  extraExcerpt?: AnchorExtraExcerpt | null;
  matchedInterlude?: JourneyInterlude | null;
  onSelectAnchor: (anchor: AnchorFeature, triggerInterlude?: boolean) => void;
  onReplayInterlude: (interlude: JourneyInterlude, toAnchor: AnchorFeature) => void;
  onOpenDetailCard: () => void;
  onOpenGallery?: (initialIndex?: number) => void;
  onJumpToLabs: () => void;
}

export function StoryTheater({
  anchors,
  activeAnchor,
  extraExcerpt,
  matchedInterlude,
  onSelectAnchor,
  onReplayInterlude,
  onOpenDetailCard,
  onOpenGallery,
  onJumpToLabs,
}: StoryTheaterProps) {
  const [actIndex, setActIndex] = useState(0);
  const [helixChoice, setHelixChoice] = useState<'science' | 'human'>('science');
  const [mobileExpanded, setMobileExpanded] = useState(true);
  const [showFullSource, setShowFullSource] = useState(false);
  const actCardRef = useRef<HTMLDivElement | null>(null);

  const currentAct = STORY_ACTS[actIndex];

  const actAnchors = useMemo(() => {
    if (actIndex === 0) return anchors.filter((a) => a.properties.phase === 'phase1_mountains');
    if (actIndex === 1) return anchors.filter((a) => a.properties.phase === 'phase2_north_south');
    if (actIndex === 2)
      return anchors.filter(
        (a) =>
          a.properties.phase === 'phase3_southwest' &&
          a.properties.year <= 1638 &&
          a.properties.sequence <= 26
      );
    if (actIndex === 3) return anchors.filter((a) => a.properties.sequence >= 27);
    return [anchors.find((a) => a.properties.id === 'anh_1636_jiangyin') || anchors[0]];
  }, [anchors, actIndex]);

  const activateAct = (nextIdx: number, helix: 'science' | 'human' = helixChoice) => {
    const clamped = Math.max(0, Math.min(STORY_ACTS.length - 1, nextIdx));
    setActIndex(clamped);
    const act = STORY_ACTS[clamped];
    const targetId = act.dualHelix
      ? helix === 'science'
        ? act.dualHelix.scienceAnchorId
        : act.dualHelix.humanAnchorId
      : act.anchorId;
    const found = anchors.find((a) => a.properties.id === targetId);
    if (found) onSelectAnchor(found, true);
  };

  useEffect(() => {
    if (actCardRef.current) {
      actCardRef.current.scrollTop = 0;
    }
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !actCardRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.act-reveal', {
        opacity: 0,
        y: 8,
        duration: 0.22,
        stagger: 0.02,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, actCardRef);
    return () => ctx.revert();
  }, [actIndex]);

  const activeSpriteId = resolveAnchorSprite(activeAnchor.properties);
  const activeSpriteMeta = SYMBOL_CATALOG.find((s) => s.id === activeSpriteId);

  const elevPoints = useMemo(() => {
    const maxEl = 4200;
    const w = 300;
    const h = 48;
    return anchors.map((a, i) => {
      const x = (i / Math.max(1, anchors.length - 1)) * w;
      const y = h - ((a.properties.elevationMeters ?? 200) / maxEl) * (h - 10) - 5;
      return { x, y, seq: a.properties.sequence, id: a.properties.id };
    });
  }, [anchors]);

  const elevPolyline = elevPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const elevArea = `0,48 ${elevPolyline} 300,48`;
  const activeElevPoint = elevPoints.find((p) => p.id === activeAnchor.properties.id);

  return (
    <aside
      aria-label="行纪故事：五幕山河史卷"
      className="fixed z-30 left-3 right-3 bottom-3 md:left-5 md:top-20 md:bottom-5 md:right-auto md:w-[358px] lg:w-[422px] flex flex-col pointer-events-none"
    >
      <div className="paper-panel atlas-frame pointer-events-auto flex flex-col max-h-[54vh] md:max-h-full overflow-hidden">
        {/* 五幕卷次进度条 */}
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex items-center justify-between gap-2">
          <div
            className="flex items-center gap-1.5"
            role="tablist"
            aria-label="五幕剧情切换"
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                activateAct(actIndex + 1);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                activateAct(actIndex - 1);
              }
            }}
          >
            {STORY_ACTS.map((act, idx) => {
              const isCurrent = idx === actIndex;
              return (
                <button
                  key={act.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  onClick={() => activateAct(idx)}
                  className={`tactile-press px-2.5 py-1 rounded-[4px] text-xs font-serif-cn font-bold cursor-pointer min-h-[34px] min-w-[34px] ${
                    isCurrent
                      ? 'bg-[var(--accent-cinnabar)] text-[#FAF5E8] shadow-xs'
                      : idx < actIndex
                      ? 'bg-[var(--geo-mountain-bg)] text-[var(--geo-mountain)] border border-[var(--geo-mountain)]/40'
                      : 'bg-[var(--bg-panel-solid)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {act.numeral}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono-num text-[11px] font-semibold text-[var(--text-secondary)]">
              {currentAct.years}
            </span>
            <button
              type="button"
              onClick={() => setMobileExpanded((v) => !v)}
              className="md:hidden p-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-panel-solid)] text-[var(--text-primary)] cursor-pointer"
              aria-label={mobileExpanded ? '收起故事面板' : '展开故事面板'}
            >
              {mobileExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* 可滚动正文 */}
        <div
          ref={actCardRef}
          className={`scroll-parchment overflow-y-auto px-5 py-4 space-y-4 ${
            mobileExpanded ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="act-reveal relative">
            <span
              aria-hidden="true"
              className="pointer-events-none select-none absolute -top-2 right-0 font-serif-cn text-6xl font-black text-[var(--geo-karst)]/14 leading-none"
            >
              {currentAct.numeral}
            </span>
            <h2 className="font-serif-cn text-xl font-bold text-[var(--text-primary)] leading-snug pr-12">
              {currentAct.title}
            </h2>
            <p className="text-xs text-[var(--geo-mountain)] font-medium mt-1.5">{currentAct.subtitle}</p>
          </div>

          <p className="act-reveal text-[13.5px] text-[var(--text-primary)] leading-[1.8]">
            {currentAct.narrative}
          </p>

          {currentAct.dualHelix && (
            <div className="act-reveal p-3.5 rounded-[5px] telemetry-card space-y-2.5">
              <div className="text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
                <span>双线互勘开关（联动舆图与史料）</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setHelixChoice('science');
                    activateAct(actIndex, 'science');
                  }}
                  className={`tactile-press px-2.5 py-2 rounded-[4px] text-xs font-medium text-left border cursor-pointer flex items-center gap-1.5 min-h-[36px] ${
                    helixChoice === 'science'
                      ? 'bg-[var(--geo-mountain)] text-[#FAF5E8] border-[var(--geo-mountain)] font-semibold'
                      : 'bg-[var(--bg-panel-solid)] text-[var(--text-primary)] border-[var(--border-subtle)]'
                  }`}
                >
                  <Mountain className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">科学实证线</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHelixChoice('human');
                    activateAct(actIndex, 'human');
                  }}
                  className={`tactile-press px-2.5 py-2 rounded-[4px] text-xs font-medium text-left border cursor-pointer flex items-center gap-1.5 min-h-[36px] ${
                    helixChoice === 'human'
                      ? 'bg-[var(--accent-cinnabar)] text-[#FAF5E8] border-[var(--accent-cinnabar)] font-semibold'
                      : 'bg-[var(--bg-panel-solid)] text-[var(--text-primary)] border-[var(--border-subtle)]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">人文生死线</span>
                </button>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {helixChoice === 'science'
                  ? currentAct.dualHelix.scienceSummary
                  : currentAct.dualHelix.humanSummary}
              </p>
            </div>
          )}

          {/* 当前驻足站位实景 + 史料卡片 */}
          <div className="act-reveal pt-3 border-t border-[var(--border-subtle)] space-y-3">
            {activeAnchor.properties.modernComparison.imageUrl &&
              (() => {
                const galleryList = activeAnchor.properties.modernComparison.gallery?.length
                  ? activeAnchor.properties.modernComparison.gallery
                  : [
                      {
                        url: activeAnchor.properties.modernComparison.imageUrl,
                        caption: activeAnchor.properties.modernName,
                        license:
                          activeAnchor.properties.modernComparison.imageLicense || 'Wikimedia Commons',
                      },
                    ];
                const photoCount = galleryList.length;
                return (
                  <div className="p-1.5 rounded-[5px] telemetry-card space-y-1.5">
                    <div className="relative h-32 w-full rounded-[4px] overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-subtle)] group">
                      <button
                        type="button"
                        onClick={onOpenDetailCard}
                        aria-label={`打开「${activeAnchor.properties.ancientName}」古今详录与图文笔记`}
                        className="relative block h-full w-full text-left cursor-pointer"
                      >
                        <img
                          src={activeAnchor.properties.modernComparison.imageUrl}
                          alt={activeAnchor.properties.modernName}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div
                          className="absolute inset-0 flex items-end justify-between p-2.5 gap-2"
                          style={{
                            background:
                              'linear-gradient(180deg, rgba(24,18,12,0.12) 0%, transparent 40%, rgba(24,18,12,0.85) 100%)',
                          }}
                        >
                          <span className="text-[11px] text-[#FAF5E8] font-medium truncate">
                            今景对照：{activeAnchor.properties.modernName.split('（')[0]}
                          </span>
                          <span className="px-2 py-0.5 rounded-[3px] bg-[var(--accent-cinnabar)] text-[#FAF5E8] text-[10px] font-medium shrink-0">
                            {photoCount} 张高清图 · 详录 →
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => (onOpenGallery ? onOpenGallery(0) : onOpenDetailCard())}
                        aria-label={`全屏高清放大预览 ${photoCount} 张实景照片`}
                        className="tactile-press absolute top-2 right-2 z-10 px-2 py-1 rounded-[3px] bg-[#221A13]/85 hover:bg-[var(--accent-cinnabar)] text-[#FAF5E8] border border-[#FAF5E8]/25 text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ZoomIn className="w-3 h-3" />
                        <span>大图 ({photoCount})</span>
                      </button>
                    </div>

                    {galleryList.length > 1 && (
                      <div className="grid grid-cols-4 gap-1.5">
                        {galleryList.slice(0, 4).map((g, gIdx) => (
                          <button
                            key={g.url}
                            type="button"
                            onClick={() => (onOpenGallery ? onOpenGallery(gIdx) : onOpenDetailCard())}
                            aria-label={`放大预览第 ${gIdx + 1} 张实景图：${g.caption}`}
                            className="tactile-press relative h-11 rounded-[3px] overflow-hidden border border-[var(--border-subtle)] hover:border-[var(--accent-cinnabar)] bg-[var(--bg-subtle)] cursor-pointer group/thumb"
                          >
                            <img
                              src={g.url}
                              alt={g.caption}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform duration-300"
                            />
                            <span className="absolute bottom-0.5 right-0.5 px-1 rounded-[2px] bg-[#221A13]/82 text-[#FAF5E8] font-mono-num text-[8px]">
                              0{gIdx + 1}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {activeSpriteMeta && (
                  <div className="w-11 h-11 rounded-[5px] border border-[var(--border-strong)] bg-[#FAF5E8] p-1 shrink-0 flex items-center justify-center shadow-xs">
                    <img
                      src={activeSpriteMeta.url}
                      alt={activeSpriteMeta.label}
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="cinnabar-seal px-1.5 py-0.5 text-[10px] font-bold">
                      {activeAnchor.properties.year}
                    </span>
                    <span className="text-[11px] text-[var(--text-secondary)] truncate">
                      {activeAnchor.properties.essayTitle}
                    </span>
                  </div>
                  <h3 className="font-serif-cn text-base font-bold text-[var(--text-primary)] mt-1 truncate">
                    {activeAnchor.properties.ancientName}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenDetailCard}
                className="tactile-press shrink-0 px-2.5 py-1.5 text-xs font-medium rounded-[4px] border border-[var(--geo-mountain)] text-[var(--geo-mountain)] hover:bg-[var(--geo-mountain)] hover:text-[#FAF5E8] cursor-pointer"
              >
                详览古今
              </button>
            </div>

            {matchedInterlude && (
              <button
                type="button"
                onClick={() => onReplayInterlude(matchedInterlude, activeAnchor)}
                className="tactile-press w-full px-3 py-2 rounded-[4px] border border-[var(--geo-water)]/45 bg-[var(--geo-water-bg)] text-[var(--geo-water)] hover:bg-[var(--geo-water)] hover:text-[#FAF5E8] text-xs font-semibold flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Film className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">重温Q版旅途过场：{matchedInterlude.title}</span>
                </span>
                <span className="text-[11px] shrink-0">播放 →</span>
              </button>
            )}

            <blockquote className="font-serif-cn text-[13px] text-[var(--text-primary)] leading-[1.82] pl-3.5 pr-3 py-2.5 border-l-3 border-[var(--accent-cinnabar)] bg-[var(--bg-quote)] rounded-r-[4px]">
              「{activeAnchor.properties.originalQuote}」
            </blockquote>

            {extraExcerpt && (
              <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-panel-solid)]">
                <button
                  type="button"
                  onClick={() => setShowFullSource((v) => !v)}
                  className="w-full px-3 py-2 flex items-center justify-between text-xs font-medium text-[var(--geo-karst)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>典籍原文扩读（《{extraExcerpt.book}》· {extraExcerpt.dateNote}）</span>
                  </span>
                  <span>{showFullSource ? '收起' : '展开'}</span>
                </button>
                {showFullSource && (
                  <p className="px-3 pb-3 pt-1 text-xs font-serif-cn text-[var(--text-secondary)] leading-[1.85] border-t border-[var(--border-subtle)]">
                    「{extraExcerpt.text}」
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 本幕沿线站位快跳 */}
          <div className="act-reveal">
            <div className="text-[11px] text-[var(--text-secondary)] mb-2 flex items-center justify-between">
              <span>本幕时空停驻锚点（点击看途次过场并寻迹）</span>
              <span className="font-mono-num">{actAnchors.length} 处</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {actAnchors.map((stop) => {
                const isSel = stop.properties.id === activeAnchor.properties.id;
                return (
                  <button
                    key={stop.properties.id}
                    type="button"
                    onClick={() => onSelectAnchor(stop, true)}
                    className={`tactile-press px-2.5 py-1 text-[11px] rounded-[4px] border cursor-pointer min-h-[28px] ${
                      isSel
                        ? 'bg-[var(--text-primary)] text-[#FAF5E8] border-[var(--text-primary)] font-semibold'
                        : 'bg-[var(--bg-panel-solid)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {stop.properties.ancientName.split('（')[0]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 山川高程年谱联动条 */}
          <div className="act-reveal pt-3 border-t border-[var(--border-subtle)]">
            <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mb-1.5">
              <span>三十四年山川高程年谱</span>
              <span className="font-mono-num text-[var(--accent-cinnabar)] font-semibold">
                当前：{activeAnchor.properties.elevationMeters ?? '—'} m
              </span>
            </div>
            <svg viewBox="0 0 300 48" className="w-full h-12 overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id="elevFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--geo-mountain)" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="var(--geo-mountain)" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <polygon points={elevArea} fill="url(#elevFill)" />
              <polyline fill="none" stroke="var(--geo-mountain)" strokeWidth="1.6" points={elevPolyline} />
              {activeElevPoint && (
                <>
                  <line
                    x1={activeElevPoint.x}
                    y1={0}
                    x2={activeElevPoint.x}
                    y2={48}
                    stroke="var(--accent-cinnabar)"
                    strokeDasharray="2 2"
                    strokeWidth="1.1"
                  />
                  <circle
                    cx={activeElevPoint.x}
                    cy={activeElevPoint.y}
                    r="4.2"
                    fill="var(--accent-cinnabar)"
                    stroke="var(--bg-panel-solid)"
                    strokeWidth="1.5"
                  />
                </>
              )}
            </svg>
          </div>
        </div>

        {/* 底部上一幕 / 下一幕 */}
        <div className="px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={actIndex === 0}
            onClick={() => activateAct(actIndex - 1)}
            className="tactile-press inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-panel-solid)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed min-h-[36px]"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>上一幕</span>
          </button>

          {actIndex === STORY_ACTS.length - 1 ? (
            <button
              type="button"
              onClick={onJumpToLabs}
              className="tactile-press inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-[4px] bg-[var(--geo-mountain)] text-[#FAF5E8] hover:opacity-90 cursor-pointer min-h-[36px]"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>进入格物考据斋</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => activateAct(actIndex + 1)}
              className="tactile-press inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold rounded-[4px] bg-[var(--accent-cinnabar)] text-[#FAF5E8] hover:bg-[var(--accent-cinnabar-hover)] cursor-pointer min-h-[36px]"
            >
              <span>下一幕 · {STORY_ACTS[actIndex + 1].numeral}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
