import * as THREE from 'three';
import { GeoBuilder, Lod, Paint, V3 } from '../core/GeoBuilder';
import type { Surface } from '../materials/surfaces';
import { Nation } from '../../game/types';
import { BRASS, IRON } from './palette';
import { CARRIAGE, CARRIAGE_FITTINGS } from './uniforms';

/*
 * Guns: a turned bronze barrel on its painted carriage, with the wheels as separate
 * models so they roll. Wheels stand on y = 0 and the gun points along +Z.
 */

export const WHEEL_R = 0.158;
export const WHEEL_X = 0.128;

/** A 6- or 8-pounder field gun, a Russian Position Battery's long 12-pounder and short, wide-mouthed unicorn, and the Austrian cavalry gun, whose crew rode on it. */
export type GunPiece = 'field' | 'heavy' | 'unicorn' | 'wurst';

/** Muzzle and vent of each piece, the height and tilt its barrel is laid at, its bore, and how big it stands. */
export const GUNS: Record<GunPiece, { muzzle: THREE.Vector3; vent: THREE.Vector3; y: number; tilt: number; bore: number; scale: number }> = {
  field: { muzzle: new THREE.Vector3(0, 0.258, 0.292), vent: new THREE.Vector3(0, 0.272, -0.098), y: 0.2465, tilt: 0.045, bore: 0.0142, scale: 1 },
  heavy: { muzzle: new THREE.Vector3(0, 0.27, 0.345), vent: new THREE.Vector3(0, 0.28, -0.098), y: 0.251, tilt: 0.045, bore: 0.0172, scale: 1.15 },
  wurst: { muzzle: new THREE.Vector3(0, 0.258, 0.292), vent: new THREE.Vector3(0, 0.272, -0.098), y: 0.2465, tilt: 0.045, bore: 0.0142, scale: 1 },
  unicorn: { muzzle: new THREE.Vector3(0, 0.29, 0.19), vent: new THREE.Vector3(0, 0.288, -0.075), y: 0.262, tilt: 0.13, bore: 0.0262, scale: 1.1 },
};

/** How far behind the axle the eye at the end of the trail lies. */
export const TRAIL: Record<GunPiece, number> = { field: 0.485, wurst: 0.6, heavy: 0.485, unicorn: 0.485 };

/** Where the crew of a cavalry gun sit along its trail, from the axle back. */
export const SEATS: V3[] = [-0.155, -0.25, -0.345, -0.44].map(z => [0, 0.2535 + (z + 0.115) * 0.332, z]);

/** How each army builds its field pieces: the thickness of the barrel, one stout block for a trail or two bracket cheeks, and where the ready ammunition rides: in a chest between the cheeks, or in two on the axle. */
const MAKE: Record<Nation, { girth: number; trail: 'block' | 'bracket'; chest: 'axle' | 'trail' | null }> = {
  british: { girth: 1, trail: 'block', chest: 'axle' },
  french: { girth: 1.04, trail: 'bracket', chest: 'trail' },
  prussian: { girth: 1, trail: 'bracket', chest: null },
  russian: { girth: 1.07, trail: 'bracket', chest: null },
  austrian: { girth: 0.97, trail: 'bracket', chest: 'trail' },
  polish: { girth: 1.04, trail: 'bracket', chest: 'trail' },
  spanish: { girth: 1.04, trail: 'bracket', chest: 'trail' },
  bavarian: { girth: 1, trail: 'bracket', chest: null },
  saxon: { girth: 1, trail: 'bracket', chest: null },
  swedish: { girth: 0.97, trail: 'bracket', chest: null },
  portuguese: { girth: 1, trail: 'bracket', chest: null },
  danish: { girth: 1.02, trail: 'bracket', chest: null },
  neapolitan: { girth: 1.04, trail: 'bracket', chest: 'trail' },
};

const BRONZE = '#b08a45';
const BRONZE_DARK = '#8f6d34';

/** What binds a carriage together: black iron, the Saxons' yellow metal, or iron that the Danes painted yellow. */
const fittings = (n: Nation, iron: string): [Surface, string] => (CARRIAGE_FITTINGS[n] ? [n === 'saxon' ? 'brass' : 'paint', CARRIAGE_FITTINGS[n]!] : ['iron', iron]);

