// LANTERNFALL rules engine: pure logic, no DOM. The browser UI renders this
// state and the headless simulation (tools/simulate.mjs) plays it with a greedy
// bot, so the game that ships is exactly the game that was balance-tested.
//
// A run is a descent through 8 rows of rooms plus the boss. Combat is the
// classic loop: 3 Flame a turn, draw 5, Ward absorbs damage, Burn ticks,
// Soak makes hits land half again as hard, Dim weakens attacks by a quarter.

import { Rng } from './rng.js';
import { CARDS, STARTER_DECK, REWARD_POOL, RELICS, POTIONS, cardStats } from './cards.js';
import { ENEMIES, NORMAL_ENEMIES, ELITE_ENEMIES } from './enemies.js';

export const MAP_ROWS = 8;
export const HAND_SIZE = 5;
export const BASE_ENERGY = 3;
export const POTION_SLOTS = 3;

const NODE_LABELS = {
  battle: 'Flooded Stacks', elite: 'Elite Guardian', rest: 'Dry Alcove',
  shop: 'Tide Trader', event: 'Strange Reading Room', boss: 'The Curator’s Vault',
};
export function nodeLabel(type) { return NODE_LABELS[type] || type; }

// ---------------------------------------------------------------- run setup

export function createRun(seed) {
  const rng = new Rng(seed);
  const run = {
    seed: String(seed ?? 'lanternfall'),
    rng,
    hp: 78, maxHp: 78, gold: 99,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [], potions: ['draught'],
    map: generateMap(rng),
    row: -1, col: -1, currentNode: null,
    over: null,
    stats: { cardsPlayed: 0, damageDealt: 0, damageTaken: 0, enemiesSlain: 0, goldEarned: 0, turns: 0, roomsCleared: 0 },
  };
  return run;
}

function generateMap(rng) {
  const rows = [];
  for (let row = 0; row < MAP_ROWS; row += 1) {
    const width = rng.int(3, 4);
    const nodes = [];
    for (let col = 0; col < width; col += 1) {
      nodes.push({ row, col, type: pickNodeType(rng, row), next: [], done: false });
    }
    rows.push(nodes);
  }
  // Guarantees that make a route plannable: a trader mid-descent, a dry
  // alcove before the vault, at least one elite worth hunting.
  rows[3][rng.int(0, rows[3].length - 1)].type = 'shop';
  rows[MAP_ROWS - 1].forEach((node) => { node.type = rng.chance(0.7) ? 'rest' : 'shop'; });
  if (!rows.flat().some((n) => n.type === 'elite')) rows[4][0].type = 'elite';
  rows.push([{ row: MAP_ROWS, col: 0, type: 'boss', next: [], done: false }]);
  // Edges: each room leads to the nearest one or two rooms below it; then a
  // repair pass so no room below is unreachable.
  for (let row = 0; row < rows.length - 1; row += 1) {
    const here = rows[row];
    const below = rows[row + 1];
    for (const node of here) {
      const sorted = below.map((n) => n.col).sort((a, b) =>
        Math.abs(a / Math.max(1, below.length - 1) - node.col / Math.max(1, here.length - 1)) -
        Math.abs(b / Math.max(1, below.length - 1) - node.col / Math.max(1, here.length - 1)));
      node.next = [sorted[0]];
      if (sorted.length > 1 && rng.chance(0.55)) node.next.push(sorted[1]);
      node.next.sort((a, b) => a - b);
    }
    for (const target of below) {
      if (!here.some((n) => n.next.includes(target.col))) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.col - target.col) - Math.abs(b.col - target.col))[0];
        nearest.next = [...new Set([...nearest.next, target.col])].sort((a, b) => a - b);
      }
    }
  }
  return rows;
}

function pickNodeType(rng, row) {
  if (row === 0) return 'battle';
  const pairs = [['battle', 52], ['event', 16], ['rest', 12], ['shop', 8]];
  if (row >= 2) pairs.push(['elite', 14]);
  return rng.weighted(pairs);
}

export function availableNodes(run) {
  if (run.over) return [];
  if (run.row < 0) return run.map[0];
  const current = run.map[run.row][run.col];
  if (!current || run.row >= MAP_ROWS) return [];
  return current.next.map((col) => run.map[run.row + 1][col]);
}

export function moveToNode(run, node) {
  run.row = node.row;
  run.col = node.col;
  run.currentNode = node;
  return node;
}

export function finishRoom(run) {
  if (run.currentNode) run.currentNode.done = true;
  run.stats.roomsCleared += 1;
}

