import * as T from 'three';
import {batchSpecies} from '../studio/species-v1';
import {defaultCanopy} from './canopy';
import type {RegionalRecipeSelection} from './geographic-pilot';
import {sceneLibraryStudy,thinEncounterStudy} from './library';
import {paintedWoodGeometry,treeBarkTexture} from './paint-assets';
import {hashSeed,randomSource} from './random';
import type {SceneRecipe,SceneSpecies,SceneTree} from './recipe';
import type {Point,Segment,TreeModel} from './tree';
import {meadowGeometry,meadowMaterial} from './wave1-meadow-detail';
import {expansionCommunity,expansionHeight,type ExpansionPlan} from './wave2-shared';

const pineNames: Readonly<Record<string,string>> = {
  'Pinus palustris': 'Longleaf pine',
  'Pinus taeda': 'Loblolly pine',
};
export const isGeorgiaPine = (name: string) => Object.hasOwn(pineNames,name);

export function isGeorgiaPiedmont(area: string | undefined, ecoregion: number | undefined, route: RegionalRecipeSelection | undefined) {
  return area==='GEO' && ecoregion===330 && route?.version==='global-auto-v1' && route.site.family==='temperate';
}

// The grove photo suggests mature pine groups, a walkable opening and a recessed hardwood edge.
// Patch order prioritizes pine near the opening before filling more distant stands.
const patches: {
  id:string; x:number; z:number; spreadX:number; spreadZ:number;
  framing?: readonly [number,number][];
}[] = [
  {id:'left-framing-grove', x:-7.6, z:23, spreadX:3.3, spreadZ:6.3,
    framing:[[-4.5,26.5],[-7.0,32.2],[-4.6,36.8]]},
  {id:'right-sunlit-grove', x:9.9, z:17, spreadX:4.9, spreadZ:9,
    framing:[[4.6,26.7],[5.4,32.3],[2.4,37.1]]},
  {id:'left-draw', x:-10, z:7, spreadX:4.8, spreadZ:6.6},
  {id:'right-draw', x:8.3, z:-1, spreadX:4.3, spreadZ:7.4},
  {id:'inside-bend', x:-1.2, z:-11.5, spreadX:5.4, spreadZ:6},
  {id:'inner-grove', x:-7, z:-24, spreadX:5.8, spreadZ:10},
  {id:'inner-right', x:12.5, z:-23, spreadX:6.6, spreadZ:8.6},
  {id:'left-bench', x:-26, z:-27, spreadX:7, spreadZ:12},
  {id:'right-shoulder', x:27, z:0, spreadX:5, spreadZ:9},
  {id:'rear-grove', x:-21, z:-63, spreadX:10, spreadZ:13},
  {id:'far-edge', x:8, z:-65, spreadX:10, spreadZ:12},
  {id:'right-edge', x:35, z:-43, spreadX:7, spreadZ:13},
];

// The authored stand includes the intervening groves between the approach and the far edge.
export function georgiaCanopyCount(density: number) {
  return Math.round(density*5/3);
}

interface StandTree {
  patch: string;
  species: SceneSpecies;
  x: number;
  z: number;
  rotation: number;
}

