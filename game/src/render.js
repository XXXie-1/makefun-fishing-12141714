// The frame: scale the 1280x720 scene to the window, optionally push in for a close-up, then lay
// the interface over the picture. The HUD, the tug-of-war meter, the creel ledger and the water /
// hour / gear chooser all live here. Keeping the interface in its own file is what lets paint.js
// stay a pure landscape painter.
import {
  FISH, FONT_DISPLAY, FONT_MONO, FONT_UI, FIELD, GEAR_ROWS, LURES, PANEL, RODS, SHOP,
  SPOT_CARDS, SPOTS, TIME_CHIPS, TIMES,
} from './config.js';
import { paintFish, paintFishBadge, paintWorld, alpha, roundRect, spacedText } from './paint.js';
import { daySummary, rodOf, spotOf, timeOf } from './world.js';

const { width: W, height: H } = FIELD;

function text(ctx, value, x, y, size, color, font = FONT_UI, align = 'left', baseline = 'alphabetic') {
  ctx.font = `${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(value, x, y);
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function panelGlass(ctx, x, y, w, h, radius = 16) {
  ctx.save();
  ctx.shadowColor = 'rgba(5,8,10,0.45)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  const fill = ctx.createLinearGradient(x, y, x, y + h);
  fill.addColorStop(0, 'rgba(19,27,31,0.86)');
  fill.addColorStop(1, 'rgba(11,17,21,0.9)');
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, radius);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(235,200,140,0.26)';
  ctx.lineWidth = 1;
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius);
  ctx.stroke();
  ctx.restore();
}

function parchment(ctx, x, y, w, h, radius = 16) {
  ctx.save();
  ctx.shadowColor = 'rgba(5,8,10,0.55)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  const fill = ctx.createLinearGradient(x, y, x + w, y + h);
  fill.addColorStop(0, '#f3e7cd');
  fill.addColorStop(0.55, '#ead9b8');
  fill.addColorStop(1, '#d6bf98');
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, radius);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(84,60,35,0.32)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,248,230,0.5)';
  ctx.lineWidth = 1;
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, Math.max(4, radius - 4));
  ctx.stroke();
  ctx.restore();
}

function keycap(ctx, label, x, y, width, accent) {
  const h = 28;
  ctx.save();
  ctx.fillStyle = 'rgba(10,15,18,0.76)';
  roundRect(ctx, x, y - 19, width, h, 6);
  ctx.fill();
  ctx.strokeStyle = alpha(accent, 0.5);
  ctx.lineWidth = 1;
  roundRect(ctx, x + 0.5, y - 18.5, width - 1, h - 1, 6);
  ctx.stroke();
  text(ctx, label, x + width / 2, y, 11, accent, FONT_MONO, 'center', 'middle');
  ctx.restore();
  return x + width + 10;
}

function coin(ctx, x, y, r, color) {
  ctx.save();
  const fill = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 1, x, y, r);
  fill.addColorStop(0, '#ffe9b1');
  fill.addColorStop(0.55, color);
  fill.addColorStop(1, '#9c6a2c');
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(94,60,22,0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, r - 1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function paintBrand(ctx, state) {
  const time = timeOf(state);
  ctx.save();
  const wash = ctx.createLinearGradient(0, 0, 0, 146);
  wash.addColorStop(0, 'rgba(7,12,16,0.68)');
  wash.addColorStop(0.62, 'rgba(7,12,16,0.24)');
  wash.addColorStop(1, 'rgba(7,12,16,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, 146);

  ctx.strokeStyle = alpha(time.accent, 0.85);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(46, 36);
  ctx.lineTo(46, 74);
  ctx.stroke();

  ctx.font = `32px ${FONT_DISPLAY}`;
  ctx.fillStyle = time.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  spacedText(ctx, 'HARBOURLIGHT', 60, 61, 3.4);

  text(ctx, 'ONE MORE CAST  ·  A DAY ON THE WATER', 62, 80, 9.5, alpha(time.ink, 0.58), FONT_UI, 'left');

  // Time and place pill, centred but small enough to leave the sky alone.
  const label = `${time.name.toUpperCase()}  ·  ${time.clock}   |   ${spotOf(state).name.toUpperCase()}`;
  ctx.font = `11px ${FONT_UI}`;
  const width = ctx.measureText(label).width + 48;
  ctx.fillStyle = 'rgba(9,15,19,0.5)';
  roundRect(ctx, W / 2 - width / 2, 24, width, 30, 15);
  ctx.fill();
  ctx.strokeStyle = alpha(time.accent, 0.22);
  ctx.lineWidth = 1;
  roundRect(ctx, W / 2 - width / 2 + 0.5, 24.5, width - 1, 29, 15);
  ctx.stroke();
  ctx.fillStyle = time.accent;
  ctx.beginPath();
  ctx.arc(W / 2 - width / 2 + 17, 39, 3.5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, label, W / 2 + 6, 43, 10.5, alpha(time.ink, 0.8), FONT_UI, 'center');
  ctx.restore();
}

function paintStats(ctx, state) {
  const time = timeOf(state);
  const summary = daySummary(state);
  const catches = state.catchCount || state.creel.length;
  const kg = state.dayWeight || summary.kg;
  ctx.save();

  // A dark glass shelf keeps the day's numbers legible over sun, spray or parchment.
  ctx.fillStyle = 'rgba(8,14,18,0.46)';
  roundRect(ctx, 856, 16, 388, 64, 10);
  ctx.fill();
  ctx.strokeStyle = alpha(time.accent, 0.2);
  ctx.lineWidth = 1;
  roundRect(ctx, 856.5, 16.5, 387, 63, 10);
  ctx.stroke();

  // Catch count.
  const left = 884;
  paintFishBadge(ctx, state.fish ?? state.creel.at(-1)?.species ?? 'bass', left + 22, 50, 0.24, true);
  text(ctx, 'CATCH', left + 54, 38, 9, alpha(time.ink, 0.6), FONT_UI, 'left');
  text(ctx, pad2(catches), left + 54, 62, 28, time.ink, FONT_DISPLAY, 'left');
  text(ctx, `${kg.toFixed(1)} kg in the creel`, left + 108, 60, 10, alpha(time.ink, 0.62), FONT_UI, 'left');

  // Coins.
  coin(ctx, 1118, 46, 9, time.accent);
  text(ctx, String(state.coins), 1134, 54, 22, time.ink, FONT_DISPLAY, 'left');
  text(ctx, 'COIN', 1134, 68, 8, alpha(time.ink, 0.55), FONT_UI, 'left');
  ctx.restore();
}

function paintTension(ctx, state) {
  const fight = state.fight;
  if (!fight) return;
  const fish = FISH[fight.key];
  const rod = rodOf(state);
  const tension = Math.max(0, Math.min(1, fight.tension));
  const time = timeOf(state);
  const x = 332;
  const y = 590;
  const w = 616;
  const h = 108;

  panelGlass(ctx, x, y, w, h, 15);
  text(ctx, 'THE PULL', x + 24, y + 29, 10, alpha(time.ink, 0.6), FONT_UI, 'left');
  text(ctx, `${fish.name.toUpperCase()}  ·  ${fight.weight.toFixed(1)} KG`, x + 24, y + 50, 14, time.ink, FONT_UI, 'left');
  text(ctx, `${rod.name.toUpperCase()}  ·  ${rod.line} LB LINE`, x + w - 24, y + 29, 9, alpha(time.ink, 0.55), FONT_UI, 'right');
  text(ctx, `${Math.round(tension * 100)}%`, x + w - 24, y + 53, 19, tension > 0.82 ? '#f08a6a' : time.accent, FONT_MONO, 'right');

  // Safe band and danger band behind the fill.
  const bx = x + 24;
  const by = y + 64;
  const bw = w - 48;
  const bh = 15;
  ctx.save();
  roundRect(ctx, bx, by, bw, bh, 7);
  ctx.fillStyle = 'rgba(4,8,10,0.65)';
  ctx.fill();
  const safe = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  safe.addColorStop(0, 'rgba(111,157,145,0.45)');
  safe.addColorStop(0.32, 'rgba(208,178,107,0.38)');
  safe.addColorStop(0.78, 'rgba(220,151,84,0.46)');
  safe.addColorStop(0.84, 'rgba(203,81,59,0.7)');
  safe.addColorStop(1, 'rgba(160,44,35,0.9)');
  ctx.fillStyle = safe;
  roundRect(ctx, bx, by, bw, bh, 7);
  ctx.fill();

  // The line load.
  const fillWidth = Math.max(4, bw * tension);
  const load = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  load.addColorStop(0, '#89b9ab');
  load.addColorStop(0.45, '#e6cc8a');
  load.addColorStop(0.78, '#e6a45e');
  load.addColorStop(1, '#dc5f45');
  ctx.fillStyle = load;
  roundRect(ctx, bx, by, fillWidth, bh, 7);
  ctx.fill();

  // Tick marks at the edges of the safe window.
  ctx.strokeStyle = 'rgba(248,239,215,0.4)';
  ctx.lineWidth = 1;
  for (const tick of [0.2, 0.4, 0.6, 0.8]) {
    ctx.beginPath();
    ctx.moveTo(bx + bw * tick, by - 2);
    ctx.lineTo(bx + bw * tick, by + bh + 2);
    ctx.stroke();
  }
  // Marker.
  const mx = bx + bw * tension;
  ctx.fillStyle = '#fbf2db';
  ctx.beginPath();
  ctx.moveTo(mx, by - 3);
  ctx.lineTo(mx + 6, by - 10);
  ctx.lineTo(mx - 6, by - 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,14,12,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(mx, by);
  ctx.lineTo(mx, by + bh);
  ctx.stroke();
  ctx.restore();

  const instruction = state.shell?.held
    ? 'REELING — release before the line parts'
    : 'HOLD SPACE OR THE MOUSE TO REEL  ·  RELEASE TO GIVE LINE';
  text(ctx, instruction, W / 2, y + h - 10, 10, alpha(time.ink, 0.66), FONT_UI, 'center');
}

function paintPrompt(ctx, state) {
  const time = timeOf(state);
  if (state.panel || state.mode === 'fight') return;
  ctx.save();
  const x = 46;
  const y = 636;
  let cap = 'SPACE';
  let copy = 'cast';
  if (state.mode === 'waiting' || state.mode === 'nibble') {
    cap = 'WAIT';
    copy = 'read the float — do not strike a nibble';
  } else if (state.mode === 'bite') {
    cap = 'SPACE';
    copy = 'strike now';
  } else if (state.mode === 'landed') {
    cap = 'SPACE';
    copy = 'return the fish and cast again';
  } else if (state.mode === 'casting') {
    cap = '···';
    copy = 'the line is flying';
  }
  const accent = state.mode === 'bite' ? '#f3a36f' : time.accent;
  const cursor = keycap(ctx, cap, x, y, cap.length * 8 + 18, accent);
  text(ctx, copy, cursor + 4, y - 4, 13, alpha(time.ink, 0.86), FONT_UI, 'left');
  text(ctx, 'T spots   ·   L creel   ·   Q / E gear', x + 2, y + 26, 9.5, alpha(time.ink, 0.45), FONT_UI, 'left');
  ctx.restore();
}

function paintToast(ctx, state) {
  if (!state.toast || state.toastT <= 0) return;
  const time = timeOf(state);
  ctx.save();
  ctx.font = `13px ${FONT_UI}`;
  const width = ctx.measureText(state.toast).width + 44;
  const x = W / 2 - width / 2;
  const y = 112;
  ctx.globalAlpha = Math.min(1, state.toastT * 2.2);
  ctx.fillStyle = 'rgba(9,15,18,0.78)';
  roundRect(ctx, x, y, width, 34, 17);
  ctx.fill();
  ctx.strokeStyle = alpha(time.accent, 0.32);
  ctx.stroke();
  text(ctx, state.toast, W / 2, y + 22, 12, alpha(time.ink, 0.92), FONT_UI, 'center');
  ctx.restore();
}

function paintCatchCard(ctx, state) {
  if (state.mode !== 'landed' || !state.lastCatch) return;
  const entry = state.lastCatch;
  const time = timeOf(state);
  const x = 360;
  const y = 206;
  const w = 560;
  const h = 204;
  parchment(ctx, x, y, w, h, 18);
  text(ctx, 'LANDED', x + 32, y + 40, 10, '#8a6f4a', FONT_UI, 'left');
  text(ctx, entry.name, x + 32, y + 78, 31, '#2f2a21', FONT_DISPLAY, 'left');
  text(ctx, `${entry.kg.toFixed(1)} kg`, x + 32, y + 130, 38, '#7d4e2a', FONT_DISPLAY, 'left');
  text(ctx, `+${entry.coins} c`, x + w - 36, y + 130, 34, '#7d4e2a', FONT_DISPLAY, 'right');
  text(ctx, `${spotOf(state).name}  ·  ${time.name}  ·  ${rodOf(state).name}`, x + 32, y + 168, 10, '#8a7150', FONT_UI, 'left');
  paintFish(ctx, entry.species, x + w - 112, y + 66, 0.7, { rotation: -0.1 });
  text(ctx, 'SPACE to return it to the creel', x + w - 36, y + 178, 9, '#8a7150', FONT_UI, 'right');
}

function paintCreel(ctx, state) {
  const p = PANEL;
  const time = timeOf(state);
  const entries = state.creel;
  const summary = daySummary(state);
  parchment(ctx, p.x, p.y, p.w, p.h, 18);

  text(ctx, "THE DAY'S CREEL", p.x + 32, p.y + 54, 28, '#2d291f', FONT_DISPLAY, 'left');
  text(ctx, `DAY ${state.day}  ·  ${spotOf(state).name.toUpperCase()}  ·  ${time.name.toUpperCase()}`, p.x + 33, p.y + 78, 10, '#7e6847', FONT_UI, 'left');
  text(ctx, 'HARBOURLIGHT', p.x + p.w - 32, p.y + 44, 9, '#8d7755', FONT_UI, 'right');
  text(ctx, `${entries.length} FISH`, p.x + p.w - 32, p.y + 66, 11, '#5d4a31', FONT_MONO, 'right');

  ctx.strokeStyle = 'rgba(90,66,38,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(p.x + 32, p.y + 94);
  ctx.lineTo(p.x + p.w - 32, p.y + 94);
  ctx.stroke();

  const rowH = 43;
  const startY = p.y + 118;
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    const rowY = startY + index * rowH;
    if (index % 2 === 0) {
      ctx.fillStyle = 'rgba(111,81,42,0.055)';
      ctx.fillRect(p.x + 22, rowY - 6, p.w - 44, rowH - 3);
    }
    if (index === entries.length - 1 && entries.length > 2) {
      ctx.fillStyle = 'rgba(193,143,61,0.14)';
      ctx.fillRect(p.x + 22, rowY - 6, p.w - 44, rowH - 3);
      text(ctx, 'BEST', p.x + p.w - 28, rowY + 8, 8, '#9a6b28', FONT_UI, 'right');
    }
    paintFishBadge(ctx, entry.species, p.x + 52, rowY + 14, 0.22, true);
    text(ctx, entry.name, p.x + 86, rowY + 13, 15, '#332b20', FONT_UI, 'left');
    text(ctx, `${entry.clock}  ·  ${entry.kg.toFixed(1)} kg`, p.x + 86, rowY + 29, 9, '#8a7452', FONT_UI, 'left');
    text(ctx, `${entry.coins} c`, p.x + p.w - 58, rowY + 16, 15, '#6f4426', FONT_MONO, 'right');
    ctx.strokeStyle = 'rgba(90,66,38,0.14)';
    ctx.beginPath();
    ctx.moveTo(p.x + 32, rowY + rowH - 8);
    ctx.lineTo(p.x + p.w - 32, rowY + rowH - 8);
    ctx.stroke();
  }

  const totalY = p.y + p.h - 150;
  ctx.strokeStyle = 'rgba(90,66,38,0.4)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(p.x + 32, totalY - 24);
  ctx.lineTo(p.x + p.w - 32, totalY - 24);
  ctx.stroke();
  text(ctx, "DAY'S TAKINGS", p.x + 32, totalY + 8, 10, '#806947', FONT_UI, 'left');
  text(ctx, `${summary.fish} FISH  ·  ${summary.kg.toFixed(1)} KG`, p.x + 32, totalY + 30, 11, '#5f4b30', FONT_MONO, 'left');
  text(ctx, `${summary.coins} c`, p.x + p.w - 32, totalY + 24, 40, '#6f4426', FONT_DISPLAY, 'right');

  // The shop shelf along the bottom of the ledger.
  const shopY = p.y + p.h - 88;
  ctx.fillStyle = 'rgba(74,53,29,0.08)';
  roundRect(ctx, p.x + 20, shopY - 14, p.w - 40, 76, 10);
  ctx.fill();
  text(ctx, 'SHOP', p.x + 34, shopY + 2, 9, '#8a7250', FONT_UI, 'left');
  text(ctx, `${state.coins} c to spend`, p.x + 34, shopY + 26, 10, '#5e4a30', FONT_MONO, 'left');
  const items = SHOP;
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const bx = p.x + 130 + index * 130;
    const owned = state.upgrades?.[item.id];
    ctx.fillStyle = owned ? 'rgba(105,132,100,0.18)' : 'rgba(255,249,232,0.34)';
    roundRect(ctx, bx, shopY - 14, 118, 62, 7);
    ctx.fill();
    ctx.strokeStyle = owned ? 'rgba(77,107,75,0.4)' : 'rgba(105,77,41,0.22)';
    ctx.lineWidth = 1;
    roundRect(ctx, bx + 0.5, shopY - 13.5, 117, 61, 7);
    ctx.stroke();
    text(ctx, item.name, bx + 9, shopY + 2, 10.5, '#403525', FONT_UI, 'left');
    text(ctx, owned ? 'OWNED' : `${item.price} c`, bx + 9, shopY + 22, 12, owned ? '#54704f' : '#6d4425', FONT_MONO, 'left');
    text(ctx, item.blurb, bx + 9, shopY + 36, 7.2, '#8b7453', FONT_UI, 'left');
  }
  text(ctx, 'L close  ·  click a card to buy', p.x + p.w - 30, p.y + p.h - 6, 8, '#917a57', FONT_UI, 'right');
}

function paintSpotThumb(ctx, spot, x, y, w, h, time) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 8);
  ctx.clip();
  const sky = ctx.createLinearGradient(x, y, x, y + h);
  sky.addColorStop(0, alpha(time.sky[2], 0.9));
  sky.addColorStop(1, alpha(time.sky[3], 0.95));
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = alpha(time.water[1], 0.95);
  ctx.fillRect(x, y + h * 0.58, w, h * 0.42);
  ctx.fillStyle = alpha(time.far, 0.75);
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.6);
  if (spot.farShore === 'rock') {
    ctx.lineTo(x + w * 0.16, y + h * 0.4);
    ctx.lineTo(x + w * 0.3, y + h * 0.53);
    ctx.lineTo(x + w * 0.48, y + h * 0.36);
    ctx.lineTo(x + w * 0.68, y + h * 0.52);
    ctx.lineTo(x + w, y + h * 0.46);
  } else if (spot.farShore === 'marsh') {
    ctx.lineTo(x + w * 0.25, y + h * 0.52);
    ctx.lineTo(x + w * 0.55, y + h * 0.55);
    ctx.lineTo(x + w, y + h * 0.5);
  } else {
    ctx.lineTo(x + w * 0.2, y + h * 0.42);
    ctx.lineTo(x + w * 0.45, y + h * 0.55);
    ctx.lineTo(x + w * 0.7, y + h * 0.48);
    ctx.lineTo(x + w, y + h * 0.52);
  }
  ctx.lineTo(x + w, y + h * 0.62);
  ctx.lineTo(x, y + h * 0.64);
  ctx.closePath();
  ctx.fill();
  if (spot.farShore === 'marsh') {
    ctx.strokeStyle = alpha(time.land, 0.8);
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 8 + i * 6, y + h * 0.62);
      ctx.lineTo(x + 8 + i * 6 + (i % 3) * 2, y + h * 0.3 - (i % 4) * 3);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = alpha(time.land, 0.9);
    ctx.fillRect(x + w * 0.72, y + h * 0.24, 3, h * 0.32);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.72 - 6, y + h * 0.26);
    ctx.lineTo(x + w * 0.72 + 5, y + h * 0.17);
    ctx.lineTo(x + w * 0.72 + 16, y + h * 0.26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = alpha(time.land, 0.75);
  ctx.fillRect(x + w * 0.08, y + h * 0.72, w * 0.3, 3);
  ctx.fillRect(x + w * 0.12, y + h * 0.72, 2, h * 0.18);
  ctx.restore();
}

function paintSpots(ctx, state) {
  const p = { x: 34, y: 412, w: 1212, h: 286 };
  panelGlass(ctx, p.x, p.y, p.w, p.h, 18);
  const time = timeOf(state);
  text(ctx, 'CHOOSE YOUR WATER', p.x + 36, p.y + 30, 20, time.ink, FONT_DISPLAY, 'left');
  text(ctx, 'Three marks, five hours. Water, light and lure decide what rises.', p.x + 37, p.y + 47, 9.5, alpha(time.ink, 0.58), FONT_UI, 'left');
  text(ctx, 'T close', p.x + p.w - 34, p.y + 28, 9, alpha(time.ink, 0.5), FONT_UI, 'right');

  for (let index = 0; index < SPOTS.length; index += 1) {
    const spot = SPOTS[index];
    const card = SPOT_CARDS[index];
    const selected = state.spot === spot.id;
    ctx.fillStyle = selected ? 'rgba(236,190,112,0.12)' : 'rgba(9,15,18,0.32)';
    roundRect(ctx, card.x, card.y, card.w, card.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? alpha(time.accent, 0.9) : 'rgba(236,220,190,0.15)';
    ctx.lineWidth = selected ? 1.6 : 1;
    roundRect(ctx, card.x + 0.5, card.y + 0.5, card.w - 1, card.h - 1, 10);
    ctx.stroke();
    if (selected) {
      ctx.fillStyle = time.accent;
      ctx.beginPath();
      ctx.arc(card.x + card.w - 15, card.y + 14, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    paintSpotThumb(ctx, spot, card.x + card.w - 88, card.y + 11, 72, 66, time);
    text(ctx, spot.name, card.x + 16, card.y + 23, 17, time.ink, FONT_DISPLAY, 'left');
    text(ctx, spot.tagline, card.x + 16, card.y + 39, 8.5, alpha(time.ink, 0.54), FONT_UI, 'left');
    text(ctx, `${spot.miles.toFixed(1)} mi from harbour`, card.x + 16, card.y + 51, 7.2, alpha(time.ink, 0.4), FONT_UI, 'left');
    const species = Object.keys(spot.fish).slice(0, 3);
    for (let s = 0; s < species.length; s += 1) {
      paintFishBadge(ctx, species[s], card.x + 28 + s * 28, card.y + 69, 0.14, true);
    }
    text(ctx, selected ? 'SELECTED' : 'CLICK TO FISH HERE', card.x + 16, card.y + 82, 7.2, selected ? time.accent : alpha(time.ink, 0.38), FONT_MONO, 'left');
  }

  text(ctx, 'THE HOUR', p.x + 36, TIME_CHIPS[0].y - 7, 8.5, alpha(time.ink, 0.48), FONT_UI, 'left');
  for (let index = 0; index < TIMES.length; index += 1) {
    const chip = TIME_CHIPS[index];
    const item = TIMES[index];
    const selected = state.time === item.id;
    ctx.fillStyle = selected ? alpha(time.accent, 0.18) : 'rgba(9,15,18,0.3)';
    roundRect(ctx, chip.x, chip.y, chip.w, chip.h, 20);
    ctx.fill();
    ctx.strokeStyle = selected ? alpha(time.accent, 0.8) : 'rgba(236,220,190,0.14)';
    ctx.lineWidth = 1;
    roundRect(ctx, chip.x + 0.5, chip.y + 0.5, chip.w - 1, chip.h - 1, 20);
    ctx.stroke();
    ctx.fillStyle = selected ? time.accent : alpha(time.ink, 0.45);
    ctx.beginPath();
    if (item.moon) {
      ctx.arc(chip.x + 17, chip.y + 20, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = alpha('#0b151c', 0.85);
      ctx.beginPath();
      ctx.arc(chip.x + 14, chip.y + 18, 4.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.arc(chip.x + 17, chip.y + 20, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, item.name, chip.x + 30, chip.y + 17, 9.5, selected ? time.ink : alpha(time.ink, 0.7), FONT_UI, 'left');
    text(ctx, item.clock, chip.x + 30, chip.y + 29, 7, alpha(time.ink, 0.4), FONT_MONO, 'left');
  }

  // Rods and lures.
  const rodRow = GEAR_ROWS.rod;
  text(ctx, 'ROD', rodRow.x, rodRow.y - 7, 8, alpha(time.ink, 0.48), FONT_UI, 'left');
  for (let index = 0; index < RODS.length; index += 1) {
    const rod = RODS[index];
    const bx = rodRow.x + index * (rodRow.w + rodRow.gap);
    const selected = state.rod === rod.id;
    ctx.fillStyle = selected ? alpha(time.accent, 0.16) : 'rgba(9,15,18,0.32)';
    roundRect(ctx, bx, rodRow.y, rodRow.w, rodRow.h, 7);
    ctx.fill();
    ctx.strokeStyle = selected ? alpha(time.accent, 0.7) : 'rgba(236,220,190,0.13)';
    ctx.lineWidth = 1;
    roundRect(ctx, bx + 0.5, rodRow.y + 0.5, rodRow.w - 1, rodRow.h - 1, 7);
    ctx.stroke();
    text(ctx, rod.name, bx + 9, rodRow.y + 16, 9.2, selected ? time.ink : alpha(time.ink, 0.66), FONT_UI, 'left');
    text(ctx, `${rod.line} lb · reel ${Math.round(rod.reel * 100)}`, bx + 9, rodRow.y + 30, 7, alpha(time.ink, 0.42), FONT_MONO, 'left');
  }

  const lureRow = GEAR_ROWS.lure;
  text(ctx, 'LURE', lureRow.x, lureRow.y - 7, 8, alpha(time.ink, 0.48), FONT_UI, 'left');
  for (let index = 0; index < LURES.length; index += 1) {
    const lure = LURES[index];
    const bx = lureRow.x + index * (lureRow.w + lureRow.gap);
    const selected = state.lure === lure.id;
    ctx.fillStyle = selected ? alpha(time.accent, 0.16) : 'rgba(9,15,18,0.32)';
    roundRect(ctx, bx, lureRow.y, lureRow.w, lureRow.h, 7);
    ctx.fill();
    ctx.strokeStyle = selected ? alpha(time.accent, 0.7) : 'rgba(236,220,190,0.13)';
    ctx.lineWidth = 1;
    roundRect(ctx, bx + 0.5, lureRow.y + 0.5, lureRow.w - 1, lureRow.h - 1, 7);
    ctx.stroke();
    ctx.fillStyle = lure.color;
    ctx.beginPath();
    ctx.ellipse(bx + 13, lureRow.y + 16, 6, 3, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = alpha(lure.flash, 0.7);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(bx + 19, lureRow.y + 16);
    ctx.quadraticCurveTo(bx + 23, lureRow.y + 11, bx + 27, lureRow.y + 15);
    ctx.stroke();
    text(ctx, lure.name.replace('Harbour ', ''), bx + 31, lureRow.y + 16, 8.6, selected ? time.ink : alpha(time.ink, 0.66), FONT_UI, 'left');
    text(ctx, lure.depth, bx + 9, lureRow.y + 31, 6.5, alpha(time.ink, 0.42), FONT_UI, 'left');
  }
  text(ctx, 'Q / E cycle gear', p.x + p.w - 34, GEAR_ROWS.lure.y + 26, 8, alpha(time.ink, 0.4), FONT_UI, 'right');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / W, height / H);
    view.x = (width - W * view.scale) / 2;
    view.y = (height - H * view.scale) / 2;
  }

  function draw(state, options = {}) {
    const time = timeOf(state);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b1319';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    ctx.fillStyle = time.sky[0];
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    if (options.camera) {
      ctx.translate(W / 2, H / 2);
      ctx.scale(options.camera.scale, options.camera.scale);
      ctx.translate(-options.camera.x, -options.camera.y);
    }
    paintWorld(ctx, state);
    ctx.restore();

    if (options.hud !== false) {
      paintBrand(ctx, state);
      paintStats(ctx, state);
      if (state.panel === 'creel') paintCreel(ctx, state);
      else if (state.panel === 'spots') paintSpots(ctx, state);
      else {
        paintCatchCard(ctx, state);
        paintTension(ctx, state);
        paintPrompt(ctx, state);
      }
      paintToast(ctx, state);
      if (options.shotLabel) {
        text(ctx, options.shotLabel, W - 26, H - 18, 8.5, 'rgba(244,236,216,0.35)', FONT_MONO, 'right');
      }
    }
    return { view };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize, view };
}