import { memo, useLayoutEffect, useRef, useState } from 'react';
import { Pause, Play, MapPinned, MoveHorizontal, Scan, ChevronRight, LocateFixed, BookOpen, SkipForward } from 'lucide-react';
import type { AnchorFeature } from '../../types/xiake';
import { travelProgress, type Passage } from '../../state/journey';
import { Wayfarer } from './Wayfarer';
import { names, paintPosition, level, trail, trailPath, transport } from './waypoints';
import { edgeSpeed, edgeStep } from './edgeScroll';
import './painted.css';

type Pose = { place: number; camera: number; look: number };
function readingPoint(camera:number, last:number) {
  return 33 + 34 * Math.min(1, Math.max(0, 1+camera-last));
}
type Drag = Pose & { facing: number };
type Grip = {
  id: number; x: number; span: number; actor: boolean;
  start: Pose; lastX: number; moved: boolean;
  left:number; width:number; inset:number; guard:number;
  speed:number; frame:number; time:number; scroll:number;
};

interface Props {
  anchors: AnchorFeature[];
  index: number;
  leg: (Passage & {via:string}) | null;
  onGo: (index:number, animate:boolean)=>void;
  onMap: ()=>void;
  onProgress: (value?:number)=>void;
  onSkip: ()=>void;
  onInspect: ()=>void;
  onCancel: ()=>void;
  playing: boolean;
  onPlay: ()=>void;
}

const Track = memo(function Track({index,visited,mode}:{index:number;visited:boolean;mode:string}) {
  const d=trailPath(index);
  const transfer=mode==="转卷";
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="paint-track" style={{left:index*100+'%'}} aria-hidden>
    {mode==='行舟'&&<>
      <path d={d} stroke="#f8e9c2aa" strokeWidth="38"/>
      <path d={d} stroke="#568e89aa" strokeWidth="32"/>
      <path d={d} stroke="#88bbbb" strokeWidth="26"/>
      {[-10,10].map(offset=><path key={offset} d={d} stroke="#fffbe1b5" strokeWidth="1.4"
        strokeDasharray={offset>0?'8 14 23 12':'26 5 4 28'} transform={'translate(0 '+offset*.13+')'}/>)}
    </>}
    <path d={d} stroke="#77472366" strokeWidth={mode==='行舟'?0:9}/>
    <path d={d} stroke="#ffefca" strokeWidth={mode==='行舟'?3:7}/>
    <path d={d} stroke={visited?'#ad3319':mode==='行舟'?'#286964':'#ac7043'} strokeWidth={visited?3.2:2.5} strokeDasharray={transfer?'2 10':visited?'':'7 7'}/>
  </svg>;
});

