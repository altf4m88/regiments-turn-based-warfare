import * as THREE from 'three';
import { Nation, UnitType } from '../../game/types';
import { BAVARIAN_BLUE } from './palette';

const ROMAN: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
const toRoman = (n: number) => {
  let out = '';
  for (const [v, s] of ROMAN) while (n >= v) { out += s; n -= v; }
  return out || 'I';
};

/** Shared time uniform so every flag waves with one update. */
export const flagUniforms = { uTime: { value: 0 } };

/** A heraldic eagle about (x, y), `s` tall, crowned in gold: one head for Prussia and Poland, two for Russia and Austria. */
const eagle = (g: CanvasRenderingContext2D, x: number, y: number, s: number, heads: 1 | 2, ink = '#1c1a1a') => {
  g.save();
  g.translate(x, y); g.scale(s, s);
  g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round';
  // Wings: a raised shoulder with five feathers fanned out below it.
  for (const k of [-1, 1]) {
    g.lineWidth = 0.085;
    for (let i = 0; i < 5; i++) {
      const a = -0.5 + i * 0.36;
      g.beginPath(); g.moveTo(k * 0.12, -0.12); g.quadraticCurveTo(k * 0.34, -0.36 + i * 0.05, k * (0.16 + Math.cos(a) * 0.36), -0.1 + Math.sin(a) * 0.4); g.stroke();
    }
    // Legs.
    g.lineWidth = 0.05;
    g.beginPath(); g.moveTo(k * 0.06, 0.16); g.lineTo(k * 0.2, 0.32); g.stroke();
  }
  g.beginPath(); g.ellipse(0, 0, 0.135, 0.25, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(-0.05, 0.18); g.lineTo(-0.16, 0.47); g.lineTo(0, 0.42); g.lineTo(0.16, 0.47); g.lineTo(0.05, 0.18); g.closePath(); g.fill(); // tail
  for (const k of heads === 2 ? [-1, 1] : [1]) {
    const hx = heads === 2 ? k * 0.105 : 0.01;
    g.lineWidth = 0.1;
    g.beginPath(); g.moveTo(0, -0.16); g.quadraticCurveTo(hx * 0.3, -0.28, hx, -0.35); g.stroke();
    g.beginPath(); g.arc(hx, -0.365, 0.066, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(hx + k * 0.04, -0.41); g.lineTo(hx + k * 0.16, -0.35); g.lineTo(hx + k * 0.04, -0.33); g.closePath(); g.fill(); // beak
  }
  g.fillStyle = '#d9b44a';
  const crown = (cx: number, cy: number, w: number) => { g.beginPath(); g.moveTo(cx - w, cy - w); g.lineTo(cx - w * 0.5, cy - w * 0.35); g.lineTo(cx, cy - w * 1.3); g.lineTo(cx + w * 0.5, cy - w * 0.35); g.lineTo(cx + w, cy - w); g.lineTo(cx + w * 0.8, cy + w * 0.5); g.lineTo(cx - w * 0.8, cy + w * 0.5); g.closePath(); g.fill(); };
  crown(heads === 2 ? 0 : 0.01, -0.47, 0.085);
  g.restore();
};

/** Laurel branches curling round a medallion. */
const laurel = (g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) => {
  g.fillStyle = color;
  for (const k of [-1, 1]) for (let i = 0; i < 9; i++) {
    const a = Math.PI / 2 - k * (0.22 + i * 0.29);
    g.beginPath(); g.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, 3.6, 1.7, a + k * 1.05, 0, Math.PI * 2); g.fill();
  }
};

/** Four arms widening from the centre to the edges of a flag. */
const flaredCross = (g: CanvasRenderingContext2D, w: number, h: number, inner: number, outer: number, color: string) => {
  g.fillStyle = color;
  const cx = w / 2, cy = h / 2, o = outer * (h / w);
  g.beginPath(); g.moveTo(cx - inner, cy); g.lineTo(cx - outer, 0); g.lineTo(cx + outer, 0); g.lineTo(cx + inner, cy); g.lineTo(cx + outer, h); g.lineTo(cx - outer, h); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(cx, cy - inner); g.lineTo(0, cy - o - 4); g.lineTo(0, cy + o + 4); g.lineTo(cx, cy + inner); g.lineTo(w, cy + o + 4); g.lineTo(w, cy - o - 4); g.closePath(); g.fill();
};

/** A shield about (x, y), `s` tall and crowned unless told otherwise, its field left to `paint` (in units of its own height), which must leave the current path alone. */
const shield = (g: CanvasRenderingContext2D, x: number, y: number, s: number, paint: () => void, crowned = true) => {
  g.save();
  g.translate(x, y); g.scale(s, s);
  g.save();
  g.beginPath(); g.moveTo(-0.4, -0.45); g.lineTo(0.4, -0.45); g.lineTo(0.4, 0.05); g.quadraticCurveTo(0.38, 0.36, 0, 0.5); g.quadraticCurveTo(-0.38, 0.36, -0.4, 0.05); g.closePath();
  g.save(); g.clip(); paint(); g.restore();
  g.strokeStyle = '#d9b44a'; g.lineWidth = 0.09; g.stroke();
  g.restore();
  if (crowned) {
    g.fillStyle = '#d9b44a';
    g.beginPath(); g.moveTo(-0.3, -0.5); g.lineTo(-0.38, -0.82); g.lineTo(-0.16, -0.66); g.lineTo(0, -0.95); g.lineTo(0.16, -0.66); g.lineTo(0.38, -0.82); g.lineTo(0.3, -0.5); g.closePath(); g.fill();
  }
  g.restore();
};

/** The red shield with its white bar: Austria. */
const austrianArms = (g: CanvasRenderingContext2D) => () => {
  g.fillStyle = '#b3242c'; g.fillRect(-0.5, -0.5, 1, 1.1);
  g.fillStyle = '#f2f0ea'; g.fillRect(-0.5, -0.16, 1, 0.3);
};

/** A border of pointed flames, their bases on the edge of the flag, in turn of each colour given. */
const flames = (g: CanvasRenderingContext2D, w: number, h: number, depth: number, ground: string, colors: string[]) => {
  g.save();
  g.beginPath(); g.rect(0, 0, w, h); g.rect(w - depth, depth, 2 * depth - w, h - 2 * depth); g.clip('evenodd');
  g.fillStyle = ground; g.fillRect(0, 0, w, h);
  const run = (len: number, at: (d: number, out: number) => [number, number]) => {
    const n = Math.round(len / (depth * 1.05)), step = len / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = colors[i % colors.length];
      g.beginPath(); g.moveTo(...at(i * step, 0)); g.lineTo(...at((i + 0.65) * step, depth)); g.lineTo(...at((i + 1) * step, 0)); g.closePath(); g.fill();
    }
  };
  run(w, (d, o) => [d, o]); run(w, (d, o) => [w - d, h - o]); run(h, (d, o) => [o, h - d]); run(h, (d, o) => [w - o, d]);
  g.restore();
};

/** The ragged cross of Burgundy: two knotted staves laid corner to corner. */
const burgundyCross = (g: CanvasRenderingContext2D, w: number, h: number, thick: number, color: string) => {
  g.strokeStyle = color; g.lineCap = 'butt';
  for (const s of [1, -1]) {
    const ax = w * 0.09, ay = s > 0 ? h * 0.09 : h * 0.91, dx = w * 0.82, dy = (h * 0.82) * s, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    g.lineWidth = thick; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + dx, ay + dy); g.stroke();
    // Stubs of lopped branches, slanting outwards along both sides.
    g.lineWidth = thick * 0.62;
    for (let i = 0; i < 6; i++) for (const k of [1, -1]) {
      const d = (0.09 + i * 0.165 + (k > 0 ? 0 : 0.05)) * len, out = d < len / 2 ? -1 : 1, px = ax + ux * d, py = ay + uy * d;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + (-uy * k + ux * out * 0.75) * thick * 1.15, py + (ux * k + uy * out * 0.75) * thick * 1.15); g.stroke();
    }
  }
};

