import * as THREE from 'three';
import { makeRng } from '../core/noise';

/*
 * What things are made of. Every model is one vertex-coloured geometry; each vertex also
 * says which surface it belongs to, and a single shared material looks that surface up in
 * a small texture array generated here (weave, grain, hide, planks...). So a soldier's
 * wool, leather, brass and steel all shade differently while still drawing in one call.
 */

const SIZE = 256;

const LAYERS = [
  'plain', 'wool', 'leather', 'wood', 'metal', 'fur', 'skin', 'hide',
  'plaster', 'tiles', 'thatch', 'planks', 'masonry', 'leaves', 'earth', 'canvas',
] as const;
type Layer = (typeof LAYERS)[number];

export type Surface =
  | 'plain' | 'wool' | 'linen' | 'leather' | 'wood' | 'paint' | 'steel' | 'brass' | 'bronze' | 'iron'
  | 'fur' | 'hair' | 'skin' | 'hide' | 'mane' | 'hoof' | 'plaster' | 'tiles' | 'thatch' | 'planks'
  | 'masonry' | 'leaves' | 'earth' | 'canvas' | 'glass';

/** How a surface varies from figure to figure (see the shader). */
const VARY = { none: 0, cloth: 1, skin: 2, hair: 3, hide: 4 } as const;

interface SurfaceSpec {
  layer: Layer;
  rough: number;
  metal: number;
  /** Texture repeats per world unit. */
  scale: number;
  vary?: keyof typeof VARY;
}

export const SURFACES: Record<Surface, SurfaceSpec> = {
  plain: { layer: 'plain', rough: 0.8, metal: 0, scale: 3 },
  wool: { layer: 'wool', rough: 0.92, metal: 0, scale: 5, vary: 'cloth' },
  linen: { layer: 'canvas', rough: 0.86, metal: 0, scale: 6, vary: 'cloth' },
  leather: { layer: 'leather', rough: 0.5, metal: 0, scale: 7 },
  wood: { layer: 'wood', rough: 0.52, metal: 0, scale: 5 },
  paint: { layer: 'wood', rough: 0.6, metal: 0, scale: 3 },
  steel: { layer: 'metal', rough: 0.3, metal: 0.95, scale: 5 },
  brass: { layer: 'metal', rough: 0.3, metal: 0.92, scale: 6 },
  bronze: { layer: 'metal', rough: 0.36, metal: 0.9, scale: 3 },
  iron: { layer: 'metal', rough: 0.52, metal: 0.75, scale: 4 },
  fur: { layer: 'fur', rough: 0.95, metal: 0, scale: 9 },
  hair: { layer: 'fur', rough: 0.75, metal: 0, scale: 6, vary: 'hair' },
  skin: { layer: 'skin', rough: 0.58, metal: 0, scale: 8, vary: 'skin' },
  hide: { layer: 'hide', rough: 0.5, metal: 0, scale: 3.2, vary: 'hide' },
  mane: { layer: 'fur', rough: 0.62, metal: 0, scale: 7 },
  hoof: { layer: 'leather', rough: 0.55, metal: 0, scale: 6 },
  plaster: { layer: 'plaster', rough: 0.95, metal: 0, scale: 1.6 },
  tiles: { layer: 'tiles', rough: 0.86, metal: 0, scale: 2.6 },
  thatch: { layer: 'thatch', rough: 1, metal: 0, scale: 2.6 },
  planks: { layer: 'planks', rough: 0.88, metal: 0, scale: 2.2 },
  masonry: { layer: 'masonry', rough: 0.95, metal: 0, scale: 2.2 },
  leaves: { layer: 'leaves', rough: 0.9, metal: 0, scale: 2.4 },
  earth: { layer: 'earth', rough: 1, metal: 0, scale: 2.4 },
  canvas: { layer: 'canvas', rough: 0.95, metal: 0, scale: 3 },
  glass: { layer: 'plain', rough: 0.18, metal: 0.1, scale: 1 },
};

/** The per-vertex material code for a surface: texture layer, roughness, metalness, variation. */
export const surfaceCode = (s: Surface): [number, number, number, number] => {
  const d = SURFACES[s];
  return [LAYERS.indexOf(d.layer), d.rough, d.metal, VARY[d.vary ?? 'none']];
};

