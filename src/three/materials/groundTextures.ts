import * as THREE from 'three';
import { makeRng } from '../core/noise';

/*
 * Tileable textures for the land and the water, drawn once in the browser. Each texel holds
 * the surface slope (RG), a brightness around 0.5 (B), and for the ground, its height (A),
 * by which one ground shows through another where they meet.
 */

const S = 512;

/** Height field → slope, brightness and height, as RGBA. */
const pack = (h: Float32Array, albedo: Float32Array, bump: number, out: Uint8Array, offset: number, size: number) => {
  const b = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, o = offset + i * 4;
    const l = h[y * size + ((x + size - 1) % size)], r = h[y * size + ((x + 1) % size)];
    const u = h[((y + size - 1) % size) * size + x], d = h[((y + 1) % size) * size + x];
    out[o] = b(0.5 + (l - r) * bump); out[o + 1] = b(0.5 + (u - d) * bump); out[o + 2] = b(0.5 + albedo[i]); out[o + 3] = b(h[i]);
  }
};

const tileNoise = (cells: number, seed: number, size: number) => {
  const rng = makeRng(seed);
  const lat = new Float32Array(cells * cells);
  for (let i = 0; i < lat.length; i++) lat[i] = rng();
  const out = new Float32Array(size * size), k = cells / size;
  for (let y = 0; y < size; y++) {
    const fy = y * k, j = Math.floor(fy), ty = fy - j, wy = ty * ty * (3 - 2 * ty), a = (j % cells) * cells, b = ((j + 1) % cells) * cells;
    for (let x = 0; x < size; x++) {
      const fx = x * k, i = Math.floor(fx), tx = fx - i, wx = tx * tx * (3 - 2 * tx), i0 = i % cells, i1 = (i + 1) % cells;
      out[y * size + x] = (lat[a + i0] * (1 - wx) + lat[a + i1] * wx) * (1 - wy) + (lat[b + i0] * (1 - wx) + lat[b + i1] * wx) * wy;
    }
  }
  return out;
};

const fbm = (cells: number, octaves: number, seed: number, size: number, gain = 0.5) => {
  const out = new Float32Array(size * size);
  let amp = 1, sum = 0;
  for (let o = 0; o < octaves; o++) {
    const n = tileNoise(cells << o, seed + o * 7, size);
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp;
    sum += amp; amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
};

/** Brushes strokes onto a wrapping greyscale canvas and reads them back as heights. */
const strokes = (paint: (g: CanvasRenderingContext2D, wrap: (x: number, y: number, r: number, fn: (x: number, y: number) => void) => void) => void) => {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = 'rgb(70,70,70)';
  g.fillRect(0, 0, S, S);
  paint(g, (x, y, r, fn) => {
    for (const dx of x < r ? [0, S] : x > S - r ? [0, -S] : [0]) for (const dy of y < r ? [0, S] : y > S - r ? [0, -S] : [0]) fn(x + dx, y + dy);
  });
  const px = g.getImageData(0, 0, S, S).data;
  const out = new Float32Array(S * S);
  for (let i = 0; i < out.length; i++) out[i] = px[i * 4] / 255;
  return out;
};

/** Layers of the ground array. */
export const GROUND = { grass: 0, soil: 1, rock: 2 } as const;

let ground: THREE.DataArrayTexture | null = null;
export const groundTexture = () => {
  if (ground) return ground;
  const data = new Uint8Array(S * S * 4 * 3);
  const rng = makeRng(5150);

  // Grass: thousands of short blades lying every way, darker between the clumps.
  const clump = fbm(6, 3, 21, S);
  const grass = strokes((g, wrap) => {
    g.lineCap = 'round';
    for (let i = 0; i < 9500; i++) {
      const x = rng() * S, y = rng() * S, a = rng() * Math.PI * 2, len = 7 + rng() * 13, bend = (rng() - 0.5) * 7;
      const v = Math.round(60 + (i / 9500) * 85 + rng() * 70 + clump[Math.floor(y) * S + Math.floor(x)] * 40);
      g.strokeStyle = `rgb(${v},${v},${v})`;
      g.lineWidth = 1 + rng() * 1.5;
      wrap(x, y, 24, (px, py) => { g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a) * len * 0.5 - Math.sin(a) * bend, py + Math.sin(a) * len * 0.5 + Math.cos(a) * bend, px + Math.cos(a) * len, py + Math.sin(a) * len); g.stroke(); });
    }
  });
  pack(grass, grass.map((v, i) => (v - 0.56) * 0.62 + (clump[i] - 0.5) * 0.24), 1.1, data, 0, S);

  // Soil: crumbs and clods with small stones trodden in.
  const crumb = fbm(20, 4, 41, S, 0.62), damp = fbm(4, 3, 43, S);
  const stones = strokes((g, wrap) => {
    for (let i = 0; i < 430; i++) {
      const x = rng() * S, y = rng() * S, r = 1.5 + Math.pow(rng(), 3) * 7, v = Math.round(110 + rng() * 110), t = rng() * 3;
      wrap(x, y, 12, (px, py) => { const gr = g.createRadialGradient(px - r * 0.3, py - r * 0.3, 0, px, py, r); gr.addColorStop(0, `rgb(${v + 25},${v + 25},${v + 25})`); gr.addColorStop(0.8, `rgb(${v},${v},${v})`); gr.addColorStop(1, `rgba(${v - 40},${v - 40},${v - 40},0)`); g.fillStyle = gr; g.beginPath(); g.ellipse(px, py, r, r * 0.75, t, 0, 7); g.fill(); });
    }
  });
  const soil = crumb.map((v, i) => v * 0.6 + Math.max(0, stones[i] - 0.28) * 0.55);
  pack(soil, soil.map((v, i) => (v - 0.36) * 0.7 + (damp[i] - 0.5) * 0.3), 2.0, data, S * S * 4, S);

  // Rock: broken strata.
  const base = fbm(5, 6, 61, S, 0.6), warp = fbm(3, 3, 63, S);
  const rock = base.map((v, i) => {
    const y = Math.floor(i / S) / S;
    const band = Math.abs((((y * 9 + warp[i] * 3.2) % 1) + 1) % 1 - 0.5) * 2;
    return Math.max(0, Math.min(1, v * 0.75 + band * 0.32 - (band < 0.1 ? 0.12 : 0)));
  });
  pack(rock, rock.map(v => (v - 0.52) * 0.75), 2.6, data, S * S * 8, S);

  const t = new THREE.DataArrayTexture(data, S, S, 3);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  ground = t;
  return t;
};

/** How crisp the ground stays when seen at a low angle; filtering for it is a good part of a slow machine's frame. */
export const setGroundSharpness = (n: number) => {
  const t = groundTexture();
  if (t.anisotropy === n) return;
  t.anisotropy = n;
  t.needsUpdate = true;
};

let ripples: THREE.DataTexture | null = null;
/** Wind ripples for the river. */
export const rippleTexture = () => {
  if (ripples) return ripples;
  const N = 256;
  const n = fbm(7, 5, 71, N, 0.55);
  // Ridged noise gives sharp little crests rather than rounded lumps.
  const h = n.map(v => 1 - Math.abs(v - 0.5) * 3.2);
  const data = new Uint8Array(N * N * 4);
  pack(h, n.map(v => v - 0.5), 1.5, data, 0, N);
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  ripples = t;
  return t;
};
