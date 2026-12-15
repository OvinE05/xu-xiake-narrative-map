import { Wayfarer } from '../story/Wayfarer';
import { transport } from '../story/waypoints';
import type { Ref } from 'react';
import type { Passage } from '../../state/journey';
import { isContinuousLeg } from './passageMotion';

export function PassageTrace({ passage, svgRef }: { passage: Passage; svgRef: Ref<SVGSVGElement> }) {
  const continuous = isContinuousLeg(passage.from, passage.to);
  return (
    <svg ref={svgRef} className="passage-trace" aria-hidden="true" width="100%" height="100%"
      strokeLinejoin="round" strokeLinecap="round" fill="none">
      <g strokeDasharray={continuous ? undefined : '4 8'} opacity={continuous ? 1 : 0.82}>
        <path data-ink="" stroke="#fff8e6" strokeWidth={continuous ? 6.5 : 5} />
        <path data-ink="" stroke="#a32c20" strokeWidth={continuous ? 3.8 : 2.6} />
      </g>
      <g data-traveler="">
        <g data-figure="">
          <Wayfarer boat={transport(passage.from,passage.to)==='行舟'} moving paused={passage.pausedAt!==undefined}/>
        </g>
      </g>
    </svg>
  );
}
