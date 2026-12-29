import * as THREE from 'three';
import { Lod, V3 } from '../core/GeoBuilder';
import { Nation } from '../../game/types';
import { clamp } from '../core/constants';
import { Batch, BatchSet } from './batches';
import {
  FootKind, FootWeapon, MAN, buildFootBody, buildFootForearm, buildFootHead, buildFootShin, buildFootThigh, buildFootUpperArm, buildFootWeapon, hasArmband,
} from '../models/soldierModels';
import {
  HORSE, RIDER, RiderBody, RiderWeapon, buildHorseHead, buildHorseLowerLeg, buildHorseTail, buildHorseTrunk, buildHorseUpperLeg,
  buildRiderBody, buildRiderForearm, buildRiderHead, buildRiderUpperArm, buildRiderWeapon,
} from '../models/horseModels';
import { footPart, riderUniform } from '../models/uniforms';

/*
 * Bends the jointed models into life. A pose says where a man's weapon is, which hands are
 * on it, and how his body and head turn; his arms are then solved to reach it. Poses blend
 * into one another, so every movement of the drill flows from the last.
 */

const vec = (v: V3) => new THREE.Vector3(v[0], v[1], v[2]);

// ---------------------------------------------------------------------------
// Poses

interface Hand {
  /** Grip along the weapon, and how firmly (0 = free, held at `at`). */
  z: number;
  on: number;
  at: THREE.Vector3;
  /** Which way the elbow points. */
  elbow: THREE.Vector3;
}

export interface Pose {
  /** The weapon's position (at the right-hand grip) and orientation, in the figure's own space. */
  w: THREE.Vector3;
  q: THREE.Quaternion;
  l: Hand;
  r: Hand;
  /** Torso and head turned by yaw, pitch and roll. */
  torso: THREE.Vector3;
  head: THREE.Vector3;
  /** 0 standing, 1 down on the right knee. */
  kneel: number;
  /** 1 seated, his hips at their usual height over his root; and then 1 astride what he sits on, or 0 with his legs together before him. */
  sit: number;
  astride: number;
}

interface PoseSpec {
  w?: V3;
  /** Where the weapon points, and which way its top faces. */
  dir?: V3;
  up?: V3;
  /** A hand is either a distance along the weapon or a free position. */
  l?: number | V3;
  r?: number | V3;
  le?: V3;
  re?: V3;
  torso?: V3;
  head?: V3;
  kneel?: number;
  sit?: number;
  astride?: number;
}

const _bx = new THREE.Vector3(), _by = new THREE.Vector3(), _bz = new THREE.Vector3();
const _basis = new THREE.Matrix4();

export const aimQuat = (dir: V3, up: V3) => {
  _bz.set(dir[0], dir[1], dir[2]).normalize();
  _bx.crossVectors(_by.set(up[0], up[1], up[2]), _bz).normalize();
  _by.crossVectors(_bz, _bx);
  return new THREE.Quaternion().setFromRotationMatrix(_basis.makeBasis(_bx, _by, _bz));
};

export const pose = (s: PoseSpec): Pose => {
  const hand = (h: number | V3 | undefined, elbow: V3): Hand =>
    typeof h === 'number' ? { z: h, on: 1, at: new THREE.Vector3(), elbow: vec(elbow) } : { z: 0, on: 0, at: vec(h ?? [0, 0, 0]), elbow: vec(elbow) };
  return {
    w: vec(s.w ?? [0, 0.3, 0.1]),
    q: aimQuat(s.dir ?? [0, 1, 0], s.up ?? [0, 0, 1]),
    l: hand(s.l ?? [0.078, 0.19, 0.012], s.le ?? [0.5, -0.2, -0.8]),
    r: hand(s.r ?? [-0.078, 0.19, 0.012], s.re ?? [-0.5, -0.2, -0.8]),
    torso: vec(s.torso ?? [0, 0, 0]),
    head: vec(s.head ?? [0, 0, 0]),
    kneel: s.kneel ?? 0,
    sit: s.sit ?? 0,
    astride: s.astride ?? 0,
  };
};

const copyHand = (a: Hand, b: Hand) => { a.z = b.z; a.on = b.on; a.at.copy(b.at); a.elbow.copy(b.elbow); };
export const clonePose = (p: Pose): Pose => ({
  w: p.w.clone(), q: p.q.clone(), torso: p.torso.clone(), head: p.head.clone(), kneel: p.kneel, sit: p.sit, astride: p.astride,
  l: { ...p.l, at: p.l.at.clone(), elbow: p.l.elbow.clone() }, r: { ...p.r, at: p.r.at.clone(), elbow: p.r.elbow.clone() },
});
export const copyPose = (a: Pose, b: Pose) => {
  a.w.copy(b.w); a.q.copy(b.q); a.torso.copy(b.torso); a.head.copy(b.head); a.kneel = b.kneel; a.sit = b.sit; a.astride = b.astride;
  copyHand(a.l, b.l); copyHand(a.r, b.r);
};

const mixHand = (a: Hand, b: Hand, k: number) => {
  // A free hand slides to its new grip rather than jumping along the weapon.
  if (b.on > 0.5 && a.on < 0.02) a.z = b.z; else if (b.on > 0.5) a.z += (b.z - a.z) * k;
  a.on += (b.on - a.on) * k;
  if (b.on < 0.5) a.at.lerp(b.at, k);
  a.elbow.lerp(b.elbow, k);
};

