import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {hashSeed,randomSource} from './random';
import type {CameraView} from './render-types';
import type {Waterfront} from './waterfront-settings';

const lakeFarShore = (s: number, phase: number) => 244 + 24 * Math.sin(s * .017 + phase) + 14 * Math.cos(s * .028 - phase);
const riverCenter = (side: number, phase: number) =>
  54 - .30 * side + 4.5 * Math.sin(.055 * side + phase) + 21 / (1 + Math.exp((side + 30) / 7));
const riverHalfWidth = (side: number) =>
  T.MathUtils.lerp(6.8,21.5,T.MathUtils.smoothstep(side,-36,26)) + .85 * Math.cos(side * .067);

const banks = {
  lake: {
    distance: (s: number, f: number, phase: number) => Math.max(
      39 + 59 / (1 + Math.exp((s + 24) / 6.5)) + Math.max(0, -s - 26) * 3.4 + 2.4 * Math.sin(s * .11 + phase) - f,
      f - lakeFarShore(s, phase),
    ),
    glsl: 'max(39.+59./(1.+exp((p.x+24.)/6.5))+max(0.,-p.x-26.)*3.4+2.4*sin(p.x*.11+shorePhase)-p.y,p.y-(244.+24.*sin(p.x*.017+shorePhase)+14.*cos(p.x*.028-shorePhase)))',
    shelf: 4.2, pigment: '#b7a37b', shallow: '#4f9f9b', deep: '#175f8c', agitation: .81,
  },
  river: {
    distance: (s: number, f: number, phase: number) => Math.abs(f - riverCenter(s,phase)) - riverHalfWidth(s),
    glsl: 'abs(p.y-riverCenter(p.x))-riverHalfWidth(p.x)',
    shelf: 3.2, pigment: '#a99873', shallow: '#479997', deep: '#155b75', agitation: .98,
  },
  ocean: {
    distance: (s: number, f: number, phase: number) => 34 + 77 / (1 + Math.exp((s + 24) / 5.8)) + Math.max(0, -s - 26) * 4.3 + 3.4 * Math.sin(s * .105 + phase) - f,
    glsl: '34.+77./(1.+exp((p.x+24.)/5.8))+max(0.,-p.x-26.)*4.3+3.4*sin(p.x*.105+shorePhase)-p.y',
    shelf: 6.5, pigment: '#e1ba79', shallow: '#38b6b2', deep: '#1b73aa', agitation: 1.5,
  },
};

const staging = {center: 9, halfWidth: 8.2, halfDepth: 12.6, clearance: 12};

function visible(mesh: T.Object3D): boolean {
  return mesh.visible && (!mesh.parent || visible(mesh.parent));
}

function terrainMesh(mesh: T.Mesh) {
  const material = mesh.material;
  return material instanceof T.MeshStandardMaterial && !material.transparent && !material.alphaTest &&
    (/(terrain|substrate|alluvial-fan)/.test(mesh.name) || (mesh.receiveShadow && mesh.geometry.type === 'PlaneGeometry'));
}

