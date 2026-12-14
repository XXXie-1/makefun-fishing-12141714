// Boot and the one loop. The scene advances in fixed 1/60 s steps; input is read once a frame.
// ?shot=cover|fight|creel|spots stages a frame for the screenshots and sets window.__shotReady
// after painting it twice, so a headless browser can capture exactly what the game draws.
import {
  GEAR_ROWS, LURES, PANEL, RODS, SHOP, SPOT_CARDS, STEP, TIME_CHIPS, TIMES,
} from './config.js';
import { createInput } from './input.js';
import {
  buyUpgrade, chooseLure, chooseRod, chooseSpot, chooseTime, closePanel, createWorld,
  cycleLure, cycleRod, openPanel, strike, updateWorld,
} from './world.js';
import { createRenderer } from './render.js';
import { stageShot } from './scenes.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

const MAX_FRAME = 0.25;
const HOTKEYS = new Set(['spots', 'creel', 'nextRod', 'nextLure', 'recall', 'close']);

function hit(rect, point) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

function handlePanelClick(state, point) {
  if (state.panel === 'spots') {
    for (let index = 0; index < SPOT_CARDS.length; index += 1) {
      if (hit(SPOT_CARDS[index], point)) {
        chooseSpot(state, ['oldJetty', 'reedBank', 'lighthouse'][index]);
        return true;
      }
    }
    for (let index = 0; index < TIME_CHIPS.length; index += 1) {
      if (hit(TIME_CHIPS[index], point)) {
        chooseTime(state, TIMES[index].id);
        return true;
      }
    }
    const rodRow = GEAR_ROWS.rod;
    for (let index = 0; index < RODS.length; index += 1) {
      const rect = { x: rodRow.x + index * (rodRow.w + rodRow.gap), y: rodRow.y, w: rodRow.w, h: rodRow.h };
      if (hit(rect, point)) {
        chooseRod(state, RODS[index].id);
        return true;
      }
    }
    const lureRow = GEAR_ROWS.lure;
    for (let index = 0; index < LURES.length; index += 1) {
      const rect = { x: lureRow.x + index * (lureRow.w + lureRow.gap), y: lureRow.y, w: lureRow.w, h: lureRow.h };
      if (hit(rect, point)) {
        chooseLure(state, LURES[index].id);
        return true;
      }
    }
    return false;
  }

  if (state.panel === 'creel') {
    const shopY = PANEL.y + PANEL.h - 88;
    for (let index = 0; index < SHOP.length; index += 1) {
      const rect = { x: PANEL.x + 130 + index * 130, y: shopY - 14, w: 118, h: 62 };
      if (hit(rect, point)) {
        buyUpgrade(state, SHOP[index].id);
        return true;
      }
    }
  }
  return false;
}

function runShot(name) {
  const staged = stageShot(name);
  window.__shotState = staged.state;
  let painted = 0;
  function paint() {
    renderer.draw(staged.state, { camera: staged.camera, hud: true });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const state = createWorld(seed);
  window.__harbourlight = state;
  let accumulator = 0;
  let last = performance.now();
  let announcedMode = '';

  function announce(message) {
    status.textContent = message;
  }

  function handleClick() {
    const point = input.takeClick();
    if (!point) return false;
    if (state.panel) return handlePanelClick(state, point);
    return false;
  }

  function handleHotkey(key) {
    if (!HOTKEYS.has(key)) return;
    if (key === 'spots') openPanel(state, 'spots');
    else if (key === 'creel') openPanel(state, 'creel');
    else if (key === 'nextRod') cycleRod(state);
    else if (key === 'nextLure') cycleLure(state);
    else if (key === 'recall') {
      state.mode = 'explore';
      state.panel = null;
      state.lastCatch = null;
    } else if (key === 'close') {
      closePanel(state);
      state.lastCatch = null;
      if (state.mode === 'landed') state.mode = 'explore';
    }
  }

  function step() {
    const pressed = input.pressed();
    if (state.panel) {
      // The panel is modal; a press is consumed so it cannot also cast when the panel closes.
      if (pressed && input.pointer().y > 0) return;
      return;
    }
    if (pressed && state.mode === 'fight' && state.fight) {
      // A fresh jerk on the reel adds load: mashing the key breaks a line that steady holding would not.
      state.fight.tension = Math.min(1.2, state.fight.tension + 0.04);
    }
    if (pressed && state.mode !== 'fight') {
      const event = strike(state);
      if (event === 'hooked') announce('Fish on. Hold Space or the mouse to reel, release to give line.');
      else if (event === 'landed') announce('Landed.');
      else if (event === 'spooked') announce('Too early. That was only a nibble.');
    }
    const event = updateWorld(state, STEP, input.held());
    if (event === 'bite') announce('A true bite. Strike now.');
    else if (event === 'missed') announce('Missed. The float came back up.');
    else if (event === 'snapped') announce('The line parted.');
    else if (event === 'slipped') announce('The hook slipped.');
    else if (event === 'landed' && state.lastCatch) {
      announce(`${state.lastCatch.name}, ${state.lastCatch.kg} kilograms, ${state.lastCatch.coins} coins.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    handleClick();
    const hotkey = input.takeHotkey();
    if (hotkey) handleHotkey(hotkey);

    if (state.panel) {
      accumulator = 0;
      state.clock += 1 / 60;
    } else {
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
        if (state.panel) break;
      }
    }

    if (state.mode !== announcedMode) {
      announcedMode = state.mode;
      if (state.mode === 'waiting') announce('Cast out. Watch the float.');
      else if (state.mode === 'landed') announce('Catch landed.');
    }
    renderer.draw(state, { hud: true });
  }

  announce('Harbourlight. Space or click to cast.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
