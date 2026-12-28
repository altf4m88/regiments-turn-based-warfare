import * as THREE from 'three';
import { GeoBuilder, V3 } from '../core/GeoBuilder';
import { clamp } from '../core/constants';
import { PIER, archesOf } from '../world/bridges';

const STONE = '#a9a191';
const STONE_DARK = '#7d776b';
const SLATE = '#6b717b';
const TILE_RED = '#9c4a33';
const THATCH = '#a68c55';
const WOOD = '#6b4a2b';
const WOOD_DARK = '#4a3320';
const WINDOW = '#2a313c';
const CANVAS = '#e7e0cc';

// ---------------------------------------------------------------------------
// Buildings. Footprints are centred on the origin, front door facing +Z.

const PLINTH = '#8a8374';
const BEAM = '#4d3826';
const LINTEL = '#cfc7b4';

/** Glazed windows with sills, bars and, if painted, shutters folded back beside them. */
const windows = (b: GeoBuilder, w: number, d: number, ys: number[], perSide: number, o: { frame?: string; shutters?: string } = {}) => {
  const frame = o.frame ?? '#e9e4d6';
  for (const y of ys) {
    for (let i = 0; i < perSide; i++) {
      const x = (i + 0.5) / perSide * w - w / 2;
      for (const s of [-1, 1]) {
        const z = s * (d / 2);
        b.surf('plain').box(0.064, 0.074, 0.01, frame, { p: [x, y, z + s * 0.002] });
        b.surf('glass').box(0.05, 0.06, 0.012, WINDOW, { p: [x, y, z + s * 0.0025] });
        b.surf('plain').box(0.004, 0.06, 0.013, frame, { p: [x, y, z + s * 0.003] }).box(0.05, 0.004, 0.013, frame, { p: [x, y + 0.006, z + s * 0.003] });
        b.surf('masonry').box(0.074, 0.009, 0.022, LINTEL, { p: [x, y - 0.041, z + s * 0.006] });
        if (o.shutters) {
          b.surf('planks');
          for (const k of [-1, 1]) b.box(0.029, 0.07, 0.007, o.shutters, { p: [x + k * 0.0475, y, z + s * 0.006] });
        }
      }
    }
  }
};

const door = (b: GeoBuilder, x: number, z: number, w: number, h: number, color: string) => {
  b.surf('masonry').box(w + 0.03, h + 0.016, 0.014, LINTEL, { p: [x, (h + 0.016) / 2, z] });
  b.surf('planks').box(w, h, 0.018, color, { p: [x, h / 2, z + 0.002] });
  b.surf('iron').ball(0.005, '#2b2a28', { p: [x + w * 0.32, h * 0.48, z + 0.013] }, 0);
  b.surf('masonry').box(w + 0.05, 0.016, 0.04, PLINTH, { p: [x, 0.008, z + 0.016] });
};

/** A pitched roof with overhanging eaves, a ridge, and boards along the gables. Ridge along X. */
const roof = (b: GeoBuilder, w: number, h: number, d: number, y: number, kind: 'tiles' | 'thatch' | 'slate', o: { x?: number; z?: number; turn?: boolean; board?: string } = {}) => {
  const at = b.mark();
  const color = kind === 'tiles' ? TILE_RED : kind === 'thatch' ? THATCH : SLATE;
  const t = kind === 'thatch' ? 0.045 : 0.018;
  b.surf('plaster').prism(w - 0.05, h - 0.012, d - 0.07, '#d9cfb8');
  b.surf(kind === 'thatch' ? 'thatch' : 'tiles', 'y');
  const slope = Math.atan2(h, d / 2), len = Math.hypot(h, d / 2);
  for (const s of [-1, 1]) {
    // Each slope is a slab, so the eaves have thickness; thatch is rounded at its edge.
    b.box(w, t, len + 0.03, color, { p: [0, h / 2 + Math.cos(slope) * t * 0.2, s * (d / 4)], r: [s * slope, 0, 0] });
    if (kind === 'thatch') b.surf('thatch', 'x').rod([-w / 2, -0.002, s * (d / 2 + 0.002)], [w / 2, -0.002, s * (d / 2 + 0.002)], t * 0.62, color, 7).surf('thatch', 'y');
  }
  if (kind === 'thatch') b.surf('thatch', 'x').rod([-w / 2 - 0.004, h + 0.012, 0], [w / 2 + 0.004, h + 0.012, 0], 0.034, '#b0975e', 7);
  else b.surf('plain').rod([-w / 2, h + 0.009, 0], [w / 2, h + 0.009, 0], 0.0125, kind === 'tiles' ? '#8a3f2c' : '#565c66', 6);
  if (o.board) for (const e of [-1, 1]) for (const s of [-1, 1]) b.surf('wood').limb([e * (w / 2 + 0.004), h + 0.004, 0], [e * (w / 2 + 0.004), -0.01, s * (d / 2 + 0.008)], 0.007, 0.022, o.board);
  b.place(at, { p: [o.x ?? 0, y, o.z ?? 0], r: [0, o.turn ? Math.PI / 2 : 0, 0] });
};

const chimney = (b: GeoBuilder, x: number, y: number, z: number, h: number) => {
  b.surf('masonry').box(0.062, h, 0.062, '#a5674e', { p: [x, y + h / 2, z] }).box(0.074, 0.014, 0.074, STONE, { p: [x, y + h - 0.004, z] });
  b.surf('plain').cyl(0.013, 0.016, 0.034, 7, '#9c5a40', { p: [x - 0.013, y + h + 0.018, z] }).cyl(0.013, 0.016, 0.028, 7, '#9c5a40', { p: [x + 0.016, y + h + 0.015, z] });
};

