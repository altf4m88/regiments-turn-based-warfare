import * as THREE from 'three';
import { SURFACES, Surface, surfaceCode } from '../materials/surfaces';

export type V3 = [number, number, number];
export type Paint = THREE.ColorRepresentation;

export interface PartOpts {
  p?: V3;
  r?: V3;
  s?: V3;
}

/** Level of detail a model is built at: 0 for close views, 1 for the usual view, 2 for far off. */
export type Lod = 0 | 1 | 2;

/** One cross-section of a lofted shape: an ellipse (or squarer superellipse) about `c`. */
export interface Ring {
  c: V3;
  /** Half-width across the shape. */
  a: number;
  /** Half-depth along the reference direction (the front of a body, the top of a horse). */
  b: number;
  /** Superellipse exponent: 2 is an ellipse, higher is squarer. */
  n?: number;
  /** Colour from this ring to the next. */
  color?: Paint;
  /** Surface from this ring to the next. */
  surf?: Surface;
  /** Left out at lower detail. */
  fine?: boolean;
}

/** A point on a lofted body and its outward normal: `u` in turns from the front, `v` its position along the body (height on a man, length on a horse). */
export type Skin = (u: number, v: number) => { p: THREE.Vector3; n: THREE.Vector3 };

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _c = new THREE.Color();

/** The rings used at a level of detail; a dropped ring hands its colour on to the next. */
const ringsFor = (rings: Ring[], lod: Lod) => {
  if (lod === 0) return rings;
  const out: Ring[] = [];
  let color: Paint | undefined, surf: Surface | undefined;
  rings.forEach((r, i) => {
    if (r.color !== undefined) color = r.color;
    if (r.surf !== undefined) surf = r.surf;
    if (r.fine && i > 0 && i < rings.length - 1) return;
    out.push({ ...r, color, surf });
  });
  return out;
};

const vec = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);
const spow = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);

/** Local axes of each ring: T along the path, F the reference direction, S sideways. */
const frames = (rings: Ring[], ref: V3) => {
  const R = vec(ref);
  return rings.map((_, i) => {
    const a = vec(rings[Math.max(0, i - 1)].c), b = vec(rings[Math.min(rings.length - 1, i + 1)].c);
    const T = b.sub(a);
    if (T.lengthSq() < 1e-12) T.set(0, 1, 0);
    T.normalize();
    const F = R.clone().addScaledVector(T, -R.dot(T));
    if (F.lengthSq() < 1e-8) F.set(1, 0, 0).addScaledVector(T, -T.x);
    F.normalize();
    return { T, F, S: new THREE.Vector3().crossVectors(T, F) };
  });
};

const ringPoint = (r: Ring, f: { F: THREE.Vector3; S: THREE.Vector3 }, turn: number, out: THREE.Vector3) => {
  const t = turn * Math.PI * 2, e = 2 / (r.n ?? 2);
  const s = spow(Math.sin(t), e) * r.a, c = spow(Math.cos(t), e) * r.b;
  return out.set(r.c[0], r.c[1], r.c[2]).addScaledVector(f.S, s).addScaledVector(f.F, c);
};

/**
 * Builds a single vertex-coloured geometry out of parts. All the soldiers, horses, guns
 * and props are made this way, so each model is one draw call (or one instanced batch).
 * Every vertex carries its colour, a texture coordinate and the surface it is made of
 * (see materials/surfaces); `surf()` sets the surface for the parts that follow.
 */
export class GeoBuilder {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private uv: number[] = [];
  private mat: number[] = [];
  private surface: Surface = 'plain';
  private axis: 0 | 1 | 2 = 1;
  private codes = new Map<Surface, [number, number, number, number]>();

  constructor(readonly lod: Lod = 0) {}

  /** The surface (and grain direction) of the parts added from here on. */
  surf(s: Surface, grain: 'x' | 'y' | 'z' = 'y') {
    this.surface = s;
    this.axis = grain === 'x' ? 0 : grain === 'y' ? 1 : 2;
    return this;
  }