export function planGeorgiaPineStand(recipe: SceneRecipe, route: RegionalRecipeSelection | undefined, search: string) {
  if (!isGeorgiaPiedmont(recipe.botanicalArea?.code,recipe.ecoregion?.ECO_ID,route) || !route || recipe.habitat!=='forest') return;
  const supported = recipe.palette.filter(species=>species.scientificName && species.sources.length &&
    species.visual.atelierStudy && Object.hasOwn(batchSpecies,species.visual.atelierStudy));
  const pines = supported.filter(species=>isGeorgiaPine(species.scientificName!)).sort((a,b)=>a.id.localeCompare(b.id));
  const hardwoods = supported.filter(species=>/^(Quercus|Fagus|Acer|Liquidambar|Liriodendron) /.test(species.scientificName!)).sort((a,b)=>a.id.localeCompare(b.id));
  if (!pines.length || !hardwoods.length) return;

  const value = new URLSearchParams(search).get('pineShare') ?? '';
  const pineShare = /^(?:\d|[1-9]\d|100)$/.test(value)?Number(value):75;
  const total = georgiaCanopyCount(recipe.requestedTreeCount);
  let remainingPines = Math.round(total*pineShare/100);
  let pinePatch = 0;
  let hardwoodPatch = 0;
  const trees: StandTree[] = [];
  for (const [index,patch] of patches.entries()) {
    const count = Math.floor(total/patches.length)+Number(index<total%patches.length);
    if (!count) continue;
    const pineCount = Math.min(count,remainingPines);
    remainingPines -= pineCount;
    const pine = pines[pinePatch%pines.length];
    const hardwood = hardwoods[hardwoodPatch%hardwoods.length];
    if (pineCount) pinePatch++;
    if (pineCount<count) hardwoodPatch++;

    const rand = randomSource(route.effectiveSeed+'|piedmont-grove|'+patch.id);
    const framingRand = randomSource(route.effectiveSeed+'|piedmont-framing|'+patch.id);
    const centerX = patch.x+(rand()-.5)*2.5;
    const centerZ = patch.z+(rand()-.5)*4;
    const phase = rand()*Math.PI*2;
    const position = (angle:number,radius:number) => ({
      x:centerX+Math.cos(angle)*patch.spreadX*radius,
      z:centerZ+Math.sin(angle)*patch.spreadZ*radius,
    });
    const clearance = ({x,z}:{x:number;z:number}) => trees.reduce(
      (nearest,tree)=>Math.min(nearest,(x-tree.x)**2+(z-tree.z)**2),Infinity,
    );
    for (let i=0;i<count;i++) {
      const angle = phase+i*2.399+(rand()-.5)*.32;
      const radius = count===1?.15:Math.sqrt((i+.45)/count)*(.84+rand()*.16);
      const anchor = patch.framing?.[i];
      // The approach runs beneath these crowns. Some of the shade comes from trees just behind the eye.
      let base = anchor
        ? {x:anchor[0]+(framingRand()-.5)*.65,z:anchor[1]+(framingRand()-.5)*.75}
        : position(angle,radius);
      let spacing = clearance(base);
      // At a patch seam, search the same ellipse for a clearer trunk position.
      for(let attempt=1;spacing<2.4**2&&attempt<=24;attempt++){
        const alternate = position(angle+attempt*2.399,Math.min(1.06,radius+.018*attempt));
        const gap = clearance(alternate);
        if(gap>spacing){base=alternate;spacing=gap;}
      }
      trees.push({
        patch:patch.id, species:i<pineCount?pine:hardwood,
        ...base, rotation:rand()*Math.PI*2,
      });
    }
  }
  const counts = new Map<string,{id:string;name:string;count:number}>();
  for (const {species} of trees) {
    const row = counts.get(species.id) ?? {id:species.id,name:pineNames[species.scientificName!]??species.commonName,count:0};
    row.count++;
    counts.set(species.id,row);
  }
  return {
    reference:'User’s pine grove photograph · Georgia Piedmont study',
    pineShare,
    trees,
    ranking:[...counts.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)),
  };
}

export function composeGeorgiaPineStand(recipe: SceneRecipe, terrain: ExpansionPlan, stand: NonNullable<ReturnType<typeof planGeorgiaPineStand>>): SceneRecipe {
  const art = {...recipe.art,fluffiness:recipe.art.fluffiness??defaultCanopy.fluffiness,
    clumpOverlap:recipe.art.clumpOverlap??defaultCanopy.clumpOverlap,foliageDetail:recipe.art.foliageDetail??.65};
  const trees: SceneTree[] = stand.trees.flatMap(({species,x,z,rotation},index)=>{
    const design = species.visual.atelierStudy!;
    const seed = String(hashSeed(recipe.structureSeed+'|'+design+'|georgia-stand|'+index));
    const appearanceSeed = String(hashSeed(recipe.appearanceSeed+'|'+species.id+'|georgia-stand|'+index));
    const size = randomSource(seed+'|size')();
    const height = isGeorgiaPine(species.scientificName!)?17+size*6:10+size*6;
    const sizeScale = height/batchSpecies[design].height;
    const fitted = sceneLibraryStudy(design,seed,appearanceSeed,sizeScale,art,true);
    if (!fitted) return [];
    const studio = z< -14?thinEncounterStudy(fitted,z< -43?3:2):fitted;
    return [{id:'georgia-stand-'+index,index,species,seed,appearanceSeed,revision:0,
      position:[x,expansionHeight(terrain,x,z),z],rotation,model:studio.model,studio,sizeScale}];
  });
  return {...recipe,trees,purpose:'visual_laboratory',
    distribution:'Reference-guided Georgia Piedmont grove. Seeded canopy patches frame an opening. The pine share is an artistic setting.',
    limitations:[...recipe.limitations,'The grove photo guides grouping, spacing and canopy structure. The design share describes placed canopy trees.']};
}