/** Grime gathers at the foot of a wall and shade under the eaves. */
const weather = (b: GeoBuilder, eaves: number) => b.shade((_x, y, _z, _nx, ny) => (ny < -0.5 ? 0.6 : 1) * (0.8 + Math.min(0.2, y * 1.6)) * (Math.abs(ny) < 0.3 && y < eaves ? 1 - Math.max(0, 1 - (eaves - y) / 0.06) * 0.28 : 1));

export const buildCottage = (variant: number) => {
  const b = new GeoBuilder();
  const w = 0.56, d = 0.38, h = 0.3;
  const wall = variant % 2 ? '#e6ddca' : '#d6c9a9';
  b.surf('masonry').box(w + 0.02, 0.06, d + 0.02, PLINTH, { p: [0, 0.03, 0] });
  b.surf('plaster').box(w, h, d, wall, { p: [0, h / 2, 0] });
  if (variant % 3 === 0) {
    // Half-timbering.
    b.surf('wood');
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 4; i++) b.box(0.014, h - 0.05, 0.008, BEAM, { p: [-w / 2 + 0.01 + i * (w - 0.02) / 4, h / 2 + 0.025, s * (d / 2 + 0.002)] });
      b.surf('wood', 'x').box(w, 0.014, 0.009, BEAM, { p: [0, h - 0.008, s * (d / 2 + 0.002)] }).box(w, 0.012, 0.008, BEAM, { p: [0, 0.066, s * (d / 2 + 0.002)] }).surf('wood');
      for (const e of [-1, 1]) b.limb([e * w * 0.49, 0.07, s * (d / 2 + 0.003)], [e * w * 0.27, h - 0.015, s * (d / 2 + 0.003)], 0.012, 0.006, BEAM);
    }
  }
  roof(b, w + 0.09, 0.25, d + 0.13, h - 0.005, variant % 3 === 0 ? 'thatch' : 'tiles', { board: variant % 3 === 0 ? undefined : '#6a4d33' });
  chimney(b, w * 0.32, h + 0.09, -0.05, 0.22);
  door(b, -0.1, d / 2 + 0.004, 0.085, 0.16, variant % 2 ? '#3f5a4a' : '#6b4226');
  windows(b, w * 0.94, d, [0.18], 2, { shutters: variant % 2 ? '#4a6b58' : '#8a5a3a' });
  b.surf('wood').box(0.02, 0.04, 0.12, WOOD, { p: [0.2, 0.05, d / 2 + 0.05] }).surf('planks', 'x').box(0.16, 0.012, 0.05, WOOD, { p: [0.16, 0.072, d / 2 + 0.045] }); // bench
  weather(b, h);
  return b.build();
};

export const buildTownhouse = () => {
  const b = new GeoBuilder();
  const w = 0.46, d = 0.38, h = 0.54;
  b.surf('masonry').box(w + 0.02, 0.07, d + 0.02, PLINTH, { p: [0, 0.035, 0] });
  b.surf('plaster').box(w, h, d, '#e0cda8', { p: [0, h / 2, 0] });
  b.surf('masonry').box(w + 0.014, 0.018, d + 0.014, LINTEL, { p: [0, 0.29, 0] }).box(w + 0.034, 0.024, d + 0.034, LINTEL, { p: [0, h - 0.01, 0] });
  // Dressed stone at the corners.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 9; i++) b.box(i % 2 ? 0.045 : 0.03, 0.046, i % 2 ? 0.03 : 0.045, LINTEL, { p: [sx * (w / 2 - (i % 2 ? 0.02 : 0.0125)), 0.1 + i * 0.05, sz * (d / 2 - (i % 2 ? 0.0125 : 0.02))] });
  roof(b, w + 0.08, 0.23, d + 0.11, h, 'tiles', { board: '#6a4d33' });
  for (const x of [-0.11, 0.11]) {
    b.surf('plaster').box(0.075, 0.075, 0.09, '#e0cda8', { p: [x, h + 0.075, d / 2 - 0.045] });
    b.surf('glass').box(0.045, 0.05, 0.006, WINDOW, { p: [x, h + 0.076, d / 2 + 0.002] });
    roof(b, 0.12, 0.042, 0.1, h + 0.11, 'tiles', { x, z: d / 2 - 0.05, turn: true });
  }
  chimney(b, -w * 0.33, h + 0.1, -0.05, 0.2);
  chimney(b, w * 0.33, h + 0.1, -0.05, 0.2);
  door(b, 0, d / 2 + 0.004, 0.09, 0.175, '#3d4f6b');
  windows(b, w, d, [0.2, 0.42], 3, { shutters: '#66798c' });
  weather(b, h);
  return b.build();
};

export const buildBarn = () => {
  const b = new GeoBuilder();
  const w = 0.64, d = 0.42, h = 0.32;
  b.surf('masonry').box(w + 0.02, 0.07, d + 0.02, PLINTH, { p: [0, 0.035, 0] });
  b.surf('planks').box(w, h, d, '#7c5a3b', { p: [0, h / 2, 0] });
  b.surf('wood');
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.box(0.018, h, 0.012, BEAM, { p: [-w / 2 + 0.01 + i * (w - 0.02) / 4, h / 2, s * (d / 2 + 0.003)] });
  roof(b, w + 0.08, 0.3, d + 0.14, h, 'slate', { board: BEAM });
  b.surf('planks').box(0.1, 0.22, 0.014, '#5a3f28', { p: [-0.052, 0.115, d / 2 + 0.008] }).box(0.1, 0.22, 0.014, '#5a3f28', { p: [0.085, 0.115, d / 2 + 0.045], r: [0, -0.7, 0] }); // one door ajar
  b.surf('plain').box(0.1, 0.22, 0.004, '#17120e', { p: [0.052, 0.115, d / 2 + 0.006] });
  b.surf('thatch').ball(1, '#c9ad5c', { p: [0.09, 0.03, d / 2 + 0.07], s: [0.06, 0.035, 0.045] }, 1);
  weather(b, h);
  return b.build();
};

