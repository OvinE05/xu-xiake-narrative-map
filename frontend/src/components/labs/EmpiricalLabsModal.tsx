import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import {
  Activity,
  BarChart3,
  Compass,
  Droplets,
  GitCompare,
  Layers,
  MoveHorizontal,
  Navigation,
  Sparkles,
  X,
} from 'lucide-react';
import { createParchmentMapStyle } from '../../map/parchmentStyle';
import type { AnchorFeature, ThemeCategory, TravelPhase, UiTheme } from '../../types/xiake';
import { PHASE_META } from '../../map/symbolMapping';

interface EmpiricalLabsModalProps {
  anchors: AnchorFeature[];
  uiTheme: UiTheme;
  onJumpToAnchorOnMap: (anchor: AnchorFeature) => void;
  onJumpToCategoryExplore?: (cat: ThemeCategory | 'all') => void;
  onClose?: () => void;
}

const RIVER_FOCUS_NODES = [
  {
    id: 'rn_geladandong',
    name: '各拉丹冬 / 沱沱河源',
    coords: [91.1825, 33.4289] as [number, number],
    zoom: 5.7,
    elev: '5,042 m',
    tag: '现代测定正源',
    desc: '唐古拉山脉主峰冰川融水；徐霞客考定“河自昆仑之北，江亦自昆仑之南”。',
  },
  {
    id: 'rn_shigu',
    name: '石鼓 · 长江第一湾',
    coords: [99.958, 26.866] as [number, number],
    zoom: 6.6,
    elev: '1,850 m',
    tag: '实勘转折点',
    desc: '金沙江在此被云岭支脉阻遏急转北上，“一南流北转，即此江”成为《溯江纪源》铁证。',
  },
  {
    id: 'rn_minshan',
    name: '岷山（《禹贡》旧源）',
    coords: [103.8667, 32.5] as [number, number],
    zoom: 6.4,
    elev: '4,579 m',
    tag: '千年旧说起点',
    desc: '《尚书·禹贡》旧注“岷山导江”；霞客指出“禹之导，乃其为害之始，非发脉之始”。',
  },
  {
    id: 'rn_yibin',
    name: '叙州府（宜宾三江口）',
    coords: [104.6422, 28.7522] as [number, number],
    zoom: 6.5,
    elev: '250 m',
    tag: '双流合判枢',
    desc: '岷江（不及千里）与金沙江（二千余里）在此交汇，干支流长短高下立判。',
  },
];

const RIVER_MAP_PINS: Array<{
  title: string;
  sub: string;
  coords: [number, number];
  side: 'left' | 'right' | 'both';
  tone: string;
}> = [
  {
    title: '岷山旧源',
    sub: '《禹贡》误认发脉',
    coords: [103.8667, 32.5],
    side: 'left',
    tone: '#9E2A22',
  },
  {
    title: '各拉丹冬',
    sub: '昆仑南麓 · 5042m',
    coords: [91.1825, 33.4289],
    side: 'right',
    tone: '#284966',
  },
  {
    title: '石鼓第一湾',
    sub: '北流铁证 · 1850m',
    coords: [99.958, 26.866],
    side: 'right',
    tone: '#28594B',
  },
  {
    title: '叙州三江口',
    sub: '金沙 / 岷江会口',
    coords: [104.6422, 28.7522],
    side: 'both',
    tone: '#221A13',
  },
];

const KARST_STRATA = [
  {
    id: 'surface',
    depthRange: [0, 35] as [number, number],
    defaultDepth: 18,
    hotspot: { x: 25, y: 17, label: '漓江塔状峰林' },
    title: '表层 · 孤峰平地拔起（峰林峰丛）',
    depthLabel: '相对地表 +120 m ~ +20 m',
    quote: '「粵西之山，有純石者，有間石者……石骨稜厲，突立平疇，遙望如碧蓮玉筍。」',
    essay: '《粵西遊日記》综合考察',
    reaction: 'CaCO₃ + H₂O + CO₂ ⇌ Ca(HCO₃)₂（高温多雨垂直溶蚀）',
    fieldStats: '实录桂林、阳朔、兴义峰林群 50 余处',
    science:
      '高温多雨环境下，纯质碳酸盐岩沿垂直节理长期溶蚀切割，形成塔状峰林（Tower Karst）与连座峰丛洼地。',
    jumpAnchorId: 'anh_1637_yangshuo_li',
    jumpLabel: '寻迹漓江峰林（阳朔）',
  },
  {
    id: 'cavern',
    depthRange: [36, 68] as [number, number],
    defaultDepth: 52,
    hotspot: { x: 74, y: 40, label: '七星岩钟乳大厅' },
    title: '中层 · 干溶洞大厅与石钟乳',
    depthLabel: '地下 -15 m ~ -55 m',
    quote: '「洞門東向……石乳倒垂，石筍上矗，穹頂如覆釜，深黝莫測其際。」',
    essay: '《粵西遊日記一 · 桂林七星岩》',
    reaction: 'Ca(HCO₃)₂ → CaCO₃↓ + H₂O + CO₂↑（洞穴减压 CO₂ 逸散沉积）',
    fieldStats: '持火把亲自入洞实测百余座溶洞分叉走向',
    science:
      '古地下河道随地壳间歇性抬升脱离潜水面，富含碳酸氢钙的渗水在洞顶析出方解石结晶，形成石钟乳、石笋与石柱。',
    jumpAnchorId: 'anh_1637_guilin_qixing',
    jumpLabel: '寻迹桂林七星岩',
  },
  {
    id: 'underground',
    depthRange: [69, 100] as [number, number],
    defaultDepth: 84,
    hotspot: { x: 28, y: 83, label: '地下伏流与落水洞' },
    title: '深层 · 伏流暗河与穿洞袭夺',
    depthLabel: '地下 -60 m ~ -110 m',
    quote: '「城南臨瀘江；此江西自石屏州異龍湖來，東北穿出顏洞……去來皆透於穴矣。」',
    essay: '《遊顏洞記》《滇遊日記》',
    reaction: '潜流带水力梯度驱动溶蚀管道扩大并发生地下河袭夺转向',
    fieldStats: '系统追溯云南颜洞、天生桥与盘江伏流十余道',
    science:
      '水力坡度驱动地表河转入溶蚀管道成地下伏流，落水洞垂直汇水；水流在下游岩脚重新涌出成岩溶大泉。',
    jumpAnchorId: 'anh_1638_jianshui_yan',
    jumpLabel: '寻迹临安颜洞（建水燕子洞）',
  },
];

