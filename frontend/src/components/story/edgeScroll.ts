// Speeds are in stops per second, independent of the screen's refresh rate.
export function edgeSpeed(x: number, width: number) {
  if (width <= 0) return 0;
  const zone = Math.min(124, width * .14);
  const distance = Math.min(x, width-x);
  if (distance >= zone) return 0;
  const depth = Math.min(1, (zone-distance) / (zone * .84));
  return (x < width/2 ? -1 : 1) * 1.2 * depth * depth * (3 - 2*depth);
}

// Update the camera and the traveller by exactly the same distance. At either
// end of the scroll only consume the remaining distance, so reversing is immediate.
export function edgeStep(place:number, last:number, speed:number, elapsedMs:number) {
  if (elapsedMs<=0 || (speed<0 && place<=0) || (speed>0 && place>=last)) return 0;
  const travel = speed * Math.min(64, elapsedMs) / 1000;
  return Math.max(-place, Math.min(last-place, travel));
}