/** Moves pose `a` a fraction `k` of the way to `b`. */
export const mixPose = (a: Pose, b: Pose, k: number) => {
  a.w.lerp(b.w, k);
  a.q.slerp(b.q, k);
  a.torso.lerp(b.torso, k);
  a.head.lerp(b.head, k);
  a.kneel += (b.kneel - a.kneel) * k;
  a.sit += (b.sit - a.sit) * k;
  a.astride += (b.astride - a.astride) * k;
  mixHand(a.l, b.l, k);
  mixHand(a.r, b.r, k);
};

/** The same stance with the weapon held `by` nearer its end, for one shorter than a musket. */
const choked = (p: Pose, by: number): Pose => {
  const q = clonePose(p);
  q.w.add(new THREE.Vector3(0, 0, by).applyQuaternion(q.q));
  for (const h of [q.l, q.r]) h.z -= by;
  return q;
};

/** The infantry manual of arms. The butt is at −0.105 along a musket and the muzzle at 0.325. */
export const FOOT = {
  // Shouldered at the left, the butt in the left hand.
  shoulder: pose({ w: [0.0715, 0.302, 0.04], dir: [0.02, 1, -0.1], up: [0.2, 0, 1], l: -0.098, r: [-0.079, 0.186, 0.008], le: [0.6, -0.1, -0.8] }),
  // Ordered: the butt grounded by the right foot.
  order: pose({ w: [-0.094, 0.108, 0.036], dir: [0.03, 1, -0.02], up: [-0.3, 0, 1], r: 0.105, l: [0.079, 0.186, 0.006], re: [-0.7, -0.1, -0.7], head: [0, 0.02, 0] }),
  // Make ready: upright before the face, thumb on the cock.
  ready: pose({ w: [-0.022, 0.292, 0.085], dir: [0.06, 1, 0.02], up: [-0.3, 0, -1], r: -0.004, l: 0.075, le: [0.5, -0.8, 0.2], re: [-1, -0.2, -0.2], torso: [-0.3, 0, 0], head: [0.25, 0, 0] }),
  present: pose({ w: [-0.034, 0.3645, 0.072], dir: [0.05, -0.012, 1], up: [0.03, 1, 0], r: -0.012, l: 0.075, re: [-1, 0.25, -0.2], le: [0.2, -1, 0], torso: [-0.68, 0.05, 0], head: [0.55, 0.13, -0.24] }),
  recoil: pose({ w: [-0.037, 0.372, 0.05], dir: [0.05, 0.13, 1], up: [0.03, 1, 0], r: -0.012, l: 0.075, re: [-1, 0.25, -0.2], le: [0.2, -1, 0], torso: [-0.72, -0.07, 0], head: [0.55, 0.06, -0.2] }),
  // Loading: prime the pan, ground the butt, charge and ram.
  prime: pose({ w: [-0.03, 0.272, 0.082], dir: [0.42, 0.34, 0.9], up: [0.1, 1, -0.3], r: [-0.036, 0.29, 0.112], l: 0.07, le: [0.6, -0.8, 0], re: [-1, -0.5, 0], torso: [-0.42, 0.06, 0], head: [0.1, 0.36, 0] }),
  charge: pose({ w: [0.036, 0.111, 0.088], dir: [-0.02, 1, 0.04], up: [0, 0, 1], l: 0.185, r: [0.026, 0.428, 0.108], le: [0.9, -0.5, 0.1], re: [-1, -0.2, 0.1], torso: [0.12, 0.05, 0], head: [-0.05, 0.22, 0] }),
  ram: pose({ w: [0.036, 0.111, 0.088], dir: [-0.02, 1, 0.04], up: [0, 0, 1], l: 0.185, r: [0.026, 0.49, 0.105], le: [0.9, -0.5, 0.1], re: [-1, -0.3, 0.2], torso: [0.12, 0.02, 0], head: [-0.05, 0.12, 0] }),
  // Charge bayonets, and the thrust.
  level: pose({ w: [-0.066, 0.262, 0.036], dir: [0.12, 0.16, 1], up: [0, 1, 0], r: -0.012, l: 0.092, re: [-0.8, -0.1, -0.9], le: [0.4, -1, 0.1], torso: [-0.55, 0.12, 0], head: [0.5, -0.06, 0] }),
  thrust: pose({ w: [-0.05, 0.292, 0.128], dir: [0.1, 0.12, 1], up: [0, 1, 0], r: -0.012, l: 0.075, re: [-0.8, 0.2, -0.7], le: [0.5, -1, 0], torso: [-0.35, 0.3, 0], head: [0.32, -0.16, 0] }),
  // The musket clubbed: swung up by the barrel, and the butt brought down on the enemy.
  clubUp: pose({ w: [-0.108, 0.57, -0.028], dir: [0.26, -0.72, 0.52], up: [0, 0.5, 0.8], r: 0.2, l: 0.27, re: [-0.9, 0.2, -0.3], le: [0.8, 0.1, 0.3], torso: [-0.3, -0.12, -0.05], head: [0.22, 0.02, 0] }),
  clubDown: pose({ w: [-0.052, 0.27, 0.35], dir: [0.06, 0.2, -0.96], up: [0, 0.96, 0.2], r: 0.2, l: 0.27, re: [-0.9, -0.3, -0.4], le: [0.8, -0.6, 0], torso: [0.18, 0.42, 0], head: [-0.1, -0.22, 0] }),
  // A pike or a scythe on its long staff: grounded by the right foot, sloped on the march, then levelled and driven home.
  pikeOrder: pose({ w: [-0.1, 0.23, 0.036], dir: [0.03, 1, -0.015], up: [-0.3, 0, 1], r: 0.012, l: [0.079, 0.186, 0.006], re: [-0.8, -0.3, -0.6], head: [0, 0.02, 0] }),
  pikeShoulder: pose({ w: [-0.078, 0.352, 0.03], dir: [0.03, 1, -0.3], up: [0, 0.3, 1], r: -0.125, l: [0.078, 0.188, 0.01], re: [-0.7, -0.5, -0.5] }),
  pikeLevel: pose({ w: [-0.058, 0.262, 0.052], dir: [0.11, 0.1, 1], up: [0, 1, 0], r: -0.075, l: 0.06, re: [-0.9, 0, -0.8], le: [0.4, -1, 0.1], torso: [-0.6, 0.12, 0], head: [0.55, -0.06, 0] }),
  pikeThrust: pose({ w: [-0.042, 0.286, 0.158], dir: [0.1, 0.08, 1], up: [0, 1, 0], r: -0.075, l: 0.035, re: [-0.8, 0.2, -0.7], le: [0.5, -1, 0], torso: [-0.35, 0.32, 0], head: [0.32, -0.18, 0] }),
  // A grenade: the match blown on, the arm drawn back, and the throw; the musket waits in the left hand.
  light: pose({ w: [0.08, 0.262, 0.05], dir: [0.12, 1, -0.02], up: [0.2, 0, 1], l: 0.01, r: [-0.034, 0.33, 0.112], le: [0.9, -0.3, -0.5], re: [-1, -0.6, 0], head: [-0.1, 0.24, 0] }),
  windup: pose({ w: [0.074, 0.268, 0.082], dir: [0.2, 1, 0.12], up: [0.2, 0, 1], l: 0.01, r: [-0.15, 0.425, -0.105], le: [0.9, -0.4, -0.3], re: [-0.8, -0.2, -0.7], torso: [-0.62, -0.16, -0.08], head: [0.5, -0.06, 0] }),
  hurl: pose({ w: [0.092, 0.262, 0.02], dir: [0.16, 1, -0.1], up: [0.2, 0, 1], l: 0.01, r: [-0.035, 0.425, 0.15], le: [0.9, -0.3, -0.6], re: [-0.9, 0.1, 0.2], torso: [0.42, 0.34, 0.06], head: [-0.3, -0.14, 0] }),
  // Prepare to receive cavalry: the front rank kneels with the butt braced on the ground.
  brace: pose({ w: [-0.052, 0.166, 0.062], dir: [0.06, 0.72, 0.78], up: [0, 0.78, -0.72], r: 0.0, l: 0.105, re: [-1, -0.2, -0.4], le: [0.6, -0.8, 0.2], torso: [-0.35, 0.08, 0], head: [0.32, -0.02, 0], kneel: 1 }),
  guard: pose({ w: [-0.052, 0.268, 0.072], dir: [0.2, 0.62, 0.9], up: [0, 0.9, -0.6], r: -0.01, l: 0.115, re: [-1, -0.2, -0.5], le: [0.5, -0.9, 0.1], torso: [-0.45, 0.04, 0], head: [0.42, 0, 0] }),
  limp: pose({ w: [-0.12, 0.2, 0.1], dir: [0.2, 0.1, 1], up: [0, 1, 0], l: [0.15, 0.3, 0.02], r: [-0.14, 0.38, 0.03], le: [0.4, 0.2, -0.8], re: [-0.4, -0.2, -0.8], head: [0.4, -0.2, 0.2] }),
} as const;

