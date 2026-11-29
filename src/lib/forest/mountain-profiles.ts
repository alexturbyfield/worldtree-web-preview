import type {GeoPoint} from './mountain-geography';
import {clamp} from './mountain-geography';

// All profiles share the same relief surface. Parameters describe sub-grid relief
// and paint, never a replacement range height or a multiplier on summit angles.
export interface MountainArchetypeProfile {
  peakSharpness:number; ridgeFrequency:number; valleyDepth:number; erosionStrength:number;
  strataStrength:number; glacierAmount:number; rockExposure:number; vegetationCoverage:number;
  treelineMeters:number; rockPalette:string; foothillColor:string;
}
function profile(peakSharpness:number,ridgeFrequency:number,valleyDepth:number,erosionStrength:number,
  strataStrength:number,glacierAmount:number,rockExposure:number,vegetationCoverage:number,
  treelineMeters:number,rockPalette:string,foothillColor:string):MountainArchetypeProfile {
  return {peakSharpness,ridgeFrequency,valleyDepth,erosionStrength,strataStrength,glacierAmount,
    rockExposure,vegetationCoverage,treelineMeters,rockPalette,foothillColor};
}
export const archetypes = {
  'high-alpine-glaciated':profile(.76,1.4,.8,.6,.3,.60,.75,.80,2200,'#858b91','#496650'),
  'extreme-high-asian':profile(.92,1.6,.9,.7,.4,.78,.9,.43,4000,'#838395','#506957'),
  'dry-folded':profile(.55,.8,.8,.54,.95,0,.92,.22,3000,'#b29980','#827951'),
  'red-desert':profile(.43,1.1,.64,.49,.85,0,.88,.19,1800,'#ad7054','#8e804a'),
  'volcanic-cone-chain':profile(.70,.85,.70,.60,.20,.53,.66,.92,2050,'#898894','#376251'),
  'tropical-knife-ridge':profile(.88,2.1,.96,.90,.15,.03,.60,.95,3300,'#687c75','#356344'),
  'tropical-green-highland':profile(.43,.84,.65,.61,.12,.02,.35,.9,3300,'#92907f','#557248'),
  'ancient-rounded-forest':profile(.22,.68,.58,.27,.09,0,.2,.99,1950,'#868e87','#466a54'),
  'mediterranean-rocky':profile(.58,1.3,.7,.61,.64,.04,.78,.57,1900,'#a99e8f','#697754'),
  'high-plateau-edge':profile(.37,.84,.93,.57,.77,.15,.86,.26,4000,'#a89084','#858056'),
  'wet-glacial-spires':profile(.97,1.85,.91,.90,.19,.83,.87,.62,1000,'#77828b','#406451'),
  'coastal-temperate':profile(.65,1.2,.85,.66,.23,.49,.60,.97,1540,'#838a8f','#406453'),
  'boreal-subarctic':profile(.55,1.16,.72,.48,.34,.31,.70,.62,850,'#838389','#626e56'),
  'karst-limestone':profile(.93,3.4,.99,.95,.4,0,.65,.94,2550,'#879087','#456d51'),
  'tableland-escarpment':profile(.35,.85,.95,.6,.86,.01,.82,.49,2600,'#9c8572','#738052'),
  'low-chaparral':profile(.40,.9,.69,.56,.33,0,.53,.69,2000,'#998b78','#73784e'),
  'savanna-inselberg':profile(.68,.7,.77,.48,.21,0,.91,.44,2900,'#9c8878','#8b8652'),
  'polar-ice':profile(.78,1.1,.77,.58,.14,1,.7,0,0,'#777d8c','#b5c9d2'),
};
export type MountainArchetype = keyof typeof archetypes;
export function archetypeFor(p:GeoPoint,name='',biome=0):MountainArchetype {
  const {lat,lon}=p;
  if(lat < -60 || lat>75)return 'polar-ice';
  if(/cascade|rainier|mount hood|mount baker|fuji|kilimanjaro|volcan|volcán/i.test(name))return 'volcanic-cone-chain';
  if(lat<-40 && lon < -60 && lon> -78 || /chugach|saint elias/i.test(name))return 'wet-glacial-spires';
  if(lat>19 && lat<28 && lon>103 && lon<112)return 'karst-limestone';
  if(/himalaya|karakoram|pamir|hindu kush|tian shan|everest/i.test(name))return 'extreme-high-asian';
  if(/zagros|atlas|taurus|sulaiman|alborz|hajar/i.test(name))return 'dry-folded';
  if(/macdonnell|flinders|hamersley/i.test(name))return 'red-desert';
  if(/appalach|blue ridge|adirondack|great dividing|vosges|ardennes/i.test(name))return 'ancient-rounded-forest';
  if(/olympic|coast mountains|scandinav/i.test(name))return 'coastal-temperate';
  if(/drakensberg|guiana|pakaraima/i.test(name))return 'tableland-escarpment';
  if(/dinaric|pindus|apennine|baetic/i.test(name))return 'mediterranean-rocky';
  if(/ethiopian|cameroon/i.test(name))return 'tropical-green-highland';
  if(/tibet|altiplano|kunlun/i.test(name))return 'high-plateau-edge';
  if(/brooks|ural|koryak/i.test(name)||lat>62)return 'boreal-subarctic';
  if(/alps|rocky|rockies|caucasus|matterhorn|aoraki|denali/i.test(name))return 'high-alpine-glaciated';
  if(lat>-12 && lat<18 && lon>93 && lon<155)return 'tropical-knife-ridge';
  if(biome===12 || /california coast/i.test(name))return 'low-chaparral';
  if(biome===13)return lon>110 && lat<0?'red-desert':'dry-folded';
  if(biome===7)return 'savanna-inselberg';
  if(biome===1)return 'tropical-green-highland';
  return biome===4?'ancient-rounded-forest':'high-alpine-glaciated';
}
export function regionalProfile(archetype:MountainArchetype,p:GeoPoint,name:string){
  const base=archetypes[archetype];
  if(/rocky|rockies/i.test(name)&&p.lat>49)return {...base,glacierAmount:.35,rockExposure:.75,treelineMeters:2100,rockPalette:'#829099'};
  if(/alps|matterhorn/i.test(name)&&p.lat>40&&p.lon>4&&p.lon<12)return {...base,peakSharpness:.65,glacierAmount:.48,treelineMeters:2200,rockPalette:'#909298'};
  return base;
}
export function snowFraction(height:number,p:GeoPoint,month:number,weather:string,style:MountainArchetypeProfile,moisture:number) {
  const seasonal=Math.cos((month-(p.lat<0?7:1))*Math.PI/6);
  const line=5000-58*Math.abs(p.lat)-seasonal*clamp(Math.abs(p.lat)/35)*480-moisture*220-style.glacierAmount*420-(weather==='snow'?850:0);
  return clamp((height-line)/490+.18);
}
