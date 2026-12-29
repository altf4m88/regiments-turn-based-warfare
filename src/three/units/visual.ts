import * as THREE from 'three';
import { Regiment } from '../../game/types';

export interface AttackOptions {
  /** The target stands in square. */
  intoSquare?: boolean;
  /** A line wheeling to fire into a gap beside it. */
  wheel?: boolean;
  bayonet?: boolean;
  grenades?: boolean;
  /** How many men it costs the target. */
  damage?: number;
  /** Called where each grenade or rocket bursts. */
  onBurst?: (p: THREE.Vector3) => void;
}

/** A regiment that falls into the enemy's hands: how many men lay down their arms, and the tiles by which they are led off. */
export interface Capture { men: number; way: { x: number; y: number }[] }

/** A regiment as the battlefield shows it, on land or afloat: all that the unit manager asks of it. */
export interface UnitVisual {
  data: Regiment;
  readonly id: string;
  readonly destroyed: boolean;
  /** What becomes of it at the last. */
  readonly end: 'routed' | 'captured' | 'sunk';
  /** Nothing is left of it but what lies on the field, so it can be dropped. */
  readonly finished: boolean;
  /** When the latest fire upon it lands. */
  impactAt: number;
  /** When its own latest bayonet charge meets the enemy. */
  clashAt: number;
  /** Takes up the regiment's new state; `path` is the way it went, where it has moved. */
  setData(r: Regiment, path: { x: number; y: number }[] | null): void;
  /** Plays its attack on a point and returns when the damage lands. */
  attack(target: THREE.Vector3, now: number, delay?: number, opts?: AttackOptions): number;
  /** Stands to receive a charge that strikes at `contact`. */
  brace(now: number, contact: number): void;
  feelBurst(p: THREE.Vector3): void;
  dropCasualty(at: number): void;
  destroy(at: number, captured?: Capture): void;
  /** Seconds until it reaches a tile on its way, or null if it does not pass there. */
  etaTo(steps: { x: number; y: number }[], tx: number, ty: number): number | null;
  pos3(out?: THREE.Vector3): THREE.Vector3;
  setSelected(selected: boolean, hovered: boolean): void;
  setLabelVisible(v: boolean): void;
  update(dt: number, now: number): void;
  hitBox(out: THREE.Box3): THREE.Box3;
  dispose(): void;
}
