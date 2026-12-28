import * as THREE from 'three';
import { Lod, V3 } from '../core/GeoBuilder';
import { clamp, smoothstep } from '../core/constants';
import { BOAT, BOAT_GUN, ENSIGN, ROWER_X, THWARTS, buildBoat, buildBoatGun, buildEnsignStaff, tholeAt } from '../models/boatModels';
import { FootKind, FootWeapon, MAN } from '../models/soldierModels';
import { BatchSet } from './batches';
import { FootKit, Pose, STAFF, Sink, Stride, aimQuat, clonePose, mixPose, pushFoot } from './rig';

/*
 * A gunboat with its crew aboard: who has which place, how they row, serve the gun and duck
 * under a bridge, and how all of it is drawn. Everything is in the boat's own space, its bow
 * at +Z and the water at y = 0; where the boat goes is the business of Gunboat.
 */

/** A place aboard: where he stands or sits, which way he faces, and what he works with. */
interface Post {
  at: V3;
  turn: number;
  /** Which way he faces while the gun is not being loaded, if not the same. */
  rest?: number;
  tool: FootWeapon | null;
  /** On which side he pulls an oar: 1 to port, −1 to starboard. */
  side?: 1 | -1;
}

const gunner = (x: number, z: number, turn: number, tool: FootWeapon): Post => ({ at: [x, BOAT.platform, z], turn, tool });
const pair = (bench: number): Post[] => ([1, -1] as const).map(side => ({ at: [side * ROWER_X, BOAT.seat + 0.02 - MAN.hip, THWARTS[bench]], turn: Math.PI, tool: 'oar', side }));

/** In the order they are filled again when men fall: the gun is never without its match and rammer, nor the boat without two oars. */
export const POSTS: Post[] = [
  gunner(0.124, 0.33, -1.03, 'linstock'), { ...gunner(-0.102, 0.655, 0, 'rammer'), rest: 0.95 }, ...pair(0), ...pair(1),
  gunner(0.104, 0.645, -0.5, 'shot'), gunner(-0.128, 0.3, 0.75, 'handspike'), ...pair(2), ...pair(3),
];
/** Where the officer stands, over the rudder. */
const HELM: Post = { at: [-0.035, BOAT.platform * 0.8, -0.64], turn: 0, tool: 'sword' };
export const postOf = (post: number) => POSTS[post] ?? HELM;

export interface Sailor {
  kind: FootKind;
  seed: number;
  /** His place (−1: the officer's), and where he is on his way to it. */
  post: number;
  at: THREE.Vector3;
  turn: number;
  /** Walking to another place aboard, his stride and how full it is. */
  phase: number;
  amp: number;
  pose: Pose;
  /** How far he is bent down under a bridge (0–1). */
  duck: number;
}

export const enlist = (kind: FootKind, post: number): Sailor => {
  const { at, turn } = postOf(post);
  return { kind, seed: 0.05 + Math.random() * 0.94, post, at: new THREE.Vector3(...at), turn, phase: Math.random() * 6, amp: 0, pose: clonePose(post < 0 ? STAFF.sword : STAFF.spike), duck: 0 };
};

/** What the boat is doing, as far as it shows on board. */
export interface Aboard {
  /** Each side's stroke, port first (0 the catch, π the finish), and how long it is (0–1). */
  stroke: [number, number];
  reach: [number, number];
  /** The oars let go to trail along the hull, and the ensign staff struck (0–1). */
  trail: number;
  struck: number;
  /** The gun: levered round to one side (radians), and run in along its slide (0–1). */
  lay: number;
  run: number;
}

/** What the gun's crew are at. */
export type GunDrill = 'wait' | 'lay' | 'fire' | 'load' | 'run out';

const SWEEP = 0.44;

