import * as THREE from 'three';
import { MAP_N, TILE, WATER_LEVEL, WORLD_MIN, WORLD_SIZE, smoothstep } from '../core/constants';
import { hash2 } from '../core/noise';
import { groundTexture, rippleTexture } from '../materials/groundTextures';
import { CLOUD_SHADOW_GLSL, cloudUniforms } from './environment';
import { TerrainModel } from './TerrainModel';

const col = (hex: string) => new THREE.Color(hex);

const C = {
  grassA: col('#617b3a'),
  grassB: col('#83954c'),
  grassDry: col('#a1975a'),
  forest: col('#4b5a2c'),
  hill: col('#858449'),
  rock: col('#8d8577'),
  mud: col('#5a4b34'),
  sand: col('#b0a073'),
  road: col('#a58d63'),
  roadDark: col('#7b6748'),
  village: col('#968874'),
  plaza: col('#aaa392'),
  wheat: col('#c8b466'),
  plough: col('#7a5f40'),
  crop: col('#86a548'),
  trampled: col('#9a9064'),
};

/** The colour of open grassland at a point, which the grass growing there takes too. */
export const grassColor = (model: TerrainModel, x: number, z: number, out: THREE.Color) => {
  const a = model.noise.fbm(x * 0.12, z * 0.12, 3) * 0.5 + 0.5;
  const b = model.noise2.fbm(x * 0.05 + 9, z * 0.05 - 4, 2) * 0.5 + 0.5;
  return out.copy(C.grassA).lerp(C.grassB, a).lerp(C.grassDry, smoothstep(0.55, 0.85, b) * 0.45);
};

/** Shared uniforms for the tile overlay (selection, move range, targets...). */
export interface OverlayUniforms {
  uOverlay: { value: THREE.DataTexture };
  uHover: { value: THREE.Vector2 };
  uSelected: { value: THREE.Vector2 };
  uGrid: { value: number };
  uTime: { value: number };
}

