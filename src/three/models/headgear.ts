import * as THREE from 'three';
import { GeoBuilder, Ring, Skin, V3 } from '../core/GeoBuilder';
import type { Surface } from '../materials/surfaces';
import { BAVARIAN_BLUE, BLACK, BRASS, GOLD, STEEL, WHITE } from './palette';
import type { CockedHat } from './uniforms';

/*
 * What the soldiers wear on their heads. Every hat is authored in the head's own space, its
 * origin at the base of the neck, and sits on the brow.
 */

/** Where a hat sits on the head. */
export const BROW = 0.0535;

const hatPeak = (b: GeoBuilder, r = 0.036, reach = 0.02, y = BROW) => {
  b.surf('leather').sheet((u, v) => {
    const t = (u - 0.5) * Math.PI * 0.86;
    const out = r + v * reach * Math.cos(t * 0.92);
    return [Math.sin(t) * (r * 0.96 + v * reach * 0.32), y + 0.002 - v * 0.0085 * Math.cos(t), Math.cos(t) * out];
  }, 10, 2, BLACK, '#2f3a34');
};

/** A metal edging along a peak. */
const peakRim = (b: GeoBuilder, r = 0.036, reach = 0.02, y = BROW) => {
  if (b.lod > 1) return;
  b.surf('brass').sheet((u, v) => {
    const t = (u - 0.5) * Math.PI * 0.86, k = 0.84 + v * 0.19;
    return [Math.sin(t) * (r * 0.96 + k * reach * 0.32), y + 0.0028 - k * 0.0085 * Math.cos(t), Math.cos(t) * (r + k * reach * Math.cos(t * 0.92))];
  }, 10, 1, BRASS);
};

/** The spray of oak leaves that Austrians wore in the field. */
const oakSprig = (b: GeoBuilder, [x, y, z]: V3) => {
  if (b.lod > 1) return;
  b.surf('leaves').limb([x, y, z], [x * 1.16, y + 0.024, z - 0.001], 0.0016, 0.0016, '#4a5b2c');
  for (const [dx, dy, dz, turn] of [[0.001, 0.008, 0.005, 0.7], [0.002, 0.013, -0.005, -0.7], [0.0045, 0.02, 0.004, 0.45], [0.005, 0.025, -0.003, -0.35], [0.006, 0.032, 0, 0]])
    b.ball(1, '#587a35', { p: [x + dx, y + dy, z + dz], s: [0.0022, 0.0068, 0.0046], r: [turn, 0, -0.2] }, 1);
};

/** A crest over the middle of a helmet from brow to nape: how high it stands along the way (0 in front, 1 behind), how thick it is, and the colours of its sides and ridge. */
const helmetCrest = (b: GeoBuilder, o: { y: number; ry: number; rz: number; from: number; to: number; high: (k: number) => number; wide: number; side: string; ridge: string }) => {
  const n = 12;
  const rings = Array.from({ length: n + 1 }, (_, i): Ring => {
    const k = i / n, t = o.from + (o.to - o.from) * k, h = o.high(k) / 2, end = Math.min(1, 0.55 + Math.min(i, n - i) * 0.3);
    return { c: [0, o.y + Math.cos(t) * (o.ry + h), -0.0015 - Math.sin(t) * (o.rz + h)], a: h + 0.0022, b: o.wide * end, fine: i % 2 === 1 };
  });
  b.surf('fur').loft(rings, 8, o.side, { ref: [1, 0, 0], caps: true, ringColors: u => (u > 0.5 ? o.ridge : o.side) });
};

/** A plume of feathers or horsehair, its foot and (if `tip` is given) its top of other colours. */
export const plume = (b: GeoBuilder, at: V3, h: number, color: string, base: string, lean = 0, fat = 1, tip?: string) => {
  b.surf('fur').loft([
    { c: at, a: 0.0032, b: 0.0032, color: base },
    { c: [at[0], at[1] + h * 0.25, at[2]], a: 0.0062 * fat, b: 0.0062 * fat, color: base },
    { c: [at[0] + lean * 0.3, at[1] + h * 0.42, at[2]], a: 0.0074 * fat, b: 0.0074 * fat, color },
    ...(tip ? [{ c: [at[0] + lean * 0.5, at[1] + h * 0.6, at[2]] as V3, a: 0.0076 * fat, b: 0.0076 * fat, color: tip }] : []),
    { c: [at[0] + lean * 0.7, at[1] + h * 0.78, at[2]], a: 0.0068 * fat, b: 0.0068 * fat },
    { c: [at[0] + lean, at[1] + h, at[2]], a: 0.002, b: 0.002 },
  ], 7, color, { caps: true });
};

/** Chinscales hanging from the temples to the point of the chin. */
export const chinscales = (b: GeoBuilder, skin: Skin) => {
  if (b.lod > 1) return;
  b.surf('brass').strap(skin, [[-0.24, 0.053], [-0.2, 0.034], [-0.12, 0.0165], [0, 0.0125], [0.12, 0.0165], [0.2, 0.034], [0.24, 0.053]], 0.0045, 0.002, BRASS, 12);
};

/** French shako: leather crown wider at the top, lozenge plate, tricolour cockade, cords. The Poles wore theirs with a white eagle and cockade. */
export const frenchShako = (b: GeoBuilder, plumeColor: string, tall: boolean, o: { cords?: string; body?: string; eagle?: boolean } = {}) => {
  const y = BROW, body = o.body ?? BLACK;
  b.surf('wool').lathe([
    [0.0345, y - 0.001], [0.0348, y + 0.006, body, 'leather'], [0.0352, y + 0.0062, body, 'wool'], [0.0382, y + 0.04], [0.0418, y + 0.066],
    [0.0422, y + 0.0665, BLACK, 'leather'], [0.0424, y + 0.0755], [0.0405, y + 0.0772], [0.001, y + 0.0745],
  ], 18, body, { p: [0, 0, -0.0015], caps: false });
  hatPeak(b);
  if (o.eagle) {
    if (b.lod < 2) {
      whiteEagle(b, y + 0.029, 0.0372);
      b.surf('paint').ball(0.0066, WHITE, { p: [0, y + 0.056, 0.0392], s: [1, 1, 0.35], r: [-0.12, 0, 0] }, 1);
    }
  } else if (b.lod < 2) {
    b.surf('brass').box(0.0215, 0.0215, 0.0028, BRASS, { p: [0, y + 0.027, 0.0372], r: [-0.12, 0, Math.PI / 4] });
    b.surf('paint').ball(0.0066, '#24408f', { p: [0, y + 0.056, 0.0392], s: [1, 1, 0.35], r: [-0.12, 0, 0] }, 1);
    b.ball(0.0044, WHITE, { p: [0, y + 0.056, 0.0404], s: [1, 1, 0.35], r: [-0.12, 0, 0] }, 1);
    b.ball(0.0023, '#c0272d', { p: [0, y + 0.056, 0.0417], s: [1, 1, 0.35], r: [-0.12, 0, 0] }, 1);
  }
  if (o.cords && b.lod === 0) {
    // White cords looped across the front, with raquettes at the right side.
    b.surf('linen');
    for (let i = 0; i < 10; i++) {
      const pt = (k: number): V3 => { const t = (k / 10 - 0.5) * Math.PI; return [Math.sin(t) * 0.0408, y + 0.054 - 0.021 * Math.cos(t), Math.cos(t) * 0.0402 - 0.0015]; };
      b.rod(pt(i), pt(i + 1), 0.0019, o.cords, 4);
    }
    b.rod([-0.0415, y + 0.054, 0.002], [-0.0435, y + 0.018, 0.004], 0.002, o.cords, 4).ball(0.0046, o.cords, { p: [-0.0438, y + 0.014, 0.004], s: [0.7, 1.2, 1] }, 1);
  }
  const top = y + 0.0755;
  if (tall) plume(b, [0, top - 0.004, 0.035], 0.062, plumeColor, '#c0272d', 0);
  else b.surf('fur').ball(0.0105, plumeColor, { p: [0, top + 0.0065, 0.034] }, 1);
};

/** The Polish eagle in white metal on the front of a hat, wings spread, over a small brass shield. */
const whiteEagle = (b: GeoBuilder, y: number, z: number) => {
  b.surf('brass').box(0.0145, 0.0085, 0.0026, BRASS, { p: [0, y - 0.0125, z - 0.0008], r: [-0.12, 0, 0] });
  b.surf('steel').ball(1, '#eceef0', { p: [0, y, z], s: [0.0048, 0.0088, 0.0026], r: [-0.12, 0, 0] }, 1).ball(0.0032, '#eceef0', { p: [0, y + 0.0095, z + 0.0012] }, 0);
  for (const s of [-1, 1]) b.limb([s * 0.003, y + 0.0015, z], [s * 0.0128, y + 0.0082, z - 0.0022], 0.0068, 0.0022, '#eceef0').limb([s * 0.003, y - 0.002, z], [s * 0.0112, y + 0.0002, z - 0.0018], 0.0052, 0.0022, '#eceef0');
};

/** British 1812 "Belgic" shako: tall false front, brass plate, white cords, plume on the left. */
export const belgicShako = (b: GeoBuilder, plumeColor: string, cords = WHITE) => {
  const y = BROW;
  b.surf('wool').lathe([[0.0348, y - 0.001], [0.0352, y + 0.007, BLACK, 'leather'], [0.0354, y + 0.0072, BLACK, 'wool'], [0.0352, y + 0.0625], [0.034, y + 0.0645], [0.001, y + 0.0645]], 18, BLACK, { p: [0, 0, -0.0015], caps: false });
  // The false front stands well above the crown, rounded at the corners.
  b.surf('wool').sheet((u, v) => {
    const t = (u - 0.5) * Math.PI * 0.94, k = Math.abs(u - 0.5) * 2;
    const h = 0.103 - Math.pow(k, 5) * 0.03;
    return [Math.sin(t) * (0.0365 + v * 0.0005), y + 0.001 + v * h, Math.cos(t) * 0.0372 - 0.001];
  }, 12, 3, BLACK, '#33302b');
  hatPeak(b, 0.0366);
  if (b.lod < 2) {
    b.surf('brass').loft([
      { c: [0, y + 0.03, 0.0372], a: 0.006, b: 0.0022, n: 3 }, { c: [0, y + 0.036, 0.0374], a: 0.0118, b: 0.0026, n: 3 },
      { c: [0, y + 0.054, 0.0374], a: 0.0125, b: 0.0026, n: 3 }, { c: [0, y + 0.0645, 0.0372], a: 0.0075, b: 0.0022, n: 3 },
    ], 8, BRASS, { caps: true });
    b.surf('linen');
    const n = b.lod === 0 ? 10 : 5;
    for (let i = 0; i < n; i++) {
      const pt = (k: number): V3 => { const t = (k / n - 0.5) * Math.PI * 0.9; return [Math.sin(t) * 0.0385, y + 0.036 - 0.018 * Math.cos(t), Math.cos(t) * 0.0392 - 0.001]; };
      b.rod(pt(i), pt(i + 1), b.lod === 0 ? 0.0019 : 0.0026, cords, 4);
    }
    b.ball(0.0048, cords, { p: [-0.0402, y + 0.018, 0.004], s: [0.7, 1.4, 1] }, 1);
    b.surf('leather').ball(0.0068, BLACK, { p: [0.0345, y + 0.079, 0.0165], s: [0.6, 1, 0.8] }, 1); // cockade
  }
  plume(b, [0.0358, y + 0.084, 0.0165], 0.05, plumeColor, '#b3261e', 0.002);
};

