import * as THREE from 'three';
import {randomSource} from './random';
import type {SceneWeather} from './weather-settings';

const palettes = {
  rain: {
    air: '#899da9', cloudShade: '#4a5665', cloudLight: '#b6c3ce',
    key: '#dae5e9', ground: '#7d8b7d', keyStrength: 1.48, ambient: 1.38, haze: .49,
  },
  snow: {
    air: '#adbed1', cloudShade: '#849bb7', cloudLight: '#e1e9f3',
    key: '#ebf3ff', ground: '#92a9c6', keyStrength: 1.77, ambient: 1.58, haze: .43,
  },
  fog: {
    air: '#a1adae', cloudShade: '#8c9b9f', cloudLight: '#bfcac9',
    key: '#e4edef', ground: '#858f87', keyStrength: 1.23, ambient: 1.46, haze: 1.47,
  },
};

const noise = /* glsl */`
float weatherHash(vec2 p) {
  vec3 v = fract(vec3(p.xyx) * .1031);
  v += dot(v, v.yzx + 33.33);
  return fract((v.x + v.y) * v.z);
}
float weatherNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(weatherHash(i), weatherHash(i + vec2(1., 0.)), f.x),
             mix(weatherHash(i + vec2(0., 1.)), weatherHash(i + 1.0), f.x), f.y);
}`;

const hazeShader = /* glsl */`
uniform vec3 weatherAir;
uniform float weatherHaze, weatherClock;
float weatherMist(vec3 world) {
  float distanceToEye = length(world - cameraPosition);
  float bank = exp(-max(0., world.y - cameraPosition.y + 2.1) * .42);
  float depth = (distanceToEye - 11.) * weatherHaze * mix(.007, .027, bank);
  return 1. - exp(-max(0., depth));
}`;

function surfaceShader(snow: boolean, rain: boolean, ground: boolean, foliage: boolean, night: number) {
  const nightScale = night.toFixed(2);
  if (snow && ground) return /* glsl */`
    vec2 soil = wp.xz;
    float drift = .63 * weatherNoise(soil * .66) + .29 * weatherNoise(soil * 2.4) + .08 * weatherNoise(soil * 13.);
    float coverage = smoothstep(.28, .51, drift + max(weatherUp, 0.) * .045);
    float light = clamp(dot(color, vec3(.24, .68, .08)) * 1.22, .0, .38);
    vec3 powder = vec3(.38, .47, .59) + vec3(light) + (drift - .48) * .18;
    color = mix(color * vec3(.79, .87, .92), powder * ${nightScale}, coverage * .96);
  `;
  if (snow) return /* glsl */`
    vec2 grain = wp.xz + vec2(wp.y * .31, wp.y * .61);
    float clumps = .75 * weatherNoise(grain * 1.44) + .25 * weatherNoise(grain * 6.8);
    float cap = ${foliage
      ? 'smoothstep(.55, .81, weatherUp * .36 + clumps * .47 + weatherLamina * .32)'
      : 'smoothstep(.42, .77, weatherUp * .66 + clumps * .51)'};
    float lit = clamp(dot(color, vec3(.24, .68, .08)) * 1.12, 0., .3);
    vec3 frost = (vec3(.34, .42, .52) + vec3(lit + clumps * .16)) * ${nightScale};
    color = mix(color * vec3(.84, .94, 1.06), frost, cap * ${foliage ? '.94' : '.79'});
  `;
  if (rain && ground) return /* glsl */`
    vec2 soil = wp.xz;
    float seep = .62 * weatherNoise(soil * .49) + .29 * weatherNoise(soil * 1.36) + .09 * weatherNoise(soil * 6.7);
    float pool = smoothstep(.60, .75, seep) * smoothstep(.82, .99, weatherUp);
    vec3 eye = normalize(cameraPosition - wp);
    float skyReflect = pow(1. - clamp(eye.y, 0., 1.), 2.7);
    vec2 ringGrid = soil * 4.7;
    float ringSeed = weatherHash(floor(ringGrid));
    float phase = fract(weatherClock * 1.45 + ringSeed);
    float radius = length(fract(ringGrid) - .5);
    float ripple = (1. - smoothstep(.021, .060, abs(radius - phase * .46)))
                   * (1. - phase) * smoothstep(.48, .85, ringSeed);
    color *= vec3(.70, .81, .79);
    color = mix(color * .78, weatherAir * (.26 + skyReflect * .64 + ripple * .60), pool * .88);
  `;
  return rain ? 'color *= vec3(.76, .86, .90);' : 'color = mix(color, vec3(dot(color, vec3(.24, .68, .08))), .17);';
}

