import * as THREE from 'three';

export const lightingEffectOptions = [
  {value: 'original', label: 'Off'},
  {value: 'bloom', label: 'Bloom'},
  {value: 'volumetric', label: 'Volumetric light'},
  {value: 'both', label: 'Bloom and volumetric light'},
] as const;

type LightingEffects = typeof lightingEffectOptions[number]['value'];

export function readLightingEffects(search: string, reference = false): LightingEffects {
  const value = new URLSearchParams(search).get('lightEffects');
  if (value === 'original' || value === 'bloom' || value === 'volumetric' || value === 'both') return value;
  return reference ? 'original' : 'both';
}

const vertexShader = /* glsl */`
varying vec2 frameUv;
void main() {
  frameUv = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}`;

const finiteColor = /* glsl */`
vec3 validRadiance(vec3 color) {
  // An invalid highlight must not spread across adjacent pixels in the blur.
  return mix(vec3(0.), clamp(color, 0., 16.), lessThanEqual(abs(color), vec3(65504.)));
}`;

const gatherFragment = /* glsl */`
${finiteColor}
varying vec2 frameUv;
uniform sampler2D beautyColor, beautyDepth;
uniform vec2 scenePixel;

#ifdef USE_BLOOM
vec3 bright(vec2 uv) {
  vec3 pigment = validRadiance(texture2D(beautyColor, uv).rgb);
  float luma = dot(pigment, vec3(.21, .72, .07));
  return pigment * smoothstep(.59, 1.29, luma) / max(1., luma);
}
#endif

#ifdef USE_VOLUME
uniform highp sampler2DShadow keyDepth;
uniform mat4 worldFromClip, keyProjection;
uniform vec3 eye, keyDirection;
uniform float referenceHeight, density, shadowAvailable;

float sunlight(vec3 point) {
  vec4 projected = keyProjection * vec4(point, 1.);
  vec3 uv = projected.xyz / projected.w;
  float edge = min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
  if (edge < 0. || uv.z < 0. || uv.z > 1.) return 0.;
  return texture(keyDepth, vec3(uv.xy, uv.z - .001)) * smoothstep(.0,.10,edge);
}

float scatter() {
  if (shadowAvailable < .5) return 0.;
  float depth = texture2D(beautyDepth, frameUv).r;
  vec4 projected = worldFromClip * vec4(frameUv * 2. - 1., depth * 2. - 1., 1.);
  vec3 path = projected.xyz / projected.w - eye;
  float lengthInAir = min(96., length(path));
  vec3 direction = normalize(path);
  float phase = .52 + .95 * pow(max(0., .5 + .5 * dot(direction,keyDirection)),5.);
  float stepSize = lengthInAir / float(VOLUME_STEPS);
  // Deterministic interleaving softens bands from the finite march.
  float stagger = .16 + .68 * fract(52.9829189 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float total = 0.;
  for(int i = 0; i < VOLUME_STEPS; ++i) {
    float distanceAlong = (float(i) + stagger) * stepSize;
    vec3 point = eye + direction * distanceAlong;
    float height = point.y - referenceHeight;
    float air = exp(-max(height,0.)*.085) * smoothstep(-2.5,.4,height);
    total += sunlight(point)*air*smoothstep(1.4,10.,distanceAlong);
  }
  return min(.37, total * stepSize * density * phase);
}
#endif

void main() {
  vec3 glow = vec3(0.);
  float volume = 0.;
  #ifdef USE_BLOOM
    float radius = max(2., .0117 / scenePixel.y);
    // Inner taps give the highlight a soft shoulder, outer taps diffuse it.
    vec2 ring = scenePixel * radius;
    glow = bright(frameUv) * .18;
    glow += (bright(frameUv+ring*vec2(1.,0.)) + bright(frameUv+ring*vec2(-1.,0.))
          + bright(frameUv+ring*vec2(0.,1.)) + bright(frameUv+ring*vec2(0.,-1.))) * .105;
    glow += (bright(frameUv+ring*vec2(1.6,1.6)) + bright(frameUv+ring*vec2(-1.6,1.6))
          + bright(frameUv+ring*vec2(1.6,-1.6)) + bright(frameUv-ring*vec2(1.6,1.6))) * .075;
    glow += (bright(frameUv+ring*vec2(3.1,0.)) + bright(frameUv+ring*vec2(-3.1,0.))
          + bright(frameUv+ring*vec2(0.,3.1)) + bright(frameUv+ring*vec2(0.,-3.1))) * .025;
  #endif
  #ifdef USE_VOLUME
    volume = scatter();
  #endif
  gl_FragColor = vec4(glow, volume);
}`;

const compositeFragment = /* glsl */`
${finiteColor}
varying vec2 frameUv;
uniform sampler2D beautyColor, beautyDepth, lightingGather;
uniform vec2 gatherPixel, scenePixel;
uniform vec3 airColor;

float volumeAt(vec2 offset, float depth, float center) {
  vec2 uv = frameUv + offset * gatherPixel;
  float neighbor = texture2D(beautyDepth,uv).r;
  float boundary = smoothstep(.001,.010,abs(depth-neighbor));
  return mix(texture2D(lightingGather,uv).a,center,boundary);
}

void main() {
  vec3 base = texture2D(beautyColor,frameUv).rgb;
  if (!all(lessThanEqual(abs(base),vec3(65504.)))) {
    base = .5 * (validRadiance(texture2D(beautyColor,frameUv+vec2(scenePixel.x,0.)).rgb)
                + validRadiance(texture2D(beautyColor,frameUv-vec2(scenePixel.x,0.)).rgb));
  }
  float depth = texture2D(beautyDepth,frameUv).r;
  vec4 effects = texture2D(lightingGather,frameUv);
  float mist = effects.a * .36;
  #ifdef USE_VOLUME
    mist += (volumeAt(vec2(1.,0.),depth,effects.a) + volumeAt(vec2(-1.,0.),depth,effects.a)
           + volumeAt(vec2(0.,1.),depth,effects.a) + volumeAt(vec2(0.,-1.),depth,effects.a)) * .16;
  #endif
  vec3 color = validRadiance(base) * (1. - mist * .22) + airColor * mist + validRadiance(effects.rgb) * .48;
  #ifdef TONE_MAPPING
    // Painted sky artwork doesn't write depth and uses its own display palette.
    if (depth < .999999) color = toneMapping(color);
  #endif
  gl_FragColor = vec4(color,1.);
  #include <colorspace_fragment>
}`;