// Only the nearby landmarks are mounted. Positions in the scroll are fractional station numbers.
export function PaintedJourney({anchors,index,leg,onGo,onMap,onSkip,onProgress,onInspect,onCancel,playing,onPlay}:Props) {
  const [wide,setWide]=useState(false);
  const [drag,setDrag]=useState<Drag>();
  const [inspect,setInspect]=useState<number>();
  const pointer=useRef<Grip | null>(null);
  const pose=useRef<Pose>({place:index,camera:index,look:readingPoint(index,anchors.length)});
  const settling=useRef<{from:Pose; target:number; time:number} | null>(null);
  const host=useRef<HTMLDivElement>(null);
  const land=useRef<HTMLDivElement>(null);
  const actor=useRef<SVGSVGElement>(null);
  const control=useRef<HTMLInputElement>(null);
  const ink=useRef<SVGPathElement>(null);
  const [focus,setFocus]=useState(index);
  const last=anchors.length;
  const to=leg ? leg.via==='home'?last:leg.to.properties.sequence-1 : index;
  const direction=drag?.facing ?? (to>=index?1:-1);
  const turning=Math.abs(index-to)>1;
  const segment=drag ? Math.floor(drag.place) : -1;
  const motion=drag && drag.place!==segment && segment<last-1
    ? transport(anchors[segment],anchors[segment+1])
    : leg && to<last?transport(leg.from,leg.to):'归里';
  const paused=leg?.pausedAt!==undefined;
  const nearby=Math.max(0,Math.min(last,Math.round(drag?.place??focus)));
  const stations=Array.from({length:Math.min(last,nearby+6)-Math.max(0,nearby-5)+1},(_,i)=>Math.max(0,nearby-5)+i);
  const road=Math.min(index,to);
  const here=drag===undefined?index:Math.round(drag.place);
  const hint=inspect??here;
  const closed=useRef(false);
  useLayoutEffect(()=>{
    let raf=0;
    let nearest=focus;
    if (leg || drag || settling.current?.target!==index) settling.current=null;
    const draw=()=>{
      const t=leg?travelProgress(leg,performance.now()):0;
      const p=t*t*(3-2*t);
      // A skipped group is a page turn. Never race the camera across intermediate stations.
      let where=drag?.place??(turning?(p<.5?index:to):index+(to-index)*p);
      // Return to the reading position only once the pointer is released.
      let camera=drag?.camera??where;
      let look=drag?.look??readingPoint(camera,last);
      const snap=settling.current;
      if(snap){
        const remaining=Math.max(0,1-(performance.now()-snap.time)/320)**3;
        where=index+(snap.from.place-index)*remaining;
        camera=index+(snap.from.camera-index)*remaining;
        look+=(snap.from.look-look)*remaining;
        if(!remaining) settling.current=null;
      }
      pose.current={place:where,camera,look};
      land.current!.parentElement!.style.opacity=turning?String(Math.abs(p*2-1)):'1';
      if(Math.round(where)!==nearest) {nearest=Math.round(where);setFocus(nearest);}
      const y=trail(Math.floor(where),where%1);
      const root=host.current!;
      land.current!.style.transform='translate3d('+(-camera*100)+'%,0,0)';
      root.style.setProperty('--look',look+'%');
      root.style.setProperty('--pan',(-camera*9)%90+'%');
      root.style.setProperty('--inland',String(Math.min(1,Math.max(0,(camera-19)/3))));
      actor.current!.style.left='calc(var(--look) + var(--stop) * '+(where-camera)+')';
      actor.current!.style.top=y+'%';
      if(ink.current) ink.current.setAttribute('d',trailPath(road,direction>0?p:1-p,direction>0?0:1));
      if(control.current) control.current.value=String(Math.round(t*1000));
      if(settling.current || (leg&&!paused&&t<1)) raf=requestAnimationFrame(draw);
    };
    draw();
    return ()=>cancelAnimationFrame(raf);
  },[index,leg,paused,drag,direction,road,to,last]);
  useLayoutEffect(()=>{
    setInspect(undefined);
    setDrag(undefined);
    const cancel=()=>{if(pointer.current) release(pointer.current.id,true);};
    const hide=()=>{if(document.hidden)cancel();};
    window.addEventListener('blur',cancel);
    window.addEventListener('resize',cancel);
    document.addEventListener('visibilitychange',hide);
    return ()=>{
      window.removeEventListener('blur',cancel);
      window.removeEventListener('resize',cancel);
      document.removeEventListener('visibilitychange',hide);
      if(pointer.current)cancelAnimationFrame(pointer.current.frame);
      pointer.current=null;
    };
  },[index]);

  function showDrag(next:Pose,facing:number) {
    pose.current=next;
    setDrag({...next,facing});
  }

  function moveActor(ptr:Grip, facing:number) {
    const {width,span,start,guard}=ptr;
    const origin=width*start.look/100+(start.place-start.camera)*span;
    const x=Math.min(width,Math.max(0,origin+ptr.lastX-ptr.x));
    const place=Math.min(last,Math.max(0,start.place+ptr.scroll+(x-origin)/span));
    // Ease the camera inwards only during sustained scrolling. A short drag
    // still travels the full pointer distance, even on narrow screens.
    const visibleX=Math.min(width-guard,Math.max(guard,x));
    const camera=start.camera+ptr.scroll+(x-visibleX)/span;
    showDrag({place,camera,look:start.look},facing);
  }

  function followEdge(ptr:Grip, now:number) {
    if(pointer.current!==ptr)return;
    ptr.frame=0;
    const current=pose.current;
    const elapsed=now-ptr.time;
    const step=edgeStep(current.place,last,ptr.speed,elapsed);
    ptr.time=Math.max(now,ptr.time);
    if(step){
      ptr.scroll+=step;
      ptr.guard=Math.min(ptr.inset,ptr.guard+ptr.inset*elapsed/160);
      moveActor(ptr,Math.sign(step));
    }
    if((ptr.speed>0 && pose.current.place<last) || (ptr.speed<0 && pose.current.place>0)){
      ptr.frame=requestAnimationFrame(time=>followEdge(ptr,time));
    }
  }

  function release(id:number, cancel=false) {
    const ptr=pointer.current;
    if(ptr?.id!==id)return;
    pointer.current=null;
    cancelAnimationFrame(ptr.frame);
    if(!ptr.moved)return;
    const target=cancel?index:Math.round(pose.current.place);
    if(Math.abs(target-pose.current.place)<=1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      settling.current={from:pose.current,target,time:performance.now()};
    }
    setDrag(undefined);
    if(!cancel)onGo(target,false);
  }
  function choose(i:number) {
    if(i===index && index<last) onInspect();
    else if(i!==index) onGo(i,Math.abs(index-i)===1 && index<last);
  }
  const animate=!!leg||drag!==undefined;
  return <section ref={host} className="paint-world" aria-label="行旅长卷，按游记次序绘制" data-wide={wide} data-drag={drag!==undefined}>
    <div className="paint-view" data-walking={animate} data-climate={nearby===4||nearby===15?"snow":nearby===33?"steam":"clear"} tabIndex={0} role="group" aria-label="拖动行者沿路移动，停在左右边缘连续行进，拖动画卷平移，松手到站，左右键前后行进"
      onKeyDown={e=>{
        if(e.key===' ' && e.target!==e.currentTarget)return;
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
          e.preventDefault();
          const dest=index+(e.key==='ArrowLeft'?-1:1);
          if(!leg&&dest>=0&&dest<=last) choose(dest);
        } else if(e.key===' '){ e.preventDefault(); if(leg) onProgress(); else if(index===last)onGo(0,false);else onPlay(); }
      }}
      onPointerDown={e=>{
        if(!e.isPrimary||e.button!==0||pointer.current)return;
        closed.current=false;
        const {left,width}=e.currentTarget.getBoundingClientRect();
        pointer.current={
          id:e.pointerId,x:e.clientX,lastX:e.clientX,
          span:land.current!.getBoundingClientRect().width,
          actor:actor.current!.contains(e.target as Node),
          start:pose.current,moved:false,left,width,
          inset:Math.min(width*.09,actor.current!.getBoundingClientRect().width*.46),
          scroll:0,speed:0,frame:0,time:0,guard:0,
        };
      }}
      onPointerMove={e=>{
        const ptr=pointer.current;
        if(!ptr||ptr.id!==e.pointerId||!ptr.span)return;
        const dx=e.clientX-ptr.x;
        if(!ptr.moved){
          if(Math.abs(dx)<5)return;
          e.currentTarget.setPointerCapture(e.pointerId);
          ptr.start=pose.current;
          ptr.moved=true;
          closed.current=true;
          onCancel();
          setInspect(undefined);
        }
        const {start,span,width}=ptr;
        const sign=ptr.actor?1:-1;
        const facing=sign*(e.clientX-ptr.lastX)<0?-1:1;
        ptr.lastX=e.clientX;
        if(!ptr.actor){
          const place=Math.min(last,Math.max(0,start.place-dx/span));
          showDrag({place,camera:place,look:readingPoint(place,last)},facing);
          return;
        }
        moveActor(ptr,facing);
        const speed=edgeSpeed(e.clientX-ptr.left,width);
        if(!speed || Math.sign(speed)!==Math.sign(ptr.speed)){
          ptr.guard=0;
          cancelAnimationFrame(ptr.frame);
          ptr.frame=0;
          // A brief dwell avoids scrolling when a normal drop brushes an edge.
          ptr.time=performance.now()+120;
        }
        ptr.speed=speed;
        if(speed && !ptr.frame)ptr.frame=requestAnimationFrame(time=>followEdge(ptr,time));
      }}
      onPointerCancel={e=>release(e.pointerId,true)}
      onLostPointerCapture={e=>{if(e.target===e.currentTarget)release(e.pointerId,true);}}
      onPointerUp={e=>release(e.pointerId)}>
      <div className="paint-distance"><div><i/><i/><i/></div><div><i/><i/><i/></div></div>
      <div className="paint-mist"/>
      <svg viewBox="0 0 200 70" className="paint-cranes" aria-hidden>
        {[0,1,2,3,4,5].map(i=><path key={i} transform={'translate('+[0,41,79,100,142,169][i]+' '+[32,19,11,25,30,44][i]+') scale('+[1,.73,.85,.5,.66,.57][i]+')'} d="M0 1Q10-2 16 6Q23-4 34-2Q23 0 16 10Q10 3 0 1" />)}
      </svg>
      {(nearby===4 || nearby===15 || nearby===33) && <div className="climate" aria-hidden>
        {Array.from({length:nearby===33?9:42},(_,n)=><i key={n} style={{left:(n*31%101)+'%',animationDuration:4+n%7+'s',animationDelay:-n*.59+'s'}}/>)}
      </div>}
      <div className="paint-axis" ref={land}>
        {stations.map(i=>i<last&&<Track key={i} index={i} visited={i<here}
          mode={i===last-1?'归里':transport(anchors[i],anchors[i+1])}/>)}
        {leg&&!turning&&<svg className="paint-track passage-trace" viewBox="0 0 100 100" preserveAspectRatio="none" style={{left:road*100+'%'}} aria-hidden>
          <path ref={ink} stroke="#b93115" strokeWidth="4.3" strokeDasharray={motion==='转卷'?'3 9':undefined}/>
        </svg>}
        {stations.map(i=><button key={i} className="paint-stop" type="button" aria-label={names[i]+(i===index?'，查看详录':'，前往此站')}
          aria-current={i===here?'location':undefined} data-next={leg&&i===to} style={{left:i*100+'%',top:level(i)+'%'}}
          tabIndex={i===index?0:-1} onPointerEnter={e=>{if(e.pointerType==='mouse'&&!animate)setInspect(i)}}
          onPointerLeave={()=>setInspect(undefined)} onClick={e=>{if(!closed.current||!e.detail)choose(i)}}>
          <span className="paint-landmark" style={{backgroundPosition:paintPosition(i)}}/>
          <span className="paint-sign">{names[i]}</span>
          <i/>
        </button>)}
      </div>
      <svg className="paint-actor" ref={actor} viewBox="-70 -92 140 100" aria-hidden>
        <rect className="actor-grip" x={motion==='行舟'?-68:-38} y="-93" width={motion==='行舟'?136:76} height="100"
          fill="transparent" pointerEvents="all" onClick={e=>{if(!closed.current)choose(index);}}/>
        <g transform={'scale('+direction+' 1)'}><Wayfarer moving={animate} boat={motion==='行舟'} paused={paused}/></g>
      </svg>
    </div>
    <div className="scroll-switch">
      <button type="button" onClick={onMap}><MapPinned size={17}/><span>舆图定位</span></button>
      <button type="button" onClick={()=>setWide(!wide)} title={wide?'返回近景':'俯瞰长卷'} aria-label={wide?'返回近景':'俯瞰长卷'} aria-pressed={wide}>
        {wide?<LocateFixed size={18}/>:<Scan size={18}/>}
      </button>
    </div>
    {leg?<div className="route-caption roll-caption" data-paused={paused}>
      <div className="route-slip">
        <button type="button" onClick={onSkip} aria-label="跳过行进动画" title="直达"><SkipForward size={17}/></button>
        <strong>{motion} · {names[to]}</strong>
        <input aria-label="行进位置" type="range" ref={control} min="0" max="1000" defaultValue="0" onInput={e=>onProgress(Number(e.currentTarget.value)/1000)}/>
        <button type="button" onClick={()=>onProgress()} aria-label={paused?'继续行进':'暂停行进'}>{paused?<Play size={17}/>:<Pause size={17}/>}</button>
      </div>
    </div>:drag?<div className="drag-place" aria-hidden="true">
      <BookOpen size={16}/>{names[here]} · {anchors[here]?.properties.year??1640}
    </div>:<div className="roll-tools">
      <button type="button" onClick={()=>index===last?onGo(0,false):onPlay()} aria-pressed={playing}>
        {playing?<Pause size={15}/>:<Play size={15}/>} {index===last?'再游':playing?'停驻':'自动漫游'}
      </button>
      <span>{inspect!==undefined?<><BookOpen size={16}/>{names[hint]} · {anchors[hint]?.properties.year??1640}</>:<><MoveHorizontal size={17}/>拖动画卷</>}</span>
      {index<last&&<button type="button" onClick={()=>choose(index+1)}>往 {names[index+1]}<ChevronRight size={15}/></button>}
    </div>}
  </section>;
}
