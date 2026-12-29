import * as THREE from 'three';
import { GeoBuilder, Lod, Ring, Skin, V3 } from '../core/GeoBuilder';
import { Nation } from '../../game/types';
import {
  austrianCap, barretina, bearskin, belgicShako, bicorne, brimmedHat, chinscales, corsicanHat, crestedHelmet, czapka, fieldCap, frenchShako, guardShako, headKerchief, kiwer, mitre, oilskinShako, plainShako, raupenhelm, roundHat, skiCap,
  spanishCap, stovepipe, swedishCap, swedishCrest, swedishHat, tarleton, woolCap,
} from './headgear';
import { BAVARIAN_BLUE, BLACK, BRASS, GOLD, IRON, LEATHER, SKIN, STEEL, WALNUT, WHITE } from './palette';
import { FOOT_KIT, FootKind, FootKitStyle, FootUniform, Headgear, footPart, footUniform } from './uniforms';

export type { FootKind } from './uniforms';

/*
 * Napoleonic foot soldiers, built joint by joint so the animation can bend them. Every
 * part is authored about its own joint: a body from the hips up, a head on its neck, arm
 * and leg segments hanging from shoulder, elbow, hip and knee, and weapons lying along +Z
 * from the hand. Figures face +Z with their feet on y = 0; a man is about half a unit
 * tall, so his left is +X and his right -X. Colours come from ./uniforms.
 */

/** Joint positions of a standing man. */
export const MAN = {
  hip: 0.209,
  legX: 0.0245,
  thigh: 0.097,
  shin: 0.112,
  shoulder: new THREE.Vector3(0.0585, 0.3405, 0),
  upper: 0.076,
  fore: 0.084,
  neck: new THREE.Vector3(0, 0.369, 0.001),
} as const;

/** Distances along a musket (from the hand at the wrist of the stock). */
export const MUSKET = { butt: -0.105, muzzle: 0.325, pan: 0.03, tip: 0.43 } as const;

// ---------------------------------------------------------------------------
// The human figure

/** Cross-sections of a coated torso; `dy` lifts it onto a horse. */
export const torsoRings = (coat: string, trousers: string, dy = 0): Ring[] => [
  { c: [0, 0.2 + dy, -0.003], a: 0.034, b: 0.024, color: trousers },
  { c: [0, 0.21 + dy, -0.002], a: 0.047, b: 0.0325 },
  { c: [0, 0.225 + dy, -0.0015], a: 0.0495, b: 0.0355, n: 2.2 },
  { c: [0, 0.2385 + dy, 0], a: 0.0475, b: 0.0365, n: 2.2, color: coat, fine: true },
  { c: [0, 0.255 + dy, 0], a: 0.0455, b: 0.036, n: 2.2 },
  { c: [0, 0.279 + dy, 0.002], a: 0.0495, b: 0.0385, n: 2.3 },
  { c: [0, 0.305 + dy, 0.0035], a: 0.0545, b: 0.0415, n: 2.35 },
  { c: [0, 0.328 + dy, 0.003], a: 0.0565, b: 0.0405, n: 2.4 },
  { c: [0, 0.345 + dy, 0.001], a: 0.052, b: 0.035, n: 2.3 },
  { c: [0, 0.356 + dy, 0], a: 0.038, b: 0.028, n: 2.1, fine: true },
  { c: [0, 0.364 + dy, 0], a: 0.024, b: 0.0225 },
  { c: [0, 0.369 + dy, 0], a: 0.0205, b: 0.0205, fine: true },
];
export const TORSO_SEG = 14;

export const drawTorso = (b: GeoBuilder, rings: Ring[]): Skin => {
  b.surf('wool').loft(rings, TORSO_SEG, '#ffffff', { caps: 'start' });
  return b.skin(rings, TORSO_SEG);
};

/** A stand-up collar, open at the throat to show the black stock. */
const collar = (b: GeoBuilder, color: string, dy = 0, piping?: string) => {
  b.surf('wool').sheet((u, v) => {
    const t = (0.06 + u * 0.88) * Math.PI * 2, r = 0.0238 - v * 0.0012;
    return [Math.sin(t) * r, 0.3585 + dy + v * 0.0225, Math.cos(t) * r * 0.98 + 0.0005];
  }, 14, 1, color, '#3a332c');
  if (piping) collarPiping(b, piping, dy);
};

/** An edging round the top of the collar. */
export const collarPiping = (b: GeoBuilder, color: string, dy = 0) => {
  if (b.lod > 1) return;
  b.surf('wool').sheet((u, v) => {
    const t = (0.055 + u * 0.89) * Math.PI * 2, r = 0.0233;
    return [Math.sin(t) * r, 0.3776 + dy + v * 0.0042, Math.cos(t) * r * 0.98 + 0.0005];
  }, 14, 1, color);
};

export const buttons = (b: GeoBuilder, skin: Skin, u: number, y0: number, y1: number, n: number, color = BRASS) => {
  if (b.lod > 0) return;
  b.surf('brass');
  for (let i = 0; i < n; i++) {
    const s = skin(u, y0 + ((y1 - y0) * i) / Math.max(1, n - 1));
    b.ball(0.0026, color, { p: [s.p.x + s.n.x * 0.0028, s.p.y, s.p.z + s.n.z * 0.0028] }, 0);
  }
};

/** Short coat tails cut away at the hips, with their coloured turnbacks. */
const coatTails = (b: GeoBuilder, coat: string, turnbacks: string, len = 0.082, dy = 0) => {
  b.surf('wool');
  for (const s of [-1, 1]) {
    const at = (u: number, v: number, out: number): V3 => {
      // u from the side seam round to the centre of the back; v down the tail.
      const t = (0.27 + u * (0.225 - v * 0.004) + v * 0.055 * (1 - u)) * Math.PI * 2;
      return [s * Math.sin(t) * (0.0505 + v * 0.004 + out), 0.247 + dy - v * len, Math.cos(t) * (0.0385 + v * 0.011 + out)];
    };
    b.sheet((u, v) => at(u, v, 0.001), 5, 4, coat);
    b.sheet((u, v) => at(1 - u * (0.16 + v * 0.26), 0.08 + v * 0.9, 0.0025), 2, 3, turnbacks);
  }
};

/** The skirt of a short jacket: cut away from the last button, its front corners turned back to show the lining. The Danes' ran straight round behind; elsewhere it gave way to tails at the hips. */
const jacketSkirt = (b: GeoBuilder, coat: string, corners: string, tailless: boolean) => {
  const len = tailless ? 0.0175 : 0.031, cut = tailless ? 0.045 : 0.075, turned = tailless ? 0.066 : 0.12, end = tailless ? 0.5 : 0.29;
  b.surf('wool');
  for (const s of [-1, 1]) {
    const at = (t: number, v: number, out: number): V3 => {
      const a = t * Math.PI * 2;
      return [s * Math.sin(a) * (0.0502 + v * 0.0042 + out), 0.2345 - v * len, Math.cos(a) * (0.0384 + v * 0.0062 + out)];
    };
    const edge = (v: number) => 0.004 + cut * v;
    b.sheet((u, v) => { const q = s > 0 ? u : 1 - u; return at(edge(v) + (end - edge(v)) * q, v, 0); }, tailless ? 9 : 6, 2, coat);
    b.sheet((u, v) => { const q = s > 0 ? u : 1 - u; return at(edge(v) + (0.004 + turned * v) * q, v, 0.0015); }, 3, 3, corners);
  }
};

/** The skirts of a long coat, falling in folds to the knee and parting in front. */
const coatSkirts = (b: GeoBuilder, coat: string) => {
  b.surf('wool').sheet((u, v) => {
    const t = (0.97 - u * 0.94) * Math.PI * 2, out = v * (0.0165 + Math.sin(u * 46) * 0.0022);
    return [Math.sin(t) * (0.0505 + out), 0.25 - v * 0.113, Math.cos(t) * (0.039 + out * 1.25)];
  }, b.lod === 0 ? 24 : 14, 4, coat, '#5a564e');
};

/** The closed front of a double-breasted coat, its overlapping edge and two rows of buttons spreading to the chest; or of a single-breasted one, buttoned down the middle. */
export const closedCoat = (b: GeoBuilder, skin: Skin, coat: string, button: string, dy = 0, single = false) => {
  if (single) {
    if (b.lod < 2) b.surf('wool').strap(skin, [[0.014, 0.246 + dy], [0.014, 0.3 + dy], [0.014, 0.35 + dy]], 0.0034, 0.0022, coat, 6);
    return buttons(b, skin, 0, 0.253 + dy, 0.345 + dy, 8, button);
  }
  if (b.lod < 2) b.surf('wool').strap(skin, [[0.058, 0.246 + dy], [0.082, 0.3 + dy], [0.094, 0.348 + dy]], 0.004, 0.0026, coat, 7);
  if (b.lod > 0) return;
  b.surf('brass');
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
    const c = skin(side * (0.04 + i * 0.0045), 0.254 + i * 0.0145 + dy);
    b.ball(0.003, button, { p: [c.p.x + c.n.x * 0.003, c.p.y, c.p.z + c.n.z * 0.003] }, 0);
  }
};

/** Cloth straps from the collar out over the points of the shoulders. */
export const shoulderStraps = (b: GeoBuilder, color: string, dy = 0, edge?: string, surf: 'wool' | 'brass' | 'steel' = 'wool') => {
  const line: [number, number][] = [[0.023, 0.3656], [0.036, 0.3588], [0.05, 0.3562], [0.064, 0.3562], [0.0745, 0.3512]];
  const lay = (wide: number, lift: number, c: string) => {
    for (const s of [-1, 1]) b.surf(surf).sheet((u, v) => {
      const k = Math.min(3.999, v * 4), i = Math.floor(k), f = k - i;
      return [s * (line[i][0] + (line[i + 1][0] - line[i][0]) * f), line[i][1] + (line[i + 1][1] - line[i][1]) * f + dy + lift, (u - 0.5) * (0.0135 + v * 0.004) * s * wide];
    }, 1, 4, c);
  };
  lay(1, 0, color);
  if (edge && b.lod < 2) lay(1.5, -0.0009, edge);
};

/** The greatcoat rolled lengthwise, worn over the left shoulder and tied at the right hip. */
const coatRoll = (b: GeoBuilder, skin: Skin, color: string) => {
  const path: [number, number][] = [[-0.15, 0.222], [-0.055, 0.267], [0.045, 0.312], [0.145, 0.346], [0.25, 0.356], [0.35, 0.346], [0.455, 0.312], [0.55, 0.267], [0.64, 0.222]];
  const n = b.lod === 0 ? 18 : b.lod === 1 ? 10 : 7;
  const at = (t: number, out: number): V3 => {
    const k = Math.min(path.length - 1.0001, t * (path.length - 1)), i = Math.floor(k), f = k - i;
    const c = skin(path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f);
    return [c.p.x + c.n.x * out, c.p.y + c.n.y * out, c.p.z + c.n.z * out];
  };
  const ring = (t: number, r: number): Ring => ({ c: at(t, 0.0088), a: r, b: r });
  b.surf('wool').loft([ring(0, 0.008), ...Array.from({ length: n - 1 }, (_, i) => ring((i + 1) / n, 0.0122)), ring(1, 0.008)], 8, color, { ref: [0.82, -0.57, 0], caps: true });
  if (b.lod > 0) return;
  // Straps that keep it rolled.
  b.surf('leather');
  for (const t of [0.13, 0.3, 0.72, 0.88]) {
    const a = at(t - 0.006, 0.0088), c = at(t + 0.006, 0.0088);
    b.loft([{ c: a, a: 0.0129, b: 0.0129 }, { c, a: 0.0129, b: 0.0129 }], 8, BLACK, { ref: [0.82, -0.57, 0], caps: true });
  }
};

