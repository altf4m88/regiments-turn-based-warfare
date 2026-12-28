import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { Nation, Regiment, UnitType } from '../../game/types';
import { UNITS, isArtillery, isCavalry, isGuns, isHeavyInfantry, isLightInfantry, isShockCavalry } from '../../game/units';
import { TEAM } from '../../ui/teamColors';
import { TILE, WATER_LEVEL, angleDelta, clamp, facingToHeading, smoothstep } from '../core/constants';
import { hashString } from '../core/noise';
import { FootKind, FootWeapon, COLOUR_HANG, MAN, MUSKET, PIKE_TIP, ROCKET_TAIL, buildRocket, isClubbed, isPole, muzzleReach } from '../models/soldierModels';
import { GUIDON_HANG, HORSE_VARIANTS, LANCE_TIP, RiderBody, RiderWeapon, bladeOf } from '../models/horseModels';
import { GUNS, GunPiece, LIMBER, RACK, SEATS, WHEEL_R, WHEEL_X, buildBatteryKit, buildGun, buildRocketCar, buildRocketKit, buildWheel } from '../models/gunModels';
import { footPart, footUniform, hasOwnUniform } from '../models/uniforms';
import { buildEarthworks, buildPalisade } from '../models/fieldworks';
import { disposeFlagMesh, isSquare, makeFlagMesh, makeFlagTexture } from '../models/flags';
import { Effects } from '../scene/effects';
import { BattleAudio } from '../scene/audio';
import { Obstacles } from '../world/obstacles';
import { TerrainModel } from '../world/TerrainModel';
import { Lod } from '../core/GeoBuilder';
import { BatchSet } from './batches';
import { ContactShadows } from './contactShadows';
import { FormationMode, RAMMING, Slot, isFront, mountSlot, pieceSpot, rankSlots, specialSlot } from './formations';
import { hitch, horseSpot, pinOf, pushTeam } from './horseTeam';
import { LOOKS, Look, RIDER_ARMS, footWeapon } from './looks';
import { FOOT, FootKit, MOUNTED, Pose, RiderKit, SHORT_CLUB, STAFF, Sink, clonePose, footKit, lieFlat, mixPose, onWeapon, pushDropped, pushFoot, pushRider, riderKit, weaponPoint } from './rig';

type Role = 'rank' | 'bearer' | 'officer' | 'drummer' | 'gun' | 'gun2' | 'guidon'
  /** Horse artillery: the limber with its pair of horses, and a gunner's own horse. */
  | 'team' | 'mount';

export interface Figure {
  role: Role;
  foot: FootKind | null;
  /** What he carries, unless he serves a gun. */
  arm: FootWeapon | null;
  rider: RiderBody | null;
  horse: number;
  gun: boolean;
  x: number;
  z: number;
  heading: number;
  slot: number;
  phase: number;
  speed: number;
  rnd: number;
  /** Shares the figure's looks out to the shader: coat fade, hair, hide (never 0). */
  seed: number;
  /** How he holds himself now; it eases towards whatever the drill calls for. */
  pose: Pose;
  aimFrom: number;
  aimTo: number;
  fireAt: number;
  firedAt: number;
  /** Reloading until then. */
  loadTo: number;
  poseUntil: number;
  /** When his grenade leaves his hand, and where it is to fall. */
  throwAt: number;
  throwTo: THREE.Vector3 | null;
  /** Strokes still to be made in a melee: when each starts, and whether it falls to the left. */
  cuts: { at: number; left: boolean; struck: boolean }[];
  doomed: boolean;
  dying: boolean;
  deathStart: number;
  /** Which way he goes down: −1 backwards, 1 forwards (a horse: which side). */
  fall: number;
  twist: number;
  /** Flung by a grenade, or fallen from his seat: how far, how high, and from what height. */
  blast: { x: number; z: number; h: number; from?: number } | null;
  /** The musket or sabre that left his hands: from where, to where. */
  dropped: { p0: THREE.Vector3; q0: THREE.Quaternion; p1: THREE.Vector3; q1: THREE.Quaternion } | null;
  recoil: number;
  wheel: number;
  /** The gun's shot pile and chest, set down once it is in action (0–1). */
  kit: number;
  /** Horse artillery: which seat on the gun or which horse is his (or which this horse is). */
  seat: number;
  /** How far he is up in it: 0 on foot, 1 riding. He gets up and down at its left (1) or right (−1). */
  up: number;
  side: 1 | -1;
  /** How far his feet are off the ground meanwhile. */
  raise: number;
  /** He has put his tools away, to ride. */
  stowed: boolean;
  /** This horse has its rider up. */
  ridden: boolean;
  /** How far a gun's trail is lifted to its limber (radians). */
  trail: number;
}

/** Shared services every regiment needs. */
export interface UnitContext {
  model: TerrainModel;
  obstacles: Obstacles;
  batches: BatchSet;
  contact: ContactShadows;
  /** Where the camera is, for choosing how finely to draw a regiment. */
  eye: THREE.Vector3;
  /** Coarser models on the low-quality setting. */
  lodBias: number;
  effects: Effects;
  audio: BattleAudio;
  group: THREE.Group;
  corpses: Corpses;
  onLabelClick: (x: number, y: number) => void;
  shake: (pos: THREE.Vector3, amount: number) => void;
}

/** How finely to draw something this far from the camera; `now` is how it is drawn at present. */
export const lodFor = (dist: number, bias: number, now: Lod | -1 = -1): Lod => {
  // A little slack either side of each step, so nothing flickers between two models.
  const near = 8 / bias, mid = 19 / bias;
  if (dist < near * (now === 0 ? 1.12 : 1)) return 0;
  return dist < mid * (now === 1 ? 1.1 : 1) ? 1 : 2;
};

interface Corpse { x: number; y: number; z: number; seed: number; lod: Lod; emit: (B: BatchSet, lod: Lod, sink: Sink) => void }

/** The fallen stay on the field for the rest of the battle, in batches of their own that are only refilled when something changes. */
export class Corpses {
  private list: Corpse[] = [];
  private dirty = false;
  private wait = 0;

  constructor(private batches: BatchSet, private cap = 700) {}

  add(c: Omit<Corpse, 'lod'>) {
    if (this.list.length >= this.cap) this.list.shift();
    this.list.push({ ...c, lod: 1 });
    this.dirty = true;
  }

  update(dt: number, eye: THREE.Vector3, bias: number) {
    this.wait -= dt;
    if (this.wait <= 0 || this.dirty) {
      this.wait = 0.35;
      for (const c of this.list) {
        const lod = lodFor(Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z), bias, c.lod);
        if (lod !== c.lod) { c.lod = lod; this.dirty = true; }
      }
    }
    if (!this.dirty) return;
    this.dirty = false;
    for (const c of this.list) c.emit(this.batches, c.lod, (b, m) => b.push(m, c.seed));
    this.batches.commit();
  }

  clear() {
    this.list.length = 0;
    this.dirty = true;
  }
}

/** Reinforcements get long ids (`1-hussars-1712345678901`); abbreviate unless hovered/selected. */
const idHtml = (id: string) => {
  if (id.length <= 10) return `<span class="rg-id">${id}</span>`;
  const parts = id.split('-');
  const short = `${parts[0]}-${(parts[1] ?? '').slice(0, 4)}…${id.slice(-3)}`;
  return `<span class="rg-id rg-short">${short}</span><span class="rg-id rg-full">${id}</span>`;
};

const _m = new THREE.Matrix4();
const _m2 = new THREE.Matrix4();
const _m3 = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _v2d = new THREE.Vector2();
const _p = { x: 0, z: 0 };
const ease = (t: number) => t * t * (3 - 2 * t);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const kneeling = (p: Pose): Pose => ({ ...clonePose(p), kneel: 1 });
/** The front rank fires on one knee. */
const KNEEL = { ready: kneeling(FOOT.ready), present: kneeling(FOOT.present), recoil: kneeling(FOOT.recoil) };

/** The rockets on their rack, fired one after another this far apart (seconds). */
const SALVO = 0.17;

/** How long horse artillery takes to limber up and be off, and to come into action again, in seconds. */
const LIMBER_UP = 1.1, UNLIMBER = { seated: 1.15, mounted: 1.6 };

/** A sabre cut from first lift to recovery, in seconds. */
const CUT = { swing: 0.17, bite: 0.27, end: 0.44, next: 0.52 };

interface Charge {
  start: number;
  contact: number;
  hold: number;
  back: number;
  dx: number;
  dz: number;
  target: THREE.Vector3;
}

interface Timed { at: number; fn: () => void }

export class RegimentVisual {
  data: Regiment;
  readonly id: string;
  readonly type: UnitType;
  private readonly look: Look;
  /** Infantry of the line of battle, with its colours: it fires only ahead, and forms square. */
  private readonly heavy: boolean;
  /** Fights in close ranks: volleys, bayonet charges, and columns on the march. */
  private readonly formed: boolean;
  private readonly mounted: boolean;
  /** Fights in open order on foot, from cover and on one knee. */
  private readonly skirmisher: boolean;
  readonly nation: Nation;
  readonly anchor = new THREE.Vector2();
  heading: number;
  readonly figures: Figure[] = [];
  destroyed = false;
  impactAt = 0;
  /** When its latest bayonet charge meets the enemy. */
  clashAt = 0;
  private onBurst?: (p: THREE.Vector3) => void;
  private path: THREE.Vector2[] = [];
  private mode: FormationMode;
  private slots: Slot[] = [];
  private slotSig = '';
  private aimHeading: number | null = null;
  private aimUntil = 0;
  private charge: Charge | null = null;
  /** Horse artillery: when its team may start, when it last halted, and whether the gun hangs from the limber. */
  private rollAt = 0;
  private haltedAt = -99;
  private hooked = false;
  /** The latest rocket salvo: when each trough's rocket went, and when the rack is full again. */
  private salvo: { fires: number[]; until: number } = { fires: [], until: -99 };
  /** Bayonets levelled, to make or receive a charge, while now is in [from, to]. */
  private bayonets = { from: -1, to: -1 };
  private timeline: Timed[] = [];
  private lod: Lod | -1 = -1;
  private kits = new Map<string, FootKit | RiderKit>();
  /** When this regiment last did anything, so men left standing can order arms. */
  private busyAt = 0;
  /** Rank and file still standing, counted once a frame. */
  private rankTotal = 0;
  /** Men made so far, so that those of a mixed band take turns in dress and arms. */
  private made = 0;
  private flag: THREE.Mesh | null = null;
  private works: THREE.Mesh | null = null;
  private worksT = 0;
  private pal: THREE.Mesh | null = null;
  private palT = 0;
  private label: CSS2DObject;
  private labelEl: HTMLDivElement;
  private labelSig = '';
  private selected = false;
  private hovered = false;
  private prevAnchor = new THREE.Vector2();
  private vel = new THREE.Vector2();
  private seed: number;
  private gone = false;
  private destroyedAt = 0;
  private now = 0;

