import { useEffect, useState } from 'react';
import { BookOpen, CalendarClock, Film, ScrollText, ShieldCheck, X } from 'lucide-react';
import type { CitationsData, HistoricalSourcesBundle, JourneyInterlude } from '../../types/xiake';

interface CitationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  citations: CitationsData | null;
  historicalSources: HistoricalSourcesBundle | null;
  onPreviewInterlude?: (interlude: JourneyInterlude) => void;
}

type ArchiveTab = 'commentaries' | 'timeline' | 'interludes' | 'methodology';

export function CitationsModal({
  isOpen,
  onClose,
  citations,
  historicalSources,
  onPreviewInterlude,
}: CitationsModalProps) {
  const [tab, setTab] = useState<ArchiveTab>('commentaries');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="典籍史料库与学术口径溯源"
      className="fixed inset-0 z-50 bg-[#1C1610]/68 flex items-center justify-center p-3 sm:p-5 overscroll-contain"
    >
      <div className="paper-panel-solid atlas-frame modal-enter w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="cinnabar-seal-filled px-2 py-0.5 text-xs font-bold">典籍</span>
            <div>
              <h3 className="font-serif-cn text-base sm:text-lg font-bold text-[var(--text-primary)]">
                徐霞客史料典藏与学术口径考
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                名家题咏评注 · 生平年谱大事 · 旅途纪事总录 · 传世抄刻版本与数据红线
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭典籍史料库弹窗"
            className="tactile-press p-1.5 rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-panel-solid)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 四大史料分页 */}
        <div
          role="tablist"
          aria-label="史料库分类页签"
          className="grid grid-cols-2 sm:grid-cols-4 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] shrink-0"
        >
          {[
            { id: 'commentaries' as const, label: '历代名家评注', icon: ScrollText },
            { id: 'timeline' as const, label: '霞客生平年谱', icon: CalendarClock },
            { id: 'interludes' as const, label: '旅途纪事总录', icon: Film },
            { id: 'methodology' as const, label: '抄本源流与红线', icon: ShieldCheck },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`py-2.5 px-3 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--accent-cinnabar)] text-[var(--accent-cinnabar)] bg-[var(--bg-panel-solid)] font-semibold'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 overflow-y-auto scroll-parchment space-y-4 text-xs sm:text-sm">
          {tab === 'commentaries' && historicalSources && (
            <div className="space-y-3">
              <p className="text-xs text-[var(--text-secondary)]">
                以下辑录明清挚友与近代地学宗师对《徐霞客游记》之经典评骘（均引自公有领域传世文献）：
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {historicalSources.historicalArchive.commentaries.map((c) => (
                  <article
                    key={c.author}
                    className="p-3.5 rounded-[5px] telemetry-card space-y-2 border border-[var(--border-subtle)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif-cn text-sm font-bold text-[var(--text-primary)]">
                        {c.author}
                      </span>
                      <span className="cinnabar-seal px-1.5 py-0.5 text-[10px]">{c.era}</span>
                    </div>
                    <div className="text-[11px] font-medium text-[var(--geo-mountain)]">
                      {c.work}
                    </div>
                    <blockquote className="font-serif-cn text-[13px] leading-[1.8] text-[var(--text-primary)] border-l-2 border-[var(--accent-cinnabar)] pl-2.5 bg-[var(--bg-quote)] py-1.5 pr-2 rounded-r-[3px]">
                      「{c.quote}」
                    </blockquote>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {c.significance}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}

          {tab === 'timeline' && historicalSources && (
            <div className="space-y-3">
              <p className="text-xs text-[var(--text-secondary)]">
                徐弘祖（1587—1641），字振之，号霞客，江苏江阴人，崇祯九至十三年完成西南万里遐征：
              </p>
              <div className="relative pl-5 border-l-2 border-[var(--border-strong)] space-y-3.5">
                {historicalSources.historicalArchive.biographyTimeline.map((item) => (
                  <div key={item.year} className="relative p-3 rounded-[5px] telemetry-card">
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full bg-[var(--accent-cinnabar)] border-2 border-[var(--bg-panel-solid)] absolute -left-[27px] top-4"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-xs font-bold text-[var(--accent-cinnabar)]">
                        {item.year}
                      </span>
                      <span className="text-[11px] text-[var(--geo-karst)] font-serif-cn">
                        {item.ganzhi}
                      </span>
                    </div>
                    <h4 className="font-serif-cn text-sm font-bold text-[var(--text-primary)] mt-1">
                      {item.title}
                    </h4>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'interludes' && historicalSources && (
            <div className="space-y-3">
              <p className="text-xs text-[var(--text-secondary)]">
                全站已编排十段取材自维基文库原文的「Q版旅途过场故事」，点击任意篇章可立即观赏过场动画：
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {historicalSources.journeyInterludes.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-[5px] telemetry-card flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif-cn text-sm font-bold text-[var(--text-primary)]">
                          {item.title}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-[3px] bg-[var(--geo-water-bg)] text-[var(--geo-water)] font-medium shrink-0">
                          {item.weatherOrEventTag}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {item.dateLabel} · {item.locationSpan}
                      </div>
                      <p className="font-serif-cn text-xs text-[var(--text-primary)] leading-relaxed border-l-2 border-[var(--accent-cinnabar)] pl-2 line-clamp-2">
                        「{item.quote}」
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                        {item.vernacularStory}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-[11px]">
                      <span className="inline-flex items-center gap-1 text-[var(--geo-mountain)] font-medium">
                        <BookOpen className="w-3 h-3" />
                        《{item.sourceBook}》
                      </span>
                      {onPreviewInterlude && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onPreviewInterlude(item);
                          }}
                          className="tactile-press inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-[var(--accent-cinnabar)] hover:bg-[var(--accent-cinnabar-hover)] text-[#FAF5E8] font-semibold cursor-pointer"
                        >
                          <Film className="w-3 h-3" />
                          <span>播放过场</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'methodology' && (
            <div className="space-y-4">
              {historicalSources && (
                <div className="p-3.5 rounded-[5px] telemetry-card space-y-2">
                  <h4 className="font-serif-cn text-sm font-bold text-[var(--text-primary)]">
                    明清劫余：遗稿抢救与版本源流
                  </h4>
                  <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] leading-relaxed list-disc pl-4">
                    {historicalSources.historicalArchive.manuscriptTransmission.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-[5px] telemetry-card">
                  <div className="font-bold text-[var(--accent-cinnabar)] mb-1">红线一 · 公有领域底本</div>
                  <p className="text-[var(--text-secondary)]">
                    全站原文摘句与过场史料均采自维基文库通行古籍底本并脚本比对核实。
                  </p>
                </div>
                <div className="p-3 rounded-[5px] telemetry-card">
                  <div className="font-bold text-[var(--geo-mountain)] mb-1">红线二 · 口径严格分离</div>
                  <p className="text-[var(--text-secondary)]">
                    外部文献统计与本项目自建库实测数据严格区分标注。
                  </p>
                </div>
                <div className="p-3 rounded-[5px] telemetry-card">
                  <div className="font-bold text-[var(--geo-water)] mb-1">红线三 · 考订不出不硬画</div>
                  <p className="text-[var(--text-secondary)]">
                    每处古迹均标明精确定位 / 县域参考 / 约略区段，绝不编造坐标。
                  </p>
                </div>
              </div>

              {citations && (
                <>
                  <div className="p-3.5 rounded-[5px] bg-[var(--geo-mountain-bg)] border border-[var(--geo-mountain)]/35 space-y-1.5 text-xs">
                    <div className="font-semibold text-[var(--geo-mountain)]">
                      本项目语料库与空间库实时计算口径
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono-num text-[var(--text-primary)]">
                      <div>
                        考订锚点：<strong>{citations.datasetComputed.anchorCount}</strong> 处
                      </div>
                      <div>
                        核校篇目：<strong>{citations.datasetComputed.fetchedWikisourceTextsCount}</strong> 篇
                      </div>
                      <div>
                        总字数：
                        <strong>{citations.datasetComputed.fetchedWikisourceTotalChars.toLocaleString()}</strong> 字
                      </div>
                      <div>
                        滇游占比：<strong>{citations.datasetComputed.yunnanSharePercent}%</strong>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[var(--text-secondary)]">
                      外部机构与公开报道统计口径
                    </div>
                    <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-[5px] bg-[var(--bg-elevated)]">
                      {citations.institutionalAndPublicCitations.map((row) => (
                        <div
                          key={row.metric}
                          className="p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                        >
                          <div>
                            <strong className="text-[var(--text-primary)]">{row.metric}：</strong>
                            <span className="text-[var(--accent-cinnabar)] font-semibold">{row.value}</span>
                          </div>
                          <span className="text-[11px] text-[var(--text-muted)]">{row.source}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
