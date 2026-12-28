import * as THREE from 'three';
import { Nation } from '../../game/types';
import { Lod } from '../core/GeoBuilder';
import { GunPiece, LIMBER, TRAIL, WHEEL_R, WHEEL_X, buildLimber, buildWheel } from '../models/gunModels';
import { BatchSet } from './batches';
import { Pose, RiderKit, Sink, bound, pushRider } from './rig';

type Ground = (x: number, z: number) => number;

/** A limber with its pair of horses. It stands and turns on the limber's axle. */
export interface Team {
  x: number;
  z: number;
  heading: number;
  phase: number;
  speed: number;
  wheel: number;
  seed: number;
  pose: Pose;
}

const _a = new THREE.Matrix4(), _b = new THREE.Matrix4(), _limber = new THREE.Matrix4(), _root = new THREE.Matrix4();

/** How a gun hangs from its limber on level ground: how far its trail is lifted (radians), and how far behind the pin its axle rolls. */
export const hitch = (piece: GunPiece) => {
  const drop = WHEEL_R - 0.018;
  return { lift: Math.atan2(drop, TRAIL[piece]), reach: Math.hypot(drop, TRAIL[piece]) };
};

/** Where one horse of the pair stands: side 1 the near horse, which the driver rides, and −1 the off. */
export const horseSpot = (t: { x: number; z: number; heading: number }, side: 1 | -1) => {
  const s = Math.sin(t.heading), c = Math.cos(t.heading), { x, z } = LIMBER.horse;
  return { x: t.x + c * side * x + s * z, z: t.z - s * side * x + c * z };
};

/** The limber's place, its pole following the ground up or down to the horses. */
const limberMatrix = (t: { x: number; z: number; heading: number }, ground: Ground, out: THREE.Matrix4) => {
  const d = LIMBER.horse.z, y = ground(t.x, t.z), ahead = ground(t.x + Math.sin(t.heading) * d, t.z + Math.cos(t.heading) * d);
  return out.makeRotationY(t.heading).multiply(_a.makeRotationX(-Math.atan2(ahead - y, d))).setPosition(t.x, y, t.z);
};

/** Where the pin is that a gun's trail hangs from. */
export const pinOf = (t: { x: number; z: number; heading: number }, ground: Ground, out: THREE.Vector3) =>
  out.set(...LIMBER.pintle).applyMatrix4(limberMatrix(t, ground, _limber));

/** Draws the limber and its horses; `fallen` (0–1) is how far they have gone down, each on its outer side. */
export const pushTeam = (t: Team, ground: Ground, B: BatchSet, n: Nation, lod: Lod, kit: RiderKit, sink: Sink, time: number, fallen = 0) => {
  const m = limberMatrix(t, ground, _limber), k = LIMBER.wheel;
  sink(B.get(`limber:${n}:${lod}`, () => buildLimber(n, lod), 4), m);
  for (const side of [1, -1]) {
    _a.makeRotationX(t.wheel);
    if (side < 0) _a.multiply(_b.makeRotationY(Math.PI));
    _a.multiply(_b.makeScale(k, k, k)).setPosition(side * WHEEL_X, WHEEL_R * k, 0);
    sink(B.get(`wheel:${n}:${lod}`, () => buildWheel(n, lod), 24), _b.multiplyMatrices(m, _a));
  }
  const pace = fallen ? 0 : t.speed / 3.6;
  for (const side of [1, -1] as const) {
    const at = horseSpot(t, side), phase = t.phase + (side > 0 ? 0 : 0.7), { rise, pitch } = bound(phase, pace);
    _root.makeRotationY(t.heading).multiply(fallen ? _a.makeRotationZ(-side * fallen * (Math.PI / 2 - 0.16)) : _a.makeRotationX(pitch));
    _root.setPosition(at.x, ground(at.x, at.z) + rise + fallen * 0.062, at.z);
    pushRider(_root, t.pose, { phase, pace, time, seed: t.seed + (side > 0 ? 0 : 0.37), fold: fallen }, kit, sink, { weapon: false, rider: side > 0 });
  }
};
