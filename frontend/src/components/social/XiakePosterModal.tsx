import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { Download, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { AnchorFeature, UiTheme } from '../../types/xiake';

import { drawPoster, HEIGHT, SERIF, WIDTH, type Provinces } from './posterArt';
import { useAtlasData } from '../../hooks/useAtlasData';

interface XiakePosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  returnFocus?: HTMLElement;
  anchors: AnchorFeature[];
  stampedIds: string[];
  activeAnchor: AnchorFeature;
  uiTheme: UiTheme;
}

export function XiakePosterModal({
  isOpen,
  onClose,
  returnFocus,
  anchors,
  stampedIds,
  activeAnchor,
  uiTheme,
}: XiakePosterModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewScroll = useRef<HTMLDivElement>(null);
  const editOffset = useRef(0);
  const [travelerName, setTravelerName] = useState('当代行旅者');
  const [selectedQuoteId, setSelectedQuoteId] = useState(activeAnchor.properties.id);
  const [posterStyle, setPosterStyle] = useState<UiTheme>(uiTheme);
  const [previewReady, setPreviewReady] = useState(false);
  const [enlarged, setEnlarged] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const provinces = useAtlasData<Provinces>('/data/china_provinces.geojson', isOpen);
  const [landscape, setLandscape] = useState<HTMLImageElement>();
  useEffect(() => {
    if (!isOpen) return;
    const img = new Image();
    img.onload = () => setLandscape(img);
    img.onerror = () => {
      img.onerror = () => setError('山水图载入失败');
      img.src = '/assets/prologue_panorama.png';
    };
    img.src = '/assets/scroll.webp';
    return () => { img.onload = img.onerror = null; };
  }, [isOpen, retry]);

  useEffect(() => {
    setSelectedQuoteId(activeAnchor.properties.id);
  }, [activeAnchor]);

  useEffect(() => {
    setPosterStyle(uiTheme);
  }, [uiTheme]);

  const close = useRef<HTMLButtonElement>(null);
  useDialogFocus(close, isOpen, returnFocus);

  useLayoutEffect(() => {
    if (previewScroll.current) previewScroll.current.scrollTop = enlarged ? 0 : editOffset.current;
  }, [enlarged]);

  const quoteAnchor = anchors.find((a) => a.properties.id === selectedQuoteId) || activeAnchor;

  useEffect(() => {
    setPreviewReady(false);
    if (!isOpen || !landscape || (!provinces.data && !provinces.failed)) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) { setError('画布不可用'); return; }
    let cancelled = false;
    const paint = async () => {
      setError('');
      const p = quoteAnchor.properties;
      const samples = [
        p.originalQuote + p.essayTitle + p.modernName + '徐霞客落印初展舆图县域参考约略区段处',
        (travelerName || '当代行旅者') + '藏',
        '霞客行迹签山河在望行迹留存' + p.ancientName,
      ];
      // 只等待本页需要的字形，弱网时仍能用本地宋体导出。
      const fonts = Promise.allSettled(samples.map((sample, i) => document.fonts.load((500 + i * 100) + ' 32px ' + SERIF, sample)));
      await Promise.race([fonts, new Promise((resolve) => window.setTimeout(resolve, 1500))]);
      if (cancelled) return;
      drawPoster(ctx, posterStyle, quoteAnchor, anchors, stampedIds, travelerName, landscape, provinces.data ?? undefined);
      setPreviewReady(true);
    };
    const frame = requestAnimationFrame(() => {
      paint().catch(() => { if (!cancelled) setError('行迹签绘制失败'); });
    });
    return () => { cancelled = true; cancelAnimationFrame(frame); };
  }, [isOpen, quoteAnchor, travelerName, stampedIds, anchors, posterStyle, landscape, provinces.data, provinces.failed]);

  if (!isOpen) return null;

  const handleDownload = () => {
    if (!previewReady) return;
    canvasRef.current?.toBlob((blob) => {
      if (!blob) { setError('导出失败，请重试'); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '霞客行迹签_' + quoteAnchor.properties.ancientName.split('（')[0] + '.png';
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="poster-heading"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[rgb(31_25_20/66%)] p-3 sm:p-5">
      <div className="paper-panel-solid modal-enter flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden [&_button]:min-h-11">
        <header className="flex shrink-0 items-center justify-between px-4 py-1 sm:px-7">
          <h2 id="poster-heading" className="font-serif-cn text-xl font-bold text-[var(--geo-mountain)]">霞客行迹签</h2>
          <button type="button" ref={close} data-dialog-focus onClick={onClose} aria-label="关闭行迹签" className="folio-close"><X size={18} /></button>
        </header>
        <div ref={previewScroll} className={`folio-rule grid min-h-0 grid-cols-1 overflow-auto scroll-parchment ${enlarged ? '' : 'md:grid-cols-2'}`}>
          <div className="grid min-w-0 grid-cols-1 place-items-center bg-[var(--bg-elevated)] p-3 sm:p-5">
            <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} role="img" aria-label="霞客行迹签预览"
              className={`h-auto min-w-0 w-full border border-[var(--border-subtle)] shadow-md ${enlarged ? 'max-w-full' : 'max-w-[min(253px,33dvh)] md:max-w-[min(320px,41dvh)]'}`} />
          </div>
          <div hidden={enlarged} className="min-w-0 space-y-3 px-4 py-4 sm:space-y-5 sm:px-7">
            <div>
              <div className="text-[var(--text-secondary)]">版式</div>
              <div className="flex border-b border-[var(--border-subtle)]">
                {([['antique-silk', '绢本'], ['ming-woodblock', '墨本']] as const).map(([style, label]) => (
                  <button key={style} type="button" aria-pressed={posterStyle === style} className="folio-tab px-4"
                    onClick={() => setPosterStyle(style)}>{label}</button>
                ))}
              </div>
            </div>
            <label htmlFor="poster-name" className="block text-[var(--text-secondary)]">
              落款
              <input id="poster-name" type="text" maxLength={14} value={travelerName} onChange={(event) => setTravelerName(event.target.value)}
                className="mt-1 block min-h-11 w-full border border-[var(--border-strong)] bg-[var(--bg-input)] px-2 text-base text-[var(--text-primary)]" />
            </label>
            <label htmlFor="poster-quote" className="block text-[var(--text-secondary)]">
              古迹与引文
              <select id="poster-quote" value={selectedQuoteId} onChange={(event) => setSelectedQuoteId(event.target.value)}
                className="mt-1 block min-h-11 w-full border border-[var(--border-strong)] bg-[var(--bg-input)] px-2 text-base text-[var(--text-primary)]">
                {anchors.map((anchor) => (
                  <option key={anchor.properties.id} value={anchor.properties.id}>{anchor.properties.year} · {anchor.properties.ancientName}</option>
                ))}
              </select>
            </label>
            <p className="text-[var(--text-secondary)]">
              {stampedIds.length ? `朱点标出已盖印的 ${stampedIds.length} 处古迹。` : '在行纪里盖印，落印处就会出现在签上。'}
              墨圈标出引文所在。
            </p>
          </div>
        </div>
        {error && <p role="alert" className="px-4">{error} {!landscape && <button className="folio-link" type="button"
          onClick={() => { setError(''); setRetry((n) => n + 1); }}>重试</button>}</p>}
        <footer className="folio-rule flex shrink-0 flex-wrap items-center justify-between gap-1 px-3 py-2 sm:px-7">
          <button type="button" aria-pressed={enlarged} onClick={() => {
            if (!enlarged) editOffset.current = previewScroll.current?.scrollTop ?? 0;
            setEnlarged(!enlarged);
          }} className="folio-link inline-flex items-center gap-1">
            {enlarged ? <ZoomOut size={16} /> : <ZoomIn size={16} />}{enlarged ? '返回编辑' : '放大预览'}
          </button>
          <span className="ml-auto mr-4 hidden text-sm text-[var(--text-secondary)] sm:block">PNG · {WIDTH} × {HEIGHT}</span>
          <button type="button" onClick={handleDownload} disabled={!previewReady} className="folio-primary gap-2">
            <Download size={16} aria-hidden="true" /> {previewReady || error ? '下载行迹签' : '绘制中…'}
          </button>
        </footer>
      </div>
    </div>
  );
}
