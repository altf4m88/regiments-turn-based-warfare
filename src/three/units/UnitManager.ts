import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { GameAnimation, GameState, Regiment } from '../../game/types';
import { findPath, nationOf } from '../../game/engine';
import { isAfloat, isShockCavalry } from '../../game/units';
import { MAP_N, TILE, tileCenter } from '../core/constants';
import { BattleAudio } from '../scene/audio';
import { Effects } from '../scene/effects';
import { Obstacles } from '../world/obstacles';
import { TerrainModel } from '../world/TerrainModel';
import { BatchSet, ModelLibrary, makeFigureMaterial } from './batches';
import { ContactShadows } from './contactShadows';
import { Gunboat } from './Gunboat';
import { LOOKS } from './looks';
import { Corpses, RegimentVisual, UnitContext } from './RegimentVisual';
import { UnitVisual } from './visual';

export interface ActionEvent {
  kind: 'attack' | 'move' | 'spawn' | 'destroyed';
  from: THREE.Vector3;
  to: THREE.Vector3;
}

interface Popup { obj: CSS2DObject; until: number }

/**
 * Keeps one visual per regiment in the game state, turns the engine's
 * animation events into volleys / charges / cannon fire, and schedules the
 * casualties so men fall when the shot actually lands.
 */
export class UnitManager {
  readonly group = new THREE.Group();
  private regs = new Map<string, UnitVisual>();
  private fading: UnitVisual[] = [];
  private batches: BatchSet;
  private models = new ModelLibrary();
  private material = makeFigureMaterial();
  private fallen: BatchSet;
  private corpses: Corpses;
  private contact: ContactShadows;
  private seen = new Set<string>();
  private time = 0;
  private initialized = false;
  private popups: Popup[] = [];
  private pending: { at: number; fn: () => void }[] = [];
  private ctx: UnitContext;
  private box = new THREE.Box3();
  private hit = new THREE.Vector3();
  private labelsVisible = true;

  constructor(
    scene: THREE.Scene,
    private model: TerrainModel,
    obstacles: Obstacles,
    private effects: Effects,
    private audio: BattleAudio,
    private onAction: (e: ActionEvent) => void,
    onLabelClick: (x: number, y: number, e: MouseEvent) => void,
    shake: (pos: THREE.Vector3, amount: number) => void,
  ) {
    this.batches = new BatchSet(this.group, this.models, this.material);
    this.fallen = new BatchSet(this.group, this.models, this.material);
    this.corpses = new Corpses(this.fallen);
    this.contact = new ContactShadows(this.group);
    this.ctx = { model, obstacles, batches: this.batches, contact: this.contact, eye: new THREE.Vector3(), lodBias: 1, effects, audio, group: this.group, corpses: this.corpses, onLabelClick, shake };
    scene.add(this.group);
  }

  get now() {
    return this.time;
  }

  private at(x: number, y: number, list: Iterable<UnitVisual>) {
    for (const v of list) if (!v.destroyed && v.data.x === x && v.data.y === y) return v;
    return undefined;
  }

  /** A new visual for a regiment: standing on the field from the first, or arriving. */
  private raise(state: GameState, r: Regiment, arrives = true): UnitVisual {
    const nation = nationOf(state, r.owner);
    if (!isAfloat(r)) return new RegimentVisual(this.ctx, r, { nation, spawnFrom: arrives ? this.arrivesFrom(state, r) : undefined });
    const taken = (x: number, y: number) => state.regiments.some(o => o.x === x && o.y === y);
    return new Gunboat(this.ctx, r, { nation, arrive: arrives ? this.model.water.approach(r, r.owner === 1, taken) : undefined });
  }

