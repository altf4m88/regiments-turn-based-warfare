import * as THREE from 'three';
import { GeoBuilder, Lod, Ring, Skin, V3 } from '../core/GeoBuilder';
import { Nation } from '../../game/types';
import { bicorne, crestedHelmet, czapka, frenchShako, hussarShako, kiwer, oilskinShako, plainShako, raupenhelm, swedishCap, tarleton } from './headgear';
import { BLACK, BRASS, GOLD, LEATHER, STEEL, WHITE } from './palette';
import {
  TORSO_SEG, buildForearm, buildMusket, buildUpperArm, closedCoat, collarPiping, crossbelt, drawHead, drawTorso, shoulderStraps, torsoRings,
} from './soldierModels';
import { FOOT_KIT, RiderBody, RiderUniform, riderUniform } from './uniforms';

export type { RiderBody } from './uniforms';

/*
 * Cavalry. A horse is a trunk with its saddlery, a neck and head, a tail, and four
 * two-part legs; its rider sits on top with jointed arms. Everything is authored in the
 * horse's own space (hooves on y = 0, facing +Z), each moving part about its own joint.
 */

export const HORSE = {
  neck: new THREE.Vector3(0, 0.345, 0.128),
  tail: new THREE.Vector3(0, 0.378, -0.212),
  /** Shoulder and hip joints: x is half the width between the legs. */
  front: { x: 0.0385, y: 0.278, z: 0.118, upper: 0.13, lower: 0.148, a: 0.03, b: -0.03 },
  hind: { x: 0.0425, y: 0.298, z: -0.146, upper: 0.142, lower: 0.162, a: 0.3, b: -0.3 },
} as const;

/** The rider's hips, in the horse's space; his body is a foot soldier's lifted by RIDER_LIFT. */
export const RIDER_LIFT = 0.203;
export const RIDER = {
  hip: 0.209 + RIDER_LIFT,
  shoulder: new THREE.Vector3(0.0585, 0.3405 + RIDER_LIFT, 0),
  neck: new THREE.Vector3(0, 0.369 + RIDER_LIFT, 0.001),
} as const;

export const HORSE_COATS = [
  { coat: '#7b4727', dark: '#1f1713', socks: '#2a1c14', blaze: false }, // bay
  { coat: '#96552b', dark: '#6e3b1c', socks: '#d9d0c0', blaze: true }, // chestnut
  { coat: '#3b3430', dark: '#1a1715', socks: '#2c2623', blaze: false }, // black
  { coat: '#b9b4aa', dark: '#7f7b74', socks: '#8d8880', blaze: false }, // grey
];
export const HORSE_VARIANTS = HORSE_COATS.length;

const coatOf = (v: number) => HORSE_COATS[v % HORSE_COATS.length];

const TRUNK_SEG = 14;
const trunkRings = (): Ring[] => [
  { c: [0, 0.338, -0.236], a: 0.014, b: 0.024 },
  { c: [0, 0.334, -0.226], a: 0.037, b: 0.046, fine: true },
  { c: [0, 0.327, -0.2], a: 0.058, b: 0.066, n: 2.2 },
  { c: [0, 0.322, -0.165], a: 0.0685, b: 0.078, n: 2.2 },
  { c: [0, 0.319, -0.12], a: 0.0705, b: 0.0785, n: 2.15, fine: true },
  { c: [0, 0.315, -0.07], a: 0.0655, b: 0.0735 },
  { c: [0, 0.309, -0.02], a: 0.068, b: 0.0765 },
  { c: [0, 0.305, 0.035], a: 0.0705, b: 0.0825 },
  { c: [0, 0.308, 0.085], a: 0.0675, b: 0.0885, n: 2.1 },
  { c: [0, 0.314, 0.125], a: 0.0595, b: 0.085, n: 2.2 },
  { c: [0, 0.321, 0.16], a: 0.047, b: 0.069, n: 2.2 },
  { c: [0, 0.327, 0.185], a: 0.031, b: 0.047, fine: true },
  { c: [0, 0.33, 0.2], a: 0.01, b: 0.018 },
];

/** Shades a horse: a dark belly, soft hollows behind the elbow and in front of the stifle. */
const horseShade = (b: GeoBuilder) => b.shade((_x, y, z, _nx, ny) => {
  const belly = ny < 0 ? 1 + ny * 0.38 : 1 + ny * 0.06;
  const flank = 1 - 0.2 * Math.exp(-(((z + 0.09) / 0.03) ** 2 + ((y - 0.285) / 0.045) ** 2)) - 0.16 * Math.exp(-(((z - 0.075) / 0.022) ** 2 + ((y - 0.265) / 0.04) ** 2));
  return belly * flank;
});

