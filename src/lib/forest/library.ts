import {randomSource} from './random';
import * as THREE from 'three';
import {createStudioStudy,studioDefaults,type StudioStudy,type StudioSettings} from '../studio/groups';
import {batchSpecies} from '../studio/species-v1';
import {guanacasteId} from '../studio/guanacaste';
import {studioGeometry} from '../studio/geometry';
import {studioFoliageMaterial} from '../studio/renderer';
import type {Point} from './tree';
import type {SceneTree} from './recipe';
import type {SceneRecipe} from './recipe';
import {defaultCanopy} from './canopy';

const designs=new Set(['oak','douglas-v1',guanacasteId,...Object.keys(batchSpecies)]);
export const isDedicatedTreeStudy=(study:string)=>study==='cork-oak'||study==='oocarpa';
const variants=new Map<string,StudioStudy>();
export function sceneStudyPreset(study:string|null){
  if(!study)return;
  const preset=study.endsWith('-botanical')?study.slice(0,-'-botanical'.length):study;
  if(designs.has(preset)||isDedicatedTreeStudy(preset))return preset;
}
export function librarySettings(presetId:string,structure:string,appearance:string,botanicalForm=false):StudioSettings{
  const conifer=presetId==='douglas-v1'||!!batchSpecies[presetId]?.conifer;
  return {...studioDefaults,unified:true,mode:'trees',view:conifer?'conifer':'broadleaf',presetId,structure,appearance,palette:'sage',oakGrowth:'spreading',leafScale:1,asymmetry:.7,shape:.5,roundness:.3,branchSpread:.65,edgeBreakup:.3,evergreenStudy:presetId==='douglas-v1',crownGradient:.45,crownRim:.4,...(botanicalForm?{botanicalForm:true}:{})};
}
/** Reuse the approved Atelier generator, in metres rather than its display scale. */
export function sceneLibraryStudy(presetId:string,structure:string,appearance:string,sizeScale:number,controls?:{fluffiness:number;clumpOverlap:number;foliageDensity:number;foliageDetail:number;asymmetry:number},botanicalForm=false):StudioStudy|undefined{
  if(!designs.has(presetId))return;
  const q=librarySettings(presetId,structure,appearance,botanicalForm);
  if(controls){q.size=1+(controls.fluffiness-.78)*.3;q.overlap=.72+(controls.clumpOverlap-.82)*.3;q.density=controls.foliageDensity;q.detail=controls.foliageDetail;q.asymmetry=controls.asymmetry;}
  const key=JSON.stringify(q);
  let study=variants.get(key);
  if(!study){study=createStudioStudy(q.view==='conifer'?'conifer':'broadleaf',q);if(variants.size>=64)variants.delete(variants.keys().next().value!);variants.set(key,study);}
  const point=(p:Point)=>p.map(v=>v*sizeScale) as Point;
  const segments=study.segments.map(s=>({...s,a:point(s.a),b:point(s.b),r0:s.r0*sizeScale,r1:s.r1*sizeScale}));
  const d=study.model.dimensions,parameters=study.model.parameters;
  const model={...study.model,presetId,segments,parameters:{...parameters,height:parameters.height*sizeScale,crownRadius:parameters.crownRadius*sizeScale,trunkRadius:parameters.trunkRadius*sizeScale},dimensions:{height:d.height*sizeScale,crownWidth:d.crownWidth*sizeScale,crownDepth:d.crownDepth*sizeScale}};
  return {...study,model,segments,scale:sizeScale,offset:[0,0,0]};
}

/** Fit an approved specimen into the adapter's existing height and seed. */
export function fitApprovedTree(tree:SceneTree,recipe:SceneRecipe,height:number,seed=tree.seed){
  const preset=tree.species.visual.atelierStudy;
  if(!preset||!tree.studio||tree.studio.model.presetId!==preset)return;
  const {art}=recipe;
  return sceneLibraryStudy(preset,seed,tree.appearanceSeed??recipe.appearanceSeed,
    tree.studio.scale*height/tree.model.dimensions.height,{
      ...art,fluffiness:art.fluffiness??defaultCanopy.fluffiness,
      clumpOverlap:art.clumpOverlap??defaultCanopy.clumpOverlap,foliageDetail:art.foliageDetail??.65,
    },true);
}

