import { MercatorCoordinate, type Map, type PaddingOptions } from 'maplibre-gl';
import { travelProgress, type Passage } from '../../state/journey';
import type { AnchorFeature } from '../../types/xiake';

type Insets = Required<PaddingOptions>;

export function stopCamera(stop: AnchorFeature, padding: Insets, width: number, relief: boolean) {
  const { cameraPreset, sequence } = stop.properties;
  const close = sequence <= 5 || [13, 14, 28, 29].includes(sequence);
  // 常规读图保留区域上下文，只有主动开启地形时才进入山体近景。
  return {
    center: stop.geometry.coordinates, padding, bearing: 0,
    zoom: relief ? Math.min(10, cameraPreset?.zoom ?? 9)
      : close ? 8.1 : width - padding.left - padding.right < 470 ? 6.18 : 6.62,
    pitch: relief ? Math.max(32, Math.min(48, cameraPreset?.pitch ?? 38)) : 0,
  };
}

// 跨年旧游、跨卷及筛选跳站只做虚线转场，不补画史料没有记载的行程。
export function isContinuousLeg(a: AnchorFeature, b: AnchorFeature) {
  const { phase, year, sequence } = a.properties;
  return Math.abs(sequence - b.properties.sequence) === 1 && phase === b.properties.phase &&
    (phase === 'phase3_southwest' || year === b.properties.year);
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const ramp = (t: number, start: number, end: number) =>
  smooth(Math.max(0, Math.min(1, (t - start) / (end - start))));

// One symbolic bend per leg, shared by GeoJSON and the projected SVG.
// Endpoints are the original places. Distance measurements use a separate geodesic.
function between(a: MercatorCoordinate, b: MercatorCoordinate, t: number) {
  const dx=b.x-a.x, dy=b.y-a.y;
  const offset=Math.sin(Math.PI*t)*0.12 + Math.sin(Math.PI*2*t)*0.036;
  return new MercatorCoordinate(a.x+dx*t-dy*offset,a.y+dy*t+dx*offset).toLngLat();
}

export function illustratedRoute(from:AnchorFeature,to:AnchorFeature) {
  const a=MercatorCoordinate.fromLngLat(from.geometry.coordinates);
  const b=MercatorCoordinate.fromLngLat(to.geometry.coordinates);
  return Array.from({length:41},(_,i)=>i===0?from.geometry.coordinates:i===40?to.geometry.coordinates:between(a,b,i/40).toArray());
}

export function runPassage(
  map: Map, leg: Passage, padding: Insets, relief: boolean, overlay: SVGSVGElement,
) {
  const { clientWidth, clientHeight } = map.getContainer();
  const width = Math.max(1, clientWidth - padding.left - padding.right);
  const height = Math.max(1, clientHeight - padding.top - padding.bottom);
  const landing = stopCamera(leg.to, padding, clientWidth, relief);
  const a = MercatorCoordinate.fromLngLat(leg.from.geometry.coordinates);
  const b = MercatorCoordinate.fromLngLat(leg.to.geometry.coordinates);
  const dx = Math.abs(a.x - b.x) * 512;
  const dy = Math.abs(a.y - b.y) * 512;
  // 留出题签、行者、站名的空间。极近两站稍稍推近，否则在手机上走笔会被图标吞没。
  const fit = Math.log2(Math.min(width * 0.73 / dx, height * 0.57 / dy));
  const detail = Math.log2(Math.min(165, width * 0.46, height * 0.45) / Math.hypot(dx, dy));
  const zoom = Math.max(map.getMinZoom(), Math.min(fit, landing.zoom + 1.42, Math.max(landing.zoom, detail)));
  const overview = { ...landing, center: between(a, b, 0.5), zoom, pitch: Math.min(landing.pitch, 18) };
  const far = zoom < landing.zoom - 0.08;
  const twoStages = far || Math.abs(zoom - landing.zoom) > 0.2 || Math.abs(map.getZoom() - zoom) > 0.7;
  const turn = far ? 0.34 : 0.44;
  const returnAt = far ? 0.62 : 0.52;
  const deep = landing.zoom - zoom > 2.5;
  // 暂停时当前缩放会改变，走笔进度只依赖两站距离，恢复时脚下的朱点才不会跳动。
  const start = deep ? 0.24 : far ? 0.18 : 0.10;
  const end = deep ? 0.74 : far ? 0.80 : 0.92;
  const progress = () => travelProgress(leg, performance.now());
  const ink = overlay.querySelectorAll<SVGPathElement>('[data-ink]');
  const traveler = overlay.querySelector<SVGGElement>('[data-traveler]')!;
  const figure = overlay.querySelector<SVGGElement>('[data-figure]')!;
  const direction = b.x < a.x ? -1 : 1;
  const ease = (camera: typeof landing | typeof overview, until: number) => {
    if (leg.pausedAt !== undefined) return;
    const options = { ...camera, duration: Math.max(0, (until - progress()) * leg.duration), easing: smooth };
    // 大跨度的地形近景先升高后平移，防止还在山体近处时起点已飞出画面。
    if (Math.abs(map.getZoom() - camera.zoom) > 1.5) map.flyTo(options);
    else map.easeTo(options);
  };
  let landingStarted = !twoStages || progress() >= returnAt;
  if (landingStarted) ease(landing, 0.98);
  else if (progress() < turn) ease(overview, turn);

  // 由 MapLibre 的渲染帧驱动相机和走笔。无需逐帧提交 GeoJSON 或触发 React 重绘。
  const draw = () => {
    const t = progress();
    if (!landingStarted && t >= returnAt) {
      landingStarted = true;
      ease(landing, 0.98);
    }
    const p = ramp(t, start, end);
    const tip = map.project(between(a,b,p));
    const vector=Array.from({length:30},(_,i)=>{
      const point=map.project(between(a,b,p*i/29));
      return (i?'L':'M')+point.x.toFixed(2)+' '+point.y.toFixed(2);
    }).join(' ');
    for (const path of ink) path.setAttribute('d', vector);
    traveler.setAttribute('transform', `translate(${tip.x} ${tip.y})`);
    const step = 0.95 * Math.sin(10 * Math.PI * p);
    figure.setAttribute('transform', `translate(0 ${step}) scale(${direction*0.84} 0.84)`);
    overlay.style.opacity = String(ramp(t, 0, 0.12) * (1 - ramp(t, 0.86, 0.99)));
    if (t < 1 && leg.pausedAt === undefined) map.triggerRepaint();
  };
  map.on('render', draw);
  draw();
  return () => {
    map.off('render', draw);
    overlay.style.opacity = '0';
    if (map.isEasing()) map.stop();
  };
}
