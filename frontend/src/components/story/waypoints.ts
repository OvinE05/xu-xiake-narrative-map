import type { AnchorFeature } from '../../types/xiake';

export const names = '宁海西门 天台山 雁荡山 齐云山 黄山 武夷山 庐山 再登黄山 九鲤湖 嵩山 华山 武当山 南靖 漳州 雁湖 五台山 恒山 江阴 兰溪 龟峰 衡山 新塘站 七星岩 漓江 崇善寺 黄果树 曲靖 滇池 碧玉泉 燕子洞 鸡足山 丽江 苍山 腾越 永昌 再访鸡足山 归里'.split(' ');
export const paintings = [0,1,2,3,4,5,2,4,1,6,4,6,7,0,2,10,3,7,5,3,6,5,9,8,6,1,8,5,11,9,6,7,10,11,0,6,7];
export function paintPosition(index: number) {
  const cell = paintings[index] ?? 0;
  return (cell%4)*100/3 + '% ' + Math.floor(cell/4)*50 + '%';
}
export function transport(from: AnchorFeature, to: AnchorFeature) {
  const {sequence,year} = from.properties;
  if (Math.abs(to.properties.sequence-sequence)!==1 || (year!==to.properties.year && Math.min(sequence,to.properties.sequence)<18)) return '转卷';
  return [6,19,22,24,28].includes(Math.max(sequence,to.properties.sequence)) ? '行舟' : '徒步';
}
// Coordinates in the painted scroll denote the order of the entries, not GPS tracks.
export function level(index: number) {
  return [64,49,62,52,65,54,48,62,51][index%9];
}
export function trail(index:number, t:number) {
  const diff=level(index+1)-level(index);
  return level(index) + diff*t*t*(3-2*t) + (index%2===0?1:-1)*2.6*Math.sin(2*Math.PI*t)*Math.sin(Math.PI*t);
}
export function trailPath(index:number, end=1, start=0) {
  return Array.from({length:51},(_,n)=>{
    const t=start+(end-start)*n/50;
    return (n?'L':'M')+(t*100).toFixed(2)+' '+trail(index,t).toFixed(2);
  }).join(' ');
}
