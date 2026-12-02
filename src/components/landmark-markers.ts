import {Marker,type Map} from 'maplibre-gl';
import {landmarkArtwork,landmarkProfiles,type LandmarkProfile} from '@/lib/forest/landmarks/registry';

export function installLandmarkMarkers(map:Map,selected:string|null,onSelect:(site:LandmarkProfile)=>void){
  const items=landmarkProfiles.map(site=>{
    const button=document.createElement('button');
    button.className='landmark-pin';button.type='button';button.setAttribute('aria-label','Preview '+site.name);
    button.setAttribute('aria-pressed',String(site.id===selected));
    const image=document.createElement('img');image.src=landmarkArtwork(site.id,true);image.alt='';image.loading='lazy';
    const label=document.createElement('span');label.textContent=site.name;
    button.append(image,label);
    const marker=new Marker({element:button,anchor:'center'}).setLngLat([site.lon,site.lat]).addTo(map);
    button.addEventListener('click',event=>{event.stopPropagation();onSelect(site);});
    return {site,button,marker};
  });
  const prioritized=[...items].sort((a,b)=>Number(b.site.id===selected)-Number(a.site.id===selected));
  const distribute=()=>{
    const positions:{x:number;y:number}[]=[];
    for(const {site,button} of prioritized){
      const p=map.project([site.lon,site.lat]);
      const collide=positions.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<86);
      button.style.display=collide?'none':'';
      if(!collide)positions.push(p);
    }
  };
  distribute();map.on('moveend',distribute);map.on('resize',distribute);
  return ()=>{map.off('moveend',distribute);map.off('resize',distribute);items.forEach(item=>item.marker.remove());};
}
