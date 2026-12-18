// Drawing only: game state in, DOM out. Cards are crisp DOM (readable at
// thumbnail size) with procedural SVG art per creature; heroes are painted
// SVG portraits. main.js owns input and turn flow and re-renders on change.
import { LANES, SUITS } from './cards.js';
import { chainSuits, effectivePower } from './state.js';

const INK = '#160a26';
const ART = {
  fox: '<path d="M38 92 L66 58 L58 34 L78 50 L104 44 L128 30 L126 56 L152 74 L176 70 L156 92 L118 96 L96 108 L72 96 Z"/><circle cx="112" cy="58" r="5" fill="#ffd23e"/><path d="M38 92 Q10 84 22 58 Q34 82 52 84Z"/>',
  golem: '<path d="M62 108 L58 62 L76 40 L124 40 L142 62 L138 108 L112 108 L108 84 L92 84 L88 108Z"/><circle cx="88" cy="58" r="6" fill="#ffd23e"/><circle cx="112" cy="58" r="6" fill="#ffd23e"/><path d="M58 62 L30 84 L44 96 L62 80Z M142 62 L170 84 L156 96 L138 80Z"/>',
  roc: '<path d="M96 62 Q48 20 14 26 Q44 44 40 58 Q66 52 84 74Z"/><path d="M112 62 Q156 18 190 24 Q162 44 168 58 Q140 50 122 74Z"/><ellipse cx="104" cy="76" rx="17" ry="30"/><circle cx="104" cy="42" r="14"/><path d="M116 44 L140 52 L116 60Z"/><circle cx="108" cy="40" r="4" fill="#ffd23e"/><path d="M92 104 L104 88 L116 104 L108 116 L100 116Z"/>',
  meteor: '<circle cx="138" cy="84" r="26"/><path d="M122 66 L40 14 L84 22 L58 8 L118 44Z" opacity=".75"/><path d="M20 108 Q70 92 120 104 T196 100 L196 120 L20 120Z"/>',
  serpent: '<path d="M24 96 Q60 60 96 88 T172 66 L172 84 Q128 112 92 102 T24 110Z"/><path d="M150 44 Q176 40 182 62 Q168 78 150 70 Q138 56 150 44Z"/><circle cx="164" cy="56" r="5" fill="#bffcff"/><path d="M60 78 L74 52 L88 78Z M104 84 L118 58 L132 84Z"/>',
  caller: '<circle cx="100" cy="42" r="20"/><path d="M72 108 Q76 66 100 62 Q124 66 128 108Z"/><path d="M128 70 L162 34 L170 42 L140 82Z"/><circle cx="168" cy="32" r="9" fill="#bffcff"/><path d="M30 104 Q60 92 90 102 T170 100 L170 112 L30 112Z" opacity=".8"/>',
  leviathan: '<path d="M14 84 Q70 44 132 62 Q176 74 190 52 L186 92 Q120 116 52 104 Q18 98 14 84Z"/><circle cx="162" cy="72" r="6" fill="#bffcff"/><path d="M60 62 L78 34 L96 60Z M104 60 L120 38 L134 62Z"/><path d="M30 108 Q80 96 130 106 T196 104 L196 120 L30 120Z" opacity=".7"/>',
  rain: '<ellipse cx="100" cy="40" rx="52" ry="24"/><g stroke="#bffcff" stroke-width="6" stroke-linecap="round"><path d="M58 72 L50 96"/><path d="M92 76 L84 104"/><path d="M126 72 L118 96"/><path d="M152 66 L146 86"/></g>',
  pup: '<path d="M52 100 L58 70 L44 50 L68 58 L96 54 L118 40 L122 64 L146 78 L168 74 L150 100 L116 102 L100 112 L78 102Z"/><circle cx="108" cy="66" r="5" fill="#d8ffd0"/><path d="M70 58 Q64 34 82 26 Q84 48 78 60Z M96 54 Q98 30 116 28 Q112 50 104 58Z"/>',
  stag: '<path d="M36 78 Q40 58 74 56 L118 58 Q128 44 142 40 L166 48 L150 64 Q140 70 136 80 L140 110 L126 110 L120 86 L70 88 L62 110 L48 110 L52 86 Q36 88 36 78Z"/><path d="M142 42 Q132 16 108 10 M148 42 Q158 14 182 10 M126 24 L114 8 M164 24 L176 8" stroke="#160a26" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="150" cy="52" r="4.5" fill="#d8ffd0"/><path d="M36 72 L20 60 L34 56Z"/>',
  ancient: '<path d="M92 112 L96 70 L70 52 L84 44 L98 58 L102 30 L112 56 L130 40 L140 50 L112 70 L114 112Z"/><circle cx="66" cy="40" r="24"/><circle cx="104" cy="24" r="28"/><circle cx="140" cy="42" r="22"/><circle cx="96" cy="80" r="5" fill="#d8ffd0"/><circle cx="112" cy="80" r="5" fill="#d8ffd0"/>',
  vines: '<path d="M30 112 Q50 60 34 24 M100 112 Q88 56 108 16 M168 112 Q150 62 170 26" stroke="#160a26" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="40" cy="52" r="13"/><circle cx="102" cy="66" r="15"/><circle cx="162" cy="54" r="13"/><circle cx="72" cy="30" r="10"/><circle cx="134" cy="34" r="10"/>',
  moth: '<ellipse cx="62" cy="62" rx="44" ry="26" transform="rotate(-24 62 62)"/><ellipse cx="138" cy="62" rx="44" ry="26" transform="rotate(24 138 62)"/><ellipse cx="100" cy="72" rx="13" ry="34"/><circle cx="58" cy="56" r="9" fill="#e9d5ff"/><circle cx="142" cy="56" r="9" fill="#e9d5ff"/><path d="M94 40 Q82 18 64 14 M106 40 Q118 18 136 14" stroke="#160a26" stroke-width="6" fill="none" stroke-linecap="round"/>',
  knight: '<path d="M78 112 L82 62 L100 44 L118 62 L122 112 L106 112 L102 86 L96 86 L92 112Z"/><path d="M84 44 Q100 18 116 44 L112 58 L88 58Z"/><path d="M96 30 Q118 8 140 16 Q120 26 104 40Z"/><path d="M122 66 L158 44 L166 54 L132 82Z"/><rect x="90" y="48" width="20" height="6" fill="#e9d5ff"/>',
  starfall: '<path d="M100 8 L112 44 L150 44 L120 66 L132 104 L100 80 L68 104 L80 66 L50 44 L88 44Z"/><circle cx="36" cy="30" r="5" fill="#e9d5ff"/><circle cx="168" cy="26" r="6" fill="#e9d5ff"/><circle cx="178" cy="88" r="4" fill="#e9d5ff"/><circle cx="24" cy="84" r="4" fill="#e9d5ff"/>',
  gale: '<path d="M24 44 Q110 20 158 44 Q186 58 168 78 Q154 92 140 78 Q128 66 142 54 Q96 40 24 58Z"/><path d="M34 88 Q104 68 150 88 Q172 98 158 110 Q146 118 138 106 Q100 94 34 100Z" opacity=".8"/>',
};