// ------------------------------------------------------------------- combat

function makeEnemy(run, id) {
  const def = ENEMIES[id];
  const row = Math.max(0, run.row);
  const hpScale = def.tier === 'normal' ? 1 + row * 0.05 : 1;
  const hp = Math.round(run.rng.int(def.hp[0], def.hp[1]) * hpScale);
  const enemy = {
    id, name: def.name, art: def.art, hue: def.hue, tier: def.tier,
    hp, maxHp: hp, block: 0, burn: 0, soak: 0, weak: 0,
    strength: def.tier === 'normal' ? Math.floor(row / 4) : 0,
    intent: null, lastKind: null, enraged: false, dead: false,
  };
  rollIntent(run, enemy);
  return enemy;
}

function rollIntent(run, enemy) {
  const def = ENEMIES[enemy.id];
  let moves = def.moves;
  // No defending three turns running; the fight must keep moving.
  if (enemy.lastKind === 'defend') moves = moves.filter((m) => m.kind !== 'defend');
  enemy.intent = run.rng.weighted(moves.map((m) => [m, m.weight]));
}

function encounterFor(run, kind) {
  const rng = run.rng;
  if (kind === 'boss') return ['flooded_curator'];
  if (kind === 'elite') return [rng.pick(ELITE_ENEMIES)];
  const row = Math.max(0, run.row);
  const early = ['ink_eel', 'paper_wraith', 'bookbat', 'mold_hound'];
  if (row === 0) return [rng.pick(early)];
  const roll = rng.next();
  if (roll < 0.38) return [rng.pick(NORMAL_ENEMIES)];
  if (roll < 0.85) return rng.sample(NORMAL_ENEMIES, 2);
  return [rng.pick(['bookbat', 'ink_eel']), rng.pick(['bookbat', 'ink_eel']), rng.pick(early)];
}

export function startCombat(run, kind) {
  const combat = {
    kind, turn: 0, over: null,
    enemies: encounterFor(run, kind).map((id) => makeEnemy(run, id)),
    draw: run.rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaust: [],
    energy: 0, maxEnergy: BASE_ENERGY,
    block: 0, strength: 0, weak: 0, soak: 0, burn: 0,
    powers: [], firstAttackDone: false, log: [],
  };
  if (run.relics.includes('ember_jar')) combat.enemies.forEach((e) => { e.burn += 3; });
  if (run.relics.includes('storm_glass')) combat.block += 6;
  logLine(combat, kind === 'boss' ? 'The Flooded Curator rises from the vault water.' : 'Something stirs between the shelves…');
  beginPlayerTurn(run, combat, []);
  return combat;
}

function logLine(combat, text) {
  combat.log.push(text);
  if (combat.log.length > 40) combat.log.shift();
}

function drawCards(run, combat, count, events) {
  for (let i = 0; i < count; i += 1) {
    if (combat.hand.length >= 10) return;
    if (combat.draw.length === 0) {
      if (combat.discard.length === 0) return;
      combat.draw = run.rng.shuffle(combat.discard);
      combat.discard = [];
      logLine(combat, 'The discard pile is shuffled back into the deck.');
    }
    combat.hand.push(combat.draw.pop());
  }
  if (events) events.push({ kind: 'draw', count });
}

function beginPlayerTurn(run, combat, events) {
  combat.turn += 1;
  run.stats.turns += 1;
  // Burn ticks on the keeper, then Ward mostly expires.
  if (combat.burn > 0) {
    hurtPlayer(run, combat, combat.burn, events, true);
    combat.burn -= 1;
    if (combat.over) return;
  }
  combat.block = run.relics.includes('divers_bell') ? Math.floor(combat.block / 2) : 0;
  combat.energy = combat.maxEnergy;
  if (combat.turn === 1 && run.relics.includes('brass_wick')) combat.energy += 1;
  for (const power of combat.powers) {
    if (power.energyPerTurn) combat.energy += power.energyPerTurn;
    if (power.blockPerTurn) combat.block += power.blockPerTurn;
    if (power.strengthPerTurn) combat.strength += power.strengthPerTurn;
    if (power.burnAll) combat.enemies.filter((e) => !e.dead).forEach((e) => { e.burn += power.burnAll; });
  }
  const drawCount = HAND_SIZE + (combat.turn === 1 && run.relics.includes('paper_crown') ? 1 : 0);
  drawCards(run, combat, drawCount, events);
}

