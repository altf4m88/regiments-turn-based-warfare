import { clamp, lerp } from '../core/constants';

/**
 * A stone bridge carrying the road over the river, reaching bank to bank. It
 * runs straight along the road's line through the water; where the river
 * crosses that line at an angle the bridge is skewed, so its ends and piers
 * sit square to the banks.
 */
export interface Bridge {
  /** Road tiles the bridge carries (the game's crossing tiles). */
  tiles: { tx: number; ty: number }[];
  /** A point on the deck's centreline, and the unit direction the deck runs in. */
  ox: number;
  oz: number;
  dx: number;
  dz: number;
  /** Shift along the deck of its ends and piers, per unit of distance across it. */
  skew: number;
  /** Landings on the two banks, as distance along the centreline from (ox, oz) (a0 < a1). */
  a0: number;
  a1: number;
  /** Deck height at each landing, and at the crown. */
  h0: number;
  h1: number;
  peak: number;
  /** Extent of open water under the deck, in the same unskewed frame as a0/a1. */
  w0: number;
  w1: number;
}

/** A point in a bridge's frame: `u` along the deck (unskewed, like a0/a1), `c` across it. */
export const deckFrame = (b: Bridge, x: number, z: number) => {
  const rx = x - b.ox, rz = z - b.oz;
  const c = -rx * b.dz + rz * b.dx;
  return { u: rx * b.dx + rz * b.dz - b.skew * c, c };
};

/** World position of a point given in a bridge's frame. */
export const deckPoint = (b: Bridge, u: number, c: number) => {
  const s = u + b.skew * c;
  return { x: b.ox + b.dx * s - b.dz * c, z: b.oz + b.dz * s + b.dx * c };
};

/** Walkable deck height at `u` along the bridge (see deckFrame): a shallow hump from bank to bank. */
export const deckHeight = (b: Bridge, u: number) => {
  const t = clamp((u - b.a0) / (b.a1 - b.a0), 0, 1);
  const k = 2 * t - 1;
  return lerp(b.h0, b.h1, t) + (b.peak - (b.h0 + b.h1) / 2) * (1 - k * k);
};

/** How thick the piers between a bridge's arches are. */
export const PIER = 0.2;

/** The arches over the water between two landings (`x0`, `x1`) and the banks (`w0`, `w1`): where each begins, and how wide they are. */
export const archesOf = (x0: number, x1: number, w0: number, w1: number) => {
  const lo = Math.max(x0 + 0.3, w0 - 0.1), hi = Math.min(x1 - 0.3, w1 + 0.1);
  const count = Math.max(1, Math.round((hi - lo) / 0.9));
  const span = (hi - lo - PIER * (count - 1)) / count;
  return { from: Array.from({ length: count }, (_, k) => lo + k * (span + PIER)), span };
};
