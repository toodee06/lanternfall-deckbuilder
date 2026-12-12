// Headless balance simulation for LANTERNFALL. A greedy bot plays full runs
// through the exact engine the browser ships (game/src/engine.js): it charts
// a route, fights by reading enemy intents, drafts cards, rests, shops and
// faces the Curator. Run: node tools/simulate.mjs [runs] [seedPrefix]

import { Rng } from '../game/src/rng.js';
import { CARDS, cardStats } from '../game/src/cards.js';
import {
  createRun, availableNodes, moveToNode, finishRoom, startCombat, playCard,
  endTurn, usePotion, makeReward, claimReward, makeShop, makeEvent, healRun,
  restHealAmount, gainRelic, POTION_SLOTS,
} from '../game/src/engine.js';

/** Rough value of a card's effects, for drafting and play ordering. */
function cardValue(instance) {
  const s = cardStats(instance);
  let value = 0;
  if (s.dmg) value += s.dmg * (s.hits || 1) * (s.all ? 1.7 : 1);
  if (s.block) value += s.block * 0.85;
  if (s.burn) value += s.burn * 1.7;
  if (s.soak) value += s.soak * 3;
  if (s.weak) value += s.weak * 3.5;
  if (s.draw) value += s.draw * 4;
  if (s.energy) value += s.energy * 5;
  if (s.heal) value += s.heal * 0.9;
  if (s.strength) value += s.strength * 5;
  if (s.power) value += 13;
  if (s.selfDamage) value -= s.selfDamage;
  return value / (s.cost + 0.55);
}

function incomingDamage(combat) {
  let total = 0;
  for (const enemy of combat.enemies) {
    if (enemy.dead || !enemy.intent) continue;
    if (enemy.intent.kind === 'attack' || enemy.intent.kind === 'drain') {
      let per = enemy.intent.dmg + enemy.strength;
      if (enemy.weak > 0) per = Math.floor(per * 0.75);
      if (combat.soak > 0) per = Math.floor(per * 1.5);
      total += per * (enemy.intent.hits || 1);
    }
  }
  return total;
}

function fightBot(run, combat) {
  let guard = 0;
  while (!combat.over && guard < 300) {
    guard += 1;
    // Drink a healing draught when the next hit could end the run.
    const draught = run.potions.indexOf('draught');
    if (draught >= 0 && run.hp <= incomingDamage(combat) + 4 && run.hp < 30) {
      usePotion(run, combat, draught);
      continue;
    }
    const flask = run.potions.indexOf('flame_flask');
    const living = combat.enemies.filter((e) => !e.dead);
    if (flask >= 0 && living.length > 1 && living.every((e) => e.hp + e.block <= 12)) {
      usePotion(run, combat, flask);
      continue;
    }
    // Pick the best affordable card for this exact board.
    let best = null;
    combat.hand.forEach((instance, handIndex) => {
      const s = cardStats(instance);
      if (s.cost > combat.energy) return;
      let score = cardValue(instance);
      const threat = incomingDamage(combat) - combat.block;
      if (s.block && threat > 0) score += Math.min(s.block, threat) * 0.55;
      if (s.block && threat <= 0) score *= 0.35;
      if (s.heal && run.hp > run.maxHp * 0.75) score *= 0.3;
      if (s.power && combat.turn > 4) score *= 0.55;
      if ((s.draw || s.energy) && !s.dmg) score += 4; // cantrips first
      // Lethal is king.
      if (s.dmg && !s.all) {
        const weakest = Math.min(...living.map((e) => e.hp + e.block));
        if (s.dmg * (s.hits || 1) >= weakest) score += 30;
      }
      if (!best || score > best.score) best = { handIndex, score };
    });
    if (!best || best.score < 2.2) {
      endTurn(run, combat);
      continue;
    }
    // Target the weakest enemy, unless one is about to hit much harder.
    let target = 0;
    let targetScore = -Infinity;
    combat.enemies.forEach((enemy, i) => {
      if (enemy.dead) return;
      const threat = enemy.intent && enemy.intent.dmg ? enemy.intent.dmg * (enemy.intent.hits || 1) : 0;
      const score = threat * 1.4 - enemy.hp;
      if (score > targetScore) { targetScore = score; target = i; }
    });
    if (!playCard(run, combat, best.handIndex, target)) endTurn(run, combat);
  }
  return combat.over;
}

