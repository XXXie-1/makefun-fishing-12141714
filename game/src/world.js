// The rules of the water, with no drawing and no browser in it: the spot and time, the cast, the
// nibble that may be a liar, the strike window, the tug-of-war, the creel and the shop. `update`
// advances one fixed step and returns short event names the shell can announce.
import {
  BITE_WINDOW, CAST_SECONDS, FISH, FIELD, LURES, RODS, SPOTS, STEP, TIME_BONUS, TIMES,
} from './config.js';
import { clamp, createRandom, lerp, pickWeighted } from './random.js';

export const PANEL_CREEL = 'creel';
export const PANEL_SPOTS = 'spots';

function byId(list, id) {
  return list.find((item) => item.id === id) ?? list[0];
}

export function rodOf(state) {
  return byId(RODS, state.rod);
}

export function lureOf(state) {
  return byId(LURES, state.lure);
}

export function spotOf(state) {
  return byId(SPOTS, state.spot);
}

export function timeOf(state) {
  return byId(TIMES, state.time);
}

/** Fish weights for the chosen water, hour and lure. A lure doubles the fish it is made for. */
export function fishTable(state) {
  const table = { ...spotOf(state).fish };
  const lure = lureOf(state);
  for (const key of lure.targets) table[key] = (table[key] ?? 0) * 2.2 + 1;
  if (state.time === 'night') table.moonfish = (table.moonfish ?? 0) + 3;
  if (state.time === 'dawn') table.trout = (table.trout ?? 0) + 1.5;
  if (state.time === 'dusk') table.bass = (table.bass ?? 0) + 1.5;
  if (state.time === 'mist') table.bream = (table.bream ?? 0) + 1.2;
  return table;
}

function makeBobber(state) {
  const spot = spotOf(state);
  const lure = lureOf(state);
  return {
    x: spot.bobberX,
    y: FIELD.waterline + 66 + lure.bobber * 44,
    dip: 0,
    drift: 0,
  };
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const state = {
    seed, random,
    mode: 'explore',
    panel: null,
    spot: 'oldJetty',
    time: 'dusk',
    rod: 'harbour',
    lure: 'spoon',
    day: 4,
    coins: 184,
    creel: [],
    catchCount: 0,
    dayWeight: 0,
    dayCoins: 0,
    lifetime: 0,
    upgrades: { line: false, reel: false, lens: false },
    stats: { casts: 0, bites: 0, misses: 0, snaps: 0 },
    bobber: null,
    lineSag: 0.5,
    castT: 0,
    waitT: 0,
    nibbleT: 0,
    biteT: 0,
    biteFish: null,
    nibble: null,
    fakeLeft: 0,
    fight: null,
    fish: null,
    lastCatch: null,
    toast: '',
    toastT: 0,
    hint: 'Cast into the light. Watch the float, not the water.',
    clock: 0,
    panelHint: '',
  };
  state.bobber = makeBobber(state);
  state.fakeLeft = 1 + Math.floor(random() * 2);
  state.nibbleT = 2.4 + random() * 1.4;
  return state;
}

export function makeStageWorld(seed = 7) {
  return createWorld(seed);
}

export function setToast(state, text, seconds = 2.6) {
  state.toast = text;
  state.toastT = seconds;
}

export function beginCast(state) {
  if (state.mode !== 'explore') return '';
  state.mode = 'casting';
  state.panel = null;
  state.castT = 0;
  state.biteFish = pickWeighted(state.random, fishTable(state));
  state.bobber = makeBobber(state);
  state.stats.casts += 1;
  state.nibble = null;
  state.fakeLeft = 1 + Math.floor(state.random() * 2);
  state.nibbleT = 1.6 + state.random() * 1.6;
  state.lineSag = 0.62;
  return 'cast';
}

export function openPanel(state, panel) {
  if (state.mode === 'fight' || state.mode === 'casting') return;
  state.panel = state.panel === panel ? null : panel;
}

export function closePanel(state) {
  state.panel = null;
}

export function chooseSpot(state, id) {
  if (!SPOTS.some((spot) => spot.id === id) || state.mode === 'fight' || state.mode === 'bite') return;
  state.spot = id;
  state.mode = 'explore';
  state.bobber = makeBobber(state);
  state.hint = spotOf(state).tagline;
  setToast(state, `${spotOf(state).name} · ${timeOf(state).name}`, 2);
}

export function chooseTime(state, id) {
  if (!TIMES.some((time) => time.id === id) || state.mode === 'fight' || state.mode === 'bite') return;
  state.time = id;
  state.hint = timeOf(state).note;
  setToast(state, `${timeOf(state).name} · ${timeOf(state).clock}`, 2);
}

export function cycleRod(state) {
  const index = RODS.findIndex((rod) => rod.id === state.rod);
  state.rod = RODS[(index + 1) % RODS.length].id;
  setToast(state, `${rodOf(state).name} · ${rodOf(state).line} lb line`, 2);
}