/** Bavaria's slanting lozenges of white and blue, each `a` half as wide as it is and `c` half as tall. */
const lozenges = (g: CanvasRenderingContext2D, w: number, h: number, a: number, c: number) => {
  g.fillStyle = '#f4f3ee'; g.fillRect(0, 0, w, h);
  g.fillStyle = BAVARIAN_BLUE;
  const lean = a * 0.55; // how far the upper point stands to the left of the middle
  for (let j = 0; j * 2 * c <= h + c; j++) for (let i = -Math.ceil(j * lean / a) - 1; i * 2 * a <= w + a; i++) {
    const x = i * 2 * a + j * 2 * lean, y = j * 2 * c;
    g.beginPath(); g.moveTo(x - lean, y - c); g.lineTo(x + a, y); g.lineTo(x + lean, y + c); g.lineTo(x - a, y); g.closePath(); g.fill();
  }
};

/** Saxony's arms over a field at (x, y): ten bars of black and gold, and slanting across them the green crown of rue, its leaves along the upper edge. */
const rueCrown = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#e3b53c' : '#1f1d1c'; g.fillRect(x, y + (i * h) / 10, w, h / 9.5); }
  const at = (t: number): [number, number] => [x + w * (t + 0.09 * Math.sin(t * Math.PI)), y + h * (t - 0.09 * Math.sin(t * Math.PI))];
  g.strokeStyle = g.fillStyle = '#3f8f4c'; g.lineWidth = h * 0.12;
  const band = new Path2D(), leaves = new Path2D();
  for (let i = 0; i <= 12; i++) band.lineTo(...at(-0.08 + i * 0.097));
  for (let i = 0; i < 6; i++) {
    const [cx, cy] = at(0.04 + i * 0.18), r = h * 0.052;
    for (const [dx, dy] of [[1.5, -1.5], [2.9, -1.9], [1.9, -2.9]]) { leaves.moveTo(cx + (dx + 1) * r, cy + dy * r); leaves.arc(cx + dx * r, cy + dy * r, r, 0, Math.PI * 2); }
  }
  g.stroke(band); g.fill(leaves);
};