/** The two lapels of a coat worn open: they meet on the breast and part over the waistcoat. */
const openLapels = (b: GeoBuilder, skin: Skin, color: string, waistcoat: string) => {
  b.surf('wool').patch(skin, -0.075, 0.075, 0.243, 0.332, 0.0011, 6, 4, waistcoat);
  const inner = (v: number) => 0.066 * Math.max(0, 1 - v / 0.7), outer = (v: number) => 0.106 + 0.009 * v;
  for (const s of [-1, 1]) {
    b.surf('wool').patch(skin, 0, s, 0.25, 0.348, 0.0026, 4, 7, color, (u, v) => [inner(v) + (outer(v) - inner(v)) * u, v], s < 0);
    buttons(b, skin, s * 0.086, 0.26, 0.336, 6);
  }
  buttons(b, skin, 0, 0.249, 0.296, 4);
};

const lapels = (b: GeoBuilder, skin: Skin, color: string, piping: string, lace?: string, metal?: string, livery?: [string, string]) => {
  // A plastron wide at the chest, narrowing to the waist.
  const shape = (u: number, v: number): [number, number] => [0.5 + (u - 0.5) * (0.62 + 0.38 * v), v];
  b.surf('wool').patch(skin, -0.115, 0.115, 0.25, 0.348, 0.0022, 8, 7, color, shape);
  if (b.lod === 0) {
    b.strap(skin, [[0, 0.25], [0, 0.348]], 0.0022, 0.0034, piping, 6);
    for (const s of [-1, 1]) {
      b.strap(skin, [[s * 0.072, 0.25], [s * 0.117, 0.347]], 0.0026, 0.003, piping, 6);
      buttons(b, skin, s * 0.066, 0.262, 0.336, 6, metal);
    }
  }
  if (livery && b.lod < 2) {
    // Chequered lace along both edges of the front.
    const n = b.lod === 0 ? 10 : 5;
    b.surf('linen');
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const at = (k: number): [number, number] => [s * (0.07 + (k / n) * 0.045), 0.251 + (k / n) * 0.096];
      b.strap(skin, [at(i), at(i + 1)], 0.0072, 0.0036, livery[i % 2], 1);
    }
  }
  if (lace && b.lod < 2) {
    // A loop of lace to every button, from the lapel's edge towards the opening.
    const n = b.lod === 0 ? 7 : 5;
    b.surf('linen');
    for (let i = 0; i < n; i++) {
      const v = 0.07 + (i / (n - 1)) * 0.86, edge = 0.115 * (0.62 + 0.38 * v) - 0.006, y = 0.25 + v * 0.098;
      for (const s of [-1, 1]) b.strap(skin, [[s * 0.009, y], [s * edge, y]], b.lod === 0 ? 0.0046 : 0.0066, 0.0034, lace, 4);
    }
  }
};

/** Square-ended loops of regimental lace either side of the buttons. */
const chestLace = (b: GeoBuilder, skin: Skin, color: string, y0 = 0.252, y1 = 0.344, half = 0.075) => {
  const n = b.lod === 0 ? 8 : b.lod === 1 ? 5 : 0;
  b.surf('linen');
  for (let i = 0; i < n; i++) {
    const y = y0 + ((y1 - y0) * i) / (n - 1);
    b.strap(skin, [[-half, y], [half, y]], b.lod === 0 ? 0.0042 : 0.0065, 0.0016, color, 6);
  }
  buttons(b, skin, 0, y0, y1, 8);
};

/** Broad bars of lace straight across the breast, a button in the middle of each. */
const laceBars = (b: GeoBuilder, skin: Skin, color: string) => {
  b.surf('linen');
  for (const y of [0.2625, 0.2885, 0.3145, 0.3405]) b.strap(skin, [[-0.098, y], [0.098, y]], 0.0088, 0.0018, color, 6);
  buttons(b, skin, 0, 0.2625, 0.3405, 4, color);
};

/** A belt from the front of one hip over the opposite shoulder and down the back, edged in another colour by a few regiments. */
export const crossbelt = (b: GeoBuilder, skin: Skin, side: 1 | -1, color: string, width = 0.0125, dy = 0, lift = 0.0032, edge?: string) => {
  // side +1: worn over the left shoulder, hanging at the right hip.
  const s = side;
  const lay = (w: number, l: number, c: string) => b.surf('leather').strap(skin, [
    [-s * 0.13, 0.226 + dy], [-s * 0.045, 0.27 + dy], [s * 0.055, 0.315 + dy], [s * 0.155, 0.35 + dy], [s * 0.25, 0.3575 + dy],
    [s * 0.345, 0.35 + dy], [s * 0.45, 0.315 + dy], [s * 0.545, 0.27 + dy], [s * 0.62, 0.226 + dy],
  ], w, l, c, 22);
  lay(width, lift, color);
  if (edge && b.lod < 2) lay(width + 0.0046, lift - 0.0009, edge);
};

const beltPlate = (b: GeoBuilder, skin: Skin, y: number, metal = BRASS) => {
  const s = skin(0, y);
  b.surf('brass').box(0.013, 0.016, 0.003, metal, { p: [0, y, s.p.z + 0.0055], r: [-0.05, 0, 0] });
};

const ringAt = (y: number): [number, number][] => [[0, y], [0.25, y], [0.5, y], [0.75, y], [1, y]];

/** A broad belt round the waist: cloth with stripes woven into it, or leather fastened by a brass plate. */
const girdle = (b: GeoBuilder, skin: Skin, { cloth, stripes }: { cloth: string; stripes?: string }) => {
  b.surf(stripes ? 'wool' : 'leather').strap(skin, ringAt(0.2395), 0.0182, 0.0036, cloth, 20);
  if (b.lod > 1) return;
  if (stripes) for (const y of [0.2335, 0.2395, 0.2455]) b.surf('linen').strap(skin, ringAt(y), 0.0027, 0.0046, stripes, 20);
  else b.surf('brass').box(0.0165, 0.0145, 0.003, BRASS, { p: [0, 0.2395, skin(0, 0.2395).p.z + 0.0052] });
};

/** The gilt or silver crescent an officer on duty wore at his throat. */
const gorget = (b: GeoBuilder, skin: Skin, color: string) =>
  b.surf('brass').patch(skin, -0.062, 0.062, 0.334, 0.352, 0.005, 5, 2, color, (x, y) => [x, y * (1 - Math.pow(Math.abs(x - 0.5) * 2, 2) * 0.1) + (1 - y) * Math.pow(Math.abs(x - 0.5) * 2, 2) * 0.7]);

/** Hairy or painted knapsack with straps, a rolled greatcoat or blanket, and a mess tin. */
const knapsack = (b: GeoBuilder, skin: Skin, pack: NonNullable<FootUniform['pack']>, { surf, strap: usual, carries }: FootKitStyle['pack']) => {
  const z = -0.0605, strap = pack.strap ?? usual;
  const rounded = (w: number, h: number, d: number, c: V3, color: string) =>
    b.loft([
      { c: [c[0], c[1] - h / 2, c[2]], a: w * 0.44, b: d * 0.4, n: 5 },
      { c: [c[0], c[1] - h * 0.42, c[2]], a: w / 2, b: d / 2, n: 5, fine: true },
      { c: [c[0], c[1] + h * 0.42, c[2]], a: w / 2, b: d / 2, n: 5, fine: true },
      { c: [c[0], c[1] + h / 2, c[2]], a: w * 0.44, b: d * 0.4, n: 5 },
    ], 12, color, { caps: true });
  b.surf(surf);
  rounded(0.094, 0.082, 0.04, [0, 0.3, z], pack.body);
  if (pack.roll) b.surf('wool', 'x').loft([
    { c: [-0.054, 0.3525, z + 0.002], a: 0.012, b: 0.012 }, { c: [-0.05, 0.3525, z + 0.002], a: 0.0165, b: 0.0165 },
    { c: [0.05, 0.3525, z + 0.002], a: 0.0165, b: 0.0165 }, { c: [0.054, 0.3525, z + 0.002], a: 0.012, b: 0.012 },
  ], 10, pack.roll, { ref: [0, 0, 1], caps: true });
  if (b.lod > 1) return;
  b.surf('leather');
  for (const x of [-0.028, 0.028]) {
    b.box(0.0055, 0.086, 0.0435, strap, { p: [x, 0.3, z] });
    if (pack.roll) b.add(new THREE.TorusGeometry(0.0172, 0.0016, 4, 10), strap, { p: [x, 0.3525, z + 0.002], r: [0, Math.PI / 2, 0] });
    // Straps over the shoulders and back under the arms.
    const u = x > 0 ? 1 : -1;
    b.strap(skin, [[u * 0.4, 0.335], [u * 0.3, 0.352], [u * 0.2, 0.349], [u * 0.17, 0.33], [u * 0.2, 0.3], [u * 0.31, 0.283], [u * 0.4, 0.28]], 0.0075, 0.0028, strap, 12);
  }
  if (carries === 'tin') {
    // The D-shaped mess tin in its black cover, and the regiment's number on the pack.
    b.surf('iron').box(0.046, 0.03, 0.017, '#7d8086', { p: [0, 0.3, z - 0.0285] });
    b.surf('linen').ball(0.0075, WHITE, { p: [0, 0.327, z - 0.021], s: [1, 1, 0.12] }, 1);
  } else if (carries === 'pot') {
    // The iron cooking pot, buckled to the pack.
    b.surf('iron').cyl(0.0205, 0.0185, 0.018, b.seg(12), '#6c6f75', { p: [0, 0.302, z - 0.0285], r: [Math.PI / 2, 0, 0] });
  } else if (carries === 'flask') {
    // The tin flask strapped on behind, and the strap joining the braces across the chest.
    b.surf('steel').loft([
      { c: [0, 0.278, z - 0.0275], a: 0.014, b: 0.008, n: 2.6 }, { c: [0, 0.31, z - 0.0275], a: 0.0155, b: 0.009, n: 2.6 }, { c: [0, 0.317, z - 0.0275], a: 0.0085, b: 0.006 }, { c: [0, 0.326, z - 0.0275], a: 0.0085, b: 0.006 },
    ], 10, '#b9bdc2', { caps: true });
    b.surf('leather').strap(skin, [[-0.165, 0.321], [-0.08, 0.3185], [0, 0.318], [0.08, 0.3185], [0.165, 0.321]], 0.0072, 0.0056, strap, 10);
  }
};

