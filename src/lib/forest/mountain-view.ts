import {angularHeight,clamp,destination,inverse,nearRanges,RAD, type GeoPoint,type MountainAtlas,type MountainFeature,type MountainPeak} from './mountain-geography';
import {archetypeFor,regionalProfile,snowFraction,type MountainArchetype} from './mountain-profiles';
import {hashSeed} from './random';

export interface MountainInputs extends GeoPoint {
  seed:string; elevation:number|null; month:number; weather:string; moisture:number; biome:number;
  interiorProximityKm?:number;
  paintedRelief?:boolean;
}
export interface MountainViewContext {
  id:string; name:string; archetype:MountainArchetype; realDistanceKm:number; footprintDistanceKm:number;
  bearingDegrees:number; mountainElevationMeters:number; relativeElevationMeters:number; angularHeightDegrees:number;
  observerElevationMeters:number; atmosphereAmount:number; visibilityScore:number; snow:number; lod:string; inside:boolean;
  highestVisibleElevationMeters:number; summitScreened?:boolean;
}
export interface MountainReport {
  status:'ready'|'unavailable'; observer:GeoPoint; elevation:number; heading:number; rangeKm:number;
  features:MountainViewContext[]; outlines?:{name:string;path:string}[]; triangles:number; message:string;
}
export const rangeLimit = (weather:string) => weather==='fog'?12:weather==='snow'?40:weather==='rain'?65:235;
const lod = (d:number) => d<2?'Immediate slopes':d<8?'Near':d<25?'Mid-distance':d<60?'Distant':'Ultra distant';
function contains(f:MountainFeature,p:GeoPoint){
  const [w,s,e,n]=f.bounds;
  if(p.lon<w||p.lon>e||p.lat<s||p.lat>n)return false;
  let inside=false;
  for(const ring of f.footprint)for(let i=1;i<ring.length;i++){
    const [x,y]=ring[i-1],[u,v]=ring[i];
    if((y>p.lat)!==(v>p.lat)&&p.lon<(u-x)*(p.lat-y)/(v-y)+x)inside=!inside;
  }
  return inside;
}
/** Generates a terrain sampling plan independently of the camera and GPU. */
export function buildMountainView(input:MountainInputs,atlas:MountainAtlas,dem:(p:GeoPoint)=>number,mobile:boolean){
  const limit=rangeLimit(input.weather),ranges=nearRanges(input,atlas,limit);
  const bySize=ranges.slice().sort((a,b)=>{
    const area=(f:MountainFeature)=>(f.bounds[2]-f.bounds[0])*(f.bounds[3]-f.bounds[1]);
    return area(a.feature)-area(b.feature);
  });
  const peaks=atlas.peaks.map(peak=>({peak,...inverse(input,{lat:peak.centerLat,lon:peak.centerLon})})).filter(p=>p.distanceKm<limit);
  const landmarkPeaks=peaks.filter(({peak})=>peak.source||peak.silhouette).map(({peak,distanceKm,bearingDegrees})=>{
    const gap=clamp(peak.maxElevationMeters-dem({lat:peak.centerLat,lon:peak.centerLon}),0,1400);
    const width=/Rainier|Kilimanjaro|Fuji/i.test(peak.name)?4.8:2.2;
    return {peak,gap,width,x:distanceKm*Math.sin(bearingDegrees*RAD),y:distanceKm*Math.cos(bearingDegrees*RAD)};
  });
  function summitCorrection(x:number,y:number){
    let extra=0;
    for(const l of landmarkPeaks){
      const t=Math.hypot(x-l.x,y-l.y)/l.width;
      if(t>=1)continue;
      const shape=l.peak.silhouette, k=t*((shape?.length??1)-1), i=Math.floor(k);
      const ratio=shape&&shape.length>1?shape[i]+(shape[i+1]-shape[i])*(k-i):(1-t)**1.65;
      extra=Math.max(extra,l.gap*ratio);
    }
    return extra;
  }
  const sampledGround=dem(input)+summitCorrection(0,0);
  const ground=input.elevation??Math.max(0,sampledGround);
  const localOffset=input.elevation===null?0:ground-sampledGround;
  const eye=ground+1.7;
  const attenuation=input.weather==='fog'?1.8:input.weather==='snow'?9:input.weather==='rain'?16:138-input.moisture*56;
  const hazeAt=(d:number)=>1-Math.exp(-d/attenuation)*clamp((limit-d)/(limit*.12));
  const featureViews=new Map<string,MountainViewContext>();
  const styles=new Map<string,ReturnType<typeof paintStyle>>();
  function paintStyle(p:GeoPoint,name:string,feature?:MountainPeak){
    const archetype=feature?.archetype??archetypeFor(p,name,input.biome);
    return {archetype,profile:{...regionalProfile(archetype,p,name),...feature?.profile},phase:hashSeed(input.seed+'|mountain|'+(feature?.id||name||archetype))%1013};
  }
  // Share rings across all bearings. Exact landmark bearings and radii keep a
  // narrow summit from falling between LOD samples at 100+ km.
  const columns=mobile?156:240, bearings=new Set(Array.from({length:columns},(_,i)=>360*i/columns));
  const rings=new Set([.035,.06,.10,.16,.25,.4,.58,.8,1,1.25,1.5,1.75,2,2.22,2.44]);
  const distantStride=mobile?1.135:1.105, nearStride=mobile?1.095:1.075;
  for(let d=2.6;d<limit;d*=input.paintedRelief&&d<31?nearStride:distantStride)rings.add(d);
  for(const l of landmarkPeaks){
    const d=Math.hypot(l.x,l.y),b=inverse(input,{lat:l.peak.centerLat,lon:l.peak.centerLon}).bearingDegrees;
    if(d<.035)continue;
    for(const offset of [-1,-.45,0,.45,1]){
      rings.add(clamp(d+offset*l.width,.035,limit));
      bearings.add((b+offset*Math.atan2(l.width,d)/RAD+360)%360);
    }
  }
  rings.add(limit);
  const distances=Array.from(rings).sort((a,b)=>a-b), angles=Array.from(bearings).sort((a,b)=>a-b);
  const vertices:Vertex[]=[], indices:number[]=[];
  const report=(feature:MountainPeak,d:number,b:number,z:number,angle:number,score:number,style:ReturnType<typeof paintStyle>,snow:number,foot=d,inside=false)=>{
    const prev=featureViews.get(feature.id);
    const highestVisibleElevationMeters=Math.max(prev?.highestVisibleElevationMeters??z,z);
    if(prev && prev.visibilityScore>=score){prev.highestVisibleElevationMeters=highestVisibleElevationMeters;return;}
    featureViews.set(feature.id,{id:feature.id,name:feature.name,archetype:style.archetype,realDistanceKm:d,footprintDistanceKm:foot,
      bearingDegrees:b,mountainElevationMeters:z,relativeElevationMeters:z-ground,angularHeightDegrees:angle,observerElevationMeters:ground,
      atmosphereAmount:hazeAt(d),visibilityScore:score,snow,lod:lod(d),inside,highestVisibleElevationMeters});
  };
  // Styles for unnamed relief use the sampled point's climate zone. Never
  // transplant a range's global maximum onto its nearest polygon boundary.
  let mountainous=false;
  for(const bearing of angles){
    const sin=Math.sin(bearing*RAD),cos=Math.cos(bearing*RAD);
    let horizon=-90;
    for(const d of distances){
      const p=destination(input,bearing,d),x=d*sin,y=d*cos;
      const range=bySize.find(r=>contains(r.feature,p));
      const landmark=landmarkPeaks.find(k=>Math.abs(x-k.x)<k.width*2 && Math.hypot(x-k.x,y-k.y)<k.width*2);
      const geologicFeature=landmark?.peak??range?.feature;
      const name=[landmark?.peak.name,range?.feature.name].filter(Boolean).join(' ');
      const styleKey=(geologicFeature?.id??'')+archetypeFor(p,name,input.biome);
      let style=styles.get(styleKey);
      if(!style){style=paintStyle(p,name,geologicFeature);styles.set(styleKey,style);}
      const profile=style.profile, base=dem(p);
      const sampleKm=clamp(d*.016+.24,.24,1.35), east=destination(p,90,sampleKm),north=destination(p,0,sampleKm);
      const dx=clamp((dem(east)-base)/(sampleKm*1000),-1.7,1.7),dy=clamp((dem(north)-base)/(sampleKm*1000),-1.7,1.7);
      const slope=Math.hypot(dx,dy);
      // Fixed geographic coordinates avoid displacing gullies as the player moves.
      const wx=p.lon*111*Math.cos(p.lat*RAD),wy=p.lat*111,phase=style.phase;
      const freq=profile.ridgeFrequency, channel=Math.sin((wx*.72+wy*.31)*freq+phase+
        1.8*Math.sin(wy*.66+wx*.35))*Math.cos(wy*.74*freq-wx*.42+phase);
      const relief=clamp(slope*2)*profile.erosionStrength*105*(1-hazeAt(d));
      const ridge=Math.pow(Math.abs(channel),.6+profile.peakSharpness*1.8)-profile.valleyDepth*.55;
      // The paint maps carry sub-grid texture. Keep the measured skyline free of this displacement.
      const detail=input.paintedRelief?0:relief*ridge*clamp(d/1.6)*clamp(base/150);
      const z=base+summitCorrection(x,y)+detail+localOffset*Math.exp(-d/1.5), angle=angularHeight(d,z,eye);
      const snow=snowFraction(z,p,input.month,input.weather,profile,input.moisture);
      const score=clamp((1-Math.exp(-Math.max(0,angle)*1.25))*(1-hazeAt(d))*
        clamp((Math.max(0,z-ground)+slope*900)/175));
      const visible=angle>=horizon-.035;
      if(d>.32 && visible && score>.035 && (z-ground>125||slope>.11)){
        mountainous=true;
        if(range)report(range.feature,d,bearing,z,angle,score,style,snow,range.distanceKm,range.inside);
        else report({id:'local-'+style.archetype,name:'Local terrain',centerLat:p.lat,centerLon:p.lon,maxElevationMeters:z},d,bearing,z,angle,score,style,snow);
      }
      // A summit or pass may have no higher peak in any direction. Local
      // negative relief also identifies interiors outside coarse label polygons.
      if(d<18 && ground-z>230 && slope>.08 && (ground>350||range?.inside)){
        mountainous=true;
        if(visible && angle<0){
          const interiorScore=(1-hazeAt(d))*clamp((ground-z)/1600)*clamp(slope*2)*.65;
          const interior=!!range?.inside||(range?.distanceKm??Infinity)<(input.interiorProximityKm??2)||ground-z>350;
          report(range?.feature??{id:'local-'+style.archetype,name:'Local terrain',centerLat:p.lat,centerLon:p.lon,maxElevationMeters:z},
            d,bearing,z,angle,interiorScore,style,snow,range?.distanceKm??d,interior);
        }
      }
      if(d>.25)horizon=Math.max(horizon,angle);
      vertices.push({d,x,y,z,angle,dx,dy,snow,haze:hazeAt(d),style,channel});
    }
  }
  for(const {peak,distanceKm:d,bearingDegrees:b} of peaks){
    if(d<.035)continue;
    const p={lat:peak.centerLat,lon:peak.centerLon};
    const parent=bySize.find(r=>contains(r.feature,p));
    const style=paintStyle(p,peak.name+' '+(parent?.feature.name??''),peak);
    const angle=angularHeight(d,peak.maxElevationMeters,eye);
    const massifRadius=Math.min(d*.45,landmarkPeaks.find(k=>k.peak.id===peak.id)?.width??.7);
    let obstruction=-90,foreground=-90,faceAngle=angle;
    for(let step=.4;step<d-.4;step+=Math.max(.4,step*.055)){
      const terrain=dem(destination(input,b,step))+summitCorrection(step*Math.sin(b*RAD),step*Math.cos(b*RAD));
      const sight=angularHeight(step,terrain,eye);
      obstruction=Math.max(obstruction,sight);
      if(step<d-massifRadius)foreground=Math.max(foreground,sight);
      else faceAngle=Math.max(faceAngle,sight);
    }
    const score=clamp((1-Math.exp(-Math.max(0,faceAngle)*1.25))*(1-hazeAt(d))*clamp((faceAngle-foreground+.06)/.14));
    if(mountainous&&score>.025){
      report(peak,d,b,peak.maxElevationMeters,angle,score,style,snowFraction(peak.maxElevationMeters,p,input.month,input.weather,style.profile,input.moisture));
      if(obstruction>angle+.035)featureViews.get(peak.id)!.summitScreened=true;
    }
  }
  if(mountainous){
    const rows=distances.length;
    for(let col=0;col<angles.length;col++)for(let row=0;row<rows-1;row++){
      const a=col*rows+row,b=((col+1)%angles.length)*rows+row;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
  }
  const outlines=ranges.filter(r=>featureViews.has(r.feature.id)).map(({feature})=>{
    const path=feature.footprint.map(ring=>ring.map(([lon,lat],i)=>{
      const {distanceKm,bearingDegrees}=inverse(input,{lat,lon}),r=69*distanceKm/limit;
      return (i?'L':'M')+(100+r*Math.sin(bearingDegrees*RAD)).toFixed(1)+' '+(91-r*Math.cos(bearingDegrees*RAD)).toFixed(1);
    }).join('')+'Z').join('');
    return {name:feature.name,path};
  });
  return {vertices,indices,elevation:ground,outlines,features:[...featureViews.values()].sort((a,b)=>b.visibilityScore-a.visibilityScore)};
}
export type Vertex={d:number;x:number;y:number;z:number;angle:number;dx:number;dy:number;snow:number;haze:number;
  style:{archetype:MountainArchetype;profile:ReturnType<typeof regionalProfile>;phase:number};channel:number};