/** The oar of a man on side `s`: how far its blade is towards the bow (radians), how far it dips, and how flat the blade lies (0–1). */
const oarAt = (a: Aboard, s: 1 | -1) => {
  const i = s > 0 ? 0 : 1, p = a.stroke[i], k = a.reach[i], w = Math.sin(p), t = a.trail;
  const swing = SWEEP * Math.cos(p) * k, dip = 0.27 + (w > 0 ? 0.1 + 0.05 * w : 0.1 + 0.2 * w) * k, flat = 1 - (0.5 + 0.5 * clamp(w * 5, -1, 1)) * k;
  return { swing: swing + (-1.4 - swing) * t, dip: dip + (0.3 - dip) * t, flat: flat + (0 - flat) * t };
};

const _row = clonePose(STAFF.free);

/** How a rower sits, swings and holds his oar, in his own space: he faces aft. */
const rowing = (a: Aboard, s: 1 | -1, bench: number, duck: number): Pose => {
  const { swing, dip, flat } = oarAt(a, s), p = _row, i = s > 0 ? 0 : 1, k = a.reach[i], c = Math.cos(a.stroke[i]);
  const [tx, ty, tz] = tholeAt(s, THWARTS[bench]), root = BOAT.seat + 0.02 - MAN.hip;
  p.w.set(-s * (Math.abs(tx) - ROWER_X), ty - root, THWARTS[bench] - tz);
  const d: V3 = [-s * Math.cos(swing) * Math.cos(dip), -Math.sin(dip), -Math.sin(swing) * Math.cos(dip)];
  p.q.copy(aimQuat(d, [0, Math.sin((flat * Math.PI) / 2) + 1e-3, Math.cos((flat * Math.PI) / 2)]));
  const lean = 0.1 + (0.29 * c - 0.02) * k, free = Math.max(a.trail, duck), bent = lean + (1.28 - lean) * duck + 0.2 * a.trail * (1 - duck);
  p.torso.set(0, bent, 0);
  p.head.set(0, -0.45 * lean * (1 - duck), 0);
  // The hand nearer the gunwale is the one on that side of him: his right to port, his left to starboard.
  for (const [h, side] of [[p.l, 1], [p.r, -1]] as const) {
    h.z = side === -s ? -0.082 : -0.156;
    h.on = 1 - smoothstep(0.05, 0.5, free);
    h.at.set(side * 0.045, 0.25 - 0.1 * duck, 0.105 + 0.06 * duck);
    h.elbow.set(side * 0.75, -0.55, -0.4 - 0.2 * c * k);
  }
  p.kneel = 0; p.sit = 1; p.astride = 0;
  return p;
};

/** Eases every man towards what he should be doing. `under` tells whether a bridge is over a point aboard (0–1). */
export const drillCrew = (crew: Sailor[], a: Aboard, gun: GunDrill, now: number, dt: number, under: (x: number, z: number) => number) => {
  for (const m of crew) {
    const post = postOf(m.post), dx = post.at[0] - m.at.x, dz = post.at[2] - m.at.z, far = Math.hypot(dx, dz);
    m.duck += (under(m.at.x, m.at.z) - m.duck) * (1 - Math.exp(-dt * 9));
    if (far > 0.004) {
      // Clambering over the thwarts to another man's place.
      const step = Math.min(far, dt * 0.55);
      m.at.x += (dx / far) * step;
      m.at.z += (dz / far) * step;
      m.phase += step * 17;
    }
    const walking = far > 0.02, floor = m.at.z > 0.24 ? BOAT.platform : m.at.z < -0.5 ? BOAT.platform * 0.8 : BOAT.floor;
    m.at.y += ((walking ? floor : post.at[1]) - m.at.y) * (1 - Math.exp(-dt * 9));
    m.amp += ((walking ? 0.6 : 0) - m.amp) * (1 - Math.exp(-dt * 8));
    const face = walking ? Math.atan2(dx, dz) : gun === 'load' ? post.turn : post.rest ?? post.turn;
    m.turn += (Math.atan2(Math.sin(face - m.turn), Math.cos(face - m.turn))) * (1 - Math.exp(-dt * 7));
    let want: Pose = STAFF.free, rate = 9;
    if (walking) want = STAFF.free;
    else if (post.side) { want = rowing(a, post.side, THWARTS.indexOf(post.at[2] as never), m.duck); rate = 16; }
    else if (m.duck > 0.4) { want = STAFF.duck; rate = 8; }
    else if (m.post < 0) want = gun === 'fire' ? STAFF.swordPoint : gun === 'lay' ? STAFF.swordUp : STAFF.sword;
    else if (post.tool === 'linstock') want = gun === 'fire' ? STAFF.touchOff : STAFF.linstock;
    else if (gun === 'fire') want = STAFF.ears;
    else if (post.tool === 'rammer') want = gun !== 'load' ? STAFF.rammer : Math.sin(now * 3.2) > 0 ? STAFF.bowRamIn : STAFF.bowRamBack;
    else if (post.tool === 'handspike') want = gun === 'lay' || gun === 'run out' ? STAFF.heave : STAFF.spike;
    else want = STAFF.shot;
    mixPose(m.pose, want, 1 - Math.exp(-rate * dt));
  }
};