const accoutrements = (b: GeoBuilder, kind: FootKind, u: FootUniform, canteen?: string) => {
  // Cartridge box behind the right hip.
  b.surf('leather').box(0.036, 0.03, 0.021, BLACK, { p: [-0.036, 0.209, -0.044], r: [0.05, 0.55, 0] });
  if (b.lod < 2) {
    b.box(0.038, 0.019, 0.0225, BLACK, { p: [-0.0364, 0.218, -0.0446], r: [0.05, 0.55, 0] });
    b.surf('brass').ball(0.0055, BRASS, { p: [-0.0433, 0.214, -0.0548], s: [1, 1, 0.3], r: [0, 0.55, 0] }, 0);
    // Bayonet (and the French infantryman's sabre-briquet) at the left hip.
    b.surf('leather').limb([0.05, 0.222, -0.014], [0.058, 0.115, -0.05], 0.0075, 0.005, BLACK);
    b.surf('brass').box(0.0085, 0.009, 0.0065, BRASS, { p: [0.0585, 0.113, -0.051] });
  }
  if (b.lod > 1) return;
  if (u.swordKnot) {
    // A short sabre with a brass hilt, a white knot looped round it and a coloured tassel.
    b.surf('leather').limb([0.056, 0.222, -0.001], [0.07, 0.108, -0.026], 0.0085, 0.005, BLACK);
    b.surf('brass').limb([0.0545, 0.24, 0.003], [0.056, 0.222, -0.001], 0.0062, 0.0062, BRASS).limb([0.0555, 0.2245, -0.011], [0.0565, 0.2215, 0.009], 0.0042, 0.0042, BRASS);
    if (b.lod === 0) {
      b.limb([0.0555, 0.223, 0.009], [0.0545, 0.24, 0.0105], 0.0026, 0.0026, BRASS).box(0.0075, 0.01, 0.0065, BRASS, { p: [0.0702, 0.107, -0.0263] });
      b.surf('linen').limb([0.0575, 0.234, 0.0085], [0.0605, 0.207, 0.0095], 0.0032, 0.0022, WHITE);
    }
    b.surf('fur').ball(1, u.swordKnot, { p: [0.0615, 0.2005, 0.0098], s: [0.0044, 0.0078, 0.0044] }, 1);
  }
  if (canteen) {
    // White haversack and the wooden canteen.
    b.surf('linen').loft([
      { c: [0.05, 0.176, -0.03], a: 0.011, b: 0.018, n: 3 }, { c: [0.052, 0.19, -0.03], a: 0.013, b: 0.023, n: 3 },
      { c: [0.051, 0.212, -0.028], a: 0.009, b: 0.021, n: 3 }, { c: [0.049, 0.222, -0.027], a: 0.004, b: 0.018, n: 3 },
    ], 10, '#ddd5bf', { caps: true });
    b.surf('paint').cyl(0.0175, 0.0175, 0.013, b.seg(14), canteen, { p: [0.066, 0.205, -0.036], r: [0, 0.1, Math.PI / 2 + 0.12] });
    if (b.lod === 0) b.surf('iron').add(new THREE.TorusGeometry(0.0175, 0.0014, 4, 14), IRON, { p: [0.066, 0.205, -0.036], r: [0, Math.PI / 2 + 0.1, 0.12] });
  } else if (footPart(kind) === 'ranker') {
    b.surf('linen').loft([
      { c: [0.049, 0.18, -0.032], a: 0.01, b: 0.016, n: 3 }, { c: [0.051, 0.196, -0.032], a: 0.012, b: 0.02, n: 3 }, { c: [0.048, 0.219, -0.028], a: 0.004, b: 0.017, n: 3 },
    ], 9, '#cbbd9c', { caps: true });
  }
};

/** A short jacket hanging open over a waistcoat and a shirt unbuttoned at the throat, its collar turned down over the jacket's. */
export const openJacket = (b: GeoBuilder, skin: Skin, coat: string, { waistcoat, shirt, edge = coat }: NonNullable<FootUniform['open']>, dy = 0) => {
  const half = (v: number) => 1 - 0.42 * v * v; // of the opening, waist to throat
  b.surf('wool').patch(skin, -0.088, 0.088, 0.242 + dy, 0.355 + dy, 0.0014, 6, 7, waistcoat, (u, v) => [0.5 + (u - 0.5) * half(v), v]);
  b.surf('linen').patch(skin, -0.06, 0.06, 0.31 + dy, 0.366 + dy, 0.0024, 4, 4, shirt, (u, v) => [0.5 + (u - 0.5) * (0.18 + 0.82 * v), v]);
  b.sheet((u, v) => {
    const t = (0.055 + u * 0.89) * Math.PI * 2, r = 0.0212 + v * 0.0135;
    return [Math.sin(t) * r, 0.3725 + dy - v * 0.0115 + (1 - Math.abs(u - 0.5) * 2) * 0.002, Math.cos(t) * r * 0.94 + 0.0005];
  }, 14, 2, shirt);
  if (b.lod > 1) return;
  for (const s of [-1, 1]) b.surf('wool').strap(skin, [[s * 0.09, 0.242 + dy], [s * 0.083, 0.28 + dy], [s * 0.07, 0.318 + dy], [s * 0.055, 0.352 + dy]], 0.0062, 0.0042, edge, 8);
  buttons(b, skin, 0, 0.252 + dy, 0.305 + dy, 5);
  for (const s of [-1, 1]) buttons(b, skin, s * 0.102, 0.256 + dy, 0.332 + dy, 5, '#c9ccd1'); // filigree down the jacket's edge
};

/** A shepherd's jerkin of sheepskin with the wool outwards, open down the front. */
const sheepskin = (b: GeoBuilder, skin: Skin, color: string) => {
  b.surf('fur').patch(skin, 0.085, 0.915, 0.226, 0.353, 0.0062, 16, 6, color, (u, v) => [u, b.lod === 0 ? v + (1 - v) * 0.05 * Math.sin(u * 40) : v]);
};

/** A leather belt over the sash, with a row of paper cartridges in its loops. */
const cartridgeLoops = (b: GeoBuilder, skin: Skin, color: string) => {
  b.surf('leather').strap(skin, ringAt(0.2515), 0.0128, 0.0052, color, 20);
  if (b.lod > 0) return;
  for (let i = 0; i < 11; i++) {
    const u = (i - 5) * 0.034, p = skin(u, 0.2525), at = (y: number, out: number): V3 => [p.p.x + p.n.x * out, y, p.p.z + p.n.z * out];
    b.surf('leather').rod(at(0.2468, 0.0072), at(0.2558, 0.0072), 0.0024, color, 5).surf('linen').rod(at(0.2558, 0.0072), at(0.2585, 0.0072), 0.0021, '#e8dfc8', 5);
  }
};

/** A bag at the left hip, of leather or homespun, hung from a strap over the right shoulder. */
const sideBag = (b: GeoBuilder, skin: Skin, { body, flap = body, strap }: NonNullable<FootUniform['bag']>) => {
  if (strap) crossbelt(b, skin, -1, strap, 0.0068, 0, 0.0036);
  b.surf('leather').loft([
    { c: [0.052, 0.166, -0.022], a: 0.011, b: 0.022, n: 3 }, { c: [0.0545, 0.184, -0.022], a: 0.0135, b: 0.0265, n: 3 }, { c: [0.052, 0.21, -0.021], a: 0.0095, b: 0.0235, n: 3 }, { c: [0.0495, 0.22, -0.02], a: 0.004, b: 0.02, n: 3 },
  ], 10, body, { caps: true });
  if (b.lod < 2) b.sheet((q, v) => [0.0585 + Math.sin(v * Math.PI) * 0.0085 - v * 0.001, 0.2185 - v * 0.03, -0.044 + q * 0.046], 2, 3, flap, '#5e3d22').surf('brass').ball(0.0028, BRASS, { p: [0.0672, 0.1925, -0.021] }, 0);
};

/** Skis slung across the back where there is no snow to use them on: one long for gliding and one short for kicking off, as the Norwegians wore them, with the spiked staff between. */
const skiPack = (b: GeoBuilder, skin: Skin) => {
  const ski = (from: V3, to: V3, wood: string) => {
    // A flat board, tapering and curling back at the tip.
    const at = (t: number, back = 0): V3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t - back];
    b.surf('wood').loft([
      { c: at(0), a: 0.0052, b: 0.0016, n: 5 }, { c: at(0.03), a: 0.0076, b: 0.0021, n: 5 }, { c: at(0.42), a: 0.0078, b: 0.003, n: 5 }, { c: at(0.82), a: 0.0076, b: 0.0022, n: 5 },
      { c: at(0.88, 0.0012), a: 0.0074, b: 0.002, n: 5, color: '#4f3322' }, { c: at(0.93, 0.0072), a: 0.0068, b: 0.0019, n: 5 }, { c: at(0.97, 0.0182), a: 0.0056, b: 0.0018, n: 5 }, { c: at(0.99, 0.03), a: 0.0032, b: 0.0016, n: 4 },
    ], 8, wood, { caps: true });
  };
  ski([0.043, 0.118, -0.054], [-0.079, 0.69, -0.07], '#c8a56c');
  ski([-0.046, 0.128, -0.06], [0.062, 0.585, -0.076], '#bd9860');
  b.surf('wood').rod([0.006, 0.1, -0.067], [0.014, 0.665, -0.074], 0.0034, '#7d5a38', b.seg(6), 0.0028);
  if (b.lod > 1) return;
  b.surf('iron').rod([0.0055, 0.074, -0.0665], [0.006, 0.102, -0.067], 0.0012, IRON, 4, 0.003);
  b.surf('wood').cyl(0.013, 0.013, 0.0032, b.seg(10), '#8a6844', { p: [0.0066, 0.132, -0.0675], r: [0.02, 0, -0.014] });
  // Bound together where they cross, and slung by a strap over the shoulder.
  b.surf('leather').box(0.032, 0.0092, 0.0235, '#2f2822', { p: [0.0012, 0.322, -0.0635], r: [0.03, 0, 0.05] }).box(0.05, 0.0075, 0.019, '#2f2822', { p: [0.004, 0.232, -0.058], r: [0.03, 0, -0.04] });
  crossbelt(b, skin, -1, '#2f2822', 0.0062, 0, 0.0046);
};

/** Guards' lace: two short bars at each side of the collar's opening. */
export const collarBars = (b: GeoBuilder, color: string, dy = 0) => {
  if (b.lod > 1) return;
  b.surf('linen');
  for (const s of [-1, 1]) for (const y of [0.3648, 0.3722]) b.sheet((u, v) => {
    const t = s * (0.078 + (s > 0 ? u : 1 - u) * 0.1) * Math.PI * 2, r = 0.0246;
    return [Math.sin(t) * r, y + dy + v * 0.0042, Math.cos(t) * r * 0.98 + 0.0005];
  }, 4, 1, color);
};

/** A silk sash, knotted at the left hip: British crimson, or silver shot with the national colours. The Swedes' was a belt of silver lace, fastened with a plate. */
const waistSash = (b: GeoBuilder, skin: Skin, { color, stripe, belt }: { color: string; stripe: string | null; belt?: boolean }) => {
  b.surf('wool').strap(skin, [[0, 0.24], [0.25, 0.24], [0.5, 0.24], [0.75, 0.24], [1, 0.24]], 0.019, 0.0034, color, 20);
  if (belt) { b.surf('steel').box(0.0165, 0.0175, 0.003, '#dfe3e8', { p: [0, 0.24, skin(0, 0.24).p.z + 0.005] }); return; }
  b.limb([0.046, 0.236, 0.022], [0.052, 0.172, 0.026], 0.01, 0.006, color);
  b.limb([0.043, 0.236, 0.026], [0.043, 0.182, 0.032], 0.008, 0.005, color);
  if (stripe && b.lod < 2) for (const y of [0.2358, 0.2442]) b.strap(skin, [[0, y], [0.25, y], [0.5, y], [0.75, y], [1, y]], 0.0034, 0.0044, stripe, 20);
};

const scabbard = (b: GeoBuilder) => {
  b.surf('steel').limb([0.052, 0.228, -0.004], [0.064, 0.05, -0.055], 0.0085, 0.0055, STEEL);
  if (b.lod < 2) b.surf('brass').limb([0.0515, 0.232, -0.003], [0.053, 0.214, -0.008], 0.0095, 0.0068, BRASS);
};

/** The standard bearer's broad cloth belt over the left shoulder, laced along both edges. */
const colourBelt = (b: GeoBuilder, skin: Skin, { cloth, lace }: { cloth: string; lace: string }) => {
  const path = (d: number): [number, number][] => ([
    [-0.13, 0.226], [-0.045, 0.27], [0.055, 0.315], [0.155, 0.35], [0.25, 0.3575], [0.345, 0.35], [0.45, 0.315], [0.545, 0.27], [0.62, 0.226],
  ] as [number, number][]).map(([u, v]) => [u, Math.min(0.3635, Math.max(0.227, v + d))]);
  b.surf('wool').strap(skin, path(0), 0.0225, 0.0046, cloth, 22);
  if (b.lod < 2) for (const d of [-0.0108, 0.0108]) b.surf('linen').strap(skin, path(d), 0.0046, 0.0056, lace, 22);
};

/** The rifleman's powder horn on its green cord. */
const powderHorn = (b: GeoBuilder, skin: Skin) => {
  if (b.lod > 1) return;
  b.surf('leather').loft([
    { c: [-0.056, 0.258, 0.012], a: 0.0045, b: 0.0045 }, { c: [-0.06, 0.245, 0.008], a: 0.0085, b: 0.0085 }, { c: [-0.06, 0.228, -0.006], a: 0.009, b: 0.009 }, { c: [-0.056, 0.216, -0.018], a: 0.003, b: 0.003 },
  ], 7, '#b9a27a', { caps: true });
  b.strap(skin, [[-0.17, 0.25], [-0.02, 0.29], [0.12, 0.34], [0.25, 0.3575]], 0.0035, 0.0045, '#3f6a48', 8);
};