// ---------------------------------------------------------------------------
// Texture generation. Each layer starts from a tileable height field.

type Field = Float32Array;

/** Tileable value noise: `px` × `py` cells across the texture. */
const noise = (px: number, py: number, seed: number): Field => {
  const rng = makeRng(seed * 7919 + px * 31 + py);
  const lat = new Float32Array(px * py);
  for (let i = 0; i < lat.length; i++) lat[i] = rng() * 2 - 1;
  const out = new Float32Array(SIZE * SIZE);
  const sx = px / SIZE, sy = py / SIZE;
  for (let y = 0; y < SIZE; y++) {
    const fy = y * sy, y0 = Math.floor(fy), ty = fy - y0, wy = ty * ty * (3 - 2 * ty);
    const r0 = (y0 % py) * px, r1 = ((y0 + 1) % py) * px;
    for (let x = 0; x < SIZE; x++) {
      const fx = x * sx, x0 = Math.floor(fx), tx = fx - x0, wx = tx * tx * (3 - 2 * tx);
      const c0 = x0 % px, c1 = (x0 + 1) % px;
      const a = lat[r0 + c0] + (lat[r0 + c1] - lat[r0 + c0]) * wx;
      const b = lat[r1 + c0] + (lat[r1 + c1] - lat[r1 + c0]) * wx;
      out[y * SIZE + x] = a + (b - a) * wy;
    }
  }
  return out;
};

