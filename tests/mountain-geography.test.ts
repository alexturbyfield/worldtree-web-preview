import assert from 'node:assert/strict';
import {test} from 'node:test';
import {angularHeight,destination,inverse,nearestFootprint,mountainMode,type MountainFeature,type MountainAtlas} from '../src/lib/forest/mountain-geography';
import {buildMountainView,rangeLimit} from '../src/lib/forest/mountain-view';

const strip:MountainFeature={id:'ridge',name:'Test ridge',centerLat:0,centerLon:10,maxElevationMeters:4000,
  meanElevationMeters:1500,bounds:[0,-1,20,1],footprint:[[[0,-1],[20,-1],[20,1],[0,1],[0,-1]]]};
const atlas:MountainAtlas={tiles:[],ranges:[],peaks:[]};
const input={lat:0,lon:0,seed:'29',elevation:null,month:7,weather:'original',moisture:.45,biome:4};

test('Seattle landmark bearing and scale use the spherical observer horizon',()=>{
  const p={lat:47.6062,lon:-122.3321},rainier={lat:46.851667,lon:-121.760278};
  const ray=inverse(p,rainier);
  assert.ok(ray.distanceKm>93&&ray.distanceKm<96&&ray.bearingDegrees>152&&ray.bearingDegrees<154);
  assert.ok(angularHeight(ray.distanceKm,4389,42)>2&&angularHeight(ray.distanceKm,4389,42)<2.4);
  assert.ok(angularHeight(80,270,2)<0);
  assert.ok(angularHeight(8,2600,100)>8*angularHeight(80,2600,100));
  assert.ok(angularHeight(8,2600,2100)<angularHeight(8,2600,100));
});
test('range edges, interiors, holes and date-line bearings are local',()=>{
  assert.ok(nearestFootprint({lat:0,lon:-.1},strip).distanceKm<12);
  assert.equal(nearestFootprint({lat:0,lon:19.8},strip).distanceKm,0);
  const hollow={...strip,footprint:[...strip.footprint,[[9,-.2],[11,-.2],[11,.2],[9,.2],[9,-.2]] as [number,number][]]};
  assert.equal(nearestFootprint({lat:0,lon:10},hollow).inside,false);
  for(const lat of [-78,1,77,89.9]){
    const p={lat,lon:179.999},q=destination(p,93,82),v=inverse(p,q);
    assert.ok(Math.abs(v.distanceKm-82)<1e-7&&Math.abs(v.bearingDegrees-93)<1e-7);
  }
});
test('flat ground stays open, summit interiors can descend on all sides',()=>{
  assert.equal(buildMountainView(input,{...atlas,ranges:[strip]},()=>1900,true).indices.length,0);
  const summit=buildMountainView(input,atlas,p=>2300*Math.exp(-Math.hypot(p.lat,p.lon)*14),true);
  assert.ok(summit.indices.length>0&&summit.features.some(f=>f.inside&&f.angularHeightDegrees<0));
});
test('fog limits reach and a closer ridge can hide a mapped peak',()=>{
  const peak={id:'p',name:'Landmark',centerLat:0,centerLon:.35,maxElevationMeters:2100};
  const near={...atlas,peaks:[peak]};
  const peakField=(lon:number,lat:number)=>2100*Math.exp(-((lon-.35)**2+lat**2)*1400);
  const clear=buildMountainView(input,near,p=>peakField(p.lon,p.lat),true);
  assert.ok(clear.features.some(f=>f.id==='p'));
  const hidden=buildMountainView(input,near,p=>Math.max(peakField(p.lon,p.lat),1700*Math.exp(-((p.lon-.13)**2)*2000)),true);
  assert.equal(hidden.features.some(f=>f.id==='p'),false);
  assert.ok(rangeLimit('fog')<20);
  assert.equal(buildMountainView({...input,weather:'fog'},near,p=>peakField(p.lon,p.lat),true).features.some(f=>f.id==='p'),false);
});
test('protected references and ordinary encounters choose their respective defaults',()=>{
  const q=new URLSearchParams('encounter=1');
  assert.equal(mountainMode(q,false),'on');assert.equal(mountainMode(q,true),'off');
  q.set('mountains','on');assert.equal(mountainMode(q,true),'on');
});
test('a visible upper flank identifies a landmark even when it screens the summit point',()=>{
  const peak={id:'landmark',name:'Test massif',centerLat:0,centerLon:.2,maxElevationMeters:2000,source:'fixture'};
  const upperFace=(lon:number,lat:number)=>Math.max(
    2000*Math.exp(-((lon-.2)**2+lat**2)*2400),
    2070*Math.exp(-((lon-.19)**2+lat**2)*5000));
  const view=buildMountainView(input,{...atlas,peaks:[peak]},p=>upperFace(p.lon,p.lat),true);
  assert.equal(view.features.find(f=>f.id===peak.id)?.summitScreened,true);
});