/** A king's mantle hung about (x, y), `s` tall: crimson without and ermine within, caught up at both corners and falling from a crown. */
const mantle = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  g.save();
  g.translate(x, y); g.scale(s, s);
  const drape = (kx: number, ky: number) => {
    const P = (px: number, py: number): [number, number] => [px * kx, py * ky];
    g.beginPath(); g.moveTo(...P(0, -0.48));
    g.quadraticCurveTo(...P(0.22, -0.5), ...P(0.5, -0.32)); g.quadraticCurveTo(...P(0.34, 0.02), ...P(0.56, 0.44)); g.quadraticCurveTo(...P(0.28, 0.54), ...P(0, 0.46));
    g.quadraticCurveTo(...P(-0.28, 0.54), ...P(-0.56, 0.44)); g.quadraticCurveTo(...P(-0.34, 0.02), ...P(-0.5, -0.32)); g.quadraticCurveTo(...P(-0.22, -0.5), ...P(0, -0.48));
    g.closePath();
  };
  g.fillStyle = '#a92438'; g.strokeStyle = '#d9b44a'; g.lineWidth = 0.035; drape(1, 1); g.fill(); g.stroke();
  g.fillStyle = '#f7f4ec'; drape(0.74, 0.84); g.fill();
  g.fillStyle = '#26241f';
  for (const [px, py] of [[0.31, -0.2], [0.27, 0.04], [0.31, 0.26], [0.13, 0.37]]) for (const d of [-1, 1]) { g.beginPath(); g.ellipse(px * d, py, 0.014, 0.028, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#d9b44a';
  g.beginPath(); g.moveTo(-0.17, -0.42); g.lineTo(-0.22, -0.63); g.lineTo(-0.09, -0.54); g.lineTo(0, -0.71); g.lineTo(0.09, -0.54); g.lineTo(0.22, -0.63); g.lineTo(0.17, -0.42); g.closePath(); g.fill();
  g.restore();
};

type Canvas = [g: CanvasRenderingContext2D, w: number, h: number];

const cloth = (g: CanvasRenderingContext2D, w: number, h: number, color: string) => { g.fillStyle = color; g.fillRect(0, 0, w, h); };

/** A beast or device about (x, y), `s` tall, drawn in strokes of its own thickness each and turned towards the staff. */
interface Charge { lines: [path: string, width: number][]; fill?: string }
const charge = (g: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, { lines, fill }: Charge) => {
  g.save();
  g.translate(x, y); g.scale(s, s);
  g.strokeStyle = g.fillStyle = color; g.lineCap = g.lineJoin = 'round';
  for (const [d, width] of lines) { g.lineWidth = width; g.stroke(new Path2D(d)); }
  if (fill) g.fill(new Path2D(fill));
  g.restore();
};
const STANDING: Charge['lines'] = [
  ['M-.1-.2Q.02 0 .13.15', 0.21], ['M.1.2L-.06.3L-.01.46L-.11.46M.17.2L.25.33L.16.46L.06.46', 0.085],
  ['M-.12-.14L-.31-.15L-.38-.27M-.07-.05L-.26.04L-.36-.03', 0.08], ['M.22.12C.46.1.36-.08.29-.14S.31-.36.43-.38', 0.055],
];
const LION: Charge = { lines: STANDING, fill: 'M-.27-.34a.135.135 0 1 0 .27 0a.135.135 0 1 0-.27 0ZM-.33-.31a.07.055 0 1 0 .14 0a.07.055 0 1 0-.14 0Z' };
const GRIFFIN: Charge = {
  lines: [...STANDING, ['M-.02-.1Q.1-.3.07-.47M.02-.06Q.2-.22.22-.43M.05-.02Q.27-.12.36-.3', 0.075], ['M-.1-.42L-.05-.55', 0.045]],
  fill: 'M-.22-.36a.105.105 0 1 0 .21 0a.105.105 0 1 0-.21 0ZM-.17-.45L-.38-.33L-.31-.22L-.17-.27Z',
};
const CROSSBOW: Charge = { lines: [['M-.36-.06L-.36-.5', 0.04], ['M-.5-.27Q-.36-.47-.22-.27', 0.035]], fill: 'M-.42-.46L-.36-.6L-.3-.46Z' };
const GOAT: Charge = {
  lines: [
    ['M-.13-.06Q.04-.01.2.09', 0.19], ['M-.17-.1L-.26-.27', 0.11], ['M-.3-.3L-.38-.25', 0.08], ['M-.26-.34Q-.14-.54.03-.45', 0.04],
    ['M-.16.0L-.33.02L-.38.13M-.11.05L-.25.14L-.3.25', 0.05], ['M.2.12L.13.28L.2.45M.25.1L.32.28L.28.45', 0.06], ['M.28.03L.37-.05', 0.05],
  ],
};
const HORSE: Charge = {
  lines: [
    ['M-.1-.08Q.04.02.18.14', 0.21], ['M-.13-.12Q-.2-.26-.17-.36', 0.13], ['M-.19-.38L-.33-.3', 0.09],
    ['M-.14-.04L-.32-.08L-.36.04M-.1.02L-.28.08L-.3.2', 0.055], ['M.18.16L.08.3L.14.46M.23.16L.3.3L.26.46', 0.065], ['M.27.1Q.44.1.4.32', 0.07],
  ],
};
const REINDEER: Charge = { lines: [...GOAT.lines.filter((_, i) => i !== 3), ['M-.24-.35Q-.08-.4-.08-.58M-.15-.42L-.2-.56M-.27-.35Q-.36-.46-.32-.6', 0.035]] };
/** The Emperor's eagle, its wings half spread. */
const IMPERIAL: Charge = {
  lines: [['M0-.16L0 .16', 0.24], ['M.07-.1Q.3-.3.34-.02M.07-.02Q.26-.12.25.14M-.07-.1Q-.3-.3-.34-.02M-.07-.02Q-.26-.12-.25.14', 0.1], ['M-.06.2L-.14.38L.14.38L.06.2', 0.07], ['M-.03-.27L-.14-.24', 0.05]],
  fill: 'M-.09-.29a.09.09 0 1 0 .18 0a.09.09 0 1 0-.18 0Z',
};
/** A lion walking, as three of them stand on the arms of Denmark. */
const WALKING: Charge = { lines: [['M-.3-.02L.26.02', 0.2], ['M-.26.05L-.34.26M-.06.06L-.1.28M.24.06L.2.28', 0.075], ['M-.36-.08L-.6-.22', 0.07], ['M.34-.02Q.56-.06.5-.26', 0.06]], fill: 'M-.52-.12a.13.13 0 1 0 .26 0a.13.13 0 1 0-.26 0Z' };

/** The frame of Sweden's colours from 1766 about (x, y): two curling sprays of palm under an open crown lined in red, with `paint` between them in units of its height. */
const palms = (g: CanvasRenderingContext2D, x: number, y: number, s: number, paint: () => void, ground?: string) => {
  g.save();
  g.translate(x, y); g.scale(s, s);
  const field = new Path2D('M0 .5C.26.5.38.3.36.04C.35-.14.28-.24.16-.32L-.16-.32C-.28-.24-.35-.14-.36.04C-.38.3-.26.5 0 .5Z');
  if (ground) { g.fillStyle = ground; g.fill(field); }
  g.save(); g.clip(field); paint(); g.restore();
  g.strokeStyle = g.fillStyle = '#d6a53a'; g.lineCap = 'round';
  for (const k of [-1, 1]) {
    g.save(); g.scale(k, 1);
    g.lineWidth = 0.055; g.stroke(new Path2D('M0 .52C.26.52.4.3.38.04C.37-.12.3-.24.13-.31M.4-.08Q.5-.12.46-.2'));
    // Leaves fanned out from the lower half of each spray.
    g.lineWidth = 0.05; g.stroke(new Path2D('M.1.5Q.22.54.34.5M.18.47Q.34.46.44.36M.25.41Q.42.36.5.24M.31.33Q.46.25.53.1M.35.22Q.48.13.52-.01'));
    g.restore();
  }
  g.fillStyle = '#a8303a'; g.fill(new Path2D('M-.22-.36L-.24-.52L.24-.52L.22-.36Z'));
  g.fillStyle = '#d6a53a'; g.fill(new Path2D('M-.24-.34L-.36-.6L-.2-.5L-.12-.62L0-.52L0-.7L.02-.52L.12-.62L.2-.5L.36-.6L.24-.34Z'));
  g.restore();
};

/** Wavy flames licking in from the middle of each edge, and from the corners as well if asked: how far they reach towards the centre, and how wide they are at the foot. */
const rays = (g: CanvasRenderingContext2D, w: number, h: number, color: string, reach: number, wide: number, corners = false) => {
  g.fillStyle = color;
  const feet: [number, number][] = [[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]];
  if (corners) feet.push([0, 0], [w, 0], [w, h], [0, h]);
  for (const [x, y] of feet) {
    const dx = w / 2 - x, dy = h / 2 - y, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, foot = wide * 0.7;
    const at = (t: number, side: number): [number, number] => {
      const d = -foot + (foot + len * reach) * t, out = Math.sin(t * Math.PI * 1.7) * wide * 0.17 + (side * wide * (1 - t)) / 2;
      return [x + ux * d - uy * out, y + uy * d + ux * out];
    };
    g.beginPath();
    for (let i = 0; i <= 10; i++) g.lineTo(...at(i / 10, 1));
    for (let i = 10; i >= 0; i--) g.lineTo(...at(i / 10, -1));
    g.closePath(); g.fill();
  }
};

/** A flag cut from corner to corner, of one colour above and below and another at the sides. */
const quartered = (g: CanvasRenderingContext2D, w: number, h: number, upright: string, sides: string) => {
  cloth(g, w, h, upright);
  g.fillStyle = sides;
  for (const x of [0, w]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(w / 2, h / 2); g.lineTo(x, h); g.closePath(); g.fill(); }
};

const SW = { red: '#ad2f36', blue: '#2f5c9c', yellow: '#e0b43c', gold: '#e6bd55', black: '#24211f', white: '#f1ede1' };
const arrows = (g: CanvasRenderingContext2D) => charge(g, 0, 0.09, 0.62, SW.gold, {
  lines: [['M-.34.4L.3-.36M.34.4L-.3-.36', 0.075], ['M-.42.32L-.26.46M.42.32L.26.46', 0.13]], fill: 'M.42-.5L.18-.38L.33-.22ZM-.42-.5L-.18-.38L-.33-.22Z',
});
const roses = (g: CanvasRenderingContext2D, color: string, at: [number, number][]) => {
  const all = new Path2D(); g.fillStyle = color;
  for (const [x, y] of at) { all.moveTo(x + 0.062, y); all.arc(x, y, 0.062, 0, Math.PI * 2); }
  g.fill(all);
};

/** The colours that Sweden's provinces carried, patterned in 1766, in the order the regiments are named. */
const PROVINCES: ((...a: Canvas) => void)[] = [
  // Uppland: a golden orb on red.
  (g, w, h) => { cloth(g, w, h, SW.red); palms(g, w / 2, h / 2 + 5, 52, () => charge(g, 0, 0.06, 0.62, SW.gold, { lines: [['M0-.1L0-.46M-.15-.31L.15-.31', 0.085]], fill: 'M-.27.18a.27.27 0 1 0 .54 0a.27.27 0 1 0-.54 0Z' })); },
  // Skaraborg: black over yellow, and a lion of both with two stars.
  (g, w, h) => {
    cloth(g, w, h, SW.yellow);
    g.fillStyle = SW.black; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(0, h); g.closePath(); g.fill();
    palms(g, w / 2, h / 2 + 5, 52, () => charge(g, 0, 0.08, 0.7, SW.gold, LION));
    g.save(); g.beginPath(); g.moveTo(w, 0); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.clip(); charge(g, w / 2, h / 2 + 9.2, 36.4, SW.black, LION); g.restore();
    g.fillStyle = SW.white; for (const [x, y] of [[w / 2 + 9, h / 2 - 7], [w / 2 - 11, h / 2 + 9]]) { g.beginPath(); g.arc(x, y, 1.9, 0, Math.PI * 2); g.fill(); }
  },
  // Södermanland: a black griffin on yellow.
  (g, w, h) => { cloth(g, w, h, SW.yellow); palms(g, w / 2, h / 2 + 5, 52, () => charge(g, 0, 0.09, 0.72, SW.black, GRIFFIN)); },
  // Kronoberg: Småland's red lion with a crossbow, on yellow.
  (g, w, h) => { cloth(g, w, h, SW.yellow); palms(g, w / 2, h / 2 + 5, 52, () => { charge(g, 0.03, 0.09, 0.7, SW.red, LION); charge(g, 0.03, 0.09, 0.7, SW.black, CROSSBOW); }); },
  // Jönköping: red flames on yellow, and a white tower.
  (g, w, h) => {
    cloth(g, w, h, SW.yellow); rays(g, w, h, SW.red, 0.6, 17, true);
    palms(g, w / 2, h / 2 + 5, 50, () => {
      g.fillStyle = '#5f8a4a'; g.fillRect(-0.5, 0.26, 1, 0.3);
      charge(g, 0, 0.06, 0.7, SW.white, { lines: [], fill: 'M-.3.36L-.26-.04L.26-.04L.3.36ZM-.26 0L-.26-.34L-.12-.34L-.12 0ZM-.07 0L-.07-.44L.07-.44L.07 0ZM.12 0L.12-.34L.26-.34L.26 0Z' });
    }, SW.red);
  },
  // Dalarna: two golden arrows crossed under a crown, on blue.
  (g, w, h) => { cloth(g, w, h, SW.blue); palms(g, w / 2, h / 2 + 5, 52, () => arrows(g)); },
  // Hälsingland: a golden goat on black, between white.
  (g, w, h) => { quartered(g, w, h, SW.black, SW.white); palms(g, w / 2, h / 2 + 5, 52, () => charge(g, 0.03, 0.08, 0.7, SW.gold, GOAT), SW.black); },
  // Älvsborg: bars of yellow and black, and the lion of Gothenburg over white streams.
  (g, w, h) => {
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? SW.black : SW.yellow; g.fillRect(0, (i * h) / 6, w, h / 6 + 1); }
    palms(g, w / 2, h / 2 + 5, 52, () => { g.strokeStyle = SW.white; g.lineWidth = 0.09; g.stroke(new Path2D('M-.5.12Q-.2.02 0-.14T.4-.4M-.5.4Q-.2.3 0 .14T.5-.14M-.3.62Q0 .52.2.4T.6.12')); charge(g, 0, 0.09, 0.68, SW.gold, LION); }, SW.blue);
  },
  // Västmanland: blue flames on white, and three burning mountains.
  (g, w, h) => {
    cloth(g, w, h, SW.white); rays(g, w, h, SW.blue, 0.6, 17, true);
    palms(g, w / 2, h / 2 + 5, 50, () => {
      charge(g, 0, 0.12, 0.7, '#5b7ba6', { lines: [], fill: 'M-.44.4L-.25-.06L-.08.4ZM.08.4L.25-.06L.44.4ZM-.21.4L0-.2L.21.4Z' });
      charge(g, 0, 0.12, 0.7, '#cf4a2c', { lines: [['M-.25-.1L-.25-.22M.25-.1L.25-.22M0-.24L0-.38', 0.1]] });
    }, SW.white);
  },
  // Kalmar: yellow flames on red, and Småland's lion once more.
  (g, w, h) => {
    cloth(g, w, h, SW.red); rays(g, w, h, SW.gold, 0.6, 17, true);
    palms(g, w / 2, h / 2 + 5, 50, () => { charge(g, 0.03, 0.09, 0.7, SW.red, LION); charge(g, 0.03, 0.09, 0.7, SW.black, CROSSBOW); }, SW.gold);
  },
  // Närke and Värmland: crossed arrows and four white roses on red, between white.
  (g, w, h) => { quartered(g, w, h, SW.red, SW.white); palms(g, w / 2, h / 2 + 5, 52, () => { arrows(g); roses(g, SW.white, [[0, -0.2], [0, 0.38], [-0.23, 0.09], [0.23, 0.09]]); }, SW.red); },
  // Västerbotten: a reindeer among golden stars, on blue.
  (g, w, h) => { cloth(g, w, h, SW.blue); palms(g, w / 2, h / 2 + 5, 52, () => { roses(g, SW.gold, [[-0.2, 0.3], [0.2, -0.16], [0, 0.38], [0.26, 0.14]]); charge(g, 0.02, 0.08, 0.66, '#dfe1e2', REINDEER); }); },
];