/** The rifles' stovepipe shako with its green tuft and silver bugle horn; the Lusitanian Legion's had an oval plate, a lettered band and a cockade instead, and the Swedish horse artillery's three crowns on a low plate and a feather at the left. */
export const stovepipe = (b: GeoBuilder, plumeColor: string, o: { plate?: string | null; cockade?: string[]; tip?: string; crowns?: string } = {}) => {
  const y = BROW;
  b.surf('wool').lathe([[0.0348, y - 0.001], [0.0352, y + 0.007, BLACK, 'leather'], [0.0355, y + 0.0072, BLACK, 'wool'], [0.0362, y + 0.086], [0.035, y + 0.088], [0.001, y + 0.087]], 18, BLACK, { p: [0, 0, -0.0015], caps: false });
  hatPeak(b);
  if (o.crowns) {
    // The plate rises to a point in the middle.
    const at = (u: number, v: number, out = 0): V3 => { const a = (u - 0.5) * 2, r = 0.0372 + out, k = Math.abs(u - 0.5) * 2; return [Math.sin(a) * r, y + 0.0065 + v * (0.0075 + 0.0225 * Math.pow(1 - k, 1.25)), Math.cos(a) * r - 0.0015]; };
    if (b.lod === 2) b.surf('brass').box(0.038, 0.0205, 0.006, o.crowns, { p: [0, y + 0.0165, 0.0345] });
    else b.surf('brass').sheet((u, v) => at(u, v), 10, 2, o.crowns);
    if (b.lod === 0) for (const [u, v] of [[0.5, 0.68], [0.4, 0.42], [0.6, 0.42]]) b.surf('iron').ball(1, '#6b4d1c', { p: at(u, v, 0.0004), s: [0.0024, 0.002, 0.0012] }, 1);
    if (b.lod < 2) b.surf('linen').ball(1, '#b3242c', { p: [0.0352, y + 0.081, 0.004], s: [0.0034, 0.005, 0.0044] }, 1);
    return plume(b, [0.0335, y + 0.081, 0.004], 0.07, plumeColor, plumeColor, 0.002, 1.15);
  }
  if (o.plate) {
    if (b.lod < 2) {
      b.surf('brass').lathe([[0.0362, y + 0.0085], [0.0366, y + 0.0095], [0.0367, y + 0.0165], [0.0363, y + 0.0175]], 18, o.plate, { p: [0, 0, -0.0015], caps: false });
      b.ball(1, o.plate, { p: [0, y + 0.0405, 0.0344], s: [0.0112, 0.0148, 0.0032] }, 2).ball(1, GOLD, { p: [0, y + 0.0405, 0.0372], s: [0.0052, 0.0078, 0.0016] }, 1);
      if (b.lod === 0) for (const x of [-0.0105, 0, 0.0105]) b.surf('iron').box(0.0036, 0.0048, 0.0012, '#5d4a26', { p: [x, y + 0.013, Math.sqrt(0.0372 ** 2 - x * x) - 0.0012] }); // the initials L.L.L.
      b.surf('paint');
      o.cockade?.forEach((c, i) => b.ball(1, c, { p: [0, y + 0.0735, 0.0345 + i * 0.0012], s: [0.0078 - i * 0.0034, 0.0078 - i * 0.0034, 0.0026] }, 1));
    }
    return plume(b, [0, y + 0.0815, 0.0325], 0.056, plumeColor, plumeColor, 0, 1.1, o.tip);
  }
  if (b.lod < 2) {
    b.surf('steel').add(new THREE.TorusGeometry(0.0068, 0.0017, 4, 10, Math.PI * 1.35), STEEL, { p: [0, y + 0.042, 0.0358], r: [0, 0, 0.8] });
    b.surf('linen').rod([-0.0365, y + 0.075, 0.004], [-0.038, y + 0.034, 0.006], 0.0018, '#3f7a4c', 4);
  }
  b.surf('fur').ball(1, plumeColor, { p: [0, y + 0.097, 0.0325], s: [0.0085, 0.0155, 0.0085] }, 1);
};

/** Cords looped across the front of a shako of this radius, hanging in a tassel at the right; plaited of two colours if `other` is given. */
const shakoCords = (b: GeoBuilder, color: string, r: number, y: number, drop = 0.021, hang = 0.04, other = color) => {
  if (b.lod > 1) return;
  const n = b.lod === 0 ? 10 : 5;
  b.surf('linen');
  for (let i = 0; i < n; i++) {
    const pt = (k: number): V3 => { const t = (k / n - 0.5) * Math.PI; return [Math.sin(t) * r, y - drop * Math.cos(t), Math.cos(t) * r - 0.0015]; };
    b.rod(pt(i), pt(i + 1), b.lod === 0 ? 0.002 : 0.0027, i % 2 ? other : color, 4);
  }
  b.rod([-r, y, 0.002], [-r - 0.0025, y - hang, 0.004], 0.0021, color, 4).ball(0.0048, color, { p: [-r - 0.0028, y - hang - 0.004, 0.004], s: [0.7, 1.5, 1] }, 1);
};

/** Prussian shako under its black oilskin cover, showing only the white and black pompon. */
export const oilskinShako = (b: GeoBuilder) => {
  const y = BROW, skin = '#232326';
  b.surf('leather').lathe([
    [0.0348, y - 0.001], [0.0355, y + 0.006], [0.0364, y + 0.026], [0.0398, y + 0.049], [0.0434, y + 0.0585], [0.0438, y + 0.0635], [0.041, y + 0.0665], [0.001, y + 0.0655],
  ], 18, skin, { p: [0, 0, -0.0015], caps: false });
  hatPeak(b);
  if (b.lod === 0) for (const t of [-1.1, 1.1, Math.PI]) b.limb([Math.sin(t) * 0.036, y + 0.008, Math.cos(t) * 0.036 - 0.0015], [Math.sin(t) * 0.0412, y + 0.054, Math.cos(t) * 0.0412 - 0.0015], 0.0022, 0.0022, '#34343a'); // seams
  if (b.lod < 2) {
    // The drawn-in rim, the plate showing through at the front, and the tapes that close the cover behind.
    b.surf('leather').lathe([[0.0431, y + 0.0555], [0.0446, y + 0.0575], [0.0444, y + 0.0605], [0.0436, y + 0.0615]], 18, '#2d2d32', { p: [0, 0, -0.0015], caps: false });
    b.ball(1, '#252528', { p: [0, y + 0.03, 0.0344], s: [0.0165, 0.0175, 0.0032], r: [-0.13, 0, 0] }, 2);
  }
  if (b.lod === 0) {
    b.surf('linen');
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.limb([s * 0.0055, y + 0.011 + i * 0.0115, -0.0375 - i * 0.001], [-s * 0.0055, y + 0.0195 + i * 0.0115, -0.0384 - i * 0.0011], 0.0017, 0.0017, '#6d6a62');
    for (const s of [-1, 1]) b.limb([0, y + 0.0095, -0.0378], [s * 0.0078, y + 0.0005, -0.0385], 0.0021, 0.0017, '#6d6a62');
  }
  b.surf('fur').ball(1, WHITE, { p: [0, y + 0.0695, 0.0355], s: [0.0084, 0.0072, 0.0072] }, 1);
  if (b.lod < 2) b.ball(1, BLACK, { p: [0, y + 0.0785, 0.0355], s: [0.0068, 0.0062, 0.006] }, 1);
};

/** The hussars' tall felt shako, bearing a silver skull over crossed bones or, on a loop of lace, a cockade (its colours from the rim inwards). */
export const hussarShako = (b: GeoBuilder, o: { plume: string; base?: string; cords: string; body?: string; cockade?: string[] }) => {
  const y = BROW, body = o.body ?? BLACK;
  b.surf('wool').lathe([
    [0.0346, y - 0.001], [0.035, y + 0.006, BLACK, 'leather'], [0.0353, y + 0.0062, body, 'wool'], [0.0368, y + 0.04], [0.0396, y + 0.07],
    [0.04, y + 0.0705, BLACK, 'leather'], [0.0402, y + 0.078], [0.0384, y + 0.08], [0.001, y + 0.077],
  ], 18, BLACK, { p: [0, 0, -0.0015], caps: false });
  hatPeak(b);
  if (o.cockade) {
    if (b.lod < 2) {
      b.surf('paint');
      o.cockade.forEach((c, i) => b.ball(0.0072 - i * 0.0026, c, { p: [0, y + 0.0555, 0.0378 + i * 0.0012], s: [1, 1, 0.35], r: [-0.09, 0, 0] }, 1));
      b.surf('linen').limb([-0.0022, y + 0.053, 0.0392], [-0.0022, y + 0.0275, 0.0372], 0.0026, 0.0018, o.cords).limb([0.0022, y + 0.053, 0.0392], [0.0022, y + 0.0275, 0.0372], 0.0026, 0.0018, o.cords)
        .surf('brass').ball(0.0032, BRASS, { p: [0, y + 0.0262, 0.0374] }, 0);
    }
  } else if (b.lod < 2) {
    const z = 0.0362, bone = '#eceef0';
    b.surf('steel').rod([-0.0135, y + 0.0165, z - 0.003], [0.0135, y + 0.0265, z - 0.003], 0.002, bone, 5).rod([0.0135, y + 0.0165, z - 0.003], [-0.0135, y + 0.0265, z - 0.003], 0.002, bone, 5);
    b.ball(1, bone, { p: [0, y + 0.0365, z], s: [0.0092, 0.0088, 0.0042] }, 1).box(0.0095, 0.0068, 0.0052, bone, { p: [0, y + 0.0282, z + 0.0005] });
    if (b.lod === 0) b.surf('plain').ball(1, BLACK, { p: [-0.0035, y + 0.0355, z + 0.0036], s: [0.0022, 0.0024, 0.0012] }, 0).ball(1, BLACK, { p: [0.0035, y + 0.0355, z + 0.0036], s: [0.0022, 0.0024, 0.0012] }, 0);
  }
  shakoCords(b, o.cords, 0.0408, y + 0.066, 0.016, 0.05);
  plume(b, [0, y + 0.0745, 0.0345], 0.075, o.plume, o.base ?? BLACK, 0);
};

/** Russian kiwer of 1812: flaring to a wide crown that dips front and back between high sides. */
export const kiwer = (b: GeoBuilder, o: { plume: string; tall: boolean; cords: string }) => {
  const y = BROW;
  const top = (t: number) => y + 0.0595 + 0.0165 * Math.sin(t) ** 2;
  const wide = (v: number) => 0.0349 + 0.0106 * Math.pow(v, 1.5);
  const wall = (v0: number, v1: number, out: number) => (u: number, v: number): V3 => {
    const t = u * Math.PI * 2, k = v0 + (v1 - v0) * v, r = wide(k) + out;
    return [Math.sin(t) * r, y - 0.001 + (top(t) - y + 0.001) * k, Math.cos(t) * r - 0.0015];
  };
  b.surf('wool').sheet(wall(0, 1, 0), 20, 4, BLACK);
  b.surf('leather').sheet(wall(0, 0.1, 0.0007), 20, 1, BLACK).sheet(wall(0.88, 1.02, 0.0007), 20, 1, BLACK);
  // The crown, sunk between the sides.
  b.sheet((u, v) => { const t = u * Math.PI * 2, r = wide(1) * (1 - v); return [Math.sin(t) * r, top(t) - 0.0015 - (top(t) - y - 0.0535) * Math.sin(v * Math.PI / 2), Math.cos(t) * r - 0.0015]; }, 20, 2, '#33302b');
  hatPeak(b);
  if (b.lod < 2) {
    // A brass grenade with its flame, and the black and orange cockade.
    b.surf('brass').ball(1, BRASS, { p: [0, y + 0.0205, 0.0362], s: [0.0072, 0.0072, 0.0034] }, 1).cone(0.0062, 0.015, 6, BRASS, { p: [0, y + 0.0325, 0.0374], s: [1, 1, 0.45], r: [0.12, 0, 0] });
    b.surf('paint').ball(1, '#c27a2c', { p: [0, y + 0.0505, 0.0421], s: [0.0066, 0.0066, 0.0024], r: [-0.15, 0, 0] }, 1).ball(1, BLACK, { p: [0, y + 0.0505, 0.0433], s: [0.004, 0.004, 0.0024], r: [-0.15, 0, 0] }, 1);
  }
  shakoCords(b, o.cords, 0.0442, y + 0.056, 0.02, 0.052);
  if (o.tall) plume(b, [0, y + 0.0565, 0.0415], 0.092, o.plume, o.plume === BLACK ? BLACK : WHITE, 0);
  else b.surf('fur').ball(1, o.plume, { p: [0, y + 0.067, 0.0405], s: [0.0088, 0.0112, 0.0085] }, 1);
};

