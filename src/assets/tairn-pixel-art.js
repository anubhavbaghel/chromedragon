(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * 64x52 Layered Pixel-Art Tairn (Fourth Wing inspired).
   * Each layer uses compact row-strings mapped to a dark-fantasy obsidian palette.
   * '.' is transparent.
   */
  const PALETTES = {
    amber: {
      O: '#090b0f', // Deep obsidian outline
      B: '#14171f', // Primary black scale
      C: '#222734', // Charcoal highlight scale
      S: '#353d4f', // Slate ridge / wing bone
      P: '#2b313e', // Belly / chest plate
      L: '#485166', // Plate edge / horn highlight
      M: '#191d27', // Wing membrane dark
      N: '#232938', // Wing membrane mid
      H: '#7a8396', // Horn tip / talons / Morningstartail spikes
      E: '#f59e0b', // Tairn canon amber-gold iris
      G: '#fde68a', // Eye specular glint
      K: '#07090c', // Vertical slit pupil
      D: 'rgba(6,8,12,0.38)' // Ground shadow
    },
    emerald: {
      O: '#090b0f',
      B: '#14171f',
      C: '#222734',
      S: '#353d4f',
      P: '#2b313e',
      L: '#485166',
      M: '#182120',
      N: '#21302e',
      H: '#7a8396',
      E: '#10b981', // Emerald eye variant
      G: '#a7f3d0',
      K: '#07090c',
      D: 'rgba(6,8,12,0.38)'
    }
  };

  // Helper to stamp a small ASCII sprite at (ox, oy) onto a 64x52 grid
  const LAYERS = {
    shadow: {
      ox: 17,
      oy: 45,
      rows: [
        '....DDDDDDDDDDDDDDDDDDDDDD....',
        '.DDDDDDDDDDDDDDDDDDDDDDDDDDDD.',
        '....DDDDDDDDDDDDDDDDDDDDDD....'
      ]
    },

    wingBack: {
      ox: 16,
      oy: 7,
      rows: [
        '.O...............',
        '.OO..............',
        '.OMO.............',
        '.OMMO............',
        '.OMMMO...........',
        '.OMMMMO..........',
        '.OMMMMMO.........',
        '.OMMMOO..........',
        '..OMMO.O.........',
        '..OMMMOOMO.......',
        '...OMMMMMMO......',
        '...OMMMMMMMO.....',
        '....OMMMMMMMO....',
        '.....OMMMMMMMO...',
        '......OMMMMMMMO..',
        '.......OMMMMMMMO.'
      ]
    },

    // Tail base + mid + Morningstartail spiked mace
    tailBase: {
      ox: 12,
      oy: 31,
      rows: [
        '........O..O..O...',
        '.......OBOOBOOBO..',
        '....OOOBBBBBBBBBO.',
        '..OOBBBCCCCCCCCBO.',
        '.OBBBBBBBBBBBBBO..',
        'OOBBBBBBBBBBOO....',
        'OBBBBBBBOOO.......'
      ]
    },

    morningstarTail: {
      ox: 3,
      oy: 15,
      rows: [
        '....H........',
        '...HOH.......',
        '.HOCCCOH.....',
        'HOCCCCCOH....',
        '.OCCCCCCOH...',
        'HOCBBBBCO....',
        '.HOCCCCBO....',
        '...OBBBBO....',
        '....OBBBBO...',
        '.....OBBBBO..',
        '......OBBBBO.',
        '.......OBBBBO',
        '........OBBBO',
        '.........OBBO',
        '..........OBO'
      ]
    },

    legBackLeft: {
      ox: 22,
      oy: 34,
      rows: [
        '..OO....',
        '.OBBO...',
        'OBBBO...',
        'OBBO....',
        '.OBBO...',
        '..OBO...',
        '..OBBO..',
        '.OBBBO..',
        'HHOBO...'
      ]
    },

    legFrontLeft: {
      ox: 34,
      oy: 34,
      rows: [
        '.OO...',
        'OBBO..',
        'OBBO..',
        'OBBO..',
        'OBBO..',
        'OBBO..',
        'OBBO..',
        'OBBO..',
        'HHBO..'
      ]
    },

    torso: {
      ox: 21,
      oy: 23,
      rows: [
        '......S..S..S..S...',
        '.....OBOOBOOBOOBO..',
        '....OBBBBBBBBBBBBO.',
        '...OBCCCCCCCCCCCCBO',
        '..OBCCCCCCCCCCPPPBO',
        '.OBCCCCCCCCCPLPPPBO',
        '.OBCCCCCCCCPPPLPPBO',
        '.OBBBBBCCCPPPLPPPBO',
        '.OBBBBBCCPPPPLPPBO.',
        '..OBBBBBPPPPPPPBO..',
        '...OBBBBPPPPPPBO...',
        '....OOBBBBBBBBO....',
        '......OOOOOOOO.....'
      ]
    },

    neckHead: {
      ox: 31,
      oy: 6,
      rows: [
        'H........................',
        'HO.......................',
        '.HCO.....................',
        '..HCCO...................',
        '...HCCO..H...............',
        '....OCCO.HO..............',
        '.....OCCOHCO.............',
        '......OCCCCO.............',
        '.......OCCCCCBOOO........',
        '.......OCCCCCCCCCCOOO....',
        '......OBCCCCCCCCCCCCCCOO.',
        '.....OBCCCCCCCCCCCCCCCCCO',
        '....OBCCCCCOOOOOCCCCCCCCO',
        '....OBCCCCO.....OOOOOOCCO',
        '...OBCCCCBO....OPPPPPPPBO',
        '...OBCCCPBO....OOOOOOOO..',
        '..OBCCCPPBO..............',
        '..OBCCPPBO...............',
        '.OBCCPPBO................',
        '.OBCCPBO.................',
        'OBCCPBO..................',
        'OBCPBO...................'
      ]
    },

    eyeOpen: {
      ox: 46,
      oy: 16,
      rows: [
        '.OOO.',
        'OEGKO',
        'OEEEO',
        '.OOO.'
      ]
    },

    eyeBlink: {
      ox: 46,
      oy: 16,
      rows: [
        '.....',
        'OOOOO',
        'OCCCO',
        '.....'
      ]
    },

    legBackRight: {
      ox: 24,
      oy: 33,
      rows: [
        '..OOO....',
        '.OCCBO...',
        'OCCCCBO..',
        'OCCCBBO..',
        '.OCCBO...',
        '..OCBO...',
        '..OCCBO..',
        '.OCCCBBO.',
        'HHHCCBO..'
      ]
    },

    legFrontRight: {
      ox: 36,
      oy: 33,
      rows: [
        '.OOO..',
        'OCCBO.',
        'OCCBO.',
        'OCCBO.',
        'OCCBO.',
        'OCCBO.',
        'OCCBO.',
        'OCCBO.',
        'HHHBO.'
      ]
    },

    wingFront: {
      ox: 11,
      oy: 4,
      rows: [
        'OO....................',
        'OSO...................',
        'OSSO..................',
        'OSSMO.................',
        '.OSSMMO...............',
        '.OSSMMMO..............',
        '..OSSMMMO.............',
        '..OSSMMMMO............',
        '...OSSMMMMO...........',
        '...O.SMMMMMO..........',
        '....OSMMMMMMO.........',
        '....O.SMMMMMMO........',
        '.....OSMMMMMMMO.......',
        '.....O.SMMMMMMMO......',
        '......OSMMMMMMMO......',
        '......O.SNMMMMMMO.....',
        '.......OSNNMMMMMMO....',
        '.......O.SNNMMMMMMO...',
        '........OSNNNMMMMMMO..',
        '........O.ONNNMMMMMMO.',
        '.........O.ONNNMMMMMMO',
        '..........O..OONNMMMMO',
        '...........O...OONNNMO',
        '..................OOOO'
      ]
    },

    // Wing flap-up pose for pixel wing-flap animation
    wingFrontFlap: {
      ox: 13,
      oy: 1,
      rows: [
        '....OO..................',
        '....OSO.................',
        '...OSSO.................',
        '...OSSMO................',
        '..OOSSMMO...............',
        '..OSSMMMMO..............',
        '.OSSMMMMMMO.............',
        '.OSSMMMMMMMO............',
        'OSSMMMMMMMMMO...........',
        'OSSMMMMMMMMMMO..........',
        '.O.SSMMMMMMMMMO.........',
        '...OSSMMMMMMMMMO........',
        '....OSSMMMMMMMMMO.......',
        '.....OSSMMMMMMMMMO......',
        '......OSSMMMMMMMMMO.....',
        '.......OSSMMMMMMMMMO....',
        '........OSSMMMMMMMMMO...',
        '.........OSSMMMMMMMMMO..',
        '..........OSSMMMMMMMMMO.',
        '...........OSSMMMMMMMMMO',
        '............OOSSMMMMMMMO',
        '..............OOSSMMMMMO',
        '................OOSSMMMO',
        '..................OOOOOO'
      ]
    }
  };

  ns.TairnPixelArt = {
    WIDTH: 64,
    HEIGHT: 52,
    PALETTES,
    LAYERS
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
