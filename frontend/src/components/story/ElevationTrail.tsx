import { useState } from 'react';
import { Mountain, ChevronDown, ChartSpline } from 'lucide-react';
import type { AnchorFeature } from '../../types/xiake';
import { actForSequence } from '../../state/atlasState';

interface ElevationProps {
  anchors: AnchorFeature[];
  current: number;
  onSeek: (anchor: AnchorFeature) => void;
}

// Equal spacing represents the order of the diary entries, not travel distance.
export function ElevationTrail({anchors, current, onSeek}: ElevationProps) {
  const [show,setShow]=useState(false);
  const [hover, preview] = useState<number>();
  const index = Math.max(0,Math.min(anchors.length-1, current-1));
  const at = hover ?? index;
  const p = anchors[at]?.properties;
  if (!p) return null;
  const last = anchors.length - 1;
  const high = Math.max(1,...anchors.map(a=>a.properties.elevationMeters ?? 0));
  const y = (i:number) => 47 - 41 * (anchors[i].properties.elevationMeters ?? 0) / high;
  const path = anchors.map((_,i)=>(i?'L':'M')+i*20+' '+y(i)).join(' ');
  const name = p.ancientName.split('（')[0];
  return <section className="heights paper-panel" data-chart={show} data-occupied="timeline" aria-label="行纪逐站海拔">
    <button type="button" aria-expanded={show} onClick={()=>setShow(!show)} className="chart-trigger">
      {show?<ChevronDown size={16}/>:<ChartSpline size={16}/>} {show?'收起':'海拔'}
    </button>
    <div className="elevation-value"><span><Mountain size={15}/>{p.year} · {p.elevationMeters} m</span>
      <strong>{name}</strong>
    </div>
    <div className="ridge-line">
      <svg viewBox={'0 0 '+last*20+' 52'} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="ridge-fill" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".62"/><stop offset="1" stopColor="currentColor" stopOpacity=".05"/>
          </linearGradient>
        </defs>
        <path d={path+' V52 H0Z'} fill="url(#ridge-fill)"/>
        <path d={path} fill="none" stroke="currentColor" strokeWidth="1.4" vectorEffect="non-scaling-stroke"/>
        {anchors.map((a,i)=><line key={a.id} x1={20*i} x2={20*i} y1={y(i)} y2="52" stroke="currentColor" opacity=".24" />)}
      </svg>
      {anchors.map((a,i)=><i key={a.id} className={i===index?'here':i===hover?'there':''}
        style={{left:(i/last*100)+'%',top:(y(i)/52*100)+'%'}} />)}
      <input type="range" aria-label="沿海拔图选站" aria-valuetext={anchors[index].properties.ancientName+'，海拔'+anchors[index].properties.elevationMeters+'米'}
        min={0} max={last} value={index}
        onChange={event=>{ preview(undefined); onSeek(anchors[+event.target.value]); }}
        onPointerMove={e=>{
          if(e.buttons || e.pointerType==='touch') return;
          const rect=e.currentTarget.parentElement!.getBoundingClientRect();
          preview(Math.max(0,Math.min(last,Math.round((e.clientX-rect.left)*last/rect.width))));
        }} onPointerLeave={()=>preview(undefined)} onPointerDown={()=>preview(undefined)}/>
      <div className="ridge-ticks">{anchors.map(({properties:a},i)=>{
        if (i && i!==last && actForSequence(i)===actForSequence(i+1)) return null;
        return <span key={a.id} style={{left:i/last*100+'%'}}>{a.year}</span>;
      })}</div>
    </div>
  </section>;
}
