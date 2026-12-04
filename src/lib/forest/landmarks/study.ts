import * as T from 'three';
import type {LandmarkProfile} from './registry';
import type {SceneRecipe} from '../recipe';
import {deadvlei,socotra} from './dry-scenes';
import {duneLagoons,foldedRidges,chocolateHills} from './landform-scenes';
import {baobabAvenue,temperateRainforest} from './forest-scenes';
import {volcanicHighlands,patagonia,tepui} from './mountain-scenes';
import {layeredPools,basaltCauseway,napaliCliffs} from './water-scenes';
import {zhangjiajie,milford} from './relief-scenes';
import {mountLandmarkSky,saltMirror} from './sky';
import {terrain,earthMaterial} from './geometry';
import {mountGrandCanyon} from './grand-canyon';
import {mountHighland} from './highland-relief';
import {mountNapali} from './napali';
import {mountYakushima} from './yakushima';
import {tsingyRavine} from './tsingy';
import {mountMonumentValley} from './monument';
import {mountPassage,mountSpring,mountSequoias} from './batch-five';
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
      const ravine=site.family==='razor',calcite=site.id==='pamukkale',sugi=site.id==='yakushima';
      sun.shadow.normalBias=.052;sun.shadow.intensity=ravine?.91:calcite?.53:sugi?.91:.74;
      const extent=site.family==='canyon'?1150:site.family==='tepui'?450:site.family==='hills'?135:site.family==='volcanic'?190:site.family==='flutes'?350:site.family==='buttes'?3600:site.family==='pillars'?180:site.family==='avenue'?94:sugi?29:75;
      if(site.family==='buttes')sun.target.position.set(0,40,-2450);
      if(site.family==='avenue'){sun.position.z+=49;sun.target.position.z+=49;}
      Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,
        far:sun.position.distanceTo(sun.target.position)+extent*2});
      sun.shadow.camera.updateProjectionMatrix();
      const hoh=site.id==='hoh';
      fill.intensity=ravine?.36:hoh?.30:calcite?.42:sugi?.39:.22;fill.color.set(hoh?'#cddce0':sugi?'#9abaa8':'#acc5d4');
      scene.children.forEach(light=>{
        if(light instanceof T.HemisphereLight){
          light.color.set(hoh?'#d3e0d3':sugi?'#c4d6be':'#b6cbd5');light.groundColor.set(ravine?'#66728c':hoh?'#a19574':calcite?'#bac8e1':sugi?'#797e61':'#aa8d6d');light.intensity=ravine?1.04:hoh?.97:calcite?1.10:sugi?1.23:.83;
        }
      });
      if(site.family==='canyon'){
        // The same sky fill and red-rock bounce reach actors and rim vegetation.
        fill.color.set('#a5c6e7');
        scene.children.forEach(light=>{
          if(light instanceof T.HemisphereLight){
            light.color.set('#b7cee6');
            light.groundColor.set('#b18771');
          }
        });
      }
      scene.userData.landmark={id:site.id,heading:site.heading,hero:site.season};
      if(site.family==='canyon')return mountGrandCanyon(group,recipe.seed,readTimeOfDay(location.search)==='original'&&weather==='original',loaded=>{
        scene.userData.landmark.relief=loaded?'ready':'fallback';
        scene.userData.artRevision=(scene.userData.artRevision??0)+1;scene.userData.recipeShadowDirty=true;
        if(!loaded)foldedRidges(group,site);
      });
      if(site.family==='ice'||site.family==='slot')mountPassage(group,site);
      if(site.family==='thermal'||site.family==='brine')mountSpring(group,site,recipe.seed);
      if(site.family==='sequoia')return mountSequoias(group,site,recipe.seed,recipe.renderMode==='performance');
      if(site.family==='plateau')socotra(group,site,recipe.seed);
      if(site.family==='pillars')zhangjiajie(group,site,recipe.seed);
      if(site.family==='pan')deadvlei(group,site,recipe.seed);
      if(site.family==='dunelakes')duneLagoons(group,site,recipe.seed,search.get('season')==='spring');
      if(site.family==='folds')foldedRidges(group,site);
      if(site.family==='razor')return tsingyRavine(group,site,recipe.seed,loaded=>{
        scene.userData.landmark.relief=loaded?'ready':'fallback';
        scene.userData.artRevision=(scene.userData.artRevision??0)+1;scene.userData.recipeShadowDirty=true;
      });
      if(site.family==='buttes')return mountMonumentValley(group,site,recipe.seed,state=>{
        scene.userData.landmark.relief=state;
        scene.userData.artRevision=(scene.userData.artRevision??0)+1;
        scene.userData.recipeShadowDirty=true;
      });
      const performance=recipe.renderMode==='performance';
      if(site.family==='hills'||site.family==='volcanic'||site.family==='tepui'){
        const dry=!['summer','fall'].includes(search.get('season')??'');
        return mountHighland(group,site,recipe.seed,performance,dry,loaded=>{
          scene.userData.landmark.relief=loaded?'ready':'fallback';
          scene.userData.artRevision=(scene.userData.artRevision??0)+1;scene.userData.recipeShadowDirty=true;
        },()=>{
          if(site.family==='hills')chocolateHills(group,site,recipe.seed,dry);
          if(site.family==='volcanic')volcanicHighlands(group,site,recipe.seed);
          if(site.family==='tepui')tepui(group,site,recipe.seed);
        });
      }
      const canopy=site.family==='avenue'?baobabAvenue(group,recipe.seed,performance):
        site.family==='pools'?layeredPools(group,site,recipe.seed,performance):
        site.id==='yakushima'?mountYakushima(group,recipe.seed,performance):
        site.family==='rainwoods'?temperateRainforest(group,site,recipe.seed,performance):undefined;
      if(canopy)scene.userData.landmark.leafCards=canopy.leafCards;
      const disposeLake=site.family==='patagonia'?patagonia(group,site,recipe.seed,performance,state=>{
        scene.userData.landmark.relief=state;
        scene.userData.artRevision=(scene.userData.artRevision??0)+1;
      }):undefined;
      if(site.family==='basalt')basaltCauseway(group,site,recipe.seed);
      if(site.family==='flutes')return mountNapali(group,performance,loaded=>{
        scene.userData.landmark.relief=loaded?'ready':'fallback';
        scene.userData.landmarkWaterClock=group.userData.waterClock;
        scene.userData.artRevision=(scene.userData.artRevision??0)+1;scene.userData.recipeShadowDirty=true;
      },()=>napaliCliffs(group,site,recipe.seed));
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
      return ()=>{canopy?.dispose();disposeLake?.();};
    },
  };
}