function clearsStandingTrunks(limbs: Segment[], trees: SceneTree[]) {
  const top=Math.max(...limbs.map(segment=>Math.max(segment.a[1],segment.b[1])+Math.max(segment.r0,segment.r1)));
  return !trees.some(tree=>{
    const [x,y,z]=tree.position;
    if(y>top) return false;
    // Bound the low trunk, including its lean, as seen from above.
    const radius=tree.model.segments.reduce((reach,segment)=>{
      if(segment.depth!==0||y+Math.min(segment.a[1],segment.b[1])>top) return reach;
      return Math.max(reach,Math.hypot(segment.a[0],segment.a[2])+segment.r0,Math.hypot(segment.b[0],segment.b[2])+segment.r1);
    },tree.model.parameters.trunkRadius);
    return limbs.some(({a,b,r0,r1})=>{
      const dx=b[0]-a[0],dz=b[2]-a[2],lengthSquared=dx*dx+dz*dz;
      const t=lengthSquared>0?T.MathUtils.clamp(((x-a[0])*dx+(z-a[2])*dz)/lengthSquared,0,1):0;
      return Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz)<radius+Math.max(r0,r1)+.12;
    });
  });
}

export function planGeorgiaFallenLimbs(plan: ExpansionPlan, trees: SceneTree[]) {
  const random=randomSource(plan.seed+'|piedmont-fallen-limbs');
  const contact=(x:number,z:number,lift:number)=>new T.Vector3(x,expansionHeight(plan,x,z)+lift,z);
  const offsets=[[0,0],[0,-1.4],[0,1.4],[0,-2.8],[0,2.8],[.85,-1.6],[-.85,-1.6],[.85,1.6],[-.85,1.6]];
  // Keep each limb at its original site where possible. Other candidates run along the bank.
  return [[-2.8,22.6,4.0,2.50,.29],[2.75,24.2,4.2,-.93,.30],[-7.2,13.5,4.9,2.05,.25],[7.5,4,3.9,.64,.19]].flatMap(
    ([x,z,length,heading,radius],limbIndex)=>{
      const angle=heading+(random()-.5)*.36;
      const direction=new T.Vector3(Math.cos(angle),0,Math.sin(angle));
      const forks=[.29,.51,.71].map((fraction,index)=>({
        fraction,heading:angle+(index===1?-1:1)*(.56+random()*.41),
        reach:length*(.22+.14*random()),lift:(index===1?.43:.12)+random()*.21,
      }));
      const splinters=Array.from({length:3},()=>({length:radius*(.82+random()*.9),lift:radius*(.14+.52*random())}));
      for(const [dx,dz] of offsets){
        const bx=x+dx,bz=z+dz;
        const segments:Segment[]=[];
        let pathId=limbIndex*10;
        const addPath=(curve:T.CatmullRomCurve3,baseRadius:number,tip:number,depth:number,color:string)=>{
          const id=pathId++;
          for(let step=0;step<8;step++){
            const from=step/8,to=(step+1)/8;
            segments.push({a:curve.getPoint(from).toArray() as Point,b:curve.getPoint(to).toArray() as Point,
              r0:T.MathUtils.lerp(baseRadius,tip,from),r1:T.MathUtils.lerp(baseRadius,tip,to),depth,pathId:id,
              tangentA:curve.getTangent(from).toArray() as Point,tangentB:curve.getTangent(to).toArray() as Point,
              capStart:step===0,capEnd:step===7,color});
          }
        };
        const a=contact(bx,bz,radius*.72);
        const b=contact(bx+direction.x*length*.49,bz+direction.z*length*.49,radius*1.2);
        const c=contact(bx+direction.x*length,bz+direction.z*length,radius*.38);
        const limb=new T.CatmullRomCurve3([a,b,c]);
        addPath(limb,radius,radius*.20,0,'#695044');
        for(const [index,fork] of forks.entries()){
          const start=limb.getPoint(fork.fraction);
          const end=contact(start.x+Math.cos(fork.heading)*fork.reach,start.z+Math.sin(fork.heading)*fork.reach,fork.lift);
          const elbow=start.clone().lerp(end,.54);elbow.y+=.11;
          addPath(new T.CatmullRomCurve3([start,elbow,end]),radius*(.39-index*.05),.035,1,'#755846');
          const split=end.clone().lerp(elbow,.16).add(new T.Vector3(.07,.12,.02));
          addPath(new T.CatmullRomCurve3([end,end.clone().lerp(split,.6),split]),.034,.007,2,'#b4956b');
        }
        const side=new T.Vector3(-direction.z,0,direction.x);
        for(const [i,splinter] of splinters.entries()){
          const start=a.clone().addScaledVector(side,(i-1)*radius*.46);
          const end=start.clone().addScaledVector(direction,-splinter.length);
          end.y+=splinter.lift;
          addPath(new T.CatmullRomCurve3([start,start.clone().lerp(end,.55),end]),radius*.24,.008,1,'#ba976d');
        }
        if(clearsStandingTrunks(segments,trees))return segments;
      }
      return [];
    });
}

