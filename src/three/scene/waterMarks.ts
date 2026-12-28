import * as THREE from 'three';
import { WATER_LEVEL } from '../core/constants';
import { makeRng } from '../core/noise';

const MAX = 220;
/** The two pictures in the texture: a ring of foam, and a streak of broken water. */
const RING = 0, WASH = 1;

interface Mark {
  x: number; z: number; turn: number;
  /** Its width and length at first and at the end. */
  w0: number; w1: number; l0: number; l1: number;
  t: number; life: number; strength: number;
  tile: typeof RING | typeof WASH;
}

const foamTexture = () => {
  const S = 96, data = new Uint8Array(S * 2 * S * 4), rng = makeRng(77);
  const waves = Array.from({ length: 5 }, (_, i) => ({ n: 2 + i * 2, p: rng() * 6.28, a: 0.035 / (1 + i * 0.5) }));
  const spots = Array.from({ length: 150 }, () => ({ x: 0.1 + rng() * 0.8, y: 0.05 + rng() * 0.9, r: 0.015 + rng() ** 2 * 0.06, a: 0.25 + rng() * 0.6 }));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x + 0.5) / S, v = (y + 0.5) / S, a = Math.atan2(v - 0.5, u - 0.5), d = Math.hypot(u - 0.5, v - 0.5) * 2;
    const r = 0.78 + waves.reduce((s, w) => s + Math.sin(a * w.n + w.p) * w.a, 0), gap = 0.6 + 0.4 * Math.sin(a * 5 + 1.3) * Math.sin(a * 3);
    const ring = Math.exp(-(((d - r) / 0.1) ** 2)) * gap;
    let wash = 0;
    for (const s of spots) wash = Math.max(wash, s.a * Math.min(1, 1.6 - 1.6 * Math.hypot(u - s.x, (v - s.y) * 0.45) / s.r));
    const edge = Math.min(1, Math.min(u, 1 - u) * 6) * Math.min(1, Math.min(v, 1 - v) * 4);
    for (const [k, value] of [[RING, ring], [WASH, wash * edge]] as const) {
      const o = (y * S * 2 + x + k * S) * 4;
      data[o] = data[o + 1] = data[o + 2] = 255;
      data[o + 3] = Math.max(0, Math.min(1, value)) * 255;
    }
  }
  const tex = new THREE.DataTexture(data, S * 2, S, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
};

/** Foam on the river: the wash a boat leaves astern, and the rings where oars, shot and men go in. */
export class WaterMarks {
  readonly mesh: THREE.InstancedMesh;
  private list: Mark[] = [];
  private look = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2).setUsage(THREE.DynamicDrawUsage);
  private tex = foamTexture();
  private m = new THREE.Matrix4();

  constructor() {
    const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat = new THREE.MeshLambertMaterial({ color: '#e6eeea', map: this.tex, transparent: true, depthWrite: false });
    geo.setAttribute('aLook', this.look);
    mat.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aLook;\nvarying float vStrength;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((vMapUv.x + aLook.y) * 0.5, vMapUv.y);\nvStrength = aLook.x;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vStrength;')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vStrength;');
    };
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    // Over the water, which blends with the river's bed.
    this.mesh.renderOrder = 3;
    this.mesh.visible = false;
    this.mesh.count = 0;
  }

  private add(m: Omit<Mark, 't'>) {
    if (this.list.length >= MAX) this.list.shift();
    this.list.push({ ...m, t: 0 });
  }

  /** A ring spreading until it is `size` across. */
  ring(x: number, z: number, size: number, life: number, strength = 0.45) {
    this.add({ x, z, turn: Math.random() * 6.28, w0: size * 0.25, w1: size, l0: size * 0.25, l1: size, life, strength, tile: RING });
  }

  /** Broken water lying along a heading. */
  wash(x: number, z: number, heading: number, width: number, length: number, life: number, strength: number) {
    this.add({ x, z, turn: heading, w0: width * 0.45, w1: width, l0: length * 0.8, l1: length, life, strength, tile: WASH });
  }

  update(dt: number) {
    let n = 0;
    for (const m of this.list) {
      m.t += dt / m.life;
      if (m.t >= 1) continue;
      const k = 1 - (1 - m.t) ** 2, w = m.w0 + (m.w1 - m.w0) * k, l = m.l0 + (m.l1 - m.l0) * k, c = Math.cos(m.turn), s = Math.sin(m.turn);
      this.m.set(c * w, 0, s * l, m.x, 0, 1, 0, WATER_LEVEL + 0.005, -s * w, 0, c * l, m.z, 0, 0, 0, 1);
      this.mesh.setMatrixAt(n, this.m);
      this.look.setXY(n, m.strength * Math.min(1, m.t * 12) * (1 - m.t), m.tile);
      this.list[n++] = m;
    }
    this.list.length = n;
    this.mesh.count = n;
    this.mesh.visible = n > 0;
    if (!n) return;
    this.mesh.instanceMatrix.needsUpdate = this.look.needsUpdate = true;
  }

  clear() {
    this.list.length = 0;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
    this.tex.dispose();
  }
}