export const buildHorseTrunk = (variant: number, n: Nation, body: RiderBody, lod: Lod = 0, saddled = true) => {
  const H = coatOf(variant), u = riderUniform(n, body);
  const b = new GeoBuilder(lod);
  const rings = trunkRings();
  b.surf('hide', 'z').loft(rings, TRUNK_SEG, H.coat, { ref: [0, 1, 0], caps: true });
  if (lod === 0) {
    // Muscle of the haunch, shoulder and breast.
    for (const s of [-1, 1]) {
      b.ball(1, H.coat, { p: [s * 0.0375, 0.322, -0.162], s: [0.034, 0.06, 0.054], r: [0.25, 0, s * 0.1] }, 3);
      b.ball(1, H.coat, { p: [s * 0.0335, 0.294, 0.114], s: [0.0305, 0.056, 0.038], r: [-0.28, 0, s * 0.06] }, 3);
      b.ball(1, H.coat, { p: [s * 0.015, 0.302, 0.172], s: [0.0205, 0.03, 0.021] }, 2);
    }
  }
  horseShade(b);
  if (!saddled) return b.build();

  const skin = b.skin(rings, TRUNK_SEG, { ref: [0, 1, 0], axis: 2 });
  // Shabraque: hussars' cloths run back to a point; the others are cut square.
  const pointed = body === 'hussar' ? 0.2 : 0.05;
  const z0 = -0.155, z1 = 0.062, reach = 0.245;
  const shape = (x: number, v: number): [number, number] => {
    const k = Math.abs(x - 0.5) * 2;
    return [0.5 + (x - 0.5) * (0.86 + 0.14 * (1 - v) + (body === 'hussar' ? 0.12 * (1 - v) * (1 - v) : 0)), v - (1 - v) * (1 - v) * pointed * k * k];
  };
  const at = (x: number, v: number, lift = 0): [number, number] => { const [a, c] = shape(x, v); void lift; return [-reach + 2 * reach * a, z0 + (z1 - z0) * c]; };
  b.surf('wool', 'z').patch(skin, -reach, reach, z0, z1, 0.0055, 16, 8, u.cloth, shape);
  if (lod < 2) {
    // A broad band of lace all round the edge.
    const e = 0.032;
    b.surf('linen', 'z');
    const run = (pts: [number, number][]) => b.strap(skin, pts, 0.0125, 0.0075, u.clothTrim, 16);
    run([at(e, 0.93), at(e, 0.6), at(e, 0.3), at(e, 0.07)]);
    run([at(1 - e, 0.93), at(1 - e, 0.6), at(1 - e, 0.3), at(1 - e, 0.07)]);
    run([at(e, 0.07), at(0.25, 0.07), at(0.5, 0.07), at(0.75, 0.07), at(1 - e, 0.07)]);
    if (u.vandyked) {
      // Its inner edge cut into points.
      const saw = (n: number, p: (k: number, d: number) => [number, number]) => b.strap(skin, Array.from({ length: n * 2 + 1 }, (_, i) => p(i / (n * 2), i % 2)), 0.0062, 0.007, u.clothTrim, lod === 0 ? n * 2 : n * 4);
      for (const q of [0, 1]) saw(7, (k, d) => at(q ? 1 - e - 0.022 - d * 0.034 : e + 0.022 + d * 0.034, 0.12 + k * 0.8));
      saw(11, (k, d) => at(e + 0.04 + k * (0.92 - e * 2), 0.125 + d * 0.075));
    }
  }
  // Saddle: sheepskin or leather, with the holsters bulging in front.
  if (u.sheepskin) {
    b.surf('fur', 'z').patch(skin, -0.165, 0.165, -0.085, 0.075, 0.0115, 9, 6, u.sheepskin === BLACK || u.sheepskin === '#26241f' ? '#3a342d' : u.sheepskin);
    if (lod < 2 && u.sheepskinEdge) for (const q of [-1, 1]) {
      // Wolf teeth: a cloth edge cut into points.
      const teeth = Array.from({ length: 15 }, (_, i): [number, number] => [q * (i % 2 ? 0.18 : 0.166), -0.082 + i * 0.011]);
      b.surf('wool').strap(skin, [[q * 0.166, -0.083], [q * 0.166, 0.074]], 0.009, 0.0088, u.sheepskinEdge, 8).strap(skin, teeth, 0.0075, 0.0082, u.sheepskinEdge, lod === 0 ? 14 : 28);
    } else if (lod < 2) b.surf('wool').strap(skin, [[-0.165, -0.08], [-0.165, 0.072]], 0.007, 0.009, '#b3261e', 8).strap(skin, [[0.165, -0.08], [0.165, 0.072]], 0.007, 0.009, '#b3261e', 8);
  } else {
    b.surf('leather', 'z').patch(skin, -0.14, 0.14, -0.07, 0.05, 0.0105, 8, 5, '#5d4027');
  }
  b.surf(u.sheepskin ? 'fur' : 'leather');
  for (const s of [-1, 1]) b.ball(1, u.sheepskin ? (u.sheepskin === WHITE ? WHITE : '#3a342d') : '#5d4027', { p: [s * 0.036, 0.388, 0.067], s: [0.0185, 0.021, 0.026], r: [0.5, 0, s * 0.5] }, 1);
  // Valise strapped behind, with a laced end in the facing colour.
  const vz = -0.118, vy = 0.418;
  b.surf('wool', 'x').loft([
    { c: [-0.077, vy, vz], a: 0.0125, b: 0.0125 }, { c: [-0.074, vy, vz], a: 0.0185, b: 0.0185 }, { c: [0.074, vy, vz], a: 0.0185, b: 0.0185 }, { c: [0.077, vy, vz], a: 0.0125, b: 0.0125 },
  ], 11, u.cloth, { ref: [0, 0, 1], caps: true });
  if (lod < 2) {
    b.surf('linen');
    for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(0.0135, 0.0022, 4, 12), u.clothTrim, { p: [s * 0.0768, vy, vz], r: [0, Math.PI / 2, 0] });
    b.surf('leather');
    for (const x of [-0.034, 0, 0.034]) b.add(new THREE.TorusGeometry(0.0188, 0.0017, 4, 12), WHITE, { p: [x, vy, vz], r: [0, Math.PI / 2, 0] });
    // Girth, breast strap and crupper.
    b.strap(skin, [[0.2, 0.03], [0.35, 0.03], [0.5, 0.03], [0.65, 0.03], [0.8, 0.03]], 0.0135, 0.0025, LEATHER, 14);
    b.strap(skin, [[0.23, 0.05], [0.27, 0.12], [0.3, 0.165]], 0.0085, 0.003, LEATHER, 8).strap(skin, [[-0.23, 0.05], [-0.27, 0.12], [-0.3, 0.165]], 0.0085, 0.003, LEATHER, 8);
    b.strap(skin, [[0, -0.15], [0, -0.2], [0, -0.222]], 0.0085, 0.003, LEATHER, 5);
    b.surf('brass').ball(1, BRASS, { p: [0, 0.31, 0.2035], s: [0.0085, 0.0085, 0.004] }, 1);
  }
  return b.build();
};

