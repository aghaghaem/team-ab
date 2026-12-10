// The team of water mascots, drawn as pixel art from one cartoon droplet shape
// and coloured per character — turquoise for Mir'ab, deep blue for Ghatreban.

import { spriteFromLegend } from '../core/PixelRenderer.js';

// 20 x 26 pixels: a droplet head with big eyes and a smile, a work vest and
// two boots, so the characters read at a glance on a phone screen.
const ROWS = [
  '.........oo.........',
  '........obbo........',
  '.......obbbbo.......',
  '......obllllbo......',
  '.....obllllllbo.....',
  '....obllllllllbo....',
  '...obbbllllllbbbo...',
  '...obbbbbbbbbbbbo...',
  '...obbweebbweebbo...',
  '...obbweebbweebbo...',
  '...obbebbbbebbbo...',
  '...obbbeeeeeebbbo...',
  '...obbbbbbbbbbbbo...',
  '...obvvvvvvvvvvbo...',
  '...obvvvvvvvvvvbo...',
  '...obvvvvwvvvvvbo...',
  '...obvvvvvvvvvvbo...',
  '...obvvvvvvvvvvbo...',
  '...obvvvvvvvvvvbo...',
  '...obvvvvvvvvvvbo...',
  '...obvvvvvvvvvvbo...',
  '....obvvvvvvvvbo....',
  '....obvvvvvvvvbo....',
  '.....onno..onno.....',
  '.....oNNo..oNNo.....',
  '.....oooo..oooo.....'
];

// Mir'ab — turquoise body, orange embroidered vest, dark blue boots.
export const MIRAB = spriteFromLegend(
  {
    '.': null,
    o: 0x123049,
    e: 0x123049,
    w: 0xffffff,
    b: 0x35b6d8,
    l: 0x93e4f7,
    v: 0xef8b2f,
    n: 0x2c4a63,
    N: 0x1c3448
  },
  ROWS
);

// Ghatreban — deep blue body, navy vest with orange pockets.
export const GHATREBAN = spriteFromLegend(
  {
    '.': null,
    o: 0x0d1d33,
    e: 0x0d1d33,
    w: 0xffffff,
    b: 0x2f6fd0,
    l: 0x7fb1ef,
    v: 0x1b2f4d,
    n: 0x16233a,
    N: 0x0b1322
  },
  ROWS
);
