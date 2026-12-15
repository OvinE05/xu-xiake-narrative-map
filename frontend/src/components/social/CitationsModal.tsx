import { useRef } from 'react';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { X } from 'lucide-react';
import type { CitationsData, HistoricalSourcesBundle, JourneyInterlude } from '../../types/xiake';
import './archive.css';

import {names,paintPosition} from '../story/waypoints';

const milestoneStops:Record<string,number[]> = {
  '1613':[1,2,3],'1616–1623':[5,8,11],'1632–1635':[15,16,17],
  '1636–1637':[18,22,25], '1638':[26,27,30], '1639':[31,32,34,36], '1640–1641':[37]
};
interface CitationsModalProps {
  onJourney:(sequence:number)=>void;
  tab: ArchiveTab;
  onChangeTab: (tab: ArchiveTab) => void;
  citationsFailed: boolean;
  onRetryCitations: () => void;
  historyFailed: boolean;
  onRetryHistory: () => void;
  returnFocus?: HTMLElement;
  isOpen: boolean;
  onClose: () => void;
  citations: CitationsData | null;
  historicalSources: HistoricalSourcesBundle | null;
  onPreviewInterlude?: (interlude: JourneyInterlude) => void;
}

export type ArchiveTab = 'commentaries' | 'timeline' | 'interludes' | 'methodology';