/** A guardsman's bearskin: shaggy fur over a stamped plate, looped cords and (but for the Saxons) a plume at the left. The Poles' bore a white eagle; theirs and the Danes' had a peak. The Danes' had a cloth bag down the back, and the Neapolitans' no plate, but a badge on the patch behind. */
export const bearskin = (b: GeoBuilder, o: { plume?: string; cords: string; plate: string | null; patch?: string; eagle?: boolean; peak?: boolean; tip?: string; badge?: string; bag?: [string, string] }) => {
  const y = BROW, fur = '#211d1b';
  const rings: [number, number][] = [[-0.003, 0.0362], [0.016, 0.0406], [0.044, 0.0442], [0.074, 0.0446], [0.096, 0.039], [0.1085, 0.0246], [0.1135, 0.003]];
  b.surf('fur').loft(rings.map(([h, r]) => ({ c: [0, y + h, -0.0015 + h * 0.03] as V3, a: r, b: r * 1.03 })), 16, fur, { caps: true });
  if (b.lod === 0) {
    // Tufts that break up the outline.
    for (let i = 0; i < 64; i++) {
      const a = i * 2.39996, h = 0.006 + ((i * 0.7549) % 1) * 0.094;
      if (o.plate && h < 0.056 && Math.cos(a) > 0.7) continue; // clear of the plate
      const k = rings.findIndex(q => q[0] >= h), [h0, r0] = rings[k - 1], [h1, r1] = rings[k], r = r0 + (r1 - r0) * ((h - h0) / (h1 - h0));
      if (o.bag && Math.cos(a) < 0 && Math.abs(Math.sin(a) * r) < 0.026) continue; // nor under the bag
      b.cone(0.0052, 0.017, 4, i % 3 ? fur : '#312a27', { p: [Math.sin(a) * r, y + h - 0.004, -0.0015 + h * 0.03 + Math.cos(a) * r * 1.03], s: [1, 1, 0.55], r: [Math.PI + 0.14, a, 0] });
    }
  }
  if (b.lod < 2 && o.plate) {
    // The plate: an arched sheet of metal, with a raised eagle or crown.
    b.surf('brass').sheet((u, v) => {
      const t = (u - 0.5) * 1.5, k = Math.abs(u - 0.5) * 2, h = 0.047 * (1 - Math.pow(k, 2.4) * 0.72);
      const r = 0.0392 + v * 0.0062;
      return [Math.sin(t) * r, y + 0.001 + v * h, Math.cos(t) * r * 1.03 + 0.0018];
    }, 8, 3, o.plate);
    const crest = o.eagle ? '#eceef0' : GOLD;
    if (o.eagle) b.surf('steel');
    b.ball(1, crest, { p: [0, y + 0.0215, 0.0452], s: [0.0058, 0.0092, 0.0024], r: [-0.12, 0, 0] }, 1);
    for (const s of [-1, 1]) b.limb([s * 0.003, y + 0.0235, 0.0455], [s * 0.0135, y + 0.029, 0.0432], 0.0052, 0.0022, crest);
  }
  if (b.lod < 2 && o.patch) {
    // The cloth crown patch behind, with its cross of lace or a flaming grenade.
    b.surf('wool').ball(1, o.patch, { p: [0, y + 0.0885, -0.0402], s: [0.0165, 0.0165, 0.0058], r: [0.46, 0, 0] }, 1);
    if (o.badge) b.surf('linen').ball(1, o.badge, { p: [0, y + 0.0862, -0.0452], s: [0.0062, 0.0062, 0.0026], r: [0.46, 0, 0] }, 1).cone(0.0052, 0.0125, 5, o.badge, { p: [0, y + 0.0965, -0.0418], s: [1, 1, 0.42], r: [0.46, 0, 0] });
    else b.surf('linen').box(0.027, 0.0036, 0.003, o.cords, { p: [0, y + 0.0905, -0.0456], r: [0.46, 0, 0] }).box(0.0036, 0.027, 0.003, o.cords, { p: [0, y + 0.0905, -0.0456], r: [0.46, 0, 0] });
  }
  if (o.bag) {
    // The bag, hanging from the crown down the back, piped round its edge and ending in a tassel.
    const [cloth, piping] = o.bag;
    const at = (u: number, v: number, out: number, wide = 1): V3 => { const w = (0.0205 - 0.0155 * v * v) * wide, x = (u - 0.5) * 2 * w; return [x, y + 0.108 - v * 0.084, -0.029 - Math.sin(Math.min(1, v * 2.6) * Math.PI / 2) * 0.021 + v * 0.0035 + x * x * 9 - out]; };
    if (b.lod < 2) b.surf('linen').sheet((u, v) => at(u, v, 0, 1.14), 3, 6, piping);
    b.surf('wool').sheet((u, v) => at(u, v * 0.985, 0.0013), 3, 6, cloth);
    if (b.lod < 2) b.surf('linen').ball(1, piping, { p: [0, y + 0.0185, -0.0478], s: [0.0046, 0.0078, 0.0046] }, 1);
  }
  if (o.eagle || o.peak) hatPeak(b, 0.0385, 0.0155);
  shakoCords(b, o.cords, 0.0478, y + 0.081, 0.015, 0.052);
  if (o.plume) plume(b, [0.0438, y + 0.054, 0.009], 0.086, o.plume, o.plume, 0.004, 1.15, o.tip);
};

/** The Prussian shako uncovered: the Guard's star and tall black bush, or a sergeant's cockade and black and white plume. */
export const guardShako = (b: GeoBuilder, o: { plume: string; tall: boolean; cords: string }) => {
  const y = BROW;
  b.surf('wool').lathe([
    [0.0346, y - 0.001], [0.0352, y + 0.006, BLACK, 'leather'], [0.0355, y + 0.0062, BLACK, 'wool'], [0.0364, y + 0.026], [0.0396, y + 0.049], [0.0428, y + 0.058],
    [0.043, y + 0.0585, o.cords, 'linen'], [0.0434, y + 0.0655], [0.0428, y + 0.066, BLACK, 'leather'], [0.0405, y + 0.0685], [0.001, y + 0.0665],
  ], 18, BLACK, { p: [0, 0, -0.0015], caps: false });
  hatPeak(b);
  if (b.lod < 2) {
    const z = 0.0368, c = y + 0.0315;
    if (o.tall) {
      b.surf('brass');
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, h = i % 2 ? 0.0105 : 0.0145; b.cone(0.0046, h, 4, BRASS, { p: [Math.sin(a) * h * 0.52, c + Math.cos(a) * h * 0.52, z + Math.cos(a) * 0.0011], r: [0, 0, -a], s: [1, 1, 0.42] }); }
      b.ball(1, WHITE, { p: [0, c, z + 0.0012], s: [0.0052, 0.0052, 0.0026] }, 1).surf('iron').ball(1, BLACK, { p: [0, c, z + 0.0028], s: [0.003, 0.0036, 0.0018] }, 1);
    } else b.surf('paint').ball(1, BLACK, { p: [0, c, z], s: [0.0102, 0.0102, 0.003], r: [-0.12, 0, 0] }, 1).ball(1, WHITE, { p: [0, c, z + 0.0014], s: [0.0068, 0.0068, 0.0028], r: [-0.12, 0, 0] }, 1).ball(1, BLACK, { p: [0, c, z + 0.003], s: [0.0034, 0.0034, 0.0022], r: [-0.12, 0, 0] }, 1);
  }
  if (o.tall) shakoCords(b, o.cords, 0.0418, y + 0.052, 0.012, 0.05);
  b.surf('fur').ball(1, WHITE, { p: [0, y + 0.0695, 0.0355], s: [0.0078, 0.0072, 0.007] }, 1);
  if (o.tall) plume(b, [0, y + 0.068, 0.0355], 0.098, o.plume, o.plume, 0, 1.45);
  else plume(b, [0, y + 0.068, 0.0355], 0.07, WHITE, BLACK, 0);
};

/** The Pavlovsky Grenadiers' mitre: a tall brass front before a red cloth bag, on a white band. */
export const mitre = (b: GeoBuilder, pompon: string) => {
  const y = BROW, red = '#b22f26';
  b.surf('wool').lathe([
    [0.0352, y - 0.003, WHITE], [0.0362, y + 0.0125, WHITE], [0.0356, y + 0.013, red], [0.0342, y + 0.034], [0.0282, y + 0.056], [0.0185, y + 0.0755], [0.0062, y + 0.0905], [0.001, y + 0.0915],
  ], 18, red, { p: [0, 0, -0.0015], caps: false });
  if (b.lod < 2) {
    b.surf('linen');
    for (const a of [Math.PI, Math.PI * 0.62, -Math.PI * 0.62]) {
      const at = (r: number, h: number): V3 => [Math.sin(a) * r, y + h, Math.cos(a) * r - 0.0015];
      b.limb(at(0.0358, 0.014), at(0.0348, 0.034), 0.0026, 0.0022, WHITE).limb(at(0.0348, 0.034), at(0.0288, 0.056), 0.0026, 0.0022, WHITE).limb(at(0.0288, 0.056), at(0.0068, 0.0905), 0.0026, 0.0022, WHITE);
    }
    b.surf('brass'); // flaming grenades round the band
    for (const a of [Math.PI, Math.PI * 0.6, -Math.PI * 0.6]) b.ball(1, BRASS, { p: [Math.sin(a) * 0.0366, y + 0.004, Math.cos(a) * 0.0366 - 0.0015], s: [0.0038, 0.0038, 0.0038] }, 0).ball(1, BRASS, { p: [Math.sin(a) * 0.037, y + 0.0092, Math.cos(a) * 0.037 - 0.0015], s: [0.0024, 0.0042, 0.0024] }, 0);
  }
  // The front plate, arched to a blunt point and leaning back a little.
  const face = (u: number, v: number, out: number): V3 => {
    const t = (u - 0.5) * Math.PI * 1.02, k = Math.abs(u - 0.5) * 2, h = 0.108 * Math.pow(1 - Math.pow(k, 1.75), 0.8) + 0.012;
    const g = v * h, r = 0.0374 + out - Math.pow(g / 0.12, 2) * 0.005;
    return [Math.sin(t) * r, y - 0.002 + g, Math.cos(t) * r + 0.0002 - Math.pow(g / 0.12, 2) * 0.008];
  };
  b.surf('brass').sheet((u, v) => face(u, v, 0), 18, 6, BRASS, '#6d5a34');
  if (b.lod < 2) {
    // Stamped rim and the double-headed eagle.
    const rim = Array.from({ length: 15 }, (_, i) => face(0.04 + (i / 14) * 0.92, 0.965, 0.0006));
    for (let i = 0; i < 14; i++) b.limb(rim[i], rim[i + 1], 0.0034, 0.003, GOLD);
    const at = (x: number, h: number): V3 => face(0.5 + x / 0.118, h / 0.12, 0.0016), dark = '#7d5a22';
    b.ball(1, dark, { p: at(0, 0.046), s: [0.0072, 0.0145, 0.0024], r: [-0.05, 0, 0] }, 1);
    for (const s of [-1, 1]) {
      for (const [x, h] of [[0.021, 0.07], [0.0235, 0.059], [0.0215, 0.048]]) b.limb(at(s * 0.004, 0.052), at(s * x, h), 0.0066, 0.0026, dark);
      b.limb(at(s * 0.0015, 0.057), at(s * 0.0068, 0.0725), 0.005, 0.003, dark).limb(at(s * 0.003, 0.035), at(s * 0.0095, 0.024), 0.0042, 0.0024, dark);
    }
    b.ball(1, dark, { p: at(0, 0.0845), s: [0.0056, 0.0046, 0.0026] }, 1);
  }
  b.surf('fur').ball(1, pompon, { p: [0, y + 0.113, 0.0225], s: [0.0092, 0.0105, 0.0088] }, 1);
  if (b.lod < 2) b.ball(1, red, { p: [0, y + 0.1205, 0.0225], s: [0.0056, 0.0062, 0.0054] }, 1);
};

/** A peaked field cap: soft cloth crown over a coloured band. The Landwehr's bears a cross of white metal. */
export const fieldCap = (b: GeoBuilder, crown: string, band: string, cross = false) => {
  const y = BROW;
  b.surf('wool').lathe([
    [0.0346, y - 0.003], [0.0354, y - 0.0025, band], [0.0358, y + 0.0135], [0.0362, y + 0.0138, crown], [0.0425, y + 0.0245], [0.0432, y + 0.0285, band], [0.0428, y + 0.0305, crown], [0.036, y + 0.034], [0.001, y + 0.0345],
  ], 18, band, { p: [0, 0, -0.0015], caps: false });
  hatPeak(b, 0.0362, 0.017, y - 0.001);
  if (cross) {
    b.surf('steel');
    for (const [w, h] of [[0.0165, 0.0052], [0.0052, 0.0165]]) b.box(w, h, 0.0034, '#f2f3f5', { p: [0, y + 0.0212, 0.0392], r: [0.16, 0, 0] });
  }
  if (b.lod < 2) b.surf('paint').ball(1, BLACK, { p: [0, y + 0.0055, 0.0344], s: [0.0052, 0.0052, 0.002] }, 1).ball(1, WHITE, { p: [0, y + 0.0055, 0.0356], s: [0.0026, 0.0026, 0.0014] }, 1);
};

/** The marines' round hat: black lacquer, a white band and a brim turned up at the sides, with a plume at the left. */
export const roundHat = (b: GeoBuilder, plumeColor: string) => {
  const y = BROW - 0.0015;
  b.surf('leather').lathe([[0.0352, y], [0.0362, y + 0.0035], [0.0352, y + 0.03], [0.0362, y + 0.053], [0.0345, y + 0.0562], [0.001, y + 0.0572]], 20, BLACK, { p: [0, 0, -0.0015], caps: false });
  b.surf('leather').sheet((u, v) => {
    const t = u * Math.PI * 2, r = 0.0348 + v * 0.0215, side = Math.pow(Math.abs(Math.sin(t)), 2);
    return [Math.sin(t) * r, y + 0.0015 + v * v * (0.0125 * side - 0.0035), Math.cos(t) * r - 0.0015];
  }, 22, 3, BLACK, '#2c2a26');
  if (b.lod < 2) {
    b.surf('linen').lathe([[0.0364, y + 0.0045], [0.0361, y + 0.0125]], 20, WHITE, { p: [0, 0, -0.0015], caps: false });
    b.surf('paint').ball(0.0062, '#141311', { p: [0.0368, y + 0.032, 0.004], s: [0.35, 1, 1] }, 1);
  }
  plume(b, [0.0382, y + 0.03, 0.004], 0.062, plumeColor, '#b3261e', 0.004);
};