function mountFallenLimbs(scene: T.Scene, plan: ExpansionPlan, trees: SceneTree[]) {
  const segments=planGeorgiaFallenLimbs(plan,trees);
  if(!segments.length)return ()=>{};
  const model: TreeModel={seed:plan.seed,presetId:'pine',segments,foliage:[],
    parameters:{height:20,crownRadius:0,crownBase:0,trunkRadius:.2,taper:0,recursion:0,whorls:0,spread:0,droop:0},
    dimensions:{height:1,crownWidth:0,crownDepth:0}};
  const {geometry}=paintedWoodGeometry([{model,position:[0,0,0],rotation:0}],false,false);
  const bark=treeBarkTexture();
  const material=new T.MeshStandardMaterial({vertexColors:true,map:bark,bumpMap:bark,bumpScale:.035,roughness:.96});
  const wood=new T.Mesh(geometry,material);
  wood.name='piedmont-fallen-limbs';
  wood.castShadow=wood.receiveShadow=true;
  scene.add(wood);
  return ()=>{scene.remove(wood);geometry.dispose();material.dispose();bark.dispose();};
}

/** A seamless 2.5 m patch of fallen needles, with worn and fresh litter mixed. */
function pineStrawTexture() {
  const canvas=document.createElement('canvas');
  const size=1024;
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d')!;
  const rand=randomSource('piedmont-pine-straw');
  const colors=['#a97b51','#c2986a','#865b42','#af825b','#d2aa7a'];
  ctx.lineCap='round';
  for(let i=0;i<5250;i++){
    const x=rand()*size,z=rand()*size,angle=rand()*Math.PI*2;
    const length=42+rand()*82,width=2+rand()*3.2,bend=(rand()-.5)*length*.28;
    const dx=Math.cos(angle)*length,dz=Math.sin(angle)*length;
    const color=colors[Math.floor(rand()*colors.length)];
    // Wrap strokes across the tile boundary so needles can cross the repeat seam.
    const xs=x<132?[x,x+size]:x>size-132?[x,x-size]:[x];
    const zs=z<132?[z,z+size]:z>size-132?[z,z-size]:[z];
    for(const u of xs)for(const v of zs){
      ctx.beginPath();
      ctx.moveTo(u,v);
      ctx.quadraticCurveTo(u+dx*.52-Math.sin(angle)*bend,v+dz*.52+Math.cos(angle)*bend,u+dx,v+dz);
      ctx.strokeStyle='#4b3023';ctx.lineWidth=width+1.2;ctx.stroke();
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
  }
  const texture=new T.CanvasTexture(canvas);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

/** The photograph's low, grassy floor shares its patch field with the surface tint. */
export function mountGeorgiaGroveFloor(scene: T.Scene, plan: ExpansionPlan, trees: SceneTree[]) {
  const textureSize = 96;
  const minX = -60;
  const minZ = -90;
  const span = 130;
  const pixels = new Uint8Array(textureSize*textureSize*2);
  const pines=trees.filter(tree=>isGeorgiaPine(tree.species.scientificName??'')).map(tree=>({
    x:tree.position[0],z:tree.position[2],
    radius:Math.max(2.5,(tree.model.dimensions.crownWidth+tree.model.dimensions.crownDepth)*.24),
  }));
  const cover = (x: number,z: number) => {
    const shoulder = T.MathUtils.smoothstep(Math.abs(x-1.6*Math.sin(z*.11)),1.1,4.5);
    const community = T.MathUtils.smoothstep(expansionCommunity(plan,x,z),.16,.67);
    return (.32+.68*community)*(.21+.79*shoulder);
  };
  for(let row=0;row<textureSize;row++)for(let column=0;column<textureSize;column++){
    const x = minX+(column+.5)*span/textureSize;
    const z = minZ+(row+.5)*span/textureSize;
    const offset=(row*textureSize+column)*2;
    const deposit=pines.reduce((sum,pine)=>{
      const radius=pine.radius;
      return sum+Math.exp(-((x-pine.x)**2+(z-pine.z)**2)/(radius*radius*1.65));
    },0);
    const path=T.MathUtils.smoothstep(Math.abs(x-1.6*Math.sin(z*.11)),.9,3.7);
    pixels[offset]=Math.round(255*cover(x,z));
    pixels[offset+1]=Math.round(255*(1-Math.exp(-deposit*2.4))*(.53+.47*path));
  }
  const mask = new T.DataTexture(pixels,textureSize,textureSize,T.RGFormat);
  mask.minFilter=mask.magFilter=T.LinearFilter;
  mask.needsUpdate=true;
  const terrain = scene.getObjectByName('expansion-terrain');
  const straw=pineStrawTexture();
  if (terrain instanceof T.Mesh && terrain.material instanceof T.MeshStandardMaterial) {
    const material = terrain.material;
    const original = material.onBeforeCompile;
    const key = material.customProgramCacheKey;
    material.onBeforeCompile=function(shader,renderer){
      original.call(this,shader,renderer);
      shader.uniforms.piedmontGrass={value:mask};
      shader.uniforms.piedmontStraw={value:straw};
      shader.fragmentShader='uniform sampler2D piedmontGrass,piedmontStraw;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        vec2 groveUv=(exWorld.xz-vec2(${minX}.,${minZ}.))/${span}.;
        float edge=step(0.,groveUv.x)*step(0.,groveUv.y)*step(groveUv.x,1.)*step(groveUv.y,1.);
        vec2 groveMask=texture2D(piedmontGrass,clamp(groveUv,0.,1.)).rg*edge;
        float groveCover=groveMask.r;
        float groveInk=sqrt(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
        vec3 groveGreen=vec3(.079,.138,.031)*(.58+groveInk*.95);
        float clayVariation=exNoise(exWorld.xz*.72)+.3*exNoise(exWorld.xz*3.6);
        vec3 redClay=mix(vec3(.145,.037,.020),vec3(.28,.084,.047),clayVariation*.76)*(.57+groveInk*.95);
        diffuseColor.rgb=mix(redClay,groveGreen,smoothstep(.16,.67,groveCover)*.93);
        float litter=groveMask.g*(.57+.43*smoothstep(.20,.61,exNoise(exWorld.xz*.64)))*(1.-groveCover*.46);
        vec4 needles=texture2D(piedmontStraw,exWorld.xz/2.5);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.053,.027)*(.70+.48*groveInk),litter*.52);
        diffuseColor.rgb=mix(diffuseColor.rgb,needles.rgb*(.87+.48*groveInk),needles.a*litter);
        #include <roughnessmap_fragment>
      `);
    };
    material.customProgramCacheKey=()=>key.call(material)+'|georgia-grove-grass-straw';
    material.needsUpdate=true;
  }

  const rand = randomSource(plan.seed+'|piedmont-grass');
  const geometry = meadowGeometry(true);
  const material = meadowMaterial(true);
  const grass = new T.InstancedMesh(geometry,material,2600);
  const dummy = new T.Object3D();
  const shade = new T.Color('#547135');
  const light = new T.Color('#769444');
  let count = 0;
  for(let attempt=0;attempt<12000&&count<grass.count;attempt++){
    const close = rand()<.62;
    const x = (rand()-.5)*(close?46:68);
    const z = close?34-rand()*28:14-rand()*54;
    if (rand()>.84*cover(x,z)) continue;
    dummy.position.set(x,expansionHeight(plan,x,z)-.016,z);
    dummy.rotation.y=rand()*Math.PI*2;
    const scale = .62+rand()*.63;
    dummy.scale.set(scale,scale*(.34+rand()*.26),scale);
    dummy.updateMatrix();
    grass.setMatrixAt(count,dummy.matrix);
    grass.setColorAt(count,shade.clone().lerp(light,rand()));
    count++;
  }
  grass.count=count;
  grass.name='piedmont-grass-patches';
  grass.receiveShadow=true;
  grass.computeBoundingSphere();
  scene.add(grass);

  const stones = scene.getObjectByName('temperate-embedded-moss-stone');
  if (stones instanceof T.InstancedMesh) {
    for(let i=0;i<stones.count;i++){
      stones.getMatrixAt(i,dummy.matrix);
      dummy.matrix.decompose(dummy.position,dummy.quaternion,dummy.scale);
      if (dummy.position.z<12 || dummy.scale.x<1.1) continue;
      dummy.scale.multiplyScalar(.38);
      dummy.updateMatrix();
      stones.setMatrixAt(i,dummy.matrix);
    }
    stones.instanceMatrix.needsUpdate=true;
    stones.computeBoundingSphere();
  }

  const disposeLimbs=mountFallenLimbs(scene,plan,trees);
  return ()=>{
    disposeLimbs();
    scene.remove(grass);
    grass.dispose();
    geometry.dispose();
    material.dispose();
    mask.dispose();
    straw.dispose();
  };
}
