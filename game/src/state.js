// Duel rules and state, no drawing and no browser: heroes, hands, the three
// lanes, energy, chain combos, spell effects and the end-of-round clash.
// Every mutator returns event objects so main.js can animate what happened
// and the headless tests can replay whole duels without a DOM.
import { buildDeck } from './cards.js';
import { shuffle } from './rng.js';

export const HERO_HP = 24;
export const WARDEN_HP = 20; // the Warden plays second but never misplays a lane
export const START_HAND = 4;
export const HAND_LIMIT = 7;
export const ENERGY_START = 3;
export const ENERGY_CAP = 7;

export function createGame(random) {
  const side = () => ({
    hp: HERO_HP, maxHp: HERO_HP, energy: ENERGY_START, maxEnergy: ENERGY_START,
    deck: shuffle(buildDeck(), random), hand: [], fatigue: 0,
  });
  const state = {
    random, round: 1, phase: 'title', // title | play | warden | clash | over
    player: side(), warden: side(),
    lanes: [0, 1, 2].map(() => ({ player: null, warden: null })),
    score: 0, slain: 0, winner: null, log: [],
  };
  state.warden.hp = WARDEN_HP;
  state.warden.maxHp = WARDEN_HP;
  for (let i = 0; i < START_HAND; i++) { drawCard(state, 'player'); drawCard(state, 'warden'); }
  drawCard(state, 'player'); // the challenger opens with one extra card
  return state;
}

export function other(sideName) { return sideName === 'player' ? 'warden' : 'player'; }

export function drawCard(state, sideName, events = []) {
  const side = state[sideName];
  if (side.deck.length === 0) {
    side.fatigue += 1;
    damageHero(state, sideName, side.fatigue, events, 'fatigue');
    return null;
  }
  const card = side.deck.pop();
  if (side.hand.length >= HAND_LIMIT) {
    events.push({ type: 'burn', side: sideName, card });
    return null;
  }
  side.hand.push(card);
  events.push({ type: 'draw', side: sideName, card });
  return card;
}

/** Chain: two or more friendly creatures sharing a suit each gain +1 power. */
export function chainSuits(state, sideName) {
  const counts = {};
  for (const lane of state.lanes) {
    const c = lane[sideName];
    if (c) counts[c.suit] = (counts[c.suit] ?? 0) + 1;
  }
  return new Set(Object.keys(counts).filter((s) => counts[s] >= 2));
}

export function effectivePower(state, sideName, card) {
  let power = card.power + card.bonusPower;
  if (card.fresh && card.keywords.includes('surge')) power += 2;
  if (chainSuits(state, sideName).has(card.suit)) power += 1;
  return power;
}

export function canAfford(state, sideName, card) {
  return state[sideName].energy >= card.cost;
}

/** Legal targets for a hand card: lane indexes for creatures, target refs for spells. */
export function legalTargets(state, sideName, card) {
  if (!canAfford(state, sideName, card)) return [];
  if (card.kind === 'creature') {
    return state.lanes.map((lane, i) => (lane[sideName] ? null : i)).filter((i) => i !== null);
  }
  if (card.kind === 'blast') {
    const targets = [{ hero: other(sideName) }, { hero: sideName }];
    state.lanes.forEach((lane, i) => {
      if (lane.player) targets.push({ lane: i, side: 'player' });
      if (lane.warden) targets.push({ lane: i, side: 'warden' });
    });
    return targets;
  }
  if (card.kind === 'buff') {
    return state.lanes.map((lane, i) => (lane[sideName] ? { lane: i, side: sideName } : null))
      .filter(Boolean);
  }
  return [{ self: true }]; // draw / mend need no aim
}

export function playCard(state, sideName, handIndex, target) {
  const side = state[sideName];
  const card = side.hand[handIndex];
  const events = [];
  if (!card || !canAfford(state, sideName, card)) return events;
  side.hand.splice(handIndex, 1);
  side.energy -= card.cost;
  if (card.kind === 'creature') {
    card.fresh = true;
    state.lanes[target][sideName] = card;
    events.push({ type: 'play', side: sideName, card, lane: target });
    if (card.keywords.includes('mend')) healHero(state, sideName, 3, events);
  } else if (card.kind === 'blast') {
    events.push({ type: 'spell', side: sideName, card, target });
    if (target.hero) damageHero(state, target.hero, card.amount, events, 'blast');
    else hurtCreature(state, target.side, target.lane, card.amount, events, sideName);
  } else if (card.kind === 'buff') {
    const ally = state.lanes[target.lane][sideName];
    if (ally) {
      ally.bonusPower += card.amount;
      ally.health += card.amount;
      ally.maxHealth += card.amount;
      events.push({ type: 'buff', side: sideName, card, lane: target.lane, amount: card.amount });
    }
  } else if (card.kind === 'draw') {
    events.push({ type: 'spell', side: sideName, card, target });
    for (let i = 0; i < card.amount; i++) drawCard(state, sideName, events);
  } else if (card.kind === 'mend') {
    events.push({ type: 'spell', side: sideName, card, target });
    healHero(state, sideName, card.amount, events);
  }
  checkWinner(state, events);
  return events;
}