/** Neck, head, mane and bridle, pivoting where the neck leaves the withers. */
export const buildHorseHead = (variant: number, lod: Lod = 0, bridled = true) => {
  const H = coatOf(variant);
  const b = new GeoBuilder(lod);
  const o = HORSE.neck;
  const rel = (y: number, z: number): V3 => [0, y - o.y, z - o.z];
  // Neck: deep where it leaves the shoulder, arched along the crest.
  b.surf('hide').loft([
    { c: rel(0.318, 0.118), a: 0.034, b: 0.052 }, { c: rel(0.352, 0.15), a: 0.0375, b: 0.0665 }, { c: rel(0.394, 0.183), a: 0.0315, b: 0.056 },
    { c: rel(0.436, 0.212), a: 0.0262, b: 0.0455 }, { c: rel(0.474, 0.236), a: 0.0232, b: 0.0385 }, { c: rel(0.502, 0.257), a: 0.0205, b: 0.032 }, { c: rel(0.512, 0.272), a: 0.012, b: 0.018 },
  ], 11, H.coat, { ref: [0, 0.45, 1], caps: true });
  // Head: broad cheek, long face, soft muzzle.
  const face: Ring[] = [
    { c: rel(0.518, 0.246), a: 0.0135, b: 0.0145 }, { c: rel(0.51, 0.261), a: 0.0222, b: 0.027 }, { c: rel(0.492, 0.283), a: 0.0248, b: 0.0335, n: 2.2 },
    { c: rel(0.468, 0.307), a: 0.0212, b: 0.0278, n: 2.2 }, { c: rel(0.443, 0.329), a: 0.0166, b: 0.0208, n: 2.2 }, { c: rel(0.42, 0.348), a: 0.0152, b: 0.0182, n: 2.3 },
    { c: rel(0.403, 0.361), a: 0.0162, b: 0.0176, n: 2.4, color: H.dark }, { c: rel(0.39, 0.369), a: 0.0135, b: 0.0135, n: 2.4 }, { c: rel(0.383, 0.372), a: 0.0055, b: 0.0055 },
  ];
  b.loft(face, 11, H.coat, { ref: [0, 0.65, 0.76], caps: true });
  if (H.blaze && lod < 2) b.ball(1, '#e9e2d6', { p: rel(0.486, 0.3268), s: [0.0068, 0.036, 0.0038], r: [-0.565, 0, 0] }, 1); // lying down the slope of the face
  for (const s of [-1, 1]) {
    // Ears, eyes, nostrils.
    b.surf('hide').loft([
      { c: [s * 0.0125, 0.52 - o.y, 0.25 - o.z], a: 0.0062, b: 0.0048 }, { c: [s * 0.0145, 0.532 - o.y, 0.2495 - o.z], a: 0.0072, b: 0.005 }, { c: [s * 0.0158, 0.549 - o.y, 0.254 - o.z], a: 0.0012, b: 0.001 },
    ], 6, H.coat, { caps: true });
    if (lod < 2) {
      b.surf('glass').ball(1, '#120d0a', { p: [s * 0.0225, 0.4945 - o.y, 0.2885 - o.z], s: [0.0042, 0.0058, 0.0062] }, 1);
      b.surf('hide').ball(1, H.dark, { p: [s * 0.0208, 0.5015 - o.y, 0.2905 - o.z], s: [0.0052, 0.0028, 0.0075], r: [0.6, 0, 0] }, 1);
      b.ball(1, '#0f0c0a', { p: [s * 0.0125, 0.4005 - o.y, 0.3705 - o.z], s: [0.0032, 0.0042, 0.004] }, 1);
    }
  }
  // Mane: overlapping locks falling to the right of the crest, and a forelock.
  const locks = lod === 0 ? 13 : lod === 1 ? 6 : 3;
  b.surf('mane').loft([0, 0.25, 0.5, 0.75, 1].map(t => ({ c: [-0.004, 0.394 + t * 0.123 - o.y, 0.127 + t * 0.119 - Math.sin(t * Math.PI) * 0.007 - o.z] as V3, a: 0.0115, b: 0.0115 })), 7, H.dark, { ref: [0, -0.7, 1], caps: true });
  for (let i = 0; i < locks; i++) {
    const t = i / (locks - 1);
    const y = 0.4 + t * 0.119, z = 0.121 + t * 0.118 - Math.sin(t * Math.PI) * 0.007;
    const len = 0.058 - t * 0.014 + (i % 3) * 0.005, w = lod === 0 ? 0.0128 : lod === 1 ? 0.0205 : 0.034;
    b.loft([
      { c: [0.003, y - o.y, z - o.z], a: 0.0048, b: w }, { c: [-0.012, y - o.y - 0.006, z - o.z + 0.003], a: 0.0042, b: w * 1.02 },
      { c: [-0.0265, y - o.y - len * 0.55, z - o.z + 0.011], a: 0.0036, b: w * 0.86 }, { c: [-0.0295, y - o.y - len, z - o.z + 0.0145], a: 0.0012, b: w * 0.24 },
    ], 6, H.dark, { ref: [0, 0.1, 1], caps: true });
  }
  if (lod < 2) for (const x of [-0.004, 0.0045]) b.loft([{ c: [x, 0.523 - o.y, 0.25 - o.z], a: 0.0045, b: 0.004 }, { c: [x * 1.3, 0.512 - o.y, 0.2835 - o.z], a: 0.0048, b: 0.003 }, { c: [x * 1.6, 0.487 - o.y, 0.309 - o.z], a: 0.0012, b: 0.001 }], 5, H.dark, { caps: true });
  if (bridled && lod < 2) {
    // Bridle straps round the face, rosettes, and reins running back along the neck.
    const skin = b.skin(face, 11, { ref: [0, 0.65, 0.76], axis: 2 });
    const band = (z: number, w: number) => { const v = z - o.z; b.strap(skin, [[0, v], [0.25, v], [0.5, v], [0.75, v], [1, v]], w, 0.0022, LEATHER, 16); };
    b.surf('leather');
    band(0.332, 0.0052);
    band(0.273, 0.0052);
    for (const s of [-1, 1]) {
      b.strap(skin, [[s * 0.23, 0.269 - o.z], [s * 0.26, 0.302 - o.z], [s * 0.27, 0.333 - o.z], [s * 0.27, 0.352 - o.z]], 0.0048, 0.0024, LEATHER, 8);
      b.surf('brass').ball(1, BRASS, { p: [s * 0.0238, 0.4995 - o.y, 0.2715 - o.z], s: [0.0022, 0.0048, 0.0048] }, 1);
      b.surf('steel').limb([s * 0.0168, 0.414 - o.y, 0.3485 - o.z], [s * 0.0182, 0.391 - o.y, 0.341 - o.z], 0.0024, 0.0034, STEEL);
      const rein: V3[] = [[s * 0.018, 0.4 - o.y, 0.343 - o.z], [s * 0.0295, 0.408 - o.y, 0.27 - o.z], [s * 0.0335, 0.43 - o.y, 0.195 - o.z], [s * 0.013, 0.459 - o.y, 0.112 - o.z]];
      b.surf('leather');
      for (let i = 0; i < 3; i++) b.limb(rein[i], rein[i + 1], 0.0018, 0.0052, LEATHER, 0.001);
    }
  }
  b.shade((_x, y, _z, _nx, ny) => (0.9 + 0.1 * ny) * (y < 0 ? 0.92 : 1));
  return b.build();
};

