// The picture: sky, far shore, three parallax water bands and their glints, the jetty, the angler,
// the line, the fish and the splash. No game rules and no HUD live here, so a screenshot scene and
// a live frame are painted by exactly the same hand.
import { FIELD, FISH, FONT_DISPLAY, RODS, SPOTS, TIMES } from './config.js';
import { clamp, createRandom, lerp, smoothstep } from './random.js';

const { width: W, height: H, horizon: HORIZON, waterline: WATER } = FIELD;

const rng = createRandom(0x51f15);
const STARS = Array.from({ length: 110 }, () => ({
  x: rng() * W, y: rng() * 300, r: 0.4 + rng() * 1.3, a: 0.25 + rng() * 0.75, tw: rng() * 6.28,
}));
const GLINTS = Array.from({ length: 170 }, () => ({
  x: rng() * W, y: WATER + 6 + rng() * (H - WATER - 8), w: 2 + rng() * 16, a: 0.08 + rng() * 0.3,
}));
const DROPS = Array.from({ length: 46 }, () => ({
  dx: (rng() - 0.5) * 180, lift: 30 + rng() * 130, size: 1.2 + rng() * 3.4, delay: rng() * 0.55,
}));
const GRAIN = Array.from({ length: 780 }, () => ({
  x: rng() * W, y: rng() * H, a: 0.008 + rng() * 0.03, s: rng() < 0.85 ? 1 : 2,
}));
const CLOUDS = [
  { x: 96, y: 88, s: 1.25, a: 0.38, stretch: 1.4 },
  { x: 420, y: 132, s: 0.8, a: 0.3, stretch: 1.9 },
  { x: 700, y: 70, s: 1.05, a: 0.26, stretch: 1.25 },
  { x: 1010, y: 112, s: 0.7, a: 0.33, stretch: 1.7 },
  { x: 1180, y: 62, s: 0.95, a: 0.2, stretch: 1.1 },
  { x: 250, y: 190, s: 0.55, a: 0.18, stretch: 2.2 },
];
const REEDS = Array.from({ length: 30 }, (_, index) => ({
  x: index < 18 ? 8 + rng() * 120 : W - 150 + rng() * 140,
  h: 90 + rng() * 190,
  lean: (rng() - 0.5) * 0.5,
  a: 0.35 + rng() * 0.35,
  head: rng() < 0.4,
}));
const LILIES = [
  { x: 76, y: 604, r: 44, a: 0.8 }, { x: 154, y: 648, r: 30, a: 0.65 },
  { x: 1108, y: 634, r: 36, a: 0.5 }, { x: 1182, y: 680, r: 24, a: 0.45 },
];

