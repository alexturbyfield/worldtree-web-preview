import * as T from 'three';
import type {LandmarkProfile} from './registry';
import type {SceneRecipe} from '../recipe';
import {deadvlei,socotra} from './dry-scenes';
import {duneLagoons,foldedRidges,limestoneForest,monumentButtes,chocolateHills} from './landform-scenes';
import {baobabAvenue,temperateRainforest} from './forest-scenes';
import {volcanicHighlands,patagonia,tepui} from './mountain-scenes';
import {layeredPools,basaltCauseway,napaliCliffs} from './water-scenes';
import {zhangjiajie,milford} from './relief-scenes';
import {mountLandmarkSky,saltMirror} from './sky';
import {terrain,earthMaterial} from './geometry';
import {readTimeOfDay} from '../time-of-day';

export function landmarkStudy(site:LandmarkProfile){
  return {
    id:'landmark:'+site.id,biome:0,
    compose:(recipe:SceneRecipe)=>({...recipe,trees:[]}),
    camera:()=>site.camera,
    mount(scene:T.Scene,recipe:SceneRecipe,sun:T.DirectionalLight,fill:T.DirectionalLight){
      const group=new T.Group();group.name='landmark:'+site.id;
      for(const object of scene.children){
        if(object instanceof T.Mesh&&['PlaneGeometry','BoxGeometry'].includes(object.geometry.type))object.visible=false;
      }
      scene.add(group);
      const air=new T.Color(site.air);
      scene.background=air;scene.fog=new T.Fog(air,...site.fog);
      const sky=mountLandmarkSky(group,site);
      const search=new URLSearchParams(location.search);
      const weather=search.get('weather')??'original';
      sky.visible=(site.family==='salar'||readTimeOfDay(location.search)==='original')&&(!site.weather.some(value=>value===weather)||weather==='original');
      sun.position.fromArray(site.light.position);
      sun.target.position.fromArray(site.camera.target);
      sun.color.set(site.light.color);sun.intensity=site.light.intensity;
      sun.shadow.normalBias=.052;sun.shadow.intensity=.74;
      const extent=site.family==='pillars'?180:75;
      Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,
        far:sun.position.distanceTo(sun.target.position)+extent*2});
      sun.shadow.camera.updateProjectionMatrix();
      fill.intensity=.22;fill.color.set('#acc5d4');
      scene.children.forEach(light=>{
        if(light instanceof T.HemisphereLight){
          light.color.set('#b6cbd5');light.groundColor.set('#aa8d6d');light.intensity=.83;
        }
      });
      scene.userData.landmark={id:site.id,heading:site.heading,hero:site.season};
      if(site.family==='plateau')socotra(group,site,recipe.seed);
      if(site.family==='pillars')zhangjiajie(group,site,recipe.seed);
      if(site.family==='pan')deadvlei(group,site,recipe.seed);
      if(site.family==='dunelakes')duneLagoons(group,site,recipe.seed,search.get('season')==='spring');
      if(site.family==='folds')foldedRidges(group,site);
      if(site.family==='razor')limestoneForest(group,site,recipe.seed);
      if(site.family==='buttes')monumentButtes(group,site,recipe.seed);
      if(site.family==='hills')chocolateHills(group,site,recipe.seed,!['summer','fall'].includes(search.get('season')??''));
      if(site.family==='volcanic')volcanicHighlands(group,site,recipe.seed);
      if(site.family==='avenue')baobabAvenue(group,site,recipe.seed);
      if(site.family==='rainwoods')temperateRainforest(group,site,recipe.seed);
      if(site.family==='patagonia')patagonia(group,site,recipe.seed);
      if(site.family==='pools')layeredPools(group,site,recipe.seed);
      if(site.family==='basalt')basaltCauseway(group,site,recipe.seed);
      if(site.family==='tepui')tepui(group,site,recipe.seed);
      if(site.family==='flutes')napaliCliffs(group,site,recipe.seed);
      if(site.family==='fjord')return milford(group,site,recipe.seed,()=>{
        scene.userData.artRevision=(scene.userData.artRevision??0)+1;
        scene.userData.landmark.relief=group.userData.reliefState;
      });
      if(site.family==='salar'){
        if(search.get('season')==='winter'){
          const salt=new T.Color('#e3ded3');
          group.add(terrain(14000,16,()=>0,out=>out.copy(salt),earthMaterial('salt')));
        }else saltMirror(group,site);
      }
      if(group.userData.waterClock)scene.userData.landmarkWaterClock=group.userData.waterClock;
      return ()=>{};
    },
  };
}