/** A king's cypher about (x, y) under his crown: Gustavus's two Gs back to back, or a few letters. */
const cypher = (g: CanvasRenderingContext2D, x: number, y: number, s: number, text: string, color: string, crown = '#d9b44a') => {
  g.save();
  g.translate(x, y); g.scale(s, s);
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (text === 'GG') { g.font = 'bold 0.86px Georgia, serif'; g.fillText('G', 0.17, 0.1); g.scale(-1, 1); g.fillText('G', 0.17, 0.1); }
  else { g.font = `bold ${text.length > 2 ? 0.5 : 0.62}px Georgia, serif`; g.fillText(text, 0, 0.12); }
  g.fillStyle = crown; g.fill(new Path2D('M-.26-.3L-.33-.56Q-.18-.5-.1-.6L0-.72L.1-.6Q.18-.5.33-.56L.26-.3Z'));
  g.restore();
};

/** The white cross of Denmark on red, filling the given part of a flag, its arms `arm` thick and its upright at `at` of the way along. */
const dannebrog = (g: CanvasRenderingContext2D, w: number, h: number, arm: number, at = 0.5) => {
  g.fillStyle = '#b8272d'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f3f0e8'; g.fillRect(w * at - arm / 2, 0, arm, h); g.fillRect(0, (h - arm) / 2, w, arm);
};
const DK_ARMS = {
  danish: (g: CanvasRenderingContext2D) => {
    g.fillStyle = '#e3b53c'; g.fillRect(-0.5, -0.5, 1, 1.1);
    for (const [y, x] of [[-0.24, 0], [0.02, 0], [0.26, 0]]) charge(g, x, y, 0.4, '#2c4f93', WALKING);
  },
  norwegian: (g: CanvasRenderingContext2D) => {
    g.fillStyle = '#b3242c'; g.fillRect(-0.5, -0.5, 1, 1.1);
    charge(g, 0.03, 0.02, 0.74, '#e6bd55', LION); charge(g, 0, 0, 0.8, '#e9ecef', { lines: [['M-.38.2L-.3-.42', 0.045]], fill: 'M-.32-.46L-.46-.4L-.44-.24L-.32-.3Z' });
  },
  jutish: (g: CanvasRenderingContext2D) => {
    g.fillStyle = '#e3b53c'; g.fillRect(-0.5, -0.5, 1, 1.1);
    charge(g, 0, -0.2, 0.52, '#2c4f93', WALKING); roses(g, '#b3242c', [[-0.22, 0.08], [0, 0.08], [0.22, 0.08], [-0.11, 0.24], [0.11, 0.24], [0, 0.39]]);
  },
  funen: (g: CanvasRenderingContext2D) => { g.fillStyle = '#b3242c'; g.fillRect(-0.5, -0.5, 1, 1.1); charge(g, 0, 0.02, 0.76, '#e6bd55', GRIFFIN); },
  oldenburg: (g: CanvasRenderingContext2D) => { g.fillStyle = '#e3b53c'; g.fillRect(-0.5, -0.5, 1, 1.1); g.fillStyle = '#b3242c'; g.fillRect(-0.5, -0.24, 1, 0.17); g.fillRect(-0.5, 0.1, 1, 0.17); },
  royal: (g: CanvasRenderingContext2D) => {
    g.fillStyle = '#e3b53c'; g.fillRect(-0.5, -0.5, 1, 1.1); g.fillStyle = '#b3242c'; g.fillRect(0, -0.5, 0.5, 0.52); g.fillRect(-0.5, 0.02, 0.5, 0.6);
    for (const [x, y] of [[-0.21, -0.34], [-0.21, -0.17], [0.21, 0.13], [0.2, 0.29]]) charge(g, x, y, 0.24, '#2c4f93', WALKING);
    charge(g, 0.2, -0.24, 0.32, '#e6bd55', LION); charge(g, -0.17, 0.2, 0.3, '#e6bd55', LION);
    g.fillStyle = '#f3f0e8'; g.fillRect(-0.035, -0.5, 0.07, 1.1); g.fillRect(-0.5, -0.015, 1, 0.07);
    g.fillStyle = '#b3242c'; g.fillRect(-0.11, -0.12, 0.22, 0.27); g.fillStyle = '#e3b53c'; g.fillRect(-0.11, -0.03, 0.22, 0.07);
  },
};
/** The colours of the Danish and Norwegian foot, in the order the regiments are named: the ground in the facing colour, the flames in that of its piping (red where it had none), and the arms. */
const DANES: [ground: string, flame: string, arms: keyof typeof DK_ARMS][] = [
  ['#efdf9c', '#b8272d', 'danish'], ['#efdf9c', '#b8272d', 'norwegian'], ['#8fbadb', '#b8272d', 'royal'], ['#8fbadb', '#b8272d', 'royal'], ['#8fbadb', '#f3f0e8', 'royal'],
  ['#f1ede1', '#b8272d', 'funen'], ['#24211f', '#b8272d', 'jutish'], ['#2f7a45', '#f3f0e8', 'oldenburg'],
  ['#2b3f74', '#f3f0e8', 'norwegian'], ['#2b3f74', '#f3f0e8', 'norwegian'], ['#2c5a3c', '#f3f0e8', 'norwegian'], ['#2c5a3c', '#f3f0e8', 'norwegian'],
];

