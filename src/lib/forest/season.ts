import {Color,MathUtils} from 'three';
import type {SceneRecipe,SceneTree} from './recipe';
import {randomSource} from './random';

export const seasons=['spring','summer','fall','winter'] as const;
export interface CanopySeason {
  retention:number; pigment:string; tint:number; litter:number; needle:boolean;
}
export function readSeason(search:string,lat:number,date=new Date()){
  const q=new URLSearchParams(search),setting=seasons.find(s=>s===q.get('season'))??'auto';
  // March is the start of local spring in the northern seasonal cycle.
  const requestedMonth=Number(q.get('month'));
  const pinned=Number.isInteger(requestedMonth)&&requestedMonth>=1&&requestedMonth<=12;
  const month=pinned?requestedMonth-1+.5:date.getUTCMonth()+(date.getUTCDate()-1)/new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
  const phase=setting==='auto'?(month+(lat<0?4:10))%12:seasons.indexOf(setting)*3+1.55;
  return {setting,phase,season:seasons[Math.floor(phase/3)]};
}

// Pigment endpoints and timing are visual approximations for the represented taxa.
const profiles={
  amber:['#dc9630','#f4bc47',.01],
  ruby:['#bc1945','#ec2747',.01],
  scarlet:['#d52e2d','#ef7029',.01],
  copper:['#a75f39','#cc944d',.12], oak:['#894a31','#bb783e',.075],
  gold:['#efc320','#fbe447',0], larch:['#e8af25','#f2d547',0],
  cypress:['#a85c31','#c87e43',0],
} as const;
function profile(tree:SceneTree,biome:number|undefined){
  const name=tree.species.scientificName??'';
  if(/^(Larix|Metasequoia) /.test(name))return profiles.larch;
  if(name==='Taxodium distichum')return profiles.cypress;
  if(/^(Fagus|Carpinus) /.test(name))return profiles.copper;
  if(/^Quercus (robur|falcata|rubra|alba)$/.test(name))return profiles.oak;
  if(/^Acer (palmatum|rubrum)$|^Liquidambar styraciflua$/.test(name))return profiles.ruby;
  if(/^(Liquidambar|Cotinus|Amelanchier|Rhus|Parrotia|Nyssa|Cornus|Euonymus) |^Acer saccharum$|^Nothofagus (antarctica|pumilio)$/.test(name))return profiles.scarlet;
  if(/^(Betula|Populus|Ginkgo|Carya|Salix|Liriodendron|Tilia|Cercis|Juglans|Gymnocladus|Gleditsia|Morus|Maclura|Pterocarya|Corylus|Ostrya) /.test(name)||name==='Acer macrophyllum')return profiles.gold;
  if(/^(Fraxinus|Prunus|Ulmus|Zelkova|Aria|Sorbus|Crataegus|Malus|Pyrus|Aesculus|Celtis|Lagerstroemia|Hedlundia|Cormus|Clethra|Frangula|Hamamelis|Oemleria) /.test(name))return profiles.amber;
  if(!name&&biome===4&&/broadleaf|oak/i.test(tree.species.id+' '+tree.model.presetId))return profiles.amber;
}
const smooth=MathUtils.smoothstep;
export function seasonTrees(recipe:SceneRecipe,phase:number):SceneRecipe{
  if(!recipe.location||Math.abs(recipe.location.lat)<23.44)return recipe;
  const latitude=Math.abs(recipe.location.lat),biome=recipe.ecoregion?.BIOME_NUM;
  const trees=recipe.trees.map(tree=>{
    const palette=profile(tree,biome);
    if(!palette)return tree;
    const rand=randomSource(tree.seed+'|phenology'),[x,,z]=tree.position;
    const patch=.46*Math.sin(x*.13+z*.067)+.23*Math.sin(z*.17-x*.055);
    const timing=patch+(rand()-.5)*.84+(latitude-42)*.018;
    const hue=rand(),p=phase+timing;
    const turn=smooth(p,5.95,7.45),drop=smooth(p,6.75,8.95);
    const bud=smooth(phase-timing,.08,2.35);
    const retention=phase<4?MathUtils.lerp(palette[2],1,bud):1-drop*(1-palette[2]);
    const tint=phase<4?(1-bud)*.68:turn;
    const needle=palette===profiles.larch||palette===profiles.cypress;
    const color=new Color(palette[0]).lerp(new Color(palette[1]),hue);
    if(phase<4)color.set('#b0c95b');
    else color.lerp(new Color('#886345'),smooth(p,7.9,9.25)*.78);
    const leafSeason:CanopySeason={retention,pigment:'#'+color.getHexString(),tint,
      litter:phase>=6?(.24+.76*drop)*(phase>=9?.83:1):0,needle};
    if(retention===1&&tint===0&&!leafSeason.litter)return tree;
    const studio=tree.studio&&{...tree.studio,fronds:tree.studio.fronds.filter((f,i)=>keepsLeaf(leafSeason,tree.seed,f.groupId,i))};
    return {...tree,studio,leafSeason};
  });
  return {...recipe,trees};
}

export function keepsLeaf(state:CanopySeason,seed:string,group:number,leaf:number){
  if(state.retention===1)return true;
  if(state.retention===0)return false;
  const branch=randomSource(seed+'|leaf-group|'+group)();
  const tip=randomSource(seed+'|leaf-tip|'+leaf)();
  return branch*.55+tip*.45<state.retention;
}