export function alpha(hex, a) {
  if (!hex) return `rgba(0,0,0,${a})`;
  if (hex.startsWith('rgba') || hex.startsWith('rgb')) return hex;
  const value = hex.replace('#', '');
  const n = value.length === 3
    ? value.split('').map((c) => parseInt(c + c, 16))
    : [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
  return `rgba(${n[0]},${n[1]},${n[2]},${a})`;
}

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function spacedText(ctx, text, x, y, spacing) {
  let cursor = x;
  for (const character of text) {
    ctx.fillText(character, cursor, y);
    cursor += ctx.measureText(character).width + spacing;
  }
  return cursor;
}

function timeOf(state) {
  return TIMES.find((time) => time.id === state.time) ?? TIMES[0];
}

function spotOf(state) {
  return SPOTS.find((spot) => spot.id === state.spot) ?? SPOTS[0];
}

function rodOf(state) {
  return RODS.find((rod) => rod.id === state.rod) ?? RODS[0];
}

function lureOf(state) {
  return LURES.find((lure) => lure.id === state.lure) ?? LURES[0];
}

// ---------------------------------------------------------------------------------------------
// Sky, light, clouds and birds
// ---------------------------------------------------------------------------------------------
function paintSky(ctx, state, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  sky.addColorStop(0, time.sky[0]);
  sky.addColorStop(0.42, time.sky[1]);
  sky.addColorStop(0.76, time.sky[2]);
  sky.addColorStop(1, time.sky[3]);
  ctx.fillStyle = sky;
  ctx.fillRect(-200, -200, W + 400, HORIZON + 260);

  if (time.stars > 0) {
    ctx.save();
    for (const star of STARS) {
      const twinkle = 0.65 + 0.35 * Math.sin(state.clock * 1.7 + star.tw);
      ctx.fillStyle = `rgba(245,238,211,${star.a * time.stars * twinkle * 0.85})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const light = time.moon ?? time.sun;
  if (light) {
    const glow = ctx.createRadialGradient(light.x, light.y, light.r * 0.4, light.x, light.y, light.r * 7.2);
    glow.addColorStop(0, alpha(light.glow, 0.34));
    glow.addColorStop(0.35, alpha(light.glow, 0.14));
    glow.addColorStop(1, alpha(light.glow, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(light.x - light.r * 8, light.y - light.r * 8, light.r * 16, light.r * 16);

    if (time.moon) {
      ctx.fillStyle = time.moon.color;
      ctx.beginPath();
      ctx.arc(light.x, light.y, light.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = alpha(time.sky[0], 0.2);
      ctx.beginPath();
      ctx.arc(light.x - 13, light.y - 8, 7, 0, Math.PI * 2);
      ctx.arc(light.x + 9, light.y + 12, 5, 0, Math.PI * 2);
      ctx.arc(light.x + 15, light.y - 13, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = alpha(time.moon.color, 0.22);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(light.x, light.y, light.r + 4, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = time.sun.color;
      ctx.beginPath();
      ctx.arc(light.x, light.y, light.r, 0, Math.PI * 2);
      ctx.fill();
      if (time.sun.diffuse) {
        ctx.fillStyle = alpha(time.sun.color, 0.1);
        ctx.beginPath();
        ctx.arc(light.x, light.y, light.r * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = alpha('#fff6df', 0.45);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(light.x, light.y, light.r + 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  paintClouds(ctx, time, state.clock);
  paintBirds(ctx, time, state.clock);
}

function paintClouds(ctx, time, clock) {
  for (let index = 0; index < CLOUDS.length; index += 1) {
    const cloud = CLOUDS[index];
    const drift = Math.sin(clock * 0.035 + index) * 12 + clock * 0.22;
    const x = cloud.x + drift;
    const y = cloud.y;
    const s = cloud.s;
    ctx.save();
    ctx.globalAlpha = cloud.a;
    const light = alpha(time.haze, 0.72);
    const shade = alpha(time.sky[1], 0.62);
    for (let layer = 0; layer < 2; layer += 1) {
      ctx.fillStyle = layer === 0 ? shade : light;
      ctx.beginPath();
      const lift = layer === 0 ? 7 : 0;
      ctx.ellipse(x, y + 12 + lift, 92 * s * cloud.stretch, 21 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 48 * s, y + 4 + lift, 48 * s * cloud.stretch, 18 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 55 * s, y - 2 + lift, 58 * s * cloud.stretch, 22 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 4 * s, y - 18 + lift, 42 * s, 28 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function paintBirds(ctx, time, clock) {
  ctx.save();
  ctx.strokeStyle = alpha(time.land, 0.5);
  ctx.lineWidth = 1.3;
  const birds = [
    { x: 160, y: 160, s: 1.0, p: 0.4 }, { x: 196, y: 146, s: 0.72, p: 1.5 },
    { x: 132, y: 142, s: 0.6, p: 2.8 },
  ];
  for (const bird of birds) {
    const flap = Math.sin(clock * 1.9 + bird.p) * 2.4;
    ctx.beginPath();
    ctx.moveTo(bird.x - 8 * bird.s, bird.y - flap);
    ctx.quadraticCurveTo(bird.x - 3 * bird.s, bird.y - 3 * bird.s, bird.x, bird.y);
    ctx.quadraticCurveTo(bird.x + 3 * bird.s, bird.y - 3 * bird.s, bird.x + 8 * bird.s, bird.y - flap);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// The far shore: a harbour town, a marsh or a rock, plus the lighthouse
// ---------------------------------------------------------------------------------------------
function paintFarShore(ctx, state, time) {
  const spot = spotOf(state);
  const haze = alpha(time.haze, 0.32);
  ctx.save();

  const far = ctx.createLinearGradient(0, 250, 0, WATER + 4);
  far.addColorStop(0, alpha(time.far, 0.85));
  far.addColorStop(1, alpha(time.far, 0.18));
  ctx.fillStyle = far;

  if (spot.farShore === 'marsh') {
    ctx.beginPath();
    ctx.moveTo(-40, 318);
    for (let x = -40; x <= W + 40; x += 36) {
      const y = 306 + Math.sin(x * 0.012) * 6 + Math.sin(x * 0.031) * 3;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + 40, WATER + 6);
    ctx.lineTo(-40, WATER + 6);
    ctx.closePath();
    ctx.fill();
    // A low hut and a wind-bent tree on the bank.
    ctx.fillStyle = alpha(time.land, 0.75);
    ctx.fillRect(880, 276, 62, 38);
    ctx.beginPath();
    ctx.moveTo(870, 278);
    ctx.lineTo(912, 254);
    ctx.lineTo(954, 278);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = alpha(time.land, 0.7);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(1040, 318);
    ctx.quadraticCurveTo(1030, 268, 1004, 252);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    for (let b = 0; b < 5; b += 1) {
      ctx.beginPath();
      ctx.moveTo(1030 - b * 5, 288 - b * 7);
      ctx.quadraticCurveTo(1006 - b * 9, 276 - b * 4, 992 - b * 12, 266 - b);
      ctx.stroke();
    }
  } else if (spot.farShore === 'rock') {
    ctx.beginPath();
    ctx.moveTo(-40, WATER + 4);
    ctx.lineTo(-40, 312);
    ctx.lineTo(90, 296);
    ctx.lineTo(170, 306);
    ctx.lineTo(260, 286);
    ctx.lineTo(340, 304);
    ctx.lineTo(470, 314);
    ctx.lineTo(640, 308);
    ctx.lineTo(760, 318);
    ctx.lineTo(850, 300);
    ctx.lineTo(940, 286);
    ctx.lineTo(1020, 296);
    ctx.lineTo(1080, 278);
    ctx.lineTo(1140, 302);
    ctx.lineTo(W + 40, 296);
    ctx.lineTo(W + 40, WATER + 4);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-40, WATER + 4);
    ctx.lineTo(-40, 300);
    ctx.lineTo(50, 280);
    ctx.lineTo(150, 292);
    ctx.lineTo(250, 276);
    ctx.lineTo(360, 292);
    ctx.lineTo(470, 304);
    ctx.lineTo(650, 310);
    ctx.lineTo(820, 308);
    ctx.lineTo(960, 314);
    ctx.lineTo(W + 40, 306);
    ctx.lineTo(W + 40, WATER + 4);
    ctx.closePath();
    ctx.fill();
    // Little roofs along the quay.
    ctx.fillStyle = alpha(time.land, 0.8);
    const roofs = [[58, 292, 38, 16], [108, 286, 30, 20], [148, 296, 48, 14], [212, 284, 34, 22], [262, 294, 44, 12], [326, 288, 26, 18]];
    for (const [x, y, w, h] of roofs) {
      ctx.fillRect(x, y, w, h);
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x + w / 2, y - h * 0.8);
      ctx.lineTo(x + w + 5, y);
      ctx.closePath();
      ctx.fill();
    }
    // Harbour wall.
    ctx.fillRect(0, 310, 410, 8);
  }

  // A soft band of haze where the land meets the water.
  const band = ctx.createLinearGradient(0, 284, 0, WATER + 10);
  band.addColorStop(0, alpha(time.haze, 0));
  band.addColorStop(0.65, haze);
  band.addColorStop(1, alpha(time.haze, 0));
  ctx.fillStyle = band;
  ctx.fillRect(0, 284, W, 74);
  ctx.restore();
}

function paintLighthouse(ctx, state, time) {
  const spot = spotOf(state);
  if (!spot.lighthouse) return;
  const x = spot.farShore === 'rock' ? 1094 : 1136;
  const base = 318;
  const towerH = 92;
  ctx.save();
  // Rock base.
  ctx.fillStyle = alpha(time.land, 0.9);
  ctx.beginPath();
  ctx.moveTo(x - 52, base + 4);
  ctx.lineTo(x - 24, base - 8);
  ctx.lineTo(x + 26, base - 5);
  ctx.lineTo(x + 54, base + 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = alpha('#e4dcc4', 0.78);
  ctx.beginPath();
  ctx.moveTo(x - 17, base - 8);
  ctx.lineTo(x - 10, base - towerH);
  ctx.lineTo(x + 10, base - towerH);
  ctx.lineTo(x + 17, base - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = alpha('#a35b50', 0.8);
  ctx.fillRect(x - 14, base - 52, 28, 10);
  ctx.fillRect(x - 11, base - towerH + 12, 22, 8);

  // Lantern room and roof.
  ctx.fillStyle = alpha('#3c3530', 0.9);
  ctx.fillRect(x - 13, base - towerH - 22, 26, 22);
  ctx.fillStyle = alpha(time.accent, 0.9);
  ctx.fillRect(x - 8, base - towerH - 18, 16, 12);
  ctx.beginPath();
  ctx.moveTo(x - 18, base - towerH - 22);
  ctx.lineTo(x, base - towerH - 38);
  ctx.lineTo(x + 18, base - towerH - 22);
  ctx.closePath();
  ctx.fill();

  // A warm halo at dusk and night.
  if (state.time === 'dusk' || state.time === 'night' || state.time === 'dawn') {
    const glow = ctx.createRadialGradient(x, base - towerH - 10, 2, x, base - towerH - 10, 92);
    glow.addColorStop(0, alpha(time.accent, 0.5));
    glow.addColorStop(1, alpha(time.accent, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, base - towerH - 10, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = alpha(time.accent, 0.16);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, base - towerH - 10);
    ctx.lineTo(x - 260, base - towerH + 26);
    ctx.moveTo(x, base - towerH - 10);
    ctx.lineTo(x + 320, base - towerH - 54);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// Water: base, three parallax wave strips, sun path, ripples
// ---------------------------------------------------------------------------------------------
function paintWater(ctx, state, time) {
  const base = ctx.createLinearGradient(0, WATER - 6, 0, H);
  base.addColorStop(0, time.water[0]);
  base.addColorStop(0.45, time.water[1]);
  base.addColorStop(1, time.water[2]);
  ctx.fillStyle = base;
  ctx.fillRect(-40, WATER - 6, W + 80, H - WATER + 40);

  // The sky's colour, reflected just under the horizon.
  const reflect = ctx.createLinearGradient(0, WATER - 4, 0, WATER + 86);
  reflect.addColorStop(0, alpha(time.sky[3], 0.34));
  reflect.addColorStop(0.4, alpha(time.sky[2], 0.12));
  reflect.addColorStop(1, alpha(time.sky[1], 0));
  ctx.fillStyle = reflect;
  ctx.fillRect(-40, WATER - 4, W + 80, 90);

  const light = time.moon ?? time.sun;
  if (light) {
    // A broken path of light under the sun or moon.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 48; i += 1) {
      const t = i / 48;
      const y = WATER + 4 + t * 366;
      const spread = 8 + t * 92;
      const x = light.x + Math.sin(i * 2.7 + state.clock * 1.2) * spread * 0.6;
      const w = 4 + t * 34;
      ctx.fillStyle = alpha(time.glint, (0.2 - t * 0.15) * (0.6 + 0.4 * Math.sin(i + state.clock * 2)));
      ctx.beginPath();
      ctx.ellipse(x, y, w, 1.3 + t * 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Three layers of waves, each with its own speed and weight.
  const bands = [
    { y: WATER + 8, amp: 3.2, speed: 0.24, color: alpha(time.water[0], 0.55), stroke: alpha(time.glint, 0.28) },
    { y: WATER + 58, amp: 5.2, speed: 0.36, color: alpha(time.water[1], 0.55), stroke: alpha(time.glint, 0.2) },
    { y: WATER + 136, amp: 8.5, speed: 0.52, color: alpha(time.water[2], 0.42), stroke: alpha(time.glint, 0.13) },
  ];
  for (let layer = 0; layer < bands.length; layer += 1) {
    const band = bands[layer];
    ctx.beginPath();
    ctx.moveTo(-20, band.y);
    for (let x = -20; x <= W + 20; x += 14) {
      const phase = state.clock * band.speed + layer * 2.4;
      const y = band.y
        + Math.sin(x * (0.017 + layer * 0.004) + phase) * band.amp
        + Math.sin(x * 0.047 - phase * 1.9) * band.amp * 0.34;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + 20, H + 30);
    ctx.lineTo(-20, H + 30);
    ctx.closePath();
    ctx.fillStyle = band.color;
    ctx.fill();

    ctx.beginPath();
    for (let x = -20; x <= W + 20; x += 10) {
      const phase = state.clock * band.speed + layer * 2.4;
      const y = band.y
        + Math.sin(x * (0.017 + layer * 0.004) + phase) * band.amp
        + Math.sin(x * 0.047 - phase * 1.9) * band.amp * 0.34;
      if (x === -20) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = band.stroke;
    ctx.lineWidth = layer === 2 ? 1.6 : 1.1;
    ctx.stroke();
  }

  // Small specular dashes everywhere.
  for (const glint of GLINTS) {
    const wobble = Math.sin(state.clock * 0.8 + glint.x * 0.02) * 2;
    ctx.fillStyle = alpha(time.glint, glint.a * (0.55 + 0.45 * Math.sin(state.clock * 1.6 + glint.y)));
    ctx.beginPath();
    ctx.ellipse(glint.x, glint.y + wobble, glint.w, 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  paintRipples(ctx, state, time);
}

function paintRipples(ctx, state, time) {
  const bobber = state.bobber;
  const inWater = state.mode === 'waiting' || state.mode === 'nibble' || state.mode === 'bite' || state.mode === 'casting';
  if (inWater && bobber) {
    for (let ring = 0; ring < 3; ring += 1) {
      const t = (state.clock * 0.32 + ring * 0.33) % 1;
      ctx.strokeStyle = alpha(time.glint, 0.2 * (1 - t));
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(bobber.x, bobber.y + 3, 16 + t * 54, 3 + t * 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (state.mode === 'fight' || state.fight) {
    const anchor = fishAnchor(state);
    for (let ring = 0; ring < 6; ring += 1) {
      const t = (state.clock * 0.42 + ring * 0.16) % 1;
      ctx.strokeStyle = alpha(time.glint, 0.36 * (1 - t));
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(anchor.x, WATER + 12, 30 + t * 210, 5 + t * 28, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------------------------------------
// The jetty, the angler and the rod
// ---------------------------------------------------------------------------------------------
function paintJetty(ctx, state, time) {
  const spot = spotOf(state);
  const endX = spot.jettyX;
  ctx.save();

  // Reflection of the jetty.
  ctx.fillStyle = alpha(time.water[2], 0.35);
  ctx.beginPath();
  ctx.moveTo(-20, 640);
  ctx.lineTo(endX + 12, 604);
  ctx.lineTo(endX + 20, 620);
  ctx.lineTo(-20, 678);
  ctx.closePath();
  ctx.fill();

  // Deck.
  const deck = ctx.createLinearGradient(0, 550, 0, 680);
  deck.addColorStop(0, state.time === 'night' ? '#57483c' : '#9a7550');
  deck.addColorStop(0.5, state.time === 'night' ? '#3f342e' : '#76563b');
  deck.addColorStop(1, state.time === 'night' ? '#2b2421' : '#543b2a');
  ctx.fillStyle = deck;
  ctx.beginPath();
  ctx.moveTo(-30, 606);
  ctx.lineTo(endX, 548);
  ctx.lineTo(endX + 26, 566);
  ctx.lineTo(endX + 10, 594);
  ctx.lineTo(-30, 672);
  ctx.closePath();
  ctx.fill();

  // Planks and their long seams.
  ctx.strokeStyle = alpha('#2d2119', 0.45);
  ctx.lineWidth = 1;
  for (let i = 0; i <= 9; i += 1) {
    const t = i / 9;
    const x = -20 + t * (endX + 20);
    const top = lerp(606, 550, t);
    const bottom = lerp(672, 594, t);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + 2, bottom);
    ctx.stroke();
  }
  ctx.strokeStyle = alpha('#d6ae78', 0.22);
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 5; i += 1) {
    const y = 600 + i * 13;
    ctx.beginPath();
    ctx.moveTo(-20, y);
    ctx.lineTo(endX, y - 56 * (1 - i / 9));
    ctx.stroke();
  }

  // Posts, each with a ripple collar.
  const posts = [70, 214, 360, 486];
  for (const x of posts) {
    const top = lerp(612, 558, (x + 20) / (endX + 20));
    ctx.fillStyle = state.time === 'night' ? '#241e1a' : '#3f2d21';
    ctx.fillRect(x, top, 18, 86);
    ctx.fillStyle = alpha('#c69a65', 0.22);
    ctx.fillRect(x + 2, top, 3, 72);
    ctx.fillStyle = alpha(time.glint, 0.18);
    ctx.beginPath();
    ctx.ellipse(x + 9, top + 82, 18, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // A lantern on the last post, a bucket and a rope coil.
  const lanternX = endX - 62;
  const lanternY = 574;
  ctx.strokeStyle = alpha('#2a211b', 0.9);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lanternX, lanternY - 36);
  ctx.lineTo(lanternX, lanternY - 18);
  ctx.stroke();
  ctx.fillStyle = alpha('#2c2821', 0.95);
  roundRect(ctx, lanternX - 9, lanternY - 20, 18, 24, 4);
  ctx.fill();
  if (state.time !== 'noon' && state.time !== 'mist') {
    const glow = ctx.createRadialGradient(lanternX, lanternY - 7, 1, lanternX, lanternY - 7, 54);
    glow.addColorStop(0, alpha('#ffd58a', 0.65));
    glow.addColorStop(1, alpha('#ffb35c', 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lanternX, lanternY - 7, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = alpha('#ffe6b0', 0.9);
    ctx.fillRect(lanternX - 5, lanternY - 16, 10, 14);
  } else {
    ctx.fillStyle = alpha('#d9cba6', 0.5);
    ctx.fillRect(lanternX - 5, lanternY - 16, 10, 14);
  }

  ctx.fillStyle = state.time === 'night' ? '#332b25' : '#6d5137';
  ctx.beginPath();
  ctx.ellipse(492, 594, 15, 19, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = alpha('#2d2119', 0.7);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(492, 586, 15, 7, 0.08, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = alpha('#c9b184', 0.35);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(endX - 34, 568, 12, 0, Math.PI * 2);
  ctx.arc(endX - 30, 574, 8, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function anglerPose(state) {
  const spot = spotOf(state);
  const baseX = spot.jettyX - 148;
  const bob = Math.sin(state.clock * 1.4) * 1.2;
  return { x: baseX, y: 552 + bob, rodHand: { x: baseX + 46, y: 460 + bob } };
}

function rodTip(state) {
  const spot = spotOf(state);
  const pose = anglerPose(state);
  const bend = state.mode === 'fight' ? 1 : state.mode === 'casting' ? 0.5 : 0.3;
  return {
    x: pose.rodHand.x + 278 - bend * 8,
    y: 224 + bend * 38 + Math.sin(state.clock * 1.3) * 1.5,
    hand: pose.rodHand,
    pose,
    spot,
  };
}

export function fishAnchor(state) {
  if (state.pose) return { x: state.pose.x, y: state.pose.y };
  const wobble = Math.sin(state.clock * 2.5) * 8;
  return { x: spotOf(state).bobberX + 22 + wobble, y: 342 + Math.sin(state.clock * 3.1) * 6 };
}

/** Where the leaping fish, its open mouth and the hook sit this frame. */
function leapPose(state) {
  const anchor = fishAnchor(state);
  const key = state.fight?.key ?? state.fish ?? state.biteFish ?? 'bass';
  const pose = state.pose ?? {};
  const scale = pose.scale ?? 1.34 + Math.sin(state.clock * 3.2) * 0.06;
  const rotation = pose.rotation ?? (-0.34 + Math.sin(state.clock * 2.4) * 0.08);
  const fish = FISH[key] ?? FISH.bass;
  const reach = fish.length * 0.46 * scale;
  return {
    anchor, key, scale, rotation,
    mouth: {
      x: anchor.x + Math.cos(rotation) * reach,
      y: anchor.y + Math.sin(rotation) * reach,
    },
  };
}

function paintAngler(ctx, state, time) {
  const pose = anglerPose(state);
  const { x, y } = pose;
  ctx.save();
  ctx.translate(x, y);

  // Shadow on the planks.
  ctx.fillStyle = 'rgba(18,13,10,0.32)';
  ctx.beginPath();
  ctx.ellipse(16, 12, 46, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs and boots.
  ctx.fillStyle = state.time === 'night' ? '#25292a' : '#3d4340';
  roundRect(ctx, -18, -64, 17, 72, 7);
  ctx.fill();
  roundRect(ctx, 8, -64, 18, 72, 7);
  ctx.fill();
  ctx.fillStyle = '#241f1b';
  roundRect(ctx, -22, -2, 26, 14, 5);
  ctx.fill();
  roundRect(ctx, 8, -2, 28, 14, 5);
  ctx.fill();

  // Long coat, back view.
  const coat = ctx.createLinearGradient(-30, -170, 34, -50);
  coat.addColorStop(0, state.time === 'night' ? '#3e4a44' : '#5f715e');
  coat.addColorStop(1, state.time === 'night' ? '#252e2b' : '#394a3d');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-26, -164);
  ctx.quadraticCurveTo(-44, -112, -32, -60);
  ctx.lineTo(30, -60);
  ctx.quadraticCurveTo(42, -116, 22, -164);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = alpha('#1d241f', 0.45);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(2, -158);
  ctx.lineTo(0, -66);
  ctx.stroke();

  // Scarf.
  ctx.fillStyle = state.time === 'night' ? '#7f4d3d' : '#b46145';
  ctx.beginPath();
  ctx.ellipse(0, -164, 24, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = alpha('#7d3c2d', 0.8);
  ctx.beginPath();
  ctx.moveTo(12, -160);
  ctx.quadraticCurveTo(27, -142, 18, -118);
  ctx.lineTo(8, -122);
  ctx.quadraticCurveTo(16, -140, 4, -156);
  ctx.closePath();
  ctx.fill();

  // Head and hat.
  ctx.fillStyle = state.time === 'night' ? '#b58e72' : '#c79b78';
  ctx.beginPath();
  ctx.arc(0, -184, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = state.time === 'night' ? '#2e2a24' : '#4a4032';
  ctx.beginPath();
  ctx.ellipse(0, -194, 33, 9, -0.03, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-2, -202, 20, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = alpha(time.accent, 0.5);
  ctx.fillRect(-20, -198, 38, 3);

  // Arm out to the rod.
  ctx.strokeStyle = coat;
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(18, -150);
  ctx.quadraticCurveTo(44, -132, 46, -92);
  ctx.stroke();
  ctx.fillStyle = '#b58e72';
  ctx.beginPath();
  ctx.arc(46, -92, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function paintRod(ctx, state, time) {
  const tip = rodTip(state);
  const rod = rodOf(state);
  const hand = tip.hand;
  ctx.save();
  ctx.lineCap = 'round';

  // The rod, drawn as three tapering segments so it arcs under load.
  const bend = state.mode === 'fight' ? 1.5 : state.mode === 'casting' ? 0.8 : 0.45;
  const midX = lerp(hand.x, tip.x, 0.55);
  const midY = lerp(hand.y, tip.y, 0.45) + bend * 16;
  ctx.strokeStyle = '#2a2019';
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.moveTo(hand.x - 30, hand.y + 18);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = rod.color;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(hand.x - 30, hand.y + 18);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = alpha('#f0d6a8', 0.5);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(hand.x - 26, hand.y + 14);
  ctx.quadraticCurveTo(midX - 1, midY - 2, tip.x - 2, tip.y + 3);
  ctx.stroke();

  // Guides.
  for (let i = 2; i <= 5; i += 1) {
    const t = i / 6;
    const gx = lerp(hand.x - 20, tip.x, t);
    const gy = lerp(hand.y + 8, tip.y, t) + Math.sin(t * Math.PI) * bend * 12;
    ctx.strokeStyle = alpha('#d9c39a', 0.7);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Reel.
  ctx.fillStyle = rod.wrap;
  ctx.beginPath();
  ctx.arc(hand.x + 2, hand.y + 20, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = alpha('#d9b06e', 0.85);
  ctx.beginPath();
  ctx.arc(hand.x + 2, hand.y + 20, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// Line, float and the fish
// ---------------------------------------------------------------------------------------------
function linePath(ctx, state) {
  const tip = rodTip(state);
  let target;
  if (state.mode === 'fight' || state.fight) {
    target = leapPose(state).mouth;
  } else if (state.bobber) {
    target = { x: state.bobber.x, y: state.bobber.y + (state.bobber.dip ?? 0) };
  } else {
    target = { x: tip.x + 20, y: 560 };
  }
  const sag = state.mode === 'fight' ? 0.05 : state.lineSag;
  const midX = (tip.x + target.x) / 2;
  const midY = Math.max(tip.y, target.y) + sag * 116 + (state.mode === 'fight' ? 0 : 18);
  return { tip, target, midX, midY, sag };
}

function paintLine(ctx, state, time) {
  const path = linePath(ctx, state);
  ctx.save();
  ctx.lineCap = 'round';
  // Shadow in the air.
  ctx.strokeStyle = 'rgba(20,16,12,0.18)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(path.tip.x + 1, path.tip.y + 2);
  ctx.quadraticCurveTo(path.midX + 1, path.midY + 2, path.target.x + 1, path.target.y + 2);
  ctx.stroke();
  // The line.
  ctx.strokeStyle = alpha('#f2e3c0', state.mode === 'fight' ? 0.9 : 0.58);
  ctx.lineWidth = state.mode === 'fight' ? 1.35 : 1;
  ctx.beginPath();
  ctx.moveTo(path.tip.x, path.tip.y);
  ctx.quadraticCurveTo(path.midX, path.midY, path.target.x, path.target.y);
  ctx.stroke();

  // A glint running down the line while it is tight.
  if (state.mode === 'fight') {
    const t = (state.clock * 0.7) % 1;
    const x = (1 - t) * (1 - t) * path.tip.x + 2 * (1 - t) * t * path.midX + t * t * path.target.x;
    const y = (1 - t) * (1 - t) * path.tip.y + 2 * (1 - t) * t * path.midY + t * t * path.target.y;
    ctx.fillStyle = alpha('#fff8df', 0.65);
    ctx.beginPath();
    ctx.arc(x, y, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function paintBobber(ctx, state, time) {
  if (state.mode === 'explore' || state.mode === 'landed' || state.fight) return;
  const bob = state.bobber;
  if (!bob) return;
  const x = bob.x + (bob.drift ?? 0);
  const y = bob.y + (bob.dip ?? 0);
  ctx.save();
  // Ripple collar.
  ctx.strokeStyle = alpha(time.glint, 0.42);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 11, 2.4, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Stem and float.
  ctx.strokeStyle = alpha('#2a231c', 0.8);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y - 12);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = '#efe4c8';
  ctx.beginPath();
  ctx.ellipse(x, y, 5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = state.time === 'night' ? '#d7b264' : '#c9573e';
  ctx.beginPath();
  ctx.ellipse(x, y - 4, 5, 4.4, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = alpha('#fff4d8', 0.8);
  ctx.beginPath();
  ctx.arc(x - 1.5, y + 1, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintBiteCue(ctx, state, time) {
  if (state.mode !== 'bite' && state.mode !== 'nibble') return;
  const bob = state.bobber;
  if (!bob) return;
  const bite = state.mode === 'bite';
  const x = bob.x + (bob.drift ?? 0);
  const y = bob.y + (bob.dip ?? 0) - (bite ? 66 : 52);
  const pulse = 0.75 + 0.25 * Math.sin(state.clock * (bite ? 12 : 4));
  ctx.save();
  if (bite) {
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 50);
    glow.addColorStop(0, alpha('#ffd38e', 0.4 * pulse));
    glow.addColorStop(1, alpha('#ffb05e', 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = alpha('#ffe1a6', 0.45 * pulse);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, 24 + (1 - pulse) * 16, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.font = `${bite ? 48 : 34}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = bite ? '#ffe0a0' : alpha('#d7dfd2', 0.55);
  ctx.shadowColor = bite ? 'rgba(80,38,12,0.8)' : 'rgba(10,18,20,0.5)';
  ctx.shadowBlur = bite ? 12 : 4;
  ctx.fillText(bite ? '!' : '?', x + Math.sin(state.clock * 18) * (bite ? 2 : 0), y);
  ctx.restore();
}

function fishGradient(ctx, fish, x, y, depth) {
  const g = ctx.createLinearGradient(x, y - depth, x, y + depth);
  g.addColorStop(0, fish.dark);
  g.addColorStop(0.35, fish.color);
  g.addColorStop(1, fish.belly);
  return g;
}

/**
 * Paint one fish at (x, y), facing right by default. `opts.ghost` turns it into a water silhouette;
 * `opts.jump` opens the mouth and adds a hook; `opts.rotation` and `opts.scale` stage the leap.
 */
export function paintFish(ctx, key, x, y, scale = 1, opts = {}) {
  const fish = FISH[key] ?? FISH.bass;
  const half = fish.length / 2;
  const depth = fish.depth / 2;
  const ghost = opts.ghost ?? false;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(opts.rotation ?? 0);
  ctx.scale((opts.flip ? -1 : 1) * scale, scale);
  if (ghost) ctx.globalAlpha = opts.alpha ?? 0.26;

  const body = new Path2D();
  body.moveTo(half, 0);
  body.bezierCurveTo(half * 0.72, -depth * 0.95, -half * 0.32, -depth * 1.18, -half * 0.82, -depth * 0.34);
  body.quadraticCurveTo(-half * 0.95, 0, -half * 0.82, depth * 0.34);
  body.bezierCurveTo(-half * 0.32, depth * 1.12, half * 0.72, depth * 0.9, half, 0);
  body.closePath();

  // Tail.
  ctx.fillStyle = ghost ? alpha(fish.dark, 0.9) : fish.fin;
  ctx.beginPath();
  ctx.moveTo(-half * 0.78, 0);
  ctx.quadraticCurveTo(-half * 1.1, -depth * 0.9, -half * 1.34, -depth * 1.05);
  ctx.quadraticCurveTo(-half * 1.18, -depth * 0.12, -half * 1.24, 0);
  ctx.quadraticCurveTo(-half * 1.18, depth * 0.12, -half * 1.34, depth * 1.05);
  ctx.quadraticCurveTo(-half * 1.1, depth * 0.9, -half * 0.78, 0);
  ctx.closePath();
  ctx.fill();

  // Dorsal and pectoral fins.
  ctx.fillStyle = ghost ? alpha(fish.dark, 0.8) : alpha(fish.dark, 0.92);
  ctx.beginPath();
  ctx.moveTo(-half * 0.42, -depth * 0.86);
  ctx.quadraticCurveTo(-half * 0.2, -depth * 1.7, half * 0.12, -depth * 0.86);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-half * 0.1, depth * 0.48);
  ctx.quadraticCurveTo(-half * 0.22, depth * 1.45, -half * 0.44, depth * 0.62);
  ctx.closePath();
  ctx.fill();

  // Body.
  ctx.fillStyle = ghost ? alpha(fish.dark, 0.88) : fishGradient(ctx, fish, 0, 0, depth);
  ctx.fill(body);
  if (!ghost) {
    // A dark keyline and a warm rim so a leaping fish separates from water and sky.
    ctx.strokeStyle = alpha(fish.dark, opts.jump ? 0.75 : 0.35);
    ctx.lineWidth = opts.jump ? 2.6 : 1.2;
    ctx.stroke(body);
    if (opts.jump) {
      ctx.strokeStyle = alpha('#ffdca8', 0.58);
      ctx.lineWidth = 1.1;
      ctx.stroke(body);
    }
  }

  if (!ghost) {
    ctx.save();
    ctx.clip(body);
    // Belly light.
    const belly = ctx.createLinearGradient(0, 0, 0, depth);
    belly.addColorStop(0, alpha(fish.belly, 0));
    belly.addColorStop(1, alpha(fish.belly, 0.55));
    ctx.fillStyle = belly;
    ctx.fillRect(-half, 0, half * 2, depth);
    if (fish.pattern === 'bars') {
      ctx.strokeStyle = alpha(fish.dark, 0.45);
      ctx.lineWidth = depth * 0.16;
      for (let i = 0; i < 6; i += 1) {
        const bx = -half * 0.55 + i * half * 0.23;
        ctx.beginPath();
        ctx.moveTo(bx, -depth);
        ctx.quadraticCurveTo(bx + 6, 0, bx - 2, depth);
        ctx.stroke();
      }
    } else if (fish.pattern === 'spots') {
      ctx.fillStyle = alpha(fish.dark, 0.55);
      for (let i = 0; i < 26; i += 1) {
        const sx = -half * 0.7 + ((i * 37) % 100) / 100 * half * 1.55;
        const sy = -depth * 0.6 + ((i * 61) % 100) / 100 * depth * 1.1;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.3 + (i % 3) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (fish.pattern === 'stripes') {
      ctx.strokeStyle = alpha(fish.dark, 0.55);
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-half * 0.55 + i * half * 0.2, -depth * 0.75);
        ctx.quadraticCurveTo(-half * 0.4 + i * half * 0.2, 0, -half * 0.55 + i * half * 0.2, depth * 0.5);
        ctx.stroke();
      }
    } else if (fish.pattern === 'scales') {
      ctx.strokeStyle = alpha(fish.dark, 0.32);
      ctx.lineWidth = 1;
      for (let row = 0; row < 4; row += 1) {
        for (let col = 0; col < 8; col += 1) {
          ctx.beginPath();
          ctx.arc(-half * 0.65 + col * 18 + (row % 2) * 9, -depth * 0.35 + row * 10, 6, 0.2, 2.4);
          ctx.stroke();
        }
      }
    } else if (fish.pattern === 'glow') {
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, half);
      glow.addColorStop(0, alpha('#e7ffe9', 0.45));
      glow.addColorStop(1, alpha('#b7e8ce', 0));
      ctx.fillStyle = glow;
      ctx.fillRect(-half, -depth, half * 2, depth * 2);
      ctx.fillStyle = alpha('#f1ffe9', 0.7);
      for (let i = 0; i < 12; i += 1) {
        ctx.beginPath();
        ctx.arc(-half * 0.5 + i * 8, -depth * 0.3 + (i % 3) * 7, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Gill.
    ctx.strokeStyle = alpha(fish.dark, 0.65);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(half * 0.48, 0, depth * 0.7, -1.1, 1.1);
    ctx.stroke();
    ctx.restore();

    // Eye and mouth.
    ctx.fillStyle = '#f3e8ca';
    ctx.beginPath();
    ctx.arc(half * 0.68, -depth * 0.16, depth * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#191b17';
    ctx.beginPath();
    ctx.arc(half * 0.7, -depth * 0.16, depth * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = alpha(fish.dark, 0.9);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (opts.jump) {
      ctx.arc(half * 0.92, depth * 0.06, depth * 0.26, -0.4, 1.9);
    } else {
      ctx.moveTo(half * 0.86, depth * 0.14);
      ctx.quadraticCurveTo(half * 0.98, depth * 0.18, half * 1.01, depth * 0.08);
    }
    ctx.stroke();
    if (opts.jump) {
      ctx.fillStyle = alpha('#7a2f2a', 0.65);
      ctx.beginPath();
      ctx.ellipse(half * 0.96, depth * 0.08, 4, 2.6, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // A silhouette still has an eye, so it reads as a fish and not a leaf.
    ctx.fillStyle = alpha('#0a171c', 0.45);
    ctx.beginPath();
    ctx.arc(half * 0.68, -depth * 0.16, depth * 0.11, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return body;
}

function paintUnderwater(ctx, state, time) {
  if (state.mode === 'fight' || state.mode === 'landed') return;
  if (!state.biteFish) return;
  const spot = spotOf(state);
  const cat = state.clock * 0.24;
  const fish = FISH[state.biteFish];
  const lens = state.upgrades?.lens;
  const a = lens ? 0.32 : 0.2;
  // Two fish approach the hook from different depths.
  paintFish(ctx, state.biteFish, spot.bobberX - 190 + Math.sin(cat) * 12, WATER + 142, 0.72, { ghost: true, alpha: a });
  paintFish(ctx, state.biteFish, spot.bobberX + 110 + Math.sin(cat + 1.7) * 9, WATER + 212, 0.48, { ghost: true, alpha: a * 0.6, flip: true });
  if (lens) {
    ctx.save();
    ctx.strokeStyle = alpha(time.glint, 0.12);
    ctx.setLineDash([3, 7]);
    ctx.beginPath();
    ctx.moveTo(spot.bobberX, WATER + 8);
    ctx.lineTo(spot.bobberX - 40, WATER + 260);
    ctx.stroke();
    ctx.restore();
  }
  if (fish) {
    // Bubbles rising from the deep.
    for (let i = 0; i < 5; i += 1) {
      const t = (state.clock * 0.18 + i * 0.21) % 1;
      ctx.strokeStyle = alpha(time.glint, 0.16 * (1 - t));
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(spot.bobberX - 60 + Math.sin(i * 3 + state.clock) * 18, WATER + 300 - t * 230, 2 + i, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function paintSplash(ctx, state, time, front) {
  const fighting = state.mode === 'fight' || state.fight;
  if (!fighting) {
    if (state.mode === 'bite') {
      const bob = state.bobber;
      if (!front) return;
      for (let i = 0; i < 8; i += 1) {
        const angle = -0.4 - i * 0.16;
        const length = 12 + (i % 3) * 5;
        ctx.strokeStyle = alpha('#f6e8c8', 0.5);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(bob.x, bob.y + 2);
        ctx.quadraticCurveTo(bob.x + Math.cos(angle) * length, bob.y + Math.sin(angle) * length * 0.4, bob.x + Math.cos(angle) * length * 1.4, bob.y + Math.sin(angle) * length * 0.7 + 16);
        ctx.stroke();
      }
    }
    return;
  }
  const anchor = fishAnchor(state);
  const fight = state.fight;
  const power = clamp(0.45 + (fight?.tension ?? 0.6) * 0.7, 0.5, 1.15);
  const x = anchor.x;
  const y = WATER + 10;

  if (!front) {
    // Foam and the crown of the splash.
    const glow = ctx.createRadialGradient(x, y - 16, 4, x, y - 16, 90 * power);
    glow.addColorStop(0, alpha('#e9f1dc', 0.38));
    glow.addColorStop(1, alpha('#cfe2d0', 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 16, 90 * power, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = alpha('#e6eed9', 0.62);
    for (let i = 0; i < 9; i += 1) {
      const t = i / 8 - 0.5;
      const sx = x + t * 120 * power;
      const h = (28 + Math.cos(t * 2.8) * 40) * power * (1 - Math.abs(t) * 0.4);
      ctx.beginPath();
      ctx.moveTo(sx - 7, y + 6);
      ctx.quadraticCurveTo(sx - 3, y - h, sx + 2, y - h * 0.82);
      ctx.quadraticCurveTo(sx + 7, y - h * 0.4, sx + 8, y + 6);
      ctx.closePath();
      ctx.fill();
    }
    // White water at the base.
    ctx.fillStyle = alpha('#eff3df', 0.36);
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 104 * power, 16 * power, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Droplets, each on its own little arc.
    for (let i = 0; i < DROPS.length; i += 1) {
      const drop = DROPS[i];
      const t = ((state.clock * 0.5 + drop.delay) % 0.9) / 0.9;
      const px = x + drop.dx * power + t * 16;
      const py = y - drop.lift * power * Math.sin(t * Math.PI) + t * 26;
      ctx.fillStyle = alpha('#f1f2dd', 0.75 * (1 - t * 0.5));
      ctx.beginPath();
      ctx.arc(px, py, drop.size, 0, Math.PI * 2);
      ctx.fill();
    }
    // Foam streaks falling back.
    ctx.strokeStyle = alpha('#eef2df', 0.3);
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 6; i += 1) {
      const t = ((state.clock * 0.4 + i * 0.16) % 1);
      ctx.beginPath();
      ctx.moveTo(x - 60 + i * 24, y - 30 - t * 20);
      ctx.lineTo(x - 68 + i * 24, y + 10 + t * 14);
      ctx.stroke();
    }
  }
}

function paintReedsAndLilies(ctx, state, time, front) {
  const spot = spotOf(state);
  ctx.save();
  if (!front) {
    // Lily pads and flowers, low on the water.
    for (const lily of LILIES) {
      if ((lily.x > 640) !== (spot.id === 'lighthouse')) continue;
      ctx.fillStyle = alpha('#1d3b32', 0.6);
      ctx.beginPath();
      ctx.ellipse(lily.x, lily.y, lily.r, lily.r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = alpha('#315c46', 0.5);
      ctx.beginPath();
      ctx.ellipse(lily.x - 3, lily.y - 2, lily.r * 0.82, lily.r * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = alpha(time.glint, 0.2);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(lily.x, lily.y, lily.r * 0.9, lily.r * 0.28, 0, 0.5, Math.PI * 1.8);
      ctx.stroke();
    }
    return;
  }

  const density = spot.reeds;
  ctx.lineCap = 'round';
  for (const reed of REEDS) {
    const sway = Math.sin(state.clock * 0.55 + reed.x * 0.03) * 5;
    const x = reed.x + sway;
    const y = H + 10;
    ctx.strokeStyle = alpha(state.time === 'night' ? '#0d1a19' : '#1d2b24', reed.a * (0.5 + density * 0.6));
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + reed.lean * 40, y - reed.h * 0.6, x + reed.lean * 70 + sway * 2, y - reed.h);
    ctx.stroke();
    if (reed.head) {
      ctx.fillStyle = alpha('#4a3a28', reed.a * 0.8);
      ctx.beginPath();
      ctx.ellipse(x + reed.lean * 70 + sway * 2, y - reed.h - 4, 4, 13, reed.lean * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Reeds reflected in the near water.
  ctx.globalAlpha = 0.18;
  for (let i = 0; i < 9; i += 1) {
    const x = 20 + i * 16;
    ctx.strokeStyle = '#15231f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, 660);
    ctx.lineTo(x + Math.sin(i + state.clock * 0.6) * 3, 700);
    ctx.stroke();
  }
  ctx.restore();
}

function paintGrain(ctx, state, time) {
  ctx.save();
  const vignette = ctx.createRadialGradient(W * 0.5, H * 0.44, H * 0.25, W * 0.5, H * 0.5, H * 0.82);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, time.id === 'night' ? 'rgba(2,6,10,0.58)' : 'rgba(14,11,8,0.34)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
  for (const dot of GRAIN) {
    ctx.fillStyle = `rgba(255,244,220,${dot.a})`;
    ctx.fillRect(dot.x, dot.y, dot.s, dot.s);
  }
  ctx.restore();
}

/** Paint the whole world. Camera and HUD are the caller's job. */
export function paintWorld(ctx, state) {
  const time = timeOf(state);
  ctx.save();
  paintSky(ctx, state, time);
  paintFarShore(ctx, state, time);
  paintLighthouse(ctx, state, time);
  paintWater(ctx, state, time);
  paintUnderwater(ctx, state, time);
  paintJetty(ctx, state, time);
  paintReedsAndLilies(ctx, state, time, false);
  paintAngler(ctx, state, time);
  paintRod(ctx, state, time);
  paintLine(ctx, state, time);
  paintBobber(ctx, state, time);
  paintBiteCue(ctx, state, time);

  const jumping = state.mode === 'fight' || Boolean(state.fight);
  if (jumping) {
    paintSplash(ctx, state, time, false);
    const leap = leapPose(state);
    paintFish(ctx, leap.key, leap.anchor.x, leap.anchor.y, leap.scale, {
      rotation: leap.rotation,
      jump: true,
    });
    // Hook and a short trace into the mouth.
    ctx.save();
    ctx.strokeStyle = alpha('#f4e6ca', 0.8);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(leap.mouth.x, leap.mouth.y + 2, 6.5, 0.1, 2.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(leap.mouth.x, leap.mouth.y - 5);
    ctx.lineTo(leap.mouth.x - 2, leap.mouth.y - 11);
    ctx.stroke();
    ctx.restore();
    paintSplash(ctx, state, time, true);
  }
  paintReedsAndLilies(ctx, state, time, true);
  paintGrain(ctx, state, time);
  ctx.restore();
}

/** A species silhouette for the HUD and panels, at panel scale. */
export function paintFishBadge(ctx, key, x, y, scale = 0.22, ghost = true) {
  paintFish(ctx, key, x, y, scale, { ghost, alpha: ghost ? 0.7 : 1, rotation: -0.07 });
}