/** A blunderbuss clubbed, held by its shorter barrel. */
export const SHORT_CLUB = { up: choked(FOOT.clubUp, 0.1), down: choked(FOOT.clubDown, 0.1) };

/** Officers, colour-bearers, drummers and gunners. */
export const STAFF = {
  sword: pose({ w: [-0.085, 0.222, 0.056], dir: [0.1, 1, -0.32], up: [0, 0.3, 1], r: 0, re: [-0.5, -0.2, -0.9], l: [0.068, 0.206, 0.03], le: [0.8, 0, -0.6] }),
  swordUp: pose({ w: [-0.098, 0.484, 0.05], dir: [-0.16, 1, 0.28], up: [0, -0.3, 1], r: 0, re: [-1, 0.1, 0.2], l: [0.082, 0.2, 0.024], torso: [0.2, -0.04, 0.05], head: [-0.1, -0.1, 0] }),
  swordPoint: pose({ w: [-0.068, 0.386, 0.142], dir: [0.06, 0.1, 1], up: [0, 1, 0], r: 0, re: [-0.6, -0.6, 0], l: [0.088, 0.206, -0.02], torso: [0.35, 0.12, 0], head: [-0.3, -0.04, 0] }),
  colour: pose({ w: [-0.012, 0.292, 0.062], dir: [0.02, 1, 0.13], up: [0, -0.13, 1], r: 0.055, l: -0.03, re: [-1, -0.5, 0], le: [1, -0.6, 0] }),
  // Drum: each hand carries its own stick; the hands are driven beat by beat.
  drum: pose({ l: [0.063, 0.262, 0.086], r: [-0.014, 0.276, 0.094], le: [1, 0.1, -0.5], re: [-1, 0.1, -0.5], head: [0, 0.06, 0] }),
  rammer: pose({ w: [-0.084, 0.3, 0.062], dir: [0.02, 1, 0], up: [0, 0, 1], r: 0, l: [0.078, 0.19, 0.012], re: [-0.8, -0.3, -0.5] }),
  rammerBack: pose({ w: [-0.055, 0.274, 0.03], dir: [0.1, -0.04, 1], up: [0, 1, 0], r: -0.03, l: 0.1, re: [-1, 0, -0.8], le: [0.5, -1, 0], torso: [-0.5, 0.1, 0], head: [0.4, 0.08, 0] }),
  rammerIn: pose({ w: [-0.02, 0.268, 0.14], dir: [0.06, -0.04, 1], up: [0, 1, 0], r: -0.03, l: 0.04, re: [-1, -0.2, -0.5], le: [0.5, -1, 0], torso: [-0.2, 0.38, 0], head: [0.16, -0.12, 0] }),
  linstock: pose({ w: [-0.084, 0.27, 0.062], dir: [0, 1, 0.12], up: [0, 0, 1], r: 0, l: [0.078, 0.19, 0.012], re: [-0.8, -0.3, -0.5] }),
  linstockFire: pose({ w: [-0.06, 0.31, 0.135], dir: [0.12, 0.0, 1], up: [0, 1, 0], r: 0, l: [0.07, 0.4, 0.034], re: [-0.8, -0.6, 0], le: [1, 0.3, 0], torso: [0.25, 0.12, 0.08], head: [-0.3, 0.1, 0.15] }),
  spike: pose({ w: [-0.082, 0.24, 0.058], dir: [0.06, 1, 0.05], up: [0, 0, 1], r: 0, l: [0.078, 0.19, 0.012], re: [-0.8, -0.3, -0.5] }),
  heave: pose({ w: [-0.03, 0.196, 0.13], dir: [0.1, -0.55, 0.8], up: [0, 1, 0], r: -0.06, l: 0.035, re: [-1, 0, -0.4], le: [1, 0, -0.4], torso: [0, 0.55, 0], head: [0, -0.3, 0] }),
  // The loader, a cartridge in the crook of his hands.
  shot: pose({ w: [-0.004, 0.268, 0.076], dir: [1, 0, 0.05], up: [0, 1, 0], l: [0.022, 0.256, 0.084], r: [-0.04, 0.254, 0.08], le: [0.9, -0.5, -0.4], re: [-0.9, -0.5, -0.4], head: [0, 0.1, 0] }),
  // A rocket carried upright by its stick, and laid down in its trough.
  rocket: pose({ w: [-0.086, 0.292, 0.054], dir: [0.06, 1, -0.05], up: [0, 0.05, 1], r: -0.1, l: [0.078, 0.19, 0.012], re: [-0.8, -0.3, -0.5] }),
  rocketLay: pose({ w: [-0.03, 0.262, 0.118], dir: [0.5, 0.22, 0.8], up: [0, 1, 0], r: -0.1, l: 0.03, re: [-1, -0.2, -0.5], le: [0.8, -0.8, 0], torso: [0, 0.26, 0], head: [0, 0.1, 0] }),
  // On a gunboat's low platform: reaching down to the vent, and ramming on one knee, the staff held out over the bow.
  touchOff: pose({ w: [-0.052, 0.338, 0.03], dir: [0.12, -0.74, 0.62], up: [0, 0.6, 0.7], r: 0, l: [0.07, 0.36, 0.03], re: [-0.9, 0.2, -0.4], le: [1, 0.2, 0], torso: [0.2, 0.16, 0.06], head: [-0.3, 0.12, 0.12] }),
  bowRamBack: pose({ w: [0.098, 0.15, 0.262], dir: [0.015, 0.06, -1], up: [0, 1, 0], r: 0.02, l: 0.085, re: [-0.6, -0.8, 0.2], le: [1, -0.5, 0], torso: [0.42, 0.72, 0], head: [0.1, -0.5, 0], kneel: 1 }),
  bowRamIn: pose({ w: [0.098, 0.14, 0.16], dir: [0.015, 0.05, -1], up: [0, 1, 0], r: 0.01, l: -0.05, re: [-0.7, -0.7, 0], le: [1, -0.6, 0], torso: [0.36, 0.42, 0], head: [0.1, -0.24, 0], kneel: 1 }),
  // Bent double beneath a bridge, his tools held low.
  duck: pose({ w: [-0.05, 0.13, 0.12], dir: [0.1, 0.02, 1], up: [0, 1, 0], r: 0, l: 0.1, re: [-0.8, 0.2, -0.6], le: [0.7, 0.2, -0.6], torso: [0, 1.32, 0], head: [0, 0.1, 0], kneel: 1 }),
  // Running to the horses with his tools stowed, and astride the trail of a cavalry gun, a hand on the man in front.
  free: pose({ l: [0.082, 0.232, 0.052], r: [-0.082, 0.232, 0.052], torso: [0, 0.1, 0] }),
  ride: pose({ l: [0.052, 0.262, 0.088], r: [-0.05, 0.272, 0.094], le: [0.9, -0.5, -0.4], re: [-0.9, -0.5, -0.4], torso: [0, 0.08, 0], head: [0, -0.04, 0], sit: 1, astride: 1 }),
  // A prisoner.
  handsUp: pose({ l: [0.106, 0.468, 0.026], r: [-0.106, 0.468, 0.026], le: [1, -0.3, 0.1], re: [-1, -0.3, 0.1], torso: [0, 0.02, 0], head: [0, 0.12, 0] }),
  // Turning from the blast, hands to the ears.
  ears: pose({ w: [-0.1, 0.06, 0.05], dir: [0, 1, 0], up: [0, 0, 1], l: [0.04, 0.408, 0.006], r: [-0.04, 0.408, 0.006], le: [1, 0.1, 0], re: [-1, 0.1, 0], torso: [0.2, 0.2, 0], head: [0.2, 0.2, 0] }),
} as const;