export function cardArtSvg(card) {
  const stars = '<circle cx="26" cy="22" r="3" fill="rgba(255,255,255,.75)"/>' +
    '<circle cx="172" cy="18" r="2.5" fill="rgba(255,255,255,.6)"/>' +
    '<circle cx="150" cy="38" r="2" fill="rgba(255,255,255,.5)"/>';
  return `<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    `${stars}<g fill="${INK}">${ART[card.art] ?? ART.moth}</g></svg>`;
}

export function heroPortraitSvg(who) {
  if (who === 'warden') {
    return `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#2a1245"/>` +
      `<path d="M50 6 L78 30 L74 78 Q50 96 26 78 L22 30Z" fill="#3d1a63"/>` +
      `<path d="M50 14 L68 32 L65 70 Q50 82 35 70 L32 32Z" fill="#160a26"/>` +
      `<circle cx="41" cy="46" r="5" fill="#ffb03a"/><circle cx="59" cy="46" r="5" fill="#ffb03a"/>` +
      `<path d="M38 66 Q50 58 62 66" stroke="#ffb03a" stroke-width="4" fill="none" stroke-linecap="round"/>` +
      `<path d="M22 30 L8 12 L30 20Z M78 30 L92 12 L70 20Z" fill="#8a6420"/></svg>`;
  }
  return `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#123526"/>` +
    `<circle cx="50" cy="40" r="22" fill="#f0c297"/>` +
    `<path d="M28 38 Q30 12 50 12 Q72 12 72 40 Q62 24 50 26 Q36 26 28 38Z" fill="#5c2e0e"/>` +
    `<circle cx="42" cy="42" r="3.4" fill="#241203"/><circle cx="58" cy="42" r="3.4" fill="#241203"/>` +
    `<path d="M42 54 Q50 60 58 54" stroke="#8a4a1e" stroke-width="3.4" fill="none" stroke-linecap="round"/>` +
    `<path d="M22 100 Q28 70 50 68 Q72 70 78 100Z" fill="#b45309"/>` +
    `<path d="M50 68 L42 84 L50 96 L58 84Z" fill="#ffd23e"/></svg>`;
}

