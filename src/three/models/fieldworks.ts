import { GeoBuilder, V3 } from '../core/GeoBuilder';
import { hash2 } from '../core/noise';

/** A breastwork thrown up in front of a regiment: banked earth, fascines and gabions. */
export const buildEarthworks = (width: number) => {
  const b = new GeoBuilder(0);
  const n = Math.max(6, Math.round(width / 0.1));
  const at = (f: number): V3 => [(f - 0.5) * (width + 0.2), 0, 0.37 - Math.pow(Math.abs(f - 0.5) * 2, 2) * 0.15];
  const bump = (i: number, k: number) => (hash2(i, k, 9) - 0.5) * 0.022;
  // The bank: a rough ridge of turned earth, steeper on the inside.
  const section: [number, number][] = [[0.13, -0.02], [0.105, 0.035], [0.05, 0.088], [0.005, 0.1], [-0.045, 0.082], [-0.062, 0.03], [-0.068, -0.02]];
  b.surf('earth').sheet((u, v) => {
    const c = at(u), k = Math.min(section.length - 1.001, v * (section.length - 1)), i = Math.floor(k), t = k - i;
    const end = Math.min(1, Math.min(u, 1 - u) * 9 + 0.15);
    const z = section[i][0] + (section[i + 1][0] - section[i][0]) * t, y = section[i][1] + (section[i + 1][1] - section[i][1]) * t;
    const j = Math.round(u * n);
    return [c[0], y * end + (v > 0.05 && v < 0.95 ? bump(j, i) : 0), c[2] + z * (0.6 + end * 0.4) + bump(j, i + 20)];
  }, n * 2, 10, '#a88e63');
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n, c = at(f);
    if (i % 3 === 0) b.surf('earth').lump(0.022 + hash2(i, 3) * 0.014, '#a68c62', { p: [c[0] + bump(i, 40), 0.014, c[2] + 0.13], r: [i, i * 2, 0] });
    if (i % 2) continue;
    // Gabions: wicker baskets packed with earth.
    const g = b.mark();
    b.surf('thatch').lathe([[0.036, 0], [0.039, 0.05], [0.037, 0.105]], 12, '#b89c66', { caps: false });
    b.surf('earth').lathe([[0.036, 0.1], [0.022, 0.112], [0.0005, 0.117]], 10, '#8f7650', { caps: false });
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; b.surf('wood').rod([Math.cos(a) * 0.039, 0, Math.sin(a) * 0.039], [Math.cos(a) * 0.039, 0.12, Math.sin(a) * 0.039], 0.0026, '#7a5f38', 4); }
    b.place(g, { p: [c[0], 0.052, c[2] + 0.004], r: [bump(i, 7) * 4, i, bump(i, 8) * 4] });
  }
  // Fascines: bundles of brushwood holding the inner face.
  for (let i = 0; i < n - 1; i++) {
    const a = at((i + 0.15) / n), c = at((i + 1.05) / n);
    for (const y of [0.018, 0.045]) b.surf('thatch', 'x').rod([a[0], y, a[2] - 0.07], [c[0], y + bump(i, 5) * 0.3, c[2] - 0.07], 0.0135, y > 0.03 ? '#8d7547' : '#7c653d', 7);
  }
  b.shade((_x, y, _z, _nx, ny) => 0.82 + Math.min(0.18, Math.max(0, y) * 2) + ny * 0.05);
  return b.build();
};

/** Sharpened stakes planted round a gun, points outwards. */
export const buildPalisade = () => {
  const b = new GeoBuilder(0);
  const n = 15;
  for (let i = 0; i < n; i++) {
    const a = -1.0 + (i / (n - 1)) * 2.0, r = 0.52 + (i % 2) * 0.02;
    const dir: V3 = [Math.sin(a), 0, Math.cos(a)];
    const tall = 0.2 + hash2(i, 1) * 0.04, lean = 0.13;
    const foot: V3 = [dir[0] * r, -0.02, dir[2] * r], neck: V3 = [dir[0] * (r + lean * 0.8), tall * 0.82, dir[2] * (r + lean * 0.8)], tip: V3 = [dir[0] * (r + lean), tall + 0.012, dir[2] * (r + lean)];
    b.surf('wood').rod(foot, neck, 0.0125, i % 3 ? '#8c6a41' : '#7a5a35', 7, 0.0105);
    b.rod(neck, tip, 0.0105, '#c9a877', 7, 0.0008);
  }
  // Rails lashed along the inside.
  for (const [y, k] of [[0.055, 0.035], [0.135, 0.085]]) {
    for (let i = 0; i < 6; i++) {
      const p = (t: number): V3 => { const a = -1.02 + t * 2.04; return [Math.sin(a) * (0.505 + k), y, Math.cos(a) * (0.505 + k)]; };
      b.surf('wood', 'x').rod(p(i / 6), p((i + 1) / 6), 0.0085, '#6a4d2c', 6);
    }
  }
  // Earth heaped at their feet.
  b.surf('earth').sheet((u, v) => { const a = -1.08 + u * 2.16, r = 0.44 + v * 0.17; return [Math.sin(a) * r, Math.sin(v * Math.PI) * 0.034 - 0.012, Math.cos(a) * r]; }, 22, 4, '#a88e63');
  b.shade((_x, y, _z, _nx, ny) => 0.86 + ny * 0.08 + Math.min(0.08, y * 0.5));
  return b.build();
};