const isDrummer = (kind: FootKind) => footPart(kind) === 'drummer';
const isOfficer = (kind: FootKind) => footPart(kind) === 'officer';

/** Trims a regiment's coat: collar, facings, lace, tails and belts. */
export const buildFootBody = (kind: FootKind, n: Nation, lod: Lod = 0) => {
  const u = footUniform(n, kind), kit = FOOT_KIT[n];
  const b = new GeoBuilder(lod);
  const skin = drawTorso(b, torsoRings(u.coat, u.trousers));
  if (u.longCoat) coatSkirts(b, u.coat);
  else if (!u.tailless) coatTails(b, u.coat, u.turnbacks);
  if (u.corners) jacketSkirt(b, u.coat, u.corners, !!u.tailless);
  if (!u.open || u.collar) collar(b, u.collar ?? u.facing, 0, u.piping);
  if (u.litzen) collarBars(b, u.litzen);
  if (u.open) openJacket(b, skin, u.coat, u.open);
  if (u.fleece) sheepskin(b, skin, u.fleece);
  if (u.lapels && u.waistcoat) openLapels(b, skin, u.lapels, u.waistcoat);
  else if (u.lapels) lapels(b, skin, u.lapels, u.lapelEdge ?? (u.lapels === u.coat ? WHITE : u.facing), u.lapelLace, u.metal, u.livery?.lace);
  if (u.lace) {
    if (u.threeRows) {
      b.surf('steel');
      if (lod === 0) for (const x of [-0.055, 0, 0.055]) for (let i = 0; i < 7; i++) {
        const s = skin(x * (0.7 + i * 0.07), 0.256 + i * 0.0135);
        b.ball(0.0026, STEEL, { p: [s.p.x + s.n.x * 0.002, s.p.y, s.p.z + s.n.z * 0.002] }, 0);
      }
    } else if (isDrummer(kind)) chestLace(b, skin, u.lace, 0.25, 0.346, 0.11);
    else chestLace(b, skin, u.lace);
  } else if (u.bars) laceBars(b, skin, u.bars);
  else if (u.buttons) closedCoat(b, skin, u.coat, u.buttons, 0, u.singleBreasted);
  if (u.livery?.seams && lod < 2) {
    // Lace of both colours down the front, chequer by chequer.
    const n = lod === 0 ? 11 : 6, at = (k: number): [number, number] => [0, 0.247 + (k / n) * 0.103];
    b.surf('linen');
    for (let i = 0; i < n; i++) b.strap(skin, [at(i), at(i + 1)], 0.0105, 0.0026, u.livery.lace[i % 2], 1);
  }
  if (u.waist) waistSash(b, skin, { color: u.waist, stripe: null });
  if (u.cartridgeBelt) cartridgeLoops(b, skin, u.cartridgeBelt);
  if (u.girdle) girdle(b, skin, u.girdle);
  if (u.straps) shoulderStraps(b, u.straps, 0, u.strapEdge);
  switch (footPart(kind)) {
    case 'ranker':
      crossbelt(b, skin, 1, u.belts, undefined, undefined, undefined, u.beltEdge);
      if (!u.oneBelt) {
        crossbelt(b, skin, -1, u.belts, 0.0115, 0, 0.0042, u.beltEdge);
        if (lod < 2) beltPlate(b, skin, 0.291, u.metal);
      }
      accoutrements(b, kind, u, kit.canteen);
      if (u.pack) knapsack(b, skin, u.pack, kit.pack);
      if (u.greatcoat) coatRoll(b, skin, u.greatcoat);
      break;
    case 'skirmisher':
      crossbelt(b, skin, 1, u.belts, 0.011);
      if (lod < 2 && !u.girdle) b.surf('leather').strap(skin, [[0, 0.233], [0.25, 0.233], [0.5, 0.233], [0.75, 0.233], [1, 0.233]], 0.012, 0.003, u.belts, 18);
      accoutrements(b, kind, u, kit.canteen);
      if (kit.rifles) powderHorn(b, skin);
      if (u.greatcoat) coatRoll(b, skin, u.greatcoat);
      // A sportsman's game bag.
      if (u.bag) sideBag(b, skin, u.bag);
      if (u.skis) skiPack(b, skin);
      break;
    case 'irregular':
      if (u.bag) sideBag(b, skin, u.bag);
      if (u.greatcoat) coatRoll(b, skin, u.greatcoat);
      if (kit.rifles && u.girdle) powderHorn(b, skin);
      break;
    case 'gunner':
      crossbelt(b, skin, 1, u.belts);
      if (u.oneBelt === false) crossbelt(b, skin, -1, u.belts, 0.0075, 0, 0.0024);
      accoutrements(b, kind, u);
      break;
    case 'officer':
      if (kit.sash) waistSash(b, skin, kit.sash);
      if (u.gorget || !kit.sash && u.gorget !== null) gorget(b, skin, u.gorget ?? GOLD);
      if (!kit.sash) crossbelt(b, skin, -1, WHITE, 0.01);
      scabbard(b);
      break;
    case 'drummer': {
      crossbelt(b, skin, -1, u.belts);
      // A side drum slung at the left thigh: brass or painted shell, hoops and cords.
      const at = b.mark();
      b.surf(kit.drum.surf).lathe([[0.041, -0.027], [0.041, 0.027]], 18, kit.drum.color, { caps: false });
      const { hoops } = kit.drum;
      if (hoops) for (const y of [0.022, -0.032]) b.surf('paint').loft([
        { c: [0, y, 0], a: 0.0428, b: 0.0428 }, { c: [0, y + 0.001, 0], a: 0.0436, b: 0.0436 }, { c: [0, y + 0.009, 0], a: 0.0436, b: 0.0436 }, { c: [0, y + 0.01, 0], a: 0.0428, b: 0.0428 },
      ], 20, hoops[0], { ringColors: x => hoops[Math.floor(x * 20) % 2] });
      else {
        b.surf('paint').lathe([[0.043, 0.022], [0.0435, 0.024], [0.0435, 0.031], [0.0425, 0.032]], 18, u.facing, { caps: false });
        b.lathe([[0.0425, -0.032], [0.0435, -0.031], [0.0435, -0.024], [0.043, -0.022]], 18, u.facing, { caps: false });
      }
      b.surf('canvas').cyl(0.0418, 0.0418, 0.001, b.seg(18), '#ede3c8', { p: [0, 0.029, 0] });
      b.cyl(0.0418, 0.0418, 0.001, b.seg(18), '#c9bd9c', { p: [0, -0.029, 0] });
      if (lod < 2) for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2, c = ((i + 0.5) / 10) * Math.PI * 2, d = ((i + 1) / 10) * Math.PI * 2;
        const pt = (t: number, y: number): V3 => [Math.sin(t) * 0.0422, y, Math.cos(t) * 0.0422];
        b.surf('linen').limb(pt(a, 0.024), pt(c, -0.024), 0.0018, 0.0018, WHITE).limb(pt(c, -0.024), pt(d, 0.024), 0.0018, 0.0018, WHITE);
      }
      b.place(at, { p: [0.03, 0.218, 0.077], r: [0.34, 0, -0.16] });
      break;
    }
    case 'bearer':
      if (u.sash && kit.sash) waistSash(b, skin, kit.sash);
      else crossbelt(b, skin, -1, u.belts, 0.01);
      if (u.colourBelt) colourBelt(b, skin, u.colourBelt);
      // The leather bucket that takes the butt of the staff, hung before the right thigh and shod with brass.
      b.surf('leather').rod([-0.0149, 0.155, 0.0442], [-0.0143, 0.19, 0.0488], 0.0094, LEATHER, b.seg(10), 0.0108);
      if (lod < 2) {
        for (const x of [-0.011, 0.011]) b.limb([-0.0143 + x * 0.8, 0.186, 0.0482], [-0.0143 + x * 1.3, 0.239, 0.0475], 0.0052, 0.0024, LEATHER);
        b.surf('brass').rod([-0.0143, 0.187, 0.0484], [-0.0142, 0.1915, 0.049], 0.0118, BRASS, b.seg(10)).rod([-0.0149, 0.1535, 0.044], [-0.0148, 0.159, 0.0447], 0.0102, BRASS, b.seg(10));
      }
      scabbard(b);
      break;
  }
  b.stain('#7a6746', (_x, y) => Math.max(0, 0.19 - y) * 1.6);
  b.shade((x, y, z, _nx, ny) => {
    // Soft occlusion: under the arms, between belt and coat skirts, below the collar.
    const armpit = Math.max(0, 1 - Math.hypot((Math.abs(x) - 0.058) / 0.02, (y - 0.3) / 0.045)) * 0.3;
    const low = Math.max(0, 0.215 - y) * 3;
    return (1 - armpit) * (1 - Math.min(0.4, low)) * (0.88 + 0.12 * ny) * (z < -0.03 && y > 0.25 && Math.abs(x) < 0.04 ? 0.92 : 1);
  });
  return b.build();
};

/** A head on its neck, dressed with hair, whiskers and the regiment's headgear. Origin at the base of the neck. */
export const headRings = (stock = '#1f1c1a', skin = SKIN): Ring[] => [
  { c: [0, -0.008, -0.001], a: 0.0165, b: 0.0165, color: stock, surf: 'wool' },
  { c: [0, 0.007, 0.0], a: 0.0165, b: 0.017, color: skin, surf: 'skin' },
  { c: [0, 0.0115, 0.004], a: 0.0175, b: 0.0205, fine: true },
  { c: [0, 0.018, 0.0055], a: 0.0215, b: 0.026 },
  { c: [0, 0.027, 0.0035], a: 0.0258, b: 0.0302, fine: true },
  { c: [0, 0.038, 0.001], a: 0.0282, b: 0.0332 },
  { c: [0, 0.05, 0], a: 0.0292, b: 0.0342 },
  { c: [0, 0.062, -0.001], a: 0.0275, b: 0.0325 },
  { c: [0, 0.0725, -0.002], a: 0.0205, b: 0.0245 },
  { c: [0, 0.079, -0.002], a: 0.008, b: 0.01, fine: true },
];

/** A plain face with hair behind it: the men are seen from afar, so features would only be noise. */
export const drawHead = (b: GeoBuilder, { stock, powdered, skin: tone }: Pick<FootUniform, 'stock' | 'powdered' | 'skin'> = {}) => {
  const rings = headRings(stock, tone);
  b.loft(rings, 14, SKIN, { caps: 'end' });
  const skin = b.skin(rings, 14);
  // Hair at the back and sides, coming down in front of the ears.
  b.surf(powdered || tone ? 'mane' : 'hair').patch(skin, 0.2, 0.8, 0.021, 0.068, powdered ? 0.0042 : 0.0026, 14, 4, powdered ? '#dcd8cf' : tone ? '#1f1a18' : '#ffffff', (u, v) => [u, Math.max(v, 0.42 * Math.pow(1 - Math.sin(u * Math.PI), 1.5) * (1 - v))]);
  // A queue bound in black ribbon, hanging over the collar.
  if (powdered && b.lod < 2) b.rod([0, 0.027, -0.031], [0, 0.009, -0.0365], 0.0048, '#dcd8cf', 6, 0.0042).surf('leather').rod([0, 0.0145, -0.035], [0, -0.022, -0.0385], 0.0046, BLACK, 6, 0.0032);
  return skin;
};

/** Headgear held on by brass chinscales. */
const SCALED: ReadonlySet<Headgear> = new Set<Headgear>(['belgic', 'french', 'oilskin', 'kiwer', 'bearskin', 'guardshako', 'mitre', 'tarleton', 'czapka', 'raupenhelm']);

