import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { ResponsiveImage } from '../common/ResponsiveImage';
import { LocateFixed, Map as MapIcon, Ruler, X } from 'lucide-react';
import { names, transport } from '../story/waypoints';
import { installLandmarks } from './landmarks';
import { towns } from '../../map/towns';
import './map.css';
import { createParchmentMapStyle, getSkySpec } from '../../map/parchmentStyle';
import { anchorSymbolMeta, PHASE_META, resolveAnchorEvent, SYMBOL_CATALOG } from '../../map/symbolMapping';
import { actForSequence, isCompanionStop, isScienceStop, JIANGYIN_ID, type StoryState } from '../../state/atlasState';
import type { AnchorFeature, MapBasemapMode, SymbolSpriteId } from '../../types/xiake';
import type { Passage } from '../../state/journey';
import { illustratedRoute, isContinuousLeg, runPassage, stopCamera } from './passageMotion';
import { FallbackMap } from './FallbackMap';
import { PassageTrace } from './PassageTrace';

export type MapInsets = Required<maplibregl.PaddingOptions>;

interface XiakeMapCanvasProps {
  onTrace: (from:AnchorFeature,to:AnchorFeature)=>void;
  anchors: AnchorFeature[];
  visibleAnchors: AnchorFeature[];
  activeAnchor: AnchorFeature | null;
  passage: Passage | null;
  story: StoryState | null;
  showRoutes: boolean;
  basemapMode: MapBasemapMode;
  reliefEnabled: boolean;
  onReliefFailure: () => void;
  toolsRef: (element: HTMLDivElement | null) => void;
  onSelectAnchor: (anchor: AnchorFeature) => void;
  flyTriggerKey: number;
  padding: MapInsets;
  regionsOpen: boolean;
  onRegionsOpenChange: (open: boolean) => void;
  rightPanelOccupied: boolean;
  measureMode: boolean;
  onMeasureModeChange: (open: boolean) => void;
  legendExpanded: boolean;
  onLegendExpandedChange: (open: boolean) => void;
  stopPickerOpen: boolean;
  onStopPickerOpenChange: (open: boolean) => void;
  selectedSpriteFilter: SymbolSpriteId | null;
  playbackMs?: number;
  overviewRevision?: number;
  onManualInteraction?: () => void;
  onSelectSprite?: (sprite: SymbolSpriteId | null) => void;
}

const EMPTY_COLLECTION: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };
const ANCHOR_SOURCE = 'xiake-anchors';
const ROUTE_SOURCE = 'xiake-routes';
const MEASURE_SOURCE = 'xiake-measure-line';
const ANCHOR_HIT_LAYER = 'xiake-anchor-hit';
const JINGWEN_COLOR = '#225580';
const GUPU_COLOR = '#89631C';

const GEO_LABELS: Array<{ text: string; coords: [number, number]; kind: 'sea' | 'region' | 'river' }> = [
  { text: '东海', coords: [124.2, 29.3], kind: 'sea' },
  { text: '东海', coords: [122.18, 28.75], kind: 'sea' },
  { text: '武夷山脉', coords: [116.82, 26.43], kind: 'region' },
  { text: '秦岭', coords: [108.5, 33.7], kind: 'region' },
  { text: '太行山脉', coords: [113.83, 37.28], kind: 'region' },
  { text: '南岭', coords: [113.7, 24.9], kind: 'region' },
  { text: '四川盆地', coords: [105.6, 30.6], kind: 'region' },
  { text: '黄河', coords: [111, 36.7], kind: 'river' },
  { text: '长江', coords: [112.5, 30.2], kind: 'river' },
  { text: '南海', coords: [115.6, 19.6], kind: 'sea' },
  { text: '江南', coords: [119.3, 30.8], kind: 'region' },
  { text: '横断山脉', coords: [98.9, 28.0], kind: 'region' },
  { text: '云贵高原', coords: [104.5, 25.3], kind: 'region' },
  { text: '金沙江', coords: [101.4, 26.5], kind: 'river' },
  { text: '扬子江', coords: [116.8, 30.3], kind: 'river' },
];

const REGION_PRESETS = [
  { id: 'all', label: '全图', center: [109.5, 28.5] as [number, number], zoom: 4.35 },
  { id: 'east', label: '东南', center: [118.5, 28.2] as [number, number], zoom: 5.8 },
  { id: 'north', label: '北岳', center: [112.5, 36.8] as [number, number], zoom: 5.5 },
  { id: 'sw', label: '西南', center: [103.5, 25.2] as [number, number], zoom: 5.7 },
];

// Use the same projected units as the passage animation. Fit the unobstructed rectangle only once.
function frameStops(map: maplibregl.Map, stops: AnchorFeature[], padding: MapInsets, duration: number) {
  if (!stops.length) return;
  const host = map.getContainer();
  const width = host.clientWidth - padding.left - padding.right;
  const height = host.clientHeight - padding.top - padding.bottom;
  const x = Math.max(0, Math.min(68, width * 0.18));
  const y = Math.max(0, Math.min(65, height * 0.24));
  const bounds = stops.reduce((b, a) => b.extend(a.geometry.coordinates), new maplibregl.LngLatBounds());
  if (width < 8 || height < 8) return;
  const nw = maplibregl.MercatorCoordinate.fromLngLat(bounds.getNorthWest());
  const se = maplibregl.MercatorCoordinate.fromLngLat(bounds.getSouthEast());
  const scale = Math.min((width-2*x)/Math.max(1e-9,se.x-nw.x), (height-2*y)/Math.max(1e-9,se.y-nw.y));
  const center = new maplibregl.MercatorCoordinate((nw.x+se.x)/2,(nw.y+se.y)/2).toLngLat();
  map.easeTo({center, padding, zoom: Math.min(7.7,Math.log2(scale/512)), duration, pitch:0, bearing:0});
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

function buildGeodesicArc(a: [number, number], b: [number, number], segments = 32): [number, number][] {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const lat1 = toRad(a[1]);
  const lon1 = toRad(a[0]);
  const lat2 = toRad(b[1]);
  const lon2 = toRad(b[0]);

  const d =
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin((lat2 - lat1) / 2) ** 2 +
          Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2
      )
    );
  if (d < 1e-6) return [a, b];

  const out: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const f = i / segments;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
    const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    out.push([toDeg(Math.atan2(y, x)), toDeg(Math.atan2(z, Math.hypot(x, y)))]);
  }
  return out;
}

