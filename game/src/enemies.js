// The things that live in the flooded stacks. Each enemy is a small intent
// machine: a weighted move list the engine rolls from every turn, so the intent
// badge above its head is always an honest promise about what happens next.
// Move kinds: attack (dmg x hits), defend (block), buff (strength),
// debuff (weak/soak/burn applied to the keeper), drain (attack + heal self).

export const ENEMIES = {
  ink_eel: {
    name: 'Ink Eel', tier: 'normal', hp: [24, 30], art: 'eel', hue: '#3fa7c4',
    moves: [
      { kind: 'attack', dmg: 6, hits: 2, weight: 3, label: 'Lash' },
      { kind: 'debuff', weak: 1, weight: 1, label: 'Ink Cloud' },
      { kind: 'attack', dmg: 10, weight: 2, label: 'Bite' },
    ],
  },
  paper_wraith: {
    name: 'Paper Wraith', tier: 'normal', hp: [26, 33], art: 'wraith', hue: '#cfd8dc',
    moves: [
      { kind: 'attack', dmg: 8, weight: 3, label: 'Paper Cut' },
      { kind: 'defend', block: 9, weight: 2, label: 'Fold Away' },
      { kind: 'debuff', soak: 2, weight: 1, label: 'Dampen' },
    ],
  },
  mold_hound: {
    name: 'Mold Hound', tier: 'normal', hp: [30, 38], art: 'hound', hue: '#7fae5a',
    moves: [
      { kind: 'attack', dmg: 9, weight: 3, label: 'Snap' },
      { kind: 'buff', strength: 2, weight: 1, label: 'Growl' },
      { kind: 'attack', dmg: 5, hits: 2, weight: 2, label: 'Maul' },
    ],
  },
  rust_crab: {
    name: 'Rust Crab', tier: 'normal', hp: [34, 42], art: 'crab', hue: '#c46a3f',
    moves: [
      { kind: 'defend', block: 11, weight: 2, label: 'Shell Up' },
      { kind: 'attack', dmg: 11, weight: 3, label: 'Claw' },
      { kind: 'attack', dmg: 7, weight: 2, label: 'Scuttle Strike' },
    ],
  },
  bookbat: {
    name: 'Bookbat', tier: 'normal', hp: [20, 26], art: 'bat', hue: '#8a6fc9',
    moves: [
      { kind: 'attack', dmg: 5, hits: 2, weight: 3, label: 'Flutter' },
      { kind: 'drain', dmg: 7, weight: 2, label: 'Sip Ink' },
    ],
  },
  drowned_scribe: {
    name: 'Drowned Scribe', tier: 'normal', hp: [32, 40], art: 'scribe', hue: '#4e7fa0',
    moves: [
      { kind: 'attack', dmg: 9, weight: 2, label: 'Quill Stab' },
      { kind: 'debuff', weak: 1, soak: 1, weight: 2, label: 'Blot the Page' },
      { kind: 'buff', strength: 3, weight: 1, label: 'Rewrite Self' },
    ],
  },
  tide_revenant: {
    name: 'Tide Revenant', tier: 'elite', hp: [62, 72], art: 'revenant', hue: '#2e8f86',
    moves: [
      { kind: 'attack', dmg: 13, weight: 3, label: 'Drowning Grip' },
      { kind: 'attack', dmg: 7, hits: 3, weight: 2, label: 'Undertow' },
      { kind: 'defend', block: 14, weight: 1, label: 'Become Water' },
      { kind: 'debuff', soak: 2, weak: 1, weight: 1, label: 'Cold Current' },
    ],
  },
  glass_leviathan: {
    name: 'Glass Leviathan', tier: 'elite', hp: [74, 86], art: 'leviathan', hue: '#9fd8e8',
    moves: [
      { kind: 'attack', dmg: 16, weight: 3, label: 'Shatter Bite' },
      { kind: 'defend', block: 16, weight: 2, label: 'Glass Scales' },
      { kind: 'buff', strength: 3, weight: 1, label: 'Pressure Rising' },
    ],
  },
  bell_widow: {
    name: 'Bell Widow', tier: 'elite', hp: [56, 66], art: 'widow', hue: '#b0577a',
    moves: [
      { kind: 'attack', dmg: 8, hits: 2, weight: 3, label: 'Tolling Legs' },
      { kind: 'debuff', burn: 2, weight: 1, label: 'Ashen Silk' },
      { kind: 'drain', dmg: 11, weight: 2, label: 'Drink the Light' },
    ],
  },
  flooded_curator: {
    name: 'The Flooded Curator', tier: 'boss', hp: [132, 132], art: 'curator', hue: '#e8b34e',
    moves: [
      { kind: 'attack', dmg: 13, weight: 3, label: 'Catalogue of Ruin' },
      { kind: 'attack', dmg: 7, hits: 3, weight: 2, label: 'Three Stamps' },
      { kind: 'defend', block: 18, weight: 1, label: 'Close the Vault' },
      { kind: 'debuff', weak: 2, soak: 2, weight: 1, label: 'Strike from Record' },
      { kind: 'buff', strength: 3, weight: 1, label: 'Reclassify' },
    ],
  },
};

export const NORMAL_ENEMIES = Object.keys(ENEMIES).filter((id) => ENEMIES[id].tier === 'normal');
export const ELITE_ENEMIES = Object.keys(ENEMIES).filter((id) => ENEMIES[id].tier === 'elite');

/** Short intent text for the badge above an enemy: "⚔ 8×2", "🛡 11", "▲ Str", … */
export function intentText(enemy) {
  const move = enemy.intent;
  if (!move) return '';
  const bonus = enemy.strength || 0;
  if (move.kind === 'attack' || move.kind === 'drain') {
    const per = Math.max(0, move.dmg + bonus);
    const shown = enemy.weak > 0 ? Math.floor(per * 0.75) : per;
    return `⚔ ${shown}${move.hits && move.hits > 1 ? `×${move.hits}` : ''}`;
  }
  if (move.kind === 'defend') return `🛡 ${move.block}`;
  if (move.kind === 'buff') return '▲ Strength';
  if (move.kind === 'debuff') return '✦ Hex';
  return '?';
}

export function intentDetail(enemy) {
  const move = enemy.intent;
  if (!move) return '';
  const name = move.label || 'Move';
  if (move.kind === 'attack') return `${name}: attacks for ${intentText(enemy).slice(2)}`;
  if (move.kind === 'drain') return `${name}: attacks for ${intentText(enemy).slice(2)} and heals itself`;
  if (move.kind === 'defend') return `${name}: gains ${move.block} Ward`;
  if (move.kind === 'buff') return `${name}: gains ${move.strength} Strength`;
  const bits = [];
  if (move.weak) bits.push(`${move.weak} Dim`);
  if (move.soak) bits.push(`${move.soak} Soak`);
  if (move.burn) bits.push(`${move.burn} Burn`);
  return `${name}: applies ${bits.join(' and ')} to you`;
}