/** Portugal's arms: five blue escutcheons on white, within a red border of golden castles. */
const quinas = (g: CanvasRenderingContext2D) => () => {
  g.fillStyle = '#b3242c'; g.fillRect(-0.5, -0.5, 1, 1.1);
  g.fillStyle = '#e6bd55'; for (const [x, y] of [[-0.27, -0.33], [0, -0.33], [0.27, -0.33], [-0.29, -0.04], [0.29, -0.04], [-0.2, 0.25], [0.2, 0.25]]) g.fillRect(x - 0.055, y - 0.06, 0.11, 0.12);
  g.fillStyle = '#f4f1e8'; g.fill(new Path2D('M-.2-.22L.2-.22L.2.04Q.18.24 0 .32Q-.18.24-.2.04Z'));
  g.fillStyle = '#2f56a0'; for (const [x, y] of [[0, -0.13], [-0.12, 0.02], [0, 0.02], [0.12, 0.02], [0, 0.17]]) g.fillRect(x - 0.045, y - 0.055, 0.09, 0.11);
};

/** Murat's arms as King of Naples: the French eagle over the horse of Naples and the three legs of Sicily. */
const muratArms = (g: CanvasRenderingContext2D) => () => {
  g.fillStyle = '#e3b53c'; g.fillRect(-0.5, -0.2, 0.5, 0.8); g.fillStyle = '#efeadd'; g.fillRect(0, -0.2, 0.5, 0.8); g.fillStyle = '#2b4a94'; g.fillRect(-0.5, -0.5, 1, 0.4);
  charge(g, 0, -0.27, 0.36, '#e6bd55', IMPERIAL);
  charge(g, -0.17, 0.12, 0.42, '#24211f', HORSE);
  for (let i = 0; i < 3; i++) { g.save(); g.translate(0.17, 0.12); g.rotate((i * Math.PI * 2) / 3); g.strokeStyle = '#c99a6a'; g.lineCap = 'round'; g.lineWidth = 0.05; g.stroke(new Path2D('M0 0L.04-.15L-.08-.2L-.13-.17')); g.restore(); }
};
/** A mermaid holding up the arms, on the side `k`. */
const mermaid = (g: CanvasRenderingContext2D, x: number, y: number, s: number, k: 1 | -1) => {
  g.save();
  g.translate(x, y); g.scale(s * k, s); g.lineCap = 'round';
  g.strokeStyle = '#4f8f86'; g.lineWidth = 0.13; g.stroke(new Path2D('M0 .06Q.06.3-.1.42Q.12.62.26.42'));
  g.lineWidth = 0.07; g.stroke(new Path2D('M.26.42L.2.26M.26.42L.42.32'));
  g.strokeStyle = '#e8c3a0'; g.lineWidth = 0.14; g.stroke(new Path2D('M0 .02L.02-.2')); g.lineWidth = 0.06; g.stroke(new Path2D('M0-.18L-.2-.1M.04-.18L.2-.34'));
  g.fillStyle = '#e8c3a0'; g.fill(new Path2D('M-.075-.36a.09.09 0 1 0 .18 0a.09.09 0 1 0-.18 0Z'));
  g.strokeStyle = '#7a4a24'; g.lineWidth = 0.07; g.stroke(new Path2D('M-.03-.44Q.12-.48.12-.3L.14-.14'));
  g.restore();
};
/** A border two squares deep, of white and amaranth in turn. */
const chequer = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const nx = 24, ny = 16, cw = w / nx, ch = h / ny;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (Math.min(i, j, nx - 1 - i, ny - 1 - j) < 2) { g.fillStyle = (i + j) % 2 ? '#a0244f' : '#f3f0e8'; g.fillRect(i * cw, j * ch, cw + 0.4, ch + 0.4); }
};

/** How one army's flags are drawn. */
interface FlagStyle {
  /** Its pattern of regimental colour, over a ground already filled with the regiment's own colour. */
  colour: (...a: [...Canvas, field: string, number: number, type: UnitType]) => void;
  /** The border and fringe of its colours, where they have one. */
  fringe: string | null;
  /** The plain banner that marks what it holds, and that banner's edge. */
  banner: (...a: Canvas) => void;
  edge: string;
}

