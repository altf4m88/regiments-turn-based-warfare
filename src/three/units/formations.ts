import { hash2 } from '../core/noise';

/** A position in a formation, in the regiment's local frame (forward = +Z). */
export interface Slot {
  x: number;
  z: number;
  /** Heading relative to the regiment's heading. */
  h: number;
}

export type FormationMode = 'line' | 'column' | 'square' | 'skirmish' | 'battery' | 'twinbattery' | 'squadron' | 'loose'
  /** Horse artillery in action, its team standing clear of the gun; and on the move, the gun hooked to its limber behind the horses. */
  | 'horsebattery' | 'limbered';

/** How far the two pieces of a Position Battery stand to either side of its middle: the 12-pounder on the right. */
export const TWIN_X = [-0.41, 0.41];

/** Where a battery's piece stands. */
export const pieceSpot = (mode: FormationMode, piece = 0) => (mode === 'horsebattery' ? { x: 0.2, z: 0.24 } : { x: mode === 'twinbattery' ? TWIN_X[piece] : 0, z: 0.12 });

/** The gunners' own horses, from right to left: held in a row behind the gun, its trail between the first two; or on either side of the team as it goes, from the limber's axle. */
export const mountSlot = (mode: FormationMode, i: number): Slot =>
  mode === 'limbered' ? { x: i < 2 ? -0.37 : 0.37, z: i % 2 ? 0.42 : -0.36, h: 0 } : { x: [0.02, 0.385, 0.57, 0.755][i], z: -0.66 - (i % 2) * 0.04, h: 0 };

const LINE_DX = 0.17;
const LINE_DZ = 0.2;

/** Rank-and-file slots for `n` figures. */
export const rankSlots = (mode: FormationMode, n: number, seed: number): Slot[] => {
  const out: Slot[] = [];
  if (n <= 0) return out;
  switch (mode) {
    case 'line': {
      const ranks = n >= 9 ? 3 : n >= 4 ? 2 : 1;
      const files = Math.ceil(n / ranks);
      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / files), f = i % files;
        const inRank = r < ranks - 1 ? files : n - files * (ranks - 1);
        out.push({ x: (f - (inRank - 1) / 2) * LINE_DX, z: 0.2 - r * LINE_DZ, h: 0 });
      }
      break;
    }
    case 'column': {
      const cols = n >= 6 ? 3 : n >= 2 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / cols), c = i % cols;
        out.push({ x: (c - (cols - 1) / 2) * 0.16, z: 0.62 - r * 0.18, h: 0 });
      }
      break;
    }
    case 'square': {
      // Hollow square, two ranks deep when there are enough men, every face looking out.
      const ring = (count: number, L: number) => {
        for (let i = 0; i < count; i++) {
          const s = ((i + 0.5) / count) * 4 * L;
          const side = Math.min(3, Math.floor(s / L));
          const u = s - side * L - L / 2;
          if (side === 0) out.push({ x: u, z: L / 2, h: 0 });
          else if (side === 1) out.push({ x: L / 2, z: -u, h: Math.PI / 2 });
          else if (side === 2) out.push({ x: -u, z: -L / 2, h: Math.PI });
          else out.push({ x: -L / 2, z: u, h: -Math.PI / 2 });
        }
      };
      if (n >= 16) {
        const outer = Math.ceil(n / 2);
        ring(outer, 1.08);
        ring(n - outer, 0.8);
      } else {
        ring(n, n >= 8 ? 0.8 : 0.55);
      }
      break;
    }
    case 'skirmish': {
      const cols = Math.ceil(n / 2);
      for (let i = 0; i < n; i++) {
        const row = i % 2, col = Math.floor(i / 2);
        out.push({
          x: (col - (cols - 1) / 2) * 0.27 + (hash2(i, 1, seed) - 0.5) * 0.09 + row * 0.12,
          z: (row === 0 ? 0.28 : -0.06) + (hash2(i, 2, seed) - 0.5) * 0.14,
          h: (hash2(i, 3, seed) - 0.5) * 0.7,
        });
      }
      break;
    }
    case 'battery':
    case 'twinbattery': {
      // Spongeman and loader at the muzzle, firer at the breech, gun captain by the trail.
      const crew: Slot[] = [
        { x: -0.29, z: 0.36, h: 0.35 },
        { x: 0.28, z: 0.3, h: -0.3 },
        { x: 0.26, z: -0.14, h: -0.45 },
        { x: -0.16, z: -0.5, h: 0.12 },
      ];
      for (let i = 0; i < n; i++) {
        const c = crew[i % crew.length];
        out.push(mode === 'battery' ? c : { ...c, x: c.x + TWIN_X[Math.floor(i / 4) % 2] });
      }
      break;
    }
    case 'horsebattery': {
      // As beside any gun, but with the trail end left clear for the limber.
      const at = pieceSpot(mode);
      for (const s of [{ x: -0.29, z: 0.24, h: 0.35 }, { x: 0.28, z: 0.18, h: -0.3 }, { x: 0.26, z: -0.26, h: -0.45 }, { x: -0.17, z: -0.38, h: 0.12 }].slice(0, n)) out.push({ x: at.x + s.x, z: at.z + s.z, h: s.h });
      break;
    }
    case 'squadron':
    case 'loose': {
      const loose = mode === 'loose';
      const perRank = n > 4 ? Math.ceil(n / 2) : n;
      const ranks = Math.ceil(n / perRank);
      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / perRank), f = i % perRank;
        const inRank = r < ranks - 1 ? perRank : n - perRank * (ranks - 1);
        const jx = loose ? (hash2(i, 5, seed) - 0.5) * 0.14 : 0;
        const jz = loose ? (hash2(i, 6, seed) - 0.5) * 0.2 : 0;
        out.push({ x: (f - (inRank - 1) / 2) * (loose ? 0.38 : 0.3) + jx, z: 0.34 - r * 0.68 + jz, h: loose ? (hash2(i, 7, seed) - 0.5) * 0.3 : 0 });
      }
      break;
    }
  }
  return out;
};

