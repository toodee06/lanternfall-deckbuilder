// All art in LANTERNFALL is drawn here as inline SVG shapes: no image files,
// no network, and every enemy is a little hand-built silhouette with its own
// palette so intents and health stay readable at a glance.

const EYE = '<circle cx="0" cy="0" r="5" fill="#0b1620"/><circle cx="1.8" cy="-1.8" r="1.7" fill="#fff"/>';

function eyes(x1, x2, y) {
  return `<g transform="translate(${x1} ${y})">${EYE}</g><g transform="translate(${x2} ${y})">${EYE}</g>`;
}

const SPRITES = {
  eel: (c) => `
    <path d="M28 140 Q60 84 104 118 T176 78 L186 118 Q140 164 96 138 T34 168 Z" fill="${c}"/>
    <path d="M28 140 Q60 84 104 118 T176 78" fill="none" stroke="#dff6ff" stroke-width="5" stroke-linecap="round" opacity=".65"/>
    <path d="M70 104 q-14-26 8-38 q6 22 12 34 Z" fill="${c}" opacity=".75"/>
    <circle cx="160" cy="96" r="17" fill="${c}"/>
    ${eyes(154, 168, 92)}
    <path d="M150 110 q12 8 24 0" stroke="#0b1620" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M52 138 q10 6 20 2 M84 146 q10 6 20 2" stroke="#0b1620" stroke-width="4" fill="none" opacity=".35" stroke-linecap="round"/>`,
  wraith: (c) => `
    <path d="M52 176 L58 66 Q60 30 100 28 Q140 30 142 66 L148 176 L128 158 L112 176 L96 156 L78 176 L64 158 Z" fill="${c}"/>
    <path d="M70 92 h60 M70 108 h48 M70 124 h56" stroke="#7d99a8" stroke-width="5" stroke-linecap="round" opacity=".7"/>
    ${eyes(84, 116, 64)}
    <ellipse cx="100" cy="82" rx="9" ry="12" fill="#0b1620" opacity=".8"/>
    <path d="M52 104 q-24 6-28 30 M148 104 q24 6 28 30" stroke="${c}" stroke-width="13" fill="none" stroke-linecap="round"/>`,
  hound: (c) => `
    <ellipse cx="102" cy="122" rx="58" ry="38" fill="${c}"/>
    <circle cx="152" cy="96" r="30" fill="${c}"/>
    <path d="M132 74 q-16-26-34-18 q12 22 22 30 Z M166 70 q4-28 24-28 q-2 24-12 34 Z" fill="${c}"/>
    <ellipse cx="176" cy="108" rx="16" ry="11" fill="#22331c"/>
    ${eyes(144, 164, 92)}
    <path d="M158 118 l4 12 l5-11 M172 118 l4 12 l5-11" fill="#f4f1de"/>
    <path d="M48 108 q-30-14-34-42" stroke="${c}" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M72 152 v26 M128 152 v26" stroke="${c}" stroke-width="14" stroke-linecap="round"/>
    <circle cx="84" cy="104" r="13" fill="#a8c686" opacity=".8"/><circle cx="116" cy="128" r="10" fill="#a8c686" opacity=".7"/>`,
  crab: (c) => `
    <ellipse cx="100" cy="124" rx="56" ry="38" fill="${c}"/>
    <path d="M52 108 q48-26 96 0" stroke="#7a3d1e" stroke-width="6" fill="none" opacity=".55"/>
    <circle cx="34" cy="72" r="26" fill="${c}"/><circle cx="166" cy="72" r="26" fill="${c}"/>
    <path d="M34 48 l10 20 l-22 4 Z M166 48 l-10 20 l22 4 Z" fill="#8a4a26"/>
    <path d="M52 96 L40 82 M148 96 L160 82" stroke="${c}" stroke-width="13" stroke-linecap="round"/>
    <path d="M84 88 v-24 M116 88 v-24" stroke="${c}" stroke-width="7" stroke-linecap="round"/>
    ${eyes(84, 116, 58)}
    <path d="M50 150 l-24 18 M66 158 l-16 22 M150 150 l24 18 M134 158 l16 22" stroke="${c}" stroke-width="10" stroke-linecap="round"/>
    <path d="M84 132 q16 10 32 0" stroke="#0b1620" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  bat: (c) => `
    <path d="M96 92 L26 44 Q34 96 18 128 Q58 118 78 142 L96 118 Z" fill="${c}"/>
    <path d="M104 92 L174 44 Q166 96 182 128 Q142 118 122 142 L104 118 Z" fill="${c}"/>
    <path d="M40 70 l38 26 M160 70 l-38 26" stroke="#e8e2f5" stroke-width="4" opacity=".55"/>
    <ellipse cx="100" cy="116" rx="27" ry="38" fill="#5d4a8a"/>
    <path d="M82 84 l-6-24 l20 12 Z M118 84 l6-24 l-20 12 Z" fill="#5d4a8a"/>
    ${eyes(90, 110, 108)}
    <path d="M92 126 l3 9 l4-8 M104 126 l3 9 l4-8" fill="#fff"/>
    <path d="M88 152 v14 M112 152 v14" stroke="#5d4a8a" stroke-width="6" stroke-linecap="round"/>`,
  scribe: (c) => `
    <path d="M58 182 L66 92 Q68 44 100 40 Q132 44 134 92 L142 182 Z" fill="${c}"/>
    <path d="M66 92 Q100 112 134 92 L138 150 Q100 168 62 150 Z" fill="#33566e"/>
    <circle cx="100" cy="74" r="27" fill="#d9c7a7"/>
    <path d="M72 66 Q100 34 128 66 L124 50 Q100 30 76 50 Z" fill="#274b63"/>
    ${eyes(90, 110, 74)}
    <path d="M90 92 q10 6 20 0" stroke="#0b1620" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M132 118 L172 74 l8 6 L146 130 Z" fill="#f4f1de"/>
    <path d="M172 74 q16-6 14 10 q-12 4-14-10" fill="#9fd8e8"/>
    <rect x="56" y="122" width="42" height="52" rx="5" transform="rotate(-8 77 148)" fill="#8a5a33"/>
    <path d="M64 134 h28 M64 146 h28 M64 158 h20" stroke="#f4f1de" stroke-width="4" opacity=".8"/>`,
  revenant: (c) => `
    <path d="M56 184 L64 96 Q66 48 100 44 Q134 48 136 96 L144 184 L126 164 L110 184 L96 162 L80 184 L68 164 Z" fill="${c}" opacity=".92"/>
    <path d="M64 120 q36 18 72 0 M68 148 q32 16 64 0" stroke="#bff3ec" stroke-width="5" fill="none" opacity=".6"/>
    <circle cx="100" cy="76" r="26" fill="#cfe8e2"/>
    <path d="M74 70 q26-30 52 0 l-4-24 q-22-14-44 0 Z" fill="#1d5f58"/>
    <circle cx="90" cy="76" r="5.5" fill="#0b2e2a"/><circle cx="110" cy="76" r="5.5" fill="#0b2e2a"/>
    <path d="M88 94 q12-8 24 0" stroke="#0b2e2a" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M62 108 q-28 16-24 44 M138 108 q28 16 24 44" stroke="${c}" stroke-width="14" fill="none" stroke-linecap="round"/>`,
  leviathan: (c) => `
    <path d="M22 128 Q52 62 118 66 Q172 70 182 108 Q186 142 140 156 Q70 172 34 152 Q16 142 22 128 Z" fill="${c}" opacity=".9"/>
    <path d="M60 78 l14 30 l-26 4 Z M102 70 l12 30 l-24 2 Z M142 78 l10 28 l-22 0 Z" fill="#e6f7fc" opacity=".85"/>
    <path d="M30 128 q-22-6-24-30 q22 2 30 18 Z" fill="${c}"/>
    ${eyes(148, 168, 106)}
    <path d="M138 132 q22 10 40-2 l-8 14 l-10-10 l-8 12 l-8-12 Z" fill="#f4fbfd"/>
    <path d="M70 140 q-8 24 10 34 q10-18 4-34 Z" fill="${c}" opacity=".8"/>`,
  widow: (c) => `
    <path d="M64 108 L22 66 M70 128 L16 122 M72 148 L30 184 M136 108 L178 66 M130 128 L184 122 M128 148 L170 184" stroke="#3a2430" stroke-width="9" stroke-linecap="round"/>
    <ellipse cx="100" cy="128" rx="42" ry="40" fill="${c}"/>
    <path d="M78 104 a30 30 0 0 1 44 0 l6 22 a36 20 0 0 1-56 0 Z" fill="#e8b34e"/>
    <circle cx="100" cy="92" r="9" fill="#c98f2e"/>
    <circle cx="100" cy="76" r="24" fill="#4a2c3a"/>
    <circle cx="90" cy="74" r="5" fill="#ffd9e8"/><circle cx="110" cy="74" r="5" fill="#ffd9e8"/>
    <circle cx="100" cy="86" r="4" fill="#ffd9e8"/>
    <path d="M88 96 l4 12 l4-10 M106 96 l4 12 l4-10" fill="#f4f1de"/>`,
  curator: (c) => `
    <path d="M44 190 L56 92 Q60 40 100 36 Q140 40 144 92 L156 190 Z" fill="#274b63"/>
    <path d="M56 92 Q100 116 144 92 L150 160 Q100 182 50 160 Z" fill="#1b3648"/>
    <path d="M84 52 h32 l6 118 h-44 Z" fill="${c}" opacity=".9"/>
    <circle cx="100" cy="70" r="30" fill="#e3d3ae"/>
    <path d="M68 62 Q100 22 132 62 L126 38 Q100 16 74 38 Z" fill="#142c3d"/>
    <circle cx="88" cy="70" r="11" fill="none" stroke="#e8b34e" stroke-width="4"/>
    <circle cx="112" cy="70" r="11" fill="none" stroke="#e8b34e" stroke-width="4"/>
    <path d="M99 70 h2" stroke="#e8b34e" stroke-width="4"/>
    <circle cx="88" cy="70" r="3.6" fill="#0b1620"/><circle cx="112" cy="70" r="3.6" fill="#0b1620"/>
    <path d="M88 92 q12 8 24 0" stroke="#0b1620" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M144 104 q34 4 36 34" stroke="#274b63" stroke-width="16" fill="none" stroke-linecap="round"/>
    <rect x="162" y="128" width="26" height="14" rx="3" fill="#8a5a33"/>
    <rect x="170" y="112" width="10" height="18" rx="4" fill="#c98f2e"/>
    <path d="M56 104 q-30 10-30 38" stroke="#274b63" stroke-width="16" fill="none" stroke-linecap="round"/>
    <circle cx="30" cy="152" r="10" fill="none" stroke="#e8b34e" stroke-width="5"/>
    <path d="M38 160 l14 14 M46 166 l8-2 M50 172 l8-2" stroke="#e8b34e" stroke-width="5" stroke-linecap="round"/>`,
};