export const buildChurch = () => {
  const b = new GeoBuilder();
  const wall = '#cbc1ad';
  b.surf('masonry').box(0.44, 0.06, 0.92, PLINTH, { p: [0, 0.03, -0.1] }).box(0.42, 0.42, 0.9, wall, { p: [0, 0.21, -0.1] });
  b.add(new THREE.CylinderGeometry(0.21, 0.21, 0.42, 12, 1, false, Math.PI / 2, Math.PI), wall, { p: [0, 0.21, -0.55] });
  b.surf('tiles').add(new THREE.ConeGeometry(0.235, 0.2, 12, 1, false, Math.PI / 2, Math.PI), SLATE, { p: [0, 0.52, -0.55] });
  roof(b, 0.98, 0.29, 0.5, 0.42, 'slate', { z: -0.1, turn: true });
  // Buttresses between tall round-headed windows.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) b.surf('masonry').box(0.05, 0.3, 0.05, wall, { p: [s * 0.23, 0.15, -0.5 + i * 0.25] }).box(0.045, 0.02, 0.054, LINTEL, { p: [s * 0.232, 0.305, -0.5 + i * 0.25], r: [0, 0, -s * 0.6] });
    for (let i = 0; i < 3; i++) {
      const z = -0.375 + i * 0.25;
      b.surf('masonry').box(0.012, 0.17, 0.072, LINTEL, { p: [s * 0.21, 0.23, z] }).cyl(0.036, 0.036, 0.012, 12, LINTEL, { p: [s * 0.21, 0.315, z], r: [0, 0, Math.PI / 2] });
      b.surf('glass').box(0.014, 0.16, 0.05, '#2c3a52', { p: [s * 0.2115, 0.232, z] }).cyl(0.025, 0.025, 0.0142, 12, '#2c3a52', { p: [s * 0.2115, 0.312, z], r: [0, 0, Math.PI / 2] });
    }
  }
  // Tower: string courses, louvred belfry, clock, and a slated spire.
  b.surf('masonry').box(0.3, 0.06, 0.3, PLINTH, { p: [0, 0.03, 0.42] }).box(0.28, 0.84, 0.28, '#c2b8a3', { p: [0, 0.42, 0.42] });
  for (const y of [0.4, 0.6]) b.box(0.296, 0.018, 0.296, LINTEL, { p: [0, y, 0.42] });
  b.box(0.312, 0.036, 0.312, LINTEL, { p: [0, 0.845, 0.42] });
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; b.cone(0.018, 0.07, 6, LINTEL, { p: [Math.cos(a) * 0.195, 0.895, 0.42 + Math.sin(a) * 0.195] }); }
  b.surf('tiles').add(new THREE.ConeGeometry(0.19, 0.6, 8), SLATE, { p: [0, 1.16, 0.42], r: [0, Math.PI / 8, 0] });
  b.surf('brass').rod([0, 1.45, 0.42], [0, 1.56, 0.42], 0.0045, '#d2a947', 5).box(0.05, 0.007, 0.007, '#d2a947', { p: [0, 1.525, 0.42] }).ball(0.012, '#d2a947', { p: [0, 1.46, 0.42] }, 1);
  for (let i = 0; i < 4; i++) {
    const at = b.mark();
    b.surf('masonry').box(0.085, 0.14, 0.012, LINTEL, { p: [0, 0.71, 0.14] });
    b.surf('plain').box(0.062, 0.12, 0.014, '#241f1b', { p: [0, 0.71, 0.1405] });
    for (let k = 0; k < 5; k++) b.surf('wood', 'x').box(0.062, 0.005, 0.018, WOOD, { p: [0, 0.664 + k * 0.023, 0.143], r: [0.6, 0, 0] });
    b.place(at, { r: [0, i * Math.PI / 2, 0], p: [0, 0, 0.42] });
  }
  b.surf('paint').cyl(0.036, 0.036, 0.008, 16, '#ece6d6', { p: [0, 0.505, 0.563], r: [Math.PI / 2, 0, 0] });
  b.surf('iron').box(0.004, 0.026, 0.003, '#1d1b19', { p: [0, 0.516, 0.569] }).box(0.018, 0.004, 0.003, '#1d1b19', { p: [0.008, 0.505, 0.569] });
  door(b, 0, 0.564, 0.1, 0.185, '#5b3a22');
  weather(b, 0.42);
  return b.build();
};

