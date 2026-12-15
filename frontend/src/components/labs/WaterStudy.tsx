import { useState } from 'react';
import { paintPosition } from '../story/waypoints';

const branches = [
  'M759 262 C709 242 680 305 618 280 S534 213 489 288 S430 350 404 267 S358 232 345 189 S295 106 252 139 S171 84 128 101',
  'M759 262 C766 216 701 216 712 179 S653 146 684 85',
  'M759 262 C827 238 842 285 882 249 S941 177 998 190',
];

const places = [
  { x: 12.8, y: 25.25, art: 15, name: '各拉丹冬', text: '沿金沙江上溯，经通天河至沱沱河。这里标出的是现代地理参照，徐霞客并未走到冰川源头。' },
  { x: 44, y: 81, art: 23, name: '石鼓第一湾', text: '金沙江一路向南，到石鼓附近折向东北。河道在这里拐了一个大弯，不能只凭水流一时的方向判断去处。' },
  { x: 68.4, y: 21.25, art: 1, name: '岷山', text: '《禹贡》写“岷山导江”。从叙州向北沿岷江上溯，走的就是旧说所指的这一支。' },
  { x: 75.9, y: 65.5, art: 17, name: '叙州三江口', text: '从今天的宜宾逆流而上，江水分作两路。徐霞客比较两支的长度，主张以更长的金沙江为上游干流。' },
];

export function RiverSketch() {
  const [active, choose] = useState(3);
  const [run, replay] = useState(0);
  return (
    <section className="ink-plate">
      <div className="river-sketch">
        <svg key={run} viewBox="0 0 1000 400" preserveAspectRatio="none" aria-label="金沙江与岷江在叙州交汇的水系示意图">
          {branches.map((d, i) => (
            <g key={d} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d={d} stroke="#fff9de" strokeWidth="20" />
              <path d={d} stroke={['#185d56','#a1432f','#336570'][i]} strokeWidth={i === 1 ? 8 : 13} />
              <path d={d} stroke="#ffefba" strokeWidth="2" className="stream-thread" />
              {i !== 2 && <path d={d} stroke="#fffbdb" strokeWidth="6" pathLength="1" className="river-trace" />}
            </g>
          ))}
        </svg>
        <span className="jinsha-key">金沙江</span><span className="min-key">岷江</span>
        {places.map((place,i) => <button key={place.name} type="button" aria-pressed={active===i}
          style={{left:place.x+'%',top:place.y+'%'}} onClick={() => choose(i)}>
          <i aria-hidden="true" style={{backgroundPosition:paintPosition(place.art)}} />{place.name}
        </button>)}
        <small>水系示意 · 非等比例</small>
      </div>
      <div className="river-caption" aria-live="polite">
        <strong>{places[active].name}</strong><p>{places[active].text}</p>
        <button type="button" className="folio-button" onClick={() => { choose(3); replay(run+1); }}>重播溯源</button>
      </div>
    </section>
  );
}

const streams = [
  'M1320 304 Q1260 292 1152 325 Q1104 337 1096 398 L1085 609 Q1085 641 976 629 C765 609 709 805 406 674 S356 651 10 540',
  'M732 150 Q718 259 697 308 L675 350 L660 367 L660 440',
];

export function CaveWater() {
  return (
    <svg aria-hidden="true" viewBox="0 0 1376 768" preserveAspectRatio="none" className="cave-water absolute inset-0 size-full pointer-events-none">
      <g stroke="#ebfaf2" strokeWidth="3" strokeLinecap="round">
        {Array.from({length:25},(_,i) => <path key={i} className="drizzle" style={{animationDelay:-(i*0.17)+'s'}}
          d={`M${530 + i * 32} ${(i * 41) % 110} l-7 21`} />)}
      </g>
      {streams.map(d => <g key={d} fill="none" strokeLinecap="round">
        <path d={d} stroke="#50bdc9" strokeOpacity=".4" strokeWidth="18" />
        <path d={d} stroke="#81e2ed" strokeWidth="6" className="river-trace" pathLength="1" />
        <path d={d} stroke="#fff8cb" strokeWidth="5" className="stream-thread" />
      </g>)}
    </svg>
  );
}