/** The horse artillery's Tarleton helmet: a leather skull, a wound turban and a bearskin crest from front to back. Catalan light infantry wore its like, and so did the horse of Portugal and Denmark. */
export const tarleton = (b: GeoBuilder, plumeColor: string, band = '#27365e', fur = '#2b2622', base = '#b3261e', tip?: string) => {
  const y = BROW;
  b.surf('leather').lathe([[0.0352, y - 0.004], [0.0366, y + 0.006], [0.0355, y + 0.022], [0.0295, y + 0.0365], [0.0165, y + 0.0455], [0.001, y + 0.0475]], 18, BLACK, { p: [0, 0, -0.0015], caps: false });
  hatPeak(b, 0.0362, 0.022);
  if (b.lod < 2) {
    b.surf('wool').lathe([[0.0368, y + 0.0015], [0.0398, y + 0.0065], [0.0392, y + 0.0125], [0.0362, y + 0.0165]], 18, band, { p: [0, 0, -0.0015], caps: false });
    b.surf('brass').box(0.03, 0.0052, 0.002, BRASS, { p: [0, y + 0.021, 0.0342], r: [-0.25, 0, 0] });
  }
  // The crest arches from the brow to the nape.
  const crest = Array.from({ length: 9 }, (_, i) => {
    const t = -0.62 + (i / 8) * 1.35 * Math.PI * 0.62, end = Math.min(i, 8 - i) / 2.2;
    return { c: [0, y + 0.012 + Math.cos(t) * 0.0445, -Math.sin(t) * 0.0475 - 0.0015] as V3, a: 0.0072 + 0.0042 * Math.min(1, end), b: 0.0072 + 0.0062 * Math.min(1, end) };
  });
  b.surf('fur').loft(crest, 8, fur, { ref: [1, 0, 0], caps: true });
  plume(b, [0.0385, y + 0.012, 0.004], 0.07, plumeColor, base, 0.003, 1, tip);
};

/** A cocked hat edged with lace, worn athwart or (by the British) fore-and-aft. */
export const bicorne = (b: GeoBuilder, hat: CockedHat, lace: string | null) => {
  const at = b.mark(), y = BROW + 0.004;
  const edge = (u: number) => { const k = Math.abs(u - 0.5) * 2; return 0.052 * (1 - Math.pow(k, 2.6)) + 0.006; };
  for (const s of [-1, 1]) {
    b.surf('wool').sheet((u, v) => {
      const k = (u - 0.5) * 2, h = edge(u);
      const bulge = 0.0345 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(k), 2.4))) * (1 - v * 0.8) + 0.0025;
      return [k * 0.066, y - 0.004 * (1 - Math.abs(k)) - Math.pow(Math.abs(k), 2) * 0.006 + v * h, s * bulge];
    }, 14, 4, BLACK);
    if (lace && b.lod < (hat.broad ? 2 : 1)) {
      const n = b.lod === 0 ? 12 : 7;
      b.surf(lace === GOLD ? 'brass' : 'linen');
      for (let i = 0; i < n; i++) {
        const pt = (j: number): V3 => { const u = j / n, k = (u - 0.5) * 2; return [k * 0.066, y - Math.pow(Math.abs(k), 2) * 0.006 + edge(u), s * 0.0085]; };
        b.rod(pt(i), pt(i + 1), hat.broad ? 0.0023 : 0.0014, lace, 4);
      }
    }
  }
  const [rim, ...rest] = hat.cockade;
  b.surf('paint').ball(0.0085, rim, { p: [0.02, y + 0.034, 0.0145], s: [1, 1, 0.3] }, 1);
  if (b.lod < 2) rest.forEach((c, i) => b.ball(i ? 0.0032 : 0.0055, c, { p: [0.02, y + 0.034, i ? 0.0175 : 0.0163], s: [1, 1, 0.3] }, 1));
  if (b.lod < 2) b.surf('brass').limb([0.02, y + 0.034, 0.0165], [0.0125, y + 0.004, 0.034], 0.0035, 0.002, GOLD);
  if (hat.loop && b.lod < 2) b.surf(hat.loop === GOLD ? 'brass' : 'linen').limb([0.0202, y + 0.03, 0.0158], [0.0215, y + 0.0105, 0.0142], 0.0046, 0.0018, hat.loop);
  if (hat.pompon) {
    const [wool, middle] = hat.pompon;
    b.surf('fur').ball(1, wool, { p: [0.02, y + 0.0565, 0.0115], s: [0.0105, 0.0098, 0.0082] }, 1);
    if (b.lod < 2) b.ball(1, middle, { p: [0.02, y + 0.0575, 0.0168], s: [0.0056, 0.0054, 0.004] }, 1);
  }
  if (hat.plume) {
    const h = hat.tall ? 0.088 : 0.055, fat = hat.tall ? 1.2 : 1;
    plume(b, [0.02, y + 0.04, 0.0125], h, hat.plume, hat.base ?? hat.plume, 0.004, fat);
    if (hat.tip) plume(b, [0.0225, y + 0.04 + h * 0.6, 0.0125], h * 0.48, hat.tip, hat.tip, 0.002, 1.36);
  }
  if (hat.foreAft) b.place(at, { r: [0, -Math.PI / 2 + 0.12, 0] });
};

/** The Polish cap: a black turban, a brass sunburst, and a waisted crown spreading to a square top set corner to the front. The lancers' is of coloured cloth with a plume; the infantry's of black felt, corded, with a white eagle. */
export const czapka = (b: GeoBuilder, o: { cloth: string; plume: string; cords?: string; tall?: boolean; /** The piping, plate and cords of a cavalryman's, and the top of his plume. */ piping?: string; plate?: string; lines?: string; tip?: string }) => {
  const y = BROW, ref: V3 = [1, 0, 1], foot = !!o.cords, edge = foot ? '#3d3932' : o.piping ?? WHITE;
  b.surf('leather').lathe([[0.035, y - 0.002], [0.0358, y + 0.004], [0.036, y + 0.026], [0.0335, y + 0.029]], 18, BLACK, { p: [0, 0, -0.0015], caps: false });
  b.surf('wool').loft([
    { c: [0, y + 0.0275, -0.0015], a: 0.0325, b: 0.0325, n: 2.4 }, { c: [0, y + 0.042, -0.0015], a: 0.0298, b: 0.0298, n: 3 }, { c: [0, y + 0.062, -0.0015], a: 0.0345, b: 0.0345, n: 5 },
    { c: [0, y + 0.0815, -0.0015], a: 0.0425, b: 0.0425, n: 8 }, { c: [0, y + 0.084, -0.0015], a: 0.0425, b: 0.0425, n: 8, color: edge },
  ], 24, o.cloth, { ref, caps: true });
  // Peak.
  b.surf('leather').sheet((u, v) => { const t = (u - 0.5) * Math.PI * 0.86, r = 0.0362 + v * 0.02 * Math.cos(t * 0.92); return [Math.sin(t) * (0.0348 + v * 0.0062), y + 0.001 - v * 0.0085 * Math.cos(t), Math.cos(t) * r]; }, 10, 2, BLACK, '#2f3a34');
  if (b.lod < 2) {
    // Lace round the band and up the four edges, and a rayed plate at the front.
    if (!foot) b.surf('linen').lathe([[0.0362, y + 0.0235], [0.0364, y + 0.0275]], 18, WHITE, { p: [0, 0, -0.0015], caps: false });
    if (!foot) for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2, at = (r: number, h: number): V3 => [Math.sin(a) * r, y + h, Math.cos(a) * r - 0.0015]; b.limb(at(0.0365, 0.044), at(0.0445, 0.062), 0.0032, 0.0028, edge).limb(at(0.0445, 0.062), at(0.0565, 0.0815), 0.0032, 0.0028, edge); }
    b.surf(o.plate ? 'steel' : 'brass');
    for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * Math.PI * 0.96; b.cone(0.0042, 0.0165, 4, o.plate ?? BRASS, { p: [Math.sin(a) * 0.0105, y + 0.0215 + Math.cos(a) * 0.0105, 0.0372 + Math.cos(a) * 0.0012], r: [0.06, 0, -a], s: [1, 1, 0.4] }); }
    if (!foot) (o.plate ? b.surf('brass') : b).ball(1, o.plate ? GOLD : '#e6dfc9', { p: [0, y + 0.0205, 0.0375], s: [0.0072, 0.0072, 0.003] }, 1);
  }
  // Cords looped from corner to corner, with a tassel at the right.
  const n = b.lod === 0 ? 5 : 3, corner = (a: number, k: number): V3 => { const r = 0.0545 - 0.012 * Math.sin(k * Math.PI), t = a + (k * Math.PI) / 2; return [Math.sin(t) * r, y + 0.079 - 0.026 * Math.sin(k * Math.PI), Math.cos(t) * r - 0.0015]; };
  const loops = (color: string) => {
    b.surf('linen');
    for (const a of [-Math.PI / 2, 0]) for (let i = 0; i < n; i++) b.rod(corner(a, i / n), corner(a, (i + 1) / n), b.lod === 0 ? 0.0019 : 0.0027, color, 4);
    b.rod([-0.056, y + 0.079, -0.0015], [-0.0535, y + 0.029, 0.004], 0.002, color, 4).ball(0.0046, color, { p: [-0.053, y + 0.024, 0.004], s: [0.8, 1.5, 0.8] }, 1);
  };
  if (!foot) {
    if (o.lines && b.lod < 2) loops(o.lines);
    return plume(b, [0.0405, y + 0.064, 0.008], 0.094, o.plume, o.plume, 0.004, 1.15, o.tip);
  }
  if (b.lod < 2) {
    b.surf('steel').ball(1, '#eceef0', { p: [0, y + 0.0265, 0.0392], s: [0.0042, 0.0082, 0.0026] }, 1).ball(0.003, '#eceef0', { p: [0, y + 0.0355, 0.0396] }, 0);
    for (const s of [-1, 1]) b.limb([s * 0.003, y + 0.028, 0.0392], [s * 0.0125, y + 0.0345, 0.0378], 0.0066, 0.0022, '#eceef0').limb([s * 0.003, y + 0.0235, 0.0392], [s * 0.0108, y + 0.026, 0.038], 0.005, 0.0022, '#eceef0');
    loops(o.cords!);
  }
  peakRim(b, 0.0362, 0.02, BROW - 0.001);
  // The cockade and what stands over it, at the left front.
  if (b.lod < 2) b.surf('paint').ball(1, WHITE, { p: [0.0272, y + 0.0665, 0.0262], s: [0.0052, 0.0062, 0.0052] }, 1);
  if (o.tall) plume(b, [0.0265, y + 0.0815, 0.0252], 0.066, o.plume, o.plume, 0.002, 1.05);
  else b.surf('fur').ball(1, o.plume, { p: [0.0265, y + 0.0915, 0.0252], s: [0.0088, 0.0092, 0.0088] }, 1);
};

/** The Austrian helmet of 1798: a leather skull behind a tall brass plate, under a woollen crest of black and yellow curling over from brow to nape. */
export const crestedHelmet = (b: GeoBuilder, o: { ridge: string; tall?: boolean }) => {
  const y = BROW;
  b.surf('leather').lathe([[0.0352, y - 0.003], [0.0364, y + 0.005], [0.0361, y + 0.022], [0.0325, y + 0.039], [0.0225, y + 0.0515], [0.001, y + 0.0565]], 18, BLACK, { p: [0, 0, -0.0015], caps: false });
  hatPeak(b, 0.0362);
  peakRim(b, 0.0362);
  // A short peak behind, over the collar.
  if (b.lod < 2) b.surf('leather').sheet((u, v) => { const t = Math.PI + (u - 0.5) * 2, r = 0.036 + v * 0.0115 * Math.cos((u - 0.5) * 2.4); return [Math.sin(t) * r, y + 0.001 - v * 0.0065, Math.cos(t) * r - 0.0015]; }, 8, 1, BLACK, '#2c2a26');
  // The front plate, arched to a blunt point.
  b.surf('brass').sheet((u, v) => {
    const t = (u - 0.5) * 2.15, k = Math.abs(u - 0.5) * 2, g = v * (0.055 * (1 - Math.pow(k, 2.1) * 0.74)), r = 0.0382 - Math.pow(g / 0.055, 2) * 0.0075;
    return [Math.sin(t) * r, y + 0.0015 + g, Math.cos(t) * r - 0.001];
  }, 12, 4, BRASS, '#6d5a34');
  helmetCrest(b, { y: y + 0.008, ry: 0.0475, rz: 0.0355, from: -0.92, to: 1.78, high: k => (o.tall ? 0.036 : 0.03) - 0.022 * Math.pow(k, 1.6), wide: 0.0068, side: BLACK, ridge: o.ridge });
  if (b.lod < 2) {
    // The Emperor's cipher in relief, and a boss at each ear.
    b.surf('brass').ball(1, GOLD, { p: [0, y + 0.0235, 0.0365], s: [0.0072, 0.0098, 0.0024], r: [-0.12, 0, 0] }, 1).ball(1, GOLD, { p: [0, y + 0.0365, 0.0338], s: [0.0062, 0.0042, 0.0024], r: [-0.3, 0, 0] }, 1);
    for (const s of [-1, 1]) b.ball(1, BRASS, { p: [s * 0.0368, y + 0.0075, 0.002], s: [0.0024, 0.0058, 0.0058] }, 1);
  }
  oakSprig(b, [0.0352, y + 0.016, -0.008]);
};

