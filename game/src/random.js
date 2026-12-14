// Deterministic helpers. A seeded mulberry32 gives the same fish, ripples and cloud shapes on
// every visit, which is what makes the screenshot scenes repeatable; value noise gives the soft,
// hand-painted edges that straight trigonometry does not.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(t) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

/** One-dimensional value noise, smoothed, in 0..1. */
export function noise1(random, count) {
  const values = Array.from({ length: count + 1 }, random);
  return function sample(x) {
    const wrapped = ((x % 1) + 1) % 1;
    const scaled = wrapped * count;
    const index = Math.floor(scaled);
    const t = smoothstep(scaled - index);
    return lerp(values[index], values[index + 1], t);
  };
}

/** Two-dimensional value noise built from four corners, enough for cloud and water texture. */
export function noise2(random, size) {
  const grid = Array.from({ length: size * size }, random);
  const at = (x, y) => grid[((y % size) + size) % size * size + ((x % size) + size) % size];
  return function sample(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = smoothstep(x - ix);
    const fy = smoothstep(y - iy);
    return lerp(
      lerp(at(ix, iy), at(ix + 1, iy), fx),
      lerp(at(ix, iy + 1), at(ix + 1, iy + 1), fx),
      fy,
    );
  };
}

/** A wobbly horizontal path, used for wave crests and far-shore silhouettes. */
export function wavePath(context, x0, x1, y, amplitude, phase, step = 18) {
  context.beginPath();
  context.moveTo(x0, y);
  for (let x = x0; x <= x1; x += step) {
    const a = Math.sin(x * 0.021 + phase) * amplitude;
    const b = Math.sin(x * 0.049 - phase * 1.7) * amplitude * 0.42;
    context.lineTo(x, y + a + b);
  }
}

export function pickWeighted(random, weights) {
  let total = 0;
  for (const value of Object.values(weights)) total += value;
  let roll = random() * total;
  for (const [key, value] of Object.entries(weights)) {
    roll -= value;
    if (roll <= 0) return key;
  }
  return Object.keys(weights)[0];
}