/** Half-profile of a 6- or 8-pounder from muzzle face to cascable: [radius, distance from the trunnions]. */
const barrel = (n: Nation, piece: GunPiece): [number, number, Paint?, Surface?][] => {
  // A gun-howitzer: short, thick and wide at the mouth, swelling again over the chamber.
  if (piece === 'unicorn') return [
    [0.0255, 0.19], [0.0375, 0.19], [0.0415, 0.186], [0.0418, 0.175], [0.038, 0.165], [0.0362, 0.158], [0.0374, 0.154], [0.0374, 0.149], [0.0352, 0.146],
    [0.0362, 0.09], [0.038, 0.087], [0.0384, 0.079], [0.0366, 0.076], [0.0375, 0.03], [0.0394, 0.026], [0.0396, 0.017], [0.0376, 0.014],
    [0.0386, -0.045], [0.0402, -0.05], [0.0404, -0.062], [0.037, -0.07], [0.027, -0.088], [0.0135, -0.1], [0.0096, -0.108], [0.0142, -0.115], [0.0146, -0.122], [0.009, -0.13], [0.0005, -0.132],
  ];
  // A 12-pounder is thicker all along and longer before the trunnions.
  const long = piece === 'heavy' ? 1.18 : 1;
  const k = piece === 'heavy' ? 1.2 : MAKE[n].girth;
  return ([
    [0.0135, 0.2915], [0.0262, 0.2915], [0.0285, 0.288], [0.0292, 0.28], [0.0268, 0.268], [0.0232, 0.254], [0.0248, 0.2505], [0.0248, 0.2465], [0.0225, 0.243],
    [0.0232, 0.18], [0.0243, 0.12], [0.0272, 0.117], [0.0274, 0.11], [0.0258, 0.1075], [0.0272, 0.045], [0.0282, -0.005], [0.031, -0.008], [0.0312, -0.0165], [0.0292, -0.019],
    [0.0305, -0.075], [0.0345, -0.0785], [0.0348, -0.0885], [0.0318, -0.0925], [0.0245, -0.102], [0.0125, -0.109], [0.0092, -0.115], [0.0135, -0.121], [0.0142, -0.127], [0.009, -0.134], [0.0005, -0.136],
  ] as [number, number][]).map(([r, z]) => [r * k, z > 0 ? z * long : z]);
};