/** Light cavalry, in the horse's space. */
export const MOUNTED = {
  carry: pose({ w: [-0.088, 0.452, 0.09], dir: [0.05, 1, -0.24], up: [0, -0.2, -1], r: 0, l: [0.018, 0.455, 0.104], re: [-0.7, -0.4, -0.7], le: [0.9, -0.5, -0.3] }),
  // The charge: leaning out along the horse's neck, points to the front.
  charge: pose({ w: [-0.046, 0.62, 0.112], dir: [0.06, 0.05, 1], up: [-0.3, 1, 0], r: 0, l: [0.02, 0.46, 0.14], re: [-1, 0.2, -0.2], le: [0.9, -0.5, -0.3], torso: [0.28, 0.42, 0], head: [-0.2, -0.36, 0] }),
  raise: pose({ w: [-0.114, 0.668, 0.0], dir: [-0.34, 0.82, -0.5], up: [0.2, -0.45, -0.85], r: 0, l: [0.02, 0.455, 0.116], re: [-1, 0.1, -0.4], le: [0.9, -0.5, -0.3], torso: [-0.3, -0.06, -0.08], head: [0.26, 0, 0] }),
  cut: pose({ w: [-0.112, 0.584, 0.13], dir: [-0.42, 0.06, 0.92], up: [0.05, 1, 0.05], r: 0, l: [0.02, 0.455, 0.12], re: [-1, 0, -0.2], le: [0.9, -0.5, -0.3], torso: [0.16, 0.3, -0.24], head: [-0.05, 0.02, -0.1] }),
  through: pose({ w: [-0.1, 0.462, 0.128], dir: [-0.3, -0.75, 0.55], up: [-0.2, 0.55, 0.8], r: 0, l: [0.02, 0.455, 0.12], re: [-1, 0.2, -0.4], le: [0.9, -0.5, -0.3], torso: [0.4, 0.42, -0.3], head: [-0.2, 0.05, -0.1] }),
  raiseLeft: pose({ w: [0.03, 0.664, 0.075], dir: [0.6, 0.72, -0.35], up: [-0.5, 0.0, -0.85], r: 0, l: [0.024, 0.455, 0.116], re: [-0.5, 0.6, 0.6], le: [0.9, -0.5, -0.3], torso: [0.42, 0, 0.12], head: [-0.2, 0, 0] }),
  cutLeft: pose({ w: [0.02, 0.572, 0.158], dir: [0.5, -0.05, 0.86], up: [0.1, 1, 0], r: 0, l: [0.024, 0.455, 0.12], re: [-0.6, -0.4, 0.4], le: [0.9, -0.5, -0.3], torso: [0.5, 0.32, 0.2], head: [-0.3, 0.02, 0.05] }),
  carbine: pose({ w: [-0.086, 0.466, 0.074], dir: [0.06, 1, 0.22], up: [0, 0.2, 1], r: 0, l: [0.018, 0.455, 0.104], re: [-0.7, -0.4, -0.7], le: [0.9, -0.5, -0.3] }),
  present: pose({ w: [-0.036, 0.568, 0.074], dir: [0.05, -0.02, 1], up: [0, 1, 0], r: -0.012, l: 0.075, re: [-1, 0.2, -0.2], le: [0.3, -1, 0], torso: [-0.6, 0.06, 0], head: [0.5, 0.12, -0.22] }),
  recoil: pose({ w: [-0.04, 0.578, 0.05], dir: [0.05, 0.16, 1], up: [0, 1, 0], r: -0.012, l: 0.075, re: [-1, 0.2, -0.2], le: [0.3, -1, 0], torso: [-0.64, -0.1, 0], head: [0.5, 0.04, -0.2] }),
  // A lance carried upright from the stirrup, then couched under the arm, drawn back and driven home.
  lance: pose({ w: [-0.1, 0.468, 0.062], dir: [-0.04, 1, -0.09], up: [0, -0.09, -1], r: 0, l: [0.018, 0.455, 0.104], re: [-0.8, -0.3, -0.6], le: [0.9, -0.5, -0.3] }),
  couch: pose({ w: [-0.076, 0.494, 0.07], dir: [0.05, -0.035, 1], up: [0, -1, 0], r: 0, l: [0.02, 0.46, 0.13], re: [-0.8, 0.2, -0.9], le: [0.9, -0.5, -0.3], torso: [0.1, 0.34, 0], head: [-0.06, -0.28, 0] }),
  lanceBack: pose({ w: [-0.108, 0.53, -0.012], dir: [0.07, -0.075, 1], up: [0, -1, 0], r: 0, l: [0.02, 0.46, 0.12], re: [-0.7, 0.35, -1], le: [0.9, -0.5, -0.3], torso: [-0.3, 0.12, 0], head: [0.28, -0.06, 0] }),
  lanceHome: pose({ w: [-0.052, 0.51, 0.168], dir: [0.03, -0.13, 1], up: [0, -1, 0], r: 0, l: [0.02, 0.46, 0.14], re: [-0.9, 0.1, -0.5], le: [0.9, -0.5, -0.3], torso: [0.34, 0.44, 0], head: [-0.24, -0.3, 0] }),
  guidon: pose({ w: [-0.092, 0.452, 0.07], dir: [0.02, 1, 0.1], up: [0, -0.1, 1], r: 0.02, l: [0.018, 0.455, 0.104], re: [-0.8, -0.4, -0.6], le: [0.9, -0.5, -0.3] }),
  // The reins in his left hand and the right on his thigh; a driver has the off horse's rein in his right.
  ride: pose({ w: [-0.088, 0.452, 0.09], l: [0.018, 0.455, 0.104], r: [-0.078, 0.418, 0.07], re: [-0.9, -0.2, -0.6], le: [0.9, -0.5, -0.3], torso: [0, 0.06, 0], head: [0, -0.04, 0] }),
  drive: pose({ w: [-0.088, 0.452, 0.09], l: [0.018, 0.455, 0.104], r: [-0.098, 0.472, 0.108], re: [-0.8, -0.6, -0.3], le: [0.9, -0.5, -0.3], torso: [-0.1, 0.12, 0], head: [0.05, -0.08, 0] }),
  limp: pose({ w: [-0.2, 0.3, 0.1], dir: [0.3, 0.1, 1], up: [0, 1, 0], l: [0.15, 0.5, 0.06], r: [-0.15, 0.56, 0.05], le: [0.4, 0, -0.8], re: [-0.4, 0, -0.8], torso: [0.1, -0.3, 0.2], head: [0.3, -0.4, 0.3] }),
} as const;

