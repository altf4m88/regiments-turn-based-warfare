import * as THREE from 'three';
import { WATER_LEVEL, WIND, clamp } from '../core/constants';
import { makeRng } from '../core/noise';
import { SUN_DIR } from '../world/environment';

export type Ground = (x: number, z: number) => number;

export interface Particle {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  life: number; max: number;
  /** Size at birth and at the end. */
  s0: number; s1: number;
  r: number; g: number; b: number; a: number;
  rot: number; vrot: number;
  drag: number; grav: number; wind: number;
  fadeIn: number;
  /** Which picture in the atlas. */
  tile: number;
  /** Drawn out along its direction of travel by this many times its width (0 = a round sprite). */
  stretch: number;
  /** Comes to rest on the ground. */
  land: boolean;
}

/** Four pictures share each texture, in a 2 × 2 grid. */
export const SMOKE_TILES = 4;
export const FIRE = { glow: 0, star: 1, tongue: 2, spark: 3 } as const;
export const EARTH = { clod: 0, chip: 1, grass: 2, splinter: 3 } as const;

/**
 * Smoke puffs: billowing noise shaped into four different clouds. Red and green hold the
 * direction each point of the cloud faces, blue its inner shading, alpha its thickness.
 */
const smokeTexture = () => {
  const T = 128, S = T * 2;
  const data = new Uint8Array(S * S * 4);
  const h = new Float32Array(T * T);
  for (let q = 0; q < 4; q++) {
    const rng = makeRng(400 + q * 13);
    const octs = [4, 8, 16, 32].map(c => ({ c, lat: Array.from({ length: (c + 1) * (c + 1) }, () => rng()) }));
    const lobes = Array.from({ length: 7 }, () => { const a = rng() * 6.283, d = 0.1 + rng() * 0.2; return [0.5 + Math.cos(a) * d, 0.5 + Math.sin(a) * d, 0.14 + rng() * 0.13]; });
    lobes.push([0.5, 0.5, 0.26]);
    const fbm = (u: number, v: number) => {
      let s = 0, amp = 0.55;
      for (const { c, lat } of octs) {
        const x = u * c, y = v * c, i = Math.min(c - 1, Math.floor(x)), j = Math.min(c - 1, Math.floor(y));
        const tx = x - i, ty = y - j, wx = tx * tx * (3 - 2 * tx), wy = ty * ty * (3 - 2 * ty), k = j * (c + 1) + i;
        s += amp * ((lat[k] * (1 - wx) + lat[k + 1] * wx) * (1 - wy) + (lat[k + c + 1] * (1 - wx) + lat[k + c + 2] * wx) * wy);
        amp *= 0.5;
      }
      return s;
    };
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const u = (x + 0.5) / T, v = (y + 0.5) / T;
      let body = 0;
      for (const [lx, ly, lr] of lobes) { const d = Math.hypot(u - lx, v - ly) / lr; if (d < 1) body = Math.max(body, Math.sqrt(1 - d * d) * lr * 3.2); }
      const n = fbm(u, v);
      const edge = clamp((0.5 - Math.hypot(u - 0.5, v - 0.5)) * 9, 0, 1);
      h[y * T + x] = clamp(body * (0.45 + n * 1.05) - 0.1, 0, 1.4) * edge;
    }
    const ox = (q % 2) * T, oy = Math.floor(q / 2) * T;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const at = (i: number, j: number) => h[clamp(j, 0, T - 1) * T + clamp(i, 0, T - 1)];
      const o = ((oy + y) * S + ox + x) * 4;
      data[o] = clamp(0.5 + (at(x - 2, y) - at(x + 2, y)) * 1.5, 0, 1) * 255;
      data[o + 1] = clamp(0.5 + (at(x, y - 2) - at(x, y + 2)) * 1.5, 0, 1) * 255;
      data[o + 2] = clamp(0.35 + at(x, y) * 0.65, 0, 1) * 255;
      data[o + 3] = clamp(Math.pow(at(x, y), 0.85) * 0.95, 0, 1) * 255;
    }
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
};

