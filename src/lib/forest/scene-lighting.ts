import * as THREE from 'three';
import {candidates,hdrProfile,type HDRLayers,type HDRProfile} from './hdr-profile';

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

export function sceneLightingSettings(search:string, reference:boolean, profile?:HDRLayers){
  const params=new URLSearchParams(search);
  const lab=params.get('lightingLab')==='1';
  const approved=new URLSearchParams({timeOfDay:params.get('timeOfDay')??'original'});
  return {
    lab,
    effects:lab?readLightingEffects(search,reference):'both' as const,
    profile:hdrProfile(lab?search:approved.toString(),profile),
    diagnostic:lab?params.get('hdr_view')??'final':'final',
  };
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
  return mix(vec3(0.), max(color, 0.), lessThanEqual(abs(color), vec3(65504.)));
}`;

// Resolve isolated subpixel fireflies before their energy enters a wide blur.
// Coherent highlights keep their full intensity, including very bright disks.
const sampleBeauty = /* glsl */`
vec3 sceneRadiance(vec2 uv) {
  vec3 center = validRadiance(texture2D(beautyColor, uv).rgb);
  const vec3 weights = vec3(.2126,.7152,.0722);
  float luminance = dot(center, weights);
  if (luminance <= 12.) return center;
  vec2 x = vec2(2.*scenePixel.x,0.), y = vec2(0.,2.*scenePixel.y);
  float east = dot(validRadiance(texture2D(beautyColor,uv+x).rgb),weights);
  float west = dot(validRadiance(texture2D(beautyColor,uv-x).rgb),weights);
  float north = dot(validRadiance(texture2D(beautyColor,uv+y).rgb),weights);
  float south = dot(validRadiance(texture2D(beautyColor,uv-y).rgb),weights);
  // A clamped sample at the screen edge can repeat the outlier itself.
  // Require support from two directions before spreading its full radiance.
  float support = max(max(min(east,west),min(north,south)),min(max(east,west),max(north,south)));
  float localLimit = 12. + 4.*support;
  return center * min(1.,localLimit/luminance);
}`;

const gatherFragment = /* glsl */`
${finiteColor}
varying vec2 frameUv;
uniform sampler2D beautyColor, beautyDepth;
uniform vec2 scenePixel;
uniform float threshold, knee, scatterScale;
uniform vec3 airColor;
${sampleBeauty}