/** One card element. opts: {power shown, chained, keyHint, classes[]} */
export function cardElement(card, opts = {}) {
  const el = document.createElement('div');
  el.className = `card suit-${card.suit} ${(opts.classes ?? []).join(' ')}`;
  el.dataset.uid = card.uid;
  const power = opts.power ?? card.power;
  const buffed = power > card.power;
  const wounded = card.health < card.maxHealth;
  el.innerHTML =
    `<div class="cost">${card.cost}</div>` +
    `<div class="suit-tag">${SUITS[card.suit].icon} ${SUITS[card.suit].name}</div>` +
    (opts.keyHint ? `<div class="key-hint">${opts.keyHint}</div>` : '') +
    `<div class="art">${cardArtSvg(card)}</div>` +
    `<div class="card-name">${card.name}</div>` +
    `<div class="card-text">${card.text}</div>` +
    (opts.chained ? '<div class="chain-tag">⛓ CHAIN +1 ATK</div>' : '') +
    (card.kind === 'creature'
      ? `<div class="stats"><div class="stat power${buffed ? ' buffed' : ''}">${power}<small>ATK</small></div>` +
        `<div class="stat health${wounded ? ' wounded' : ''}">${card.health}♥</div></div>`
      : '');
  el.title = `${card.name} — ${card.text}`;
  return el;
}

function heroElement(el, state, sideName, label) {
  const side = state[sideName];
  el.innerHTML =
    `<div class="portrait">${heroPortraitSvg(sideName)}</div>` +
    `<div class="hero-name">${label}</div>` +
    `<div class="hp">♥ ${Math.max(0, side.hp)}<small>/${side.maxHp}</small></div>` +
    `<div class="hp-bar"><div class="hp-fill" style="width:${Math.max(0, side.hp / side.maxHp * 100)}%"></div></div>`;
}

/**
 * Paint the whole table. ui: {selected (hand index|null), playableLanes:Set,
 * targetable:Set of "lane:side"|"hero:side", justPlayedUid, busy}
 */