export const buildFootHead = (kind: FootKind, n: Nation, lod: Lod = 0) => {
  const u = footUniform(n, kind), { cockedHat } = FOOT_KIT[n], trim = u.hat ?? {};
  const b = new GeoBuilder(lod);
  const skin = drawHead(b, u.open ? { ...u, stock: u.stock ?? u.skin ?? SKIN } : u);
  const cords = u.cords ?? WHITE, tall = !!u.tallPlume;
  switch (u.headgear) {
    case 'brimmed': if (trim.round) brimmedHat(b, trim.round, { plume: u.plume, base: trim.base, tip: trim.tip }); break;
    case 'kerchief': headKerchief(b, trim.patch ?? u.facing); break;
    case 'woolcap': woolCap(b, trim.patch ?? u.facing, trim.band ?? BLACK); break;
    case 'skicap': skiCap(b, { plume: u.plume, tip: trim.tip, badge: trim.badge ?? BRASS }); break;
    case 'swedish': swedishHat(b, { plume: u.plume, cord: cords, plate: trim.plate ?? BRASS, curled: isOfficer(kind) }); break;
    case 'swedishcrest': swedishCrest(b, { plume: u.plume, plate: trim.plate ?? STEEL }); break;
    case 'swedishcap': swedishCap(b, { plume: u.plume, button: trim.button }); break;
    case 'barretina': barretina(b, { plume: u.plume, base: trim.base ?? u.plume, cords: [cords, trim.twist ?? cords], horn: trim.horn, tall }); break;
    case 'plainshako': plainShako(b, { ...trim.shako, plume: trim.bare ? undefined : u.plume, base: trim.base, tip: trim.tip, height: tall ? (trim.short ? 0.045 : 0.07) : 0, cords: u.cords, twist: trim.twist, cockade: trim.cockade }); break;
    case 'bicorne': if (cockedHat || trim.cocked) bicorne(b, { cockade: [], ...cockedHat, ...trim.cocked }, trim.lace ?? (isOfficer(kind) ? GOLD : null)); break;
    case 'belgic': belgicShako(b, u.plume, cords); break;
    case 'stovepipe': stovepipe(b, u.plume, { plate: trim.plate, cockade: trim.cockade, tip: trim.tip, crowns: trim.crowns }); break;
    case 'french': frenchShako(b, u.plume, tall, { cords, eagle: trim.eagle }); break;
    case 'oilskin': oilskinShako(b); break;
    case 'guardshako': guardShako(b, { plume: u.plume, tall, cords }); break;
    case 'kiwer': kiwer(b, { plume: u.plume, tall, cords }); break;
    case 'bearskin': bearskin(b, { plume: trim.bare ? undefined : u.plume, cords, plate: trim.plate === undefined ? BRASS : trim.plate, patch: trim.patch, eagle: trim.eagle, peak: trim.peak, tip: trim.tip, badge: trim.badge, bag: trim.bag }); break;
    case 'mitre': mitre(b, u.plume); break;
    case 'fieldcap': fieldCap(b, u.coat, u.facing); break;
    case 'landwehrcap': fieldCap(b, u.coat, u.collar ?? u.facing, true); break;
    case 'roundhat': roundHat(b, u.plume); break;
    case 'tarleton': tarleton(b, u.plume, trim.band, trim.crest); break;
    case 'crested': crestedHelmet(b, { ridge: trim.crest ?? u.plume, tall }); break;
    case 'furcap': austrianCap(b, { cloth: trim.patch ?? u.facing, lace: trim.lace ?? WHITE }); break;
    case 'corsican': corsicanHat(b, { plume: u.plume, cord: cords, tall }); break;
    case 'czapka': czapka(b, { cloth: BLACK, plume: u.plume, cords, tall }); break;
    case 'bagcap': spanishCap(b, { bag: trim.patch ?? u.facing, lace: trim.lace ?? WHITE }); break;
    case 'raupenhelm': raupenhelm(b, { plume: u.plume, base: u.plume === WHITE ? BAVARIAN_BLUE : u.plume, tall, fullCrest: isOfficer(kind) }); break;
  }
  if (SCALED.has(u.headgear) || trim.shako?.scales) chinscales(b, skin);
  b.shade((_x, y, z, _nx, ny) => (y < 0.05 && y > 0.036 && z > 0 ? 0.82 : 1) * (y < 0.014 ? 0.8 : 1) * (0.9 + 0.1 * ny));
  return b.build();
};

// ---------------------------------------------------------------------------
// Limbs. Each hangs down -Y from its joint.

export const buildUpperArm = (coat: string, shoulders: FootUniform['shoulders'], lod: Lod = 0, chevrons?: string, o: { livery?: FootUniform['livery']; band?: string; cords?: [string, string] } = {}) => {
  const b = new GeoBuilder(lod);
  b.surf('wool').loft([
    { c: [0, 0.0145, 0], a: 0.006, b: 0.0065 }, { c: [0, 0.0095, 0], a: 0.0145, b: 0.0155, fine: true }, { c: [0, 0, 0], a: 0.0188, b: 0.0198 },
    { c: [0, -0.02, 0], a: 0.018, b: 0.0192 }, { c: [0, -0.05, 0], a: 0.0155, b: 0.0165 }, { c: [0, -0.0765, 0], a: 0.0145, b: 0.0152 }, { c: [0, -0.0845, 0], a: 0.0085, b: 0.009, fine: true },
  ], 10, coat, { caps: true });
  if (shoulders.kind === 'epaulette') {
    b.surf('brass');
    if (shoulders.color !== GOLD) b.surf('wool');
    b.ball(1, shoulders.color, { p: [0.0, 0.0155, 0], s: [0.0205, 0.0052, 0.0205] }, 1);
    // Worsted or bullion fringe hanging off the shoulder.
    const { color, fringe } = shoulders;
    if (fringe) b.loft([{ c: [0, -0.009, 0], a: 0.0215, b: 0.0215 }, { c: [0, 0.006, 0], a: 0.0208, b: 0.0208 }, { c: [0, 0.0135, 0], a: 0.0185, b: 0.0185 }], 16, color, { ringColors: x => (Math.floor(x * 16) % 2 ? fringe : color) });
    else b.lathe([[0.0215, -0.009], [0.0208, 0.006], [0.0185, 0.0135]], 12, color, { caps: false });
  } else if (shoulders.kind === 'scales') {
    // A crescent of metal over the point of the shoulder, the last of a strap of scales.
    b.surf(shoulders.color === BRASS ? 'brass' : 'steel').ball(1, shoulders.color, { p: [0, 0.0145, 0], s: [0.0198, 0.0052, 0.0192] }, 1).lathe([[0.0196, 0.0062], [0.0222, 0.0078], [0.0226, 0.0108], [0.0192, 0.0142]], 14, shoulders.color, { caps: false });
  } else if (shoulders.kind === 'tuft') {
    b.surf('fur').ball(1, shoulders.color, { p: [0, 0.008, 0], s: [0.0198, 0.0072, 0.0205] }, 1);
  } else if (shoulders.kind === 'nest') {
    // A drummer's wing, barred and edged with white lace.
    const lace = o.livery?.lace ?? [WHITE, WHITE];
    b.surf('wool').lathe([[0.0222, -0.0165], [0.0218, 0.002], [0.0188, 0.0125], [0.006, 0.0172]], 14, shoulders.color, { caps: false });
    if (lod < 2) {
      if (o.livery) b.surf('linen').loft([{ c: [0, -0.0174, 0], a: 0.0231, b: 0.0231 }, { c: [0, -0.0112, 0], a: 0.0231, b: 0.0231 }], 16, lace[0], { ringColors: x => lace[Math.floor(x * 16) % 2] });
      else b.surf('linen').lathe([[0.0229, -0.0172], [0.0229, -0.0132]], 14, WHITE, { caps: false });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); b.limb([x * 0.0224, -0.014, z * 0.0224], [x * 0.0212, 0.0075, z * 0.0212], 0.0034, 0.0034, lace[i % 2]); }
    }
  }
  if (o.cords && lod < 2) {
    // Cords gathered at the point of the shoulder and falling in loops down the outside of the sleeve.
    const [one, two] = o.cords;
    b.surf('linen').ball(0.0052, one, { p: [-0.0135, 0.0125, 0.002] }, 1);
    for (const [z, drop, out] of [[0.0085, 0.062, 0.0205], [0.001, 0.071, 0.0232], [-0.0065, 0.064, 0.0212]]) {
      const pt = (t: number): V3 => [-0.0135 - (out - 0.0135) * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2), 0.0115 - drop * t, z * (0.35 + t * 0.9)];
      for (let i = 0; i < 6; i++) b.rod(pt(i / 6), pt((i + 1) / 6), 0.0024, i % 2 ? two : one, 5);
    }
  }
  if (o.livery?.seams && lod < 2) {
    // Lace down the outer seam of the sleeve.
    b.surf('linen');
    for (let i = 0; i < 7; i++) { const r = (y: number) => 0.0186 + (y + 0.0275) * 0.07; const y0 = -0.012 - i * 0.0092, y1 = y0 - 0.0092; b.limb([r(y0), y0, 0], [r(y1), y1, 0], 0.0032, 0.0062, o.livery.lace[i % 2]); }
  } else if (o.livery && lod < 2) {
    // Lace climbing the sleeve in points, each arm of it in both colours.
    const [c0, c1] = o.livery.lace;
    b.surf('linen');
    for (const y of [-0.0275, -0.042, -0.0565]) for (const s of [-1, 1]) {
      const r = 0.0186 + (y + 0.0275) * 0.09, at = (k: number): V3 => { const t = k * 1.05; return [Math.cos(t) * r, y - k * 0.0095, s * Math.sin(t) * (r + 0.001)]; };
      b.limb(at(0), at(0.5), 0.0036, 0.0044, c0).limb(at(0.5), at(1), 0.0036, 0.0044, c1);
    }
  }
  // A strip of linen tied round the arm.
  if (o.band) b.surf('linen').loft([{ c: [0, -0.0265, 0], a: 0.0186, b: 0.0198 }, { c: [0, -0.0275, 0], a: 0.0194, b: 0.0206 }, { c: [0, -0.0395, 0], a: 0.0184, b: 0.0196 }, { c: [0, -0.0405, 0], a: 0.0175, b: 0.0187 }], 10, o.band);
  if (chevrons && lod < 2) {
    // Long-service stripes, points upward, on the outside of the arm.
    b.surf('linen');
    for (const y of [-0.036, -0.0465]) for (const s of [-1, 1]) b.limb([0.0172, y, 0], [0.0128, y - 0.0095, s * 0.0122], 0.0034, 0.0032, chevrons);
  }
  b.shade((_x, y, _z, _nx, ny) => (y < -0.066 ? 0.88 : 1) * (0.94 + ny * 0.06));
  return b.build();
};

