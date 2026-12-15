import './wayfarer.css';

// The local origin is the point where the staff (or the hull) meets the trail.
export function Wayfarer({boat=false, moving=false, paused=false}:{boat?:boolean;moving?:boolean;paused?:boolean}) {
  return <g className="pilgrim" data-walk={moving&&!boat} data-float={boat} data-still={paused}
    fill="none" stroke="#302721" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
    <ellipse rx={boat?56:24} ry={boat?4:3.5} fill="#302519" opacity=".22" stroke="none"/>
    <g className="pilgrim-body">
      <g transform={boat?'translate(15 -10) scale(.69)':undefined}>
        {[-1,1].map(dir=><g key={dir} className={dir===1?'front-leg':'back-leg'}>
          <path d="M-5-33L-6-18 -3-3 2-3 5-21 6-31Z" fill={dir===1?'#e5cb91':'#8c7143'}/>
          <path d="M-5-15 4-12M-4-11 3-8M-3-6 3-5" stroke="#7a5b39"/>
          <path d="M-4-5Q0-2 5-4L10-2 10 0H-4Z" fill="#493b2a"/>
        </g>)}
        <g className="pilgrim-torso">
          <path d="M3-68Q0-64-5-61L-11-43Q-11-36-25-25L-18-26 -21-21Q-4-18 11-24L5-39 6-60Z" fill="#20665e"/>
          <path d="M-7-41Q-6-33-17-25M0-38L-4-25M4-41L9-24" stroke="#112e32" />
          <path d="M-8-44L6-42 5-39 -11-41Z" fill="#a06937"/>
          <path d="M2-65Q8-58 8-48L4-43 1-60Z" fill="#fce6b4"/>
          <path d="M2-77L0-65 6-61 11-62 12-66 15-67 10-77Z" fill="#f6c08a"/>
          <path d="M6-68Q10-62 13-65L12-55Q6-58 5-64M0-66L-4-75 10-77 4-71" fill="#29221b"/>
          <path d="M-4-64L5-61 7-57 -4-60Q-21-55-32-60Q-20-60-11-65Z" fill="#c2361a" stroke="#682211"/>
          <path d="M-16-75Q0-86 4-88L23-71Q13-69-16-75Z" fill="#e4ad59"/>
          <path d="M-10-75L4-87 -3-74M3-74L4-86 10-73M16-72L5-86" stroke="#906337" strokeWidth="1"/>
          <path d="M-12-71L-14-79 -9-79 -8-68M-20-71L-23-76 -18-78 -14-68" fill="#e9d5a3"/>
          <path d="M-9-68L-25-65 -19-37 -3-41Z" fill="#b07c3d"/>
          <path d="M-6-64L-26-60M-21-42L-4-46M-20-64L-14-40M-14-64L-9-40M-22-55L-6-58M-21-49L-5-53" stroke="#5c4025"/>
          <path d="M-24-57L-8-60M-22-46L-6-50" stroke="#ffe192"/>
          <path d="M-8-62Q0-64 1-56L-3-46 -6-43" stroke="#e8c07c" strokeWidth="2.4"/>
          <g className="staff-arm">
            <path d="M22-60L19-4" strokeWidth="3.5" stroke="#533622"/>
            <path d="M23-60L20-4" strokeWidth="1" stroke="#d6a253"/>
            <path d="M14-50Q20-55 23-52L24-48 18-47 14-44Z" fill="#f4bb83"/>
            <path d="M2-59L7-50 16-52 18-43Q10-40 6-41L-1-48" fill="#4b9280"/>
            <path d="M13-50L15-43M4-52L7-47 11-47" stroke="#efdda5"/>
          </g>
        </g>
      </g>
      {boat&&<>
        <path d="M-39-13L-35-83" strokeWidth="3"/>
        <path d="M-36-80Q-16-63-10-29L-56-24Q-46-49-36-80Z" fill="#e2b671"/>
        <path d="M-40-66L-25-68M-44-54L-19-57M-49-40L-14-45M-36-80L-33-27M-36-82L-54-79 -36-77" fill="#bd4329" stroke="#82552e"/>
        <path d="M-63-18Q-6-8 64-22L47-5Q2 4-48-5Z" fill="#804422"/>
        <path d="M-55-14Q0-4 58-18M-45-9L-42-6M-23-8L-22-4M32-9L30-5" stroke="#f6cc87" strokeWidth="2"/>
        <path d="M-70-1H-42M-44 4H12M26 2L58-2" stroke="#fff5da" strokeWidth="2"/>
      </>}
    </g>
  </g>;
}