/** Damage after Strength, Dim and Soak, before Ward. */
function modifiedDamage(base, attackerStrength, attackerWeak, defenderSoak) {
  let dmg = base + attackerStrength;
  if (attackerWeak > 0) dmg = Math.floor(dmg * 0.75);
  if (defenderSoak > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function hurtEnemy(run, combat, enemy, rawDamage, events) {
  if (enemy.dead) return 0;
  const blocked = Math.min(enemy.block, rawDamage);
  enemy.block -= blocked;
  const dealt = rawDamage - blocked;
  enemy.hp -= dealt;
  run.stats.damageDealt += dealt;
  events.push({ kind: 'hit', who: 'enemy', index: combat.enemies.indexOf(enemy), amount: dealt, blocked });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.hp = 0;
    enemy.dead = true;
    run.stats.enemiesSlain += 1;
    events.push({ kind: 'death', index: combat.enemies.indexOf(enemy) });
    logLine(combat, `${enemy.name} dissolves into the flood.`);
  } else if (enemy.id === 'flooded_curator' && !enemy.enraged && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    enemy.strength += 3;
    events.push({ kind: 'text', msg: 'The Curator enrages! +3 Strength' });
    logLine(combat, 'The Curator shrieks and reclassifies you as DAMAGED GOODS. +3 Strength.');
  }
  return dealt;
}

function hurtPlayer(run, combat, rawDamage, events, ignoresBlock = false) {
  const blocked = ignoresBlock ? 0 : Math.min(combat.block, rawDamage);
  combat.block -= blocked;
  const dealt = rawDamage - blocked;
  run.hp -= dealt;
  run.stats.damageTaken += dealt;
  events.push({ kind: 'hit', who: 'player', amount: dealt, blocked });
  if (run.hp <= 0) {
    run.hp = 0;
    combat.over = 'lost';
    run.over = 'defeat';
    events.push({ kind: 'text', msg: 'The lantern goes out…' });
  }
  return dealt;
}

function checkCombatEnd(run, combat, events) {
  if (combat.over) return true;
  if (combat.enemies.every((e) => e.dead)) {
    combat.over = 'won';
    if (run.relics.includes('anchor_charm')) healRun(run, 3);
    events.push({ kind: 'text', msg: 'The room is quiet. The water settles.' });
    return true;
  }
  return false;
}

/** Play hand[handIndex] at enemies[targetIndex]. Returns events, or null if illegal. */
export function playCard(run, combat, handIndex, targetIndex = 0) {
  if (combat.over) return null;
  const instance = combat.hand[handIndex];
  if (!instance) return null;
  const s = cardStats(instance);
  if (s.cost > combat.energy) return null;
  const living = combat.enemies.filter((e) => !e.dead);
  let target = combat.enemies[targetIndex];
  if (!target || target.dead) target = living[0];
  const needsTarget = !s.all && Boolean(s.dmg || s.burn || s.soak || s.weak);
  if (needsTarget && !target) return null;

  const events = [];
  combat.energy -= s.cost;
  combat.hand.splice(handIndex, 1);
  run.stats.cardsPlayed += 1;
  const targets = s.all ? living : (target ? [target] : []);

  if (s.dmg) {
    const hits = s.hits || 1;
    let bonus = 0;
    if (!combat.firstAttackDone && run.relics.includes('wax_seal')) bonus = 5;
    combat.firstAttackDone = true;
    for (const enemy of targets) {
      for (let h = 0; h < hits; h += 1) {
        const raw = modifiedDamage(s.dmg + (h === 0 ? bonus : 0), combat.strength, combat.weak, enemy.soak);
        hurtEnemy(run, combat, enemy, raw, events);
      }
    }
  }
  for (const enemy of targets) {
    if (s.burn) enemy.burn += s.burn;
    if (s.soak) enemy.soak += s.soak;
    if (s.weak) enemy.weak += s.weak;
  }
  if (s.block) { combat.block += s.block; events.push({ kind: 'block', amount: s.block }); }
  if (s.strength) combat.strength += s.strength;
  if (s.energy) combat.energy += s.energy;
  if (s.heal) { healRun(run, s.heal); events.push({ kind: 'heal', amount: s.heal }); }
  if (s.selfDamage) hurtPlayer(run, combat, s.selfDamage, events, true);
  if (s.power) combat.powers.push({ ...s.power });
  if (s.draw) drawCards(run, combat, s.draw, events);

  logLine(combat, `You play ${s.name}${instance.up ? '+' : ''}.`);
  if (s.type === 'power' || s.exhaust) combat.exhaust.push(instance);
  else combat.discard.push(instance);
  checkCombatEnd(run, combat, events);
  return events;
}

export function usePotion(run, combat, potionIndex) {
  const id = run.potions[potionIndex];
  if (!id || combat.over) return null;
  const potion = POTIONS[id];
  const events = [];
  run.potions.splice(potionIndex, 1);
  if (potion.heal) { healRun(run, potion.heal); events.push({ kind: 'heal', amount: potion.heal }); }
  if (potion.block) { combat.block += potion.block; events.push({ kind: 'block', amount: potion.block }); }
  if (potion.energy) combat.energy += potion.energy;
  if (potion.draw) drawCards(run, combat, potion.draw, events);
  if (potion.dmgAll) {
    for (const enemy of combat.enemies.filter((e) => !e.dead)) hurtEnemy(run, combat, enemy, potion.dmgAll, events);
  }
  logLine(combat, `You drink the ${potion.name}.`);
  checkCombatEnd(run, combat, events);
  return events;
}

/** End the keeper's turn: discard, enemies act on their intents, new turn begins. */
export function endTurn(run, combat) {
  if (combat.over) return [];
  const events = [];
  combat.discard.push(...combat.hand);
  combat.hand = [];
  if (combat.weak > 0) combat.weak -= 1;
  if (combat.soak > 0) combat.soak -= 1;

  for (const enemy of combat.enemies) {
    if (enemy.dead || combat.over) continue;
    enemy.block = 0;
    if (enemy.burn > 0) {
      hurtEnemy(run, combat, enemy, enemy.burn, events);
      enemy.burn -= 1;
      if (enemy.dead) continue;
    }
    const move = enemy.intent;
    enemy.lastKind = move.kind;
    logLine(combat, `${enemy.name} uses ${move.label}.`);
    if (move.kind === 'attack' || move.kind === 'drain') {
      const hits = move.hits || 1;
      let totalDealt = 0;
      for (let h = 0; h < hits && !combat.over; h += 1) {
        const raw = modifiedDamage(move.dmg, enemy.strength, enemy.weak, combat.soak);
        totalDealt += hurtPlayer(run, combat, raw, events);
      }
      if (move.kind === 'drain' && totalDealt > 0) {
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + totalDealt);
        events.push({ kind: 'enemyHeal', index: combat.enemies.indexOf(enemy), amount: totalDealt });
      }
    } else if (move.kind === 'defend') {
      enemy.block += move.block;
    } else if (move.kind === 'buff') {
      enemy.strength += move.strength;
    } else if (move.kind === 'debuff') {
      if (move.weak) combat.weak += move.weak;
      if (move.soak) combat.soak += move.soak;
      if (move.burn) combat.burn += move.burn;
      events.push({ kind: 'text', msg: `${enemy.name} hexes you` });
    }
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.soak > 0) enemy.soak -= 1;
    if (!enemy.dead) rollIntent(run, enemy);
  }
  if (checkCombatEnd(run, combat, events)) return events;
  beginPlayerTurn(run, combat, events);
  return events;
}

