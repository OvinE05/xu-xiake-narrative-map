import { useEffect, useRef, useState } from 'react';
import { Sparkles, Download, X } from 'lucide-react';
import type { AnchorFeature, UiTheme } from '../../types/xiake';

interface XiakePosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  anchors: AnchorFeature[];
  stampedIds: string[];
  activeAnchor: AnchorFeature;
  uiTheme: UiTheme;
}

export function XiakePosterModal({
  isOpen,
  onClose,
  anchors,
  stampedIds,
  activeAnchor,
  uiTheme,
}: XiakePosterModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [travelerName, setTravelerName] = useState('当代行旅者');
  const [selectedQuoteId, setSelectedQuoteId] = useState(activeAnchor.properties.id);
  const [posterStyle, setPosterStyle] = useState<UiTheme>(uiTheme);

  useEffect(() => {
    setSelectedQuoteId(activeAnchor.properties.id);
  }, [activeAnchor]);

  useEffect(() => {
    setPosterStyle(uiTheme);
  }, [uiTheme]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const quoteAnchor = anchors.find((a) => a.properties.id === selectedQuoteId) || activeAnchor;

  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 720;
    const H = 1040;
    canvas.width = W;
    canvas.height = H;

    const isWoodblock = posterStyle === 'ming-woodblock';

    const drawPoster = (chibiImg?: HTMLImageElement, panoImg?: HTMLImageElement) => {
      ctx.fillStyle = isWoodblock ? '#FAF6ED' : '#F3EAD7';
      ctx.fillRect(0, 0, W, H);

      if (panoImg) {
        ctx.save();
        ctx.globalAlpha = isWoodblock ? 0.16 : 0.24;
        ctx.drawImage(panoImg, 28, 28, W - 56, 320);
        const fade = ctx.createLinearGradient(0, 28, 0, 350);
        fade.addColorStop(0, isWoodblock ? 'rgba(250,246,237,0.35)' : 'rgba(243,234,215,0.35)');
        fade.addColorStop(1, isWoodblock ? 'rgba(250,246,237,1.0)' : 'rgba(243,234,215,1.0)');
        ctx.globalAlpha = 1;
        ctx.fillStyle = fade;
        ctx.fillRect(28, 28, W - 56, 322);
        ctx.restore();
      }

      // 明代刻本双边装裱框
      ctx.strokeStyle = isWoodblock ? '#1B1612' : '#5E5040';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(28, 28, W - 56, H - 56);
      ctx.strokeStyle = isWoodblock ? '#8F7655' : '#A89274';
      ctx.lineWidth = 1;
      ctx.strokeRect(38, 38, W - 76, H - 76);

      // 朱砂四角书帧
      ctx.strokeStyle = '#9E2A22';
      ctx.lineWidth = 2.5;
      const cornerLen = 18;
      [
        [38, 38, 1, 1],
        [W - 38, 38, -1, 1],
        [38, H - 38, 1, -1],
        [W - 38, H - 38, -1, -1],
      ].forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * cornerLen);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + dx * cornerLen, cy);
        ctx.stroke();
      });

      ctx.fillStyle = '#28594B';
      ctx.font = '600 18px "Noto Sans SC", sans-serif';
      ctx.fillText(
        isWoodblock ? '徐霞客游记 · 明刻广舆图版' : '徐霞客游记 · 馆藏绢本青绿舆图',
        64,
        84
      );

      ctx.fillStyle = '#221A13';
      ctx.font = '900 46px "Noto Serif SC", serif';
      ctx.fillText('霞客行迹签', 64, 146);

      ctx.fillStyle = '#4E4032';
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.fillText(
        `1613 — 1640 · ${quoteAnchor.properties.year} · ${quoteAnchor.properties.ancientName.split('（')[0]}`,
        64,
        186
      );

      // 绘制 Q 版徐霞客小立绘
      if (chibiImg) {
        const aspect = chibiImg.width / chibiImg.height;
        const drawH = 260;
        const drawW = drawH * aspect;
        ctx.drawImage(chibiImg, W - drawW - 58, 315, drawW, drawH);
      }

      // 古典引文笺注卡
      ctx.fillStyle = isWoodblock ? '#F1EADA' : 'rgba(239, 229, 208, 0.85)';
      ctx.fillRect(64, 252, 378, 326);
      ctx.strokeStyle = '#B5A78E';
      ctx.lineWidth = 1;
      ctx.strokeRect(64, 252, 378, 326);

      ctx.fillStyle = '#9E2A22';
      ctx.fillRect(64, 252, 5, 326);

      ctx.fillStyle = '#221A13';
      ctx.font = '600 22px "Noto Serif SC", serif';
      const quote = `「${quoteAnchor.properties.originalQuote.slice(0, 74)}${
        quoteAnchor.properties.originalQuote.length > 74 ? '…' : ''
      }」`;

      let line = '';
      let y = 304;
      const maxWidth = 326;
      for (const ch of quote) {
        const test = line + ch;
        if (ctx.measureText(test).width > maxWidth) {
          ctx.fillText(line, 88, y);
          line = ch;
          y += 37;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, 88, y);

      ctx.fillStyle = '#4E4032';
      ctx.font = '500 16px "Noto Sans SC", sans-serif';
      ctx.fillText(`—— ${quoteAnchor.properties.essayTitle}`, 88, 550);

      // 行迹点亮统计框
      ctx.fillStyle = '#FAF5E8';
      ctx.fillRect(64, 626, W - 128, 224);
      ctx.strokeStyle = '#8F7655';
      ctx.strokeRect(64, 626, W - 128, 224);

      ctx.fillStyle = '#4E4032';
      ctx.font = '500 17px "Noto Sans SC", sans-serif';
      ctx.fillText(`行旅同行人：${travelerName || '当代行旅者'}`, 90, 672);

      ctx.fillStyle = '#221A13';
      ctx.font = '700 30px "Noto Serif SC", serif';
      ctx.fillText(`已点亮 ${Math.max(1, stampedIds.length)} / ${anchors.length} 处霞客足迹`, 90, 722);

      ctx.fillStyle = '#28594B';
      ctx.font = '500 17px "Noto Sans SC", sans-serif';
      ctx.fillText(`本签锚点：${quoteAnchor.properties.modernName}`, 90, 766);

      ctx.fillStyle = '#4E4032';
      ctx.font = '400 15px "JetBrains Mono", monospace';
      ctx.fillText(
        `坐标 ${quoteAnchor.geometry.coordinates[0].toFixed(3)}°E, ${quoteAnchor.geometry.coordinates[1].toFixed(3)}°N · 海拔 ${quoteAnchor.properties.elevationMeters ?? '—'}m`,
        90,
        802
      );

      // 36 枚足迹印阵
      const gridX = 480;
      const gridY = 660;
      anchors.slice(0, 36).forEach((a, i) => {
        const col = i % 9;
        const row = Math.floor(i / 9);
        const sx = gridX + col * 16;
        const sy = gridY + row * 16;
        const lit = stampedIds.includes(a.properties.id) || a.properties.id === quoteAnchor.properties.id;
        ctx.fillStyle = lit ? '#9E2A22' : '#E2D6BE';
        ctx.fillRect(sx, sy, 11, 11);
      });
      ctx.fillStyle = '#766552';
      ctx.font = '400 11px "Noto Sans SC", sans-serif';
      ctx.fillText('三十六处考订足迹印阵', gridX, 742);

      // 朱砂方印落款
      ctx.fillStyle = '#9E2A22';
      ctx.fillRect(W - 178, 886, 110, 82);
      ctx.strokeStyle = '#FAF5E8';
      ctx.lineWidth = 2;
      ctx.strokeRect(W - 172, 892, 98, 70);
      ctx.fillStyle = '#FAF5E8';
      ctx.font = '700 22px "Noto Serif SC", serif';
      ctx.fillText('朝碧海', W - 158, 922);
      ctx.fillText('暮苍梧', W - 158, 950);

      ctx.fillStyle = '#4E4032';
      ctx.font = '500 15px "Noto Sans SC", sans-serif';
      ctx.fillText('「丈夫当朝碧海而暮苍梧」 · 维基文库公有领域底本考订', 64, 942);
    };

    const loadImg = (src: string) =>
      new Promise<HTMLImageElement | undefined>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(undefined);
        img.src = src;
      });

    Promise.all([loadImg('/assets/xu_xiake_q.png'), loadImg('/assets/prologue_panorama.png')]).then(
      ([chibiImg, panoImg]) => drawPoster(chibiImg, panoImg)
    );
  }, [isOpen, quoteAnchor, travelerName, stampedIds, anchors, posterStyle]);

  if (!isOpen) return null;

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `霞客行迹签_${quoteAnchor.properties.ancientName.split('（')[0]}.png`;
    a.click();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="生成我的霞客行迹签藏书票"
      className="fixed inset-0 z-50 bg-[#1C1610]/68 flex items-center justify-center p-4 overscroll-contain"
    >
      <div className="paper-panel-solid atlas-frame modal-enter w-full max-w-4xl max-h-[90vh] flex flex-col md:flex-row overflow-hidden">
        <div className="md:w-1/2 bg-[var(--bg-subtle)] p-5 flex items-center justify-center overflow-auto">
          <canvas
            ref={canvasRef}
            className="w-full max-w-[330px] h-auto shadow-xl rounded-[4px] border border-[var(--border-strong)]"
          />
        </div>

        <div className="md:w-1/2 p-5 sm:p-6 flex flex-col justify-between gap-4 overflow-y-auto scroll-parchment">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-cinnabar)]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>古籍藏书票 · 分享签</span>
                </div>
                <h3 className="font-serif-cn text-xl font-bold text-[var(--text-primary)] mt-1">
                  我的《霞客行迹签》
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭行迹签弹窗"
                className="tactile-press p-1.5 rounded-[4px] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[var(--text-secondary)]">装裱版式</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPosterStyle('antique-silk')}
                  className={`tactile-press py-2 px-3 rounded-[4px] border text-xs font-medium cursor-pointer ${
                    posterStyle === 'antique-silk'
                      ? 'bg-[var(--text-primary)] text-[#FAF5E8] border-[var(--text-primary)] font-semibold'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                  }`}
                >
                  馆藏绢本青绿版
                </button>
                <button
                  type="button"
                  onClick={() => setPosterStyle('ming-woodblock')}
                  className={`tactile-press py-2 px-3 rounded-[4px] border text-xs font-medium cursor-pointer ${
                    posterStyle === 'ming-woodblock'
                      ? 'bg-[var(--text-primary)] text-[#FAF5E8] border-[var(--text-primary)] font-semibold'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                  }`}
                >
                  明刻广舆图版
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="poster-name" className="block text-xs font-semibold text-[var(--text-secondary)]">
                署名落款
              </label>
              <input
                id="poster-name"
                type="text"
                maxLength={14}
                value={travelerName}
                onChange={(e) => setTravelerName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-[4px] text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="poster-quote" className="block text-xs font-semibold text-[var(--text-secondary)]">
                选择游记名句与古迹锚点
              </label>
              <select
                id="poster-quote"
                value={selectedQuoteId}
                onChange={(e) => setSelectedQuoteId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-[4px] text-[var(--text-primary)]"
              >
                {anchors.map((a) => (
                  <option key={a.properties.id} value={a.properties.id}>
                    {a.properties.year} · {a.properties.ancientName}（{a.properties.essayTitle}）
                  </option>
                ))}
              </select>
            </div>

            <div className="p-3 rounded-[4px] telemetry-card text-xs text-[var(--text-secondary)] leading-relaxed">
              当前已点亮 <strong className="text-[var(--accent-cinnabar)]">{stampedIds.length}</strong> /{' '}
              {anchors.length} 处行迹印记。在“舆图考索”或“详览抽屉”中点击「盖印收藏」，海报右下方 36 枚印阵将同步点亮。
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownload}
            className="tactile-press w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[5px] bg-[var(--accent-cinnabar)] hover:bg-[var(--accent-cinnabar-hover)] text-[#FAF5E8] font-semibold text-sm cursor-pointer min-h-[46px]"
          >
            <Download className="w-4 h-4" />
            <span>保存高清《霞客行迹签》PNG 藏书票</span>
          </button>
        </div>
      </div>
    </div>
  );
}