export function cycleLure(state) {
  const index = LURES.findIndex((lure) => lure.id === state.lure);
  state.lure = LURES[(index + 1) % LURES.length].id;
  state.bobber = makeBobber(state);
  setToast(state, lureOf(state).name, 2);
}

export function chooseRod(state, id) {
  if (RODS.some((rod) => rod.id === id) && state.mode !== 'fight') {
    state.rod = id;
    setToast(state, `${rodOf(state).name} · ${rodOf(state).line} lb line`, 2);
  }
}

export function chooseLure(state, id) {
  if (LURES.some((lure) => lure.id === id) && state.mode !== 'fight') {
    state.lure = id;
    state.bobber = makeBobber(state);
    setToast(state, `${lureOf(state).name} · ${lureOf(state).depth}`, 2);
  }
}

export function buyUpgrade(state, id) {
  const item = { line: 65, reel: 120, lens: 90 };
  if (!(id in item) || state.upgrades[id]) return false;
  if (state.coins < item[id]) {
    setToast(state, 'Not enough coin — land another fish.', 2.2);
    return false;
  }
  state.coins -= item[id];
  state.upgrades[id] = true;
  setToast(state, 'Bought. The water feels different already.', 2.4);
  return true;
}

export function startFight(state) {
  const key = state.biteFish ?? pickWeighted(state.random, fishTable(state));
  const fish = FISH[key];
  const rod = rodOf(state);
  const [low, high] = fish.weight;
  const quality = 0.86 + state.random() * 0.34 + (rod.length - 8) * 0.012;
  state.fish = key;
  state.fight = {
    key,
    weight: Math.round(lerp(low, high, clamp(quality, 0, 1)) * 10) / 10,
    tension: 0.44,
    distance: 1,
    stamina: 1,
    phase: state.random() * Math.PI * 2,
    time: 0,
    slack: 0,
    peak: 0.44,
    surge: 0,
  };
  state.mode = 'fight';
  state.stats.bites += 1;
  state.nibble = null;
  state.biteT = 0;
  setToast(state, 'Fish on! Hold to reel, release the line.', 2.4);
  return 'hooked';
}

function landFish(state) {
  const fight = state.fight;
  const fish = FISH[fight.key];
  const lure = lureOf(state);
  const time = timeOf(state);
  const match = lure.targets.includes(fight.key) ? 1.15 : 1;
  const coins = Math.max(4, Math.round(fight.weight * fish.value * TIME_BONUS[state.time] * match));
  const entry = {
    species: fight.key,
    name: fish.name,
    kg: fight.weight,
    coins,
    spot: state.spot,
    time: state.time,
    clock: time.clock,
  };
  state.creel.push(entry);
  state.lastCatch = entry;
  state.catchCount += 1;
  state.dayWeight = Math.round((state.dayWeight + fight.weight) * 10) / 10;
  state.dayCoins += coins;
  state.coins += coins;
  state.lifetime = Math.round((state.lifetime + fight.weight) * 10) / 10;
  state.fight = null;
  state.mode = 'landed';
  state.lineSag = 0.2;
  setToast(state, `${fish.name} · ${fight.weight.toFixed(1)} kg · +${coins} c`, 4);
  return 'landed';
}

function loseFish(state, reason) {
  state.mode = 'explore';
  state.fight = null;
  state.fish = null;
  state.nibble = null;
  state.lineSag = 0.55;
  state.stats.misses += 1;
  setToast(state, reason, 2.8);
  state.nibbleT = 2.2 + state.random() * 1.8;
}

export function strike(state) {
  if (state.mode === 'explore') return beginCast(state);
  if (state.mode === 'landed') {
    state.mode = 'explore';
    state.lastCatch = null;
    state.bobber = makeBobber(state);
    state.lineSag = 0.5;
    state.hint = 'Pick a spot, read the float, and cast again.';
    return 'recall';
  }
  if (state.mode === 'nibble') {
    state.nibble = null;
    state.mode = 'waiting';
    state.fakeLeft = Math.max(0, state.fakeLeft - 1);
    state.stats.misses += 1;
    setToast(state, 'Too early. The float was only breathing.', 2.4);
    state.nibbleT = 1.8 + state.random() * 2;
    return 'spooked';
  }
  if (state.mode === 'bite') return startFight(state);
  return '';
}

