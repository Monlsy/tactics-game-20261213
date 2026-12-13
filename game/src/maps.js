// Ashen Banner — the three maps of the campaign.
// One job: terrain strings and starting squads. Terrain characters are the
// keys of TERRAIN in config.js; 'P'/'E' mark player/enemy spawn tiles.
// Each map ends: wipe the enemy force to advance, lose your squad to retry.

export const MAPS = [
  {
    id: 1,
    name: 'Ember Ford',
    seed: 101,
    par: 6,
    briefing:
      'The Ashen Horde holds the ford. Cross the bridge, use the forest for cover, and drive them off.',
    rows: [
      '............',
      '.TT....~~...',
      '.TT...~~~~..',
      '.....~~~~~..',
      '.....~~~~~..',
      '..~~~~~~....',
      '..~~~~~.TT..',
      '............',
    ],
    // Bridge tiles over the river, so the crossing is a real choke point.
    bridge: [{ x: 5, y: 3 }, { x: 5, y: 4 }, { x: 6, y: 3 }, { x: 6, y: 4 }],
    player: [
      { cls: 'vanguard', name: 'Bryn', x: 1, y: 6 },
      { cls: 'ranger', name: 'Sef', x: 2, y: 7 },
      { cls: 'arcanist', name: 'Ilya', x: 1, y: 7 },
      { cls: 'cleric', name: 'Maren', x: 2, y: 6 },
    ],
    enemy: [
      { cls: 'grunt', name: 'Grunt', x: 9, y: 1 },
      { cls: 'grunt', name: 'Grunt', x: 10, y: 2 },
      { cls: 'grunt', name: 'Grunt', x: 8, y: 4 },
      { cls: 'skirmisher', name: 'Skirmisher', x: 9, y: 3 },
      { cls: 'hexer', name: 'Hexer', x: 10, y: 1 },
    ],
  },
  {
    id: 2,
    name: 'Hollow Wood',
    seed: 202,
    par: 7,
    briefing:
      'An ambush in the hollow wood. Forests blunt their arrows — and yours. Take the high ground in the middle.',
    rows: [
      '.TT...^^....',
      'TTT...^^.TT.',
      '.TT.......TT',
      '...TT..TT...',
      '...TT..TT...',
      '.TT.......TT',
      '.TT.^^...TT.',
      '....^^...TT.',
    ],
    bridge: [],
    player: [
      { cls: 'vanguard', name: 'Bryn', x: 1, y: 6 },
      { cls: 'ranger', name: 'Sef', x: 0, y: 7 },
      { cls: 'arcanist', name: 'Ilya', x: 2, y: 7 },
      { cls: 'cleric', name: 'Maren', x: 1, y: 7 },
    ],
    enemy: [
      { cls: 'grunt', name: 'Grunt', x: 10, y: 0 },
      { cls: 'grunt', name: 'Grunt', x: 11, y: 1 },
      { cls: 'skirmisher', name: 'Skirmisher', x: 9, y: 2 },
      { cls: 'skirmisher', name: 'Skirmisher', x: 10, y: 3 },
      { cls: 'hexer', name: 'Hexer', x: 11, y: 0 },
    ],
  },
  {
    id: 3,
    name: 'Ashen Gate',
    seed: 303,
    par: 9,
    briefing:
      'The last stand. A brute guards the gate with hexers behind the rocks. Break the line and the road home is yours.',
    rows: [
      '....######..',
      '....#....#..',
      '.TT.#.^^.#..',
      '....#....#..',
      '....##..##..',
      '............',
      '..TT....TT..',
      '............',
    ],
    bridge: [],
    player: [
      { cls: 'vanguard', name: 'Bryn', x: 1, y: 6 },
      { cls: 'ranger', name: 'Sef', x: 0, y: 7 },
      { cls: 'arcanist', name: 'Ilya', x: 2, y: 7 },
      { cls: 'cleric', name: 'Maren', x: 1, y: 7 },
    ],
    enemy: [
      { cls: 'grunt', name: 'Grunt', x: 5, y: 3 },
      { cls: 'grunt', name: 'Grunt', x: 7, y: 3 },
      { cls: 'skirmisher', name: 'Skirmisher', x: 9, y: 5 },
      { cls: 'hexer', name: 'Hexer', x: 6, y: 1 },
      { cls: 'hexer', name: 'Hexer', x: 8, y: 1 },
      { cls: 'brute', name: 'Brute', x: 7, y: 2 },
    ],
  },
];
