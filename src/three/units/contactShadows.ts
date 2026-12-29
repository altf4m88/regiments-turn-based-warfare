import * as THREE from 'three';

/**
 * The soft dark patch where feet, hooves and wheels meet the ground. It seats the figures
 * on the grass at any distance, and stands in for cast shadows on the low-quality setting.
 */
export class ContactShadows {
  private mesh: THREE.InstancedMesh;
  private count = 0;
  private tex: THREE.DataTexture;
  private m = new THREE.Matrix4();

  constructor(private parent: THREE.Object3D, private cap = 1400) {
    const S = 32, data = new Uint8Array(S * S * 4);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const d = Math.hypot(x + 0.5 - S / 2, y + 0.5 - S / 2) / (S / 2);
      const o = (y * S + x) * 4;
      data[o + 3] = Math.max(0, 1 - d) ** 1.4 * 255;
    }
    this.tex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
    this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter;
    this.tex.needsUpdate = true;
    this.mesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#10160a', map: this.tex, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
      cap,
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.count = 0;
    parent.add(this.mesh);
  }

  set strength(v: number) {
    (this.mesh.material as THREE.MeshBasicMaterial).opacity = v;
  }

  /** A patch `w` across and `l` long, lying on ground that slopes by (`sx`, `sz`). */
  push(x: number, y: number, z: number, heading: number, w: number, l: number, sx: number, sz: number) {
    if (this.count >= this.cap) return;
    const c = Math.cos(heading), s = Math.sin(heading);
    // Columns: across, up, along. Each ground direction rises with the slope.
    const e = this.m.elements;
    e[0] = c * w; e[1] = (c * sx - s * sz) * w; e[2] = -s * w; e[3] = 0;
    e[4] = -sx; e[5] = 1; e[6] = -sz; e[7] = 0;
    e[8] = s * l; e[9] = (s * sx + c * sz) * l; e[10] = c * l; e[11] = 0;
    e[12] = x; e[13] = y + 0.008; e[14] = z; e[15] = 1;
    this.mesh.setMatrixAt(this.count++, this.m);
  }

  commit() {
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    this.mesh.instanceMatrix.clearUpdateRanges();
    this.mesh.instanceMatrix.addUpdateRange(0, this.count * 16);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.count = 0;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
    this.tex.dispose();
    void this.parent;
  }
}
