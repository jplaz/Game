// The colours of the painted realm. Muted, cold and weathered: Westeros is not
// a pastel place. One light, from the upper left; shadows go blue-grey in the
// North and warm umber in the south.

export const PAL = {
  grass: '#6c7b46', grassDark: '#4c5a31', grassLight: '#93a05e', grassDry: '#8f8a52',
  meadow: '#7d8f4c',
  snow: '#e6eaee', snowShade: '#b7c3cf', snowBlue: '#9fb0c4', snowWarm: '#f4f2ec',
  track: '#977d5c', trackDark: '#76604a', trackLight: '#b39a76',
  earth: '#6b5843', earthDark: '#4f4033', earthLight: '#8a7458',
  sand: '#d3bf94', sandDark: '#b4a079', sandLight: '#e6d7b2',
  cobble: '#8a8781', cobbleDark: '#5b5954', cobbleLight: '#aaa69c',
  flag: '#aea797', flagDark: '#857f72', flagLight: '#c9c3b3',
  water: '#2e4d5c', waterMid: '#3d6876', waterLight: '#6c95a0', foam: '#dfe7e4',
  moat: '#27404a',
  ice: '#bcd3df', iceDark: '#8fb0c2',
  cave: '#4a433d', caveDark: '#302b27', caveLight: '#6a615a',
  scree: '#6c645c',
  wood: '#7a5536', woodDark: '#563a24', woodLight: '#9a7148',
  carpet: '#73202a', carpetDark: '#4e141b', gold: '#c39a48', goldDark: '#8a6a2c', goldLight: '#e2c070',
  stone: '#8d897f', stoneDark: '#615e57', stoneLight: '#aba699', mortar: '#5e5b54',
  plaster: '#d2c6a8', plasterDark: '#a99c7e', timber: '#4a3627',
  slate: '#4d5664', slateLight: '#6c7684', slateDark: '#333a45',
  tile: '#8b4936', tileLight: '#a9614a', tileDark: '#613124',
  clay: '#b0623a', clayLight: '#cf8456', clayDark: '#7f4226',
  thatch: '#a08650', thatchLight: '#c2a76c', thatchDark: '#6f5b33',
  pitch: '#433d37', pitchLight: '#5e564d', pitchDark: '#2b2723',
  cliff: '#7a7268', cliffDark: '#4d4740', cliffLight: '#9d958a',
  caveWall: '#3c3631', caveWallLight: '#5a5149',
  bark: '#4b3a2c', barkDark: '#2f241b',
  leaf: '#4f6a33', leafDark: '#334a22', leafLight: '#7d9748',
  pine: '#2f4a3c', pineDark: '#1d3128', pineLight: '#4d6d55',
  weirBark: '#e8e2d6', weirLeaf: '#a3242c', weirLeafLight: '#d0443c',
  iron: '#3d3f44', ironLight: '#6e727a',
  fire: '#f0a040', fireHot: '#fff0b0', ember: '#d0502a',
  sky: '#9fb6c8', skyLight: '#d6e2ea',
  ink: '#1a1712', parchment: '#efe4c8', parchmentDark: '#cdbb8f',
};

/* How each region leans. Applied to the greens and the shadow colour, so a
   meadow in the Reach is gold-green and one north of the Neck is grey. */
export const REGION_TONE = {
  'The North': { grass: '#66744c', shadow: '#5d6d82', cold: 0.5 },
  'The Wall': { grass: '#62704e', shadow: '#5b6d86', cold: 0.8 },
  'Beyond the Wall': { grass: '#5f6c4e', shadow: '#5a6c88', cold: 1 },
  'The Neck': { grass: '#5b6c3e', shadow: '#4f5e52', cold: 0.2, damp: true },
  'The Riverlands': { grass: '#6a7c45', shadow: '#4f5a48', cold: 0.1, damp: true },
  'The Vale': { grass: '#6e8150', shadow: '#5a6478', cold: 0.3 },
  'The Westerlands': { grass: '#7a8046', shadow: '#5e4e40', cold: 0 },
  'The Crownlands': { grass: '#7a8446', shadow: '#5c5040', cold: 0 },
  'The Reach': { grass: '#82903f', shadow: '#5f5a3c', cold: 0, warm: 0.5 },
  'The Stormlands': { grass: '#66764a', shadow: '#4c5662', cold: 0.1, damp: true },
  Dorne: { grass: '#8c8a4a', shadow: '#6a5138', cold: 0, warm: 1 },
  Dragonstone: { grass: '#5e6a46', shadow: '#3e3a40', cold: 0, ash: true },
  'The Iron Islands': { grass: '#5d6a4a', shadow: '#45505a', cold: 0.2, damp: true },
  Braavos: { grass: '#677a4a', shadow: '#4a5868', cold: 0.1, damp: true },
  Pentos: { grass: '#7c8648', shadow: '#5e5040', cold: 0, warm: 0.5 },
  Volantis: { grass: '#86884a', shadow: '#654c38', cold: 0, warm: 0.8 },
  Meereen: { grass: '#8d8650', shadow: '#6a4f36', cold: 0, warm: 1 },
  'The Narrow Sea': { grass: '#6c7b46', shadow: '#4a5868', cold: 0.1 },
};

export function toneOf(region) {
  return REGION_TONE[region] ?? { grass: PAL.grass, shadow: '#525a5e', cold: 0.2 };
}

/* The colours of the great houses, for banners, cloaks and the like. */
export const HOUSE_COLOURS = {
  stark: ['#c9ccd2', '#4f5661'],
  lannister: ['#9c1f26', '#e2b84c'],
  targaryen: ['#1d1a1e', '#a8222a'],
  baratheon: ['#e3b630', '#1d1a1a'],
  tully: ['#2f6ea0', '#b03040'],
  arryn: ['#3b6ea8', '#e6e8ee'],
  tyrell: ['#3f7a3c', '#e2c05a'],
  martell: ['#d2742a', '#a8242a'],
  greyjoy: ['#1f1f22', '#c9a648'],
  bolton: ['#d3b2a8', '#7a1f24'],
  frey: ['#9a9a92', '#4a5a8a'],
};
