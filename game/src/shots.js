// Screenshot poses behind ?shot=cover|title|victory|defeat. Each pose builds
// a real mid-duel state with the game's own card instances and lets the real
// renderer paint it — the cover is the duel at its best: both hands, a full
// board, a chain lit, the Warden's intent showing and a play about to land.
import { makeCardInstance } from './cards.js';

function place(state, lane, sideName, defId, health = null) {
  const card = makeCardInstance(defId);
  if (health !== null) card.health = health;
  state.lanes[lane][sideName] = card;
  return card;
}

function setHand(state, sideName, defIds) {
  state[sideName].hand = defIds.map(makeCardInstance);
}

function coverBoard(state) {
  state.round = 4;
  state.score = 240;
  state.slain = 3;
  state.player.hp = 18;
  state.warden.hp = 14;
  state.player.energy = 5;
  state.player.maxEnergy = 6;
  state.warden.energy = 4;
  state.warden.maxEnergy = 6;
  state.player.deck = state.player.deck.slice(0, 13);
  state.warden.deck = state.warden.deck.slice(0, 12);
  place(state, 0, 'warden', 'ashkit'); // ember chain with the golem…
  place(state, 0, 'player', 'cinder');
  place(state, 1, 'warden', 'cinder', 3); // …lit across two lanes
  place(state, 1, 'player', 'tideglass', 2);
  place(state, 2, 'warden', 'stag');
  setHand(state, 'warden', ['emberfall', 'voidmoth', 'brine', 'gale']);
  setHand(state, 'player', ['emberfall', 'briar', 'starfall', 'gale', 'voidmoth']);
  state.phase = 'play';
  return { selected: 1, playableLanes: new Set([2]) }; // Briarheart → Thorn lane
}

export function stageShot(name, state) {
  if (name === 'title') {
    coverBoard(state);
    return { overlay: 'title', selected: null, playableLanes: new Set() };
  }
  if (name === 'victory' || name === 'defeat') {
    coverBoard(state);
    state.round = 7;
    state.score = name === 'victory' ? 685 : 310;
    state.slain = name === 'victory' ? 6 : 4;
    state.player.hp = name === 'victory' ? 9 : 0;
    state.warden.hp = name === 'victory' ? 0 : 11;
    state.winner = name === 'victory' ? 'player' : 'warden';
    state.phase = 'over';
    if (name === 'victory') {
      place(state, 2, 'player', 'pyre');
      state.lanes[0].warden = null;
      state.lanes[2].warden = null;
    }
    return { overlay: 'end', selected: null, playableLanes: new Set() };
  }
  const pose = coverBoard(state);
  return { overlay: null, ...pose, coverFx: true };
}