  sync(state: GameState) {
    const now = this.time;
    if (!this.initialized) {
      this.initialized = true;
      for (const a of state.animations) this.seen.add(a.id);
      for (const r of state.regiments) this.regs.set(r.id, this.raise(state, r, false));
      this.applySelection(state, null);
      return;
    }

    // 1. Battle events. Attack events refer to tiles; resolve them against the
    // visuals' last-known positions (targets may have just been destroyed).
    const fresh: GameAnimation[] = [];
    for (const a of state.animations) {
      if (this.seen.has(a.id)) continue;
      this.seen.add(a.id);
      fresh.push(a);
    }
    if (this.seen.size > 600) this.seen = new Set([...this.seen].slice(-300));

    const damages = fresh.filter(a => a.type === 'damage');
    const ids = new Set(state.regiments.map(r => r.id));
    /** What a tile's regiment lost: how well a salvo of rockets went. */
    const lossAt = (x: number, y: number) => damages.find(d => d.fromX === x && d.fromY === y)?.damage ?? 0;
    for (const a of fresh) {
      if (a.type !== 'attack' || a.toX === undefined || a.toY === undefined) continue;
      const attacker = this.at(a.fromX, a.fromY, this.regs.values());
      const target = this.at(a.toX, a.toY, this.regs.values());
      if (!attacker) continue;
      const tc = tileCenter(a.toX, a.toY);
      const tpos = target ? target.pos3() : new THREE.Vector3(tc.x, this.model.surface(tc.x, tc.z), tc.z);
      const impact: number = attacker.attack(tpos, now, 0, { intoSquare: !!target?.data.isBoxFormation, bayonet: a.bayonet, grenades: a.grenades, damage: lossAt(a.toX, a.toY), onBurst: p => target?.feelBurst(p) });
      if (target) target.impactAt = Math.max(target.impactAt, impact);
      const counter = damages.some(d => d.fromX === a.fromX && d.fromY === a.fromY);
      if (a.bayonet) {
        // Hand to hand: the defender meets the charge with its own bayonets, and both
        // sides' losses fall at the clash rather than in an exchange of volleys.
        // (Grenades do their work before that: the enemy is already falling when the lines meet.)
        target?.brace(now, attacker.clashAt);
        if (counter) attacker.impactAt = Math.max(attacker.impactAt, attacker.clashAt + 0.3);
      } else if (isShockCavalry(attacker.data) && !counter) {
        // Infantry with no volley left to give meet the sabres with levelled bayonets.
        target?.brace(now, impact);
      } else if (counter && target && ids.has(target.id)) {
        const back = target.attack(attacker.pos3(), now, Math.max(0, impact - now) + 0.25, { damage: lossAt(a.fromX, a.fromY), onBurst: p => attacker.feelBurst(p) });
        attacker.impactAt = Math.max(attacker.impactAt, back);
      }
      this.onAction({ kind: 'attack', from: attacker.pos3(), to: tpos });
    }
    // Cavalry riding through a gap in an enemy line: the line regiments either side wheel
    // and fire into the gap as the horsemen reach it, and the riders fall there.
    const firstHit = new Map<UnitVisual, number>();
    for (const a of fresh) {
      if (a.type !== 'gauntlet' || a.toX === undefined || a.toY === undefined) continue;
      const rider = this.at(a.fromX, a.fromY, this.regs.values());
      const record = rider && state.regiments.find(r => r.id === rider.id);
      const g = tileCenter(a.toX, a.toY);
      let aim = new THREE.Vector3(g.x, this.model.ground(g.x, g.z), g.z);
      let eta = 0;
      if (rider && record) eta = rider.etaTo(this.pathFor(rider.data, record, state), a.toX, a.toY) ?? 0;
      else if (rider) aim = rider.pos3(); // routed on the spot: fire where they stand
      let impact = now + eta;
      for (const s of a.shooters ?? []) {
        const shooter = this.at(s.x, s.y, this.regs.values());
        if (!shooter) continue;
        // A line volley lands about half a second after the order.
        impact = Math.max(impact, shooter.attack(aim, now, Math.max(0, eta - 0.5), { wheel: true }));
        this.onAction({ kind: 'attack', from: shooter.pos3(), to: aim });
      }
      if (rider) firstHit.set(rider, Math.min(firstHit.get(rider) ?? Infinity, impact));
      // Too few men lost to cost the regiment a figure: still show a rider falling in the gap.
      const figures = (r: Regiment) => (r.men <= 0 ? 0 : Math.max(1, Math.ceil((r.men / r.maxMen) * LOOKS[r.type].figures)));
      if (rider && record && figures(record) === figures(rider.data)) rider.dropCasualty(impact);
      const label = aim.clone().setY(aim.y + 0.75);
      this.pending.push({ at: impact, fn: () => this.popup(label, `−${a.damage ?? 0}`, 'dmg') });
    }
    // The riders' casualties drop at the first volley rather than when the march begins.
    for (const [rider, t] of firstHit) rider.impactAt = Math.max(rider.impactAt, t);

    for (const d of damages) {
      const v = this.at(d.fromX, d.fromY, this.regs.values());
      const when = Math.max(now, v ? v.impactAt : now);
      const c = tileCenter(d.fromX, d.fromY);
      const pos = new THREE.Vector3(c.x, this.model.surface(c.x, c.z) + 0.75, c.z);
      this.pending.push({ at: when, fn: () => this.popup(pos, `−${d.damage ?? 0}`, 'dmg') });
    }
    // A word over the field for what a special rule did, and which of the beaten are taken rather than routed.
    const captured = new Map<UnitVisual, GameAnimation>();
    for (const a of fresh) {
      if (a.type !== 'notice') continue;
      const v = this.at(a.fromX, a.fromY, this.regs.values());
      if (a.captured !== undefined) { if (v) captured.set(v, a); continue; }
      const cause = a.toX !== undefined && a.toY !== undefined ? this.at(a.toX, a.toY, this.regs.values()) : undefined;
      const c = tileCenter(a.fromX, a.fromY), pos = new THREE.Vector3(c.x, this.model.surface(c.x, c.z) + 1.1, c.z);
      this.pending.push({ at: Math.max(now, cause?.impactAt ?? now) + 0.3, fn: () => this.popup(pos, a.text ?? '', 'note', true) });
    }
    for (const a of fresh) {
      if (a.type === 'box_formation') {
        const v = this.at(a.fromX, a.fromY, this.regs.values());
        if (v) this.audio.drum(v.pos3());
      }
    }

    // 2. Regiments: create, update, destroy.
    for (const r of state.regiments) {
      const v = this.regs.get(r.id);
      if (!v) {
        const nv = this.raise(state, r);
        nv.setLabelVisible(this.labelsVisible);
        this.regs.set(r.id, nv);
        this.audio.bugle(nv.pos3(), 'reinforce');
        this.onAction({ kind: 'spawn', from: nv.pos3(), to: nv.pos3() });
        continue;
      }
      const old = v.data;
      let path: { x: number; y: number }[] | null = null;
      if (old.x !== r.x || old.y !== r.y) {
        path = this.pathFor(old, r, state);
        const c = tileCenter(r.x, r.y);
        this.onAction({ kind: 'move', from: v.pos3(), to: new THREE.Vector3(c.x, this.model.ground(c.x, c.z), c.z) });
      }
      v.setData(r, path);
    }
    for (const [id, v] of this.regs) {
      if (ids.has(id)) continue;
      const word = captured.get(v);
      v.destroy(Math.max(now, v.impactAt), word && { men: word.captured!, way: this.ledOff(state, v.data) });
      this.regs.delete(id);
      this.fading.push(v);
      const p = v.pos3();
      this.pending.push({ at: Math.max(now, v.impactAt) + 0.2, fn: () => this.popup(p.clone().setY(p.y + 1.0), (word?.text ?? v.end).toUpperCase(), 'routed', !!word) });
      this.onAction({ kind: 'destroyed', from: p, to: p });
    }
  }

