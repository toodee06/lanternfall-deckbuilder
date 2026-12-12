// The card pool, relics and potions of the Sunken Archive. Cards are plain data:
// the engine reads the effect fields, the UI reads the same fields to print the
// card text, so a card can never promise something it does not do.
// Effect fields: dmg/hits, block, burn, soak, weak, draw, energy, heal, strength,
// selfDamage, all (hits every enemy), exhaust, power (a lasting combat effect).

export const RARITY_COLORS = {
  starter: '#9db4c0',
  common: '#c8d6dd',
  uncommon: '#57c7a3',
  rare: '#f2b04e',
};

export const CARDS = {
  // ---- starter deck ----
  wick_strike: { name: 'Wick Strike', cost: 1, type: 'attack', rarity: 'starter', icon: 'flame', dmg: 6, up: { dmg: 9 }, flavor: 'A short, honest flame.' },
  canvas_guard: { name: 'Canvas Guard', cost: 1, type: 'skill', rarity: 'starter', icon: 'shield', block: 5, up: { block: 8 }, flavor: 'Sailcloth over the shoulders.' },
  kindle: { name: 'Kindle', cost: 1, type: 'skill', rarity: 'starter', icon: 'ember', burn: 3, up: { burn: 5 }, flavor: 'Everything down here wants to burn.' },
  step_back: { name: 'Step Back', cost: 1, type: 'skill', rarity: 'starter', icon: 'wave', block: 4, draw: 1, up: { block: 7 }, flavor: 'The water takes the blow instead.' },

  // ---- common ----
  ember_jab: { name: 'Ember Jab', cost: 0, type: 'attack', rarity: 'common', icon: 'flame', dmg: 4, up: { dmg: 6 }, flavor: 'Quick as a struck match.' },
  oil_slash: { name: 'Oil Slash', cost: 1, type: 'attack', rarity: 'common', icon: 'blade', dmg: 8, up: { dmg: 11 }, flavor: 'Lamp oil makes a fine edge.' },
  double_wick: { name: 'Double Wick', cost: 1, type: 'attack', rarity: 'common', icon: 'flame', dmg: 4, hits: 2, up: { dmg: 5 }, flavor: 'Two flames, one lantern.' },
  tide_hook: { name: 'Tide Hook', cost: 1, type: 'attack', rarity: 'common', icon: 'hook', dmg: 6, weak: 1, up: { dmg: 8, weak: 2 }, flavor: 'Drag them into the shallows.' },
  soot_veil: { name: 'Soot Veil', cost: 1, type: 'skill', rarity: 'common', icon: 'shield', block: 8, up: { block: 11 }, flavor: 'Hard to hit what you cannot see.' },
  trim_wick: { name: 'Trim the Wick', cost: 0, type: 'skill', rarity: 'common', icon: 'ember', draw: 1, energy: 1, exhaust: true, up: { draw: 2 }, flavor: 'A brighter burn, briefly.' },
  bucket_line: { name: 'Bucket Line', cost: 1, type: 'skill', rarity: 'common', icon: 'wave', block: 5, heal: 2, up: { block: 7, heal: 3 }, flavor: 'Pass it along. Mind the books.' },
  splash: { name: 'Splash', cost: 1, type: 'skill', rarity: 'common', icon: 'wave', soak: 2, up: { soak: 3 }, flavor: 'Wet things take the flame worse.' },
  shelf_brace: { name: 'Brace the Shelf', cost: 2, type: 'skill', rarity: 'common', icon: 'shield', block: 13, up: { block: 17 }, flavor: 'Oak, iron, and stubbornness.' },
  cinder_toss: { name: 'Cinder Toss', cost: 1, type: 'attack', rarity: 'common', icon: 'ember', dmg: 5, burn: 2, up: { dmg: 7, burn: 3 }, flavor: 'It keeps glowing where it lands.' },

  // ---- uncommon ----
  flare_arc: { name: 'Flare Arc', cost: 2, type: 'attack', rarity: 'uncommon', icon: 'flame', dmg: 8, all: true, up: { dmg: 11 }, flavor: 'One swing, every shadow.' },
  smolder_page: { name: 'Smoldering Page', cost: 1, type: 'attack', rarity: 'uncommon', icon: 'page', dmg: 6, burn: 4, exhaust: true, up: { dmg: 8, burn: 6 }, flavor: 'Read it before it finishes.' },
  glass_shield: { name: 'Glass Shield', cost: 2, type: 'skill', rarity: 'uncommon', icon: 'shield', block: 15, draw: 1, up: { block: 19 }, flavor: 'Storm glass, blown thick.' },
  second_wind: { name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', icon: 'wave', energy: 2, draw: 1, exhaust: true, up: { draw: 2 }, flavor: 'The archive exhales. So do you.' },
  heavy_tome: { name: 'Heavy Tome', cost: 2, type: 'attack', rarity: 'uncommon', icon: 'page', dmg: 15, up: { dmg: 20 }, flavor: 'Volume IV. The dense one.' },
  riptide: { name: 'Riptide', cost: 1, type: 'attack', rarity: 'uncommon', icon: 'wave', dmg: 7, soak: 2, up: { dmg: 9, soak: 3 }, flavor: 'It pulls, then it burns.' },
  slow_burn: { name: 'Slow Burn', cost: 1, type: 'power', rarity: 'uncommon', icon: 'ember', power: { burnAll: 2 }, up: { power: { burnAll: 3 } }, flavor: 'Patience, applied to enemies.' },
  iron_bookmark: { name: 'Iron Bookmark', cost: 1, type: 'power', rarity: 'uncommon', icon: 'shield', power: { blockPerTurn: 3 }, up: { power: { blockPerTurn: 5 } }, flavor: 'It holds your place. And theirs.' },
  wax_wings: { name: 'Wax Wings', cost: 1, type: 'skill', rarity: 'uncommon', icon: 'feather', block: 6, draw: 2, up: { block: 9 }, flavor: 'They only have to work once.' },
  lantern_oath: { name: 'Lantern Oath', cost: 1, type: 'skill', rarity: 'uncommon', icon: 'flame', strength: 2, selfDamage: 2, up: { strength: 3 }, flavor: 'Sworn in oil and ash.' },
  cross_current: { name: 'Cross Current', cost: 0, type: 'attack', rarity: 'uncommon', icon: 'wave', dmg: 3, hits: 2, up: { dmg: 4 }, flavor: 'The water argues with itself.' },
  drowned_bell: { name: 'Drowned Bell', cost: 2, type: 'attack', rarity: 'uncommon', icon: 'bell', dmg: 10, weak: 2, all: false, up: { dmg: 13, weak: 3 }, flavor: 'It tolls under the flood.' },

  // ---- rare ----
  sunken_sun: { name: 'The Sunken Sun', cost: 3, type: 'attack', rarity: 'rare', icon: 'sun', dmg: 16, burn: 4, all: true, up: { dmg: 21, burn: 6 }, flavor: 'It fell here. It remembers falling.' },
  phoenix_folio: { name: 'Phoenix Folio', cost: 2, type: 'skill', rarity: 'rare', icon: 'feather', heal: 10, block: 8, exhaust: true, up: { heal: 14, block: 11 }, flavor: 'Every ending, revised.' },
  everflame: { name: 'Everflame', cost: 2, type: 'power', rarity: 'rare', icon: 'flame', power: { energyPerTurn: 1 }, up: { cost: 1 }, flavor: 'The wick that never shortens.' },
  floodgate: { name: 'Floodgate', cost: 2, type: 'attack', rarity: 'rare', icon: 'wave', dmg: 12, soak: 3, all: true, up: { dmg: 16, soak: 4 }, flavor: 'Open it. Stand behind it.' },
  keeper_stance: { name: "Keeper's Stance", cost: 2, type: 'power', rarity: 'rare', icon: 'shield', power: { strengthPerTurn: 1, blockPerTurn: 2 }, up: { cost: 1 }, flavor: 'Feet planted. Lantern high.' },
  last_light: { name: 'Last Light', cost: 1, type: 'attack', rarity: 'rare', icon: 'sun', dmg: 9, draw: 2, up: { dmg: 12 }, flavor: 'Spend it like it matters.' },
};

export const STARTER_DECK = [
  'wick_strike', 'wick_strike', 'wick_strike', 'wick_strike',
  'canvas_guard', 'canvas_guard', 'canvas_guard', 'canvas_guard',
  'kindle', 'step_back',
];

export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

/** The effective numbers of a card instance ({id, up}) after its upgrade. */
export function cardStats(instance) {
  const base = CARDS[instance.id];
  if (!instance.up || !base.up) return base;
  return { ...base, ...base.up };
}

export function cardNeedsTarget(instance) {
  const stats = cardStats(instance);
  if (stats.all) return false;
  return Boolean(stats.dmg || stats.burn || stats.soak || stats.weak);
}

/** Human-readable rules text, generated from the same numbers the engine uses. */
export function cardText(instance) {
  const s = cardStats(instance);
  const parts = [];
  if (s.dmg) parts.push(`Deal ${s.dmg}${s.hits && s.hits > 1 ? ` damage ${s.hits} times` : ' damage'}${s.all ? ' to ALL enemies' : ''}.`);
  if (s.block) parts.push(`Gain ${s.block} Ward.`);
  if (s.burn) parts.push(`Apply ${s.burn} Burn${s.all ? ' to ALL enemies' : ''}.`);
  if (s.soak) parts.push(`Apply ${s.soak} Soak${s.all ? ' to ALL enemies' : ''}.`);
  if (s.weak) parts.push(`Apply ${s.weak} Dim.`);
  if (s.strength) parts.push(`Gain ${s.strength} Strength.`);
  if (s.energy) parts.push(`Gain ${s.energy} Flame.`);
  if (s.draw) parts.push(`Draw ${s.draw} card${s.draw > 1 ? 's' : ''}.`);
  if (s.heal) parts.push(`Heal ${s.heal} HP.`);
  if (s.selfDamage) parts.push(`Lose ${s.selfDamage} HP.`);
  if (s.power) {
    if (s.power.energyPerTurn) parts.push(`At the start of your turn, gain ${s.power.energyPerTurn} Flame.`);
    if (s.power.blockPerTurn) parts.push(`At the start of your turn, gain ${s.power.blockPerTurn} Ward.`);
    if (s.power.burnAll) parts.push(`At the start of your turn, apply ${s.power.burnAll} Burn to ALL enemies.`);
    if (s.power.strengthPerTurn) parts.push(`At the start of your turn, gain ${s.power.strengthPerTurn} Strength.`);
  }
  if (s.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export const RELICS = {
  brass_wick: { name: 'Brass Wick', icon: 'flame', text: 'Start each combat with 1 extra Flame.' },
  salt_boots: { name: 'Salt Boots', icon: 'wave', text: 'Gain 8 max HP and heal 8.' },
  wax_seal: { name: 'Wax Seal', icon: 'sun', text: 'Your first Attack each combat deals 5 extra damage.' },
  divers_bell: { name: "Diver's Bell", icon: 'bell', text: 'Ward no longer expires at the start of your turn (half of it stays).' },
  ember_jar: { name: 'Ember Jar', icon: 'ember', text: 'Enemies start combat with 3 Burn.' },
  paper_crown: { name: 'Paper Crown', icon: 'page', text: 'Draw 1 extra card on the first turn of each combat.' },
  anchor_charm: { name: 'Anchor Charm', icon: 'hook', text: 'Heal 3 HP after each combat.' },
  storm_glass: { name: 'Storm Glass', icon: 'shield', text: 'Start each combat with 6 Ward.' },
  gilded_index: { name: 'Gilded Index', icon: 'page', text: 'Gain 30% more gold from combat.' },
};

export const POTIONS = {
  draught: { name: 'Healing Draught', icon: 'flask', text: 'Heal 14 HP.', heal: 14 },
  flame_flask: { name: 'Flame Flask', icon: 'flask', text: 'Deal 12 damage to ALL enemies.', dmgAll: 12 },
  ward_tonic: { name: 'Ward Tonic', icon: 'flask', text: 'Gain 14 Ward.', block: 14 },
  surge_tonic: { name: 'Surge Tonic', icon: 'flask', text: 'Gain 2 Flame and draw 2 cards.', energy: 2, draw: 2 },
};