/** Forearm, laced cuff and a hand closed on whatever it holds; the grip is at -MAN.fore. */
export const buildForearm = (coat: string, cuff: string, lace: string | null, lod: Lod = 0, glove: string | null = null, extra?: (b: GeoBuilder) => void, flap?: string, o: { skin?: string; pointed?: string } = {}) => {
  const b = new GeoBuilder(lod);
  b.surf('wool').loft([
    { c: [0, 0.0075, 0], a: 0.0095, b: 0.01, fine: true }, { c: [0, 0, 0], a: 0.0148, b: 0.0155 }, { c: [0, -0.024, 0], a: 0.0142, b: 0.0148 },
    { c: [0, -0.044, 0], a: 0.0125, b: 0.013 }, { c: [0, -0.0445, 0], a: 0.0145, b: 0.015, color: cuff }, { c: [0, -0.066, 0], a: 0.0152, b: 0.0158 }, { c: [0, -0.0665, 0], a: 0.0098, b: 0.0102 },
  ], 10, coat, { caps: true });
  if (lace && lod === 0) {
    b.surf('linen').lathe([[0.0153, -0.0485], [0.0155, -0.0445]], 12, lace, { caps: false });
    b.surf('brass');
    for (let i = 0; i < 3; i++) b.ball(0.0023, BRASS, { p: [0.0155, -0.05 - i * 0.0058, -0.002] }, 0);
  }
  if (flap && lod < 2) {
    // The buttoned flap down the outside of the cuff.
    b.surf('wool').box(0.0026, 0.0245, 0.0108, flap, { p: [0.0152, -0.0555, -0.001] });
    if (lod === 0) { b.surf('brass'); for (let i = 0; i < 3; i++) b.ball(0.0022, BRASS, { p: [0.0168, -0.0475 - i * 0.008, -0.001] }, 0); }
  }
  if (o.pointed && lod < 2) {
    // The cuff rises to a point up the outside of the sleeve, laced along its edge.
    const edge = (u: number, out: number): V3 => { const t = (u - 0.5) * 2.7, k = 1 - Math.abs(u - 0.5) * 2; return [Math.cos(t) * (0.0141 + out), -0.0452 + k * 0.0155, Math.sin(t) * (0.0147 + out)]; };
    b.surf('wool').sheet((u, v) => { const p = edge(u, 0.0008), r = 0.0154 / Math.hypot(p[0], p[2]); return [p[0] + (p[0] * r - p[0]) * v, p[1] + (-0.0472 - p[1]) * v, p[2] + (p[2] * r - p[2]) * v]; }, 10, 2, cuff);
    if (lod === 0) for (const [a, c] of [[0.06, 0.5], [0.5, 0.94]]) b.surf('linen').limb(edge(a, 0.0012), edge((a + c) / 2, 0.0022), 0.0024, 0.0018, o.pointed).limb(edge((a + c) / 2, 0.0022), edge(c, 0.0016), 0.0024, 0.0018, o.pointed);
  }
  // A fist: palm, curled fingers and thumb.
  const skin = glove ?? o.skin ?? SKIN;
  b.surf(glove ? 'linen' : 'skin');
  if (lod === 2) b.ball(0.0125, skin, { p: [0, -0.079, 0.001] }, 0);
  else {
    b.ball(1, skin, { p: [0, -0.0765, -0.001], s: [0.0098, 0.0118, 0.0112] }, 1);
    if (lod === 0) {
      for (let i = 0; i < 4; i++) b.ball(1, skin, { p: [-0.007 + i * 0.0047, -0.0865, 0.0055], s: [0.0027, 0.0048, 0.0072] }, 0);
      b.ball(1, skin, { p: [0.0088, -0.0805, 0.0065], s: [0.0029, 0.0036, 0.0072], r: [0, -0.3, 0] }, 0);
    } else b.ball(1, skin, { p: [0, -0.086, 0.0045], s: [0.0098, 0.0048, 0.0072] }, 1);
  }
  extra?.(b);
  return b.build();
};

/** A stripe or lace down both seams of the leg's upper half. */
const seams = (b: GeoBuilder, color: string) => {
  for (const s of [-1, 1]) b.limb([s * 0.0258, -0.002, 0], [s * 0.0238, -0.045, 0.002], 0.0022, 0.0058, color).limb([s * 0.0238, -0.045, 0.002], [s * 0.0192, -MAN.thigh, 0.001], 0.0022, 0.0058, color);
};

export const buildThigh = (trousers: string, lod: Lod = 0, braid?: string, stripe?: string) => {
  const b = new GeoBuilder(lod);
  b.surf('wool').loft([
    { c: [0, 0.02, 0], a: 0.012, b: 0.018 }, { c: [0, 0.01, 0], a: 0.0235, b: 0.0305, fine: true }, { c: [0, -0.01, 0], a: 0.0262, b: 0.0325 },
    { c: [0, -0.045, 0.002], a: 0.0235, b: 0.0268 }, { c: [0, -0.078, 0.002], a: 0.0198, b: 0.0218 }, { c: [0, -MAN.thigh, 0.001], a: 0.0188, b: 0.0205 }, { c: [0, -MAN.thigh - 0.01, 0], a: 0.01, b: 0.011, fine: true },
  ], 10, trousers, { caps: true });
  if (braid && lod < 2) {
    // Lace down the seams, and a knot on the front of the thigh.
    b.surf('linen');
    for (const s of [-1, 1]) b.limb([s * 0.0258, -0.002, 0], [s * 0.0238, -0.045, 0.002], 0.0022, 0.0042, braid).limb([s * 0.0238, -0.045, 0.002], [s * 0.0192, -MAN.thigh, 0.001], 0.0022, 0.0042, braid)
      .limb([0, -0.047, 0.0288], [s * 0.0092, -0.022, 0.0322], 0.0032, 0.0022, braid).limb([0, -0.047, 0.0288], [s * 0.0052, -0.034, 0.0315], 0.0026, 0.0022, braid);
  }
  if (stripe && lod < 2) seams(b.surf('wool'), stripe);
  b.shade((x, y) => (y > -0.03 ? 0.82 + Math.min(0.18, -y * 5 + 0.03) : 1) * (Math.abs(x) < 0.01 ? 0.95 : 1));
  return b.build();
};

/** Shin, gaiter and shoe, pivoting at the knee. */
export const buildShin = (trousers: string, gaiters: 'long' | 'short', lod: Lod = 0, boots = false, braid?: string, stripe?: string) => {
  const b = new GeoBuilder(lod);
  const g = boots || gaiters === 'long';
  const black = boots ? '#2b2723' : BLACK;
  b.loft([
    { c: [0, 0.009, 0.001], a: 0.011, b: 0.012, color: trousers, surf: 'wool', fine: true }, { c: [0, 0, 0.001], a: 0.0188, b: 0.0205, color: trousers, surf: 'wool' },
    { c: [0, -0.012, 0.0005], a: 0.0186, b: 0.021, color: g ? black : trousers, surf: g ? (boots ? 'leather' : 'wool') : 'wool' },
    { c: [0, -0.036, -0.0025], a: 0.0182, b: 0.0218 },
    { c: [0, -0.068, -0.0005], a: 0.0152, b: 0.0172 },
    { c: [0, -0.0855, 0], a: g ? 0.0138 : 0.0172, b: g ? 0.0152 : 0.0192, color: black },
    { c: [0, -0.0885, 0.0005], a: 0.0138, b: 0.0155, fine: true },
    { c: [0, -0.1, 0.002], a: 0.0135, b: 0.0165 },
  ], 10, trousers, { caps: true });
  // The shoe: heel, instep and a rounded toe.
  b.surf('leather').loft([
    { c: [0, -0.1005, -0.0205], a: 0.0085, b: 0.008, n: 3 }, { c: [0, -0.0995, -0.012], a: 0.0135, b: 0.0125, n: 3 }, { c: [0, -0.1005, 0.008], a: 0.0142, b: 0.0115, n: 3 },
    { c: [0, -0.1035, 0.026], a: 0.0152, b: 0.0085, n: 3 }, { c: [0, -0.105, 0.0385], a: 0.012, b: 0.0068, n: 3 }, { c: [0, -0.1065, 0.044], a: 0.005, b: 0.004, n: 3 },
  ], 8, '#2f2822', { ref: [0, 1, 0], caps: true });
  if (g && !boots && lod === 0) {
    b.surf('brass');
    for (let i = 0; i < 7; i++) b.ball(0.0017, BRASS, { p: [0.0178 - i * 0.0005, -0.018 - i * 0.0115, 0.003] }, 0);
  }
  if (braid && !g && lod < 2) for (const s of [-1, 1]) b.surf('linen').limb([s * 0.0192, 0, 0.001], [s * 0.0186, -0.036, -0.0025], 0.0022, 0.0042, braid).limb([s * 0.0186, -0.036, -0.0025], [s * 0.0158, -0.068, -0.0005], 0.0022, 0.0042, braid);
  if (stripe && !g && lod < 2) for (const s of [-1, 1]) b.surf('wool').limb([s * 0.0192, 0, 0.001], [s * 0.0186, -0.036, -0.0025], 0.0022, 0.0058, stripe).limb([s * 0.0186, -0.036, -0.0025], [s * 0.0162, -0.082, -0.0002], 0.0022, 0.0058, stripe);
  // Mud and dust thrown up on the march.
  b.stain('#7f6a48', (_x, y) => Math.max(0, Math.min(0.6, (-0.048 - y) * 8)));
  b.shade((_x, y, _z, _nx, ny) => (y < -0.1 ? 0.8 : 1) * (ny < -0.6 ? 0.6 : 1));
  return b.build();
};

/** The lower leg in country dress: breeches loose at the knee, stockings, and gaiters of cloth or leather over the shoe. */
const buildCountryShin = (u: FootUniform, stockings: string, lod: Lod) => {
  const b = new GeoBuilder(lod), { leggings, shoes = '#2f2822' } = u;
  b.loft([
    { c: [0, 0.009, 0.001], a: 0.011, b: 0.012, color: u.trousers, surf: 'wool', fine: true }, { c: [0, 0, 0.001], a: 0.0192, b: 0.0212 }, { c: [0, -0.0165, 0.0008], a: 0.0202, b: 0.0226 },
    { c: [0, -0.0168, 0], a: 0.0162, b: 0.0184, color: stockings, surf: 'linen' }, { c: [0, -0.0365, -0.0028], a: 0.0168, b: 0.0205 },
    ...(leggings ? [
      { c: [0, -0.037, -0.0028] as V3, a: 0.0186, b: 0.0222, color: leggings, surf: 'leather' as const }, { c: [0, -0.0645, -0.001] as V3, a: 0.0162, b: 0.0186 }, { c: [0, -0.0885, 0.0008] as V3, a: 0.0152, b: 0.0176 },
    ] : [{ c: [0, -0.0645, -0.001] as V3, a: 0.0132, b: 0.0152 }, { c: [0, -0.0885, 0] as V3, a: 0.0106, b: 0.0122 }]),
    { c: [0, -0.1, 0.002], a: leggings ? 0.0145 : 0.0122, b: leggings ? 0.0188 : 0.0148 },
  ], 10, u.trousers, { caps: true });
  b.surf('leather').loft([
    { c: [0, -0.1005, -0.0205], a: 0.0085, b: 0.008, n: 3 }, { c: [0, -0.0995, -0.012], a: 0.0135, b: 0.0125, n: 3 }, { c: [0, -0.1005, 0.008], a: 0.0142, b: 0.0115, n: 3 },
    { c: [0, -0.1035, 0.026], a: 0.0152, b: 0.0085, n: 3 }, { c: [0, -0.105, 0.0385], a: 0.012, b: 0.0068, n: 3 }, { c: [0, -0.1065, 0.044], a: 0.005, b: 0.004, n: 3 },
  ], 8, shoes, { ref: [0, 1, 0], caps: true });
  if (lod === 0) {
    // The garter, and buttons down the gaiter's outer side.
    b.surf('wool').lathe([[0.0168, -0.0205], [0.0182, -0.0196], [0.0182, -0.0178]], 10, u.waist ?? u.trouserStripe ?? u.trousers, { p: [0, 0, 0], s: [1, 1, 1.12], caps: false });
    if (leggings) { b.surf('brass'); for (let i = 0; i < 5; i++) b.ball(0.0017, BRASS, { p: [0.0186 - i * 0.0008, -0.043 - i * 0.011, 0.002] }, 0); }
  }
  b.stain('#7f6a48', (_x, y) => Math.max(0, Math.min(0.6, (-0.048 - y) * 8)));
  b.shade((_x, y, _z, _nx, ny) => (y < -0.1 ? 0.8 : 1) * (ny < -0.6 ? 0.6 : 1));
  return b.build();
};