function routeFeature(
  from: AnchorFeature,
  to: AnchorFeature,
  properties: { kind: string; color: string; opacity: number; width: number },
): GeoJSON.Feature<GeoJSON.LineString> {
  return {
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: illustratedRoute(from,to) },
    properties: { fromSeq: from.properties.sequence, toSeq: to.properties.sequence, ...properties },
  };
}

function buildRoutes(
  anchors: AnchorFeature[],
  visible: AnchorFeature[],
  story: StoryState | null,
): GeoJSON.FeatureCollection {
  const reached = new Set(visible);
  const features: GeoJSON.Feature[] = [];
  for (let index = 1; index < anchors.length; index += 1) {
    const from = anchors[index - 1];
    const to = anchors[index];
    if (!reached.has(from) || !reached.has(to)) continue;
    const { phase, sequence: toSeq } = to.properties;
    // 早年多次出游，分开各年；自 1636 西南行起为连续的长程。
    if (!isContinuousLeg(from, to)) continue;
    if (story && !story.isEpilogue && toSeq > story.cursorSequence) {
      features.push(routeFeature(from, to, {
        kind: 'ahead', color: '#993d26', opacity: toSeq === story.cursorSequence + 1 ? 0.92 : 0.62, width: 2.2,
      }));
      continue;
    }
    const pastAct = !!story && !story.isEpilogue && actForSequence(toSeq) < story.actIndex;
    const current = !!story && !story.isEpilogue && toSeq === story.cursorSequence;
    features.push(routeFeature(from, to, {
      kind: 'journey', color: current ? '#B6341A' : pastAct ? '#504034' : PHASE_META[phase].color,
      opacity: current ? 1 : pastAct ? 0.26 : 1, width: current ? 5.4 : pastAct ? 2.1 : 3.1,
    }));
    if (!story || story.isEpilogue || story.actIndex < 2 || story.perspective !== 'human') continue;
    // 南宁永诀后携骨西行，初至鸡足山瘗骨。顾仆随行至重返鸡足山。
    if (toSeq >= 19 && toSeq <= 25) {
      features.push(routeFeature(from, to, { kind: 'jingwen', color: JINGWEN_COLOR, opacity: 0.92, width: 2.8 }));
    }
    if (toSeq >= 26 && toSeq <= 31) {
      features.push(routeFeature(from, to, { kind: 'carried', color: JINGWEN_COLOR, opacity: 0.92, width: 2.9 }));
    }
    if (toSeq >= 19 && toSeq <= 36) {
      features.push(routeFeature(from, to, { kind: 'gupu', color: GUPU_COLOR, opacity: 0.86, width: 2.25 }));
    }
  }
  return { type: 'FeatureCollection', features };
}

function installDataLayers(map: maplibregl.Map) {
  for (const id of [ROUTE_SOURCE, MEASURE_SOURCE, ANCHOR_SOURCE]) {
    map.addSource(id, { type: 'geojson', data: EMPTY_COLLECTION });
  }
  map.addLayer({
    id: 'xiake-current-route-casing',
    type: 'line',
    source: ROUTE_SOURCE,
    filter: ['==', ['get', 'kind'], 'journey'],
    layout: { 'line-cap': 'round' },
    paint: { 'line-color': '#FAF5E8', 'line-width': 6.8, 'line-opacity': 0.85 },
  });
  for (const [kind, offset, dash] of [
    ['ahead', 0, [2, 2]], ['journey', 0, undefined], ['jingwen', -4, undefined], ['carried', -4, [3.5, 3]], ['gupu', 4, undefined],
  ] as const) {
    map.addLayer({
      id: 'xiake-route-' + kind,
      type: 'line',
      source: ROUTE_SOURCE,
      filter: ['==', ['get', 'kind'], kind],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['get', 'color'],
        'line-width': ['get', 'width'],
        'line-opacity': ['get', 'opacity'],
        'line-offset': offset,
        ...(dash ? { 'line-dasharray': [...dash] } : {}),
      },
    });
  }
  map.addLayer({id:'trace-selection',type:'line',source:ROUTE_SOURCE,
    filter:['==',['get','fromSeq'],-1],paint:{'line-color':'#f8c56e','line-width':7,'line-opacity':0.97},
    layout:{'line-cap':'round','line-join':'round'}});
  map.addLayer({id:'trace-targets',type:'line',source:ROUTE_SOURCE,
    paint:{'line-color':'#000','line-width':18,'line-opacity':0}});
  map.addLayer({
    id: 'xiake-measure-dash', type: 'line', source: MEASURE_SOURCE,
    paint: { 'line-color': '#9E2A22', 'line-width': 2.6, 'line-dasharray': [2.2, 1.4] },
  });
  map.addLayer({
    id: 'xiake-anchor-dots', type: 'circle', source: ANCHOR_SOURCE,
    filter: ['!', ['get', 'isActive']],
    paint: {
      'circle-color': '#a23c20', 'circle-stroke-color': '#fff6db', 'circle-stroke-width': 1.8,
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 3, 5, 4, 8, 5],
    },
  });
  // 独立透明命中区，保留被碰撞隐藏的站点和相邻重访记录的可选性。
  map.addLayer({
    id: ANCHOR_HIT_LAYER, type: 'circle', source: ANCHOR_SOURCE,
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'],
        4, ['case', ['get', 'isActive'], 24, 9],
        8, ['case', ['get', 'isActive'], 29, 17]],
      'circle-opacity': 0,
    },
  });
}

