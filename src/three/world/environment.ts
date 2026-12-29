import * as THREE from 'three';
import { MAP_CENTER, WIND, clamp } from '../core/constants';
import { makeRng } from '../core/noise';

export const SUN_DIR = new THREE.Vector3(-0.55, 0.62, 0.42).normalize();

const SKY = {
  top: new THREE.Color('#3a72ba'),
  horizon: new THREE.Color('#c2d3df'),
  bottom: new THREE.Color('#8f9a70'),
  fog: new THREE.Color('#bccbd3'),
};

/** Tileable cloud noise in four octave groups, sampled by the sky and by the clouds' shadows on the ground. */
const makeCloudNoise = () => {
  const S = 256;
  const data = new Uint8Array(S * S * 4);
  const layer = (cells: number, seed: number) => {
    const rng = makeRng(seed);
    const lat = Array.from({ length: cells * cells }, () => rng());
    return (x: number, y: number) => {
      const fx = (x / S) * cells, fy = (y / S) * cells, x0 = Math.floor(fx), y0 = Math.floor(fy);
      const tx = fx - x0, ty = fy - y0, wx = tx * tx * (3 - 2 * tx), wy = ty * ty * (3 - 2 * ty);
      const at = (i: number, j: number) => lat[((j + cells) % cells) * cells + ((i + cells) % cells)];
      return (at(x0, y0) * (1 - wx) + at(x0 + 1, y0) * wx) * (1 - wy) + (at(x0, y0 + 1) * (1 - wx) + at(x0 + 1, y0 + 1) * wx) * wy;
    };
  };
  const bands = [[4, 8], [16, 32], [64, 128]].map(([a, b], i) => { const p = layer(a, 11 + i * 3), q = layer(b, 12 + i * 3); return (x: number, y: number) => p(x, y) * 0.66 + q(x, y) * 0.34; });
  for (let y = 0, o = 0; y < S; y++) for (let x = 0; x < S; x++, o += 4) {
    for (let k = 0; k < 3; k++) data[o + k] = bands[k](x, y) * 255;
    data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
};

/** Uniforms shared by everything the clouds drift over. */
export const cloudUniforms = { uClouds: { value: null as THREE.Texture | null }, uCloudShift: { value: new THREE.Vector2() } };

/** How much sun reaches a point on the ground through the passing clouds (0.0–1.0). */
export const CLOUD_SHADOW_GLSL = /* glsl */ `
  uniform sampler2D uClouds;
  uniform vec2 uCloudShift;
  float cloudShadow(vec2 xz) {
    vec3 n = texture2D(uClouds, xz * 0.0085 + uCloudShift).rgb;
    return 1.0 - 0.34 * smoothstep(0.5, 0.68, n.r * 0.68 + n.g * 0.24 + n.b * 0.08);
  }
`;

const skyMaterial = (clouds: boolean) => new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  defines: clouds ? { CLOUDS: 1 } : {},
  uniforms: {
    uTop: { value: SKY.top },
    uHorizon: { value: SKY.horizon },
    uBottom: { value: SKY.bottom },
    uSunDir: { value: SUN_DIR },
    ...cloudUniforms,
  },
  vertexShader: /* glsl */ `
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      gl_Position = p.xyww;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 uTop;
    uniform vec3 uHorizon;
    uniform vec3 uBottom;
    uniform vec3 uSunDir;
    uniform sampler2D uClouds;
    uniform vec2 uCloudShift;
    varying vec3 vDir;
    float cover(vec2 p) {
      vec3 n = texture2D(uClouds, p).rgb;
      vec3 m = texture2D(uClouds, p * 3.1 + 0.37).rgb;
      return n.r * 0.52 + n.g * 0.24 + m.g * 0.15 + m.b * 0.09;
    }
    void main() {
      vec3 d = normalize(vDir);
      float h = d.y;
      vec3 col = h > 0.0 ? mix(uHorizon, uTop, pow(smoothstep(0.0, 0.8, h), 0.62)) : mix(uHorizon, uBottom, smoothstep(0.0, -0.2, h));
      float s = max(dot(d, uSunDir), 0.0);
      vec3 sunCol = vec3(1.0, 0.86, 0.62);
      // A warm glow low in the sky towards the sun.
      col += sunCol * (pow(s, 10.0) * 0.26 + pow(s, 3.0) * 0.07 * (1.0 - smoothstep(0.0, 0.5, h)));
      #ifdef CLOUDS
        col += sunCol * pow(s, 900.0) * 6.0;
        if (h > 0.015) {
          vec2 p = d.xz / (h + 0.13) * 0.1 + uCloudShift * 0.7;
          float c = cover(p);
          float dens = smoothstep(0.53, 0.72, c);
          // Lit on the sunward side, grey beneath.
          float toSun = cover(p + uSunDir.xz * 0.02);
          float light = clamp(0.62 + (c - toSun) * 5.0, 0.0, 1.0);
          vec3 cloud = mix(vec3(0.6, 0.65, 0.72), vec3(1.12, 1.07, 0.99), light) + sunCol * pow(s, 6.0) * 0.3;
          float fade = smoothstep(0.015, 0.16, h);
          col = mix(col, mix(uHorizon * 1.02, cloud, 0.35 + 0.65 * fade), dens * (0.25 + 0.7 * fade));
        }
      #endif
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
});

/** Sky dome with drifting clouds, sun and sky light, haze and distant ground. */
export class Environment {
  readonly group = new THREE.Group();
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  private shadowSize = 26;
  private light: THREE.WebGLRenderTarget | null = null;

  constructor(private scene: THREE.Scene, shadowMapSize: number, renderer: THREE.WebGLRenderer) {
    scene.fog = new THREE.FogExp2(SKY.fog, 0.0058);
    scene.background = SKY.horizon.clone();
    cloudUniforms.uClouds.value = makeCloudNoise();

    const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 24), skyMaterial(true));
    sky.frustumCulled = false;
    sky.renderOrder = -10;
    sky.name = 'sky';
    this.group.add(sky);
    sky.onBeforeRender = (_r, _s, camera) => sky.position.copy(camera.position);

    // Image-based light from the same sky, so steel and brass have a sky and a field to
    // reflect and the shaded side of everything picks up blue from above and green from below.
    const probe = new THREE.Scene();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMaterial(false));
    probe.add(dome);
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.light = pmrem.fromScene(probe, 0.02, 0.1, 100);
    pmrem.dispose();
    dome.geometry.dispose();
    (dome.material as THREE.Material).dispose();
    scene.environment = this.light.texture;
    scene.environmentIntensity = 0.92;

    const farGround = new THREE.Mesh(
      new THREE.CircleGeometry(1400, 48).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#7f9447', roughness: 1 }),
    );
    // Sits below the river bed; the terrain mesh skirts down to meet it at the world edge.
    farGround.position.set(MAP_CENTER, -0.62, MAP_CENTER);
    farGround.receiveShadow = false;
    this.group.add(farGround);

    this.hemi = new THREE.HemisphereLight('#c4d8f0', '#6a6440', 0.32);
    this.group.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#ffe6bf', 3.0);
    this.sun.castShadow = shadowMapSize > 0;
    this.sun.shadow.mapSize.set(Math.max(shadowMapSize, 512), Math.max(shadowMapSize, 512));
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.018;
    this.sun.shadow.radius = 2.2;
    const sc = this.sun.shadow.camera;
    sc.near = 1;
    sc.far = 180;
    this.group.add(this.sun);
    this.group.add(this.sun.target);
    this.fitShadow(new THREE.Vector3(MAP_CENTER, 0, MAP_CENTER), 26);
    scene.add(this.group);
  }

  /** Re-centres the shadow frustum on what the camera looks at, snapping to texels to avoid shimmer. */
  fitShadow(focus: THREE.Vector3, halfSize: number) {
    this.shadowSize = clamp(halfSize, 5, 36);
    const s = this.shadowSize;
    const sc = this.sun.shadow.camera;
    sc.left = -s; sc.right = s; sc.top = s; sc.bottom = -s;
    sc.updateProjectionMatrix();
    const texel = (2 * s) / this.sun.shadow.mapSize.x;
    const fx = Math.round(focus.x / texel) * texel;
    const fz = Math.round(focus.z / texel) * texel;
    this.sun.target.position.set(fx, 0, fz);
    this.sun.position.set(fx + SUN_DIR.x * 80, SUN_DIR.y * 80, fz + SUN_DIR.z * 80);
    this.sun.target.updateMatrixWorld();
  }

  update(dt: number) {
    const u = cloudUniforms.uCloudShift.value;
    u.x = (u.x - WIND.x * dt * 0.0022) % 1;
    u.y = (u.y - WIND.z * dt * 0.0022) % 1;
  }

  dispose() {
    this.scene.remove(this.group);
    this.scene.environment = null;
    this.light?.dispose();
    this.group.traverse(o => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = (m as THREE.Mesh).material as THREE.Material | undefined;
      if (mat) mat.dispose();
    });
    cloudUniforms.uClouds.value?.dispose();
    cloudUniforms.uClouds.value = null;
    this.sun.shadow.map?.dispose();
  }
}
