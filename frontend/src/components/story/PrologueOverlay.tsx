import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bookmark, ChevronRight, Map as MapIcon, Menu, Search, X } from 'lucide-react';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import type { AnchorFeature, AppMode } from '../../types/xiake';
import { FullScreen } from '../layout/FullScreen';
import { STORY_ACTS } from './StoryTheater';
import './scroll.css';

interface PrologueOverlayProps {
  audioEnabled: boolean;
  audioLabel: string;
  onAudioChange: (enabled: boolean) => void;
  onPrepare: () => void;
  onEnter: (destination: AppMode, act?: number, stop?: AnchorFeature) => void;
  onClose: () => void;
  onArchive: () => void;
  onSearch: () => void;
  returnFocus?: HTMLElement;
  anchors: AnchorFeature[];
  resume?: AnchorFeature;
  hiddenBehindDialog: boolean;
}

// Anchored to the illustration, independently of the map's actual coordinates.
const sights = [
  { name: '黄山', x: 52.9, y: 36, sequence: 5 },
  { name: '雁荡山', x: 82, y: 39, sequence: 3 },
  { name: '漓江', x: 56, y: 76, sequence: 24 },
] as const;

export function PrologueOverlay({
  audioEnabled, audioLabel, onAudioChange, onPrepare, onEnter, onClose, onArchive, onSearch,
  returnFocus, anchors, resume, hiddenBehindDialog,
}: PrologueOverlayProps) {
  const enterRef = useRef<HTMLButtonElement>(null);
  const [leaving, setLeaving] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const ready = !!anchors.length;
  useDialogFocus(enterRef, ready && !!returnFocus, returnFocus);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const start = (mode: AppMode, act?: number, stop?: AnchorFeature) => {
    if (!ready || leaving) return;
    if (mode !== 'labs') onPrepare();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return onEnter(mode, act, stop);
    setLeaving(true);
    timer.current = window.setTimeout(() => onEnter(mode, act, stop), 420);
  };
  const dismiss = () => { setMenu(false); menuRef.current?.focus(); };
  return (
    <main className="scroll-home" role={returnFocus ? 'dialog' : undefined} inert={hiddenBehindDialog || leaving}
      aria-modal={returnFocus ? true : undefined} aria-label="徐霞客游记扉页" data-leaving={leaving}
      onClick={e => { if (menu && !(e.target as Element).closest('.scroll-head')) setMenu(false); }}>
      <a className="atlas-skip" href="#cover-start" onClick={e => { e.preventDefault(); enterRef.current?.focus(); }}>跳到阅读入口</a>
      <div className="scroll-stage">
        <header className="scroll-head">
          <div className="scroll-logo"><img src="/peaks.svg" alt=""/>霞客舆图</div>
          <nav aria-label="卷首导航" data-open={menu} id="home-nav" onPointerEnter={onPrepare}>
            <button aria-current="page" onClick={() => { dismiss(); enterRef.current?.focus(); }}>卷首</button>
            <button disabled={!ready} onClick={() => start('story', undefined, resume)}>行旅故事</button>
            <button disabled={!ready} onClick={() => start('explore')}>山河舆图</button>
            <button disabled={!ready} onClick={() => start('labs')}>格物考据</button>
            <button onClick={() => { if (menu) dismiss(); onArchive(); }}>典籍年谱</button>
          </nav>
          <div className="scroll-tools">
            <button className="sound-toggle" aria-label={audioEnabled ? '暂停配乐' : '开启配乐'} title={audioLabel}
              aria-pressed={audioEnabled} onClick={() => onAudioChange(!audioEnabled)}>
              <span aria-hidden="true" className="wave">{[6,14,21,11,17,7].map(h => <i key={h} style={{height:h}}/>)}</span>
              <span>{audioEnabled ? audioLabel.split(' · ').at(-1) : '配乐'}</span>
            </button>
            <button aria-label="搜索游记" title="搜索游记  /" onClick={onSearch}><Search size={21}/></button>
            <FullScreen/>
            {returnFocus && <button aria-label="返回阅读" title="返回阅读" onClick={onClose}><X size={21}/></button>}
            <button ref={menuRef} className="scroll-menu" aria-controls="home-nav" aria-expanded={menu} aria-label="主菜单" onClick={() => setMenu(!menu)}>
              {menu ? <X size={22}/> : <Menu size={22}/>}
            </button>
          </div>
        </header>
        <div className="scroll-view">
          <div className="landscape">
            <img className="scroll-painting" src="/assets/scroll.webp" alt="" fetchPriority="high" draggable={false}/>
            <div className="cloud-bank" aria-hidden="true" />
          </div>
          <section className="frontispiece">
            <p className="scroll-author">明 · 徐弘祖 著 <i/> <span>1613 – 1640</span></p>
            <h1><img className="brush-title" src="/assets/title.webp" alt="徐霞客游记" fetchPriority="high" />
              <img className="book-seal" src="/atlas-seal.svg" alt="舆图志" /></h1>
            <p className="scroll-verse">云散日朗，人意山光，俱有喜态。</p>
            <div className="scroll-doors" onPointerEnter={onPrepare} onTouchStart={onPrepare}>
              <button id="cover-start" ref={enterRef} disabled={!ready} data-dialog-focus onClick={() => start('story', 0)}>
                {ready ? '展卷启程' : '载入中…'} <ArrowRight size={20} />
              </button>
              <button disabled={!ready} onClick={() => start('explore')}><MapIcon size={19}/>探索舆图</button>
            </div>
            {resume && resume.properties.sequence > 1 && <button className="last-page" onClick={() => start('story', undefined, resume)}>
              <Bookmark size={15}/>接着读 · {resume.properties.ancientName.split('（')[0]}<ChevronRight size={15}/>
            </button>}
          </section>
          <nav aria-label="画中寻迹" className="painted-stops">
            {sights.map(({name,x,y,sequence}) => {
              const stop = anchors.find(a => a.properties.sequence === sequence);
              return <button key={name} disabled={!stop} className="sight" style={{left:x+'%',top:y+'%'}}
                aria-label={'读' + name + '游记'} onPointerEnter={onPrepare} onClick={() => start('story', undefined, stop)}>
                <span className="sight-label">{name}</span><i/>
                <span className="sight-note">{stop?.properties.year} · {stop?.properties.essayTitle}<ArrowRight size={15}/></span>
              </button>;
            })}
          </nav>
        </div>
        <nav className="cover-chapters" aria-label="分卷阅读" onPointerEnter={onPrepare}>
          {STORY_ACTS.map((act, i) => (
            <button key={act.id} disabled={!ready} onClick={() => start('story', i)} aria-label={'卷' + act.numeral + ' ' + act.title + ' ' + act.years}>
              <span className="chapter-print" data-print={i} aria-hidden="true"/>
              <span className="chapter-words"><span>卷{act.numeral}</span><strong>{act.title}</strong><small>{act.years}</small></span>
              <ChevronRight size={15} strokeWidth={1.4}/>
            </button>
          ))}
        </nav>
      </div>
    </main>
  );
}
