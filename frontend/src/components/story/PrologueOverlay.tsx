import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Volume2 } from 'lucide-react';

interface PrologueOverlayProps {
  onEnter: (withAudio: boolean) => void;
}

export function PrologueOverlay({ onEnter }: PrologueOverlayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const startedRef = useRef(false);
  const [stamping, setStamping] = useState(false);
  const [audioOptIn, setAudioOptIn] = useState(true);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.prologue-reveal', {
        opacity: 0,
        y: 14,
        duration: 0.55,
        stagger: 0.07,
        ease: 'power3.out',
      });
    }, containerRef);
    return () => ctx.revert();
  }, []);

  const handleStart = useCallback((withAudio: boolean) => {
    if (startedRef.current) return;
    startedRef.current = true;
    setStamping(true);
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !containerRef.current) {
      onEnter(withAudio);
      return;
    }
    gsap.to(containerRef.current, {
      opacity: 0,
      scale: 1.02,
      duration: 0.5,
      ease: 'power2.inOut',
      onComplete: () => onEnter(withAudio),
    });
  }, [onEnter]);

  useEffect(() => {
    if (stamping) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleStart(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stamping, handleStart]);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="序幕：徐霞客游记历史地理古舆图"
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#F3EAD7] text-[#221A13]"
    >
      {/* 全景青绿山水绢本画卷背景 */}
      <img
        src="/assets/prologue_panorama.png"
        alt="徐霞客行旅山水长卷"
        className="absolute inset-0 w-full h-full object-cover object-right-bottom opacity-60 sepia-[0.14] contrast-105 select-none pointer-events-none"
      />

      {/* 宣纸留白渐变遮罩：左侧清晰承托书卷图文，右侧透出万里青绿群峰 */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(102deg, rgba(243,234,215,0.97) 0%, rgba(243,234,215,0.90) 46%, rgba(243,234,215,0.48) 76%, rgba(243,234,215,0.72) 100%)',
        }}
      />

      {/* 明代古籍四周双边刻本画框 */}
      <div className="pointer-events-none fixed inset-3 sm:inset-5 border border-[#8F7655] rounded-[4px] z-10">
        <div className="absolute inset-[4px] border border-[#8F7655]/45 rounded-[2px]" />
      </div>

      {/* 桌面端右侧：Q版徐霞客徽像 + 竖排泥金题签 */}
      <div className="hidden lg:flex flex-col items-center gap-4 fixed right-12 top-1/2 -translate-y-1/2 z-10 pointer-events-none select-none">
        <div className="p-4 rounded-[6px] bg-[#FAF5E8]/94 woodblock-frame flex flex-col items-center gap-3 shadow-xl">
          <img
            src="/assets/xu_xiake_q.png"
            alt="Q版明代旅人徐霞客"
            className="w-24 h-24 object-contain xiake-q-bob-gentle drop-shadow-sm"
          />
          <div className="flex items-start gap-2.5 pt-1 border-t border-[#CBB99B]">
            <span className="px-1 py-1.5 rounded-[2px] bg-[#9E2A22] text-[#FAF5E8] font-serif-cn text-[11px] font-bold writing-vertical-rl">
              朝碧海
            </span>
            <span className="font-serif-cn text-sm tracking-[0.35em] text-[#221A13] font-semibold writing-vertical-rl">
              明徐弘祖萬里遐征輿圖
            </span>
          </div>
        </div>
      </div>

      {/* 顶部年代刻章与直入按钮 */}
      <header className="relative z-10 flex items-center justify-between px-7 sm:px-12 pt-7 sm:pt-9">
        <div className="flex items-center gap-3 prologue-reveal">
          <span className="px-2.5 py-1 rounded-[3px] border border-[#9E2A22] bg-[#9E2A22]/10 text-[#9E2A22] font-serif-cn text-xs font-bold">
            明 · 万历癸丑至崇祯庚辰
          </span>
          <span className="text-xs tracking-[0.14em] text-[#4E4032] hidden sm:inline font-serif-cn">
            1613 — 1640 · 三十四载山河实录
          </span>
        </div>

        <button
          type="button"
          onClick={() => handleStart(false)}
          className="tactile-press prologue-reveal px-3.5 py-2 text-xs font-medium text-[#221A13] hover:bg-[#EFE5D0] border border-[#8F7655] bg-[#FAF5E8] rounded-[4px] cursor-pointer min-h-[40px] shadow-xs"
        >
          跳过序幕 · 直入古舆图
        </button>
      </header>

      {/* 主叙事排印区 */}
      <main className="relative z-10 max-w-2xl px-7 sm:px-12 my-auto py-8">
        <h1 className="prologue-reveal font-serif-cn text-5xl sm:text-6xl md:text-[4.25rem] font-black tracking-tight text-[#221A13] leading-[1.08]">
          徐霞客游记
          <span className="block text-lg sm:text-2xl font-bold text-[#28594B] mt-4 tracking-wide">
            明代刻本 · 历史地理与实证游历古舆图
          </span>
        </h1>

        <blockquote className="prologue-reveal mt-7 pl-4 border-l-3 border-[#9E2A22] bg-[#FAF5E8]/85 py-3 pr-4 rounded-r-[4px] space-y-2 max-w-xl shadow-xs">
          <p className="font-serif-cn text-lg sm:text-xl text-[#221A13] leading-relaxed font-medium">
            「癸丑之三月晦，自寧海出西門。雲散日朗，人意山光，俱有喜態。」
          </p>
          <footer className="text-xs sm:text-sm text-[#4E4032]">
            ——《遊天台山日記》1613年5月19日（今中国旅游日发祥之始）
          </footer>
        </blockquote>

        {/* 三项史料考订概况 */}
        <div className="prologue-reveal mt-7 flex flex-wrap gap-3 text-xs">
          <div className="px-4 py-2.5 rounded-[5px] bg-[#FAF5E8] border border-[#8F7655] flex items-center gap-2.5 shadow-xs">
            <span className="font-mono-num font-bold text-[#9E2A22] text-base">36</span>
            <span className="text-[#4E4032] font-medium">处古今考订名胜</span>
          </div>
          <div className="px-4 py-2.5 rounded-[5px] bg-[#FAF5E8] border border-[#8F7655] flex items-center gap-2.5 shadow-xs">
            <span className="font-mono-num font-bold text-[#28594B] text-base">45</span>
            <span className="text-[#4E4032] font-medium">篇维基文库底本核校</span>
          </div>
          <div className="px-4 py-2.5 rounded-[5px] bg-[#FAF5E8] border border-[#8F7655] flex items-center gap-2.5 shadow-xs">
            <span className="font-mono-num font-bold text-[#8A5429] text-base">10</span>
            <span className="text-[#4E4032] font-medium">幕Q版旅途过场故事</span>
          </div>
        </div>

        {/* 朱砂落印启程按钮 */}
        <div className="prologue-reveal mt-8 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => handleStart(audioOptIn)}
            disabled={stamping}
            className="tactile-press group relative inline-flex items-center gap-3 px-6 py-3.5 rounded-[5px] bg-[#9E2A22] hover:bg-[#811F18] text-[#FAF5E8] font-serif-cn text-base sm:text-lg font-bold tracking-wider shadow-lg cursor-pointer min-h-[52px]"
          >
            <span className="w-7 h-7 rounded-[3px] border border-[#FAF5E8]/70 flex items-center justify-center text-xs bg-black/15 group-hover:rotate-[-8deg] transition-transform">
              印
            </span>
            <span>{stamping ? '竹杖起行，展卷入图…' : '落印启程 · 随霞客入图'}</span>
          </button>

          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[5px] border border-[#8F7655] bg-[#FAF5E8] text-xs text-[#221A13] hover:bg-[#EFE5D0] cursor-pointer select-none min-h-[44px]">
            <input
              type="checkbox"
              checked={audioOptIn}
              onChange={(e) => setAudioOptIn(e.target.checked)}
              className="accent-[#28594B] w-4 h-4"
            />
            <Volume2 className="w-3.5 h-3.5 text-[#28594B]" />
            <span>开启山风溪水声景伴游</span>
          </label>
        </div>
      </main>

      {/* 底部古籍校勘说明 */}
      <footer className="relative z-10 px-7 sm:px-12 pb-6 sm:pb-8 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4E4032]">
        <span className="px-3 py-1 rounded-[4px] bg-[#FAF5E8]/92 border border-[#CBB99B]">
          文献依据：维基文库《徐霞客游记》公有领域底本 · 明清史料汇编
        </span>
        <span className="px-3 py-1 rounded-[4px] bg-[#FAF5E8]/92 border border-[#8F7655] text-[#221A13] font-serif-cn font-semibold">
          馆藏绢本 · 古籍舆图人文交互志
        </span>
      </footer>
    </div>
  );
}