/** The tail, hanging from its dock. */
export const buildHorseTail = (variant: number, lod: Lod = 0) => {
  const H = coatOf(variant);
  const b = new GeoBuilder(lod);
  b.surf('mane').loft([
    { c: [0, 0.004, 0.012], a: 0.0095, b: 0.0085 }, { c: [0, -0.004, -0.012], a: 0.0125, b: 0.0115 }, { c: [0, -0.038, -0.031], a: 0.0165, b: 0.0155 },
    { c: [0, -0.09, -0.037], a: 0.0205, b: 0.0185 }, { c: [0, -0.15, -0.031], a: 0.0185, b: 0.0165 }, { c: [0, -0.2, -0.021], a: 0.0095, b: 0.0085 }, { c: [0, -0.228, -0.015], a: 0.0015, b: 0.0015 },
  ], 8, H.dark, { caps: true });
  if (lod === 0) for (const s of [-1, 1]) b.loft([{ c: [s * 0.008, -0.05, -0.032], a: 0.009, b: 0.009 }, { c: [s * 0.016, -0.12, -0.036], a: 0.0095, b: 0.0095 }, { c: [s * 0.0125, -0.19, -0.024], a: 0.0015, b: 0.0015 }], 6, H.dark, { caps: true });
  return b.build();
};

export const buildHorseUpperLeg = (variant: number, front: boolean, lod: Lod = 0) => {
  const H = coatOf(variant);
  const b = new GeoBuilder(lod);
  const L = front ? HORSE.front.upper : HORSE.hind.upper;
  b.surf('hide').loft(front ? [
    { c: [0, 0.034, 0.002], a: 0.012, b: 0.02 }, { c: [0, 0.018, 0.001], a: 0.0215, b: 0.0335, fine: true }, { c: [0, -0.008, 0], a: 0.0232, b: 0.0345 }, { c: [0, -0.045, 0], a: 0.0195, b: 0.0255 },
    { c: [0, -0.085, 0.001], a: 0.0145, b: 0.0175 }, { c: [0, -0.115, 0.002], a: 0.0138, b: 0.0158 }, { c: [0, -L, 0.002], a: 0.0145, b: 0.0165 }, { c: [0, -L - 0.012, 0.001], a: 0.0085, b: 0.0095, fine: true },
  ] : [
    { c: [0, 0.045, 0.01], a: 0.014, b: 0.03 }, { c: [0, 0.022, 0.012], a: 0.0245, b: 0.0465, fine: true }, { c: [0, -0.012, 0.011], a: 0.0265, b: 0.047 }, { c: [0, -0.05, 0.004], a: 0.0215, b: 0.033 },
    { c: [0, -0.09, -0.002], a: 0.0152, b: 0.0205 }, { c: [0, -0.122, -0.004], a: 0.0128, b: 0.0168 }, { c: [0, -L, -0.003], a: 0.0138, b: 0.0185 }, { c: [0, -L - 0.014, -0.001], a: 0.0075, b: 0.0095, fine: true },
  ], 10, H.coat, { caps: true });
  b.shade((x, y, _z, nx) => (y > -0.02 ? 0.93 : 1) * (Math.sign(x) !== Math.sign(nx) ? 0.94 : 1));
  return b.build();
};

/** Cannon bone, fetlock, pastern and hoof, pivoting at the knee or hock. */
export const buildHorseLowerLeg = (variant: number, front: boolean, lod: Lod = 0) => {
  const H = coatOf(variant);
  const b = new GeoBuilder(lod);
  const L = front ? HORSE.front.lower : HORSE.hind.lower;
  const f = L - 0.046;
  b.surf('hide').loft([
    { c: [0, 0.01, front ? 0.001 : -0.004], a: 0.0095, b: 0.0115, color: H.coat, fine: true }, { c: [0, -0.002, front ? 0.002 : -0.003], a: 0.0145, b: front ? 0.0165 : 0.019, color: H.coat },
    { c: [0, -0.022, 0], a: 0.0112, b: 0.0138, color: H.socks }, { c: [0, -f * 0.62, -0.0005], a: 0.0092, b: 0.0118 }, { c: [0, -f, -0.0015], a: 0.0118, b: 0.0142 },
    { c: [0, -f - 0.014, 0.003], a: 0.0098, b: 0.0112 }, { c: [0, -L + 0.0225, 0.0095], a: 0.0128, b: 0.0142 },
    { c: [0, -L + 0.0222, 0.0095], a: 0.0142, b: 0.0158, color: '#332c26', surf: 'hoof' }, { c: [0, -L, 0.012], a: 0.0182, b: 0.0208 },
  ], 9, H.coat, { caps: true });
  if (lod === 0) b.surf('mane').ball(1, H.dark, { p: [0, -f - 0.006, -0.012], s: [0.0075, 0.012, 0.0065], r: [0.4, 0, 0] }, 1); // feather
  b.stain('#7f6a48', (_x, y) => Math.max(0, Math.min(0.45, (-0.07 - y) * 5)));
  return b.build();
};

// ---------------------------------------------------------------------------
// Riders

const RIDER_LEG = { hip: [0.036, 0.424, 0.006] as V3, knee: [0.0905, 0.374, 0.078] as V3, ankle: [0.0965, 0.27, 0.04] as V3 };

