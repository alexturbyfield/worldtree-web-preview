import type {SceneRecipe,SceneTree} from './recipe';
import type {CameraView} from './render-types';
import {randomSource} from './random';
import {isPineSavanna,openTreeLimit,openTreeCount} from './open-tree-policy';
import {prairiePlan,prairieGround,prairieCommunity} from './wave3-prairie';
import {expansionHeight,makeExpansionPlan} from './wave2-shared';
import {punaHeight} from './andean-puna';
import {desertRelief} from './wave1-desert-direction';
import {landscapeField} from './wave1-fields';

function siteConditions(recipe:SceneRecipe,biome:number,camera:CameraView){
  if(biome===9||biome===13){
    const flooded=biome===9;
    const datum=flooded?0:desertRelief(recipe.seed,camera.position[0],camera.position[2]);
    return (x:number,z:number)=>{
      const field=landscapeField(flooded?'flooded':'desert',recipe.seed,x,z);
      const height=field.height+(flooded?0:desertRelief(recipe.seed,x,z)-datum);
      return {height,eligible:flooded?field.height>=.13:field.moisture>.12&&field.rock<.65};
    };
  }
  if(biome===10||biome===11){
    const montane=biome===10,plan=makeExpansionPlan(montane?'andean':'tundra',biome,recipe.seed,montane?1:2.1);
    const height=montane?punaHeight(plan.phase):(x:number,z:number)=>expansionHeight(plan,x,z);
    return (x:number,z:number)=>{
      const y=height(x,z);
      const slope=Math.hypot(height(x+1,z)-y,height(x,z+1)-y);
      return {height:y,eligible:slope<(montane?.39:.24)};
    };
  }
  const plan=prairiePlan(recipe);
  return (x:number,z:number)=>({
    height:prairieGround(plan,x,z),
    eligible:biome===7||isPineSavanna(recipe.ecoregion?.ECO_ID??0)||
      prairieCommunity(recipe.seed,x,z).moisture>.36,
  });
}

/** Place the existing tree sources around a clear approach on the adapter's actual landform. */
export function placeOpenTrees(recipe:SceneRecipe,sources:SceneTree[],camera:CameraView):SceneRecipe {
  const biome=recipe.ecoregion?.BIOME_NUM??0,region=recipe.ecoregion?.ECO_ID??0;
  if(!sources.length||openTreeLimit(biome,region)===undefined)return recipe;
  const count=openTreeCount(recipe.requestedTreeCount,biome,region);
  const [eyeX,eyeY,eyeZ]=camera.position;
  const dx=camera.target[0]-eyeX,dz=camera.target[2]-eyeZ,length=Math.hypot(dx,dz)||1;
  const forwardX=dx/length,forwardZ=dz/length;
  const pineSavanna=biome===8&&isPineSavanna(region);
  const conditions=siteConditions(recipe,biome,camera);
  const random=randomSource(recipe.seed+'|open-habitat-tree-sites');
  const trees:SceneTree[]=[];
  const spacing=pineSavanna?9:biome===7?13:biome===9?5:7;
  // All depths are from the authored eye. Paired near trees frame the
  // scene, while deeper groups leave broad stretches of grass or water.
  const groups=pineSavanna?[[14,-9],[18,11],[30,8],[37,-18],[48,-8],[56,20],[73,5],[89,-31],[104,29]]:
    biome===9?[[24,-15],[46,20],[74,-27]]:
    biome===13?[[31,-7],[48,10],[65,-12]]:[[18,-13],[33,15],[63,-19],[88,20]];
  for(let index=0;index<Math.min(count,sources.length);index++){
    const tree=sources[index],group=groups[index%groups.length],crownRadius=Math.max(tree.model.dimensions.crownWidth,tree.model.dimensions.crownDepth)*.5;
    for(let attempt=0;attempt<(biome===13?96:64);attempt++){
      const depth=attempt>=36?24+random()*124:
        group[0]+Math.floor(index/groups.length)*(pineSavanna?21:14)+(random()-.5)*(attempt<18?14:32);
      if(depth<11)continue;
      const side=attempt>=36?(random()-.5)*depth*1.22:
        group[1]+(random()-.5)*(attempt<18?14:Math.max(20,depth*.9));
      if(biome===13){
        if(depth<24||Math.abs(side)<2.5||Math.abs(side)>depth*.28)continue;
      }else if(Math.abs(side)<(depth<35?4+crownRadius*.55:3)||Math.abs(side)>depth*.72+3)continue;
      const x=eyeX+forwardX*depth-forwardZ*side,z=eyeZ+forwardZ*depth+forwardX*side;
      const site=conditions(x,z);
      if(!site.eligible||trees.some(other=>Math.hypot(other.position[0]-x,other.position[2]-z)<spacing))continue;
      const crownBase=site.height+Math.min(2.8,tree.model.dimensions.height*.28);
      const obscured=[.22,.45,.68,.87].some(t=>{
        const ground=conditions(eyeX+(x-eyeX)*t,eyeZ+(z-eyeZ)*t).height;
        return ground>eyeY+(crownBase-eyeY)*t;
      });
      if(obscured)continue;
      trees.push({...tree,position:[x,site.height-.035,z]});
      break;
    }
  }
  return {...recipe,trees,distribution:'Seeded, habitat-limited canopy patches on synthetic terrain. Counts are design limits, not measured cover or abundance.'};
}
