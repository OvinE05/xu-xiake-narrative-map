import { Maximize, Minimize } from 'lucide-react';
import { useEffect, useState } from 'react';

export function FullScreen() {
  const [full, setFull] = useState(!!document.fullscreenElement);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  if (!document.fullscreenEnabled) return null;
  const label = full ? '退出全屏' : '全屏展示';
  return <button className="full-screen" type="button" aria-label={label} title={label} onClick={async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { setFailed(true); window.setTimeout(() => setFailed(false), 2500); }
  }}>
    {full ? <Minimize size={19}/> : <Maximize size={19}/>}
    {failed && <span role="status">浏览器未允许全屏</span>}
  </button>;
}