export const buildManor = () => {
  const b = new GeoBuilder();
  const w = 2.2, d = 0.9, h = 0.78;
  const wall = '#e8dec6';
  b.surf('masonry').box(w + 0.04, 0.1, d + 0.04, PLINTH, { p: [0, 0.05, 0] });
  b.surf('plaster').box(w, h, d, wall, { p: [0, h / 2, 0] });
  b.surf('masonry').box(w + 0.02, 0.024, d + 0.02, LINTEL, { p: [0, h * 0.5, 0] }).box(w + 0.05, 0.034, d + 0.05, LINTEL, { p: [0, h - 0.012, 0] });
  roof(b, w + 0.08, 0.44, d + 0.14, h, 'slate');
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.22);
    b.surf('masonry').box(0.62, 0.1, 0.77, PLINTH, { p: [x, 0.05, 0.5] });
    b.surf('plaster').box(0.6, h * 0.82, 0.75, wall, { p: [x, h * 0.41, 0.5] });
    b.surf('masonry').box(0.63, 0.028, 0.78, LINTEL, { p: [x, h * 0.82 - 0.01, 0.5] });
    roof(b, 0.84, 0.35, 0.72, h * 0.82, 'slate', { x, z: 0.5, turn: true });
    for (const dx of [-0.14, 0.14]) for (const y of [0.22, 0.47]) {
      b.surf('plain').box(0.07, 0.1, 0.012, '#e9e4d6', { p: [x + dx, y, 0.877] });
      b.surf('glass').box(0.054, 0.084, 0.014, WINDOW, { p: [x + dx, y, 0.878] });
      b.surf('masonry').box(0.082, 0.01, 0.024, LINTEL, { p: [x + dx, y - 0.055, 0.884] });
    }
  }
  // Portico: steps, columns and a pediment.
  for (let i = 0; i < 3; i++) b.surf('masonry').box(0.46 + (2 - i) * 0.07, 0.022, 0.2 + (2 - i) * 0.06, LINTEL, { p: [0, 0.011 + i * 0.022, d / 2 + 0.13] });
  b.surf('plaster').box(0.5, 0.74, 0.05, '#dfd3b6', { p: [0, 0.37, d / 2 + 0.02] });
  for (const x of [-0.19, -0.065, 0.065, 0.19]) b.surf('masonry').lathe([[0.027, 0.066], [0.027, 0.08], [0.021, 0.086], [0.0185, 0.56], [0.026, 0.575], [0.028, 0.6]], 12, '#e4dcc8', { p: [x, 0, d / 2 + 0.2] });
  b.box(0.5, 0.045, 0.24, LINTEL, { p: [0, 0.62, d / 2 + 0.12] });
  b.prism(0.24, 0.15, 0.54, LINTEL, { p: [0, 0.642, d / 2 + 0.12], r: [0, Math.PI / 2, 0] });
  door(b, 0, d / 2 + 0.05, 0.14, 0.3, '#3d2a1c');
  windows(b, w, d, [0.24, 0.57], 9, { shutters: '#7d8c96' });
  for (let i = 0; i < 4; i++) chimney(b, -w / 2 + 0.25 + i * (w - 0.5) / 3, h + 0.28, 0.02, 0.24);
  for (let i = 0; i < 5; i++) {
    const x = -w / 2 + 0.36 + i * (w - 0.72) / 4;
    b.surf('plaster').box(0.09, 0.1, 0.16, wall, { p: [x, h + 0.13, d / 2 - 0.12] });
    b.surf('glass').box(0.055, 0.065, 0.006, WINDOW, { p: [x, h + 0.13, d / 2 - 0.038] });
    roof(b, 0.2, 0.05, 0.12, h + 0.175, 'slate', { x, z: d / 2 - 0.12, turn: true });
  }
  weather(b, h);
  return b.build();
};

export const buildWindmillBody = () => {
  const b = new GeoBuilder();
  b.surf('masonry').lathe([[0.37, 0], [0.365, 0.05], [0.33, 0.3], [0.285, 0.75], [0.262, 1.0]], 18, '#ddd5c2', { caps: false });
  b.surf('wood').lathe([[0.3, 0.985], [0.31, 1.0], [0.3, 1.02]], 18, '#5a4128', { caps: true });
  b.surf('planks').lathe([[0.29, 1.02], [0.24, 1.14], [0.14, 1.25], [0.02, 1.31]], 14, '#6f5234', { caps: true });
  // The gallery round the tower.
  b.surf('planks', 'x').lathe([[0.32, 0.42], [0.43, 0.42], [0.43, 0.435], [0.32, 0.435]], 18, '#6f5234', { caps: false });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; b.surf('wood').limb([Math.cos(a) * 0.42, 0.435, Math.sin(a) * 0.42], [Math.cos(a) * 0.42, 0.52, Math.sin(a) * 0.42], 0.008, 0.008, WOOD_DARK); }
  b.surf('wood').add(new THREE.TorusGeometry(0.42, 0.006, 5, 24), WOOD_DARK, { p: [0, 0.52, 0], r: [Math.PI / 2, 0, 0] });
  door(b, 0, 0.362, 0.1, 0.19, '#4a3220');
  for (const [y, z] of [[0.62, 0.298], [0.85, 0.275]]) b.surf('plain').box(0.06, 0.075, 0.02, '#e9e4d6', { p: [0, y, z] }).surf('glass').box(0.044, 0.06, 0.022, WINDOW, { p: [0, y, z + 0.0005] });
  b.surf('wood').cyl(0.032, 0.032, 0.24, 9, WOOD_DARK, { p: [0, 1.1, 0.3], r: [Math.PI / 2, 0, 0] });
  weather(b, 1.0);
  return b.build();
};

export const buildWindmillSails = () => {
  const b = new GeoBuilder();
  for (let i = 0; i < 4; i++) {
    const at = b.mark();
    b.surf('wood').box(0.026, 0.92, 0.02, WOOD_DARK, { p: [0, 0.46, 0] });
    // Lattice with canvas spread over it.
    for (let k = 0; k < 8; k++) b.box(0.165, 0.007, 0.008, WOOD, { p: [0.085, 0.2 + k * 0.095, 0.004] });
    b.box(0.007, 0.68, 0.008, WOOD, { p: [0.165, 0.53, 0.004] });
    b.surf('canvas').sheet((u, v) => [0.014 + u * 0.148, 0.2 + v * 0.66, 0.012 + Math.sin(u * Math.PI) * 0.014], 3, 4, '#ece5d3');
    b.place(at, { r: [0, 0, (-i * Math.PI) / 2] });
  }
  b.surf('iron').ball(0.045, '#3d3a37', {}, 1);
  return b.build();
};

