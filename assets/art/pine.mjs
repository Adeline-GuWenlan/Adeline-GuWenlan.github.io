// Draws the pine boughs of the site as transparent WebP: the same strokes as the pine pattern of the Akakin table
// (scripts/looks.mjs there), in deep blue ink for a beige page.
//   CHROME=<chromium> node pine.mjs <folder with node_modules/@playwright/test> <output folder>
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [modules, folder] = process.argv.slice(2);
const { chromium } = createRequire(join(modules, 'package.json'))('@playwright/test');

function draw({ W, H, K, seed, boughs, pads }) {
  const deep = [18, 41, 66], pale = [84, 118, 146], PAPER = [242, 234, 216], GOLD = [190, 146, 66];
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), between = (a, b) => a + (b - a) * random();
  const rgb = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const ink = (t, a = 0.62 + 0.36 * t) => rgb(mix(pale, deep, 0.25 + 0.75 * t), a);
  const c = document.createElement('canvas'); c.width = W * K; c.height = H * K;
  const g = c.getContext('2d'); g.scale(K, K); g.lineCap = g.lineJoin = 'round';
  const hash = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x) => { const i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t); return hash(i) * (1 - u) + hash(i + 1) * u; };

  /** A shoot: needles stand along it in pairs and point forward, long at its foot and closed at its tip. */
  const shoot = (x, y, angle, length, needle, k) => {
    const bend = between(-0.25, 0.25), count = Math.round((length / k) * 2.1);
    for (let i = 0; i < count; i++) {
      const t = i / count, a = angle + bend * t, px = x + Math.cos(a) * length * t, py = y + Math.sin(a) * length * t;
      for (const side of [-1, 1]) {
        const to = a + side * (1.05 - 0.75 * t) * between(0.65, 1.1), far = needle * between(0.8, 1.1) * (1 - 0.15 * t);
        g.strokeStyle = random() < 0.045 ? rgb(GOLD, 0.95) : ink(random()); g.lineWidth = between(0.34, 0.6) * k;
        g.beginPath(); g.moveTo(px, py);
        g.quadraticCurveTo(px + Math.cos(to - side * 0.16) * far * 0.55, py + Math.sin(to - side * 0.16) * far * 0.55, px + Math.cos(to) * far, py + Math.sin(to) * far); g.stroke();
      }
    }
    g.strokeStyle = ink(0.95); g.lineWidth = 0.9 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(angle + bend * 0.4) * length * 0.8, y + Math.sin(angle + bend * 0.4) * length * 0.8); g.stroke();
  };
  /** A pad of needles: flat below and wider than high, because all its shoots grow up to the light. */
  const pad = (x, y, angle, size) => {
    const k = size / 15, turn = Math.atan2(Math.sin(angle + Math.PI / 2), Math.cos(angle + Math.PI / 2)) * 0.13, wide = size * 1.05;
    const spots = [-1, 1, -0.68, 0.7, -0.36, 0.38, 0.02].map((o) => [x + o * wide * Math.cos(turn), y + o * wide * Math.sin(turn) + o * o * size * 0.2 - size * 0.1, o]);
    g.lineWidth = k; g.strokeStyle = ink(0.6); g.beginPath(); for (const i of [0, 2, 4, 6, 5, 3, 1]) g.lineTo(spots[i][0], spots[i][1]); g.stroke();
    for (const [px, py, o] of spots) shoot(px, py, -Math.PI / 2 + turn + o * 0.95 + between(-0.12, 0.12), size * between(0.5, 0.62), size * between(0.56, 0.66), k);
  };
  /** Wood that gets thinner and bends a little at each knot, with scales of bark on it. */
  const bough = (points, from, to) => {
    const spine = [];
    for (let i = 0; i < points.length - 1; i++) {
      const p = points[Math.max(0, i - 1)], a = points[i], b = points[i + 1], q = points[Math.min(points.length - 1, i + 2)];
      for (let t = 0; t < 1; t += 0.025) spine.push([0, 1].map((c) => 0.5 * (2 * a[c] + (b[c] - p[c]) * t + (2 * p[c] - 5 * a[c] + 4 * b[c] - q[c]) * t * t + (3 * a[c] - p[c] - 3 * b[c] + q[c]) * t ** 3)));
    }
    const wide = (i) => (from + (to - from) * (i / spine.length) ** 0.8) * (1 + 0.24 * (noise(i * 0.1 + from) - 0.5) * 2);
    const at = (i, off) => { const a = spine[Math.max(0, i - 1)], b = spine[Math.min(spine.length - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [spine[i][0] - ((b[1] - a[1]) / m) * off, spine[i][1] + ((b[0] - a[0]) / m) * off]; };
    const outline = new Path2D();
    for (let i = 0; i < spine.length; i++) outline.lineTo(...at(i, wide(i) / 2));
    for (let i = spine.length - 1; i >= 0; i--) outline.lineTo(...at(i, -wide(i) / 2));
    outline.closePath();
    g.fillStyle = rgb(mix(deep, pale, 0.16)); g.fill(outline); g.save(); g.clip(outline);
    // Light on the upper side, and the scales of the bark
    g.lineWidth = from * 0.16; g.strokeStyle = rgb(pale, 0.5); g.beginPath(); for (let i = 0; i < spine.length; i++) g.lineTo(...at(i, -wide(i) * 0.42)); g.stroke();
    for (let i = 1; i < spine.length - 2; i += 2) {
      const w = wide(i), s = Math.max(1.6, from / 6.5); if (w < 5) break;
      for (let o = -w / 2; o < w / 2; o += 2 * s) { const [cx, cy] = at(i, o + between(-0.6, 0.6) * s); g.strokeStyle = random() < 0.45 ? rgb(PAPER, 0.42) : rgb([9, 24, 42], 0.8); g.lineWidth = 0.4 * s; g.beginPath(); g.ellipse(cx, cy, between(1, 1.9) * s, between(0.6, 1.1) * s, between(0, 3), 0.3, between(2.4, 4.4)); g.stroke(); }
    }
    g.restore();
  };
  for (const [points, from, to] of boughs) bough(points, from, to);
  for (const p of pads) pad(...p);
  return c.toDataURL('image/webp', 0.86);
}

const PICTURES = {
  // Grows out of the lower left corner, under the portrait
  'pine-low': { W: 720, H: 620, K: 2, seed: 7,
    boughs: [
      [[[212, 330], [238, 268], [226, 214], [262, 158]], 11, 3], [[[318, 366], [352, 410], [404, 424], [440, 470]], 10, 3],
      [[[410, 292], [452, 246], [510, 236], [548, 190]], 9, 2.6], [[[96, 432], [70, 366], [84, 306], [52, 252]], 11, 3], [[[180, 372], [214, 440], [204, 500], [246, 552]], 10, 3],
      [[[-30, 520], [60, 456], [130, 398], [214, 334], [318, 366], [410, 292], [506, 318], [592, 288]], 40, 5]],
    pads: [[262, 160, -1.6, 56], [222, 222, -2.3, 44], [52, 254, -1.8, 58], [92, 318, -1.2, 44], [548, 192, -1.4, 54], [478, 240, -1.8, 42], [592, 290, -0.9, 56], [520, 318, -1.6, 46],
      [440, 472, -1, 56], [376, 418, -2, 44], [246, 554, -1.4, 56], [200, 478, -2, 42], [330, 356, -1.7, 40], [410, 296, -1.6, 40], [140, 392, -1.9, 38]] },
  // Hangs in from the upper right corner
  'pine-high': { W: 520, H: 300, K: 2, seed: 23,
    boughs: [
      [[[352, 57], [332, 118], [286, 142], [262, 188]], 7, 2.2], [[[438, 44], [436, 98], [402, 134], [404, 178]], 7, 2.2],
      [[[548, -14], [470, 34], [392, 60], [300, 56], [220, 88], [136, 84]], 22, 3]],
    pads: [[136, 86, -2, 40], [214, 92, -1.5, 36], [298, 60, -1.7, 32], [262, 190, -1.8, 42], [312, 140, -1.3, 32], [404, 180, -1.4, 40], [430, 112, -1.2, 32], [386, 62, -1.6, 30], [474, 40, -1.3, 32]] },
};

const libraries = process.env.E2E_BROWSER_LIBS;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, env: libraries ? { ...process.env, LD_LIBRARY_PATH: libraries } : process.env });
await Promise.all(Object.entries(PICTURES).map(async ([name, what]) => {
  const page = await browser.newPage(), url = await page.evaluate(`(${draw})(${JSON.stringify(what)})`), bytes = Buffer.from(url.split(',')[1], 'base64');
  writeFileSync(join(folder, `${name}.webp`), bytes); console.log(name, bytes.length);
}));
await browser.close();
