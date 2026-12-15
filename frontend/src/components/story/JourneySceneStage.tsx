import { useState } from 'react';
import type { JourneySceneType, JourneyWeatherEffect } from '../../types/xiake';

interface JourneySceneStageProps {
  sceneId: string;
  sceneType: JourneySceneType;
  weatherEffect: JourneyWeatherEffect;
  paused?: boolean;
}

const WEATHER_PARTICLES = Array.from({ length: 38 }, (_, i) => ({
  id: i,
  x: (i * 277) % 880,
  delay: -((i * 113) % 137) / 100,
  duration: 0.58 + (i % 5) * 0.13,
  scale: 0.7 + (i % 3) * 0.25,
}));

function Ripple({ x, y, delay }: { x: number; y: number; delay: number }) {
  return (
    <ellipse className="journey-ripple" cx={x} cy={y} rx="78" ry="9"
      style={{ animationDelay: `-${delay}s` }} stroke="currentColor" strokeWidth="2" fill="none" />
  );
}

export function JourneySceneStage({
  sceneId,
  sceneType,
  weatherEffect,
  paused = false,
}: JourneySceneStageProps) {
  // 矢量景先画地貌，栅格背景只等主图就绪，避免小图先到时闪出空白。
  const hasBackdrop = ['rain', 'volcano', 'hardship', 'cave'].includes(sceneType);
  const [loading, setLoading] = useState(hasBackdrop);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const karst = sceneId === 'int_lijiang_river';
  const snowy = weatherEffect === 'snow';
  const renderSceneVisual = () => {
    if (sceneType === 'rain' || sceneType === 'volcano') {
      const src =
        sceneType === 'rain'
          ? '/assets/interludes/rain.jpg'
          : '/assets/interludes/volcano.jpg';
      const alt =
        sceneType === 'rain'
          ? '徐霞客松门早雨行旅水墨插画'
          : '徐霞客腾越热海观沸泉水墨插画';
      return (
        <img
          src={src}
          onLoad={() => setLoading(false)}
          alt={alt}
          className="w-full h-full object-cover"
        />
      );
    }

    // 梁隍闻虎
    if (sceneType === 'tiger') {
      return (
        <div className="relative w-full h-full bg-gradient-to-b from-[#2B3748] via-[#6B6156] to-[#DDD0B6] overflow-hidden">
          <svg
            viewBox="0 0 800 450"
            className="w-full h-full object-cover"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="tigerDusk" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#263345" />
                <stop offset="52%" stopColor="#6E5A49" />
                <stop offset="100%" stopColor="#E4D6BB" />
              </linearGradient>
              <radialGradient id="lanternGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.88" />
                <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="800" height="450" fill="url(#tigerDusk)" />
            {/* 远山剪影 */}
            <path d="M0,290 Q140,185 280,255 T560,235 T800,260 L800,450 L0,450 Z" fill="#3B4845" opacity="0.55" />
            <path d="M0,330 Q210,250 420,305 T800,295 L800,450 L0,450 Z" fill="#2A342F" opacity="0.8" />
            {/* 淡月 */}
            <circle cx="645" cy="92" r="34" fill="#FAF2DC" opacity="0.9" />
            {/* 竹影 */}
            {[490, 527, 578, 716, 763].map((bx, i) => (
              <g key={bx} transform={`translate(${bx} 370) rotate(${i * 3 - 5})`} opacity={0.78 - i * 0.08}>
                <path d="M0 0L12 -390" stroke="#1E2924" strokeWidth={5+i} />
                {[96, 182, 269, 346].map((y, j) => (
                  <g key={y} transform={`translate(${y/32} -${y}) scale(${(i+j)%2 ? 1 : -1} 1)`}>
                    <path d="M-6 0H6 M1 0Q42 -48 86 -35" stroke="#24332C" strokeWidth="2" fill="none" />
                    <path className="journey-fronds" d="M28 -24Q48 -20 54 16Q38 -2 28 -24M49 -34Q69 -65 102 -51Q67 -46 49 -34M58 -35Q95 -29 102 -8Q72 -23 58 -35" fill="#24332C" />
                  </g>
                ))}
              </g>
            ))}
            {/* 山驿木屋檐角 */}
            <path d="M0 54 Q177 139 287 101 L228 168 L0 183Z" fill="#29221f" />
            <path d="M0 121 Q189 132 286 102M0 145L236 142" stroke="#957255" strokeWidth="3" fill="none" />
            <rect x="0" y="170" width="185" height="260" fill="#5A422F" />
            <rect x="26" y="210" width="96" height="175" fill="#2D2016" stroke="#8F7655" strokeWidth="3" />
            {/* 灯笼光晕 */}
            <path d="M18 211H131M16 388H138" stroke="#251914" strokeWidth="12" />
            <circle cx="230" cy="222" r="105" fill="url(#lanternGlow)" className="xiake-torch-halo" />
            <line x1="230" y1="168" x2="230" y2="205" stroke="#221A13" strokeWidth="2" />
            <ellipse cx="230" cy="222" rx="14" ry="18" fill="#C9412A" stroke="#F5D08A" strokeWidth="2" />
            {/* 虎影在竹林后隐现 */}
            <g transform="translate(555, 250)">
              <path className="journey-tail" d="M125 72 Q160 91 169 37 T194 17" stroke="#bd733e" strokeWidth="9" strokeLinecap="round" fill="none" />
              <ellipse cx="78" cy="78" rx="64" ry="38" fill="#C77B38" opacity="0.9" />
              <circle cx="44" cy="48" r="32" fill="#D58A42" />
              <circle cx="24" cy="25" r="10" fill="#D58A42" />
              <circle cx="64" cy="25" r="10" fill="#D58A42" />
              <ellipse cx="44" cy="56" rx="18" ry="13" fill="#F5E4C3" />
              <path d="M39 51H49L44 56Z" fill="#30261c" />
              {/* 虎纹 */}
              <path d="M36,24 L44,34 L52,24" stroke="#2D1D10" strokeWidth="3.5" fill="none" />
              <path d="M84,52 Q92,66 86,82 M104,56 Q112,70 105,84" stroke="#2D1D10" strokeWidth="4" fill="none" />
              {/* 闪烁虎眼 */}
              <g className="xiake-tiger-eyes">
                <ellipse cx="33" cy="44" rx="4.5" ry="3.8" fill="#FDE047" />
                <ellipse cx="55" cy="44" rx="4.5" ry="3.8" fill="#FDE047" />
                <circle cx="33" cy="44" r="2" fill="#1F160E" />
                <circle cx="55" cy="44" r="2" fill="#1F160E" />
              </g>
            </g>
            {/* 石板山路 */}
            <path d="M397 390Q570 345 735 329L800 310V450H397Z" fill="#1c2822" />
            <path d="M0 386 Q340 329 800 387 L800 450H0Z" fill="#95836f" />
            <path d="M0 414L292 397L260 450M292 397L507 389L565 450M507 389L800 410" stroke="#76614c" strokeWidth="3" fill="none" />
            <ellipse cx="300" cy="406" rx="67" ry="8" fill="#382b22" opacity=".48"/>
          </svg>
          <img
            src="/assets/xu_xiake_q.png"
            alt="徐霞客止宿梁隍山"
            className="absolute left-[21%] bottom-[7%] h-[58%] w-auto object-contain drop-shadow-[0_8px_8px_rgba(34,26,19,0.3)]"
          />
        </div>
      );
    }

    if (sceneType === 'snow') {
      return (
        <>
          <svg viewBox="0 0 800 450" aria-hidden="true">
            <defs>
              <linearGradient id="passSky" x2="0" y2="1">
                <stop stopColor={snowy ? '#9eaeb4' : '#c2c6b8'} />
                <stop offset=".72" stopColor="#f6ecdb" />
              </linearGradient>
              <linearGradient id="passRock" x2="0" y2="1">
                <stop stopColor={snowy ? '#506873' : '#685747'} />
                <stop offset=".85" stopColor={snowy ? '#c5d0d1' : '#baa78c'} />
              </linearGradient>
            </defs>
            <rect width="800" height="450" fill="url(#passSky)" />
            <circle cx="184" cy="99" r="47" fill="#fff6e1" opacity=".72" />
            <path d="M0 240L38 181L85 197L113 139L157 166L187 156L262 240L338 152L394 168L458 86L496 91L700 237L800 186V450H0Z" fill="#7c8f93" opacity=".41"/>
            <path d="M0 95L38 117L77 237L108 211L163 280L191 190L218 178L252 81L275 64L290 96L316 82L358 227L392 201L427 295L457 229L508 200L553 115L572 120L599 76L622 70L650 199L685 172L800 325V450H0Z" fill="url(#passRock)" />
            <path d="M275 64L247 181L230 193L182 312L244 209L261 198ZM315 87L293 169L300 217ZM610 84L592 212L558 277L585 209Z" fill="#f3eee4" opacity=".27" />
            <path className="journey-fog" d="M-100 290Q124 251 237 267T455 270Q760 237 922 266V355H-100Z" fill="#f6efe2" opacity=".44" />
            {snowy ? <>
              <path d="M190 192L218 178L252 81L275 64L290 96L316 82L344 181L316 131L307 163L274 96L242 162L235 153ZM520 181L553 115L572 120L599 76L622 70L647 187L615 100L584 141L556 129Z" fill="#fcf8ef" />
              <path d="M0 388 Q260 329 510 301L800 198V450H0Z" fill="#eeeae0"/>
              {Array.from({length: 10}, (_, i) => (
                <path key={i} transform={`translate(${24+i*74} ${411-i*17})`} d="M0 0L65 -3L90 17L15 21Z" fill="#c4c4bc" stroke="#fdfbf2" strokeWidth="4" />
              ))}
              <path d="M693 302Q635 249 691 167Q668 183 614 181M665 231Q719 229 756 191" stroke="#4e4a3d" strokeWidth="10" fill="none"/>
              <path d="M557 189Q582 165 606 173Q601 150 664 155Q684 115 724 134L776 164L698 159L684 171L616 186ZM709 203Q745 176 800 180V209Z" fill="#324e47" />
              <path d="M561 179Q584 160 603 164Q643 138 660 149Q699 99 749 143L692 134L665 160L629 156L611 170Z" fill="#faf9f0" />
            </> : <>
              <path d="M0 0H129L98 53L115 116L67 217L137 369L0 450ZM800 0H659L636 70L650 89L577 243L599 331L521 450H800Z" fill="#51463b" />
              <path d="M714 0L682 119L647 166L602 340L640 335L691 137L711 123L769 0Z" fill="#806e57" />
              <path d="M80 450L624 164L724 229L468 450Z" fill="#776452" />
              {Array.from({length: 9}, (_, i) => (
                <path key={i} transform={`translate(${146+i*60} ${411-i*30}) scale(${1-i*.077})`} d="M0 0L302 21L354 7L71 -20Z" fill="#bda484" stroke="#d0bda3" strokeWidth="2" />
              ))}
              <path d="M520 293L530 181M661 198L671 91M714 169L721 56" stroke="#49382a" strokeWidth="9" />
              <path d="M50 409Q361 366 527 194Q600 201 670 104L720 69L800 4" stroke="#322c29" strokeWidth="7" fill="none" />
              <path d="M50 409Q361 366 527 194Q600 201 670 104L720 69L800 4" stroke="#b79568" strokeWidth="2.8" strokeDasharray="9 6" fill="none" />
            </>}
          </svg>
          <img src="/assets/xu_xiake_q.png" alt={snowy ? '徐霞客循涧踏雪登黄山' : '华山云雾中的千尺幢铁索与石阶'}
            className="absolute left-[31%] bottom-[17%] h-[52%] w-auto object-contain drop-shadow-[0_4px_5px_rgba(34,26,19,0.22)]" />
        </>
      );
    }

    if (sceneType === 'boat') {
      return (
        <svg viewBox="0 0 800 450" role="img" aria-label={karst ? '漓江峰林与竹筏' : '九曲溪上，丹霞映水'}>
          <defs>
            <linearGradient id="boatSky" x2="0" y2="1">
              <stop stopColor={karst ? '#cadcd9' : '#ebd4b0'} />
              <stop offset=".62" stopColor="#fff4dd" />
            </linearGradient>
            <linearGradient id="jadeWater" x2="0" y2="1">
              <stop stopColor="#9abcb0" />
              <stop offset="1" stopColor="#35665f" />
            </linearGradient>
          </defs>
          <rect width="800" height="450" fill="url(#boatSky)" />
          <circle cx="565" cy="112" r="45" fill="#fbf1d3" />
          <path d="M0 231Q61 62 121 219Q190 106 228 187Q258 67 311 200Q368 126 405 219Q456 145 503 232Q604 132 630 185Q679 81 800 216V291H0Z" fill="#66877e" opacity=".36" />
          {karst ? <>
            <path d="M0 275L28 166Q63 95 98 180Q148 190 177 54Q220 -46 252 130L278 201Q343 24 372 193L407 276ZM514 276Q538 107 574 175L621 202Q674 -62 715 81L753 167L800 134V276Z" fill="#477566" />
            <path d="M1 256L62 145L90 204L79 191L33 264ZM170 130L198 48L173 189L147 227ZM291 196L326 131L306 230ZM665 112L696 50L668 188L611 248Z" fill="#789887" />
          </> : <>
            <path d="M0 276V90L93 94L113 82Q191 78 197 179L228 213L242 155L268 140L273 79Q311 26 338 78L339 113L402 277ZM554 280L589 178L637 166Q668 65 800 83V280Z" fill="#a26245" />
            <path d="M0 112L94 125L110 187L97 249L46 271ZM276 100L308 68L300 164L253 218ZM650 180L684 113L703 256L610 273Z" fill="#734632" opacity=".73"/>
            <path d="M0 86Q36 55 107 80Q167 49 181 119L133 98L98 113L0 102ZM273 84 Q303 17 338 78L313 66ZM652 135Q670 57 800 69V104L715 94Z" fill="#46695b" />
          </>}
          <path d="M0 277V221Q56 195 118 239Q166 179 204 230Q285 209 390 279ZM517 276Q601 236 633 253Q684 199 756 210L800 177V277Z" fill="#355a4a" />
          <rect y="275" width="800" height="175" fill="url(#jadeWater)" />
          <path d="M0 275H358L267 304L275 316L106 324L170 340L0 364ZM540 275H800V370L643 328L736 324L613 308L666 300Z" fill={karst ? '#345046' : '#734632'} opacity=".28"/>
          <path className="journey-shimmer" d="M0 305h88m27 0h61m85 0h72m117 0h117m32 0h12m27 0h84M0 358h163m26 0h45m352 0h65m16 0h123M32 409h76m26 0h192m58 0h63m76 0h139m35 0h101" stroke="#d5e8da" strokeWidth="2" />
          <g color="#e7f5e9">
            <Ripple x={558} y={366} delay={1.8} />
            <Ripple x={252} y={348} delay={0} />
          </g>
          <g className="journey-raft">
            <ellipse cx="395" cy="348" rx="174" ry="8" fill="#123531" opacity=".42" />
            <rect x="235" y="328" width="320" height="20" rx="10" fill="#bd955a" stroke="#5a3f1c" strokeWidth="2.5" />
            <path d="M239 337H551M269 328V347M318 328V347M467 328V347M518 328V347" stroke="#7a5727" strokeWidth="3" />
            <path d="M470 193L556 371" stroke="#795530" strokeWidth="5" />
            <image href="/assets/xu_xiake_q.png" x="269" y="123" width="219" height="219" />
          </g>
        </svg>
      );
    }

    // 湘江夜警
    if (sceneType === 'bandit') {
      return (
        <div className="relative w-full h-full bg-[#172233] overflow-hidden">
          <svg
            viewBox="0 0 800 450"
            className="w-full h-full object-cover"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="湘江月下，芦苇掩映着灯火摇曳的泊舟"
          >
            <defs>
              <radialGradient id="banditFire" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FF6B3D" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#FF6B3D" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="800" height="450" fill="#172233" />
            {/* 湘浦月明 */}
            <circle cx="150" cy="84" r="32" fill="#F8E9C8" opacity="0.92" />
            <path d="M0,260 L800,260 L800,450 L0,450 Z" fill="#1E3047" />
            <path d="M0 252 Q180 145 310 225 T620 198 L800 155 V260 H0Z" fill="#27374a" />
            <path d="M475 248 Q565 264 660 248 L640 271 Q560 281 495 271Z" fill="#191813" />
            <path d="M550 252 V211 H574" stroke="#161610" strokeWidth="4" fill="none" />
            <circle cx="570" cy="226" r="56" fill="url(#banditFire)" className="xiake-lamp" />
            <rect x="565" y="214" width="10" height="20" rx="4" fill="#f8d597" />
            <path className="xiake-lamp" d="M542 287h55m-42 9h32m-52 13h68m-49 11h23" stroke="#c38e60" strokeWidth="2" />
            <path className="journey-shimmer" d="M113 272h74m-55 8h39m-78 8h126m-104 6h70m-46 12h23m-63 7h106m-70 10h20m-47 11h69m-53 19h84" stroke="#d6d7cb" strokeWidth="2.8" />
            <path d="M0 354Q135 321 274 380T491 450H0ZM610 450L800 345V450Z" fill="#101e29" />
            {[40, 75, 115, 165, 290, 345, 710, 750].map((rx, i) => (
              <g key={rx} transform={`translate(${rx} 451) scale(${(i%3)*.14+.74})`} >
                <g className="journey-fronds" style={{ animationDelay: `-${i*.71}s` }}>
                  <path d="M0 0Q18 -90 -21 -165" stroke="#34433e" strokeWidth="4" fill="none" />
                  <path d="M-25 -150Q-50 -225 -21 -182L-8 -146Z" fill="#a39977" />
                  <path d="M5 -33Q-28 -112 -64 -99Q-22 -82 5 -33M2 -88Q20 -127 59 -132Q20 -109 2 -88" fill="#34433e" />
                </g>
              </g>
            ))}
          </svg>
        </div>
      );
    }

    if (sceneType === 'cave') {
      return (
        <div className="journey-cave"
          onPointerMove={(event) => {
            if (paused) return;
            const box = event.currentTarget.getBoundingClientRect();
            event.currentTarget.style.setProperty('--torch-x', `${100 * (event.clientX - box.left)/box.width}%`);
            event.currentTarget.style.setProperty('--torch-y', `${100 * (event.clientY - box.top)/box.height}%`);
          }}
          onPointerLeave={(event) => {
            event.currentTarget.style.removeProperty('--torch-x');
            event.currentTarget.style.removeProperty('--torch-y');
          }}>
          <img src="/assets/karst_cross_section.png" alt="岩溶剖面与地下伏流" className="size-full object-cover"
            onLoad={() => setLoading(false)} />
          <span className="journey-beam" />
          <img src="/assets/xu_xiake_q.png" alt="徐霞客秉炬探溶洞"
            className="absolute left-[30%] bottom-[20%] h-[31%] w-auto object-contain drop-shadow-md" />
        </div>
      );
    }

    return (
      <div className="relative w-full h-full bg-[#E5D7BE] overflow-hidden">
        <picture>
          <source type="image/webp" media="(max-width: 767px)" srcSet="/assets/prologue_panorama_mobile.webp" />
          <source type="image/webp" srcSet="/assets/prologue_panorama.webp" />
          <img
            src="/assets/prologue_panorama.png"
            onLoad={() => setLoading(false)}
            alt="西南横断山路万里孤征"
            className="w-full h-full object-cover sepia-[0.2] saturate-[0.9] brightness-[0.92]"
          />
        </picture>
      </div>
    );
  };

  return (
    <div className="journey-stage" data-paused={paused || loading}>
      <div className="journey-scene" key={attempt}
        onErrorCapture={() => { setLoading(false); setFailed(true); }}>
        {renderSceneVisual()}
        {(weatherEffect === 'rain' || snowy || weatherEffect === 'steam') && (
          <svg viewBox="0 0 800 450" aria-hidden="true" className="journey-weather">
            {WEATHER_PARTICLES.map((p) => snowy ? (
              <circle key={p.id} className="journey-flake" cx={p.x - 45} cy="-18" r={p.scale * 3.8}
                style={{ animationDelay: `${p.delay * 4.5}s`, animationDuration: `${p.duration * 5}s` }} />
            ) : (
              <path key={p.id} className="journey-drop" d={`M${p.x} -42l-6 32`} strokeWidth={p.scale * 1.8}
                style={{ animationDelay: `${p.delay}s`, animationDuration: `${p.duration}s` }} />
            ))}
            {weatherEffect === 'steam' && (
              <g color="#fffdf6">
                <Ripple x={287} y={327} delay={1.6} />
                <Ripple x={287} y={327} delay={0} />
                <Ripple x={395} y={354} delay={2.1} />
              </g>
            )}
          </svg>
        )}
        {weatherEffect === 'mist' && (
          <div aria-hidden="true" className="xiake-mist pointer-events-none absolute inset-y-0 -inset-x-1/4" />
        )}
        {weatherEffect === 'steam' && WEATHER_PARTICLES.slice(0, 7).map((p) => (
          <span key={p.id} aria-hidden="true" className="journey-steam"
            style={{ left: `${23 + p.id*1.9}%`, animationDelay: `${p.delay*3.3}s`, animationDuration: `${p.duration+3.4}s` }} />
        ))}
      </div>
      {loading && <p role="status" className="journey-wait">展画中…</p>}
      {failed && (
        <div role="alert" className="journey-failure">
          <p>画面载入失败</p>
          <button type="button" className="folio-button" onClick={() => {
            setFailed(false);
            setLoading(hasBackdrop);
            setAttempt(attempt+1);
          }}>重试</button>
        </div>
      )}
    </div>
  );
}