  /** Mirrors the route the engine's `mv` took so units march the real path. */
  private pathFor(old: Regiment, r: Regiment, state: GameState) {
    if (Math.abs(old.x - r.x) <= 1 && Math.abs(old.y - r.y) <= 1) return [{ x: r.x, y: r.y }];
    const others = state.regiments.filter(o => o.id !== r.id);
    const res = findPath({ x: old.x, y: old.y }, { x: r.x, y: r.y }, { ...r, x: old.x, y: old.y }, others, state.map);
    return res && res.path.length ? res.path : [{ x: r.x, y: r.y }];
  }

  /** The way prisoners are led off: round everybody between, and out over their captors' side of the field. */
  private ledOff(state: GameState, r: Regiment) {
    const captor = 3 - r.owner, out = captor === 1 ? 1 : -1, edge = captor === 1 ? MAP_N - 1 : 0;
    const clear = [...Array(MAP_N).keys()].filter(x => !state.regiments.some(o => o.x === x && o.y === edge)).sort((a, b) => Math.abs(a - r.x) - Math.abs(b - r.x));
    const found = findPath(r, { x: clear[0] ?? r.x, y: edge }, { ...r, owner: captor }, state.regiments, state.map);
    const way: { x: number; y: number }[] = found ? [...found.path] : [...Array(Math.abs(edge - r.y)).keys()].map(i => ({ x: r.x, y: r.y + (i + 1) * out }));
    const { x } = way[way.length - 1] ?? r;
    for (let i = 1; i <= 5; i++) way.push({ x, y: edge + i * out });
    return way;
  }