// ---------------------------------------------------------------------------
// Camp & depot props

export const buildTent = (stripe?: string) => {
  const b = new GeoBuilder();
  const w = 0.3, h = 0.25, l = 0.37;
  // Canvas sagging a little between ridge and pegs.
  for (const s of [-1, 1]) b.surf('canvas').sheet((u, v) => [s * (w / 2) * (1 - v) * (1 + Math.sin(v * Math.PI) * -0.1), v * h - Math.sin(u * Math.PI) * v * 0.007, (u - 0.5) * l * (1 + (1 - v) * 0.05)], 8, 5, CANVAS, '#b9b09a');
  for (const e of [-1, 1]) for (const s of [-1, 1]) {
    const open = e > 0 ? 0.42 : 0;
    b.surf('canvas').sheet((u, v) => { const x = s * (w / 2) * (1 - v) * (open + (1 - open) * u); return [x, v * h, e * (l / 2 + 0.004 + (e > 0 ? (1 - u) * (1 - v) * 0.045 : 0))]; }, 4, 4, '#ded6c0', '#a89f8a');
  }
  b.surf('plain').box(w * 0.8, h * 0.8, 0.004, '#2c2823', { p: [0, 0.02, l / 2 - 0.05], s: [0.6, 0.8, 1] });
  if (stripe) for (const s of [-1, 1]) b.surf('canvas').sheet((u, v) => [s * (w / 2) * (1 - (0.8 + v * 0.2)) * 1.02 + s * 0.002, (0.8 + v * 0.2) * h + 0.003, (u - 0.5) * l * 1.03], 6, 1, stripe);
  b.surf('wood').limb([0, 0, l / 2 - 0.004], [0, h + 0.035, l / 2 - 0.004], 0.008, 0.008, WOOD).limb([0, h - 0.02, -l / 2], [0, h + 0.03, -l / 2], 0.008, 0.008, WOOD);
  // Guy ropes to their pegs.
  b.surf('linen');
  for (const e of [-1, 1]) { b.rod([0, h, e * l / 2], [0, 0, e * (l / 2 + 0.15)], 0.0018, '#c9bd9f', 4); for (const s of [-1, 1]) b.rod([s * w * 0.42, h * 0.16, e * l * 0.4], [s * (w / 2 + 0.05), 0, e * l * 0.42], 0.0016, '#c9bd9f', 4); }
  b.shade((_x, y, _z, _nx, ny) => 0.84 + Math.min(0.16, y * 1.2) + ny * 0.03);
  return b.build();
};

export const buildMarquee = (stripe: string) => {
  const b = new GeoBuilder();
  const w = 0.52, d = 0.42, h = 0.21;
  b.surf('canvas');
  // Striped walls hanging in folds.
  for (let i = 0; i < 26; i++) {
    const wall = (u: number, v: number): V3 => {
      const t = ((i + u) / 26) * 4, side = Math.floor(t) % 4, k = t - Math.floor(t), f = Math.sin((i + u) * 3.2) * 0.005 * (1 - v);
      const p: [number, number][] = [[-w / 2 + k * w, d / 2 + f], [w / 2 + f, d / 2 - k * d], [w / 2 - k * w, -d / 2 - f], [-w / 2 - f, -d / 2 + k * d]];
      return [p[side][0], v * h, p[side][1]];
    };
    if (i === 3) continue; // the way in
    b.sheet(wall, 2, 1, i % 2 ? stripe : CANVAS, '#b9b09a');
  }
  b.surf('plain').box(0.09, h * 0.96, 0.004, '#2a2622', { p: [0.02, h * 0.48, d / 2 - 0.04] });
  b.surf('canvas').sheet((u, v) => { const x = (u - 0.5) * (w + 0.05) * (1 - v * 0.42); return [x, h - 0.004 + v * 0.2 - Math.sin(v * Math.PI) * 0.018, (d / 2 + 0.026) * (1 - v)]; }, 8, 6, CANVAS, '#b9b09a');
  b.sheet((u, v) => { const x = (0.5 - u) * (w + 0.05) * (1 - v * 0.42); return [x, h - 0.004 + v * 0.2 - Math.sin(v * Math.PI) * 0.018, -(d / 2 + 0.026) * (1 - v)]; }, 8, 6, CANVAS, '#b9b09a');
  for (const s of [-1, 1]) b.sheet((u, v) => { const z = (u - 0.5) * -s * (d + 0.052) * (1 - v); return [s * (w / 2 + 0.025) * (1 - v * 0.42), h - 0.004 + v * 0.2 - Math.sin(v * Math.PI) * 0.018, z]; }, 6, 6, CANVAS, '#b9b09a');
  // A scalloped valance in the regiment's colour.
  for (let i = 0; i < 4; i++) { const at = b.mark(), L = i % 2 ? d + 0.052 : w + 0.05, D = i % 2 ? w / 2 + 0.026 : d / 2 + 0.027; b.sheet((u, v) => [(u - 0.5) * L, h + 0.002 - v * (0.024 + Math.abs(Math.sin(u * Math.PI * 7)) * 0.012), D], 22, 1, stripe); b.place(at, { r: [0, i * Math.PI / 2, 0] }); }
  b.surf('wood').rod([0, 0.3, 0], [0, 0.52, 0], 0.006, WOOD, 6).surf('brass').ball(0.013, '#d2a947', { p: [0, 0.525, 0] }, 1);
  b.surf('linen');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.rod([sx * (w / 2 + 0.02), h, sz * (d / 2 + 0.02)], [sx * (w / 2 + 0.15), 0, sz * (d / 2 + 0.12)], 0.0018, '#c9bd9f', 4);
  b.shade((_x, y, _z, _nx, ny) => 0.84 + Math.min(0.16, y * 1.1) + ny * 0.03);
  return b.build();
};

