import type {MountainArchetype,MountainArchetypeProfile} from './mountain-profiles';
/** Coordinates are geographic degrees, distances are great-circle kilometres. */
export type GeoPoint = {lat:number; lon:number};
export type GeoPolygon = [number,number][][];
export interface MountainPeak {
  id:string; name:string; centerLat:number; centerLon:number; maxElevationMeters:number;
  source?:string; archetype?:MountainArchetype; profile?:Partial<MountainArchetypeProfile>;
  /** Optional radial summit shape, from centre to edge of the DEM correction. */
  silhouette?:number[];
}
export interface MountainFeature extends MountainPeak {
  bounds:[number,number,number,number]; footprint:GeoPolygon; meanElevationMeters:number;
}
interface DetailPatch {id:string;bounds:[number,number,number,number]}
export interface MountainAtlas {tiles:number[]; ranges:MountainFeature[]; peaks:MountainPeak[]; details?:DetailPatch[]}
export const RAD = Math.PI / 180, EARTH_KM = 6371.009;
export const clamp = (v:number, low=0, high=1) => Math.min(high, Math.max(low,v));
export const wrap = (v:number) => ((v % 360) + 360) % 360;
export function mountainMode(params:URLSearchParams,exactReference:boolean,encounter=false) {
  const setting=params.get('mountains');
  if(setting==='on'||setting==='off')return setting;
  const approvedRiver=params.get('waterfront')==='river'&&params.get('seed')==='116'&&
    Number(params.get('lat'))===47.6062&&Number(params.get('lon'))===-122.3321;
  return exactReference||approvedRiver||params.has('referenceScene')?'off':encounter||params.get('encounter')==='1'||params.has('autoEnvironment')?'on':'off';
}
export function inverse(a:GeoPoint,b:GeoPoint) {
  const p=a.lat*RAD, q=b.lat*RAD, delta=(b.lon-a.lon)*RAD;
  const h=Math.sin((q-p)/2)**2+Math.cos(p)*Math.cos(q)*Math.sin(delta/2)**2;
  return {distanceKm:2*EARTH_KM*Math.asin(Math.sqrt(clamp(h))),
    bearingDegrees:wrap(Math.atan2(Math.sin(delta)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(delta))/RAD)};
}
export function destination(p:GeoPoint,bearing:number,distanceKm:number):GeoPoint {
  const lat=p.lat*RAD, b=bearing*RAD, d=distanceKm/EARTH_KM;
  const y=Math.asin(clamp(Math.sin(lat)*Math.cos(d)+Math.cos(lat)*Math.sin(d)*Math.cos(b),-1,1));
  return {lat:y/RAD, lon:wrap(p.lon+Math.atan2(Math.sin(b)*Math.sin(d)*Math.cos(lat),Math.cos(d)-Math.sin(lat)*Math.sin(y))/RAD+180)-180};
}
export function angularHeight(distanceKm:number,elevation:number,eyeMeters:number) {
  const angle=distanceKm/EARTH_KM, r=EARTH_KM*1000+elevation;
  return Math.atan2(elevation-eyeMeters-2*r*Math.sin(angle/2)**2, Math.max(.01,r*Math.sin(angle)))/RAD;
}
export function nearestFootprint(p:GeoPoint,feature:MountainFeature) {
  // Unwrap each short segment about the observer, including dateline crossings.
  const cos=Math.max(.001,Math.cos(p.lat*RAD));
  let inside=false, best=Infinity, point=p;
  for(const ring of feature.footprint) for(let i=1;i<ring.length;i++){
    const [ax,ay]=ring[i-1], [bx,by]=ring[i];
    const x=(wrap(ax-p.lon+180)-180)*cos, y=ay-p.lat;
    const dx=(wrap(bx-ax+180)-180)*cos, dy=by-ay;
    if ((y>0)!==(y+dy>0) && x-dx*y/dy>0 && Math.abs(x/cos)<180-Math.abs(dx/cos)) inside=!inside;
    const t=clamp(-(x*dx+y*dy)/(dx*dx+dy*dy||1)), l=(x+t*dx)**2+(y+t*dy)**2;
    if(l<best){best=l;point={lat:ay+t*dy,lon:ax+t*dx/cos};}
  }
  return {inside,...(inside?{distanceKm:0,bearingDegrees:0}:inverse(p,point))};
}
export function nearRanges(p:GeoPoint,atlas:MountainAtlas,radius:number) {
  const dy=radius/110+.08, dx=Math.min(180,dy/Math.max(.001,Math.cos((Math.min(89.99,Math.abs(p.lat)+dy))*RAD)));
  return atlas.ranges.filter(({bounds:[w,s,e,n]})=>p.lat>=s-dy&&p.lat<=n+dy&&
    [p.lon,p.lon-360,p.lon+360].some(lon=>lon>=w-dx&&lon<=e+dx))
    .map(feature=>({feature,...nearestFootprint(p,feature)})).filter(r=>r.distanceKm<=radius)
    .sort((a,b)=>a.distanceKm-b.distanceKm);
}