/** The Austrian grenadier's fur cap: high in front behind a broad brass plate and sloping away to the nape, its back of laced cloth. */
export const austrianCap = (b: GeoBuilder, o: { cloth: string; lace: string }) => {
  const y = BROW, fur = '#231f1c', W = 1.95; // the fur front reaches this far round to each side
  const rim = (u: number): V3 => {
    const t = (u - 0.5) * 2 * W, k = Math.abs(u - 0.5) * 2, h = 0.022 + 0.08 * Math.pow(1 - Math.pow(k, 2.2), 0.85), r = 0.0425 - h * 0.07;
    return [Math.sin(t) * r, y + h, Math.cos(t) * r * 1.02 - 0.0015 - h * 0.1];
  };
  const wall = (u: number, v: number): V3 => {
    const t = (u - 0.5) * 2 * W, R = rim(u), out = Math.sin(v * Math.PI) * 0.0034;
    const B: V3 = [Math.sin(t) * 0.0368, y - 0.003, Math.cos(t) * 0.0368 - 0.0015];
    return [B[0] + (R[0] - B[0]) * v + Math.sin(t) * out, B[1] + (R[1] - B[1]) * v, B[2] + (R[2] - B[2]) * v + Math.cos(t) * out];
  };
  b.surf('fur').sheet(wall, 22, 5, fur, '#2e2824');
  b.loft(Array.from({ length: 15 }, (_, i): Ring => { const r = 0.0036 + 0.004 * Math.min(1, Math.min(i, 14 - i) / 3); return { c: rim(i / 14), a: r, b: r, fine: i % 2 === 1 }; }), 7, fur, { ref: [0, 0, 1], caps: true });
  b.lathe([[0.0366, y - 0.003], [0.0402, y + 0.004], [0.0404, y + 0.014], [0.0372, y + 0.021]], 16, fur, { p: [0, 0, -0.0015], caps: false });
  if (b.lod === 0) for (let i = 0; i < 52; i++) {
    // Tufts that break up the outline.
    const u = 0.04 + ((i * 0.618034) % 1) * 0.92, v = 0.12 + ((i * 0.7549) % 1) * 0.82, t = (u - 0.5) * 2 * W, p = wall(u, v);
    if (Math.abs(t) < 0.9 && v < 0.62) continue; // clear of the plate
    b.cone(0.005, 0.016, 4, i % 3 ? fur : '#332b27', { p: [p[0], p[1] - 0.003, p[2]], s: [1, 1, 0.55], r: [Math.PI + 0.16, t, 0] });
  }
  // The back: cloth stretched from the arch of the front down to the fur behind.
  const back = (u: number, v: number, out = 0): V3 => {
    const a = -W - u * 2 * (Math.PI - W), R = rim(u), B: V3 = [Math.sin(a) * 0.0385, y + 0.014, Math.cos(a) * 0.0385 - 0.0015], puff = Math.sin(v * Math.PI) * Math.sin(u * Math.PI) * 0.0085 + out;
    return [R[0] + (B[0] - R[0]) * v + Math.sin(a) * puff * 0.5, R[1] + (B[1] - R[1]) * v + puff * 0.75, R[2] + (B[2] - R[2]) * v + Math.cos(a) * puff * 0.7];
  };
  b.surf('wool').sheet((u, v) => back(u, v), 12, 6, o.cloth);
  if (b.lod < 2) {
    b.surf('linen');
    const line = (pts: V3[]) => { for (let i = 0; i < pts.length - 1; i++) b.limb(pts[i], pts[i + 1], 0.0036, 0.0022, o.lace, 0.0008); };
    line([0.04, 0.35, 0.65, 0.96].map(v => back(0.5, v, 0.001)));
    line([0.1, 0.36, 0.64, 0.9].map(u => back(u, 0.52, 0.001)));
    // The plate, with the double eagle in relief.
    b.surf('brass').sheet((u, v) => {
      const t = (u - 0.5) * 1.72, k = Math.abs(u - 0.5) * 2, g = v * (0.061 * (1 - Math.pow(k, 2.3) * 0.62)), r = 0.0428 + Math.sin((g / 0.061) * Math.PI) * 0.002 - g * 0.075;
      return [Math.sin(t) * r, y + 0.001 + g, Math.cos(t) * r * 1.02 - g * 0.06];
    }, 10, 4, BRASS, '#6d5a34');
    const dark = '#8a6426', z = 0.0432;
    b.ball(1, dark, { p: [0, y + 0.027, z], s: [0.0056, 0.0112, 0.0022], r: [-0.13, 0, 0] }, 1);
    for (const s of [-1, 1]) b.limb([s * 0.003, y + 0.031, z], [s * 0.0165, y + 0.0385, z - 0.0042], 0.0078, 0.0022, dark).limb([s * 0.003, y + 0.026, z], [s * 0.0152, y + 0.0275, z - 0.0026], 0.0058, 0.0022, dark).limb([s * 0.001, y + 0.036, z], [s * 0.0052, y + 0.0462, z - 0.0014], 0.0038, 0.0024, dark);
  }
  hatPeak(b, 0.0385, 0.0165);
  peakRim(b, 0.0385, 0.0165);
  oakSprig(b, [0.0395, y + 0.046, -0.002]);
};

/** The Jäger's "Corsican" hat: a low round crown, its brim turned up on the left under a green plume. */
export const corsicanHat = (b: GeoBuilder, o: { plume: string; cord: string; tall?: boolean }) => {
  const y = BROW - 0.001, felt = '#2a2824';
  b.surf('wool').lathe([[0.0352, y], [0.0362, y + 0.003], [0.0354, y + 0.027], [0.0338, y + 0.0435], [0.0275, y + 0.0505], [0.001, y + 0.0522]], 20, felt, { p: [0, 0, -0.0015], caps: false });
  b.surf('wool').sheet((u, v) => {
    // Flat all round but at the left, where the brim stands up against the crown.
    const t = u * Math.PI * 2, up = Math.pow(Math.max(0, Math.sin(t)), 1.7), lift = up * 1.46 - (1 - up) * 0.16, w = v * (0.0205 + up * 0.0215);
    const r = 0.0352 + Math.cos(lift) * w;
    return [Math.sin(t) * r, y + 0.0015 + Math.sin(lift) * w, Math.cos(t) * r - 0.0015];
  }, 28, 3, felt, '#34312b');
  if (b.lod < 2) {
    b.surf('linen').lathe([[0.0368, y + 0.0035], [0.0366, y + 0.0095]], 20, o.cord, { p: [0, 0, -0.0015], caps: false });
    // A brass horn in front, and the cockade's loop on the upturned brim.
    b.surf('brass').add(new THREE.TorusGeometry(0.0062, 0.0017, 4, 10, Math.PI * 1.35), BRASS, { p: [0, y + 0.025, 0.0352], r: [0, 0, 0.8] });
    b.surf('paint').ball(1, '#d9a93a', { p: [0.0408, y + 0.0345, 0.003], s: [0.0022, 0.0062, 0.0062] }, 1).ball(1, BLACK, { p: [0.0416, y + 0.0345, 0.003], s: [0.0022, 0.0038, 0.0038] }, 1);
  }
  plume(b, [0.0398, y + 0.036, 0.002], o.tall ? 0.088 : 0.066, o.plume, o.plume, 0.003, 1.1);
};

/**
 * The Bavarian Raupenhelm: a tall leather skull banded with brass, under a great crest of black wool. Over the
 * cockade at its left side stands a plume (grenadiers, sharpshooters, officers and horse) or its company's tuft.
 */
export const raupenhelm = (b: GeoBuilder, o: { plume: string; base: string; tall?: boolean; fullCrest?: boolean }) => {
  const y = BROW, wool = '#1f1c1a';
  b.surf('leather').lathe([[0.0352, y - 0.003], [0.0366, y + 0.005], [0.0365, y + 0.03], [0.0338, y + 0.0505], [0.0245, y + 0.0655], [0.001, y + 0.0715]], 18, '#24221f', { p: [0, 0, -0.0015], caps: false });
  hatPeak(b, 0.0364);
  peakRim(b, 0.0364);
  helmetCrest(b, { y: y + 0.012, ry: 0.058, rz: 0.0355, from: -0.98, to: 1.72, high: k => (o.fullCrest ? 0.034 : 0.029) - 0.014 * Math.pow(k, 1.8), wide: 0.0122, side: wool, ridge: wool });
  if (b.lod < 2) {
    // A band round the foot, a strip up each side to the crest, and the crowned oval plate.
    b.surf('brass').lathe([[0.037, y + 0.0015], [0.0382, y + 0.003], [0.0382, y + 0.0075], [0.0372, y + 0.009]], 18, BRASS, { p: [0, 0, -0.0015], caps: false });
    for (const s of [-1, 1]) {
      const at = (r: number, h: number): V3 => [s * r, y + h, -0.0015];
      b.limb(at(0.0372, 0.008), at(0.0372, 0.03), 0.0024, 0.0052, BRASS, 0.0006).limb(at(0.0372, 0.03), at(0.0344, 0.0508), 0.0024, 0.0052, BRASS, 0.0006).limb(at(0.0344, 0.0508), at(0.0252, 0.066), 0.0024, 0.0052, BRASS, 0.0006);
      b.ball(1, BRASS, { p: [s * 0.0386, y + 0.0055, 0.004], s: [0.0024, 0.0058, 0.0058] }, 1);
    }
    b.ball(1, BRASS, { p: [0, y + 0.0265, 0.0352], s: [0.0118, 0.0142, 0.0034], r: [-0.04, 0, 0] }, 2).ball(1, GOLD, { p: [0, y + 0.0255, 0.0382], s: [0.0052, 0.0068, 0.0018] }, 1).ball(1, GOLD, { p: [0, y + 0.0425, 0.0352], s: [0.0072, 0.0042, 0.0026], r: [-0.16, 0, 0] }, 1);
    b.surf('paint');
    [WHITE, BAVARIAN_BLUE, WHITE].forEach((c, i) => { const r = 0.0076 - i * 0.0025; b.ball(1, c, { p: [0.0374 + i * 0.0011, y + 0.0205, 0.003], s: [0.0022, r, r] }, 1); });
  }
  if (o.tall) plume(b, [0.0398, y + 0.0165, 0.003], 0.092, o.plume, o.base, 0.003, 1.1);
  else b.surf('fur').ball(1, o.plume, { p: [0.0392, y + 0.034, 0.003], s: [0.0074, 0.0104, 0.0074] }, 1);
};

/** The Krakusi's cap of 1814: a round crown of cloth gathered under white cords, on a black band without a peak, a plume at its left. */
export const krakuska = (b: GeoBuilder, o: { cloth: string; cords: string; plume: string }) => {
  const y = BROW, at = (a: number, r: number, h: number): V3 => [Math.sin(a) * r, y + h, Math.cos(a) * r - 0.0015];
  b.surf('fur').lathe([[0.0348, y - 0.005], [0.0374, y - 0.002], [0.0381, y + 0.0055], [0.0368, y + 0.0105]], 18, '#26221f', { p: [0, 0, -0.0015], caps: false });
  b.surf('wool').lathe([[0.0362, y + 0.009], [0.0378, y + 0.02], [0.0408, y + 0.0415], [0.0398, y + 0.0505], [0.0325, y + 0.0562], [0.001, y + 0.0575]], 18, o.cloth, { p: [0, 0, -0.0015], caps: false });
  if (b.lod < 2) {
    const n = b.lod === 0 ? 16 : 9, w = b.lod === 0 ? 0.0013 : 0.002;
    b.surf('linen').lathe([[0.0374, y + 0.0098], [0.0384, y + 0.0112], [0.0374, y + 0.0138]], 18, o.cords, { p: [0, 0, -0.0015], caps: false });
    // Up the sides in slight waves, over the edge, and in to a button on top.
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, d = (i % 2 ? 1 : -1) * 0.05;
      b.rod(at(a, 0.0378, 0.013), at(a + d, 0.0398, 0.028), w, o.cords, 4).rod(at(a + d, 0.0398, 0.028), at(a, 0.0412, 0.0445), w, o.cords, 4);
      if (b.lod === 0) b.rod(at(a, 0.0412, 0.0445), at(a, 0.0335, 0.0568), w, o.cords, 4);
    }
    b.lathe([[0.0342, y + 0.0555], [0.0352, y + 0.0575], [0.0312, y + 0.0588]], 16, o.cords, { p: [0, 0, -0.0015], caps: false });
    for (const a of [0.4, 1.97, 3.54, 5.11]) b.rod(at(a, 0.033, 0.0578), at(a, 0.002, 0.0588), w * 1.2, o.cords, 4);
    b.ball(1, o.cords, { p: [0, y + 0.0595, -0.0015], s: [0.0052, 0.0028, 0.0052] }, 1);
    b.surf('steel').ball(1, '#dfe2e6', { p: at(0.92, 0.0398, 0.0245), s: [0.0055, 0.0078, 0.0055] }, 1);
  }
  plume(b, at(0.92, 0.0418, 0.03), 0.078, o.plume, o.plume, 0.012, 1.5);
};

