import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {hashSeed,randomSource} from './random';
import type {CameraView} from './render-types';
import type {Waterfront} from './waterfront-settings';

const banks = {
  lake: {
    distance: (s: number, f: number, phase: number) => (Math.hypot((s - 21) / 25, (f - 32) / 17) - 1) * 17 + .55 * Math.sin(s * .33 + f * .21 + phase),
    glsl: '(length((p-vec2(21.,32.))/vec2(25.,17.))-1.)*17.+.55*sin(p.x*.33+p.y*.21+shorePhase)',
    shelf: 3.4, pigment: '#b7a37b', shallow: '#4c9990', deep: '#185c80', agitation: .64,
  },
  river: {
    distance: (s: number, f: number, phase: number) => Math.abs(s - (23 - .47 * f + 4.6 * Math.sin(f * .099 + phase))) - (4.7 + 1.45 * Math.cos(f * .08)),
    glsl: 'abs(p.x-(23.-.47*p.y+4.6*sin(p.y*.099+shorePhase)))-(4.7+1.45*cos(p.y*.08))',
    shelf: 2.8, pigment: '#a99873', shallow: '#4c9b94', deep: '#115a80', agitation: .92,
  },
  ocean: {
    distance: (s: number, f: number, phase: number) => 26 + 77 / (1 + Math.exp((s + 21) / 5.8)) + Math.max(0, -s - 23) * 4.3 + 3.4 * Math.sin(s * .105 + phase) - f,
    glsl: '26.+77./(1.+exp((p.x+21.)/5.8))+max(0.,-p.x-23.)*4.3+3.4*sin(p.x*.105+shorePhase)-p.y',
    shelf: 6.5, pigment: '#e1ba79', shallow: '#38b6b2', deep: '#1b73aa', agitation: 1.5,
  },
};

function visible(mesh: T.Object3D): boolean {
  return mesh.visible && (!mesh.parent || visible(mesh.parent));
}

function terrainMesh(mesh: T.Mesh) {
  const material = mesh.material;
  return material instanceof T.MeshStandardMaterial && !material.transparent && !material.alphaTest &&
    (/(terrain|substrate|alluvial-fan)/.test(mesh.name) || (mesh.receiveShadow && mesh.geometry.type === 'PlaneGeometry'));
}

function dressShore(
  scene: T.Scene, mode: Exclude<Waterfront, 'original'>, seed: string,
  pointAt: (side: number, forward: number) => T.Vector3, distance: (x: number, z: number) => number,
  groundAt: (side: number, forward: number) => number, level: number,
) {
  const random = randomSource(seed + '|waterfront-edges-' + mode);
  const ocean = mode === 'ocean', transform = new T.Object3D(), pigment = new T.Color();
  const reedVertices: number[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = random() * Math.PI * 2, height = .42 + random() * .62;
    const x = Math.cos(angle), z = Math.sin(angle), reach = (.11 + random() * .33) * height;
    reedVertices.push(-z * .026,0,x * .026, z * .026,0,-x * .026,
      x * reach,height,z * reach);
  }
  const blade = new T.BufferGeometry();
  blade.setAttribute('position',new T.Float32BufferAttribute(reedVertices,3));
  blade.computeVertexNormals();
  const reeds = new T.InstancedMesh(blade,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:1}),ocean?18:37);
  const rocks = new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.95}),ocean?37:31);
  reeds.name = 'waterfront-shore-grasses';
  rocks.name = 'waterfront-shore-stones';
  rocks.castShadow = rocks.receiveShadow = true;
  reeds.receiveShadow = true;
  for (const [mesh, plants] of [[reeds, true], [rocks, false]] as const) {
    const placed: T.Vector3[] = [];
    for (let trial = 0; trial < 2600 && placed.length < mesh.count; trial++) {
      const side = (random() - .43) * 78, forward = 12 + random() * 51;
      const point = pointAt(side, forward), edge = distance(point.x, point.z);
      const low = plants ? (ocean ? 3.8 : .35) : -.62, high = plants ? (ocean ? 6.1 : 1.45) : (ocean ? 3.8 : 1.6);
      if (edge < low || edge > high || placed.some(prior => prior.distanceToSquared(point) < (plants ? 2.2 : 1.5))) continue;
      const i = placed.push(point) - 1;
      const size = plants ? .65 + random() * .74 : .13 + Math.pow(random(),2.2) * (ocean && side < -5 ? 2.35 : 1.15);
      const y = groundAt(side,forward);
      transform.position.set(point.x, Math.max(level - .27,y) + (plants ? -.05 : size * .08), point.z);
      transform.rotation.set(0,random() * Math.PI * 2,plants ? (random() - .5) * .24 : 0);
      transform.scale.set(size, size * (plants ? 1 : .56 + random() * .25), size * (.76 + random() * .24));
      transform.updateMatrix();
      mesh.setMatrixAt(i,transform.matrix);
      mesh.setColorAt(i,pigment.set(plants ? (ocean ? '#6d7f50' : '#547b40') : '#818777').multiplyScalar(.75 + random() * .41));
    }
    mesh.count = placed.length;
    mesh.computeBoundingSphere();
    scene.add(mesh);
  }
}