function createSplitPinEl(title: string, sub: string, tone: string) {
  const wrap = document.createElement('div');
  wrap.className = 'pointer-events-none select-none flex flex-col items-center';
  const badge = document.createElement('div');
  badge.className =
    'px-2 py-1 rounded-[4px] border shadow-md text-center whitespace-nowrap bg-[#FAF5E8]';
  badge.style.borderColor = tone;
  const t = document.createElement('div');
  t.className = 'font-serif-cn text-[11px] font-bold leading-tight';
  t.style.color = tone;
  t.textContent = title;
  const s = document.createElement('div');
  s.className = 'text-[9px] leading-tight mt-0.5 text-[#4E4032]';
  s.textContent = sub;
  badge.append(t, s);
  const dot = document.createElement('div');
  dot.className = 'w-2.5 h-2.5 rounded-full border border-[#FAF5E8] mt-0.5 shadow-xs';
  dot.style.backgroundColor = tone;
  wrap.append(badge, dot);
  return wrap;
}

function RiverSplitLab({ uiTheme }: { uiTheme: UiTheme }) {
  const leftRef = useRef<HTMLDivElement | null>(null);
  const rightRef = useRef<HTMLDivElement | null>(null);
  const leftClipRef = useRef<HTMLDivElement | null>(null);
  const rightClipRef = useRef<HTMLDivElement | null>(null);
  const dividerRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const leftMapRef = useRef<maplibregl.Map | null>(null);
  const rightMapRef = useRef<maplibregl.Map | null>(null);
  const pinsRef = useRef<maplibregl.Marker[]>([]);

  const [splitPct, setSplitPct] = useState(50);
  const [dragging, setDragging] = useState(false);
  const [activeNode, setActiveNode] = useState(RIVER_FOCUS_NODES[3]);

  const applySplitPctDOM = useCallback((pct: number, commitState = false) => {
    const clamped = Math.max(8, Math.min(92, pct));
    if (leftClipRef.current) {
      leftClipRef.current.style.clipPath = `inset(0 ${(100 - clamped).toFixed(1)}% 0 0)`;
    }
    if (rightClipRef.current) {
      rightClipRef.current.style.clipPath = `inset(0 0 0 ${clamped}%)`;
    }
    if (dividerRef.current) {
      dividerRef.current.style.left = `${clamped}%`;
    }
    if (commitState) {
      setSplitPct(Number(clamped.toFixed(1)));
    }
  }, []);

  useEffect(() => {
    if (!leftRef.current || !rightRef.current) return;

    const leftStyle = createParchmentMapStyle(false, 'yugong');
    leftStyle.sources['debate-left'] = { type: 'geojson', data: '/data/river_debate.geojson' };
    leftStyle.layers.push(
      {
        id: 'old-theory-casing',
        type: 'line',
        source: 'debate-left',
        filter: ['==', ['get', 'role'], 'yugong_old_theory'],
        paint: {
          'line-color': '#FAF5E8',
          'line-width': 8,
          'line-opacity': 0.72,
        },
      },
      {
        id: 'old-theory-line',
        type: 'line',
        source: 'debate-left',
        filter: ['==', ['get', 'role'], 'yugong_old_theory'],
        paint: {
          'line-color': '#9E2A22',
          'line-width': 4.4,
          'line-dasharray': [2.2, 1.3],
        },
      },
      {
        id: 'downstream-shared-old',
        type: 'line',
        source: 'debate-left',
        filter: ['all', ['==', ['get', 'role'], 'xiake_true_source'], ['==', ['get', 'name'], 'Chang Jiang']],
        paint: {
          'line-color': '#8A5429',
          'line-width': 2.6,
          'line-opacity': 0.65,
        },
      },
      {
        id: 'jinsha-mist-ignored',
        type: 'line',
        source: 'debate-left',
        filter: ['all', ['==', ['get', 'role'], 'xiake_true_source'], ['!=', ['get', 'name'], 'Chang Jiang']],
        paint: {
          'line-color': '#766552',
          'line-width': 1.5,
          'line-dasharray': [2, 3],
          'line-opacity': 0.38,
        },
      }
    );

    const rightStyle = createParchmentMapStyle(false, 'xiake');
    rightStyle.sources['debate-right'] = { type: 'geojson', data: '/data/river_debate.geojson' };
    rightStyle.layers.push(
      {
        id: 'true-source-casing',
        type: 'line',
        source: 'debate-right',
        filter: ['==', ['get', 'role'], 'xiake_true_source'],
        paint: {
          'line-color': '#FAF5E8',
          'line-width': 8,
          'line-opacity': 0.78,
        },
      },
      {
        id: 'true-source-line',
        type: 'line',
        source: 'debate-right',
        filter: ['==', ['get', 'role'], 'xiake_true_source'],
        paint: { 'line-color': '#284966', 'line-width': 4.4 },
      },
      {
        id: 'min-tributary-new',
        type: 'line',
        source: 'debate-right',
        filter: ['==', ['get', 'role'], 'yugong_old_theory'],
        paint: {
          'line-color': '#8A5429',
          'line-width': 2.0,
          'line-opacity': 0.58,
        },
      },
      {
        id: 'yellow-ref-line',
        type: 'line',
        source: 'debate-right',
        filter: ['==', ['get', 'role'], 'yellow_river_ref'],
        paint: {
          'line-color': '#A67725',
          'line-width': 2.4,
          'line-dasharray': [3, 2],
          'line-opacity': 0.88,
        },
      },
      {
        id: 'debate-nodes',
        type: 'circle',
        source: 'debate-right',
        filter: ['all', ['==', ['geometry-type'], 'Point'], ['!=', ['get', 'role'], 'yugong_old_theory']],
        paint: {
          'circle-radius': 6.5,
          'circle-color': '#9E2A22',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#FAF5E8',
        },
      }
    );

    const commonOpts: Omit<maplibregl.MapOptions, 'container' | 'style'> = {
      center: [103.2, 30.0],
      zoom: 4.05,
      minZoom: 3.2,
      maxZoom: 10,
      attributionControl: false,
    };

    const mLeft = new maplibregl.Map({
      ...commonOpts,
      container: leftRef.current,
      style: leftStyle,
    });
    const mRight = new maplibregl.Map({
      ...commonOpts,
      container: rightRef.current,
      style: rightStyle,
    });

    let syncing = false;
    const sync = (src: maplibregl.Map, dst: maplibregl.Map) => {
      if (syncing) return;
      syncing = true;
      dst.jumpTo({
        center: src.getCenter(),
        zoom: src.getZoom(),
        bearing: src.getBearing(),
        pitch: src.getPitch(),
      });
      syncing = false;
    };

    mLeft.on('move', () => sync(mLeft, mRight));
    mRight.on('move', () => sync(mRight, mLeft));

    const createdPins: maplibregl.Marker[] = [];
    RIVER_MAP_PINS.forEach((pin) => {
      if (pin.side === 'left' || pin.side === 'both') {
        createdPins.push(
          new maplibregl.Marker({ element: createSplitPinEl(pin.title, pin.sub, pin.tone), anchor: 'bottom' })
            .setLngLat(pin.coords)
            .addTo(mLeft)
        );
      }
      if (pin.side === 'right' || pin.side === 'both') {
        createdPins.push(
          new maplibregl.Marker({ element: createSplitPinEl(pin.title, pin.sub, pin.tone), anchor: 'bottom' })
            .setLngLat(pin.coords)
            .addTo(mRight)
        );
      }
    });
    pinsRef.current = createdPins;

    leftMapRef.current = mLeft;
    rightMapRef.current = mRight;

    const ro = containerRef.current
      ? new ResizeObserver(() => {
          mLeft.resize();
          mRight.resize();
        })
      : null;
    if (ro && containerRef.current) {
      ro.observe(containerRef.current);
    }

    return () => {
      ro?.disconnect();
      pinsRef.current.forEach((p) => p.remove());
      pinsRef.current = [];
      mLeft.remove();
      mRight.remove();
      leftMapRef.current = null;
      rightMapRef.current = null;
    };
  }, [uiTheme]);

  const flyBothTo = (node: (typeof RIVER_FOCUS_NODES)[number]) => {
    setActiveNode(node);
    leftMapRef.current?.flyTo({ center: node.coords, zoom: node.zoom, duration: 950 });
  };

  return (
    <div className="flex flex-col h-full gap-3">
      {/* 顶部定性定量比勘栏 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="p-2.5 rounded-[5px] telemetry-card space-y-1.5">
            <div className="text-[10px] font-semibold text-[var(--text-secondary)]">
              水道里程核校（至叙州）
            </div>
            <div className="flex items-baseline justify-between font-mono-num text-xs">
              <span className="text-[var(--accent-cinnabar)]">岷江 不及千里</span>
              <span className="font-bold text-[var(--geo-water)]">金沙 二千余里</span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden flex">
              <div className="h-full bg-[var(--accent-cinnabar)] w-[32%]" />
              <div className="h-full bg-[var(--geo-water)] w-[68%]" />
            </div>
          </div>

          <div className="p-2.5 rounded-[5px] telemetry-card space-y-1.5">
            <div className="text-[10px] font-semibold text-[var(--text-secondary)]">正源海拔落差对比</div>
            <div className="flex items-baseline justify-between font-mono-num text-xs">
              <span className="text-[var(--geo-karst)]">岷山 4,579 m</span>
              <span className="font-bold text-[var(--geo-mountain)]">各拉丹冬 5,042 m</span>
            </div>
            <div className="text-[10px] text-[var(--text-secondary)]">「昆仑南麓发脉，与河同源」</div>
          </div>

          <div className="p-2.5 rounded-[5px] telemetry-card space-y-1.5">
            <div className="text-[10px] font-semibold text-[var(--text-secondary)]">水系纳流与流域广度</div>
            <div className="flex items-baseline justify-between font-mono-num text-xs">
              <span className="text-[var(--accent-cinnabar)]">旧说：蜀境一隅</span>
              <span className="font-bold text-[var(--geo-water)]">实证：吐纳十一省</span>
            </div>
            <div className="text-[10px] text-[var(--text-secondary)]">驳正《尚书·禹贡》千年讹误</div>
          </div>
        </div>

        <div className="lg:col-span-4 p-2.5 rounded-[5px] telemetry-card flex flex-col justify-center">
          <div className="font-serif-cn text-xs text-[var(--text-primary)] leading-relaxed border-l-2 border-[var(--accent-cinnabar)] pl-2.5">
            「故推江源者，必当以金沙为首……江之大，本于金沙，非岷也。」
          </div>
          <div className="text-[10px] text-[var(--text-secondary)] text-right mt-1">
            —— 徐霞客《溯江纪源》
          </div>
        </div>
      </div>

      {/* 卷帘比勘控制条 */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-[5px] telemetry-card text-[11px]">
        <div className="flex items-center gap-2">
          <Layers className="w-3.5 h-3.5 text-[var(--geo-water)]" />
          <span className="font-medium text-[var(--text-primary)]">
            左右拖拽古卷中缝，对比「《禹贡》旧说」与「《溯江纪源》实勘」
          </span>
        </div>
        <div className="flex items-center gap-2">
          {[
            { label: '全览旧说', pct: 82 },
            { label: '对半比勘', pct: 50 },
            { label: '全览实证', pct: 18 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applySplitPctDOM(preset.pct, true)}
              className={`tactile-press px-2 py-0.5 rounded-[4px] border text-[10px] cursor-pointer ${
                Math.abs(splitPct - preset.pct) < 4
                  ? 'bg-[var(--text-primary)] text-[#FAF5E8] border-[var(--text-primary)] font-semibold'
                  : 'bg-[var(--bg-panel-solid)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              {preset.label}
            </button>
          ))}
          <input
            type="range"
            min={8}
            max={92}
            value={Math.round(splitPct)}
            onChange={(e) => applySplitPctDOM(Number(e.target.value), true)}
            aria-label="左右卷帘比例微调滑块"
            className="w-24 accent-[var(--accent-cinnabar)] cursor-pointer"
          />
        </div>
      </div>

      {/* 双屏卷帘容器 */}
      <div
        ref={containerRef}
        className="relative flex-1 min-h-[290px] rounded-[6px] border border-[var(--border-strong)] overflow-hidden select-none bg-[var(--bg-canvas)] shadow-inner"
      >
        <div
          ref={leftClipRef}
          className={`absolute inset-0 w-full h-full z-0 isolate ${dragging ? 'pointer-events-none' : ''}`}
          style={{ clipPath: `inset(0 ${(100 - splitPct).toFixed(1)}% 0 0)` }}
        >
          <div ref={leftRef} className="w-full h-full" />
        </div>

        <div
          ref={rightClipRef}
          className={`absolute inset-0 w-full h-full z-10 isolate ${dragging ? 'pointer-events-none' : ''}`}
          style={{ clipPath: `inset(0 0 0 ${splitPct}%)` }}
        >
          <div ref={rightRef} className="w-full h-full" />
        </div>

        <div className="pointer-events-none absolute top-3 left-3 z-20 paper-panel px-3 py-2 text-xs border-l-3 border-l-[var(--accent-cinnabar)]">
          <div className="font-serif-cn font-bold text-[var(--accent-cinnabar)]">
            【旧说】《尚书·禹贡》岷山导江
          </div>
          <div className="text-[10.5px] text-[var(--text-secondary)] mt-0.5">
            朱砂虚线仅为岷江支流（文献臆测视角）
          </div>
        </div>

        <div className="pointer-events-none absolute top-3 right-3 z-20 paper-panel px-3 py-2 text-xs text-right border-r-3 border-r-[var(--geo-water)]">
          <div className="font-serif-cn font-bold text-[var(--geo-water)]">
            【新证】《溯江纪源》昆仑金沙正源
          </div>
          <div className="text-[10.5px] text-[var(--text-secondary)] mt-0.5">
            花青主脉直溯青藏，泥金线为黄河基准
          </div>
        </div>

        {/* 卷帘中缝手柄 */}
        <div
          ref={dividerRef}
          role="slider"
          tabIndex={0}
          aria-label="左右拖动对比卷帘"
          aria-valuemin={8}
          aria-valuemax={92}
          aria-valuenow={Math.round(splitPct)}
          style={{ left: `${splitPct}%` }}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            if (containerRef.current) {
              const rect = containerRef.current.getBoundingClientRect();
              applySplitPctDOM(((e.clientX - rect.left) / rect.width) * 100, false);
            }
          }}
          onPointerMove={(e) => {
            if (!dragging || !containerRef.current) return;
            const rect = containerRef.current.getBoundingClientRect();
            applySplitPctDOM(((e.clientX - rect.left) / rect.width) * 100, false);
          }}
          onPointerUp={(e) => {
            if (!dragging) return;
            setDragging(false);
            if (containerRef.current) {
              const rect = containerRef.current.getBoundingClientRect();
              applySplitPctDOM(((e.clientX - rect.left) / rect.width) * 100, true);
            }
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {}
          }}
          onPointerCancel={() => setDragging(false)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') {
              e.preventDefault();
              applySplitPctDOM(splitPct - 4, true);
            } else if (e.key === 'ArrowRight') {
              e.preventDefault();
              applySplitPctDOM(splitPct + 4, true);
            }
          }}
          className="absolute inset-y-0 w-10 -translate-x-1/2 z-30 flex items-center justify-center cursor-ew-resize touch-none group focus-visible:outline-none"
        >
          <div className="h-full w-[3px] bg-[var(--border-strong)] shadow-sm" />
          <button
            type="button"
            tabIndex={-1}
            aria-label="卷帘对比手柄"
            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[var(--accent-cinnabar)] text-[#FAF5E8] border-2 border-[#FAF5E8] shadow-xl flex items-center justify-center pointer-events-none transition-transform duration-150 ${
              dragging ? 'scale-110' : 'group-hover:scale-105'
            }`}
          >
            <MoveHorizontal className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 水系节点快跳 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        {RIVER_FOCUS_NODES.map((node) => {
          const active = activeNode.id === node.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => flyBothTo(node)}
              className={`tactile-press p-2.5 rounded-[5px] border text-left cursor-pointer ${
                active
                  ? 'bg-[var(--accent-cinnabar-bg)] border-[var(--accent-cinnabar)] shadow-xs'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-serif-cn text-xs font-bold text-[var(--text-primary)] truncate">
                  {node.name}
                </span>
                <span className="font-mono-num text-[10px] text-[var(--geo-water)] shrink-0">
                  {node.elev}
                </span>
              </div>
              <div className="text-[10px] font-medium text-[var(--accent-cinnabar)] mt-0.5">{node.tag}</div>
              <p className="text-[11px] text-[var(--text-secondary)] mt-1 leading-snug line-clamp-2">
                {node.desc}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function KarstCrossSectionLab({
  anchors,
  onJumpToAnchorOnMap,
}: {
  anchors: AnchorFeature[];
  onJumpToAnchorOnMap: (a: AnchorFeature) => void;
}) {
  const [depthPct, setDepthPct] = useState(52);

  const activeStratum =
    KARST_STRATA.find((s) => depthPct >= s.depthRange[0] && depthPct <= s.depthRange[1]) || KARST_STRATA[1];

  const jumpAnchor = anchors.find((a) => a.properties.id === activeStratum.jumpAnchorId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full items-stretch">
      <div className="lg:col-span-7 flex flex-col justify-between p-4 rounded-[6px] telemetry-card atlas-frame">
        <div className="flex items-center justify-between mb-2.5 gap-2">
          <div>
            <span className="font-serif-cn text-sm font-bold text-[var(--text-primary)]">
              桂林—滇黔岩溶地貌手绘剖面长卷
            </span>
            <span className="text-[11px] text-[var(--text-secondary)] ml-2 hidden sm:inline">
              点击标点或拖动探尺查看古今岩溶实证
            </span>
          </div>
          <span className="cinnabar-seal px-2 py-0.5 font-mono-num text-xs font-bold">
            深度 -{Math.round((depthPct / 100) * 110)} m
          </span>
        </div>

        <div className="relative flex-1 min-h-[260px] flex items-center gap-2">
          <div className="hidden sm:flex flex-col justify-between h-[330px] text-[9.5px] font-mono-num text-[var(--text-secondary)] py-1 pr-1.5 border-r border-[var(--border-strong)] select-none shrink-0 text-right">
            <span>+120m 峰顶</span>
            <span>+20m 谷底</span>
            <span>-35m 干洞</span>
            <span>-75m 潜流</span>
            <span>-110m 暗河</span>
          </div>

          <div className="relative flex-1 aspect-[16/9] max-h-[360px] rounded-[5px] border border-[var(--border-strong)] overflow-hidden shadow-md bg-[var(--bg-subtle)]">
            <img
              src="/assets/karst_cross_section.png"
              alt="桂林与西南喀斯特峰林、溶洞钟乳、落水洞及地下伏流手绘剖面长卷"
              className="w-full h-full object-cover select-none pointer-events-none"
            />

            {KARST_STRATA.map((st) => {
              const isSelected = activeStratum.id === st.id;
              const top = st.depthRange[0];
              const height = st.depthRange[1] - st.depthRange[0] + 1;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setDepthPct(st.defaultDepth)}
                  aria-label={`探查${st.title}`}
                  style={{ top: `${top}%`, height: `${height}%` }}
                  className={`absolute inset-x-0 transition-colors duration-200 cursor-pointer border-0 ${
                    isSelected
                      ? 'bg-transparent ring-1 ring-inset ring-[var(--accent-cinnabar)]/75'
                      : 'bg-[#221A13]/30 hover:bg-[#221A13]/15'
                  }`}
                />
              );
            })}

            {KARST_STRATA.map((st) => {
              const isSelected = activeStratum.id === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setDepthPct(st.defaultDepth)}
                  style={{ left: `${st.hotspot.x}%`, top: `${st.hotspot.y}%` }}
                  className={`tactile-press absolute -translate-x-1/2 -translate-y-1/2 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-[11px] font-serif-cn font-semibold cursor-pointer shadow-md ${
                    isSelected
                      ? 'bg-[var(--accent-cinnabar)] text-[#FAF5E8] border border-[#FAF5E8] scale-105'
                      : 'bg-[#FAF5E8]/94 text-[#221A13] border border-[#8F7655] hover:scale-105'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-[#FAF5E8]' : 'bg-[var(--geo-mountain)]'
                    }`}
                  />
                  <span>{st.hotspot.label}</span>
                </button>
              );
            })}

            {/* 朱砂探尺线（纯 transform 合成器过渡） */}
            <div
              style={{
                transform: `translate3d(0, ${depthPct}%, 0)`,
                transition: 'transform 110ms cubic-bezier(0.23, 1, 0.32, 1)',
              }}
              className="pointer-events-none absolute inset-0 z-20 will-change-transform"
            >
              <div className="relative h-0.5 w-full bg-[#9E2A22]">
                <span className="absolute right-2 -top-2.5 px-1.5 py-0.5 rounded-[3px] bg-[#9E2A22] text-[#FAF5E8] font-mono-num text-[9px] shadow-xs">
                  -{Math.round((depthPct / 100) * 110)} m
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3.5 flex items-center gap-3 px-3 py-2 rounded-[5px] bg-[var(--bg-input)] border border-[var(--border-subtle)]">
          <span className="text-xs font-semibold text-[var(--geo-mountain)]">地表峰林</span>
          <input
            type="range"
            min={4}
            max={96}
            value={depthPct}
            onChange={(e) => setDepthPct(Number(e.target.value))}
            aria-label="岩溶地层剖面下潜标尺"
            className="flex-1 accent-[var(--accent-cinnabar)] cursor-pointer"
          />
          <span className="text-xs font-semibold text-[var(--geo-water)]">深层伏流</span>
        </div>
      </div>

      <div className="lg:col-span-5 flex flex-col justify-between gap-3">
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-1.5">
            {KARST_STRATA.map((st, i) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setDepthPct(st.defaultDepth)}
                className={`tactile-press py-2 px-2 text-xs rounded-[4px] border cursor-pointer ${
                  activeStratum.id === st.id
                    ? 'bg-[var(--geo-karst)] text-[#FAF5E8] border-[var(--geo-karst)] font-semibold shadow-xs'
                    : 'bg-[var(--bg-panel-solid)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {i === 0 ? '峰林地表' : i === 1 ? '溶洞钟乳' : '地下暗河'}
              </button>
            ))}
          </div>

          <div className="p-4 rounded-[6px] telemetry-card space-y-3 atlas-frame">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono-num text-[var(--accent-cinnabar)] font-semibold">
                {activeStratum.depthLabel}
              </span>
              <span className="px-2 py-0.5 text-[10px] rounded-[3px] bg-[var(--geo-karst-bg)] text-[var(--geo-karst)] font-medium">
                {activeStratum.fieldStats}
              </span>
            </div>

            <h3 className="font-serif-cn text-lg font-bold text-[var(--text-primary)] leading-snug">
              {activeStratum.title}
            </h3>

            <blockquote className="font-serif-cn text-sm leading-[1.82] text-[var(--text-primary)] border-l-2 border-[var(--accent-cinnabar)] pl-3.5 py-1.5 bg-[var(--bg-quote)] rounded-r-[4px]">
              {activeStratum.quote}
              <footer className="text-[11px] text-[var(--text-secondary)] mt-1">
                —— {activeStratum.essay}
              </footer>
            </blockquote>

            <div className="p-2.5 rounded-[4px] bg-[var(--geo-water-bg)] border border-[var(--geo-water)]/30 text-xs text-[var(--text-primary)]">
              <div className="text-[10.5px] font-semibold text-[var(--geo-water)] mb-0.5">
                溶蚀化学动力机制
              </div>
              <div className="font-mono-num text-[11px]">{activeStratum.reaction}</div>
            </div>

            <div className="p-3 rounded-[4px] bg-[var(--geo-mountain-bg)] border border-[var(--geo-mountain)]/30">
              <div className="text-[11px] font-semibold text-[var(--geo-mountain)] mb-1">
                现代水文地质解析
              </div>
              <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                {activeStratum.science}
              </p>
            </div>

            {jumpAnchor && (
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => onJumpToAnchorOnMap(jumpAnchor)}
                  className="tactile-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[var(--geo-mountain)] hover:opacity-90 text-[#FAF5E8] text-xs font-semibold cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{activeStratum.jumpLabel}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="p-3 rounded-[5px] telemetry-card text-[11px] text-[var(--text-secondary)] leading-relaxed flex items-start gap-2">
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)] shrink-0 mt-0.5" />
          <span>
            学术坐标：欧洲斯洛文尼亚克拉斯（Karst）的系统地貌论述始于 19 世纪末，徐霞客于 1637–1639 年留下的三百余座岩溶洞穴实测手稿早于欧洲近两百年。
          </span>
        </div>
      </div>
    </div>
  );
}

const KEY_RIDGE_LABELS: Record<string, { label: string; dy: number }> = {
  anh_1613_ninghai: { label: '宁海西门', dy: -14 },
  anh_1623_huashan: { label: '太华山 2154m', dy: -12 },
  anh_1633_wutaishan: { label: '五台北台 3061m', dy: -12 },
  anh_1637_guilin_qixing: { label: '桂林七星', dy: -12 },
  anh_1638_kunming_xishan: { label: '滇池太华', dy: -18 },
  anh_1639_dali_cangshan: { label: '点苍山 4122m', dy: -13 },
  anh_1639_jizushan_final: { label: '鸡足山', dy: -12 },
};

function buildSmoothPath(pts: Array<{ x: number; y: number }>) {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(1)},${p0.y.toFixed(1)} ${cx.toFixed(1)},${p1.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
  }
  return d;
}

function ElevationSandtableLab({
  anchors,
  onJumpToAnchorOnMap,
}: {
  anchors: AnchorFeature[];
  onJumpToAnchorOnMap: (a: AnchorFeature) => void;
}) {
  const [selected, setSelected] = useState<AnchorFeature>(
    anchors.find((a) => a.properties.id === 'anh_1639_dali_cangshan') || anchors[0]
  );

  const W = 860;
  const H = 278;
  const padL = 56;
  const padR = 64;
  const padT = 36;
  const padB = 38;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxElev = 4400;

  const points = anchors.map((a, idx) => {
    const x = padL + (idx / Math.max(1, anchors.length - 1)) * plotW;
    const elev = a.properties.elevationMeters ?? 100;
    const y = padT + plotH - (elev / maxElev) * plotH;
    return { a, x, y, elev };
  });

  const ridgePath = buildSmoothPath(points);
  const areaPath = `${ridgePath} L ${points[points.length - 1].x.toFixed(1)},${padT + plotH} L ${points[0].x.toFixed(1)},${padT + plotH} Z`;
  const selectedPt = points.find((p) => p.a.properties.id === selected.properties.id);

  return (
    <div className="flex flex-col h-full gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <span>
          横轴为 1613–1640 年 36 处行旅时序节点，纵轴为地理海拔（m）。点选节点可查详录并回舆图定位。
        </span>
        <div className="flex items-center gap-2">
          {Object.entries(PHASE_META).map(([k, v]) => (
            <span
              key={k}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] telemetry-card"
            >
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: v.color }} />
              <span className="text-[var(--text-primary)] font-medium">{v.shortLabel}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="flex-1 min-h-[255px] p-3.5 rounded-[6px] telemetry-card atlas-frame overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full min-w-[660px]">
          <defs>
            <linearGradient id="sandtableFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--geo-mountain)" stopOpacity="0.38" />
              <stop offset="55%" stopColor="var(--geo-water)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="var(--geo-mountain)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          <rect
            x={padL}
            y={padT}
            width={plotW}
            height={(1400 / maxElev) * plotH}
            fill="var(--geo-water-bg)"
          />
          <text x={padL + 8} y={padT + 14} fontSize="10" fill="var(--geo-water)" opacity="0.9">
            横断高原极巅带 (&gt;3000m)
          </text>

          {[0, 1000, 2000, 3000, 4000].map((val) => {
            const gy = padT + plotH - (val / maxElev) * plotH;
            return (
              <g key={val}>
                <line
                  x1={padL}
                  y1={gy}
                  x2={W - padR}
                  y2={gy}
                  stroke="var(--border-subtle)"
                  strokeDasharray="3 3"
                  strokeWidth="0.9"
                />
                <text
                  x={padL - 8}
                  y={gy + 3}
                  textAnchor="end"
                  fontSize="10"
                  fill="var(--text-secondary)"
                  fontFamily="monospace"
                >
                  {val}m
                </text>
              </g>
            );
          })}

          <path d={areaPath} fill="url(#sandtableFill)" />
          <path d={ridgePath} fill="none" stroke="var(--geo-mountain)" strokeWidth="2.2" />

          {selectedPt && (
            <line
              x1={selectedPt.x}
              y1={padT}
              x2={selectedPt.x}
              y2={padT + plotH}
              stroke="var(--accent-cinnabar)"
              strokeDasharray="3 2"
              strokeWidth="1.3"
            />
          )}

          {points.map((pt) => {
            const isSel = pt.a.properties.id === selected.properties.id;
            const col = PHASE_META[pt.a.properties.phase].color;
            const customLabel = KEY_RIDGE_LABELS[pt.a.properties.id];
            const showLabel = isSel || Boolean(customLabel);
            const labelText = isSel ? pt.a.properties.ancientName.split('（')[0] : customLabel?.label;
            const labelY = pt.y + (customLabel?.dy ?? -13);

            return (
              <g
                key={pt.a.properties.id}
                onClick={() => setSelected(pt.a)}
                className="cursor-pointer"
              >
                <circle cx={pt.x} cy={pt.y} r={12} fill="transparent" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSel ? 7.5 : 4.5}
                  fill={isSel ? 'var(--accent-cinnabar)' : col}
                  stroke="var(--bg-panel-solid)"
                  strokeWidth="1.8"
                />
                {showLabel && (
                  <text
                    x={pt.x}
                    y={Math.max(18, labelY)}
                    textAnchor="middle"
                    fontSize={isSel ? '11.5' : '10'}
                    fontWeight={isSel ? '700' : '500'}
                    fill={isSel ? 'var(--accent-cinnabar)' : 'var(--text-primary)'}
                  >
                    {labelText}
                  </text>
                )}
              </g>
            );
          })}

          {points
            .filter((_, i) => i === 0 || i === 10 || i === 18 || i === 27 || i === points.length - 1)
            .map((pt) => (
              <text
                key={`yr-${pt.a.properties.id}`}
                x={pt.x}
                y={H - 12}
                textAnchor="middle"
                fontSize="10"
                fill="var(--text-secondary)"
                fontFamily="monospace"
              >
                {pt.a.properties.year}
              </text>
            ))}
        </svg>
      </div>

      <div className="p-3.5 rounded-[5px] telemetry-card flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          {selected.properties.modernComparison.imageUrl && (
            <img
              src={selected.properties.modernComparison.imageUrl}
              alt={selected.properties.modernName}
              className="w-24 h-16 object-cover rounded-[4px] border border-[var(--border-subtle)] shrink-0"
            />
          )}
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="cinnabar-seal px-1.5 py-0.5 text-[10px] font-bold">
                {selected.properties.year}
              </span>
              <h4 className="font-serif-cn font-bold text-sm text-[var(--text-primary)] truncate">
                {selected.properties.ancientName} · 海拔 {selected.properties.elevationMeters ?? '—'} m
              </h4>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
              {selected.properties.modernGeoScience}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onJumpToAnchorOnMap(selected)}
          className="tactile-press inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[4px] bg-[var(--accent-cinnabar)] hover:bg-[var(--accent-cinnabar-hover)] text-[#FAF5E8] text-xs font-semibold cursor-pointer shrink-0"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>在主舆图中寻迹定位</span>
        </button>
      </div>
    </div>
  );
}

