// Salt & Cinder — rendering: title, the three-lane table, hands, and the end screens.
import { LANES, SUITS } from './cards.js';
import { MAX_ROUNDS, lanePower } from './rules.js';
import { isMuted } from './audio.js';

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

export function cardFace(card, opts = {}) {
  const suit = SUITS[card.suit];
  const node = el('div', 'card' + (opts.small ? ' small' : '') + (opts.selected ? ' selected' : '')
    + (opts.unaffordable ? ' unaffordable' : ''));
  node.style.setProperty('--hue', suit.hue);
  node.style.setProperty('--deep', suit.deep);
  const top = el('div', 'card-top');
  top.append(el('span', 'cost', String(card.cost)), el('span', 'suit-glyph', suit.glyph));
  node.append(top);
  node.append(el('div', 'card-art', suit.glyph));
  node.append(el('div', 'card-name', card.name));
  node.append(el('div', 'card-suit', `${suit.label} · ${card.kind === 'none' ? 'brute' : card.kind}`));
  node.append(el('div', 'card-text', card.text));
  const power = el('div', 'power', String(card.power + card.bonus));
  power.title = 'Power';
  node.append(power);
  if (opts.onClick) node.addEventListener('click', opts.onClick);
  return node;
}

function cardBack() {
  const node = el('div', 'card back small');
  node.append(el('div', 'back-mark', 'S✦C'));
  return node;
}

function lifeBar(label, side, cls) {
  const wrap = el('div', 'life ' + cls);
  wrap.append(el('span', 'life-label', label));
  const bar = el('div', 'life-track');
  const fill = el('div', 'life-fill');
  fill.style.width = Math.max(0, Math.min(100, side.life / 24 * 100)) + '%';
  bar.append(fill);
  wrap.append(bar);
  wrap.append(el('span', 'life-num', `♥ ${Math.max(0, side.life)}`));
  if (side.shield > 0) wrap.append(el('span', 'shield-num', `⛨ ${side.shield}`));
  wrap.append(el('span', 'banner-num', `⚑ ${side.banners}`));
  return wrap;
}

function laneColumn(state, laneIndex, actions) {
  const lane = LANES[laneIndex];
  const col = el('section', 'lane');
  col.style.setProperty('--sky', lane.sky);
  const foePower = lanePower(state, state.foe, laneIndex);
  const yourPower = lanePower(state, state.you, laneIndex);
  const head = el('div', 'lane-head');
  head.append(el('span', 'lane-name', lane.name));
  head.append(el('span', 'lane-score' + (foePower > yourPower ? ' losing' : yourPower > foePower ? ' winning' : ''),
    `${yourPower} — ${foePower}`));
  col.append(head);
  col.append(el('div', 'lane-note', lane.note));
  const foeRow = el('div', 'lane-row foe-row');
  for (const card of state.foe.lanes[laneIndex]) foeRow.append(cardFace(card, { small: true }));
  if (!state.foe.lanes[laneIndex].length) foeRow.append(el('div', 'lane-empty', 'Mara has played nothing here'));
  col.append(foeRow);
  col.append(el('div', 'lane-vs', yourPower === foePower ? 'even' : yourPower > foePower ? 'you lead' : 'Mara leads'));
  const yourRow = el('div', 'lane-row your-row');
  for (const card of state.you.lanes[laneIndex]) yourRow.append(cardFace(card, { small: true }));
  if (!state.you.lanes[laneIndex].length) yourRow.append(el('div', 'lane-empty', 'play a card here'));
  col.append(yourRow);
  if (state.phase === 'play' && state.selected >= 0) {
    col.classList.add('targetable');
    col.addEventListener('click', () => actions.playTo(laneIndex));
  }
  return col;
}

