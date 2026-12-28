import { BRIDGE_WIDTH, TILE, WATER_LEVEL, tileCenter } from '../core/constants';
import { Bridge, archesOf, deckFrame, deckPoint } from './bridges';

export interface Spot { x: number; y: number }
/** A point on the water; at a `gate` the boat must be in line with the arch it is about to pass, or has just passed. */
export interface Point { x: number; z: number; gate?: boolean }

/** What boats need to know of the land around the river. */
interface Land {
  height(x: number, z: number): number;
  readonly bridges: Bridge[];
  /** The river beyond the map: from its northern end, and from its southern. */
  readonly riverPolylines: Point[][];
}

/** Half a boat's length and beam, and the length of it that must have water under it. */
const HALF = 0.9, BEAM = 0.26, KEEL = 0.82;
/** Where a boat has to be in line with the arch it will pass through, from the middle of the bridge; nearer where the bank is in the way. */
const LINE_UP = 1.5, FACE = 0.6;

const key = (t: Spot) => t.y * 1000 + t.x;

/**
 * The river as boats use it: which of its tiles the channel joins, the line to steer from one
 * to another, and how a boat lies in the stream.
 */
export class Waterways {
  private joined = new Map<number, Spot[]>();

  constructor(private land: Land) {}

  /** The channel runs from one river tile to another, next to it or on the far side of a bridge. */
  join(a: Spot, b: Spot) {
    for (const [p, q] of [[a, b], [b, a]]) {
      const list = this.joined.get(key(p));
      if (list) list.push(q); else this.joined.set(key(p), [q]);
    }
  }

  /** The tiles on the shortest way by water between two of them, without the first; null where there is none. */
  route(from: Spot, to: Spot): Spot[] | null {
    const best = new Map([[key(from), 0]]), queue: { t: Spot; far: number; way: Spot[] }[] = [{ t: from, far: 0, way: [] }];
    while (queue.length) {
      queue.sort((a, b) => a.far - b.far);
      const { t, far, way } = queue.shift()!;
      if (t.x === to.x && t.y === to.y) return way;
      for (const n of this.joined.get(key(t)) ?? []) {
        const d = far + Math.hypot(n.x - t.x, n.y - t.y);
        if (d >= (best.get(key(n)) ?? Infinity)) continue;
        best.set(key(n), d);
        queue.push({ t: n, far: d, way: [...way, n] });
      }
    }
    return null;
  }

  /** The line to steer from one river tile to another: down the middle of the channel, and through the middle of an arch wherever a bridge stands. */
  course(from: Spot, to: Spot): Point[] {
    const out: Point[] = [], way = this.route(from, to) ?? [to];
    let a = tileCenter(from.x, from.y);
    way.forEach((t, i) => {
      const b = i === way.length - 1 ? this.berth(t) : tileCenter(t.x, t.y);
      for (const bridge of this.land.bridges) {
        const p = deckFrame(bridge, a.x, a.z), q = deckFrame(bridge, b.x, b.z);
        if (p.c * q.c >= 0) continue;
        const u = p.u + ((q.u - p.u) * p.c) / (p.c - q.c), { from: starts, span } = archesOf(bridge.a0, bridge.a1, bridge.w0, bridge.w1);
        if (u < bridge.a0 || u > bridge.a1) continue;
        const mid = starts.map(s => s + span / 2).reduce((m, s) => (Math.abs(s - u) < Math.abs(m - u) ? s : m));
        for (const { c } of [p, q]) {
          let d = Math.min(LINE_UP, Math.abs(c)), at = deckPoint(bridge, mid, Math.sign(c) * d);
          while (d > FACE && this.land.height(at.x, at.z) > WATER_LEVEL - 0.14) at = deckPoint(bridge, mid, Math.sign(c) * (d -= 0.1));
          out.push({ ...at, gate: true });
        }
      }
      out.push(b);
      a = b;
    });
    return out;
  }

  /** Which way the stream runs at a tile, as a heading; it may as well run the other way. */
  stream(t: Spot): number {
    const ways = (this.joined.get(key(t)) ?? []).map(n => { const d = Math.hypot(n.x - t.x, n.y - t.y); return { x: (n.x - t.x) / d, z: (n.y - t.y) / d }; });
    if (!ways.length) return 0;
    // From one of its neighbours to the one most nearly opposite.
    let dir = ways[0], open = 1;
    ways.forEach((a, i) => ways.slice(i + 1).forEach(b => {
      const dot = a.x * b.x + a.z * b.z;
      if (dot < open) { open = dot; dir = { x: b.x - a.x, z: b.z - a.z }; }
    }));
    return Math.atan2(dir.x, dir.z);
  }

  /** Where a boat lies when it stops at a tile: in the middle of the stream, afloat from end to end and clear of any bridge. */
  berth(t: Spot): Point {
    const at = tileCenter(t.x, t.y), h = this.stream(t);
    const place = (d: number) => ({ x: at.x + Math.sin(h) * d, z: at.z + Math.cos(h) * d });
    /** How far it is from under the nearest bridge, or -1 where it would run aground. */
    const room = ({ x, z }: Point) => (!this.floats(x, z, h) ? -1 : Math.min(0.08, ...this.land.bridges.map(b => {
      const { u, c } = deckFrame(b, x, z), across = Math.abs(Math.cos(h) * b.dx - Math.sin(h) * b.dz);
      return u < b.a0 - 0.3 || u > b.a1 + 0.3 ? 1 : Math.max(0, Math.abs(c) - BRIDGE_WIDTH / 2 - HALF * across - BEAM * Math.sqrt(1 - across * across));
    })));
    let best = at, most = room(at);
    for (let d = 0.1; d < 1.05 && most < 0.08; d += 0.1) for (const p of [place(d), place(-d)]) {
      const r = room(p);
      if (r > most + 1e-6) { best = p; most = r; }
    }
    return best;
  }

  /** Whether a boat would float from end to end, lying here on this heading. */
  floats(x: number, z: number, heading: number): boolean {
    const sx = Math.sin(heading) * KEEL, sz = Math.cos(heading) * KEEL;
    return [-1, -0.5, 0.5, 1].every(k => this.land.height(x + sx * k, z + sz * k) < WATER_LEVEL - 0.02);
  }

  /** How a new boat comes to its tile: down the river from its own side of the field, as far as nobody lies in the way, or in from beyond the map. */
  approach(t: Spot, south: boolean, taken: (x: number, y: number) => boolean): Point[] {
    const beyond = this.land.riverPolylines[south ? 1 : 0] ?? [], FAR = 3;
    const end = beyond[0] && { x: Math.floor(beyond[0].x / TILE), y: Math.floor(beyond[0].z / TILE) };
    const way = end && this.route(t, end);
    if (!way) return [this.berth(t)];
    const stop = way.findIndex(s => taken(s.x, s.y)), clear = way.slice(0, Math.min(FAR, stop < 0 ? way.length : stop));
    const start = clear[clear.length - 1] ?? t;
    const outside = clear.length === way.length ? beyond.slice(1, 1 + FAR - clear.length).reverse() : [];
    return [...outside, ...(clear.length || outside.length ? [tileCenter(start.x, start.y)] : []), ...(clear.length ? this.course(start, t) : [this.berth(t)])]
      .filter((p, i, all) => !i || Math.hypot(p.x - all[i - 1].x, p.z - all[i - 1].z) > 0.02);
  }
}
