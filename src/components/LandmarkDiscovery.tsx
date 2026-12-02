'use client';

import {useState} from 'react';
import Link from 'next/link';
import {geographicRelation,landmarkArtwork,landmarkProfiles,landmarkUrl} from '@/lib/forest/landmarks/registry';

export default function LandmarkDiscovery({point,active,heading}:{point:{lat:number;lon:number};active?:string;heading?:number}){
  const [show,setShow]=useState(true);
  const nearby=landmarkProfiles.filter(site=>site.id!==active)
    .map(site=>({site,...geographicRelation(point,site)}))
    .filter(({site,km})=>km<=site.visibilityKm).sort((a,b)=>a.km-b.km).slice(0,2);
  if(!nearby.length)return null;
  return <div className="landmark-discovery">
    <button type="button" aria-pressed={!show} onClick={()=>setShow(value=>!value)}>{show?'Hide nearby landmarks':'Show nearby landmarks'}</button>
    {show&&nearby.map(({site,km,bearing})=>{
      const relative=heading===undefined?undefined:(bearing-heading+540)%360-180;
      const direction=['N','NE','E','SE','S','SW','W','NW'][Math.round(bearing/45)%8];
      const turn=relative===undefined||Math.abs(relative)<20?'↑':relative<0?'←':'→';
      return <Link className="landmark-discovery-link" key={site.id} href={landmarkUrl(site)}>
        <img src={landmarkArtwork(site.id,true)} alt="" width="44" height="44" loading="lazy"/>
        <span><b>{site.name}</b><small>{turn} {direction} · {km<1?Math.round(km*1000)+' m':km.toFixed(1)+' km'} · Travel</small></span>
      </Link>;
    })}
  </div>;
}