function addOppositeLakeShore(
  scene: T.Scene, pointAt: (side: number, forward: number) => T.Vector3, level: number, scale: number, phase: number,
) {
  const strips = [-5, 0, 6, 12, 13, 17, 29, 42, 46, 48, 125];
  const columns = 192;
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const bank = new T.Color('#688b8f'), woodland = new T.Color('#527678'), canopy = new T.Color('#648a88');
  const pigment = new T.Color();
  for (let column = 0; column <= columns; column++) {
    const s = (column / columns - .5) * 950;
    const shore = lakeFarShore(s / scale, phase) * scale;
    for (let row = 0; row < strips.length; row++) {
      const depth = strips[row], point = pointAt(s, shore + depth);
      // A continuous low canopy mass sits over the flat bank. Small silhouette
      // variation suggests distance without implying individual specimens.
      const cover = T.MathUtils.smoothstep(depth, 12, 17) * (1 - T.MathUtils.smoothstep(depth, 42, 48));
      const crown = 4.4 + .65 * Math.sin(s * .27 + phase) + .51 * Math.cos(s * .56 - row * .6);
      const y = level + Math.min(depth * .15, .9) + cover * crown;
      positions.push(point.x, y, point.z);
      pigment.copy(bank).lerp(woodland,T.MathUtils.smoothstep(depth, 0, 9))
        .lerp(canopy,cover * .54)
        .multiplyScalar(1 + cover * (.035 * Math.sin(s * .41 + row) + .02 * Math.cos(s * .73 - row)));
      colors.push(pigment.r,pigment.g,pigment.b);
      if (column && row) {
        const b = column * strips.length + row, a = b - strips.length;
        indices.push(a - 1,b - 1,a,b - 1,b,a);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  const land = new T.Mesh(geometry, new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide, fog:false}));
  land.name = 'waterfront-opposite-lake-shore';
  scene.add(land);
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
  function stageUnits(s: number, f: number) {
    return Math.hypot(s / staging.halfWidth, (f - staging.center) / staging.halfDepth);
  }
  const distance = (px: number, pz: number) => {
    const dx = px - x, dz = pz - z;
    const scale = shoreScale.value;
    const side = dx * basis.x + dz * basis.y, ahead = dx * basis.z + dz * basis.w;
    return Math.max(bank.distance(side / scale, ahead / scale, phase) * scale, (1 - stageUnits(side, ahead)) * staging.clearance);
  };
  const stageFootprint = (px: number, pz: number) => {
    const dx = px - x, dz = pz - z;
    return stageUnits(dx * basis.x + dz * basis.y, dx * basis.z + dz * basis.w) < .88;
  };
  const treeInWaterView = (px: number, pz: number, shoreDistance: number) => {
    const dx = px - x, dz = pz - z;
    const ahead = dx * basis.z + dz * basis.w, side = dx * basis.x + dz * basis.y;
    return ahead > 23 && ahead < 53 && side > -4 && side < 16 && shoreDistance < 5.2;
  };
  const uniforms = {shoreOrigin: {value: origin}, shoreBasis: {value: basis}, shorePhase: {value: phase}, shoreScale};
  const shoreShader = /* glsl */`
    uniform vec2 shoreOrigin;
    uniform vec4 shoreBasis;
    uniform float shorePhase, shoreScale;
    ${mode === 'river' ? `
    float riverCenter(float side) {
      return 54.-.30*side+4.5*sin(.055*side+shorePhase)+21./(1.+exp((side+30.)/7.));
    }
    float riverHalfWidth(float side) {
      return mix(6.8,21.5,smoothstep(-36.,26.,side))+.85*cos(side*.067);
    }
    ` : ''}
    vec2 shoreSite(vec2 world) {
      vec2 q = world - shoreOrigin;
      return vec2(dot(q, shoreBasis.xy),dot(q, shoreBasis.zw));
    }
    float shoreDistance(vec2 world) {
      vec2 site = shoreSite(world);
      vec2 p = site / shoreScale;
      float pad = length((site - vec2(0., ${staging.center.toFixed(2)})) / vec2(${staging.halfWidth}, ${staging.halfDepth}));
      return max((${bank.glsl}) * shoreScale, (1. - pad) * ${staging.clearance.toFixed(2)});
    }`;
  const terrains: T.Mesh[] = [], dressings: T.InstancedMesh[] = [], ridges: T.Mesh[] = [];
  if (mode === 'lake' || mode === 'river') {
    // These woodland meshes bake several trees into one batch. They cannot
    // follow the new shore through the renderer's individual tree filter.
    for (const name of ['temperate-source-linked-saplings','temperate-integrated-root-contact']) {
      const batch = scene.getObjectByName(name);
      if (batch) batch.visible = false;
    }
  }
  scene.updateMatrixWorld(true);
  scene.traverse(object => {
    if (!(object instanceof T.Mesh) || !visible(object)) return;
    if (object instanceof Reflector || /alpine-stream/.test(object.name)) object.visible = false;
    else if (object instanceof T.InstancedMesh) dressings.push(object);
    else if (terrainMesh(object)) terrains.push(object);
    else if (object.name === 'encounter-landscape-ridge') {
      if (mode === 'lake') object.visible = false;
      else if (mode === 'ocean') ridges.push(object);
    }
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
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const bounds = mesh.geometry.boundingBox;
    const heightInModel = bounds ? bounds.max.y - bounds.min.y : 0;
    let kept = 0;
    const color = new T.Color();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, transform);
      point.setFromMatrixPosition(transform).applyMatrix4(mesh.matrixWorld);
      const d = distance(point.x, point.z);
      if (d < (mode === 'ocean' ? 4.3 : .95)) continue;
      if (stageFootprint(point.x, point.z) && heightInModel * transform.getMaxScaleOnAxis() > .44) continue;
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
  if (mode === 'lake') addOppositeLakeShore(scene,pointAt,level,shoreScale.value,phase);
  return {distance, height, level, mode, origin, forward, bank, uniforms, shoreShader, stageFootprint, treeInWaterView};
}

type WaterSurface = Pick<ReturnType<typeof shapeWaterfront>, 'mode'|'origin'|'forward'|'level'|'uniforms'|'shoreShader'> & {
  bank: Pick<typeof banks.ocean,'shallow'|'deep'|'agitation'>;
  reflectionStrength?: number;
};
export function mountWaterfront(scene: T.Scene, shore: WaterSurface, mobile: boolean, animate: boolean) {
  const {mode, origin, forward, level, bank, uniforms, shoreShader} = shore;
  const ocean = mode === 'ocean';
  const lake = mode === 'lake';
  const river = mode === 'river';
  const span = ocean ? 1460 : lake ? 690 : 190;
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
    shoreKey:{value:new T.Vector3()},shoreRadiance:{value:new T.Color(0)},shoreClock: clock, shoreShallows: {value: new T.Color(bank.shallow).multiplyScalar(shade)},
    shoreDeep: {value: new T.Color(bank.deep).multiplyScalar(shade)}, shoreAir: {value: haze},
    shoreTexture: {value: bank.agitation * (rain ? 1.48 : 1)}, shoreLight: {value: shade},
    shoreReflection: {value: shore.reflectionStrength ?? 1},
  });
  material.vertexShader = 'varying vec3 waterWorld;\n' + material.vertexShader.replace(
    'vUv = textureMatrix', 'waterWorld=(modelMatrix*vec4(position,1.)).xyz;\n vUv = textureMatrix',
  );
  material.fragmentShader = `${shoreShader}
    uniform sampler2D tDiffuse;
    uniform vec3 shoreShallows, shoreDeep, shoreAir;
    uniform vec3 shoreKey,shoreRadiance;
    uniform float shoreClock, shoreTexture, shoreLight, shoreReflection;
    varying vec4 vUv;
    varying vec3 waterWorld;
    void main() {
      float d = -shoreDistance(waterWorld.xz);
      if(d < -.10) discard;
      vec2 p = waterWorld.xz;
      vec3 toEye = cameraPosition-waterWorld;
      vec3 eye = normalize(toEye);
      float separation = length(toEye);
      float drift = shoreClock * .85;
      ${river ? `
      // River coordinates advect the surface through the bend. The center
      // carries the fastest current, with a slower margin along each bank.
      vec2 reach = shoreSite(p)/shoreScale;
      float crossChannel = reach.y-riverCenter(reach.x);
      float edge = abs(crossChannel)/riverHalfWidth(reach.x);
      float speed = mix(2.10,.42,smoothstep(.25,1.,edge));
      vec2 flow = vec2(crossChannel*shoreScale,reach.x*shoreScale-shoreClock*speed);
      float wave = sin(flow.x*2.7+flow.y*.58+sin(flow.y*.44)*1.1);
      float crossing = cos(flow.x*1.74-flow.y*1.16);
      vec2 cells = flow * vec2(.51,.16);
      float strokeSeed = fract(sin(dot(floor(cells),vec2(127.1,311.7)))*43758.5453);
      vec2 strokeUv = fract(cells)-vec2(.27+strokeSeed*.43,.5);
      float currentStreak = (1.-smoothstep(.1,1.,length(strokeUv*vec2(7.3,2.3))))
        * smoothstep(.39,.88,strokeSeed) * smoothstep(.22,2.6,d);
      ` : `
      float wave = sin(p.x*.90+p.y*2.5+sin(p.x*.37)*1.6+drift);
      float crossing = cos(p.x*1.91-p.y*1.73-drift*.68);
      `}
      vec2 ripples = vec2(crossing,.73*wave+.27*crossing);
      vec3 normal = normalize(vec3(ripples.x*.021*shoreTexture,1.,ripples.y*.035*shoreTexture));
      vec4 reflectUv = vUv;
      reflectUv.xy += ripples * vec2(.0014,.0023) * shoreTexture * reflectUv.w * smoothstep(.04,.9,d);
      vec3 reflected = texture2DProj(tDiffuse,reflectUv).rgb${ocean ? '*vec3(.43,.67,.86)' : lake ? '*vec3(.64,.82,.96)' : '*vec3(.76,.88,.94)'};
      vec3 water = mix(shoreShallows,shoreDeep,smoothstep(.02,${ocean ? '24.' : lake ? '15.' : '5.5'},d));
      float mirrored = ${ocean ? '.22+.36' : lake ? '.24+.48' : '.21+.47'}*pow(1.-max(0.,dot(normal,eye)),3.2);
      water = mix(water,reflected,mirrored*shoreReflection);
      water += shoreRadiance*pow(max(0.,dot(reflect(-shoreKey,normal),eye)),96.);
      water += max(0.,wave*.65+crossing*.35-.82)*shoreLight*.11;
      ${river ? `float streakVisibility = mix(1.,.34,smoothstep(52.,112.,separation));
      water = mix(water,vec3(.62,.83,.85)*shoreLight,currentStreak*streakVisibility*.47);` : ''}
      ${ocean ? `float breaker = sin((d + .52*sin(p.x*.65+p.y*.21))*1.44-drift*2.0);
      float broken = .23+.77*smoothstep(-.4,.6,sin(p.x*1.15+p.y*.30)+.45*crossing);
      float foam = smoothstep(.68,.99,breaker) * (1.-smoothstep(1.,9.5,d)) * broken;
      foam = max(foam,(1.-smoothstep(.02,.30,d))*.48);
      water = mix(water,vec3(.64,.84,.84)*shoreLight,foam*.79);` : ''}
      water = mix(water,shoreAir,smoothstep(${ocean ? '160.,730.' : lake ? '95.,320.' : '42.,170.'},separation)*${ocean ? '.53' : '.37'});
      gl_FragColor = vec4(water,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;
  const renderReflection = water.onBeforeRender;
  const pose = new T.Matrix4(), projection = new T.Matrix4();
  let revision = -1, reflections = 0;
  water.onBeforeRender = function (renderer, world, camera, geometry, surface, group) {
    const sun=world.userData.hdrSun as T.DirectionalLight|undefined;
    if(sun){material.uniforms.shoreKey.value.copy(sun.position).sub(sun.target.position).normalize();material.uniforms.shoreRadiance.value.copy(sun.color).multiplyScalar(sun.intensity*.9);}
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
