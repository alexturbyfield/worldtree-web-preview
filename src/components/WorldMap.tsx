'use client';
import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import type { Map as MapType } from 'maplibre-gl';
import type {LandmarkProfile} from '@/lib/forest/landmarks/registry';
import {installLandmarkMarkers} from './landmark-markers';
import GroundLayers,{growthColors,type GroundLayer} from './GroundLayers';
import {mossRichEcoregions,patchyGrowthBiomes,lichenGrowthBiomes} from '@/lib/forest/surface-growth';
import { biomeColors } from '@/lib/geography';
import { catalog, places, type Place } from '@/lib/catalog';
import { lookupMappedSandscape, mappedSandscapeFootprints, osmCopyright } from '@/lib/mapped-sandscapes';

export default function WorldMap({ selected, onSelect, overlay, coverage, streets, landmarks, selectedLandmark, onLandmark }: {landmarks:boolean;selectedLandmark:string|null;onLandmark:(site:LandmarkProfile)=>void;selected:Place;onSelect:(p:Place)=>void;overlay:boolean;coverage:boolean;streets:boolean}) {
  const root=useRef<HTMLDivElement>(null), map=useRef<MapType|null>(null), marker=useRef<maplibregl.Marker|null>(null);
  const callback=useRef(onSelect),landmarkCallback=useRef(onLandmark);
  const [groundLayer,setGroundLayer]=useState<GroundLayer>('trees');
  const [ready,setReady]=useState<MapType|null>(null), [error,setError]=useState('');
  useEffect(()=>{callback.current=onSelect;landmarkCallback.current=onLandmark;},[onSelect,onLandmark]);
  useEffect(()=>{
    if(!root.current)return;
    let m:MapType;
    try {
      maplibregl.setWorkerUrl('/maplibre-worker.mjs');
      m=new maplibregl.Map({container:root.current,center:[-118,42],zoom:2.5,minZoom:0.5,maxZoom:16,attributionControl:false,renderWorldCopies:true,style:{version:8,sources:{land:{type:'geojson',data:'/data/world_land.geojson'},ecoregions:{type:'geojson',data:'/data/v08/ecoregions.geojson'},streets:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'},coverage:{type:'geojson',data:{type:'FeatureCollection',features:catalog.map(r=>({type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[[[r.bounds.west,r.bounds.south],[r.bounds.east,r.bounds.south],[r.bounds.east,r.bounds.north],[r.bounds.west,r.bounds.north],[r.bounds.west,r.bounds.south]]]}}))}}},layers:[{id:'ocean',type:'background',paint:{'background-color':'#dce9e9'}},{id:'land',type:'fill',source:'land',paint:{'fill-color':'#e3e6d8'}},{id:'coast',type:'line',source:'land',paint:{'line-color':'#adbfb4','line-width':0.6}},{id:'streets',type:'raster',source:'streets',minzoom:4,paint:{'raster-opacity':0.72}},{id:'ecoregions',type:'fill',source:'ecoregions',paint:{'fill-color':['match',['get','BIOME_NUM'],...Object.entries(biomeColors).flatMap(([k,v])=>[Number(k),v]),'#d8ded9'] as unknown as maplibregl.ExpressionSpecification,'fill-opacity':0.63}},{id:'boundaries',type:'line',source:'ecoregions',paint:{'line-color':'#335c47','line-width':['interpolate',['linear'],['zoom'],1,0.2,7,0.8],'line-opacity':0.32}},{id:'coverage',type:'line',source:'coverage',layout:{visibility:'none'},paint:{'line-color':'#c07632','line-width':2,'line-dasharray':[3,2]}}]}});
    } catch {queueMicrotask(()=>setError('Your browser could not start the interactive map. Use the location search and presets to inspect trees.'));return;}
    map.current=m;
    m.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-right');
    m.addControl(new maplibregl.AttributionControl({compact:true,customAttribution:'<a href="https://www.naturalearthdata.com/about/terms-of-use/">Natural Earth</a> · ESA WorldCover 2021 / modified Copernicus Sentinel data (2021), WorldCover consortium · ISRIC SoilGrids (CC BY 4.0) · <a href="https://doi.org/10.1093/biosci/bix014">RESOLVE 2017</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>'}),'bottom-right');
    m.on('load',()=>{
      m.addLayer({id:'surface-growth',type:'fill',source:'ecoregions',layout:{visibility:'none'},paint:{
        'fill-color':['match',['get','ECO_ID'],[...mossRichEcoregions,364],growthColors.rich,
          ['match',['get','BIOME_NUM'],[...patchyGrowthBiomes],growthColors.patchy,
            [...lichenGrowthBiomes],growthColors.lichen,'rgba(0,0,0,0)']],
        'fill-opacity':.80,
      }});
      m.addSource('sandscapes',{type:'geojson',data:mappedSandscapeFootprints,attribution:`<a href="${osmCopyright}">© OpenStreetMap contributors</a>`});
      m.addLayer({id:'sandscapes',type:'fill',source:'sandscapes',minzoom:7,paint:{
        'fill-color':['match',['get','kind'],'shingle-beach','#a69382','sandy-beach','#f5d6a0','#e4b06c'],
        'fill-opacity':.78,'fill-outline-color':'#9c703d',
      }});
      setReady(m);
    });
    m.on('error',e=>{ if (e.error?.message?.includes('ecoregions.geojson')) setError('Ecoregion overlay could not load. Coordinate lookup is available independently.'); });
    m.on('click',e=>callback.current({name:'Selected location',lat:Math.max(-90,Math.min(90,e.lngLat.lat)),lon:((e.lngLat.lng+180)%360+360)%360-180}));
    const pin=document.createElement('div');pin.className='map-pin';pin.setAttribute('aria-hidden','true');pin.style.pointerEvents='none';pin.innerHTML='<span></span>';
    marker.current=new maplibregl.Marker({element:pin}).setLngLat([places[0].lon,places[0].lat]).addTo(m);
    const observer=new ResizeObserver(()=>m.resize());observer.observe(root.current);
    return ()=>{observer.disconnect();m.remove();map.current=null;};
  },[]);
  useEffect(()=>{if(!map.current)return;marker.current?.setLngLat([selected.lon,selected.lat]);map.current.flyTo({center:[selected.lon,Math.max(-85,Math.min(85,selected.lat))],zoom:Math.max(map.current.getZoom(),lookupMappedSandscape(selected.lat,selected.lon)?12:4.7),duration:850,essential:false});},[selected]);
  useEffect(()=>ready&&landmarks?installLandmarkMarkers(ready,selectedLandmark,site=>landmarkCallback.current(site)):undefined,[ready,landmarks,selectedLandmark]);
  useEffect(()=>{ready?.setLayoutProperty('sandscapes','visibility',groundLayer==='trees'?'visible':'none');},[groundLayer,ready]);
  useEffect(()=>{ready?.setLayoutProperty('surface-growth','visibility',groundLayer==='growth'?'visible':'none');},[groundLayer,ready]);
  useEffect(()=>{if(!ready||!map.current)return;for(const id of ['ecoregions','boundaries'])map.current.setLayoutProperty(id,'visibility',groundLayer==='trees'&&(overlay||coverage)?'visible':'none');map.current.setPaintProperty('ecoregions','fill-color',coverage?['match',['get','coverageEvidence'],'verified_ecoregion','#184b3a','documented_regional_range','#4c8865','biome_realm_fallback','#d6b767','#a5acaf']:['match',['get','BIOME_NUM'],...Object.entries(biomeColors).flatMap(([k,v])=>[Number(k),v]),'#d8ded9'] as unknown as maplibregl.ExpressionSpecification);map.current.setLayoutProperty('coverage','visibility',coverage&&groundLayer==='trees'?'visible':'none');map.current.setLayoutProperty('streets','visibility',streets?'visible':'none');},[overlay,coverage,streets,ready,groundLayer]);
  return <><div className="map-wrap"><div className="map-canvas" ref={root} aria-label="Interactive world map. Tap to inspect a location."/><div className="map-caption"><span className="live-dot"/> {groundLayer==='growth'?'MOSS & LICHEN · HABITAT':groundLayer!=='trees'?'GROUND · SEATTLE DEMO':coverage?'EVIDENCE · AUDIT POINTS':overlay?'ECOREGIONS · RESOLVE 2017':'GEOGRAPHIC EXPLORER'}</div><button className="world-button" onClick={()=>map.current?.flyTo({center:[5,20],zoom:0.8,duration:900})} aria-label="Show whole world">◎ <span>World view</span></button><div className="map-hint">Tap anywhere to explore · drag to pan · pinch to zoom</div>{error&&<div className="map-error" role="alert">{error}</div>}</div>{ready&&<GroundLayers map={ready} selected={selected} layer={groundLayer} onLayer={setGroundLayer}/>}</>;
}
