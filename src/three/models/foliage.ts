import * as THREE from 'three';
import { GeoBuilder, Lod, V3 } from '../core/GeoBuilder';
import { hash2, makeRng } from '../core/noise';

/*
 * Trees, bushes and grass. A tree is two models that stand together: its wood, with a dark
 * mass of inner foliage, and its leaves, sprays of them on small cards all round the crown.
 */

/** Four sprays of leaves share a texture: broad leaves, a fir bough, small leaves, a bramble. */
const SPRAY = { broad: 0, fir: 1, small: 2, bramble: 3 } as const;

let leafTex: THREE.CanvasTexture | null = null;
const leafTexture = () => {
  if (leafTex) return leafTex;
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S * 2;
  const g = c.getContext('2d')!;
  const rng = makeRng(808);
  const tone = (v: number) => { const k = Math.round(Math.max(0, Math.min(255, v))); return `rgb(${k},${k},${Math.round(k * 0.92)})`; };
  const leaf = (x: number, y: number, a: number, len: number, w: number, v: number) => {
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = tone(v);
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.3, -w, len * 0.75, -w * 0.8, len, 0); g.bezierCurveTo(len * 0.75, w * 0.8, len * 0.3, w, 0, 0); g.fill();
    g.strokeStyle = tone(v * 0.78); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.92, 0); g.stroke();
    g.restore();
  };
  const tile = (k: number, draw: () => void) => { g.save(); g.translate((k % 2) * S, (1 - Math.floor(k / 2)) * S); g.beginPath(); g.rect(4, 4, S - 8, S - 8); g.clip(); draw(); g.restore(); };
  const spray = (n: number, len: number, w: number, reach: number) => () => {
    for (let i = 0; i < n; i++) {
      // Darker leaves behind, bright ones on top.
      const a = rng() * 6.283, d = Math.sqrt(rng()) * reach * S * (1 - i / n * 0.25);
      leaf(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, a + (rng() - 0.5) * 1.7, len * (0.75 + rng() * 0.5), w * (0.8 + rng() * 0.4), 95 + (i / n) * 105 + rng() * 45);
    }
  };
  tile(SPRAY.broad, spray(95, 44, 13, 0.36));
  tile(SPRAY.small, spray(190, 24, 7.5, 0.38));
  tile(SPRAY.bramble, spray(130, 32, 10, 0.37));
  tile(SPRAY.fir, () => {
    // A bough from its root (bottom) to its tip (top), needles raked forwards.
    const twig = (x0: number, y0: number, a: number, len: number) => {
      g.strokeStyle = tone(88); g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * len, y0 + Math.sin(a) * len); g.stroke();
      for (let t = 0; t < 1; t += 5 / len) for (const s of [-1, 1]) {
        const l = 17 * (1 - t * 0.55), b = a + s * (0.75 + rng() * 0.3), x = x0 + Math.cos(a) * len * t, y = y0 + Math.sin(a) * len * t;
        g.strokeStyle = tone(105 + rng() * 105); g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke();
      }
    };
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const t = 0.06 + i * 0.1; twig(S / 2, S * (0.97 - t * 0.9), -Math.PI / 2 + s * 0.98, S * 0.42 * (1 - t * 0.72)); }
    twig(S / 2, S * 0.97, -Math.PI / 2, S * 0.9);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  leafTex = t;
  return t;
};

/** Shared clock for everything the wind moves. */
export const swayUniforms = { uTime: { value: 0 } };

const SWAY = /* glsl */ `
  #ifdef USE_INSTANCING
    vec2 ip = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
  #else
    vec2 ip = vec2(0.0);
  #endif
`;