export function shapeWaterfront(scene: T.Scene, view: CameraView, eyeY: number, mode: Exclude<Waterfront, 'original'>, seed: string) {
  const bank = banks[mode];
  const phase = ((hashSeed(seed + '|shoreline') % 1024) / 1024 - .5) * .8;
  const forward = new T.Vector3(...view.target).sub(new T.Vector3(...view.position)).setY(0).normalize();
  if (!forward.lengthSq()) forward.set(0, 0, -1);
  const [x, , z] = view.position;
  const basis = new T.Vector4(-forward.z, forward.x, forward.x, forward.z);
  const origin = new T.Vector2(x, z);
  const shoreScale = {value: 1};
  const distance = (px: number, pz: number) => {
    const dx = px - x, dz = pz - z;
    const scale = shoreScale.value;
    return bank.distance((dx * basis.x + dz * basis.y) / scale, (dx * basis.z + dz * basis.w) / scale, phase) * scale;
  };
  const uniforms = {shoreOrigin: {value: origin}, shoreBasis: {value: basis}, shorePhase: {value: phase}, shoreScale};
  const shoreShader = /* glsl */`
    uniform vec2 shoreOrigin;
    uniform vec4 shoreBasis;
    uniform float shorePhase, shoreScale;
    float shoreDistance(vec2 world) {
      vec2 q = world - shoreOrigin;
      vec2 p = vec2(dot(q, shoreBasis.xy), dot(q, shoreBasis.zw)) / shoreScale;
      return (${bank.glsl}) * shoreScale;
    }`;
  const terrains: T.Mesh[] = [], dressings: T.InstancedMesh[] = [], ridges: T.Mesh[] = [];
  scene.updateMatrixWorld(true);
  scene.traverse(object => {
    if (!(object instanceof T.Mesh) || !visible(object)) return;
    if (object instanceof Reflector || /alpine-stream/.test(object.name)) object.visible = false;
    else if (object instanceof T.InstancedMesh) dressings.push(object);
    else if (terrainMesh(object)) terrains.push(object);
    else if (mode === 'ocean' && object.name === 'encounter-landscape-ridge') ridges.push(object);
  });
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0));
  const pointAt = (s: number, f: number) => new T.Vector3(x + s * basis.x + f * basis.z, 0, z + s * basis.y + f * basis.w);
  const groundAt = (s: number, f: number) => {
    ray.ray.origin.copy(pointAt(s,f)).setY(view.position[1] + 1000);
    return ray.intersectObjects(terrains, false)[0]?.point.y ?? view.position[1] - 2;
  };
  const approachHeight = groundAt(0, 0);
  // Low eye-level views lose a distant bank behind small rises in the floor.
  shoreScale.value = T.MathUtils.clamp(.46 + (eyeY - approachHeight) * .095, .59, 1);
  const level = Math.min(approachHeight, groundAt(mode === 'lake' ? 5 : 0, (mode === 'lake' ? 16 : 20) * shoreScale.value)) - .26;
  const height = (original: number, d: number) => {
    if (d >= bank.shelf) return original;
    if (d < 0) return level + Math.max(-6, d * .32) - .035;
    return T.MathUtils.lerp(level - .035 + d * .27, Math.max(level + .14, original), T.MathUtils.smoothstep(d, 0, bank.shelf));
  };
  const point = new T.Vector3(), inverse = new T.Matrix4(), prepared = new Set<T.Material>();
  for (const mesh of [...terrains, ...ridges]) {
    const headland = mesh.name === 'encounter-landscape-ridge';
    inverse.copy(mesh.matrixWorld).invert();
    const vertices = mesh.geometry.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld);
      const d = distance(point.x, point.z);
      if (d >= (headland ? 63 : bank.shelf)) continue;
      point.y = headland && d >= 0
        ? T.MathUtils.lerp(level - .03,point.y,T.MathUtils.smoothstep(d,0,63))
        : height(point.y, d);
      point.applyMatrix4(inverse);
      vertices.setXYZ(i, point.x, point.y, point.z);
    }
    vertices.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
    mesh.geometry.computeBoundingSphere();
    const material = mesh.material;
    if (!(material instanceof T.MeshStandardMaterial) || prepared.has(material)) continue;
    prepared.add(material);
    const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
    const sand = new T.Color(bank.pigment);
    material.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer);
      Object.assign(shader.uniforms, uniforms, {shoreSand: {value: sand}});
      shader.vertexShader = 'varying vec3 shoreWorld;\n' + shader.vertexShader.replace(
        '#include <logdepthbuf_vertex>',
        'shoreWorld=cameraPosition+(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#include <logdepthbuf_vertex>',
      );
      shader.fragmentShader = `${shoreShader}\nvarying vec3 shoreWorld;uniform vec3 shoreSand;\n` + shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>', `{
        float beach = shoreDistance(shoreWorld.xz);
        float textureValue = clamp(dot(diffuseColor.rgb,vec3(.3,.6,.1))*2.1,.52,1.3);
        float strip = 1.-smoothstep(${mode === 'ocean' ? '3.15,5.7' : '.52,1.65'},beach+.17*sin(shoreWorld.x*2.3+shoreWorld.z*1.6));
        vec3 sediment = shoreSand*textureValue*mix(.64,1.,smoothstep(-.25,1.0,beach));
        diffuseColor.rgb = mix(diffuseColor.rgb,sediment,strip);
        }
        #include <roughnessmap_fragment>`,
      );
    };
    material.customProgramCacheKey = () => key + '|shore-' + mode;
    material.needsUpdate = true;
  }
  const transform = new T.Matrix4(), local = new T.Vector3();
  for (const mesh of dressings) {
    inverse.copy(mesh.matrixWorld).invert();
    let kept = 0;
    const color = new T.Color();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, transform);
      point.setFromMatrixPosition(transform).applyMatrix4(mesh.matrixWorld);
      const d = distance(point.x, point.z);
      if (d < (mode === 'ocean' ? 4.3 : .95)) continue;
      if (d < bank.shelf) {
        point.y = height(point.y, d);
        transform.setPosition(local.copy(point).applyMatrix4(inverse));
      }
      if (kept !== i && mesh.instanceColor) { mesh.getColorAt(i, color); mesh.setColorAt(kept, color); }
      mesh.setMatrixAt(kept++, transform);
    }
    mesh.count = kept;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }
  dressShore(scene,mode,seed,pointAt,distance,groundAt,level);
  return {distance, height, level, mode, origin, forward, bank, uniforms, shoreShader};
}