const fbm = (px: number, py: number, octaves: number, seed: number, gain = 0.5): Field => {
  const out = new Float32Array(SIZE * SIZE);
  let amp = 1, sum = 0;
  for (let o = 0; o < octaves; o++) {
    const p = 1 << o;
    if (px * p > SIZE || py * p > SIZE) break;
    const n = noise(px * p, py * p, seed + o * 17);
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp;
    sum += amp;
    amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
};

interface LayerData { height: Field; albedo: Field; rough: Field; bump: number }

const field = (fn: (x: number, y: number, i: number) => number): Field => {
  const out = new Float32Array(SIZE * SIZE);
  for (let y = 0, i = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++, i++) out[i] = fn(x / SIZE, y / SIZE, i);
  return out;
};

const TAU = Math.PI * 2;
const sstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Rows of overlapping units (tiles, planks, stones): distance to the unit's edge and a value per unit. */
const courses = (rows: number, cols: number, stagger: number, seed: number, jitter: number) => {
  const rng = makeRng(seed);
  const val = Array.from({ length: rows * cols }, () => rng());
  const off = Array.from({ length: rows }, (_, r) => (r % 2) * stagger + (rng() - 0.5) * jitter);
  return (x: number, y: number) => {
    const fy = y * rows, r = Math.floor(fy) % rows, ty = fy - Math.floor(fy);
    const fx = (((x + off[r] / cols) % 1) + 1) % 1 * cols, c = Math.floor(fx) % cols, tx = fx - Math.floor(fx);
    return { v: val[r * cols + c], tx, ty, ex: Math.min(tx, 1 - tx) / cols, ey: Math.min(ty, 1 - ty) / rows };
  };
};

const makeLayer = (l: Layer): LayerData => {
  const flat = () => field(() => 0);
  switch (l) {
    case 'plain': {
      const n = fbm(6, 6, 4, 11);
      return { height: n, albedo: field((_x, _y, i) => n[i] * 0.06), rough: n, bump: 0.6 };
    }
    case 'wool': {
      // Broadcloth: soft creases and wear, with the weave just showing through.
      const crease = fbm(4, 7, 4, 21), wear = fbm(3, 3, 3, 23), fuzz = noise(128, 128, 25);
      const h = field((x, y, i) => {
        const fold = 1 - Math.abs(crease[i]) * 1.6;
        const weave = Math.sin(x * TAU * 64) * Math.sin(y * TAU * 64) * 0.012;
        return fold * 0.6 + weave + fuzz[i] * 0.02;
      });
      return { height: h, albedo: field((_x, _y, i) => wear[i] * 0.13 + (h[i] - 0.45) * 0.12 + fuzz[i] * 0.025), rough: wear, bump: 1.5 };
    }
    case 'leather': {
      const g = fbm(40, 40, 2, 31), c = fbm(5, 5, 3, 33);
      return { height: field((_x, _y, i) => g[i] * 0.3 + c[i] * 0.4), albedo: field((_x, _y, i) => c[i] * 0.16 + g[i] * 0.05), rough: c, bump: 1.4 };
    }
    case 'wood': {
      const w = fbm(9, 2, 3, 41), s = noise(64, 3, 43), f = noise(128, 6, 45);
      const h = field((x, _y, i) => Math.sin((x * 9 + w[i] * 0.9) * TAU) * 0.35 + s[i] * 0.3 + f[i] * 0.15);
      return { height: h, albedo: field((_x, _y, i) => h[i] * 0.16 + w[i] * 0.1), rough: s, bump: 0.7 };
    }
    case 'metal': {
      const scratch = noise(3, 160, 51), smudge = fbm(4, 4, 4, 53);
      return { height: field((_x, _y, i) => scratch[i] * 0.12 + smudge[i] * 0.2), albedo: field((_x, _y, i) => smudge[i] * 0.14 + scratch[i] * 0.03), rough: field((_x, _y, i) => smudge[i] * 0.9 + scratch[i] * 0.35), bump: 0.4 };
    }
    case 'fur': {
      const a = noise(64, 4, 61), b = noise(32, 3, 63), c = fbm(5, 4, 3, 65);
      const h = field((_x, _y, i) => a[i] * 0.55 + b[i] * 0.5 + c[i] * 0.4);
      return { height: h, albedo: field((_x, _y, i) => h[i] * 0.3), rough: b, bump: 1.7 };
    }
    case 'skin': {
      const c = fbm(6, 6, 3, 71);
      return { height: c, albedo: field((_x, _y, i) => c[i] * 0.08), rough: c, bump: 0.3 };
    }
    case 'hide': {
      // A horse's coat: short hair over broad, soft muscle shading.
      const m = fbm(3, 3, 3, 81), d = fbm(9, 9, 3, 85);
      return { height: field((_x, _y, i) => m[i] * 0.4 + d[i] * 0.05), albedo: field((_x, _y, i) => m[i] * 0.13 + d[i] * 0.06), rough: field((_x, _y, i) => m[i] * 0.6 + d[i] * 0.4), bump: 0.8 };
    }
    case 'plaster': {
      const s = fbm(5, 5, 5, 91, 0.6), g = noise(128, 128, 93), stain = fbm(6, 2, 3, 95);
      return { height: field((_x, _y, i) => s[i] * 0.5 + g[i] * 0.12), albedo: field((_x, _y, i) => s[i] * 0.14 + stain[i] * 0.13 + g[i] * 0.03), rough: s, bump: 1.1 };
    }
    case 'tiles': {
      const c = courses(9, 12, 0.5, 101, 0.1), g = fbm(16, 16, 3, 103);
      const h = field((x, y, i) => { const t = c(x, y); return (1 - t.ty) * 0.9 + sstep(0, 0.012, t.ex) * 0.6 + g[i] * 0.15 + t.v * 0.1; });
      return { height: h, albedo: field((x, y, i) => { const t = c(x, y); return (t.v - 0.5) * 0.4 + g[i] * 0.12 - (1 - sstep(0.0, 0.18, t.ty)) * 0.24 - (1 - sstep(0, 0.008, t.ex)) * 0.2; }), rough: g, bump: 2.2 };
    }
    case 'thatch': {
      const a = noise(110, 9, 111), b = noise(50, 6, 113), r = fbm(3, 7, 2, 115);
      const h = field((_x, y, i) => a[i] * 0.5 + b[i] * 0.4 + ((y * 5) % 1) * 0.35 + r[i] * 0.2);
      return { height: h, albedo: field((_x, y, i) => a[i] * 0.2 + b[i] * 0.14 + (((y * 5) % 1) - 0.5) * 0.12 + r[i] * 0.1), rough: b, bump: 2.6 };
    }
    case 'planks': {
      const rng = makeRng(121);
      const vals = Array.from({ length: 9 }, () => rng());
      const g = noise(140, 5, 123), k = fbm(9, 3, 3, 125);
      const h = field((x, _y, i) => { const f = (x * 9) % 1; return sstep(0, 0.07, Math.min(f, 1 - f)) * 0.8 + g[i] * 0.22; });
      return { height: h, albedo: field((x, _y, i) => { const f = (x * 9) % 1; return (vals[Math.floor(x * 9)] - 0.5) * 0.28 + g[i] * 0.14 + k[i] * 0.12 - (1 - sstep(0, 0.06, Math.min(f, 1 - f))) * 0.45; }), rough: g, bump: 1.6 };
    }
    case 'masonry': {
      const c = courses(8, 5, 0.5, 131, 0.35), g = fbm(14, 14, 4, 133, 0.6);
      const joint = (x: number, y: number) => { const t = c(x, y); return sstep(0.004, 0.02, Math.min(t.ex, t.ey)); };
      return { height: field((x, y, i) => joint(x, y) * 1.0 + g[i] * 0.3), albedo: field((x, y, i) => (c(x, y).v - 0.5) * 0.3 + g[i] * 0.14 - (1 - joint(x, y)) * 0.26), rough: g, bump: 2.0 };
    }
    case 'leaves': {
      const a = fbm(18, 18, 3, 141, 0.7), b = fbm(5, 5, 2, 143);
      const h = field((_x, _y, i) => Math.abs(a[i]) * 1.6 + b[i] * 0.4);
      return { height: h, albedo: field((_x, _y, i) => (h[i] - 0.45) * 0.55), rough: a, bump: 3.4 };
    }
    case 'earth': {
      const a = fbm(8, 8, 5, 151, 0.62), p = noise(70, 70, 153);
      const h = field((_x, _y, i) => a[i] * 0.8 + Math.max(0, p[i] - 0.45) * 0.9);
      return { height: h, albedo: field((_x, _y, i) => a[i] * 0.26 + Math.max(0, p[i] - 0.45) * 0.35), rough: a, bump: 2.6 };
    }
    case 'canvas': {
      const s = fbm(3, 6, 3, 161), n = noise(128, 128, 163);
      const h = field((x, y, i) => s[i] * 0.7 + (Math.sin(x * TAU * 64) + Math.sin(y * TAU * 64)) * 0.04 + n[i] * 0.05);
      return { height: h, albedo: field((_x, _y, i) => s[i] * 0.09 + n[i] * 0.03), rough: s, bump: 1.4 };
    }
    default:
      return { height: flat(), albedo: flat(), rough: flat(), bump: 0 };
  }
};

let shared: THREE.DataArrayTexture | null = null;

/**
 * The surface texture array, made once. Per texel: the surface slope (RG), a brightness
 * multiplier (B, 0.5 = unchanged) and a roughness multiplier (A, 0.5 = unchanged).
 */
export const surfaceTexture = () => {
  if (shared) return shared;
  const data = new Uint8Array(SIZE * SIZE * 4 * LAYERS.length);
  const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  LAYERS.forEach((name, li) => {
    const { height: h, albedo, rough, bump } = makeLayer(name);
    let o = li * SIZE * SIZE * 4;
    for (let y = 0; y < SIZE; y++) {
      const up = ((y + SIZE - 1) % SIZE) * SIZE, dn = ((y + 1) % SIZE) * SIZE, row = y * SIZE;
      for (let x = 0; x < SIZE; x++, o += 4) {
        const l = (x + SIZE - 1) % SIZE, r = (x + 1) % SIZE;
        data[o] = byte(0.5 + (h[row + l] - h[row + r]) * bump * 0.5);
        data[o + 1] = byte(0.5 + (h[up + x] - h[dn + x]) * bump * 0.5);
        data[o + 2] = byte(0.5 * (1 + albedo[row + x]));
        data[o + 3] = byte(0.5 * (1 + rough[row + x] * 0.35));
      }
    }
  });
  const t = new THREE.DataArrayTexture(data, SIZE, SIZE, LAYERS.length);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  shared = t;
  return t;
};

// ---------------------------------------------------------------------------
// The shared material

const VERT_HEAD = /* glsl */ `
  attribute vec2 aUv;
  attribute vec4 aMat;
  #ifdef USE_INSTANCING
    attribute float iSeed;
  #endif
  varying vec2 vSurfUv;
  varying vec4 vSurf;
  flat varying float vSeed;
`;

const VERT_BODY = /* glsl */ `
  vSurfUv = aUv;
  vSurf = aMat;
  #ifdef USE_INSTANCING
    vSeed = iSeed;
  #else
    vSeed = 0.0;
  #endif
`;

const FRAG_HEAD = /* glsl */ `
  precision highp sampler2DArray;
  uniform sampler2DArray uSurfTex;
  varying vec2 vSurfUv;
  varying vec4 vSurf;
  flat varying float vSeed;
  float surfHash(float n) { return fract(sin(vSeed * 91.7 + n * 12.9898) * 43758.5453); }

  // No two men in a regiment were turned out quite alike: faded coats, fair and weathered
  // faces, hair from straw to black, horses a shade darker or lighter.
  vec3 surfVary(vec3 c, float kind) {
    if (vSeed <= 0.0 || kind < 0.5) return c;
    if (kind < 1.5) {
      float fade = surfHash(1.0);
      c *= mix(0.84, 1.1, fade);
      return mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(1.06, 1.0, 0.9), surfHash(2.0) * 0.16);
    }
    if (kind < 2.5) return c * mix(vec3(0.86, 0.8, 0.75), vec3(1.1, 1.08, 1.08), surfHash(3.0));
    if (kind < 3.5) {
      float h = surfHash(4.0);
      vec3 dark = vec3(0.022, 0.014, 0.010), brown = vec3(0.095, 0.045, 0.020), fair = vec3(0.36, 0.22, 0.09), grey = vec3(0.32, 0.30, 0.28);
      return h < 0.45 ? mix(dark, brown, h / 0.45) : h < 0.9 ? mix(brown, fair, (h - 0.45) / 0.45) : grey;
    }
    return c * mix(0.8, 1.16, surfHash(5.0));
  }
`;

/** Adds the surface lookup to a standard material's shader. */
export const injectSurfaces = (shader: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }) => {
  shader.uniforms.uSurfTex = { value: surfaceTexture() };
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${VERT_HEAD}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_BODY}`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${FRAG_HEAD}`)
    .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
      // At the rim of a sliver of a triangle the colour can be extrapolated far out of range.
      diffuseColor.rgb = clamp(diffuseColor.rgb, 0.0, 1.0);
      vec4 surf = texture(uSurfTex, vec3(vSurfUv, floor(vSurf.x + 0.5)));
      diffuseColor.rgb = surfVary(diffuseColor.rgb, vSurf.w) * surf.b * 2.0;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vSurf.y * surf.a * 2.0, 0.08, 1.0);')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(vSurf.z, 0.0, 1.0);')
    .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
      {
        vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
        vec2 dux = dFdx(vSurfUv), duy = dFdy(vSurfUv);
        vec3 perpY = cross(dpy, normal), perpX = cross(normal, dpx);
        vec3 T = perpY * dux.x + perpX * duy.x;
        vec3 B = perpY * dux.y + perpX * duy.y;
        float det = max(dot(T, T), dot(B, B));
        if (det > 0.0) {
          vec2 slope = (surf.rg * 2.0 - 1.0) * inversesqrt(det);
          normal = normalize(normal + T * slope.x + B * slope.y);
        }
      }`)
    .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
      {
        // Cloth, fur and hide catch the light at their edges, which keeps dark coats readable.
        float soft = 1.0 - smoothstep(0.3, 0.6, vSurf.z);
        float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
        totalEmissiveRadiance += (diffuseColor.rgb + 0.02) * rim * soft * 0.22;
      }`);
};

export const makeSurfaceMaterial = (opts: THREE.MeshStandardMaterialParameters = {}) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...opts });
  m.onBeforeCompile = shader => injectSurfaces(shader);
  m.customProgramCacheKey = () => 'surfaces';
  return m;
};