export const buildCrates = () => {
  const b = new GeoBuilder();
  const crate = (x: number, y: number, z: number, r: number, s = 0.12) => {
    const at = b.mark();
    b.surf('planks', 'x').box(s, s, s, '#a07d4c', {});
    b.surf('wood');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.013, s + 0.006, 0.013, '#7a5a34', { p: [sx * s / 2, 0, sz * s / 2] });
    b.surf('wood', 'x');
    for (const e of [-1, 1]) for (const sz of [-1, 1]) b.box(s, 0.012, 0.008, '#7a5a34', { p: [0, e * s * 0.44, sz * (s / 2 + 0.002)] }).box(0.008, 0.012, s, '#7a5a34', { p: [sz * (s / 2 + 0.002), e * s * 0.44, 0] });
    b.place(at, { p: [x, y + s / 2, z], r: [0, r, 0] });
  };
  crate(0, 0, 0, 0.1); crate(0.13, 0, 0.02, -0.1); crate(0.06, 0.12, 0.01, 0.3, 0.11);
  crate(-0.05, 0, 0.14, 0.4, 0.1);
  const barrel = (x: number, z: number, lying = false) => {
    const at = b.mark();
    b.surf('planks').lathe([[0.037, 0], [0.043, 0.03], [0.0455, 0.06], [0.043, 0.09], [0.037, 0.12]], 14, '#8a6438', { caps: true });
    b.surf('iron');
    for (const [y, r] of [[0.012, 0.0398], [0.036, 0.0446], [0.084, 0.0446], [0.108, 0.0398]]) b.lathe([[r, y - 0.005], [r + 0.0008, y], [r, y + 0.005]], 14, '#4c4a47', { caps: false });
    b.place(at, lying ? { p: [x, 0.045, z - 0.06], r: [Math.PI / 2, 0, 0.3] } : { p: [x, 0, z] });
  };
  barrel(0.26, -0.05); barrel(0.32, 0.06, true); barrel(0.21, 0.08);
  b.surf('canvas');
  for (const [x, y, z, r] of [[-0.18, 0.036, -0.06, 0.2], [-0.16, 0.036, 0.04, -0.3], [-0.17, 0.086, -0.01, 0.5]] as const) b.loft([
    { c: [x - 0.066, y, z], a: 0.022, b: 0.018 }, { c: [x - 0.05, y, z], a: 0.045, b: 0.034 }, { c: [x, y + 0.002, z], a: 0.05, b: 0.037, n: 2.6 }, { c: [x + 0.05, y, z], a: 0.045, b: 0.034 }, { c: [x + 0.066, y, z], a: 0.02, b: 0.016 },
  ], 10, r > 0 ? '#cdbd93' : '#c2b083', { ref: [0, 1, 0], caps: true });
  b.shade((_x, y, _z, _nx, ny) => (0.86 + 0.14 * ny) * (y < 0.02 ? 0.78 : 1));
  return b.build();
};

export const buildWagon = () => {
  const b = new GeoBuilder();
  b.surf('planks', 'z').box(0.22, 0.014, 0.42, '#8a6a42', { p: [0, 0.128, 0] });
  for (const s of [-1, 1]) b.box(0.012, 0.062, 0.42, '#7a5a35', { p: [s * 0.107, 0.162, 0] });
  b.surf('planks', 'x').box(0.22, 0.062, 0.012, '#7a5a35', { p: [0, 0.162, 0.207] }).box(0.22, 0.062, 0.012, '#7a5a35', { p: [0, 0.162, -0.207] });
  // The tilt, stretched over its hoops.
  b.surf('canvas', 'x').sheet((u, v) => { const a = (u - 0.5) * Math.PI, hoop = 1 - Math.abs(Math.sin(v * Math.PI * 4)) * 0.045; return [Math.sin(a) * 0.118 * hoop, 0.185 + Math.cos(a) * 0.115 * hoop, (v - 0.5) * 0.42]; }, 10, 16, CANVAS, '#a89f8a');
  b.surf('wood');
  for (const z of [-0.14, 0.14]) {
    b.surf('wood', 'x').box(0.27, 0.016, 0.016, WOOD_DARK, { p: [0, 0.08, z] });
    for (const x of [-0.135, 0.135]) {
      const R = 0.08;
      b.surf('iron').add(new THREE.TorusGeometry(R, 0.0045, 5, 18), '#6a6c72', { p: [x, R, z], r: [0, Math.PI / 2, 0] });
      b.surf('wood').add(new THREE.TorusGeometry(R - 0.007, 0.007, 5, 18), '#7a5a35', { p: [x, R, z], r: [0, Math.PI / 2, 0] });
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI; b.limb([x, R + Math.cos(a) * (R - 0.01), z + Math.sin(a) * (R - 0.01)], [x, R - Math.cos(a) * (R - 0.01), z - Math.sin(a) * (R - 0.01)], 0.006, 0.006, '#7a5a35'); }
      b.cyl(0.014, 0.014, 0.024, 8, WOOD_DARK, { p: [x, R, z], r: [0, 0, Math.PI / 2] });
    }
  }
  b.surf('wood', 'z').rod([0, 0.085, 0.2], [0, 0.03, 0.52], 0.007, WOOD, 6);
  b.shade((_x, y, _z, _nx, ny) => (0.85 + 0.15 * ny) * (y < 0.03 ? 0.8 : 1));
  return b.build();
};