/** Keep the fitted silhouette and trunk structure in the repeated midground trees. */
export function thinEncounterStudy(study:StudioStudy,stride:number):StudioStudy{
  const segments=study.segments.filter(segment=>segment.depth<=1);
  const fronds=study.fronds.filter(frond=>frond.groupId%stride===0);
  return {...study,segments,fronds:fronds.length?fronds:study.fronds,lod:{groupStride:2,essentialSprays:1},
    model:{...study.model,segments}};
}
/** Invisible picking volumes follow the real branch-owned groups, never the old canopy generator. */
export function libraryPickClumps(study:StudioStudy){return study.groups.map((g,i)=>({id:i,position:g.center.map(v=>v*study.scale) as Point,scale:g.radii.map(v=>v*study.scale) as Point,rotation:0,variant:0,kind:'cloud' as const,color:'#6e9462',interior:false,attachmentIndex:g.branchIndex,attachmentPoint:g.anchor.map(v=>v*study.scale) as Point}));}

/** One GPU batch/material/atlas per design and LOD, never one draw call per tree or leaf. */
export function libraryFoliageBatch(trees:SceneTree[],presetId:string,appearance:string,mobile:boolean,far:boolean,wireframe=false,shared?:THREE.ShaderMaterial){
  const parts:THREE.BufferGeometry[]=[],counts:number[]=[];
  const seasonal=trees.some(tree=>tree.leafSeason);
  for(const tree of trees){
    const study=tree.studio!;
    // Stable group thinning keeps crossed patches together. Performance/far changes no seeds.
    const fronds=far?study.fronds.filter(f=>f.essential||f.groupId%(study.lod?.groupStride??2)===0):study.fronds;
    // The Douglas fallback rebuilds boughs from group axes, including leafless axes.
    const seasonalDouglas=tree.leafSeason&&/^douglas(-v1)?$/.test(presetId);
    const liveGroups=seasonalDouglas?new Set(fronds.map(f=>f.groupId)):undefined;
    const groups=liveGroups?study.groups.filter(g=>liveGroups.has(g.id)):study.groups;
    const geometry=studioGeometry([{...study,fronds,groups}],[0],mobile&&!!tree.species.visual.atelierStudy&&!!batchSpecies[presetId]?.habit?.compactNeedles);
    // Colour metadata only: positions, normals, card layout and source seeds stay intact.
    const rand=randomSource(tree.seed+'|encounter-pigment'),hue=(rand()-.5)*.22,saturation=.92+rand()*.3,value=.86+rand()*.22;
    const accent=[0,5,12].includes(tree.index)?1:0,vertices=geometry.getAttribute('position').count;
    const pigments=new Float32Array(vertices*4),crown=new Float32Array(vertices*2);
    for(let i=0;i<vertices;i++){pigments.set([hue,saturation,value,accent],i*4);crown.set([tree.position[1],tree.position[1]+tree.model.dimensions.height],i*2);}
    if(seasonal){
      const state=tree.leafSeason,tint=new THREE.Color(state?.pigment??'#ffffff');
      const leafSeason=new Float32Array(vertices*4),value=[tint.r,tint.g,tint.b,state?.tint??0];
      for(let i=0;i<vertices;i++)leafSeason.set(value,i*4);
      geometry.setAttribute('leafSeason',new THREE.BufferAttribute(leafSeason,4));
    }
    geometry.setAttribute('treePigment',new THREE.BufferAttribute(pigments,4));geometry.setAttribute('treeCrown',new THREE.BufferAttribute(crown,2));
    const matrix=new THREE.Matrix4().makeRotationY(-tree.rotation);matrix.setPosition(...tree.position);geometry.applyMatrix4(matrix);parts.push(geometry);counts.push(fronds.length);
  }
  const geometry=new THREE.BufferGeometry();let vertexOffset=0,indexOffset=0;
  for(const name of Object.keys(parts[0].attributes)){
    const width=parts[0].getAttribute(name).itemSize,values=new Float32Array(parts.reduce((n,g)=>n+g.getAttribute(name).array.length,0));let offset=0;
    for(const part of parts){const a=part.getAttribute(name).array;values.set(a,offset);offset+=a.length;}
    geometry.setAttribute(name,new THREE.BufferAttribute(values,width));
  }
  const indices=new Uint32Array(parts.reduce((n,g)=>n+g.index!.count,0));
  for(const part of parts){for(const i of part.index!.array)indices[indexOffset++]=i+vertexOffset;vertexOffset+=part.getAttribute('position').count;part.dispose();}
  geometry.setIndex(new THREE.BufferAttribute(indices,1));geometry.computeBoundingBox();geometry.computeBoundingSphere();
  // Shared atlas seed, while vertex pigments retain each tree's independent appearance seed.
  const material=shared??studioFoliageMaterial(librarySettings(presetId,'scene-atlas',appearance,trees.some(tree=>!!tree.species.visual.atelierStudy)),mobile);material.wireframe=wireframe;
  if(!shared){
    const key={value:new THREE.Vector3()},radiance={value:new THREE.Color(0)};
    Object.assign(material.uniforms,{transmittedKey:key,transmittedRadiance:radiance});
    material.onBeforeRender=(_renderer,scene)=>{
      const sun=scene.userData.hdrSun as THREE.DirectionalLight|undefined;
      if(sun){
        key.value.copy(sun.position).sub(sun.target.position).normalize();
        radiance.value.copy(sun.color).multiplyScalar(.42*sun.intensity*scene.userData.foliageTransmission);
      }
    };
    material.vertexShader='uniform vec3 transmittedKey;varying float throughLeaf;\n'+material.vertexShader.replace('pigment=color;',
      'throughLeaf=interior*max(0.,-dot(N,transmittedKey))*pow(max(0.,dot(-V,transmittedKey)),3.);\n pigment=color;');
    material.fragmentShader='uniform vec3 transmittedRadiance;varying float throughLeaf;\n'+material.fragmentShader.replace(
      '#include <tonemapping_fragment>','gl_FragColor.rgb+=leaf.rgb*transmittedRadiance*throughLeaf;\n #include <tonemapping_fragment>');
  }
  if(seasonal&&!shared){
    material.vertexShader='attribute vec4 leafSeason; varying vec4 seasonPigment;\n'+material.vertexShader.replace('void main(){','void main(){\n seasonPigment=leafSeason;');
    // Feed every lighting pass (including the regional highlight pass) the same seasonal palette.
    material.fragmentShader='varying vec4 seasonPigment;\n'+material.fragmentShader.replace('void main(){',`
      #define shadowPigment mix(shadowPigment,seasonPigment.rgb*.29,seasonPigment.a)
      #define midPigment mix(midPigment,seasonPigment.rgb,seasonPigment.a)
      #define highPigment mix(highPigment,seasonPigment.rgb*1.38,seasonPigment.a)
      void main(){`);
  }
  if(!geometry.boundingBox!.isEmpty()){
    material.uniforms.crownMin.value.copy(geometry.boundingBox!.min);
    material.uniforms.crownMax.value.copy(geometry.boundingBox!.max);
  }
  const mesh=new THREE.Mesh(geometry,material);
  if(trees.some(tree=>tree.species.visual.atelierStudy===presetId))mesh.name='atelier-study:'+presetId;
  return {mesh,texture:material.uniforms.foliageMap.value as THREE.Texture,cards:counts.reduce((a,b)=>a+b,0)};
}
