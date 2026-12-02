'use client';
import {useEffect,useState} from 'react';
import type {Map as MapType} from 'maplibre-gl';
import {landClass,soilValue,type LandGrid,type SoilGrid} from '@/lib/ground';
import type {Place} from '@/lib/catalog';
import manifest from '../../public/data/ground-v1/manifest.json';
export type GroundLayer='trees'|'growth'|'land'|'soil';
export const growthColors={rich:'#246047',patchy:'#93a85e',lichen:'#887aab'};
let data:Promise<[LandGrid,SoilGrid]>|undefined;
export default function GroundLayers({map,selected,layer,onLayer}:{map:MapType;selected:Place;layer:GroundLayer;onLayer:(v:GroundLayer)=>void}){
 const [grids,setGrids]=useState<[LandGrid,SoilGrid]|null>(null),[error,setError]=useState('');
 useEffect(()=>{if(layer!=='land'&&layer!=='soil')return;let active=true;data??=Promise.all(['land','soil'].map(p=>fetch('/data/ground-v1/'+p+'.json').then(r=>{if(!r.ok)throw Error('Regional data unavailable');return r.json();}))) as Promise<[LandGrid,SoilGrid]>;data.then(g=>{if(active)setGrids(g);}).catch(()=>{data=undefined;if(active)setError('Regional data unavailable. Re-select the layer to retry.');});return()=>{active=false};},[layer]);
 useEffect(()=>{const [w,s,e,n]=manifest.bounds;for(const id of ['land','soil']){if(!map.getSource('ground-'+id))map.addSource('ground-'+id,{type:'image',url:'/data/ground-v1/'+id+'.png',coordinates:[[w,n],[e,n],[e,s],[w,s]]});if(!map.getLayer('ground-'+id))map.addLayer({id:'ground-'+id,type:'raster',source:'ground-'+id,minzoom:8,paint:{'raster-resampling':'nearest','raster-fade-duration':0}});map.setLayoutProperty('ground-'+id,'visibility',layer===id?'visible':'none');}return()=>{};},[map,layer]);
 const code=grids?landClass(grids[0],selected.lat,selected.lon):null,classes=manifest.land.classes as Record<string,string[]>,label=code?classes[String(code)]?.[0]:null;
 return <section className="ground-layers" style={{background:'#f7f9f3',padding:'12px 16px',borderTop:'1px solid #dfe5dc',fontSize:13}} aria-label="Ground layers">
 <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}><strong>Map layers</strong>{(Object.entries({trees:'Trees',growth:'Moss & lichen',land:'Land cover',soil:'Soil'}) as [GroundLayer,string][]).map(([id,label])=><button key={id} aria-pressed={layer===id} onClick={()=>onLayer(id)} style={{padding:'6px 12px',border:'1px solid #adb8a4',borderRadius:6,background:layer===id?'#dce6d3':'white'}}>{label}</button>)}<button onClick={()=>map.fitBounds([[manifest.bounds[0],manifest.bounds[1]],[manifest.bounds[2],manifest.bounds[3]]],{padding:25,duration:700})}>Zoom to Seattle demo</button></div>
 {layer==='growth'&&<>
  <p>Habitat potential inferred from RESOLVE ecoregions. Local moss and lichen cover is unmeasured.</p>
  <div style={{display:'flex',gap:12,flexWrap:'wrap'}}>{Object.entries({'Moss-rich forests':growthColors.rich,'Patchy moss and lichen':growthColors.patchy,'Cold habitats with lichen':growthColors.lichen}).map(([label,color])=><span key={label}><i style={{display:'inline-block',width:12,height:12,background:color,marginRight:4}}/>{label}</span>)}</div>
 </>}
 {(layer==='land'||layer==='soil')&&<><p><b>{layer==='land'?'ESA WorldCover 2021 · 10 m source':'SoilGrids 2.0 · 250 m predictions · 0–5 cm'}</b> · Seattle subset only; zoom ≥8. {selected.lat.toFixed(5)}, {selected.lon.toFixed(5)}</p>
 <div style={{display:'flex',gap:12,flexWrap:'wrap'}}>{layer==='land'?Object.entries(classes).map(([key,[name,color]])=><span key={key}><i style={{display:'inline-block',width:12,height:12,background:color,marginRight:4}}/>{name}</span>):<span style={{background:'linear-gradient(90deg,#ede4cd,#7a5336)',padding:6,color:'#182c24'}}>Sand: 0% → 100% · transparent = no prediction</span>}</div>
 <p role="status">{error||(!grids?'Loading regional source data…':label?`Land-cover class at selected source pixel: ${label}`:'No regional land-cover data at this location. Outside demo coverage or no data.')}</p>
 {grids&&<><div style={{display:'flex',gap:16,flexWrap:'wrap'}}>{['sand','silt','clay','soc'].map(p=>{const v=soilValue(grids[1],p,selected.lat,selected.lon),lo=soilValue(grids[1],p,selected.lat,selected.lon,'Q05'),hi=soilValue(grids[1],p,selected.lat,selected.lon,'Q95');return <span key={p}><b>{p==='soc'?'Organic carbon':p}: </b>{v===null?'Unavailable':v.toFixed(1)+(p==='soc'?' g/kg':'%')}{v!==null&&<small> · {lo!==null&&hi!==null?`90% interval ${lo.toFixed(1)}–${hi.toFixed(1)}`:'interval unavailable'}</small>}</span>})}</div><p>Texture class: not derived in Phase 1; independently predicted fractions may not sum exactly to 100%.</p></>}
 <p>Grass / shrub / tree / moss fractions: unavailable (Copernicus LC100 2015–2019 not imported). Categorical tree cover is not a fractional estimate or a species identification.</p>
 <details><summary>Source dates, uncertainty & limits</summary><p>WorldCover: 2021 v200; input-quality layer not imported. SoilGrids: 2.0 rolling model release, not a dated field observation; Q05–Q95 intervals where available. Retrieved {manifest.retrieved.slice(0,10)}. Soil display: sand only; nearest-neighbour reprojection, no added resolution.</p><p>CC BY 4.0 · <a href="https://esa-worldcover.org/en/data-access">ESA WorldCover</a> · <a href="https://isric.org/explore/soilgrids/">ISRIC</a>. Ground observations and soil predictions do not change ecological tree suitability.</p><a href="/data/ground-v1/manifest.json">Regional provenance</a></details></>}
 </section>;
}