export const buildGun = (n: Nation, lod: Lod = 0, piece: GunPiece = 'field') => {
  const b = new GeoBuilder(lod), { y: height, tilt, bore, muzzle } = GUNS[piece];
  const light = piece === 'field' || piece === 'wurst', long = piece === 'wurst';
  const mouth = light ? 0.2915 : muzzle.z, thick = light ? 0 : piece === 'heavy' ? 0.004 : 0.0125;
  const c = CARRIAGE[n], { trail, chest } = MAKE[n];
  const [metal, strap] = fittings(n, '#3f4146');
  const barrelAt = b.mark();
  const prof = barrel(n, piece).filter((_, i) => lod === 0 || lod === 1 && i % 2 === 0 || i % 4 === 0 || i === 0).reverse();
  b.surf('bronze', 'z').lathe(prof, 20, BRONZE, { caps: 'start' });
  b.surf('plain').cyl(bore, bore, 0.002, b.seg(16), '#0b0908', { p: [0, mouth, 0] }); // the bore
  b.place(barrelAt, { r: [Math.PI / 2 - tilt, 0, 0], p: [0, height, 0] });
  const lay = (y: number, z: number): V3 => [0, height + thick + y + z * tilt, z];
  // Trunnions and the lifting dolphins over them.
  b.surf('bronze').rod([-0.05, height - 0.0035, 0.012], [0.05, height - 0.0035, 0.012], 0.0125, BRONZE_DARK, b.seg(12));
  if (lod < 2) {
    for (const s of [-1, 1]) {
      const pts: V3[] = [lay(0.0255, -0.012), lay(0.0395, 0.002), lay(0.0405, 0.022), lay(0.0265, 0.036)].map(p => [s * 0.0105, p[1], p[2]]);
      for (let i = 0; i < 3; i++) b.rod(pts[i], pts[i + 1], 0.0036, BRONZE, 6);
    }
    b.surf('plain').cyl(0.0022, 0.0022, 0.002, 6, '#17120d', { p: lay(0.0312, -0.066) });
    // The royal or imperial cipher in relief.
    b.surf('bronze').ball(1, BRONZE_DARK, { p: lay(0.0298, -0.044), s: [0.0085, 0.0022, 0.0095] }, 1);
  }
  // Carriage.
  b.surf('paint', 'z');
  if (trail === 'block') {
    // Block trail: one stout beam from the axle to the ground, with short cheeks.
    b.loft([
      { c: [0, 0.182, 0.035], a: 0.024, b: 0.026, n: 6 }, { c: [0, 0.174, -0.03], a: 0.025, b: 0.03, n: 6 }, { c: [0, 0.135, -0.16], a: 0.0245, b: 0.026, n: 6 },
      { c: [0, 0.078, -0.32], a: 0.022, b: 0.022, n: 6 }, { c: [0, 0.036, -0.43], a: 0.02, b: 0.0195, n: 6 }, { c: [0, 0.021, -0.47], a: 0.0165, b: 0.012, n: 6 },
    ], 8, c, { ref: [0, 1, 0], caps: true });
    for (const s of [-1, 1]) b.loft([
      { c: [s * 0.0355, 0.212, 0.075], a: 0.0085, b: 0.016, n: 6 }, { c: [s * 0.0355, 0.214, 0.03], a: 0.0095, b: 0.03, n: 6 }, { c: [s * 0.0355, 0.206, -0.035], a: 0.0095, b: 0.032, n: 6 }, { c: [s * 0.0325, 0.18, -0.12], a: 0.0085, b: 0.022, n: 6 },
    ], 8, c, { ref: [0, 1, 0], caps: true });
  } else if (long) {
    // The cavalry gun's trail is half as long again, to seat the crew.
    for (const s of [-1, 1]) b.loft([
      { c: [s * 0.0365, 0.212, 0.08], a: 0.0092, b: 0.017, n: 6 }, { c: [s * 0.037, 0.21, 0.03], a: 0.0095, b: 0.034, n: 6 }, { c: [s * 0.0375, 0.197, -0.05], a: 0.0095, b: 0.035, n: 6 },
      { c: [s * 0.039, 0.16, -0.18], a: 0.0092, b: 0.027, n: 6 }, { c: [s * 0.041, 0.102, -0.36], a: 0.009, b: 0.023, n: 6 }, { c: [s * 0.042, 0.043, -0.54], a: 0.009, b: 0.0205, n: 6 }, { c: [s * 0.042, 0.023, -0.59], a: 0.008, b: 0.011, n: 6 },
    ], 8, c, { ref: [0, 1, 0], caps: true });
    b.surf('paint', 'x').box(0.072, 0.03, 0.024, c, { p: [0, 0.196, 0.066] }).box(0.075, 0.024, 0.026, c, { p: [0, 0.158, -0.15], r: [-0.32, 0, 0] }).box(0.082, 0.026, 0.03, c, { p: [0, 0.047, -0.552], r: [-0.32, 0, 0] });
  } else {
    // Bracket trail, of Gribeauval's pattern: two long cheeks joined by transoms.
    for (const s of [-1, 1]) b.loft([
      { c: [s * 0.0365, 0.212, 0.08], a: 0.0092, b: 0.017, n: 6 }, { c: [s * 0.037, 0.21, 0.03], a: 0.0095, b: 0.034, n: 6 }, { c: [s * 0.0375, 0.196, -0.05], a: 0.0095, b: 0.036, n: 6 },
      { c: [s * 0.039, 0.15, -0.17], a: 0.0092, b: 0.028, n: 6 }, { c: [s * 0.041, 0.082, -0.33], a: 0.009, b: 0.023, n: 6 }, { c: [s * 0.042, 0.036, -0.44], a: 0.009, b: 0.0205, n: 6 }, { c: [s * 0.042, 0.022, -0.475], a: 0.008, b: 0.011, n: 6 },
    ], 8, c, { ref: [0, 1, 0], caps: true });
    b.surf('paint', 'x').box(0.072, 0.03, 0.024, c, { p: [0, 0.196, 0.066] }).box(0.075, 0.026, 0.028, c, { p: [0, 0.146, -0.16], r: [-0.4, 0, 0] }).box(0.082, 0.026, 0.03, c, { p: [0, 0.04, -0.436], r: [-0.42, 0, 0] });
  }
  // Ammunition chest riding between the cheeks, or a pair of them on the axle.
  if (long) {
    // The "Wurst": a long chest whose lid is padded and covered with leather, for the crew to ride astride, and boards on either side for their feet.
    b.surf('paint', 'x').box(0.06, 0.036, 0.37, c, { p: [0, 0.1475, -0.306], r: [-0.3206, 0, 0] });
    const pad = (z: number, drop = 0): V3 => [0, 0.236 + (z + 0.115) * 0.332 - drop, z];
    b.surf('leather').loft([
      { c: pad(-0.108, 0.003), a: 0.008, b: 0.025 }, { c: pad(-0.12), a: 0.0165, b: 0.037 }, { c: pad(-0.2), a: 0.0175, b: 0.038 }, { c: pad(-0.3), a: 0.0175, b: 0.038 }, { c: pad(-0.4), a: 0.0175, b: 0.038 }, { c: pad(-0.49), a: 0.0165, b: 0.037 }, { c: pad(-0.502, 0.003), a: 0.008, b: 0.025 },
    ], 10, '#5b3d28', { ref: [0, 1, 0], caps: true });
    if (lod < 2) for (const s of [-1, 1]) {
      // Brass nails along the leather, and the foot boards on their irons.
      for (let i = 0; i < 12; i++) { const p = pad(-0.13 - i * 0.032, 0.0105); b.surf('brass').ball(0.0026, '#d2a947', { p: [s * 0.0362, p[1], p[2]] }, 0); }
      b.surf('wood', 'z').limb([s * 0.088, 0.13, -0.135], [s * 0.088, 0.036, -0.42], 0.024, 0.0062, '#8b6a42');
      for (const z of [-0.17, -0.375]) b.surf(metal).rod([s * 0.044, 0.166 + (z + 0.17) * 0.332, z], [s * 0.088, 0.116 + (z + 0.17) * 0.332, z], 0.003, strap, 5);
    }
  } else if (chest === 'trail') {
    b.surf('paint', 'x').box(0.066, 0.044, 0.085, c, { p: [0, 0.158, -0.238], r: [-0.4, 0, 0] }).prism(0.074, 0.018, 0.094, c, { p: [0, 0.179, -0.247], r: [-0.4, 0, 0] });
  } else if (chest === 'axle') {
    for (const s of [-1, 1]) b.surf('paint', 'x').box(0.05, 0.05, 0.07, c, { p: [s * 0.078, 0.193, 0.0] }).surf('leather').box(0.053, 0.006, 0.074, '#33302c', { p: [s * 0.078, 0.2205, 0] });
  }
  // Axle-tree, elevating screw, ironwork.
  b.surf('paint', 'x').box(WHEEL_X * 2 - 0.03, 0.03, 0.03, c, { p: [0, WHEEL_R, 0.0] });
  b.surf('iron').rod([-WHEEL_X - 0.026, WHEEL_R, 0], [WHEEL_X + 0.026, WHEEL_R, 0], 0.0085, IRON, b.seg(9));
  b.rod([0, 0.128, -0.082], [0, 0.216, -0.084], 0.0062, '#8a8d93', b.seg(8));
  if (lod < 2) {
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; b.limb([Math.cos(a) * 0.02, 0.198, -0.083 + Math.sin(a) * 0.02], [-Math.cos(a) * 0.02, 0.198, -0.083 - Math.sin(a) * 0.02], 0.0038, 0.0038, '#8a8d93'); }
    b.surf(metal);
    for (const s of [-1, 1]) {
      b.box(0.0215, 0.006, 0.046, strap, { p: [s * 0.0368, 0.2475, 0.012] }); // cap squares
      b.box(0.0225, 0.07, 0.0075, strap, { p: [s * 0.0365, 0.208, 0.045] }).box(0.0225, 0.07, 0.0075, strap, { p: [s * 0.0368, 0.2, -0.028] });
      b.ball(0.0042, strap, { p: [s * 0.0365, 0.2535, 0.012] }, 0);
      // Trail handles for running the gun up.
      b.add(new THREE.TorusGeometry(0.015, 0.0024, 4, 10, Math.PI), strap, { p: [s * (trail === 'block' ? 0.0225 : 0.0525), 0.06, long ? -0.49 : -0.375], r: [0, s * Math.PI / 2, -s * Math.PI / 2] });
    }
    b.add(new THREE.TorusGeometry(0.017, 0.0036, 5, 12), strap, { p: [0, 0.018, -TRAIL[piece]], r: [Math.PI / 2, 0, 0] }); // towing eye
    // Sponge bucket slung under the axle, drag chain, spare rammer along the trail.
    b.surf(metal).rod([0.052, 0.135, 0.036], [0.052, 0.112, 0.036], 0.0016, strap, 4);
    b.surf('wood').lathe([[0.0165, 0.066], [0.0195, 0.112]], 12, '#6f4c2a', { p: [0.052, 0, 0.036], caps: true });
    b.surf(metal).lathe([[0.0182, 0.078], [0.0185, 0.083]], 12, strap, { p: [0.052, 0, 0.036], caps: false }).lathe([[0.02, 0.102], [0.0202, 0.107]], 12, strap, { p: [0.052, 0, 0.036], caps: false });
    b.surf('wood', 'z').rod([-0.053, 0.162, 0.02], [-0.056, 0.055, -0.39], 0.0048, '#94683a', 6);
  }
  b.stain('#7f6a48', (_x, y) => Math.max(0, 0.075 - y) * 5);
  b.shade((_x, y, _z, _nx, ny) => (0.88 + 0.12 * ny) * (y < 0.05 ? 0.85 : 1));
  return b.build();
};