export function mountSceneLighting(
  renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera,
  sun: THREE.DirectionalLight, preset: LightingEffects, mobile: boolean,
) {
  if (preset === 'original' || !renderer.extensions.has('EXT_color_buffer_float')) return;
  const bloom = preset !== 'volumetric';
  const volume = preset !== 'bloom';
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const colorSamples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) as Int32Array;
  const depthSamples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, gl.SAMPLES) as Int32Array;
  // Match both attachments so depth can still resolve for the volume pass.
  const samples = [2, 4].find(count => colorSamples.includes(count) && depthSamples.includes(count)) ?? 0;
  const colorTarget = {type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter};
  const beauty = new THREE.WebGLRenderTarget(1, 1, {...colorTarget, samples, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType)});
  const effects = new THREE.WebGLRenderTarget(1, 1, {...colorTarget, depthBuffer: false});
  const lowScale = mobile ? .44 : .55;
  const size = new THREE.Vector2();
  const buffers = {beautyColor: {value: beauty.texture}, beautyDepth: {value: beauty.depthTexture}, scenePixel: {value: new THREE.Vector2()}};
  const cloudy = Boolean(scene.userData.weather?.preset);
  const moonlit = scene.userData.timeOfDay?.preset === 'moonlight';
  const keyDirection = new THREE.Vector3();
  const keyTarget = new THREE.Vector3();
  const airColor = sun.color.clone().lerp(new THREE.Color('#d5e7ed'), .40);
  const gather = new THREE.ShaderMaterial({
    vertexShader, fragmentShader: gatherFragment, depthTest: false, depthWrite: false, toneMapped: false,
    defines: {...(bloom ? {USE_BLOOM: 1} : {}), ...(volume ? {USE_VOLUME: 1, VOLUME_STEPS: mobile ? 9 : 15} : {})},
    uniforms: {
      ...buffers, keyDepth: {value: null as THREE.DepthTexture | null},
      worldFromClip: {value: new THREE.Matrix4()}, keyProjection: {value: sun.shadow.matrix},
      eye: {value: new THREE.Vector3()}, keyDirection: {value: keyDirection},
      referenceHeight: {value: camera.position.y - 1.7},
      density: {value: .0039 * (cloudy ? .39 : 1) * (moonlit ? .46 : 1)}, shadowAvailable: {value: 0},
    },
  });
  const composite = new THREE.ShaderMaterial({
    vertexShader, fragmentShader: compositeFragment, depthTest: false, depthWrite: false,
    defines: volume ? {USE_VOLUME: 1} : {},
    uniforms: {...buffers, lightingGather: {value: effects.texture}, gatherPixel: {value: new THREE.Vector2()}, airColor: {value: airColor}},
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2),gather);
  quad.frustumCulled = false;
  const screen = new THREE.Scene();
  screen.add(quad);
  const screenCamera = new THREE.Camera();

  function render() {
    renderer.getDrawingBufferSize(size);
    if (!size.x || !size.y) return;
    if (size.x !== beauty.width || size.y !== beauty.height) {
      beauty.setSize(size.x,size.y);
      effects.setSize(Math.max(1,Math.ceil(size.x * lowScale)),Math.max(1,Math.ceil(size.y * lowScale)));
      composite.uniforms.gatherPixel.value.set(1 / effects.width,1 / effects.height);
    }
    buffers.scenePixel.value.set(1 / beauty.width,1 / beauty.height);
    const previousTarget = renderer.getRenderTarget();
    const autoReset = renderer.info.autoReset;
    if (autoReset) renderer.info.reset();
    renderer.info.autoReset = false;
    try {
      renderer.setRenderTarget(beauty);
      renderer.render(scene,camera);
      if (volume) {
        const shadow = sun.shadow.map?.depthTexture;
        gather.uniforms.keyDepth.value = shadow?.compareFunction ? shadow : null;
        gather.uniforms.shadowAvailable.value = shadow?.compareFunction ? 1 : 0;
        gather.uniforms.worldFromClip.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
        gather.uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld);
        sun.getWorldPosition(keyDirection).sub(sun.target.getWorldPosition(keyTarget)).normalize();
      }
      renderer.setRenderTarget(effects);
      quad.material = gather;
      renderer.render(screen,screenCamera);
      renderer.setRenderTarget(previousTarget);
      quad.material = composite;
      renderer.render(screen,screenCamera);
    } finally {
      renderer.setRenderTarget(previousTarget);
      renderer.info.autoReset = autoReset;
    }
  }
  scene.userData.lightingEffects = {preset, render, target: effects, samples, steps: volume ? mobile ? 9 : 15 : 0};
  return {
    render,
    dispose() {
      beauty.dispose();
      effects.dispose();
      gather.dispose();
      composite.dispose();
      quad.geometry.dispose();
    },
  };
}
