// Ashen Banner — shared constants: board size, terrain, unit classes, colours.
// One job: every number the rest of the game agrees on lives here.

export const TILE = 64;
export const COLS = 12;
export const ROWS = 8;
export const BOARD_X = 24;
export const BOARD_Y = 136;
export const CANVAS_W = 1280;
export const CANVAS_H = 800;

/** Terrain keyed by the character used in a map string. */
export const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, defense: 0, rangedDefense: 0, blocksSight: false, passable: true },
  ',': { name: 'Road', cost: 1, defense: 0, rangedDefense: 0, blocksSight: false, passable: true },
  '=': { name: 'Bridge', cost: 1, defense: 0, rangedDefense: 0, blocksSight: false, passable: true },
  T: { name: 'Forest', cost: 2, defense: 0, rangedDefense: 2, blocksSight: false, passable: true },
  '^': { name: 'High ground', cost: 2, defense: 1, rangedDefense: 0, blocksSight: false, passable: true, attackBonus: 2 },
  '~': { name: 'River', cost: 2, defense: 0, rangedDefense: 0, blocksSight: false, passable: true },
  '#': { name: 'Rock', cost: Infinity, defense: 0, rangedDefense: 0, blocksSight: true, passable: false },
};

/** Unit classes. `side` is 'player' or 'enemy'. */
export const CLASSES = {
  vanguard: {
    name: 'Vanguard', side: 'player', hp: 34, move: 4, attack: 9, range: 1, defense: 2, speed: 6,
    ability: { name: 'Shield Bash', desc: 'Smash an adjacent foe for 5 damage and stun it for a turn.', cooldown: 3, kind: 'bash', range: 1 },
    blurb: 'Holds the line. High health, heavy armour.',
  },
  ranger: {
    name: 'Ranger', side: 'player', hp: 22, move: 5, attack: 7, range: 3, defense: 0, speed: 8,
    ability: { name: 'Piercing Shot', desc: 'A shot down a row or column, hitting every foe in its path for 8.', cooldown: 3, kind: 'line', range: 4 },
    blurb: 'Long reach. Weak up close, deadly at range.',
  },
  arcanist: {
    name: 'Arcanist', side: 'player', hp: 18, move: 4, attack: 8, range: 3, defense: 0, speed: 7,
    ability: { name: 'Ember Burst', desc: 'Blast a 3x3 area up to 3 tiles away for 7 damage.', cooldown: 3, kind: 'burst', range: 3 },
    blurb: 'Area damage. Fragile — keep her guarded.',
  },
  cleric: {
    name: 'Cleric', side: 'player', hp: 24, move: 4, attack: 5, range: 2, defense: 0, speed: 5,
    ability: { name: 'Mend', desc: 'Restore 12 health to an ally within 3 tiles.', cooldown: 2, kind: 'heal', range: 3 },
    blurb: 'Keeps the squad standing. No squad, no victory.',
  },
  grunt: {
    name: 'Ash Grunt', side: 'enemy', hp: 16, move: 4, attack: 6, range: 1, defense: 0, speed: 5,
    ability: null, blurb: 'A cinder-born foot soldier.',
  },
  skirmisher: {
    name: 'Ash Skirmisher', side: 'enemy', hp: 14, move: 5, attack: 6, range: 2, defense: 0, speed: 7,
    ability: null, blurb: 'Fast, throws jagged shards from two tiles out.',
  },
  hexer: {
    name: 'Ash Hexer', side: 'enemy', hp: 16, move: 3, attack: 7, range: 3, defense: 0, speed: 6,
    ability: { name: 'Cinder Hex', desc: 'Hex a foe for 6 damage and weaken its next attack by 2.', cooldown: 3, kind: 'hex', range: 3 },
    blurb: 'Curses from afar. Kill it first.',
  },
  brute: {
    name: 'Ash Brute', side: 'enemy', hp: 42, move: 3, attack: 11, range: 1, defense: 3, speed: 4,
    ability: { name: 'Slam', desc: 'A crushing blow for 14 damage.', cooldown: 3, kind: 'slam', range: 1 },
    blurb: 'A walking wall of slag. Do not let it reach your back line.',
  },
};

/** Palette: ember golds and ash blues, readable at a glance. */
export const COLORS = {
  player: '#2fa8a0',
  playerDark: '#1d6f6a',
  enemy: '#c6453c',
  enemyDark: '#8c2f28',
  boardA: '#7da05c',
  boardB: '#759653',
  forest: '#3f6b34',
  hill: '#8a6f4d',
  water: '#3f7ea6',
  rock: '#6b6f75',
  road: '#a08b62',
  move: 'rgba(64, 164, 255, 0.45)',
  attack: 'rgba(230, 60, 50, 0.45)',
  heal: 'rgba(90, 220, 130, 0.45)',
  ability: 'rgba(255, 190, 60, 0.5)',
  select: '#ffd34d',
  hover: 'rgba(255, 255, 255, 0.35)',
  panel: '#20242c',
  panelEdge: '#3a4150',
  ink: '#eef1f5',
  dim: '#9aa3b2',
  gold: '#ffd34d',
};