  /** Radial segments for the current level of detail. */
  seg(n: number) {
    return this.lod === 0 ? n : this.lod === 1 ? Math.max(5, Math.round(n * 0.52)) : Math.max(4, Math.round(n * 0.36));
  }

  private tri(p: ArrayLike<number>, n: ArrayLike<number>, i: number, j: number, k: number, r: number, g: number, b: number) {
    let code = this.codes.get(this.surface);
    if (!code) { code = surfaceCode(this.surface); this.codes.set(this.surface, code); }
    const scale = SURFACES[this.surface].scale;
    // Texture coordinates by the face's dominant direction, with the grain along V.
    const nx = Math.abs(n[i] + n[j] + n[k]), ny = Math.abs(n[i + 1] + n[j + 1] + n[k + 1]), nz = Math.abs(n[i + 2] + n[j + 2] + n[k + 2]);
    const d = nx > ny && nx > nz ? 0 : ny > nz ? 1 : 2;
    let U: number, V: number;
    if (d === this.axis) { U = (d + 1) % 3; V = (d + 2) % 3; } else { V = this.axis; U = 3 - d - V; }
    for (const q of [i, j, k]) {
      this.pos.push(p[q], p[q + 1], p[q + 2]);
      this.nor.push(n[q], n[q + 1], n[q + 2]);
      this.col.push(r, g, b);
      this.uv.push(p[q + U] * scale, p[q + V] * scale);
      this.mat.push(code[0], code[1], code[2], code[3]);
    }
  }

  add(geo: THREE.BufferGeometry, color: Paint, o: PartOpts = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    _e.set(o.r?.[0] ?? 0, o.r?.[1] ?? 0, o.r?.[2] ?? 0);
    _q.setFromEuler(_e);
    _v.set(o.p?.[0] ?? 0, o.p?.[1] ?? 0, o.p?.[2] ?? 0);
    _s.set(o.s?.[0] ?? 1, o.s?.[1] ?? 1, o.s?.[2] ?? 1);
    g.applyMatrix4(_m.compose(_v, _q, _s));
    _c.set(color);
    const p = g.getAttribute('position').array, n = g.getAttribute('normal').array;
    for (let i = 0; i < p.length; i += 9) this.tri(p, n, i, i + 3, i + 6, _c.r, _c.g, _c.b);
    geo.dispose();
    if (g !== geo) g.dispose();
    return this;
  }