const paintAtlas = (draw: ((g: CanvasRenderingContext2D, s: number) => void)[], size = 128) => {
  const c = document.createElement('canvas');
  c.width = c.height = size * 2;
  const g = c.getContext('2d')!;
  draw.forEach((fn, i) => {
    g.save();
    // Canvas rows run down and texture rows run up, so the first row of tiles goes at the bottom.
    g.translate((i % 2) * size, (1 - Math.floor(i / 2)) * size);
    g.beginPath(); g.rect(0, 0, size, size); g.clip();
    fn(g, size);
    g.restore();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
};

const radial = (g: CanvasRenderingContext2D, s: number, stops: [number, number][], cx = 0.5, cy = 0.5, r = 0.5) => {
  const gr = g.createRadialGradient(cx * s, cy * s, 0, cx * s, cy * s, r * s);
  for (const [k, a] of stops) gr.addColorStop(k, `rgba(255,255,255,${a})`);
  g.fillStyle = gr;
  g.fillRect(0, 0, s, s);
};

const fireTexture = () => paintAtlas([
  (g, s) => radial(g, s, [[0, 1], [0.18, 0.72], [0.5, 0.2], [1, 0]]),
  (g, s) => {
    // A ragged burst: uneven spikes about a hot centre.
    const rng = makeRng(77);
    radial(g, s, [[0, 1], [0.14, 0.9], [0.4, 0.18], [1, 0]]);
    g.translate(s / 2, s / 2);
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2 + rng() * 0.3, len = s * (0.2 + rng() * 0.28), w = s * (0.018 + rng() * 0.03);
      const gr = g.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(Math.cos(a) * len, Math.sin(a) * len); g.lineTo(-Math.sin(a) * w, Math.cos(a) * w); g.lineTo(Math.sin(a) * w, -Math.cos(a) * w); g.fill();
    }
  },
  (g, s) => {
    // A tongue of flame, muzzle on the left.
    const rng = makeRng(91);
    for (let i = 0; i < 26; i++) {
      const t = i / 25, x = s * (0.05 + t * 0.86), r = s * (0.05 + Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.75) * 0.17) * (1 - t * 0.45) * (0.85 + rng() * 0.3);
      const y = s * (0.5 + (rng() - 0.5) * 0.16 * t);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(255,255,255,${0.62 * (1 - t * 0.72)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    }
  },
  (g, s) => {
    // A streak, bright at its head on the right.
    for (let i = 0; i < 40; i++) {
      const t = i / 39, x = s * (0.05 + t * 0.87), r = s * (0.05 + t * 0.1);
      const gr = g.createRadialGradient(x, s / 2, 0, x, s / 2, r);
      gr.addColorStop(0, `rgba(255,255,255,${0.1 + t * 0.32})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    }
  },
]);

const earthTexture = () => {
  const lump = (seed: number, n: number, sx: number, sy: number) => (g: CanvasRenderingContext2D, s: number) => {
    const rng = makeRng(seed);
    const pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, r = 0.3 + rng() * 0.17; return [s * (0.5 + Math.cos(a) * r * sx), s * (0.5 + Math.sin(a) * r * sy)]; });
    const trace = () => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
    trace(); g.fillStyle = 'rgb(150,150,150)'; g.fill();
    g.save(); trace(); g.clip();
    const gr = g.createLinearGradient(0, s * 0.1, 0, s * 0.9);
    gr.addColorStop(0, 'rgba(255,255,255,0.75)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${rng() < 0.5 ? '0,0,0' : '255,255,255'},0.16)`; g.beginPath(); g.arc(rng() * s, rng() * s, s * (0.03 + rng() * 0.07), 0, 7); g.fill(); }
    g.restore();
  };
  return paintAtlas([
    lump(5, 9, 1, 0.95),
    lump(6, 6, 1, 0.7),
    (g, s) => { g.strokeStyle = 'rgb(235,235,235)'; g.lineCap = 'round'; const rng = makeRng(8); for (let i = 0; i < 6; i++) { g.lineWidth = s * 0.045; g.beginPath(); g.moveTo(s * 0.5, s * 0.85); g.quadraticCurveTo(s * (0.35 + rng() * 0.3), s * 0.5, s * (0.15 + rng() * 0.7), s * (0.1 + rng() * 0.25)); g.stroke(); } },
    (g, s) => { g.fillStyle = 'rgb(225,225,225)'; g.beginPath(); g.moveTo(s * 0.06, s * 0.5); g.lineTo(s * 0.3, s * 0.4); g.lineTo(s * 0.94, s * 0.48); g.lineTo(s * 0.35, s * 0.6); g.fill(); },
  ], 64);
};

/** Where recent flashes were and how bright they still are: they light the smoke around them. */
export const MAX_FLASHES = 6;

export type PoolKind = 'smoke' | 'fire' | 'earth';

const VERTEX = /* glsl */ `
  attribute vec3 iPos;
  attribute vec4 iCol;
  attribute vec4 iShape;  // size, rotation, tile, stretch (for smoke, minus its age)
  attribute vec4 iMove;   // velocity, ground height beneath
  varying vec2 vUv;
  varying vec4 vCol;
  #ifdef SMOKE
    uniform vec3 uSun;
    uniform vec4 uFlash[${MAX_FLASHES}];
    varying vec3 vSun;
    varying float vGlow;
    varying float vAbove;
    varying float vSize;
    varying float vAge;
    varying vec2 vTurn;
  #endif
  #include <fog_pars_vertex>
  void main() {
    vec2 tile = vec2(mod(iShape.z, 2.0), floor(iShape.z * 0.5 + 0.01));
    vUv = (uv * 0.96 + 0.02 + tile) * 0.5;
    vCol = iCol;
    vec4 mvPosition = modelViewMatrix * vec4(iPos, 1.0);
    vec2 p = position.xy * iShape.x;
    if (iShape.w > 0.0) {
      // Drawn out along the way it flies, shorter when flying towards or away from the eye.
      vec3 v = (viewMatrix * vec4(iMove.xyz, 0.0)).xyz;
      float len = max(length(v), 1e-4);
      vec2 d = length(v.xy) > 1e-4 ? normalize(v.xy) : vec2(1.0, 0.0);
      p.x *= 1.0 + (iShape.w - 1.0) * clamp(length(v.xy) / len, 0.12, 1.0);
      p = d * p.x + vec2(-d.y, d.x) * p.y;
    } else {
      float c = cos(iShape.y), s = sin(iShape.y);
      p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
      #ifdef SMOKE
        vTurn = vec2(c, s);
      #endif
    }
    mvPosition.xy += p;
    #ifdef SMOKE
      vSun = normalize((viewMatrix * vec4(uSun, 0.0)).xyz);
      vGlow = 0.0;
      for (int i = 0; i < ${MAX_FLASHES}; i++) {
        vec3 q = uFlash[i].xyz - iPos;
        vGlow += uFlash[i].w / (1.0 + dot(q, q) * 2.6);
      }
      vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
      vAbove = iPos.y + dot(vec3(p, 0.0), up) - iMove.w;
      vSize = iShape.x;
      vAge = -iShape.w;
      // Thin out right in front of the eye.
      vCol.a *= smoothstep(0.4, 1.6, -mvPosition.z);
    #endif
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  varying vec2 vUv;
  varying vec4 vCol;
  #ifdef SMOKE
    varying vec3 vSun;
    varying float vGlow;
    varying float vAbove;
    varying float vSize;
    varying float vAge;
    varying vec2 vTurn;
  #endif
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    vec4 t = texture2D(uMap, vUv);
    float a = vCol.a * t.a;
    #ifdef SMOKE
      // Settle softly onto the ground instead of cutting into it.
      a *= smoothstep(-0.02, min(0.24, vSize * 0.45), vAbove);
      // As it ages the cloud frays, its thin parts going first.
      a *= clamp((t.a - vAge * 0.5) / (max(t.a, 0.01) * (1.0 - vAge * 0.5)), 0.0, 1.0);
      if (a < 0.003) discard;
      vec2 n2 = t.rg * 2.0 - 1.0;
      n2 = vec2(vTurn.x * n2.x - vTurn.y * n2.y, vTurn.y * n2.x + vTurn.x * n2.y);
      vec3 n = normalize(vec3(n2, 0.55));
      float lit = smoothstep(0.08, 0.95, dot(n, vSun) * 0.5 + 0.5);
      // The bank as a whole is lit from above and grey underneath.
      lit *= mix(0.5, 1.0, smoothstep(0.02, 0.62, vAbove));
      vec3 shade = mix(vec3(0.27, 0.31, 0.38), vec3(1.0, 0.95, 0.86), lit * (0.4 + 0.6 * t.b));
      vec3 col = vCol.rgb * shade + vec3(1.0, 0.5, 0.16) * vGlow * (0.4 + 0.6 * t.b);
      gl_FragColor = vec4(col, a);
    #else
      if (a < 0.004) discard;
      gl_FragColor = vec4(vCol.rgb * t.rgb, a);
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

/** One kind of particle, simulated on the CPU and drawn as instanced quads. */
export class ParticlePool {
  readonly mesh: THREE.Mesh;
  private list: Particle[] = [];
  private order: number[] = [];
  private depth: Float32Array;
  private pos: Float32Array;
  private col: Float32Array;
  private shape: Float32Array;
  private move: Float32Array;
  private geo: THREE.InstancedBufferGeometry;
  private mat: THREE.ShaderMaterial;
  private tex: THREE.Texture;

  constructor(private kind: PoolKind, private max: number, renderOrder: number, flashes?: THREE.Vector4[]) {
    this.tex = kind === 'smoke' ? smokeTexture() : kind === 'fire' ? fireTexture() : earthTexture();
    const base = new THREE.PlaneGeometry(1, 1);
    this.geo = new THREE.InstancedBufferGeometry();
    this.geo.index = base.index;
    this.geo.setAttribute('position', base.getAttribute('position'));
    this.geo.setAttribute('uv', base.getAttribute('uv'));
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 4);
    this.shape = new Float32Array(max * 4);
    this.move = new Float32Array(max * 4);
    this.depth = new Float32Array(max);
    for (const [name, a, n] of [['iPos', this.pos, 3], ['iCol', this.col, 4], ['iShape', this.shape, 4], ['iMove', this.move, 4]] as const) {
      this.geo.setAttribute(name, new THREE.InstancedBufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
    }
    this.geo.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: kind !== 'fire',
      blending: kind === 'fire' ? THREE.AdditiveBlending : THREE.NormalBlending,
      defines: kind === 'smoke' ? { SMOKE: 1 } : {},
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uMap: { value: this.tex }, uSun: { value: SUN_DIR }, uFlash: { value: flashes ?? [] } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = renderOrder;
  }

  get count() {
    return this.list.length;
  }

  spawn(p: Partial<Particle> & { x: number; y: number; z: number }) {
    if (this.list.length >= this.max) this.list.shift();
    const life = p.life ?? 1;
    this.list.push({
      vx: 0, vy: 0, vz: 0, s0: 0.1, s1: 0.1, r: 1, g: 1, b: 1, a: 1,
      rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 0.6,
      drag: 1, grav: 0, wind: 0, fadeIn: 0.05, land: false, tile: 0, stretch: 0,
      ...p,
      life, max: life,
    });
  }

  update(dt: number, ground: Ground, eye: THREE.Vector3) {
    const list = this.list;
    let n = 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      const d = Math.exp(-p.drag * dt);
      p.vx = p.vx * d + WIND.x * p.wind * dt;
      p.vz = p.vz * d + WIND.z * p.wind * dt;
      p.vy = p.vy * d - p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rot += p.vrot * dt;
      if (p.land) {
        const gy = ground(p.x, p.z);
        // What falls in the river is gone.
        if (p.y < gy && gy === WATER_LEVEL) continue;
        if (p.y < gy) { p.y = gy; p.vx *= 0.3; p.vz *= 0.3; p.vy = Math.abs(p.vy) > 0.6 ? -p.vy * 0.25 : 0; p.vrot *= 0.4; if (p.vy === 0) p.grav = 0; }
      }
      list[n++] = p;
    }
    list.length = n;

    // Smoke blends over what is behind it, so it is drawn from the back forwards.
    const order = this.order;
    order.length = n;
    for (let i = 0; i < n; i++) order[i] = i;
    if (this.kind === 'smoke') {
      for (let i = 0; i < n; i++) { const p = list[i]; this.depth[i] = (p.x - eye.x) ** 2 + (p.y - eye.y) ** 2 + (p.z - eye.z) ** 2; }
      order.sort((a, b) => this.depth[b] - this.depth[a]);
    }
    for (let j = 0; j < n; j++) {
      const p = list[order[j]];
      const t = 1 - p.life / p.max;
      const size = p.s0 + (p.s1 - p.s0) * (1 - (1 - t) * (1 - t));
      const fade = clamp(t / p.fadeIn, 0, 1) * Math.pow(1 - t, this.kind === 'smoke' ? 0.95 : 1.4);
      this.pos[j * 3] = p.x; this.pos[j * 3 + 1] = p.y; this.pos[j * 3 + 2] = p.z;
      this.col[j * 4] = p.r; this.col[j * 4 + 1] = p.g; this.col[j * 4 + 2] = p.b; this.col[j * 4 + 3] = p.a * (this.kind === 'earth' ? clamp((1 - t) * 5, 0, 1) : fade);
      this.shape[j * 4] = size; this.shape[j * 4 + 1] = p.rot; this.shape[j * 4 + 2] = p.tile; this.shape[j * 4 + 3] = this.kind === 'smoke' ? -t : p.stretch;
      this.move[j * 4] = p.vx; this.move[j * 4 + 1] = p.vy; this.move[j * 4 + 2] = p.vz;
      this.move[j * 4 + 3] = this.kind === 'smoke' ? ground(p.x, p.z) : 0;
    }
    this.geo.instanceCount = n;
    this.mesh.visible = n > 0;
    if (n) for (const name of ['iPos', 'iCol', 'iShape', 'iMove']) {
      const a = this.geo.getAttribute(name) as THREE.InstancedBufferAttribute;
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * a.itemSize);
      a.needsUpdate = true;
    }
  }

  clear() {
    this.list.length = 0;
    this.geo.instanceCount = 0;
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
    this.tex.dispose();
  }
}

const TRAILS = 40, POINTS = 24, TRAIL_LIFE = 0.13;
/** Points drawn between one frame's blade and the next, so a fast cut is an arc and not a polygon. */
const BETWEEN = 4;

/** From `p` to `r`, leaving `p` in the direction it was already travelling from `o`. */
const curve = (o: THREE.Vector3, p: THREE.Vector3, r: THREE.Vector3, k: number) => {
  const h = k * k * (3 - 2 * k), m = k * (1 - k) * (1 - k) * 0.5;
  return p.clone().multiplyScalar(1 - h + m).addScaledVector(r, h).addScaledVector(o, -m);
};

interface Trail { key: string; pts: { a: THREE.Vector3; b: THREE.Vector3; t: number }[] }

/** The gleam a blade leaves in the air as it is swung. */
export class BladeTrails {
  readonly mesh: THREE.Mesh;
  private trails: Trail[] = [];
  private pos = new Float32Array(TRAILS * POINTS * 2 * 3);
  private alpha = new Float32Array(TRAILS * POINTS * 2);
  private geo = new THREE.BufferGeometry();
  private mat: THREE.ShaderMaterial;

  constructor(renderOrder: number) {
    const idx: number[] = [];
    for (let t = 0; t < TRAILS; t++) for (let i = 0; i < POINTS - 1; i++) {
      const o = (t * POINTS + i) * 2;
      idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
    this.geo.setIndex(idx);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aAlpha; varying float vA; void main() { vA = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float vA; void main() { gl_FragColor = vec4(vec3(0.86, 0.93, 1.0) * 1.5, vA * vA * 0.7);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = renderOrder;
  }

  /** Adds where a blade is now (from part-way along it, `a`, to its point, `b`). */
  push(key: string, a: THREE.Vector3, b: THREE.Vector3) {
    let t = this.trails.find(x => x.key === key);
    if (!t) {
      if (this.trails.length >= TRAILS) this.trails.shift();
      t = { key, pts: [] };
      this.trails.push(t);
    }
    const p = t.pts[0], q = t.pts[Math.min(BETWEEN, t.pts.length - 1)];
    if (p && p.b.distanceToSquared(b) > 1e-5) {
      for (let i = 1; i < BETWEEN; i++) {
        const k = i / BETWEEN;
        t.pts.unshift({ a: curve(q.a, p.a, a, k), b: curve(q.b, p.b, b, k), t: 0 });
      }
    }
    t.pts.unshift({ a: a.clone(), b: b.clone(), t: 0 });
    if (t.pts.length > POINTS) t.pts.length = POINTS;
  }

  update(dt: number) {
    for (const t of this.trails) {
      for (const p of t.pts) p.t += dt;
      while (t.pts.length && t.pts[t.pts.length - 1].t > TRAIL_LIFE) t.pts.pop();
    }
    this.trails = this.trails.filter(t => t.pts.length);
    this.mesh.visible = this.trails.length > 0;
    if (!this.trails.length) return;
    this.alpha.fill(0);
    this.trails.forEach((t, k) => {
      for (let i = 0; i < POINTS; i++) {
        const p = t.pts[Math.min(i, t.pts.length - 1)], o = (k * POINTS + i) * 2;
        p.a.toArray(this.pos, o * 3);
        p.b.toArray(this.pos, (o + 1) * 3);
        // Fades along the cut as well as with time, and to nothing towards the hilt.
        const fade = i < t.pts.length ? Math.max(0, 1 - p.t / TRAIL_LIFE) * (1 - i / t.pts.length) : 0;
        this.alpha[o] = 0;
        this.alpha[o + 1] = fade;
      }
    });
    this.geo.setDrawRange(0, this.trails.length * (POINTS - 1) * 6);
    this.geo.getAttribute('position').needsUpdate = true;
    this.geo.getAttribute('aAlpha').needsUpdate = true;
  }

  clear() {
    this.trails.length = 0;
    this.mesh.visible = false;
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}