#ifdef USE_BLOOM
vec3 bright(vec2 uv,float mist) {
  vec3 pigment = sceneRadiance(uv);
  pigment=pigment*(1.-mist*.22)+airColor*mist;
  float luma = dot(pigment, vec3(.2126, .7152, .0722));
  float width=max(.0001,threshold*knee);
  float shoulder=clamp(luma-threshold+width,0.,2.*width);
  float excess=max(luma-threshold,shoulder*shoulder/(4.*width));
  return pigment*(excess/max(luma,.0001));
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
  #ifdef USE_VOLUME
    volume = scatter();
  #endif
  #ifdef USE_BLOOM
    float mist=clamp(volume*scatterScale,0.,1.);
    vec2 d=scenePixel*.5;
    glow=.25*(bright(frameUv+d,mist)+bright(frameUv-d,mist)+bright(frameUv+vec2(d.x,-d.y),mist)+bright(frameUv+vec2(-d.x,d.y),mist));
  #endif
  gl_FragColor = vec4(glow, volume);
}`;

const compositeFragment = /* glsl */`
${finiteColor}
varying vec2 frameUv;
uniform sampler2D beautyColor, beautyDepth, lightingGather;
uniform vec2 gatherPixel, scenePixel;
uniform vec3 airColor;
uniform sampler2D smallBloom,mediumBloom,wideBloom;
uniform float strength,scatterScale;
uniform int diagnostic;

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
  vec3 glow=(texture2D(smallBloom,frameUv).rgb*.46+texture2D(mediumBloom,frameUv).rgb*.34+texture2D(wideBloom,frameUv).rgb*.20)*strength;
  mist=clamp(mist*scatterScale,0.,1.);
  vec3 radiance=validRadiance(base)*(1.-mist*.22)+airColor*mist;
  float luma=dot(radiance,vec3(.2126,.7152,.0722));
  vec3 color=radiance+glow;
  if(diagnostic==3)color=glow;
  #ifdef TONE_MAPPING
    color=toneMapping(color);
  #endif
  if(diagnostic==1)color=vec3(clamp((log2(max(.0001,luma))+6.)/10.,0.,1.));
  if(diagnostic==2)color=vec3(step(1.000001,luma));
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}`;

export function mountSceneLighting(
  renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera,
  sun: THREE.DirectionalLight, preset: LightingEffects, mobile: boolean, settings: HDRProfile, diagnostic: string,
) {
  const exposure=renderer.toneMappingExposure,keyPower=sun.intensity;
  const hemi=scene.children.find((o):o is THREE.HemisphereLight=>o instanceof THREE.HemisphereLight);
  const hemispherePower=hemi?.intensity??0;
  const setLights=(profile:HDRProfile)=>{
    renderer.toneMapping=profile.operator==='agx'?THREE.AgXToneMapping:THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=exposure*profile.exposure;
    sun.intensity=keyPower*profile.sun;
    scene.environmentIntensity=profile.environment;
    if(hemi)hemi.intensity=hemispherePower*profile.environment/candidates.natural.environment;
    scene.userData.hdrSun=sun;
    scene.userData.foliageTransmission=profile.transmission;
  };
  setLights(settings);
  if (!renderer.extensions.has('EXT_color_buffer_float')) return;
  const bloom=preset!=='volumetric'&&preset!=='original'&&settings.bloom;
  const volume=preset==='volumetric'||preset==='both';
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const colorSamples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) as Int32Array;
  const depthSamples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, gl.SAMPLES) as Int32Array;
  // Match both attachments so depth can still resolve for the volume pass.
  const samples = [2, 4].find(count => colorSamples.includes(count) && depthSamples.includes(count)) ?? 0;
  const colorTarget = {type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter};
  const beauty = new THREE.WebGLRenderTarget(1, 1, {...colorTarget, samples, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType)});
  const effects = new THREE.WebGLRenderTarget(1, 1, {...colorTarget, depthBuffer: false});
  const previous=renderer.getRenderTarget();
  renderer.setRenderTarget(beauty);
  const supported=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  renderer.setRenderTarget(previous);
  if(!supported){beauty.dispose();effects.dispose();return;}
  const pyramid=bloom?Array.from({length:mobile?2:3},()=>new THREE.WebGLRenderTarget(1,1,{...colorTarget,depthBuffer:false})):[];
  const blur=new THREE.ShaderMaterial({vertexShader,toneMapped:false,depthTest:false,depthWrite:false,
    uniforms:{source:{value:effects.texture},offset:{value:new THREE.Vector2()}},
    fragmentShader:`varying vec2 frameUv;uniform sampler2D source;uniform vec2 offset;
    void main(){
      vec2 x=vec2(offset.x,0.),y=vec2(0.,offset.y);
      vec3 center=texture2D(source,frameUv).rgb*.20;
      vec3 axial=texture2D(source,frameUv+x).rgb+texture2D(source,frameUv-x).rgb+
        texture2D(source,frameUv+y).rgb+texture2D(source,frameUv-y).rgb;
      vec3 diagonal=texture2D(source,frameUv+x+y).rgb+texture2D(source,frameUv-x-y).rgb+
        texture2D(source,frameUv+x-y).rgb+texture2D(source,frameUv-x+y).rgb;
      vec3 outer=texture2D(source,frameUv+2.*x).rgb+texture2D(source,frameUv-2.*x).rgb+
        texture2D(source,frameUv+2.*y).rgb+texture2D(source,frameUv-2.*y).rgb;
      gl_FragColor=vec4(center+axial*.115+diagonal*.06+outer*.025,1.);
    }`});
  // A small linear radiance map supplies rough sky reflections on PBR rock,
  // water and leaves. Three filters it once into its shared PMREM cache.
  let skyMap:THREE.DataTexture|undefined;
  if(!mobile&&!scene.environment){
    const top=hemi?.color??new THREE.Color('#b3c9dc'),bottom=hemi?.groundColor??new THREE.Color('#796958');
    const direction=sun.position.clone().sub(sun.target.position).normalize();
    const pixels=new Uint16Array(64*32*4),color=new THREE.Color(),ray=new THREE.Vector3();
    for(let y=0;y<32;y++)for(let x=0;x<64;x++){
      const lat=((y+.5)/32-.5)*Math.PI,lon=((x+.5)/64-.5)*2*Math.PI;
      ray.set(Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon));
      color.copy(bottom).lerp(top,ray.y*.5+.5).multiplyScalar(.32*(hemi?.intensity??1));
      const disk=Math.pow(Math.max(0,ray.dot(direction)),110)*keyPower;
      const index=(64*y+x)*4;
      [color.r+disk*sun.color.r,color.g+disk*sun.color.g,color.b+disk*sun.color.b,1].forEach((v,i)=>pixels[index+i]=THREE.DataUtils.toHalfFloat(v));
    }
    skyMap=new THREE.DataTexture(pixels,64,32,THREE.RGBAFormat,THREE.HalfFloatType);
    skyMap.mapping=THREE.EquirectangularReflectionMapping;skyMap.colorSpace=THREE.LinearSRGBColorSpace;skyMap.needsUpdate=true;
    scene.environment=skyMap;
  }
  let profile=settings;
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
      ...buffers,airColor:{value:airColor},scatterScale:{value:settings.scattering}, threshold:{value:settings.threshold},knee:{value:settings.knee},keyDepth: {value: null as THREE.DepthTexture | null},
      worldFromClip: {value: new THREE.Matrix4()}, keyProjection: {value: sun.shadow.matrix},
      eye: {value: new THREE.Vector3()}, keyDirection: {value: keyDirection},
      referenceHeight: {value: camera.position.y - 1.7},
      density: {value: .0039 * (cloudy ? .39 : 1) * (moonlit ? .46 : 1)}, shadowAvailable: {value: 0},
    },
  });
  const composite = new THREE.ShaderMaterial({
    vertexShader, fragmentShader: compositeFragment, depthTest: false, depthWrite: false,
    defines: volume ? {USE_VOLUME: 1} : {},
    uniforms: {...buffers, strength:{value:bloom?settings.strength:0},scatterScale:{value:settings.scattering},
      diagnostic:{value:Math.max(0,['final','luminance','over','bloom'].indexOf(diagnostic))},
      smallBloom:{value:pyramid[0]?.texture??effects.texture},mediumBloom:{value:pyramid[1]?.texture??effects.texture},
      wideBloom:{value:pyramid.at(-1)?.texture??effects.texture}, lightingGather: {value: effects.texture}, gatherPixel: {value: new THREE.Vector2()}, airColor: {value: airColor}},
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
      pyramid.forEach((target,i)=>target.setSize(Math.max(1,Math.ceil(effects.width/2**(i+1))),Math.max(1,Math.ceil(effects.height/2**(i+1)))));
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
      let source=effects;
      for(const level of pyramid){
        blur.uniforms.source.value=source.texture;
        const step=.55+profile.radius;
        blur.uniforms.offset.value.set(step/source.width,step/source.height);
        renderer.setRenderTarget(level);quad.material=blur;renderer.render(screen,screenCamera);source=level;
      }
      renderer.setRenderTarget(previousTarget);
      quad.material = composite;
      renderer.render(screen,screenCamera);
    } finally {
      renderer.setRenderTarget(previousTarget);
      renderer.info.autoReset = autoReset;
    }
  }
  function configure(variant:string){
    profile=variant==='golden'||variant==='painterly'?candidates[variant]:settings;
    setLights({...profile,operator:variant==='agx'?'agx':profile.operator});
    composite.uniforms.diagnostic.value=Math.max(0,['final','luminance','over','bloom'].indexOf(variant));
    composite.uniforms.strength.value=bloom?profile.strength:0;
    gather.uniforms.scatterScale.value=composite.uniforms.scatterScale.value=profile.scattering;
    gather.uniforms.threshold.value=profile.threshold;gather.uniforms.knee.value=profile.knee;
  }
  scene.userData.lightingEffects = {preset,configure, render, target: effects, samples, steps: volume ? mobile ? 9 : 15 : 0};
  return {
    render,
    dispose() {
      if(skyMap){if(scene.environment===skyMap)scene.environment=null;skyMap.dispose();}
      pyramid.forEach(level=>level.dispose());blur.dispose();
      beauty.dispose();
      effects.dispose();
      gather.dispose();
      composite.dispose();
      quad.geometry.dispose();
    },
  };
}