export const buildFlagpole = (height: number) => {
  const b = new GeoBuilder();
  b.surf('paint').cyl(0.011, 0.018, height, 10, '#e4ded0', { p: [0, height / 2, 0] });
  b.surf('brass').ball(0.022, '#d2a947', { p: [0, height + 0.018, 0] }, 2);
  b.surf('masonry').cyl(0.06, 0.085, 0.06, 12, STONE_DARK, { p: [0, 0.03, 0] });
  b.surf('linen').rod([0.016, 0.3, 0], [0.013, height - 0.02, 0], 0.0018, '#d8cdb4', 4);
  return b.build();
};

export const buildBrazier = () => {
  const b = new GeoBuilder();
  b.surf('iron');
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    b.limb([Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07], [Math.cos(a) * 0.03, 0.18, Math.sin(a) * 0.03], 0.012, 0.012, '#2b2a28');
  }
  b.lathe([[0.03, 0.168], [0.052, 0.182], [0.068, 0.21], [0.072, 0.232], [0.066, 0.232]], 14, '#4a4642', { caps: 'start' });
  b.surf('earth').cyl(0.066, 0.066, 0.01, 14, '#241d18', { p: [0, 0.222, 0] });
  for (let i = 0; i < 7; i++) b.lump(0.016, i % 2 ? '#3a2a20' : '#1d1815', { p: [Math.cos(i * 2.4) * 0.034, 0.232, Math.sin(i * 2.4) * 0.034], r: [i, i, 0] });
  return b.build();
};

export const buildPlaza = () => {
  const b = new GeoBuilder();
  b.surf('masonry', 'x').cyl(0.95, 0.98, 0.06, 40, '#b1aa98', { p: [0, 0.0, 0] });
  b.cyl(0.62, 0.62, 0.065, 36, '#c3bba6', { p: [0, 0.006, 0] });
  b.cyl(0.18, 0.2, 0.07, 24, '#8f8878', { p: [0, 0.01, 0] });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    b.box(0.05, 0.068, 0.3, '#9d9583', { p: [Math.cos(a) * 0.78, 0.004, Math.sin(a) * 0.78], r: [0, -a, 0] });
  }
  return b.build();
};

export const buildStoneWall = (length: number) => {
  const b = new GeoBuilder();
  const n = Math.max(2, Math.round(length / 0.055));
  // Dry stone: uneven courses with a row of copes on edge.
  b.surf('plaster');
  for (let row = 0; row < 3; row++) for (let i = 0; i < n; i++) {
    const h = ((i * 37 + row * 17) % 10) / 10, x = -length / 2 + (i + 0.5 + (row % 2) * 0.4 - 0.2) * (length / n);
    b.box(length / n * (0.92 + h * 0.12), 0.03, 0.07 - row * 0.006 + h * 0.008, h > 0.5 ? '#a49c8b' : '#8f8776', { p: [x, 0.013 + row * 0.028, (h - 0.5) * 0.008], r: [0, (h - 0.5) * 0.12, (h - 0.5) * 0.1] });
  }
  for (let i = 0; i < n; i++) b.box(length / n * 0.62, 0.028, 0.06, i % 3 ? '#9b9382' : '#867e6e', { p: [-length / 2 + (i + 0.5) * (length / n), 0.096, 0], r: [0, 0, ((i * 7) % 5 - 2) * 0.09] });
  b.stain('#7d8a4a', (_x, y) => Math.max(0, y - 0.085) * 9);
  b.shade((_x, y, _z, _nx, ny) => (0.84 + 0.16 * ny) * (y < 0.015 ? 0.78 : 1));
  return b.build();
};

export const buildFence = (length: number) => {
  const b = new GeoBuilder();
  const n = Math.max(2, Math.round(length / 0.2));
  b.surf('wood');
  for (let i = 0; i <= n; i++) b.limb([-length / 2 + (i * length) / n, 0, 0], [-length / 2 + (i * length) / n + ((i * 13) % 5 - 2) * 0.002, 0.135, 0], 0.017, 0.017, '#8a6c49');
  b.surf('wood', 'x');
  for (const [y, k] of [[0.108, 0.006], [0.07, -0.005], [0.034, 0.004]]) b.limb([-length / 2, y, 0.01], [length / 2, y + k, 0.01], 0.014, 0.0075, '#94754f');
  b.shade((_x, y) => 0.8 + Math.min(0.2, y * 2.2));
  return b.build();
};

export const buildHaystack = () => {
  const b = new GeoBuilder();
  b.surf('thatch').lathe([[0.125, 0], [0.142, 0.03], [0.146, 0.08], [0.128, 0.14], [0.09, 0.2], [0.045, 0.25], [0.008, 0.275]], 16, '#cdb063', { caps: false });
  b.surf('wood').rod([0, 0.25, 0], [0.004, 0.315, 0], 0.005, WOOD, 5);
  b.surf('thatch').ball(1, '#c4a657', { p: [0.13, 0.014, 0.06], s: [0.06, 0.02, 0.045] }, 1);
  b.shade((_x, y, _z, _nx, ny) => 0.78 + Math.min(0.2, y * 1.6) + ny * 0.04);
  return b.build();
};