export function render(root, state, actions) {
  root.replaceChildren();
  if (state.phase === 'title') return renderTitle(root, actions);
  if (state.phase === 'over') return renderOver(root, state, actions);

  const table = el('main', 'table');
  const header = el('header', 'hud');
  header.append(el('div', 'brand', 'SALT & CINDER'));
  header.append(el('div', 'round-label', `Round ${state.round} of ${MAX_ROUNDS}`));
  header.append(el('div', 'energy', `Energy ${'◆'.repeat(state.you.energy)}${'◇'.repeat(Math.max(0, 8 - state.you.energy))} ${state.you.energy}`));
  const mute = el('button', 'ghost-btn', isMuted() ? 'Sound off (M)' : 'Sound on (M)');
  mute.addEventListener('click', actions.toggleMute);
  header.append(mute);
  table.append(header);

  const foeBar = el('div', 'side-bar foe-bar');
  foeBar.append(lifeBar('Mara the Tidecaller', state.foe, 'foe'));
  const foeHand = el('div', 'foe-hand');
  for (let i = 0; i < state.foe.hand.length; i++) foeHand.append(cardBack());
  foeBar.append(foeHand);
  foeBar.append(el('span', 'deck-count', `deck ${state.foe.deck.length}`));
  table.append(foeBar);
  table.append(el('div', 'intent', state.intent));

  const lanes = el('div', 'lanes');
  for (let i = 0; i < 3; i++) lanes.append(laneColumn(state, i, actions));
  table.append(lanes);

  const logBox = el('div', 'log');
  for (const line of state.log.slice(0, 2)) logBox.append(el('div', 'log-line', line));
  table.append(logBox);

  const yourBar = el('div', 'side-bar your-bar');
  yourBar.append(lifeBar('You, keeper of the lantern', state.you, 'you'));
  yourBar.append(el('span', 'deck-count', `deck ${state.you.deck.length} · discard ${state.you.discard}`));
  const endBtn = el('button', 'end-btn',
    state.phase === 'clash' ? 'Next round (Space)' : state.phase === 'foe' ? 'Mara is playing…' : 'End turn — clash! (Space)');
  endBtn.disabled = state.phase === 'foe';
  endBtn.addEventListener('click', actions.endTurn);
  yourBar.append(endBtn);
  table.append(yourBar);

  const hand = el('div', 'hand');
  state.you.hand.forEach((card, index) => {
    hand.append(cardFace(card, {
      selected: state.selected === index,
      unaffordable: card.cost > state.you.energy,
      onClick: () => actions.select(index),
    }));
  });
  if (!state.you.hand.length) hand.append(el('div', 'lane-empty', 'Your hand is empty — end the turn to draw.'));
  table.append(hand);
  table.append(el('footer', 'hint',
    'Click a card (or keys 1–8), then a lane (Q / W / E). Surge pairs, rally auras and lane tricks decide the clash; the lane winner deals the difference.'));
  root.append(table);
}

function renderTitle(root, actions) {
  const screen = el('main', 'title-screen');
  screen.append(el('div', 'title-kicker', 'A DUEL OF TIDES AND EMBERS'));
  screen.append(el('h1', 'title-name', 'SALT & CINDER'));
  screen.append(el('p', 'title-sub',
    'Three lanes. Four suits. One lantern still burning at dawn. Outplay Mara the Tidecaller: ' +
    'commit cards to Harbor, the Reef and the Tempest, read her intent, and win the clash lane by lane.'));
  const suits = el('div', 'title-suits');
  for (const suit of Object.values(SUITS)) {
    const chip = el('div', 'suit-chip');
    chip.style.setProperty('--hue', suit.hue);
    chip.append(el('span', 'suit-chip-glyph', suit.glyph), el('span', '', suit.label));
    suits.append(chip);
  }
  screen.append(suits);
  const rules = el('div', 'title-rules');
  rules.append(el('div', '', '◆ Energy grows each round — spend it on cards with readable cost and power.'));
  rules.append(el('div', '', '✦ Surge pairs and rally auras swing a lane; shields guard your 24 life.'));
  rules.append(el('div', '', '⚑ Each lane you win deals the power difference. Eight rounds, or first to zero.'));
  screen.append(rules);
  const start = el('button', 'start-btn', 'Light the lantern — duel (Enter)');
  start.addEventListener('click', actions.start);
  screen.append(start);
  root.append(screen);
}

function renderOver(root, state, actions) {
  const won = state.winner === 'you';
  const screen = el('main', 'over-screen ' + (won ? 'won' : 'lost'));
  screen.append(el('div', 'title-kicker', won ? 'THE LANTERN HOLDS' : 'THE TIDE TAKES THE LIGHT'));
  screen.append(el('h1', 'over-name', won ? 'VICTORY' : 'DEFEAT'));
  screen.append(el('p', 'title-sub', won
    ? 'Mara bows over the wet stones. The harbor bell rings your name, and the cinders settle into a warm, earned quiet.'
    : 'Mara gathers her cards without a word. The lantern gutters — but every tide that takes the light eventually gives it back.'));
  const stats = el('div', 'over-stats');
  stats.append(el('div', '', `Your life ♥ ${Math.max(0, state.you.life)} · banners ⚑ ${state.you.banners}`));
  stats.append(el('div', '', `Mara's life ♥ ${Math.max(0, state.foe.life)} · banners ⚑ ${state.foe.banners}`));
  stats.append(el('div', '', `Rounds played: ${state.round} of ${MAX_ROUNDS}`));
  screen.append(stats);
  const again = el('button', 'start-btn', 'Duel again (Enter)');
  again.addEventListener('click', actions.start);
  screen.append(again);
  root.append(screen);
}
