// LANTERNFALL browser UI: renders the engine state as DOM (crisp text, real
// buttons, keyboard focus) over a painted canvas backdrop of flooded shelves,
// rising bubbles and lantern light. All rules live in engine.js; this file
// only shows them and turns clicks and keys into engine calls.

import {
  createRun, availableNodes, moveToNode, finishRoom, startCombat, playCard,
  endTurn, usePotion, makeReward, claimReward, makeShop, makeEvent, healRun,
  restHealAmount, nodeLabel, gainRelic, MAP_ROWS, POTION_SLOTS,
} from './engine.js';
import { CARDS, RELICS, POTIONS, RARITY_COLORS, cardStats, cardText, cardNeedsTarget } from './cards.js';
import { intentText, intentDetail } from './enemies.js';
import { enemyArt, keeperArt, icon, NODE_ICONS } from './art.js';
import { sfx, isMuted, setMuted } from './audio.js';

const $ = (sel, root = document) => root.querySelector(sel);

export class GameUI {
  constructor({ seed }) {
    this.seed = seed;
    this.run = null;
    this.combat = null;
    this.screen = 'title';
    this.selectedCard = -1;
    this.overlay = null; // {kind:'deck'|'map', pick:'upgrade'|'remove'|null, onPick}
    this.reward = null;
    this.shop = null;
    this.event = null;
    this.eventResult = null;
    this.busy = false;
    this.stage = $('#stage');
    this.topbar = $('#topbar');
    this.toastEl = $('#toast');
    this.bindInput();
    this.startBackdrop();
    this.render();
  }