/** A limber: how large its wheels are beside a gun's, the pin that a trail is hooked over, and where each horse of the pair stands before it. */
export const LIMBER = { wheel: 0.74, pintle: [0, 0.158, -0.055] as V3, horse: { x: 0.089, z: 0.565 } } as const;

/** The light carriage that a gun's trail is hooked to, its pole running forward between the horses. The Swedes carried ammunition on theirs; the Austrian cavalry batteries', on pack horses. */
export const buildLimber = (n: Nation, lod: Lod = 0) => {
  const b = new GeoBuilder(lod), c = CARRIAGE[n], R = WHEEL_R * LIMBER.wheel, [px, py, pz] = LIMBER.pintle;
  const [metal, strap] = fittings(n, '#3f4146');
  b.surf('paint', 'x').box(WHEEL_X * 2 - 0.03, 0.028, 0.03, c, { p: [0, R, 0] }).box(0.13, 0.026, 0.036, c, { p: [0, R + 0.026, 0] });
  b.surf('iron').rod([-WHEEL_X - 0.026, R, 0], [WHEEL_X + 0.026, R, 0], 0.0078, IRON, b.seg(9));
  // Two rails under a splinter bar with its swingletrees, and the pole.
  b.surf('paint', 'z');
  for (const s of [-1, 1]) b.limb([s * 0.036, R + 0.02, -0.06], [s * 0.026, R + 0.036, 0.18], 0.013, 0.017, c);
  b.limb([0, R + 0.026, 0], [0, 0.232, 0.735], 0.0155, 0.0155, c, 0.004);
  b.surf('paint', 'x').box(0.27, 0.0135, 0.018, c, { p: [0, R + 0.049, 0.168] });
  if (lod < 2) {
    for (const s of [-1, 1]) b.surf('wood', 'x').rod([s * (LIMBER.horse.x - 0.076), 0.19, 0.166], [s * (LIMBER.horse.x + 0.076), 0.19, 0.166], 0.0052, '#8b6a42', 6).surf(metal).rod([s * LIMBER.horse.x, R + 0.049, 0.176], [s * LIMBER.horse.x, 0.19, 0.166], 0.0035, strap, 5);
    b.surf('iron').rod([0, 0.2305, 0.715], [0, 0.2335, 0.752], 0.0088, IRON, 7, 0.005);
    b.surf('leather').rod([-0.05, 0.255, 0.705], [0.05, 0.255, 0.705], 0.0048, '#3d2d21', 5);
    b.surf(metal).box(0.09, 0.007, 0.03, strap, { p: [0, R + 0.041, 0] });
  }
  b.surf('iron').rod([px, R + 0.03, pz], [px, py + 0.018, pz], 0.0062, '#4a4c52', b.seg(8));
  if (n === 'swedish') {
    // The chest, its lid covered with hide.
    b.surf('paint', 'x').box(0.158, 0.054, 0.088, c, { p: [0, R + 0.0695, 0.024] });
    b.surf('leather').prism(0.166, 0.017, 0.096, '#3b3632', { p: [0, R + 0.1045, 0.024] });
    if (lod < 2) for (const s of [-1, 1]) b.surf(metal).box(0.0095, 0.057, 0.0905, strap, { p: [s * 0.052, R + 0.0695, 0.024] });
  }
  b.stain('#7f6a48', (_x, y) => Math.max(0, 0.085 - y) * 5);
  b.shade((_x, y, _z, _nx, ny) => (0.88 + 0.12 * ny) * (y < 0.05 ? 0.85 : 1));
  return b.build();
};