function updateFight(state, dt, held) {
  const fight = state.fight;
  const fish = FISH[fight.key];
  const rod = rodOf(state);
  const reelBonus = state.upgrades.reel ? 1.25 : 1;
  const lineBonus = state.upgrades.line ? 0.12 : 0;
  fight.time += dt;
  fight.stamina = clamp(fight.stamina - dt * (held ? 0.052 : 0.008), 0, 1);
  fight.surge = Math.max(0, Math.sin(fight.time * 4.1 + fight.phase)) * 0.6
    + Math.max(0, Math.sin(fight.time * 1.3 + fight.phase * 2.1)) * 0.4;
  const tired = 1 - fight.stamina * 0.45;
  if (held) {
    fight.tension += (0.36 + fish.fight * 0.2 + fight.surge * 0.09) * tired * dt;
    fight.distance -= rod.reel * reelBonus * (0.92 + (1 - fight.stamina) * 0.25) * dt;
  } else {
    fight.tension -= 0.46 * dt;
    fight.distance += 0.024 * dt;
  }
  fight.tension -= (1 - fight.surge) * 0.03 * dt;
  fight.tension = clamp(fight.tension, 0, 1.2);
  fight.distance = clamp(fight.distance, 0, 1.25);
  fight.peak = Math.max(fight.peak, fight.tension);
  state.lineSag = clamp(0.62 - fight.tension * 0.68, 0.04, 0.62);

  if (fight.tension >= rod.snap + lineBonus) {
    state.stats.snaps += 1;
    loseFish(state, 'Snap. Too much line, too little patience.');
    return 'snapped';
  }
  if (fight.tension < 0.08) {
    fight.slack += dt;
    if (fight.slack > 1.1) {
      loseFish(state, 'The hook slipped. Keep a little tension on.');
      return 'slipped';
    }
  } else {
    fight.slack = 0;
  }
  if (fight.distance <= 0.02) {
    landFish(state);
    return 'landed';
  }
  return '';
}

export function updateWorld(state, dt, held) {
  state.clock += dt;
  if (state.toastT > 0) state.toastT = Math.max(0, state.toastT - dt);
  if (state.panel) return '';
  switch (state.mode) {
    case 'casting':
      state.castT += dt;
      state.lineSag = lerp(0.62, 0.42, clamp(state.castT / CAST_SECONDS, 0, 1));
      if (state.castT >= CAST_SECONDS) {
        state.mode = 'waiting';
        state.waitT = 0;
        state.nibbleT = 1.7 + state.random() * 2.1;
        state.hint = 'Watch the float. A true bite pulls it under.';
      }
      return 'casted';
    case 'waiting':
      state.waitT += dt;
      state.bobber.drift = Math.sin(state.clock * 0.8) * 4;
      state.bobber.dip = Math.sin(state.clock * 2.1) * 2;
      state.nibbleT -= dt;
      if (state.nibbleT <= 0) {
        if (state.fakeLeft > 0) {
          state.mode = 'nibble';
          state.nibble = { t: 0, fake: true };
          state.fakeLeft -= 1;
          state.nibbleT = 1.5 + state.random() * 1.6;
          setToast(state, 'A nibble… let it go.', 1.6);
          return 'nibble';
        }
        state.mode = 'bite';
        state.biteT = BITE_WINDOW;
        state.bobber.dip = 12;
        setToast(state, 'Strike!', 0.9);
        return 'bite';
      }
      return '';
    case 'nibble':
      state.nibble.t += dt;
      state.bobber.dip = 2 + Math.sin(state.nibble.t * 19) * 2.5 + Math.min(4, state.nibble.t * 12);
      if (state.nibble.t > 0.52) {
        state.nibble = null;
        state.mode = 'waiting';
      }
      return '';
    case 'bite':
      state.biteT -= dt;
      state.bobber.dip = 18 + Math.sin(state.clock * 26) * 4;
      state.lineSag = 0.08;
      if (state.biteT <= 0) {
        state.mode = 'waiting';
        state.bobber.dip = 0;
        state.fakeLeft = 1 + Math.floor(state.random() * 2);
        state.nibbleT = 2.2 + state.random() * 1.9;
        state.stats.misses += 1;
        setToast(state, 'Missed it. The float came back up.', 2.3);
        return 'missed';
      }
      return '';
    case 'fight':
      return updateFight(state, dt, held);
    case 'landed':
      state.bobber.dip = Math.max(0, state.bobber.dip - dt * 18);
      return '';
    default:
      return '';
  }
}

/** The fish silhouettes shown under the surface while a cast is out. */
export function fishShadows(state) {
  if (!state.biteFish) return [];
  const fish = FISH[state.biteFish];
  const node = spotOf(state);
  return [
    { key: state.biteFish, x: node.bobberX - 150, y: FIELD.waterline + 150, scale: 0.9, alpha: 0.28 },
    { key: state.biteFish, x: node.bobberX + 90, y: FIELD.waterline + 208, scale: 0.62, alpha: 0.18 },
  ].filter(() => fish);
}

export function daySummary(state) {
  return {
    fish: state.catchCount,
    kg: Math.round(state.dayWeight * 10) / 10,
    coins: state.dayCoins,
    best: state.creel.reduce((best, entry) => (entry.kg > (best?.kg ?? 0) ? entry : best), null),
  };
}

export function stepWorld(state, held) {
  return updateWorld(state, STEP, held);
}