// ---------------------------------------------------------------------------
// Models for each kind of figure, looked up once per level of detail

export interface HumanKit {
  body: Batch; head: Batch; upper: Batch; fore: Batch; weapon: Batch | null;
  /** The left sleeve, where it differs from the right. */
  upperLeft?: Batch;
}
export interface FootKit extends HumanKit { thigh: Batch; shin: Batch }
export interface RiderKit extends HumanKit {
  trunk: Batch; neck: Batch; tail: Batch;
  legs: { frontUpper: Batch; frontLower: Batch; hindUpper: Batch; hindLower: Batch };
}

export const footKit = (B: BatchSet, kind: FootKind, weapon: FootWeapon | null, n: Nation, lod: Lod): FootKit => {
  const many = footPart(kind) === 'ranker' ? 192 : 48;
  const k = `${kind}:${n}:${lod}`;
  return {
    body: B.get(`f-body:${k}`, () => buildFootBody(kind, n, lod), many),
    head: B.get(`f-head:${k}`, () => buildFootHead(kind, n, lod), many),
    upper: B.get(`f-upper:${k}`, () => buildFootUpperArm(kind, n, lod), many * 2),
    upperLeft: hasArmband(kind, n) ? B.get(`f-upper-left:${k}`, () => buildFootUpperArm(kind, n, lod, true), many) : undefined,
    fore: B.get(`f-fore:${k}`, () => buildFootForearm(kind, n, lod), many * 2),
    thigh: B.get(`f-thigh:${k}`, () => buildFootThigh(kind, n, lod), many * 2),
    shin: B.get(`f-shin:${k}`, () => buildFootShin(kind, n, lod), many * 2),
    weapon: weapon ? B.get(`w-${weapon}:${n}:${lod}`, () => buildFootWeapon(weapon, n, lod), many) : null,
  };
};