const riderHat = (b: GeoBuilder, u: RiderUniform, n: Nation) => {
  const { cockedHat } = FOOT_KIT[n], cords = u.cords ?? u.braid ?? WHITE;
  switch (u.headgear) {
    case 'shako': return frenchShako(b, u.plume, true, { cords, body: u.shako, eagle: u.hat?.eagle });
    case 'czapka': return czapka(b, { cloth: u.bag, plume: u.plume });
    case 'oilskin': return oilskinShako(b);
    case 'hussarshako': return hussarShako(b, { plume: u.plume, base: u.plumeBase, cords, body: u.shako, cockade: u.hat?.cockade });
    case 'kiwer': return kiwer(b, { plume: u.plume, tall: true, cords });
    case 'crested': return crestedHelmet(b, { ridge: u.hat?.crest ?? u.plume });
    case 'raupenhelm': return raupenhelm(b, { plume: u.plume, base: u.plumeBase ?? u.plume, tall: true, fullCrest: true });
    case 'bicorne': return cockedHat ? bicorne(b, { ...cockedHat, ...u.hat?.cocked }, u.hat?.lace ?? null) : undefined;
    case 'swedishcap': return swedishCap(b, { plume: u.plume, bands: u.hat?.shako?.bands, shield: u.hat?.shield, lines: [cords, WHITE] });
    case 'plainshako': return plainShako(b, { ...u.hat?.shako, plume: u.plume, base: u.hat?.base, tip: u.hat?.tip, height: 0.07, cords: u.cords ?? u.braid ?? undefined, cockade: u.hat?.cockade });
    case 'tarleton': return tarleton(b, u.plume, u.hat?.band, u.hat?.crest, u.plumeBase, u.hat?.tip);
  }
  // Busby, colpack or Cossack papakha: a fur cap with its cloth bag falling to the right, cords and (but for the Cossacks) a tall plume.
  const papakha = u.headgear === 'papakha';
  const fur = u.fur ?? (papakha ? '#2d2824' : u.headgear === 'colpack' ? '#4a3524' : '#352b24');
  const h = u.headgear === 'colpack' ? 0.066 : papakha ? 0.071 : 0.078, y = 0.0535;
  b.surf('fur').lathe([[0.0355, y - 0.003], [0.0405, y + 0.004], [0.042, y + h * 0.5], [0.0435, y + h * 0.86], [0.039, y + h], [0.001, y + h + 0.002]], 16, fur, { caps: false, p: [0, 0, -0.001] });
  b.surf('wool').loft([
    { c: [-0.004, y + h - 0.003, -0.002], a: 0.026, b: 0.026 }, { c: [-0.03, y + h + 0.0065, -0.002], a: 0.0165, b: 0.021 },
    { c: [-0.0495, y + h - 0.012, -0.002], a: 0.0065, b: 0.0185 }, { c: [-0.0535, y + h - 0.042, -0.001], a: 0.0045, b: 0.0125 }, { c: [-0.0535, y + h - 0.058, 0], a: 0.001, b: 0.0025 },
  ], 9, u.bag, { ref: [0, 0, 1], caps: true });
  if (b.lod < 2) {
    b.surf('linen').ball(0.005, u.braid ?? WHITE, { p: [-0.0535, y + h - 0.063, 0], s: [1, 1.4, 1] }, 1);
    b.surf('linen');
    const k = b.lod === 0 ? 8 : 5;
    for (let i = 0; i < k; i++) {
      const pt = (j: number): V3 => { const t = (j / k - 0.5) * Math.PI; return [Math.sin(t) * 0.0445, y + h * 0.7 - 0.02 * Math.cos(t), Math.cos(t) * 0.0445]; };
      b.rod(pt(i), pt(i + 1), 0.0019, u.braid ?? WHITE, 4);
    }
  }
  if (papakha) return;
  b.surf('fur').loft([
    { c: [0.016, y + h - 0.006, 0.036], a: 0.0036, b: 0.0036, color: u.plumeBase ?? u.plume }, { c: [0.0165, y + h + 0.018, 0.0355], a: 0.0068, b: 0.0068 },
    { c: [0.017, y + h + 0.034, 0.035], a: 0.0078, b: 0.0078, color: u.plume }, { c: [0.018, y + h + 0.068, 0.0335], a: 0.0068, b: 0.0068 }, { c: [0.0185, y + h + 0.084, 0.0325], a: 0.0018, b: 0.0018 },
  ], 7, u.plume, { caps: true });
};

/** A sash of cords gathered into knots all round. */
const barrelSash = (b: GeoBuilder, skin: Skin, color: string, knots: string, dy: number) => {
  b.surf('wool').strap(skin, [[0, 0.2375 + dy], [0.25, 0.2375 + dy], [0.5, 0.2375 + dy], [0.75, 0.2375 + dy], [1, 0.2375 + dy]], 0.0195, 0.0036, color, 20);
  if (b.lod === 0) for (let i = 0; i < 14; i++) { const s = skin(i / 14, 0.2375 + dy); b.surf('linen').box(0.0052, 0.0205, 0.0025, knots, { p: [s.p.x + s.n.x * 0.004, s.p.y, s.p.z + s.n.z * 0.004], r: [0, Math.atan2(s.n.x, s.n.z), 0] }); }
};