function chooseNode(run, botRng) {
  const options = availableNodes(run);
  const hpFrac = run.hp / run.maxHp;
  let best = null;
  for (const node of options) {
    let score = botRng.next() * 6;
    if (node.type === 'battle') score += 10;
    if (node.type === 'elite') score += hpFrac > 0.62 ? 15 : -6;
    if (node.type === 'rest') score += hpFrac < 0.55 ? 22 : 4;
    if (node.type === 'shop') score += run.gold >= 110 ? 16 : 3;
    if (node.type === 'event') score += 9;
    if (node.type === 'boss') score += 100;
    if (!best || score > best.score) best = { node, score };
  }
  return best.node;
}

function playRun(seed) {
  const run = createRun(seed);
  const botRng = new Rng(`${seed}-bot`);
  let guard = 0;
  while (!run.over && guard < 60) {
    guard += 1;
    const node = chooseNode(run, botRng);
    moveToNode(run, node);
    if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
      const combat = startCombat(run, node.type);
      const result = fightBot(run, combat);
      if (result === 'lost') break;
      finishRoom(run);
      if (node.type === 'boss') { run.over = 'victory'; break; }
      const reward = makeReward(run, node.type);
      const ranked = reward.choices.slice().sort((a, b) => cardValue({ id: b, up: false }) - cardValue({ id: a, up: false }));
      const pick = run.deck.length > 24 && CARDS[ranked[0]].rarity === 'common' ? null : ranked[0];
      claimReward(run, reward, pick);
    } else if (node.type === 'rest') {
      if (run.hp < run.maxHp * 0.58) healRun(run, restHealAmount(run));
      else {
        const plain = run.deck.filter((c) => !c.up)
          .sort((a, b) => cardValue(b) - cardValue(a));
        if (plain.length) plain[0].up = true;
        else healRun(run, restHealAmount(run));
      }
      finishRoom(run);
    } else if (node.type === 'shop') {
      const shop = makeShop(run);
      if (shop.relic && run.gold >= shop.relic.price + 40) {
        run.gold -= shop.relic.price;
        gainRelic(run, shop.relic.id);
      }
      const bestCard = shop.cards.slice().sort((a, b) => cardValue({ id: b.id, up: false }) - cardValue({ id: a.id, up: false }))[0];
      if (bestCard && run.gold >= bestCard.price && cardValue({ id: bestCard.id, up: false }) > 7) {
        run.gold -= bestCard.price;
        run.deck.push({ id: bestCard.id, up: false });
      }
      const starterIdx = run.deck.findIndex((c) => CARDS[c.id].rarity === 'starter' && !c.up);
      if (starterIdx >= 0 && run.gold >= shop.removePrice + 30) {
        run.gold -= shop.removePrice;
        run.deck.splice(starterIdx, 1);
      }
      if (run.potions.length < POTION_SLOTS && run.gold >= shop.potion.price + 60) {
        run.gold -= shop.potion.price;
        run.potions.push(shop.potion.id);
      }
      finishRoom(run);
    } else {
      const event = makeEvent(run);
      // Prefer a healing choice when hurt, else the first (usually greediest).
      let choice = event.choices[0];
      if (run.hp < run.maxHp * 0.45) {
        choice = event.choices.find((c) => /heal|rest/i.test(c.label)) || choice;
      }
      choice.apply(run);
      finishRoom(run);
    }
  }
  return run;
}

const runs = Number(process.argv[2] || 200);
const prefix = process.argv[3] || 'sim';
let wins = 0;
let depthSum = 0;
let hpSum = 0;
let deckSum = 0;
const deathDepths = {};
for (let i = 0; i < runs; i += 1) {
  const run = playRun(`${prefix}-${i}`);
  depthSum += run.row + 1;
  deckSum += run.deck.length;
  if (run.over === 'victory') { wins += 1; hpSum += run.hp; }
  else deathDepths[run.row + 1] = (deathDepths[run.row + 1] || 0) + 1;
}
console.log(`LANTERNFALL simulation: ${runs} greedy-bot runs (seed prefix "${prefix}")`);
console.log(`  victories: ${wins} (${((wins / runs) * 100).toFixed(1)}%)`);
console.log(`  average depth reached: ${(depthSum / runs).toFixed(2)} of 9`);
console.log(`  average final deck size: ${(deckSum / runs).toFixed(1)} cards`);
if (wins) console.log(`  average HP left on victory: ${(hpSum / wins).toFixed(1)}`);
console.log(`  deaths by depth: ${Object.entries(deathDepths).sort((a, b) => a[0] - b[0]).map(([d, n]) => `${d}:${n}`).join('  ') || 'none'}`);
