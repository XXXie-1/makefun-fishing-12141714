// Every tuning value, palette and piece of copy lives here. The scene is a fixed 1280x720
// picture that the renderer scales to the window; all rules and layout are in those units.

export const FIELD = { width: 1280, height: 720, horizon: 326, waterline: 344, jettyY: 554 };
export const STEP = 1 / 60;

export const FONT_DISPLAY = 'Georgia, "Nimbus Roman", "Times New Roman", serif';
export const FONT_UI = '"Trebuchet MS", "Lato", "Nimbus Sans", sans-serif';
export const FONT_MONO = '"DejaVu Sans Mono", "Nimbus Mono PS", monospace';

// ---------------------------------------------------------------------------------------------
// The five times of day. Each is a whole mood: sky bands, a light source, water and a haze colour.
// The renderer mixes them with the chosen spot's weather and the sun's height.
// ---------------------------------------------------------------------------------------------
export const TIMES = [
  {
    id: 'dawn', name: 'Dawn', clock: '05:40', note: 'Cold water, warm light',
    sky: ['#14243a', '#4f4b67', '#bd7b73', '#f4c08b'],
    sun: { x: 292, y: 258, r: 34, color: '#ffe6c2', glow: '#ffbf86' },
    water: ['#42696d', '#254c55', '#12333e'],
    glint: '#ffd7a0', land: '#293139', far: '#665365', haze: '#f4c39d',
    ink: '#f7ecd9', accent: '#e9b46c', shadow: 'rgba(10,17,24,0.55)', stars: 0.22,
  },
  {
    id: 'noon', name: 'Noon', clock: '12:20', note: 'Clear sky, lazy fish',
    sky: ['#4d8ca6', '#7bb4c0', '#bdd9cf', '#ece2c2'],
    sun: { x: 1014, y: 132, r: 39, color: '#fff4cf', glow: '#ffe6a7' },
    water: ['#2f747d', '#1e5967', '#103e4e'],
    glint: '#edf7df', land: '#34443f', far: '#819b91', haze: '#f8efd3',
    ink: '#f9f4e4', accent: '#efbb67', shadow: 'rgba(15,28,33,0.5)', stars: 0,
  },
  {
    id: 'dusk', name: 'Dusk', clock: '19:05', note: 'The golden hour',
    sky: ['#172035', '#523d58', '#a95c62', '#efa56f'],
    sun: { x: 916, y: 272, r: 46, color: '#ffd39a', glow: '#ffb273' },
    water: ['#3a636c', '#244953', '#102d3a'],
    glint: '#ffc88d', land: '#2b2c35', far: '#66505c', haze: '#f6b183',
    ink: '#fcefd8', accent: '#f3bb76', shadow: 'rgba(12,17,25,0.58)', stars: 0.1,
  },
  {
    id: 'night', name: 'Night', clock: '23:50', note: 'Moonfish rise',
    sky: ['#050d18', '#0b1c2d', '#173448', '#5a5c60'],
    moon: { x: 974, y: 148, r: 40, color: '#ece8cc', glow: '#cbdcce' },
    water: ['#12384a', '#0d2837', '#071823'],
    glint: '#dce8db', land: '#171e25', far: '#293541', haze: '#9fb1ab',
    ink: '#f2ecd8', accent: '#e5bd74', shadow: 'rgba(2,7,13,0.7)', stars: 1,
  },
  {
    id: 'mist', name: 'Sea mist', clock: '07:15', note: 'Soft water, shy bites',
    sky: ['#728d95', '#93aaa9', '#c2c9bd', '#e9dec4'],
    sun: { x: 756, y: 212, r: 30, color: '#f6eac7', glow: '#f1e3bb', diffuse: true },
    water: ['#69878a', '#557477', '#3f5f63'],
    glint: '#efe9d0', land: '#505e5b', far: '#84928c', haze: '#e9e2cc',
    ink: '#f8f3e2', accent: '#d9aa6b', shadow: 'rgba(28,39,39,0.42)', stars: 0,
  },
];

// ---------------------------------------------------------------------------------------------
// Three fishing spots. A spot changes the water line, the far shore, which fish are about, and
// where the bobber lands. Species weights are relative, before time and lure are applied.
// ---------------------------------------------------------------------------------------------
export const SPOTS = [
  {
    id: 'oldJetty', name: 'Old Jetty', tagline: 'Calm water · easy casts', miles: 0.4,
    fish: { bass: 4, bream: 3, carp: 2, trout: 1 },
    jettyX: 568, bobberX: 872, farShore: 'harbour', reeds: 0.2, lighthouse: true,
  },
  {
    id: 'reedBank', name: 'Reed Bank', tagline: 'Shallow reeds · shy trout', miles: 2.1,
    fish: { trout: 5, carp: 3, bass: 2, bream: 1 },
    jettyX: 535, bobberX: 826, farShore: 'marsh', reeds: 1, lighthouse: false,
  },
  {
    id: 'lighthouse', name: 'Lighthouse Rock', tagline: 'Deep water · big fish', miles: 4.8,
    fish: { mackerel: 4, bass: 2, moonfish: 2, trout: 1 },
    jettyX: 594, bobberX: 916, farShore: 'rock', reeds: 0.35, lighthouse: true,
  },
];