export const riderKit = (B: BatchSet, body: RiderBody, weapon: RiderWeapon, coat: number, n: Nation, lod: Lod): RiderKit => {
  const k = `${body}:${n}:${lod}`, h = `${coat}:${lod}`, { browband } = riderUniform(n, body);
  return {
    body: B.get(`r-body:${k}`, () => buildRiderBody(body, n, lod), 32),
    head: B.get(`r-head:${k}`, () => buildRiderHead(body, n, lod), 32),
    upper: B.get(`r-upper:${k}`, () => buildRiderUpperArm(body, n, lod), 64),
    fore: B.get(`r-fore:${k}`, () => buildRiderForearm(body, n, lod), 64),
    weapon: B.get(`w-${weapon}:${n}:${lod}`, () => buildRiderWeapon(weapon, n, lod), 32),
    trunk: B.get(`h-trunk:${h}:${k}`, () => buildHorseTrunk(coat, n, body, lod), 16),
    neck: browband ? B.get(`h-neck:${h}:${k}`, () => buildHorseHead(coat, lod, true, browband), 16) : B.get(`h-neck:${h}`, () => buildHorseHead(coat, lod), 32),
    tail: B.get(`h-tail:${h}`, () => buildHorseTail(coat, lod), 32),
    legs: {
      frontUpper: B.get(`h-fu:${h}`, () => buildHorseUpperLeg(coat, true, lod), 64),
      frontLower: B.get(`h-fl:${h}`, () => buildHorseLowerLeg(coat, true, lod), 64),
      hindUpper: B.get(`h-hu:${h}`, () => buildHorseUpperLeg(coat, false, lod), 64),
      hindLower: B.get(`h-hl:${h}`, () => buildHorseLowerLeg(coat, false, lod), 64),
    },
  };
};

// ---------------------------------------------------------------------------
// Putting a figure together

/** Receives each part of a figure as it is placed. */
export type Sink = (b: Batch, m: THREE.Matrix4) => void;

const _a = new THREE.Matrix4(), _b = new THREE.Matrix4(), _c = new THREE.Matrix4(), _torso = new THREE.Matrix4(), _pelvis = new THREE.Matrix4();
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1);
const _S = new THREE.Vector3(), _H = new THREE.Vector3(), _E = new THREE.Vector3(), _n = new THREE.Vector3(), _p = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();

/** Places a limb segment hanging from `from` towards `to`, hinged about `hinge`. */
const limbMatrix = (from: THREE.Vector3, to: THREE.Vector3, hinge: THREE.Vector3, out: THREE.Matrix4) => {
  _y.subVectors(from, to).normalize();
  _x.copy(hinge).addScaledVector(_y, -hinge.dot(_y)).normalize();
  _z.crossVectors(_x, _y);
  return out.makeBasis(_x, _y, _z).setPosition(from);
};