export function renderTable(state, ui, intent) {
  document.getElementById('round-label').textContent = `ROUND ${state.round}`;
  document.getElementById('score-label').textContent = `★ ${state.score}`;
  heroElement(document.getElementById('warden-hero'), state, 'warden', 'ASHEN WARDEN');
  heroElement(document.getElementById('player-hero'), state, 'player', 'YOU · EMBER DUELIST');
  document.getElementById('warden-hero').classList.toggle('targetable', ui.targetable.has('hero:warden'));
  document.getElementById('player-hero').classList.toggle('targetable', ui.targetable.has('hero:player'));

  const intentEl = document.getElementById('intent');
  intentEl.innerHTML = state.phase === 'over'
    ? '<div class="intent-title">✦ THE DUEL IS DONE</div><div class="intent-body">The ash settles over the table.</div>'
    : `<div class="intent-title">👁 WARDEN'S INTENT</div><div class="intent-body">${intent.text}</div>`;

  const backs = document.getElementById('warden-hand');
  backs.innerHTML = '';
  state.warden.hand.forEach((_, i) => {
    const back = document.createElement('div');
    back.className = 'card-back';
    const mid = (state.warden.hand.length - 1) / 2;
    back.style.transform = `rotate(${(i - mid) * 5}deg) translateY(${Math.abs(i - mid) * 5}px)`;
    backs.appendChild(back);
  });

  const lanesEl = document.getElementById('lanes');
  lanesEl.innerHTML = '';
  const playerChain = chainSuits(state, 'player');
  const wardenChain = chainSuits(state, 'warden');
  state.lanes.forEach((lane, i) => {
    const laneEl = document.createElement('div');
    laneEl.className = `lane lane-${LANES[i].suit}${ui.playableLanes.has(i) ? ' playable' : ''}`;
    laneEl.dataset.lane = i;
    const slot = (sideName) => {
      const card = lane[sideName];
      const slotEl = document.createElement('div');
      slotEl.className = `slot ${sideName}-slot${card ? '' : ' empty'}`;
      slotEl.dataset.lane = i;
      slotEl.dataset.side = sideName;
      if (card) {
        const chained = (sideName === 'player' ? playerChain : wardenChain).has(card.suit);
        const classes = [];
        if (ui.targetable.has(`${i}:${sideName}`)) classes.push('targetable');
        if (ui.justPlayedUid === card.uid) classes.push('just-played');
        slotEl.appendChild(cardElement(card, {
          power: effectivePower(state, sideName, card), chained, classes,
        }));
      } else {
        slotEl.textContent = LANES[i].icon;
      }
      return slotEl;
    };
    laneEl.append(slot('warden'));
    const name = document.createElement('div');
    name.className = 'lane-name';
    name.textContent = `${LANES[i].icon} ${LANES[i].name}`;
    laneEl.append(name);
    if (i < 2) {
      const vs = document.createElement('div');
      vs.className = 'vs-badge';
      vs.textContent = 'VS';
      laneEl.append(vs);
    }
    laneEl.append(slot('player'));
    lanesEl.append(laneEl);
  });

  const handEl = document.getElementById('player-hand');
  handEl.innerHTML = '';
  state.player.hand.forEach((card, i) => {
    const affordable = card.cost <= state.player.energy && state.phase === 'play' && !ui.busy;
    const classes = [affordable ? 'affordable' : 'unaffordable'];
    if (ui.selected === i) classes.push('selected');
    const el = cardElement(card, { classes, keyHint: i + 1 });
    const mid = (state.player.hand.length - 1) / 2;
    el.style.transform = `rotate(${(i - mid) * 3.4}deg) translateY(${Math.abs(i - mid) * 7}px)`;
    el.dataset.handIndex = i;
    handEl.appendChild(el);
  });

  const energyEl = document.getElementById('energy');
  energyEl.innerHTML = '';
  for (let i = 0; i < state.player.maxEnergy; i++) {
    const gem = document.createElement('div');
    gem.className = `gem${i < state.player.energy ? '' : ' spent'}`;
    energyEl.appendChild(gem);
  }
  const num = document.createElement('span');
  num.className = 'energy-num';
  num.textContent = `${state.player.energy}/${state.player.maxEnergy} ⚡`;
  energyEl.appendChild(num);

  const endBtn = document.getElementById('end-turn');
  endBtn.disabled = state.phase !== 'play' || ui.busy;
  endBtn.firstChild.textContent = state.phase === 'warden' ? 'WARDEN…' : 'END TURN';
  document.getElementById('deck-label').textContent =
    `🂠 your deck ${state.player.deck.length} · warden deck ${state.warden.deck.length}`;
}