  box(w: number, h: number, d: number, color: Paint, o?: PartOpts) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, o);
  }

  cyl(rTop: number, rBottom: number, h: number, seg: number, color: Paint, o?: PartOpts) {
    return this.add(new THREE.CylinderGeometry(rTop, rBottom, h, seg), color, o);
  }

  cone(r: number, h: number, seg: number, color: Paint, o?: PartOpts) {
    return this.add(new THREE.ConeGeometry(r, h, seg), color, o);
  }

  /** A smooth ball; stretch it with `s` for buttons, muscles, plumes and sacks. */
  ball(r: number, color: Paint, o?: PartOpts, detail = 1) {
    const size = r * Math.max(o?.s?.[0] ?? 1, o?.s?.[1] ?? 1, o?.s?.[2] ?? 1);
    const g = new THREE.IcosahedronGeometry(r, this.lod === 0 ? detail : this.lod === 1 && size > 0.018 ? Math.min(detail, 1) : 0);
    // Icosahedra come faceted: shade them round.
    const p = g.getAttribute('position'), n = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i).normalize();
      n.setXYZ(i, _v.x, _v.y, _v.z);
    }
    return this.add(g, color, o);
  }

  /** A faceted lump (rocks, clods). */
  lump(r: number, color: Paint, o?: PartOpts) {
    return this.add(new THREE.DodecahedronGeometry(r, 0), color, o);
  }

  private along(geo: THREE.BufferGeometry, from: V3, to: V3) {
    const a = vec(from), b = vec(to);
    const dir = b.clone().sub(a).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(_up, dir);
    return geo.applyMatrix4(new THREE.Matrix4().compose(a.add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  }

  /** A box stretched between two points (straps, posts, blades...). */
  limb(from: V3, to: V3, w: number, d: number, color: Paint, extend = 0) {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    return this.add(this.along(new THREE.BoxGeometry(w, len + extend * 2, d), from, to), color);
  }

  /** A cylinder stretched between two points. */
  rod(from: V3, to: V3, r: number, color: Paint, seg = 6, r2 = r) {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    return this.add(this.along(new THREE.CylinderGeometry(r2, r, len, seg), from, to), color);
  }

  /** Triangular prism (roof): ridge along X, width along Z. */
  prism(w: number, h: number, d: number, color: Paint, o?: PartOpts) {
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, 0);
    shape.lineTo(d / 2, 0);
    shape.lineTo(0, h);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    geo.translate(0, 0, -w / 2);
    geo.rotateY(Math.PI / 2);
    return this.add(geo, color, o);
  }

  // -- smooth shapes -----------------------------------------------------------

  /** Emits a grid of points as smooth-shaded quads. `wrap` joins the last column to the first. */
  private grid(P: THREE.Vector3[][], wrap: boolean, paint: (i: number, j: number) => { color: Paint; surf?: Surface }, flip = false) {
    const rows = P.length, cols = P[0].length;
    const N = P.map(row => row.map(() => new THREE.Vector3()));
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
    const last = wrap ? cols : cols - 1;
    const tris: [number, number, number, number, number, number, number, number][] = [];
    const face = (a: [number, number], b: [number, number], c: [number, number], i: number, j: number) => {
      e1.subVectors(P[b[0]][b[1]], P[a[0]][a[1]]);
      e2.subVectors(P[c[0]][c[1]], P[a[0]][a[1]]);
      fn.crossVectors(e1, e2);
      if (fn.lengthSq() < 1e-16) return;
      for (const q of [a, b, c]) N[q[0]][q[1]].add(fn);
      tris.push([a[0], a[1], b[0], b[1], c[0], c[1], i, j]);
    };
    for (let i = 0; i < rows - 1; i++) {
      for (let j = 0; j < last; j++) {
        const j2 = (j + 1) % cols;
        if (flip) { face([i, j], [i + 1, j], [i, j2], i, j); face([i, j2], [i + 1, j], [i + 1, j2], i, j); }
        else { face([i, j], [i, j2], [i + 1, j], i, j); face([i, j2], [i + 1, j2], [i + 1, j], i, j); }
      }
    }
    for (const row of N) for (const n of row) if (n.lengthSq() > 0) n.normalize(); else n.set(0, 1, 0);
    const p = new Array<number>(9), n = new Array<number>(9);
    const keep = this.surface;
    for (const t of tris) {
      for (let k = 0; k < 3; k++) {
        P[t[k * 2]][t[k * 2 + 1]].toArray(p, k * 3);
        N[t[k * 2]][t[k * 2 + 1]].toArray(n, k * 3);
      }
      const look = paint(t[6], t[7]);
      this.surface = look.surf ?? keep;
      _c.set(look.color);
      this.tri(p, n, 0, 3, 6, _c.r, _c.g, _c.b);
    }
    this.surface = keep;
  }

  /**
   * A smooth skin over a series of cross-sections: torsos, limbs, hats, barrels, horses.
   * `ref` is the direction the rings' depth (`b`) points; for an upright body, forwards.
   */
  loft(rings: Ring[], seg: number, color: Paint, o: { ref?: V3; caps?: boolean | 'start' | 'end'; ringColors?: (u: number, ring: number) => Paint | null } = {}) {
    const use = ringsFor(rings, this.lod);
    const fr = frames(use, o.ref ?? [0, 0, 1]);
    const k = this.seg(seg);
    const P = use.map((r, i) => Array.from({ length: k }, (_, j) => ringPoint(r, fr[i], j / k, new THREE.Vector3())));
    let cur: Paint = color;
    let sf: Surface | undefined;
    const looks = use.map(r => {
      if (r.color !== undefined) cur = r.color;
      if (r.surf !== undefined) sf = r.surf;
      return { color: cur, surf: sf };
    });
    // Rows run along the path and columns run from F towards S = T × F, so this winding faces out.
    this.grid(P, true, (i, j) => {
      const c = o.ringColors?.((j + 0.5) / k, i);
      return c ? { color: c, surf: looks[i].surf } : looks[i];
    });
    const cap = (i: number, dir: 1 | -1) => {
      const c = vec(use[i].c), n = fr[i].T.clone().multiplyScalar(dir);
      _c.set(looks[Math.min(i, use.length - 2)].color);
      const keep = this.surface;
      this.surface = looks[Math.min(i, use.length - 2)].surf ?? keep;
      const nn = [n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z];
      for (let j = 0; j < k; j++) {
        const a = P[i][j], b = P[i][(j + 1) % k];
        const t = dir > 0 ? [c, a, b] : [c, b, a];
        this.tri([t[0].x, t[0].y, t[0].z, t[1].x, t[1].y, t[1].z, t[2].x, t[2].y, t[2].z], nn, 0, 3, 6, _c.r, _c.g, _c.b);
      }
      this.surface = keep;
    };
    if (o.caps === true || o.caps === 'start') cap(0, -1);
    if (o.caps === true || o.caps === 'end') cap(use.length - 1, 1);
    return this;
  }

  /**
   * The surface of a lofted body, for laying belts, lapels and saddle cloths onto it. Takes
   * the same rings and segments as the loft, so it follows the shape actually drawn.
   */
  skin(rings: Ring[], seg: number, o: { ref?: V3; axis?: 0 | 1 | 2 } = {}): Skin {
    const axis = o.axis ?? 1;
    const use = ringsFor(rings, this.lod);
    const fr = frames(use, o.ref ?? [0, 0, 1]);
    const k = this.seg(seg);
    const up = use[use.length - 1].c[axis] >= use[0].c[axis] ? 1 : -1;
    const at = (u: number, v: number, round: boolean) => {
      let i = 0;
      while (i < use.length - 2 && (v - use[i + 1].c[axis]) * up > 0) i++;
      const span = use[i + 1].c[axis] - use[i].c[axis];
      const t = Math.min(1, Math.max(0, Math.abs(span) < 1e-9 ? 0 : (v - use[i].c[axis]) / span));
      const on = (r: number) => {
        if (round) return ringPoint(use[r], fr[r], u, new THREE.Vector3());
        const f = (((u % 1) + 1) % 1) * k, j = Math.floor(f);
        return ringPoint(use[r], fr[r], j / k, new THREE.Vector3()).lerp(ringPoint(use[r], fr[r], (j + 1) / k, new THREE.Vector3()), f - j);
      };
      return on(i).lerp(on(i + 1), t);
    };
    const lo = Math.min(use[0].c[axis], use[use.length - 1].c[axis]), hi = Math.max(use[0].c[axis], use[use.length - 1].c[axis]);
    return (u, v) => {
      const e = (hi - lo) * 0.03;
      const du = at(u + 0.01, v, true).sub(at(u - 0.01, v, true));
      const dv = at(u, Math.min(hi, v + e), true).sub(at(u, Math.max(lo, v - e), true)).multiplyScalar(up);
      return { p: at(u, v, false), n: du.cross(dv).normalize() };
    };
  }

  /** A turned shape about +Y (barrels, hats, hubs) from [radius, height] pairs. */
  lathe(profile: [number, number, Paint?, Surface?][], seg: number, color: Paint, o: PartOpts & { caps?: boolean | 'start' | 'end' } = {}) {
    const start = this.pos.length;
    this.loft(profile.map(([r, y, c, s]) => ({ c: [0, y, 0], a: r, b: r, color: c, surf: s })), seg, color, { caps: o.caps ?? true });
    return this.place(start, o);
  }

  /** Moves everything added since `start` (a value of `mark()`). */
  place(start: number, o: PartOpts) {
    if (!o.p && !o.r && !o.s) return this;
    _e.set(o.r?.[0] ?? 0, o.r?.[1] ?? 0, o.r?.[2] ?? 0);
    _m.compose(_v.set(o.p?.[0] ?? 0, o.p?.[1] ?? 0, o.p?.[2] ?? 0), _q.setFromEuler(_e), _s.set(o.s?.[0] ?? 1, o.s?.[1] ?? 1, o.s?.[2] ?? 1));
    const nm = new THREE.Matrix3().getNormalMatrix(_m);
    for (let i = start; i < this.pos.length; i += 3) {
      _v.set(this.pos[i], this.pos[i + 1], this.pos[i + 2]).applyMatrix4(_m).toArray(this.pos, i);
      _v.set(this.nor[i], this.nor[i + 1], this.nor[i + 2]).applyMatrix3(nm).normalize().toArray(this.nor, i);
    }
    return this;
  }

  mark() {
    return this.pos.length;
  }

  /** A thin curved sheet, visible from both sides: coat tails, hat peaks, flaps, banners. */
  sheet(fn: (u: number, v: number) => V3, nu: number, nv: number, color: Paint, back: Paint = color) {
    const r = this.lod === 0 ? 1 : this.lod === 1 ? 0.55 : 0.34;
    const U = Math.max(1, Math.round(nu * r)), V = Math.max(1, Math.round(nv * r));
    const P = Array.from({ length: V + 1 }, (_, i) => Array.from({ length: U + 1 }, (_, j) => vec(fn(j / U, i / V))));
    this.grid(P, false, () => ({ color }));
    this.grid(P, false, () => ({ color: back }), true);
    return this;
  }

  /** A panel laid on a body's surface, standing off it by `lift` with its edges turned in. */
  patch(skin: Skin, u0: number, u1: number, v0: number, v1: number, lift: number, nu: number, nv: number, color: Paint, shape?: (u: number, v: number) => [number, number], flip = false) {
    const r = this.lod === 0 ? 1 : this.lod === 1 ? 0.55 : 0.4;
    const U = Math.max(1, Math.round(nu * r)), V = Math.max(1, Math.round(nv * r));
    const P: THREE.Vector3[][] = [];
    for (let i = -1; i <= V + 1; i++) {
      const row: THREE.Vector3[] = [];
      for (let j = -1; j <= U + 1; j++) {
        const cu = Math.min(1, Math.max(0, j / U)), cv = Math.min(1, Math.max(0, i / V));
        const [su, sv] = shape ? shape(cu, cv) : [cu, cv];
        const s = skin(u0 + (u1 - u0) * su, v0 + (v1 - v0) * sv);
        row.push(s.p.addScaledVector(s.n, i < 0 || j < 0 || i > V || j > U ? -0.001 : lift));
      }
      P.push(row);
    }
    // Skin coordinates run the same way round as loft columns (unless the body runs backwards).
    this.grid(P, false, () => ({ color }), flip);
    return this;
  }

  /** A strap or line of lace following a path of [u, v] points over a body's surface. */
  strap(skin: Skin, path: [number, number][], width: number, lift: number, color: Paint, steps = 12) {
    const n = Math.max(2, Math.round(steps * (this.lod === 0 ? 1 : this.lod === 1 ? 0.5 : 0.36)));
    const at = (t: number): [number, number] => {
      const k = Math.min(path.length - 1.0001, Math.max(0, t * (path.length - 1))), i = Math.floor(k), f = k - i;
      return [path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f];
    };
    const mid = Array.from({ length: n + 1 }, (_, i) => { const [u, v] = at(i / n); return skin(u, v); });
    const P = mid.map((s, i) => {
      const dir = mid[Math.min(n, i + 1)].p.clone().sub(mid[Math.max(0, i - 1)].p).normalize();
      const side = new THREE.Vector3().crossVectors(s.n, dir).normalize().multiplyScalar(width / 2);
      const out = (k: number, h: number) => s.p.clone().addScaledVector(side, k).addScaledVector(s.n, h);
      return [out(-1, -0.001), out(-0.9, lift), out(0.9, lift), out(1, -0.001)];
    });
    this.grid(P, false, () => ({ color }), true);
    return this;
  }

  /** Merge in a geometry produced by another builder. */
  merge(geo: THREE.BufferGeometry, o: PartOpts = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const start = this.mark();
    const into: [string, number[]][] = [['position', this.pos], ['normal', this.nor], ['color', this.col], ['aUv', this.uv], ['aMat', this.mat]];
    for (const [name, out] of into) {
      const a = g.getAttribute(name).array;
      for (let i = 0; i < a.length; i++) out.push(a[i]);
    }
    if (g !== geo) g.dispose();
    return this.place(start, o);
  }

  /** Shades what is built so far: `fn` returns a brightness for a point and its normal. */
  shade(fn: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => number) {
    for (let i = 0; i < this.pos.length; i += 3) {
      const k = fn(this.pos[i], this.pos[i + 1], this.pos[i + 2], this.nor[i], this.nor[i + 1], this.nor[i + 2]);
      this.col[i] *= k;
      this.col[i + 1] *= k;
      this.col[i + 2] *= k;
    }
    return this;
  }

  /** Mixes a colour (mud, dust) over what is built so far, by the amount `fn` returns. */
  stain(color: Paint, fn: (x: number, y: number, z: number) => number) {
    _c.set(color);
    for (let i = 0; i < this.pos.length; i += 3) {
      const k = fn(this.pos[i], this.pos[i + 1], this.pos[i + 2]);
      if (k <= 0) continue;
      this.col[i] += (_c.r - this.col[i]) * k;
      this.col[i + 1] += (_c.g - this.col[i + 1]) * k;
      this.col[i + 2] += (_c.b - this.col[i + 2]) * k;
    }
    return this;
  }

  get empty() {
    return this.pos.length === 0;
  }

  /** The finished model, with identical vertices shared. */
  build(): THREE.BufferGeometry {
    const { pos, nor, col, uv, mat } = this;
    const count = pos.length / 3;
    const cap = 1 << Math.ceil(Math.log2(count * 2 + 2));
    const table = new Int32Array(cap).fill(-1);
    const index = new Uint32Array(count);
    const kept: number[] = [];
    const near = (a: number, b: number) => {
      for (let k = 0; k < 3; k++) {
        if (Math.abs(pos[a * 3 + k] - pos[b * 3 + k]) > 1e-5 || Math.abs(nor[a * 3 + k] - nor[b * 3 + k]) > 1e-3 || Math.abs(col[a * 3 + k] - col[b * 3 + k]) > 1e-4) return false;
      }
      return Math.abs(uv[a * 2] - uv[b * 2]) < 1e-4 && Math.abs(uv[a * 2 + 1] - uv[b * 2 + 1]) < 1e-4 && mat[a * 4] === mat[b * 4] && mat[a * 4 + 1] === mat[b * 4 + 1] && mat[a * 4 + 3] === mat[b * 4 + 3];
    };
    for (let i = 0; i < count; i++) {
      let h = Math.imul(Math.round(pos[i * 3] * 2e4), 73856093) ^ Math.imul(Math.round(pos[i * 3 + 1] * 2e4), 19349663) ^ Math.imul(Math.round(pos[i * 3 + 2] * 2e4), 83492791);
      h = (h ^ (h >>> 15)) & (cap - 1);
      while (table[h] >= 0 && !near(i, kept[table[h]])) h = (h + 1) & (cap - 1);
      if (table[h] < 0) { table[h] = kept.length; kept.push(i); }
      index[i] = table[h];
    }
    const pick = (src: number[], size: number) => {
      const out = new Float32Array(kept.length * size);
      kept.forEach((k, i) => { for (let c = 0; c < size; c++) out[i * size + c] = src[k * size + c]; });
      return new THREE.BufferAttribute(out, size);
    };
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', pick(pos, 3));
    g.setAttribute('normal', pick(nor, 3));
    g.setAttribute('color', pick(col, 3));
    g.setAttribute('aUv', pick(uv, 2));
    g.setAttribute('aMat', pick(mat, 4));
    g.setIndex(new THREE.BufferAttribute(kept.length < 65536 ? new Uint16Array(index) : index, 1));
    this.pos = []; this.nor = []; this.col = []; this.uv = []; this.mat = [];
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}
