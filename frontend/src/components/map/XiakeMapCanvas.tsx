import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { BookMarked, Compass, Ruler, X } from 'lucide-react';
import { createParchmentMapStyle, getSkySpec, type MapStyleVariant } from '../../map/parchmentStyle';
import { PHASE_META, resolveAnchorSprite, SYMBOL_CATALOG } from '../../map/symbolMapping';
import type {
  AnchorFeature,
  MapBasemapMode,
  RouteFeature,
  SymbolSpriteId,
  ThemeCategory,
  TravelPhase,
} from '../../types/xiake';

interface XiakeMapCanvasProps {
  anchors: AnchorFeature[];
  routes: RouteFeature[];
  activeAnchor: AnchorFeature | null;
  maxYear: number;
  visiblePhases: Record<TravelPhase, boolean>;
  activeCategory: ThemeCategory | 'all';
  companionFilter: 'all' | 'jingwen' | 'gupu' | 'events';
  showRoutes: boolean;
  basemapMode: MapBasemapMode;
  reliefEnabled: boolean;
  hidden?: boolean;
  onSelectAnchor: (anchor: AnchorFeature) => void;
  flyTriggerKey?: number;
  leftPanelOccupied?: boolean;
  rightPanelOccupied?: boolean;
  bottomBarOccupied?: boolean;
}

const GEO_LABELS: Array<{ text: string; coords: [number, number]; kind: 'sea' | 'region' | 'river' }> = [
  { text: '东  海', coords: [124.2, 29.3], kind: 'sea' },
  { text: '南  海', coords: [115.6, 19.6], kind: 'sea' },
  { text: '江  南', coords: [119.3, 30.8], kind: 'region' },
  { text: '横 断 山 脉', coords: [98.9, 28.0], kind: 'region' },
  { text: '云 贵 高 原', coords: [104.5, 25.3], kind: 'region' },
  { text: '金 沙 江', coords: [101.4, 26.5], kind: 'river' },
  { text: '扬 子 江', coords: [116.8, 30.3], kind: 'river' },
];

const REGION_PRESETS = [
  { id: 'all', label: '全图总览', center: [109.5, 28.5] as [number, number], zoom: 4.35 },
  { id: 'east', label: '东南名山', center: [118.5, 28.2] as [number, number], zoom: 5.8 },
  { id: 'north', label: '北游五岳', center: [112.5, 36.8] as [number, number], zoom: 5.5 },
  { id: 'sw', label: '西南滇黔', center: [103.5, 25.2] as [number, number], zoom: 5.7 },
];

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

function smoothGeoPath(pts: [number, number][], stepsPerSeg = 8): [number, number][] {
  if (pts.length <= 2) return pts;
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < stepsPerSeg; s++) {
      const t = s / stepsPerSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([x, y]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

const spriteImageCache = new Map<string, ImageData>();

/**
 * 将 12 枚手绘专题符号绘制到宣纸木刻徽章并注入 MapLibre（带内存缓存）
 */
function loadSpriteAsImageData(url: string, isWoodblock: boolean, size = 128): Promise<ImageData> {
  const cacheKey = `${url}|${isWoodblock ? 'wb' : 'silk'}|${size}`;
  const cached = spriteImageCache.get(cacheKey);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('No 2d canvas context'));
        return;
      }
      ctx.clearRect(0, 0, size, size);

      ctx.beginPath();
      ctx.arc(size / 2, size / 2 + 2, size * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(34, 26, 19, 0.14)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.43, 0, Math.PI * 2);
      ctx.fillStyle = isWoodblock ? '#FAF6ED' : '#F7F0E0';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = isWoodblock ? '#5E5040' : '#8F7655';
      ctx.stroke();

      const pad = size * 0.13;
      ctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2);
      const data = ctx.getImageData(0, 0, size, size);
      spriteImageCache.set(cacheKey, data);
      resolve(data);
    };
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

