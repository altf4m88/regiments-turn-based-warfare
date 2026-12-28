import * as THREE from 'three';
import { Nation, Regiment } from '../../game/types';
import { Lod } from '../core/GeoBuilder';
import { BRIDGE_WIDTH, WATER_LEVEL, angleDelta, clamp, facingToHeading, smoothstep } from '../core/constants';
import { hashString } from '../core/noise';
import { BOAT_GUN } from '../models/boatModels';
import { FootKind, MAN } from '../models/soldierModels';
import { disposeFlagMesh, makeFlagMesh, makeFlagTexture } from '../models/flags';
import { Effects } from '../scene/effects';
import { deckFrame } from '../world/bridges';
import { Point } from '../world/waterways';
import { Aboard, GunDrill, POSTS, Sailor, bladeAt, drillCrew, enlist, ensignAt, gunMatrix, postOf, pushHull, pushSailor, sailorMatrix } from './boatCrew';
import { RegimentLabel } from './label';
import { LOOKS, Look } from './looks';
import { UnitContext, lodFor, thud } from './RegimentVisual';
import { FOOT, footKit, mixPose, pushFoot } from './rig';
import { UnitVisual } from './visual';

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const ease = (t: number) => t * t * (3 - 2 * t);
const apart = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.z - a.z);
const between = (a: Point, b: Point, k: number): Point => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });

/** How much harder the men pull while a shot is waited for. */
const HASTE = 1.6;
/** How far round to one side the gun can be levered, and how long its crew take to load it again. */
const TRAVERSE = 0.18, LOADING = 4.4;
/** How long a boat takes to go down, and how far: it settles on the river's bed, just awash. */
const SINKING = 4.6, DRAUGHT = 0.215;
/** How long a man takes to go over the side, and is then still to be seen. */
const TUMBLE = 0.55, DROWNED = 2.6;

/** A line to steer, with its corners rounded, measured along its length. */
class Track {
  private pts: Point[] = [];
  private far: number[] = [];
  /** The points it was drawn through, and how far along it each is passed. */
  readonly stops: { p: Point; s: number }[] = [];

  constructor(way: Point[]) {
    this.add(way[0]);
    way.slice(1).forEach((b, i) => {
      const a = way[i], c = way[i + 2];
      if (!c) this.add(b);
      else {
        // Near a bridge it holds to its line for as long as it can, to have its whole length in the arch.
        const ab = apart(a, b), bc = apart(b, c), r = Math.min(b.gate ? 0.25 : 0.8, ab / 2, bc / 2);
        const p = between(b, a, r / Math.max(ab, 1e-6)), q = between(b, c, r / Math.max(bc, 1e-6));
        for (let k = 0; k <= 8; k++) this.add(between(between(p, b, k / 8), between(b, q, k / 8), k / 8));
      }
      this.stops.push({ p: b, s: this.length - (c ? Math.min(0.2, this.length / 2) : 0) });
    });
  }

  private add(p: Point) {
    const last = this.pts[this.pts.length - 1], d = last ? apart(last, p) : 0;
    if (last && d < 1e-4) return;
    this.far.push(this.length + d);
    this.pts.push({ x: p.x, z: p.z });
  }

  get length() {
    return this.far[this.far.length - 1] ?? 0;
  }

  at(s: number): Point {
    const i = this.far.findIndex(f => f >= s);
    if (i <= 0) return this.pts[i < 0 ? this.pts.length - 1 : 0];
    return between(this.pts[i - 1], this.pts[i], (s - this.far[i - 1]) / (this.far[i] - this.far[i - 1]));
  }

  /** Which way to point her at `s`: along the line a little ahead. */
  heading(s: number) {
    const to = Math.min(this.length, s + 0.3), a = this.at(Math.max(0, to - 0.3)), b = this.at(to);
    return Math.atan2(b.x - a.x, b.z - a.z);
  }
}

/** The boat on the water: where she is, which way she points, how fast she goes and turns, and how far she is along her track. */
interface Hull { x: number; z: number; heading: number; v: number; w: number; s: number }