/** The Rocket Troop's launching rack: where its five rockets lie, and how steeply they are laid. */
export const RACK = { x: [-0.066, -0.033, 0, 0.033, 0.066], y: 0.262, z: 0.02, tilt: 0.48 } as const;

/** A light two-wheeled car carrying a rack of rocket troughs: rails, rungs and a slim pole trail, and no barrel at all. */
export const buildRocketCar = (n: Nation, lod: Lod = 0) => {
  const b = new GeoBuilder(lod), c = CARRIAGE[n];
  const lay = (x: number, y: number, z: number): V3 => [x, RACK.y + y * Math.cos(RACK.tilt) + z * Math.sin(RACK.tilt), RACK.z - y * Math.sin(RACK.tilt) + z * Math.cos(RACK.tilt)];
  // Rails and rungs, and a trough of sheet iron under each rocket.
  b.surf('paint', 'z');
  for (const s of [-1, 1]) b.limb(lay(s * 0.089, -0.022, -0.3), lay(s * 0.089, -0.022, 0.2), 0.013, 0.02, c);
  for (const z of lod === 2 ? [-0.27, 0.17] : [-0.28, -0.16, -0.04, 0.08, 0.185]) b.surf('paint', 'x').limb(lay(-0.092, -0.027, z), lay(0.092, -0.027, z), 0.0115, 0.0115, c);
  if (lod < 2) for (const x of RACK.x) b.surf('iron').limb(lay(x, -0.0195, -0.27), lay(x, -0.0195, 0.19), 0.019, 0.0028, '#5d6067');
  // Uprights from the axle, a prop in front, and the pole trail.
  b.surf('paint', 'y');
  for (const s of [-1, 1]) b.limb([s * 0.086, WHEEL_R, 0], lay(s * 0.086, -0.03, 0.02), 0.014, 0.018, c).limb([s * 0.082, WHEEL_R, 0.012], lay(s * 0.086, -0.03, 0.15), 0.009, 0.011, c);
  b.surf('paint', 'z').limb([0, WHEEL_R - 0.004, 0.02], [0, 0.026, -0.42], 0.027, 0.027, c, 0.006).limb([-0.082, WHEEL_R - 0.004, 0], [0, 0.092, -0.21], 0.012, 0.014, c).limb([0.082, WHEEL_R - 0.004, 0], [0, 0.092, -0.21], 0.012, 0.014, c);
  b.surf('paint', 'x').box(WHEEL_X * 2 - 0.03, 0.027, 0.027, c, { p: [0, WHEEL_R, 0] });
  b.surf('iron').rod([-WHEEL_X - 0.026, WHEEL_R, 0], [WHEEL_X + 0.026, WHEEL_R, 0], 0.0082, IRON, b.seg(9));
  if (lod < 2) {
    b.box(0.03, 0.02, 0.05, '#3f4146', { p: [0, 0.028, -0.405], r: [0.29, 0, 0] });
    b.add(new THREE.TorusGeometry(0.015, 0.0034, 5, 12), '#3f4146', { p: [0, 0.02, -0.448], r: [Math.PI / 2, 0, 0] });
    // Spare sticks lashed along the trail.
    for (const [x, y] of [[-0.02, 0.012], [0.02, 0.012], [0, 0.026]]) b.surf('wood', 'z').rod([x, WHEEL_R + y - 0.01, -0.02], [x, 0.045 + y, -0.4], 0.0046, '#a57b48', 5);
  }
  b.stain('#7f6a48', (_x, y) => Math.max(0, 0.075 - y) * 5);
  b.shade((_x, y, _z, _nx, ny) => (0.88 + 0.12 * ny) * (y < 0.05 ? 0.85 : 1));
  return b.build();
};