/** Leaves: cut out of their texture, lit as part of a rounded crown, and stirred by the wind. */
export const makeLeafMaterial = () => {
  const m = new THREE.MeshStandardMaterial({ map: leafTexture(), vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.82, metalness: 0 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = swayUniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
        ${SWAY}
        float sw = max(position.y - 0.25, 0.0);
        float gust = sin(uTime * 1.2 + ip.x * 0.55 + ip.y * 0.3) * 0.6 + 0.5;
        transformed.x += gust * 0.032 * sw + sin(uTime * 3.4 + position.y * 9.0 + position.x * 13.0 + ip.x) * 0.006;
        transformed.z += cos(uTime * 1.0 + ip.y * 0.6) * 0.018 * sw + sin(uTime * 2.9 + position.z * 15.0 + ip.y) * 0.006;
        transformed.y += sin(uTime * 3.1 + position.x * 17.0 + position.z * 11.0) * 0.004;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_fragment>', /* glsl */ `#include <map_fragment>
        // Mip-mapping eats away at cut-outs far off; thicken them to keep the crown full.
        { vec2 dx = dFdx(vMapUv) * 512.0, dy = dFdy(vMapUv) * 512.0; diffuseColor.a *= 1.0 + 0.3 * max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = clamp(diffuseColor.rgb, 0.0, 1.0);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);\nnonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
        // Sun coming through the leaves from behind.
        { vec3 L = normalize((viewMatrix * vec4(-0.55, 0.62, 0.42, 0.0)).xyz); float through = max(0.0, dot(normalize(-vViewPosition), L)); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.1, 1.15, 0.5) * (0.05 + pow(through, 3.0) * 0.35); }`);
  };
  m.customProgramCacheKey = () => 'leaves';
  return m;
};

/** Collects leaf cards into one geometry. */
class Cards {
  private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private uv: number[] = []; private idx: number[] = [];

  /** A square card at `c` spanned by half-axes `x` and `y`, shaded as if its surface faced `n`. */
  add(c: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, n: (p: THREE.Vector3) => THREE.Vector3, spray: number, color: THREE.Color, dim = 1) {
    const o = this.pos.length / 3, u0 = (spray % 2) * 0.5, v0 = Math.floor(spray / 2) * 0.5;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const p = c.clone().addScaledVector(x, i).addScaledVector(y, j), q = n(p), k = j < 0 ? dim : 1;
      this.pos.push(p.x, p.y, p.z); this.nor.push(q.x, q.y, q.z); this.col.push(color.r * k, color.g * k, color.b * k);
      this.uv.push(u0 + (i + 1) * 0.25 * 0.97 + 0.0075, v0 + (j + 1) * 0.25 * 0.97 + 0.0075);
    }
    this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

type Lobe = [number, number, number, number];

const crown = (lobes: Lobe[], perLobe: number, size: number, spray: number, lo: string, hi: string, seed: number, stretch = 1) => {
  const cards = new Cards(), rng = makeRng(seed);
  const top = Math.max(...lobes.map(l => l[1] + l[3])), bottom = Math.min(...lobes.map(l => l[1] - l[3]));
  const mid = new THREE.Vector3(0, bottom + (top - bottom) * 0.4, 0);
  const A = new THREE.Color(lo), B = new THREE.Color(hi), c = new THREE.Color();
  const up = new THREE.Vector3(0, 1, 0);
  for (const [lx, ly, lz, r] of lobes) {
    const n = Math.max(3, Math.round(perLobe * (r / 0.22) ** 2));
    const spin = rng() * 6.28;
    for (let i = 0; i < n; i++) {
      const y = 1 - ((i + 0.5) / n) * 1.86, s = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + spin;
      const out = new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s);
      const p = new THREE.Vector3(lx + out.x * r * 0.86, ly + out.y * r * 0.86 * stretch, lz + out.z * r * 0.86);
      // Cards face outwards, tipped at random so no edge lines up.
      const f = out.clone().add(new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(1.1)).normalize();
      const x = new THREE.Vector3().crossVectors(Math.abs(f.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : up, f).normalize();
      const yv = new THREE.Vector3().crossVectors(f, x);
      const t = rng() * 6.28, k = size * (0.82 + rng() * 0.4), ct = Math.cos(t) * k, st = Math.sin(t) * k;
      const X = x.clone().multiplyScalar(ct).addScaledVector(yv, st), Y = x.clone().multiplyScalar(-st).addScaledVector(yv, ct);
      const h = (p.y - bottom) / (top - bottom);
      c.copy(A).lerp(B, Math.min(1, Math.max(0, h * 0.75 + out.y * 0.22 + rng() * 0.22 - 0.05)));
      cards.add(p, X, Y, q => q.clone().sub(mid).normalize().multiplyScalar(0.75).add(out.clone().multiplyScalar(0.6)).add(new THREE.Vector3(0, 0.22, 0)).normalize(), spray, c);
    }
  }
  return cards.build();
};

const OAK: Lobe[] = [[0, 0.83, 0, 0.27], [0.2, 0.71, 0.07, 0.2], [-0.19, 0.73, -0.08, 0.2], [0.05, 0.7, -0.2, 0.19], [-0.07, 1.0, 0.05, 0.19], [-0.06, 0.69, 0.2, 0.18], [0.13, 0.93, -0.06, 0.18]];
const POPLAR: Lobe[] = [[0, 0.44, 0, 0.12], [0.01, 0.64, 0.01, 0.145], [0, 0.85, 0, 0.14], [0.01, 1.05, 0, 0.12], [0, 1.23, 0, 0.095], [0, 1.38, 0, 0.065]];
const BUSH: Lobe[] = [[0, 0.075, 0, 0.115], [0.095, 0.06, 0.03, 0.085], [-0.085, 0.055, -0.03, 0.085], [0.0, 0.055, 0.09, 0.075]];

/** The dark inside of a crown. The leaves hide its shape, so it is as plain as can be. */
const mass = (b: GeoBuilder, lobes: Lobe[], k: number, color: string, stretch = 1) => {
  b.surf('leaves');
  for (const [x, y, z, r] of lobes) b.ball(1, color, { p: [x, y, z], s: [r * k * 1.08, r * k * stretch * 1.08, r * k * 1.08] }, 0);
};

const limb = (b: GeoBuilder, pts: V3[], r0: number, r1: number, seg = 7) => {
  b.surf('wood').loft(pts.map((c, i) => ({ c, a: r0 + (r1 - r0) * (i / (pts.length - 1)), b: r0 + (r1 - r0) * (i / (pts.length - 1)) })), seg, '#6a5138', { ref: [1, 0, 0.3], caps: 'end' });
};

/** `near` for trees by the battlefield; the distant countryside gets simpler ones. */
export const oakWood = (near: boolean) => {
  const b = new GeoBuilder((near ? 0 : 1) as Lod);
  if (near) limb(b, [[0, -0.06, 0], [0, 0.02, 0], [0.008, 0.14, 0], [-0.004, 0.32, 0.004], [0.004, 0.55, 0]], 0.066, 0.03, 8);
  else limb(b, [[0, -0.06, 0], [0.004, 0.55, 0]], 0.066, 0.034, 5);
  if (near) {
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.28 + 0.4; b.surf('wood').loft([{ c: [Math.cos(a) * 0.032, 0.05, Math.sin(a) * 0.032], a: 0.018, b: 0.024 }, { c: [Math.cos(a) * 0.085, -0.02, Math.sin(a) * 0.085], a: 0.009, b: 0.01 }], 4, '#5f4932', { ref: [0, 1, 0], caps: true }); }
    limb(b, [[0, 0.36, 0], [0.07, 0.49, 0.025], [0.15, 0.62, 0.05]], 0.024, 0.011, 5);
    limb(b, [[0, 0.38, 0], [-0.07, 0.52, -0.03], [-0.14, 0.64, -0.06]], 0.023, 0.011, 5);
    limb(b, [[0, 0.42, 0], [0.02, 0.54, -0.08], [0.04, 0.62, -0.15]], 0.019, 0.009, 5);
  }
  mass(b, near ? OAK : OAK.slice(0, 4), near ? 0.72 : 0.84, '#3f5a26');
  b.shade((_x, y, _z, _nx, ny) => (0.75 + 0.25 * ny) * (y > 0.45 && y < 0.65 ? 0.75 : 1));
  return b.build();
};
export const oakLeaves = (near: boolean) => crown(near ? OAK : OAK.slice(0, 6), near ? 15 : 6, near ? 0.098 : 0.15, SPRAY.broad, '#668638', '#b2cc63', 31);

export const poplarWood = (near: boolean) => {
  const b = new GeoBuilder((near ? 0 : 1) as Lod);
  limb(b, [[0, -0.05, 0], [0.004, 0.5, 0]], 0.04, 0.02, near ? 7 : 5);
  mass(b, near ? POPLAR : POPLAR.filter((_, i) => i % 2 === 0 || i === 1), 0.66, '#425b27', 1.25);
  b.shade((_x, _y, _z, _nx, ny) => 0.78 + 0.22 * ny);
  return b.build();
};
export const poplarLeaves = (near: boolean) => crown(POPLAR, near ? 24 : 9, near ? 0.07 : 0.105, SPRAY.small, '#6d8b3b', '#b0cb68', 32, 1.2);

export const bushWood = () => {
  const b = new GeoBuilder(1);
  mass(b, BUSH, 0.74, '#405a27');
  b.shade((_x, y, _z, _nx, ny) => (0.7 + 0.3 * ny) * (y < 0.03 ? 0.7 : 1));
  return b.build();
};
export const bushLeaves = () => crown(BUSH, 26, 0.052, SPRAY.bramble, '#628239', '#a9c35e', 33);

export const firWood = (near: boolean) => {
  const b = new GeoBuilder((near ? 0 : 1) as Lod);
  limb(b, [[0, -0.05, 0], [0, near ? 0.9 : 0.5, 0]], 0.045, 0.012, near ? 7 : 5);
  b.surf('leaves');
  const cones = near ? 4 : 3;
  for (let i = 0; i < cones; i++) { const t = i / (cones - 1); b.cone(0.165 - t * 0.105, near ? 0.4 - t * 0.08 : 0.5, near ? 7 : 5, '#314a27', { p: [0, 0.4 + t * 0.56, 0], r: [0, i, 0] }); }
  b.shade((_x, _y, _z, _nx, ny) => 0.8 + 0.2 * ny);
  return b.build();
};
export const firLeaves = (near: boolean) => {
  const cards = new Cards(), rng = makeRng(34), tiers = near ? 9 : 5;
  const lo = new THREE.Color('#55783f'), hi = new THREE.Color('#8fb168'), c = new THREE.Color();
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), y = 0.23 + t * 0.86, reach = (0.33 - t * 0.255) * (0.94 + rng() * 0.12), n = Math.round((near ? 9 : 6) - t * 4);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283 + i * 0.9 + (rng() - 0.5) * 0.35, droop = 0.36 - t * 0.5 + (rng() - 0.5) * 0.14;
      const out = new THREE.Vector3(Math.cos(a) * Math.cos(droop), -Math.sin(droop), Math.sin(a) * Math.cos(droop));
      const side = new THREE.Vector3(-Math.sin(a), (rng() - 0.5) * 0.4, Math.cos(a)).normalize();
      c.copy(lo).lerp(hi, 0.12 + t * 0.5 + rng() * 0.3);
      // The bough's root is at the bottom of its picture.
      cards.add(new THREE.Vector3(0, y, 0).addScaledVector(out, reach * 0.52), side.multiplyScalar(reach * 0.46), out.clone().multiplyScalar(reach * 0.5),
        p => new THREE.Vector3(p.x * 2.4, 0.62, p.z * 2.4).normalize(), SPRAY.fir, c, 0.62);
    }
  }
  // The leader at the top.
  for (const a of [0, 1.57]) cards.add(new THREE.Vector3(0, 1.13, 0), new THREE.Vector3(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05), new THREE.Vector3(0, 0.1, 0), () => new THREE.Vector3(0, 1, 0), SPRAY.fir, hi);
  return cards.build();
};

// ---------------------------------------------------------------------------
// Grass, flowers, stones

/** A clump of curved blades. Normals point up so it takes the light as the ground does; colour comes from each instance. */
export const buildGrassClump = () => {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const rng = makeRng(17);
  for (let i = 0; i < 8; i++) {
    const a = rng() * 6.283, r = 0.012 + rng() * 0.03, face = rng() * 3.14, w = 0.0055 + rng() * 0.004;
    const h = 0.055 + rng() * 0.065, lean = 0.018 + rng() * 0.045, dx = Math.cos(face) * w, dz = Math.sin(face) * w;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, lx = Math.cos(a), lz = Math.sin(a), o = pos.length / 3;
    pos.push(x - dx, -0.005, z - dz, x + dx, -0.005, z + dz, x + lx * lean * 0.35 - dx * 0.75, h * 0.6, z + lz * lean * 0.35 - dz * 0.75, x + lx * lean * 0.35 + dx * 0.75, h * 0.6, z + lz * lean * 0.35 + dz * 0.75, x + lx * lean, h, z + lz * lean);
    for (const k of [0.62, 0.62, 1.0, 1.0, 1.42]) col.push(k, k, k * 0.9);
    idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
};

/** Beyond this distance grass clumps have shrunk away into the ground's own texture. */
export const GRASS_REACH = 27;

export const makeGrassMaterial = () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.95, metalness: 0 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = swayUniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
        ${SWAY}
        float far = distance(cameraPosition.xz, ip) + max(0.0, cameraPosition.y - 4.0) * 0.4;
        transformed *= 1.0 - smoothstep(${(GRASS_REACH * 0.55).toFixed(1)}, ${GRASS_REACH.toFixed(1)}, far);
        float sw = max(position.y, 0.0); sw *= sw;
        transformed.x += (sin(uTime * 1.6 + ip.x * 0.8 + ip.y * 0.3) * 0.7 + 0.5) * 2.4 * sw;
        transformed.z += cos(uTime * 1.2 + ip.y * 0.7) * 1.3 * sw;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = clamp(diffuseColor.rgb, 0.0, 1.0);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);\nnonPerturbedNormal = normal;');
  };
  m.customProgramCacheKey = () => 'grass';
  return m;
};

export const buildFlowers = () => {
  const b = new GeoBuilder(1);
  for (let i = 0; i < 4; i++) {
    const x = Math.cos(i * 2.1) * 0.032, z = Math.sin(i * 2.1) * 0.032, y = 0.05 + (i % 2) * 0.022;
    b.surf('plain').limb([x * 0.6, 0, z * 0.6], [x, y, z], 0.0025, 0.0025, '#5d7a35').ball(1, '#ffffff', { p: [x, y, z], s: [0.0105, 0.005, 0.0105] }, 0);
  }
  return b.build();
};

/** Weathered boulders with a lichened top. */
export const buildRock = (near: boolean) => {
  const b = new GeoBuilder(0);
  const stone = (r: number, at: V3, s: V3, seed: number, color: string) => {
    const g = new THREE.IcosahedronGeometry(r, near ? 1 : 0);
    const p = g.getAttribute('position'), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const key = (k: number) => Math.round((v.getComponent(k) / r) * 2.2);
      const n = hash2(key(0) * 7 + key(1), key(2) * 5 + key(1) * 3, seed);
      v.multiplyScalar(0.78 + n * 0.34);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    b.surf('plaster').add(g, color, { p: at, s });
  };
  stone(0.1, [0, 0.01, 0], [1.3, 0.78, 1], 3, '#97907f');
  if (near) stone(0.062, [0.105, -0.004, 0.045], [1, 0.8, 1.2], 8, '#857d6d');
  if (near) stone(0.036, [-0.1, 0, 0.07], [1.2, 0.8, 1], 5, '#8f8776');
  b.stain('#7d8a4a', (_x, y) => Math.max(0, y - 0.045) * 5);
  b.shade((_x, y, _z, _nx, ny) => (0.82 + 0.18 * ny) * (y < 0.01 ? 0.75 : 1));
  return b.build();
};
