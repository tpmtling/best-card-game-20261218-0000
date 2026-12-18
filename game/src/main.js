// Salt & Cinder — entry point: input, turn flow, and deterministic screenshot scenes.
import { cardByName } from './cards.js';
import { foeTurn, newDuel, playCard, resolveClash, startRound } from './rules.js';
import { render } from './render.js';
import { isMuted, playSound, setMuted } from './audio.js';

const root = document.getElementById('app');
let seed = 20261218;
const rng = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

let state = newDuel(rng);
const draw = () => render(root, state, actions);

const actions = {
  start() {
    seed = (Date.now() % 100000000) + 7;
    state = newDuel(rng);
    startRound(state);
    playSound('play');
    draw();
  },
  select(index) {
    if (state.phase !== 'play') return;
    state.selected = state.selected === index ? -1 : index;
    playSound('select');
    draw();
  },
  playTo(laneIndex) {
    if (state.phase !== 'play' || state.selected < 0) return;
    const card = playCard(state, state.you, state.selected, laneIndex);
    if (card) {
      state.selected = -1;
      playSound('play');
      state.log.unshift(`You play ${card.name} — power ${card.power}, cost ${card.cost}.`);
      state.log = state.log.slice(0, 4);
    }
    draw();
  },
  endTurn() {
    if (state.phase === 'clash') { startRound(state); draw(); return; }
    if (state.phase !== 'play') return;
    state.phase = 'foe';
    state.selected = -1;
    draw();
    const moves = foeTurn(state);
    moves.forEach((move, i) => {
      setTimeout(() => {
        playSound('foe');
        state.log.unshift(`Mara plays ${move.card.name} (power ${move.card.power}).`);
        state.log = state.log.slice(0, 4);
        draw();
      }, 350 * (i + 1));
    });
    setTimeout(() => {
      playSound('clash');
      resolveClash(state);
      if (state.phase === 'over') playSound(state.winner === 'you' ? 'win' : 'loss');
      draw();
    }, 350 * (moves.length + 1) + 250);
  },
  toggleMute() {
    setMuted(!isMuted());
    draw();
  },
};

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') return actions.toggleMute();
  if (state.phase === 'title' || state.phase === 'over') {
    if (key === 'enter' || key === ' ') actions.start();
    return;
  }
  if (key === ' ') { event.preventDefault(); actions.endTurn(); }
  if (key >= '1' && key <= '8') actions.select(Number(key) - 1);
  const laneKeys = { q: 0, w: 1, e: 2 };
  if (key in laneKeys) actions.playTo(laneKeys[key]);
});

// Screenshot scenes (?shot=table|title|win|loss): real game states, arranged for the camera.
function stageTable() {
  startRound(state);
  state.round = 4;
  state.you.life = 17; state.foe.life = 13;
  state.you.banners = 3; state.foe.banners = 2;
  state.you.energy = 3; state.foe.energy = 1;
  state.you.lanes = [
    [cardByName('Harbor Guard'), cardByName('Tide Sprite')],
    [cardByName('Ember Imp'), cardByName('Ash Dancer')],
    [cardByName('Moon Sphinx')],
  ];
  state.foe.lanes = [
    [cardByName('Reef Serpent')],
    [cardByName('Briar Wolf'), cardByName('Thorn Sprite')],
    [cardByName('Comet Rider'), cardByName('Star Moth')],
  ];
  state.you.hand = ['Cinder Phoenix', 'Root Warden', 'Aurora Weaver', 'Coal Hound', 'Pearl Oracle'].map(cardByName);
  state.selected = 0;
  state.intent = "Mara's intent: reinforce Harbor, leaning on Tide cards. Counter her surge pair on the Reef.";
  state.log = ['Round 4 — Mara leads the Reef 8–6 on her Thorn surge; your Cinder pair is one card from answering.',
    'Mara played Comet Rider into the Tempest last turn.'];
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'table') stageTable();
if (shot === 'win' || shot === 'loss') {
  stageTable();
  state.phase = 'over';
  state.round = 7;
  state.winner = shot === 'win' ? 'you' : 'foe';
  state.you.life = shot === 'win' ? 9 : 0;
  state.foe.life = shot === 'win' ? 0 : 11;
  state.you.banners = shot === 'win' ? 9 : 5;
  state.foe.banners = shot === 'win' ? 6 : 10;
}
draw();
window.__shotReady = true;
