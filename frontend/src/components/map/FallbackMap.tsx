import { useMemo } from 'react';
import type { AnchorFeature } from '../../types/xiake';
import { useAtlasData } from '../../hooks/useAtlasData';

// Web Mercator in the coordinates of the project's four local relief images.
export function reliefPoint([lon,lat]:number[]) {
  return [(lon-90)*20, (61.875-Math.asinh(Math.tan(lat*Math.PI/180))*180/Math.PI)*20];
}
type Shapes = GeoJSON.FeatureCollection<GeoJSON.Polygon|GeoJSON.MultiPolygon|GeoJSON.MultiLineString>;
function paths(data: Shapes|null) {
  return data?.features.map(({geometry:g})=>{
    const lines = g.type==='MultiPolygon' ? g.coordinates.flat() : g.coordinates;
    return lines.map(line=>'M'+line.map(pos=>reliefPoint(pos).map(x=>x.toFixed(1)).join(',')).join(' ')).join('');
  }).join('');
}

interface OverviewProps {
  stops: AnchorFeature[];
  focus: AnchorFeature|null;
  routes: GeoJSON.FeatureCollection;
  select: (stop:AnchorFeature)=>void;
  onRetry: ()=>void;
}

export function ReliefBase() {
  const land=useAtlasData<Shapes>('/data/atlas-land.geojson');
  const rivers=useAtlasData<Shapes>('/data/china_rivers.geojson');
  const provinces=useAtlasData<Shapes>('/data/atlas-provinces.geojson');
  const base=useMemo(()=>[paths(land.data),paths(provinces.data),paths(rivers.data)],[land.data,provinces.data,rivers.data]);
  return <>
      <path d={base[0]} fill="#e6dfca" fillRule="evenodd"/>
      <path d={base[1]} fill="#faf0d9" stroke="#947b58" strokeWidth=".7" fillRule="evenodd"/>
      {[0,1].flatMap(i=>[0,1].map(j=><image key={i+'-'+j} href={'/data/relief-'+i+j+'.webp'} x={450*i} y={450*j} width="450" height="450" opacity=".68"/>))}
      <path d={base[2]} stroke="#366e79" fill="none" strokeWidth="1.5"/>
  </>;
}

export function FallbackMap({stops,focus,routes,select,onRetry}:OverviewProps) {
  const [x,y]=focus ? reliefPoint(focus.geometry.coordinates) : [0,0];
  return <div className="fallback-map">
    <svg viewBox="56 278 690 535" aria-label="行迹总览">
      <ReliefBase />
      {routes.features.map(({geometry:g,properties:p},i)=>g.type==='LineString' &&
        <polyline key={i} points={g.coordinates.map(pos=>reliefPoint(pos).join(',')).join(' ')} stroke={p?.color} strokeWidth={p?.width}
          strokeDasharray={p?.kind==='ahead'?'6 5':undefined} opacity={p?.opacity} fill="none"/>)}
      {stops.map(stop=>{
        const [cx,cy]=reliefPoint(stop.geometry.coordinates);
        return <g key={stop.id} role="button" tabIndex={0} aria-label={stop.properties.ancientName}
          onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(stop);}}}
          onClick={()=>select(stop)}>
          <circle cx={cx} cy={cy} r="12" fill="transparent"/>
          <circle cx={cx} cy={cy} r="5.6" fill="#25463b" stroke="#fff3df" strokeWidth="2"/>
        </g>;
      })}
      {focus && <g pointerEvents="none">
        <circle cx={x} cy={y} r="10" fill="#ac3727" stroke="#fff3df" strokeWidth="3"/>
        <text x={x} y={y-22} textAnchor="middle" fontSize="24" fontWeight="bold" fill="#862a21"
          stroke="#fff3df" strokeWidth="6" paintOrder="stroke">{focus.properties.ancientName.split('（')[0]}</text>
      </g>}
    </svg>
    <div>简版舆图 <button onClick={onRetry}>重试交互底图</button></div>
  </div>;
}