// ------------------------------------------------------------------ rewards

function rollCardChoice(run, elite) {
  const rarity = run.rng.weighted(elite
    ? [['common', 35], ['uncommon', 45], ['rare', 20]]
    : [['common', 60], ['uncommon', 32], ['rare', 8]]);
  const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity);
  return run.rng.pick(pool);
}

export function makeReward(run, kind) {
  const elite = kind === 'elite';
  const boss = kind === 'boss';
  let gold = boss ? 120 : elite ? run.rng.int(45, 70) : run.rng.int(18, 34);
  if (run.relics.includes('gilded_index')) gold = Math.round(gold * 1.3);
  const choices = [];
  while (choices.length < 3) {
    const id = rollCardChoice(run, elite || boss);
    if (!choices.includes(id)) choices.push(id);
  }
  const unowned = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  return {
    gold,
    choices,
    relic: (elite || boss) && unowned.length ? run.rng.pick(unowned) : null,
    potion: run.rng.chance(0.35) && run.potions.length < POTION_SLOTS ? run.rng.pick(Object.keys(POTIONS)) : null,
  };
}

export function claimReward(run, reward, cardId) {
  run.gold += reward.gold;
  run.stats.goldEarned += reward.gold;
  if (cardId) run.deck.push({ id: cardId, up: false });
  if (reward.relic) gainRelic(run, reward.relic);
  if (reward.potion && run.potions.length < POTION_SLOTS) run.potions.push(reward.potion);
}

export function gainRelic(run, relicId) {
  if (run.relics.includes(relicId)) return;
  run.relics.push(relicId);
  if (relicId === 'salt_boots') { run.maxHp += 8; healRun(run, 8); }
}