const _a = new THREE.Matrix4(), _root = new THREE.Matrix4();
const _stride: Stride = { phase: 0, amp: 0, sprawl: 0, seed: 0 };

/** Where the gun lies aboard. */
export const gunMatrix = (hull: THREE.Matrix4, a: Aboard, out: THREE.Matrix4) =>
  out.makeRotationY(a.lay).setPosition(0, BOAT_GUN.y, BOAT_GUN.z - BOAT_GUN.run * a.run).premultiply(hull);

/** The ensign staff, up or struck and laid back over the stern. */
const staffMatrix = (hull: THREE.Matrix4, a: Aboard, out: THREE.Matrix4) =>
  out.makeRotationX(-ENSIGN.rake - a.struck * 1.2).setPosition(...ENSIGN.foot).premultiply(hull);

/** Where the ensign's upper corner is made fast. */
export const ensignAt = (hull: THREE.Matrix4, a: Aboard, out: THREE.Vector3) => out.set(0, ENSIGN.length - 0.02, 0).applyMatrix4(staffMatrix(hull, a, _a));

export const pushHull = (hull: THREE.Matrix4, a: Aboard, B: BatchSet, lod: Lod, sink: Sink) => {
  sink(B.get(`boat:${lod}`, () => buildBoat(lod), 2), hull);
  sink(B.get(`boat-gun:${lod}`, () => buildBoatGun(lod), 2), gunMatrix(hull, a, _a));
  sink(B.get(`boat-staff:${lod}`, () => buildEnsignStaff(lod), 2), staffMatrix(hull, a, _a));
};

/** His feet's place in the world. */
export const sailorMatrix = (hull: THREE.Matrix4, m: Sailor, out: THREE.Matrix4) => out.makeRotationY(m.turn).setPosition(m.at).premultiply(hull);

export const pushSailor = (hull: THREE.Matrix4, m: Sailor, kit: FootKit, sink: Sink) => {
  _stride.phase = m.phase; _stride.amp = m.amp; _stride.sprawl = 0; _stride.seed = m.seed;
  // An oar stays on the gunwale while its man is on his way to it.
  pushFoot(sailorMatrix(hull, m, _root), m.pose, _stride, kit, sink, postOf(m.post).tool !== 'oar' || m.amp < 0.05);
};

/** Where the blade of an oar is, in the boat's space. */
export const bladeAt = (a: Aboard, post: number, reach: number, out: THREE.Vector3) => {
  const { side, at } = POSTS[post], s = side!, { swing, dip } = oarAt(a, s), [x, y, z] = tholeAt(s, at[2]);
  return out.set(x + s * Math.cos(swing) * Math.cos(dip) * reach, y - Math.sin(dip) * reach, z + Math.sin(swing) * Math.cos(dip) * reach);
};

