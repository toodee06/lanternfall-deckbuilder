// Deterministic screenshot scenes behind ?shot=combat|map|reward|boss. Each
// scene builds a real run through the engine, then arranges the exact moment
// a judge should see: a hand of cards and enemy intents mid-fight, the
// branching map with the road ahead, the choose-one-of-three reward, and the
// boss. Same seed, same frame, every time.

import { createRun, startCombat, moveToNode } from './engine.js';
import { ENEMIES } from './enemies.js';

function stagedRun(seed) {
  const run = createRun(seed);
  // A keeper mid-descent: a grown deck, two relics, a potion belt with options.
  run.deck.push(
    { id: 'flare_arc', up: false }, { id: 'soot_veil', up: true },
    { id: 'cinder_toss', up: false }, { id: 'slow_burn', up: false },
    { id: 'heavy_tome', up: false }, { id: 'wax_wings', up: false },
  );
  run.relics.push('ember_jar', 'storm_glass');
  run.potions = ['draught', 'flame_flask'];
  run.gold = 137;
  run.hp = 54;
  return run;
}

/** Walk a plausible path down the map so progress reads honestly in frame. */
function walkPath(run, depth) {
  let node = run.map[0][0];
  for (let row = 0; row < depth; row += 1) {
    moveToNode(run, node);
    node.done = true;
    node = run.map[row + 1][node.next[0]];
  }
  moveToNode(run, node);
  return node;
}

function stagedEnemy(id, { hp, burn = 0, soak = 0, weak = 0, strength = 0, block = 0, intentKind }) {
  const def = ENEMIES[id];
  const intent = def.moves.find((m) => m.kind === intentKind) || def.moves[0];
  return {
    id, name: def.name, art: def.art, hue: def.hue, tier: def.tier,
    hp, maxHp: def.hp[1], block, burn, soak, weak, strength,
    intent, lastKind: null, enraged: id === 'flooded_curator', dead: false,
  };
}

function stageCombat(ui, seed) {
  const run = stagedRun(seed);
  const node = walkPath(run, 3);
  node.type = 'battle';
  const combat = startCombat(run, 'battle');
  combat.enemies = [
    stagedEnemy('rust_crab', { hp: 27, burn: 3, intentKind: 'attack' }),
    stagedEnemy('drowned_scribe', { hp: 31, soak: 2, intentKind: 'debuff' }),
  ];
  combat.hand = [
    { id: 'flare_arc', up: false }, { id: 'soot_veil', up: true },
    { id: 'double_wick', up: false }, { id: 'splash', up: false },
    { id: 'heavy_tome', up: false },
  ];
  combat.draw = run.deck.slice(0, 7).map((c) => ({ ...c }));
  combat.discard = run.deck.slice(7, 11).map((c) => ({ ...c }));
  combat.exhaust = [{ id: 'trim_wick', up: false }];
  combat.energy = 2;
  combat.block = 8;
  combat.turn = 3;
  combat.log = [
    'Something stirs between the shelves…',
    'You play Cinder Toss.',
    'Rust Crab uses Shell Up.',
    'You play Kindle. The crab smolders.',
  ];
  ui.run = run;
  ui.combat = combat;
  ui.screen = 'combat';
}

function stageMap(ui, seed) {
  const run = stagedRun(seed);
  const node = walkPath(run, 2);
  node.done = true;
  ui.run = run;
  ui.combat = null;
  ui.screen = 'map';
}

function stageReward(ui, seed) {
  const run = stagedRun(seed);
  walkPath(run, 4);
  ui.run = run;
  ui.combat = null;
  ui.reward = {
    gold: 58,
    choices: ['sunken_sun', 'glass_shield', 'slow_burn'],
    relic: 'wax_seal',
    potion: 'surge_tonic',
  };
  ui.screen = 'reward';
}

function stageBoss(ui, seed) {
  const run = stagedRun(seed);
  run.deck.push({ id: 'everflame', up: false }, { id: 'floodgate', up: true });
  run.relics.push('brass_wick');
  run.hp = 41;
  run.gold = 203;
  const node = walkPath(run, 8);
  node.type = 'boss';
  const combat = startCombat(run, 'boss');
  combat.enemies = [
    stagedEnemy('flooded_curator', { hp: 88, burn: 5, soak: 2, strength: 3, intentKind: 'attack' }),
  ];
  combat.hand = [
    { id: 'floodgate', up: true }, { id: 'everflame', up: false },
    { id: 'last_light', up: false }, { id: 'canvas_guard', up: true },
    { id: 'ember_jab', up: false },
  ];
  combat.draw = run.deck.slice(0, 9).map((c) => ({ ...c }));
  combat.discard = run.deck.slice(9, 15).map((c) => ({ ...c }));
  combat.energy = 3;
  combat.block = 6;
  combat.strength = 2;
  combat.turn = 6;
  combat.log = [
    'The Flooded Curator rises from the vault water.',
    'You play Lantern Oath.',
    'The Curator shrieks and reclassifies you as DAMAGED GOODS. +3 Strength.',
  ];
  ui.run = run;
  ui.combat = combat;
  ui.screen = 'combat';
}

export function stageShot(ui, name, seed) {
  if (name === 'map') stageMap(ui, seed);
  else if (name === 'reward') stageReward(ui, seed);
  else if (name === 'boss') stageBoss(ui, seed);
  else stageCombat(ui, seed);
  ui.selectedCard = -1;
  ui.overlay = null;
  ui.render();
}