export const buildFootThigh = (kind: FootKind, n: Nation, lod: Lod) => {
  const u = footUniform(n, kind);
  return buildThigh(u.trousers, lod, u.trouserBraid, u.trouserStripe);
};
export const buildFootShin = (kind: FootKind, n: Nation, lod: Lod) => {
  const u = footUniform(n, kind);
  return u.stockings ? buildCountryShin(u, u.stockings, lod) : buildShin(u.trousers, u.gaiters, lod, isOfficer(kind), u.trouserBraid, u.trouserStripe);
};
export const buildFootUpperArm = (kind: FootKind, n: Nation, lod: Lod, left = false) => {
  const u = footUniform(n, kind);
  return buildUpperArm(u.sleeves ?? u.coat, u.shoulders, lod, u.chevrons, { livery: u.livery, band: left ? u.armband : undefined, cords: left ? undefined : u.shoulderCords });
};
/** Whether one of his sleeves bears something that the other does not. */
export const hasArmband = (kind: FootKind, n: Nation) => !!footUniform(n, kind).armband || !!footUniform(n, kind).shoulderCords;
export const buildFootForearm = (kind: FootKind, n: Nation, lod: Lod) => {
  const u = footUniform(n, kind);
  return buildForearm(u.sleeves ?? u.coat, u.facing, u.lace && (!u.threeRows || isOfficer(kind)) ? u.lace : u.lapelLace ?? u.piping ?? null, lod, u.gloves ?? (isOfficer(kind) || u.colourBelt ? WHITE : null), isDrummer(kind) ? b => {
    // The drumstick, tipped with its acorn, held through the fist.
    b.surf('wood', 'z').rod([0, -MAN.fore, -0.02], [0, -MAN.fore - 0.022, 0.075], 0.0024, '#7a4a26', 5).ball(0.0042, '#7a4a26', { p: [0, -MAN.fore - 0.0225, 0.077] }, 1);
  } : undefined, u.cuffFlap, { skin: u.skin, pointed: u.pointedCuffs });
};

// ---------------------------------------------------------------------------
// Weapons and implements, lying along +Z from the right hand, top side up (+Y).

export type FootWeapon = 'musket' | 'oldmusket' | 'rifle' | 'blunderbuss' | 'pike' | 'scythe' | 'sword' | 'colour' | 'rammer' | 'linstock' | 'handspike' | 'shot' | 'rocket' | 'oar';

/** Whether it is a staff with an edge or a point on it, which cannot be fired. */
export const isPole = (w: FootWeapon | null) => w === 'pike' || w === 'scythe';
/** Firearms that take no bayonet: in a fight they are swung by the barrel. */
export const isClubbed = (w: FootWeapon | null) => w === 'oldmusket' || w === 'blunderbuss';
/** How far a firearm's muzzle is from the hand, as a share of a musket's. */
export const muzzleReach = (w: FootWeapon | null, n: Nation) => (w === 'blunderbuss' ? 0.58 : w === 'rifle' && FOOT_KIT[n].rifles ? 0.76 : 1);

export const buildMusket = (n: Nation, lod: Lod = 0, o: { rifle?: boolean; carbine?: boolean; plain?: boolean } = {}) => {
  const b = new GeoBuilder(lod);
  const k = o.carbine ? 0.62 : o.rifle ? 0.76 : 1;
  const z = (v: number) => (v > 0 ? v * k : v);
  const { fittings: fit, bands } = FOOT_KIT[n];
  const fitColor = fit === 'brass' ? BRASS : STEEL;
  // Stock: a deep butt, slim wrist, and a fore-end running nearly to the muzzle.
  b.surf('wood', 'z').loft([
    { c: [0, -0.0165, -0.105], a: 0.0068, b: 0.0185, n: 3 }, { c: [0, -0.0162, -0.1], a: 0.0082, b: 0.0205, n: 3, fine: true }, { c: [0, -0.0118, -0.07], a: 0.008, b: 0.0168, n: 2.6 },
    { c: [0, -0.005, -0.032], a: 0.0066, b: 0.0102 }, { c: [0, -0.0008, -0.01], a: 0.0062, b: 0.0078 }, { c: [0, 0, 0.012], a: 0.0074, b: 0.0095, n: 3 },
    { c: [0, 0.0008, z(0.05)], a: 0.0074, b: 0.0092, n: 3 }, { c: [0, 0.0018, z(0.075)], a: 0.006, b: 0.0074 }, { c: [0, 0.0026, z(0.17)], a: 0.0054, b: 0.0066, fine: true }, { c: [0, 0.0032, z(0.272)], a: 0.0048, b: 0.0056 },
  ], 9, WALNUT, { ref: [0, 1, 0], caps: true });
  b.surf('steel', 'z').loft([
    { c: [0, 0.0078, 0.012], a: 0.0062, b: 0.0062 }, { c: [0, 0.0078, z(0.08)], a: 0.0055, b: 0.0055 }, { c: [0, 0.0078, z(0.325)], a: 0.0046, b: 0.0046 },
  ], 8, o.rifle ? '#5a4a3e' : STEEL, { ref: [0, 1, 0], caps: true });
  if (lod < 2) {
    // Lock, cock and frizzen on the right side; trigger guard; butt plate.
    b.surf('steel').box(0.0022, 0.0125, 0.034, STEEL, { p: [-0.0078, 0.0005, 0.024] });
    b.limb([-0.0095, 0.004, 0.012], [-0.0098, 0.0185, 0.006], 0.0032, 0.0045, STEEL).limb([-0.0098, 0.0185, 0.006], [-0.0098, 0.017, 0.016], 0.003, 0.003, '#8b8f96');
    b.limb([-0.0095, 0.007, 0.034], [-0.0095, 0.0195, 0.029], 0.0052, 0.0024, STEEL);
    b.surf(fit).limb([0, -0.0105, 0.03], [0, -0.0165, 0.012], 0.0036, 0.002, fitColor).limb([0, -0.0165, 0.012], [0, -0.0085, -0.018], 0.0036, 0.002, fitColor);
    b.box(0.0165, 0.041, 0.0028, fitColor, { p: [0, -0.0163, -0.106] });
    // Broad barrel bands, or British ramrod pipes.
    for (const f of [0.095, 0.185, 0.262]) b.loft([{ c: [0, 0.005, z(f)], a: 0.0076, b: 0.0095 }, { c: [0, 0.005, z(f) + (bands ? 0.0075 : 0.0045)], a: 0.0076, b: 0.0095 }], 8, fitColor, { ref: [0, 1, 0], caps: true });
    b.surf('steel', 'z').rod([0, -0.0058, z(0.1)], [0, -0.0028, z(0.3)], 0.0017, STEEL, 4); // ramrod
    if (o.rifle) b.surf('brass').box(0.0022, 0.013, 0.034, BRASS, { p: [-0.0083, -0.0125, -0.07], r: [0.06, 0, 0] }); // patch box
  }
  if (lod === 0) {
    b.surf('leather');
    const sling = o.rifle ? BLACK : WHITE;
    const pts: V3[] = [[0, -0.0205, -0.05], [0, -0.0265, 0.02], [0, -0.0235, z(0.1)], [0, -0.0065, z(0.182)]];
    for (let i = 0; i < 3; i++) b.limb(pts[i], pts[i + 1], 0.0072, 0.0014, sling, 0.001);
  }
  if (!o.rifle && !o.carbine && !o.plain) {
    // Socket bayonet: offset neck and a three-sided blade.
    b.surf('steel', 'z').rod([0, 0.0078, 0.312], [0, 0.0078, 0.334], 0.0062, STEEL, 7);
    b.limb([-0.003, 0.0078, 0.33], [-0.0085, 0.0078, 0.342], 0.0036, 0.0036, STEEL);
    b.add(new THREE.ConeGeometry(0.0042, 0.095, 3), '#e2e6ea', { p: [-0.0085, 0.0078, 0.389], r: [Math.PI / 2, 0, 0] });
  }
  b.shade((_x, _y, _z, _nx, ny) => 0.9 + ny * 0.1);
  return b.build();
};

/** The Spanish trabuco: a short, wide gun whose barrel opens like a horn, loaded with whatever was to hand. */
const buildBlunderbuss = (lod: Lod) => {
  const b = new GeoBuilder(lod);
  b.surf('wood', 'z').loft([
    { c: [0, -0.0165, -0.1], a: 0.0072, b: 0.0185, n: 3 }, { c: [0, -0.0118, -0.07], a: 0.0082, b: 0.0168, n: 2.6 }, { c: [0, -0.005, -0.032], a: 0.0068, b: 0.0104 }, { c: [0, 0, 0.012], a: 0.0082, b: 0.0102, n: 3 }, { c: [0, 0.0005, 0.06], a: 0.0078, b: 0.0092, n: 3 }, { c: [0, 0.0014, 0.112], a: 0.006, b: 0.0066 },
  ], 9, WALNUT, { ref: [0, 1, 0], caps: true });
  b.surf('brass', 'z').loft([
    { c: [0, 0.0088, 0.012], a: 0.0082, b: 0.0082 }, { c: [0, 0.0088, 0.09], a: 0.0074, b: 0.0074 }, { c: [0, 0.0088, 0.148], a: 0.0088, b: 0.0088 }, { c: [0, 0.0088, 0.176], a: 0.0122, b: 0.0122 }, { c: [0, 0.0088, 0.188], a: 0.0162, b: 0.0162 }, { c: [0, 0.0088, 0.19], a: 0.0118, b: 0.0118, color: '#2b2620' },
  ], 10, '#b98d43', { ref: [0, 1, 0], caps: true });
  if (lod < 2) {
    b.surf('steel').box(0.0022, 0.0125, 0.034, STEEL, { p: [-0.0092, 0.0005, 0.024] }).limb([-0.0105, 0.004, 0.012], [-0.0108, 0.0185, 0.006], 0.0032, 0.0045, STEEL).limb([-0.0105, 0.007, 0.034], [-0.0105, 0.0195, 0.029], 0.0052, 0.0024, STEEL);
    b.surf('brass').limb([0, -0.0105, 0.03], [0, -0.0165, 0.012], 0.0036, 0.002, BRASS).limb([0, -0.0165, 0.012], [0, -0.0085, -0.018], 0.0036, 0.002, BRASS).box(0.0165, 0.041, 0.0028, BRASS, { p: [0, -0.0163, -0.101] });
  }
  b.shade((_x, _y, _z, _nx, ny) => 0.9 + ny * 0.1);
  return b.build();
};

/** The staff of a pike reaches this far behind the hand and before it. */
const POLE = { butt: -0.225, socket: 0.455 } as const;
/** The point of a pike, or of a scythe set upright, along its staff. */
export const PIKE_TIP = POLE.socket + 0.074;

/** The village levy's pike: an ash staff half as long again as a man, with a forged spike. */
const buildPike = (lod: Lod) => {
  const b = new GeoBuilder(lod);
  b.surf('wood', 'z').rod([0, 0, POLE.butt], [0, 0, POLE.socket], 0.0054, '#8d6a42', b.seg(7), 0.0044);
  b.surf('iron', 'z').loft([
    { c: [0, 0, POLE.socket - 0.03], a: 0.0056, b: 0.0056 }, { c: [0, 0, POLE.socket + 0.002], a: 0.0052, b: 0.0052 }, { c: [0, 0, POLE.socket + 0.01], a: 0.0036, b: 0.0036 }, { c: [0, 0, POLE.socket + 0.024], a: 0.0086, b: 0.0028 }, { c: [0, 0, POLE.socket + 0.074], a: 0.0006, b: 0.0006 },
  ], 6, '#9aa0a6', { ref: [0, 1, 0], caps: true });
  if (lod < 2) b.surf('iron').limb([-0.0125, 0, POLE.socket + 0.004], [0.0125, 0, POLE.socket + 0.004], 0.0034, 0.0034, '#83888e');
  return b.build();
};

/** A scythe blade set upright on its staff, as peasants everywhere made them into weapons. */
const buildScythe = (lod: Lod) => {
  const b = new GeoBuilder(lod), n = lod === 0 ? 7 : 4;
  b.surf('wood', 'z').rod([0, 0, POLE.butt], [0, 0, POLE.socket - 0.07], 0.0056, '#7d5d3b', b.seg(7), 0.005);
  b.surf('iron', 'z').rod([0, 0, POLE.socket - 0.098], [0, 0, POLE.socket - 0.062], 0.0068, '#6c6f75', b.seg(7));
  // The blade, broad at the heel and curving forwards to its point.
  const at = (t: number): V3 => [0, 0.026 * t * t, POLE.socket - 0.072 + 0.165 * t];
  b.surf('steel', 'z').loft(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return { c: at(t), a: 0.0013, b: 0.0092 * Math.pow(1 - t, 0.55) + 0.0006, n: 1.4 }; }), 6, '#c3c8cd', { ref: [0, 1, 0], caps: true });
  return b.build();
};

