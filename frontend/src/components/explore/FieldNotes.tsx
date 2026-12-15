import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ExternalLink, Film, WifiOff, X } from 'lucide-react';
import type { AnchorFeature } from '../../types/xiake';
import notes from '../../state/fieldNotes.json';
import './fieldNotes.css';

export const noteFor = (id: string) => notes[id as keyof typeof notes];

export function ThenAndNow({ anchor, onFilm }: { anchor: AnchorFeature; onFilm: () => void }) {
  const p = anchor.properties;
  const note = noteFor(p.id);
  if (!note) return null;
  return (
    <section className="field-note">
      <h3>{note.theme}</h3>
      <dl>
        <dt><b>昔</b>{p.year} 年 · {p.ancientName.split('（')[0]}</dt>
        <dd>{note.past}</dd>
        <dt><b>今</b>{p.modernName.split('（')[0]}</dt>
        <dd>{note.present}</dd>
      </dl>
      <button type="button" onClick={onFilm} className="field-screen">
        <Film size={20} /><span><small>哔哩哔哩 · {note.scope}影像</small>{note.label}</span>▶
      </button>
    </section>
  );
}

export function StationFilm({ anchor, onClose, returnFocus }: { anchor: AnchorFeature; onClose: () => void; returnFocus?: HTMLElement }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [attempt, retry] = useState(0);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [loading, setLoading] = useState(true);
  const p = anchor.properties;
  const note = noteFor(p.id);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => {
      dialog.close();
      requestAnimationFrame(() => {
        if (!dialog.isConnected && document.activeElement === document.body)
          returnFocus?.focus({ preventScroll: true });
      });
    };
  }, [returnFocus]);
  useEffect(() => {
    const sync = () => { setOffline(!navigator.onLine); setLoading(true); };
    window.addEventListener('offline', sync);
    window.addEventListener('online', sync);
    return () => {
      window.removeEventListener('offline', sync);
      window.removeEventListener('online', sync);
    };
  }, []);

  return (
    <dialog ref={ref} aria-labelledby="movie-title" className="station-screen scroll-parchment"
      onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <article>
        <header>
          <div><small>行旅影像　/　第 {p.sequence} 站　·　{note.scope}影像</small>
            <h2 id="movie-title">{note.label}</h2></div>
          <button type="button" aria-label="关闭影像" onClick={onClose}><X /></button>
        </header>
        <div className="station-player">
          {offline ? <span role="status"><WifiOff /> 已离线，联网后可观看</span> :
            <>
            {loading && <span role="status">正在连接哔哩哔哩…</span>}
            <iframe key={attempt} onLoad={() => setLoading(false)} title={note.label + ' · 哔哩哔哩播放器'}
              src={'https://player.bilibili.com/player.html?bvid=' + note.bvid + '&page=1&danmaku=0&autoplay=1'}
              allow="autoplay; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
            </>}
        </div>
        <footer>
          <div><span>如未自动播放，请点画面中的播放键</span>
            <a target="_blank" rel="noopener" href={'https://www.bilibili.com/video/' + note.bvid + '/'}>在 B 站打开 <ExternalLink size={14}/></a>
            <button type="button" disabled={offline} onClick={() => { setLoading(true); retry(n => n + 1); }}>重载播放器</button>
          </div>
          <p><b>{p.year} 年</b>　{note.past}</p><p><b>今日</b>　{note.present}</p>
        </footer>
      </article>
    </dialog>
  );
}
