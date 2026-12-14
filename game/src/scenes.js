// Four staged frames for the entry screenshots. Each one is a real state of the real world, painted
// by the real renderer: the same code that plays. ?shot=cover|fight|creel|spots.
import { FISH } from './config.js';
import { makeStageWorld } from './world.js';

function entry(key, kg, coins, clock, spot = 'oldJetty') {
  return { species: key, name: FISH[key].name, kg, coins, clock, spot, time: 'dusk' };
}

function setFight(state, key, kg, tension, distance, pose) {
  state.mode = 'fight';
  state.fish = key;
  state.biteFish = key;
  state.pose = pose;
  state.lineSag = 0.05;
  state.fight = {
    key,
    weight: kg,
    tension,
    distance,
    stamina: 0.55,
    phase: 1.7,
    time: 2.4,
    slack: 0,
    peak: tension,
    surge: 0.72,
  };
}

export function stageShot(name) {
  const state = makeStageWorld(7);
  state.toast = '';
  state.toastT = 0;
  state.hint = '';
  state.panel = null;

  if (name === 'cover') {
    state.spot = 'oldJetty';
    state.time = 'dusk';
    state.rod = 'harbour';
    state.lure = 'spoon';
    state.clock = 1.15;
    state.day = 4;
    state.coins = 246;
    state.catchCount = 3;
    state.dayWeight = 4.8;
    state.dayCoins = 174;
    state.creel = [
      entry('bass', 2.4, 72, '19:12'),
      entry('trout', 1.3, 58, '18:41', 'reedBank'),
      entry('bream', 1.1, 44, '18:02'),
    ];
    setFight(state, 'bass', 2.4, 0.74, 0.32, { x: 936, y: 338, scale: 1.6, rotation: -0.38 });
    state.shell = { held: true };
    return { state, camera: null };
  }

  if (name === 'fight') {
    state.spot = 'reedBank';
    state.time = 'dawn';
    state.rod = 'willow';
    state.lure = 'spoon';
    state.clock = 2.1;
    state.coins = 168;
    state.catchCount = 2;
    state.dayWeight = 2.8;
    state.dayCoins = 96;
    state.creel = [
      entry('trout', 1.7, 52, '05:42', 'reedBank'),
      entry('bream', 1.1, 44, '05:18', 'reedBank'),
    ];
    setFight(state, 'trout', 1.6, 0.84, 0.26, { x: 884, y: 334, scale: 1.42, rotation: -0.41 });
    state.shell = { held: true };
    return { state, camera: { x: 770, y: 365, scale: 1.35 } };
  }

  if (name === 'creel') {
    state.spot = 'oldJetty';
    state.time = 'noon';
    state.rod = 'harbour';
    state.lure = 'prawn';
    state.clock = 0.7;
    state.day = 4;
    state.coins = 246;
    state.catchCount = 6;
    state.dayWeight = 12.1;
    state.dayCoins = 392;
    state.upgrades = { line: false, reel: false, lens: true };
    state.creel = [
      entry('bass', 2.4, 72, '05:42'),
      entry('trout', 1.6, 58, '07:10', 'reedBank'),
      entry('carp', 3.1, 64, '09:05', 'reedBank'),
      entry('bream', 0.9, 27, '11:31'),
      entry('mackerel', 1.2, 41, '12:02', 'lighthouse'),
      entry('moonfish', 2.9, 130, '13:20', 'lighthouse'),
    ];
    state.mode = 'waiting';
    state.panel = 'creel';
    state.bobber = { x: 872, y: 424, dip: 0, drift: 3 };
    state.hint = 'Six fish in the creel. The day owes you 392 c.';
    return { state, camera: null };
  }

  // spots: the chooser over a misty reed bank, with the sky and water still readable.
  state.spot = 'reedBank';
  state.time = 'mist';
  state.rod = 'willow';
  state.lure = 'prawn';
  state.clock = 1.4;
  state.coins = 212;
  state.catchCount = 4;
  state.dayWeight = 6.3;
  state.dayCoins = 210;
  state.creel = [
    entry('trout', 1.9, 60, '06:12', 'reedBank'),
    entry('carp', 2.4, 55, '06:40', 'reedBank'),
    entry('bream', 1.0, 30, '07:01', 'reedBank'),
    entry('bass', 1.0, 32, '07:15', 'reedBank'),
  ];
  state.mode = 'explore';
  state.panel = 'spots';
  state.bobber = { x: 826, y: 436, dip: 0, drift: 2 };
  state.hint = 'Reed Bank in the sea mist: shy trout, soft water.';
  return { state, camera: null };
}
