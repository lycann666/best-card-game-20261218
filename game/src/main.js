// Boot, input and turn flow: click a card then a glowing lane or target,
// END TURN hands over to the Warden, then the three lanes clash one by one.
// ?seed=N fixes the shuffle; ?shot=cover|title|victory|defeat stages a pose.
import { makeCardInstance } from './cards.js';
import { createRandom } from './rng.js';
import {
  canAfford, createGame, finishClash, legalTargets, playCard,
  resolveClashLane, startRound,
} from './state.js';
import { chooseWardenPlay, wardenIntent } from './ai.js';
import {
  hideOverlay, renderTable, showEndOverlay, showHelpOverlay, showTitleOverlay,
} from './render.js';
import { confettiRain, floater, shakeTable, showBanner, sparkBurst } from './effects.js';
import { sound } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

let state = createGame(createRandom(seed));
let intent = wardenIntent(state);
const ui = {
  selected: null, playableLanes: new Set(), targetable: new Set(),
  justPlayedUid: null, busy: false,
};
let helpOpen = false;
const status = document.getElementById('status');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  document.getElementById('table').style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

function render() {
  renderTable(state, ui, intent);
}

function slotElement(lane, sideName) {
  return document.querySelector(`#lanes .slot[data-lane="${lane}"][data-side="${sideName}"]`);
}
function heroElement(sideName) {
  return document.getElementById(sideName === 'player' ? 'player-hero' : 'warden-hero');
}

/** Sounds, floaters and sparks for a batch of rule events, after rendering. */
function animateEvents(events) {
  for (const event of events) {
    if (event.type === 'play') { sound.play(); sparkBurst(slotElement(event.lane, event.side), '#ffd23e', 10); }
    else if (event.type === 'spell') sound.spell();
    else if (event.type === 'draw' && event.side === 'player') sound.draw();
    else if (event.type === 'heroDamage') {
      sound.hurt();
      heroElement(event.side).classList.add('hurt');
      floater(heroElement(event.side), `-${event.amount}♥`, '#ff5a4d', 44);
      if (event.amount >= 5) shakeTable();
    } else if (event.type === 'heal') {
      sound.heal();
      floater(heroElement(event.side), `+${event.amount}♥`, '#69e58a', 38);
    } else if (event.type === 'creatureDamage' && event.amount > 0) {
      floater(slotElement(event.lane, event.side), `-${event.amount}`, '#ffb03a', 36);
    } else if (event.type === 'death') {
      sound.death();
      sparkBurst(slotElement(event.lane, event.side), '#c9b8ff', 20);
      floater(slotElement(event.lane, event.side), 'SLAIN!', '#e9d5ff', 30);
    } else if (event.type === 'buff') {
      sound.heal();
      floater(slotElement(event.lane, event.side), `+${event.amount} ATK +${event.amount}♥`, '#69e58a', 30);
    }
  }
}

function clearSelection() {
  ui.selected = null;
  ui.playableLanes = new Set();
  ui.targetable = new Set();
}

function refreshTargets() {
  ui.playableLanes = new Set();
  ui.targetable = new Set();
  if (ui.selected === null) return;
  const card = state.player.hand[ui.selected];
  if (!card) { ui.selected = null; return; }
  for (const target of legalTargets(state, 'player', card)) {
    if (typeof target === 'number') ui.playableLanes.add(target);
    else if (target.hero) ui.targetable.add(`hero:${target.hero}`);
    else if (target.lane !== undefined) ui.targetable.add(`${target.lane}:${target.side}`);
  }
}

function selectCard(handIndex) {
  if (state.phase !== 'play' || ui.busy) return;
  const card = state.player.hand[handIndex];
  if (!card || !canAfford(state, 'player', card)) return;
  sound.unlock();
  if (card.kind === 'draw' || card.kind === 'mend') {
    playSelected(handIndex, { self: true });
    return;
  }
  ui.selected = ui.selected === handIndex ? null : handIndex;
  sound.select();
  refreshTargets();
  status.textContent = ui.selected === null
    ? 'Card put back.'
    : `${card.name} selected. ${card.kind === 'creature' ? 'Choose a glowing lane.' : 'Choose a target.'}`;
  render();
}

function playSelected(handIndex, target) {
  const card = state.player.hand[handIndex];
  const events = playCard(state, 'player', handIndex, target);
  ui.justPlayedUid = card && card.kind === 'creature' ? card.uid : null;
  clearSelection();
  render();
  animateEvents(events);
  status.textContent = card ? `You played ${card.name}.` : '';
  setTimeout(() => { ui.justPlayedUid = null; }, 500);
  if (state.winner) endDuel();
}

async function endTurn() {
  if (state.phase !== 'play' || ui.busy) return;
  sound.unlock();
  clearSelection();
  ui.busy = true;
  state.phase = 'warden';
  render();
  showBanner("WARDEN'S TURN");
  sound.banner();
  await wait(780);
  for (let guard = 0; guard < 12 && !state.winner; guard++) {
    const choice = chooseWardenPlay(state);
    if (!choice) break;
    const card = state.warden.hand[choice.handIndex];
    const events = playCard(state, 'warden', choice.handIndex, choice.target);
    ui.justPlayedUid = card && card.kind === 'creature' ? card.uid : null;
    render();
    animateEvents(events);
    status.textContent = `The Warden played ${card ? card.name : 'a card'}.`;
    await wait(720);
  }
  ui.justPlayedUid = null;
  if (!state.winner) {
    state.phase = 'clash';
    showBanner('✦ CLASH! ✦');
    sound.banner();
    render();
    await wait(820);
    for (let lane = 0; lane < 3; lane++) {
      const pCard = state.lanes[lane].player;
      const wCard = state.lanes[lane].warden;
      if (!pCard && !wCard) continue;
      const pEl = pCard && document.querySelector(`.card[data-uid="${pCard.uid}"]`);
      const wEl = wCard && document.querySelector(`.card[data-uid="${wCard.uid}"]`);
      if (pEl) pEl.classList.add('lunge-up');
      if (wEl) wEl.classList.add('lunge-down');
      sound.clash();
      await wait(400);
      const events = resolveClashLane(state, lane);
      render();
      animateEvents(events);
      await wait(560);
    }
    animateEvents(finishClash(state));
  }
  ui.busy = false;
  if (state.winner) { endDuel(); return; }
  const events = startRound(state);
  intent = wardenIntent(state);
  render();
  animateEvents(events);
  showBanner(`ROUND ${state.round}`);
  sound.banner();
  status.textContent = `Round ${state.round}. Your move.`;
}