/** What the Rocket Troop sets down beside its car: a chest of rocket cases and a stack of guide sticks. */
export const buildRocketKit = (n: Nation, lod: Lod = 0) => {
  const b = new GeoBuilder(lod), c = CARRIAGE[n];
  b.surf('paint', 'x').box(0.14, 0.062, 0.085, c, { p: [-0.3, 0.034, -0.36], r: [0, 0.3, 0] }).box(0.144, 0.008, 0.087, c, { p: [-0.312, 0.094, -0.404], r: [-1.05, 0.3, 0] });
  if (lod < 2) for (let i = 0; i < 5; i++) b.surf('iron').rod([-0.3 + (i - 2) * 0.025, 0.066, -0.36 + (i - 2) * -0.0077], [-0.3 + (i - 2) * 0.025, 0.108, -0.36 + (i - 2) * -0.0077], 0.0112, '#55585f', 8, 0.004);
  b.surf('wood', 'z');
  const rows = lod === 2 ? [4, 2] : [5, 4, 3, 2];
  rows.forEach((k, r) => { for (let i = 0; i < k; i++) { const x = 0.33 + (i - (k - 1) / 2) * 0.0125; b.rod([x, 0.008 + r * 0.0105, -0.36 + i * 0.006], [x + 0.03, 0.008 + r * 0.0105, 0.12 + r * 0.008], 0.0055, i % 2 ? '#a57b48' : '#94683a', 5); } });
  if (lod < 2) for (const z of [-0.26, 0.02]) b.surf('linen').box(0.072, 0.047, 0.007, '#cbbd9c', { p: [0.338 + (z + 0.36) * 0.06, 0.022, z] });
  b.stain('#7f6a48', (_x, y) => Math.max(0, 0.03 - y) * 8);
  b.shade((_x, _y, _z, _nx, ny) => 0.86 + 0.14 * ny);
  return b.build();
};