/** Title screen: name, the three rules that teach the duel, showcase cards. */
export function showTitleOverlay(showcaseCards, onStart) {
  const overlay = document.getElementById('overlay');
  overlay.className = 'open';
  overlay.innerHTML =
    '<div class="panel">' +
    '<h1>EMBERFALL<br>DUEL</h1>' +
    '<div class="subtitle">Out-duel the Ashen Warden across three lanes of fire, tide and thorn.</div>' +
    '<div class="showcase"></div>' +
    '<div class="rules">' +
    '<div class="rule-card"><b>① PLAY A CARD</b><span>Click a card, then a glowing lane. Energy grows every round.</span></div>' +
    '<div class="rule-card"><b>② READ THE WARDEN</b><span>Its intent is shown — counter the lane it eyes, chain matching suits for +1 ATK.</span></div>' +
    '<div class="rule-card"><b>③ CLASH!</b><span>End your turn: creatures strike, empty lanes hit the hero. First to 0♥ falls.</span></div>' +
    '</div>' +
    '<button class="big-btn" id="start-btn">✦ START THE DUEL</button>' +
    '<div class="fine">Mouse or keys 1–7 · Q/W/E lanes · Enter end turn · R restart · M sound</div>' +
    '</div>';
  const showcase = overlay.querySelector('.showcase');
  showcaseCards.forEach((card, i) => {
    const el = cardElement(card, {});
    el.style.transform = `rotate(${(i - (showcaseCards.length - 1) / 2) * 6}deg)`;
    showcase.appendChild(el);
  });
  overlay.querySelector('#start-btn').addEventListener('click', onStart);
}

/** Victory / defeat screen over the final table, with the duel's numbers. */
export function showEndOverlay(state, onRestart) {
  const won = state.winner === 'player';
  const overlay = document.getElementById('overlay');
  overlay.className = 'open';
  overlay.innerHTML =
    '<div class="panel">' +
    `<h1 class="${won ? '' : 'defeat'}">${won ? '★ VICTORY ★' : '☠ DEFEAT ☠'}</h1>` +
    `<div class="subtitle">${won
      ? 'The Ashen Warden crumbles — the ember crown is yours.'
      : 'Your ember gutters out. The Warden keeps the ash throne… this time.'}</div>` +
    '<div class="final-stats">' +
    `<div><b>★ ${state.score}</b><span>SCORE</span></div>` +
    `<div><b>${state.round}</b><span>ROUNDS</span></div>` +
    `<div><b>${state.slain}</b><span>CREATURES SLAIN</span></div>` +
    `<div><b>♥ ${Math.max(0, state.player.hp)}</b><span>YOUR HEALTH</span></div>` +
    '</div>' +
    '<button class="big-btn" id="again-btn">↻ DUEL AGAIN</button>' +
    '<div class="fine">Press R or Enter to shuffle up a fresh duel</div>' +
    '</div>';
  overlay.querySelector('#again-btn').addEventListener('click', onRestart);
}

export function showHelpOverlay(onClose) {
  const overlay = document.getElementById('overlay');
  overlay.className = 'open';
  overlay.innerHTML =
    '<div class="panel"><h1 style="font-size:52px">HOW TO DUEL</h1>' +
    '<div class="rules" style="flex-wrap:wrap">' +
    '<div class="rule-card"><b>LANES &amp; CLASH</b><span>One creature per lane per side. At clash both strike at once; an unopposed creature hits the hero for its ATK.</span></div>' +
    '<div class="rule-card"><b>⛓ CHAIN</b><span>Two or more of your creatures sharing a suit each gain +1 ATK. Suits: ▲ Ember, ◆ Tide, ● Thorn, ☾ Void.</span></div>' +
    '<div class="rule-card"><b>KEYWORDS</b><span>Surge +2 ATK first clash · Pierce overflow hits hero · Bulwark takes 2 less · Mend heals your hero.</span></div>' +
    '<div class="rule-card"><b>ENERGY &amp; CARDS</b><span>Energy refills and grows +1 each round (max 7). Draw 1 a round; an empty deck burns fatigue damage.</span></div>' +
    '</div><button class="big-btn" id="close-btn">BACK TO THE DUEL</button></div>';
  overlay.querySelector('#close-btn').addEventListener('click', onClose);
}

export function hideOverlay() {
  const overlay = document.getElementById('overlay');
  overlay.className = '';
  overlay.innerHTML = '';
}