// 用本地宋体生成注记图像，参与 MapLibre 碰撞检测，无需远端字库。
function installLabels(map: maplibregl.Map, woodblock: boolean, anchors: AnchorFeature[]) {
  const source = 'xiake-geography';
  const sprite = (key: string, text: string, size: number, color: string, bold = false, spacing = 3, town = false) => {
    const canvas = document.createElement('canvas');
    const step = size + spacing;
    canvas.width = step * text.length + 14;
    canvas.height = size + 14;
    const ctx = canvas.getContext('2d')!;
    ctx.font = (bold ? 'bold ' : '') + size + 'px ' +
      (town ? '"Microsoft YaHei","PingFang SC",sans-serif' : '"Songti SC","SimSun",serif');
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = bold ? 8 : 6;
    ctx.strokeStyle = woodblock ? '#F7F4EA' : '#F6F0DC';
    ctx.fillStyle = woodblock ? '#393730' : color;
    Array.from(text).forEach((char, i) => {
      const x = 7 + (i + 0.5) * step;
      ctx.strokeText(char, x, canvas.height / 2);
      ctx.fillText(char, x, canvas.height / 2);
    });
    map.addImage(key, ctx.getImageData(0, 0, canvas.width, canvas.height), { pixelRatio: 2 });
  };
  // 当前站使用 HTML 题签。为其登记一个透明的同尺寸碰撞框，防止城镇和站名穿过题签。
  const blank = document.createElement('canvas');
  blank.width = 288;
  blank.height = 72;
  map.addImage('bookmark-space', blank.getContext('2d')!.getImageData(0, 0, 288, 72), { pixelRatio: 2 });
  for (const { properties: p } of anchors) {
    sprite('name-' + p.sequence, p.ancientName.split('（')[0], 28, '#2E3025', true, 2);
  }
  const features: GeoJSON.Feature[] = GEO_LABELS.map(({ text, coords, kind }, i) => {
    const icon = 'geo-' + i;
    sprite(icon, text, kind === 'river' ? 28 : 39, kind === 'region' ? '#59492D' : '#1A515D', false, 14);
    return { type: 'Feature', geometry: { type: 'Point', coordinates: coords },
      properties: { icon, rank: 9, minZoom: i === 1 ? 6 : 3.5, maxZoom: i === 0 ? 6 : 9 } };
  });
  towns.forEach(([text, x, y, rank], i) => {
    const icon = 'town-' + i;
    sprite(icon, text, rank <= 2 ? 31 : 28, '#343C30', false, 3, true);
    features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [x, y] },
      properties: { icon, rank, minZoom: rank <= 2 ? 4.85 : rank <= 5 ? 5.8 : 6.8, maxZoom: 18 } });
  });
  map.addSource(source, { type: 'geojson', data: { type: 'FeatureCollection', features } });
  map.addLayer({
    id: 'xiake-geographic-names', type: 'symbol', source,
    filter: ['all', ['>=', ['zoom'], ['get', 'minZoom']], ['<', ['zoom'], ['get', 'maxZoom']]],
    layout: { 'icon-image': ['get', 'icon'], 'symbol-sort-key': ['get', 'rank'], 'icon-padding': 7 },
    paint: { 'icon-opacity': ['case', ['==', ['get', 'rank'], 9], 0.73, 0.72] },
  });
}

function installSymbols(map: maplibregl.Map) {
  map.addLayer({
    id: 'xiake-stop-names', type: 'symbol', source: ANCHOR_SOURCE,
    filter: ['all', ['!', ['get', 'isActive']], ['>=', ['zoom'], ['get', 'minZoom']]],
    layout: {
      'icon-image': ['get', 'spriteId'],
      'icon-anchor': 'center',
      'icon-offset': [0,-19],
      'icon-size': ['interpolate',['linear'],['zoom'],3,0.72,4.6,0.89,6,1.14,8,1.44],
      'icon-padding': 2,
      'symbol-sort-key': ['get', 'priority'],
    },
    paint: { 'icon-opacity': ['case', ['get', 'isMuted'], 0.68, 1] },
  });
  map.addLayer({
    id: 'xiake-bookmark-space', type: 'symbol', source: ANCHOR_SOURCE,
    filter: ['==', ['get', 'reserveLabel'], true],
    layout: { 'icon-image': 'bookmark-space', 'icon-anchor': 'top', 'icon-offset': [0, 12],
      'icon-allow-overlap': true },
  });
  map.addLayer({
    id: 'xiake-anchor-current', type: 'symbol', source: ANCHOR_SOURCE,
    filter: ['==', ['get', 'isActive'], true],
    layout: {
      'icon-image': ['get', 'spriteId'],
      'icon-size': ['interpolate', ['linear'], ['zoom'], 3, 1.03, 6, 1.45, 8, 1.8, 12, 2],
      'icon-offset':[0,-19],
      'icon-padding': 1,
      'icon-allow-overlap': true,
      'icon-ignore-placement': false,
    },
  });
}

function isDemError(event: { error: Error; sourceId?: string }): boolean {
  return event.sourceId === 'relief-dem' || event.sourceId === 'terrain-dem' ||
    /terrarium|elevation-tiles-prod|raster-dem|terrain-dem|relief-dem/i.test(event.error.message);
}

interface StopPicker {
  x: number;
  y: number;
  ids: string[];
}