export function healHero(state, sideName, amount, events) {
  const side = state[sideName];
  const healed = Math.min(amount, side.maxHp - side.hp);
  side.hp += healed;
  if (healed > 0) events.push({ type: 'heal', side: sideName, amount: healed });
}

export function damageHero(state, sideName, amount, events, cause = 'clash') {
  if (amount <= 0) return;
  state[sideName].hp -= amount;
  if (sideName === 'warden') state.score += amount * 10;
  events.push({ type: 'heroDamage', side: sideName, amount, cause });
}

export function hurtCreature(state, sideName, laneIndex, amount, events, attackerSide = null) {
  const card = state.lanes[laneIndex][sideName];
  if (!card || amount <= 0) return 0;
  card.health -= amount;
  events.push({ type: 'creatureDamage', side: sideName, lane: laneIndex, card, amount });
  if (card.health <= 0) {
    state.lanes[laneIndex][sideName] = null;
    events.push({ type: 'death', side: sideName, lane: laneIndex, card });
    if (attackerSide === 'player' && sideName === 'warden') { state.slain += 1; state.score += 25; }
  }
  return amount;
}

/**
 * The clash, one lane at a time so the UI can animate each strike: both
 * creatures hit at once; an unopposed creature hits the hero; pierce carries
 * overflow through a kill. resolveClash runs every lane (tests, AI sims).
 */
export function resolveClashLane(state, i) {
  const lane = state.lanes[i];
  const events = [];
  const p = lane.player;
  const w = lane.warden;
  if (!p && !w) return events;
  events.push({ type: 'clash', lane: i, player: p, warden: w });
  const pPower = p ? effectivePower(state, 'player', p) : 0;
  const wPower = w ? effectivePower(state, 'warden', w) : 0;
  if (p && w) {
    const toWarden = Math.max(0, pPower - (w.keywords.includes('bulwark') ? 2 : 0));
    const toPlayer = Math.max(0, wPower - (p.keywords.includes('bulwark') ? 2 : 0));
    const wHealthBefore = w.health;
    const pHealthBefore = p.health;
    hurtCreature(state, 'warden', i, toWarden, events, 'player');
    hurtCreature(state, 'player', i, toPlayer, events, 'warden');
    if (p.keywords.includes('pierce') && toWarden > wHealthBefore) {
      damageHero(state, 'warden', toWarden - wHealthBefore, events, 'pierce');
    }
    if (w.keywords.includes('pierce') && toPlayer > pHealthBefore) {
      damageHero(state, 'player', toPlayer - pHealthBefore, events, 'pierce');
    }
  } else if (p) {
    damageHero(state, 'warden', pPower, events, 'face');
  } else if (w) {
    damageHero(state, 'player', wPower, events, 'face');
  }
  return events;
}

/** After every lane has clashed: surge expires and the winner is settled. */
export function finishClash(state) {
  for (const lane of state.lanes) {
    if (lane.player) lane.player.fresh = false;
    if (lane.warden) lane.warden.fresh = false;
  }
  const events = [];
  checkWinner(state, events);
  return events;
}

export function resolveClash(state) {
  const groups = [0, 1, 2].map((i) => resolveClashLane(state, i));
  const endEvents = finishClash(state);
  if (endEvents.length) groups.push(endEvents);
  return groups;
}

export function checkWinner(state, events = []) {
  if (state.winner) return state.winner;
  const pDead = state.player.hp <= 0;
  const wDead = state.warden.hp <= 0;
  if (!pDead && !wDead) return null;
  state.winner = wDead && !pDead ? 'player' : pDead && !wDead ? 'warden' : 'warden';
  state.phase = 'over';
  if (state.winner === 'player') state.score += 100 + state.player.hp * 5;
  events.push({ type: 'gameOver', winner: state.winner });
  return state.winner;
}

/** Start a fresh round: energy grows by one (cap 7), refills, both draw. */
export function startRound(state) {
  const events = [];
  state.round += 1;
  for (const name of ['player', 'warden']) {
    const side = state[name];
    side.maxEnergy = Math.min(ENERGY_CAP, side.maxEnergy + 1);
    side.energy = side.maxEnergy;
    drawCard(state, name, events);
  }
  state.phase = 'play';
  return events;
}