/** A cuirassier's helmet: an iron skull in a turban of black fur, a tall brass comb from which a mane of horsehair flows down his back, and a plume at the left. */
export const cuirassierHelmet = (b: GeoBuilder, o: { plume: string; mane?: string }) => {
  const y = BROW, mane = o.mane ?? '#211d1b';
  b.surf('steel').lathe([[0.0352, y - 0.003], [0.0366, y + 0.005], [0.0365, y + 0.0265], [0.0335, y + 0.0435], [0.0242, y + 0.0565], [0.001, y + 0.0625]], 18, '#bcc3ca', { p: [0, 0, -0.0015], caps: false });
  b.surf('fur').lathe([[0.036, y - 0.002], [0.0394, y + 0.002], [0.0404, y + 0.0095], [0.0396, y + 0.0175], [0.0366, y + 0.021]], 18, '#26221f', { p: [0, 0, -0.0015], caps: false });
  hatPeak(b, 0.0372, 0.0205);
  peakRim(b, 0.0372, 0.0205);
  // The comb: a thin fin over the crown, rearing up over the brow.
  const comb = 8;
  b.surf('brass').loft(Array.from({ length: comb + 1 }, (_, i): Ring => {
    const k = i / comb, t = -0.86 + k * 1.95, h = (0.031 - 0.019 * Math.pow(k, 0.8)) / 2, r = 0.0545 + (0.0355 - 0.0545) * Math.sin(Math.abs(t)) ** 2;
    return { c: [0, y + 0.007 + Math.cos(t) * (r + h), -0.0015 - Math.sin(t) * (r + h)], a: h + 0.003, b: 0.0052 - k * 0.0016, n: 3, fine: i % 2 === 1 };
  }), 8, BRASS, { ref: [1, 0, 0], caps: true });
  if (b.lod < 2) {
    // A tuft in a socket at the comb's fore end.
    b.rod([0, y + 0.0635, 0.0495], [0, y + 0.0805, 0.0552], 0.0036, GOLD, b.seg(6), 0.0046).surf('mane').loft([{ c: [0, y + 0.0795, 0.0549], a: 0.0036, b: 0.0036 }, { c: [0, y + 0.0905, 0.0585], a: 0.0062, b: 0.0062 }, { c: [0, y + 0.0965, 0.0602], a: 0.0045, b: 0.0045 }], 6, mane, { ref: [0, 0, 1], caps: true });
    for (const s of [-1, 1]) b.surf('brass').ball(1, BRASS, { p: [s * 0.0402, y + 0.005, 0.004], s: [0.0026, 0.0062, 0.0062] }, 1);
  }
  // The mane, springing from the ridge and falling to the shoulders.
  b.surf('mane').loft([
    { c: [0, y + 0.0865, 0.017], a: 0.0035, b: 0.0032 }, { c: [0, y + 0.0905, -0.004], a: 0.0062, b: 0.0068, fine: true }, { c: [0, y + 0.083, -0.0285], a: 0.0088, b: 0.0092 }, { c: [0, y + 0.0555, -0.0502], a: 0.0112, b: 0.0095 },
    { c: [0, y + 0.0165, -0.0598], a: 0.0128, b: 0.0088 }, { c: [0, y - 0.0275, -0.0608], a: 0.0122, b: 0.0078 }, { c: [0, y - 0.0625, -0.0572], a: 0.0082, b: 0.0055 }, { c: [0, y - 0.0815, -0.0542], a: 0.0014, b: 0.0014 },
  ], 8, mane, { caps: true });
  if (b.lod === 0) for (const s of [-1, 1]) b.loft([
    { c: [s * 0.004, y + 0.074, -0.034], a: 0.0045, b: 0.005 }, { c: [s * 0.0105, y + 0.034, -0.0565], a: 0.0062, b: 0.0062 }, { c: [s * 0.0135, y - 0.018, -0.0588], a: 0.0058, b: 0.0055 }, { c: [s * 0.0105, y - 0.069, -0.0535], a: 0.0012, b: 0.0012 },
  ], 6, mane, { caps: true });
  plume(b, [0.0418, y + 0.0165, 0.005], 0.088, o.plume, o.plume, 0.004, 1.12);
};

/** The helmet of the Saxon heavy horse, of 1810: a brass skull banded with black fur, its comb buried in a great roll of wool that hangs over the brow, and a white plume at the left. */
export const saxonHelmet = (b: GeoBuilder, o: { crest: string; plume: string }) => {
  const y = BROW;
  b.surf('brass').lathe([[0.0352, y - 0.003], [0.0366, y + 0.005], [0.0365, y + 0.0265], [0.0338, y + 0.045], [0.0245, y + 0.0585], [0.001, y + 0.0645]], 18, BRASS, { p: [0, 0, -0.0015], caps: false });
  b.surf('fur').lathe([[0.036, y - 0.002], [0.0393, y + 0.0015], [0.0402, y + 0.0085], [0.0394, y + 0.016], [0.0366, y + 0.0195]], 18, '#26221f', { p: [0, 0, -0.0015], caps: false });
  hatPeak(b, 0.0372, 0.0205);
  peakRim(b, 0.0372, 0.0205);
  // The front of the comb, a tapering plate that stands up from the band to the wool.
  b.surf('brass').sheet((u, v) => {
    const k = (u - 0.5) * 2, t = k * (0.62 - 0.36 * v), r = 0.0385 - 0.0062 * v * v;
    return [Math.sin(t) * r, y + 0.0185 + v * 0.0425 - k * k * 0.002, Math.cos(t) * r - 0.001];
  }, 8, 4, GOLD, '#6d5a34');
  helmetCrest(b, { y: y + 0.0155, ry: 0.0515, rz: 0.035, from: -1.0, to: 1.62, high: k => 0.036 - 0.022 * Math.pow(k, 1.4), wide: 0.0138, side: o.crest, ridge: o.crest });
  // Its end rolls forward over the brow.
  if (b.lod < 2) {
    b.surf('fur').ball(1, o.crest, { p: [0, y + 0.0665, 0.0435], s: [0.0142, 0.0155, 0.0132] }, 1);
    for (const s of [-1, 1]) b.surf('brass').ball(1, BRASS, { p: [s * 0.0402, y + 0.0035, 0.004], s: [0.0026, 0.0062, 0.0062] }, 1);
  }
  plume(b, [0.0412, y + 0.0165, 0.004], 0.092, o.plume, o.plume, 0.011, 1.35);
};

/** The Spanish grenadier's tall fur cap: no plate, but a long embroidered bag falling from its peak down his back. */
export const spanishCap = (b: GeoBuilder, o: { bag: string; lace: string }) => {
  const y = BROW, fur = '#3f2c20';
  const rings: [number, number][] = [[-0.003, 0.0362], [0.016, 0.0418], [0.044, 0.0438], [0.072, 0.0404], [0.098, 0.0312], [0.119, 0.019], [0.13, 0.004]];
  const round = (h: number) => { const k = Math.min(rings.length - 1, Math.max(1, rings.findIndex(q => q[0] >= h))), [h0, r0] = rings[k - 1], [h1, r1] = rings[k]; return r0 + (r1 - r0) * Math.min(1, Math.max(0, (h - h0) / (h1 - h0))); };
  b.surf('fur').loft(rings.map(([h, r]) => ({ c: [0, y + h, -0.0015 - h * 0.03] as V3, a: r, b: r * 1.02 })), 16, fur, { caps: true });
  if (b.lod === 0) for (let i = 0; i < 64; i++) {
    const a = i * 2.39996, h = 0.004 + ((i * 0.7549) % 1) * 0.112, r = round(h);
    if (Math.cos(a) < -0.72) continue; // under the bag
    b.cone(0.0052, 0.017, 4, i % 3 ? fur : '#54402f', { p: [Math.sin(a) * r, y + h - 0.004, -0.0015 - h * 0.03 + Math.cos(a) * r * 1.02], s: [1, 1, 0.55], r: [Math.PI + 0.14, a, 0] });
  }
  // The bag lies down the back of the cap, widest at the band, and hangs free below it to a point between the shoulders.
  const at = (u: number, v: number, out = 0): V3 => {
    const h = 0.122 - v * 0.222, half = v < 0.5 ? 0.005 + 0.0165 * Math.sin((v / 0.5) * Math.PI / 2) : 0.0215 - 0.0175 * Math.pow((v - 0.5) / 0.5, 1.7);
    const back = h > 0 ? round(h) * 1.02 + h * 0.03 : 0.0372 + Math.min(1, -h / 0.05) * 0.0085, x = (u - 0.5) * 2;
    return [x * half, y + h, -0.0015 - back - 0.0034 - out + x * x * 0.0052];
  };
  b.surf('wool').sheet((u, v) => at(u, v), 4, 14, o.bag);
  if (b.lod < 2) {
    b.surf('linen');
    const run = (pts: V3[], w: number) => { for (let i = 0; i < pts.length - 1; i++) b.limb(pts[i], pts[i + 1], w, 0.0018, o.lace, 0.0006); };
    const steps = b.lod === 0 ? 10 : 5;
    for (const u of [0.04, 0.96]) run(Array.from({ length: steps + 1 }, (_, i) => at(u, 0.02 + (i / steps) * 0.95, 0.0012)), 0.0026);
    if (b.lod === 0) run(Array.from({ length: 15 }, (_, i) => at(i % 2 ? 0.72 : 0.28, 0.3 + (i / 14) * 0.62, 0.0014)), 0.0022);
    b.surf('brass').ball(1, GOLD, { p: at(0.5, 0.2, 0.0018), s: [0.0058, 0.0078, 0.0018] }, 1);
    b.surf('fur').ball(1, o.lace, { p: [0, y - 0.105, -0.05], s: [0.0052, 0.0085, 0.0052] }, 1);
  }
};

/** A stiff brush of hair: narrow in its socket, spreading to a flat top. */
const brush = (b: GeoBuilder, [x, y, z]: V3, h: number, color: string, lean = 0, wide = 1) => {
  b.surf('fur').loft([
    { c: [x, y, z], a: 0.003, b: 0.003 }, { c: [x + lean * 0.3, y + h * 0.3, z], a: 0.0048 * wide, b: 0.0044 * wide },
    { c: [x + lean * 0.95, y + h * 0.95, z], a: 0.0104 * wide, b: 0.0088 * wide }, { c: [x + lean, y + h, z], a: 0.0092 * wide, b: 0.0076 * wide },
  ], 8, color, { caps: 'end' });
};

/** A sheet of metal round the front of a hat, low at the sides and rising to a point over the peak. */
const pediment = (b: GeoBuilder, color: string, r: number, y: number, side: number, middle: number, reach = 2.2) =>
  b.surf(color === BRASS || color === GOLD ? 'brass' : 'steel').sheet((u, v) => {
    const t = (u - 0.5) * reach, h = side + (middle - side) * Math.pow(1 - Math.abs(u - 0.5) * 2, 1.25);
    return [Math.sin(t) * r, y + v * h, Math.cos(t) * r - 0.0012 - v * h * 0.02];
  }, 12, 1, color);

/** The Swedish infantry's round hat of 1807: a tall crown widening upwards, its brim cut to a peak in front and turned up at the left under a stiff brush of hair (an officer's was a curled ostrich feather), with a low metal pediment over the brow. */
export const swedishHat = (b: GeoBuilder, o: { plume: string; cord: string; plate: string; curled?: boolean }) => {
  const y = BROW;
  b.surf('wool').lathe([
    [0.0348, y - 0.001], [0.0356, y + 0.005], [0.0358, y + 0.03], [0.0374, y + 0.058], [0.04, y + 0.084], [0.0388, y + 0.0868], [0.001, y + 0.0855],
  ], 18, BLACK, { p: [0, 0, -0.0015], caps: false });
  hatPeak(b, 0.0362, 0.021);
  b.surf('wool').sheet((u, v) => {
    // The brim, standing against the crown from beside the left eye round to the nape.
    const t = 0.52 + u * 2.35, up = Math.pow(Math.sin(u * Math.PI), 0.75), r = 0.0368 + v * v * 0.0034;
    return [Math.sin(t) * r, y + 0.001 + v * (0.005 + up * 0.05), Math.cos(t) * r - 0.0015];
  }, 12, 3, BLACK, '#34312d');
  if (b.lod < 2) {
    pediment(b, o.plate, 0.037, y + 0.0035, 0.0052, 0.0225);
    // The knot that holds the brim up, and its tassel.
    b.surf('linen').ball(0.0058, o.cord, { p: [0.0412, y + 0.0535, 0.001], s: [0.75, 1, 1] }, 1).rod([0.0418, y + 0.05, 0.001], [0.0422, y + 0.036, 0.001], 0.0026, o.cord, 5, 0.0038);
  }
  if (o.curled) plume(b, [0.0405, y + 0.055, 0.001], 0.096, o.plume, o.plume, 0.006, 1.45);
  else brush(b, [0.0405, y + 0.055, 0.001], 0.088, o.plume, 0.0085);
};

