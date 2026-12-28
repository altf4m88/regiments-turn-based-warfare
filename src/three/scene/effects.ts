import * as THREE from 'three';
import { WATER_LEVEL, WIND, clamp } from '../core/constants';
import { buildRocket } from '../models/soldierModels';
import { BladeTrails, EARTH, FIRE, Ground, MAX_FLASHES, ParticlePool, SMOKE_TILES } from './particles';
import { WaterMarks } from './waterMarks';

interface Projectile {
  from: THREE.Vector3;
  to: THREE.Vector3;
  bounce: THREE.Vector3;
  t: number;
  dur: number;
  arc: number;
  phase: 0 | 1;
  onImpact?: (p: THREE.Vector3) => void;
  trail: number;
  /** A hand grenade: a small ball trailing sparks that bursts where it falls. */
  grenade?: boolean;
}

/** A rocket in flight, on one smooth arc from the rack to where it comes down. */
interface RocketFlight {
  from: THREE.Vector3;
  to: THREE.Vector3;
  t: number;
  dur: number;
  /** The line it was fired along, as far as it carries; and the drift off that line by the time it lands. */
  line: THREE.Vector3;
  drift: THREE.Vector3;
  /** How much of the drift is a crooked start, the rest being a steady bend; and the height of the arc. */
  yaw: number;
  apex: number;
  dud: boolean;
  onImpact?: (p: THREE.Vector3) => void;
  trail: number;
  pos: THREE.Vector3;
}

interface FlashLight { light: THREE.PointLight; t: number; peak: number; fade: number }

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const puff = () => Math.floor(Math.random() * SMOKE_TILES);

const CRATERS = 160;
const SHOT_R = 0.03;
const MAX_BALLS = 96;
const MAX_ROCKETS = 24;
/** A hand grenade beside a round shot. */
const GRENADE = 0.52;

/** All transient battle effects. */
export class Effects {
  readonly group = new THREE.Group();
  private smoke: ParticlePool;
  private fire_: ParticlePool;
  private earth: ParticlePool;
  private trails: BladeTrails;
  private foam_: WaterMarks | null = null;
  private balls: THREE.InstancedMesh;
  private projectiles: Projectile[] = [];
  private rocketMesh: THREE.InstancedMesh | null = null;
  private rockets: RocketFlight[] = [];
  /** Grenades still in the hand this frame. */
  private held: THREE.Vector3[] = [];
  private craters: THREE.InstancedMesh;
  private craterIdx = 0;
  private craterCount = 0;
  private lights: FlashLight[] = [];
  /** Recent flashes, by which the smoke is lit from within: position and brightness. */
  private flashes = Array.from({ length: MAX_FLASHES }, () => new THREE.Vector4(0, -999, 0, 0));
  private flashFade = new Float32Array(MAX_FLASHES);
  private tmpM = new THREE.Matrix4();
  private tmpV = new THREE.Vector3();
  private campAcc = 0;
  /** Fraction of smoke to keep (lower on the low-quality setting). */
  density = 1;

  /** `ground` is what things fall on: over the river, the water's surface. */
  constructor(scene: THREE.Scene, private ground: Ground) {
    this.smoke = new ParticlePool('smoke', 3200, 5, this.flashes);
    this.earth = new ParticlePool('earth', 2200, 4);
    this.fire_ = new ParticlePool('fire', 2600, 6);
    this.trails = new BladeTrails(7);
    this.group.add(this.earth.mesh, this.smoke.mesh, this.fire_.mesh, this.trails.mesh);

    this.balls = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(SHOT_R, 2),
      new THREE.MeshStandardMaterial({ color: '#2a2a2d', roughness: 0.45, metalness: 0.7 }),
      MAX_BALLS,
    );
    this.balls.count = 0;
    this.balls.frustumCulled = false;
    this.balls.castShadow = true;
    this.group.add(this.balls);