  /** Where reinforcements come from: out of their Command Center, in over the edge of the map, or out of hiding where they stand. */
  private arrivesFrom(state: GameState, r: Regiment) {
    const cc = state.map.flat().find(t => t.terrain === 'command_center' && t.owner === r.owner);
    const c = tileCenter(r.x, r.y);
    if (cc && Math.max(Math.abs(cc.x - r.x), Math.abs(cc.y - r.y)) <= 1) return tileCenter(cc.x, cc.y);
    if (r.x === 0) return { x: c.x - TILE * 1.6, z: c.z };
    return r.x === MAP_N - 1 ? { x: c.x + TILE * 1.6, z: c.z } : c;
  }

  applySelection(state: GameState, hover: { x: number; y: number } | null) {
    for (const v of this.regs.values()) {
      v.setSelected(v.id === state.selectedUnitId, !!hover && v.data.x === hover.x && v.data.y === hover.y);
    }
  }

  /** A word that rises over the field and is gone; `clear` keeps it above the card of the regiment there. */
  private popup(pos: THREE.Vector3, text: string, cls: string, clear = false) {
    // CSS2DRenderer positions the outer element with an inline transform, so
    // the rise animation lives on an inner element.
    const el = document.createElement('div');
    const inner = document.createElement('div');
    inner.className = `rg-pop ${cls}`;
    inner.textContent = text;
    el.appendChild(inner);
    el.style.pointerEvents = 'none';
    const obj = new CSS2DObject(el);
    if (clear) obj.center.set(0.5, 2.1);
    obj.position.copy(pos);
    this.group.add(obj);
    this.popups.push({ obj, until: this.time + 1.9 });
  }

  setLabelsVisible(v: boolean) {
    this.labelsVisible = v;
    for (const r of this.regs.values()) r.setLabelVisible(v);
  }

  /** How soon figures switch to simpler models with distance: 1 is full quality, higher is sooner. */
  setLodBias(bias: number, castShadows: boolean) {
    this.ctx.lodBias = bias;
    // Without cast shadows the contact patches have to do all the grounding.
    this.contact.strength = castShadows ? 0.42 : 0.66;
  }

  update(dt: number, eye: THREE.Vector3) {
    this.ctx.eye.copy(eye);
    this.time += dt;
    const now = this.time;
    if (this.pending.length) {
      const due = this.pending.filter(p => p.at <= now);
      if (due.length) {
        this.pending = this.pending.filter(p => p.at > now);
        for (const p of due) p.fn();
      }
    }
    for (const v of this.regs.values()) v.update(dt, now);
    for (const v of this.fading) v.update(dt, now);
    this.fading = this.fading.filter(v => {
      if (!v.finished) return true;
      v.dispose();
      return false;
    });
    this.corpses.update(dt, eye, this.ctx.lodBias);
    this.contact.commit();
    this.batches.commit();
    this.popups = this.popups.filter(p => {
      if (p.until > now) return true;
      p.obj.removeFromParent();
      p.obj.element.remove();
      return false;
    });
  }

  /** Regiment id under a ray, if any. */
  pick(ray: THREE.Ray): Regiment | null {
    let best: UnitVisual | null = null;
    let bd = Infinity;
    for (const v of this.regs.values()) {
      if (!ray.intersectBox(v.hitBox(this.box), this.hit)) continue;
      const d = this.hit.distanceTo(ray.origin);
      if (d < bd) { bd = d; best = v; }
    }
    return best ? best.data : null;
  }

  positionOf(id: string) {
    const v = this.regs.get(id);
    return v ? v.pos3() : null;
  }

  dispose() {
    for (const v of this.regs.values()) v.dispose();
    for (const v of this.fading) v.dispose();
    for (const p of this.popups) { p.obj.removeFromParent(); p.obj.element.remove(); }
    this.regs.clear();
    this.batches.dispose();
    this.fallen.dispose();
    this.contact.dispose();
    this.models.dispose();
    this.material.dispose();
    this.group.removeFromParent();
  }

  get labelsOn() {
    return this.labelsVisible;
  }

  static tileOf(x: number, z: number) {
    return { x: Math.floor(x / TILE), y: Math.floor(z / TILE) };
  }
}
