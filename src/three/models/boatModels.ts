import * as THREE from 'three';
import { GeoBuilder, Lod, V3 } from '../core/GeoBuilder';
import { IRON } from './palette';

/*
 * A gunboat: an open, clinker-built sloop pulled by sweeps, with one long 24-pounder on a slide
 * in the bow. It lies along +Z with its waterline at y = 0. The gun is a model of its own, so
 * that it can run in along the slide when it fires.
 */

/** Half the length, the height of the crew's floor and of the gun platform, and of the seat of a thwart. */
export const BOAT = { half: 0.88, floor: 0.012, platform: 0.075, seat: 0.112 } as const;

/** Where the thwarts lie, from the bow aft, and how far out on them the two rowers sit. */
export const THWARTS = [0.13, -0.035, -0.2, -0.365] as const;
export const ROWER_X = 0.112;

/** The gun: where its trunnions rest when it is run out, its muzzle and vent from there, and how far it runs in. */
export const BOAT_GUN = { y: 0.187, z: 0.545, tilt: 0.05, muzzle: new THREE.Vector3(0, 0.01, 0.435), vent: new THREE.Vector3(0, 0.052, -0.13), run: 0.17 } as const;

/** The ensign staff over the stern: where it is stepped, how long it is and how far it leans back. */
export const ENSIGN = { foot: [0, 0.13, -0.885] as V3, length: 0.48, rake: 0.21 } as const;

const TAR = '#3a2f27', RED = '#8e3a2a', DECK = '#a98a5e', RAIL = '#c9a13c', SPAR = '#b98f56', CANVAS = '#d9cfb6';

/** Half the beam at the gunwale, `t` from −1 at the stern to 1 at the bow. */
const beam = (t: number) => 0.22 * (1 - (t > 0 ? 0.56 * Math.pow(t, 3) : 0.46 * Math.pow(-t, 3.2)));
/** The gunwale rises towards both ends. */
const sheer = (t: number) => 0.142 + 0.05 * t * t * (t > 0 ? 1 : 0.8);

/** A point on the hull, `v` from below the waterline (0) to the gunwale (1). */
const hullAt = (side: number, t: number, v: number, inset = 0): V3 => {
  const top = sheer(t), x = Math.max(0.004, beam(t) * (0.6 + 0.4 * Math.pow(v, 0.62)) - inset);
  return [side * x, -0.085 + (top + 0.085) * v, t * BOAT.half + (t > 0 ? 0.045 * v * Math.pow(t, 6) : -0.03 * v * Math.pow(-t, 6))];
};

/** Where a sweep rests on the gunwale: in front of the man on the thwart at `z`, who faces aft. */
export const tholeAt = (side: number, z: number): V3 => {
  const p = hullAt(side, (z - 0.098) / BOAT.half, 1);
  return [p[0], p[1] + 0.012, p[2]];
};