/** What she has been ordered to do, one thing after another. */
type Order =
  | { kind: 'sail'; way: Point[]; track?: Track }
  | { kind: 'fire'; target: THREE.Vector3; at: number; fired: boolean };

interface Overboard { man: Sailor; from: THREE.Vector3; to: THREE.Vector3; heading: number; fall: number; t: number }

const _hull = new THREE.Matrix4(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
const _v = new THREE.Vector3(), _e = new THREE.Euler();

/**
 * A flotilla of gunboats, drawn as one of them with her crew. She is rowed along the river from
 * tile to tile, lies in the stream when she stops, and has to bring her bow to bear before she
 * can fire. Her men go over the side when they are hit, and she goes down with the last of them.
 */
export class Gunboat implements UnitVisual {
  data: Regiment;
  readonly id: string;
  readonly end = 'sunk';
  destroyed = false;
  impactAt = 0;
  readonly clashAt = 0;
  private readonly look: Look;
  private hull: Hull;
  private orders: Order[] = [];
  /** How she lies when she has nothing to do. */
  private lie = 0;
  private aboard: Aboard = { stroke: [0, 0], reach: [0, 0], trail: 0, struck: 0, lay: 0, run: 0 };
  private crew: Sailor[] = [];
  private overboard: Overboard[] = [];
  private timeline: { at: number; fn: () => void }[] = [];
  private firedAt = -99;
  /** The gun's kick, taken up by the whole boat: how far she is thrown back or rocked, and how fast. */
  private kick = { back: 0, speed: 0, roll: 0, rolling: 0 };
  private label: RegimentLabel;
  private flag: THREE.Mesh;
  private lod: Lod | -1 = -1;
  private now = 0;
  private sunkAt = Infinity;
  private wrecked = false;
  private wash = 0;
  private readonly seed: number;
  private readonly nation: Nation;

  /** `arrive` is the way a new boat comes to her place. */
  constructor(private ctx: UnitContext, data: Regiment, opts: { nation: Nation; arrive?: Point[] }) {
    this.data = data;
    this.id = data.id;
    this.look = LOOKS[data.type];
    this.nation = opts.nation;
    this.seed = hashString(data.id) % 1000;
    const { water } = ctx.model, start = opts.arrive?.[0] ?? water.berth(data);
    this.hull = { ...start, heading: facingToHeading(data.facing), v: 0, w: 0, s: 0 };
    this.lie = this.hull.heading = this.berthed();
    if (opts.arrive && opts.arrive.length > 1) {
      this.hull.heading = Math.atan2(opts.arrive[1].x - start.x, opts.arrive[1].z - start.z);
      this.sail(opts.arrive.slice(1));
    }
    const kinds = this.look.rank as FootKind[];
    for (let i = 0; i < this.figures(); i++) this.crew.push(enlist(postOf(i).side ? kinds[i % kinds.length] : 'boatGunner', i));
    this.crew.push(enlist(this.look.officer!, -1));
    this.label = new RegimentLabel(ctx.group, this.nation, this.look.glyph, data, e => ctx.onLabelClick(this.data.x, this.data.y, e));
    this.flag = makeFlagMesh(makeFlagTexture(this.nation, data.standardColor, parseInt(data.name, 10) || 1, true, data.type), 0.36, 0.25, true);
    ctx.group.add(this.flag);
  }

  private figures() {
    return this.data.men <= 0 ? 0 : Math.max(1, Math.ceil((this.data.men / this.data.maxMen) * this.look.figures));
  }

  /** Along the stream, whichever end is nearer to where the regiment faces, or failing that to how she lies already. */
  private berthed() {
    const along = this.ctx.model.water.stream(this.data), faces = Math.cos(along - facingToHeading(this.data.facing));
    const ahead = Math.abs(faces) > 0.35 ? faces > 0 : Math.cos(along - this.hull.heading) >= 0;
    return ahead ? along : along + Math.PI;
  }

  // -- state from the game -----------------------------------------------------

  setData(r: Regiment) {
    const old = this.data;
    this.data = r;
    // She finds her own way by water: a step that is one for the game may lead round a bend.
    if (old.x !== r.x || old.y !== r.y) this.sail(this.ctx.model.water.course(old, r));
    this.lie = this.berthed();
    const men = this.crew.filter(m => m.post >= 0).length, lost = men - this.figures();
    const at = Math.max(this.now, this.impactAt);
    for (let i = 0; i < lost; i++) this.timeline.push({ at: at + Math.random() * 0.3, fn: () => this.hit() });
    for (let i = 0; i > lost; i--) this.crew.push(enlist((this.look.rank as FootKind[])[0], men - i));
    this.label.update(r);
  }

  /** Adds a way to go. While she is still under way it joins the one she is on. */
  private sail(way: Point[]) {
    const { hull } = this, last = this.orders[this.orders.length - 1];
    let from: Point = hull, wait = 0;
    if (last?.kind === 'sail') {
      const left = last.track ? last.track.stops.filter(p => p.s > hull.s).map(p => p.p) : last.way;
      // She need not go right up to a berth she is not to stop at, if she would have to come back from it.
      const berth = left[left.length - 1], before = left[left.length - 2] ?? hull;
      if (berth && (way[0].x - berth.x) * (berth.x - before.x) + (way[0].z - berth.z) * (berth.z - before.z) < 0) left.pop();
      way = [...left, ...way];
      this.orders.pop();
    } else if (last) {
      from = this.resting();
      wait = Math.max(0, last.at + 0.9 - this.now);
    }
    this.orders.push({ kind: 'sail', way });
    if (this.orders.length === 1) this.castOff();
    const far = way.reduce((d, p, i) => d + apart(i ? way[i - 1] : from, p), 0);
    this.ctx.audio.oars(_v.set((from.x + way[way.length - 1].x) / 2, WATER_LEVEL, (from.z + way[way.length - 1].z) / 2).clone(), far / this.look.speed + 0.8, wait);
  }

  /** Lays the track for the way she is to go now. */
  private castOff() {
    const order = this.orders[0];
    if (order?.kind !== 'sail') return;
    order.track = new Track([this.hull, ...order.way]);
    this.hull.s = 0;
  }

  /** Where she will be when all her orders are carried out. */
  private resting(): Point {
    const sail = [...this.orders].reverse().find(o => o.kind === 'sail');
    return sail?.kind === 'sail' ? sail.way[sail.way.length - 1] : this.hull;
  }

  etaTo() {
    return null; // only horsemen run the gauntlet
  }

  dropCasualty() {}

  setSelected(selected: boolean, hovered: boolean) {
    this.label.select(selected, hovered);
  }

  pos3(out = new THREE.Vector3()) {
    return out.set(this.hull.x, WATER_LEVEL, this.hull.z);
  }

  // -- under way ---------------------------------------------------------------

  /** One step of the oars: along the track if there is one, turning on the spot if she points too far off it, else towards how she is to lie. */
  private steer(h: Hull, track: Track | undefined, lie: number, dt: number, haste = 1) {
    let aim = lie, pace = 0;
    if (track) {
      aim = track.heading(h.s);
      const off = Math.abs(angleDelta(h.heading, aim));
      pace = Math.min(this.look.speed * haste * (1 - smoothstep(0.35, 0.9, off)), Math.sqrt(2.2 * haste * Math.max(0, track.length - h.s)) + 0.03);
    }
    h.v += clamp(pace - h.v, -3 * haste * dt, 1.4 * haste * dt);
    if (track) {
      h.s = Math.min(track.length, h.s + h.v * dt);
      Object.assign(h, track.at(h.s));
    }
    h.w += clamp(clamp(angleDelta(h.heading, aim) * 3, -1.5 * haste, 1.5 * haste) - h.w, -4.5 * haste * dt, 4.5 * haste * dt);
    h.heading += h.w * dt;
    return !!track && h.s > track.length - 0.004;
  }

  /** The heading nearest to a target's on which she stays afloat from end to end. */
  private bearing(x: number, z: number, target: Point) {
    const straight = Math.atan2(target.x - x, target.z - z);
    for (let d = 0; d < 1.6; d += 0.08) for (const s of [1, -1]) if (this.ctx.model.water.floats(x, z, straight + d * s)) return straight + d * s;
    return straight;
  }

  /** How long from now until she has done all she was ordered to and has her bow on a target. */
  private readyFor(target: Point) {
    const h = { ...this.hull }, dt = 1 / 50;
    let t = 0;
    for (const o of this.orders) {
      if (o.kind === 'fire') { t = Math.max(t, o.at + 1.2 - this.now); continue; }
      const track = o.track ?? new Track([h, ...o.way]);
      if (!o.track) h.s = 0;
      while (!this.steer(h, track, 0, dt, HASTE) && t < 30) t += dt;
    }
    const aim = this.bearing(h.x, h.z, target);
    for (const limit = t + 6; t < limit && Math.abs(angleDelta(h.heading, aim)) > 0.07; t += dt) this.steer(h, undefined, aim, dt, HASTE);
    return t;
  }

  // -- combat ------------------------------------------------------------------

  attack(target: THREE.Vector3, now: number, delay = 0): number {
    const from = this.resting(), at = now + Math.max(this.readyFor(target) + 0.35, delay + 0.55);
    this.orders.push({ kind: 'fire', target: target.clone(), at, fired: false });
    return at + Effects.flightTime(Math.hypot(target.x - from.x, target.z - from.z));
  }

  private fire(target: THREE.Vector3) {
    const { ctx, hull } = this, gun = gunMatrix(this.matrix(_hull), this.aboard, _m2);
    const src = BOAT_GUN.muzzle.clone().applyMatrix4(gun), vent = BOAT_GUN.vent.clone().applyMatrix4(gun), h = hull.heading + this.aboard.lay;
    ctx.effects.cannonBlast(src, vent, _v.set(Math.sin(h), BOAT_GUN.tilt, Math.cos(h)));
    const aim = target.clone().add(new THREE.Vector3(rand(-0.3, 0.3), 0, rand(-0.3, 0.3)));
    aim.y = ctx.model.surface(aim.x, aim.z);
    ctx.effects.cannonball(src, aim, p => thud(ctx, p));
    ctx.audio.cannon(src);
    ctx.shake(src, 0.14);
    this.firedAt = this.now;
    this.kick.speed -= 0.62;
    this.kick.rolling += rand(-0.25, 0.25);
  }

  /** One of the crew struck down: he goes over the side, and the rest shift to keep the gun and the oars manned. */
  private hit() {
    const men = this.crew.filter(m => m.post >= 0).sort((a, b) => b.post - a.post);
    // Those amidships and aft first; the gun's crew stand behind the bow.
    const man = men[Math.floor(Math.random() * Math.random() * men.length)];
    if (!man) return;
    this.topple(man);
    this.ctx.effects.splinters(_v.set(man.at.x, 0.14, man.at.z).applyMatrix4(this.matrix(_hull)), 5);
    this.kick.rolling += rand(-0.3, 0.3);
    const left = this.crew.filter(m => m.post >= 0).sort((a, b) => a.post - b.post), n = left.length;
    for (let post = 0; post < n; post++) if (!left.some(m => m.post === post)) left.find(m => m.post >= n)!.post = post;
  }

  private topple(man: Sailor) {
    this.crew.splice(this.crew.indexOf(man), 1);
    const hull = this.matrix(_hull), side = man.at.x + rand(-0.04, 0.04) > 0 ? 1 : -1;
    const from = _v.set(0, MAN.hip, 0).applyMatrix4(sailorMatrix(hull, man, _m)).clone();
    const to = new THREE.Vector3(side * rand(0.36, 0.46), 0, clamp(man.at.z + rand(-0.1, 0.1), -0.75, 0.75)).applyMatrix4(hull).setY(WATER_LEVEL - 0.02);
    this.overboard.push({ man, from, to, heading: this.hull.heading + side * (Math.PI / 2 + rand(-0.4, 0.4)), fall: 1, t: 0 });
  }

  brace() {} // nobody can charge a boat

  /** A rocket bursting beside her sets her rocking. */
  feelBurst(p: THREE.Vector3) {
    const across = (p.x - this.hull.x) * Math.cos(this.hull.heading) - (p.z - this.hull.z) * Math.sin(this.hull.heading);
    this.kick.rolling += across > 0 ? 0.5 : -0.5;
  }

  destroy(at: number) {
    if (this.destroyed) return;
    this.destroyed = true;
    this.sunkAt = Math.max(at, this.now);
    this.timeline.push({ at: this.sunkAt, fn: () => {
      this.orders.length = 0;
      const hull = this.matrix(_hull);
      for (const z of [-0.4, 0.05, 0.5]) this.ctx.effects.splinters(_v.set(rand(-0.12, 0.12), 0.1, z).applyMatrix4(hull), 12);
      this.ctx.audio.plunge(this.pos3());
      this.kick.rolling += 0.4;
      for (const m of this.crew) this.timeline.push({ at: this.now + rand(0, 1.5), fn: () => this.topple(m) });
    } });
    this.label.close(this.end);
  }

  get finished() {
    return this.wrecked && !this.overboard.length;
  }

  // -- frame by frame ------------------------------------------------------------

  /** Whether a point aboard is beneath a bridge, or will be in a moment. */
  private beneath = (x: number, z: number) => {
    const { hull, ctx } = this, s = Math.sin(hull.heading), c = Math.cos(hull.heading);
    return [0, hull.v * 0.32].some(lead => {
      const wx = hull.x + c * x + s * (z + lead), wz = hull.z - s * x + c * (z + lead);
      return ctx.model.bridges.some(b => { const p = deckFrame(b, wx, wz); return Math.abs(p.c) < BRIDGE_WIDTH / 2 + 0.06 && p.u > b.a0 && p.u < b.a1; });
    }) ? 1 : 0;
  };

  /** The hull's place on the water, rocking a little; going down when she is lost. */
  private matrix(out: THREE.Matrix4) {
    const { hull, kick, now } = this, t = now + this.seed, sunk = clamp((now - this.sunkAt) / SINKING, 0, 1), afloat = 1 - ease(Math.min(1, sunk * 1.4));
    const stroke = Math.sin(this.aboard.stroke[0]) * this.aboard.reach[0] * clamp(hull.v, 0, 1);
    const pitch = afloat * (Math.sin(t * 0.83) * 0.007 + stroke * 0.007) + kick.back * 0.32 + ease(sunk) * 0.05;
    const roll = afloat * Math.sin(t * 1.07) * 0.014 + kick.roll - clamp(hull.w * hull.v * 0.03, -0.05, 0.05) * afloat + ease(sunk) * 0.13;
    out.makeRotationFromEuler(_e.set(pitch, hull.heading, roll, 'YXZ'));
    return out.setPosition(hull.x + Math.sin(hull.heading) * kick.back, WATER_LEVEL + 0.006 + afloat * Math.sin(t * 1.3) * 0.004 - ease(sunk) * DRAUGHT, hull.z + Math.cos(hull.heading) * kick.back);
  }

  update(dt: number, now: number) {
    this.now = now;
    const due = this.timeline.filter(e => e.at <= now);
    if (due.length) {
      this.timeline = this.timeline.filter(e => e.at > now);
      for (const e of due) e.fn();
    }
    if (!this.wrecked) {
      if (now < this.sunkAt) this.row(dt);
      this.serve(dt);
      this.draw();
      if (now > this.sunkAt + SINKING) this.wreck();
    }
    this.swim(dt);
    this.label.place(this.hull.x, WATER_LEVEL + 0.98, this.hull.z, !this.destroyed || now < this.sunkAt + 1.4);
  }

  /** Carries out her orders, and works the oars to match. */
  private row(dt: number) {
    const { hull, aboard, ctx, now } = this, order = this.orders[0];
    let lie = this.lie;
    if (order?.kind === 'fire') {
      lie = this.bearing(hull.x, hull.z, order.target);
      if (!order.fired && now >= order.at) { order.fired = true; this.fire(order.target); }
      if (order.fired && now > order.at + (this.orders.length > 1 ? 0.9 : 3.6)) { this.orders.shift(); this.castOff(); }
    }
    const track = order?.kind === 'sail' ? order.track : undefined;
    const haste = this.orders.some(o => o.kind === 'fire' && !o.fired) ? HASTE : 1;
    if (this.steer(hull, track, lie, dt, haste)) { this.orders.shift(); this.castOff(); }

    // Each side pulls as fast as the water goes by it: to turn, one pulls and the other backs.
    const under = POSTS.some(p => p.side && this.beneath(0, p.at[2] - 0.1));
    aboard.trail += clamp((under ? 1 : 0) - aboard.trail, -dt * 2.6, dt * 4.5);
    for (const [i, side] of [[0, 1], [1, -1]] as const) {
      const rate = hull.v - side * hull.w * 0.35, before = aboard.stroke[i];
      aboard.stroke[i] += rate * 3.9 * dt;
      aboard.reach[i] += (clamp(Math.abs(rate) * 2.4 - 0.1, 0, 1) * (1 - aboard.trail) - aboard.reach[i]) * (1 - Math.exp(-dt * 5));
      // The catch: every blade on this side goes in.
      if (aboard.reach[i] > 0.35 && Math.floor(before / (Math.PI * 2)) !== Math.floor(aboard.stroke[i] / (Math.PI * 2))) {
        const m = this.matrix(_hull);
        for (const man of this.crew) if (man.post >= 0 && postOf(man.post).side === side && man.amp < 0.05) { bladeAt(aboard, man.post, 0.5, _v).applyMatrix4(m); ctx.effects.oarDip(_v.x, _v.z); }
      }
    }
    // Going straight ahead the two sides fall back into time with each other.
    if (hull.v > 0.3) {
      const gap = angleDelta(aboard.stroke[0], aboard.stroke[1]) * (1 - Math.exp(-dt * 2.2)) * 0.5;
      aboard.stroke[0] += gap;
      aboard.stroke[1] -= gap;
    }
    // Her wash.
    this.wash += hull.v * dt;
    if (this.wash > 0.17) {
      this.wash = 0;
      const k = clamp(hull.v / this.look.speed, 0, 1), s = Math.sin(hull.heading), c = Math.cos(hull.heading);
      const mark = (x: number, z: number, w: number, l: number, life: number, a: number) => ctx.effects.foam.wash(hull.x + c * x + s * z, hull.z - s * x + c * z, hull.heading + rand(-0.1, 0.1) + Math.sign(x) * 0.12, w, l, life, a * k);
      for (const x of [0.12, -0.12]) mark(x + rand(-0.03, 0.03), -0.84, 0.36, rand(0.4, 0.6), rand(1.5, 2.3), rand(0.25, 0.42));
      for (const x of [0.13, -0.13]) mark(x, 0.72, 0.1, 0.36, 0.7, 0.4);
    }
  }

  /** The gun and its crew, the ensign, and the boat rocking under them. */
  private serve(dt: number) {
    const { aboard, hull, kick, now } = this, order = this.orders[0], since = now - this.firedAt;
    let drill: GunDrill = since < 0.4 ? 'fire' : since < 0.9 ? 'wait' : since < LOADING ? 'load' : since < LOADING + 0.9 ? 'run out' : 'wait', lay = 0;
    if (order?.kind === 'fire') {
      if (!order.fired) drill = now > order.at - 0.4 ? 'fire' : 'lay';
      lay = clamp(angleDelta(hull.heading, Math.atan2(order.target.x - hull.x, order.target.z - hull.z)), -TRAVERSE, TRAVERSE);
    }
    aboard.lay += clamp(lay - aboard.lay, -dt * 0.3, dt * 0.3);
    aboard.run = since < LOADING ? Math.min(1, since * 11) : Math.max(0, 1 - (since - LOADING) / 0.8);
    const lost = now > this.sunkAt;
    aboard.struck += clamp((lost || this.beneath(0, -0.7) || this.beneath(0, -1.1) ? 1 : 0) - aboard.struck, -dt * 1.8, dt * 3.4);
    kick.speed += (-26 * kick.back - 5 * kick.speed) * dt;
    kick.back += kick.speed * dt;
    kick.rolling += (-20 * kick.roll - 2.6 * kick.rolling) * dt;
    kick.roll += kick.rolling * dt;
    drillCrew(this.crew, aboard, drill, now, dt, this.beneath);
  }

  private draw() {
    const { ctx, hull, aboard, flag, now } = this, m = this.matrix(_hull);
    this.lod = lodFor(Math.hypot(hull.x - ctx.eye.x, WATER_LEVEL - ctx.eye.y, hull.z - ctx.eye.z), ctx.lodBias, this.lod);
    const lod = this.lod;
    pushHull(m, aboard, ctx.batches, lod, (b, q) => b.push(q, 0.4));
    for (const man of this.crew) pushSailor(m, man, footKit(ctx.batches, man.kind, postOf(man.post).tool, this.nation, lod), (b, q) => b.push(q, man.seed));
    ensignAt(m, aboard, flag.position);
    flag.visible = aboard.struck < 0.97;
    flag.scale.y = Math.max(0.02, 1 - aboard.struck);
    // Streams with the wind, and astern when she is under way.
    const wx = 0.9 - Math.sin(hull.heading) * hull.v * 0.6, wz = 0.35 - Math.cos(hull.heading) * hull.v * 0.6;
    flag.rotation.set(0, Math.atan2(-wz, wx) + Math.sin(now * 0.7 + this.seed) * 0.2, 0);
  }

  /** Those in the water: over the side in a heap, and under. */
  private swim(dt: number) {
    const { ctx, overboard } = this, lod = Math.max(0, this.lod) as Lod;
    for (const o of overboard) {
      const before = o.t;
      o.t += dt;
      const k = Math.min(1, o.t / TUMBLE), after = Math.max(0, o.t - TUMBLE);
      if (before < TUMBLE && o.t >= TUMBLE) {
        ctx.effects.splash(_v.set(o.to.x, WATER_LEVEL, o.to.z), 12);
        ctx.effects.foam.ring(o.to.x, o.to.z, 0.62, 1.8);
      }
      mixPose(o.man.pose, FOOT.limp, 1 - Math.exp(-dt * 9));
      _v.lerpVectors(o.from, o.to, k);
      _v.y = o.from.y + (o.to.y - o.from.y) * k * k + Math.sin(k * Math.PI) * 0.07 - after * 0.055;
      _m.makeRotationFromEuler(_e.set(o.fall * ease(k) * 1.45, o.heading, 0, 'YXZ')).setPosition(_v).multiply(_m2.makeTranslation(0, -MAN.hip, 0));
      pushFoot(_m, o.man.pose, { phase: 0, amp: 0, sprawl: k, seed: o.man.seed }, footKit(ctx.batches, o.man.kind, null, this.nation, lod), (b, q) => b.push(q, o.man.seed), false);
    }
    this.overboard = overboard.filter(o => o.t < DROWNED);
  }

  /** She stays where she went down, for the rest of the battle. */
  private wreck() {
    this.wrecked = true;
    this.flag.visible = false;
    const m = this.matrix(new THREE.Matrix4()), aboard = { ...this.aboard };
    this.ctx.corpses.add({ x: this.hull.x, y: WATER_LEVEL, z: this.hull.z, seed: 0.4, emit: (B, lod, sink) => pushHull(m, aboard, B, lod, sink) });
  }

  hitBox(out: THREE.Box3) {
    const { x, z, heading } = this.hull, s = Math.abs(Math.sin(heading)), c = Math.abs(Math.cos(heading)), w = 0.35 + s * 0.6, l = 0.35 + c * 0.6;
    out.min.set(x - w, WATER_LEVEL - 0.1, z - l);
    out.max.set(x + w, WATER_LEVEL + 0.7, z + l);
    return out;
  }

  setLabelVisible(v: boolean) {
    this.label.show(v);
  }

  dispose() {
    this.label.dispose();
    this.flag.removeFromParent();
    disposeFlagMesh(this.flag);
  }
}
