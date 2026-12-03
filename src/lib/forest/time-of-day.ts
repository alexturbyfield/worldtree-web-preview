import * as THREE from 'three';

export const timeOfDayOptions = [
  {value: 'original', label: 'Scene lighting'},
  {value: 'sunset', label: 'Sunset'},
  {value: 'moonlight', label: 'Moonlight'},
] as const;
type TimeOfDay = typeof timeOfDayOptions[number]['value'];

export function readTimeOfDay(search: string): TimeOfDay {
  const value = new URLSearchParams(search).get('timeOfDay');
  return value === 'sunset' || value === 'moonlight' ? value : 'original';
}

const palettes = {
  sunset: {
    elevation: 9, azimuth: 13,
    zenith: '#574885', horizon: '#f9864b', haze: '#a17591',
    cloudShade: '#a26391', cloudLight: '#ffbb79', disk: '#fff0b1', glow: '#ff9955',
    key: '#ffb468', keyStrength: 5.5, fill: '#ffd28f', fillStrength: .56,
    skyFill: '#c1adb9', groundFill: '#8f7056', ambient: .83, exposure: 1.11,
    foliage: ['#424e36', '#89964e', '#ffd179'], unlit: '#dfb7ce',
  },
  moonlight: {
    elevation: 16, azimuth: 18,
    zenith: '#061337', horizon: '#224873', haze: '#234264',
    cloudShade: '#182e60', cloudLight: '#709df0', disk: '#e6f5ff', glow: '#70b9ff',
    key: '#a8d7ff', keyStrength: 1.62, fill: '#73b1ea', fillStrength: .38,
    skyFill: '#84bde8', groundFill: '#3c6d89', ambient: .83, exposure: .93,
    foliage: ['#214653', '#4a8b87', '#98d1dc'], unlit: '#6c94b9',
  },
};

// The cube has no position in the landscape. Only its world orientation is
// projected, so the sun and moon keep their bearings when the viewer orbits.
const skyVertex = `
varying vec3 skyDirection;
void main() {
  skyDirection = position;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position.z = gl_Position.w;
}`;

const skyFragment = `
varying vec3 skyDirection;
uniform sampler2D cloudMatte;
uniform float hasMatte, moonlight;
uniform vec3 horizon, zenith, haze, cloudShade, cloudLight, disk, glow;
uniform vec3 forward, right, body, bodyRight, bodyUp;

float hash(vec2 p) {
  return fract(sin(dot(p,vec2(127.1,311.7))) * 43758.5453);
}

void main() {
  vec3 ray = normalize(skyDirection);
  float altitude = asin(clamp(ray.y,-1.0,1.0));
  float angle = atan(dot(ray,right),dot(ray,forward));
  float height = smoothstep(-.035,mix(.49,.43,moonlight),altitude);
  vec3 color = mix(horizon,zenith,height);
  color = mix(color,haze,1.0-smoothstep(-.17,.025,altitude));

  float facing = dot(ray,body);
  vec2 bodyUv = vec2(dot(ray,bodyRight),dot(ray,bodyUp));
  float distanceToBody = length(bodyUv);
  float halo = exp(-distanceToBody * mix(5.5,18.0,moonlight)) * step(.0,facing);
  color += glow * halo * mix(.60,.28,moonlight);

  vec2 cloudUv = vec2(fract(.25-angle/3.141593),clamp(.29+altitude*.91,.02,.98));
  vec3 paint = texture2D(cloudMatte,cloudUv).rgb;
  // Separate the warm and neutral painted clouds from the blue daylight matte.
  float cloud = hasMatte * smoothstep(-.34,-.06,paint.r-paint.b);
  cloud *= smoothstep(-.035,.14,altitude) * (1.0-smoothstep(1.05,1.50,altitude));
  if (moonlight > .5) {
    vec2 cell = vec2(angle,altitude)*78.0;
    vec2 grid = floor(cell);
    float seed = hash(grid);
    vec2 offset = vec2(hash(grid+1.7),hash(grid+6.4))*.74+.13;
    float star = 1.0 - smoothstep(.025,.105,length(fract(cell)-offset));
    color += disk * star * smoothstep(.83,1.0,seed) * smoothstep(.14,.42,altitude)*.7;
  }
  float cloudValue = smoothstep(.44,.95,dot(paint,vec3(.31,.49,.20)));
  vec3 cloudColor = mix(cloudShade,cloudLight,cloudValue);
  cloudColor += disk*cloudValue*pow(max(0.,facing),18.)*mix(1.5,.24,moonlight);
  color = mix(color,cloudColor,cloud * .91);

  float radius = mix(.023,.031,moonlight);
  float bodyEdge = fwidth(distanceToBody);
  float bodyMask = (1.0 - smoothstep(radius-bodyEdge,radius+bodyEdge,distanceToBody))*step(.0,facing);
  vec2 q = bodyUv / radius;
  float mares = .26*exp(-dot((q-vec2(-.27,.29))*vec2(2.7,4.7),(q-vec2(-.27,.29))*vec2(2.7,4.7)));
  mares += .19*exp(-12.0*dot(q-vec2(.39,-.06),q-vec2(.39,-.06)));
  mares += .12*exp(-17.0*dot(q-vec2(-.12,-.54),q-vec2(-.12,-.54)));
  vec3 bodyColor = mix(disk,disk*(.87-mares)+vec3(.06,.12,.19),moonlight);
  color = mix(color,bodyColor*mix(6.,2.2,moonlight),bodyMask*(1.0-cloud*.30));
  gl_FragColor = vec4(color,1.0);
  #include <colorspace_fragment>
}`;

