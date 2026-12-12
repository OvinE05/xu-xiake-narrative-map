import type { JourneySceneType, JourneyWeatherEffect } from '../../types/xiake';

interface JourneySceneStageProps {
  sceneType: JourneySceneType;
  weatherEffect: JourneyWeatherEffect;
  paused?: boolean;
}

const WEATHER_PARTICLES = Array.from({ length: 14 }, (_, idx) => ({
  id: idx,
  left: ((idx * 17 + 5) % 92) + 4,
  delay: (idx % 7) * 0.24,
  duration: 0.78 + (idx % 4) * 0.14,
  scale: 0.8 + (idx % 3) * 0.2,
}));

export function JourneySceneStage({
  sceneType,
  weatherEffect,
  paused = false,
}: JourneySceneStageProps) {
  const renderSceneVisual = () => {
    // 1 & 2: Generated Q-version Chinese Ink-Wash Picture-Book Artworks
    if (sceneType === 'rain' || sceneType === 'volcano') {
      const src =
        sceneType === 'rain'
          ? '/assets/interludes/rain.jpg'
          : '/assets/interludes/volcano.jpg';
      const alt =
        sceneType === 'rain'
          ? 'Q版徐霞客松门早雨行旅水墨插画'
          : 'Q版徐霞客腾越热海观沸泉水墨插画';
      return (
        <img
          src={src}
          alt={alt}
          className="w-full h-full object-cover xiake-kenburns select-none pointer-events-none"
        />
      );
    }

    // 3: 梁隍闻虎 · 黄昏竹林山驿闻虎图 (Custom Ink-Wash SVG Stage + Q-Sprite)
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
            {[540, 585, 625, 705, 748].map((bx, i) => (
              <g key={bx} opacity={0.78 - i * 0.08}>
                <line x1={bx} y1="60" x2={bx - 12} y2="410" stroke="#1E2924" strokeWidth="5" />
                <path d={`M${bx - 4},140 Q${bx - 34},130 ${bx - 48},148 Q${bx - 24},150 ${bx - 4},140`} fill="#24332C" />
                <path d={`M${bx - 6},210 Q${bx + 26},198 ${bx + 42},216 Q${bx + 18},218 ${bx - 6},210`} fill="#24332C" />
              </g>
            ))}
            {/* 山驿木屋檐角 */}
            <polygon points="0,120 265,120 215,172 0,172" fill="#3C2B1E" />
            <rect x="0" y="170" width="185" height="260" fill="#5A422F" />
            <rect x="26" y="210" width="96" height="175" fill="#2D2016" stroke="#8F7655" strokeWidth="3" />
            {/* 灯笼光晕 */}
            <circle cx="240" cy="240" r="105" fill="url(#lanternGlow)" className="xiake-torch-halo" />
            <line x1="230" y1="168" x2="230" y2="205" stroke="#221A13" strokeWidth="2" />
            <ellipse cx="230" cy="222" rx="14" ry="18" fill="#C9412A" stroke="#F5D08A" strokeWidth="2" />
            {/* 雾中隐约山君轮廓（可爱又威风） */}
            <g transform="translate(555, 250)">
              <ellipse cx="78" cy="78" rx="64" ry="38" fill="#C77B38" opacity="0.9" />
              <circle cx="44" cy="48" r="32" fill="#D58A42" />
              <circle cx="24" cy="25" r="10" fill="#D58A42" />
              <circle cx="64" cy="25" r="10" fill="#D58A42" />
              <ellipse cx="44" cy="56" rx="18" ry="13" fill="#F5E4C3" />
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
            <path d="M0,368 Q340,350 800,382 L800,450 L0,450 Z" fill="#C7B698" />
          </svg>
          <img
            src="/assets/xu_xiake_q.png"
            alt="Q版徐霞客止宿梁隍山"
            className="absolute left-[22%] bottom-[8%] h-[54%] w-auto object-contain xiake-q-bob-gentle drop-shadow-[0_10px_14px_rgba(34,26,19,0.45)]"
          />
        </div>
      );
    }

    // 4: 蹑雪登峰 · 积雪没趾登黄山五台
    if (sceneType === 'snow') {
      return (
        <div className="relative w-full h-full bg-[#E5E8EA] overflow-hidden">
          <svg
            viewBox="0 0 800 450"
            className="w-full h-full object-cover"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="snowSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#B8C7D1" />
                <stop offset="65%" stopColor="#E6E5DC" />
                <stop offset="100%" stopColor="#F5EFE2" />
              </linearGradient>
            </defs>
            <rect width="800" height="450" fill="url(#snowSky)" />
            {/* 远景雪峰群 */}
            <polygon points="80,340 220,115 360,340" fill="#7C8E98" />
            <polygon points="220,115 268,195 232,188 205,210 178,192" fill="#FBF9F2" />
            <polygon points="300,345 485,82 670,345" fill="#5D707B" />
            <polygon points="485,82 548,175 508,166 472,190 434,166" fill="#FBF9F2" />
            <polygon points="560,350 725,135 840,350" fill="#82939C" />
            {/* 云海 */}
            <ellipse cx="220" cy="315" rx="220" ry="38" fill="#FAF6EC" opacity="0.72" />
            <ellipse cx="590" cy="300" rx="230" ry="44" fill="#FAF6EC" opacity="0.75" />
            {/* 积雪石阶斜坡 */}
            <path d="M0,410 Q280,340 520,275 T800,190 L800,450 L0,450 Z" fill="#EFEAE0" stroke="#9EA7A9" strokeWidth="2" />
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <rect
                key={i}
                x={120 + i * 76}
                y={372 - i * 21}
                width="68"
                height="16"
                rx="3"
                fill="#D6D2C7"
                stroke="#9C9588"
                strokeWidth="1.2"
              />
            ))}
            {/* 迎客雪松 */}
            <path d="M640,330 Q625,250 675,180 Q695,215 735,195" stroke="#4D3D2E" strokeWidth="10" fill="none" strokeLinecap="round" />
            <ellipse cx="645" cy="182" rx="68" ry="22" fill="#2F4F43" />
            <ellipse cx="645" cy="175" rx="56" ry="12" fill="#FAF8F2" />
          </svg>
          <img
            src="/assets/xu_xiake_q.png"
            alt="Q版徐霞客踏雪登峰"
            className="absolute left-[38%] bottom-[16%] h-[52%] w-auto object-contain xiake-q-hop drop-shadow-[0_8px_12px_rgba(34,26,19,0.28)]"
          />
        </div>
      );
    }

    // 5: 竹筏逆舟 · 武夷九曲 / 丽江漓江
    if (sceneType === 'boat') {
      return (
        <div className="relative w-full h-full bg-[#DCE6E3] overflow-hidden">
          <svg
            viewBox="0 0 800 450"
            className="w-full h-full object-cover"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="boatSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EFE6D2" />
                <stop offset="100%" stopColor="#D5E2DF" />
              </linearGradient>
              <linearGradient id="jadeWater" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#65938A" />
                <stop offset="100%" stopColor="#35665F" />
              </linearGradient>
            </defs>
            <rect width="800" height="450" fill="url(#boatSky)" />
            {/* 丹霞/喀斯特石峰 */}
            <path d="M25,280 Q50,90 120,105 Q175,120 190,280 Z" fill="#9E6E52" opacity="0.82" />
            <path d="M180,280 Q235,60 315,75 Q375,90 400,280 Z" fill="#815A45" opacity="0.72" />
            <path d="M475,280 Q535,105 605,112 Q665,122 695,280 Z" fill="#5A766D" opacity="0.75" />
            <path d="M645,280 Q710,80 770,95 L800,280 Z" fill="#7D5A44" opacity="0.85" />
            {/* 碧绿江水 */}
            <rect x="0" y="275" width="800" height="175" fill="url(#jadeWater)" />
            <g className="xiake-wave-slide" opacity="0.5">
              {[0, 120, 240, 360, 480, 600, 720].map((wx) => (
                <path
                  key={wx}
                  d={`M${wx},320 Q${wx + 35},312 ${wx + 70},320 T${wx + 140},320`}
                  stroke="#D9EDE7"
                  strokeWidth="2.5"
                  fill="none"
                />
              ))}
              {[40, 180, 320, 460, 600, 740].map((wx) => (
                <path
                  key={`b-${wx}`}
                  d={`M${wx},378 Q${wx + 40},370 ${wx + 80},378`}
                  stroke="#C4E1D9"
                  strokeWidth="2"
                  fill="none"
                />
              ))}
            </g>
            {/* 摇曳竹筏 */}
            <g className="xiake-boat-bob">
              <rect x="235" y="328" width="320" height="20" rx="10" fill="#B58B4C" stroke="#5A3F1C" strokeWidth="2.5" />
              <line x1="255" y1="335" x2="535" y2="335" stroke="#7A5727" strokeWidth="2" />
              {/* 竹篙 */}
              <line x1="485" y1="230" x2="565" y2="395" stroke="#8C6730" strokeWidth="4" />
            </g>
          </svg>
          <img
            src="/assets/xu_xiake_q.png"
            alt="Q版徐霞客乘竹筏逆舟记胜"
            className="absolute left-[36%] bottom-[22%] h-[49%] w-auto object-contain xiake-boat-bob drop-shadow-[0_6px_10px_rgba(34,26,19,0.3)]"
          />
        </div>
      );
    }

    // 6: 湘江夜警 · 火把江盗与芦苇护匣
    if (sceneType === 'bandit') {
      return (
        <div className="relative w-full h-full bg-[#172233] overflow-hidden">
          <svg
            viewBox="0 0 800 450"
            className="w-full h-full object-cover"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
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
            {/* 远岸木舟与火光 */}
            <path d="M475,268 Q565,295 660,266 L640,248 L495,248 Z" fill="#2A1D15" />
            <circle cx="560" cy="222" r="56" fill="url(#banditFire)" className="xiake-torch-halo" />
            <circle cx="608" cy="228" r="42" fill="url(#banditFire)" className="xiake-torch-halo" />
            {/* 近景芦苇保护带 */}
            {[40, 75, 115, 165, 290, 345, 710, 750].map((rx) => (
              <path
                key={rx}
                d={`M${rx},450 Q${rx + 18},360 ${rx - 10},285`}
                stroke="#3A5147"
                strokeWidth="4.5"
                fill="none"
                strokeLinecap="round"
              />
            ))}
            <ellipse cx="220" cy="395" rx="185" ry="42" fill="#2B3D34" />
          </svg>
          <img
            src="/assets/xu_xiake_q.png"
            alt="Q版徐霞客湘江护匣跃岸"
            className="absolute left-[18%] bottom-[12%] h-[53%] w-auto object-contain xiake-q-hop drop-shadow-[0_8px_14px_rgba(0,0,0,0.6)]"
          />
        </div>
      );
    }

    // 7: 秉炬探幽 · 桂林七星岩 / 颜洞
    if (sceneType === 'cave') {
      return (
        <div className="relative w-full h-full bg-[#24201C] overflow-hidden">
          <img
            src="/assets/karst_cross_section.png"
            alt="喀斯特溶洞探幽图景"
            className="w-full h-full object-cover opacity-80 sepia-[0.22] xiake-kenburns select-none pointer-events-none"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 46% 58%, rgba(251,191,36,0.38) 0%, rgba(40,30,22,0.58) 58%, rgba(22,16,12,0.85) 100%)',
            }}
          />
          <div
            className="xiake-torch-halo absolute left-[38%] bottom-[38%] w-36 h-36 rounded-full pointer-events-none"
            style={{
              background: 'radial-gradient(circle, rgba(251,191,36,0.75) 0%, rgba(234,88,12,0) 70%)',
            }}
          />
          <img
            src="/assets/xu_xiake_q.png"
            alt="Q版徐霞客秉炬探溶洞"
            className="absolute left-[36%] bottom-[8%] h-[55%] w-auto object-contain xiake-q-bob-gentle drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)]"
          />
        </div>
      );
    }

    // 8: 万里孤征 · 负骨与绝粮山道 (hardship default)
    return (
      <div className="relative w-full h-full bg-[#E5D7BE] overflow-hidden">
        <img
          src="/assets/prologue_panorama.png"
          alt="西南横断山路万里孤征"
          className="w-full h-full object-cover sepia-[0.3] saturate-[0.9] brightness-[0.92] xiake-kenburns select-none pointer-events-none"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(243,234,215,0.22) 0%, rgba(166,119,37,0.18) 55%, rgba(61,44,28,0.58) 100%)',
          }}
        />
        <img
          src="/assets/xu_xiake_q.png"
          alt="Q版徐霞客万里负骨孤征"
          className="absolute left-[26%] bottom-[10%] h-[54%] w-auto object-contain xiake-q-hop drop-shadow-[0_10px_14px_rgba(34,26,19,0.45)]"
        />
      </div>
    );
  };

  return (
    <div
      className={`relative w-full aspect-[16/9] max-h-[290px] sm:max-h-[330px] overflow-hidden rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] ${
        paused ? 'xiake-interlude-paused' : ''
      }`}
    >
      {renderSceneVisual()}

      {/* 轻量纯 CSS 合成器天气/氛围粒子层 */}
      {(weatherEffect === 'rain' || sceneType === 'rain') && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {WEATHER_PARTICLES.map((p) => (
            <span
              key={p.id}
              className="xiake-rain-streak absolute -top-6 w-[1.5px] h-8 bg-[#F8F4EA]/75 rounded-full"
              style={{
                left: `${p.left}%`,
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.duration}s`,
              }}
            />
          ))}
        </div>
      )}

      {(weatherEffect === 'snow' || sceneType === 'snow') && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {WEATHER_PARTICLES.map((p) => (
            <span
              key={p.id}
              className="xiake-snow-flake absolute -top-4 w-2 h-2 rounded-full bg-[#FFFDF8]/90 shadow-xs"
              style={{
                left: `${p.left}%`,
                animationDelay: `${p.delay * 1.4}s`,
                animationDuration: `${p.duration + 1.7}s`,
                transform: `scale(${p.scale})`,
              }}
            />
          ))}
        </div>
      )}

      {weatherEffect === 'steam' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-44 overflow-hidden">
          {WEATHER_PARTICLES.slice(0, 7).map((p) => (
            <span
              key={p.id}
              className="xiake-steam-puff absolute bottom-2 w-16 h-16 rounded-full bg-[#FAF6ED]/35"
              style={{
                left: `${12 + p.id * 9}%`,
                animationDelay: `${p.delay * 1.3}s`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
