'use strict';
/* Inline SVG art for STARFORGE RELIQUARY — every figure and card illustration
   is drawn here as code: no image files, no emoji, no network. */
function starfield(n, seed) {
  let s = seed * 7919 + 13, out = '';
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const x = (rnd() * 1280).toFixed(0), y = (rnd() * 800).toFixed(0);
    const r = (0.8 + rnd() * 1.9).toFixed(1), o = (0.25 + rnd() * 0.75).toFixed(2);
    out += `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffeec4" opacity="${o}"/>`;
    if (rnd() > 0.93) out += `<path d="M${x - 7} ${y} H${+x + 7} M${x} ${y - 7} V${+y + 7}" stroke="#ffe9b0" stroke-width="1" opacity="${o}"/>`;
  }
  return `<svg class="stars" width="1280" height="800" viewBox="0 0 1280 800">${out}</svg>`;
}
/* ---- card illustrations: one emblem per art key, on a deep-indigo sky ---- */
const CARD_ART = {
  hammer:['#ffc95e','M30 78 L74 34 M52 18 h34 v20 h-34 z M66 38 l14 14'],
  shield:['#6fc3ff','M64 14 L104 30 V62 C104 92 86 106 64 116 C42 106 24 92 24 62 V30 Z M64 34 v52 M42 52 h44'],
  ember:['#ff8a5c','M64 108 C40 88 38 58 56 34 C58 52 68 58 74 48 C92 66 90 94 64 108 Z'],
  meteor:['#ffb35c','M96 20 a20 20 0 1 1 -0.1 0 M82 34 L26 90 M96 48 L48 96 M70 22 L30 62'],
  comet:['#9fe8ff','M92 26 a16 16 0 1 1 -0.1 0 M80 38 L28 92 M96 52 L54 94 M66 24 L26 64'],
  lance:['#ffe9b0','M26 104 L92 38 M92 16 l8 30 -30 -8 Z M40 90 l-12 12'],
  whip:['#ff7a59','M24 24 C70 10 108 44 84 72 C66 92 40 84 48 66 C54 52 74 56 74 68'],
  brand:['#ff9a3c','M64 12 C50 40 84 52 78 82 C74 102 54 110 44 96 C34 82 46 66 44 50 C58 62 60 44 64 12 Z'],
  anvil:['#c9d4ff','M20 44 h88 l-26 18 h-18 v22 h22 v16 H42 V84 h22 V62 H42 Z'],
  burst:['#ffd35e','M64 64 L64 14 M64 64 L104 30 M64 64 L112 76 M64 64 L84 110 M64 64 L40 108 M64 64 L16 74 M64 64 L26 28'],
  coin:['#ffd35e','M64 64 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0 M64 38 v52 M48 50 c6-8 26-8 32 0 c6 8-4 12-16 14 c-12 2-22 6-16 14 c6 8 26 8 32 0'],
  orbit:['#6fc3ff','M64 64 m-14 0 a14 14 0 1 1 28 0 a14 14 0 1 1 -28 0 M14 84 C40 40 88 40 114 84 M14 44 C40 88 88 88 114 44'],
  eye:['#b79cff','M14 64 C36 30 92 30 114 64 C92 98 36 98 14 64 Z M64 64 m-16 0 a16 16 0 1 1 32 0 a16 16 0 1 1 -32 0'],
  brace:['#9fe8ff','M34 110 V44 M94 110 V44 M34 44 L64 18 L94 44 M34 78 h60'],
  bellows:['#ffb35c','M30 30 h44 l24 34 -24 34 H30 l18-34 Z M98 64 h18 M30 64 H14'],
  wave:['#6fc3ff','M12 48 C32 28 48 68 68 48 C88 28 100 60 116 46 M12 82 C32 62 48 102 68 82 C88 62 100 94 116 80'],
  core:['#ff7a59','M64 64 m-20 0 a20 20 0 1 1 40 0 a20 20 0 1 1 -40 0 M64 12 v18 M64 98 v18 M12 64 h18 M98 64 h18 M28 28 l12 12 M100 28 L88 40'],
  mend:['#7dffb0','M64 26 v76 M26 64 h76'],
  quench:['#9fe8ff','M44 14 l20 44 M84 14 L64 58 M24 84 C44 68 60 100 80 84 C94 73 104 84 112 78 M24 104 C44 88 60 118 80 104'],
  nova:['#ffd35e','M64 8 L76 48 L118 40 L86 66 L108 104 L64 84 L20 104 L42 66 L10 40 L52 48 Z'],
  shards:['#c9d4ff','M34 108 L48 30 L60 108 Z M66 108 L84 18 L94 108 Z M16 108 L24 56 L36 108 Z'],
  verdict:['#ffe9b0','M64 14 v58 M34 30 h60 M34 30 l-14 30 a16 10 0 0 0 28 0 Z M94 30 L80 60 a16 10 0 0 0 28 0 Z M44 104 h40 M64 72 v32'],
  bulwark:['#6fc3ff','M24 108 V40 l16-14 14 14 10-20 10 20 14-14 16 14 v68 Z M52 108 V76 a12 12 0 0 1 24 0 v32'],
  orrery:['#ffc95e','M64 64 m-8 0 a8 8 0 1 1 16 0 a8 8 0 1 1 -16 0 M64 64 m-30 0 a30 13 0 1 1 60 0 a30 13 0 1 1 -60 0 M64 64 m-48 0 a48 22 0 1 1 96 0 a48 22 0 1 1 -96 0 M112 52 a7 7 0 1 1 -0.1 0'],
  heart:['#ff7a59','M64 106 C24 78 22 40 46 30 C58 25 64 36 64 44 C64 36 70 25 82 30 C106 40 104 78 64 106 Z'],
  plate:['#c9d4ff','M30 24 h68 l8 34 -16 50 H38 L22 58 Z M30 58 h68 M64 24 v84'],
  step:['#9fe8ff','M20 96 C44 96 44 60 70 58 C92 56 92 30 112 26 M86 18 l26 8 -12 24'],
  draft:['#ff9a3c','M18 44 h64 a14 14 0 1 0 -14-14 M18 72 h84 a14 14 0 1 1 -14 14 M18 98 h44'],
  wall:['#ffd98a','M14 108 V34 h22 v-14 h20 v14 h16 V20 h20 v14 h22 v74 Z M14 66 h100 M46 34 v32 M82 34 v32'],
  recycle:['#7dffb0','M40 30 a36 36 0 0 1 56 14 M96 20 v26 H70 M88 98 a36 36 0 0 1 -56-14 M32 108 V82 h26'],
  pyre:['#ff8a5c','M24 104 L104 74 M24 74 L104 104 M64 70 C48 50 58 30 64 14 C72 34 86 44 78 64 C72 78 56 80 64 70 Z'],
  godhammer:['#ffd35e','M34 110 L82 46 M44 14 h56 v36 H44 Z M72 50 l18 18 M20 26 l10 10 M108 10 l-8 12'],
  eclipse:['#b79cff','M84 64 m-34 0 a34 34 0 1 1 68 0 a34 34 0 1 1 -68 0 M46 64 m-30 0 a30 30 0 1 1 60 0 a30 30 0 1 1 -60 0'],
  singularity:['#e6defc','M64 64 m-10 0 a10 10 0 1 1 20 0 a10 10 0 1 1 -20 0 M64 64 C90 40 116 66 100 92 C86 114 40 112 30 86 C20 58 52 30 78 40'],
  phoenix:['#ffb35c','M64 108 C44 84 30 92 18 78 C36 74 38 56 32 40 C48 52 56 44 58 26 C68 42 88 44 96 28 C96 50 108 58 114 56 C100 72 92 88 64 108 Z'],
  clock:['#9fe8ff','M64 64 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0 M64 64 V36 M64 64 L86 76 M64 12 v10 M64 106 v10 M12 64 h10 M106 64 h10'],
  starfall:['#ffe9b0','M34 20 l4 14 14 2 -12 8 4 14 -10-9 -10 9 4-14 -12-8 14-2 Z M84 52 l3 11 11 1 -9 7 3 11 -8-7 -8 7 3-11 -9-7 11-1 Z M30 84 L14 110 M84 84 L70 108'],
  immortal:['#ffd98a','M64 12 L104 28 V60 C104 92 86 108 64 118 C42 108 24 92 24 60 V28 Z M64 30 l6 18 18 2 -14 12 4 18 -14-10 -14 10 4-18 -14-12 18-2 Z'],
  judgement:['#fff3d6','M64 10 L74 44 L110 34 L84 58 L104 92 L64 74 L24 92 L44 58 L18 34 L54 44 Z M64 74 v34'],
  slag:['#9a9aa8','M26 96 C20 66 44 44 64 52 C78 34 104 48 100 72 C112 88 96 104 76 100 L40 104 C28 104 28 100 26 96 Z'],
  doubt:['#8f7fd0','M48 44 a16 16 0 1 1 24 14 C64 64 64 72 64 80 M64 100 v4'],
};
function cardArt(key, h) {
  const [color, d] = CARD_ART[key] || CARD_ART.nova;
  return `<svg width="100%" height="${h || 84}" viewBox="0 0 128 128" preserveAspectRatio="xMidYMid slice">
    <defs><radialGradient id="cg${key}" cx="50%" cy="38%"><stop offset="0%" stop-color="#3d2a7a"/>
    <stop offset="100%" stop-color="#120c30"/></radialGradient></defs>
    <rect width="128" height="128" fill="url(#cg${key})"/>
    <circle cx="18" cy="20" r="1.8" fill="#ffeec4"/><circle cx="108" cy="30" r="1.5" fill="#ffeec4"/>
    <circle cx="96" cy="106" r="1.8" fill="#ffeec4"/><circle cx="26" cy="100" r="1.4" fill="#ffeec4"/>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round"
      stroke-linejoin="round" style="filter:drop-shadow(0 0 7px ${color})"/></svg>`;
}
/* ---- figures: hero + foes as layered silhouettes with glowing cores ---- */
const FOE_LOOK = {
  imp:['#ff8a5c','#7a2a12','horns'], sentinel:['#d8a24a','#5e3f08','helm'],
  wisp:['#b79cff','#3d2a7a','orb'], golem:['#9a8a7a','#453a2c','bulk'],
  acolyte:['#6fc3ff','#173a6e','hood'], knight:['#c9d4ff','#2c3560','helm'],
  serpent:['#4ade80','#14532d','serpent'], widow:['#e6defc','#4a4460','spider'],
  oracle:['#ffd35e','#6e4a00','hood'], titan:['#ffb35c','#6e3a00','bulk'],
  reaper:['#9fe8ff','#0c3a4a','hood'], chimera:['#f0abfc','#5b2160','horns'],
  warden:['#ffd98a','#7a4a10','helm'], hydra:['#ff7a59','#6e1a08','hydra'],
  archon:['#ffc95e','#7a2a00','archon'],
};
function figureArt(kind, w) {
  const [main, dark, shape] = FOE_LOOK[kind] || FOE_LOOK.imp;
  const eye = `<circle cx="88" cy="86" r="6" fill="#fff3d6"/><circle cx="112" cy="86" r="6" fill="#fff3d6"/>`;
  let body = '';
  if (shape === 'horns') body = `
    <path d="M52 58 C30 30 34 8 52 2 C48 26 58 40 70 48 Z" fill="${dark}"/>
    <path d="M148 58 C170 30 166 8 148 2 C152 26 142 40 130 48 Z" fill="${dark}"/>
    <ellipse cx="100" cy="92" rx="52" ry="48" fill="${main}"/>
    <path d="M58 128 C50 168 66 196 100 200 C134 196 150 168 142 128 C126 142 74 142 58 128 Z" fill="${dark}"/>
    ${eye}<path d="M82 114 L92 128 L100 114 L108 128 L118 114" stroke="#fff3d6" stroke-width="5" fill="none"/>`;
  else if (shape === 'helm') body = `
    <path d="M100 6 L116 44 H84 Z" fill="${main}"/>
    <path d="M52 118 V66 C52 38 74 24 100 24 C126 24 148 38 148 66 V118 L124 104 H76 Z" fill="${main}"/>
    <rect x="66" y="74" width="68" height="13" rx="6" fill="#120c30"/>
    <circle cx="86" cy="80" r="5" fill="#ffd35e"/><circle cx="114" cy="80" r="5" fill="#ffd35e"/>
    <path d="M40 200 L58 128 H142 L160 200 Z" fill="${dark}"/>
    <path d="M100 128 v72 M58 164 h84" stroke="${main}" stroke-width="7"/>`;
  else if (shape === 'orb') body = `
    <circle cx="100" cy="92" r="58" fill="${main}" opacity="0.92"/>
    <circle cx="100" cy="92" r="58" fill="none" stroke="#e6defc" stroke-width="4" stroke-dasharray="10 8"/>
    <ellipse cx="100" cy="92" rx="84" ry="24" fill="none" stroke="${main}" stroke-width="6" opacity="0.7"/>
    <circle cx="100" cy="92" r="22" fill="#120c30"/><circle cx="100" cy="92" r="10" fill="#fff3d6"/>
    <path d="M64 168 C80 190 120 190 136 168 L128 200 H72 Z" fill="${dark}" opacity="0.85"/>`;
  else if (shape === 'bulk') body = `
    <path d="M34 200 L44 104 L70 60 H130 L156 104 L166 200 Z" fill="${dark}"/>
    <path d="M58 104 L76 70 H124 L142 104 L136 168 H64 Z" fill="${main}"/>
    <rect x="74" y="86" width="52" height="12" rx="6" fill="#120c30"/>
    <circle cx="90" cy="92" r="5" fill="#ff8a5c"/><circle cx="110" cy="92" r="5" fill="#ff8a5c"/>
    <circle cx="100" cy="140" r="17" fill="#ffd35e"/><circle cx="100" cy="140" r="8" fill="#fff8e2"/>
    <path d="M44 104 L14 150 L34 200 M156 104 L186 150 L166 200" stroke="${dark}" stroke-width="24" fill="none" stroke-linecap="round"/>`;
  else if (shape === 'hood') body = `
    <path d="M100 8 C58 8 40 52 46 96 L34 200 H166 L154 96 C160 52 142 8 100 8 Z" fill="${dark}"/>
    <ellipse cx="100" cy="80" rx="38" ry="44" fill="#120c30"/>
    <circle cx="86" cy="76" r="6" fill="${main}"/><circle cx="114" cy="76" r="6" fill="${main}"/>
    <path d="M84 104 C94 112 106 112 116 104" stroke="${main}" stroke-width="5" fill="none"/>
    <path d="M62 200 L78 132 H122 L138 200" fill="${main}" opacity="0.55"/>
    <circle cx="100" cy="152" r="13" fill="none" stroke="#ffd35e" stroke-width="5"/>`;
  else if (shape === 'serpent') body = `
    <path d="M30 196 C30 140 170 150 164 104 C159 66 96 78 92 44" fill="none" stroke="${dark}" stroke-width="42" stroke-linecap="round"/>
    <path d="M30 196 C30 140 170 150 164 104 C159 66 96 78 92 44" fill="none" stroke="${main}" stroke-width="26" stroke-linecap="round" stroke-dasharray="4 26"/>
    <ellipse cx="94" cy="40" rx="34" ry="26" fill="${main}"/>
    <circle cx="84" cy="34" r="6" fill="#120c30"/><circle cx="108" cy="34" r="6" fill="#120c30"/>
    <path d="M94 58 v18 M84 76 h20" stroke="#ff7a59" stroke-width="5"/>`;
  else if (shape === 'spider') body = `
    <path d="M56 110 L8 70 M56 132 L6 132 M60 152 L22 196 M144 110 L192 70 M144 132 L194 132 M140 152 L178 196" stroke="${dark}" stroke-width="13" fill="none" stroke-linecap="round"/>
    <ellipse cx="100" cy="140" rx="52" ry="56" fill="${dark}"/>
    <circle cx="100" cy="82" r="34" fill="${main}"/>
    <circle cx="88" cy="78" r="6" fill="#c92a3a"/><circle cx="112" cy="78" r="6" fill="#c92a3a"/>
    <circle cx="78" cy="94" r="4" fill="#c92a3a"/><circle cx="122" cy="94" r="4" fill="#c92a3a"/>
    <path d="M100 104 L100 188 M66 140 h68" stroke="${main}" stroke-width="5" opacity="0.6"/>`;
  else if (shape === 'hydra') body = `
    <path d="M100 200 C96 150 60 130 44 92 M100 200 C100 140 100 110 100 70 M100 200 C104 150 140 130 156 92" stroke="${dark}" stroke-width="30" fill="none" stroke-linecap="round"/>
    <circle cx="42" cy="76" r="27" fill="${main}"/><circle cx="100" cy="52" r="31" fill="${main}"/><circle cx="158" cy="76" r="27" fill="${main}"/>
    <circle cx="34" cy="70" r="5" fill="#120c30"/><circle cx="52" cy="70" r="5" fill="#120c30"/>
    <circle cx="90" cy="46" r="6" fill="#120c30"/><circle cx="112" cy="46" r="6" fill="#120c30"/>
    <circle cx="148" cy="70" r="5" fill="#120c30"/><circle cx="166" cy="70" r="5" fill="#120c30"/>
    <ellipse cx="100" cy="196" rx="56" ry="18" fill="${dark}"/>`;
  else /* archon */ body = `
    <circle cx="100" cy="96" r="88" fill="none" stroke="#f0b450" stroke-width="5" stroke-dasharray="14 10" opacity="0.85"/>
    <circle cx="100" cy="96" r="70" fill="none" stroke="#b79cff" stroke-width="3" opacity="0.7"/>
    <path d="M100 2 L118 44 L162 30 L134 64 L176 78 L136 94 L160 132 L118 118 L100 162 L82 118 L40 132 L64 94 L24 78 L66 64 L38 30 L82 44 Z" fill="${dark}"/>
    <circle cx="100" cy="86" r="40" fill="${main}"/>
    <circle cx="86" cy="80" r="7" fill="#3d0a22"/><circle cx="114" cy="80" r="7" fill="#3d0a22"/>
    <path d="M80 106 C92 116 108 116 120 106" stroke="#3d0a22" stroke-width="6" fill="none"/>
    <path d="M58 200 L76 138 H124 L142 200 Z" fill="${dark}"/>
    <circle cx="100" cy="164" r="15" fill="#fff3d6"/>`;
  return `<svg width="${w}" height="${w}" viewBox="0 0 200 205" style="filter:drop-shadow(0 14px 18px rgba(0,0,0,.65))">${body}</svg>`;
}
function heroArt(w) {
  return `<svg width="${w}" height="${w}" viewBox="0 0 200 205" style="filter:drop-shadow(0 14px 18px rgba(0,0,0,.65))">
    <path d="M52 198 L66 96 C60 52 76 18 100 18 C124 18 140 52 134 96 L148 198 Z" fill="#2b1a6e"/>
    <path d="M100 196 L76 104 C72 66 82 38 100 38 C118 38 128 66 124 104 Z" fill="#3d2a7a"/>
    <circle cx="100" cy="66" r="24" fill="#f3d9b0"/>
    <path d="M74 58 C78 30 122 30 126 58 L118 44 C106 36 94 36 82 44 Z" fill="#8a4a12"/>
    <circle cx="92" cy="66" r="3.6" fill="#2c1c08"/><circle cx="108" cy="66" r="3.6" fill="#2c1c08"/>
    <path d="M92 80 C97 84 103 84 108 80" stroke="#8a4a12" stroke-width="3.4" fill="none"/>
    <path d="M64 96 L28 150 M136 96 L168 62" stroke="#f3d9b0" stroke-width="15" stroke-linecap="round"/>
    <path d="M168 62 L186 20" stroke="#d8a24a" stroke-width="8" stroke-linecap="round"/>
    <path d="M186 6 l5 13 13 2 -10 9 3 13 -11-7 -11 7 3-13 -10-9 13-2 Z" fill="#ffd35e"
      style="filter:drop-shadow(0 0 9px #ffc95e)"/>
    <circle cx="100" cy="122" r="15" fill="none" stroke="#ffc95e" stroke-width="5"/>
    <circle cx="100" cy="122" r="6" fill="#ffd35e"/>
    <path d="M70 168 h60" stroke="#f0b450" stroke-width="7" stroke-linecap="round"/></svg>`;
}
const NODE_ICON = {
  battle:'M14 44 L40 14 M40 44 L14 14 M36 10 l8 8 M10 36 l8 8',
  elite:'M27 6 l6 14 15 2 -11 10 3 15 -13-8 -13 8 3-15 -11-10 15-2 Z',
  rest:'M27 46 C12 34 12 16 24 10 C26 20 32 22 36 16 C46 26 42 42 27 46 Z',
  shop:'M12 20 h30 l-4 22 H16 Z M20 20 a7 7 0 0 1 14 0',
  event:'M20 16 a8 8 0 1 1 12 7 C28 26 27 30 27 34 M27 42 v2',
  treasure:'M10 22 h34 v24 H10 Z M10 30 h34 M22 22 v-6 h10 v6 M27 34 v6',
  boss:'M10 40 L14 16 L24 28 L27 10 L30 28 L40 16 L44 40 Z M12 46 h30',
  start:'M27 8 v34 M27 12 h18 l-6 7 6 7 H27',
};
function nodeIcon(kind, size) {
  const colors = {battle:'#ffb35c',elite:'#ff7a59',rest:'#7dffb0',shop:'#ffd35e',
    event:'#b79cff',treasure:'#ffe9b0',boss:'#ff5c7a',start:'#9fe8ff'};
  return `<svg width="${size}" height="${size}" viewBox="0 0 54 54"><path d="${NODE_ICON[kind]}"
    fill="none" stroke="${colors[kind]}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