export function XiakeMapCanvas({
  anchors,
  activeAnchor,
  maxYear,
  visiblePhases,
  activeCategory,
  companionFilter,
  showRoutes,
  basemapMode,
  reliefEnabled,
  hidden = false,
  onSelectAnchor,
  flyTriggerKey = 0,
  leftPanelOccupied = false,
  rightPanelOccupied = false,
  bottomBarOccupied = false,
}: XiakeMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const travelerMarkerRef = useRef<maplibregl.Marker | null>(null);
  const labelMarkerRef = useRef<maplibregl.Marker | null>(null);
  const geoMarkersRef = useRef<maplibregl.Marker[]>([]);

  const [mapReady, setMapReady] = useState(false);
  const [hoveredAnchor, setHoveredAnchor] = useState<AnchorFeature | null>(null);
  const [selectedSpriteFilter, setSelectedSpriteFilter] = useState<SymbolSpriteId | null>(null);
  const [legendExpanded, setLegendExpanded] = useState(false);

  const [measureMode, setMeasureMode] = useState(false);
  const [measurePoints, setMeasurePoints] = useState<AnchorFeature[]>([]);
  const measureModeRef = useRef(measureMode);
  measureModeRef.current = measureMode;

  const onSelectRef = useRef(onSelectAnchor);
  onSelectRef.current = onSelectAnchor;

  const filteredAnchors = useMemo(() => {
    return anchors.filter((feat) => {
      const p = feat.properties;
      if (p.year > maxYear) return false;
      if (!visiblePhases[p.phase]) return false;
      if (activeCategory !== 'all' && !p.categories.includes(activeCategory)) return false;
      if (
        companionFilter === 'jingwen' &&
        p.companion !== 'jingwen' &&
        p.companion !== 'both' &&
        p.eventBadge !== 'burial'
      ) {
        return false;
      }
      if (companionFilter === 'gupu' && p.companion !== 'gupu' && p.companion !== 'both') {
        return false;
      }
      if (companionFilter === 'events' && (!p.eventBadge || p.eventBadge === 'none')) {
        return false;
      }
      if (selectedSpriteFilter && resolveAnchorSprite(p) !== selectedSpriteFilter) {
        return false;
      }
      return true;
    });
  }, [anchors, maxYear, visiblePhases, activeCategory, companionFilter, selectedSpriteFilter]);

  const enrichedGeoJSON = useMemo<GeoJSON.FeatureCollection>(() => {
    return {
      type: 'FeatureCollection',
      features: filteredAnchors.map((feat) => ({
        ...feat,
        properties: {
          ...feat.properties,
          spriteId: resolveAnchorSprite(feat.properties),
          isActive: activeAnchor?.properties.id === feat.properties.id ? 1 : 0,
        },
      })),
    };
  }, [filteredAnchors, activeAnchor]);

  const dynamicRoutesGeoJSON = useMemo<GeoJSON.FeatureCollection>(() => {
    if (!showRoutes) return { type: 'FeatureCollection', features: [] };
    const features: GeoJSON.Feature[] = [];
    (['phase1_mountains', 'phase2_north_south', 'phase3_southwest'] as TravelPhase[]).forEach((phase) => {
      if (!visiblePhases[phase]) return;
      const pts = anchors
        .filter((a) => a.properties.phase === phase && a.properties.year <= maxYear)
        .sort((a, b) => a.properties.sequence - b.properties.sequence)
        .map((a) => a.geometry.coordinates);
      if (pts.length >= 2) {
        features.push({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: smoothGeoPath(pts, 10) },
          properties: {
            phase,
            color: PHASE_META[phase].color,
          },
        });
      }
    });
    return { type: 'FeatureCollection', features };
  }, [anchors, maxYear, visiblePhases, showRoutes]);

  const measureLineGeoJSON = useMemo<GeoJSON.FeatureCollection>(() => {
    if (measurePoints.length < 2) return { type: 'FeatureCollection', features: [] };
    const arc = buildGeodesicArc(
      measurePoints[0].geometry.coordinates,
      measurePoints[1].geometry.coordinates,
      36
    );
    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: arc },
          properties: {},
        },
      ],
    };
  }, [measurePoints]);

  const enrichedRef = useRef(enrichedGeoJSON);
  enrichedRef.current = enrichedGeoJSON;
  const routesRef = useRef(dynamicRoutesGeoJSON);
  routesRef.current = dynamicRoutesGeoJSON;
  const measureRef = useRef(measureLineGeoJSON);
  measureRef.current = measureLineGeoJSON;
  const basemapRef = useRef(basemapMode);
  basemapRef.current = basemapMode;
  const reliefRef = useRef(reliefEnabled);
  reliefRef.current = reliefEnabled;
  const appliedStyleKeyRef = useRef(`${basemapMode}-${reliefEnabled}`);

  const installDataLayersAndSprites = useCallback(
    async (map: maplibregl.Map, styleVariant: MapStyleVariant, enableRelief: boolean) => {
      geoMarkersRef.current.forEach((m) => m.remove());
      geoMarkersRef.current = GEO_LABELS.map((item) => {
        const el = document.createElement('div');
        el.className = 'pointer-events-none select-none';
        const span = document.createElement('span');
        span.className =
          item.kind === 'sea'
            ? 'text-[#3C5B69]/75 tracking-[0.42em] text-sm font-serif-cn italic'
            : item.kind === 'river'
            ? 'text-[#284966]/80 tracking-[0.25em] text-[11px] font-serif-cn'
            : 'text-[#4E4032]/72 tracking-[0.35em] text-xs font-serif-cn';
        span.style.textShadow = '0 0 4px rgba(247, 240, 224, 0.96)';
        span.textContent = item.text;
        el.appendChild(span);
        return new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(item.coords).addTo(map);
      });

      if (!map.getSource('xiake-routes')) {
        map.addSource('xiake-routes', { type: 'geojson', data: routesRef.current });
      }
      if (!map.getLayer('xiake-routes-casing')) {
        map.addLayer({
          id: 'xiake-routes-casing',
          type: 'line',
          source: 'xiake-routes',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#FAF5E8',
            'line-width': ['interpolate', ['linear'], ['zoom'], 3, 4.4, 8, 6.6],
            'line-opacity': 0.88,
          },
        });
      }
      if (!map.getLayer('xiake-routes-line')) {
        map.addLayer({
          id: 'xiake-routes-line',
          type: 'line',
          source: 'xiake-routes',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': ['interpolate', ['linear'], ['zoom'], 3, 2.2, 8, 3.6],
            'line-dasharray': [
              'case',
              ['==', ['get', 'phase'], 'phase3_southwest'],
              ['literal', [1, 0]],
              ['literal', [2.6, 1.4]],
            ],
            'line-opacity': 0.9,
          },
        });
      }

      if (!map.getSource('xiake-measure-line')) {
        map.addSource('xiake-measure-line', { type: 'geojson', data: measureRef.current });
      }
      if (!map.getLayer('xiake-measure-dash')) {
        map.addLayer({
          id: 'xiake-measure-dash',
          type: 'line',
          source: 'xiake-measure-line',
          paint: {
            'line-color': '#9E2A22',
            'line-width': 2.6,
            'line-dasharray': [2.2, 1.4],
          },
        });
      }

      if (!map.getSource('xiake-anchors')) {
        map.addSource('xiake-anchors', { type: 'geojson', data: enrichedRef.current });
      }
      if (!map.getLayer('xiake-anchor-halo')) {
        map.addLayer({
          id: 'xiake-anchor-halo',
          type: 'circle',
          source: 'xiake-anchors',
          paint: {
            'circle-radius': [
              'interpolate',
              ['linear'],
              ['zoom'],
              3.5, ['case', ['==', ['get', 'isActive'], 1], 24, 13],
              8.0, ['case', ['==', ['get', 'isActive'], 1], 34, 19],
            ],
            'circle-color': [
              'case',
              ['==', ['get', 'isActive'], 1],
              'rgba(158, 42, 34, 0.22)',
              'rgba(166, 119, 37, 0.08)',
            ],
            'circle-stroke-width': ['case', ['==', ['get', 'isActive'], 1], 2.2, 0],
            'circle-stroke-color': '#9E2A22',
          },
        });
      }

      const isWoodblock = styleVariant === 'ming-woodblock';
      await Promise.all(
        SYMBOL_CATALOG.map(async (sym) => {
          try {
            const imgData = await loadSpriteAsImageData(sym.url, isWoodblock, 128);
            if (map.hasImage(sym.id)) map.removeImage(sym.id);
            map.addImage(sym.id, imgData, { pixelRatio: 2 });
          } catch (e) {
            console.warn('Failed loading sprite:', sym.id, e);
          }
        })
      );

      if (!map.getLayer('xiake-anchor-symbols')) {
        map.addLayer({
          id: 'xiake-anchor-symbols',
          type: 'symbol',
          source: 'xiake-anchors',
          layout: {
            'icon-image': ['get', 'spriteId'],
            'icon-size': [
              'interpolate',
              ['linear'],
              ['zoom'],
              3.5, ['case', ['==', ['get', 'isActive'], 1], 0.80, 0.56],
              7.0, ['case', ['==', ['get', 'isActive'], 1], 0.98, 0.74],
              11.0, ['case', ['==', ['get', 'isActive'], 1], 1.15, 0.90],
            ],
            'icon-allow-overlap': true,
            'icon-ignore-placement': true,
            'symbol-sort-key': ['get', 'isActive'],
          },
        });
      }

      try {
        if (enableRelief && map.getSource('terrain-dem')) {
          map.setSky(getSkySpec(styleVariant));
          map.setTerrain({ source: 'terrain-dem', exaggeration: 1.45 });
        } else {
          map.setTerrain(null);
        }
      } catch {
        // ignore if unsupported
      }
    },
    []
  );

  // Initialize crisp 60fps MapLibre canvas once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialVariant: MapStyleVariant = basemapRef.current;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: createParchmentMapStyle(reliefRef.current, initialVariant),
      center: [111.0, 28.5],
      zoom: 4.5,
      minZoom: 2.4,
      maxZoom: 15.5,
      pitch: reliefRef.current ? 34 : 0,
      bearing: 0,
      attributionControl: { compact: true },
    });

    map.on('error', (e) => {
      const msg = String(e?.error?.message || '');
      if (msg.includes('terrarium') || msg.includes('Failed to fetch')) return;
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: false }), 'bottom-right');

    map.once('style.load', async () => {
      await installDataLayersAndSprites(map, basemapRef.current, reliefRef.current);

      map.on('click', 'xiake-anchor-symbols', (e) => {
        const feat = e.features?.[0];
        if (!feat) return;
        const id = feat.properties?.id;
        const matched = anchors.find((a) => a.properties.id === id);
        if (!matched) return;

        if (measureModeRef.current) {
          setMeasurePoints((prev) => {
            if (prev.length >= 2) return [matched];
            return [...prev, matched];
          });
          return;
        }
        onSelectRef.current(matched);
      });

      map.on('mouseenter', 'xiake-anchor-symbols', (e) => {
        map.getCanvas().style.cursor = 'pointer';
        const feat = e.features?.[0];
        if (!feat) return;
        const id = feat.properties?.id;
        setHoveredAnchor(anchors.find((a) => a.properties.id === id) || null);
      });

      map.on('mouseleave', 'xiake-anchor-symbols', () => {
        map.getCanvas().style.cursor = '';
        setHoveredAnchor(null);
      });

      setMapReady(true);
    });

    mapRef.current = map;

    return () => {
      geoMarkersRef.current.forEach((m) => m.remove());
      travelerMarkerRef.current?.remove();
      labelMarkerRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, [anchors, installDataLayersAndSprites]);

  // Hot-swap basemap style (馆藏绢本 ↔ 明刻墨本 ↔ 山川晕渲)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const nextKey = `${basemapMode}-${reliefEnabled}`;
    if (appliedStyleKeyRef.current === nextKey) return;
    appliedStyleKeyRef.current = nextKey;

    const onStyleReady = async () => {
      await installDataLayersAndSprites(map, basemapMode, reliefEnabled);
      if (reliefEnabled) {
        map.easeTo({ pitch: 38, duration: 550 });
      } else {
        map.easeTo({ pitch: 0, duration: 400 });
      }
    };

    map.once('style.load', onStyleReady);
    map.setStyle(createParchmentMapStyle(reliefEnabled, basemapMode));

    return () => {
      map.off('style.load', onStyleReady);
    };
  }, [mapReady, basemapMode, reliefEnabled, installDataLayersAndSprites]);

  // Update dynamic GeoJSON sources
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const anchorSrc = map.getSource('xiake-anchors') as maplibregl.GeoJSONSource | undefined;
    const routeSrc = map.getSource('xiake-routes') as maplibregl.GeoJSONSource | undefined;
    const measureSrc = map.getSource('xiake-measure-line') as maplibregl.GeoJSONSource | undefined;
    anchorSrc?.setData(enrichedGeoJSON);
    routeSrc?.setData(dynamicRoutesGeoJSON);
    measureSrc?.setData(measureLineGeoJSON);
  }, [mapReady, enrichedGeoJSON, dynamicRoutesGeoJSON, measureLineGeoJSON]);

  // Smooth native map.flyTo + Cute Q-version Xu Xiake marker placement (locked 60fps, zero per-frame setData!)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !activeAnchor) return;

    const targetCoords = activeAnchor.geometry.coordinates;

    if (!travelerMarkerRef.current) {
      const el = document.createElement('div');
      el.className = 'pointer-events-none flex flex-col items-center';
      el.innerHTML = `
        <div class="relative flex flex-col items-center">
          <img src="/assets/xu_xiake_q.png" alt="Q版徐霞客行旅像" class="w-14 h-14 object-contain xiake-q-bob-gentle drop-shadow-[0_4px_8px_rgba(34,26,19,0.32)]" />
          <div class="w-3.5 h-3.5 rounded-full bg-[#9E2A22] border-2 border-[#FAF5E8] shadow-xs -mt-1.5"></div>
        </div>
      `;
      travelerMarkerRef.current = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat(targetCoords)
        .addTo(map);
    } else {
      travelerMarkerRef.current.setLngLat(targetCoords);
    }

    if (!labelMarkerRef.current) {
      const lbl = document.createElement('div');
      lbl.className = 'pointer-events-none';
      const box = document.createElement('div');
      box.className =
        'px-2.5 py-1 rounded-[4px] border shadow-md text-center whitespace-nowrap bg-[#F7F0E0] border-[#9E2A22]';
      const titleDiv = document.createElement('div');
      titleDiv.className = 'font-serif-cn text-xs font-bold leading-tight text-[#221A13]';
      titleDiv.dataset.role = 'title';
      const metaDiv = document.createElement('div');
      metaDiv.className = 'font-mono-num text-[10px] leading-tight mt-0.5 text-[#9E2A22]';
      metaDiv.dataset.role = 'meta';
      box.append(titleDiv, metaDiv);
      lbl.appendChild(box);
      labelMarkerRef.current = new maplibregl.Marker({ element: lbl, anchor: 'top', offset: [0, 8] })
        .setLngLat(targetCoords)
        .addTo(map);
    } else {
      labelMarkerRef.current.setLngLat(targetCoords);
    }

    const labelEl = labelMarkerRef.current.getElement();
    const titleNode = labelEl.querySelector('[data-role="title"]');
    const metaNode = labelEl.querySelector('[data-role="meta"]');
    if (titleNode) titleNode.textContent = activeAnchor.properties.ancientName.split('（')[0];
    if (metaNode) {
      metaNode.textContent = `${activeAnchor.properties.year} · ${
        activeAnchor.properties.elevationMeters ?? '—'
      }m`;
    }

    const isDesktop = window.innerWidth >= 768;
    const rawLeft = leftPanelOccupied ? Math.min(426, Math.floor(window.innerWidth * 0.34)) : 40;
    const rawRight = rightPanelOccupied ? Math.min(446, Math.floor(window.innerWidth * 0.36)) : 40;
    const padding: maplibregl.PaddingOptions = isDesktop
      ? {
          left: rawLeft,
          right: rawRight,
          top: 84,
          bottom: bottomBarOccupied ? 120 : 48,
        }
      : {
          left: 20,
          right: 20,
          top: 76,
          bottom: leftPanelOccupied || bottomBarOccupied ? 260 : 40,
        };

    const preset = activeAnchor.properties.cameraPreset;
    const targetZoom = preset ? Math.min(preset.zoom, 7.6) : 6.4;
    const targetPitch = reliefEnabled ? Math.max(32, Math.min(48, preset?.pitch ?? 38)) : 0;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    map.flyTo({
      center: targetCoords,
      zoom: targetZoom,
      pitch: targetPitch,
      bearing: 0,
      padding,
      duration: prefersReduced ? 0 : 1000,
      essential: true,
    });
  }, [
    mapReady,
    activeAnchor,
    flyTriggerKey,
    leftPanelOccupied,
    rightPanelOccupied,
    bottomBarOccupied,
    reliefEnabled,
  ]);

  const jumpToRegion = (preset: (typeof REGION_PRESETS)[number]) => {
    mapRef.current?.flyTo({
      center: preset.center,
      zoom: preset.zoom,
      pitch: reliefEnabled ? 34 : 0,
      bearing: 0,
      duration: 850,
    });
  };

  const measureSummary = useMemo(() => {
    if (measurePoints.length < 2) return null;
    const [a, b] = measurePoints;
    const km = Math.round(haversineKm(a.geometry.coordinates, b.geometry.coordinates));
    const mingDays = Math.max(1, Math.round(km / 22));
    const highSpeedHours = (km / 260).toFixed(1);
    const flightMinutes = Math.max(25, Math.round((km / 780) * 60));
    return { a, b, km, mingDays, highSpeedHours, flightMinutes };
  }, [measurePoints]);

  return (
    <div
      className={`relative w-full h-full overflow-hidden overscroll-contain bg-[var(--bg-canvas)] ${
        hidden ? 'invisible pointer-events-none' : ''
      }`}
    >
      <div ref={containerRef} className="w-full h-full" aria-label="徐霞客游记历史地理古舆图" />

      {/* 右上角：区域快捷视角 + 古今里距测尺 */}
      <div className="hidden sm:flex fixed right-5 top-20 z-20 flex-col items-end gap-2 pointer-events-none">
        <div className="pointer-events-auto paper-panel p-1 flex items-center gap-0.5">
          <Compass className="w-3.5 h-3.5 text-[var(--accent-cinnabar)] ml-1.5 mr-1" />
          {REGION_PRESETS.map((reg) => (
            <button
              key={reg.id}
              type="button"
              onClick={() => jumpToRegion(reg)}
              className="tactile-press px-2.5 py-1 text-[11px] font-serif-cn font-medium rounded-[4px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              {reg.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setMeasureMode((v) => !v);
            setMeasurePoints([]);
          }}
          className={`pointer-events-auto tactile-press paper-panel px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] font-medium cursor-pointer ${
            measureMode
              ? 'bg-[var(--accent-cinnabar)] text-[#FAF5E8] border-[var(--accent-cinnabar)]'
              : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
          }`}
          title="点击舆图任意两处古迹，计算古今行旅耗时对照"
        >
          <Ruler className="w-3.5 h-3.5" />
          <span>{measureMode ? '退出量尺' : '古今里程尺'}</span>
        </button>
      </div>

      {/* 古今测距结果卡 */}
      {measureMode && (
        <div className="fixed top-44 right-5 z-30 w-80 paper-panel-solid atlas-frame p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-serif-cn font-bold text-[var(--accent-cinnabar)] flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5" />
              <span>舆图大圆弧 · 古今行旅对照</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setMeasureMode(false);
                setMeasurePoints([]);
              }}
              aria-label="关闭古今里程尺"
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {measurePoints.length === 0 && (
            <p className="text-[var(--text-secondary)]">请在舆图上依次点选第 1 处与第 2 处古迹标记。</p>
          )}
          {measurePoints.length === 1 && (
            <p className="text-[var(--text-primary)]">
              起点：<strong>{measurePoints[0].properties.ancientName.split('（')[0]}</strong>，请续点终点…
            </p>
          )}
          {measureSummary && (
            <div className="space-y-2 pt-1.5 border-t border-[var(--border-subtle)]">
              <div className="font-semibold text-[var(--text-primary)] font-serif-cn">
                {measureSummary.a.properties.ancientName.split('（')[0]} ↔{' '}
                {measureSummary.b.properties.ancientName.split('（')[0]}
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono-num">
                <div className="p-2 rounded-[4px] telemetry-card">
                  <div className="text-[10px] text-[var(--text-secondary)]">直线距离</div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">{measureSummary.km} km</div>
                </div>
                <div className="p-2 rounded-[4px] telemetry-card">
                  <div className="text-[10px] text-[var(--text-secondary)]">明代山道徒步</div>
                  <div className="text-sm font-bold text-[var(--accent-cinnabar)]">
                    约 {measureSummary.mingDays} 日
                  </div>
                </div>
                <div className="p-2 rounded-[4px] telemetry-card">
                  <div className="text-[10px] text-[var(--text-secondary)]">当代高铁对照</div>
                  <div className="text-sm font-bold text-[var(--geo-mountain)]">
                    {measureSummary.highSpeedHours} h
                  </div>
                </div>
                <div className="p-2 rounded-[4px] telemetry-card">
                  <div className="text-[10px] text-[var(--text-secondary)]">民航直飞对照</div>
                  <div className="text-sm font-bold text-[var(--geo-water)]">
                    {measureSummary.flightMinutes} min
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 右下角：交互式「12 枚手绘专题符号」图鉴快筛条 */}
      <div className="hidden md:block fixed bottom-36 right-5 z-25 pointer-events-auto">
        {!legendExpanded ? (
          <button
            type="button"
            onClick={() => setLegendExpanded(true)}
            className="tactile-press paper-panel px-3 py-1.5 flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <BookMarked className="w-3.5 h-3.5 text-[var(--accent-cinnabar)]" />
            <span>
              {selectedSpriteFilter
                ? `已筛选：${SYMBOL_CATALOG.find((s) => s.id === selectedSpriteFilter)?.label}`
                : '十二枚古迹符号图鉴'}
            </span>
          </button>
        ) : (
          <div className="paper-panel-solid atlas-frame p-3 w-[348px] space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-serif-cn font-bold text-[var(--text-primary)]">
                古迹符号图鉴（点击筛图）
              </span>
              <div className="flex items-center gap-2">
                {selectedSpriteFilter && (
                  <button
                    type="button"
                    onClick={() => setSelectedSpriteFilter(null)}
                    className="text-[11px] text-[var(--accent-cinnabar)] underline cursor-pointer"
                  >
                    显示全部
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLegendExpanded(false)}
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="收起符号图鉴"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {SYMBOL_CATALOG.map((sym) => {
                const active = selectedSpriteFilter === sym.id;
                return (
                  <button
                    key={sym.id}
                    type="button"
                    onClick={() => setSelectedSpriteFilter(active ? null : sym.id)}
                    title={sym.description}
                    className={`tactile-press p-1.5 rounded-[4px] border flex flex-col items-center text-center cursor-pointer ${
                      active
                        ? 'bg-[var(--accent-cinnabar-bg)] border-[var(--accent-cinnabar)] ring-1 ring-[var(--accent-cinnabar)]'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-[#FAF5E8] p-0.5 flex items-center justify-center border border-[var(--border-subtle)]">
                      <img src={sym.url} alt={sym.label} className="w-full h-full object-contain" />
                    </div>
                    <span className="text-[10px] text-[var(--text-primary)] mt-1 leading-tight">
                      {sym.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 古典子午指南罗经（静态零开销） */}
      {!rightPanelOccupied && !legendExpanded && !measureMode && (
        <div className="hidden lg:flex fixed bottom-48 right-5 z-20 pointer-events-none paper-panel px-2.5 py-2 items-center gap-2.5">
          <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
            <circle cx="18" cy="18" r="15" fill="none" stroke="var(--border-strong)" strokeWidth="1" />
            <circle
              cx="18"
              cy="18"
              r="11"
              fill="none"
              stroke="var(--geo-mountain)"
              strokeDasharray="2 2"
              strokeWidth="0.9"
              opacity="0.7"
            />
            <polygon points="18,4 21,18 18,15 15,18" fill="var(--accent-cinnabar)" />
            <polygon points="18,32 21,18 18,21 15,18" fill="var(--geo-mountain)" opacity="0.75" />
            <circle cx="18" cy="18" r="1.8" fill="var(--accent-amber)" />
          </svg>
          <div className="leading-tight">
            <div className="font-serif-cn text-[10.5px] font-bold text-[var(--text-primary)] tracking-wider">
              子午正针 · 北坎
            </div>
            <div className="font-mono-num text-[9.5px] text-[var(--text-secondary)]">
              明代游记舆图考订
            </div>
          </div>
        </div>
      )}

      {/* 悬停古迹预览笺注卡片 */}
      {hoveredAnchor && hoveredAnchor.properties.id !== activeAnchor?.properties.id && (
        <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-30 paper-panel-solid pill-enter p-2.5 flex items-center gap-3 max-w-sm">
          {hoveredAnchor.properties.modernComparison.imageUrl && (
            <img
              src={hoveredAnchor.properties.modernComparison.imageUrl}
              alt={hoveredAnchor.properties.modernName}
              className="w-16 h-12 object-cover rounded-[4px] border border-[var(--border-subtle)] shrink-0"
            />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="cinnabar-seal px-1.5 py-0.5 text-[10px] font-bold">
                {hoveredAnchor.properties.year}
              </span>
              <span className="font-serif-cn text-sm font-bold text-[var(--text-primary)] truncate">
                {hoveredAnchor.properties.ancientName}
              </span>
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
              {hoveredAnchor.properties.modernName} · {hoveredAnchor.properties.elevationMeters ?? '—'}m
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
