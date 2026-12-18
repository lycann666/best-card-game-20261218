// The Ashen Warden's brain: readable on purpose. Its intent (the lane it
// favours and the suit it will lead with) is shown to the player before the
// clash, so every Warden turn can be read and countered. It values killing
// your creature and surviving, then empty lanes for face damage, then chain
// suits; a seeded wobble keeps it from playing the same duel twice.
import { LANES, SUITS } from './cards.js';
import { chainSuits, effectivePower, legalTargets, playCard } from './state.js';

/** What the player is told: favoured lane + the suit of its best affordable card. */
export function wardenIntent(state) {
  const lane = favouredLane(state);
  const affordable = state.warden.hand.filter((c) => c.cost <= state.warden.energy);
  const lead = [...affordable].sort((a, b) => b.cost - a.cost)[0];
  return {
    lane,
    laneName: LANES[lane].name,
    suit: lead ? lead.suit : null,
    text: lead
      ? `The Warden eyes the <b>${LANES[lane].name}</b> — a <b>${SUITS[lead.suit].name}</b> card is coming.`
      : `The Warden watches the <b>${LANES[lane].name}</b>, saving its strength.`,
  };
}

function favouredLane(state) {
  let best = 0;
  let bestScore = -Infinity;
  state.lanes.forEach((lane, i) => {
    let score = 0;
    if (!lane.warden && !lane.player) score += 3; // open road to your hero
    if (!lane.warden && lane.player) score += 2; // must answer your creature
    if (lane.warden && !lane.player) score += 1;
    score += state.random() * 0.6;
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return best;
}

function creatureLaneScore(state, card, laneIndex) {
  const lane = state.lanes[laneIndex];
  const foe = lane.player;
  let score = card.power * 1.2 + card.health;
  if (!foe) score += 4 + card.power; // face damage next clash
  else {
    const myPower = card.power + (card.keywords.includes('surge') ? 2 : 0);
    if (myPower >= foe.health) score += 6; // clean kill
    if (effectivePower(state, 'player', foe) >= card.health) score -= 3.5; // dies trading
    if (foe.keywords.includes('pierce')) score += 1.5; // block the pierce
  }
  const chain = chainSuits(state, 'warden');
  const mates = state.lanes.filter((l) => l.warden && l.warden.suit === card.suit).length;
  if (mates === 1) score += 3; // completes a chain
  if (chain.has(card.suit)) score += 1.5;
  if (LANES[laneIndex].suit === card.suit) score += 0.8; // home lane pride
  return score + state.random() * 1.4;
}

/** One Warden decision, or null when it is done spending. */
export function chooseWardenPlay(state) {
  const hand = state.warden.hand;
  let best = null;
  hand.forEach((card, handIndex) => {
    if (card.cost > state.warden.energy) return;
    if (card.kind === 'creature') {
      for (const laneIndex of legalTargets(state, 'warden', card)) {
        const score = creatureLaneScore(state, card, laneIndex) - card.cost * 0.4;
        if (!best || score > best.score) best = { handIndex, target: laneIndex, score };
      }
    } else if (card.kind === 'blast') {
      // Blast your biggest threat it can kill, else your hero when close.
      let target = null;
      let score = -Infinity;
      state.lanes.forEach((lane, i) => {
        const foe = lane.player;
        if (!foe) return;
        const s = foe.health <= card.amount
          ? 7 + effectivePower(state, 'player', foe)
          : effectivePower(state, 'player', foe) * 0.5;
        if (s > score) { score = s; target = { lane: i, side: 'player' }; }
      });
      if (state.player.hp <= card.amount + 2) { target = { hero: 'player' }; score = 12; }
      if (target && score > 4 && (!best || score > best.score)) best = { handIndex, target, score };
    } else if (card.kind === 'buff') {
      const targets = legalTargets(state, 'warden', card);
      if (targets.length) {
        const target = targets.sort((a, b) =>
          state.lanes[b.lane].warden.power - state.lanes[a.lane].warden.power)[0];
        const score = 5.5;
        if (!best || score > best.score) best = { handIndex, target, score };
      }
    } else if (card.kind === 'draw') {
      const score = hand.length <= 3 ? 5 : 2.5;
      if (!best || score > best.score) best = { handIndex, target: { self: true }, score };
    } else if (card.kind === 'mend') {
      if (state.warden.hp <= 14) {
        const score = 6;
        if (!best || score > best.score) best = { handIndex, target: { self: true }, score };
      }
    }
  });
  return best;
}

/** Play the Warden's whole turn at once (tests); main.js steps it for animation. */
export function playWardenTurn(state) {
  const all = [];
  for (let guard = 0; guard < 12 && !state.winner; guard++) {
    const choice = chooseWardenPlay(state);
    if (!choice) break;
    all.push(...playCard(state, 'warden', choice.handIndex, choice.target));
  }
  return all;
}
