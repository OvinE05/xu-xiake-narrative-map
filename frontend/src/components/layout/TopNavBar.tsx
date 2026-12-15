import { useEffect, useRef } from 'react';
import { FullScreen } from "./FullScreen";
import { Search, BookOpen, Map, Compass, LibraryBig, SlidersHorizontal, Music2, Volume2, Stamp, X } from 'lucide-react';
import type { AppMode, UiTheme } from '../../types/xiake';

import { SCORES, TRACKS, type MusicChoice } from '../../state/music';
import type { MusicControls } from '../../hooks/useAmbienceAudio';

interface TopNavBarProps {
  mode: AppMode;
  onSearch: () => void;
  onChangeMode: (m: AppMode) => void;
  uiTheme: UiTheme;
  onToggleTheme: () => void;
  reliefEnabled: boolean;
  onToggleRelief: () => void;
  interludeEnabled: boolean;
  onToggleInterlude: () => void;
  music: MusicControls;
  travelEnabled: boolean;
  onToggleTravel: () => void;
  stampedCount: number;
  posterDisabled: boolean;
  settingsOpen: boolean;
  onSettingsOpenChange: (open: boolean) => void;
  onOpenPoster: () => void;
  onOpenCitations: () => void;
  onReplayPrologue: () => void;
}

export function TopNavBar({
  mode,
  onSearch, onChangeMode,
  uiTheme,
  onToggleTheme,
  reliefEnabled,
  onToggleRelief,
  interludeEnabled,
  onToggleInterlude,
  music,
  travelEnabled,
  onToggleTravel,
  stampedCount,
  posterDisabled,
  settingsOpen,
  onSettingsOpenChange,
  onOpenPoster,
  onOpenCitations,
  onReplayPrologue,
}: TopNavBarProps) {
  const title = SCORES[music.track];
  const musicLabel = music.status === 'failed' ? '配乐载入失败，点击重试'
    : music.enabled ? '暂停配乐《' + title.name + '》' : '开启配乐《' + title.name + '》';
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !settingsRef.current?.contains(event.target)) {
        onSettingsOpenChange(false);
      }
    };
    document.addEventListener('pointerdown', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
    };
  }, [settingsOpen, onSettingsOpenChange]);

  const modes = [['story', '行纪', BookOpen], ['explore', '舆图', Map], ['labs', '考据', Compass]] as const;
  const archive = <button type="button" onClick={() => { onSettingsOpenChange(false); onOpenCitations(); }}>
    <LibraryBig size={17} /> 典籍
  </button>;
  const poster = <button type="button" disabled={posterDisabled} onClick={() => { onSettingsOpenChange(false); onOpenPoster(); }}>
    <Stamp size={17} /> 行迹签 <span className="stamp-count">{stampedCount}</span>
  </button>;

  return (
    <header data-occupied="top" className="atlas-header paper-panel fixed z-50">
      <button type="button" data-atlas-focus onClick={onReplayPrologue} aria-label="徐霞客游记，回到扉页" title="回到扉页" className="atlas-mark">
        <img className="mini-brush" src="/assets/title.webp" alt="徐霞客游记"/><img className="imprint" width="120" height="400" src="/atlas-seal.svg" alt="" />
      </button>
      <nav aria-label="主导航" className="atlas-modes">
        {modes.map(([id, label, Icon]) => (
          <button key={id} type="button" aria-current={id === mode ? 'page' : undefined}
            onClick={() => onChangeMode(id)}><Icon size={17} />{label}</button>
        ))}
      </nav>
      <div className="atlas-actions">
        <div className="header-links">{archive}{poster}</div>
        <button type="button" aria-label="搜索游记" title="搜索游记  /" className="find-icon" onClick={onSearch}><Search size={18}/></button>
        <button type="button" className="quick-music" title={musicLabel} aria-label={musicLabel}
          aria-pressed={music.enabled} data-status={music.status} onClick={() => music.toggleAudio()}>
          {music.enabled ? <span className="playing-bars" aria-hidden="true"><i/><i/><i/><i/></span> : <Music2 size={17} />}
          <span>{music.status === 'failed' ? '重试' : music.enabled ? title.name : '配乐'}</span>
        </button>
        <div ref={settingsRef} className="relative" onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) onSettingsOpenChange(false);
        }}>
          <button id="atlas-settings-trigger" type="button" aria-expanded={settingsOpen}
            aria-label="配乐与图面设置" aria-controls={settingsOpen ? 'atlas-settings' : undefined}
            onClick={() => onSettingsOpenChange(!settingsOpen)}>
            {settingsOpen ? <X size={19} /> : <SlidersHorizontal size={18} />}
            <span className="hidden lg:inline">设置</span>
          </button>
          {settingsOpen && (
            <div id="atlas-settings" tabIndex={-1} className="paper-panel-solid scroll-parchment">
              <div className="compact-links">{archive}{poster}</div>
              <div className="extra-actions"><button type="button" onClick={()=>{ onSettingsOpenChange(false); onSearch(); }}><Search size={16}/>搜索游记</button><FullScreen/></div>
              <section className="music-section" aria-label="行旅配乐">
                <div className="music-line">
                  <label htmlFor="music-enabled">行旅配乐</label>
                  <input id="music-enabled" type="checkbox" className="edition-switch" checked={music.enabled}
                    onChange={() => music.toggleAudio()} />
                </div>
                <label className="music-mode">
                  <span className="sr-only">选择配乐</span>
                  <select value={music.choice} onChange={e => music.choose(e.target.value as MusicChoice)}>
                    <option value="auto">随景换曲</option>
                    {TRACKS.map(key => <option key={key} value={key}>{SCORES[key].name}　{SCORES[key].instruments}</option>)}
                  </select>
                </label>
                <p role="status" className="music-credit">
                  {music.status === 'failed' ? '载入失败，请重新开启配乐' :
                    (music.status === 'loading' ? '载入中' : '《' + title.name + '》') + '　' + title.instruments}
                </p>
                <label className="music-line music-volume">
                  <Volume2 size={17} />
                  <input aria-label="配乐音量" type="range" min={1} max={100} value={music.volume}
                    onChange={e => music.setVolume(Number(e.target.value))} />
                  <span>{music.volume}%</span>
                </label>
              </section>
              <div className="flex py-2 justify-around folio-rule">
                {(['antique-silk', 'ming-woodblock'] as const).map((style, i) =>
                  <button key={style} type="button" className="folio-tab theme-tab"
                    aria-pressed={uiTheme === style} onClick={() => uiTheme !== style && onToggleTheme()}>
                    {i ? '墨本' : '绢本'}
                  </button>)}
              </div>
              {([
                ['山川晕渲', reliefEnabled, onToggleRelief],
                ['行进动画', travelEnabled, onToggleTravel],
                ['途次见闻提示', interludeEnabled, onToggleInterlude],
              ] as const).map(([label, enabled, toggle]) => (
                <label key={label} className="folio-rule flex min-h-12 cursor-pointer items-center justify-between gap-3">
                  {label}
                  <input type="checkbox" className="edition-switch" checked={enabled} onChange={toggle} />
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