  // ------------------------------------------------------------- backdrop
  startBackdrop() {
    const canvas = $('#backdrop');
    const ctx = canvas.getContext('2d');
    const bubbles = Array.from({ length: 70 }, () => ({
      x: Math.random(), y: Math.random(), r: 1 + Math.random() * 3.2, v: 0.008 + Math.random() * 0.03, wob: Math.random() * 6.28,
    }));
    const motes = Array.from({ length: 46 }, () => ({
      x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 1.8, v: 0.004 + Math.random() * 0.012,
    }));
    const draw = (t) => {
      const w = canvas.width = canvas.clientWidth;
      const h = canvas.height = canvas.clientHeight;
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#0d2c3f');
      grad.addColorStop(0.55, '#0a2233');
      grad.addColorStop(1, '#05141f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // Flooded bookshelves, two receding walls of spines.
      for (const side of [0, 1]) {
        for (let shelf = 0; shelf < 5; shelf += 1) {
          const y = h * 0.1 + shelf * h * 0.17;
          const x0 = side === 0 ? -20 : w - w * 0.24;
          ctx.fillStyle = 'rgba(6, 20, 30, 0.85)';
          ctx.fillRect(x0, y + h * 0.115, w * 0.26, 7);
          let x = x0 + 8;
          let n = shelf * 31 + side * 97;
          while (x < x0 + w * 0.24) {
            n = (n * 1103515245 + 12345) % 2147483648;
            const bw = 9 + (n % 13);
            const bh = h * (0.075 + (n % 40) / 1000);
            const hues = ['#1d4258', '#274b63', '#3a2c4e', '#4e3a2c', '#1e4a44', '#54383f'];
            ctx.fillStyle = hues[n % hues.length];
            ctx.globalAlpha = 0.75;
            ctx.fillRect(x, y + h * 0.115 - bh, bw, bh);
            ctx.globalAlpha = 1;
            x += bw + 2.5;
          }
        }
      }
      // Water line and its shimmer.
      const waterY = h * 0.86 + Math.sin(t / 1600) * 3;
      const water = ctx.createLinearGradient(0, waterY, 0, h);
      water.addColorStop(0, 'rgba(46, 143, 134, 0.34)');
      water.addColorStop(1, 'rgba(10, 40, 56, 0.72)');
      ctx.fillStyle = water;
      ctx.fillRect(0, waterY, w, h - waterY);
      ctx.strokeStyle = 'rgba(168, 230, 255, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 14) {
        const y = waterY + Math.sin(x / 46 + t / 700) * 2.4;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      // Lantern glow, breathing.
      const glowR = Math.max(w, h) * (0.52 + Math.sin(t / 2100) * 0.02);
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.46, 40, w * 0.5, h * 0.46, glowR);
      glow.addColorStop(0, 'rgba(255, 190, 96, 0.20)');
      glow.addColorStop(0.55, 'rgba(255, 157, 60, 0.07)');
      glow.addColorStop(1, 'rgba(255, 157, 60, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      // Bubbles rising through the flood, dust motes in the light.
      ctx.strokeStyle = 'rgba(190, 235, 255, 0.5)';
      for (const b of bubbles) {
        b.y -= b.v / 60;
        if (b.y < 0.02) { b.y = 1.02; b.x = Math.random(); }
        ctx.beginPath();
        ctx.arc((b.x + Math.sin(t / 900 + b.wob) * 0.004) * w, b.y * h, b.r, 0, 6.29);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 224, 160, 0.55)';
      for (const m of motes) {
        m.y -= m.v / 60;
        if (m.y < 0) { m.y = 1; m.x = Math.random(); }
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.r, 0, 6.29);
        ctx.fill();
      }
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  // ---------------------------------------------------------------- input
  bindInput() {
    document.addEventListener('click', (ev) => {
      const el = ev.target.closest('[data-action]');
      if (!el || this.busy) return;
      const action = el.dataset.action;
      const arg = el.dataset.arg;
      this.handleAction(action, arg, el);
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.repeat || this.busy) return;
      const key = ev.key.toLowerCase();
      if (key === 'escape') {
        if (this.overlay) { this.overlay = null; this.render(); }
        else if (this.selectedCard >= 0) { this.selectedCard = -1; this.render(); }
        return;
      }
      if (key === 'm' && this.run && this.screen !== 'title') {
        this.overlay = this.overlay?.kind === 'map' ? null : { kind: 'map' };
        this.render();
        return;
      }
      if (key === 'd' && this.run && !this.overlay) {
        this.overlay = { kind: 'deck' };
        this.render();
        return;
      }
      if (key === 'n') { setMuted(!isMuted()); this.renderTopbar(); return; }
      if (this.overlay || this.screen !== 'combat' || !this.combat || this.combat.over) return;
      if (key === 'e' || key === ' ') { ev.preventDefault(); this.doEndTurn(); return; }
      const num = Number.parseInt(key, 10);
      if (num >= 1 && num <= 9) {
        if (this.selectedCard >= 0) this.doPlayCard(this.selectedCard, num - 1);
        else this.clickCard(num - 1);
      }
    });
  }

  handleAction(action, arg) {
    const run = this.run;
    switch (action) {
      case 'start': this.startRun(this.seed); break;
      case 'restart': this.startRun(String(Math.floor(Math.random() * 1e9))); break;
      case 'title': this.screen = 'title'; this.run = null; this.combat = null; this.render(); break;
      case 'node': this.enterNode(Number(arg)); break;
      case 'card': this.clickCard(Number(arg)); break;
      case 'enemy': if (this.selectedCard >= 0) this.doPlayCard(this.selectedCard, Number(arg)); break;
      case 'end-turn': this.doEndTurn(); break;
      case 'potion': this.doPotion(Number(arg)); break;
      case 'reward-card': this.claimReward(arg); break;
      case 'reward-skip': this.claimReward(null); break;
      case 'rest-heal': {
        const amount = restHealAmount(run);
        healRun(run, amount);
        sfx.heal();
        this.toast(`You rest by lantern-light and heal ${amount} HP.`);
        finishRoom(run);
        this.screen = 'map';
        this.render();
        break;
      }
      case 'rest-upgrade':
        this.overlay = {
          kind: 'deck', pick: 'upgrade',
          onPick: (index) => {
            run.deck[index].up = true;
            sfx.bell();
            this.toast(`${CARDS[run.deck[index].id].name} is upgraded.`);
            finishRoom(run);
            this.screen = 'map';
          },
        };
        this.render();
        break;
      case 'leave-room':
        finishRoom(run);
        this.screen = 'map';
        this.render();
        break;
      case 'shop-card': this.buyShopCard(Number(arg)); break;
      case 'shop-relic': this.buyShopRelic(); break;
      case 'shop-potion': this.buyShopPotion(); break;
      case 'shop-remove': this.buyShopRemove(); break;
      case 'event-choice': {
        const choice = this.event.choices[Number(arg)];
        this.eventResult = choice.apply(run);
        sfx.bell();
        this.render();
        break;
      }
      case 'event-continue':
        finishRoom(run);
        this.event = null;
        this.eventResult = null;
        this.screen = 'map';
        this.render();
        break;
      case 'deck-open': this.overlay = { kind: 'deck' }; this.render(); break;
      case 'map-open': this.overlay = { kind: 'map' }; this.render(); break;
      case 'overlay-close': this.overlay = null; this.render(); break;
      case 'overlay-card': {
        const index = Number(arg);
        if (this.overlay?.onPick) {
          const onPick = this.overlay.onPick;
          this.overlay = null;
          onPick(index);
        }
        this.render();
        break;
      }
      case 'pile': {
        const pile = arg === 'draw' ? this.combat.draw : this.combat.discard;
        this.toast(arg === 'draw'
          ? `${pile.length} cards in your draw pile. Their order is the flood’s secret.`
          : `${pile.length} cards in your discard pile.`);
        break;
      }
      case 'mute': setMuted(!isMuted()); this.renderTopbar(); break;
      default: break;
    }
  }

  // ------------------------------------------------------------ run flow
  startRun(seed) {
    this.seed = seed;
    this.run = createRun(seed);
    this.combat = null;
    this.selectedCard = -1;
    this.overlay = null;
    this.screen = 'map';
    sfx.bell();
    this.render();
  }

  enterNode(flatIndex) {
    const run = this.run;
    const node = run.map.flat()[flatIndex];
    if (!availableNodes(run).includes(node)) return;
    moveToNode(run, node);
    sfx.click();
    if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
      this.combat = startCombat(run, node.type);
      this.selectedCard = -1;
      this.screen = 'combat';
      if (node.type === 'boss') sfx.bell();
    } else if (node.type === 'shop') {
      this.shop = makeShop(run);
      this.screen = 'shop';
    } else if (node.type === 'rest') {
      this.screen = 'rest';
    } else {
      this.event = makeEvent(run);
      this.eventResult = null;
      this.screen = 'event';
    }
    this.render();
  }

