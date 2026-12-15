import { reliefPoint, ReliefBase } from '../map/FallbackMap';
import { CaveWater, RiverSketch } from './WaterStudy';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { ResponsiveImage } from '../common/ResponsiveImage';
import { ChevronLeft, ChevronRight, MoveHorizontal, X } from 'lucide-react';
import './labs.css';
import { names, paintPosition } from '../story/waypoints';
import { createParchmentMapStyle } from '../../map/parchmentStyle';
import type { AnchorFeature, BiographyMilestone, ThemeCategory, TravelPhase } from '../../types/xiake';
import { useAtlasData } from '../../hooks/useAtlasData';
import { PHASE_META, resolveAnchorEvent } from '../../map/symbolMapping';

import type { LabTab } from '../../state/atlasState';

interface EmpiricalLabsModalProps {
  labTab: LabTab;
  onChangeLabTab: (tab: LabTab) => void;
  anchors: AnchorFeature[];
  biographyTimeline?: BiographyMilestone[];
  onJumpToAnchorOnMap: (anchor: AnchorFeature) => void;
  onJumpToCategoryExplore?: (cat: ThemeCategory | 'all') => void;
  onClose?: () => void;
}

const RIVER_FOCUS_NODES = [
  {
    id: 'rn_geladandong',
    name: '各拉丹冬',
    coords: [91.1825, 33.4289] as [number, number],
    zoom: 5.7,
    elev: '5,042 m',
    desc: '沱沱河源',
  },
  {
    id: 'rn_shigu',
    name: '石鼓第一湾',
    coords: [99.958, 26.866] as [number, number],
    zoom: 6.6,
    elev: '1,850 m',
    desc: '金沙江南下急转东北',
  },
  {
    id: 'rn_minshan',
    name: '岷山',
    coords: [103.8667, 32.5] as [number, number],
    zoom: 6.4,
    elev: '4,579 m',
    desc: '《禹贡》所记江源',
  },
  {
    id: 'rn_yibin',
    name: '叙州三江口',
    coords: [104.6422, 28.7522] as [number, number],
    zoom: 6.5,
    elev: '250 m',
    desc: '金沙江与岷江交汇',
  },
];

const RIVER_MAP_PINS: Array<{
  id: string;
  title: string;
  sub: string;
  coords: [number, number];
  side: 'left' | 'right' | 'both';
  tone: string;
}> = [
  {
    id: 'rn_minshan',
    title: '岷山旧源',
    sub: '《禹贡》旧说',
    coords: [103.8667, 32.5],
    side: 'right',
    tone: '#9E2A22',
  },
  {
    id: 'rn_geladandong',
    title: '各拉丹冬',
    sub: '沱沱河源',
    coords: [91.1825, 33.4289],
    side: 'left',
    tone: '#284966',
  },
  {
    id: 'rn_shigu',
    title: '石鼓第一湾',
    sub: '金沙江转向',
    coords: [99.958, 26.866],
    side: 'left',
    tone: '#28594B',
  },
  {
    id: 'rn_yibin',
    title: '叙州三江口',
    sub: '金沙江与岷江交汇',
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
    title: '表层 · 峰林峰丛',
    depthLabel: '高于地表 20–120 m',
    reaction: 'CaCO₃ + H₂O + CO₂ ⇌ Ca(HCO₃)₂',
    science:
      '高温多雨环境下，纯质碳酸盐岩沿垂直节理长期溶蚀切割，形成塔状峰林与连座峰丛洼地。',
    jumpAnchorId: 'anh_1637_yangshuo_li',
  },
  {
    id: 'cavern',
    depthRange: [36, 68] as [number, number],
    defaultDepth: 52,
    hotspot: { x: 74, y: 40, label: '七星岩钟乳大厅' },
    title: '中层 · 溶洞与石钟乳',
    depthLabel: '地下 15–55 m',
    reaction: 'Ca(HCO₃)₂ → CaCO₃↓ + H₂O + CO₂↑',
    science:
      '古地下河道随地壳间歇性抬升脱离潜水面，富含碳酸氢钙的渗水在洞顶析出方解石结晶，形成石钟乳、石笋与石柱。',
    jumpAnchorId: 'anh_1637_guilin_qixing',
  },
  {
    id: 'underground',
    depthRange: [69, 100] as [number, number],
    defaultDepth: 84,
    hotspot: { x: 28, y: 83, label: '地下伏流与落水洞' },
    title: '深层 · 地下伏流',
    depthLabel: '地下 60–110 m',
    reaction: '潜流带水力梯度驱动溶蚀管道扩大并发生地下河袭夺转向',
    science:
      '水力坡度驱动地表河转入溶蚀管道成地下伏流，落水洞垂直汇水；水流在下游岩脚重新涌出成岩溶大泉。',
    jumpAnchorId: 'anh_1638_jianshui_yan',
  },
];

// 以统一视口投影地名，文字不参与左右两层地图的裁剪。
function positionPins(map: maplibregl.Map, overlay: HTMLDivElement, split: number) {
  const { clientWidth: w, clientHeight: h } = overlay;
  const divided = split > 0 && split < 100;
  const splitX = w * split / 100;
  const boxes: { x: number; y: number; width: number; height: number }[] = [];
  const width = 86, height = 32;
  RIVER_MAP_PINS.forEach((pin, i) => {
    const el = overlay.children[i] as HTMLDivElement;
    const { x, y } = map.project(pin.coords);
    el.hidden = x < 0 || x > w || y < 0 || y > h ||
      (pin.side === 'left' && x > splitX) || (pin.side === 'right' && x < splitX);
    if (el.hidden) return;
    el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    const label = el.firstElementChild as HTMLButtonElement;
    const edge = x > splitX ? 1 : -1;
    const ahead = edge > 0 ? 10 : -width - 10;
    const behind = edge > 0 ? -width - 10 : 10;
    const options = [-height - 9, 9].flatMap((dy) =>
      [-width / 2, ahead, behind].map((dx) => ({ x: x + dx, y: y + dy })));
    const visible = options.filter((p) => p.x >= 3 && p.x + width <= w - 3 && p.y >= 40 && p.y + height <= h - 3 &&
      boxes.every((b) => p.x >= b.x + b.width || p.x + width <= b.x || p.y >= b.y + b.height || p.y + height <= b.y));
    const best = visible.find((p) => !divided || p.x >= splitX + 21 || p.x + width <= splitX - 21)
      ?? visible.find((p) => Math.abs(p.y + height / 2 - h * .75) > 40);
    label.hidden = !best;
    if (best) {
      label.style.transform = `translate(${Math.round(best.x - x)}px,${Math.round(best.y - y)}px)`;
      boxes.push({ ...best, width: width + 4, height: height + 4 });
    }
  });
}

type RiverPoint = [number, number];
type RiverData = { features: { properties: { name: string }; geometry: GeoJSON.Geometry }[] };