const STYLES: Record<Nation, FlagStyle> = {
  // A union canton on the regiment's facing colour, with its number.
  british: {
    fringe: '#d9b44a', edge: '#d9b44a',
    colour: (g, _w, _h, _field, number) => {
      const cw = 56, ch = 40;
      g.save();
      g.beginPath(); g.rect(0, 0, cw, ch); g.clip();
      g.fillStyle = '#1b2a5e'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#f2f0ea'; g.lineWidth = 9;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(cw, ch); g.moveTo(cw, 0); g.lineTo(0, ch); g.stroke();
      g.strokeStyle = '#c8102e'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(cw, ch); g.moveTo(cw, 0); g.lineTo(0, ch); g.stroke();
      g.fillStyle = '#f2f0ea'; g.fillRect(cw / 2 - 7, 0, 14, ch); g.fillRect(0, ch / 2 - 7, cw, 14);
      g.fillStyle = '#c8102e'; g.fillRect(cw / 2 - 4, 0, 8, ch); g.fillRect(0, ch / 2 - 4, cw, 8);
      g.restore();
      g.strokeStyle = '#d9b44a'; g.lineWidth = 4;
      g.beginPath(); g.arc(86, 50, 20, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#d9b44a';
      g.font = 'bold 20px Georgia, serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(toRoman(number), 86, 51);
    },
    banner: (g, w, h) => {
      g.fillStyle = '#22408a'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#f2f0ea'; g.lineWidth = 12;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke();
      g.fillStyle = '#f2f0ea'; g.fillRect(w / 2 - 10, 0, 20, h); g.fillRect(0, h / 2 - 10, w, 20);
      g.fillStyle = '#c8102e'; g.fillRect(w / 2 - 5, 0, 10, h); g.fillRect(0, h / 2 - 5, w, 10);
    },
  },
  // The 1804 pattern: a white lozenge between corners of blue and red.
  french: {
    fringe: '#d9b44a', edge: '#d9b44a',
    colour: (g, w, h, _field, number) => {
      g.fillStyle = '#f4f1e8';
      g.beginPath(); g.moveTo(w / 2, 4); g.lineTo(w - 6, h / 2); g.lineTo(w / 2, h - 4); g.lineTo(6, h / 2); g.closePath(); g.fill();
      g.fillStyle = '#1f3a8f';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(26, 0); g.lineTo(0, 18); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(w, h); g.lineTo(w - 26, h); g.lineTo(w, h - 18); g.closePath(); g.fill();
      g.fillStyle = '#c8102e';
      g.beginPath(); g.moveTo(w, 0); g.lineTo(w - 26, 0); g.lineTo(w, 18); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(0, h); g.lineTo(26, h); g.lineTo(0, h - 18); g.closePath(); g.fill();
      g.fillStyle = '#b8922e';
      g.font = 'bold 26px Georgia, serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(`${number}e`, w / 2, h / 2 + 1);
    },
    banner: (g, w, h) => {
      g.fillStyle = '#1f3a8f'; g.fillRect(0, 0, w / 3, h);
      g.fillStyle = '#f4f1e8'; g.fillRect(w / 3, 0, w / 3, h);
      g.fillStyle = '#c8102e'; g.fillRect((2 * w) / 3, 0, w / 3 + 1, h);
      g.fillStyle = '#b8922e';
      g.beginPath(); g.arc(w / 2, h / 2, 13, 0, Math.PI * 2); g.fill();
    },
  },
  // White silk with a flame of the regiment's own colour from each corner, and the King's eagle in green laurel.
  prussian: {
    fringe: '#c9ccd1', edge: '#c9ccd1',
    colour: (g, w, h, field) => {
      g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, w, h);
      g.fillStyle = field;
      for (const sx of [0, w]) for (const sy of [0, h]) {
        const dx = sx ? -1 : 1, dy = sy ? -1 : 1;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + dx * 27, sy); g.lineTo(w / 2, h / 2); g.lineTo(sx, sy + dy * 19); g.closePath(); g.fill();
      }
      g.fillStyle = '#f2f0ea'; g.beginPath(); g.ellipse(w / 2, h / 2, 33, 31, 0, 0, Math.PI * 2); g.fill();
      laurel(g, w / 2, h / 2, 29, '#5f7f45');
      eagle(g, w / 2, h / 2 + 2, 50, 1);
    },
    banner: (g, w, h) => {
      g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#222226'; g.fillRect(0, 0, w, 13); g.fillRect(0, h - 13, w, 13);
      eagle(g, w / 2, h / 2 + 1, 52, 1);
    },
  },
  // The 1803 pattern: white corners, a cross in the regiment's own colour, and the Emperor's eagle on orange.
  russian: {
    fringe: '#d9b44a', edge: '#222226',
    colour: (g, w, h, field) => {
      g.fillStyle = '#efece2'; g.fillRect(0, 0, w, h);
      flaredCross(g, w, h, 8, 30, field);
      g.fillStyle = '#d98a2b'; g.beginPath(); g.ellipse(w / 2, h / 2, 25, 24, 0, 0, Math.PI * 2); g.fill();
      laurel(g, w / 2, h / 2, 23, '#f0d27a');
      eagle(g, w / 2, h / 2 + 1, 37, 2);
      for (const [cx, cy] of [[17, 15], [w - 17, 15], [17, h - 15], [w - 17, h - 15]]) laurel(g, cx, cy, 6.5, '#b8922e');
    },
    // The Emperor's standard: a black double-headed eagle on gold.
    banner: (g, w, h) => {
      g.fillStyle = '#e0b03a'; g.fillRect(0, 0, w, h);
      eagle(g, w / 2, h / 2 + 2, 68, 2);
      g.fillStyle = '#b22f26'; g.beginPath(); g.ellipse(w / 2, h / 2 + 2, 6, 8, 0, 0, Math.PI * 2); g.fill();
    },
  },
  // Yellow silk with the double eagle, bordered with flames of black, white and the regiment's own colour.
  austrian: {
    fringe: null, edge: '#b08a2a',
    colour: (g, w, h, field) => {
      g.fillStyle = '#dcae3a'; g.fillRect(0, 0, w, h);
      eagle(g, w / 2, h / 2 + 2, 62, 2);
      shield(g, w / 2, h / 2 + 3, 19, austrianArms(g));
      flames(g, w, h, 11, '#f0ece0', ['#1f1d1c', field]);
    },
    // Black over gold, the colours of the House of Habsburg.
    banner: (g, w, h) => {
      g.fillStyle = '#26241f'; g.fillRect(0, 0, w, h / 2);
      g.fillStyle = '#e3b23c'; g.fillRect(0, h / 2, w, h / 2);
      shield(g, w / 2, h / 2 + 4, 42, austrianArms(g));
    },
  },
  // Crimson with the white eagle, framed in the regiment's own colour.
  polish: {
    fringe: '#dfe1e4', edge: '#dfe1e4',
    colour: (g, w, h, field, number) => {
      g.fillStyle = '#9c1f3c'; g.fillRect(0, 0, w, h);
      g.strokeStyle = field; g.lineWidth = 5; g.strokeRect(9.5, 9.5, w - 19, h - 19);
      eagle(g, w / 2, h / 2 + 1, 50, 1, '#f3f1ea');
      g.fillStyle = '#e6c25a'; g.font = 'bold 13px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(number), 25, h - 22); g.fillText(String(number), w - 25, h - 22);
    },
    banner: (g, w, h) => {
      g.fillStyle = '#a8213f'; g.fillRect(0, 0, w, h);
      eagle(g, w / 2, h / 2 + 2, 64, 1, '#f5f3ee');
    },
  },
  // White with the ragged red cross of Burgundy, and shields in the regiment's own colour between its arms.
  spanish: {
    fringe: null, edge: '#a51f2b',
    colour: (g, w, h, field) => {
      g.fillStyle = '#f1ede0'; g.fillRect(0, 0, w, h);
      burgundyCross(g, w, h, 6.5, '#b3202c');
      for (const [x, y] of [[w / 2, 18], [w / 2, h - 14], [21, h / 2 + 2], [w - 21, h / 2 + 2]]) shield(g, x, y, 17, () => { g.fillStyle = field; g.fillRect(-0.5, -0.5, 1, 1.1); });
    },
    // The red and gold of the King's ships and fortresses.
    banner: (g, w, h) => {
      g.fillStyle = '#b3202c'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#efc33d'; g.fillRect(0, h / 4, w, h / 2);
      shield(g, w * 0.4, h / 2 + 4, 32, () => { g.fillStyle = '#b3202c'; g.fillRect(-0.5, -0.5, 0.5, 1.1); g.fillStyle = '#f2f0ea'; g.fillRect(0, -0.5, 0.5, 1.1); });
    },
  },
  // White and blue lozenges about the regiment's own colour, crowned and wreathed.
  bavarian: {
    fringe: '#dfe4ea', edge: '#2d5f97',
    colour: (g, w, h, field) => {
      lozenges(g, w, h, 8, 11);
      g.fillStyle = '#f4f3ee'; g.beginPath(); g.ellipse(w / 2, h / 2, 26, 25, 0, 0, Math.PI * 2); g.fill();
      laurel(g, w / 2, h / 2, 22, '#5f7f45');
      shield(g, w / 2, h / 2 + 3, 25, () => { g.fillStyle = field; g.fillRect(-0.5, -0.5, 1, 1.1); });
    },
    banner: (g, w, h) => lozenges(g, w, h, 10.7, 14),
  },
  // White silk framed in the regiment's own colour, with the King's arms on his mantle: the pattern given out in 1802.
  saxon: {
    fringe: null, edge: '#d9b44a',
    colour: (g, w, h, field) => {
      g.fillStyle = '#f4f1e7'; g.fillRect(0, 0, w, h);
      g.strokeStyle = field; g.lineWidth = 7; g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#f4f1e7';
      const dot = (x: number, y: number) => { g.beginPath(); g.ellipse(x, y, 2.6, 1.5, 0, 0, Math.PI * 2); g.fill(); };
      for (let i = 0; i < 15; i++) for (const y of [6, h - 6]) dot(8 + i * 8, y);
      for (let i = 0; i < 9; i++) for (const x of [6, w - 6]) dot(x, 12 + i * 8);
      mantle(g, w / 2, h / 2 + 5.5, 58);
      shield(g, w / 2, h / 2 + 6, 35, () => rueCrown(g, -0.42, -0.46, 0.84, 0.97), false);
    },
    // The bars and the green crown alone, as on the King's own arms.
    banner: (g, w, h) => rueCrown(g, 0, 0, w, h),
  },
  // Every province its own colours, after those that survive; the regiment's number says which.
  swedish: {
    fringe: null, edge: '#e0b43c',
    colour: (g, w, h, _field, number, type) => {
      if (type === 'line_infantry') return PROVINCES[(number - 1) % PROVINCES.length](g, w, h);
      const framed = (inset: number, width: number, color: string) => { g.strokeStyle = color; g.lineWidth = width; g.strokeRect(inset, inset, w - inset * 2, h - inset * 2); };
      if (type === 'grenadiers') {
        // The Life Grenadiers: Östergötland's golden griffin among blue roses, on red damask fringed in gold and red.
        cloth(g, w, h, '#a32833');
        palms(g, w / 2, h / 2 + 5, 54, () => { charge(g, 0.02, 0.09, 0.66, SW.gold, GRIFFIN); roses(g, '#5f8ac4', [[-0.24, 0.24], [0.27, -0.12], [-0.2, -0.2], [0.24, 0.3]]); });
        framed(2.5, 5, SW.gold); g.setLineDash([3, 3]); framed(2.5, 5, '#a32833'); g.setLineDash([]);
      } else if (type === 'chasseurs') {
        // Yellow damask with the arms of the province: Småland's lion, or the crowned griffin's head of Skåne.
        cloth(g, w, h, SW.yellow);
        if (number % 2) { charge(g, w * 0.4, h / 2 + 2, 56, SW.red, LION); charge(g, w * 0.4, h / 2 + 2, 56, '#5a4632', CROSSBOW); }
        else charge(g, w * 0.4, h / 2 + 4, 50, SW.red, { lines: [['M.1-.12Q.24.14.2.42', 0.3], ['M.12-.3L.2-.44', 0.06]], fill: 'M-.12-.2a.2.18 0 1 0 .4 0a.2.18 0 1 0-.4 0ZM0-.36L-.36-.12L-.26.04L-.02-.04ZM.02.52L.4.52L.34.2L.06.2Z' });
        framed(2.5, 5, '#d8d3c2');
      } else {
        // The King's own cypher for the hussars.
        cloth(g, w, h, SW.blue); cypher(g, w * 0.4, h / 2 + 4, 50, 'GG', SW.gold); framed(2.5, 5, SW.gold);
      }
    },
    banner: (g, w, h) => { cloth(g, w, h, '#2f5c9c'); g.fillStyle = '#ecc04a'; g.fillRect(w * 0.32, 0, 17, h); g.fillRect(0, h / 2 - 8.5, w, 17); },
  },
  // The King's arms on the colour of the regiment's division, as given out in 1806: white, red and yellow in turn. Grenadiers bear the King's own colour, eight wedges of red and blue changing places at the border, under a golden cross; and the cavalry's standards went by squadron.
  portuguese: {
    fringe: null, edge: '#d9b44a',
    colour: (g, w, h, _field, number, type) => {
      const kings = type === 'grenadiers', white = '#f1ede1', red = '#b3242c', yellow = '#e3bd4a', blue = '#2c4c94';
      const ground = type === 'line_infantry' ? [yellow, white, red][number % 3] : [white, red, yellow, blue][(number - 1) % 4];
      cloth(g, w, h, ground);
      if (kings) {
        const wedges = (first: string, second: string) => [[0, 0], [w / 2, 0], [w, 0], [w, h / 2], [w, h], [w / 2, h], [0, h], [0, h / 2]].forEach(([x, y], i, all) => {
          const [nx, ny] = all[(i + 1) % 8];
          g.fillStyle = i % 2 ? second : first; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(x, y); g.lineTo(nx, ny); g.closePath(); g.fill();
        });
        wedges('#263a78', red);
        g.save(); g.beginPath(); g.rect(13, 12, w - 26, h - 24); g.clip(); wedges(red, '#263a78'); g.restore();
        g.strokeStyle = '#e3b53c'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke();
        g.fillStyle = '#f4f1e8'; g.beginPath(); g.ellipse(w / 2, h / 2, 27, 26, 0, 0, Math.PI * 2); g.fill();
        for (const x of [0, w - 21]) for (const y of [0, h - 18]) g.fillRect(x, y, 21, 18);
      }
      const ink = kings ? '#263a78' : ground === red || ground === blue ? '#e6bd55' : '#8c2a30';
      for (const [x, y] of kings ? [[10.5, 9.5], [w - 10.5, 9.5], [10.5, h - 8.5], [w - 10.5, h - 8.5]] : [[16, 15], [w - 16, 15], [16, h - 14], [w - 16, h - 14]]) cypher(g, x, y, kings ? 13 : 18, 'JPR', ink);
      shield(g, w / 2, h / 2 + (kings ? 5 : 2), kings ? 30 : 38, quinas(g));
      if (!kings) {
        // A blue scroll for the regiment's name.
        g.strokeStyle = ground === blue ? '#1d2c57' : '#2f56a0'; g.lineWidth = 7; g.stroke(new Path2D(`M${w / 2 - 34} ${h - 21}Q${w / 2} ${h - 5} ${w / 2 + 34} ${h - 21}`));
        g.strokeStyle = '#e6bd55'; g.lineWidth = 1.6; g.setLineDash([2.4, 1.6]); g.stroke(new Path2D(`M${w / 2 - 29} ${h - 19}Q${w / 2} ${h - 5.5} ${w / 2 + 29} ${h - 19}`)); g.setLineDash([]);
      }
    },
    // The King's white flag with his arms, as flown before 1816.
    banner: (g, w, h) => { cloth(g, w, h, '#f4f1e8'); shield(g, w / 2, h / 2 + 6, 44, quinas(g)); },
  },
  // The pattern of Christian VII: the regiment's facing colour with flames in that of its piping, a small Danish flag in the corner, the King's cypher in the rest, and the arms of its province. The Foot Guard bears the Danish flag itself.
  danish: {
    fringe: null, edge: '#f3f0e8',
    colour: (g, w, h, _field, number, type) => {
      const wreathed = (x: number, y: number) => { g.strokeStyle = '#4b8a4e'; g.lineWidth = 2.6; g.beginPath(); g.arc(x, y + 1, 9, -Math.PI * 0.32, Math.PI * 1.32); g.stroke(); cypher(g, x, y, 15, 'C7', '#e0b43c'); };
      if (type === 'grenadiers') { dannebrog(g, w, h, 17); for (const x of [25, w - 25]) for (const y of [18, h - 17]) wreathed(x, y); return; }
      // Light dragoons and hussars had the same pattern: light blue, green and carmine.
      const [ground, flame, arms] = type === 'line_infantry' ? DANES[(number - 1) % DANES.length] : type === 'hussars' ? ['#a32038', '#f3f0e8', 'royal'] as const : number % 2 ? ['#8fbadb', '#efdf9c', 'funen'] as const : ['#2c6b43', '#e0b43c', 'jutish'] as const;
      cloth(g, w, h, ground); rays(g, w, h, flame, type === 'line_infantry' ? 0.4 : 0.34, 17);
      g.save(); g.beginPath(); g.rect(0, 0, 30, 25); g.clip(); dannebrog(g, 30, 25, 6); g.restore();
      for (const [x, y] of [[w - 18, 17], [18, h - 16], [w - 18, h - 16]]) wreathed(x, y);
      shield(g, w / 2, h / 2 + 6, 37, () => DK_ARMS[arms](g));
    },
    banner: (g, w, h) => dannebrog(g, w, h, 15, 0.4),
  },
  // Murat's flag of 1811: azure bordered with white and amaranth squares, and the royal arms held up by mermaids. The 6th kept an amaranth ground from the year before.
  neapolitan: {
    fringe: null, edge: '#d9b44a',
    colour: (g, w, h, _field, number, type) => {
      cloth(g, w, h, number === 6 && type === 'line_infantry' ? '#a0244f' : '#5f97cb'); chequer(g, w, h);
      mermaid(g, w / 2 - 24, h / 2 + 7, 40, -1); mermaid(g, w / 2 + 24, h / 2 + 7, 40, 1);
      g.strokeStyle = '#b3242c'; g.lineWidth = 2.2; g.beginPath(); g.ellipse(w / 2, h / 2 + 8, 19, 22, 0, 0.25, Math.PI - 0.25); g.stroke();
      shield(g, w / 2, h / 2 + 6, 38, muratArms(g));
    },
    banner: (g, w, h) => { cloth(g, w, h, '#5f97cb'); chequer(g, w, h); shield(g, w / 2, h / 2 + 5, 42, muratArms(g)); },
  },
};