export function healRun(run, amount) {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}

// ------------------------------------------------------------- shop / rest

const CARD_PRICES = { common: [45, 65], uncommon: [70, 95], rare: [130, 170], starter: [30, 40] };

export function makeShop(run) {
  const cards = [];
  while (cards.length < 4) {
    const id = rollCardChoice(run, run.rng.chance(0.4));
    if (cards.some((c) => c.id === id)) continue;
    const [lo, hi] = CARD_PRICES[CARDS[id].rarity];
    cards.push({ id, price: run.rng.int(lo, hi), sold: false });
  }
  const unowned = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  return {
    cards,
    relic: unowned.length ? { id: run.rng.pick(unowned), price: run.rng.int(140, 180), sold: false } : null,
    potion: { id: run.rng.pick(Object.keys(POTIONS)), price: run.rng.int(40, 60), sold: false },
    removePrice: 75,
    removed: false,
  };
}

export function restHealAmount(run) {
  return Math.floor(run.maxHp * 0.3);
}

// ------------------------------------------------------------------- events

export const EVENTS = [
  {
    id: 'flooded_vault', title: 'The Flooded Vault',
    text: 'A vault door hangs open under black water. Something glints on the far shelf, past a current that pulls at your ankles.',
    choices: [
      { label: 'Wade in (lose 8 HP, gain 90 gold)', apply(run) { run.hp = Math.max(1, run.hp - 8); run.gold += 90; return 'The glint was a brass strongbox. Worth the chill.'; } },
      { label: 'Fish with the lantern hook (50%: 45 gold)', apply(run) { if (run.rng.chance(0.5)) { run.gold += 45; return 'The hook catches a coin purse.'; } return 'The hook catches only weed.'; } },
      { label: 'Leave it be', apply() { return 'Some shelves are best left drowned.'; } },
    ],
  },
  {
    id: 'whispering_shelf', title: 'The Whispering Shelf',
    text: 'A shelf of unsorted pages whispers your name in alphabetical order. One page is already halfway out, waiting.',
    choices: [
      { label: 'Take the page (gain a random card)', apply(run) { const id = rollCardChoice(run, true); run.deck.push({ id, up: false }); return `The page settles into your deck: ${CARDS[id].name}.`; } },
      { label: 'Shelve a page of your own (remove a random card)', apply(run) { const i = run.rng.int(0, run.deck.length - 1); const [gone] = run.deck.splice(i, 1); return `The shelf accepts ${CARDS[gone.id].name} and goes quiet.`; } },
      { label: 'Walk on', apply() { return 'The whispering fades behind you.'; } },
    ],
  },
  {
    id: 'drowned_bell', title: 'The Drowned Bell',
    text: 'A ship’s bell rests in a reading room, green with age. Ringing it would wake everything on this floor. Or feed the lantern.',
    choices: [
      { label: 'Ring it (lose 10 HP, gain a relic)', apply(run) { run.hp = Math.max(1, run.hp - 10); const unowned = Object.keys(RELICS).filter((id) => !run.relics.includes(id)); if (unowned.length) { const id = run.rng.pick(unowned); gainRelic(run, id); return `The tolling shakes loose a ${RELICS[id].name}.`; } run.gold += 60; return 'Coins spill from the bell’s mouth.'; } },
      { label: 'Melt the wax seal (heal 12 HP)', apply(run) { healRun(run, 12); return 'Warm wax, warm hands, steadier breath.'; } },
    ],
  },
  {
    id: 'paper_boat', title: 'A Paper Boat',
    text: 'A paper boat circles a dry patch of floor, carrying a single dry match and a note: “for the next keeper.”',
    choices: [
      { label: 'Take the match (gain a potion)', apply(run) { if (run.potions.length < POTION_SLOTS) { const id = run.rng.pick(Object.keys(POTIONS)); run.potions.push(id); return `Beneath the match: a ${POTIONS[id].name}.`; } run.gold += 30; return 'Your belt is full; the boat carries coins instead.'; } },
      { label: 'Rest a moment (heal 10 HP)', apply(run) { healRun(run, 10); return 'You watch it circle until your shoulders drop.'; } },
      { label: 'Upgrade a card by lantern-light', apply(run) { const plain = run.deck.filter((c) => !c.up); if (plain.length) { const card = run.rng.pick(plain); card.up = true; return `${CARDS[card.id].name} reads sharper now.`; } return 'Every page already shines.'; } },
    ],
  },
];

export function makeEvent(run) {
  return run.rng.pick(EVENTS);
}
