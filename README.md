# Emberfall Duel — best-card-game-20261218

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/lycann666/best-card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/lycann666/best-card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A three-lane card duel against the **Ashen Warden**. Play creatures into the
Ember, Tide and Thorn lanes, chain matching suits for +1 ATK, read the
Warden's telegraphed intent and counter it — then end your turn and watch
every lane **clash**: creatures strike each other, and an unopposed creature
hits the hero. First hero to 0♥ falls.

![Emberfall Duel mid-clash: both hands, three lanes, a chain lit](screenshots/1-cover.jpg)

## How to play

- **Click a card, then a glowing lane** (creatures) or a highlighted target
  (spells). Energy refills and grows +1 every round, up to 7.
- **Four suits, told apart by colour and shape:** ▲ Ember, ◆ Tide, ● Thorn,
  ☾ Void. Two or more of your creatures sharing a suit form a **⛓ CHAIN**,
  each gaining +1 ATK.
- **Keywords:** Surge (+2 ATK on its first clash), Pierce (overflow damage
  hits the hero), Bulwark (takes 2 less clash damage), Mend (heals your hero).
- **Spells:** Emberfall and Starfall Requiem blast any creature or hero, Wild
  Overgrowth buffs an ally +2/+2, Gale Snatch draws 2, Mending Rain heals 5.
- **The Warden's intent is shown** — the lane it eyes and the suit it will
  lead with — so every one of its turns can be read and countered. It values
  clean kills, empty lanes and completing its own chains.
- Keyboard: **1–7** select a card, **Q/W/E** play to a lane, **Enter** ends
  the turn, **R** restarts, **M** mutes, **H** opens help.
- Sound is fully synthesized with WebAudio — card snaps, clash thuds, heal
  chimes, a victory fanfare. No audio files, no network, no build step.

## Run it

Static and offline. Serve `game/` with any static server, or the bundled one:

```sh
node serve.ts --port 8097
# open http://localhost:8097/
```

Screenshot poses (deterministic): `?shot=cover`, `?shot=title`,
`?shot=victory`, `?shot=defeat` (add `&seed=N` to fix the shuffle).

## Structure

One job per file, named for what it does:

```
game/
  index.html            table layout: heroes, hands, lanes, turn box
  style.css             candlelit ash-wood table, gilt cards, juice animations
  src/
    cards.js            the 16-card pool: four suits, keywords, deck recipe
    rng.js              seeded shuffle (repeatable duels and poses)
    state.js            rules: energy, chain, spells, the lane-by-lane clash
    ai.js               the Ashen Warden: readable intent, lane scoring
    render.js           DOM cards with procedural SVG art, heroes, overlays
    effects.js          damage floaters, spark bursts, shake, confetti
    sound.js            synthesized WebAudio, no files
    shots.js            deterministic screenshot poses
    main.js             boot, mouse/keyboard input, turn flow
main.ts                 copies game/ + screenshots/, writes dossier.json
serve.ts                tiny static server for local play
vendor/makefun-game.ts  make.fun dossier library (kit copy, unchanged)
screenshots/            1280×800 captures: cover, title, victory, defeat
```

## License

MIT — see [LICENSE](LICENSE).