function upstreamPaths(raw: unknown) {
  const data = raw as RiverData;
  const segments = (name: string) => {
    const geometry = data.features.find((feature) => feature.properties.name === name)?.geometry;
    if (geometry?.type !== 'MultiLineString') throw new Error('河段缺失');
    return geometry.coordinates as RiverPoint[][];
  };
  // 叙州上游的一小段仍在 Chang Jiang 要素内，在岷江汇入口的最近顶点截开。
  const min = segments('Min')[0];
  const mouth = min[min.length - 1];
  const main = segments('Chang Jiang')[0];
  const end = main.reduce((best, point, i) =>
    haversineKm(point, mouth) < haversineKm(main[best], mouth) ? i : best, 0);
  const upstream = (lines: RiverPoint[][]) => lines.reverse().map((line) => [...line].reverse());
  return [
    upstream([...segments('Min Upper'), min]),
    upstream([...segments('Tuotuo'), ...segments('Tongtian'), ...segments('Jinsha'), main.slice(0, end + 1)]),
  ];
}

function RiverSplitLab({ anchors, onJumpToAnchorOnMap }:
  Pick<EmpiricalLabsModalProps, 'anchors' | 'onJumpToAnchorOnMap'>) {
  const lijiang = anchors.find((a) => a.properties.id === 'anh_1639_lijiang_mufu');
  const rivers = useAtlasData<RiverPoint[][][]>('/data/river_debate.geojson', true, upstreamPaths);
  const paths = rivers.data;
  const [illustrated, setIllustrated] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [replay, setReplay] = useState(0);
  const trace = useRef<SVGSVGElement>(null);
  const leftRef = useRef<HTMLDivElement | null>(null);
  const rightRef = useRef<HTMLDivElement | null>(null);
  const leftClipRef = useRef<HTMLDivElement | null>(null);
  const rightClipRef = useRef<HTMLDivElement | null>(null);
  const dividerRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const leftMapRef = useRef<maplibregl.Map | null>(null);
  const rightMapRef = useRef<maplibregl.Map | null>(null);
  const pinsRef = useRef<HTMLDivElement>(null);

  const [splitPct, setSplitPct] = useState(50);
  const [dragging, setDragging] = useState(false);
  const liveSplit = useRef(50);
  const [activeNode, setActiveNode] = useState(RIVER_FOCUS_NODES[3]);

  const applySplitPctDOM = useCallback((pct: number, commitState = false) => {
    const clamped = Math.max(0, Math.min(100, pct));
    liveSplit.current = clamped;
    if (pinsRef.current && leftMapRef.current) positionPins(leftMapRef.current, pinsRef.current, clamped);
    if (leftClipRef.current) {
      leftClipRef.current.style.clipPath = `inset(0 ${(100 - clamped).toFixed(1)}% 0 0)`;
    }
    if (rightClipRef.current) {
      rightClipRef.current.style.clipPath = `inset(0 0 0 ${clamped}%)`;
    }
    if (dividerRef.current) {
      dividerRef.current.style.left = `clamp(17px, ${clamped}%, calc(100% - 17px))`;
    }
    if (commitState) {
      setSplitPct(Number(clamped.toFixed(1)));
    }
  }, []);

  const flyBothTo = useCallback((node: (typeof RIVER_FOCUS_NODES)[number]) => {
    setReplay(0);
    applySplitPctDOM(node.id === 'rn_minshan' ? 0 : node.id === 'rn_yibin' ? 35 : 100, true);
    setActiveNode(node);
    leftMapRef.current?.flyTo({ center: node.coords, zoom: node.zoom, bearing: 0, pitch: 0, duration: 950 });
  }, [applySplitPctDOM]);

  useLayoutEffect(() => {
    // 回放时标注层不参与布局，退出后按最后的地图位置重排。
    if (!replay && leftMapRef.current && pinsRef.current) {
      positionPins(leftMapRef.current, pinsRef.current, liveSplit.current);
    }
  }, [replay]);

  // 与主图同在布局阶段释放上下文，保证切换时先销毁旧地图。
  useLayoutEffect(() => {
    if (illustrated || mapFailed || !leftRef.current || !rightRef.current) return;

    // 金沙江在西、岷江在东。对半展开时，让两条主线同时落在各自可见的一侧。
    const rightStyle = createParchmentMapStyle(false, 'yugong');
    rightStyle.sources['debate-old'] = { type: 'geojson', data: '/data/river_debate.geojson' };
    rightStyle.layers.push(
      {
        id: 'old-theory-casing',
        type: 'line',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        source: 'debate-old',
        filter: ['in', ['get', 'name'], ['literal', ['Min', 'Min Upper']]],
        paint: {
          'line-color': '#FAF5E8',
          'line-width': 7,
          'line-opacity': 0.72,
        },
      },
      {
        id: 'old-theory-line',
        type: 'line',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        source: 'debate-old',
        filter: ['in', ['get', 'name'], ['literal', ['Min', 'Min Upper']]],
        paint: {
          'line-color': '#9E2A22',
          'line-width': 3.4,
          'line-dasharray': [3, 1.6],
        },
      },
      {
        id: 'downstream-shared-old',
        type: 'line',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        source: 'debate-old',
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
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        source: 'debate-old',
        filter: ['all', ['==', ['get', 'role'], 'xiake_true_source'], ['!=', ['get', 'name'], 'Chang Jiang']],
        paint: {
          'line-color': '#766552',
          'line-width': 1.5,
          'line-dasharray': [2, 3],
          'line-opacity': 0.38,
        },
      }
    );

    const leftStyle = createParchmentMapStyle(false, 'xiake');
    leftStyle.sources['debate-new'] = { type: 'geojson', data: '/data/river_debate.geojson' };
    leftStyle.layers.push(
      {
        id: 'true-source-casing',
        type: 'line',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        source: 'debate-new',
        filter: ['==', ['get', 'role'], 'xiake_true_source'],
        paint: {
          'line-color': '#FAF5E8',
          'line-width': 7,
          'line-opacity': 0.78,
        },
      },
      {
        id: 'true-source-line',
        type: 'line',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        source: 'debate-new',
        filter: ['==', ['get', 'role'], 'xiake_true_source'],
        paint: { 'line-color': '#125852', 'line-width': 3.8 },
      },
      {
        id: 'min-tributary-new',
        type: 'line',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        source: 'debate-new',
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
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        source: 'debate-new',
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
        source: 'debate-new',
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
      minZoom: 2.2,
      maxZoom: 10,
      attributionControl: false,
      cooperativeGestures: window.matchMedia('(pointer: coarse)').matches,
      locale: { 'CooperativeGesturesHandler.MobileHelpText': '双指移动地图' },
    };

    let mLeft: maplibregl.Map;
    let mRight: maplibregl.Map;
    try {
      mLeft = new maplibregl.Map({ ...commonOpts, container: leftRef.current, style: leftStyle });
      leftMapRef.current = mLeft;
      mRight = new maplibregl.Map({ ...commonOpts, container: rightRef.current, style: rightStyle });
      rightMapRef.current = mRight;
    } catch {
      // 第二幅图若未能取得上下文，立即归还第一幅图的资源。
      leftMapRef.current?.remove();
      leftMapRef.current = null;
      setMapFailed(true);
      return;
    }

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

    const drawPins = () => {
      if (pinsRef.current) positionPins(mLeft, pinsRef.current, liveSplit.current);
    };
    mLeft.on('move', drawPins);
    mLeft.on('resize', drawPins);
    mLeft.fitBounds([[90.3, 25.1], [113.7, 35]], {
      padding: { top: 72, bottom: 42, left: 32, right: 32 }, maxZoom: 5.1, duration: 0,
    });
    drawPins();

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
      mLeft.off('move', drawPins);
      mLeft.off('resize', drawPins);
      mLeft.remove();
      mRight.remove();
      leftMapRef.current = null;
      rightMapRef.current = null;
    };
  }, [flyBothTo, mapFailed, illustrated]);

  useEffect(() => {
    const map = leftMapRef.current;
    const svg = trace.current;
    if (!map || !paths || !svg || !replay) return;
    const draw = () => {
      paths.forEach((lines, i) => {
        const d = lines.map((line) => line.map((coord, j) => {
          const p = map.project(coord);
          return (j ? 'L' : 'M') + p.x + ',' + p.y;
        }).join('')).join('');
        svg.children[i].setAttribute('d', d);
      });
    };
    map.on('move', draw);
    map.on('resize', draw);
    draw();
    return () => {
      map.off('move', draw);
      map.off('resize', draw);
    };
  }, [paths, replay]);

  const modes = (
    <div className="water-modes">
      <div>
        <button type="button" className="folio-tab" aria-pressed={!illustrated && !mapFailed}
          onClick={() => { setIllustrated(false); setMapFailed(false); }}>{mapFailed ? '重试舆图' : '卷帘对照'}</button>
        <button type="button" className="folio-tab" aria-pressed={illustrated || mapFailed}
          onClick={() => {
            if (illustrated || mapFailed) return;
            setReplay(0);
            setActiveNode(RIVER_FOCUS_NODES[3]);
            applySplitPctDOM(50, true);
            setIllustrated(true);
          }}>水系图解</button>
      </div>
      <div className="river-legend">
        <span>岷江 · 不及千里</span><span>金沙江 · 二千余里</span>
        <small>据《溯江纪源》</small>
      </div>
    </div>
  );
  if (mapFailed || illustrated) return (
    <div className="river-study">
      {modes}
      {mapFailed && <p role="status">三维舆图不可用，已切换到水系图解。</p>}
      <RiverSketch />
    </div>
  );

  const startTrace = () => {
    if (!paths) return;
    const bounds = new maplibregl.LngLatBounds();
    paths.flat(2).forEach((point) => bounds.extend(point));
    leftMapRef.current?.fitBounds(bounds, { padding: { top: 68, bottom: 36, left: 30, right: 30 }, duration: 0, bearing: 0 });
    setActiveNode(RIVER_FOCUS_NODES[3]);
    setReplay((count) => count + 1);
  };

  return (
    <div className="river-study flex min-h-full flex-col gap-3">
      {modes}
      <div ref={containerRef} className="river-frame relative flex-1 overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <div ref={leftClipRef} className={`absolute inset-0 isolate ${dragging ? 'pointer-events-none' : ''}`}
          style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}>
          <div ref={leftRef} className="size-full" />
        </div>
        <div ref={rightClipRef} className={`absolute inset-0 isolate ${dragging ? 'pointer-events-none' : ''}`}
          style={{ clipPath: `inset(0 0 0 ${splitPct}%)` }}>
          <div ref={rightRef} className="size-full" />
        </div>
        {replay > 0 && (
          <svg key={replay} ref={trace} aria-label="自叙州上溯岷江与金沙江" className="pointer-events-none absolute inset-0 size-full bg-[var(--bg-panel-solid)]/60">
            {['#9E2A22', '#125852'].map((color) => (
              <path key={color} className="river-trace" pathLength="1" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" />
            ))}
          </svg>
        )}
        <div ref={pinsRef} hidden={!!replay} className="pointer-events-none absolute inset-0">
          {RIVER_MAP_PINS.map((pin) => (
            <div key={pin.id} className="river-pin" style={{ color: pin.tone }}>
              <button type="button" tabIndex={-1} title={pin.sub}
                onClick={() => flyBothTo(RIVER_FOCUS_NODES.find((n) => n.id === pin.id)!)}>
                {pin.title}
              </button>
            </div>
          ))}
        </div>
        {activeNode.id === 'rn_shigu' && (
          <figure className="pointer-events-none absolute bottom-3 left-3 bg-[var(--bg-panel-solid)] px-3 py-2">
            <svg viewBox="0 0 166 80" className="w-40" aria-label="石鼓江流与独立正北方向示意">
              <path d="M18 7 L22 53 Q26 88 58 57 L100 15" fill="none" stroke="var(--geo-water)" strokeWidth="4" />
              <path d="M13 30 L21 46 L27 29 M83 21 L105 10 L95 32" fill="var(--geo-water)" />
              <circle cx="39" cy="68" r="4" fill="var(--accent-cinnabar)" />
              <text x="60" y="74" fontSize="13" fill="currentColor">石鼓</text>
              <path d="M145 52 V13 M139 26 L145 13 L151 26" stroke="currentColor" fill="none" strokeWidth="2" />
              <text x="145" y="72" textAnchor="middle" fill="currentColor">正北</text>
            </svg>
          </figure>
        )}
        {!replay && splitPct > 20 && <span className="river-source left-2 text-[var(--geo-water)]">新说 · 金沙江</span>}
        {!replay && splitPct < 80 && <span className="river-source right-2 text-[var(--accent-cinnabar)]">旧说 · 岷江</span>}

        {replay > 0 && <button type="button" className="folio-button absolute right-2 top-2 bg-[var(--bg-panel-solid)]"
          onClick={() => setReplay(0)}>返回卷帘</button>}
        <div
          ref={dividerRef}
          role="slider"
          tabIndex={0}
          aria-label="卷帘分界"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(splitPct)}
          style={{ left: `clamp(17px, ${splitPct}%, calc(100% - 17px))` }}
          onPointerDown={(event) => {
            event.preventDefault();
            event.currentTarget.focus();
            event.currentTarget.setPointerCapture(event.pointerId);
            setDragging(true);
          }}
          onPointerMove={(event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId) || !containerRef.current) return;
            const rect = containerRef.current.getBoundingClientRect();
            applySplitPctDOM(((event.clientX - rect.left) / rect.width) * 100);
          }}
          onLostPointerCapture={() => {
            setDragging(false);
            applySplitPctDOM(liveSplit.current, true);
          }}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            applySplitPctDOM(splitPct + (event.key === 'ArrowLeft' ? -4 : 4), true);
          }}
          hidden={!!replay}
          className="absolute inset-y-0 z-10 flex w-9 -translate-x-1/2 touch-none cursor-ew-resize items-center justify-center"
        >
          <span className="h-full w-px bg-[var(--border-strong)]" />
          <span className="paper-panel-solid absolute top-3/4 -translate-y-1/2 grid size-10 place-items-center text-[var(--accent-cinnabar)]">
            <MoveHorizontal size={17} aria-hidden="true" />
          </span>
        </div>
      </div>

      <div className="river-actions flex flex-wrap items-center justify-between gap-x-4">
        <button type="button" className="folio-primary" disabled={!paths} onClick={startTrace}>{replay ? '重播溯源' : '从叙州溯源'}</button>
        {rivers.failed && <button type="button" className="folio-link" onClick={rivers.retry}>重载河道</button>}
        {replay > 0 ? <span>从三江口逆流而上 · 朱线为岷江，青线为金沙江</span> : <>

        <div className="flex">
          {([['新说', 100], ['对半', 50], ['旧说', 0]] as const).map(([label, pct]) => (
            <button key={label} type="button" aria-pressed={splitPct === pct} className="folio-tab"
              onClick={() => applySplitPctDOM(pct, true)}>{label}</button>
          ))}
        </div>
        <input type="range" min={0} max={100} value={Math.round(splitPct)} aria-label="卷帘比例"
          onChange={(event) => applySplitPctDOM(Number(event.target.value), true)} className="w-24" />
        </>}
      </div>
      <div className="river-places folio-rule grid grid-cols-2 sm:grid-cols-4">
        {RIVER_FOCUS_NODES.map((node,i) => (
          <button key={node.id} type="button" aria-pressed={activeNode.id === node.id} onClick={() => flyBothTo(node)}
            className="folio-tab flex flex-col items-start whitespace-normal border-l border-[var(--border-subtle)] first:border-0 px-3 py-2">
            <i aria-hidden="true" style={{backgroundPosition:paintPosition([15,23,1,17][i])}} />
            <span className="font-serif-cn font-semibold">{node.name}</span>
            <span className="text-[var(--text-secondary)]">{node.desc} · {node.elev}</span>
          </button>
        ))}
      </div>
      {lijiang && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <blockquote className="folio-quote">
            「{lijiang.properties.originalQuote.split('。')[0]}。」
            <cite className="not-italic text-[var(--text-secondary)]"> ——《溯江纪源》</cite>
          </blockquote>
          <button type="button" className="folio-link" onClick={() => onJumpToAnchorOnMap(lijiang)}>在地图查看丽江木府</button>
        </div>
      )}
    </div>
  );
}