/** Solves shoulder → elbow → hand and pushes the two arm segments. */
const pushArm = (root: THREE.Matrix4, shoulder: THREE.Vector3, hand: THREE.Vector3, elbow: THREE.Vector3, upper: Batch, fore: Batch, sink: Sink) => {
  const U = MAN.upper, F = MAN.fore;
  _n.subVectors(hand, shoulder);
  let d = _n.length();
  _n.multiplyScalar(1 / Math.max(d, 1e-5));
  d = clamp(d, 0.03, U + F - 0.0015);
  _H.copy(shoulder).addScaledVector(_n, d);
  const a = (U * U - F * F + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, U * U - a * a));
  _p.copy(elbow).addScaledVector(_n, -elbow.dot(_n));
  if (_p.lengthSq() < 1e-6) _p.set(0, -1, 0).addScaledVector(_n, _n.y);
  _p.normalize();
  _E.copy(shoulder).addScaledVector(_n, a).addScaledVector(_p, h);
  // The elbow hinges across the plane of the arm; the back of the bend faces the elbow's direction.
  const hinge = _bx.crossVectors(_n, _p).negate();
  sink(upper, _c.multiplyMatrices(root, limbMatrix(shoulder, _E, hinge, _a)));
  sink(fore, _c.multiplyMatrices(root, limbMatrix(_E, _H, hinge, _a)));
};

/** Where a hand is, in the space the pose lives in. */
export const weaponPoint = (p: Pose, h: Hand, out: THREE.Vector3) => {
  out.set(0, 0, h.z).applyQuaternion(p.q).add(p.w);
  return h.on > 0.999 ? out : out.lerp(h.at, 1 - h.on);
};

/** Body, head, arms and weapon, from the hips up. `space` is where the pose's coordinates live. */
const pushUpperBody = (space: THREE.Matrix4, p: Pose, hip: number, shoulder: THREE.Vector3, neck: THREE.Vector3, kit: HumanKit, sink: Sink, weapon: boolean) => {
  _torso.makeTranslation(0, hip, 0);
  _torso.multiply(_a.makeRotationFromEuler(_e.set(p.torso.y, p.torso.x, p.torso.z, 'YXZ')));
  _torso.multiply(_a.makeTranslation(0, -hip, 0));
  sink(kit.body, _b.multiplyMatrices(space, _torso));
  _a.makeRotationFromEuler(_e.set(p.head.y, p.head.x, p.head.z, 'YXZ')).setPosition(neck);
  sink(kit.head, _c.multiplyMatrices(_b, _a));
  const l = _S.copy(shoulder).applyMatrix4(_torso);
  pushArm(space, l, weaponPoint(p, p.l, new THREE.Vector3()), p.l.elbow, kit.upperLeft ?? kit.upper, kit.fore, sink);
  const r = _S.set(-shoulder.x, shoulder.y, shoulder.z).applyMatrix4(_torso);
  pushArm(space, r, weaponPoint(p, p.r, new THREE.Vector3()), p.r.elbow, kit.upper, kit.fore, sink);
  if (weapon && kit.weapon) sink(kit.weapon, _c.multiplyMatrices(space, _a.compose(p.w, p.q, _one)));
};

export interface Stride {
  /** Where the man is in his stride (radians) and how full it is (0 standing, 1 marching, more at the run). */
  phase: number;
  amp: number;
  /** Legs thrown about as he falls, and how far (0–1). */
  sprawl: number;
  seed: number;
}

/**
 * A man on foot. Returns the matrix his weapon and hands live in (his hips), so callers can
 * find muzzles and flag anchors.
 */
export const pushFoot = (root: THREE.Matrix4, p: Pose, s: Stride, kit: FootKit, sink: Sink, weapon = true) => {
  const run = Math.max(0, s.amp - 1);
  const swing = (0.5 + run * 0.35) * Math.min(1, s.amp);
  const bend = (0.75 + run * 0.7) * Math.min(1, s.amp);
  const K = p.kneel, k1 = 1 - K, sp = s.sprawl, S = p.sit, A = p.astride * S;
  const rnd = (n: number) => { const v = Math.sin(s.seed * 317.3 + n * 71.7) * 43758.5; return v - Math.floor(v); };
  let low = 0;
  const legs: [number, number][] = [];
  for (const side of [1, -1]) {
    const ph = s.phase + (side > 0 ? 0 : Math.PI);
    // Swinging forward the knee folds; planted, the leg is straight.
    let a = -Math.sin(ph) * swing - bend * 0.25 * Math.max(0, Math.cos(ph));
    let b = bend * Math.max(0, Math.cos(ph + 0.35)) + run * 0.25;
    // Kneeling: right knee to the ground, left foot forward.
    a = a * k1 + (side > 0 ? -1.38 : 0.16) * K;
    b = b * k1 + (side > 0 ? 1.4 : 1.42) * K;
    a = a * (1 - S) + (-1.34 + A * 0.32) * S;
    b = b * (1 - S) + (1.22 - A * 0.12) * S;
    a = a * (1 - sp) + (-0.55 + rnd(side + 3) * 0.75) * sp;
    b = b * (1 - sp) + rnd(side + 7) * 1.15 * sp;
    legs.push([a, b]);
    low = Math.max(low, Math.cos(a) * MAN.thigh + Math.cos(a + b) * MAN.shin);
  }
  // The hips ride on whichever foot is planted.
  const drop = ((MAN.thigh + MAN.shin - low) * k1 * (1 - sp) + 0.084 * K) * (1 - S);
  _pelvis.copy(root).multiply(_a.makeTranslation(0, -drop, 0));
  legs.forEach(([a, b], i) => {
    const side = i === 0 ? 1 : -1;
    _b.makeRotationFromEuler(_e.set(a, side * ((0.1 + sp * 0.35) * (1 - Math.min(1, s.amp) * 0.7) + A * 0.62), side * (0.015 + sp * 0.16), 'YXZ')).setPosition(side * MAN.legX, MAN.hip, 0);
    _a.multiplyMatrices(_pelvis, _b);
    sink(kit.thigh, _a);
    _b.makeRotationX(b).setPosition(0, -MAN.thigh, 0);
    sink(kit.shin, _c.multiplyMatrices(_a, _b));
  });
  pushUpperBody(_pelvis, p, MAN.hip, MAN.shoulder, MAN.neck, kit, sink, weapon);
  return _pelvis;
};