/** Straight infantry officer's sword: spadroon or épée, held at the grip. */
export const buildSword = (lod: Lod = 0) => {
  const b = new GeoBuilder(lod);
  b.surf('leather', 'z').loft([{ c: [0, 0, -0.022], a: 0.0036, b: 0.0042 }, { c: [0, 0, 0], a: 0.0042, b: 0.005 }, { c: [0, 0, 0.019], a: 0.0036, b: 0.0042 }], 7, '#2d2620', { ref: [0, 1, 0], caps: true });
  b.surf('brass').ball(0.0055, GOLD, { p: [0, 0, -0.025] }, 1);
  b.loft([{ c: [0, 0, 0.018], a: 0.012, b: 0.0075 }, { c: [0, 0, 0.021], a: 0.012, b: 0.0075 }], 9, GOLD, { ref: [0, 1, 0], caps: true });
  if (lod < 2) b.limb([0, -0.0065, 0.018], [0, -0.0085, -0.004], 0.003, 0.0022, GOLD).limb([0, -0.0085, -0.004], [0, -0.003, -0.025], 0.003, 0.0022, GOLD);
  b.surf('steel', 'z').loft([
    { c: [0, 0, 0.02], a: 0.0014, b: 0.0046, n: 1.4 }, { c: [0, 0, 0.19], a: 0.0011, b: 0.0042, n: 1.4 }, { c: [0, 0, 0.225], a: 0.0008, b: 0.0028, n: 1.4 }, { c: [0, 0, 0.243], a: 0.0002, b: 0.0004 },
  ], 6, '#e6eaee', { ref: [0, 1, 0], caps: true });
  return b.build();
};

/** Where the colour's top corner hangs on its pole (along the pole from the lower hand). */
export const COLOUR_HANG = 0.6;

export const buildColourPole = (n: Nation, lod: Lod = 0) => {
  const { pole } = FOOT_KIT[n], metal = pole.metal ?? GOLD;
  const b = new GeoBuilder(lod);
  b.surf('wood', 'z').rod([0, 0, -0.13], [0, 0, 0.63], 0.0062, pole.color, b.seg(9));
  if (pole.spiral && lod < 2) {
    // A band of paint wound up the staff.
    const n = lod === 0 ? 88 : 44, at = (i: number): V3 => { const t = i / n, a = t * Math.PI * 2 * 11; return [Math.sin(a) * 0.0057, Math.cos(a) * 0.0057, -0.125 + t * 0.75]; };
    b.surf('paint').loft(Array.from({ length: n + 1 }, (_, i) => ({ c: at(i), a: 0.0014, b: 0.0068, n: 3 })), 4, pole.spiral, { ref: [0, 0, 1], caps: true });
  }
  if (pole.finial === 'blade') {
    // A broad gilt spearhead bearing the royal or imperial eagle.
    b.surf('brass').loft([
      { c: [0, 0, 0.626], a: 0.0092, b: 0.0092 }, { c: [0, 0, 0.635], a: 0.0092, b: 0.0092 }, { c: [0, 0, 0.641], a: 0.0055, b: 0.005 }, { c: [0, 0, 0.654], a: 0.0145, b: 0.0034 }, { c: [0, 0, 0.674], a: 0.0142, b: 0.003 }, { c: [0, 0, 0.705], a: 0.0008, b: 0.0008 },
    ], 8, GOLD, { ref: [0, 1, 0], caps: true });
    if (lod < 2) for (const s of [-1, 1]) b.surf('iron').ball(1, BLACK, { p: [0, s * 0.003, 0.664], s: [0.0072, 0.0012, 0.0085] }, 1);
  } else if (pole.finial === 'spear') {
    b.surf('brass').loft([{ c: [0, 0, 0.628], a: 0.009, b: 0.009 }, { c: [0, 0, 0.636], a: 0.009, b: 0.009 }, { c: [0, 0, 0.645], a: 0.011, b: 0.004 }, { c: [0, 0, 0.678], a: 0.001, b: 0.001 }], 8, GOLD, { ref: [0, 1, 0], caps: true });
  } else {
    // An eagle, wings half spread on its plinth: Napoleon's in gilt, the Poles' in silver.
    b.surf(pole.metal ? 'steel' : 'brass').box(0.022, 0.014, 0.012, metal, { p: [0, 0, 0.637] });
    b.ball(1, metal, { p: [0, 0, 0.659], s: [0.0085, 0.0078, 0.0155] }, 1).ball(0.0052, metal, { p: [0, 0.0035, 0.678] }, 1);
    for (const s of [-1, 1]) b.ball(1, metal, { p: [s * 0.0155, 0, 0.664], s: [0.0045, 0.0032, 0.0165], r: [0, s * 0.42, 0] }, 1);
    b.cone(0.0022, 0.006, 4, metal, { p: [0, 0.009, 0.677], r: [0.2, 0, 0] });
  }
  if (lod < 2) {
    // Cords and tassels below the finial.
    b.surf(pole.metal ? 'steel' : 'brass');
    for (const s of [-1, 1]) b.rod([0, 0, 0.622], [s * 0.017, 0.004, 0.545], 0.0016, metal, 4).ball(1, metal, { p: [s * 0.0172, 0.004, 0.538], s: [0.0045, 0.0045, 0.009] }, 1);
  }
  return b.build();
};

/** Rammer and sponge: the sheepskin head for the bore at one end, the block at the other. */
export const buildRammer = (lod: Lod = 0) => {
  const b = new GeoBuilder(lod);
  b.surf('wood', 'z').rod([0, 0, -0.2], [0, 0, 0.36], 0.0062, '#94683a', b.seg(8));
  b.surf('fur', 'z').loft([{ c: [0, 0, 0.352], a: 0.009, b: 0.009 }, { c: [0, 0, 0.36], a: 0.0165, b: 0.0165 }, { c: [0, 0, 0.405], a: 0.0168, b: 0.0168 }, { c: [0, 0, 0.414], a: 0.008, b: 0.008 }], 9, '#cfc4ae', { ref: [0, 1, 0], caps: true });
  b.surf('wood', 'z').rod([0, 0, -0.232], [0, 0, -0.196], 0.0148, '#7d5630', b.seg(9));
  return b.build();
};

/** Linstock: the slow-match smouldering in its fork. */
export const LINSTOCK_TIP = 0.245;
export const buildLinstock = (lod: Lod = 0) => {
  const b = new GeoBuilder(lod);
  b.surf('wood', 'z').rod([0, 0, -0.13], [0, 0, 0.215], 0.0046, '#7d5630', b.seg(7));
  b.surf('iron').limb([0, 0, 0.21], [0.0085, 0, 0.245], 0.0026, 0.0026, IRON).limb([0, 0, 0.21], [-0.0085, 0, 0.245], 0.0026, 0.0026, IRON);
  b.surf('linen').add(new THREE.TorusGeometry(0.0085, 0.002, 4, 10), '#b9a981', { p: [0, 0, 0.15], r: [Math.PI / 2, 0, 0] });
  b.surf('plain').ball(0.0036, '#ff8a3a', { p: [0, 0, LINSTOCK_TIP] }, 0);
  return b.build();
};

export const buildHandspike = (lod: Lod = 0) => {
  const b = new GeoBuilder(lod);
  b.surf('wood', 'z').rod([0, 0, -0.16], [0, 0, 0.22], 0.0085, '#94683a', b.seg(8), 0.0058);
  return b.build();
};

/** A gunboat's sweep, from where it rests on the gunwale: the handle behind, the loom and its blade out over the water. */
export const OAR = { handle: 0.19, blade: 0.52 } as const;
const buildOar = (lod: Lod) => {
  const b = new GeoBuilder(lod);
  b.surf('wood', 'z').rod([0, 0, -OAR.handle], [0, 0, -0.04], 0.0052, '#b98f56', b.seg(7), 0.0074).rod([0, 0, -0.04], [0, 0, 0.39], 0.0074, '#b98f56', b.seg(7), 0.0052);
  b.loft([{ c: [0, 0, 0.35], a: 0.0052, b: 0.0052 }, { c: [0, 0, 0.4], a: 0.0145, b: 0.0036, n: 2.6 }, { c: [0, 0, 0.51], a: 0.0185, b: 0.0026, n: 3 }, { c: [0, 0, OAR.blade], a: 0.0165, b: 0.0022, n: 3 }], 8, '#c9a673', { ref: [0, 1, 0], caps: true });
  // Leathered where it wears against the pins.
  if (lod < 2) b.surf('leather').rod([0, 0, -0.022], [0, 0, 0.024], 0.0088, '#4a3422', b.seg(8));
  return b.build();
};

/** Round shot strapped to its powder bag, cradled by the loader. */
const buildShot = (lod: Lod) => {
  const b = new GeoBuilder(lod);
  b.surf('iron').ball(0.021, '#3b3c41', {}, 2);
  b.surf('linen').loft([{ c: [0, 0, -0.058], a: 0.013, b: 0.013 }, { c: [0, 0, -0.05], a: 0.0195, b: 0.0195 }, { c: [0, 0, -0.012], a: 0.0205, b: 0.0205 }], 9, '#d8cfb8', { ref: [0, 1, 0], caps: true });
  return b.build();
};

/**
 * A Congreve rocket: an iron case with a pointed head, bound beside the end of a long stick that steadies its
 * flight. Lies along +Z with its tail (where the fire comes out) at ROCKET_TAIL.
 */
export const ROCKET_TAIL = 0.07;
export const buildRocket = (lod: Lod = 0) => {
  const b = new GeoBuilder(lod);
  b.surf('wood', 'z').rod([0, -0.0125, -0.42], [0, -0.0125, 0.155], 0.0044, '#a57b48', b.seg(6));
  b.surf('iron', 'z').loft([
    { c: [0, 0, 0.07], a: 0.0085, b: 0.0085 }, { c: [0, 0, 0.074], a: 0.0118, b: 0.0118 }, { c: [0, 0, 0.17], a: 0.0118, b: 0.0118 }, { c: [0, 0, 0.176], a: 0.0142, b: 0.0142, color: '#7b2f26' }, { c: [0, 0, 0.198], a: 0.0105, b: 0.0105 }, { c: [0, 0, 0.222], a: 0.0012, b: 0.0012 },
  ], 10, '#55585f', { ref: [0, 1, 0], caps: true });
  if (lod < 2) for (const z of [0.088, 0.14]) b.surf('iron').loft([{ c: [0, -0.0045, z], a: 0.0135, b: 0.0168 }, { c: [0, -0.0045, z + 0.006], a: 0.0135, b: 0.0168 }], 9, '#33353a', { ref: [0, 1, 0], caps: true });
  return b.build();
};

export const buildFootWeapon = (w: FootWeapon, n: Nation, lod: Lod) => {
  switch (w) {
    case 'musket': return buildMusket(n, lod);
    case 'oldmusket': return buildMusket(n, lod, { plain: true }); // no bayonet: the Landwehr used the butt
    case 'blunderbuss': return buildBlunderbuss(lod);
    case 'pike': return buildPike(lod);
    case 'scythe': return buildScythe(lod);
    case 'rifle': return buildMusket(n, lod, { rifle: FOOT_KIT[n].rifles });
    case 'sword': return buildSword(lod);
    case 'colour': return buildColourPole(n, lod);
    case 'rammer': return buildRammer(lod);
    case 'linstock': return buildLinstock(lod);
    case 'handspike': return buildHandspike(lod);
    case 'shot': return buildShot(lod);
    case 'rocket': return buildRocket(lod);
    case 'oar': return buildOar(lod);
  }
};