export function CitationsModal({
  isOpen, onJourney,
  tab,
  onChangeTab,
  citationsFailed,
  onRetryCitations,
  historyFailed,
  onRetryHistory,
  returnFocus,
  onClose,
  citations,
  historicalSources,
  onPreviewInterlude,
}: CitationsModalProps) {
  const close = useRef<HTMLButtonElement>(null);
  useDialogFocus(close, isOpen, returnFocus);

  if (!isOpen) return null;

  const archive = historicalSources?.historicalArchive;
  const corpus = citations?.datasetComputed;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="archive-heading"
      className="fixed inset-0 z-[55] flex items-center justify-center bg-[rgb(31_25_20/66%)] p-3 sm:p-5">
      <div className="archive-book paper-panel-solid reading-leaf modal-enter flex h-[90dvh] max-h-[980px] w-full max-w-4xl flex-col overflow-hidden">
        <header className="flex shrink-0 items-center justify-between px-4 pt-2 sm:px-8 sm:pt-4">
          <h2 id="archive-heading" className="font-serif-cn text-xl font-bold">典籍与年谱</h2>
          <button type="button" ref={close} data-dialog-focus onClick={onClose} aria-label="关闭典籍与年谱" className="folio-close"><X size={18} /></button>
        </header>
        <nav aria-label="典籍栏目" className="grid shrink-0 grid-cols-[4fr_4fr_4fr_5fr] border-b border-[var(--border-subtle)] sm:flex sm:px-7">
          {([
            ['commentaries', '历代评注'], ['timeline', '生平年谱'],
            ['interludes', '途次纪事'], ['methodology', '版本与出处'],
          ] as const).map(([value, label]) => (
            <button key={value} type="button" className="folio-tab px-2 sm:px-4" aria-pressed={tab === value} onClick={() => onChangeTab(value)}>{label}</button>
          ))}
        </nav>

        <div key={tab} tabIndex={0} role="region" aria-label="史料正文" className="archive-copy min-h-0 flex-1 overflow-y-auto px-4 py-5 scroll-parchment sm:px-8">
          {!archive && (
            <div role="status" className="mb-4">
              <p>{historyFailed ? '年谱与评注载入失败。' : '年谱与评注载入中…'}</p>
              {historyFailed && <button type="button" className="folio-link px-0" onClick={onRetryHistory}>重试史料</button>}
            </div>
          )}
          {tab === 'commentaries' && archive?.commentaries.map((entry) => (
            <article key={entry.author} className="border-b border-[var(--border-subtle)] py-5 first:pt-0 last:border-0">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <h3 className="folio-heading">{entry.author}</h3>
                <p className="font-serif-cn text-[var(--text-secondary)]">{entry.era} · {entry.work}</p>
              </div>
              <blockquote className="folio-quote mt-3">「{entry.quote}」</blockquote>
              <p className="folio-copy mt-2 text-[var(--text-secondary)]">{entry.significance}</p>
            </article>
          ))}

          {tab === 'timeline' && archive && (
            <ol className="archive-years">
              {archive.biographyTimeline.map((entry) => (
                <li key={entry.year} className="grid gap-x-6 border-b border-[var(--border-subtle)] py-4 first:pt-0 last:border-0 sm:grid-cols-[10rem_1fr]">
                  <div>
                    <span className="font-serif-cn text-[var(--accent-cinnabar)]">{entry.year}</span>
                    <p className="text-[var(--text-secondary)]">{entry.ganzhi}</p>
                  </div>
                  <div>
                    <h3 className="folio-heading">{entry.title}</h3>
                    <p className="folio-copy mt-1">{entry.detail}</p>
                    {milestoneStops[entry.year]&&<div className="years-links">
                      {milestoneStops[entry.year].map(n=><button key={n} type="button" onClick={()=>onJourney(n)}>
                        <i style={{backgroundPosition:paintPosition(n-1)}}/>{names[n-1]} ›
                      </button>)}
                    </div>}
                  </div>
                </li>
              ))}
            </ol>
          )}

          {tab === 'interludes' && historicalSources?.journeyInterludes.map((entry) => (
            <article key={entry.id} className="border-b border-[var(--border-subtle)] py-5 first:pt-0 last:border-0">
              <div className="scene-teaser">
                <i style={{backgroundPosition:paintPosition(({rain:1,tiger:0,snow:15,boat:5,bandit:18,cave:22,volcano:33,hardship:34})[entry.sceneType])}}/>
                <h3 className="folio-heading">{entry.title}</h3>
                {onPreviewInterlude && (
                  <button type="button" className="folio-button" onClick={() => onPreviewInterlude(entry)}>播放</button>
                )}
              </div>
              <p className="mb-2 text-[var(--text-secondary)]">{entry.dateLabel} · {entry.locationSpan}</p>
              <blockquote className="folio-quote">
                「{entry.quote}」<footer className="text-[var(--text-secondary)]">——《{entry.sourceBook}》</footer>
              </blockquote>
              <p className="folio-copy mt-2">{entry.vernacularStory}</p>
            </article>
          ))}

          {tab === 'methodology' && (
            <div className="space-y-6">
              {archive && (
                <section>
                  <h3 className="folio-heading mb-2">传世抄刻源流</h3>
                  {archive.manuscriptTransmission.map((line) => (
                    <p key={line} className="folio-copy mb-2">{line.replace('维基文库公有领域校本', '维基文库所录文本')}</p>
                  ))}
                </section>
              )}
              <section className="folio-rule pt-4">
                <h3 className="folio-heading mb-2">数据与编校说明</h3>
                <p className="folio-copy">游记引文据维基文库所录《徐霞客游记》，途次纪事参照明清文献。</p>
                <p className="folio-copy mt-2">图中位置分为地标定位、县城参考点和大致范围三类。各地坐标及出处见详录的「古今」一栏。</p>
              </section>
              {!citations && (
                <section className="folio-rule pt-4" role="status">
                  <p>{citationsFailed ? '出处载入失败。' : '出处载入中…'}</p>
                  {citationsFailed && <button type="button" className="folio-link px-0" onClick={onRetryCitations}>重试出处</button>}
                </section>
              )}
              {corpus && (
                <section className="folio-rule pt-4">
                  <h3 className="folio-heading mb-2">语料统计</h3>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
                    {[
                      ['古迹', `${corpus.anchorCount} 处`],
                      ['整理篇目', `${corpus.fetchedWikisourceTextsCount} 篇`],
                      ['总字数', `${corpus.fetchedWikisourceTotalChars.toLocaleString()} 字`],
                      ['滇游篇幅', `${corpus.yunnanSharePercent}%`],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-[var(--text-secondary)]">{label}</dt>
                        <dd className="font-serif-cn text-base">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
              {citations && (
                <section className="folio-rule pt-4">
                  <h3 className="folio-heading mb-2">参考出处</h3>
                  <dl>
                    {citations.institutionalAndPublicCitations.map((row) => (
                      <div key={row.metric} className="folio-rule py-3">
                        <dt className="font-semibold">{row.metric}</dt>
                        <dd>{row.value}</dd>
                        <dd className="text-[var(--text-secondary)]">
                          {row.source.replace(/（(?:注：)?本项目[^）]*）/g, '').replace(/统计口径|年谱口径/g, (term) => term === '年谱口径' ? '年谱' : '')}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