export const buildBoat = (lod: Lod = 0) => {
  const b = new GeoBuilder(lod);
  // The two sides, tarred outside and painted red within.
  b.surf('paint', 'z');
  for (const s of [1, -1]) b.sheet((u, v) => hullAt(s, u * 2 - 1, v), 30, 6, s > 0 ? RED : TAR, s > 0 ? TAR : RED);
  if (lod < 2) {
    // Clinker planking: the lower edge of every strake stands proud of the one beneath.
    for (const s of [1, -1]) for (const v of [0.52, 0.66, 0.8]) {
      const n = lod === 0 ? 18 : 9;
      for (let i = 0; i < n; i++) b.limb(hullAt(s, (i / n) * 1.94 - 0.97, v), hullAt(s, ((i + 1) / n) * 1.94 - 0.97, v), 0.0055, 0.0065, '#2b231d', 0.001);
    }
  }
  // Rubbing strake below the gunwale, and the rail on top of it.
  const along = (s: number, v: number, lift: number, r: number, color: string) => {
    const n = 14;
    b.loft(Array.from({ length: n + 1 }, (_, i) => { const p = hullAt(s, (i / n) * 1.98 - 0.99, v); return { c: [p[0], p[1] + lift, p[2]] as V3, a: r, b: r * 0.8, n: 4 }; }), 8, color, { ref: [0, 1, 0], caps: true });
  };
  for (const s of [1, -1]) { along(s, 0.9, 0, 0.0085, RAIL); along(s, 1, 0.004, 0.0125, '#5a4330'); }
  // Stern transom with its rudder and tiller; stem post, and the port cut in the bow for the gun.
  const flat = (t: number, lo: number, color: string, back: string) => b.sheet((u, v) => {
    const k = lo + (1 - lo) * v, p = hullAt(1, t, k);
    return [p[0] * (u * 2 - 1), p[1], p[2]];
  }, 4, 3, color, back);
  flat(-1, 0, RED, TAR);
  b.sheet((u, v) => { const p = hullAt(1, 1, v * 0.66); return [p[0] * (u * 2 - 1), p[1], p[2]]; }, 4, 3, TAR, RED);
  const stem = hullAt(1, 1, 0.66);
  b.surf('wood', 'y').limb([0, -0.08, BOAT.half - 0.01], [0, stem[1], stem[2] + 0.012], 0.024, 0.03, '#5a4330').surf('wood', 'x').box(stem[0] * 2 + 0.02, 0.014, 0.03, '#5a4330', { p: [0, stem[1] + 0.004, stem[2]] });
  for (const s of [1, -1]) { const top = hullAt(s, 1, 1); b.surf('wood', 'y').limb([top[0], stem[1], stem[2]], [top[0], top[1] + 0.008, top[2]], 0.02, 0.026, '#5a4330'); }
  b.surf('wood', 'y').limb([0, -0.09, -BOAT.half - 0.03], [0, 0.17, -BOAT.half - 0.052], 0.012, 0.05, '#5a4330');
  b.surf('wood', 'z').rod([0, 0.176, -BOAT.half - 0.05], [0.03, 0.19, -0.7], 0.0062, SPAR, 6);
  // Floor, gun platform and stern sheets.
  const deck = (z0: number, z1: number, y: number, inset: number) => b.surf('planks', 'z').sheet((u, v) => {
    const z = z0 + (z1 - z0) * v, t = z / BOAT.half, x = hullAt(1, t, (y + 0.085) / (sheer(t) + 0.085))[0] - inset;
    return [x * (1 - u * 2), y, z];
  }, 2, 12, DECK, '#5a4330');
  deck(-0.86, 0.87, BOAT.floor, 0.004);
  deck(0.24, 0.875, BOAT.platform, 0.004);
  deck(-0.86, -0.5, BOAT.platform * 0.8, 0.004);
  b.surf('wood', 'x').box(beam(0.27) * 1.7, 0.066, 0.012, '#7c5c39', { p: [0, 0.042, 0.24] }).box(beam(-0.57) * 1.68, 0.05, 0.012, '#7c5c39', { p: [0, 0.034, -0.5] });
  // Thwarts, with a stretcher to brace the feet.
  for (const z of THWARTS) {
    const w = beam(z / BOAT.half) * 1.9;
    b.surf('wood', 'x').box(w, 0.011, 0.052, '#9b7647', { p: [0, BOAT.seat - 0.0055, z] });
    if (lod < 2) b.box(w * 0.9, 0.014, 0.012, '#7c5c39', { p: [0, 0.03, z - 0.105] });
  }
  if (lod < 2) {
    // Thole pins for the sweeps, ribs inside, and knees at the bow.
    for (const z of THWARTS) for (const s of [1, -1]) {
      const p = tholeAt(s, z);
      for (const d of [-0.012, 0.012]) b.surf('wood').rod([p[0], p[1] - 0.012, p[2] + d], [p[0], p[1] + 0.014, p[2] + d], 0.0036, SPAR, 5);
    }
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) {
      const t = -0.8 + i * 0.2;
      b.surf('paint', 'y').limb(hullAt(s, t, 0.5, 0.008), hullAt(s, t, 0.96, 0.008), 0.012, 0.01, '#6f2d21');
    }
  }
  // Masts and yards struck and lashed down the middle, their sails furled round them.
  b.surf('wood', 'z').rod([0.014, 0.137, 0.12], [0.012, 0.145, -0.58], 0.0098, SPAR, b.seg(8), 0.0066).rod([-0.016, 0.137, 0.08], [-0.012, 0.143, -0.54], 0.0085, SPAR, b.seg(8), 0.006);
  b.surf('canvas', 'z').loft([
    { c: [0, 0.155, 0.075], a: 0.007, b: 0.006 }, { c: [0.002, 0.157, 0.02], a: 0.021, b: 0.0155 }, { c: [-0.002, 0.158, -0.12], a: 0.024, b: 0.0175 }, { c: [0.002, 0.16, -0.3], a: 0.0225, b: 0.0165 }, { c: [0, 0.161, -0.46], a: 0.018, b: 0.014 }, { c: [0, 0.159, -0.53], a: 0.006, b: 0.005 },
  ], 9, CANVAS, { ref: [0, 1, 0], caps: true });
  if (lod < 2) for (const z of [0.01, -0.1, -0.22, -0.34, -0.45]) b.surf('linen').add(new THREE.TorusGeometry(0.0225, 0.0024, 4, 10), '#7a6a4c', { p: [0, 0.152, z], s: [1.05, 0.95, 1] });
  // The slide the gun runs on: two stout skids on cross-timbers, with the breeching made fast to the sides.
  b.surf('wood', 'z');
  for (const s of [1, -1]) b.limb([s * 0.036, BOAT.platform + 0.014, 0.26], [s * 0.036, BOAT.platform + 0.03, 0.84], 0.02, 0.026, '#7c5c39');
  b.surf('wood', 'x');
  for (const z of [0.3, 0.52, 0.76]) b.box(0.13, 0.014, 0.026, '#6b4d2e', { p: [0, BOAT.platform + 0.007, z] });
  if (lod < 2) {
    for (const s of [1, -1]) {
      const at = hullAt(s, 0.62, 0.78, 0.012);
      b.surf('linen').rod([s * 0.03, 0.165, 0.33], [at[0], at[1], at[2]], 0.0052, '#a08d64', 6);
      b.surf('iron').ball(0.0085, IRON, { p: at }, 1);
    }
    // Round shot in a garland along the platform, a cartridge tub, and a bucket on its lanyard.
    for (let i = 0; i < 5; i++) b.surf('iron').ball(0.0165, '#33343a', { p: [0.152 - i * 0.004, BOAT.platform + 0.017, 0.31 + i * 0.036] }, 1);
    b.surf('wood').lathe([[0.03, 0], [0.034, 0.05], [0.03, 0.052], [0.001, 0.053]], 12, '#6f4c2a', { p: [-0.135, BOAT.platform, 0.33] });
    b.surf('iron').lathe([[0.0338, 0.012], [0.0345, 0.018]], 12, IRON, { p: [-0.135, BOAT.platform, 0.33], caps: false });
  }
  b.stain('#4a5a4c', (_x, y) => Math.max(0, 0.02 - y) * 9); // weed and wet along the waterline
  b.shade((x, y, z, _nx, ny) => {
    const inside = Math.abs(x) < beam(Math.max(-1, Math.min(1, z / BOAT.half))) - 0.012;
    return (0.88 + 0.12 * ny) * (inside && y < 0.06 ? 0.74 : 1);
  });
  return b.build();
};