export function enemyArt(art, hue) {
  const draw = SPRITES[art] || SPRITES.wraith;
  return `<svg viewBox="0 0 200 200" class="sprite" aria-hidden="true">${draw(hue)}</svg>`;
}

/** Wren, the lantern keeper: oilskin coat, scarf, and the lantern itself. */
export function keeperArt() {
  return `<svg viewBox="0 0 200 200" class="sprite" aria-hidden="true">
    <path d="M62 190 L70 104 Q72 66 100 62 Q128 66 130 104 L138 190 Z" fill="#b85c38"/>
    <path d="M70 104 Q100 120 130 104 L134 152 Q100 166 66 152 Z" fill="#96482a"/>
    <circle cx="100" cy="52" r="26" fill="#e8c39a"/>
    <path d="M72 48 Q100 14 128 48 L134 40 Q100 6 66 40 Z" fill="#274b63"/>
    <rect x="64" y="42" width="72" height="9" rx="4" fill="#1b3648"/>
    ${eyes(91, 109, 54)}
    <path d="M91 68 q9 6 18 0" stroke="#0b1620" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M78 80 q22 12 44 0 l4 16 q-26 12-52 0 Z" fill="#57c7a3"/>
    <path d="M128 112 q30 2 38 26" stroke="#b85c38" stroke-width="15" fill="none" stroke-linecap="round"/>
    <path d="M72 112 q-24 12-22 36" stroke="#b85c38" stroke-width="15" fill="none" stroke-linecap="round"/>
    <g>
      <path d="M166 132 v-10 a8 8 0 0 1 16 0 v10" fill="none" stroke="#c98f2e" stroke-width="5"/>
      <rect x="156" y="132" width="36" height="46" rx="7" fill="#2c3e50" stroke="#c98f2e" stroke-width="4"/>
      <circle cx="174" cy="155" r="12" fill="#ffd97a"/>
      <path d="M174 140 q8 12 0 24 q-8-12 0-24" fill="#ff9d3c"/>
    </g>
  </svg>`;
}