  constructor(private ctx: UnitContext, data: Regiment, opts: { nation: Nation; spawnFrom?: { x: number; z: number } }) {
    this.data = data;
    this.id = data.id;
    this.type = data.type;
    this.look = LOOKS[data.type];
    this.heavy = isHeavyInfantry(data);
    this.formed = this.look.mode === 'line';
    this.mounted = isCavalry(data);
    this.skirmisher = isLightInfantry(data);
    this.nation = opts.nation;
    this.seed = hashString(data.id);
    this.anchor.set((data.x + 0.5) * TILE, (data.y + 0.5) * TILE);
    this.prevAnchor.copy(this.anchor);
    this.heading = facingToHeading(data.facing);
    this.mode = data.isBoxFormation ? 'square' : this.look.mode;

    const n = this.targetRankCount();
    for (let i = 0; i < n; i++) this.figures.push(this.makeFigure('rank'));
    for (const role of this.specialRoles()) this.figures.push(this.makeFigure(role));
    // The team leads, its gun follows, and whoever rides goes with them: they are moved in that order.
    if (this.look.gunners) {
      if (this.look.gunners === 'mounted') for (const f of this.rankFigures()) this.figures.push({ ...this.makeFigure('mount'), seat: f.seat, horse: this.look.horses![1 + f.seat] });
      const order: Role[] = ['team', 'gun', 'mount', 'rank'];
      this.figures.sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role));
    }
    this.refreshSlots(true);
    // Place figures: directly in formation, or streaming out of the command centre.
    for (const f of this.figures) {
      const t = this.slotWorld(f);
      if (opts.spawnFrom) {
        f.x = opts.spawnFrom.x + rand(-0.4, 0.4);
        f.z = opts.spawnFrom.z + rand(-0.4, 0.4);
      } else {
        f.x = t.x;
        f.z = t.z;
      }
      f.heading = this.heading + this.slotOf(f).h;
    }
    if (opts.spawnFrom && this.look.gunners) this.driveUp(opts.spawnFrom);

    this.labelEl = document.createElement('div');
    this.labelEl.className = 'rg-label';
    this.labelEl.addEventListener('pointerdown', e => e.stopPropagation());
    this.labelEl.addEventListener('click', e => {
      e.stopPropagation();
      ctx.onLabelClick(this.data.x, this.data.y);
    });
    this.label = new CSS2DObject(this.labelEl);
    this.label.center.set(0.5, 1);
    ctx.group.add(this.label);
    this.updateLabel();

    if (this.heavy || this.mounted && !this.look.standard) {
      const num = parseInt(data.name, 10) || 1;
      const guidon = !this.heavy;
      const tex = makeFlagTexture(this.nation, data.standardColor, num, guidon, this.type);
      this.flag = !guidon ? makeFlagMesh(tex, 0.36, 0.31) : isSquare(this.type) ? makeFlagMesh(tex, 0.205, 0.195) : makeFlagMesh(tex, 0.25, 0.19, true);
      ctx.group.add(this.flag);
    }
  }

  // -- setup -----------------------------------------------------------------

  private specialRoles(): Role[] {
    if (this.mounted) return this.look.standard === 'none' ? [] : ['guidon'];
    if (this.look.gunners) return ['team', 'gun'];
    if (isArtillery(this.data)) return this.look.pieces?.[1] ? ['gun', 'gun2'] : ['gun'];
    return (['bearer', 'officer', 'drummer'] as const).filter(r => this.look[r]);
  }

  private makeFigure(role: Role): Figure {
    const { mounted, look } = this, gun = role === 'gun' || role === 'gun2';
    const rider = mounted ? (look.rank as RiderBody) : role === 'team' ? 'driver' : role === 'mount' ? 'horseGunner' : null;
    const turn = <T,>(o: T | T[]) => (Array.isArray(o) ? o[this.made % o.length] : o);
    let foot = rider || gun ? null : (role === 'rank' ? turn(look.rank) : look[role as 'bearer']!) as FootKind;
    // Most armies dressed their grenadiers' drummers like the line's.
    if (foot === 'grenadierDrummer' && !hasOwnUniform(this.nation, foot)) foot = 'drummer';
    const arm = !foot ? null : role === 'rank' && look.arms ? turn(look.arms) : footWeapon(foot);
    // Each gunner's horse or seat is the one nearest to his place at the gun.
    const seat = look.gunners === 'mounted' ? [0, 3, 2, 1][this.made % 4] : this.made % 4;
    if (role === 'rank') this.made++;
    return {
      role,
      foot,
      arm,
      rider,
      horse: look.horses ? look.horses[this.made % look.horses.length] : Math.random() < 0.42 ? 0 : Math.random() < 0.55 ? 1 : Math.random() < 0.72 ? 2 : HORSE_VARIANTS - 1,
      gun,
      x: 0, z: 0, heading: 0, slot: 0,
      phase: Math.random() * Math.PI * 2,
      speed: 0,
      rnd: Math.random(),
      seed: 0.05 + Math.random() * 0.94,
      pose: clonePose(role === 'team' ? MOUNTED.drive : role === 'mount' ? MOUNTED.ride : rider ? (role === 'guidon' ? MOUNTED.guidon : { sabre: MOUNTED.carry, broadsword: MOUNTED.carry, lance: MOUNTED.lance, carbine: MOUNTED.carbine }[RIDER_ARMS[rider]]) : FOOT.shoulder),
      aimFrom: -1, aimTo: -1, fireAt: -1, firedAt: -9, loadTo: -1, poseUntil: -1, throwAt: -1, throwTo: null, cuts: [],
      doomed: false, dying: false, deathStart: 0, fall: 1, twist: 0, blast: null, dropped: null,
      recoil: 0, wheel: 0, kit: 1,
      seat, up: 0, side: 1, raise: 0, stowed: false, ridden: false, trail: 0,
    };
  }

  private targetRankCount() {
    const d = this.data;
    if (d.men <= 0) return 0;
    return Math.max(1, Math.ceil((d.men / d.maxMen) * this.look.figures));
  }

  private rankFigures() {
    return this.figures.filter(f => f.role === 'rank' && !f.dying);
  }

  private slotOf(f: Figure): Slot {
    if (f.role === 'rank') {
      if (isGuns(this.data) && f.slot % 4 === 0 && this.ramming(f)) {
        const at = pieceSpot(this.mode, this.pieceOf(f));
        return { x: RAMMING.x + at.x, z: RAMMING.z + at.z, h: RAMMING.h };
      }
      return this.slots[f.slot] ?? { x: 0, z: 0, h: 0 };
    }
    if (f.role === 'mount') return mountSlot(this.mode, f.seat);
    return specialSlot(this.mode, f.role as 'bearer', this.rankFigures().length);
  }

  private slotWorld(f: Figure) {
    const s = this.slotOf(f);
    const c = Math.cos(this.heading), sn = Math.sin(this.heading);
    let x = this.anchor.x + s.x * c + s.z * sn;
    let z = this.anchor.y - s.x * sn + s.z * c;
    if (this.charge) {
      const off = this.chargeOffset(this.now);
      x += off.x;
      z += off.z;
    }
    return { x, z };
  }

  /** Re-assigns rank figures to slots when the formation or its size changes. */
  private refreshSlots(initial = false) {
    const ranks = this.rankFigures();
    // Gunners keep their places at the gun while they ride.
    const mode = this.mode === 'limbered' ? this.look.mode : this.mode;
    const sig = `${mode}:${ranks.length}`;
    if (sig === this.slotSig) return;
    this.slotSig = sig;
    this.slots = rankSlots(mode, ranks.length, this.seed);
    if (initial) {
      ranks.forEach((f, i) => (f.slot = i));
      return;
    }
    // Greedy nearest assignment keeps figures from criss-crossing.
    const c = Math.cos(this.heading), sn = Math.sin(this.heading);
    const free = new Set(ranks);
    this.slots.forEach((s, j) => {
      const wx = this.anchor.x + s.x * c + s.z * sn;
      const wz = this.anchor.y - s.x * sn + s.z * c;
      let best: Figure | null = null;
      let bd = Infinity;
      for (const f of free) {
        const d = (f.x - wx) ** 2 + (f.z - wz) ** 2;
        if (d < bd) { bd = d; best = f; }
      }
      if (best) { best.slot = j; free.delete(best); }
    });
  }

  // -- state from the game -----------------------------------------------------

  setData(r: Regiment, path: { x: number; y: number }[] | null) {
    const old = this.data;
    this.data = r;
    this.busyAt = this.now;
    if (old.x !== r.x || old.y !== r.y) {
      const steps = path && path.length ? path : [{ x: r.x, y: r.y }];
      for (const s of steps) this.path.push(new THREE.Vector2((s.x + 0.5) * TILE, (s.y + 0.5) * TILE));
      if (this.look.gunners && this.mode !== 'limbered') this.rollAt = this.now + LIMBER_UP;
      this.marchSound();
    }
    const n = this.targetRankCount();
    const alive = this.rankFigures().filter(f => !f.doomed).length;
    if (n < alive) this.scheduleKills(alive - n, Math.max(this.now, this.impactAt));
    else if (n > alive) for (let i = alive; i < n; i++) this.figures.push(this.reinforce());
    if (old.isEntrenched !== r.isEntrenched && r.isEntrenched) {
      this.ctx.effects.digging(this.pos3(), this.formationWidth(), this.heading);
    }
    if (old.isPalisaded !== r.isPalisaded && r.isPalisaded) {
      this.ctx.effects.digging(this.pos3(), 0.8, this.heading);
    }
    this.updateLabel();
  }

  /**
   * Seconds until this regiment, marching the rest of its current route and then `steps`,
   * reaches the centre of tile (tx, ty); null if the route doesn't pass it.
   */
  etaTo(steps: { x: number; y: number }[], tx: number, ty: number): number | null {
    const route = [...this.path.map(p => ({ x: Math.floor(p.x / TILE), y: Math.floor(p.y / TILE) })), ...steps];
    let t = Math.max(0, this.rollAt - this.now), px = this.anchor.x, pz = this.anchor.y;
    for (const s of route) {
      const cx = (s.x + 0.5) * TILE, cz = (s.y + 0.5) * TILE;
      t += Math.hypot(cx - px, cz - pz) / (this.look.speed * this.terrainFactorAt(s.x, s.y));
      px = cx; pz = cz;
      if (s.x === tx && s.y === ty) return t;
    }
    return null;
  }

  /** Boots, horns, hooves or wheels for the march just ordered, lasting as long as it will take. */
  private marchSound() {
    let dist = 0;
    let px = this.anchor.x, pz = this.anchor.y;
    let mx = px, mz = pz;
    for (const p of this.path) {
      dist += Math.hypot(p.x - px, p.y - pz);
      px = p.x;
      pz = p.y;
    }
    if (this.path.length) {
      const mid = this.path[Math.floor((this.path.length - 1) / 2)];
      mx = (this.anchor.x + mid.x) / 2;
      mz = (this.anchor.y + mid.y) / 2;
    }
    const pos = new THREE.Vector3(mx, this.ctx.model.ground(mx, mz), mz);
    const dur = dist / this.look.speed + 0.4;
    const audio = this.ctx.audio;
    if (this.look.gunners) {
      const wait = Math.max(0, this.rollAt - this.now);
      audio.hooves(pos, dur, wait, dist > TILE * 1.5);
      audio.wheels(pos, dur + 0.4, Math.max(0, wait - 0.4));
    } else if (this.mounted) audio.hooves(pos, dur, 0, dist > TILE * 1.5);
    else if (isArtillery(this.data)) audio.wheels(pos, dur);
    else audio.march(pos, dur, this.heavy ? 'line' : 'light');
  }

  private reinforce() {
    const f = this.makeFigure('rank');
    const back = this.slotWorld({ ...f, role: 'bearer' } as Figure);
    f.x = back.x;
    f.z = back.z;
    f.heading = this.heading;
    return f;
  }

  setSelected(sel: boolean, hover: boolean) {
    if (sel === this.selected && hover === this.hovered) return;
    this.selected = sel;
    this.hovered = hover;
    this.labelSig = '';
    this.updateLabel();
  }

  pos3(out = new THREE.Vector3()) {
    return out.set(this.anchor.x, this.ctx.model.ground(this.anchor.x, this.anchor.y), this.anchor.y);
  }

  private formationWidth() {
    if (this.formed) return Math.max(0.7, Math.ceil(this.rankFigures().length / 3) * 0.17 + 0.25);
    if (isArtillery(this.data)) return this.mode === 'twinbattery' ? 1.55 : 0.8;
    return 1.3;
  }

  // -- combat ------------------------------------------------------------------

  private scheduleKills(count: number, at: number) {
    const pool = this.rankFigures().filter(f => !f.doomed);
    // Front-rank men are more exposed.
    pool.sort((a, b) => (this.slotOf(b).z + Math.random() * 0.5) - (this.slotOf(a).z + Math.random() * 0.5));
    const spread = isArtillery(this.data) ? 0.15 : 0.45;
    for (let i = 0; i < count && i < pool.length; i++) {
      const f = pool[i];
      f.doomed = true;
      this.timeline.push({ at: at + Math.random() * spread, fn: () => this.kill(f) });
    }
  }

  /**
   * One extra man brought down among the regiment at sim time `at`, for losses too small to
   * cost it one of its figures (a few riders lost riding a gap). He falls and stays as a corpse.
   */
  dropCasualty(at: number) {
    this.timeline.push({
      at,
      fn: () => {
        if (this.destroyed) return;
        const near = this.rankFigures().find(g => !g.dying);
        const f = this.makeFigure('rank');
        f.x = (near?.x ?? this.anchor.x) + rand(-0.15, 0.15);
        f.z = (near?.z ?? this.anchor.y) + rand(-0.15, 0.15);
        f.heading = near?.heading ?? this.heading;
        this.figures.push(f);
        this.kill(f);
      },
    });
  }

  private kill(f: Figure) {
    if (f.dying) return;
    f.dying = true;
    f.doomed = true;
    f.deathStart = this.now;
    f.fall = Math.random() < 0.62 ? -1 : 1;
    f.twist = rand(-0.9, 0.9);
    f.aimFrom = f.aimTo = f.fireAt = f.throwAt = -1;
    f.cuts.length = 0;
    if (f.role === 'mount') {
      // Horse and rider go down together.
      const man = this.figures.find(g => g.role === 'rank' && !g.dying && g.seat === f.seat && g.up > 0.5);
      f.ridden = !!man;
      if (man) this.drop(man);
      return;
    }
    if (f.up > 0.5) {
      const horse = this.figures.find(g => g.role === 'mount' && !g.dying && g.seat === f.seat);
      if (horse) { horse.ridden = true; horse.fall = f.fall; horse.dying = horse.doomed = true; horse.deathStart = this.now; return this.drop(f); }
      // Shot from the trail of the gun, he falls beside it.
      const h = f.heading, out = f.side * 0.2;
      f.blast = { x: Math.cos(h) * out, z: -Math.sin(h) * out, h: 0.03, from: f.raise };
    }
    if (f.gun || f.stowed || f.role === 'team' || f.role === 'bearer' || f.role === 'guidon' || f.role === 'drummer') return;
    // His weapon flies from his hands and lies where it lands.
    const root = this.figureMatrix(f, new THREE.Matrix4(), this.now - 1);
    const p0 = f.pose.w.clone().applyMatrix4(root), q0 = new THREE.Quaternion().setFromRotationMatrix(root).multiply(f.pose.q);
    const a = Math.random() * Math.PI * 2, d = rand(0.08, 0.2);
    const x = p0.x + Math.cos(a) * d, z = p0.z + Math.sin(a) * d;
    f.dropped = { p0, q0, p1: new THREE.Vector3(x, this.ctx.model.ground(x, z) + 0.012, z), q1: lieFlat(Math.random() * 6.28, Math.PI / 2) };
  }

  /** Takes a man out of the ranks who is drawn no longer on his own: he lies with his horse. */
  private drop(f: Figure) {
    f.dying = f.doomed = true;
    f.deathStart = -99;
  }

  /** Regiment wiped out: everybody left falls, the colours go down. */
  destroy(at: number) {
    if (this.destroyed) return;
    this.destroyed = true;
    this.busyAt = this.now;
    this.destroyedAt = Math.max(at, this.now);
    this.path.length = 0;
    for (const f of this.figures) {
      if (f.dying) continue;
      f.doomed = true;
      this.timeline.push({ at: this.destroyedAt + Math.random() * 0.7, fn: () => this.kill(f) });
    }
    this.labelEl.classList.add('dead');
    this.labelSig = '';
    this.updateLabel();
  }

  /** True once every figure has fallen and the visual can be dropped. */
  get finished() {
    return this.destroyed && this.figures.length === 0 && this.now > this.destroyedAt + 1.5;
  }

  /**
   * Plays this regiment's attack on a target point and returns the sim time at
   * which the damage lands (so casualties drop when the shot arrives).
   */
  attack(target: THREE.Vector3, now: number, delay = 0, opts: { intoSquare?: boolean; wheel?: boolean; bayonet?: boolean; grenades?: boolean; damage?: number; onBurst?: (p: THREE.Vector3) => void } = {}): number {
    // Horse artillery first ends its ride and unlimbers.
    const t0 = Math.max(now + delay, this.unlimberedBy(now)), end = this.look.gunners && this.path[this.path.length - 1];
    this.busyAt = t0 + 4;
    const me = this.pos3();
    if (end) me.set(end.x, this.ctx.model.ground(end.x, end.y), end.y);
    const dx = target.x - me.x, dz = target.z - me.z;
    const dist = Math.hypot(dx, dz);
    const toward = Math.atan2(dx, dz);
    const fx = dx / (dist || 1), fz = dz / (dist || 1);

    if (isShockCavalry(this.data)) {
      const lances = RIDER_ARMS[this.look.rank as RiderBody] === 'lance', balks = !!opts.intoSquare && !UNITS[this.type].breaksSquares;
      this.aimHeading = toward;
      this.aimUntil = t0 + 3.2;
      // Horses balk at a hedge of bayonets: against a square the charge pulls up short,
      // but the Polish lances reach the men inside it.
      const reach = Math.max(0, dist - (balks ? 1.15 : opts.intoSquare ? 1.12 : lances ? 0.8 : 0.62));
      const dur = 0.35 + reach / 3.6;
      const hold = balks ? 0.8 : 1.75;
      const contact = t0 + 0.15 + dur;
      this.charge = { start: t0 + 0.15, contact, hold, back: 1.4, dx: fx * reach, dz: fz * reach, target: target.clone() };
      this.busyAt = contact + hold + 1.4;
      for (const f of this.figures) if (f.rider) f.poseUntil = contact + hold;
      this.ctx.audio.bugle(me, 'charge', delay);
      this.ctx.audio.hooves(me, dur + 0.6, delay + 0.1);
      this.timeline.push({
        at: contact,
        fn: () => {
          for (let i = 0; i < 6; i++) this.ctx.effects.hoofDust(_v.set(target.x + rand(-0.6, 0.6), target.y, target.z + rand(-0.6, 0.6)), 2);
          this.ctx.audio.melee(target, hold + 0.3);
          this.ctx.shake(target, 0.05);
          // Each trooper cuts his way through: right, then left, then right again. A lancer thrusts.
          const strokes = balks ? 1 : 3;
          for (const f of this.figures) {
            if (!f.rider || f.dying || f.role === 'guidon') continue;
            const first = this.now + Math.random() * 0.3, side = Math.random() < 0.3;
            f.cuts = Array.from({ length: strokes }, (_, i) => ({ at: first + i * CUT.next, left: (i % 2 === 1) !== side, struck: false }));
          }
        },
      });
      return contact;
    }

    if (opts.bayonet) {
      // Bayonet charge: the line levels its muskets, runs in behind the drum and the
      // officer's sword, crashes into the enemy front, then falls back to its ground.
      // Grenadiers first throw a shower of grenades and go in behind the bursts.
      const burst = opts.grenades ? this.throwGrenades(target, t0, opts.onBurst) : 0;
      this.aimHeading = toward;
      this.aimUntil = t0 + (opts.grenades ? 6 : 4.5);
      const reach = Math.max(0, dist - 0.55);
      const dur = 0.45 + reach / 1.6;
      const start = t0 + (opts.grenades ? 1.75 : 0.35);
      const contact = start + dur;
      this.clashAt = contact;
      this.charge = { start, contact, hold: 0.8, back: 1.6, dx: fx * reach, dz: fz * reach, target: target.clone() };
      this.busyAt = Math.max(this.busyAt, contact + 2);
      this.bayonets = { from: start - 0.15, to: contact + 0.8 };
      const officer = this.figures.find(f => f.role === 'officer' && !f.dying);
      if (officer) officer.poseUntil = contact + 0.8;
      this.ctx.audio.drum(me);
      this.ctx.audio.bayonetCharge(me, target, contact - now);
      this.timeline.push({
        at: contact,
        fn: () => {
          for (let i = 0; i < 5; i++) this.ctx.effects.hoofDust(_v.set(target.x + rand(-0.7, 0.7), target.y, target.z + rand(-0.7, 0.7)), 1.4);
          this.ctx.shake(target, 0.04);
          this.thrusts();
        },
      });
      return burst || contact;
    }

    if (isArtillery(this.data) && !this.look.pieces) return this.fireRockets(target, t0, opts);

    if (isGuns(this.data)) {
      if (!this.data.isPalisaded) {
        this.aimHeading = toward;
        this.aimUntil = t0 + 3.5;
      }
      // A Position Battery's two pieces fire one after the other, with canister when the enemy is close.
      const pieces = (['gun', 'gun2'] as const).slice(0, this.look.pieces!.length);
      const canister = Math.max(Math.abs(dx), Math.abs(dz)) < ((UNITS[this.type].canister?.range ?? -1) + 0.5) * TILE;
      const flight = canister ? 0.1 + dist / 16 : Effects.flightTime(dist);
      pieces.forEach((role, i) => {
        const fireAt = t0 + 0.55 + i * 0.42, crew = this.figures.filter(f => f.role === 'rank' && this.pieceOf(f) === i);
        for (const f of crew) f.fireAt = fireAt;
        this.timeline.push({
          at: fireAt,
          fn: () => {
            const g = this.figures.find(f => f.role === role && !f.dying), laid = GUNS[this.pieceKind(role)];
            const root = g ? this.pieceMatrix(g, _m, this.now) : null;
            const src = root ? laid.muzzle.clone().applyMatrix4(root) : me.clone().setY(me.y + 0.25);
            const vent = root ? laid.vent.clone().applyMatrix4(root) : src.clone();
            const h = g ? g.heading : toward;
            this.ctx.effects.cannonBlast(src, vent, _dir.set(Math.sin(h), laid.tilt, Math.cos(h)));
            const aim = target.clone().add(new THREE.Vector3(rand(-0.3, 0.3), 0, rand(-0.3, 0.3)));
            aim.y = this.ctx.model.ground(aim.x, aim.z);
            if (canister) this.canister(src, target, flight);
            else this.ctx.effects.cannonball(src, aim, p => this.ctx.audio.impact(p));
            this.ctx.audio.cannon(src);
            this.ctx.shake(src, 0.12);
            if (g) g.recoil = 1;
            for (const f of this.figures) if (f.role === 'rank' && this.pieceOf(f) === i) { f.firedAt = this.now; f.loadTo = this.now + 5.4; }
          },
        });
      });
      return t0 + 0.55 + flight;
    }

    // Musketry: line volley, skirmish fire or carbines from the saddle.
    const men = this.figures.filter(f => f.role === 'rank' && !f.dying);
    let ranks = men.filter(f => !isPole(f.arm));
    // When all who had muskets are down, a pikeman takes one up from the ground.
    if (!ranks.length && men.length && !this.mounted) { men[0].arm = 'oldmusket'; ranks = [men[0]]; }
    let shooters = ranks;
    if (this.heavy && this.data.isBoxFormation) {
      shooters = ranks.filter(f => {
        const h = this.heading + this.slotOf(f).h;
        return Math.sin(h) * fx + Math.cos(h) * fz > 0.3;
      });
    } else if (!this.heavy || opts.wheel) {
      // A line only fires ahead, unless it wheels to fire into a gap beside it.
      this.aimHeading = toward;
      this.aimUntil = t0 + 3.0;
    }
    const volley = this.formed;
    const base = volley ? 0.42 : 0.35;
    let last = t0 + base;
    for (const f of shooters) {
      f.aimFrom = t0 + rand(0, 0.12);
      f.fireAt = volley ? t0 + base + rand(0, 0.12) : t0 + base + rand(0, 0.9);
      f.aimTo = f.fireAt + rand(0.5, 0.75);
      f.loadTo = f.aimTo + rand(3.0, 4.2);
      last = Math.max(last, f.fireAt);
    }
    if (volley && shooters.length) this.timeline.push({
      at: t0 + base + 0.05,
      fn: () => this.ctx.effects.volleyGlare(_v.set(me.x + fx * 0.75, me.y + 0.34, me.z + fz * 0.75), shooters.length),
    });
    const officer = this.figures.find(f => f.role === 'officer' && !f.dying);
    if (officer) officer.poseUntil = t0 + base + 0.1;
    this.ctx.audio.volley(me, shooters.length, volley ? 0.14 : 0.9, delay + base);
    const kicks = Math.min(14, shooters.length);
    for (let i = 0; i < kicks; i++) {
      this.timeline.push({
        at: t0 + base + 0.05 + (volley ? rand(0, 0.15) : rand(0, 1.0)),
        fn: () => {
          const x = target.x + rand(-0.8, 0.8), z = target.z + rand(-0.8, 0.8);
          this.ctx.effects.dustKick(_v.set(x, this.ctx.model.ground(x, z), z));
        },
      });
    }
    return volley ? t0 + base + 0.08 : t0 + base + 0.3;
  }

  /** A tin of musket balls bursts at the muzzle and sweeps the target's whole front, kicking up the ground around it. */
  private canister(from: THREE.Vector3, target: THREE.Vector3, flight: number) {
    this.ctx.effects.canister(from, target);
    for (let i = 0; i < 16; i++) {
      const x = target.x + rand(-1.05, 1.05), z = target.z + rand(-1.05, 1.05);
      this.timeline.push({ at: this.now + flight * rand(0.75, 1.2), fn: () => this.ctx.effects.dustKick(_v.set(x, this.ctx.model.ground(x, z), z)) });
    }
  }

  // -- horse artillery -----------------------------------------------------------

  private one(role: Role) {
    return this.figures.find(f => f.role === role && !f.dying);
  }

  /** When its gun will stand ready, once the rest of the ride is done. */
  private unlimberedBy(now: number) {
    const { gunners } = this.look;
    if (!gunners) return now;
    if (!this.path.length) return (this.mode === 'limbered' ? now : this.haltedAt) + UNLIMBER[gunners];
    const { x, y } = this.path[this.path.length - 1];
    return now + (this.etaTo([], Math.floor(x / TILE), Math.floor(y / TILE)) ?? 0) + UNLIMBER[gunners];
  }

  /** A new battery drives up from `from` with everybody in his place. */
  private driveUp(from: { x: number; z: number }) {
    const to = this.anchor.clone();
    if (to.distanceTo(_v2d.set(from.x, from.z)) < 0.3) return;
    this.path.push(to);
    this.anchor.set(from.x, from.z);
    this.prevAnchor.copy(this.anchor);
    this.heading = Math.atan2(to.x - from.x, to.y - from.z);
    this.mode = 'limbered';
    this.hooked = true;
    for (const f of this.figures) {
      const t = this.slotWorld(f);
      f.x = t.x;
      f.z = t.z;
      f.heading = this.heading + this.slotOf(f).h;
      f.kit = 0;
      if (f.role === 'gun') this.tow(f, 1);
      if (f.role === 'rank') { f.up = 1; this.board(f, 0); }
    }
  }

  private ground = (x: number, z: number) => this.ctx.model.ground(x, z);

  /** Runs the gun up to its limber and hangs the trail on the pin; from then on it rolls wherever the limber leads. Returns how far it rolled. */
  private tow(g: Figure, dt: number) {
    const team = this.one('team');
    if (!team) return 0;
    const { lift, reach } = hitch(this.pieceKind('gun')), pin = pinOf(team, this.ground, _v);
    let dx = pin.x - g.x, dz = pin.z - g.z;
    const d = Math.hypot(dx, dz) || 1e-4;
    dx /= d; dz /= d;
    const gap = d - reach, most = Math.max(2.2, team.speed + 1.4) * dt, pull = this.hooked ? gap : clamp(gap, -most, most);
    const roll = (dx * Math.sin(g.heading) + dz * Math.cos(g.heading)) * pull;
    g.x += dx * pull;
    g.z += dz * pull;
    const want = Math.atan2(dx, dz) + Math.PI, turn = angleDelta(g.heading, want);
    const up = lift + Math.asin(clamp((pin.y - this.ground(g.x, g.z) - WHEEL_R) / reach, -0.6, 0.6));
    if (this.hooked) {
      g.heading = want;
      g.trail = up;
    } else {
      g.heading += clamp(turn, -6.5 * dt, 6.5 * dt);
      if (Math.abs(gap) < 0.04 && Math.abs(turn) < 0.12) g.trail += clamp(up - g.trail, -3.5 * dt, 3.5 * dt);
      this.hooked = Math.abs(gap) < 0.04 && Math.abs(turn) < 0.12 && Math.abs(up - g.trail) < 0.02;
    }
    return roll;
  }

  /** Where a gunner sits: astride the padded trail of his gun, or in his own horse's saddle. Null when it is lost. */
  private seatOf(f: Figure, out: THREE.Vector3): number | null {
    if (this.look.gunners === 'seated') {
      const g = this.one('gun');
      if (!g) return null;
      out.set(...SEATS[f.seat]).applyMatrix4(this.pieceMatrix(g, _m, this.now));
      out.y += 0.02 - MAN.hip;
      return g.heading + Math.PI;
    }
    const horse = this.figures.find(g => g.role === 'mount' && !g.dying && g.seat === f.seat);
    if (!horse) return null;
    out.set(horse.x, this.ground(horse.x, horse.z) + 0.203, horse.z);
    return horse.heading;
  }

  /** Where he stands to get up: beside his seat, on the side he comes from, or at his horse's left. */
  private boardingPlace(f: Figure): { x: number; z: number } | null {
    const h = this.seatOf(f, _v);
    if (h === null) return null;
    const c = Math.cos(h), s = Math.sin(h);
    if (f.up <= 0 && this.look.gunners === 'seated') f.side = (f.x - _v.x) * c - (f.z - _v.z) * s >= 0 ? 1 : -1;
    const out = f.side * (this.look.gunners === 'seated' ? 0.15 : 0.14);
    return { x: _v.x + c * out, z: _v.z - s * out };
  }

  /** Mounted gunners ride on either side of the team, the rear pair hanging back while the gun still swings in behind it. */
  private escort(f: Figure) {
    const team = this.one('team'), gun = this.one('gun');
    if (!team) return this.slotWorld(f);
    const at = mountSlot('limbered', f.seat), z = at.z - (f.seat % 2 || !gun ? 0 : 0.45 * (1 + Math.cos(gun.heading - team.heading)));
    const c = Math.cos(team.heading), s = Math.sin(team.heading);
    return { x: team.x + at.x * c + z * s, z: team.z - at.x * s + z * c };
  }

  /** Brings a gunner up to his seat or down from it. True while he is off his feet, and so goes where it goes. */
  private board(f: Figure, dt: number): boolean {
    const place = this.boardingPlace(f), h = place && this.seatOf(f, _v);
    if (!place || h === null) { f.up = f.raise = 0; return false; }
    const horse = this.look.gunners === 'mounted' ? this.figures.find(g => g.role === 'mount' && !g.dying && g.seat === f.seat)! : null;
    let up = this.mode === 'limbered';
    if (!up && horse && f.up >= 1) {
      // He rides back to where the horses are held before he gets down.
      const t = this.slotWorld(horse);
      up = Math.hypot(t.x - horse.x, t.z - horse.z) > 0.1;
    }
    // On foot, he gets up once he is beside it, and the gun only when it hangs from its limber.
    if (f.up <= 0 && !(up && (horse || this.hooked) && Math.hypot(place.x - f.x, place.z - f.z) < 0.11)) return false;
    if (!up && f.up >= 1 && !horse) {
      // Off the gun on the side where he serves it.
      const t = this.slotWorld(f);
      f.side = (t.x - _v.x) * Math.cos(h) - (t.z - _v.z) * Math.sin(h) >= 0 ? 1 : -1;
    }
    f.up = clamp(f.up + (up ? dt : -dt) * 3.4, 0, 1);
    if (horse) horse.ridden = f.up >= 1;
    const k = ease(f.up), out = f.side * (horse ? 0.14 : 0.15) * (1 - k);
    f.x = _v.x + Math.cos(h) * out;
    f.z = _v.z - Math.sin(h) * out;
    const gy = this.ground(f.x, f.z);
    f.raise = Math.max(0, (_v.y - gy) * k + Math.sin(f.up * Math.PI) * 0.05);
    f.heading = h;
    f.speed = 0;
    f.stowed = true;
    return f.up > 0;
  }

  /** Which of a regiment's pieces a gunner serves, where it has two. */
  private pieceOf(f: Figure) {
    return this.look.pieces?.[1] ? Math.floor(f.slot / 4) % 2 : 0;
  }

  private pieceKind(role: Role): GunPiece {
    return this.look.pieces![role === 'gun2' ? 1 : 0];
  }

  /** Where a gun stands, at its own size. */
  private pieceMatrix(f: Figure, out: THREE.Matrix4, now: number) {
    const s = GUNS[this.pieceKind(f.role)].scale;
    this.figureMatrix(f, out, now);
    return s === 1 ? out : out.multiply(_m3.makeScale(s, s, s));
  }

  /**
   * A salvo from the rack: five rockets laid on the same line, each straying from it in its own
   * way, so that they fan out and come down apart. The more harm the salvo did, the more of them
   * land among the enemy; the rest fall wide, short or long, and some never burst.
   */
  private fireRockets(target: THREE.Vector3, t0: number, opts: { damage?: number; onBurst?: (p: THREE.Vector3) => void }): number {
    const { effects, audio, model } = this.ctx;
    const dist = Math.hypot(target.x - this.anchor.x, target.z - this.anchor.y);
    this.aimHeading = Math.atan2(target.x - this.anchor.x, target.z - this.anchor.y);
    const n = RACK.x.length, fireAt = t0 + 0.7;
    // The match goes from trough to trough in no fixed order, and some cases take fire faster than others.
    const turn = RACK.x.map(() => Math.random()), fires = turn.map(a => fireAt + turn.filter(b => b < a).length * SALVO + rand(0, 0.09));
    const last = Math.max(...fires);
    this.aimUntil = last + 2.6;
    this.salvo = { fires, until: last + 3.4 };
    this.busyAt = last + 4;
    for (const f of this.figures) if (f.role === 'rank') { f.fireAt = fireAt; f.loadTo = last + 3.6; }
    const damage = opts.damage ?? 60;
    const hits = damage <= 0 ? 0 : clamp(Math.round(damage / 38), 1, n);
    // Where each comes down, across the line of fire (to the gunner's left) and along it.
    const falls = RACK.x.map((_, i) => {
      const hit = i < hits, wide = hit ? rand(-0.6, 0.6) : (Math.random() < 0.5 ? -1 : 1) * rand(0.95, 2.4) * clamp(dist / 8, 0.7, 1.15);
      return Math.random() < 0.65 || hit
        ? { hit, across: wide, along: hit ? rand(-0.3, 0.3) : rand(-1.3, 1.5) }
        : { hit, across: rand(-0.7, 0.7), along: Math.random() < 0.5 ? -Math.min(dist * 0.45, rand(1.1, 2.2)) : rand(1.1, 2.4) };
    }).sort((a, b) => a.across - b.across); // the troughs run from right to left too, so no two paths cross
    const sin = Math.sin(this.aimHeading), cos = Math.cos(this.aimHeading);
    const shots = falls.map(({ hit, across, along }) => {
      model.confine(target.x + sin * along + cos * across, target.z + cos * along - sin * across, _p);
      return { hit, to: new THREE.Vector3(_p.x, model.ground(_p.x, _p.z), _p.z), dud: !hit && Math.random() < 0.5, dur: Effects.rocketTime(dist + along) * rand(0.95, 1.06) };
    });
    RACK.x.forEach((_, i) => this.timeline.push({
      at: fires[i],
      fn: () => {
        const g = this.figures.find(f => f.gun && !f.dying);
        if (!g) return;
        const at = this.rocketMatrix(g, i, new THREE.Matrix4());
        const from = new THREE.Vector3(0, 0, ROCKET_TAIL).applyMatrix4(at);
        const { hit, to, dud, dur } = shots[i];
        effects.rocket(from, _dir.set(Math.sin(g.heading) * Math.cos(RACK.tilt), Math.sin(RACK.tilt), Math.cos(g.heading) * Math.cos(RACK.tilt)), to, dur, dud, p => {
          if (dud) return;
          audio.grenade(p);
          this.ctx.shake(p, 0.05);
          if (hit) opts.onBurst?.(p);
        });
        audio.rocket(from, dur);
        g.recoil = Math.max(g.recoil, 0.12);
        for (const f of this.figures) if (f.role === 'rank') f.firedAt = this.now;
      },
    }));
    // The enemy's losses fall with the first rocket to land among them.
    return Math.min(...shots.map((s, i) => (s.hit || !hits ? fires[i] + s.dur : Infinity)));
  }

  /** Where the rocket in trough `i` of the rack lies. */
  private rocketMatrix(g: Figure, i: number, out: THREE.Matrix4) {
    this.figureMatrix(g, out, this.now);
    return out.multiply(_m2.makeRotationX(-RACK.tilt).setPosition(RACK.x[i], RACK.y, RACK.z));
  }

  /**
   * The front rank lights its grenades and throws them in among the enemy. Returns when the
   * first of them bursts.
   */
  private throwGrenades(target: THREE.Vector3, t0: number, onBurst?: (p: THREE.Vector3) => void) {
    this.onBurst = onBurst;
    const ranks = this.rankFigures(), flight = 0.72;
    const lead = ranks.filter(f => isFront(this.mode, f.slot, ranks.length));
    const front = (lead.length ? lead : ranks).slice(0, 9);
    let first = Infinity;
    front.forEach((f, i) => {
      // They fall across the enemy's front in the order the men stand, not in one heap.
      const u = front.length > 1 ? i / (front.length - 1) - 0.5 : 0;
      const side = Math.atan2(target.x - this.anchor.x, target.z - this.anchor.y) + Math.PI / 2;
      const x = target.x + Math.sin(side) * u * 1.25 + rand(-0.14, 0.14), z = target.z + Math.cos(side) * u * 1.25 + rand(-0.26, 0.26);
      f.throwAt = t0 + 0.78 + rand(0, 0.42);
      f.throwTo = new THREE.Vector3(x, this.ctx.model.ground(x, z) + 0.01, z);
      first = Math.min(first, f.throwAt + flight);
    });
    return front.length ? first : 0;
  }

  /** A grenade bursts among these men: those who were going to fall and stand near it are blown down now. */
  feelBurst(at: THREE.Vector3) {
    const near = this.figures
      .filter(f => f.doomed && !f.dying && !f.gun)
      .map(f => ({ f, d: Math.hypot(f.x - at.x, f.z - at.z) }))
      .filter(o => o.d < 0.5)
      .sort((a, b) => a.d - b.d);
    for (const { f, d } of near.slice(0, 3)) {
      this.kill(f);
      if (f.rider) continue;
      const a = d > 0.02 ? Math.atan2(f.x - at.x, f.z - at.z) : Math.random() * 6.28, far = rand(0.2, 0.42) * (1 - d);
      // Never into a wall or off the field.
      const to = { x: f.x + Math.sin(a) * far, z: f.z + Math.cos(a) * far };
      this.ctx.obstacles.resolve(to, 0.05);
      f.blast = { x: to.x - f.x, z: to.z - f.z, h: rand(0.12, 0.26) * (1 - d) };
      f.fall = Math.cos(a - f.heading) > 0 ? 1 : -1;
      f.twist *= 1.8;
    }
  }

  /** Levels bayonets to receive a charge that strikes at `contact`. */
  brace(now: number, contact: number) {
    if (!this.formed && !this.skirmisher) return;
    this.bayonets = { from: Math.max(now, contact - 1.2), to: contact + 0.9 };
    this.busyAt = contact + 2;
    this.timeline.push({ at: contact, fn: () => this.thrusts() });
    if (this.formed) {
      const officer = this.figures.find(f => f.role === 'officer' && !f.dying);
      if (officer) officer.poseUntil = contact + 0.8;
    }
  }

  private chargeOffset(now: number) {
    const c = this.charge;
    if (!c) return { x: 0, z: 0 };
    let k = 0;
    if (now < c.start) k = 0;
    else if (now < c.contact) k = Math.pow((now - c.start) / (c.contact - c.start), 1.6);
    else if (now < c.contact + c.hold) k = 1 + Math.sin((now - c.contact) * 18) * 0.03;
    else if (now < c.contact + c.hold + c.back) k = 1 - ease((now - c.contact - c.hold) / c.back);
    else k = 0;
    return { x: c.dx * k, z: c.dz * k };
  }

  /** Bayonet work: each man lunges, and now and then steel rings on steel. */
  private thrusts() {
    for (const f of this.figures) {
      if (f.role !== 'rank' || f.dying || f.rider) continue;
      const first = this.now + Math.random() * 0.45;
      f.cuts = [{ at: first, left: false, struck: false }, { at: first + 0.5, left: false, struck: false }];
    }
  }

  private ramming(f: Figure) {
    return this.now > f.firedAt + 1.1 && this.now < f.loadTo - 0.7;
  }

  // -- per-frame ---------------------------------------------------------------

  update(dt: number, now: number) {
    this.now = now;
    const ctx = this.ctx;

    // Timed events (deaths, impacts, dust kicks...)
    if (this.timeline.length) {
      const due = this.timeline.filter(t => t.at <= now);
      if (due.length) {
        this.timeline = this.timeline.filter(t => t.at > now);
        for (const t of due) t.fn();
      }
    }

    // March along the path.
    this.prevAnchor.copy(this.anchor);
    let travelHeading: number | null = null;
    if (this.path.length && !this.destroyed) {
      const tgt = this.path[0];
      const dx = tgt.x - this.anchor.x, dz = tgt.y - this.anchor.y;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.02) {
        this.path.shift();
      } else {
        travelHeading = Math.atan2(dx, dz);
        const terrain = this.terrainFactor();
        const turnLag = now < this.rollAt ? 0 : Math.abs(angleDelta(this.heading, travelHeading)) > 1.2 ? 0.35 : 1;
        const step = Math.min(dist, this.look.speed * terrain * turnLag * dt);
        this.anchor.x += (dx / dist) * step;
        this.anchor.y += (dz / dist) * step;
      }
    }
    this.vel.set((this.anchor.x - this.prevAnchor.x) / Math.max(dt, 1e-4), (this.anchor.y - this.prevAnchor.y) / Math.max(dt, 1e-4));

    // Formation & heading
    const moving = this.path.length > 0;
    const wantMode: FormationMode = this.formed && moving ? 'column' : this.data.isBoxFormation ? 'square' : this.look.gunners && (moving || this.destroyed && this.mode === 'limbered') ? 'limbered' : this.look.mode;
    if (wantMode !== this.mode) {
      if (this.mode === 'limbered') this.haltedAt = now;
      this.hooked = false;
      this.mode = wantMode;
    }
    this.refreshSlots();
    this.rankTotal = this.rankFigures().length;

    let wantHeading = facingToHeading(this.data.facing);
    if (travelHeading !== null) wantHeading = travelHeading;
    else if (this.aimHeading !== null && now < this.aimUntil) wantHeading = this.aimHeading;
    else this.aimHeading = null;
    const turnRate = this.mounted ? 3.5 : 2.4;
    const dh = angleDelta(this.heading, wantHeading);
    this.heading += clamp(dh, -turnRate * dt, turnRate * dt);
    if (this.charge && now > this.charge.contact + this.charge.hold + this.charge.back) this.charge = null;

    // Figures
    const bias = ctx.lodBias, eye = ctx.eye;
    this.lod = lodFor(Math.hypot(this.anchor.x - eye.x, ctx.model.ground(this.anchor.x, this.anchor.y) - eye.y, this.anchor.y - eye.z), bias, this.lod);
    if (moving) this.busyAt = now;
    this.slope(this.anchor.x, this.anchor.y, 0.3, this.tilt);
    const fast = this.charge !== null;
    const limit = (this.look.speed * 1.35 + 0.35) * (fast ? 1.7 : 1);
    const alive: Figure[] = [];
    for (const f of this.figures) {
      if (f.dying) {
        if (f.deathStart < -90) continue;
        if (f.trail) f.trail = Math.max(0, f.trail - dt * 0.8);
        if (now - f.deathStart > 1.05) {
          this.toCorpse(f);
          continue;
        }
        this.emit(f, now, dt);
        alive.push(f);
        continue;
      }
      const drawn = !!this.look.gunners;
      if (drawn && f.role === 'rank') {
        if (this.board(f, dt)) {
          this.emit(f, now, dt);
          alive.push(f);
          continue;
        }
      }
      const t = this.slotWorld(f);
      if (drawn && this.mode === 'limbered') {
        // Everyone runs to his seat or his horse; the team turns where it stands while the gun is brought to it, and nobody's horse leaves without him.
        const waits = f.role !== 'rank' && (now < this.rollAt || f.role === 'mount' && !f.ridden && this.figures.some(g => g.role === 'rank' && !g.dying && g.seat === f.seat));
        if (waits) { t.x = f.x; t.z = f.z; }
        else if (f.role === 'rank') Object.assign(t, this.boardingPlace(f));
        else if (f.role === 'mount') Object.assign(t, this.escort(f));
      }
      // In the thick of it horses jostle and turn rather than stand in ranks.
      if (this.charge && f.rider && now > this.charge.contact && now < this.charge.contact + this.charge.hold) {
        t.x += Math.sin(now * 2.6 + f.seed * 40) * 0.07;
        t.z += Math.cos(now * 2.2 + f.seed * 60) * 0.07;
      }
      ctx.obstacles.resolve(t, f.rider ? 0.1 : 0.05);
      ctx.model.confine(t.x, t.z, _p);
      const dx = _p.x - f.x, dz = _p.z - f.z;
      const dist = Math.hypot(dx, dz);
      let step = 0;
      if (f.gun && this.mode === 'limbered') {
        const x = f.x, z = f.z;
        f.wheel += this.tow(f, dt) / WHEEL_R;
        step = Math.hypot(f.x - x, f.z - z);
      } else if (dist > 0.004) {
        step = Math.min(dist, ((drawn ? this.batteryPace(f, moving) : limit) + dist * 0.8) * dt);
        f.x += (dx / dist) * step;
        f.z += (dz / dist) * step;
      }
      const spd = step / Math.max(dt, 1e-4);
      f.speed += (spd - f.speed) * Math.min(1, dt * 8);
      // Longer strides the faster they go.
      f.phase += step * (f.rider ? 15 - 8.5 * clamp((f.speed - 1.2) / 1.6, 0, 1) : f.gun ? 0 : 15.5 / (1 + clamp((f.speed - 2) / 2, 0, 1) * 0.6));
      if (f.gun && this.mode !== 'limbered') f.wheel += step / WHEEL_R;
      if (f.role === 'team') f.wheel += step / (WHEEL_R * LIMBER.wheel);

      const slotH = this.heading + this.slotOf(f).h;
      let wantH = dist > 0.12 ? Math.atan2(dx, dz) : slotH;
      if (moving && dist < 0.4) wantH = this.heading;
      if (drawn && f.gun) {
        // Its trail comes down and the muzzle is swung round to the front.
        wantH = this.mode === 'limbered' ? f.heading : slotH;
        if (this.mode !== 'limbered') f.trail = Math.max(0, f.trail - dt * 2.6);
      } else if (f.role === 'mount' && now < this.rollAt) wantH = f.heading;
      if (f.stowed && this.mode !== 'limbered' && dist < 0.12) f.stowed = false;
      if (drawn && f.role === 'rank' && this.mode === 'limbered') f.stowed = true;
      // Infantry fall back from a charge facing the enemy, not turning their backs.
      if (this.charge && !f.rider && now >= this.charge.contact) wantH = slotH;
      if (f.aimFrom >= 0 && now >= f.aimFrom && now <= f.aimTo && this.aimHeading !== null) wantH = this.aimHeading + this.slotOf(f).h * 0.3;
      if (!moving && dist <= 0.12 && f.role !== 'team') wantH += Math.sin(now * 0.4 + f.rnd * 20) * 0.06;
      const fh = angleDelta(f.heading, wantH), turn = (f.role === 'team' ? 3.4 : 5) * dt;
      f.heading += clamp(fh, -turn, turn);

      if (f.recoil > 0) f.recoil = Math.max(0, f.recoil - dt * 0.9);

      // Splashing through fords and dust under hooves.
      if (step > 0.002) {
        const gy = ctx.model.ground(f.x, f.z);
        if (gy < WATER_LEVEL - 0.04 && Math.random() < 0.08) ctx.effects.splash(_v.set(f.x, WATER_LEVEL, f.z), 3);
        else if (f.rider && f.speed > 1.5) ctx.effects.hoofDust(_v.set(f.x, gy, f.z), 1);
      }
      if (f.gun) f.kit = clamp(f.kit + (f.speed < 0.06 && !moving ? dt * 1.4 : -dt * 4), 0, 1);
      this.emit(f, now, dt);
      alive.push(f);
    }
    this.figures.length = 0;
    this.figures.push(...alive);

    this.updateFlag(now);
    this.updateWorks(dt);
    const gy = ctx.model.ground(this.anchor.x, this.anchor.y);
    const lift = this.mounted || this.look.gunners ? 1.12 : isArtillery(this.data) ? 0.78 : 1.02;
    this.label.position.set(this.anchor.x, gy + lift, this.anchor.y);
    this.label.visible = !this.destroyed || now < this.destroyedAt + 1.2;
  }

  /** How fast each part of a battery of horse artillery gets to its place. */
  private batteryPace(f: Figure, moving: boolean) {
    const { speed } = this.look;
    if (f.role === 'team') return moving ? speed * 1.2 + 0.15 : 1.7;
    if (f.gun) return 1.2;
    if (f.role === 'mount') return moving ? speed * 1.35 + 0.35 : 2.4;
    return moving && this.now >= this.rollAt ? speed * 1.35 + 0.35 : 1.8;
  }

  private terrainFactor() {
    return this.terrainFactorAt(Math.floor(this.anchor.x / TILE), Math.floor(this.anchor.y / TILE));
  }

  /** How fast this regiment marches over a tile, relative to open ground. */
  private terrainFactorAt(tx: number, ty: number) {
    const t = this.ctx.model.terrainAt(tx, ty);
    if (this.ctx.model.bridgeAt(tx, ty)) return 1;
    if (t && UNITS[this.type].ground?.[t]?.mp === 1) return 0.95;
    switch (t) {
      case 'river': return 0.55;
      case 'forest': return 0.75;
      case 'mountain': return 0.7;
      case 'road': return 1.15;
      default: return 1;
    }
  }

  // -- rendering -----------------------------------------------------------------

  private tilt = { x: 0, z: 0 };
  private slope(x: number, z: number, e: number, out: { x: number; z: number }) {
    const g = this.ctx.model;
    out.x = (g.ground(x + e, z) - g.ground(x - e, z)) / (2 * e);
    out.z = (g.ground(x, z + e) - g.ground(x, z - e)) / (2 * e);
    return out;
  }

  /** Root transform of a figure (feet / hooves / wheels on the ground). */
  private figureMatrix(f: Figure, out: THREE.Matrix4, now: number) {
    let x = f.x, z = f.z, y = this.ctx.model.ground(f.x, f.z);
    if (f.gun && f.recoil > 0) {
      // Flung back by the shot, then run up again by hand.
      const k = f.recoil > 0.88 ? (1 - f.recoil) / 0.12 : ease(f.recoil / 0.88);
      x -= Math.sin(f.heading) * 0.24 * k;
      z -= Math.cos(f.heading) * 0.24 * k;
      y += f.recoil > 0.88 ? Math.sin(k * Math.PI) * 0.012 : 0;
    }
    if (f.gun && f.trail && !f.dying) {
      // Lifted by the trail, it turns about its axle.
      const c = Math.cos(f.trail), s = Math.sin(f.trail);
      return out.makeRotationY(f.heading).multiply(_m2.makeRotationX(f.trail)).setPosition(x + Math.sin(f.heading) * WHEEL_R * -s, y + WHEEL_R * (1 - c), z + Math.cos(f.heading) * WHEEL_R * -s);
    }
    if (!f.dying) {
      y += f.raise;
      out.makeRotationY(f.heading);
      if (f.rider) {
        const pace = clamp(f.speed / 3.6, 0, 1), g = clamp((pace - 0.3) / 0.4, 0, 1);
        const rear = f.cuts.length && now < f.poseUntil ? Math.max(0, Math.sin(now * 2.4 + f.seed * 30)) * 0.16 : 0;
        y += Math.max(0, Math.sin(f.phase + 0.5)) * 0.04 * g;
        out.multiply(_m2.makeRotationX(Math.sin(f.phase - 0.4) * 0.075 * g - rear));
      }
      return out.setPosition(x, y, z);
    }
    const t = clamp((now - f.deathStart) / 0.95, 0, 1);
    const k = Math.pow(smoothstep(0.08, 1, t), f.blast ? 0.9 : 1.5);
    if (f.blast) {
      const u = clamp((now - f.deathStart) / 0.55, 0, 1), go = 1 - (1 - u) * (1 - u);
      x += f.blast.x * go;
      z += f.blast.z * go;
      y = this.ctx.model.ground(x, z) + Math.sin(u * Math.PI) * f.blast.h + (f.blast.from ?? 0) * (1 - u * u);
    }
    out.makeRotationY(f.heading + (f.rider ? 0 : f.twist * k));
    if (f.rider) {
      // The horse goes down on its side.
      out.multiply(_m2.makeRotationZ(k * (Math.PI / 2 - 0.16) * f.fall));
      y += k * 0.062;
    } else if (f.gun) {
      out.multiply(_m2.makeRotationZ(k * 0.3 * f.fall)).multiply(_m2.makeRotationX(f.trail));
      y -= 0.045 * k;
    } else {
      // Knees give way first, then he pitches over.
      out.multiply(_m2.makeRotationX(k * (Math.PI / 2 - 0.05) * f.fall));
      y += k * (f.fall < 0 && footUniform(this.nation, f.foot!).pack ? 0.066 : 0.044) - smoothstep(0, 0.35, t) * (1 - k) * 0.045;
    }
    return out.setPosition(x, y, z);
  }

  /** What the drill book has this man doing at this moment, and how smartly he moves to it. */
  private drill(f: Figure, now: number): [Pose, number] {
    if (f.dying) return [f.rider ? MOUNTED.limp : FOOT.limp, 7];
    const marching = f.speed > 0.25 || this.path.length > 0;
    if (f.role === 'team') return [MOUNTED.drive, 6];
    if (f.role === 'mount') return [MOUNTED.ride, 6];
    if (f.stowed) return f.up > 0.3 ? [STAFF.ride, 11] : [STAFF.free, 8];
    if (f.rider) {
      if (f.role === 'guidon') return [MOUNTED.guidon, 8];
      const arm = RIDER_ARMS[f.rider];
      if (arm === 'sabre' || arm === 'broadsword') {
        const c = f.cuts[0];
        if (c && now >= c.at) {
          const t = now - c.at;
          if (t > CUT.end) f.cuts.shift();
          else if (t < CUT.swing) return [c.left ? MOUNTED.raiseLeft : MOUNTED.raise, 24];
          else if (t < CUT.bite) return [c.left ? MOUNTED.cutLeft : MOUNTED.cut, 34];
          else return [c.left ? MOUNTED.charge : MOUNTED.through, 22];
        }
        if (f.cuts.length) return [MOUNTED.raise, 9];
        return now < f.poseUntil ? [MOUNTED.charge, 7] : [MOUNTED.carry, 5];
      }
      if (arm === 'lance') {
        const c = f.cuts[0];
        if (c && now >= c.at) {
          const t = now - c.at;
          if (t > CUT.end) f.cuts.shift();
          else return t < CUT.swing ? [MOUNTED.lanceBack, 16] : t < CUT.bite + 0.05 ? [MOUNTED.lanceHome, 34] : [MOUNTED.couch, 14];
        }
        return now < f.poseUntil ? [MOUNTED.couch, 6] : [MOUNTED.lance, 5];
      }
      if (f.aimFrom >= 0 && now >= f.aimFrom && now <= f.aimTo) return now < f.firedAt + 0.12 ? [MOUNTED.recoil, 40] : [MOUNTED.present, 13];
      return [MOUNTED.carbine, 5];
    }
    switch (footPart(f.foot!)) {
      case 'officer':
        // Sword up for "present", down with "fire".
        if (now < f.poseUntil) return f.poseUntil - now < 0.16 && this.bayonets.to < now ? [STAFF.swordPoint, 26] : [this.bayonets.to > now ? STAFF.swordPoint : STAFF.swordUp, 12];
        return now < f.poseUntil + 0.6 ? [STAFF.swordPoint, 20] : [STAFF.sword, 5];
      case 'drummer': return [STAFF.drum, 10];
      case 'bearer': return [STAFF.colour, 8];
      case 'gunner': return this.gunDrill(f, now, marching);
      default: return this.infantryDrill(f, now, marching);
    }
  }

  private infantryDrill(f: Figure, now: number, marching: boolean): [Pose, number] {
    if (f.throwAt >= 0) {
      const t = now - f.throwAt;
      if (t < -0.4) return [FOOT.light, 14];
      return t < -0.05 ? [FOOT.windup, 13] : [FOOT.hurl, 30];
    }
    const ranks = this.rankTotal;
    const front = isFront(this.mode, f.slot, ranks), pole = isPole(f.arm);
    if (now >= this.bayonets.from && now <= this.bayonets.to) {
      const c = f.cuts[0];
      if (isClubbed(f.arm) && c) {
        // Without a bayonet they club their muskets and lay about them with the butt.
        const { up, down } = f.arm === 'blunderbuss' ? SHORT_CLUB : { up: FOOT.clubUp, down: FOOT.clubDown };
        if (now > c.at + 0.4) f.cuts.shift();
        return now >= c.at && now < c.at + 0.24 ? [down, 26] : [up, 15];
      }
      if (c && now >= c.at) {
        if (now > c.at + 0.4) f.cuts.shift();
        else if (now < c.at + 0.2) return [pole ? FOOT.pikeThrust : FOOT.thrust, 24];
      }
      return [pole ? FOOT.pikeLevel : FOOT.level, 9];
    }
    // A man with a pike or a scythe has nothing to fire: he waits, or marches, with it upright.
    if (pole) return [marching ? FOOT.pikeShoulder : FOOT.pikeOrder, 5];
    if (f.aimFrom >= 0 && now >= f.aimFrom && now <= f.aimTo) {
      // The front rank drops to one knee so all three can fire.
      const low = !marching && front && (this.mode === 'square' || (this.mode === 'line' && ranks >= 9)) || (this.skirmisher && f.rnd < 0.42);
      if (now < f.firedAt + 0.13) return [low ? KNEEL.recoil : FOOT.recoil, 42];
      if (now < f.aimFrom + 0.15 && f.fireAt >= 0) return [low ? KNEEL.ready : FOOT.ready, 16];
      return [low ? KNEEL.present : FOOT.present, 15];
    }
    if (this.mode === 'square' && !marching) return front ? [FOOT.brace, 6] : [FOOT.guard, 6];
    if (now < f.loadTo && !marching) {
      // Prime from the cartridge, charge the barrel, ram it home, shoulder.
      const t = 1 - (f.loadTo - now) / Math.max(0.5, f.loadTo - f.aimTo);
      if (t < 0.2) return [FOOT.prime, 8];
      if (t < 0.4) return [FOOT.charge, 7];
      if (t < 0.82) return [Math.sin(now * 8.5 + f.seed * 6) > 0 ? FOOT.ram : FOOT.charge, 13];
      return [FOOT.ready, 7];
    }
    if (marching) return this.skirmisher ? [FOOT.guard, 6] : [FOOT.shoulder, 6];
    // Left standing a while, the ranks order arms.
    return now - this.busyAt > 6 + f.rnd * 1.2 || this.skirmisher && f.rnd > 0.35 ? [FOOT.order, 5] : [FOOT.shoulder, 6];
  }

  /** Four gunners serving their piece. */
  private gunDrill(f: Figure, now: number, marching: boolean): [Pose, number] {
    const w = this.gunnerWeapon(f);
    const firing = f.fireAt >= 0 && now > f.fireAt - 0.35, since = now - f.firedAt;
    if (w === 'linstock') return firing || since < 0.12 ? [STAFF.linstockFire, 11] : [STAFF.linstock, 6];
    if (firing || since < 0.5) return [STAFF.ears, 12];
    // Fresh rockets are brought up and laid in the troughs one by one.
    if (w === 'rocket') return since > 1 && now < this.salvo.until && Math.sin(now * 2.6 + f.slot * 2.1) > -0.2 ? [STAFF.rocketLay, 7] : [STAFF.rocket, 6];
    if (w === 'rammer') return this.ramming(f) && f.speed < 0.6 ? [Math.sin(now * 3.4) > 0 ? STAFF.rammerIn : STAFF.rammerBack, 8] : [STAFF.rammer, 6];
    if (w === 'handspike') return since > 0.5 && since < 1.9 ? [STAFF.heave, 7] : [STAFF.spike, 6];
    return marching ? [STAFF.shot, 6] : [STAFF.shot, 6];
  }

  private gunnerWeapon(f: Figure): FootWeapon {
    if (!this.look.pieces) return f.slot % 4 === 2 ? 'linstock' : 'rocket';
    return (['rammer', 'shot', 'linstock', 'handspike'] as const)[f.slot % 4];
  }

  private weaponOf(f: Figure): FootWeapon | null {
    return footPart(f.foot!) === 'gunner' ? this.gunnerWeapon(f) : f.arm;
  }

  private riderWeapon(f: Figure): RiderWeapon {
    return f.role !== 'guidon' ? RIDER_ARMS[f.rider!] : this.look.standard === 'horsetail' ? 'horsetail' : 'guidon';
  }

  private footKitFor(B: BatchSet, f: Figure, w: FootWeapon | null, lod: Lod) {
    if (B !== this.ctx.batches) return footKit(B, f.foot!, w, this.nation, lod);
    const key = `${f.foot}:${w}:${lod}`;
    let k = this.kits.get(key) as FootKit | undefined;
    if (!k) { k = footKit(B, f.foot!, w, this.nation, lod); this.kits.set(key, k); }
    return k;
  }

  private riderKitFor(B: BatchSet, f: Figure, w: RiderWeapon, lod: Lod) {
    if (B !== this.ctx.batches) return riderKit(B, f.rider!, w, f.horse, this.nation, lod);
    const key = `${f.rider}:${w}:${f.horse}:${lod}`;
    let k = this.kits.get(key) as RiderKit | undefined;
    if (!k) { k = riderKit(B, f.rider!, w, f.horse, this.nation, lod); this.kits.set(key, k); }
    return k;
  }

  private emitGun(f: Figure, root: THREE.Matrix4, B: BatchSet, lod: Lod, sink: Sink) {
    const n = this.nation, rockets = !this.look.pieces;
    if (rockets) {
      sink(B.get(`rocket-car:${n}:${lod}`, () => buildRocketCar(n, lod), 4), root);
      // Rockets leave the rack one by one, and the troughs are filled again from right to left.
      const { fires, until } = this.salvo, now = this.now;
      if (!f.dying) RACK.x.forEach((x, i) => {
        if (now >= (fires[i] ?? Infinity) && now < until - (RACK.x.length - 1 - i) * 0.35) return;
        sink(B.get(`w-rocket:${n}:${lod}`, () => buildRocket(lod), 48), _m3.multiplyMatrices(root, _m2.makeRotationX(-RACK.tilt).setPosition(x, RACK.y, RACK.z)));
      });
    } else {
      const piece = this.pieceKind(f.role), s = GUNS[piece].scale;
      if (s !== 1) root = root.clone().multiply(_m2.makeScale(s, s, s));
      sink(B.get(piece === 'field' ? `gun:${n}:${lod}` : `gun-${piece}:${n}:${lod}`, () => buildGun(n, lod, piece), 12), root);
    }
    for (const side of [1, -1]) {
      if (f.dying && side < 0) {
        // A wheel is off, flat on the ground beside it.
        _m2.makeRotationZ(Math.PI / 2).setPosition(-0.36, 0.02, 0.12);
      } else {
        _m2.makeRotationX(f.wheel);
        if (side < 0) _m2.multiply(_m3.makeRotationY(Math.PI));
        _m2.setPosition(side * WHEEL_X, WHEEL_R, 0);
      }
      sink(B.get(`wheel:${n}:${lod}`, () => buildWheel(n, lod), 24), _m3.multiplyMatrices(root, _m2));
    }
    if (f.kit > 0.02) {
      const s = ease(f.kit);
      _m2.makeRotationY(f.heading).setPosition(f.x, this.ctx.model.ground(f.x, f.z) - 0.004, f.z).multiply(_m3.makeScale(s, s, s));
      sink(rockets ? B.get(`rocket-kit:${n}:${lod}`, () => buildRocketKit(n, lod), 4) : B.get(`kit:${n}:${lod}`, () => buildBatteryKit(n, lod), 12), _m2);
    }
  }

  private seed_ = 0;
  private sink: Sink = (b, m) => b.push(m, this.seed_);

  private emit(f: Figure, now: number, dt: number) {
    const ctx = this.ctx, lod = this.lod as Lod;
    const root = this.figureMatrix(f, _m, now);
    this.seed_ = f.seed;
    const sl = lod < 2 ? this.slope(f.x, f.z, 0.09, { x: 0, z: 0 }) : this.tilt;
    const gy = ctx.model.ground(f.x, f.z);
    if (f.role === 'team') {
      ctx.contact.push(f.x, gy, f.z, f.heading, 0.4, 0.4, sl.x, sl.z);
      if (!f.dying) for (const side of [1, -1] as const) { const p = horseSpot(f, side); ctx.contact.push(p.x, this.ground(p.x, p.z), p.z, f.heading, 0.34, 0.78, sl.x, sl.z); }
      mixPose(f.pose, this.drill(f, now)[0], 1 - Math.exp(-6 * dt));
      this.emitTeam(f, ctx.batches, lod, this.sink, f.dying ? Math.pow(smoothstep(0.08, 1, clamp((now - f.deathStart) / 0.95, 0, 1)), 1.5) : 0);
      return;
    }
    if (f.gun) {
      ctx.contact.push(f.x, gy, f.z, f.heading, 0.5, 0.95, sl.x, sl.z);
      this.emitGun(f, root, ctx.batches, lod, this.sink);
      return;
    }

    const [want, rate] = this.drill(f, now);
    mixPose(f.pose, want, 1 - Math.exp(-rate * dt));
    const fell = f.dying ? clamp((now - f.deathStart) / 0.95, 0, 1) : 0;
    const p = f.pose;

    if (f.rider) {
      ctx.contact.push(f.x, gy, f.z, f.heading, 0.34, 0.78, sl.x, sl.z);
      const w = this.riderWeapon(f), led = f.role === 'mount';
      const space = pushRider(root, p, { phase: f.phase, pace: f.dying ? 0 : f.speed / 3.6, time: now, seed: f.seed, fold: smoothstep(0, 0.7, fell) }, this.riderKitFor(ctx.batches, f, w, lod), this.sink, { weapon: !f.dropped && !led, rider: !led || f.ridden });
      if (w === 'guidon' && this.flag && !f.dying) onWeapon(space, p, [0, 0, GUIDON_HANG], this.flag.position);
      if (f.fireAt >= 0 && now >= f.fireAt && !f.dying) this.discharge(f, space, 0.62, 0.92);
      const c = f.cuts[0];
      if (c && w === 'lance' && !c.struck && !f.dying && now - c.at > CUT.bite - 0.02) {
        c.struck = true;
        if (Math.random() < 0.5) ctx.effects.clash(onWeapon(space, p, [0, 0, LANCE_TIP], _v), _dir.set(Math.sin(f.heading), 0.2, Math.cos(f.heading)), 0.8);
      }
      const blade = c && !f.dying ? bladeOf(w, this.nation) : null;
      if (c && blade) {
        const t = now - c.at;
        if (t > CUT.swing - 0.03 && t < CUT.bite + 0.09) {
          const tip = onWeapon(space, p, [0, blade.rise(blade.tip), blade.tip], _v);
          ctx.effects.blade(`${this.id}:${f.seed}`, onWeapon(space, p, [0, blade.rise(0.15), 0.15], _v2), tip);
          if (!c.struck && t > CUT.bite - 0.02) {
            c.struck = true;
            if (Math.random() < 0.8) ctx.effects.clash(tip, _dir.set(Math.sin(f.heading), 0.2, Math.cos(f.heading)), 1);
          }
        }
      }
    } else {
      // In the saddle he is drawn with his horse.
      if (f.up >= 1 && this.look.gunners === 'mounted') return;
      if (f.raise < 0.1) ctx.contact.push(f.x, gy, f.z, f.heading, 0.2, 0.2 + p.kneel * 0.12, sl.x, sl.z);
      const w = this.weaponOf(f);
      const amp = f.dying ? 0 : clamp(f.speed / 0.45, 0, 1) + clamp((f.speed - 2.1) / 1.4, 0, 1);
      if (f.role === 'drummer' && !f.dying) {
        // Beating the step on the march, the long roll in action, taps at rest.
        const hot = now < this.busyAt, beat = now * (hot ? 26 : amp > 0.2 ? 13 : 5) + f.seed * 6, h = hot ? 0.016 : amp > 0.2 ? 0.026 : 0.009;
        p.l.at.y = STAFF.drum.l.at.y + Math.max(0, Math.sin(beat)) * h;
        p.r.at.y = STAFF.drum.r.at.y + Math.max(0, -Math.sin(beat)) * h;
      }
      // Free arms swing with the step.
      const lz = p.l.at.z, rz = p.r.at.z, sw = Math.sin(f.phase) * 0.052 * Math.min(1.4, amp);
      if (p.r.on < 0.5 && f.role !== 'drummer') p.r.at.z += sw;
      if (p.l.on < 0.5 && f.role !== 'drummer') p.l.at.z -= sw;
      const space = pushFoot(root, p, { phase: f.phase, amp, sprawl: smoothstep(0, 0.8, fell), seed: f.seed }, this.footKitFor(ctx.batches, f, w, lod), this.sink, !f.dropped && !f.stowed);
      p.l.at.z = lz; p.r.at.z = rz;
      if (f.role === 'bearer' && this.flag && !f.dying) onWeapon(space, p, [0, 0, COLOUR_HANG], this.flag.position);
      if (f.fireAt >= 0 && now >= f.fireAt && !f.dying) {
        if (footPart(f.foot!) === 'gunner') f.fireAt = -1;
        else this.discharge(f, space, muzzleReach(w, this.nation), w === 'blunderbuss' ? 1.35 : 1);
      }
      if (f.throwAt >= 0 && !f.dying) {
        if (f.throwTo) {
          const hand = weaponPoint(p, p.r, new THREE.Vector3()).applyMatrix4(space);
          hand.y += 0.012;
          if (now < f.throwAt) ctx.effects.holdGrenade(hand);
          else {
            ctx.effects.grenade(hand, f.throwTo, 0.72, at => { ctx.audio.grenade(at); ctx.shake(at, 0.035); this.onBurst?.(at); });
            f.throwTo = null;
          }
        } else if (now > f.throwAt + 0.24) f.throwAt = -1;
      }
      const c = f.cuts[0];
      if (c && !c.struck && now > c.at + 0.13 && !f.dying) {
        c.struck = true;
        if (Math.random() < 0.3) ctx.effects.clash(onWeapon(space, p, [0, 0.008, isPole(w) ? PIKE_TIP : MUSKET.tip], _v), _dir.set(Math.sin(f.heading), 0.3, Math.cos(f.heading)), 0.75);
      }
    }
    if (f.dropped) this.emitDropped(f, ctx.batches, lod, clamp((now - f.deathStart) / 0.55, 0, 1), this.sink);
  }

  /** Fires a man's musket or carbine, from wherever its muzzle and pan happen to be. */
  private discharge(f: Figure, space: THREE.Matrix4, length: number, scale: number) {
    f.fireAt = -1;
    f.firedAt = this.now;
    const muzzle = onWeapon(space, f.pose, [0, 0.008, MUSKET.muzzle * length], _v);
    const pan = onWeapon(space, f.pose, [-0.01, 0.012, MUSKET.pan], _v2);
    _dir.subVectors(muzzle, pan).normalize();
    this.ctx.effects.musket(muzzle, pan, _dir, scale);
  }

  private emitTeam(f: Figure, B: BatchSet, lod: Lod, sink: Sink, fallen: number) {
    pushTeam(f, this.ground, B, this.nation, lod, this.riderKitFor(B, f, 'sabre', lod), sink, this.now, fallen);
  }

  private emitDropped(f: Figure, B: BatchSet, lod: Lod, t: number, sink: Sink) {
    const d = f.dropped!;
    const kit = f.rider ? this.riderKitFor(B, f, this.riderWeapon(f), lod) : this.footKitFor(B, f, this.weaponOf(f), lod);
    if (!kit.weapon) return;
    const p = d.p0.clone().lerp(d.p1, t);
    p.y += Math.sin(t * Math.PI) * 0.05;
    pushDropped(kit.weapon, p, d.q0.clone().slerp(d.q1, ease(t)), sink);
  }

  private toCorpse(f: Figure) {
    const root = this.figureMatrix(f, new THREE.Matrix4(), f.deathStart + 5);
    f.kit = f.trail = 0;
    this.ctx.corpses.add({
      x: f.x, y: this.ctx.model.ground(f.x, f.z), z: f.z, seed: f.seed,
      emit: (B, lod, sink) => {
        if (f.role === 'team') this.emitTeam(f, B, lod, sink, 1);
        else if (f.gun) this.emitGun(f, root, B, lod, sink);
        else if (f.rider) pushRider(root, f.pose, { phase: 0, pace: 0, time: 0, seed: f.seed, fold: 1 }, this.riderKitFor(B, f, this.riderWeapon(f), lod), sink, { weapon: !f.dropped && f.role !== 'mount', rider: f.role !== 'mount' || f.ridden });
        else pushFoot(root, f.pose, { phase: 0, amp: 0, sprawl: 1, seed: f.seed }, this.footKitFor(B, f, this.weaponOf(f), lod), sink, !f.dropped && !f.stowed);
        if (f.dropped) this.emitDropped(f, B, lod, 1, sink);
      },
    });
  }

  private updateFlag(now: number) {
    if (!this.flag) return;
    // Its bearer placed it at the head of his staff as he was drawn.
    const bearer = this.figures.find(f => f.role === 'bearer' || f.role === 'guidon');
    this.flag.visible = !!bearer && !bearer.dying;
    if (!this.flag.visible) return;
    // Streams with the wind, and behind the bearer when on the move.
    const wx = 0.9 - this.vel.x * 0.6, wz = 0.35 - this.vel.y * 0.6;
    this.flag.rotation.set(0, Math.atan2(-wz, wx) + Math.sin(now * 0.7 + this.seed) * 0.2, 0);
  }

  private updateWorks(dt: number) {
    const d = this.data;
    const wantWorks = d.isEntrenched && !this.destroyed;
    if (wantWorks && !this.works) {
      this.works = new THREE.Mesh(buildEarthworks(this.formationWidth()), this.ctx.batches.material);
      this.works.castShadow = true;
      this.works.receiveShadow = true;
      this.ctx.group.add(this.works);
      this.worksT = 0;
    }
    if (this.works) {
      this.worksT = clamp(this.worksT + (wantWorks ? dt * 0.8 : -dt * 1.2), 0, 1);
      const h = this.heading;
      // A battery needs room for its crew behind the bank.
      const out = isArtillery(d) ? 0.24 : 0, sx = Math.sin(h), cz = Math.cos(h), left = isGuns(d) ? pieceSpot(this.look.mode).x : 0;
      const wx = this.anchor.x + cz * left, wz = this.anchor.y - sx * left;
      this.works.position.set(wx + sx * out, this.ctx.model.ground(wx + sx * (0.36 + out), wz + cz * (0.36 + out)) - 0.03, wz + cz * out);
      this.works.rotation.y = h;
      this.works.scale.set(1, Math.max(0.001, ease(this.worksT)), 1);
      if (!wantWorks && this.worksT <= 0) {
        this.works.geometry.dispose();
        this.works.removeFromParent();
        this.works = null;
      }
    }
    const wantPal = d.isPalisaded && !this.destroyed;
    if (wantPal && !this.pal) {
      this.pal = new THREE.Mesh(buildPalisade(), this.ctx.batches.material);
      this.pal.castShadow = true;
      this.ctx.group.add(this.pal);
      this.palT = 0;
    }
    if (this.pal) {
      this.palT = clamp(this.palT + (wantPal ? dt * 0.9 : -dt * 1.2), 0, 1);
      const gun = this.mode === 'battery' || this.mode === 'horsebattery' ? this.figures.find(f => f.gun) : null;
      const cx = gun ? gun.x : this.anchor.x, cz = gun ? gun.z : this.anchor.y;
      this.pal.position.set(cx, this.ctx.model.ground(cx, cz) - 0.02, cz);
      this.pal.rotation.y = facingToHeading(d.facing);
      const wide = this.mode === 'twinbattery' ? 1.75 : 1;
      this.pal.scale.set(wide, Math.max(0.001, ease(this.palT)), wide > 1 ? 1.15 : 1);
      if (!wantPal && this.palT <= 0) {
        this.pal.geometry.dispose();
        this.pal.removeFromParent();
        this.pal = null;
      }
    }
  }

  private updateLabel() {
    const d = this.data;
    const spent = d.mp <= 0 && d.hasAttacked;
    const sig = `${d.men}|${d.mp}|${d.maxMp}|${d.hasAttacked}|${d.isEntrenched}|${d.isBoxFormation}|${d.isPalisaded}|${this.selected}|${this.hovered}|${this.destroyed}`;
    if (sig === this.labelSig) return;
    this.labelSig = sig;
    const pct = Math.round((d.men / d.maxMen) * 100);
    const status = [d.isEntrenched ? '⛨' : '', d.isBoxFormation ? '◻' : '', d.isPalisaded ? '⋔' : ''].join('');
    const mp = Math.max(0, Math.round(d.mp * 2) / 2);
    this.labelEl.className = `rg-label${this.selected ? ' sel' : ''}${this.hovered ? ' hov' : ''}${spent ? ' spent' : ''}${this.destroyed ? ' dead' : ''}`;
    this.labelEl.style.setProperty('--team', TEAM[this.nation].hex);
    this.labelEl.style.setProperty('--team-pale', TEAM[this.nation].onPale);
    this.labelEl.innerHTML = this.destroyed
      ? `<div class="rg-row"><span class="rg-id">${d.id}</span><span class="rg-st">routed</span></div>`
      : `<div class="rg-row"><span class="rg-ico">${this.look.glyph}</span>${idHtml(d.id)}${status ? `<span class="rg-st">${status}</span>` : ''}</div>` +
        `<div class="rg-bar"><i style="width:${pct}%"></i></div>` +
        `<div class="rg-sub"><span>${d.men}</span><span>${mp}/${d.maxMp} MP${d.hasAttacked ? ' · fired' : ''}</span></div>`;
    this.labelEl.title = `${d.name} — ${UNITS[d.type].label}`;
  }

  /** Axis-aligned pick box around the formation. */
  hitBox(out: THREE.Box3) {
    const gy = this.ctx.model.ground(this.anchor.x, this.anchor.y);
    out.min.set(this.anchor.x - 0.9, gy - 0.2, this.anchor.y - 0.9);
    out.max.set(this.anchor.x + 0.9, gy + 0.85, this.anchor.y + 0.9);
    return out;
  }

  setLabelVisible(v: boolean) {
    this.labelEl.style.display = v ? '' : 'none';
  }

  dispose() {
    this.label.removeFromParent();
    this.labelEl.remove();
    if (this.flag) {
      this.flag.removeFromParent();
      disposeFlagMesh(this.flag);
    }
    if (this.works) { this.works.geometry.dispose(); this.works.removeFromParent(); }
    if (this.pal) { this.pal.geometry.dispose(); this.pal.removeFromParent(); }
  }
}
