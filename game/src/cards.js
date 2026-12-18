// The Emberfall card pool: four original suits told apart by colour AND shape,
// creatures that hold a lane and spells that break one open. Every card is data
// here; state.js owns the rules and render.js draws the art from `art`.
export const SUITS = {
  ember: { name: 'EMBER', icon: '▲', lane: 0 },
  tide: { name: 'TIDE', icon: '◆', lane: 1 },
  thorn: { name: 'THORN', icon: '●', lane: 2 },
  void: { name: 'VOID', icon: '☾', lane: -1 },
};

export const LANES = [
  { suit: 'ember', name: 'EMBER LANE', icon: '▲' },
  { suit: 'tide', name: 'TIDE LANE', icon: '◆' },
  { suit: 'thorn', name: 'THORN LANE', icon: '●' },
];

// kind: creature | blast (damage) | buff | draw | mend
// keywords: surge (+2 power first clash), pierce (overflow hits hero),
//           bulwark (takes 2 less clash damage), mend (heal hero on play)
export const CARD_LIBRARY = [
  { id: 'ashkit', name: 'Ashkit Fox', suit: 'ember', kind: 'creature', cost: 1, power: 2, health: 2,
    art: 'fox', text: 'Surge: +2 ATK on its first clash.', keywords: ['surge'] },
  { id: 'cinder', name: 'Cinder Golem', suit: 'ember', kind: 'creature', cost: 3, power: 3, health: 5,
    art: 'golem', text: 'Bulwark: takes 2 less clash damage.', keywords: ['bulwark'] },
  { id: 'pyre', name: 'Pyrewing Roc', suit: 'ember', kind: 'creature', cost: 5, power: 6, health: 5,
    art: 'roc', text: 'Pierce: overflow damage hits the hero.', keywords: ['pierce'] },
  { id: 'emberfall', name: 'Emberfall', suit: 'ember', kind: 'blast', cost: 2, amount: 3,
    art: 'meteor', text: 'Deal 3 damage to any creature or hero.', keywords: [] },
  { id: 'tideglass', name: 'Tideglass Serpent', suit: 'tide', kind: 'creature', cost: 2, power: 3, health: 3,
    art: 'serpent', text: 'A patient coil, a sudden strike.', keywords: [] },
  { id: 'brine', name: 'Brinecaller', suit: 'tide', kind: 'creature', cost: 3, power: 2, health: 4,
    art: 'caller', text: 'Mend: heal your hero 3 when played.', keywords: ['mend'] },
  { id: 'leviathan', name: 'Moonreef Leviathan', suit: 'tide', kind: 'creature', cost: 6, power: 7, health: 8,
    art: 'leviathan', text: 'Bulwark: takes 2 less clash damage.', keywords: ['bulwark'] },
  { id: 'mending', name: 'Mending Rain', suit: 'tide', kind: 'mend', cost: 1, amount: 5,
    art: 'rain', text: 'Heal your hero 5.', keywords: [] },
  { id: 'thornpup', name: 'Thornpup', suit: 'thorn', kind: 'creature', cost: 1, power: 1, health: 3,
    art: 'pup', text: 'Bulwark: takes 2 less clash damage.', keywords: ['bulwark'] },
  { id: 'stag', name: 'Thornmantle Stag', suit: 'thorn', kind: 'creature', cost: 4, power: 4, health: 6,
    art: 'stag', text: 'Pierce: overflow damage hits the hero.', keywords: ['pierce'] },
  { id: 'briar', name: 'Briarheart Ancient', suit: 'thorn', kind: 'creature', cost: 5, power: 4, health: 9,
    art: 'ancient', text: 'Mend: heal your hero 3 when played.', keywords: ['mend'] },
  { id: 'overgrowth', name: 'Wild Overgrowth', suit: 'thorn', kind: 'buff', cost: 2, amount: 2,
    art: 'vines', text: 'Give a friendly creature +2 ATK / +2♥.', keywords: [] },
  { id: 'voidmoth', name: 'Voidmoth Oracle', suit: 'void', kind: 'creature', cost: 2, power: 2, health: 2,
    art: 'moth', text: 'Surge: +2 ATK on its first clash.', keywords: ['surge'] },
  { id: 'eclipse', name: 'Eclipse Knight', suit: 'void', kind: 'creature', cost: 4, power: 5, health: 4,
    art: 'knight', text: 'Pierce: overflow damage hits the hero.', keywords: ['pierce'] },
  { id: 'starfall', name: 'Starfall Requiem', suit: 'void', kind: 'blast', cost: 4, amount: 5,
    art: 'starfall', text: 'Deal 5 damage to any creature or hero.', keywords: [] },
  { id: 'gale', name: 'Gale Snatch', suit: 'void', kind: 'draw', cost: 1, amount: 2,
    art: 'gale', text: 'Draw 2 cards.', keywords: [] },
];

export const CARD_BY_ID = Object.fromEntries(CARD_LIBRARY.map((c) => [c.id, c]));

// Two copies of the commons, one of the giants: a 24-card deck with a curve.
const DECK_RECIPE = [
  'ashkit', 'ashkit', 'cinder', 'cinder', 'pyre', 'emberfall', 'emberfall',
  'tideglass', 'tideglass', 'brine', 'brine', 'leviathan', 'mending',
  'thornpup', 'thornpup', 'stag', 'stag', 'briar', 'overgrowth', 'overgrowth',
  'voidmoth', 'voidmoth', 'eclipse', 'gale',
];

let nextUid = 1;
export function makeCardInstance(defId) {
  const def = CARD_BY_ID[defId];
  return {
    uid: nextUid++, defId, name: def.name, suit: def.suit, kind: def.kind,
    cost: def.cost, power: def.power ?? 0, health: def.health ?? 0,
    maxHealth: def.health ?? 0, amount: def.amount ?? 0,
    keywords: def.keywords, text: def.text, art: def.art,
    fresh: false, bonusPower: 0,
  };
}

export function buildDeck() {
  return DECK_RECIPE.map(makeCardInstance);
}