/** A dished, fourteen-spoke field-gun wheel with an iron tyre; authored for the left (+X) side. */
export const buildWheel = (n: Nation, lod: Lod = 0) => {
  const c = CARRIAGE[n], [metal, band] = fittings(n, '#4a4c52');
  const b = new GeoBuilder(lod);
  const seg = lod === 0 ? 28 : lod === 1 ? 18 : 12;
  const rim = (r0: number, r1: number, w: number, color: string) => {
    const P: [number, number][] = [[r0, -w], [r1, -w], [r1, w], [r0, w], [r0, -w]];
    for (let i = 0; i < 4; i++) {
      const [ra, xa] = P[i], [rb, xb] = P[i + 1];
      b.add(new THREE.LatheGeometry([new THREE.Vector2(ra, xa), new THREE.Vector2(rb, xb)], seg), color, { r: [0, 0, -Math.PI / 2] });
    }
  };
  b.surf('iron');
  rim(WHEEL_R - 0.0045, WHEEL_R, 0.0098, '#7b7f86');
  b.surf('paint');
  rim(WHEEL_R - 0.0215, WHEEL_R - 0.0045, 0.0088, c);
  const spokes = lod === 2 ? 8 : 14;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const p = (r: number, x: number): V3 => [x, Math.cos(a) * r, Math.sin(a) * r];
    if (lod === 0) b.rod(p(0.02, 0.0085), p(WHEEL_R - 0.019, 0), 0.0058, c, 6, 0.0046);
    else b.limb(p(0.02, 0.0085), p(WHEEL_R - 0.019, 0), 0.0085, 0.0095, c);
  }
  // Hub with iron bands and a linch pin.
  const hub = b.mark();
  b.lathe([[0.0205, -0.026], [0.0265, -0.01], [0.0275, 0.008], [0.0225, 0.026], [0.0165, 0.036]], 14, c, { caps: true });
  if (lod < 2) b.surf(metal).lathe([[0.0225, -0.024], [0.0238, -0.018]], 14, band, { caps: false }).lathe([[0.0188, 0.032], [0.0205, 0.0265]].reverse() as [number, number][], 14, band, { caps: false });
  // Yellow metal was meant to be seen: a broad ring and a cap on the nave.
  if (lod < 2 && metal === 'brass') b.lathe([[0.0268, 0.0125], [0.0241, 0.0235]], 14, band, { caps: false }).lathe([[0.0182, 0.034], [0.0172, 0.0375], [0.0005, 0.0385]], 14, band, { caps: false });
  b.place(hub, { r: [0, 0, -Math.PI / 2] });
  if (lod === 0) {
    b.surf('iron');
    for (let i = 0; i < 14; i++) { const a = ((i + 0.5) / 14) * Math.PI * 2; b.box(0.0195, 0.0035, 0.0065, '#5d6067', { p: [0, Math.cos(a) * (WHEEL_R - 0.001), Math.sin(a) * (WHEEL_R - 0.001)], r: [a, 0, 0] }); }
  }
  b.stain('#7f6a48', (_x, y, z) => Math.max(0, Math.hypot(y, z) - WHEEL_R + 0.03) * 12);
  return b.build();
};

