import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

const ACROSS = new THREE.Vector2(1, 0);
const DOWN = new THREE.Vector2(0, 1);

/**
 * What happens to the light after the scene: glow, then the film curve, in one
 * pass over the screen. Stacking the stock passes draws the glow back into the
 * large multisampled picture, which then has to be resolved a second time, and
 * on the graphics chip built into most laptops that was a third of the frame.
 */
export function lens(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, strength: number, radius: number, threshold: number) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 });
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), strength, radius, threshold);
  const high = bloom.highPassUniforms as Record<string, THREE.IUniform>;
  const quad = new FullScreenQuad();
  const finish = new THREE.ShaderMaterial({
    uniforms: { uScene: { value: target.texture }, uGlow: { value: bloom.renderTargetsHorizontal[0].texture }, uClear: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform sampler2D uScene, uGlow; uniform float uClear; varying vec2 vUv;
      void main() {
        vec4 s = texture2D(uScene, vUv);
        // where nothing was drawn, the page behind can show through
        gl_FragColor = vec4(s.rgb + texture2D(uGlow, vUv).rgb, mix(1.0, min(s.a, 1.0), uClear));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
  });
  const pass = (material: THREE.Material, into: THREE.WebGLRenderTarget | null) => {
    quad.material = material;
    renderer.setRenderTarget(into);
    quad.render(renderer);
  };

  return {
    bloom,
    /** 0: a solid picture. 1: only what is in the scene, over the page. */
    clear: finish.uniforms.uClear,
    setSize(w: number, h: number, dpr: number) {
      const a = Math.max(1, Math.floor(w * dpr));
      const b = Math.max(1, Math.floor(h * dpr));
      target.setSize(a, b);
      // glow is soft by nature: work it out at half size and nobody can tell
      bloom.setSize(a / 2, b / 2);
    },
    render() {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      high.tDiffuse.value = target.texture;
      high.luminosityThreshold.value = bloom.threshold;
      pass(bloom.materialHighPassFilter, bloom.renderTargetBright);
      let from = bloom.renderTargetBright;
      bloom.separableBlurMaterials.forEach((m, i) => {
        m.uniforms.colorTexture.value = from.texture;
        m.uniforms.direction.value = ACROSS;
        pass(m, bloom.renderTargetsHorizontal[i]);
        m.uniforms.colorTexture.value = bloom.renderTargetsHorizontal[i].texture;
        m.uniforms.direction.value = DOWN;
        pass(m, (from = bloom.renderTargetsVertical[i]));
      });
      const c = (bloom.compositeMaterial as THREE.ShaderMaterial).uniforms;
      c.bloomStrength.value = bloom.strength;
      c.bloomRadius.value = bloom.radius;
      c.bloomTintColors.value = bloom.bloomTintColors;
      pass(bloom.compositeMaterial, bloom.renderTargetsHorizontal[0]);
      pass(finish, null);
    },
    /** Compile every shader off to the side, before anything is drawn. */
    async warm() {
      const post = new THREE.Scene();
      const card = new THREE.PlaneGeometry(1, 1);
      for (const m of [bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial]) post.add(new THREE.Mesh(card, m));
      // programs differ by what they draw into, so aim at the film's own target
      renderer.setRenderTarget(target);
      const jobs = [renderer.compileAsync(scene, camera), renderer.compileAsync(post, camera)];
      renderer.setRenderTarget(null);
      jobs.push(renderer.compileAsync(new THREE.Mesh(card, finish), camera));
      await Promise.all(jobs);
      card.dispose();
    },
    dispose() {
      bloom.dispose();
      finish.dispose();
      quad.dispose();
      target.dispose();
    },
  };
}