/** The square standard of the Saxon heavy horse: white, the King's cypher under his crown, and a fringe in two colours. */
const saxonStandard = (one: string, two: string): FlagStyle['colour'] => (g, w, h) => {
  cloth(g, w, h, '#f4f1e7');
  cypher(g, w / 2, h / 2 + 8, 62, 'FAR', '#c99a2e');
  g.lineWidth = 9;
  for (const [color, at] of [[one, 0], [two, 4]] as const) { g.strokeStyle = color; g.setLineDash([4, 4]); g.lineDashOffset = at; g.strokeRect(4.5, 4.5, w - 9, h - 9); }
  g.setLineDash([]); g.lineDashOffset = 0;
  g.strokeStyle = '#c99a2e'; g.lineWidth = 1.6; g.strokeRect(11, 11, w - 22, h - 22);
};

/** Regiments that bore something other than their army's pattern. */
const OWN: Partial<Record<UnitType, Pick<FlagStyle, 'colour' | 'fringe'> & { square?: boolean }>> = {
  garde_du_corps: { square: true, fringe: null, colour: saxonStandard('#d9b044', '#30568f') },
  zastrow_cuirassiers: { square: true, fringe: null, colour: saxonStandard('#a51d30', '#f4f1e7') },
  // The naval ensign: the Dannebrog, split at the fly.
  gunboats: { fringe: null, colour: (g, w, h) => dannebrog(g, w, h, 13, 0.36) },
  // The colours that Joseph Bonaparte gave his regiments in 1806: a white lozenge lettered in gold, between corners of black and scarlet.
  real_africano: {
    fringe: null,
    colour: (g, w, h) => {
      cloth(g, w, h, '#26241f');
      g.fillStyle = '#c0272d'; g.fillRect(w / 2, 0, w / 2, h / 2); g.fillRect(0, h / 2, w / 2, h / 2);
      g.fillStyle = '#f4f1e8'; g.beginPath(); g.moveTo(w / 2, 1); g.lineTo(w - 1, h / 2); g.lineTo(w / 2, h - 1); g.lineTo(1, h / 2); g.closePath(); g.fill();
      g.fillStyle = '#b98a2a'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 13px Georgia, serif'; g.fillText('REAL', w / 2, h / 2 - 7, 60); g.fillText('AFRICANO', w / 2, h / 2 + 9, 78);
    },
  },
};