  clickCard(index) {
    const combat = this.combat;
    if (!combat || combat.over) return;
    const instance = combat.hand[index];
    if (!instance) return;
    const stats = cardStats(instance);
    if (stats.cost > combat.energy) {
      this.toast(`Not enough Flame — ${stats.name} costs ${stats.cost}.`);
      return;
    }
    if (this.selectedCard === index) { this.selectedCard = -1; this.render(); return; }
    const living = combat.enemies.filter((e) => !e.dead);
    if (cardNeedsTarget(instance) && living.length > 1) {
      this.selectedCard = index;
      sfx.click();
      this.render();
      return;
    }
    const target = combat.enemies.findIndex((e) => !e.dead);
    this.doPlayCard(index, target);
  }

  doPlayCard(handIndex, targetIndex) {
    const events = playCard(this.run, this.combat, handIndex, targetIndex);
    if (!events) { this.toast('That card cannot be played there.'); return; }
    this.selectedCard = -1;
    sfx.cardPlay();
    this.render();
    this.showEvents(events, 'keeper');
    this.afterCombatAction();
  }

  doPotion(index) {
    if (this.screen !== 'combat' || !this.combat) {
      const id = this.run.potions[index];
      if (id === 'draught') {
        this.run.potions.splice(index, 1);
        healRun(this.run, POTIONS.draught.heal);
        sfx.heal();
        this.toast(`You drink the Healing Draught. +${POTIONS.draught.heal} HP.`);
        this.render();
      } else {
        this.toast('Save that potion for a fight.');
      }
      return;
    }
    const events = usePotion(this.run, this.combat, index);
    if (!events) return;
    sfx.potion();
    this.render();
    this.showEvents(events, 'keeper');
    this.afterCombatAction();
  }

  doEndTurn() {
    if (!this.combat || this.combat.over) return;
    this.selectedCard = -1;
    sfx.turn();
    const events = endTurn(this.run, this.combat);
    this.render();
    this.showEvents(events, 'enemy');
    this.afterCombatAction();
  }

  afterCombatAction() {
    const combat = this.combat;
    if (!combat.over) return;
    this.busy = true;
    const kind = combat.kind;
    setTimeout(() => {
      this.busy = false;
      if (combat.over === 'lost') {
        this.screen = 'defeat';
        sfx.defeat();
      } else if (kind === 'boss') {
        finishRoom(this.run);
        this.run.over = 'victory';
        this.screen = 'victory';
        sfx.victory();
      } else {
        this.reward = makeReward(this.run, kind);
        this.screen = 'reward';
        sfx.coin();
      }
      this.combat = null;
      this.render();
    }, 1150);
  }

  claimReward(cardId) {
    claimReward(this.run, this.reward, cardId);
    if (this.reward.relic) this.toast(`Relic gained: ${RELICS[this.reward.relic].name}.`);
    else if (cardId) this.toast(`${CARDS[cardId].name} joins your deck.`);
    this.reward = null;
    finishRoom(this.run);
    this.screen = 'map';
    sfx.click();
    this.render();
  }

  buyShopCard(index) {
    const item = this.shop.cards[index];
    if (item.sold || this.run.gold < item.price) { this.toast('Not enough gold.'); return; }
    this.run.gold -= item.price;
    item.sold = true;
    this.run.deck.push({ id: item.id, up: false });
    sfx.coin();
    this.toast(`${CARDS[item.id].name} joins your deck.`);
    this.render();
  }

  buyShopRelic() {
    const item = this.shop.relic;
    if (!item || item.sold || this.run.gold < item.price) { this.toast('Not enough gold.'); return; }
    this.run.gold -= item.price;
    item.sold = true;
    gainRelic(this.run, item.id);
    sfx.bell();
    this.toast(`Relic gained: ${RELICS[item.id].name}.`);
    this.render();
  }

  buyShopPotion() {
    const item = this.shop.potion;
    if (item.sold || this.run.gold < item.price) { this.toast('Not enough gold.'); return; }
    if (this.run.potions.length >= POTION_SLOTS) { this.toast('Your potion belt is full.'); return; }
    this.run.gold -= item.price;
    item.sold = true;
    this.run.potions.push(item.id);
    sfx.potion();
    this.render();
  }