function KarstCrossSectionLab({
  anchors,
  onJumpToAnchorOnMap,
}: {
  anchors: AnchorFeature[];
  onJumpToAnchorOnMap: (anchor: AnchorFeature) => void;
}) {
  const [depthPct, setDepthPct] = useState(52);
  const [flowRun, setFlowRun] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [layer, setLayer] = useState(1);
  const activeStratum = KARST_STRATA[layer];
  const drag = useRef<{ id: number; depth: number; frame: number } | null>(null);
  const currentLayer = useRef(1);
  const moveTo = (depth: number, snap = false) => {
    const prior = currentLayer.current;
    const [low, high] = KARST_STRATA[prior].depthRange;
    // 拖动时保留边界两侧的小缓冲带，避免指尖微动来回换文。
    const next = drag.current && depth >= low - 2 && depth <= high + 2
      ? prior : depth < 36 ? 0 : depth < 69 ? 1 : 2;
    if (next !== prior) {
      currentLayer.current = next;
      setLayer(next);
    }
    const center = KARST_STRATA[next].defaultDepth;
    setDepthPct(snap && Math.abs(center - depth) <= 7 ? center : depth);
  };
  const depthAt = (el: HTMLElement, y: number) => {
    const rect = el.getBoundingClientRect();
    return Math.round(Math.max(0, Math.min(100, (y - rect.top) / rect.height * 100)));
  };
  const finishDrag = (id: number, depth?: number) => {
    const touch = drag.current;
    if (!touch || id !== touch.id) return;
    cancelAnimationFrame(touch.frame);
    drag.current = null;
    setDragging(false);
    moveTo(depth ?? touch.depth, true);
  };
  useEffect(() => () => {
    if (drag.current) cancelAnimationFrame(drag.current.frame);
  }, []);
  const jumpAnchor = anchors.find((anchor) => anchor.properties.id === activeStratum.jumpAnchorId);

  return (
    <div className="cave-study grid items-start gap-6 lg:grid-cols-[3fr_2fr] lg:gap-9">
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2">
          <h3 className="folio-heading">岩溶水路</h3>
          <button type="button" className="folio-button" aria-pressed={flowRun > 0}
            onClick={() => setFlowRun(flowRun ? 0 : 1)}>{flowRun ? '收起水路' : '追踪雨水去向'}</button>
        </div>
        <figure>
          <div className="relative touch-none cursor-ns-resize select-none overflow-hidden bg-[var(--bg-canvas)]"
            onPointerDown={(event) => {
              if (drag.current || event.button !== 0 || (event.target as Element).closest('button')) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              const depth = depthAt(event.currentTarget, event.clientY);
              drag.current = { id: event.pointerId, depth, frame: 0 };
              setDragging(true);
              moveTo(depth);
            }}
            onPointerMove={(event) => {
              const touch = drag.current;
              if (!touch || event.pointerId !== touch.id) return;
              touch.depth = depthAt(event.currentTarget, event.clientY);
              if (!touch.frame) touch.frame = requestAnimationFrame(() => {
                touch.frame = 0;
                moveTo(touch.depth);
              });
            }}
            onPointerUp={(event) => finishDrag(event.pointerId, depthAt(event.currentTarget, event.clientY))}
            onPointerCancel={(event) => finishDrag(event.pointerId)}
            onLostPointerCapture={(event) => finishDrag(event.pointerId)}>
            <ResponsiveImage src="/assets/karst_cross_section.png" alt="峰林、溶洞和地下伏流剖面图" className="aspect-video w-full" />
            {KARST_STRATA.map(({ id, depthRange: [low, high] }, i) => (
              <div key={id} aria-hidden="true" className="pointer-events-none absolute inset-x-0 transition-colors"
                style={{ top: low + '%', bottom: Math.max(0, 99 - high) + '%',
                  backgroundColor: i === layer ? 'rgb(255 244 198 / 10%)' : 'rgb(26 20 14 / 22%)' }} />
            ))}
            {flowRun > 0 && <CaveWater />}
            {KARST_STRATA.map((stratum) => (
              <button key={stratum.id} type="button" aria-pressed={activeStratum.id === stratum.id}
                onClick={() => moveTo(stratum.defaultDepth)}
                style={{ left: `${stratum.hotspot.x}%`, top: `${stratum.hotspot.y}%` }}
                className="karst-pin folio-tab absolute z-20 -translate-x-1/2 -translate-y-1/2 bg-[var(--bg-panel-solid)] font-serif-cn">
                {stratum.hotspot.label}
              </button>
            ))}
            <div className="depth-rule pointer-events-none absolute inset-0 z-10"
              style={{ transition: dragging ? 'none' : 'transform 140ms ease-out', transform: `translate3d(0, ${depthPct}%, 0)` }}>
              <div className="-translate-y-1/2 h-0.5 bg-[var(--accent-cinnabar)] shadow-[0_1px_0_#fff8]" />
              <span className="absolute right-0 top-0 -translate-y-1/2 bg-[var(--accent-cinnabar)] px-2 text-white">↕</span>
            </div>
          </div>
        </figure>
        <label className="folio-range mt-2">
          <span>地表</span>
          <input type="range" min={0} max={100} value={depthPct} aria-label="剖面探尺位置" aria-valuetext={activeStratum.title}
            onChange={(event) => moveTo(Number(event.target.value))} />
          <span>地下伏流</span>
        </label>
        <p className="text-[var(--text-secondary)]" aria-live="polite">
          {flowRun ? '雨水沿岩隙渗入，滴入溶洞。汇入落水洞的地表水，沿地下河道流向下游。' : '上下拖动探尺，查看不同深度的岩溶现象。'}
        </p>
      </div>

      <article>
        <div className="flex flex-wrap border-b border-[var(--border-subtle)]">
          {KARST_STRATA.map((stratum, index) => (
            <button key={stratum.id} type="button" aria-pressed={activeStratum.id === stratum.id} className="folio-tab"
              onClick={() => moveTo(stratum.defaultDepth)}>{['峰林', '溶洞', '伏流'][index]}</button>
          ))}
        </div>
        <h3 className="mt-4 font-serif-cn text-xl font-bold">{activeStratum.title}</h3>
        <p className="mt-1 text-[var(--text-secondary)]">示意剖面 · {activeStratum.depthLabel}</p>
        <blockquote className="folio-quote my-5">
          {jumpAnchor && '「' + jumpAnchor.properties.originalQuote + '」'}
          <footer className="text-[var(--text-secondary)]">——{jumpAnchor?.properties.essayTitle} · {jumpAnchor?.properties.ancientName.split('（')[0]}</footer>
        </blockquote>
        <section className="folio-rule pt-3">
          <h4 className="folio-heading">成因简析</h4>
          <p className="folio-copy mt-1">{activeStratum.science}</p>
          <p className="folio-copy mt-2 text-[var(--text-secondary)]">{activeStratum.reaction}</p>
        </section>
        {jumpAnchor && <button type="button" className="folio-link mt-3 px-0" onClick={() => onJumpToAnchorOnMap(jumpAnchor)}>在地图查看</button>}
      </article>
    </div>
  );
}
const KEY_RIDGE_LABELS: Record<string, string> = {
  anh_1623_huashan: '太华山',
  anh_1633_wutaishan: '五台北台',
  anh_1639_dali_cangshan: '点苍山',
};