export interface Gait {
  phase: number;
  /** 0 standing, 1 full gallop. */
  pace: number;
  /** Head tossing and tail swishing while standing. */
  time: number;
  seed: number;
  /** Legs folding under a falling horse (0–1). */
  fold: number;
}

/** The rise and pitch of a horse's body at the gallop, given its stride (radians) and pace (0–1). */
export const bound = (phase: number, pace: number) => {
  const g = clamp((clamp(pace, 0, 1) - 0.3) / 0.4, 0, 1);
  return { rise: Math.max(0, Math.sin(phase + 0.5)) * 0.04 * g, pitch: Math.sin(phase - 0.4) * 0.075 * g };
};

/** Footfalls: at the walk one leg at a time, at the gallop hind legs then front. */
const WALK = [0.25, 0.75, 0, 0.5], GALLOP = [0.52, 0.66, 0, 0.14];

/** A horse and its rider, or the horse alone. Returns the matrix the rider's pose lives in. */
export const pushRider = (root: THREE.Matrix4, p: Pose, g: Gait, kit: RiderKit, sink: Sink, o: { weapon?: boolean; seat?: THREE.Matrix4 | null; rider?: boolean } = {}) => {
  const pace = clamp(g.pace, 0, 1), go = Math.min(1, pace * 4), gallop = clamp((pace - 0.35) / 0.4, 0, 1);
  const idle = 1 - go;
  sink(kit.trunk, root);
  // Head and neck: low and driving at the gallop, tossing now and then at rest.
  const t = g.time + g.seed * 50;
  const toss = Math.pow(Math.max(0, Math.sin(t * 0.55)), 24) * Math.sin(t * 9) * 0.16;
  const nod = Math.sin(g.phase + 0.8) * (0.05 + gallop * 0.1) * go + gallop * 0.24 + idle * (Math.sin(t * 0.7) * 0.035 + toss + 0.04) + g.fold * 0.75;
  _b.makeRotationFromEuler(_e.set(nod, idle * Math.sin(t * 0.33) * 0.13, 0, 'YXZ')).setPosition(HORSE.neck);
  sink(kit.neck, _c.multiplyMatrices(root, _b));
  const swish = idle * Math.pow(Math.max(0, Math.sin(t * 0.9 + 1)), 6) * Math.sin(t * 6) * 0.4;
  _b.makeRotationFromEuler(_e.set(-(gallop * 0.85 + go * 0.12) + Math.sin(g.phase) * 0.1 * go, 0, swish, 'YXZ')).setPosition(HORSE.tail);
  sink(kit.tail, _c.multiplyMatrices(root, _b));
  for (let i = 0; i < 4; i++) {
    const front = i < 2, side = i % 2 ? 1 : -1;
    const J = front ? HORSE.front : HORSE.hind;
    const ph = g.phase + (WALK[i] * (1 - gallop) + GALLOP[i] * gallop) * Math.PI * 2;
    const reach = (0.36 + gallop * 0.42) * go;
    const lift = Math.max(0, Math.cos(ph + 0.3));
    let a = J.a - Math.sin(ph) * reach, b: number = J.b;
    if (front) {
      a -= lift * (0.12 + gallop * 0.35) * go;
      b += lift * (0.7 + gallop * 0.95) * go;
    } else {
      a -= lift * 0.18 * go;
      b += (lift * (0.5 + gallop * 0.5) - Math.max(0, Math.sin(ph)) * 0.2) * go;
    }
    // A resting horse eases one hind leg.
    if (!front && side === (g.seed > 0.5 ? 1 : -1) && g.seed * 7 % 1 > 0.4) { a -= 0.2 * idle * (1 - g.fold); b += 0.42 * idle * (1 - g.fold); }
    a += g.fold * (front ? -0.65 - (i % 2) * 0.3 : -0.35 - (i % 2) * 0.35);
    b += g.fold * (front ? 1.1 : 0.7);
    _b.makeRotationX(a).setPosition(side * J.x, J.y, J.z);
    _a.multiplyMatrices(root, _b);
    sink(front ? kit.legs.frontUpper : kit.legs.hindUpper, _a);
    _b.makeRotationX(b).setPosition(0, -J.upper, 0);
    sink(front ? kit.legs.frontLower : kit.legs.hindLower, _c.multiplyMatrices(_a, _b));
  }
  // The rider rises and leans with the stride; a falling one parts company with the saddle.
  _pelvis.copy(root);
  if (o.seat) _pelvis.multiply(o.seat);
  else _pelvis.multiply(_a.makeTranslation(0, Math.max(0, Math.sin(g.phase * (gallop > 0.5 ? 1 : 2) + 0.6)) * 0.011 * go, 0));
  if (o.rider ?? true) pushUpperBody(_pelvis, p, RIDER.hip, RIDER.shoulder, RIDER.neck, kit, sink, o.weapon ?? true);
  return _pelvis;
};

const _w = new THREE.Vector3();
/** A point on a figure's weapon, in the world, given the matrix `pushFoot` or `pushRider` returned. */
export const onWeapon = (space: THREE.Matrix4, p: Pose, local: V3, out = new THREE.Vector3()) => out.copy(_w.set(local[0], local[1], local[2]).applyQuaternion(p.q).add(p.w).applyMatrix4(space));

/** A weapon lying where it fell. */
export const pushDropped = (b: Batch, pos: THREE.Vector3, q: THREE.Quaternion, sink: Sink) => sink(b, _a.compose(pos, q, _one));

export const lieFlat = (yaw: number, roll: number) => _q.setFromEuler(_e.set(0, yaw, roll, 'YXZ')).clone();