export const buildRiderBody = (body: RiderBody, n: Nation, lod: Lod = 0) => {
  const u = riderUniform(n, body), dy = RIDER_LIFT;
  const b = new GeoBuilder(lod);
  const rings = torsoRings(u.coat, u.breeches, dy);
  const skin = drawTorso(b, rings);
  // Thighs gripping the saddle, boots in the stirrups (under a hussar's overalls, if he wears them).
  const boots = u.boots ?? (body === 'hussar' && !u.overalls), stripe = u.overalls ?? (body === 'chasseur' && !boots ? u.facing : null);
  for (const s of [-1, 1]) {
    const h = RIDER_LEG.hip, k = RIDER_LEG.knee, a = RIDER_LEG.ankle;
    const p = (v: V3, x = 0, y = 0, z = 0): V3 => [s * (v[0] + x), v[1] + y, v[2] + z];
    b.surf('wool').loft([
      { c: p(h, -0.012, 0.002, -0.014), a: 0.018, b: 0.018 }, { c: p(h), a: 0.0262, b: 0.0278 }, { c: [s * 0.066, 0.405, 0.044], a: 0.0238, b: 0.0252 },
      { c: p(k, -0.004, 0.003, -0.008), a: 0.0195, b: 0.0205 }, { c: p(k, 0.001, -0.012, 0.004), a: 0.0186, b: 0.0195 },
      { c: [s * 0.0935, 0.34, 0.068], a: 0.0182, b: 0.0205, color: boots ? '#2b2723' : u.breeches, surf: boots ? 'leather' : 'wool' },
      { c: [s * 0.0955, 0.306, 0.053], a: 0.0165, b: 0.0188 }, { c: p(a, 0, 0.004, 0), a: 0.0138, b: 0.0155, color: '#2b2723', surf: 'leather' }, { c: p(a, 0, -0.016, 0.002), a: 0.013, b: 0.0155 },
    ], 10, u.breeches, { caps: true });
    b.surf('leather').loft([
      { c: p(a, 0, -0.0195, -0.021), a: 0.0085, b: 0.008, n: 3 }, { c: p(a, 0, -0.0165, -0.012), a: 0.0132, b: 0.0125, n: 3 }, { c: p(a, 0.001, -0.0155, 0.01), a: 0.0138, b: 0.0108, n: 3 },
      { c: p(a, 0.003, -0.0145, 0.03), a: 0.0145, b: 0.0082, n: 3 }, { c: p(a, 0.004, -0.0135, 0.0455), a: 0.0068, b: 0.0048, n: 3 },
    ], 8, '#2b2723', { ref: [0, 1, 0], caps: true });
    if (lod < 2) {
      // Stirrup iron and leather, spur, and the stripe or lace down the overalls.
      b.surf('steel').limb(p(a, 0.018, -0.026, 0.016), p(a, 0.014, 0.012, 0.014), 0.0024, 0.0052, STEEL).limb(p(a, -0.0155, -0.026, 0.016), p(a, -0.0125, 0.012, 0.014), 0.0024, 0.0052, STEEL)
        .box(0.036, 0.0032, 0.0095, STEEL, { p: p(a, 0.001, -0.0275, 0.016) });
      b.limb(p(a, 0, -0.01, -0.018), p(a, 0, -0.008, -0.036), 0.0022, 0.0022, STEEL);
      b.surf('leather').limb(p(a, 0.001, 0.014, 0.014), [s * 0.079, 0.392, 0.024], 0.0022, 0.0066, LEATHER);
      if (stripe) b.surf('wool').limb([s * 0.082, 0.42, 0.02], [s * 0.1085, 0.376, 0.07], 0.0028, 0.0062, stripe);
      if (stripe && !boots) b.limb([s * 0.111, 0.366, 0.074], [s * 0.1115, 0.285, 0.044], 0.0028, 0.0062, stripe);
    }
  }
  // Collar.
  b.surf('wool').sheet((x, v) => { const t = (0.06 + x * 0.88) * Math.PI * 2, r = 0.0238 - v * 0.0012; return [Math.sin(t) * r, 0.3585 + dy + v * 0.0225, Math.cos(t) * r]; }, 14, 1, u.collar ?? u.facing, '#3a332c');
  if (u.piping) collarPiping(b, u.piping, dy);
  if (u.straps) shoulderStraps(b, u.straps, dy, u.strapEdge);
  if (u.braid) {
    // Rows of braid with three lines of buttons across the dolman.
    const rows = lod === 0 ? 11 : lod === 1 ? 7 : 4;
    b.surf('linen');
    for (let i = 0; i < rows; i++) {
      const y = 0.252 + dy + (i / (rows - 1)) * 0.093, w = 0.085 + (i / (rows - 1)) * 0.035;
      b.strap(skin, [[-w, y - 0.002], [0, y], [w, y - 0.002]], lod === 0 ? 0.0036 : 0.0055, 0.0019, u.braid, 8);
    }
    if (lod === 0) {
      b.surf('brass');
      for (let i = 0; i < rows; i++) for (const q of [-1, 0, 1]) { const s = skin(q * (0.078 + (i / rows) * 0.03), 0.252 + dy + (i / (rows - 1)) * 0.093); b.ball(0.0027, BRASS, { p: [s.p.x + s.n.x * 0.003, s.p.y, s.p.z + s.n.z * 0.003] }, 0); }
    }
    barrelSash(b, skin, u.sash, u.barrels ?? u.braid, dy);
  } else if (u.buttons !== undefined) {
    // A closed coat, double-breasted or fastened with hidden hooks, and a sash or girdle.
    if (u.buttons) closedCoat(b, skin, u.coat, u.buttons, dy, u.singleBreasted);
    else if (lod < 2) b.surf('wool').strap(skin, [[0.03, 0.25 + dy], [0.03, 0.357 + dy]], 0.0034, 0.0026, u.piping ?? u.facing, 7);
    b.surf('wool').strap(skin, [[0, 0.239 + dy], [0.25, 0.239 + dy], [0.5, 0.239 + dy], [0.75, 0.239 + dy], [1, 0.239 + dy]], 0.0185, 0.0036, u.sash, 18);
  } else {
    // A coloured plastron or the chasseur's pointed lapels, over a striped girdle.
    b.surf('wool').patch(skin, -0.105, 0.105, 0.25 + dy, 0.348 + dy, 0.0022, 8, 7, u.plastron ?? u.coat, (x, v) => [0.5 + (x - 0.5) * (0.6 + 0.4 * v), v]);
    const edge = u.lapelEdge ?? (u.plastron ? WHITE : u.facing);
    if (lod < 2) {
      for (const s of [-1, 1]) b.strap(skin, [[s * 0.063, 0.25 + dy], [s * 0.106, 0.347 + dy]], 0.0032, 0.0032, edge, 7);
      b.strap(skin, [[0, 0.25 + dy], [0, 0.348 + dy]], 0.0028, 0.0034, edge, 6);
      if (u.barrels) barrelSash(b, skin, u.sash, u.barrels, dy);
      else b.strap(skin, [[0, 0.239 + dy], [0.25, 0.239 + dy], [0.5, 0.239 + dy], [0.75, 0.239 + dy], [1, 0.239 + dy]], 0.0165, 0.0034, u.sash, 18);
    }
  }
  crossbelt(b, skin, 1, u.belts ?? WHITE, 0.0115, dy, 0.0045, u.beltEdge);
  if (lod < 2) b.surf('leather').box(0.032, 0.021, 0.012, BLACK, { p: [-0.016, 0.272 + dy, -0.0475], r: [0, 0, -0.35] }).surf('brass').ball(0.0045, BRASS, { p: [-0.016, 0.272 + dy, -0.054], s: [1, 1, 0.3] }, 1);
  if (u.pelisse) {
    // The pelisse slung from the left shoulder, fur at every edge, its empty sleeve swinging.
    const P = u.pelisse, fur = P.fur === BLACK ? '#3a322b' : P.fur, [bag, border] = u.sabretache ?? [u.cloth, u.clothTrim];
    const at = (x: number, v: number, out = 0): V3 => {
      const t = (0.12 + x * 0.3) * Math.PI * 2, fold = Math.sin(x * 15 + 1) * 0.0055 * v;
      return [0.014 + Math.sin(t) * (0.066 + v * 0.014 + fold + out), 0.35 + dy - v * (0.098 + Math.sin(x * Math.PI) * 0.026), -0.004 + Math.cos(t) * (0.047 + v * 0.012 + fold + out)];
    };
    b.surf('wool').sheet((x, v) => at(x, v), 9, 5, P.cloth, '#d8cdb6');
    b.surf('fur');
    const tube = (pts: V3[], r: number) => b.loft(pts.map(c => ({ c, a: r, b: r })), 6, fur, { ref: [0.3, 0.2, 1], caps: true });
    const N = lod === 0 ? 9 : 5;
    tube(Array.from({ length: N }, (_, i) => at(i / (N - 1), 1, 0.001)), 0.0068);
    tube(Array.from({ length: 5 }, (_, i) => at(0, i / 4, 0.001)), 0.0062);
    tube(Array.from({ length: 5 }, (_, i) => at(1, i / 4, 0.001)), 0.0062);
    b.ball(1, fur, { p: [0.043, 0.3535 + dy, 0.004], s: [0.036, 0.0085, 0.036] }, 1);
    b.surf('wool').loft([{ c: [0.077, 0.335 + dy, 0.004], a: 0.0135, b: 0.0145 }, { c: [0.0925, 0.285 + dy, -0.002], a: 0.0128, b: 0.0138 }, { c: [0.0985, 0.236 + dy, -0.006], a: 0.0118, b: 0.0128 }], 8, P.cloth, { caps: true });
    b.surf('fur').ball(1, fur, { p: [0.099, 0.233 + dy, -0.006], s: [0.0155, 0.0072, 0.0165] }, 1);
    if (u.braid && lod < 2) {
      b.surf('linen');
      for (let i = 0; i < 6; i++) { const v = 0.12 + i * 0.13; b.limb(at(0.03, v, 0.003), at(0.17, v, 0.003), 0.0026, 0.0036, u.braid).limb(at(0.17, v, 0.003), at(0.31, v, 0.003), 0.0026, 0.0036, u.braid); }
    }
    // Sabretache on its long slings.
    const tz = -0.05, ty = 0.272;
    b.surf('wool').box(0.0055, 0.064, 0.05, bag, { p: [0.1085, ty, tz], r: [0.12, 0, 0.05] });
    if (lod < 2) {
      b.surf('linen').box(0.006, 0.0665, 0.0525, border, { p: [0.1075, ty, tz], r: [0.12, 0, 0.05] });
      b.surf('brass').ball(1, GOLD, { p: [0.1122, ty + 0.002, tz], s: [0.0022, 0.0125, 0.0115] }, 1);
      b.surf('leather').limb([0.106, 0.302, -0.06], [0.056, 0.43, -0.024], 0.0022, 0.0045, WHITE).limb([0.106, 0.302, -0.038], [0.056, 0.43, -0.008], 0.0022, 0.0045, WHITE);
    }
  }
  // Scabbard hanging at the left side: steel, or a Cossack's leather.
  b.surf(u.scabbard ? 'leather' : 'steel');
  const sc: V3[] = [[0.071, 0.408, -0.022], [0.099, 0.345, -0.066], [0.114, 0.278, -0.121], [0.1165, 0.226, -0.183]];
  for (let i = 0; i < 3; i++) b.limb(sc[i], sc[i + 1], 0.0062, 0.0115, u.scabbard ?? STEEL, 0.0015);
  if (u.wings && lod < 2) for (const s of [-1, 1]) b.surf('wool').ball(1, u.wings, { p: [s * 0.064, 0.355 + dy, 0], s: [0.02, 0.006, 0.02] }, 1);
  b.shade((x, y, _z, _nx, ny) => (1 - Math.max(0, 1 - Math.hypot((Math.abs(x) - 0.058) / 0.02, (y - 0.3 - dy) / 0.045)) * 0.28) * (0.9 + 0.1 * ny));
  return b.build();
};

