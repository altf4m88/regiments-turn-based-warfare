import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

/** The last step to the screen: exposure, a gentle film grade, and a soft darkening of the corners. */
const makeGrade = () => new THREE.ShaderMaterial({
  name: 'Grade',
  // It maps the tones itself, so the renderer must not do it again.
  toneMapped: false,
  uniforms: { tDiffuse: { value: null }, toneMappingExposure: { value: 1 } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    #include <common>
    #include <tonemapping_pars_fragment>
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      vec3 c = ACESFilmicToneMapping(texture2D(tDiffuse, vUv).rgb * 1.14);
      // Cooler shadows and warmer lights, like an oil painting under varnish.
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 1.06);
      c *= mix(vec3(0.965, 0.99, 1.05), vec3(1.025, 1.005, 0.965), smoothstep(0.02, 0.6, l));
      vec2 q = vUv - 0.5;
      c *= 1.0 - smoothstep(0.32, 0.95, length(q * vec2(1.05, 1.0))) * 0.17;
      gl_FragColor = sRGBTransferOETF(vec4(max(c, 0.0), 1.0));
      // A trace of noise hides banding in the sky and the smoke.
      gl_FragColor.rgb += (rand(gl_FragCoord.xy) - 0.5) / 255.0;
    }`,
});

/** Renders the scene in high dynamic range so that flashes, steel and water glow, then grades it. */
export class PostFx {
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private grade: ShaderPass;

  constructor(private renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(renderer, target);
    this.composer.addPass(new RenderPass(scene, camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.27, 0.5, 1.4);
    // One runaway pixel must not light up everything round it.
    this.bloom.materialHighPassFilter.fragmentShader = this.bloom.materialHighPassFilter.fragmentShader.replace('texture2D( tDiffuse, vUv )', 'clamp( texture2D( tDiffuse, vUv ), 0.0, 12.0 )');
    this.composer.addPass(this.bloom);
    this.grade = new ShaderPass(makeGrade());
    this.composer.addPass(this.grade);
  }

  setSize(w: number, h: number, pixelRatio: number) {
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(w, h);
  }

  render() {
    this.grade.uniforms.toneMappingExposure.value = this.renderer.toneMappingExposure;
    this.composer.render();
  }

  dispose() {
    this.composer.passes.forEach(p => p.dispose());
    this.grade.material.dispose();
    this.composer.dispose();
  }
}
