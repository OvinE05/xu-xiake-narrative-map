import type {Map as Atlas} from 'maplibre-gl';
import { names, paintings } from '../story/waypoints';
import type {AnchorFeature} from '../../types/xiake';
import { anchorSymbolMeta, PHASE_META } from '../../map/symbolMapping';

// Keep text and picture in a single collision box. The registration dot sits
// 19 logical pixels below the middle of the 2x atlas sprite.
export async function installLandmarks(map:Atlas, anchors:AnchorFeature[], woodblock:boolean, current:()=>boolean) {
  const sheet=new Image();
  sheet.src='/assets/places.webp';
  try { await sheet.decode(); } catch { /* keep the names and dots */ }
  if(!current())return;
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
  for(const {properties:p} of anchors){
    const index=p.sequence-1;
    const cell=paintings[index];
    const label=names[index];
    canvas.width=Math.max(152, label.length*32+24);
    canvas.height=200;
    const x=canvas.width/2;
    const side=sheet.naturalWidth/4;
    if(side){
      if(woodblock)ctx.filter='grayscale(1)';
      ctx.drawImage(sheet,cell%4*side,Math.floor(cell/4)*side,side,side,x-74,0,148,148);
      ctx.filter='none';
      ctx.globalCompositeOperation='destination-in';
      const fade=ctx.createRadialGradient(x,75,49,x,75,76);
      fade.addColorStop(0,'#000');fade.addColorStop(1,'transparent');
      ctx.fillStyle=fade;ctx.fillRect(0,0,canvas.width,148);
      ctx.globalCompositeOperation='source-over';
    }
    ctx.beginPath();
    ctx.arc(x,138,9,0,2*Math.PI);
    ctx.fillStyle=PHASE_META[p.phase].color;ctx.fill();
    ctx.strokeStyle='#fff4d6';ctx.lineWidth=4;ctx.stroke();
    if(anchorSymbolMeta(p).placeGroupId) {
      ctx.beginPath();ctx.arc(x,138,14,0,2*Math.PI);ctx.strokeStyle='#8a3623';ctx.lineWidth=2;ctx.stroke();
    }
    ctx.font='bold 32px "Noto Serif SC", "SimSun", serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
    ctx.lineWidth=9;ctx.strokeStyle='#fff7e2';ctx.fillStyle='#222f24';
    ctx.strokeText(label,x,176);ctx.fillText(label,x,176);
    map.addImage('site-'+p.sequence,ctx.getImageData(0,0,canvas.width,200),{pixelRatio:2});
    ctx.clearRect(0,153,canvas.width,47);
    map.addImage('here-'+p.sequence,ctx.getImageData(0,0,canvas.width,200),{pixelRatio:2});
  }
}