/** Whether a regiment's horse rode under a square standard rather than a swallow-tailed guidon. */
export const isSquare = (type: UnitType) => !!OWN[type]?.square;

/** Regimental colours drawn on a canvas in their army's pattern, using the regiment's own `standardColor` from the game state, or its number and type where the army gave each regiment its own. */
export const makeFlagTexture = (nation: Nation, field: string, number: number, guidon = false, type: UnitType = 'line_infantry') => {
  const square = isSquare(type), w = square ? 96 : 128, h = square ? 92 : 88;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  const { colour, fringe } = OWN[type] ?? STYLES[nation];
  g.fillStyle = field;
  g.fillRect(0, 0, w, h);
  colour(g, w, h, field, number, type);
  if (fringe) {
    g.strokeStyle = fringe;
    g.lineWidth = 5;
    g.strokeRect(2.5, 2.5, w - 5, h - 5);
  }
  if (guidon && !square) {
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.moveTo(w + 1, 10); g.lineTo(w * 0.68, h / 2); g.lineTo(w + 1, h - 10); g.closePath(); g.fill();
    g.globalCompositeOperation = 'source-over';
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
};

const FLAG_SHADER_HEAD = /* glsl */ `
  uniform float uTime;
  uniform float uFlagW;
  vec3 flagDisp(vec3 p) {
    float fx = clamp(p.x / uFlagW, 0.0, 1.0);
    float ph = modelMatrix[3][0] * 2.3 + modelMatrix[3][2] * 1.7;
    float w = sin(p.x * 15.0 - uTime * 6.5 + ph) * 0.6 + sin(p.x * 27.0 - uTime * 10.0 + p.y * 12.0 + ph) * 0.25;
    return vec3(0.0, -fx * fx * uFlagW * 0.09, w * 0.11 * uFlagW * fx);
  }
`;

export const makeFlagMesh = (tex: THREE.Texture, width: number, height: number, guidon = false) => {
  const geo = new THREE.PlaneGeometry(width, height, 14, 6);
  geo.translate(width / 2, -height / 2, 0);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    side: THREE.DoubleSide,
    roughness: 0.85,
    alphaTest: guidon ? 0.5 : 0,
    transparent: false,
  });
  const flagW = { value: width };
  mat.onBeforeCompile = shader => {
    shader.uniforms.uTime = flagUniforms.uTime;
    shader.uniforms.uFlagW = flagW;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${FLAG_SHADER_HEAD}`)
      .replace('#include <beginnormal_vertex>', /* glsl */ `
        vec3 fp0 = position + flagDisp(position);
        vec3 fpx = position + vec3(0.01, 0.0, 0.0); fpx += flagDisp(fpx);
        vec3 fpy = position + vec3(0.0, 0.01, 0.0); fpy += flagDisp(fpy);
        vec3 objectNormal = normalize(cross(fpx - fp0, fpy - fp0));
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif
      `)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += flagDisp(position);');
  };
  mat.customProgramCacheKey = () => (guidon ? 'flag-guidon' : 'flag');
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
};

export const disposeFlagMesh = (m: THREE.Mesh) => {
  m.geometry.dispose();
  const mat = m.material as THREE.MeshStandardMaterial;
  mat.map?.dispose();
  mat.dispose();
};

/** Plain ownership banners for command centres, depots and the capture point (null = unclaimed). */
export const makeBannerTexture = (nation: Nation | null) => {
  const w = 128, h = 84;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  if (nation) {
    const { banner, edge } = STYLES[nation];
    banner(g, w, h);
    g.strokeStyle = edge; g.lineWidth = 5; g.strokeRect(2.5, 2.5, w - 5, h - 5);
  } else {
    g.fillStyle = '#e9e5d9'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#9b968a'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};