  buyShopRemove() {
    if (this.shop.removed || this.run.gold < this.shop.removePrice) { this.toast('Not enough gold.'); return; }
    this.overlay = {
      kind: 'deck', pick: 'remove',
      onPick: (index) => {
        const [gone] = this.run.deck.splice(index, 1);
        this.run.gold -= this.shop.removePrice;
        this.shop.removed = true;
        sfx.coin();
        this.toast(`The trader pulps your ${CARDS[gone.id].name}.`);
      },
    };
    this.render();
  }

  // -------------------------------------------------------------- effects
  toast(message) {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), 2600);
  }

  floater(who, text, cls = '') {
    const anchor = $(`[data-combatant="${who}"]`, this.stage);
    if (!anchor) return;
    const stageRect = this.stage.getBoundingClientRect();
    const rect = anchor.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = `floater ${cls}`;
    el.textContent = text;
    el.style.left = `${rect.left - stageRect.left + rect.width / 2 + (Math.random() * 36 - 18)}px`;
    el.style.top = `${rect.top - stageRect.top + 26}px`;
    this.stage.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }

  shake(who) {
    const anchor = $(`[data-combatant="${who}"]`, this.stage);
    if (!anchor) return;
    anchor.classList.remove('shake');
    void anchor.offsetWidth;
    anchor.classList.add('shake');
  }

  showEvents(events, attacker) {
    let delay = 0;
    for (const event of events) {
      const at = delay;
      delay += 130;
      setTimeout(() => {
        if (event.kind === 'hit' && event.who === 'enemy') {
          if (event.amount > 0) { this.floater(`enemy-${event.index}`, `-${event.amount}`); this.shake(`enemy-${event.index}`); sfx.attack(); }
          else if (event.blocked > 0) this.floater(`enemy-${event.index}`, `Ward ${event.blocked}`, 'blocked');
        } else if (event.kind === 'hit' && event.who === 'player') {
          if (event.amount > 0) { this.floater('keeper', `-${event.amount}`); this.shake('keeper'); sfx.hurt(); }
          else if (event.blocked > 0) { this.floater('keeper', `Ward ${event.blocked}`, 'blocked'); sfx.block(); }
        } else if (event.kind === 'death') {
          this.floater(`enemy-${event.index}`, 'DISSOLVED', 'info');
          sfx.death();
        } else if (event.kind === 'heal') {
          this.floater('keeper', `+${event.amount} HP`, 'heal');
          sfx.heal();
        } else if (event.kind === 'block') {
          this.floater('keeper', `+${event.amount} Ward`, 'blocked');
          sfx.block();
        } else if (event.kind === 'enemyHeal') {
          this.floater(`enemy-${event.index}`, `+${event.amount}`, 'heal');
        } else if (event.kind === 'text') {
          this.toast(event.msg);
        }
      }, at);
    }
    const anchor = attacker === 'keeper' ? $('.keeper-side', this.stage) : null;
    if (anchor) { anchor.classList.add('lunge'); setTimeout(() => anchor.classList.remove('lunge'), 380); }
  }

  // -------------------------------------------------------------- render
  render() {
    this.renderTopbar();
    const screens = {
      title: () => this.titleHtml(),
      map: () => this.mapHtml(true),
      combat: () => this.combatHtml(),
      reward: () => this.rewardHtml(),
      rest: () => this.restHtml(),
      shop: () => this.shopHtml(),
      event: () => this.eventHtml(),
      victory: () => this.endHtml(true),
      defeat: () => this.endHtml(false),
    };
    this.stage.innerHTML = (screens[this.screen] || screens.title)() + this.overlayHtml();
  }

  renderTopbar() {
    const run = this.run;
    if (!run || this.screen === 'title') {
      this.topbar.innerHTML = `
        <span class="brand">LANTERNFALL</span><span class="spacer"></span>
        <button class="bar-btn" data-action="mute">${isMuted() ? '🔇 Sound off' : '🔊 Sound on'} <kbd>N</kbd></button>`;
      return;
    }
    const relics = run.relics.map((id) =>
      `<span class="relic-chip" title="${RELICS[id].name} — ${RELICS[id].text}">${icon(RELICS[id].icon)}</span>`).join('');
    const potions = Array.from({ length: POTION_SLOTS }, (_, i) => {
      const id = run.potions[i];
      return id
        ? `<button class="potion-btn" data-action="potion" data-arg="${i}" title="${POTIONS[id].name} — ${POTIONS[id].text}">${icon(POTIONS[id].icon)}</button>`
        : '<span class="potion-empty"></span>';
    }).join('');
    const floor = run.row < 0 ? 'The threshold' : run.row >= MAP_ROWS ? 'The Vault' : `Depth ${run.row + 1} of ${MAP_ROWS + 1}`;
    this.topbar.innerHTML = `
      <span class="brand">LANTERNFALL</span>
      <span class="stat hp">${icon('heart')} ${run.hp} / ${run.maxHp}</span>
      <span class="stat gold">${icon('coin')} ${run.gold}</span>
      <span class="stat floor">${floor}</span>
      <span class="relic-row">${relics}</span>
      <span class="spacer"></span>
      <span class="potion-row">${potions}</span>
      <button class="bar-btn" data-action="deck-open">${icon('deck')} Deck ${run.deck.length} <kbd>D</kbd></button>
      <button class="bar-btn" data-action="map-open">Map <kbd>M</kbd></button>
      <button class="bar-btn" data-action="mute">${isMuted() ? '🔇' : '🔊'}</button>`;
  }

  titleHtml() {
    return `<section class="screen title-wrap">
      <div class="title-keeper">${keeperArt()}</div>
      <h1 class="game-title">LANTERNFALL</h1>
      <div class="subtitle">— the sunken archive —</div>
      <p class="hint" style="max-width:640px">You are Wren, keeper of the last dry lantern. Below you, a flooded
      archive of living pages, ink eels and one very possessive Curator. Build your deck as you descend:
      every room you survive makes the next one stranger.</p>
      <button class="big-btn" data-action="start">Begin the Descent</button>
      <div class="title-how">
        <div class="how"><b>🗺 Chart the descent</b><span class="hint">Branching rooms: battles, elites, dry alcoves, traders and strange reading rooms, ending at the Curator’s Vault.</span></div>
        <div class="how"><b>🔥 Spend your Flame</b><span class="hint">3 Flame a turn, 5 cards in hand. Burn ticks, Soak doubles down, Dim weakens — and every enemy shows its intent.</span></div>
        <div class="how"><b>🃏 Build the deck</b><span class="hint">Choose 1 of 3 cards after each fight, hunt relics from elites, upgrade at rest, pulp your weak pages at the trader.</span></div>
      </div>
      <div class="hint">Mouse or keys: <kbd>1</kbd>–<kbd>9</kbd> play a card · <kbd>E</kbd> end turn · <kbd>D</kbd> deck · <kbd>M</kbd> map · <kbd>N</kbd> sound</div>
      <div class="seed-line">run seed <code>${this.seed}</code> — add <code>?seed=anything</code> to replay a descent</div>
    </section>`;
  }

  mapBoardHtml(interactive) {
    const run = this.run;
    const available = interactive ? availableNodes(run) : [];
    const pos = (node) => {
      const width = run.map[node.row].length;
      return { x: ((node.col + 0.5) / width) * 100, y: (1 - (node.row + 0.5) / run.map.length) * 100 };
    };
    let edges = '';
    for (const row of run.map) {
      for (const node of row) {
        const a = pos(node);
        for (const col of node.next) {
          const b = pos(run.map[node.row + 1][col]);
          const lit = node.done || (run.row === node.row && run.col === node.col);
          edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${lit ? 'rgba(232,179,78,0.75)' : 'rgba(140,200,215,0.30)'}" stroke-width="${lit ? 0.55 : 0.35}" stroke-dasharray="1.4 1.1"/>`;
        }
      }
    }
    let nodes = '';
    run.map.flat().forEach((node, flatIndex) => {
      const p = pos(node);
      const classes = ['map-node', node.type];
      if (node.done) classes.push('done');
      if (run.row === node.row && run.col === node.col) classes.push('current');
      if (available.includes(node)) classes.push('available');
      const SHORT_LABELS = { battle: 'BATTLE', elite: 'ELITE', rest: 'REST', shop: 'SHOP', event: 'EVENT', boss: 'THE CURATOR' };
      const label = SHORT_LABELS[node.type];
      nodes += `<div class="${classes.join(' ')}" style="left:${p.x}%;top:${p.y}%"
        ${available.includes(node) ? `data-action="node" data-arg="${flatIndex}"` : ''}
        title="${nodeLabel(node.type)}">${icon(NODE_ICONS[node.type])}<span class="node-label">${label}</span></div>`;
    });
    return `<div class="map-board">
      <svg class="map-edges" viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>${nodes}</div>`;
  }

  mapHtml(interactive) {
    const run = this.run;
    const heading = run.row < 0 ? 'Choose your first room' : 'The water rises behind you';
    return `<section class="screen map-wrap">
      <div class="map-title">${heading}</div>
      <div class="map-sub">Depth ${Math.max(0, run.row + 1)} of ${MAP_ROWS + 1} · HP ${run.hp}/${run.maxHp} · ${run.gold} gold · deck of ${run.deck.length} — glowing rooms are reachable. The road ends at the Curator’s Vault.</div>
      ${this.mapBoardHtml(interactive)}
      <div class="hint">${icon('sword')} battle &nbsp; ${icon('skull')} elite (relic!) &nbsp; ${icon('rest')} rest / upgrade &nbsp; ${icon('shop')} trader &nbsp; ${icon('event')} strange room &nbsp; ${icon('boss')} boss</div>
    </section>`;
  }

  statusChips(combatant, isKeeper) {
    const chips = [];
    if (combatant.block > 0) chips.push(`<span class="status-chip ward">🛡 Ward ${combatant.block}</span>`);
    if (combatant.burn > 0) chips.push(`<span class="status-chip burn">🔥 Burn ${combatant.burn}</span>`);
    if (combatant.soak > 0) chips.push(`<span class="status-chip soak">💧 Soak ${combatant.soak}</span>`);
    if (combatant.weak > 0) chips.push(`<span class="status-chip dim">🌑 Dim ${combatant.weak}</span>`);
    if (combatant.strength > 0) chips.push(`<span class="status-chip strength">▲ Strength ${combatant.strength}</span>`);
    if (isKeeper && this.combat.powers.length) {
      chips.push(`<span class="status-chip strength">✦ ${this.combat.powers.length} Power${this.combat.powers.length > 1 ? 's' : ''}</span>`);
    }
    return `<div class="status-row">${chips.join('')}</div>`;
  }

  cardHtml(instance, { big = false, key = null, action = null, arg = '', extraClass = '', style = '' } = {}) {
    const s = cardStats(instance);
    const rarity = CARDS[instance.id].rarity;
    return `<div class="card ${s.type} ${big ? 'big' : ''} ${extraClass}" style="--rarity:${RARITY_COLORS[rarity]};${style}"
      ${action ? `data-action="${action}" data-arg="${arg}"` : ''} title="${s.name}${instance.up ? '+' : ''} — ${cardText(instance)}">
      <div class="card-cost">${s.cost}</div>
      <div class="card-name">${s.name}${instance.up ? '+' : ''}</div>
      <div class="card-art">${icon(s.icon)}</div>
      <div class="card-type">${s.type} · ${rarity}</div>
      <div class="card-text">${cardText(instance)}</div>
      <div class="card-flavor">${s.flavor}</div>
      ${key ? `<div class="card-key">[${key}]</div>` : ''}
    </div>`;
  }

  combatHtml() {
    const run = this.run;
    const combat = this.combat;
    const targeting = this.selectedCard >= 0;
    const enemies = combat.enemies.map((enemy, i) => {
      const calm = enemy.intent && enemy.intent.kind !== 'attack' && enemy.intent.kind !== 'drain';
      return `<div class="combatant ${enemy.tier === 'boss' ? 'boss' : combat.enemies.length > 2 ? 'small' : ''} ${enemy.dead ? 'dead' : ''} ${targeting && !enemy.dead ? 'targetable' : ''}"
        data-combatant="enemy-${i}" ${targeting && !enemy.dead ? `data-action="enemy" data-arg="${i}"` : ''}
        title="${enemy.name} — intent: ${intentDetail(enemy)}">
        ${enemy.dead ? '' : `<div class="intent-badge ${calm ? 'calm' : ''}">${intentText(enemy)}</div>
        <div class="intent-name">${enemy.intent ? enemy.intent.label : ''}</div>`}
        ${enemyArt(enemy.art, enemy.hue)}
        <div class="nameplate">
          <div class="who">${enemy.name}</div>
          <div class="hpbar"><div class="fill" style="transform:scaleX(${Math.max(0, enemy.hp / enemy.maxHp)})"></div>
          <div class="hptext">${enemy.hp} / ${enemy.maxHp}</div></div>
          ${this.statusChips(enemy, false)}
        </div>
      </div>`;
    }).join('');

    const hand = combat.hand.map((instance, i) => {
      const s = cardStats(instance);
      const mid = (combat.hand.length - 1) / 2;
      const rotate = (i - mid) * 3.4;
      const lift = Math.abs(i - mid) * 5;
      return this.cardHtml(instance, {
        key: i + 1, action: 'card', arg: i,
        extraClass: `${s.cost > combat.energy ? 'unplayable' : ''} ${i === this.selectedCard ? 'selected' : ''}`,
        style: `transform:rotate(${rotate}deg) translateY(${lift}px);z-index:${i + 1}`,
      });
    }).join('');

    const roomName = nodeLabel(run.currentNode ? run.currentNode.type : 'battle');
    return `<section class="screen combat-wrap">
      <div class="arena">
        <div class="room-banner">${roomName}<small>turn ${combat.turn} · depth ${run.row + 1} — read the intents, spend your Flame</small></div>
        <div class="combat-log">${combat.log.slice(-5).map((line) => `<div>${line}</div>`).join('')}</div>
        <div class="keeper-side" data-combatant="keeper">
          ${keeperArt()}
          <div class="nameplate">
            <div class="who">Wren, Lantern Keeper</div>
            <div class="hpbar keeper"><div class="fill" style="transform:scaleX(${Math.max(0, run.hp / run.maxHp)})"></div>
            <div class="hptext">${run.hp} / ${run.maxHp}</div></div>
            ${this.statusChips(combat, true)}
          </div>
        </div>
        <div class="enemy-side">${enemies}</div>
        ${targeting ? `<div class="targeting-note">Choose a target for ${cardStats(combat.hand[this.selectedCard]).name} — click an enemy, or press its number. Esc cancels.</div>` : ''}
      </div>
      <div class="hand-bar">
        <div class="pile draw-pile" data-action="pile" data-arg="draw" title="Draw pile">
          ${icon('deck')}<div class="pile-count">${combat.draw.length}</div><div class="pile-label">DRAW</div></div>
        <div class="energy-orb" title="Flame: your energy this turn">
          <div class="energy-num">${combat.energy}/${combat.maxEnergy}</div><div class="energy-label">🔥 FLAME</div></div>
        <div class="hand">${hand}</div>
        <button class="end-turn-btn" data-action="end-turn">End Turn <kbd>E</kbd></button>
        <div class="exhaust-note">exhausted ${combat.exhaust.length}</div>
        <div class="pile discard-pile" data-action="pile" data-arg="discard" title="Discard pile">
          ${icon('page')}<div class="pile-count">${combat.discard.length}</div><div class="pile-label">DISCARD</div></div>
      </div>
    </section>`;
  }

  rewardHtml() {
    const reward = this.reward;
    const loot = [
      `<span class="loot-chip">${icon('coin')} +${reward.gold} gold</span>`,
      reward.relic ? `<span class="loot-chip mint">${icon(RELICS[reward.relic].icon)} Relic: ${RELICS[reward.relic].name} — ${RELICS[reward.relic].text}</span>` : '',
      reward.potion ? `<span class="loot-chip mint">${icon('flask')} ${POTIONS[reward.potion].name}</span>` : '',
    ].join('');
    const cards = reward.choices.map((id) =>
      this.cardHtml({ id, up: false }, { big: true, action: 'reward-card', arg: id, extraClass: 'card-choice' })).join('');
    return `<section class="screen choice-wrap">
      <div class="choice-title">The Room Is Yours</div>
      <div class="choice-sub">Spoils from the flood — and one page for your deck. Choose wisely; the water is patient.</div>
      <div class="reward-loot">${loot}</div>
      <div class="choice-row">${cards}</div>
      <button class="ghost-btn" data-action="reward-skip">Skip the card — keep the deck lean</button>
    </section>`;
  }

  restHtml() {
    const amount = restHealAmount(this.run);
    return `<section class="screen choice-wrap">
      <div class="choice-title">A Dry Alcove</div>
      <div class="choice-sub">Above the waterline, someone left a stool, a kettle, and time. HP ${this.run.hp}/${this.run.maxHp}.</div>
      <div class="rest-options">
        <div class="panel rest-option" data-action="rest-heal">
          ${icon('rest')}<b>Rest</b>
          <span>Dry your coat, mend your nerve.<br>Heal <b style="display:inline;font-size:15px;color:#7fe3b0">${amount} HP</b> (30% of max).</span>
        </div>
        <div class="panel rest-option" data-action="rest-upgrade">
          ${icon('flame')}<b>Sharpen a Page</b>
          <span>By lantern-light, revise one card in your deck into its stronger form, permanently.</span>
        </div>
      </div>
      <button class="ghost-btn" data-action="leave-room">Press on without resting</button>
    </section>`;
  }

  shopHtml() {
    const shop = this.shop;
    const gold = this.run.gold;
    const cards = shop.cards.map((item, i) => `<div class="shop-item">
      ${this.cardHtml({ id: item.id, up: false }, { big: true, action: 'shop-card', arg: i, extraClass: `card-choice ${item.sold ? 'sold' : ''}` })}
      <div class="price-tag ${gold < item.price && !item.sold ? 'cant' : ''}">${item.sold ? 'SOLD' : `${icon('coin')} ${item.price}`}</div>
    </div>`).join('');
    const relic = shop.relic ? `<div class="shop-item">
      <div class="service-card ${shop.relic.sold ? 'sold' : ''}" data-action="shop-relic">
        ${icon(RELICS[shop.relic.id].icon)}<b>${RELICS[shop.relic.id].name}</b>
        <span>${RELICS[shop.relic.id].text}</span></div>
      <div class="price-tag ${gold < shop.relic.price && !shop.relic.sold ? 'cant' : ''}">${shop.relic.sold ? 'SOLD' : `${icon('coin')} ${shop.relic.price}`}</div>
    </div>` : '';
    const potion = `<div class="shop-item">
      <div class="service-card ${shop.potion.sold ? 'sold' : ''}" data-action="shop-potion">
        ${icon('flask')}<b>${POTIONS[shop.potion.id].name}</b>
        <span>${POTIONS[shop.potion.id].text}</span></div>
      <div class="price-tag ${gold < shop.potion.price && !shop.potion.sold ? 'cant' : ''}">${shop.potion.sold ? 'SOLD' : `${icon('coin')} ${shop.potion.price}`}</div>
    </div>`;
    const remove = `<div class="shop-item">
      <div class="service-card ${shop.removed ? 'sold' : ''}" data-action="shop-remove">
        ${icon('wave')}<b>Pulp a Page</b>
        <span>The trader will dissolve one card from your deck forever. A lean deck draws its best pages.</span></div>
      <div class="price-tag ${gold < shop.removePrice && !shop.removed ? 'cant' : ''}">${shop.removed ? 'DONE' : `${icon('coin')} ${shop.removePrice}`}</div>
    </div>`;
    return `<section class="screen choice-wrap">
      <div class="choice-title">The Tide Trader</div>
      <div class="choice-sub">“Everything washed up, everything priced. You have <b style="color:#ffe1a1">${gold} gold</b>, keeper.”</div>
      <div class="choice-row">${cards}</div>
      <div class="choice-row">${relic}${potion}${remove}</div>
      <button class="ghost-btn" data-action="leave-room">Leave the stall</button>
    </section>`;
  }

  eventHtml() {
    const event = this.event;
    const body = this.eventResult
      ? `<div class="event-result">${this.eventResult}</div>
         <button class="big-btn" data-action="event-continue">Descend On</button>`
      : `<div class="event-choices">${event.choices.map((choice, i) =>
          `<button class="event-choice" data-action="event-choice" data-arg="${i}">${choice.label}</button>`).join('')}</div>`;
    return `<section class="screen choice-wrap">
      <div class="panel event-panel">
        <div class="choice-title" style="font-size:30px">${event.title}</div>
        <div class="event-text">${event.text}</div>
        ${body}
      </div>
    </section>`;
  }

  endHtml(victory) {
    const run = this.run;
    const s = run.stats;
    const stat = (value, label) => `<div class="panel end-stat"><b>${value}</b><span>${label}</span></div>`;
    return `<section class="screen end-wrap">
      <div class="title-keeper" style="width:150px">${keeperArt()}</div>
      <div class="end-title ${victory ? 'victory' : 'defeat'}">${victory ? 'THE VAULT IS DRY' : 'THE LANTERN GOES OUT'}</div>
      <p class="hint" style="max-width:620px">${victory
        ? 'The Curator dissolves into a thousand blank pages. Somewhere above, a dry shelf waits — and your lantern, against all odds, still burns.'
        : 'The flood closes over the stacks. But every keeper leaves a page behind, and the next descent starts from it.'}</p>
      <div class="end-stats">
        ${stat(`${Math.max(0, run.row + 1)} / ${MAP_ROWS + 1}`, 'depth reached')}
        ${stat(s.roomsCleared, 'rooms cleared')}
        ${stat(s.enemiesSlain, 'enemies dissolved')}
        ${stat(s.cardsPlayed, 'cards played')}
        ${stat(s.damageDealt, 'damage dealt')}
        ${stat(run.deck.length, 'cards in deck')}
        ${stat(run.relics.length, 'relics held')}
        ${stat(run.gold, 'gold kept')}
      </div>
      <div style="display:flex;gap:14px">
        <button class="big-btn" data-action="restart">Descend Again</button>
        <button class="ghost-btn" data-action="title">Back to the Threshold</button>
      </div>
      <div class="seed-line">seed <code>${run.seed}</code></div>
    </section>`;
  }

  overlayHtml() {
    if (!this.overlay || !this.run) return '';
    if (this.overlay.kind === 'map') {
      return `<div class="overlay">
        <h2>The Descent So Far</h2>
        <div class="overlay-sub">Depth ${Math.max(0, this.run.row + 1)} of ${MAP_ROWS + 1} — the road ends at the Curator’s Vault. Press <kbd>M</kbd> or Esc to return.</div>
        ${this.mapBoardHtml(false)}
        <button class="ghost-btn overlay-close" data-action="overlay-close">Close</button>
      </div>`;
    }
    const pick = this.overlay.pick;
    const heading = pick === 'upgrade' ? 'Choose a Card to Upgrade'
      : pick === 'remove' ? 'Choose a Card to Pulp' : `Your Deck (${this.run.deck.length} cards)`;
    const sub = pick === 'upgrade' ? 'The upgraded form is permanent for this run.'
      : pick === 'remove' ? 'It leaves your deck forever.'
        : 'Every page you have gathered. Press <kbd>D</kbd> or Esc to return.';
    const sorted = this.run.deck.map((instance, index) => ({ instance, index }))
      .sort((a, b) => CARDS[a.instance.id].name.localeCompare(CARDS[b.instance.id].name));
    const cards = sorted.map(({ instance, index }) => this.cardHtml(instance, {
      action: pick ? 'overlay-card' : null, arg: index,
      extraClass: pick && !(pick === 'upgrade' && instance.up) ? 'pickable' : '',
    })).join('');
    return `<div class="overlay">
      <h2>${heading}</h2><div class="overlay-sub">${sub}</div>
      <div class="deck-grid">${cards}</div>
      <button class="ghost-btn overlay-close" data-action="overlay-close">${pick ? 'Cancel' : 'Close'}</button>
    </div>`;
  }
}