function mountSky(scene: THREE.Scene, opening: THREE.Vector3, air: THREE.Color, shade: THREE.Color, light: THREE.Color) {
  const forward = opening.clone().setY(0).normalize();
  if (!forward.lengthSq()) forward.set(0, 0, -1);
  const fallback = new THREE.DataTexture(new Uint8Array([102, 102, 102, 255]), 1, 1);
  fallback.needsUpdate = true;
  const uniforms = {
    paint: {value: fallback as THREE.Texture}, air: {value: air}, shade: {value: shade}, light: {value: light},
    forward: {value: forward}, right: {value: new THREE.Vector3(-forward.z, 0, forward.x)},
  };
  const sky = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: /* glsl */`
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 direction;
      uniform sampler2D paint;
      uniform vec3 air, shade, light, forward, right;
      void main() {
        vec3 ray = normalize(direction);
        float altitude = asin(clamp(ray.y, -1., 1.));
        float angle = atan(dot(ray, right), dot(ray, forward));
        vec2 uv = vec2(fract(.27 - angle / 3.141593), clamp(.33 + altitude * .67, .02, .98));
        vec3 cloud = texture2D(paint, uv).rgb;
        float ink = dot(cloud, vec3(.25, .63, .12));
        float structure = smoothstep(.29, .84, ink) * .92;
        vec3 skyColor = mix(shade, light, structure);
        gl_FragColor = vec4(mix(air, skyColor, smoothstep(-.045, .11, altitude)), 1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.name = 'weather-overcast-sky';
  sky.renderOrder = -10000;
  sky.frustumCulled = false;
  scene.add(sky);
  let alive = true;
  const invalidate = () => {
    scene.userData.weatherSkyReady = true;
    scene.userData.artRevision = (scene.userData.artRevision ?? 0) + 1;
  };
  const matte = new THREE.TextureLoader().load('/assets/puget-v1/sky-matte-v1.webp', texture => {
    if (!alive) return;
    uniforms.paint.value = texture;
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

function mountPrecipitation(scene: THREE.Scene, seed: string, snow: boolean, mobile: boolean, clock: {value: number}, night: number) {
  const count = snow ? (mobile ? 790 : 1370) : (mobile ? 1080 : 1840);
  const vertices = snow ? 1 : 2;
  const positions = new Float32Array(count * vertices * 3);
  const variation = new Float32Array(count * vertices * 2);
  const random = randomSource(seed + '|precipitation');
  for (let i = 0; i < count; i++) {
    const x = random() * 36, y = random() * 19, z = random() * 36;
    const size = random();
    for (let j = 0; j < vertices; j++) {
      positions.set([x, y, z], (i * vertices + j) * 3);
      variation.set([size, j], (i * vertices + j) * 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('weatherParticle', new THREE.BufferAttribute(variation, 2));
  const material = new THREE.ShaderMaterial({
    uniforms: {weatherClock: clock, snow: {value: Number(snow)}, viewport: {value: 360},
      pigment: {value: new THREE.Color(snow ? '#f8fbff' : '#ccdbe9').multiplyScalar(night)}},
    transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: /* glsl */`
      uniform float weatherClock, snow, viewport;
      attribute vec2 weatherParticle;
      varying float opacity;
      void main() {
        float size = weatherParticle.x;
        float speed = mix(9.4 + size * 5.5, 1.05 + size * 1.4, snow);
        vec3 span = vec3(36., 19., 36.);
        vec3 anchor = cameraPosition - vec3(18., 5., 18.);
        float drift = snow * sin(weatherClock * 1.8 + size * 51.) * .68;
        vec3 p = mod(position + vec3(-.18 * speed * weatherClock + drift, -speed * weatherClock, .20 * weatherClock) - anchor, span) + anchor;
        if (snow < .5) p += weatherParticle.y * vec3(.14, .76, -.018) * (.36 + .72 * size);
        vec4 eye = viewMatrix * vec4(p, 1.);
        float depth = -eye.z;
        opacity = smoothstep(1.1, 4.0, depth) * (1. - smoothstep(17., 34., depth));
        opacity *= mix(.25 + .34 * size, .46 + .47 * size, snow);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = clamp(viewport * (.081 + size * .113) / max(1., depth), .8, viewport / 72.);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 pigment;
      varying float opacity;
      void main() {
        float edge = 1.;
        #ifdef WEATHER_FLAKES
          vec2 crystal = gl_PointCoord - .5;
          crystal.x += crystal.y * .27;
          edge = 1. - smoothstep(.16, .52, length(crystal * vec2(1.17, .86)));
        #endif
        gl_FragColor = vec4(pigment, opacity * edge);
        #include <colorspace_fragment>
      }`,
    defines: snow ? {WEATHER_FLAKES: 1} : {},
  });
  const particles = snow ? new THREE.Points(geometry, material) : new THREE.LineSegments(geometry, material);
  particles.name = snow ? 'weather-snowflakes' : 'weather-rain-streaks';
  particles.frustumCulled = false;
  particles.renderOrder = 500;
  particles.onBeforeRender = renderer => { material.uniforms.viewport.value = renderer.domElement.height; };
  scene.add(particles);
  return {count, dispose: () => { scene.remove(particles); geometry.dispose(); material.dispose(); }};
}

function isSubstrate(mesh: THREE.Mesh, material: THREE.Material) {
  return material instanceof THREE.MeshStandardMaterial && mesh.receiveShadow && !material.transparent && !material.alphaTest &&
    (mesh.geometry.type === 'PlaneGeometry' || /terrain|substrate/.test(mesh.name));
}

export function mountSceneWeather(
  scene: THREE.Scene, renderer: THREE.WebGLRenderer, sun: THREE.DirectionalLight, fill: THREE.DirectionalLight,
  opening: THREE.Vector3, preset: SceneWeather, seed: string, mobile: boolean,
) {
  if (preset === 'original') return {animated: false, update: () => {}, dispose: () => {}};
  const palette = palettes[preset], snow = preset === 'snow', rain = preset === 'rain';
  const night = scene.userData.timeOfDay?.preset === 'moonlight' ? .25 : 1;
  const air = new THREE.Color(palette.air).multiplyScalar(night);
  const clock = {value: 0};
  const uniforms = {weatherAir: {value: air}, weatherHaze: {value: palette.haze}, weatherClock: clock};
  const caps = new Map<THREE.Material, {ground: boolean; foliage: boolean}>();
  scene.background = air;
  scene.fog = new THREE.Fog(air, 14, rain ? 165 : snow ? 185 : 85);
  renderer.toneMappingExposure = 1;
  sun.color.set(palette.key);
  sun.intensity = palette.keyStrength * night;
  sun.shadow.intensity = snow ? .54 : .40;
  fill.color.set('#c7d9ec');
  fill.intensity = .32 * night;
  scene.traverse(object => {
    if (object instanceof THREE.HemisphereLight) {
      object.color.set(palette.key);
      object.groundColor.set(palette.ground);
      object.intensity = palette.ambient * night;
    }
    if (!(object instanceof THREE.Mesh)) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    if (object.name === 'time-of-day-sky' || /soft-shaft/.test(object.name) ||
        (object.geometry.type === 'SphereGeometry' && materials.some(m => m.side === THREE.BackSide))) {
      object.visible = false;
      return;
    }
    for (const material of materials) {
      const previous = caps.get(material);
      caps.set(material, {ground: !!previous?.ground || isSubstrate(object, material),
        foliage: !!previous?.foliage || material.alphaTest > 0 || !!object.userData.foliageBillboards});
    }
  });
  for (const [material, {ground, foliage}] of caps) {
    if (material instanceof THREE.ShaderMaterial) {
      // Atelier crown art uses its own lighting and does not receive Three's fog.
      if (!material.uniforms.shadowPigment || !material.fragmentShader.includes('vec4(shaded,1.)')) continue;
      Object.assign(material.uniforms, uniforms);
      const varying = 'varying float weatherCapUp, weatherLamina;\n';
      material.vertexShader = varying + material.vertexShader.replace('vec3 key=', 'weatherCapUp=N.y;\n  weatherLamina=uv.y;\n  vec3 key=');
      material.fragmentShader = `${noise}\n${hazeShader}\n${varying}` + material.fragmentShader.replace(
        'gl_FragColor=vec4(shaded,1.);', `vec3 wp = canopyWorld; float weatherUp = weatherCapUp;
        vec3 color = shaded * ${night.toFixed(2)};
        ${surfaceShader(snow, rain, false, true, night)}
        gl_FragColor = vec4(mix(color, weatherAir, weatherMist(wp)), 1.);`,
      );
      material.needsUpdate = true;
      continue;
    }
    if (!(material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshLambertMaterial || material instanceof THREE.MeshBasicMaterial)) continue;
    const before = material.onBeforeCompile, key = material.customProgramCacheKey();
    const basic = material instanceof THREE.MeshBasicMaterial;
    const vary = 'varying vec3 weatherWorld; varying float weatherCapUp, weatherLamina;\n';
    material.fog = false;
    material.onBeforeCompile = function (shader, activeRenderer) {
      before.call(this, shader, activeRenderer);
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = vary + shader.vertexShader.replace('#include <logdepthbuf_vertex>', `
        weatherWorld = cameraPosition + (vec4(mvPosition.xyz, 0.) * viewMatrix).xyz;
        weatherCapUp = normalize((vec4(${basic ? 'normalMatrix * normal' : 'transformedNormal'}, 0.) * viewMatrix).xyz).y;
        weatherLamina = uv.y;
        #include <logdepthbuf_vertex>`);
      shader.fragmentShader = `${vary}\n${noise}\n${hazeShader}\n` + shader.fragmentShader.replace(
        '#include <opaque_fragment>', `{
        vec3 wp = weatherWorld; float weatherUp = weatherCapUp;
        vec3 color = outgoingLight;
        ${basic ? `color *= ${night.toFixed(2)};` : ''}
        ${surfaceShader(snow && (!basic || foliage), rain, ground, foliage, night)}
        outgoingLight = mix(color, weatherAir, weatherMist(wp));
        }
        #include <opaque_fragment>`,
      );
    };
    material.customProgramCacheKey = () => `${key}|weather-${preset}-${ground}-${foliage}-${night}`;
    material.needsUpdate = true;
  }
  const disposeSky = mountSky(scene, opening, air, new THREE.Color(palette.cloudShade).multiplyScalar(night),
    new THREE.Color(palette.cloudLight).multiplyScalar(night));
  const precipitation = snow || rain ? mountPrecipitation(scene, seed, snow, mobile, clock, night) : undefined;
  const animated = !!precipitation && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const setTime = (seconds: number) => { clock.value = seconds; };
  scene.userData.weather = {preset, particles: precipitation?.count ?? 0,
    groundMaterials: [...caps.values()].filter(material => material.ground).length, setTime};
  renderer.shadowMap.needsUpdate = true;
  return {
    animated,
    update: animated ? setTime : () => {},
    dispose: () => { precipitation?.dispose(); disposeSky(); },
  };
}