/** The Swedish Life Grenadiers' hat: a rounded crown under a crest of pleated black wool from brow to nape, a white metal pediment rising to a point, and a white feather at the left. */
export const swedishCrest = (b: GeoBuilder, o: { plume: string; plate: string }) => {
  const y = BROW;
  b.surf('wool').lathe([[0.0352, y - 0.002], [0.0364, y + 0.006], [0.0368, y + 0.03], [0.0348, y + 0.05], [0.0262, y + 0.0665], [0.001, y + 0.0735]], 18, BLACK, { p: [0, 0, -0.0015], caps: false });
  hatPeak(b, 0.0366, 0.0205);
  const n = 26;
  b.surf('fur').loft(Array.from({ length: n + 1 }, (_, i): Ring => {
    // Every other ring drawn in, for the pleats.
    const k = i / n, t = -0.72 + k * 2.95, end = Math.min(1, 0.6 + Math.min(i, n - i) * 0.2), h = (0.0125 + 0.0035 * Math.sin(k * Math.PI)) * end * (i % 2 ? 0.93 : 1);
    return { c: [0, y + 0.018 + Math.cos(t) * (0.0515 + h * 0.62), -0.0018 - Math.sin(t) * (0.0365 + h * 0.62)], a: h, b: 0.0104 * end * (i % 2 ? 0.9 : 1), fine: i % 2 === 1 };
  }), 8, '#221f1d', { ref: [1, 0, 0], caps: true, ringColors: (_, i) => (b.lod === 0 && i % 2 ? '#35302c' : null) });
  if (b.lod < 2) {
    pediment(b, o.plate, 0.0376, y + 0.0035, 0.0064, 0.0305, 2.5);
    // The King's cipher under its crown.
    b.surf('steel').ball(1, o.plate, { p: [0, y + 0.0405, 0.0348], s: [0.0042, 0.0048, 0.002] }, 1).ball(1, o.plate, { p: [0, y + 0.0482, 0.0328], s: [0.0046, 0.0028, 0.002] }, 1);
  }
  plume(b, [0.0352, y + 0.04, 0.0125], 0.1, o.plume, o.plume, 0.004, 1.3);
};

/** The tall cap of Swedish light troops: no peak, and a crown that widens to a flat top. The Jägers' has a feather standing over a button in front. The hussars' is bound with cord about a red cockade with a white cross, the light dragoons' bears the arms of their province on a golden shield, and both trail their lines to the left shoulder. */
export const swedishCap = (b: GeoBuilder, o: { plume: string; button?: string; bands?: string; shield?: string; lines?: [string, string] }) => {
  const y = BROW, wall = (h: number) => 0.0354 + 0.0062 * Math.pow(Math.max(0, (h - 0.02) / 0.0735), 1.4);
  b.surf('wool').lathe([
    [0.0346, y - 0.003], [0.0354, y + 0.003], [wall(0.03), y + 0.03], [wall(0.064), y + 0.064], [wall(0.0935), y + 0.0935], [0.0404, y + 0.0962], [0.001, y + 0.0945],
  ], 18, BLACK, { p: [0, 0, -0.0015], caps: false });
  if (b.lod < 2) {
    b.surf('linen');
    if (o.bands) for (const h of [0.049, 0.0695, 0.0875]) b.lathe([[wall(h), y + h], [wall(h) + 0.0012, y + h + 0.0018], [wall(h) + 0.0008, y + h + 0.0038]], 18, o.bands, { p: [0, 0, -0.0015], caps: false });
    if (o.shield) {
      const h = 0.053, z = wall(h) - 0.0012;
      b.surf('brass').loft([
        { c: [0, y + h - 0.0185, z - 0.0012], a: 0.0014, b: 0.0014 }, { c: [0, y + h - 0.0095, z - 0.0006], a: 0.0092, b: 0.0022, n: 2.6 }, { c: [0, y + h + 0.0075, z + 0.0008], a: 0.0112, b: 0.0024, n: 3.6 }, { c: [0, y + h + 0.0095, z + 0.001], a: 0.0112, b: 0.0024, n: 3.6 },
        { c: [0, y + h + 0.0105, z + 0.001], a: 0.0072, b: 0.0022 }, { c: [0, y + h + 0.0175, z + 0.002], a: 0.0092, b: 0.0022 },
      ], 8, BRASS, { caps: true }).surf('paint').ball(1, o.shield, { p: [0, y + h - 0.001, z + 0.0024], s: [0.0052, 0.0076, 0.0016], r: [-0.1, 0, 0] }, 1);
    } else if (o.bands) {
      const z = 0.0344;
      b.surf('paint').ball(1, '#b3242c', { p: [0, y + 0.0265, z], s: [0.0078, 0.0078, 0.0026] }, 1).box(0.0128, 0.0026, 0.002, WHITE, { p: [0, y + 0.0265, z + 0.0022] }).box(0.0026, 0.0128, 0.002, WHITE, { p: [0, y + 0.0265, z + 0.0022] });
    } else for (const s of [-1, 1]) b.limb([0, y + 0.0475, wall(0.0475) - 0.0008], [s * 0.021, y + 0.0215, 0.0282], 0.0026, 0.0022, '#4d4842');
    if (o.button) b.surf('brass').ball(0.0054, o.button, { p: [0, y + 0.0935, 0.0392], s: [1, 1, 0.8] }, 1);
    if (o.lines) for (const [i, c] of o.lines.entries()) {
      // Two lines from the crown to the shoulder, their flounders knotted halfway down.
      const x = 0.0432 + i * 0.0012, z = 0.004 - i * 0.0046;
      b.surf('linen').rod([0.041, y + 0.0895, 0.004 - i * 0.004], [x, y + 0.004, z], 0.0014, c, 4).rod([x, y + 0.004, z], [x + 0.001, 0.0005, z - 0.002], 0.0014, c, 4).ball(1, c, { p: [x + 0.0008, 0.016, z - 0.001], s: [0.0026, 0.0068, 0.0036] }, 1);
    }
  }
  if (o.lines) plume(b, [0.028, y + 0.0895, 0.0245], 0.075, o.plume, o.plume, 0.001, 1.2);
  else plume(b, [0, y + 0.0935, 0.0375], 0.066, o.plume, o.plume, 0, 1.1);
};

/** Light infantry's badge: a brass hunting horn, curled from its mouthpiece to its bell and hung by a cord. */
const hornBadge = (b: GeoBuilder, at: V3, r: number, metal: string, cord: string) => {
  const [x, y, z] = at, pt = (t: number): V3 => [x - Math.cos(t * Math.PI) * r, y - Math.sin(t * Math.PI) * r, z];
  const n = b.lod === 0 ? 7 : 4;
  for (let i = 0; i < n; i++) b.limb(pt(i / n), pt((i + 1) / n), 0.0011 + (i / n) * 0.0014, 0.0011 + ((i + 1) / n) * 0.0014, metal);
  b.cone(0.0054, 0.0078, 7, metal, { p: [x + r + 0.0002, y + 0.0034, z], r: [Math.PI, 0, 0], s: [1, 1, 0.6] }).ball(0.0019, metal, { p: [x - r, y + 0.0014, z] }, 1);
  if (b.lod === 0) b.surf('linen').rod([x - r * 0.9, y - r * 0.4, z], [x, y + r * 0.95, z], 0.0009, cord, 3).rod([x + r * 0.86, y - r * 0.4, z], [x, y + r * 0.95, z], 0.0009, cord, 3);
};

/** The Portuguese barretina of 1806, on which the British modelled a shako of their own: a low crown behind a tall arched front, a brass band round its foot, an oval plate with the King's arms, plaited cords, and a plume at the left. The Caçadores' bears a bugle horn. */
export const barretina = (b: GeoBuilder, o: { plume: string; base: string; cords: [string, string]; horn?: boolean; tall?: boolean }) => {
  const y = BROW;
  b.surf('wool').lathe([
    [0.0348, y - 0.001], [0.0354, y + 0.007, BLACK, 'leather'], [0.0356, y + 0.0072, BLACK, 'wool'], [0.0354, y + 0.0655], [0.0342, y + 0.0675], [0.001, y + 0.0675],
  ], 18, BLACK, { p: [0, 0, -0.0015], caps: false });
  const front = (u: number, h: number, out = 0): V3 => { const t = (u - 0.5) * Math.PI * 0.97, r = 0.0368 + out + h * 0.012; return [Math.sin(t) * r, y + 0.001 + h, Math.cos(t) * r * 1.01 - 0.001]; };
  b.surf('wool').sheet((u, v) => front(u, v * (0.118 - Math.pow(Math.abs(u - 0.5) * 2, 2.3) * 0.05)), 14, 3, BLACK, '#33302b');
  hatPeak(b, 0.0368, 0.0195);
  if (b.lod < 2) {
    b.surf('brass').sheet((u, v) => front(u, 0.003 + v * 0.0065, 0.0008), 14, 1, BRASS).lathe([[0.0362, y + 0.004], [0.0364, y + 0.0105]], 18, BRASS, { p: [0, 0, -0.0018], caps: false });
    if (o.horn) hornBadge(b, [0, y + 0.0475, 0.0384], 0.0098, BRASS, o.cords[0]);
    else {
      b.ball(1, BRASS, { p: [0, y + 0.05, 0.0374], s: [0.0125, 0.0172, 0.0034], r: [-0.02, 0, 0] }, 2);
      b.surf('paint').box(0.0098, 0.0118, 0.002, '#b3242c', { p: [0, y + 0.048, 0.0404] }).box(0.0052, 0.007, 0.002, WHITE, { p: [0, y + 0.0483, 0.0414] }).surf('brass').ball(1, GOLD, { p: [0, y + 0.0575, 0.0402], s: [0.0052, 0.0032, 0.002] }, 1);
    }
  }
  shakoCords(b, o.cords[0], 0.0398, y + 0.085, 0.019, 0.058, o.cords[1]);
  if (b.lod < 2) b.surf('paint').ball(1, '#2f56a0', { p: [0.0362, y + 0.082, 0.0135], s: [0.0034, 0.0066, 0.006] }, 1).ball(1, '#c0272d', { p: [0.0376, y + 0.082, 0.0142], s: [0.0032, 0.0036, 0.0034] }, 1);
  plume(b, [0.0358, y + 0.086, 0.0135], o.tall ? 0.08 : 0.058, o.plume, o.base, 0.003, 1.15);
};

/** What a plain shako carries. */
export interface ShakoTrim {
  /** Cloth over the felt, and lace round its top and foot. */
  body?: string;
  bands?: string;
  /** A tape wound slantwise across the front. */
  slash?: string;
  /** Leather stays meeting in a V down each side, chinscales, and brass along the peak. */
  stays?: boolean;
  scales?: boolean;
  rim?: boolean;
  /** A shield or a lozenge of this metal in front; and the loop that holds the cockade. */
  shield?: string;
  lozenge?: string;
  loop?: string;
  /** Austrian oak leaves at the left. */
  sprig?: boolean;
}

/**
 * A shako of the pattern that spread from France to the lesser powers: a felt crown widening to its top, with a peak, a
 * cockade, cords, and a plume of a given height, or a pompon in its place (or neither, if no colour is given).
 */
export const plainShako = (b: GeoBuilder, o: ShakoTrim & { plume?: string; base?: string; tip?: string; height?: number; cords?: string; twist?: string; cockade?: string[] }) => {
  const y = BROW, body = o.body ?? BLACK, edge = o.bands ?? BLACK, trim: Surface = o.bands ? 'linen' : 'leather';
  b.surf('wool').lathe([
    [0.0346, y - 0.001, edge, trim], [0.0352, y + 0.0062, body, 'wool'], [0.0364, y + 0.03], [0.0388, y + 0.056], [0.0416, y + 0.0725],
    [0.042, y + 0.073, edge, trim], [0.0424, y + 0.08], [0.0404, y + 0.082, BLACK, 'leather'], [0.001, y + 0.0795],
  ], 18, body, { p: [0, 0, -0.0015], caps: false });
  hatPeak(b);
  if (o.rim) peakRim(b);
  const z = 0.0358;
  if (b.lod < 2) {
    if (o.stays) for (const s of [-1, 1]) for (const d of [-1, 1]) b.surf('leather').limb([s * 0.0362, y + 0.008, -0.0015], [s * 0.0392, y + 0.072, -0.0015 + d * 0.0155], 0.0022, 0.0052, '#15130f');
    if (o.slash) for (let i = 0; i < 6; i++) {
      const at = (k: number): V3 => { const t = (k / 6 - 0.5) * 2.7, h = 0.014 + (k / 6) * 0.05, r = 0.0361 + Math.pow(h / 0.0725, 2) * 0.0056 + 0.0006; return [Math.sin(t) * r, y + h, Math.cos(t) * r - 0.0015]; };
      b.surf('linen').limb(at(i), at(i + 1), 0.0042, 0.0022, o.slash, 0.0006);
    }
    if (o.shield) b.surf(o.shield === BRASS ? 'brass' : 'steel').loft([
      { c: [0, y + 0.0155, z - 0.0008], a: 0.0022, b: 0.0016 }, { c: [0, y + 0.0225, z], a: 0.0088, b: 0.0022, n: 3 }, { c: [0, y + 0.0375, z + 0.0012], a: 0.0112, b: 0.0024, n: 3.4 }, { c: [0, y + 0.0405, z + 0.0014], a: 0.0118, b: 0.0024, n: 3.4 },
      { c: [0, y + 0.0412, z + 0.0014], a: 0.0062, b: 0.0022 }, { c: [0, y + 0.0472, z + 0.0022], a: 0.0068, b: 0.0022 },
    ], 8, o.shield, { caps: true });
    if (o.lozenge) b.surf('brass').box(0.0212, 0.0212, 0.0028, o.lozenge, { p: [0, y + 0.0285, z + 0.0006], r: [-0.1, 0, Math.PI / 4] }).ball(1, GOLD, { p: [0, y + 0.0285, z + 0.0022], s: [0.0052, 0.0062, 0.0018] }, 1);
    if (o.cockade) {
      const plate = o.shield ?? o.lozenge, h = plate ? 0.0635 : 0.056, out = plate ? 0.0402 : 0.0384;
      if (o.loop) b.surf(o.loop === BRASS ? 'brass' : 'linen').limb([0, y + h, out + 0.0012], [0, y + 0.0265, z + 0.0008], 0.0058, 0.0022, o.loop).surf('brass').ball(0.0034, o.loop, { p: [0, y + 0.0265, z + 0.002] }, 0);
      b.surf('paint');
      o.cockade.forEach((c, i) => b.ball(1, c, { p: [0, y + h, out + i * 0.0012], s: [0.0074 - i * 0.0027, 0.0074 - i * 0.0027, 0.0026], r: [-0.14, 0, 0] }, 1));
    }
  }
  if (o.cords) shakoCords(b, o.cords, 0.0418, y + 0.067, 0.018, 0.05, o.twist);
  if (o.sprig) { const at = b.mark(); oakSprig(b, [0, 0, 0]); b.place(at, { p: [0.0405, y + 0.0555, 0.0115], r: [0.1, 0.5, -0.12], s: [1.25, 1.3, 1.25] }); }
  if (!o.plume) return;
  if (o.height) plume(b, [0, y + 0.0775, 0.0365], o.height, o.plume, o.base ?? o.plume, 0, 1.05, o.tip);
  else b.surf('fur').ball(0.0102, o.plume, { p: [0, y + 0.087, 0.0355] }, 1);
};