export function mountTimeOfDay(
  scene: THREE.Scene, renderer: THREE.WebGLRenderer, sun: THREE.DirectionalLight,
  fill: THREE.DirectionalLight, opening: THREE.Vector3, time: TimeOfDay,
) {
  if (time === 'original') return () => {};
  const palette = palettes[time];
  const forward = opening.clone().setY(0);
  if (forward.lengthSq() < .001) forward.set(0, 0, -1);
  forward.normalize();
  const right = new THREE.Vector3(-forward.z, 0, forward.x);
  const elevation = THREE.MathUtils.degToRad(palette.elevation);
  const azimuth = THREE.MathUtils.degToRad(palette.azimuth);
  const body = forward.clone().multiplyScalar(Math.cos(azimuth) * Math.cos(elevation))
    .addScaledVector(right, Math.sin(azimuth) * Math.cos(elevation));
  body.y = Math.sin(elevation);
  const bodyRight = new THREE.Vector3(-body.z, 0, body.x).normalize();
  const bodyUp = bodyRight.clone().cross(body);
  const moonlight = time === 'moonlight';

  sun.color.set(palette.key);
  sun.intensity = palette.keyStrength;
  const shadowRange = sun.shadow.camera.far;
  const distance = Math.min(shadowRange * .55, Math.max(52, sun.position.distanceTo(sun.target.position)));
  sun.position.copy(sun.target.position).addScaledVector(body, distance);
  sun.shadow.intensity = moonlight ? .65 : .83;
  fill.color.set(palette.fill);
  fill.intensity = palette.fillStrength;
  fill.position.copy(sun.target.position).addScaledVector(right,20).addScaledVector(forward,-34);
  fill.position.y += 24;
  renderer.toneMappingExposure = palette.exposure;
  renderer.shadowMap.needsUpdate = true;
  scene.background = new THREE.Color(palette.haze);
  scene.fog?.color.set(palette.haze);

  const graded = new Set<THREE.Material>();
  const nightTint = new THREE.Color(palette.unlit);
  // Existing terrain textures carry a strong daylight green. Balance their
  // pigment before lighting so the same world-space shadows remain legible.
  const soilTint = moonlight ? new THREE.Color(.72,1.04,1.38) : new THREE.Color(1.39,1.03,.66);
  scene.traverse(object => {
    if (object instanceof THREE.HemisphereLight) {
      object.color.set(palette.skyFill);
      object.groundColor.set(palette.groundFill);
      object.intensity = palette.ambient;
    }
    if (!(object instanceof THREE.Mesh)) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    if (object.geometry.type === 'SphereGeometry' && materials.some(material => material.side === THREE.BackSide)) {
      object.visible = false;
      return;
    }
    for (const material of materials) {
      if (graded.has(material)) continue;
      graded.add(material);
      if (object.receiveShadow && material instanceof THREE.MeshStandardMaterial && material.alphaTest===0 &&
          !material.transparent && (object.geometry.type==='PlaneGeometry'||object.name==='expansion-terrain')) {
        material.color.multiply(soilTint);
      }
      if (material instanceof THREE.MeshBasicMaterial) {
        const compile = material.onBeforeCompile;
        const cacheKey = material.customProgramCacheKey();
        material.onBeforeCompile = function (shader, activeRenderer) {
          compile.call(this, shader, activeRenderer);
          shader.uniforms.timeArtworkTint = {value: nightTint};
          shader.fragmentShader = 'uniform vec3 timeArtworkTint;\n' + shader.fragmentShader.replace(
            '#include <opaque_fragment>', 'outgoingLight *= timeArtworkTint;\n#include <opaque_fragment>',
          );
        };
        material.customProgramCacheKey = () => cacheKey + '|time-of-day-artwork';
        material.needsUpdate = true;
      }
      if (material instanceof THREE.ShaderMaterial && material.uniforms.shadowPigment) {
        for (const [index, key] of ['shadowPigment', 'midPigment', 'highPigment'].entries()) {
          material.uniforms[key]?.value?.lerp(new THREE.Color(palette.foliage[index]), moonlight ? .91 : .79);
        }
      }
    }
  });

  let alive = true;
  const fallback = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  fallback.needsUpdate = true;
  const uniforms = {
    cloudMatte: {value: fallback as THREE.Texture}, hasMatte: {value: 0}, moonlight: {value: Number(moonlight)},
    forward: {value: forward}, right: {value: right}, body: {value: body}, bodyRight: {value: bodyRight}, bodyUp: {value: bodyUp},
    horizon: {value: new THREE.Color(palette.horizon)}, zenith: {value: new THREE.Color(palette.zenith)},
    haze: {value: new THREE.Color(palette.haze)}, cloudShade: {value: new THREE.Color(palette.cloudShade)},
    cloudLight: {value: new THREE.Color(palette.cloudLight)}, disk: {value: new THREE.Color(palette.disk)}, glow: {value: new THREE.Color(palette.glow)},
  };
  const sky = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({
    uniforms, vertexShader: skyVertex, fragmentShader: skyFragment,
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
  }));
  sky.name = 'time-of-day-sky';
  sky.frustumCulled = false;
  sky.renderOrder = -10000;
  scene.add(sky);
  scene.userData.timeOfDay = {preset: time, elevation: palette.elevation, azimuth: palette.azimuth};
  const invalidate = () => {
    scene.userData.timeOfDaySkyReady = true;
    scene.userData.artRevision = (scene.userData.artRevision ?? 0) + 1;
  };
  const matte = new THREE.TextureLoader().load('/assets/puget-v1/sky-matte-v1.webp', texture => {
    if (!alive) return;
    uniforms.cloudMatte.value = texture;
    uniforms.hasMatte.value = 1;
    invalidate();
  }, undefined, () => { if (alive) invalidate(); });
  return () => {
    alive = false;
    scene.remove(sky);
    sky.geometry.dispose();
    sky.material.dispose();
    fallback.dispose();
    matte.dispose();
  };
}