export function XiakeMapCanvas({
  onTrace,
  anchors, visibleAnchors, activeAnchor, passage, story, showRoutes, basemapMode, reliefEnabled, onReliefFailure,
  toolsRef, onSelectAnchor, flyTriggerKey, padding, rightPanelOccupied,
  regionsOpen, onRegionsOpenChange, measureMode, onMeasureModeChange, legendExpanded, onLegendExpandedChange,
  stopPickerOpen, onStopPickerOpenChange, selectedSpriteFilter, onSelectSprite, playbackMs, onManualInteraction, overviewRevision = 0,
}: XiakeMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const traceRef = useRef<SVGSVGElement>(null);
  const stopPassageRef = useRef<(() => void) | null>(null);
  const arrivingRef = useRef<Passage | null>(null);
  const styleEpoch = useRef(0);
  const cameraRef = useRef<{ revision: number; epilogue: boolean; padding: MapInsets; measuring: boolean; overview: number; framed: boolean; width: number; height: number } | null>(null);
  const reliefApplied = useRef(false);
  const labelMarkerRef = useRef<maplibregl.Marker | null>(null);
  const [readyEpoch, setReadyEpoch] = useState(0);
  const [retry, setRetry] = useState(0);
  const [painted, setPainted] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [mapWarning, setMapWarning] = useState<'dem' | 'map' | null>(null);
  const [span, setSpan] = useState<number|null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [picker, setPicker] = useState<StopPicker | null>(null);
  const [measurePoints, setMeasurePoints] = useState<AnchorFeature[]>([]);
  const [measureCompact, setMeasureCompact] = useState(false);

  // 故事保留未至的地名，测距不受先前的搜索或筛选限制。
  const displayed = story || measureMode ? anchors : visibleAnchors;
  const visibleById = useMemo(() => new Map(displayed.map((anchor) => [anchor.properties.id, anchor])), [displayed]);
  const interaction = useRef({ measureMode, visibleById, onSelectAnchor, onStopPickerOpenChange, reliefEnabled, onReliefFailure, onManualInteraction });
  useLayoutEffect(() => {
    interaction.current = { measureMode, visibleById, onSelectAnchor, onStopPickerOpenChange, reliefEnabled, onReliefFailure, onManualInteraction };
  }, [measureMode, visibleById, onSelectAnchor, onStopPickerOpenChange, reliefEnabled, onReliefFailure, onManualInteraction]);

  const epilogue = story?.isEpilogue ?? false;
  const mapAnchor = activeAnchor && visibleById.has(activeAnchor.properties.id) ? activeAnchor : null;
  const emphasis = story && !epilogue && story.actIndex >= 2 ? story.perspective : null;
  const activeAct = story?.actIndex;
  const anchorData = useMemo<GeoJSON.FeatureCollection>(() => ({
    type: 'FeatureCollection',
    features: displayed.map((anchor) => {
      const { id, phase, sequence, companion } = anchor.properties;
      const arriving = id === passage?.to.properties.id;
      const isActive = epilogue ? id === JIANGYIN_ID : anchor === activeAnchor;
      const isEmphasized = epilogue ? id === JIANGYIN_ID : emphasis === 'science'
        ? actForSequence(sequence) === activeAct && isScienceStop(anchor)
        : emphasis === 'human' && sequence >= 18 && (isCompanionStop(anchor) ||
          companion === 'both' || companion === 'jingwen' || companion === 'gupu');
      const { importance, placeGroupId } = anchorSymbolMeta(anchor.properties);
      const keyStop = isEmphasized && (epilogue || actForSequence(sequence) === activeAct);
      const event = resolveAnchorEvent(anchor.properties);
      const rank = keyStop || event ? 0 : importance === 'backbone' ? 1 : importance === 'regional' ? 2 : 3;
      return {
        type: 'Feature', geometry: anchor.geometry,
        properties: {
          id, phase, sequence, importance, placeGroupId, labelId: 'name-' + sequence,
          spriteId: (isActive ? 'here-' : 'site-') + sequence,
          priority: arriving ? -1 : rank * 100 + (keyStop ? 0 : 40) + sequence,
          minZoom: arriving || rank < 2 || [5,6,7,11,12,14,17,21,24,26,29,32,34].includes(sequence) ? 0 : rank === 2 ? 4.9 : 5.5,
          isActive, reserveLabel: isActive && !measureMode && !passage, isMuted: !arriving && !!emphasis && !isEmphasized,
        },
      };
    }),
  }), [displayed, activeAnchor, epilogue, emphasis, activeAct, measureMode, passage]);
  const routeData = useMemo(() => showRoutes && !measureMode ? buildRoutes(anchors, displayed, story) : EMPTY_COLLECTION,
    [anchors, displayed, story, showRoutes, measureMode]);
  const departure = span ? anchors[span-1] : null;
  const destination = span ? anchors[span] : null;
  useEffect(()=>{
    const map=mapRef.current;
    if(map?.getLayer('trace-selection'))map.setFilter('trace-selection',['==',['get','fromSeq'],span??-1]);
  },[span,readyEpoch]);
  useEffect(()=>setSpan(null),[measureMode,legendExpanded,regionsOpen,flyTriggerKey,showRoutes,passage,rightPanelOccupied,visibleAnchors]);
  const measureData = useMemo<GeoJSON.FeatureCollection>(() => {
    if (!measureMode || measurePoints.length < 2) return EMPTY_COLLECTION;
    return { type: 'FeatureCollection', features: [{
      type: 'Feature', properties: {},
      geometry: { type: 'LineString', coordinates: buildGeodesicArc(measurePoints[0].geometry.coordinates, measurePoints[1].geometry.coordinates, 36) },
    }] };
  }, [measureMode, measurePoints]);
  useEffect(() => {
    if (!measureMode) setMeasurePoints((previous) => previous.length ? [] : previous);
    else setMeasurePoints((previous) => previous.every((anchor) => visibleById.has(anchor.properties.id)) ? previous : []);
  }, [measureMode, visibleById]);

  useLayoutEffect(() => {
    if (!measureMode || measurePoints.length !== 2) setMeasureCompact(false);
  }, [measureMode, measurePoints]);

  useLayoutEffect(() => {
    if (!containerRef.current) return;
    setPainted(false);
    setMapFailed(false);
    setMapWarning(null);
    let map: maplibregl.Map;
    try {
      const initial = epilogue ? null : mapAnchor;
      map = new maplibregl.Map({
        container: containerRef.current,
        center: initial?.geometry.coordinates ?? [109.5, 28.5],
        zoom: initial ? 6.8 : 4.35,
        minZoom: 2, maxZoom: 13, renderWorldCopies: false,
        attributionControl: { compact: true },
      });
    } catch {
      containerRef.current.replaceChildren();
      setMapFailed(true);
      return;
    }

    mapRef.current = map;
    const reveal = () => { if (mapRef.current === map) setPainted(true); };
    map.once("load", reveal);
    const timeout = window.setTimeout(reveal, 2600);
    map.on('error', (event) => {
      if (mapRef.current !== map) return;
      if (isDemError(event)) {
        if (interaction.current.reliefEnabled) {
          interaction.current.reliefEnabled = false;
          setMapWarning('dem');
          interaction.current.onReliefFailure();
        }
        return;
      }
      setMapWarning((warning) => warning === 'dem' ? warning : 'map');
      console.warn('舆图图层载入异常', event.error);
    });
    map.on('webglcontextlost', () => {
      if (mapRef.current === map) setMapFailed(true);
    });
    map.on('webglcontextrestored', () => {
      if (mapRef.current === map) setMapFailed(false);
    });

    map.addControl(new maplibregl.ScaleControl({maxWidth:88,unit:'metric'}), 'bottom-left');
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: false }), 'bottom-right');
    const manual = () => {
      stopPassageRef.current?.();
      arrivingRef.current = null;
      if (cameraRef.current) cameraRef.current.framed = false;
      interaction.current.onManualInteraction?.();
    };
    map.on('dragstart', manual);
    map.on('mouseenter','trace-targets',()=>{map.getCanvas().style.cursor='pointer';});
    map.on('mouseleave','trace-targets',()=>{map.getCanvas().style.cursor='';});
    map.on('movestart', (event) => {
      if (event.originalEvent) manual();
      setHoveredId(null);
      interaction.current.onStopPickerOpenChange(false);
    });
    map.on('click', (event) => {
      manual();
      const { visibleById, onStopPickerOpenChange, measureMode } = interaction.current;
      if (!map.getLayer(ANCHOR_HIT_LAYER)) return;
      const { x, y } = event.point;
      // Route strokes take precedence over transparent corners of the painted icons,
      // except within the dot's touch radius. Clicking a place still opens its drawer.
      const route = !measureMode && map.getLayer('trace-targets')
        ? map.queryRenderedFeatures([x,y],{layers:['trace-targets']})[0] : undefined;
      const atDot = route && map.queryRenderedFeatures([x,y],{layers:[ANCHOR_HIT_LAYER]}).some(f=>{
        if(f.geometry.type!=='Point')return false;
        const center=map.project(f.geometry.coordinates as [number,number]);
        return Math.hypot(center.x-x,center.y-y)<15;
      });
      if(route&&!atDot) {
        setSpan(route.properties.fromSeq);onStopPickerOpenChange(false);return;
      }
      setSpan(null);
      const labels = map.getLayer('xiake-stop-names') ? map.queryRenderedFeatures([x, y], { layers: ['xiake-stop-names','xiake-anchor-current'] }) : [];
      const features = labels.length ? labels : map.queryRenderedFeatures([[x - 6, y - 6], [x + 6, y + 6]], { layers: [ANCHOR_HIT_LAYER] });
      const hitIds = new Set(features.map(({ properties }) => properties.id));
      const groups = new Set(features.map(({ properties }) => properties.placeGroupId).filter(Boolean));
      const matches = [...visibleById.values()]
        .filter(({ properties }) => hitIds.has(properties.id) || groups.has(anchorSymbolMeta(properties).placeGroupId))
        .sort((a, b) => a.properties.sequence - b.properties.sequence);
      if (!matches.length) {
        onStopPickerOpenChange(false);
        return;
      }
      if (matches.length > 1) {
        setPicker({ x, y, ids: matches.map((anchor) => anchor.properties.id) });
        onStopPickerOpenChange(true);
        return;
      }
      onStopPickerOpenChange(false);
      if (!measureMode) interaction.current.onSelectAnchor(matches[0]);
      else setMeasurePoints((previous) => recordMeasurePoint(previous, matches[0]));
    });
    map.on('mousemove', ANCHOR_HIT_LAYER, (event) => {
      map.getCanvas().style.cursor = 'pointer';
      if (window.matchMedia('(hover: hover)').matches) setHoveredId(event.features?.[0]?.properties.id ?? null);
    });
    map.on('mouseleave', ANCHOR_HIT_LAYER, () => {
      map.getCanvas().style.cursor = '';
      setHoveredId(null);
    });
    map.on('mousemove', 'xiake-stop-names', (event) => {
      map.getCanvas().style.cursor = 'pointer';
      if (window.matchMedia('(hover: hover)').matches) setHoveredId(event.features?.[0]?.properties.id ?? null);
    });
    map.on('mouseleave', 'xiake-stop-names', () => {
      map.getCanvas().style.cursor = '';
      setHoveredId(null);
    });
    return () => {
      stopPassageRef.current?.();
      arrivingRef.current = null;
      styleEpoch.current += 1;
      window.clearTimeout(timeout);
      mapRef.current = null;
      cameraRef.current = null;
      reliefApplied.current = false;
      labelMarkerRef.current?.remove();
      labelMarkerRef.current = null;
      map.remove();
    };
  }, [retry]);

  useLayoutEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const epoch = ++styleEpoch.current;
    const current = () => mapRef.current === map && styleEpoch.current === epoch;
    const reportDemFailure = () => {
      if (!current() || !interaction.current.reliefEnabled) return;
      interaction.current.reliefEnabled = false;
      setMapWarning('dem');
      interaction.current.onReliefFailure();
    };
    const onStyleLoad = () => {
      if (!current()) return;
      // Lines of water printed beneath the land, tied to the map rather than the viewport.
      const tile=document.createElement('canvas');
      tile.width=tile.height=128;
      const water=tile.getContext('2d')!;
      water.strokeStyle=basemapMode==='ming-woodblock'?'#65574630':'#fdf1d948';
      water.lineWidth=1.2;
      for(let row=0;row<8;row++){
        const y=8+row*16;
        water.beginPath();
        water.moveTo(0,y);
        water.bezierCurveTo(32,y-7,32,y+7,64,y);
        water.bezierCurveTo(96,y-7,96,y+7,128,y);
        water.stroke();
      }
      map.addImage('river-silk',water.getImageData(0,0,128,128),{pixelRatio:2});
      map.addLayer({id:'water-lines',type:'background',paint:{'background-pattern':'river-silk','background-opacity':0.58}},'land-background');
      installDataLayers(map);
      installLabels(map, basemapMode === 'ming-woodblock', anchors);
      setReadyEpoch(epoch);
      try {
        if (reliefEnabled) {
          for (const id of ['relief-dem', 'terrain-dem']) {
            const source = map.getSource(id) as (maplibregl.Source & maplibregl.Evented) | undefined;
            source?.on('error', reportDemFailure);
          }
          map.setSky(getSkySpec(basemapMode));
          map.setTerrain({ source: 'terrain-dem', exaggeration: 1.45 });
        } else map.setTerrain(null);
        if (reliefApplied.current !== reliefEnabled) {
          reliefApplied.current = reliefEnabled;
          map.easeTo({ pitch: reliefEnabled ? 38 : 0, duration: 400 });
        }
      } catch {
        if (reliefEnabled) reportDemFailure();
      }
      void installLandmarks(map,anchors,basemapMode==='ming-woodblock',current).then(()=>{
        if(current()) installSymbols(map);
      });
    };
    map.once('style.load', onStyleLoad);
    try {
      map.setStyle(createParchmentMapStyle(reliefEnabled, basemapMode), { diff: false });
    } catch (error) {
      console.warn('舆图底图初始化失败', error);
      setMapFailed(true);
    }
    return () => {
      styleEpoch.current += 1;
      map.off('style.load', onStyleLoad);
    };
  }, [retry, basemapMode, reliefEnabled]);

  useEffect(() => {
    (mapRef.current?.getSource(ANCHOR_SOURCE) as maplibregl.GeoJSONSource | undefined)?.setData(anchorData);
  }, [readyEpoch, anchorData]);
  useEffect(() => {
    (mapRef.current?.getSource(ROUTE_SOURCE) as maplibregl.GeoJSONSource | undefined)?.setData(routeData);
  }, [readyEpoch, routeData]);
  useEffect(() => {
    (mapRef.current?.getSource(MEASURE_SOURCE) as maplibregl.GeoJSONSource | undefined)?.setData(measureData);
  }, [readyEpoch, measureData]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !measureMode || mapFailed) return;
    const pins = measurePoints.map((point, index) => {
      const element = document.createElement('div');
      element.className = 'measure-stop';
      element.textContent = index ? '终' : '起';
      return new maplibregl.Marker({ element }).setLngLat(point.geometry.coordinates).addTo(map);
    });
    return () => { pins.forEach(pin => pin.remove()); };
  }, [measurePoints, measureMode, mapFailed, retry]);

  useLayoutEffect(() => {
    const map = mapRef.current;
    if (!map || !measureMode) return;
    if (!measureCompact) {
      map.setPadding(padding);
      return;
    }
    const panel = map.getContainer().parentElement?.querySelector('.measure-sheet')?.getBoundingClientRect();
    if (!panel) return;
    // 收拢测距浮层，避让两端的起、终标记。
    frameStops(map, measurePoints, { ...padding, top: panel.bottom + 5 }, 0);
  }, [measureMode, measureCompact, measurePoints, padding]);

  useLayoutEffect(() => {
    const map = mapRef.current;
    const place = epilogue ? anchors.find(a => a.properties.id === JIANGYIN_ID) : mapAnchor;
    if (!map || !place || mapFailed || measureMode || map.getContainer().clientHeight - padding.top - padding.bottom < 110) {
      labelMarkerRef.current?.remove();
      labelMarkerRef.current = null;
      return;
    }
    if (!labelMarkerRef.current) {
      const label = document.createElement('div');
      label.className = 'map-bookmark pointer-events-none';
      labelMarkerRef.current = new maplibregl.Marker({ element: label, anchor: 'top', offset: [0, 12] })
        .setLngLat(place.geometry.coordinates).addTo(map);
    }
    const marker = labelMarkerRef.current;
    marker.setLngLat(place.geometry.coordinates);
    marker.getElement().textContent = epilogue ? '江阴 · 归乡' : names[place.properties.sequence-1] + ' · ' + place.properties.year;
  }, [mapAnchor, epilogue, mapFailed, retry, measureMode, padding, anchors]);

  useLayoutEffect(() => {
    const map = mapRef.current;
    const overlay = traceRef.current;
    if (!passage || !overlay || !map || mapFailed || measureMode || readyEpoch !== styleEpoch.current) return;
    arrivingRef.current = passage;
    if (cameraRef.current) cameraRef.current.framed = false;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches || passage.duration <= 0) return;
    const cancel = runPassage(map, passage, padding, reliefEnabled, overlay);
    const stop = () => {
      if (stopPassageRef.current !== stop) return;
      stopPassageRef.current = null;
      reduce.removeEventListener('change', stop);
      cancel();
    };
    stopPassageRef.current = stop;
    reduce.addEventListener('change', stop);
    return stop;
  }, [passage, readyEpoch, padding, mapFailed, measureMode, reliefEnabled, basemapMode, retry]);

  useLayoutEffect(() => {
    const map = mapRef.current;
    if (!map || !readyEpoch || readyEpoch !== styleEpoch.current || mapFailed || passage) return;
    // 等 React 提交后的实测占位，避免先用旧面板宽度起飞。
    const frame = requestAnimationFrame(() => {
      const previous = cameraRef.current;
      const { clientWidth: width, clientHeight: height } = map.getContainer();
      const changed = previous?.revision !== flyTriggerKey && !(previous?.epilogue && epilogue);
      const arriving = !!mapAnchor && arrivingRef.current?.to.properties.id === mapAnchor.properties.id;
      arrivingRef.current = null;
      const overview = !!overviewRevision && overviewRevision !== previous?.overview;
      if (!changed && !overview && previous?.padding === padding && previous.width === width && previous.height === height
         && previous.measuring === measureMode) {
        previous.overview = overviewRevision;
        return;
      }
      const framed = epilogue || overview || (!changed && !!previous?.framed);
      cameraRef.current = { revision: flyTriggerKey, epilogue, padding, measuring: measureMode, overview: overviewRevision, framed, width, height };
      const duration = !previous || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0
        : Math.min(780, (playbackMs ?? 1600) * 0.58);
      if (framed) {
        frameStops(map, displayed.length ? displayed : anchors, padding, changed || overview ? duration : 0);
        return;
      }
      if (!changed || !mapAnchor) {
        map.setPadding(padding);
        return;
      }
      const camera = stopCamera(mapAnchor, padding, width, reliefEnabled);
      // App 提交新站可能与最后一个渲染帧错开。校正终点，不发起第二次飞行。
      if (!arriving) {
        map.flyTo({ ...camera, duration });
        return;
      }
      const insets = map.getPadding();
      if (map.getCenter().distanceTo(maplibregl.LngLat.convert(camera.center)) > 1 || Math.abs(map.getZoom() - camera.zoom) > 0.001 ||
          Math.abs(map.getPitch() - camera.pitch) > 0.01 || Math.abs(map.getBearing()) > 0.01 ||
          insets.left !== padding.left || insets.top !== padding.top || insets.right !== padding.right || insets.bottom !== padding.bottom) {
        map.jumpTo(camera);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [readyEpoch, mapAnchor, flyTriggerKey, padding, reliefEnabled, mapFailed, epilogue, anchors,
      displayed, playbackMs, overviewRevision, measureMode, passage]);

  const jumpToRegion = (preset?: (typeof REGION_PRESETS)[number]) => {
    const map = mapRef.current;
    if (!map) return;
    stopPassageRef.current?.();
    arrivingRef.current = null;
    onManualInteraction?.();
    if (regionsOpen) onRegionsOpenChange(false);
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 680;
    if (cameraRef.current) cameraRef.current.framed = preset?.id === 'all';
    if (preset?.id === 'all') {
      frameStops(map, displayed.length ? displayed : anchors, padding, duration);
      return;
    }
    const center = preset?.center ?? mapAnchor?.geometry.coordinates;
    if (!center) return;
    map.flyTo({
      center, padding, zoom: preset?.zoom ?? 6.86,
      pitch: reliefEnabled ? 34 : 0, bearing: 0, duration,
    });
  };

  const measureSummary = useMemo(() => {
    if (measurePoints.length < 2) return null;
    const [a, b] = measurePoints;
    const km = Number(haversineKm(a.geometry.coordinates, b.geometry.coordinates).toFixed(1));
    const mingDays = Math.ceil(km / 22);
    const highSpeedHours = (km / 260).toFixed(1);
    const flightMinutes = Math.round(km / 780 * 60);
    return { a, b, km, mingDays, highSpeedHours, flightMinutes };
  }, [measurePoints]);


  const pickerAnchors = stopPickerOpen && picker
    ? picker.ids.map((id) => visibleById.get(id)).filter((anchor): anchor is AnchorFeature => !!anchor)
    : [];
  const hoveredAnchor = !span && !passage && !stopPickerOpen && !legendExpanded && !measureMode && hoveredId ? visibleById.get(hoveredId) : undefined;
  const hoveredEvent = hoveredAnchor && resolveAnchorEvent(hoveredAnchor.properties);
  const hoveredPhoto = hoveredAnchor?.properties.modernComparison.gallery?.[0];
  const previewUrl = hoveredPhoto?.url ?? hoveredAnchor?.properties.modernComparison.imageUrl;

  const regions = REGION_PRESETS.map((region) => (
    <button key={region.id} type="button" onClick={() => jumpToRegion(region)}
      className="folio-tab px-2">{region.label}</button>
  ));

  return (
    <div data-passing={!!passage} className="atlas-map relative h-full w-full overflow-hidden overscroll-contain bg-[var(--bg-canvas)]">
      {!mapFailed && <div className="map-arrival" data-painted={painted} aria-hidden="true"><div><img src="/peaks.svg" alt=""/>展图中</div></div>}
      <div ref={containerRef} className="size-full" aria-label="徐霞客游记历史地理古舆图" />
      {departure && destination && !passage && !rightPanelOccupied && !measureMode && <div className="span-preview map-preview paper-panel-solid fixed z-30">
        <div>
          <strong>{names[departure.properties.sequence-1]} → {names[destination.properties.sequence-1]}</strong>
          <p>{transport(departure,destination)}示意 · 直距约 {Math.round(haversineKm(departure.geometry.coordinates,destination.geometry.coordinates))} km</p>
        </div>
        <button type="button" className="folio-primary" onClick={()=>{setSpan(null);onTrace(departure,destination);}}>重走此段</button>
        <button type="button" className="folio-close" aria-label="关闭路段" onClick={()=>setSpan(null)}><X size={16}/></button>
      </div>}
      {passage && <PassageTrace key={passage.id} passage={passage} svgRef={traceRef} />}
      {mapFailed && <FallbackMap stops={displayed} focus={mapAnchor} routes={routeData} select={onSelectAnchor}
        onRetry={()=>setRetry(value=>value+1)}/>}
      {!rightPanelOccupied && !mapFailed && mapWarning && (
        <div className="map-preview paper-panel-solid fixed z-[35] px-3 py-2" role="status">
          <p>{mapWarning === 'dem' ? '地形载入失败，已关闭山川晕渲。' : '部分底图载入失败。'}</p>
          {mapWarning === 'map' && (
            <button type="button" className="folio-link" onClick={() => setRetry((value) => value + 1)}>重试舆图</button>
          )}
          {!mapFailed && <button type="button" className="folio-button" onClick={() => setMapWarning(null)}>关闭提示</button>}
        </div>
      )}

      <div className="atlas-tools" onBlur={(event) => {
        if (regionsOpen && !event.currentTarget.contains(event.relatedTarget)) onRegionsOpenChange(false);
      }}>
        <div ref={toolsRef} data-occupied="tools" className="tool-row" hidden={rightPanelOccupied || mapFailed}>
          <nav aria-label="视野" className="paper-panel relative region-list">{regions}</nav>
          {mapAnchor && !epilogue && <button type="button" className="folio-button locate-stop" title="回到当前站" aria-label="回到当前站"
            onClick={() => jumpToRegion()}><LocateFixed size={17} /></button>}
          <button type="button" aria-expanded={regionsOpen} aria-controls="region-menu"
            className="folio-button mobile-only" onClick={() => onRegionsOpenChange(!regionsOpen)}>视野</button>
          <button type="button" aria-pressed={measureMode} className="folio-button"
            onClick={() => onMeasureModeChange(!measureMode)}><Ruler size={16} />测距</button>
          <button type="button" className="folio-button" aria-expanded={legendExpanded} aria-controls="map-legend"
            onClick={() => onLegendExpandedChange(!legendExpanded)}><MapIcon size={16} />图例</button>
        </div>
        {regionsOpen && (
          <nav id="region-menu" aria-label="视野" className="tool-sheet paper-panel grid grid-cols-2 mobile-only">{regions}</nav>
        )}
        {!rightPanelOccupied && !mapFailed && (
          <>
            {measureMode && (
              <section aria-label="两地测距" className="tool-sheet measure-sheet paper-panel w-[300px] px-3 pb-3 scroll-parchment">
                <header className="flex items-center justify-between">
                  {measureCompact && measureSummary
                    ? <button type="button" className="folio-link" onClick={() => setMeasureCompact(false)}>{measureSummary.km} km · 展开</button>
                    : <h2 className="folio-heading">两地测距</h2>}
                  <button type="button" disabled={!measurePoints.length} className="folio-link" onClick={() => setMeasurePoints([])}>清空</button>
                  <button type="button" aria-label="关闭测距" className="folio-close"
                    onClick={() => { onMeasureModeChange(false); }}><X size={17} /></button>
                </header>
                <div hidden={measureCompact}>
                  <select className="distance-picker" aria-label={measurePoints.length === 1 ? '选择终点' : '选择起点'} value=""
                    onChange={event => {
                      const next = visibleById.get(event.target.value);
                      if (next) setMeasurePoints(previous => recordMeasurePoint(previous, next));
                    }}>
                    <option value="">{measurePoints.length === 1 ? '选终点' : '选起点'} · 全部 {anchors.length} 站</option>
                    {anchors.map(a => <option key={a.id} value={a.properties.id}
                      disabled={measurePoints.length === 1 && measurePoints[0] === a}>
                      {a.properties.sequence}　{a.properties.ancientName} · {a.properties.year}
                    </option>)}
                  </select>
                  <div aria-live="polite" className="text-[var(--text-secondary)]">
                    {measurePoints.length === 0 && <p>也可在图上依次点选两地</p>}
                    {measurePoints.length === 1 && <p>已选 {measurePoints[0].properties.ancientName.split('（')[0]}，再点一处</p>}
                    {measureSummary && (
                      <>
                        <p className="font-serif-cn">{measureSummary.a.properties.ancientName.split('（')[0]} 至 {measureSummary.b.properties.ancientName.split('（')[0]}</p>
                        <dl className="mt-2 grid grid-cols-2">
                          {[
                            ['直线距离', `${measureSummary.km} km`],
                            ['步行 · 每日22公里', measureSummary.km < 22 ? '不足一日' : `约 ${measureSummary.mingDays} 日`],
                            ...(measureSummary.km >= 80 ? [['高铁 · 260 km/h', `约 ${measureSummary.highSpeedHours} 小时`]] : []),
                            ...(measureSummary.km >= 500 ? [['飞机 · 780 km/h', `约 ${measureSummary.flightMinutes} 分钟`]] : []),
                          ].map(([label, value], index) => (
                            <div key={label} className={`folio-rule px-2 py-1.5 ${index % 2 ? 'border-l border-[var(--border-subtle)]' : ''}`}>
                              <dt>{label}</dt>
                              <dd className="font-semibold text-[var(--text-primary)]">{value}</dd>
                            </div>
                          ))}
                        </dl>
                        <p className="mt-2 text-xs">按两地直线距离匀速估算，未计道路、地势及换乘。</p>
                        <button type="button" className="folio-link" onClick={() => setMeasureCompact(true)}>在图上看两地</button>
                      </>
                    )}
                  </div>
                </div>
              </section>
            )}
            {legendExpanded && (
              <div id="map-legend" className="tool-sheet paper-panel w-[360px] px-2 pb-2 scroll-parchment">
                <header className="flex items-center justify-between">
                  <h2 className="folio-heading">图例</h2>
                  {selectedSpriteFilter && <button type="button" className="folio-link"
                    onClick={() => onSelectSprite?.(null)}>显示全部</button>}
                  <button type="button" className="folio-close" aria-label="关闭图例"
                    onClick={() => onLegendExpandedChange(false)}><X size={17} /></button>
                </header>
                  <div className="map-legend-note folio-rule">
                    {story && !epilogue ? '实线为已行，虚线为将行。' : '线色按行旅分期。'}曲线仅示同次行旅的站序，点线可重走该段。双环表示重访。
                    {onSelectSprite && '点图例筛选。'}
                    {(!story || epilogue) && (
                      <ul className="flex flex-wrap gap-x-3 mt-1">
                        {Object.values(PHASE_META).map(phase => (
                          <li key={phase.years} className="flex items-center gap-1">
                            <span aria-hidden="true" className="w-4 border-t-2" style={{ borderColor: phase.color }} />{phase.shortLabel}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {emphasis === 'human' && (
                    <ul className="folio-rule flex flex-wrap gap-x-3 px-1 py-2">
                      <li className="flex items-center gap-1"><span className="w-4 border-t-2" style={{ borderColor: JINGWEN_COLOR }} />静闻同行</li>
                      <li className="flex items-center gap-1"><span className="w-4 border-t-2 border-dashed" style={{ borderColor: JINGWEN_COLOR }} />负骨西行</li>
                      <li className="flex items-center gap-1"><span className="w-4 border-t-2" style={{ borderColor: GUPU_COLOR }} />顾仆随行</li>
                    </ul>
                  )}
                  <div className="grid grid-cols-3 md:grid-cols-4">
                  {SYMBOL_CATALOG.map((symbol) => (
                    <button key={symbol.id} type="button" title={symbol.description}
                      aria-pressed={selectedSpriteFilter === symbol.id}
                      disabled={!onSelectSprite}
                      onClick={() => onSelectSprite?.(selectedSpriteFilter === symbol.id ? null : symbol.id)}
                      className="folio-tab flex flex-col items-center gap-1 px-0 py-2 disabled:opacity-100">
                      <ResponsiveImage src={symbol.url} alt="" variant="thumb" contain className="size-8" />
                      {symbol.label}
                    </button>
                  ))}
                  </div>
                  <div className="map-legend-note folio-rule">
                    今地名与水系取自 Natural Earth，省界据 DataV。地形据
                    <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noreferrer"> Mapzen Terrain Tiles </a>
                    （USGS / NOAA）。
                  </div>
              </div>
            )}
          </>
        )}
      </div>
      {!mapWarning && epilogue && hoveredAnchor?.properties.id === JIANGYIN_ID && (
        <p className="map-preview pointer-events-none fixed z-30 paper-panel-solid px-3 py-2 font-serif-cn">江阴 · 归乡</p>
      )}
      {!mapWarning && hoveredAnchor && hoveredAnchor.properties.id !== activeAnchor?.properties.id &&
        !(epilogue && hoveredAnchor.properties.id === JIANGYIN_ID) && (
        <div className="map-preview pointer-events-none fixed z-30 paper-panel-solid pill-enter p-2.5 flex items-center gap-3">
          {previewUrl && (
            <ResponsiveImage variant="thumb"
              src={previewUrl}
              alt={hoveredPhoto?.caption || hoveredAnchor.properties.modernName}
              className="w-16 h-12 shrink-0"
            />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[var(--text-secondary)]">
                {hoveredAnchor.properties.year}
              </span>
              <span className="font-serif-cn text-sm font-bold text-[var(--text-primary)] truncate">
                {hoveredAnchor.properties.ancientName}
              </span>
            </div>
            <div className="text-[12px] text-[var(--text-secondary)] truncate mt-0.5">
              {hoveredAnchor.properties.modernName} · {hoveredEvent?.label ?? (hoveredAnchor.properties.elevationMeters ?? '—') + ' m'}
            </div>
          </div>
        </div>
      )}
      {picker && pickerAnchors.length > 0 && !mapFailed && (
        <section aria-label="重访选站" className="paper-panel-solid absolute z-[45] overflow-auto scroll-parchment"
          style={{
            width: Math.min(288, window.innerWidth - padding.left - padding.right),
            maxHeight: Math.min(240, Math.max(0, window.innerHeight - padding.top - padding.bottom)),
            left: Math.max(padding.left, Math.min(picker.x - 22, window.innerWidth - padding.right - 288)),
            top: Math.max(padding.top, Math.min(picker.y + 12, window.innerHeight - padding.bottom - 240)),
          }}>
          <header className="flex items-center justify-between px-3">
            <h2 className="folio-heading">选站</h2>
            <button type="button" aria-label="关闭选站" className="folio-close" onClick={() => onStopPickerOpenChange(false)}><X size={16} /></button>
          </header>
          <ul className="max-h-[min(12rem,32dvh)] overflow-auto scroll-parchment">
            {pickerAnchors.map((anchor) => {
              const { id, year, essayTitle, ancientName } = anchor.properties;
              const event = resolveAnchorEvent(anchor.properties);
              if (epilogue && id === JIANGYIN_ID && !measureMode) {
                return <li key={id} className="folio-rule px-3 py-2 font-serif-cn">江阴 · 归乡</li>;
              }
              return (
                <li key={id} className="folio-rule">
                  <button type="button" className="folio-tab w-full px-3 text-left whitespace-normal" onClick={() => {
                    onStopPickerOpenChange(false);
                    if (measureMode) setMeasurePoints((previous) => recordMeasurePoint(previous, anchor));
                    else onSelectAnchor(anchor);
                  }}>
                    <span className="block font-serif-cn">{year} · {ancientName.split('（')[0]}</span>
                    <span className="block text-[var(--text-secondary)]">{essayTitle}{event && ' · ' + event.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function recordMeasurePoint(previous: AnchorFeature[], anchor: AnchorFeature) {
  if (previous.length >= 2) return [anchor];
  return previous[0] === anchor ? previous : [...previous, anchor];
}
