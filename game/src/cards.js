// Salt & Cinder — the card pool: four suits, each told apart by colour and shape.
export const SUITS = {
  cinder: { label: 'Cinder', glyph: '▲', hue: '#ff7a3c', deep: '#7a2408' },
  tide:   { label: 'Tide',   glyph: '●', hue: '#39b6ff', deep: '#0a3d66' },
  thorn:  { label: 'Thorn',  glyph: '✦', hue: '#57d977', deep: '#14532a' },
  star:   { label: 'Star',   glyph: '★', hue: '#ffd94d', deep: '#6b4d05' },
};

export const LANES = [
  { id: 'harbor',  name: 'Harbor',  note: 'Calm water. Drawn cards cost 1 less here.', sky: '#123a5e' },
  { id: 'reef',    name: 'The Reef', note: 'Sharp coral. The lane winner strikes for +2.', sky: '#0d4d42' },
  { id: 'tempest', name: 'Tempest', note: 'Wild wind. Surge cards gain +2 more.', sky: '#3a2560' },
];

// kind: surge (same-suit bonus) · shield (guards your life) · draw · strike (direct damage) · rally (buffs lane allies)
const POOL = [
  ['Ember Imp',        'cinder', 1, 2, 'surge',  'Surge +2 beside another Cinder.'],
  ['Coal Hound',       'cinder', 2, 3, 'strike', 'On play: singe the foe for 1.'],
  ['Kiln Brute',       'cinder', 4, 6, 'none',   'A walking furnace. Nothing subtle.'],
  ['Ash Dancer',       'cinder', 2, 2, 'draw',   'On play: draw a card.'],
  ['Magma Herald',     'cinder', 5, 5, 'rally',  'Allies here gain +1 power.'],
  ['Cinder Phoenix',   'cinder', 6, 8, 'surge',  'Surge +2 beside another Cinder.'],
  ['Tide Sprite',      'tide',   1, 2, 'draw',   'On play: draw a card.'],
  ['Harbor Guard',     'tide',   2, 3, 'shield', 'Shield: guards 3 of your life.'],
  ['Reef Serpent',     'tide',   3, 5, 'none',   'It counts the ships it has sunk.'],
  ['Mist Caller',      'tide',   3, 3, 'rally',  'Allies here gain +1 power.'],
  ['Deep Leviathan',   'tide',   6, 9, 'none',   'The tide, given teeth.'],
  ['Pearl Oracle',     'tide',   4, 4, 'draw',   'On play: draw a card.'],
  ['Thorn Sprite',     'thorn',  1, 2, 'surge',  'Surge +2 beside another Thorn.'],
  ['Briar Wolf',       'thorn',  2, 4, 'none',   'It hunts by the smell of rain.'],
  ['Root Warden',      'thorn',  3, 4, 'shield', 'Shield: guards 3 of your life.'],
  ['Venom Bloom',      'thorn',  3, 3, 'strike', 'On play: sting the foe for 2.'],
  ['Ancient Treant',   'thorn',  6, 8, 'shield', 'Shield: guards 3 of your life.'],
  ['Grove Singer',     'thorn',  4, 4, 'rally',  'Allies here gain +1 power.'],
  ['Star Moth',        'star',   1, 1, 'draw',   'On play: draw a card.'],
  ['Comet Rider',      'star',   3, 4, 'strike', 'On play: scorch the foe for 2.'],
  ['Moon Sphinx',      'star',   4, 5, 'surge',  'Surge +2 beside another Star.'],
  ['Dawn Paladin',     'star',   4, 5, 'shield', 'Shield: guards 3 of your life.'],
  ['Nebula Giant',     'star',   7, 10, 'none',  'A constellation that learned to walk.'],
  ['Aurora Weaver',    'star',   5, 5, 'rally',  'Allies here gain +1 power.'],
];

let nextId = 1;
export function makeCard(row) {
  const [name, suit, cost, power, kind, text] = row;
  return { id: nextId++, name, suit, cost, power, kind, text, bonus: 0 };
}

export function buildDeck(rng) {
  const deck = [];
  for (const row of POOL) { deck.push(makeCard(row)); deck.push(makeCard(row)); }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardByName(name) {
  return makeCard(POOL.find((row) => row[0] === name));
}