/** Slots for the colour party, officer and drummer, the gun itself, and the limber with its team. */
export const specialSlot = (mode: FormationMode, role: 'bearer' | 'officer' | 'drummer' | 'gun' | 'gun2' | 'guidon' | 'team', n: number): Slot => {
  if (role === 'team') return mode === 'limbered' ? { x: 0, z: -0.02, h: 0 } : { x: -0.55, z: -0.72, h: 0 };
  if (mode === 'limbered' && role === 'gun') return { x: 0, z: -0.6, h: Math.PI };
  if (mode === 'square') {
    if (role === 'bearer') return { x: 0, z: 0, h: 0 };
    if (role === 'officer') return { x: 0.2, z: 0.12, h: 0.4 };
    return { x: -0.2, z: -0.12, h: -0.4 };
  }
  if (mode === 'column') {
    const rows = Math.ceil(n / (n >= 6 ? 3 : 2));
    if (role === 'officer') return { x: 0, z: 0.86, h: 0 };
    if (role === 'drummer') return { x: 0.3, z: 0.6, h: 0 };
    return { x: 0, z: 0.62 - rows * 0.18 - 0.02, h: 0 };
  }
  if (mode === 'line') {
    const ranks = n >= 9 ? 3 : n >= 4 ? 2 : 1;
    const files = Math.max(1, Math.ceil(n / ranks));
    const half = ((files - 1) / 2) * LINE_DX;
    if (role === 'bearer') return { x: 0, z: 0.2 - ranks * LINE_DZ - 0.04, h: 0 };
    if (role === 'officer') return { x: half + 0.2, z: 0.26, h: -0.3 };
    return { x: -half - 0.16, z: 0.0, h: 0.2 };
  }
  if (role === 'gun' || role === 'gun2') return { ...pieceSpot(mode, role === 'gun' ? 0 : 1), h: 0 };
  // The guidon rides on the right of the front rank.
  if (role === 'guidon') { const front = n > 4 ? Math.ceil(n / 2) : n; return { x: -((front + 1) / 2) * (mode === 'loose' ? 0.38 : 0.3), z: 0.34, h: 0 }; }
  if (role === 'officer') return { x: 0, z: -0.46, h: 0 };
  return { x: 0, z: -0.4, h: 0 };
};

/** Ranks a formed line stands in. */
export const lineRanks = (n: number) => (n >= 9 ? 3 : n >= 4 ? 2 : 1);

/** Whether a figure's place is in the front rank of a line, or on the outside of a square. */
export const isFront = (mode: FormationMode, slot: number, n: number) =>
  mode === 'line' ? lineRanks(n) > 1 && slot < Math.ceil(n / lineRanks(n)) : mode === 'square' ? (n >= 16 ? slot < Math.ceil(n / 2) : slot % 2 === 0) : false;

/** Where the spongeman stands to work the rammer, from the piece's own place: in front of the muzzle, facing back down the bore. */
export const RAMMING: Slot = { x: -0.07, z: 0.62, h: Math.PI - 0.22 };