/** What a crew sets down beside its gun when it comes into action: shot, chest and water. */
export const buildBatteryKit = (n: Nation, lod: Lod = 0) => {
  const b = new GeoBuilder(lod);
  const c = CARRIAGE[n], [metal, band] = fittings(n, '#4a4c52');
  const r = 0.0165;
  b.surf('iron');
  const ball = (x: number, y: number, z: number) => b.ball(r, '#3b3c41', { p: [0.31 + x, y, -0.13 + z] }, lod === 0 ? 2 : 1);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) ball((i - 1) * r * 2, r, (j - 1) * r * 2);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) ball((i - 0.5) * r * 2, r * 2.42, (j - 0.5) * r * 2);
  ball(0, r * 3.84, 0);
  // An open ammunition chest behind, cartridges in their flannel bags.
  b.surf('paint', 'x').box(0.13, 0.062, 0.078, c, { p: [-0.29, 0.036, -0.42], r: [0, 0.3, 0] });
  b.box(0.134, 0.008, 0.08, c, { p: [-0.3, 0.094, -0.462], r: [-1.05, 0.3, 0] });
  if (lod < 2) {
    b.surf(metal).box(0.1345, 0.01, 0.0805, band, { p: [-0.29, 0.05, -0.42], r: [0, 0.3, 0] });
    b.surf('linen');
    for (let i = 0; i < 5; i++) b.ball(1, '#d8cfb8', { p: [-0.29 + (i - 2) * 0.022, 0.068, -0.418 + (i - 2) * -0.0065], s: [0.0095, 0.011, 0.0165] }, 1);
    // Water bucket.
    b.surf('wood').lathe([[0.021, 0], [0.0265, 0.052], [0.0232, 0.052]], 12, '#6f4c2a', { p: [-0.3, 0, 0.2], caps: false });
    b.surf('glass').cyl(0.0234, 0.0234, 0.001, 12, '#3f5a62', { p: [-0.3, 0.0512, 0.2] });
  }
  b.shade((_x, y, _z, _nx, ny) => (0.86 + 0.14 * ny) * (y < 0.012 ? 0.78 : 1));
  return b.build();
};

export { BRASS };