function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const dLat = ((b[1] - a[1]) * Math.PI) / 180;
  const dLon = ((b[0] - a[0]) * Math.PI) / 180;
  const lat1 = (a[1] * Math.PI) / 180;
  const lat2 = (b[1] * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

const CATEGORY_LABELS: Array<{ id: ThemeCategory; label: string; desc: string; color: string }> = [
  { id: 'famous_mountain', label: '名山岳峙', desc: '五岳名刹与山脉实勘', color: '#28594B' },
  { id: 'karst', label: '喀斯特岩溶', desc: '峰林溶洞与地下暗河', color: '#8A5429' },
  { id: 'river_source', label: '江河源流', desc: '分水岭考订与溯江纪源', color: '#284966' },
  { id: 'volcano_geothermal', label: '火山地热', desc: '腾冲打鹰山与热海沸泉', color: '#9E2A22' },
  { id: 'human_story', label: '人文行旅', desc: '静闻负骨、遇盗绝粮与交游', color: '#A67725' },
];

/**
 * 霞客行纪数谱（100% 基于本地 36 处考订古迹实时聚合计算，严格遵循学术红线二）
 */
function XiakeAnalyticsLab({
  anchors,
  onJumpToAnchorOnMap,
  onJumpToCategoryExplore,
}: {
  anchors: AnchorFeature[];
  onJumpToAnchorOnMap: (a: AnchorFeature) => void;
  onJumpToCategoryExplore?: (cat: ThemeCategory | 'all') => void;
}) {
  const analytics = useMemo(() => {
    let totalKm = 0;
    let totalAscent = 0;
    let maxPeakAnchor = anchors[0];
    const phaseCounts: Record<TravelPhase, number> = {
      phase1_mountains: 0,
      phase2_north_south: 0,
      phase3_southwest: 0,
    };
    const catCounts: Record<ThemeCategory, number> = {
      famous_mountain: 0,
      karst: 0,
      river_source: 0,
      volcano_geothermal: 0,
      human_story: 0,
    };
    const yearMap = new Map<number, AnchorFeature[]>();
    let jingwenCount = 0;
    let gupuCount = 0;
    let hazardCount = 0;

    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      const p = a.properties;
      phaseCounts[p.phase]++;
      p.categories.forEach((c) => {
        catCounts[c]++;
      });
      if ((p.elevationMeters ?? 0) > (maxPeakAnchor?.properties.elevationMeters ?? 0)) {
        maxPeakAnchor = a;
      }
      if (!yearMap.has(p.year)) yearMap.set(p.year, []);
      yearMap.get(p.year)!.push(a);

      if (p.companion === 'jingwen' || p.companion === 'both' || p.eventBadge === 'burial') {
        jingwenCount++;
      }
      if (p.companion === 'gupu' || p.companion === 'both') {
        gupuCount++;
      }
      if (p.eventBadge && p.eventBadge !== 'none') {
        hazardCount++;
      }

      if (i > 0) {
        const prev = anchors[i - 1];
        totalKm += haversineKm(prev.geometry.coordinates, a.geometry.coordinates);
        const diff = (p.elevationMeters ?? 0) - (prev.properties.elevationMeters ?? 0);
        if (diff > 0) totalAscent += diff;
      }
    }

    const years28 = Array.from({ length: 28 }, (_, idx) => {
      const y = 1613 + idx;
      const list = yearMap.get(y) || [];
      return { year: y, list };
    });

    return {
      totalKm: Math.round(totalKm),
      totalAscent: Math.round(totalAscent),
      maxPeakAnchor,
      phaseCounts,
      catCounts,
      years28,
      jingwenCount,
      gupuCount,
      hazardCount,
    };
  }, [anchors]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <span>
          以下行纪数谱均由本地 <strong className="text-[var(--text-primary)]">{anchors.length}</strong> 处考订古迹实时计算生成。
        </span>
        <span className="px-2 py-0.5 rounded-[4px] bg-[var(--geo-mountain-bg)] text-[var(--geo-mountain)] font-mono-num text-[11px]">
          学术红线二 · 实时库口径
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-[5px] telemetry-card space-y-1">
          <div className="text-[11px] text-[var(--text-secondary)]">考订节点串联跨度</div>
          <div className="font-mono-num text-2xl font-bold text-[var(--geo-water)]">
            {analytics.totalKm.toLocaleString()} <span className="text-xs font-normal">km</span>
          </div>
          <div className="text-[10.5px] text-[var(--text-muted)]">36 点测地线折算</div>
        </div>

        <div className="p-3.5 rounded-[5px] telemetry-card space-y-1">
          <div className="text-[11px] text-[var(--text-secondary)]">节点累计正向爬升</div>
          <div className="font-mono-num text-2xl font-bold text-[var(--geo-mountain)]">
            {analytics.totalAscent.toLocaleString()} <span className="text-xs font-normal">m</span>
          </div>
          <div className="text-[10.5px] text-[var(--text-muted)]">约合 1.8 座珠峰海拔</div>
        </div>

        <div className="p-3.5 rounded-[5px] telemetry-card space-y-1">
          <div className="text-[11px] text-[var(--text-secondary)]">考订行旅最高海拔点</div>
          <button
            type="button"
            onClick={() => onJumpToAnchorOnMap(analytics.maxPeakAnchor)}
            className="text-left group cursor-pointer"
          >
            <div className="font-mono-num text-2xl font-bold text-[var(--accent-cinnabar)] group-hover:underline">
              {analytics.maxPeakAnchor.properties.elevationMeters} <span className="text-xs font-normal">m</span>
            </div>
            <div className="text-[10.5px] text-[var(--text-secondary)] truncate">
              {analytics.maxPeakAnchor.properties.ancientName}（定位 →）
            </div>
          </button>
        </div>

        <div className="p-3.5 rounded-[5px] telemetry-card space-y-1">
          <div className="text-[11px] text-[var(--text-secondary)]">生死同行与险阻节点</div>
          <div className="font-mono-num text-2xl font-bold text-[var(--geo-karst)]">
            {analytics.hazardCount} <span className="text-xs font-normal">处极险</span>
          </div>
          <div className="text-[10.5px] text-[var(--text-secondary)]">
            静闻段 {analytics.jingwenCount} 站 · 顾仆段 {analytics.gupuCount} 站
          </div>
        </div>
      </div>

      {/* 1613-1640 二十八载编年行旅图谱 */}
      <div className="p-4 rounded-[6px] telemetry-card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif-cn text-sm font-bold text-[var(--text-primary)]">
              1613–1640 二十八载逐年行旅编年矩阵（点击活跃年份直接寻迹）
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              可清晰辨识 1624–1627 奉母守孝留白期，以及 1636–1639 西南万里遐征实勘高峰
            </p>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-[var(--text-secondary)] font-mono-num">
            <span>留白 0</span>
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[var(--bg-subtle)] border border-[var(--border-subtle)]" />
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[var(--geo-mountain)]/35" />
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[var(--geo-mountain)]" />
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[var(--accent-cinnabar)]" />
            <span>峰值 ≥4 站</span>
          </div>
        </div>

        <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5">
          {analytics.years28.map(({ year, list }) => {
            const count = list.length;
            const tone =
              count === 0
                ? 'bg-[var(--bg-panel-solid)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                : count === 1
                ? 'bg-[var(--geo-mountain)]/18 text-[var(--text-primary)] border-[var(--geo-mountain)]/40'
                : count <= 3
                ? 'bg-[var(--geo-mountain)] text-[#FAF5E8] border-[var(--geo-mountain)] font-semibold'
                : 'bg-[var(--accent-cinnabar)] text-[#FAF5E8] border-[var(--accent-cinnabar)] font-bold shadow-xs';

            return (
              <button
                key={year}
                type="button"
                disabled={count === 0}
                onClick={() => list[0] && onJumpToAnchorOnMap(list[0])}
                title={
                  count > 0
                    ? `${year}年（${count} 处考订古迹）：${list
                        .map((x) => x.properties.ancientName.split('（')[0])
                        .join('、')}`
                    : `${year}年：居家蛰居 / 侍母守孝期`
                }
                className={`tactile-press p-1.5 rounded-[4px] border text-center transition-colors ${tone} ${
                  count > 0 ? 'cursor-pointer hover:ring-1 hover:ring-[var(--border-strong)]' : 'cursor-default opacity-65'
                }`}
              >
                <div className="font-mono-num text-[10px] leading-tight">{year}</div>
                <div className="font-mono-num text-[11px] mt-0.5">{count > 0 ? `${count}站` : '·'}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 p-4 rounded-[6px] telemetry-card space-y-3">
          <h3 className="font-serif-cn text-sm font-bold text-[var(--text-primary)]">
            三阶段行旅古迹结构占比
          </h3>
          <div className="space-y-2.5">
            {(['phase1_mountains', 'phase2_north_south', 'phase3_southwest'] as TravelPhase[]).map((ph) => {
              const meta = PHASE_META[ph];
              const cnt = analytics.phaseCounts[ph];
              const pct = Math.round((cnt / Math.max(1, anchors.length)) * 100);
              return (
                <div key={ph} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-primary)]">{meta.label}</span>
                    <span className="font-mono-num text-[var(--text-secondary)]">
                      {cnt} 处 ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: meta.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 p-4 rounded-[6px] telemetry-card space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-cn text-sm font-bold text-[var(--text-primary)]">
              五大地理考察专题矩阵（点击直达舆图筛图）
            </h3>
            <span className="text-[11px] text-[var(--text-secondary)]">多标签交叉统计</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {CATEGORY_LABELS.map((cat) => {
              const cnt = analytics.catCounts[cat.id];
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onJumpToCategoryExplore?.(cat.id)}
                  className="tactile-press p-2.5 rounded-[5px] border border-[var(--border-subtle)] bg-[var(--bg-panel-solid)] hover:border-[var(--border-strong)] text-left cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.label}
                    </span>
                    <span className="font-mono-num text-xs font-bold" style={{ color: cat.color }}>
                      {cnt}
                    </span>
                  </div>
                  <div className="text-[10.5px] text-[var(--text-secondary)] truncate">{cat.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function EmpiricalLabsModal({
  anchors,
  uiTheme,
  onJumpToAnchorOnMap,
  onJumpToCategoryExplore,
  onClose,
}: EmpiricalLabsModalProps) {
  const [labTab, setLabTab] = useState<'river' | 'karst' | 'elevation' | 'analytics'>('river');

  return (
    <section
      aria-label="格物考据斋：四大地理实证互动卷轴"
      className="fixed inset-x-3 bottom-3 top-20 md:inset-x-5 md:bottom-5 z-30 paper-panel-solid atlas-frame flex flex-col overflow-hidden"
    >
      <div className="px-4 sm:px-6 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex w-8 h-8 rounded-[4px] border border-[var(--accent-cinnabar)] bg-[var(--accent-cinnabar-bg)] items-center justify-center text-[var(--accent-cinnabar)]">
            <Compass className="w-4 h-4" />
          </span>
          <div>
            <h2 className="font-serif-cn text-base sm:text-lg font-bold text-[var(--text-primary)]">
              格物考据斋 · 地理实证长卷
            </h2>
            <p className="text-[11px] text-[var(--text-secondary)] hidden sm:block">
              《溯江纪源》双屏古卷辩源、岩溶手绘剖面长卷、山川高程年谱与行纪统计数谱
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="四大地理考据卷切换" className="flex flex-wrap gap-1.5">
            {[
              { id: 'river' as const, label: '《溯江纪源》古今辩源', icon: GitCompare },
              { id: 'karst' as const, label: '岩溶探幽手卷', icon: Droplets },
              { id: 'elevation' as const, label: '五岳险峰高程谱', icon: Activity },
              { id: 'analytics' as const, label: '霞客行纪数谱', icon: BarChart3 },
            ].map((t) => {
              const Icon = t.icon;
              const active = labTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setLabTab(t.id)}
                  className={`tactile-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-medium border cursor-pointer min-h-[36px] ${
                    active
                      ? 'bg-[var(--accent-cinnabar)] text-[#FAF5E8] border-[var(--accent-cinnabar)] font-semibold shadow-xs'
                      : 'bg-[var(--bg-panel-solid)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="退出格物考据斋返回舆图"
              title="返回舆图"
              className="tactile-press p-2 rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-panel-solid)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer min-w-[36px] min-h-[36px] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 scroll-parchment">
        {labTab === 'river' && <RiverSplitLab uiTheme={uiTheme} />}
        {labTab === 'karst' && (
          <KarstCrossSectionLab anchors={anchors} onJumpToAnchorOnMap={onJumpToAnchorOnMap} />
        )}
        {labTab === 'elevation' && (
          <ElevationSandtableLab anchors={anchors} onJumpToAnchorOnMap={onJumpToAnchorOnMap} />
        )}
        {labTab === 'analytics' && (
          <XiakeAnalyticsLab
            anchors={anchors}
            onJumpToAnchorOnMap={onJumpToAnchorOnMap}
            onJumpToCategoryExplore={onJumpToCategoryExplore}
          />
        )}
      </div>
    </section>
  );
}