    const craterTex = this.craterTexture();
    this.craters = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: craterTex, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      CRATERS,
    );
    this.craters.count = 0;
    this.craters.frustumCulled = false;
    this.craters.receiveShadow = true;
    this.craters.renderOrder = 1;
    this.group.add(this.craters);

    for (let i = 0; i < 4; i++) {
      const light = new THREE.PointLight('#ff9a45', 0, 7, 1.7);
      this.lights.push({ light, t: 1, peak: 0, fade: 6 });
      this.group.add(light);
    }
    scene.add(this.group);
  }

  /** Scorched, scattered earth: a dark pit with clods thrown out round it. */
  private craterTexture() {
    const s = 128, c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d')!;
    const ring = (r: number, col: string, a: number, n: number, jitter: number) => {
      for (let i = 0; i < n; i++) {
        const t = Math.random() * Math.PI * 2, d = r * (1 - jitter / 2 + Math.random() * jitter) * s, q = s * (0.02 + Math.random() * 0.05);
        const x = s / 2 + Math.cos(t) * d, y = s / 2 + Math.sin(t) * d;
        const gr = g.createRadialGradient(x, y, 0, x, y, q);
        gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2);
      }
    };
    const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * 0.36);
    gr.addColorStop(0, 'rgba(26,20,14,0.96)'); gr.addColorStop(0.5, 'rgba(50,38,26,0.85)'); gr.addColorStop(1, 'rgba(78,60,40,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    ring(0.26, '96,74,48', 0.75, 90, 0.7);
    ring(0.33, '122,98,66', 0.6, 60, 0.7);
    ring(0.2, '30,23,16', 0.7, 50, 1);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  /** Foam on the river, made when there first is any. */
  get foam() {
    if (!this.foam_) this.group.add((this.foam_ = new WaterMarks()).mesh);
    return this.foam_;
  }

  /** Whether this is a point on the river. */
  wet(x: number, z: number) {
    return this.ground(x, z) === WATER_LEVEL;
  }

  // -- light -------------------------------------------------------------------

  /** A flash that lights the ground and men around it, and the smoke from within. */
  flashLight(pos: THREE.Vector3, peak: number, fade = 6) {
    const l = this.lights.reduce((a, b) => (a.t > b.t ? a : b));
    l.light.position.copy(pos).setY(pos.y + 0.3);
    l.t = 0;
    l.peak = peak;
    l.fade = fade;
    this.glowSmoke(pos, Math.min(2.4, peak * 0.2));
  }

  private glowSmoke(pos: THREE.Vector3, k: number) {
    let i = 0;
    for (let j = 1; j < MAX_FLASHES; j++) if (this.flashes[j].w < this.flashes[i].w) i = j;
    this.flashes[i].set(pos.x, pos.y, pos.z, k);
    this.flashFade[i] = 7;
  }

  // -- musketry ------------------------------------------------------------------

  /**
   * A musket or carbine going off: the priming flashes in the pan, a tongue of flame and
   * burning wadding leave the muzzle, and the white smoke rolls out after them.
   * `dir` is the way the barrel points.
   */
  musket(muzzle: THREE.Vector3, pan: THREE.Vector3, dir: THREE.Vector3, scale = 1) {
    const f = this.fire_, s = scale;
    const at = (d: number) => ({ x: muzzle.x + dir.x * d, y: muzzle.y + dir.y * d, z: muzzle.z + dir.z * d });
    const along = (v: number) => ({ vx: dir.x * v, vy: dir.y * v, vz: dir.z * v });
    f.spawn({ ...at(0.1 * s), ...along(0.35), life: 0.085, s0: 0.12 * s, s1: 0.15 * s, stretch: 2.3, tile: FIRE.tongue, r: 2.6, g: 1.35, b: 0.42, a: 1, fadeIn: 0.01, drag: 0 });
    f.spawn({ ...at(0.02), life: 0.07, s0: 0.15 * s, s1: 0.1 * s, tile: FIRE.star, r: 2.8, g: 1.9, b: 0.9, a: 1, fadeIn: 0.01 });
    f.spawn({ ...at(0.05), life: 0.11, s0: 0.34 * s, s1: 0.22 * s, tile: FIRE.glow, r: 1.0, g: 0.45, b: 0.12, a: 0.55, fadeIn: 0.01 });
    // The pan.
    f.spawn({ x: pan.x, y: pan.y + 0.012, z: pan.z, life: 0.09, s0: 0.065 * s, s1: 0.035, tile: FIRE.star, r: 2.4, g: 1.5, b: 0.6, a: 0.9, fadeIn: 0.01 });
    // Burning wadding.
    for (let i = 0; i < 2; i++) {
      const v = rand(1.6, 3.4);
      f.spawn({ ...at(0.05), vx: dir.x * v + rand(-0.4, 0.4), vy: dir.y * v + rand(-0.05, 0.45), vz: dir.z * v + rand(-0.4, 0.4), drag: 3, grav: 1.6, life: rand(0.25, 0.6), s0: 0.016, s1: 0.006, stretch: 3, tile: FIRE.spark, r: 2.2, g: 0.95, b: 0.25, a: 1 });
    }
    if (Math.random() > this.density) return;
    for (let i = 0; i < 4; i++) {
      const v = rand(0.5, 2.1) * (1 - i * 0.12), w = rand(0.86, 0.97);
      this.smoke.spawn({
        ...at(0.03 + i * 0.02), vx: dir.x * v + rand(-0.12, 0.12), vy: dir.y * v + rand(0.0, 0.13), vz: dir.z * v + rand(-0.12, 0.12),
        drag: 3.1, grav: -0.012, wind: 0.13, life: rand(4.5, 9.5), s0: 0.07 * s, s1: rand(0.5, 1.0) * s, tile: puff(), r: w, g: w, b: w * 1.01, a: rand(0.42, 0.62), fadeIn: 0.025, vrot: rand(-0.35, 0.35),
      });
    }
    this.smoke.spawn({ x: pan.x, y: pan.y + 0.02, z: pan.z, vx: rand(-0.1, 0.1), vy: rand(0.25, 0.4), vz: rand(-0.1, 0.1), drag: 2.4, wind: 0.1, life: rand(1.6, 2.6), s0: 0.035, s1: 0.22, tile: puff(), r: 0.94, g: 0.94, b: 0.96, a: 0.5, fadeIn: 0.04 });
  }

  /** The glare of a whole rank firing at once. */
  volleyGlare(pos: THREE.Vector3, men: number) {
    this.flashLight(pos, 2 + Math.min(6, men * 0.28), 8);
  }

  // -- artillery -------------------------------------------------------------------

  cannonBlast(muzzle: THREE.Vector3, vent: THREE.Vector3, dir: THREE.Vector3) {
    const f = this.fire_;
    this.flashLight(muzzle, 8, 6);
    const at = (d: number) => ({ x: muzzle.x + dir.x * d, y: muzzle.y + dir.y * d, z: muzzle.z + dir.z * d });
    for (let i = 0; i < 3; i++) f.spawn({ ...at(0.3 + i * 0.16), vx: dir.x * 1.6, vy: dir.y * 1.6, vz: dir.z * 1.6, life: 0.16 + i * 0.03, s0: 0.42 - i * 0.07, s1: 0.5 - i * 0.06, stretch: 2.2, tile: FIRE.tongue, r: 2.3, g: 1.08, b: 0.3, a: 1, fadeIn: 0.01, drag: 4 });
    f.spawn({ ...at(0.05), life: 0.11, s0: 0.62, s1: 0.4, tile: FIRE.star, r: 2.2, g: 1.4, b: 0.62, a: 1, fadeIn: 0.01 });
    f.spawn({ ...at(0.2), life: 0.2, s0: 1.5, s1: 1.0, tile: FIRE.glow, r: 0.9, g: 0.38, b: 0.1, a: 0.45, fadeIn: 0.01 });
    // Fire and smoke spurt from the touch-hole.
    f.spawn({ x: vent.x, y: vent.y + 0.11, z: vent.z, vy: 1, life: 0.13, s0: 0.09, s1: 0.1, stretch: 2.8, tile: FIRE.tongue, r: 2.8, g: 1.5, b: 0.5, a: 1, fadeIn: 0.01 });
    for (let i = 0; i < 4; i++) this.smoke.spawn({ x: vent.x, y: vent.y + 0.03, z: vent.z, vx: rand(-0.12, 0.12), vy: rand(0.7, 1.5), vz: rand(-0.12, 0.12), drag: 2.6, wind: 0.12, life: rand(2, 3.4), s0: 0.05, s1: 0.4, tile: puff(), r: 0.92, g: 0.92, b: 0.94, a: 0.5, fadeIn: 0.03 });
    for (let i = 0; i < 16; i++) {
      const v = rand(2.4, 7);
      f.spawn({ ...at(0.1), vx: dir.x * v + rand(-1.1, 1.1), vy: dir.y * v + rand(-0.1, 1.3), vz: dir.z * v + rand(-1.1, 1.1), drag: 2.4, grav: 2.4, life: rand(0.35, 0.95), s0: 0.028, s1: 0.008, stretch: 4, tile: FIRE.spark, r: 2.6, g: 1.1, b: 0.3, a: 1 });
    }
    // The bank of smoke: a long jet from the bore, then a cloud that swells and drifts.
    const n = Math.round(26 * this.density) + 6;
    for (let i = 0; i < n; i++) {
      const k = i / n, v = rand(0.5, 5.2) * (1 - k * 0.35), w = rand(0.84, 0.95), side = rand(-0.62, 0.62) * (0.4 + k);
      this.smoke.spawn({
        ...at(0.08), vx: dir.x * v - dir.z * side, vy: dir.y * v + rand(-0.05, 0.5), vz: dir.z * v + dir.x * side,
        drag: 2.7, grav: -0.015, wind: 0.14, life: rand(5.5, 11), s0: 0.2, s1: rand(1.1, 2.0), tile: puff(), r: w, g: w, b: w * 1.01, a: rand(0.5, 0.72), fadeIn: 0.02, vrot: rand(-0.3, 0.3),
      });
    }
    if (this.wet(muzzle.x + dir.x * 0.4, muzzle.z + dir.z * 0.4)) return this.whipWater(muzzle.x + dir.x * 0.4, muzzle.z + dir.z * 0.4);
    // The blast flattens the grass and throws up dust in front of the muzzle and under the wheels.
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, d = rand(0.05, 0.5), c = rand(0.5, 0.62);
      const x = muzzle.x + dir.x * 0.25 + Math.cos(a) * d, z = muzzle.z + dir.z * 0.25 + Math.sin(a) * d;
      this.smoke.spawn({ x, y: this.ground(x, z) + 0.04, z, vx: Math.cos(a) * rand(0.5, 1.3), vy: rand(0.05, 0.25), vz: Math.sin(a) * rand(0.5, 1.3), drag: 3.2, wind: 0.08, life: rand(1.2, 2.6), s0: 0.09, s1: rand(0.35, 0.6), tile: puff(), r: c, g: c * 0.9, b: c * 0.72, a: 0.42, fadeIn: 0.05 });
    }
    for (let i = 0; i < 12; i++) {
      const x = muzzle.x + rand(-0.4, 0.4), z = muzzle.z + rand(-0.4, 0.4);
      this.earth.spawn({ x, y: this.ground(x, z) + 0.02, z, vx: dir.x * rand(0.3, 1.4) + rand(-0.6, 0.6), vy: rand(0.4, 1.3), vz: dir.z * rand(0.3, 1.4) + rand(-0.6, 0.6), grav: 3.4, drag: 0.8, life: rand(0.8, 1.5), s0: 0.035, s1: 0.035, tile: EARTH.grass, r: 0.3, g: 0.38, b: 0.14, vrot: rand(-7, 7), land: true });
    }
  }

  /** Balls striking about the target: spurts of dust, clipped grass and flying turf. */
  dustKick(pos: THREE.Vector3) {
    if (this.wet(pos.x, pos.z)) {
      this.foam.ring(pos.x, pos.z, rand(0.14, 0.24), 0.9);
      return this.splash(this.tmpV.set(pos.x, WATER_LEVEL, pos.z), 4);
    }
    const c = rand(0.52, 0.64);
    for (let i = 0; i < 2; i++) this.smoke.spawn({ x: pos.x, y: pos.y + 0.03, z: pos.z, vx: rand(-0.14, 0.14), vy: rand(0.35, 0.85), vz: rand(-0.14, 0.14), drag: 3.4, wind: 0.06, life: rand(0.8, 1.6), s0: 0.03, s1: rand(0.16, 0.28), tile: puff(), r: c, g: c * 0.88, b: c * 0.68, a: 0.6, fadeIn: 0.04 });
    for (let i = 0; i < 3; i++) this.earth.spawn({ x: pos.x, y: pos.y + 0.02, z: pos.z, vx: rand(-0.6, 0.6), vy: rand(0.7, 1.5), vz: rand(-0.6, 0.6), grav: 4.6, drag: 0.4, life: 1, s0: rand(0.014, 0.028), s1: 0.014, tile: i ? EARTH.clod : EARTH.grass, r: i ? 0.34 : 0.32, g: i ? 0.26 : 0.4, b: i ? 0.16 : 0.15, vrot: rand(-9, 9), land: true });
  }

  /** Cannonball impact: a fountain of earth, a rolling dust cloud and a scorched crater. */
  impact(pos: THREE.Vector3, big = true, crater = true) {
    if (this.wet(pos.x, pos.z)) return this.plume(pos.x, pos.z, big ? 1 : 0.55);
    if (big) this.flashLight(pos, 6, 9);
    const k = big ? 1 : 0.62;
    for (let i = 0; i < (big ? 46 : 20); i++) {
      const a = Math.random() * Math.PI * 2, sp = rand(0.2, 1.5) * k, up = rand(1.5, 4.4) * k * (1.25 - sp * 0.35);
      const turf = Math.random() < 0.28, c = rand(0.75, 1.15);
      this.earth.spawn({
        x: pos.x + Math.cos(a) * 0.05, y: pos.y + 0.04, z: pos.z + Math.sin(a) * 0.05, vx: Math.cos(a) * sp, vy: up, vz: Math.sin(a) * sp,
        grav: 7, drag: 0.35, life: rand(1.3, 2.6), s0: rand(0.022, turf ? 0.06 : 0.075) * (k + 0.2), s1: 0.03, tile: turf ? EARTH.grass : Math.random() < 0.7 ? EARTH.clod : EARTH.chip,
        r: (turf ? 0.3 : 0.32) * c, g: (turf ? 0.38 : 0.24) * c, b: (turf ? 0.14 : 0.15) * c, vrot: rand(-10, 10), land: true,
      });
    }
    // A column of soil, then the dust hanging after it.
    for (let i = 0; i < (big ? 9 : 4); i++) {
      const c = rand(0.3, 0.42);
      this.smoke.spawn({ x: pos.x + rand(-0.06, 0.06), y: pos.y + 0.05, z: pos.z + rand(-0.06, 0.06), vx: rand(-0.3, 0.3), vy: rand(1.2, 3.4) * k, vz: rand(-0.3, 0.3), drag: 3.4, grav: 0.9, wind: 0.05, life: rand(0.8, 1.6), s0: 0.1 * k, s1: rand(0.35, 0.6) * k, tile: puff(), r: c, g: c * 0.8, b: c * 0.56, a: 0.85, fadeIn: 0.02 });
    }
    for (let i = 0; i < (big ? 11 : 4); i++) {
      const c = rand(0.5, 0.64), a = Math.random() * Math.PI * 2, v = rand(0.3, 1.3) * k;
      this.smoke.spawn({ x: pos.x, y: pos.y + 0.08, z: pos.z, vx: Math.cos(a) * v, vy: rand(0.2, 0.9) * k, vz: Math.sin(a) * v, drag: 2.5, wind: 0.11, life: rand(2.6, 5), s0: 0.16 * k, s1: rand(0.7, 1.25) * k, tile: puff(), r: c, g: c * 0.89, b: c * 0.73, a: 0.5, fadeIn: 0.05 });
    }
    if (crater) this.addCrater(pos.x, pos.z, big ? rand(0.34, 0.48) : 0.22);
  }

  /** Shot striking the river: a tall white plume, spray raining back round it and rings of foam spreading. */
  private plume(x: number, z: number, k: number) {
    const y = WATER_LEVEL;
    for (let i = 0; i < 40 * k; i++) {
      const a = Math.random() * Math.PI * 2, out = rand(0.08, 0.95) * k, up = rand(1.6, 4.8) * k * (1.2 - out * 0.45);
      this.fire_.spawn({ x: x + Math.cos(a) * 0.04, y, z: z + Math.sin(a) * 0.04, vx: Math.cos(a) * out, vy: up, vz: Math.sin(a) * out, grav: 6.4, drag: 0.35, life: rand(0.7, 1.35), s0: 0.042, s1: 0.018, stretch: 2.6, tile: FIRE.spark, r: 0.72, g: 0.82, b: 0.9, a: 0.85 });
    }
    for (let i = 0; i < 22 * k; i++) {
      const w = rand(0.92, 1.04);
      this.smoke.spawn({ x: x + rand(-0.05, 0.05), y: y + 0.03, z: z + rand(-0.05, 0.05), vx: rand(-0.2, 0.2), vy: rand(0.9, 5.4) * k, vz: rand(-0.2, 0.2), drag: 2.2, grav: 3, wind: 0.05, life: rand(0.7, 1.35), s0: 0.1 * k, s1: rand(0.28, 0.5) * k, tile: puff(), r: w * 0.96, g: w, b: w * 1.02, a: 0.8, fadeIn: 0.02 });
    }
    for (let i = 0; i < 6 * k; i++) this.smoke.spawn({ x: x + rand(-0.2, 0.2) * k, y: y + 0.06, z: z + rand(-0.2, 0.2) * k, vx: rand(-0.3, 0.3), vy: rand(0.1, 0.5), vz: rand(-0.3, 0.3), drag: 2, wind: 0.1, life: rand(1.4, 2.4), s0: 0.16 * k, s1: rand(0.5, 0.8) * k, tile: puff(), r: 0.95, g: 1, b: 1.02, a: 0.3, fadeIn: 0.1 });
    for (const [size, life] of [[1.25, 2.4], [0.7, 1.7], [0.36, 1.1]]) this.foam.ring(x, z, size * k, life, 0.65);
  }

  /** The blast of a gun over water, whipping spray from it. */
  private whipWater(x: number, z: number) {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, d = rand(0.05, 0.45), v = rand(0.5, 1.4);
      this.smoke.spawn({ x: x + Math.cos(a) * d, y: WATER_LEVEL + 0.03, z: z + Math.sin(a) * d, vx: Math.cos(a) * v, vy: rand(0.05, 0.3), vz: Math.sin(a) * v, drag: 3.2, wind: 0.08, life: rand(0.7, 1.5), s0: 0.07, s1: rand(0.25, 0.45), tile: puff(), r: 0.93, g: 0.98, b: 1, a: 0.36, fadeIn: 0.05 });
    }
    this.foam.ring(x, z, 1.1, 1.5, 0.45);
  }

  /** Timber struck by shot. */
  splinters(pos: THREE.Vector3, n = 14) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = rand(0.3, 1.9), c = rand(0.75, 1.2);
      this.earth.spawn({ x: pos.x + rand(-0.08, 0.08), y: pos.y + rand(0, 0.08), z: pos.z + rand(-0.08, 0.08), vx: Math.cos(a) * v, vy: rand(0.8, 3.1), vz: Math.sin(a) * v, grav: 5.5, drag: 0.6, life: rand(0.7, 1.3), s0: rand(0.03, 0.085), s1: 0.03, tile: i % 3 ? EARTH.splinter : EARTH.chip, r: 0.42 * c, g: 0.31 * c, b: 0.2 * c, vrot: rand(-14, 14), land: true });
    }
  }

  /** The blade of an oar going in. */
  oarDip(x: number, z: number) {
    this.foam.ring(x, z, rand(0.16, 0.24), rand(0.9, 1.4), 0.35);
    this.splash(this.tmpV.set(x, WATER_LEVEL, z), 2);
  }

  splash(pos: THREE.Vector3, amount = 10) {
    for (let i = 0; i < amount; i++) {
      const a = Math.random() * Math.PI * 2, sp = rand(0.2, 0.8);
      this.fire_.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: Math.cos(a) * sp, vy: rand(0.7, 1.7), vz: Math.sin(a) * sp, grav: 5.4, drag: 0.5, life: 0.6, s0: 0.022, s1: 0.014, stretch: 2.4, tile: FIRE.spark, r: 0.55, g: 0.66, b: 0.74, a: 0.75 });
    }
    if (amount > 2) this.smoke.spawn({ x: pos.x, y: pos.y + 0.02, z: pos.z, vy: 0.3, drag: 3, life: 0.6, s0: 0.05, s1: 0.2, tile: puff(), r: 0.9, g: 0.95, b: 1, a: 0.3 });
  }

  /** Hooves or boots kicking up dust, and at the gallop, turf. */
  hoofDust(pos: THREE.Vector3, strength = 1) {
    if (Math.random() < 0.5 * this.density) {
      const c = rand(0.56, 0.68);
      this.smoke.spawn({
        x: pos.x + rand(-0.08, 0.08), y: pos.y + 0.03, z: pos.z + rand(-0.08, 0.08), vx: rand(-0.18, 0.18), vy: rand(0.06, 0.3), vz: rand(-0.18, 0.18),
        drag: 2, wind: 0.09, life: rand(1.2, 2.6), s0: 0.06, s1: rand(0.3, 0.5) * strength, tile: puff(), r: c, g: c * 0.9, b: c * 0.72, a: 0.36,
      });
    }
    if (Math.random() < 0.16 * strength) this.earth.spawn({ x: pos.x, y: pos.y + 0.02, z: pos.z, vx: rand(-0.7, 0.7), vy: rand(0.6, 1.5), vz: rand(-0.7, 0.7), grav: 5, drag: 0.4, life: 0.9, s0: rand(0.016, 0.03), s1: 0.016, tile: Math.random() < 0.5 ? EARTH.clod : EARTH.grass, r: 0.31, g: 0.3, b: 0.15, vrot: rand(-9, 9), land: true });
  }

  // -- cold steel ------------------------------------------------------------------

  /** The gleam of a blade in motion, from part-way along it to its point. */
  blade(key: string, from: THREE.Vector3, tip: THREE.Vector3) {
    this.trails.push(key, from, tip);
  }

  /** Steel meeting steel: a hard white glint and a spray of sparks along the cut. */
  clash(pos: THREE.Vector3, dir: THREE.Vector3, strength = 1) {
    const f = this.fire_;
    f.spawn({ x: pos.x, y: pos.y, z: pos.z, life: 0.09, s0: 0.2 * strength, s1: 0.09, tile: FIRE.star, r: 2.6, g: 2.5, b: 2.3, a: 1, fadeIn: 0.01 });
    f.spawn({ x: pos.x, y: pos.y, z: pos.z, life: 0.14, s0: 0.3 * strength, s1: 0.16, tile: FIRE.glow, r: 1.0, g: 0.68, b: 0.32, a: 0.6, fadeIn: 0.01 });
    const n = Math.round((7 + Math.random() * 6) * strength);
    for (let i = 0; i < n; i++) {
      const v = rand(0.5, 2.4);
      f.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: dir.x * v + rand(-1, 1), vy: dir.y * v * 0.4 + rand(0.1, 1.5), vz: dir.z * v + rand(-1, 1), grav: 5.5, drag: 1.4, life: rand(0.16, 0.42), s0: rand(0.012, 0.02), s1: 0.005, stretch: 4.5, tile: FIRE.spark, r: 2.8, g: 1.75, b: 0.7, a: 1, fadeIn: 0.01 });
    }
    if (Math.random() < 0.4) this.flashLight(pos, 1.6 * strength, 12);
  }

  sparks(pos: THREE.Vector3, n = 6) {
    for (let i = 0; i < n; i++) {
      this.fire_.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: rand(-1.2, 1.2), vy: rand(0.2, 1.6), vz: rand(-1.2, 1.2), grav: 4, drag: 1, life: rand(0.2, 0.5), s0: 0.018, s1: 0.006, stretch: 3.5, tile: FIRE.spark, r: 2.4, g: 1.4, b: 0.5, a: 1 });
    }
  }

  // -- works, fires --------------------------------------------------------------------

  /** Earth thrown up while digging in. */
  digging(pos: THREE.Vector3, width: number, heading: number) {
    const fx = Math.sin(heading), fz = Math.cos(heading);
    for (let i = 0; i < 30; i++) {
      const off = (Math.random() - 0.5) * width;
      const x = pos.x + fx * 0.36 + fz * off, z = pos.z + fz * 0.36 - fx * off, c = rand(0.8, 1.15);
      this.earth.spawn({ x, y: this.ground(x, z) + 0.05, z, vx: fx * rand(0, 0.6) + rand(-0.2, 0.2), vy: rand(0.8, 1.9), vz: fz * rand(0, 0.6) + rand(-0.2, 0.2), grav: 5, drag: 0.5, life: rand(0.9, 1.6), s0: rand(0.025, 0.055), s1: 0.03, tile: EARTH.clod, r: 0.34 * c, g: 0.26 * c, b: 0.16 * c, vrot: rand(-7, 7), land: true });
      if (i % 4 === 0) this.smoke.spawn({ x, y: this.ground(x, z) + 0.05, z, vy: rand(0.1, 0.4), drag: 2, wind: 0.07, life: rand(1, 2), s0: 0.08, s1: 0.35, tile: puff(), r: 0.56, g: 0.48, b: 0.36, a: 0.35 });
    }
  }

  fire(pos: THREE.Vector3, scale = 1) {
    this.fire_.spawn({
      x: pos.x + rand(-0.03, 0.03) * scale, y: pos.y, z: pos.z + rand(-0.03, 0.03) * scale, vx: rand(-0.05, 0.05) + WIND.x * 0.06, vy: rand(0.25, 0.5) * scale, vz: rand(-0.05, 0.05),
      drag: 1, life: rand(0.35, 0.6), s0: 0.1 * scale, s1: 0.03, tile: FIRE.glow, r: 1.7, g: rand(0.55, 0.85), b: 0.14, a: 0.5,
    });
    if (Math.random() < 0.12) this.fire_.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: rand(-0.15, 0.25), vy: rand(0.4, 0.9), vz: rand(-0.15, 0.15), drag: 0.6, life: rand(0.6, 1.2), s0: 0.012, s1: 0.004, stretch: 2, tile: FIRE.spark, r: 2, g: 0.9, b: 0.2, a: 1 });
    if (Math.random() < 0.08) this.smoke.spawn({ x: pos.x, y: pos.y + 0.15, z: pos.z, vy: rand(0.2, 0.35), wind: 0.06, drag: 0.4, life: rand(2, 3.5), s0: 0.08, s1: 0.4 * scale, tile: puff(), r: 0.5, g: 0.5, b: 0.5, a: 0.3 });
  }

  campfires(points: THREE.Vector3[], dt: number) {
    this.campAcc += dt;
    while (this.campAcc > 0.12) {
      this.campAcc -= 0.12;
      for (const p of points) {
        this.fire_.spawn({ x: p.x + rand(-0.03, 0.03), y: p.y + 0.02, z: p.z + rand(-0.03, 0.03), vy: rand(0.15, 0.3), life: 0.4, s0: 0.1, s1: 0.03, tile: FIRE.glow, r: 1.6, g: 0.75, b: 0.2, a: 0.7 });
        if (Math.random() < 0.35) this.smoke.spawn({ x: p.x, y: p.y + 0.15, z: p.z, vy: rand(0.25, 0.4), wind: 0.07, drag: 0.3, life: rand(5, 8), s0: 0.08, s1: 0.75, tile: puff(), r: 0.68, g: 0.68, b: 0.7, a: 0.26, fadeIn: 0.1 });
      }
    }
  }

  addCrater(x: number, z: number, size: number) {
    if (this.wet(x, z)) return;
    const g = this.ground, e = size * 0.5;
    // Lie flat on the slope.
    const n = this.tmpV.set(g(x - e, z) - g(x + e, z), 2 * e, g(x, z - e) - g(x, z + e)).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6.28));
    this.tmpM.compose(new THREE.Vector3(x, g(x, z) + 0.014, z), q, new THREE.Vector3(size * 2, 1, size * 2));
    this.craters.setMatrixAt(this.craterIdx, this.tmpM);
    this.craterIdx = (this.craterIdx + 1) % CRATERS;
    this.craterCount = Math.min(CRATERS, this.craterCount + 1);
    this.craters.count = this.craterCount;
    this.craters.instanceMatrix.needsUpdate = true;
  }

  /**
   * Round shot: arcs to a first graze short of the target, then skips on
   * through the formation, exactly how solid shot did its damage.
   */
  cannonball(from: THREE.Vector3, to: THREE.Vector3, onImpact?: (p: THREE.Vector3) => void) {
    const d = from.distanceTo(to);
    const dir = to.clone().sub(from).setY(0).normalize();
    const graze = to.clone().addScaledVector(dir, -Math.min(0.6, d * 0.2));
    graze.y = this.ground(graze.x, graze.z);
    const bounce = to.clone().addScaledVector(dir, 0.9);
    bounce.y = this.ground(bounce.x, bounce.z);
    this.projectiles.push({ from: from.clone(), to: graze, bounce, t: 0, dur: 0.18 + d * 0.035, arc: 0.12 + d * 0.035, phase: 0, onImpact, trail: 0 });
  }

  /** Musket balls out of a tin, spreading from the muzzle across a target's front. */
  canister(from: THREE.Vector3, to: THREE.Vector3) {
    const d = from.distanceTo(to), dur = 0.1 + d / 16;
    for (let i = 0; i < 30; i++) {
      const x = to.x + rand(-1, 1), y = to.y + rand(0.05, 0.6), z = to.z + rand(-1, 1), life = dur * rand(0.85, 1.1);
      this.fire_.spawn({ x: from.x, y: from.y, z: from.z, vx: (x - from.x) / life, vy: (y - from.y) / life, vz: (z - from.z) / life, life, s0: 0.026, s1: 0.02, stretch: 7, tile: FIRE.spark, r: 1.5, g: 1.15, b: 0.75, a: 0.85, fadeIn: 0.01 });
    }
  }

  /** Seconds until a shot fired now over this distance makes its first graze. */
  static flightTime(dist: number) {
    return 0.18 + dist * 0.035;
  }

  /** Seconds a rocket takes over this distance. */
  static rocketTime(dist: number) {
    return 0.5 + dist * 0.1;
  }

  /**
   * A Congreve rocket: it leaves the rack along `dir` in a gout of flame and flies a single
   * arc on a thick trail of smoke. Nothing steers it: whatever carries it off its line goes on
   * carrying it the same way until it comes down, at `to`. A dud buries itself without bursting.
   */
  rocket(from: THREE.Vector3, dir: THREE.Vector3, to: THREE.Vector3, dur: number, dud: boolean, onImpact?: (p: THREE.Vector3) => void) {
    const line = new THREE.Vector3(dir.x, 0, dir.z).normalize(), flat = new THREE.Vector3(to.x - from.x, 0, to.z - from.z);
    // A rack still swinging round to its target must not throw the rockets out sideways.
    if (line.dot(flat) < flat.length() * 0.9) line.copy(flat).normalize();
    line.multiplyScalar(line.dot(flat));
    const drift = flat.sub(line), d = line.length();
    // It climbs away at about the pitch of the rack, so the farther it carries, the higher it goes.
    let apex = Math.max(0.3, (d * Math.tan(Math.asin(dir.y) * rand(0.68, 1.38)) + from.y - to.y) / 4);
    const r: RocketFlight = { from: from.clone(), to: to.clone(), t: 0, dur, line, drift, yaw: rand(0.35, 0.8), apex, dud, onImpact, trail: 0, pos: from.clone() };
    // High enough to clear whatever rises between the rack and the target.
    for (let u = 0.2; u < 0.85; u += 0.1) {
      this.rocketAt(r, u, this.tmpV);
      apex = Math.max(apex, r.apex + (this.ground(this.tmpV.x, this.tmpV.z) + 0.2 - this.tmpV.y) / (4 * u * (1 - u)));
    }
    r.apex = apex;
    this.rockets.push(r);
    // The blast out of its tail scorches the ground behind the rack.
    const f = this.fire_, back = { x: from.x - dir.x * 0.1, y: from.y - dir.y * 0.1, z: from.z - dir.z * 0.1 };
    this.flashLight(from, 4, 5);
    f.spawn({ ...back, vx: -dir.x * 1.4, vy: -dir.y * 1.4, vz: -dir.z * 1.4, life: 0.22, s0: 0.3, s1: 0.42, stretch: 2, tile: FIRE.tongue, r: 2.4, g: 1.15, b: 0.35, a: 1, fadeIn: 0.01, drag: 3 });
    f.spawn({ ...back, life: 0.18, s0: 0.75, s1: 0.5, tile: FIRE.glow, r: 1.1, g: 0.48, b: 0.13, a: 0.55, fadeIn: 0.01 });
    const n = Math.round(9 * this.density) + 3;
    for (let i = 0; i < n; i++) {
      const v = rand(0.5, 2.6), w = rand(0.82, 0.95);
      this.smoke.spawn({ ...back, vx: -dir.x * v + rand(-0.35, 0.35), vy: -dir.y * v * 0.4 + rand(0.05, 0.5), vz: -dir.z * v + rand(-0.35, 0.35), drag: 2.6, wind: 0.13, life: rand(3, 6), s0: 0.12, s1: rand(0.7, 1.25), tile: puff(), r: w, g: w, b: w, a: rand(0.4, 0.6), fadeIn: 0.03, vrot: rand(-0.4, 0.4) });
    }
  }

  /** Where a rocket is when it has covered `u` (0–1) of its flight. */
  private rocketAt(r: RocketFlight, u: number, out: THREE.Vector3) {
    const off = u * (r.yaw + (1 - r.yaw) * u);
    return out.set(
      r.from.x + r.line.x * u + r.drift.x * off,
      r.from.y + (r.to.y - r.from.y) * u + 4 * r.apex * u * (1 - u),
      r.from.z + r.line.z * u + r.drift.z * off,
    );
  }

  /** Moves the rockets along, trailing fire and smoke, and draws them nose first. */
  private flyRockets(dt: number) {
    if (!this.rockets.length) { if (this.rocketMesh) this.rocketMesh.visible = false; return; }
    if (!this.rocketMesh) {
      const g = buildRocket(1).translate(0, 0, -0.1);
      this.rocketMesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.25 }), MAX_ROCKETS);
      this.rocketMesh.frustumCulled = false;
      this.rocketMesh.castShadow = true;
      this.group.add(this.rocketMesh);
    }
    const dir = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), ahead = new THREE.Vector3(0, 0, 1);
    let n = 0;
    for (const r of this.rockets) {
      r.t += dt / r.dur;
      const prev = this.tmpV.copy(r.pos);
      // A little slower off the rack, while the case takes fire.
      this.rocketAt(r, Math.pow(Math.min(1, r.t), 1.15), r.pos);
      dir.subVectors(r.pos, prev);
      const step = dir.length();
      if (step > 1e-5) dir.divideScalar(step); else dir.copy(r.line).setY(4 * r.apex).normalize();
      // Smoke is laid by distance, so a slow machine draws the same trail as a fast one.
      const gap = 0.075 / Math.max(0.35, this.density);
      for (let d = gap - r.trail; d <= step; d += gap) {
        const k = step > 0 ? d / step : 0, w = rand(0.84, 0.97);
        const p = { x: prev.x + (r.pos.x - prev.x) * k, y: prev.y + (r.pos.y - prev.y) * k, z: prev.z + (r.pos.z - prev.z) * k };
        this.smoke.spawn({ ...p, vx: rand(-0.08, 0.08), vy: rand(-0.02, 0.12), vz: rand(-0.08, 0.08), drag: 1.4, wind: 0.12, life: rand(1.8, 4.4), s0: 0.06, s1: rand(0.26, 0.52), tile: puff(), r: w, g: w, b: w * 1.01, a: rand(0.4, 0.6), fadeIn: 0.02, vrot: rand(-0.4, 0.4) });
        if (Math.random() < 0.5) this.fire_.spawn({ ...p, vx: -dir.x * rand(0.3, 1.6) + rand(-0.4, 0.4), vy: rand(-0.3, 0.4), vz: -dir.z * rand(0.3, 1.6) + rand(-0.4, 0.4), drag: 2, grav: 2, life: rand(0.15, 0.45), s0: 0.02, s1: 0.005, stretch: 3, tile: FIRE.spark, r: 2.6, g: 1.3, b: 0.4, a: 1 });
      }
      r.trail = (r.trail + step) % gap;
      const tail = { x: r.pos.x - dir.x * 0.09, y: r.pos.y - dir.y * 0.09, z: r.pos.z - dir.z * 0.09 };
      this.fire_.spawn({ ...tail, vx: -dir.x * 0.6, vy: -dir.y * 0.6, vz: -dir.z * 0.6, life: 0.07, s0: 0.13, s1: 0.08, stretch: 2.4, tile: FIRE.tongue, r: 2.8, g: 1.5, b: 0.5, a: 1, fadeIn: 0.005 });
      this.fire_.spawn({ ...tail, life: 0.06, s0: 0.3, s1: 0.2, tile: FIRE.glow, r: 1.2, g: 0.55, b: 0.16, a: 0.5, fadeIn: 0.005 });
      if (r.t >= 1) {
        if (r.dud) {
          for (let i = 0; i < 3; i++) this.dustKick(r.to);
          this.addCrater(r.to.x, r.to.z, 0.14);
        } else this.grenadeBurst(r.to);
        r.onImpact?.(r.to);
        continue;
      }
      if (n < MAX_ROCKETS) this.rocketMesh.setMatrixAt(n, this.tmpM.compose(r.pos, q.setFromUnitVectors(ahead, dir), one));
      this.rockets[n++] = r;
    }
    this.rockets.length = n;
    this.rocketMesh.count = Math.min(n, MAX_ROCKETS);
    this.rocketMesh.visible = n > 0;
    this.rocketMesh.instanceMatrix.needsUpdate = true;
  }

  /** A hand grenade thrown to land and burst after `dur` seconds, its fuse spitting all the way. */
  grenade(from: THREE.Vector3, to: THREE.Vector3, dur: number, onBurst?: (p: THREE.Vector3) => void) {
    this.projectiles.push({ from: from.clone(), to: to.clone(), bounce: to.clone(), t: 0, dur, arc: 0.3 + from.distanceTo(to) * 0.13, phase: 0, onImpact: onBurst, trail: 0, grenade: true });
  }

  /** Shows a grenade in a man's hand for this frame, with its match lit. */
  holdGrenade(pos: THREE.Vector3) {
    this.held.push(pos.clone());
    if (Math.random() < 0.35) this.fuse(pos);
  }

  private fuse(p: THREE.Vector3) {
    this.fire_.spawn({ x: p.x, y: p.y + 0.02, z: p.z, vx: rand(-0.35, 0.35), vy: rand(0.1, 0.6), vz: rand(-0.35, 0.35), grav: 1.8, drag: 1.5, life: rand(0.12, 0.3), s0: 0.014, s1: 0.004, stretch: 2.5, tile: FIRE.spark, r: 2.6, g: 1.5, b: 0.5, a: 1 });
  }

  /** A grenade bursting: a flash low to the ground, hot iron flying out, a gout of smoke and turf. */
  grenadeBurst(pos: THREE.Vector3) {
    const f = this.fire_, y = pos.y + 0.07;
    this.flashLight(pos, 5, 6);
    this.impact(pos, false, false);
    this.addCrater(pos.x, pos.z, rand(0.16, 0.24));
    f.spawn({ x: pos.x, y: y + 0.1, z: pos.z, life: 0.14, s0: 0.7, s1: 0.45, tile: FIRE.star, r: 2.2, g: 1.35, b: 0.55, a: 1, fadeIn: 0.01 });
    f.spawn({ x: pos.x, y: y + 0.3, z: pos.z, life: 0.3, s0: 1.15, s1: 0.8, tile: FIRE.glow, r: 1.0, g: 0.4, b: 0.1, a: 0.42, fadeIn: 0.01 });
    for (let i = 0; i < 8; i++) f.spawn({ x: pos.x + rand(-0.05, 0.05), y: y + rand(0, 0.05), z: pos.z + rand(-0.05, 0.05), vx: rand(-0.9, 0.9), vy: rand(0.4, 1.6), vz: rand(-0.9, 0.9), drag: 3, life: rand(0.18, 0.38), s0: rand(0.2, 0.32), s1: 0.12, tile: FIRE.glow, r: 1.7, g: 0.62, b: 0.14, a: 0.7, fadeIn: 0.01 });
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2, v = rand(1.6, 5);
      f.spawn({ x: pos.x, y, z: pos.z, vx: Math.cos(a) * v, vy: rand(0.3, 2.6), vz: Math.sin(a) * v, drag: 2.2, grav: 4, life: rand(0.18, 0.5), s0: 0.022, s1: 0.006, stretch: 4, tile: FIRE.spark, r: 2.7, g: 1.3, b: 0.4, a: 1 });
    }
    const n = Math.round(8 * this.density) + 3;
    for (let i = 0; i < n; i++) {
      const w = rand(0.62, 0.86), a = Math.random() * Math.PI * 2, v = rand(0.2, 1.0);
      this.smoke.spawn({ x: pos.x, y, z: pos.z, vx: Math.cos(a) * v, vy: rand(0.4, 1.3), vz: Math.sin(a) * v, drag: 2.7, wind: 0.12, life: rand(2.6, 5), s0: 0.14, s1: rand(0.6, 1.15), tile: puff(), r: w, g: w, b: w, a: rand(0.5, 0.7), fadeIn: 0.02, vrot: rand(-0.4, 0.4) });
    }
  }

  update(dt: number, eye: THREE.Vector3) {
    // Projectiles
    let n = 0;
    for (const p of this.projectiles) {
      p.t += dt / p.dur;
      const a = p.phase === 0 ? p.from : p.to;
      const b = p.phase === 0 ? p.to : p.bounce;
      const arc = p.phase === 0 ? p.arc : 0.12;
      const t = Math.min(1, p.t);
      this.tmpV.lerpVectors(a, b, t);
      this.tmpV.y += Math.sin(t * Math.PI) * arc;
      p.trail += dt;
      if (p.grenade) {
        if (p.trail > 0.022) { p.trail = 0; this.fuse(this.tmpV); }
        if (p.t >= 1) {
          this.grenadeBurst(p.to);
          p.onImpact?.(p.to);
          continue;
        }
        this.tmpM.makeScale(GRENADE, GRENADE, GRENADE).setPosition(this.tmpV.x, this.tmpV.y + SHOT_R * GRENADE, this.tmpV.z);
        this.balls.setMatrixAt(n, this.tmpM);
        this.projectiles[n++] = p;
        continue;
      }
      if (p.trail > 0.02 && p.phase === 0) {
        p.trail = 0;
        this.smoke.spawn({ x: this.tmpV.x, y: this.tmpV.y, z: this.tmpV.z, life: 0.7, s0: 0.05, s1: 0.18, tile: puff(), r: 0.95, g: 0.95, b: 0.97, a: 0.26, drag: 1 });
      }
      if (p.t >= 1) {
        if (p.phase === 0) {
          this.impact(p.to, true, true);
          p.onImpact?.(p.to);
          p.phase = 1;
          p.t = 0;
          p.dur = 0.35;
        } else {
          this.impact(p.bounce, false, false);
          continue;
        }
      }
      this.tmpM.makeTranslation(this.tmpV.x, this.tmpV.y + SHOT_R, this.tmpV.z);
      this.balls.setMatrixAt(n, this.tmpM);
      this.projectiles[n++] = p;
    }
    this.projectiles.length = n;
    for (const h of this.held) {
      if (n >= MAX_BALLS) break;
      this.balls.setMatrixAt(n++, this.tmpM.makeScale(GRENADE, GRENADE, GRENADE).setPosition(h));
    }
    this.held.length = 0;
    this.balls.count = n;
    this.balls.visible = n > 0;
    this.balls.instanceMatrix.needsUpdate = true;
    this.flyRockets(dt);

    for (const l of this.lights) {
      if (l.t >= 1) { l.light.intensity = 0; continue; }
      l.t = Math.min(1, l.t + dt * l.fade);
      l.light.intensity = l.peak * Math.pow(1 - l.t, 2);
    }
    for (let i = 0; i < MAX_FLASHES; i++) this.flashes[i].w = clamp(this.flashes[i].w * Math.exp(-this.flashFade[i] * dt) - 0.02 * dt, 0, 9);

    this.smoke.update(dt, this.ground, eye);
    this.earth.update(dt, this.ground, eye);
    this.fire_.update(dt, this.ground, eye);
    this.trails.update(dt);
    this.foam_?.update(dt);
  }

  clear() {
    this.smoke.clear();
    this.earth.clear();
    this.fire_.clear();
    this.trails.clear();
    this.foam_?.clear();
    this.projectiles.length = 0;
    this.rockets.length = 0;
    this.balls.count = 0;
    this.craterCount = 0;
    this.craters.count = 0;
  }

  dispose() {
    this.group.removeFromParent();
    this.smoke.dispose();
    this.earth.dispose();
    this.fire_.dispose();
    this.trails.dispose();
    this.foam_?.dispose();
    if (this.rocketMesh) { this.rocketMesh.geometry.dispose(); (this.rocketMesh.material as THREE.Material).dispose(); }
    this.balls.geometry.dispose();
    (this.balls.material as THREE.Material).dispose();
    this.craters.geometry.dispose();
    const cm = this.craters.material as THREE.MeshStandardMaterial;
    cm.map?.dispose();
    cm.dispose();
  }
}
