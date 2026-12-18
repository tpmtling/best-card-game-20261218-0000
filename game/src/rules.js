// Salt & Cinder — duel state, lane power, the opponent's readable plan, and the clash.
import { LANES, buildDeck } from './cards.js';

export const MAX_ROUNDS = 8;
export const LANE_CAP = 3;

export function newDuel(rng) {
  const side = () => ({
    life: 24, shield: 0, energy: 0, banners: 0,
    deck: buildDeck(rng), hand: [], lanes: [[], [], []], discard: 0,
  });
  const state = {
    rng, round: 1, phase: 'title', selected: -1, log: [],
    you: side(), foe: side(), winner: null, clash: null,
    intent: 'Mara the Tidecaller is studying the lanes…',
  };
  for (let i = 0; i < 5; i++) { draw(state.you); draw(state.foe); }
  return state;
}

export function draw(side) {
  if (side.deck.length && side.hand.length < 8) side.hand.push(side.deck.pop());
}

export function energyForRound(round) { return Math.min(3 + round, 8); }

export function startRound(state) {
  state.phase = 'play';
  state.selected = -1;
  state.clash = null;
  for (const side of [state.you, state.foe]) {
    side.energy = energyForRound(state.round);
    side.shield = 0;
  }
  state.intent = planIntent(state);
  log(state, `Round ${state.round} — ${energyForRound(state.round)} energy. Play cards, then end your turn.`);
}

function log(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 4);
}

// Power of one lane for one side, counting surge pairs, rally auras and the Tempest wind.
export function lanePower(state, side, laneIndex) {
  const cards = side.lanes[laneIndex];
  let total = 0;
  for (const card of cards) {
    total += card.power + card.bonus;
    if (card.kind === 'surge' && cards.some((c) => c !== card && c.suit === card.suit)) {
      total += laneIndex === 2 ? 4 : 2;
    }
    if (card.kind === 'rally') total += cards.length - 1;
  }
  return total;
}

export function canPlay(state, side, card, laneIndex) {
  return side.energy >= card.cost && side.lanes[laneIndex].length < LANE_CAP;
}

export function playCard(state, side, handIndex, laneIndex) {
  const card = side.hand[handIndex];
  if (!card || !canPlay(state, side, card, laneIndex)) return null;
  side.hand.splice(handIndex, 1);
  side.energy -= card.cost;
  side.lanes[laneIndex].push(card);
  if (card.kind === 'draw') draw(side);
  if (card.kind === 'shield') side.shield += 3;
  if (card.kind === 'strike') {
    const other = side === state.you ? state.foe : state.you;
    hurt(other, card.cost >= 3 ? 2 : 1);
  }
  return card;
}

function hurt(side, amount) {
  const blocked = Math.min(side.shield, amount);
  side.shield -= blocked;
  side.life -= amount - blocked;
  return amount - blocked;
}

// Mara's plan is shown before she acts, so every loss can be read and countered.
export function planIntent(state) {
  let weakest = 0;
  for (let i = 1; i < 3; i++) {
    if (lanePower(state, state.foe, i) < lanePower(state, state.foe, weakest)) weakest = i;
  }
  const suits = {};
  for (const card of state.foe.hand) suits[card.suit] = (suits[card.suit] || 0) + 1;
  const bestSuit = Object.entries(suits).sort((a, b) => b[1] - a[1])[0];
  const suitName = bestSuit ? bestSuit[0][0].toUpperCase() + bestSuit[0].slice(1) : 'Tide';
  return `Mara's intent: reinforce ${LANES[weakest].name}, leaning on ${suitName} cards.`;
}

// The opponent spends its energy where the lane is closest, favouring surge pairs.
export function foeTurn(state) {
  const moves = [];
  let guard = 12;
  while (guard-- > 0) {
    let best = null;
    state.foe.hand.forEach((card, handIndex) => {
      for (let lane = 0; lane < 3; lane++) {
        if (!canPlay(state, state.foe, card, lane)) continue;
        const mine = lanePower(state, state.foe, lane);
        const yours = lanePower(state, state.you, lane);
        let score = card.power * 2 - card.cost;
        if (card.kind === 'surge' && state.foe.lanes[lane].some((c) => c.suit === card.suit)) score += 5;
        if (mine <= yours && mine + card.power > yours) score += 6; // flip a losing lane
        if (mine > yours + 4) score -= 4; // do not overcommit a won lane
        if (card.kind === 'shield' && state.foe.life < 10) score += 3;
        if (!best || score > best.score) best = { handIndex, lane, score };
      }
    });
    if (!best || best.score < 0) break;
    const card = playCard(state, state.foe, best.handIndex, best.lane);
    if (!card) break;
    moves.push({ card, lane: best.lane });
  }
  return moves;
}

// All three lanes clash at once; the winner of each deals the difference (Reef: +2).
export function resolveClash(state) {
  const rows = [];
  for (let lane = 0; lane < 3; lane++) {
    const yours = lanePower(state, state.you, lane);
    const theirs = lanePower(state, state.foe, lane);
    let text = `${LANES[lane].name} holds even, ${yours}–${theirs}.`;
    if (yours !== theirs) {
      const diff = Math.abs(yours - theirs) + (lane === 1 ? 2 : 0);
      if (yours > theirs) {
        const dealt = hurt(state.foe, diff);
        state.you.banners += 1;
        text = `${LANES[lane].name} is yours ${yours}–${theirs}: Mara takes ${dealt}.`;
      } else {
        const dealt = hurt(state.you, diff);
        state.foe.banners += 1;
        text = `${LANES[lane].name} falls ${yours}–${theirs}: you take ${dealt}.`;
      }
    }
    rows.push({ lane, yours, theirs, text });
    log(state, text);
  }
  state.clash = rows;
  for (const side of [state.you, state.foe]) {
    side.discard += side.lanes.flat().length;
    side.lanes = [[], [], []];
    draw(side); draw(side);
  }
  if (state.foe.life <= 0 || state.you.life <= 0 || state.round >= MAX_ROUNDS) {
    state.winner = state.you.life === state.foe.life
      ? (state.you.banners >= state.foe.banners ? 'you' : 'foe')
      : (state.you.life > state.foe.life ? 'you' : 'foe');
    state.phase = 'over';
  } else {
    state.round += 1;
    state.phase = 'clash';
  }
  return rows;
}