/** The make of a round hat: what shape it is, and what is tied about it. */
export interface RoundHat {
  /** Its crown from the brow to the top, as [radius, height] pairs. */
  crown: [number, number][];
  /** How wide the brim is, and how far it curls up before and behind, at the right, and at the left: 0 is flat, 1 stands straight up at its edge. */
  brim: [wide: number, ends: number, right: number, left: number];
  felt?: string;
  /** Lacquered rather than plain felt. */
  lacquer?: boolean;
  /** A ribbon round the foot of the crown (or a cord with two tassels), and binding along the brim. */
  band?: string;
  cord?: boolean;
  edge?: string;
  /** A rosette or bow at the left, its colours from the rim inwards. */
  bow?: string[];
  /** Where a feather stands (radians round from the front to the left), how high and how thick it is, and how far up the crown its foot is; and whether it is a few loose cock's feathers. */
  feather?: [turn: number, h: number, fat: number, foot?: number];
  cock?: boolean;
  /** A kerchief under it, knotted at the back of the head. */
  kerchief?: string;
}

/** A kerchief tied round the head, its ends hanging from the knot down the neck: over the whole skull, or only what shows beneath a hat. */
export const headKerchief = (b: GeoBuilder, color: string, under = false) => {
  const y = BROW;
  b.surf('linen').lathe(under
    ? [[0.0312, y - 0.0155], [0.0342, y - 0.0125], [0.0356, y - 0.004], [0.0352, y + 0.004]]
    : [[0.0322, y - 0.0125], [0.0346, y - 0.0095], [0.0352, y + 0.002], [0.0328, y + 0.0125], [0.0262, y + 0.0212], [0.0148, y + 0.0268], [0.001, y + 0.0282]], 16, color, { p: [0, 0, -0.0015], caps: false });
  if (b.lod > 1) return;
  // The knot, and two ends of unequal length.
  b.ball(1, color, { p: [0.001, y - 0.0085, -0.0372], s: [0.0062, 0.0052, 0.0046] }, 1);
  for (const [s, len] of [[1, 0.052], [-1, 0.043]]) b.sheet((u, v) => [s * (0.0012 + v * 0.0085) + (u - 0.5) * (0.0055 + v * 0.0088), y - 0.009 - v * len, -0.0382 - Math.sin(v * 2.4) * 0.0062 - (u - 0.5) * s * 0.003], 2, 4, color);
};

/** A round hat of felt or lacquer, a soldier's or a countryman's: its crown and brim take any shape, with a band, a rosette, a feather, or a kerchief beneath. */
export const brimmedHat = (b: GeoBuilder, hat: RoundHat, o: { plume: string; base?: string; tip?: string }) => {
  const y = BROW - 0.001, felt = hat.felt ?? '#2a2824', [wide, ends, right, left] = hat.brim, foot = hat.crown[0][0];
  const around = (h: number) => {
    const i = Math.max(1, hat.crown.findIndex(c => c[1] >= h)), [r0, h0] = hat.crown[i - 1], [r1, h1] = hat.crown[i];
    return r0 + (r1 - r0) * Math.min(1, Math.max(0, (h - h0) / Math.max(1e-5, h1 - h0)));
  };
  if (hat.kerchief) headKerchief(b, hat.kerchief, true);
  b.surf(hat.lacquer ? 'leather' : 'wool').lathe(hat.crown.map(([r, h]) => [r, y + h]), 20, felt, { p: [0, 0, -0.0015], caps: false });
  // The brim curls along an arc, more or less of it on each side.
  const brim = (t: number, v: number, lift = 0): V3 => {
    const s = Math.sin(t), curl = (ends * (1 - s * s) + (s > 0 ? left : right) * s * s) * Math.PI / 2 + 1e-4;
    const r = foot - 0.001 + wide * Math.sin(curl * v) / curl, a = curl * v;
    return [s * (r - Math.sin(a) * lift), y + 0.0012 + wide * (1 - Math.cos(a)) / curl + Math.cos(a) * lift, Math.cos(t) * (r - Math.sin(a) * lift) - 0.0015];
  };
  b.sheet((u, v) => brim(u * Math.PI * 2, v), 26, 3, felt, '#35312b');
  if (hat.edge && b.lod < 2) for (const lift of [0.0006, -0.0006]) b.surf('linen').sheet((u, v) => brim(u * Math.PI * 2, 0.86 + v * 0.16, lift), 26, 1, hat.edge);
  if (b.lod < 2) {
    if (hat.band && hat.cord) {
      b.surf('wool').lathe([[around(0.004) + 0.0006, y + 0.003], [around(0.006) + 0.0026, y + 0.0052], [around(0.009) + 0.0006, y + 0.0078]], 18, hat.band, { p: [0, 0, -0.0015], caps: false });
      for (const s of [-1, 1]) b.rod([0.031 + s * 0.002, y + 0.0055, 0.0195 + s * 0.0045], [0.0405 + s * 0.0022, y + 0.0045, 0.0215 + s * 0.007], 0.0013, hat.band, 4).ball(1, hat.band, { p: [0.0432 + s * 0.0022, y + 0.0042, 0.0218 + s * 0.0076], s: [0.0046, 0.003, 0.003] }, 1);
    } else if (hat.band) b.surf('linen').lathe([[around(0.0035) + 0.0008, y + 0.0032], [around(0.0115) + 0.0008, y + 0.0115]], 20, hat.band, { p: [0, 0, -0.0015], caps: false });
    if (hat.bow) {
      // Pinned to the brim where that stands up, else to the crown above the band.
      const up = left > 0.85, p: V3 = up ? brim(Math.PI / 2, 0.78, -0.0016) : [around(0.017) + 0.0012, y + 0.017, -0.0015];
      b.surf('paint');
      hat.bow.forEach((c, i) => { const r = 0.0082 - i * 0.0027; b.ball(1, c, { p: [p[0] + i * 0.0011, p[1], p[2] + 0.002], s: [0.0022, r, r] }, 1); });
      if (hat.bow.length > 2 && b.lod === 0) for (const s of [-1, 1]) b.surf('linen').limb([p[0] + 0.0008, p[1] - 0.004, p[2] + 0.002 + s * 0.002], [p[0] + 0.0014, p[1] - 0.0145, p[2] + 0.002 + s * 0.0065], 0.0018, 0.0052, hat.bow[s > 0 ? 0 : 1]);
    }
  }
  if (!hat.feather) return;
  const [turn, h, fat, up = 0.011] = hat.feather, r = around(up) + 0.0032, at: V3 = [Math.sin(turn) * r, y + up, Math.cos(turn) * r - 0.0015];
  if (hat.cock) {
    // Long tail feathers curling over backwards.
    for (const [k, len, back] of [[0, 1, 0.024], [1, 0.84, 0.034], [2, 0.7, 0.015]]) {
      const p = (v: number): V3 => [at[0] + 0.002 + k * 0.0012 + v * 0.0035, at[1] + h * len * Math.sin(v * 1.9) * 1.04, at[2] - k * 0.0022 - back * v * v];
      const n = b.lod === 0 ? 5 : 3;
      b.surf('fur').loft(Array.from({ length: n + 1 }, (_, i) => { const v = i / n; return { c: p(v), a: 0.0011 + 0.0011 * Math.sin(v * Math.PI), b: 0.0014 + 0.0038 * fat * 2 * Math.sin(Math.min(1, v * 1.15) * Math.PI) }; }), 5, k === 1 ? '#2f3a35' : o.plume, { ref: [0, 0, 1], caps: true });
    }
  } else plume(b, at, h, o.plume, o.base ?? o.plume, 0.004 * Math.sin(turn), fat, o.tip);
};

/** A countryman's knitted cap, its long end folded over to the right with a tassel. */
export const woolCap = (b: GeoBuilder, color: string, band: string) => {
  const y = BROW;
  b.surf('wool').loft([
    { c: [0, y - 0.006, -0.0015], a: 0.0338, b: 0.0366, color: band }, { c: [0, y - 0.001, -0.0015], a: 0.0352, b: 0.0372, color: band }, { c: [0, y + 0.0085, -0.0018], a: 0.0348, b: 0.0366, color },
    { c: [-0.0015, y + 0.0235, -0.002], a: 0.0312, b: 0.0326 }, { c: [-0.0085, y + 0.0385, -0.0025], a: 0.0228, b: 0.0246 }, { c: [-0.0232, y + 0.0425, -0.003], a: 0.0152, b: 0.0178 }, { c: [-0.0365, y + 0.0312, -0.0035], a: 0.0112, b: 0.0142 },
    { c: [-0.0425, y + 0.0135, -0.004], a: 0.0078, b: 0.0106 }, { c: [-0.0442, y - 0.002, -0.004], a: 0.0032, b: 0.0042 },
  ], 14, color, { caps: 'end' });
  if (b.lod < 2) b.surf('fur').ball(1, band, { p: [-0.0445, y - 0.0085, -0.004], s: [0.0044, 0.0072, 0.0048] }, 1);
};

/** The Norwegian skiers' cap: low and round without a peak, its front raised to an arch that bears the lion of Norway, with a feather at the left. */
export const skiCap = (b: GeoBuilder, o: { plume: string; tip?: string; badge: string }) => {
  const y = BROW;
  b.surf('wool').lathe([[0.0348, y - 0.004], [0.0357, y - 0.0015], [0.0362, y + 0.021], [0.0342, y + 0.0315], [0.0255, y + 0.0375], [0.001, y + 0.0392]], 18, BLACK, { p: [0, 0, -0.0015], caps: false });
  b.sheet((u, v) => {
    const t = (u - 0.5) * 2.5, k = Math.abs(u - 0.5) * 2, h = 0.027 + 0.0285 * Math.pow(1 - Math.pow(k, 2.4), 0.8), r = 0.0374 - v * 0.0012;
    return [Math.sin(t) * r, y - 0.003 + v * h, Math.cos(t) * r - 0.0012];
  }, 14, 3, '#2b2723', '#35312b');
  if (b.lod < 2) {
    // The lion, crowned and striding, axe in paw.
    const z = 0.0376, c = o.badge;
    b.surf('brass').limb([-0.0078, y + 0.0262, z - 0.0008], [0.0068, y + 0.0292, z - 0.0006], 0.0062, 0.0022, c).ball(1, c, { p: [0.0098, y + 0.0342, z - 0.0008], s: [0.0042, 0.0044, 0.0022] }, 1);
    for (const [x0, x1] of [[-0.0072, -0.0102], [-0.0052, -0.0038], [0.0048, 0.0028], [0.0066, 0.0112]]) b.limb([x0, y + 0.0258, z - 0.0006], [x1, y + 0.0165, z - 0.0004], 0.0025, 0.0018, c);
    if (b.lod === 0) b.limb([-0.0078, y + 0.0275, z - 0.0009], [-0.0132, y + 0.0355, z - 0.0032], 0.0018, 0.0016, c).limb([-0.0132, y + 0.0355, z - 0.0032], [-0.0098, y + 0.0402, z - 0.0022], 0.0022, 0.0016, c);
  }
  plume(b, [0.0322, y + 0.0165, 0.0165], 0.082, o.plume, o.plume, 0.005, 1.3, o.tip);
};