export const buildWell = () => {
  const b = new GeoBuilder();
  b.surf('masonry').lathe([[0.092, 0], [0.09, 0.09], [0.096, 0.092], [0.096, 0.108], [0.072, 0.108], [0.072, 0.05]], 16, STONE, { caps: false });
  b.surf('glass').cyl(0.072, 0.072, 0.001, 16, '#1d2a30', { p: [0, 0.056, 0] });
  b.surf('wood').box(0.016, 0.24, 0.016, WOOD, { p: [-0.084, 0.16, 0] }).box(0.016, 0.24, 0.016, WOOD, { p: [0.084, 0.16, 0] });
  b.surf('wood', 'x').rod([-0.1, 0.22, 0], [0.1, 0.22, 0], 0.012, WOOD_DARK, 7);
  roof(b, 0.24, 0.08, 0.18, 0.272, 'tiles');
  b.shade((_x, _y, _z, _nx, ny) => 0.88 + 0.12 * ny);
  return b.build();
};

export interface BridgeSpec {
  /** Landings on the two banks, along local +X from the bridge's centre. */
  x0: number;
  x1: number;
  /** Open water under the deck, in the same frame. */
  w0: number;
  w1: number;
  width: number;
  /** Shift in x per unit of z, so the ends and piers lie along a river crossing at an angle. */
  skew: number;
  /** Walkable deck height at local x, measured before the skew. */
  deck: (x: number) => number;
}

/**
 * A stone road bridge running along local +X from bank to bank: arches over
 * the water on pointed cutwaters, a humped roadway, parapets and end posts.
 * A skewed bridge is built square, then sheared to the river's angle.
 */
export const buildStoneBridge = ({ x0, x1, w0, w1, width, skew, deck }: BridgeSpec) => {
  const b = new GeoBuilder();
  const BED = -0.6, SPRING = -0.12;
  const n = Math.max(8, Math.ceil((x1 - x0) / 0.12));
  const xs = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n);
  const extrude = (shape: THREE.Shape, depth: number, z: number, color: string) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    g.translate(0, 0, z - depth / 2);
    b.add(g, color);
  };
  // A strip following the deck's profile between two heights above it.
  const band = (lo: number, hi: number, depth: number, z: number, color: string) => {
    const s = new THREE.Shape();
    s.moveTo(x0, deck(x0) + lo);
    for (const x of xs) s.lineTo(x, deck(x) + hi);
    for (let i = n; i > 0; i--) s.lineTo(xs[i], deck(xs[i]) + lo);
    extrude(s, depth, z, color);
  };

  // Arches across the open water, with piers between them.
  const { from: arches, span } = archesOf(x0, x1, w0, w1), count = arches.length;

  // Body: the deck's profile on top, abutments and piers down into the river bed,
  // and each arch cut out of the underside.
  const body = new THREE.Shape();
  body.moveTo(x0, BED);
  for (const x of xs) body.lineTo(x, deck(x) - 0.015);
  body.lineTo(x1, BED);
  for (let k = count - 1; k >= 0; k--) {
    const l = arches[k], r = l + span, c = (l + r) / 2, hw = span / 2;
    let room = Infinity;
    for (let t = 0; t <= 1; t += 0.1) room = Math.min(room, deck(l + span * t) - 0.1 - SPRING);
    const rise = clamp(room, 0.03, hw);
    body.lineTo(r, BED);
    body.lineTo(r, SPRING);
    for (let j = 1; j < 14; j++) {
      const a = (Math.PI * j) / 14;
      body.lineTo(c + hw * Math.cos(a), SPRING + rise * Math.sin(a));
    }
    body.lineTo(l, SPRING);
    body.lineTo(l, BED);
  }
  b.surf('masonry');
  extrude(body, width - 0.04, 0, '#a39b89');

  b.surf('earth');
  band(-0.03, 0, width - 0.16, 0, '#a08d6b'); // roadway
  b.surf('masonry');
  band(-0.07, -0.04, width + 0.02, 0, STONE_DARK); // string course
  for (const side of [-1, 1]) {
    const z = side * (width / 2 - 0.035);
    band(-0.02, 0.11, 0.07, z, STONE); // parapet
    band(0.11, 0.135, 0.09, z, STONE_DARK); // coping
    for (const x of [x0 + 0.07, x1 - 0.07]) {
      b.box(0.14, 0.24, 0.13, STONE_DARK, { p: [x, deck(x) + 0.08, z] });
      b.box(0.17, 0.03, 0.16, STONE, { p: [x, deck(x) + 0.215, z] });
    }
    // Pointed cutwaters on both faces of every pier.
    for (let k = 1; k < count; k++) {
      const px = arches[k] - PIER / 2, h = SPRING + 0.1 - BED;
      const r: V3 = [0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0];
      const pz = side * (width / 2 - 0.05);
      b.add(new THREE.CylinderGeometry(PIER / 2 + 0.01, PIER / 2 + 0.01, h, 2, 1, false, 0, Math.PI), '#958d7c', { p: [px, BED + h / 2, pz], r });
      b.add(new THREE.ConeGeometry(PIER / 2 + 0.01, 0.12, 2, 1, false, 0, Math.PI), STONE_DARK, { p: [px, SPRING + 0.16, pz], r });
    }
  }
  const geo = b.build();
  // Skew the whole bridge (x += skew * z) so abutments, piers and cutwaters follow the banks.
  if (skew) geo.applyMatrix4(new THREE.Matrix4().set(1, 0, skew, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1));
  return geo;
};