const ICON_PATHS = {
  flame: '<path d="M12 2 q6 7 6 12 a6 6 0 0 1-12 0 q0-3 2-6 q1 2 3 3 q-1-5 1-9Z"/>',
  ember: '<circle cx="8" cy="15" r="4"/><circle cx="16" cy="9" r="3"/><circle cx="13" cy="18" r="2.4"/>',
  shield: '<path d="M12 2 l8 3 v7 q0 7-8 10 q-8-3-8-10 V5 Z"/>',
  wave: '<path d="M2 9 q5-5 10 0 t10 0 v4 q-5 5-10 0 t-10 0 Z M2 17 q5-5 10 0 t10 0 v3 H2 Z" opacity=".9"/>',
  blade: '<path d="M4 20 L16 4 l4-2 -2 5 L8 20 Z M3 17 l4 4 -2 2 -4-4 Z"/>',
  hook: '<path d="M15 3 v9 a5 5 0 0 1-10 0 H2 a8 8 0 0 0 16 0 V7 h4 V3 Z"/>',
  page: '<path d="M6 2 h9 l5 5 v15 H6 Z M14 2 v6 h6" fill-rule="evenodd"/>',
  feather: '<path d="M20 3 Q8 5 5 17 L3 22 l5-2 Q20 16 20 3Z M6 18 Q11 10 17 6" stroke="currentColor" stroke-width="1.6" fill="currentColor"/>',
  bell: '<path d="M12 3 a7 7 0 0 1 7 7 c0 5 2 7 3 8 H2 c1-1 3-3 3-8 a7 7 0 0 1 7-7Z M10 21 a2 2 0 0 0 4 0Z"/>',
  sun: '<circle cx="12" cy="12" r="5"/><path d="M12 2 v3 M12 19 v3 M2 12 h3 M19 12 h3 M4.5 4.5 l2 2 M17.5 17.5 l2 2 M19.5 4.5 l-2 2 M6.5 17.5 l-2 2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  flask: '<path d="M10 2 h4 v3 l4 6 a7 7 0 1 1-12 0 l4-6 Z"/>',
  sword: '<path d="M15 2.5 L21.5 2 L22 8.5 L11.5 19 L8.5 16 Z M6.5 13.5 L10.5 17.5 L8 20 L4 16 Z M2.5 21.5 L5.5 18.5 L8 21 L5 24 Z"/>',
  skull: '<path d="M12 2 a8 8 0 0 1 8 8 c0 4-2 6-4 7 v4 h-8 v-4 c-2-1-4-3-4-7 a8 8 0 0 1 8-8Z"/><circle cx="8.5" cy="11" r="2" fill="#0b1620"/><circle cx="15.5" cy="11" r="2" fill="#0b1620"/>',
  rest: '<path d="M12 3 q5 6 5 10 a5 5 0 0 1-10 0 q0-2 1.6-4.4 Q10 10 11 11 q-0.6-4.4 1-8Z M4 21 h16" stroke="currentColor" stroke-width="2" fill="currentColor"/>',
  shop: '<path d="M4 7 h16 l-1.5 13 h-13 Z M8 7 a4 4 0 0 1 8 0" fill="none" stroke="currentColor" stroke-width="2.2"/>',
  event: '<path d="M9 9 a3 3 0 1 1 4.6 2.3 c-1 .5-1.6 1.2-1.6 2.7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="19" r="1.8"/>',
  boss: '<path d="M3 18 L5 7 l5 5 2-8 2 8 5-5 2 11 Z"/>',
  heart: '<path d="M12 21 C5 15 2 11 2 7.5 A5 5 0 0 1 12 5 a5 5 0 0 1 10 2.5 C22 11 19 15 12 21Z"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7 v10 M9.5 9.5 q2.5-1.6 5 0 q-2.5 1.6-5 0" stroke="#0b1620" stroke-width="1.8" fill="none"/>',
  deck: '<rect x="5" y="3" width="13" height="18" rx="2" transform="rotate(-6 12 12)"/><rect x="7" y="3" width="13" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".55"/>',
};

export function icon(name, cls = 'icon') {
  const path = ICON_PATHS[name] || ICON_PATHS.flame;
  return `<svg viewBox="0 0 24 24" class="${cls}" fill="currentColor" aria-hidden="true">${path}</svg>`;
}

export const NODE_ICONS = { battle: 'sword', elite: 'skull', rest: 'rest', shop: 'shop', event: 'event', boss: 'boss' };