function endDuel() {
  ui.busy = false;
  clearSelection();
  render();
  if (state.winner === 'player') { sound.victory(); confettiRain(); }
  else sound.defeat();
  showEndOverlay(state, restart);
  status.textContent = state.winner === 'player' ? 'Victory!' : 'Defeat.';
}

function startDuel() {
  sound.unlock();
  hideOverlay();
  state.phase = 'play';
  intent = wardenIntent(state);
  render();
  showBanner('ROUND 1');
  sound.banner();
  status.textContent = 'Round 1. Play a card, then end your turn.';
}

function restart() {
  state = createGame(createRandom(Math.floor(Math.random() * 4294967296)));
  clearSelection();
  ui.busy = false;
  hideOverlay();
  startDuel();
}

function openTitle() {
  state.phase = 'title';
  render();
  const showcase = ['pyre', 'leviathan', 'stag', 'eclipse'].map(makeCardInstance);
  showTitleOverlay(showcase, startDuel);
}

// ---- pointer input (delegated; the table re-renders under it) ----
document.getElementById('table').addEventListener('click', (event) => {
  sound.unlock();
  const handCard = event.target.closest('#player-hand .card');
  if (handCard) { selectCard(Number(handCard.dataset.handIndex)); return; }
  if (ui.selected === null || state.phase !== 'play' || ui.busy) return;
  const card = state.player.hand[ui.selected];
  const laneEl = event.target.closest('.lane');
  const heroEl = event.target.closest('.hero');
  if (card.kind === 'creature' && laneEl) {
    const lane = Number(laneEl.dataset.lane);
    if (ui.playableLanes.has(lane)) playSelected(ui.selected, lane);
  } else if (card.kind === 'blast' || card.kind === 'buff') {
    const slotEl = event.target.closest('.slot');
    if (slotEl && ui.targetable.has(`${slotEl.dataset.lane}:${slotEl.dataset.side}`)) {
      playSelected(ui.selected, { lane: Number(slotEl.dataset.lane), side: slotEl.dataset.side });
    } else if (heroEl) {
      const sideName = heroEl.id === 'player-hero' ? 'player' : 'warden';
      if (ui.targetable.has(`hero:${sideName}`)) playSelected(ui.selected, { hero: sideName });
    }
  }
});
document.getElementById('end-turn').addEventListener('click', endTurn);
document.getElementById('restart-btn').addEventListener('click', restart);
document.getElementById('mute-btn').addEventListener('click', (event) => {
  event.target.textContent = sound.toggleMute() ? '✕' : '♪';
});
document.getElementById('help-btn').addEventListener('click', () => {
  helpOpen = true;
  showHelpOverlay(() => { helpOpen = false; hideOverlay(); render(); });
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const code = event.code;
  if (code.startsWith('Digit')) {
    const index = Number(code.slice(5)) - 1;
    if (index >= 0 && index < state.player.hand.length) selectCard(index);
  } else if (code === 'KeyQ' || code === 'KeyW' || code === 'KeyE') {
    const lane = { KeyQ: 0, KeyW: 1, KeyE: 2 }[code];
    if (ui.selected !== null && ui.playableLanes.has(lane)) playSelected(ui.selected, lane);
  } else if (code === 'Enter' || code === 'Space') {
    event.preventDefault();
    if (helpOpen) { helpOpen = false; hideOverlay(); render(); }
    else if (state.phase === 'title') startDuel();
    else if (state.phase === 'over') restart();
    else endTurn();
  } else if (code === 'KeyR') restart();
  else if (code === 'KeyM') document.getElementById('mute-btn').click();
  else if (code === 'KeyH') document.getElementById('help-btn').click();
  else if (code === 'Escape') { clearSelection(); render(); }
});

// ---- boot: a staged screenshot pose, or the title screen ----
if (shot) {
  const pose = stageShot(shot, state);
  ui.selected = pose.selected;
  ui.playableLanes = pose.playableLanes;
  intent = {
    text: 'The Warden eyes the <b>THORN LANE</b> — a <b>VOID</b> card is coming.',
  };
  render();
  if (pose.overlay === 'title') openTitle();
  else if (pose.overlay === 'end') showEndOverlay(state, restart);
  if (pose.coverFx) {
    const layer = document.getElementById('fx-layer');
    const hit = document.createElement('div');
    hit.className = 'floater';
    hit.textContent = '-3';
    hit.style.cssText = 'left:640px;top:262px;color:#ffb03a;font-size:42px;animation:none;opacity:1';
    layer.appendChild(hit);
    const chain = document.createElement('div');
    chain.className = 'floater';
    chain.textContent = '⛓ CHAIN!';
    chain.style.cssText = 'left:640px;top:196px;color:#ffd23e;font-size:27px;animation:none;opacity:1';
    layer.appendChild(chain);
  }
  requestAnimationFrame(() => requestAnimationFrame(() => { window.__shotReady = true; }));
} else {
  openTitle();
}
