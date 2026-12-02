import {landmarkStudy} from './landmarks/study';
import {mappedSandscapeStudy} from './mapped-sandscape-study';
import {placeOpenTrees} from './open-tree-placement';
import {openTreeLimit} from './open-tree-policy';
import {regionalPilotStudy} from './regional-pilot-study';
import {unnamedBiomeTree} from './unnamed-biome-tree';
import {mediterraneanStudy} from './mediterranean-adapter';
import {composeMediterranean} from './mediterranean-recipe';
import {tropicalDryStudy} from './tropical-dry-forest';
import {andeanStudy} from './andean-puna';
import {tropicalPineStudy} from './tropical-pine';
import {desertStudy} from './wave1-desert';
import {mangroveStudy} from './wave1-mangrove';
import {floodedStudy} from './wave1-flooded';
import type {SceneRecipe} from './recipe';
import {rebuiltStudy} from './wave1-rebuild';
import {borealStudy} from './wave2-boreal';
import {temperatePlan,temperateStudy} from './wave2-temperate';
import {tundraStudy} from './wave2-tundra';
import {prairieStudy} from './wave3-prairie';
import {resolveEnvironmentSelection,type EnvironmentRoute} from './environment-registry';
import {composeGeorgiaPineStand,mountGeorgiaGroveFloor,planGeorgiaPineStand} from './georgia-pine-stand';
/** Opt-in presentation only; RESOLVE gate cannot be bypassed by a query string. */
export function wave1Study(recipe:SceneRecipe,search:string,route:EnvironmentRoute=resolveEnvironmentSelection(recipe,search).route){
 if(route.kind!=='wave')return;
 if(route.landmark)return landmarkStudy(route.landmark);
 if(route.adapter==='mapped-sandscape'&&recipe.sandscape)return mappedSandscapeStudy;
 const regional=route.regional??route.pilot;
 const georgiaStand=planGeorgiaPineStand(recipe,route.regional,search);
 if(georgiaStand&&regional){
  return {...temperateStudy,
   compose:(r:SceneRecipe)=>{
    const source={...r,seed:regional.effectiveSeed};
    return composeGeorgiaPineStand(source,temperatePlan(source,true),georgiaStand);
   },
   camera:(r:SceneRecipe)=>temperatePlan(r,true).camera,
   mount:(scene:Parameters<typeof temperateStudy.mount>[0],r:SceneRecipe,sun:Parameters<typeof temperateStudy.mount>[2],fill:Parameters<typeof temperateStudy.mount>[3])=>{
    const dispose=temperateStudy.mount(scene,r,sun,fill,true);
    const floor=mountGeorgiaGroveFloor(scene,temperatePlan(r,true),r.trees);
    scene.userData.regionalRecipe=regional;
    scene.userData.georgiaStand={pineShare:georgiaStand.pineShare,ranking:georgiaStand.ranking};
    return ()=>{floor();dispose();};
   },
  };
 }
 const transfer=regional?.site.family==='mediterranean'&&regional.growthFormFallback==='broadleaf'?{...mediterraneanStudy,compose:(r:SceneRecipe)=>composeMediterranean({...r,trees:r.requestedTreeCount>0?[unnamedBiomeTree(r,'broadleaf'),...r.trees.filter(t=>t.species.visual.dedicatedStudy==='cork-oak')]:[]},true)}:regional?regionalPilotStudy(regional):undefined;
 const original=transfer??(regional?.site.family==='savanna'?prairieStudy:regional?.site.family==='montane'?andeanStudy:undefined)??[desertStudy,mangroveStudy,floodedStudy,borealStudy,temperateStudy,tundraStudy,prairieStudy,mediterraneanStudy,tropicalDryStudy,andeanStudy,tropicalPineStudy].find(s=>s.id===route.adapter);
 const presentation=route.regional?regional?.site.family==='flooded'?'flooded-finish':regional&&['mangrove','desert'].includes(regional.site.family)?'fidelity':undefined:undefined;
 const study=original&&route.variant==='rebuild'?rebuiltStudy(original.id as 'desert'|'mangrove'|'flooded',original.biome,presentation):original;
 if(!study||!regional)return study;
 const openCanopy=regional.version==='global-auto-v1'&&openTreeLimit(regional.site.biome,regional.site.eco)!==undefined;
 const eligibleNames=new Set(regional.eligibleTreeCandidates.map(tree=>tree.scientificName));
 return {...study,compose:(r:SceneRecipe)=>{
  let trees=r.trees;
  if(route.regional&&['savanna','flooded','montane','desert'].includes(regional.site.family))trees=[];
  else if(route.regional&&['conifer','rainforest','mangrove','tropicalpine'].includes(regional.site.family)){const eligible=new Set(regional.eligibleTreeCandidates.map(t=>t.scientificName));trees=trees.filter(t=>t.species.scientificName&&eligible.has(t.species.scientificName));}
  if(regional.growthFormFallback==='mangrove'&&r.requestedTreeCount>0)trees=[unnamedBiomeTree(r,'mangrove')];
  if(regional.version==='global-auto-v1'&&regional.site.family==='dryforest'){
   const eligible=new Set(regional.eligibleTreeCandidates.map(t=>t.scientificName));
   trees=trees.filter(t=>t.species.scientificName&&eligible.has(t.species.scientificName));
  }
  const composed=study.compose({...r,trees,seed:regional.effectiveSeed});
  if(!openCanopy)return composed;
  const sources=r.trees.filter(tree=>tree.species.scientificName&&eligibleNames.has(tree.species.scientificName));
  return placeOpenTrees(composed,sources,study.camera(composed));
 },mount:(...args:Parameters<typeof study.mount>)=>{
  const [scene,recipe,sun,fill]=args;
  // The flooded adapter normally bakes a distant stand. Keep open-canopy
  // tree counts bounded to the placed individuals, including at the horizon.
  const terrainRecipe=openCanopy&&regional.site.family==='flooded'?{...recipe,trees:[]}:recipe;
  const dispose=study.mount(scene,terrainRecipe,sun,fill);
  if(openCanopy){
    scene.userData.openTrees=recipe.trees.map(tree=>({name:tree.species.scientificName,position:tree.position}));
    if(scene.userData.wave1)scene.userData.wave1.trees=recipe.trees.length;
  }
  if(route.pilot)args[0].userData.geographicPilot=route.pilot;else args[0].userData.regionalRecipe=regional;return dispose;
 }};
}