// ---------------------------------------------------------------------------------------------
// Fish. `shape` drives the painter, `fight` how hard it pulls, `value` coins per kilo before the
// time-of-day bonus. `weight` is the usual range in kilograms.
// ---------------------------------------------------------------------------------------------
export const FISH = {
  bass: {
    name: 'River Bass', shape: 'bass', length: 154, depth: 52, tail: 34,
    color: '#6d8669', dark: '#3f5747', belly: '#dccda4', fin: '#93a279',
    pattern: 'bars', value: 27, weight: [1.8, 3.6], fight: 1.0, speed: 1.0,
    note: 'Hits a moving lure at first light.',
  },
  bream: {
    name: 'Silver Bream', shape: 'bream', length: 128, depth: 58, tail: 28,
    color: '#9ba69d', dark: '#5d6d68', belly: '#e7dfc8', fin: '#aeb6a5',
    pattern: 'scales', value: 18, weight: [0.7, 1.8], fight: 0.75, speed: 0.85,
    note: 'A patient fish. Let the bait sit.',
  },
  trout: {
    name: 'Brown Trout', shape: 'trout', length: 146, depth: 38, tail: 30,
    color: '#9d8a68', dark: '#5d4b35', belly: '#e8d6b1', fin: '#b39a70',
    pattern: 'spots', value: 25, weight: [1.0, 2.8], fight: 1.15, speed: 1.2,
    note: 'Skittish in the shallows; strikes fast.',
  },
  carp: {
    name: 'Mirror Carp', shape: 'carp', length: 138, depth: 64, tail: 32,
    color: '#b18b56', dark: '#75552f', belly: '#ead2a0', fin: '#c09a60',
    pattern: 'scales', value: 21, weight: [2.0, 4.6], fight: 1.3, speed: 0.75,
    note: 'Heavy and stubborn. Give line early.',
  },
  mackerel: {
    name: 'Harbour Mackerel', shape: 'mackerel', length: 158, depth: 44, tail: 38,
    color: '#5c8085', dark: '#2d4e56', belly: '#dfe7da', fin: '#709097',
    pattern: 'stripes', value: 31, weight: [1.2, 3.0], fight: 1.25, speed: 1.4,
    note: 'Runs in fast, bright water.',
  },
  moonfish: {
    name: 'Moonfish', shape: 'moonfish', length: 122, depth: 86, tail: 34,
    color: '#a9c6c2', dark: '#537a7c', belly: '#f1ecd6', fin: '#c4ddd2',
    pattern: 'glow', value: 62, weight: [2.5, 5.2], fight: 1.45, speed: 0.95,
    note: 'Only rises when the moon is on the water.',
  },
};

// ---------------------------------------------------------------------------------------------
// Gear: a rod sets reach, line strength and how fast the reel wins line back; a lure sets the
// depth and which fish are tempted. The last rod and lure are the expensive, specialised ones.
// ---------------------------------------------------------------------------------------------
export const RODS = [
  {
    id: 'willow', name: 'Willow Wand', length: 8, line: 7.2, reel: 0.17, snap: 0.9,
    color: '#c9a26a', wrap: '#7c5a38', blurb: 'Light tip, forgiving line',
  },
  {
    id: 'harbour', name: 'Harbour 7ft', length: 10, line: 10.5, reel: 0.21, snap: 0.97,
    color: '#9a6b43', wrap: '#4f3422', blurb: 'The all-rounder',
  },
  {
    id: 'abyssal', name: 'Abyssal Heavy', length: 12, line: 14.5, reel: 0.25, snap: 1.03,
    color: '#56676c', wrap: '#2d3b3e', blurb: 'Deep power, slow tip',
  },
];

export const LURES = [
  {
    id: 'minnow', name: 'Silver Minnow', depth: 'Surface', color: '#d8ddc4', flash: '#f4ecd0',
    targets: ['bass', 'mackerel', 'bream'], bonus: 1.35, bobber: 0.18,
  },
  {
    id: 'spoon', name: 'Copper Spoon', depth: 'Mid water', color: '#d39a4b', flash: '#ffe0a0',
    targets: ['trout', 'bass', 'mackerel'], bonus: 1.4, bobber: 0.46,
  },
  {
    id: 'prawn', name: 'Harbour Prawn', depth: 'Bottom', color: '#c17a63', flash: '#f0c0a0',
    targets: ['carp', 'bream', 'moonfish'], bonus: 1.5, bobber: 0.78,
  },
  {
    id: 'glowfly', name: 'Glowfly', depth: 'Surface · night', color: '#b7dcc8', flash: '#e6ffe8',
    targets: ['moonfish', 'trout', 'bream'], bonus: 1.7, bobber: 0.24,
  },
];

export const SHOP = [
  { id: 'line', name: 'Waxed line', price: 65, blurb: '+12% before the line parts', icon: 'line' },
  { id: 'reel', name: 'Brass reel', price: 120, blurb: 'Reel 25% faster', icon: 'reel' },
  { id: 'lens', name: 'Polar lens', price: 90, blurb: 'See the fish under the surface', icon: 'lens' },
];

export const TIME_BONUS = { dawn: 1.15, noon: 0.9, dusk: 1.25, night: 1.35, mist: 1.1 };

// The fishing line starts every run with this much slack; a cast straightens it.
export const CAST_SECONDS = 0.62;
export const BITE_WINDOW = 0.86;
export const SNAP_TENSION = 0.995;

// Layout anchors used by both the renderer and the click handling, so the pictures and the hit
// boxes can never drift apart.
export const PANEL = { x: 674, y: 126, w: 560, h: 562, radius: 18 };
export const SPOT_CARDS = [
  { x: 70, y: 470, w: 330, h: 88 },
  { x: 420, y: 470, w: 330, h: 88 },
  { x: 770, y: 470, w: 330, h: 88 },
];
export const TIME_CHIPS = Array.from({ length: 5 }, (_, index) => ({ x: 70 + index * 132, y: 570, w: 118, h: 40 }));
export const GEAR_ROWS = {
  rod: { x: 70, y: 622, w: 168, h: 44, gap: 12 },
  lure: { x: 760, y: 622, w: 104, h: 44, gap: 9 },
};
