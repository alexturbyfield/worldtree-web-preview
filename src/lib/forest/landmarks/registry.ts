import type {HDRLayers} from '../hdr-profile';
import source from './catalog.json';
import type {CameraView} from '../render-types';
import type {SceneWeather} from '../weather-settings';

type Coordinates={lat:number;lon:number};
type Triplet<T>=[T,T,T];
export type LandmarkProfile=Coordinates&HDRLayers&{
  id:string;name:string;region:string;radiusKm:number;visibilityKm:number;medallionX?:number;
  family:'slot'|'ice'|'thermal'|'brine'|'sequoia'|'canyon'|'plateau'|'pillars'|'pan'|'fjord'|'salar'|'dunelakes'|'folds'|'razor'|'buttes'|'hills'|'volcanic'|'avenue'|'rainwoods'|'patagonia'|'pools'|'basalt'|'tepui'|'flutes';
  passage?:{width:number;height:number;transmission:number};
  hydrothermal?:{poolScale:number;ventCelsius?:number;coolingGradient?:number};
  grove?:{heightScale:number;girthScale:number};
  heading:number;camera:CameraView;inspectionCamera?:CameraView;scale:number;fov?:number;
  sky:Triplet<string>;air:string;fog:[number,number];
  light:{position:Triplet<number>;color:string;intensity:number};
  palette:Triplet<string>;weather:SceneWeather[];season:string;confidence:string;
};
type CatalogSite=Pick<LandmarkProfile,'id'|'name'|'region'|'lat'|'lon'>;
export const landmarkCatalog:readonly CatalogSite[]=source;
export const landmarkProfiles:readonly LandmarkProfile[]=source.filter(item=>item.family) as unknown as LandmarkProfile[];
export const landmarkById=(id:string|null)=>landmarkProfiles.find(site=>site.id===id);
export const landmarkArtwork=(id:string,square=false)=>'/assets/landmarks/'+id+(square?'-medallion':'')+'.webp';
export function landmarkUrl(site:LandmarkProfile,extra:Record<string,string>={}){
  const q=new URLSearchParams({lat:String(site.lat),lon:String(site.lon),habitat:'forest',seed:'73',wind:'0',lightEffects:'both',landmark:site.id,...extra});
  return '/explore?'+q;
}
export const landmarkMapUrl=(site:CatalogSite)=>'/?'+new URLSearchParams({lat:String(site.lat),lon:String(site.lon),selectedLandmark:site.id});
const rad=Math.PI/180;
export function geographicRelation(from:Coordinates,to:Coordinates){
  const a=from.lat*rad,b=to.lat*rad,d=(to.lon-from.lon)*rad;
  const arc=Math.sin((b-a)/2)**2+Math.cos(a)*Math.cos(b)*Math.sin(d/2)**2;
  return {km:12742*Math.asin(Math.sqrt(Math.min(1,arc))),bearing:(Math.atan2(Math.sin(d)*Math.cos(b),Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(d))/rad+360)%360};
}
export function activeLandmark(point:Coordinates|null,search:string){
  const q=new URLSearchParams(search),site=landmarkById(q.get('landmark'));
  if(!point||!site||q.has('referenceScene')||q.get('mode')==='diagram')return;
  return geographicRelation(point,site).km<=site.radiusKm?site:undefined;
}