/** Fetch just the tiles around this encounter. Ocean-only tiles are implicit. */
export async function loadRelief(p:GeoPoint,radius:number,atlas:MountainAtlas,signal:AbortSignal) {
  const available=new Set(atlas.tiles), tiles=new Map<number,Int16Array>();
  const degrees=radius/110+0.06, north=Math.min(90,p.lat+degrees), south=Math.max(-90,p.lat-degrees);
  const longitude=Math.min(180,degrees/Math.max(.001,Math.cos(Math.max(Math.abs(north),Math.abs(south))*RAD)));
  const ids=new Set<number>();
  for(let row=clamp(Math.floor((90-north)/10),0,17);row<=clamp(Math.floor((90-south)/10),0,17);row++){
    for(let col=Math.floor((p.lon-longitude+180)/10);col<=Math.floor((p.lon+longitude+180)/10);col++){
      const id=row*36+((col%36)+36)%36;
      if(available.has(id))ids.add(id);
    }
  }
  async function decode(id:string|number){
    const res=await fetch('/data/mountains/'+id+'.bin.gz',{signal});
    if(!res.ok)throw Error('Relief tile unavailable');
    let bytes=await res.arrayBuffer();
    if(new Uint8Array(bytes)[0]===31 && new Uint8Array(bytes)[1]===139){
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      bytes=await new Response(stream).arrayBuffer();
    }
    if(bytes.byteLength!==600*600*2)throw Error('Incomplete relief tile');
    const heights=new Int16Array(bytes);
    for(let i=0;i<heights.length;i++)if(i%600)heights[i]+=heights[i-1];
    return heights;
  }
  const finer=(atlas.details??[]).filter(({bounds:[w,s,e,n]})=>inverse(p,{lat:(s+n)/2,lon:(w+e)/2}).distanceKm<=radius+49);
  const detail=new Map<string,Int16Array>();
  await Promise.all([...Array.from(ids,async id=>{tiles.set(id,await decode(id));}),
    ...finer.map(async patch=>{detail.set(patch.id,await decode(patch.id));})]);
  function cell(x:number,y:number){
    x=(x+21600)%21600;y=clamp(y,0,10799);
    return (tiles.get(Math.floor(y/600)*36+Math.floor(x/600))?.[(y%600)*600+x%600]??-64)*8;
  }
  return (location:GeoPoint)=>{
    const x=wrap(location.lon+180)*60-.5, y=clamp((90-location.lat)*60-.5,0,10799);
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
    const base=(cell(i,j)*(1-u)+cell(i+1,j)*u)*(1-v)+(cell(i,j+1)*(1-u)+cell(i+1,j+1)*u)*v;
    for(const patch of finer){
      const [w,s,e,n]=patch.bounds;
      if(location.lon<=w||location.lon>=e||location.lat<=s||location.lat>=n)continue;
      const px=clamp((location.lon-w)/(e-w)*600-.5,0,598.9999),py=clamp((n-location.lat)/(n-s)*600-.5,0,598.9999);
      const ix=Math.floor(px),iy=Math.floor(py),fx=px-ix,fy=py-iy,k=iy*600+ix, a=detail.get(patch.id)!;
      const high=4*((a[k]*(1-fx)+a[k+1]*fx)*(1-fy)+(a[k+600]*(1-fx)+a[k+601]*fx)*fy);
      const weight=clamp(Math.min(px,py,599-px,599-py)/18);
      return base+(high-base)*weight;
    }
    return base;
  };
}