const phases = Object.keys(PHASE_META) as TravelPhase[];
const phaseColors = ['var(--geo-mountain)', 'var(--geo-water)', 'var(--accent-cinnabar)'];

function ElevationSandtableLab({ anchors, onJumpToAnchorOnMap }:
  Pick<EmpiricalLabsModalProps, 'anchors' | 'onJumpToAnchorOnMap'>) {
  const [selectedId, setSelectedId] = useState('anh_1639_dali_cangshan');
  const [reference, setReference] = useState<AnchorFeature | null>(null);
  const [byYear, setByYear] = useState(false);
  const [focus, setFocus] = useState<TravelPhase | null>(null);
  const [hovered, setHovered] = useState<AnchorFeature | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const visible = focus ? anchors.filter((a) => a.properties.phase === focus) : anchors;
  const selected = visible.find((anchor) => anchor.properties.id === selectedId) ?? visible[0];
  useLayoutEffect(() => {
    const container = viewport.current;
    if (!container) return;
    const trackSelection = () => {
      const point = container.querySelector<SVGCircleElement>('g[aria-pressed="true"] circle');
      if (!point) return;
      const box = point.getBoundingClientRect();
      container.scrollLeft += box.left + box.width / 2 - container.getBoundingClientRect().left - container.clientWidth / 2;
    };
    trackSelection();
    const observer = new ResizeObserver(trackSelection);
    observer.observe(container);
    return () => observer.disconnect();
  }, [selected, byYear, focus]);
  if (!selected) return null;

  const left = 70, right = 914, top = 47, bottom = 279;
  const firstYear = visible[0].properties.year;
  const yearCount = visible[visible.length - 1].properties.year - firstYear + 1;
  const maxElevation = Math.max(4500, ...anchors.map((a) => a.properties.elevationMeters ?? 0));
  const yAt = (height: number) => bottom - height / maxElevation * (bottom - top);
  const xAt = (ratio: number) => left + ratio * (right - left);
  const points = visible.map((anchor, index) => {
    const p = anchor.properties;
    // 每年占同宽一格，同年各站按游记顺序等分，不挤在同一条竖线上。
    const yearGroup = visible.filter((a) => a.properties.year === p.year);
    const inYear = (yearGroup.indexOf(anchor) + 0.5) / yearGroup.length;
    const ratio = byYear ? (p.year - firstYear + inYear) / yearCount : (index + 0.5) / visible.length;
    return { anchor, x: xAt(ratio), y: yAt(p.elevationMeters ?? 0) };
  });
  const tickCount = byYear ? yearCount : visible.length;
  const tickStep = Math.ceil(tickCount / 9);
  const ticks = Array.from({ length: tickCount }, (_, i) => i)
    .filter((i) => i === tickCount - 1 || (i % tickStep === 0 && tickCount - 1 - i >= tickStep / 2));
  const reading = hovered && visible.includes(hovered) ? hovered : selected;
  const r = reading.properties;
  const prior = anchors[anchors.indexOf(reading) - 1]?.properties.elevationMeters;
  const delta = prior != null && r.elevationMeters != null ? r.elevationMeters - prior : null;
  const cursor = points.find((point) => point.anchor === reading)!;
  const p = selected.properties;
  const base = reference?.properties;
  const difference = (r.elevationMeters ?? 0) - (base?.elevationMeters ?? 0);
  // 连接采样点时只在两端之间过渡，不增加虚构的高峰。
  const ridge = points.map(({x,y},i) => {
    if (!i) return 'M' + x + ' ' + y;
    const last = points[i-1];
    const mid = (x+last.x)/2;
    return 'C' + mid + ' ' + last.y + ' ' + mid + ' ' + y + ' ' + x + ' ' + y;
  }).join(' ');
  const wash = ridge + ' V' + bottom + ' H' + points[0].x + 'Z';
  const cover = p.modernComparison.gallery?.[0]?.url || p.modernComparison.imageUrl;

  return (
    <div className="height-study mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <div className="flex">
          {['按站序', '按年份'].map((text, i) => (
            <button type="button" key={text} className="folio-tab" aria-pressed={byYear === !!i}
              onClick={() => { setByYear(!!i); setHovered(null); }}>{text}</button>
          ))}
          {focus && <button type="button" className="folio-link" onClick={() => setFocus(null)}>全部阶段</button>}
        </div>
        <output className="font-serif-cn tabular-nums">
          {r.year} · {r.ancientName.split('（')[0]} · {r.elevationMeters ?? '—'} m · 较前站 {delta == null ? '—' : (delta > 0 ? '+' : '') + delta + ' m'}
        </output>
      </div>
      <div ref={viewport} className="ink-plate ridge-plate scroll-parchment overflow-x-auto">
        <svg viewBox="0 0 960 315"
          onClick={event => {
            if ((event.target as Element).closest('[role=button]')) return;
            const matrix = event.currentTarget.getScreenCTM();
            if (!matrix) return;
            const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
            if (local.x < left || local.x > right || local.y < top || local.y > bottom) return;
            const nearest = points.reduce((a,b) => Math.abs(a.x-local.x) < Math.abs(b.x-local.x) ? a : b);
            setSelectedId(nearest.anchor.properties.id);
            setHovered(null);
          }} className="w-full min-w-[700px]" aria-label="行旅海拔折线图"
          onPointerLeave={() => setHovered(null)}
          onPointerMove={(event) => {
            const matrix = event.currentTarget.getScreenCTM();
            if (!matrix) return;
            const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
            if (local.x < left || local.x > right || local.y < top || local.y > bottom) return setHovered(null);
            setHovered(points.reduce((a, b) => Math.abs(a.x - local.x) < Math.abs(b.x - local.x) ? a : b).anchor);
          }}>
          {phases.map((phase, i) => {
            const group = points.filter(({ anchor }) => anchor.properties.phase === phase);
            if (!group.length) return null;
            const start = points.indexOf(group[0]);
            const end = start + group.length;
            const x1 = start ? (points[start - 1].x + group[0].x) / 2 : left;
            const x2 = end < points.length ? (points[end - 1].x + points[end].x) / 2 : right;
            const toggle = () => { setFocus(focus ? null : phase); setHovered(null); };
            return (
              <g key={phase} fill={phaseColors[i]} role="button" tabIndex={0} aria-pressed={phase === focus}
                aria-label={PHASE_META[phase].label} className="cursor-crosshair" onClick={toggle}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle(); }
                }}>
                <rect x={x1} y="8" width={x2 - x1} height={bottom - 8} opacity=".065" pointerEvents="none" />
                <rect x={x1} y="4" width={x2 - x1} height={top - 4} fill="transparent" />
                <text x={(x1 + x2) / 2} y="30" textAnchor="middle" fontSize="15" className="font-serif-cn cursor-pointer">
                  {PHASE_META[phase].shortLabel}
                </text>
              </g>
            );
          })}
          <path d={`M${left} ${top}V${bottom}H${right}`} fill="none" stroke="var(--border-strong)" />
          {[0, 1000, 2000, 3000, 4000].map((value) => (
            <g key={value} fill="var(--text-secondary)" fontSize="13">
              <line x1={left - 4} x2={right} y1={yAt(value)} y2={yAt(value)} stroke="var(--border-subtle)" strokeDasharray="3 5" />
              <text x={left - 8} y={yAt(value) + 4} textAnchor="end">{value} m</text>
            </g>
          ))}
          {ticks.map((i) => (
            <text key={i} x={xAt((i + 0.5) / tickCount)} y={bottom + 22} textAnchor="middle" fill="var(--text-secondary)" fontSize="13">
              {byYear ? firstYear + i : visible[i].properties.sequence}
            </text>
          ))}
          <defs>
            <linearGradient id="ridge-wash" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--geo-mountain)" stopOpacity=".43" />
              <stop offset="1" stopColor="var(--geo-mountain)" stopOpacity=".035" />
            </linearGradient>
          </defs>
          <clipPath id="mountain-profile"><path d={wash} /></clipPath>
          <image href="/assets/west.webp" x={left} y={top} width={right-left} height={bottom-top}
            preserveAspectRatio="xMidYMid slice" opacity=".67" clipPath="url(#mountain-profile)" pointerEvents="none" />
          <path d={wash} fill="url(#ridge-wash)" pointerEvents="none" />
          <path d={ridge} stroke="#fff9e5" strokeWidth="6" fill="none" pointerEvents="none"/>
          <path d={ridge} stroke="#14584f" strokeWidth="2.6" fill="none" pointerEvents="none"/>
          {base && <path stroke="#995714" strokeWidth="1.6" pointerEvents="none" strokeDasharray="7 3"
            d={`M${left} ${yAt(base.elevationMeters ?? 0)}H${right}`} />}
          <circle cx={cursor.x} cy={cursor.y} r="10" stroke="#a43a24" fill="#f6b37855" pointerEvents="none"/>
          <path stroke="var(--accent-cinnabar)" strokeDasharray="3 4" opacity=".72" pointerEvents="none"
              d={`M${left} ${cursor.y}H${right} M${cursor.x} ${top}V${bottom}`} />
          {points.map(({ anchor, x, y }) => {
            const props = anchor.properties;
            const active = anchor === reading;
            const peak = KEY_RIDGE_LABELS[props.id];
            const select = () => { setSelectedId(props.id); setHovered(null); };
            return (
              <g key={props.id}>
                <g role="button" tabIndex={0} aria-pressed={anchor === selected}
                  aria-label={`${props.year} · ${props.ancientName} · ${props.elevationMeters ?? '—'} m`}
                  className="cursor-pointer" onClick={select} onFocus={() => setHovered(anchor)} onBlur={() => setHovered(null)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(); }
                  }}>
                  <circle cx={x} cy={y} r={byYear && !focus ? 5 : 10} fill="transparent" />
                  <circle cx={x} cy={y} r={active ? 5 : 2.7}
                    fill={active ? 'var(--accent-cinnabar)' : 'var(--text-secondary)'}
                    stroke="var(--bg-panel-solid)" strokeWidth="1" />
                </g>
                {peak && (
                  <text x={x} y={y - 12} textAnchor={x > right - 66 ? 'end' : 'middle'} fontSize="14" className="font-serif-cn pointer-events-none"
                    fill={active ? 'var(--accent-cinnabar)' : 'var(--text-primary)'}>
                    {peak} {props.elevationMeters} m
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="compare-altitude">
        <button type="button" className="folio-button" aria-pressed={!!reference}
          onClick={() => { setHovered(null); setReference(reference ? null : selected); }}>
          {reference ? '取消对照' : '固定此站比高'}
        </button>
        {base ? <span>以{base.ancientName.split('（')[0]}（{base.elevationMeters} m）为准，{r.ancientName.split('（')[0]}
          {difference === 0 ? '与之等高' : (difference > 0 ? '高 ' : '低 ') + Math.abs(difference) + ' m'}</span>
          : <span>点击峰线选站，固定一站后可比较两地海拔。曲线连接各站参考值。</span>}
      </div>
      <div className="elevation-travel">
        <button type="button" aria-label="上一处高程" disabled={selected === visible[0]}
          onClick={() => { setHovered(null); setSelectedId(visible[visible.indexOf(selected) - 1].properties.id); }}>
          <ChevronLeft size={18} />
        </button>
        <input type="range" min={0} max={visible.length - 1} value={visible.indexOf(selected)}
          aria-label="逐站查看海拔" aria-valuetext={p.ancientName + '，海拔' + p.elevationMeters + '米'}
          onChange={(event) => { setHovered(null); setSelectedId(visible[Number(event.target.value)].properties.id); }} />
        <button type="button" aria-label="下一处高程" disabled={selected === visible.at(-1)}
          onClick={() => { setHovered(null); setSelectedId(visible[visible.indexOf(selected) + 1].properties.id); }}>
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="folio-rule mt-4 flex flex-wrap items-start gap-4 py-4">
        {cover && <ResponsiveImage src={cover} alt="" variant="thumb" className="h-16 w-24" />}
        <div className="min-w-[12rem] flex-1">
          <h3 className="folio-heading">{p.ancientName}</h3>
          <p className="text-[var(--text-secondary)]">{p.year} · 海拔 {p.elevationMeters ?? '—'} m</p>
          <p className="folio-copy mt-1 text-[var(--text-secondary)]">{p.modernGeoScience}</p>
        </div>
        <button type="button" className="folio-link px-0" onClick={() => onJumpToAnchorOnMap(selected)}>在地图查看</button>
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

const CATEGORY_LABELS: Array<{ id: ThemeCategory; label: string }> = [
  { id: 'famous_mountain', label: '名山' },
  { id: 'karst', label: '岩溶' },
  { id: 'river_source', label: '江河源流' },
  { id: 'volcano_geothermal', label: '火山地热' },
  { id: 'human_story', label: '人文行旅' },
];

function DistributionBar({ count, total }: { count: number; total: number }) {
  return (
    <>
      <span className="survey-bar h-px w-full bg-[var(--border-subtle)]" aria-hidden="true">
        <span className="block h-[3px] -translate-y-px bg-[var(--text-secondary)]" style={{ width: `${(count / Math.max(1, total)) * 100}%` }} />
      </span>
      <span className="whitespace-nowrap text-right">{count} 处</span>
    </>
  );
}
function WestwardStudy({ anchors, medians, jump }: {
  anchors: AnchorFeature[];
  medians: (number | null)[];
  jump: (anchor: AnchorFeature) => void;
}) {
  const [phase, changePhase] = useState(2);
  const [highlight, highlightStop] = useState<AnchorFeature | null>(null);
  const stops = anchors.filter(a => a.properties.phase === phases[phase]);
  const median = medians[phase];
  const x = median == null ? null : reliefPoint([median, 0])[0];
  const focus = highlight && stops.includes(highlight) ? highlight : stops[0];
  return (
    <section>
      <h3 className="folio-heading">行旅重心西移 <small className="font-normal text-[var(--text-secondary)]">切换分期，比较各期收录地的经度中位数</small></h3>
      <div className="west-study">
        <svg className="ink-plate" viewBox="98 315 590 470" aria-label="三期游踪分布与经度中位线">
          <ReliefBase />
          {x !== null && <>
            <path d={`M${x} 315 V785`} stroke="#92361d" strokeWidth="2" strokeDasharray="6 6" />
            <text x={x} y={350} textAnchor="middle" fill="#812518" fontSize="20" stroke="#fbf0db" strokeWidth="5" paintOrder="stroke">{median?.toFixed(1)}°E</text>
          </>}
          {anchors.map(a => {
            const [cx,cy] = reliefPoint(a.geometry.coordinates);
            const current = a.properties.phase === phases[phase];
            return <circle key={a.id} cx={cx} cy={cy} r={current ? 7 : 4} stroke="#fff2db" strokeWidth="2"
              fill={current ? '#105146' : '#98856c'} opacity={current ? 1 : .65} style={{cursor:'pointer'}}
              onClick={() => { changePhase(phases.indexOf(a.properties.phase)); highlightStop(a); }}>
              <title>{a.properties.year} · {a.properties.ancientName}</title>
            </circle>;
          })}
          {focus && <circle cx={reliefPoint(focus.geometry.coordinates)[0]} cy={reliefPoint(focus.geometry.coordinates)[1]}
            r="11" stroke="#ffedd1" strokeWidth="3" fill="#a23b23" pointerEvents="none" />}
        </svg>
        <div>
          <div className="west-phases">
            {phases.map((item,i) => (
              <button type="button" className="folio-tab" aria-pressed={phase===i} key={item}
                onClick={() => { changePhase(i); highlightStop(null); }}>
                {PHASE_META[item].shortLabel}<small>{medians[i]?.toFixed(1)}°E</small>
              </button>
            ))}
          </div>
          <p>{PHASE_META[phases[phase]].years}　·　{stops.length} 站　·　朱线标记经度中位数</p>
          <div className="west-stops">
            {stops.map(a => <button key={a.id} type="button" aria-pressed={focus === a}
              onClick={() => highlightStop(a)}>{names[a.properties.sequence-1]}</button>)}
          </div>
          {focus && <button className="folio-link" type="button" onClick={() => jump(focus)}>
            {focus.properties.year} · {focus.properties.ancientName.split('（')[0]}　前往舆图 →
          </button>}
        </div>
      </div>
    </section>
  );
}

function XiakeAnalyticsLab({
  anchors, biographyTimeline, onJumpToAnchorOnMap, onJumpToCategoryExplore,
}: Pick<EmpiricalLabsModalProps, 'anchors' | 'biographyTimeline' | 'onJumpToAnchorOnMap' | 'onJumpToCategoryExplore'>) {
  const [openedYear, setOpenedYear] = useState<number | null>(null);
  const yearNote = (year: number) => biographyTimeline?.find((entry) =>
    (year >= 1624 && year <= 1627 && entry.year === '1624–1627') ||
    (year === 1640 && entry.year === '1640–1641'));
  const yearDetail = useRef<HTMLElement>(null);
  useEffect(() => {
    if (openedYear) yearDetail.current?.scrollIntoView({ block: 'nearest' });
  }, [openedYear]);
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
    let events = 0;
    let hazards = 0;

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

      if (p.companion === 'jingwen' || p.companion === 'both') {
        jingwenCount++;
      }
      if (p.companion === 'gupu' || p.companion === 'both') {
        gupuCount++;
      }
      const event = resolveAnchorEvent(p)?.id;
      if (event) events++;
      if (event === 'robbery' || event === 'starvation') hazards++;

      if (i > 0) {
        const prev = anchors[i - 1];
        totalKm += haversineKm(prev.geometry.coordinates, a.geometry.coordinates);
        const diff = (p.elevationMeters ?? 0) - (prev.properties.elevationMeters ?? 0);
        if (diff > 0) totalAscent += diff;
      }
    }

    const longitude = phases.map((phase) => {
      const values = anchors.filter((a) => a.properties.phase === phase)
        .map((a) => a.geometry.coordinates[0]).sort((a, b) => a - b);
      const mid = Math.floor(values.length / 2);
      if (!values.length) return null;
      return values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
    });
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
      events, hazards, longitude,
    };
  }, [anchors]);

  const peak = analytics.maxPeakAnchor;
  const mostStops = Math.max(1, ...analytics.years28.map(({ list }) => list.length));
  const openNote = openedYear ? yearNote(openedYear) : null;
  const openStops = analytics.years28.find(({ year }) => year === openedYear)?.list;

  return (
    <div className="survey-study mx-auto max-w-6xl space-y-8">
      <dl className="grid grid-cols-2 border-y border-[var(--border-subtle)] lg:grid-cols-4 [&>div]:px-4 [&>div]:py-3">
        <div>
          <dt>串联里程</dt>
          <dd className="font-serif-cn text-2xl">{analytics.totalKm.toLocaleString()} <small>km</small></dd>
          <dd className="text-[var(--text-secondary)]">相邻古迹间直线距离之和</dd>
        </div>
        <div className="border-l border-[var(--border-subtle)]">
          <dt>累计爬升</dt>
          <dd className="font-serif-cn text-2xl">{analytics.totalAscent.toLocaleString()} <small>m</small></dd>
          <dd className="text-[var(--text-secondary)]">相邻古迹的正高差之和</dd>
        </div>
        <div className="border-t border-[var(--border-subtle)] lg:border-t-0 lg:border-l">
          <dt>最高海拔</dt>
          <dd className="font-serif-cn text-2xl">{peak?.properties.elevationMeters ?? '—'} <small>m</small></dd>
          {peak && <dd><button type="button" className="folio-link text-left" onClick={() => onJumpToAnchorOnMap(peak)}>{peak.properties.ancientName}</button></dd>}
        </div>
        <div className="border-t border-l border-[var(--border-subtle)] lg:border-t-0">
          <dt>纪事 {analytics.events} 处 · 其中险阻 {analytics.hazards} 处</dt>
          <dd className="font-serif-cn text-lg">实际同行<br />静闻 {analytics.jingwenCount} 站 · 顾仆 {analytics.gupuCount} 站</dd>
          <dd className="text-[var(--text-secondary)]">险阻计遇盗、绝粮</dd>
        </div>
      </dl>

      <section>
        <h3 className="folio-heading mb-3">1613–1640 逐年行旅</h3>
        <div className="survey-years grid grid-cols-4 border-t border-[var(--border-subtle)] sm:grid-cols-7 lg:grid-cols-14">
          {analytics.years28.map(({ year, list }) => {
            const hasBio = !!yearNote(year);
            const label = list.length ? list.length + ' 处' : !hasBio ? '未收录' : year === 1640 ? '归里' : '侍母居丧';
            return (
              <button key={year} type="button" disabled={!list.length && !hasBio}
                aria-label={year + ' 年 · ' + label} aria-expanded={year === openedYear}
                title={list.map((anchor) => anchor.properties.ancientName.split('（')[0]).join('、') || label}
                onClick={() => setOpenedYear(openedYear === year ? null : year)}
                className="group flex flex-col items-center border-b border-[var(--border-subtle)] px-0.5 py-2 text-[13px] enabled:hover:bg-[var(--bg-elevated)] aria-expanded:bg-[var(--accent-cinnabar-bg)] disabled:opacity-100">
                {year}
                <span className="mt-1 h-5 w-3 content-end" aria-hidden="true">
                  <span className="block bg-[var(--geo-mountain)] group-hover:bg-[var(--accent-cinnabar)]" style={{ height: (list.length / mostStops) * 100 + '%' }} />
                </span>
                <span className={hasBio ? 'text-[var(--accent-cinnabar)]' : 'text-[var(--text-secondary)]'}>{label}</span>
              </button>
            );
          })}
        </div>
        {openedYear && (
          <article ref={yearDetail} className="mt-4" aria-live="polite">
            {openNote ? (
              <>
                <h4 className="folio-heading">{openNote.year} · {openNote.title}</h4>
                <p className="mt-1 text-[var(--text-secondary)]">生平年谱 · {openNote.ganzhi}</p>
                <p className="folio-copy mt-1">{openNote.detail}</p>
              </>
            ) : (
              <>
                <h4 className="folio-heading">{openedYear} 年 · 在舆图上查看</h4>
                <div className="flex flex-wrap gap-x-5">
                  {openStops?.map((anchor) => (
                    <button key={anchor.id} type="button" className="folio-link flex items-center text-left"
                      onClick={() => onJumpToAnchorOnMap(anchor)}>
                      {anchor.properties.ancientName}<ChevronRight size={15} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </>
            )}
          </article>
        )}
      </section>

      <WestwardStudy anchors={anchors} medians={analytics.longitude} jump={onJumpToAnchorOnMap} />

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <section>
          <h3 className="folio-heading mb-2">行旅分期</h3>
          {phases.map((phase) => (
            <div key={phase} className="folio-rule grid grid-cols-[8.5rem_minmax(0,1fr)_3rem] items-center gap-3 py-2">
              <div>
                <div>{PHASE_META[phase].shortLabel}</div>
                <div className="text-[var(--text-secondary)]">{PHASE_META[phase].years}</div>
              </div>
              <DistributionBar count={analytics.phaseCounts[phase]} total={anchors.length} />
            </div>
          ))}
        </section>
        <section>
          <h3 className="folio-heading mb-2">专题分布</h3>
          {CATEGORY_LABELS.map(({ id, label }) => (
            <button key={id} type="button" disabled={!onJumpToCategoryExplore}
              onClick={() => onJumpToCategoryExplore?.(id)}
              className="folio-rule grid w-full grid-cols-[8.5rem_minmax(0,1fr)_3rem] items-center gap-3 py-2 text-left enabled:hover:text-[var(--accent-cinnabar)]">
              <span>{label}</span>
              <DistributionBar count={analytics.catCounts[id]} total={anchors.length} />
            </button>
          ))}
        </section>
      </div>
    </div>
  );
}
export function EmpiricalLabsModal({
  anchors,
  biographyTimeline,
  onJumpToAnchorOnMap,
  onJumpToCategoryExplore,
  onClose,
  labTab,
  onChangeLabTab,
}: EmpiricalLabsModalProps) {

  const studies = {
    river: ['溯江纪源','两江之中，何者为源？','拖动分界线对照两说，或打开水系图解，循江上溯。',5],
    karst: ['喀斯特剖面','峰林之下，流水何往？','移动探尺，从地表峰丛进入石灰岩深处。',22],
    elevation: ['行旅高程','从海滨到高山','逐站对照海拔，读他在不同高度留下的记述。',15],
    analytics: ['行程总览','二十八年游踪','选择年份与专题，沿时间找回游记中的地点。',7]
  } as const;
  return (
    <section aria-label="格物考据" className="research-sheet paper-panel-solid reading-leaf fixed app-top inset-x-3 bottom-3 z-30 flex flex-col overflow-hidden md:inset-x-5 md:bottom-5">
      <header className="grid shrink-0 grid-cols-[1fr_auto] items-center gap-x-4 border-b border-[var(--border-subtle)] px-3 md:grid-cols-[auto_minmax(0,1fr)_auto] md:px-6">
        <h2 className="font-serif-cn text-xl font-bold py-2">格物考据</h2>
        <nav aria-label="考据栏目" className="col-span-2 row-start-2 grid grid-cols-[4fr_5fr_4fr_4fr] md:col-start-2 md:col-span-1 md:row-start-1 md:flex md:justify-center">
          {(Object.keys(studies) as LabTab[]).map((id,i)=>(
            <button key={id} type="button" aria-pressed={labTab===id} className="folio-tab"
              onClick={()=>onChangeLabTab(id)}>
              <i style={{backgroundPosition:paintPosition(studies[id][3])}}/>
              <span><small aria-hidden="true" data-numeral={'第'+'一二三四'[i]+'题'}/>{studies[id][0]}</span>
            </button>
          ))}
        </nav>
        {onClose && <button type="button" onClick={onClose} aria-label="关闭格物考据" className="folio-close col-start-2 row-start-1 md:col-start-3"><X size={18} /></button>}
      </header>
      <div className="study-intro">
        <h3>{studies[labTab][1]}</h3><p>{studies[labTab][2]}</p>
      </div>
      <div key={labTab} className="research-pages min-h-0 flex-1 overflow-y-auto p-3 scroll-parchment md:p-6">
        {labTab === 'river' && <RiverSplitLab anchors={anchors} onJumpToAnchorOnMap={onJumpToAnchorOnMap} />}
        {labTab === 'karst' && <KarstCrossSectionLab anchors={anchors} onJumpToAnchorOnMap={onJumpToAnchorOnMap} />}
        {labTab === 'elevation' && <ElevationSandtableLab anchors={anchors} onJumpToAnchorOnMap={onJumpToAnchorOnMap} />}
        {labTab === 'analytics' && <XiakeAnalyticsLab biographyTimeline={biographyTimeline} anchors={anchors} onJumpToAnchorOnMap={onJumpToAnchorOnMap} onJumpToCategoryExplore={onJumpToCategoryExplore} />}
      </div>
    </section>
  );
}