export function mountWaterfront(scene: T.Scene, shore: ReturnType<typeof shapeWaterfront>, mobile: boolean, animate: boolean) {
  const {mode, origin, forward, level, bank, uniforms, shoreShader} = shore;
  const ocean = mode === 'ocean';
  const span = ocean ? 1460 : mode === 'river' ? 190 : 110;
  const water = new Reflector(new T.PlaneGeometry(span, span), {
    textureWidth: mobile ? 384 : 640, textureHeight: mobile ? 192 : 320, multisample: 0, clipBias: .002,
  });
  water.name = 'waterfront-' + mode;
  water.rotation.x = -Math.PI / 2;
  water.position.set(origin.x + forward.x * span * .35, level, origin.y + forward.z * span * .35);
  const material = water.material as T.ShaderMaterial;
  const clock = {value: 0};
  const night = scene.userData.timeOfDay?.preset === 'moonlight';
  const haze = ocean && !scene.userData.weather && !scene.userData.timeOfDay
    ? new T.Color('#4c98c0') : scene.fog?.color ?? new T.Color('#a2c5dc');
  const rain = scene.userData.weather?.preset === 'rain';
  const shade = night ? .30 : 1;
  Object.assign(material.uniforms, uniforms, {
    shoreClock: clock, shoreShallows: {value: new T.Color(bank.shallow).multiplyScalar(shade)},
    shoreDeep: {value: new T.Color(bank.deep).multiplyScalar(shade)}, shoreAir: {value: haze},
    shoreTexture: {value: bank.agitation * (rain ? 1.48 : 1)}, shoreLight: {value: shade},
  });
  material.vertexShader = 'varying vec3 waterWorld;\n' + material.vertexShader.replace(
    'vUv = textureMatrix', 'waterWorld=(modelMatrix*vec4(position,1.)).xyz;\n vUv = textureMatrix',
  );
  material.fragmentShader = `${shoreShader}
    uniform sampler2D tDiffuse;
    uniform vec3 shoreShallows, shoreDeep, shoreAir;
    uniform float shoreClock, shoreTexture, shoreLight;
    varying vec4 vUv;
    varying vec3 waterWorld;
    void main() {
      float d = -shoreDistance(waterWorld.xz);
      if(d < -.10) discard;
      vec2 p = waterWorld.xz;
      vec3 eye = normalize(cameraPosition-waterWorld);
      float drift = shoreClock * ${mode === 'river' ? '1.4' : '.85'};
      float wave = sin(p.x*.90+p.y*2.5+sin(p.x*.37)*1.6+drift);
      float crossing = cos(p.x*1.91-p.y*1.73-drift*.68);
      vec2 ripples = vec2(crossing,.73*wave+.27*crossing);
      vec3 normal = normalize(vec3(ripples.x*.021*shoreTexture,1.,ripples.y*.035*shoreTexture));
      vec4 reflectUv = vUv;
      reflectUv.xy += ripples * vec2(.0014,.0023) * shoreTexture * reflectUv.w * smoothstep(.04,.9,d);
      vec3 reflected = texture2DProj(tDiffuse,reflectUv).rgb${ocean ? '*vec3(.43,.67,.86)' : ''};
      vec3 water = mix(shoreShallows,shoreDeep,smoothstep(.02,${ocean ? '24.' : '5.5'},d));
      float mirrored = ${ocean ? '.22+.36' : '.28+.65'}*pow(1.-max(0.,dot(normal,eye)),3.2);
      water = mix(water,reflected,mirrored);
      water += max(0.,wave*.65+crossing*.35-.82)*shoreLight*.11;
      ${ocean ? `float breaker = sin((d + .52*sin(p.x*.65+p.y*.21))*1.44-drift*2.0);
      float broken = .23+.77*smoothstep(-.4,.6,sin(p.x*1.15+p.y*.30)+.45*crossing);
      float foam = smoothstep(.68,.99,breaker) * (1.-smoothstep(1.,9.5,d)) * broken;
      foam = max(foam,(1.-smoothstep(.02,.30,d))*.48);
      water = mix(water,vec3(.64,.84,.84)*shoreLight,foam*.79);` : ''}
      float separation = length(cameraPosition-waterWorld);
      water = mix(water,shoreAir,smoothstep(${ocean ? '160.,730.' : '42.,170.'},separation)*${ocean ? '.53' : '.37'});
      gl_FragColor = vec4(water,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;
  const renderReflection = water.onBeforeRender;
  const pose = new T.Matrix4(), projection = new T.Matrix4();
  let revision = -1, reflections = 0;
  water.onBeforeRender = function (renderer, world, camera, geometry, surface, group) {
    if (revision === (world.userData.artRevision ?? 0) && pose.equals(camera.matrixWorld) && projection.equals(camera.projectionMatrix)) return;
    renderReflection.call(this, renderer, world, camera, geometry, surface, group);
    pose.copy(camera.matrixWorld);
    projection.copy(camera.projectionMatrix);
    revision = world.userData.artRevision ?? 0;
    scene.userData.waterfront.reflections = ++reflections;
  };
  scene.userData.waterfront = {mode, level, reflections, setTime: (seconds: number) => { clock.value = seconds; }};
  scene.add(water);
  return {
    animated: animate,
    update: (seconds: number) => { if (animate) clock.value = seconds; },
    dispose: () => { scene.remove(water); water.geometry.dispose(); water.dispose(); },
  };
}