export const buildRiderHead = (body: RiderBody, n: Nation, lod: Lod = 0) => {
  const b = new GeoBuilder(lod);
  const u = riderUniform(n, body);
  drawHead(b, u);
  riderHat(b, u, n);
  b.shade((_x, y, z, _nx, ny) => (y < 0.05 && y > 0.036 && z > 0 ? 0.84 : 1) * (y < 0.014 ? 0.8 : 1) * (0.9 + 0.1 * ny));
  return b.build();
};

export const buildRiderUpperArm = (body: RiderBody, n: Nation, lod: Lod) => {
  const u = riderUniform(n, body);
  return buildUpperArm(u.coat, u.shoulders ?? { kind: 'strap', color: u.coat }, lod);
};
export const buildRiderForearm = (body: RiderBody, n: Nation, lod: Lod) => {
  const u = riderUniform(n, body);
  return buildForearm(u.coat, u.facing, u.braid ?? u.piping ?? null, lod, u.gloves === undefined ? WHITE : u.gloves);
};

export type RiderWeapon = 'sabre' | 'carbine' | 'guidon' | 'lance';

/** Points along a light-cavalry sabre's blade: how far out, and how far the curve has risen. */
export const SABRE = { hilt: 0.03, tip: 0.262, rise: (z: number) => 0.62 * Math.pow(Math.max(0, z - 0.03), 2) } as const;

export const buildSabre = (lod: Lod = 0) => {
  const b = new GeoBuilder(lod);
  b.surf('leather', 'z').loft([{ c: [0, 0.002, -0.026], a: 0.0042, b: 0.0056 }, { c: [0, 0, -0.008], a: 0.0046, b: 0.0058 }, { c: [0, 0, 0.02], a: 0.004, b: 0.0048 }], 7, '#2d2620', { ref: [0, 1, 0], caps: true });
  // Stirrup hilt.
  b.surf('steel').limb([0, 0.004, 0.022], [0, -0.0175, 0.018], 0.0042, 0.0034, STEEL).limb([0, -0.0175, 0.018], [0, -0.0185, -0.012], 0.0036, 0.0028, STEEL).limb([0, -0.0185, -0.012], [0, 0.0035, -0.03], 0.0036, 0.0028, STEEL)
    .limb([0, 0.0035, 0.022], [0, 0.0135, 0.0235], 0.0036, 0.003, STEEL);
  const zs = lod === 0 ? [0.022, 0.06, 0.1, 0.14, 0.18, 0.215, 0.24] : [0.022, 0.1, 0.18, 0.235];
  b.surf('steel', 'z').loft([
    ...zs.map(z => ({ c: [0, SABRE.rise(z), z] as V3, a: 0.0015, b: 0.0056 + (z > 0.12 ? 0.0006 : 0), n: 1.5 })),
    { c: [0, SABRE.rise(SABRE.tip) + 0.004, SABRE.tip], a: 0.0003, b: 0.0006 },
  ], 6, '#dfe4e8', { ref: [0, 1, 0], caps: true });
  return b.build();
};