/** The staff the ensign flies from, standing up from its step. */
export const buildEnsignStaff = (lod: Lod = 0) => {
  const b = new GeoBuilder(lod);
  b.surf('wood', 'y').rod([0, 0, 0], [0, ENSIGN.length, 0], 0.0062, SPAR, b.seg(7), 0.0045);
  b.surf('brass').ball(0.0085, '#d8b455', { p: [0, ENSIGN.length, 0] }, 1);
  return b.build();
};

/** A long iron 24-pounder on its low carriage, from the trunnions at the origin. */
export const buildBoatGun = (lod: Lod = 0) => {
  const b = new GeoBuilder(lod);
  const at = b.mark();
  const prof = ([
    [0.0005, -0.198], [0.012, -0.196], [0.0195, -0.187], [0.0195, -0.177], [0.0125, -0.168], [0.0175, -0.16], [0.041, -0.15], [0.0505, -0.142], [0.0515, -0.128], [0.047, -0.124], [0.0465, -0.07],
    [0.049, -0.066], [0.049, -0.055], [0.0445, -0.052], [0.0425, 0.02], [0.0445, 0.024], [0.0445, 0.034], [0.04, 0.038], [0.036, 0.18], [0.0385, 0.184], [0.0385, 0.192], [0.034, 0.196], [0.0315, 0.36],
    [0.0335, 0.376], [0.0405, 0.402], [0.0415, 0.418], [0.037, 0.43], [0.022, 0.4345],
  ] as [number, number][]).filter((_, i, all) => lod === 0 || i % 2 === 0 || i === all.length - 1);
  b.surf('iron', 'z').lathe(prof, 18, '#2e3035', { caps: 'start' });
  b.surf('plain').cyl(0.0215, 0.0215, 0.002, b.seg(14), '#08090a', { p: [0, 0.434, 0] });
  b.place(at, { r: [Math.PI / 2 - BOAT_GUN.tilt, 0, 0] });
  b.surf('iron').rod([-0.068, -0.004, 0.012], [0.068, -0.004, 0.012], 0.0145, '#2e3035', b.seg(10));
  // Its carriage: two stepped cheeks on a bed, painted red like the boat's inside.
  b.surf('paint', 'z');
  for (const s of [1, -1]) {
    b.box(0.018, 0.052, 0.16, RED, { p: [s * 0.055, -0.038, -0.02] }).box(0.018, 0.026, 0.1, RED, { p: [s * 0.055, -0.052, -0.135] });
    if (lod < 2) b.surf('iron').box(0.02, 0.008, 0.045, '#4a4c52', { p: [s * 0.055, -0.007, 0.012] }).surf('paint', 'z');
  }
  b.box(0.12, 0.018, 0.3, RED, { p: [0, -0.066, -0.05] });
  if (lod < 2) b.surf('wood').box(0.05, 0.016, 0.075, '#9b7647', { p: [0, -0.048, -0.125], r: [0.12, 0, 0] }); // quoin under the breech
  b.shade((_x, y, _z, _nx, ny) => (0.86 + 0.14 * ny) * (y < -0.05 ? 0.86 : 1));
  return b.build();
};
