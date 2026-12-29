import * as THREE from 'three';
import { makeSurfaceMaterial } from '../materials/surfaces';

/** Built models by name, shared by the living and the fallen. */
export class ModelLibrary {
  private models = new Map<string, THREE.BufferGeometry>();

  get(key: string, make: () => THREE.BufferGeometry) {
    let g = this.models.get(key);
    if (!g) {
      g = make();
      this.models.set(key, g);
    }
    return g;
  }

  dispose() {
    for (const g of this.models.values()) g.dispose();
    this.models.clear();
  }
}

/**
 * An instanced mesh that is refilled every frame ("immediate mode"
 * instancing). Figures just push their part matrices; no index bookkeeping.
 * Each instance also carries a seed, so no two figures look quite alike.
 */
export class Batch {
  mesh: THREE.InstancedMesh;
  count = 0;
  private seeds: THREE.InstancedBufferAttribute;
  private geo: THREE.BufferGeometry;

  constructor(readonly key: string, private model: THREE.BufferGeometry, private mat: THREE.Material, private cap: number, private parent: THREE.Object3D) {
    ({ mesh: this.mesh, seeds: this.seeds, geo: this.geo } = this.make(cap));
  }

  private make(cap: number) {
    // The model's vertex data is shared; only the per-instance seeds are this batch's own.
    const geo = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(this.model.attributes)) geo.setAttribute(name, a);
    geo.setIndex(this.model.index);
    geo.boundingSphere = this.model.boundingSphere;
    geo.boundingBox = this.model.boundingBox;
    const seeds = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iSeed', seeds);
    const mesh = new THREE.InstancedMesh(geo, this.mat, cap);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.count = 0;
    mesh.name = this.key;
    this.parent.add(mesh);
    return { mesh, seeds, geo };
  }

  private grow() {
    const old = { mesh: this.mesh, seeds: this.seeds };
    this.cap *= 2;
    ({ mesh: this.mesh, seeds: this.seeds, geo: this.geo } = this.make(this.cap));
    (this.mesh.instanceMatrix.array as Float32Array).set(old.mesh.instanceMatrix.array as Float32Array);
    (this.seeds.array as Float32Array).set(old.seeds.array as Float32Array);
    old.mesh.removeFromParent();
    old.mesh.dispose();
  }

  push(m: THREE.Matrix4, seed: number) {
    if (this.count >= this.cap) this.grow();
    m.toArray(this.mesh.instanceMatrix.array as Float32Array, this.count * 16);
    (this.seeds.array as Float32Array)[this.count] = seed;
    this.count++;
  }

  pushArray(a: Float32Array, seed: number) {
    if (this.count >= this.cap) this.grow();
    (this.mesh.instanceMatrix.array as Float32Array).set(a, this.count * 16);
    (this.seeds.array as Float32Array)[this.count] = seed;
    this.count++;
  }

  commit() {
    const n = this.count;
    this.mesh.count = n;
    this.mesh.visible = n > 0;
    if (n > 0) {
      this.mesh.instanceMatrix.clearUpdateRanges();
      this.mesh.instanceMatrix.addUpdateRange(0, n * 16);
      this.mesh.instanceMatrix.needsUpdate = true;
      this.seeds.clearUpdateRanges();
      this.seeds.addUpdateRange(0, n);
      this.seeds.needsUpdate = true;
    }
    this.count = 0;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.dispose();
  }
}

export class BatchSet {
  private batches = new Map<string, Batch>();

  constructor(private parent: THREE.Object3D, readonly library: ModelLibrary, readonly material: THREE.MeshStandardMaterial) {}

  get(key: string, make: () => THREE.BufferGeometry, cap = 64) {
    let b = this.batches.get(key);
    if (!b) {
      b = new Batch(key, this.library.get(key, make), this.material, cap, this.parent);
      this.batches.set(key, b);
    }
    return b;
  }

  commit() {
    for (const b of this.batches.values()) b.commit();
  }

  dispose() {
    for (const b of this.batches.values()) b.dispose();
    this.batches.clear();
  }
}

export const makeFigureMaterial = () => makeSurfaceMaterial();