export const createOverlay = (): { tex: THREE.DataTexture; data: Uint8Array; uniforms: OverlayUniforms } => {
  const data = new Uint8Array(MAP_N * MAP_N * 4);
  const tex = new THREE.DataTexture(data, MAP_N, MAP_N, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return {
    tex,
    data,
    uniforms: {
      uOverlay: { value: tex },
      uHover: { value: new THREE.Vector2(-99, -99) },
      uSelected: { value: new THREE.Vector2(-99, -99) },
      uGrid: { value: 0.55 },
      uTime: { value: 0 },
    },
  };
};

const OVERLAY_GLSL = /* glsl */ `
  uniform sampler2D uOverlay;
  uniform vec2 uHover;
  uniform vec2 uSelected;
  uniform float uGrid;
  uniform float uTime;
  const float TILE_SIZE = ${TILE.toFixed(1)};
  const float MAP_TILES = ${MAP_N.toFixed(1)};

  // Returns emissive contribution; tints base colour in place.
  vec3 applyOverlay(inout vec3 base, vec3 worldP, bool withGrid) {
    vec2 tc = worldP.xz / TILE_SIZE;
    vec3 glow = vec3(0.0);
    float aaw = fwidth(tc.x) + fwidth(tc.y);
    if (tc.x >= 0.0 && tc.y >= 0.0 && tc.x < MAP_TILES && tc.y < MAP_TILES) {
      vec2 f = fract(tc);
      vec2 e2 = min(f, 1.0 - f);
      float edge = min(e2.x, e2.y);
      if (withGrid) {
        float grid = 1.0 - smoothstep(0.0, 0.01 + aaw * 0.9, edge);
        base = mix(base, base * 0.5, grid * uGrid);
      }
      vec2 cell = floor(tc);
      vec4 ov = texture2D(uOverlay, (cell + 0.5) / MAP_TILES);
      float rim = 1.0 - smoothstep(0.035, 0.085 + aaw, edge);
      float a = ov.a * (0.3 + 0.7 * rim);
      base = mix(base, ov.rgb, a);
      glow += ov.rgb * ov.a * (0.12 + rim * 0.5);
      if (cell == uHover) {
        float hr = 1.0 - smoothstep(0.02, 0.06 + aaw, edge);
        base = mix(base, vec3(1.0), hr * 0.85 + 0.08);
        glow += vec3(hr * 0.35 + 0.03);
      }
      if (cell == uSelected) {
        float sr = 1.0 - smoothstep(0.03, 0.1 + aaw, edge);
        float p = 0.65 + 0.35 * sin(uTime * 5.0);
        vec3 gold = vec3(1.0, 0.82, 0.25);
        base = mix(base, gold, sr * p);
        glow += gold * sr * p * 0.6;
      }
      float fb = min(min(tc.x, MAP_TILES - tc.x), min(tc.y, MAP_TILES - tc.y));
      base = mix(base, base * 0.25, (1.0 - smoothstep(0.0, 0.05 + aaw, fb)) * 0.9);
    } else {
      float d = max(max(-tc.x, tc.x - MAP_TILES), max(-tc.y, tc.y - MAP_TILES));
      float grey = dot(base, vec3(0.3, 0.55, 0.15));
      base = mix(base, vec3(grey) * 1.02, 0.22 * smoothstep(0.0, 4.0, d));
    }
    return glow;
  }
`;

export const buildTerrainMesh = (model: TerrainModel, overlay: OverlayUniforms) => {
  const vn = model.vn;
  const count = vn * vn;
  const pos = new Float32Array(count * 3);
  for (let iz = 0; iz < vn; iz++) {
    for (let ix = 0; ix < vn; ix++) {
      const i = iz * vn + ix;
      pos[i * 3] = WORLD_MIN + ix * model.step;
      const edge = ix === 0 || iz === 0 || ix === vn - 1 || iz === vn - 1;
      pos[i * 3 + 1] = edge ? -0.6 : model.heights[i];
      pos[i * 3 + 2] = WORLD_MIN + iz * model.step;
    }
  }
  const idx = new Uint32Array((vn - 1) * (vn - 1) * 6);
  let k = 0;
  for (let iz = 0; iz < vn - 1; iz++) {
    for (let ix = 0; ix < vn - 1; ix++) {
      const a = iz * vn + ix, b = a + 1, c = a + vn, d = c + 1;
      // Alternate the diagonal for a less regular look.
      if ((ix + iz) & 1) { idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d; }
      else { idx[k++] = a; idx[k++] = c; idx[k++] = d; idx[k++] = a; idx[k++] = d; idx[k++] = b; }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();

  const normals = geo.getAttribute('normal') as THREE.BufferAttribute;
  const colors = new Float32Array(count * 3);
  // What the ground is made of: bare soil, rock, and furrows (positive along Z, negative along X).
  const kinds = new Float32Array(count * 3);
  const c = new THREE.Color();
  const tmp = new THREE.Color();
  const n = model.noise, n2 = model.noise2;
  for (let iz = 0; iz < vn; iz++) {
    for (let ix = 0; ix < vn; ix++) {
      const i = iz * vn + ix;
      const x = pos[i * 3], z = pos[i * 3 + 2], h = pos[i * 3 + 1];
      const ny = normals.getY(i);
      const nA = n.fbm(x * 0.12, z * 0.12, 3) * 0.5 + 0.5;
      const nB = n2.fbm(x * 0.05 + 9, z * 0.05 - 4, 2) * 0.5 + 0.5;
      const nFine = n2.noise(x * 2.3, z * 2.3);

      c.copy(C.grassA).lerp(C.grassB, nA);
      c.lerp(C.grassDry, smoothstep(0.55, 0.85, nB) * 0.45);
      let soil = 0, furrow = 0;
      c.lerp(C.forest, model.forest[i] * 0.85);
      c.lerp(C.hill, smoothstep(0.15, 0.75, model.hill[i]) * 0.8);
      const rockAmt = Math.max(smoothstep(0.86, 0.7, ny), smoothstep(0.55, 1.0, model.hill[i]) * smoothstep(0.1, 0.6, nFine) * 0.7);
      c.lerp(C.rock, rockAmt * 0.85);

      if (model.field[i] > 0.01) {
        const tx = Math.floor(x / TILE / 2), tz = Math.floor(z / TILE / 2);
        const pick = hash2(tx, tz, model.seed);
        const fieldCol = pick < 0.4 ? C.wheat : pick < 0.7 ? C.plough : C.crop;
        c.lerp(fieldCol, model.field[i] * 0.9);
        furrow = model.field[i] * (hash2(tx, tz, 7) > 0.5 ? 1 : -1);
        if (fieldCol === C.plough) soil = Math.max(soil, model.field[i]);
      }

      c.lerp(C.village, model.village[i] * 0.75);
      // Trampled, worn-down grass around the headquarters camps.
      c.lerp(C.trampled, model.camp[i] * (0.25 + smoothstep(-0.2, 0.6, nFine) * 0.45));
      c.lerp(C.plaza, model.plaza[i] * 0.7);

      if (model.road[i] > 0.001) {
        tmp.copy(C.road).lerp(C.roadDark, smoothstep(0.2, 0.8, nFine * 0.5 + 0.5) * 0.5);
        c.lerp(tmp, smoothstep(0.0, 0.6, model.road[i]) * 0.95);
      }

      soil = Math.max(soil, model.village[i] * 0.9, model.camp[i] * smoothstep(-0.2, 0.6, nFine) * 0.75, smoothstep(0.05, 0.6, model.road[i]), model.plaza[i] * 0.8, model.forest[i] * smoothstep(-0.1, 0.5, nFine) * 0.45);
      const bank = smoothstep(WATER_LEVEL + 0.14, WATER_LEVEL + 0.01, h);
      c.lerp(C.sand, bank * 0.55 * (1 - model.road[i]));
      c.lerp(C.mud, smoothstep(WATER_LEVEL + 0.02, WATER_LEVEL - 0.1, h));

      // Gentle large-scale tonal variation and darkening in hollows.
      const shade = 0.92 + nB * 0.12 - smoothstep(0.0, -0.3, h) * 0.08;
      c.multiplyScalar(shade);
      kinds[i * 3] = Math.max(soil, smoothstep(WATER_LEVEL + 0.1, WATER_LEVEL, h));
      kinds[i * 3 + 1] = rockAmt;
      kinds[i * 3 + 2] = furrow;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aKind', new THREE.BufferAttribute(kinds, 3));
  geo.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, metalness: 0 });
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, overlay, cloudUniforms, { uGround: { value: groundTexture() } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aKind;\nvarying vec3 vKind;\nvarying vec3 vWorldP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvKind = aKind;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        precision highp sampler2DArray;
        varying vec3 vKind;
        varying vec3 vWorldP;
        uniform sampler2DArray uGround;
        ${CLOUD_SHADOW_GLSL}
        ${OVERLAY_GLSL}
        // The same ground at two scales, so its pattern never lines up with itself.
        vec4 groundAt(vec2 p, vec2 dx, vec2 dy, float layer) {
          vec4 near = textureGrad(uGround, vec3(p, layer), dx, dy);
          #ifdef PLAIN
            return near;
          #else
            vec4 far = textureGrad(uGround, vec3(vec2(p.y, -p.x) * 0.23 + 0.31, layer), vec2(dx.y, -dx.x) * 0.23, vec2(dy.y, -dy.x) * 0.23);
            return vec4(near.rgb * 0.62 + far.rgb * 0.38, near.a);
          #endif
        }
        vec3 groundN;`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        {
          vec2 gp = vWorldP.xz;
          vec2 gx = dFdx(gp), gy = dFdy(gp);
          // Rock is mapped down the slope too, so cliffs do not smear.
          vec2 rp = vec2(gp.x + gp.y * 0.35, vWorldP.y * 1.5 + gp.y * 0.6) * 0.34, rx = dFdx(rp), ry = dFdy(rp);
          float s = 0.0, r = 0.0;
          vec4 g = groundAt(gp * 0.62, gx * 0.62, gy * 0.62, 0.0);
          // Most of the field is plain turf, and only pays for turf.
          if (vKind.x > 0.02) {
            vec4 soil = groundAt(gp * 0.7, gx * 0.7, gy * 0.7, 1.0);
            s = clamp((vKind.x * 1.7 - 0.35) + (soil.a - g.a) * 0.9, 0.0, 1.0);
            g = mix(g, soil, s);
          }
          if (vKind.y > 0.02) {
            vec4 rock = groundAt(rp, rx, ry, 2.0);
            r = clamp(vKind.y * 1.9 - 0.45 + (rock.a - 0.5) * 0.7, 0.0, 1.0);
            g = mix(g, rock, r);
          }
          vec3 slope = vec3(g.rg - 0.5, 0.0);
          float shade = g.b * 2.0;
          // Ploughland and crops stand in rows.
          float row = abs(vKind.z);
          if (row > 0.02) {
            float along = (vKind.z > 0.0 ? gp.x : gp.y) * 26.0;
            float aa = 1.0 - smoothstep(0.6, 2.2, fwidth(along));
            float w = sin(along + sin((vKind.z > 0.0 ? gp.y : gp.x) * 1.7) * 0.25);
            shade *= 1.0 + w * 0.2 * row * aa;
            slope.xy += (vKind.z > 0.0 ? vec2(1.0, 0.0) : vec2(0.0, 1.0)) * cos(along) * 0.3 * row * aa;
          }
          // Straw and moss through the green, so no two yards of turf are the same colour.
          float tone = texture2D(uClouds, gp * 0.11).g - 0.5;
          vec3 tint = mix(vec3(1.0), mix(vec3(0.82, 0.96, 0.78), vec3(1.2, 1.1, 0.86), clamp(tone * 2.2 + 0.5, 0.0, 1.0)), (1.0 - s) * (1.0 - r));
          diffuseColor.rgb *= shade * tint;
          groundN = vec3(-slope.x, 1.0, -slope.y);
        }
        float cloudLight = cloudShadow(vWorldP.xz);
        vec3 ovBase = diffuseColor.rgb;
        vec3 ovGlow = applyOverlay(ovBase, vWorldP, true);
        diffuseColor.rgb = ovBase * cloudLight;`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        normal = normalize(normal + (viewMatrix * vec4(groundN.x, 0.0, groundN.z, 0.0)).xyz * 1.05);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += ovGlow * 0.45;');
  };
  mat.customProgramCacheKey = () => 'terrain-overlay';

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'terrain';
  return mesh;
};

/** Height texture (half float) so the water shader knows the depth beneath it. */
const buildHeightTexture = (model: TerrainModel) => {
  const vn = model.vn;
  const data = new Uint16Array(vn * vn);
  for (let i = 0; i < vn * vn; i++) data[i] = THREE.DataUtils.toHalfFloat(model.heights[i]);
  const tex = new THREE.DataTexture(data, vn, vn, THREE.RedFormat, THREE.HalfFloatType);
  // Rows are vn * 2 bytes (vn is odd), so the default 4-byte row alignment would shear the texture.
  tex.unpackAlignment = 1;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
};

export const buildWater = (model: TerrainModel, overlay: OverlayUniforms, sunDir: THREE.Vector3) => {
  const heightTex = buildHeightTexture(model);
  const vn = model.vn;
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 1, 1);
  geo.rotateX(-Math.PI / 2);
  geo.translate(WORLD_MIN + WORLD_SIZE / 2, WATER_LEVEL, WORLD_MIN + WORLD_SIZE / 2);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uHeight: { value: null },
        uLevel: { value: WATER_LEVEL },
        uUvScale: { value: new THREE.Vector4(1 / WORLD_SIZE * (vn - 1) / vn, 0.5 / vn, WORLD_MIN, 0) },
        uSunDir: { value: sunDir.clone().normalize() },
        uSunColor: { value: new THREE.Color('#fff1d6') },
        uSky: { value: new THREE.Color('#a9c3dc') },
        uDeep: { value: new THREE.Color('#173f49') },
        uShallow: { value: new THREE.Color('#5c8a72') },
        uRipple: { value: null },
      },
    ]),
    vertexShader: /* glsl */ `
      uniform vec4 uUvScale;
      varying vec3 vWorld;
      varying vec2 vHUv;
      #include <fog_pars_vertex>
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vHUv = (wp.xz - uUvScale.zz) * uUvScale.x + uUvScale.y;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uHeight;
      uniform float uLevel;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSky;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform sampler2D uRipple;
      varying vec3 vWorld;
      varying vec2 vHUv;
      #include <common>
      #include <fog_pars_fragment>
      ${CLOUD_SHADOW_GLSL}
      ${OVERLAY_GLSL}

      void main() {
        float ground = texture2D(uHeight, vHUv).r;
        float depth = uLevel - ground;
        if (depth < 0.0) discard;

        vec2 p = vWorld.xz;
        // Two trains of ripples running with the wind and a slow swell beneath, calmer at the edges.
        vec2 r1 = texture2D(uRipple, p * 0.31 + uTime * vec2(-0.021, 0.013)).rg - 0.5;
        vec2 r2 = texture2D(uRipple, p.yx * 0.83 + uTime * vec2(0.031, -0.026)).rg - 0.5;
        vec2 r3 = texture2D(uRipple, p * 0.09 + uTime * vec2(0.006, 0.009)).rg - 0.5;
        vec2 rip = (r1 * 0.62 + r2 * 0.4 + r3 * 0.5) * mix(0.25, 1.0, smoothstep(0.0, 0.14, depth));
        vec3 n = normalize(vec3(rip.x, 1.35, rip.y));
        vec3 V = normalize(cameraPosition - vWorld);
        float fres = 0.04 + 0.96 * pow(1.0 - max(dot(n, V), 0.0), 5.0);

        vec3 water = mix(uShallow, uDeep, smoothstep(0.0, 0.24, depth));
        float sun = cloudShadow(p);
        water *= (0.5 + 0.5 * max(dot(n, uSunDir), 0.0)) * mix(0.75, 1.0, sun);
        // The sky in it: pale towards the horizon, bluer overhead.
        vec3 E = reflect(-V, n);
        vec3 sky = mix(vec3(0.7, 0.78, 0.82), uSky * 0.72, smoothstep(0.0, 0.7, E.y));
        vec3 col = mix(water, sky, clamp(fres * 1.15 + 0.06, 0.0, 0.92));
        vec3 R = reflect(-uSunDir, n);
        float glint = max(dot(R, V), 0.0);
        col += uSunColor * (pow(glint, 420.0) * 7.0 + pow(glint, 40.0) * 0.16) * sun;

        float shore = 1.0 - smoothstep(0.0, 0.035, depth);
        float foamN = texture2D(uRipple, p * 0.9 + uTime * vec2(0.02, -0.015)).b;
        float foam = shore * smoothstep(0.3, 0.75, foamN + shore * 0.25);
        col = mix(col, vec3(0.86, 0.9, 0.86), foam * 0.7);

        vec3 tint = col;
        vec3 glow = applyOverlay(tint, vWorld, false);
        col = tint + glow * 0.5;

        float alpha = mix(0.5, 0.9, smoothstep(0.0, 0.2, depth)) + foam * 0.2;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });
  mat.uniforms.uHeight.value = heightTex;
  mat.uniforms.uRipple.value = rippleTexture();
  // Share the overlay uniform objects so updates propagate to the water too.
  Object.assign(mat.uniforms, overlay, cloudUniforms);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  mesh.name = 'water';
  return { mesh, heightTex };
};