export const GUIDON_HANG = 0.42;
const buildLance = (lod: Lod) => {
  const b = new GeoBuilder(lod);
  b.surf('wood', 'z').rod([0, 0, -0.1], [0, 0, 0.45], 0.0055, '#6b4424', b.seg(8));
  b.surf('brass').loft([{ c: [0, 0, 0.445], a: 0.0085, b: 0.0085 }, { c: [0, 0, 0.455], a: 0.0085, b: 0.0085 }], 8, GOLD, { ref: [0, 1, 0], caps: true });
  b.surf('steel').loft([{ c: [0, 0, 0.455], a: 0.0045, b: 0.0025 }, { c: [0, 0, 0.47], a: 0.0095, b: 0.0032 }, { c: [0, 0, 0.51], a: 0.0005, b: 0.0004 }], 6, STEEL, { ref: [0, 1, 0], caps: true });
  return b.build();
};

/** How far a lance reaches beyond the hand that holds it. */
export const LANCE_TIP = 0.565;

/** A lancer's lance gripped at its balance, with a swallow-tailed pennon, crimson over white, streaming to +Y. */
const buildPennonLance = (lod: Lod) => {
  const b = new GeoBuilder(lod);
  b.surf('wood', 'z').rod([0, 0, -0.215], [0, 0, 0.5], 0.0058, '#3a2c22', b.seg(8), 0.0046);
  b.surf('leather').loft([{ c: [0, 0, -0.03], a: 0.0074, b: 0.0074 }, { c: [0, 0, 0.03], a: 0.0074, b: 0.0074 }], 8, WHITE, { ref: [0, 1, 0], caps: true });
  b.surf('steel').loft([{ c: [0, 0, 0.492], a: 0.0062, b: 0.0062 }, { c: [0, 0, 0.508], a: 0.0052, b: 0.0036 }, { c: [0, 0, 0.527], a: 0.0092, b: 0.0032 }, { c: [0, 0, LANCE_TIP], a: 0.0005, b: 0.0004 }], 6, STEEL, { ref: [0, 1, 0], caps: true })
    .loft([{ c: [0, 0, -0.232], a: 0.0012, b: 0.0012 }, { c: [0, 0, -0.213], a: 0.0068, b: 0.0068 }, { c: [0, 0, -0.2], a: 0.0066, b: 0.0066 }], 7, STEEL, { ref: [0, 1, 0], caps: true });
  // Each half of the pennon tapers to its own tail; the wind bellies it, and it hangs back towards the hand.
  const half = (top: boolean, color: string) => b.surf('wool').sheet((u, v) => {
    const z = 0.484 - (top ? v : 1 + v) * 0.043, notch = top ? 1 - v * 0.34 : 0.66 + v * 0.34, len = 0.146 * notch;
    return [Math.sin(u * 5.2 + (top ? 0 : 0.35) + v * 0.5) * 0.0105 * u, 0.004 + u * len, z - u * 0.043];
  }, lod === 0 ? 9 : 5, 2, color, color);
  half(true, '#ad2446');
  half(false, '#f1eee6');
  return b.build();
};

/** A Cossack's lance: a long red shaft with a plain steel point, a thong at the balance and neither pennon nor butt spike. */
const buildCossackLance = (lod: Lod) => {
  const b = new GeoBuilder(lod);
  b.surf('wood', 'z').rod([0, 0, -0.27], [0, 0, 0.5], 0.006, '#8f3226', b.seg(8), 0.0048);
  b.surf('steel').loft([{ c: [0, 0, 0.49], a: 0.0064, b: 0.0064 }, { c: [0, 0, 0.51], a: 0.0056, b: 0.0042 }, { c: [0, 0, 0.526], a: 0.0082, b: 0.0036 }, { c: [0, 0, LANCE_TIP], a: 0.0005, b: 0.0004 }], 6, STEEL, { ref: [0, 1, 0], caps: true });
  if (lod < 2) b.surf('leather').limb([0, 0.006, 0.05], [0, 0.03, 0.02], 0.003, 0.0016, LEATHER).limb([0, 0.03, 0.02], [0, 0.006, -0.02], 0.003, 0.0016, LEATHER);
  return b.build();
};

export const buildRiderWeapon = (w: RiderWeapon, n: Nation, lod: Lod) => (w === 'lance' ? (n === 'russian' ? buildCossackLance(lod) : buildPennonLance(lod)) : w === 'sabre' ? buildSabre(lod) : w === 'carbine' ? buildMusket(n, lod, { carbine: true }) : buildLance(lod));

/** A horse standing in the lines: one still model for the camps behind each army. */
export const buildTetheredHorse = (variant: number, n: Nation, lod: Lod = 1) => {
  const b = new GeoBuilder(lod);
  const trunk = buildHorseTrunk(variant, n, 'hussar', lod);
  b.merge(trunk);
  b.merge(buildHorseHead(variant, lod), { p: [HORSE.neck.x, HORSE.neck.y, HORSE.neck.z], r: [0.32, 0, 0] });
  b.merge(buildHorseTail(variant, lod), { p: [HORSE.tail.x, HORSE.tail.y, HORSE.tail.z] });
  for (const front of [true, false]) {
    const J = front ? HORSE.front : HORSE.hind;
    for (const s of [-1, 1]) {
      const kz = J.z - Math.sin(J.a) * J.upper, ky = J.y - Math.cos(J.a) * J.upper;
      b.merge(buildHorseUpperLeg(variant, front, lod), { p: [s * J.x, J.y, J.z], r: [J.a, 0, 0] });
      b.merge(buildHorseLowerLeg(variant, front, lod), { p: [s * J.x, ky, kz], r: [J.a + J.b, 0, 0] });
    }
  }
  return b.build();
};
