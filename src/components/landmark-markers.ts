import {Marker,Popup,type Map} from 'maplibre-gl';
import {landmarkArtwork,landmarkProfiles,landmarkUrl} from '@/lib/forest/landmarks/registry';

export function installLandmarkMarkers(map:Map,selected?:string|null){
  let open:Popup|undefined;
  const items=landmarkProfiles.map(site=>{
    const button=document.createElement('button');
    button.className='landmark-pin';button.type='button';button.setAttribute('aria-label','Preview '+site.name);
    const image=document.createElement('img');image.src=landmarkArtwork(site.id,true);image.alt='';image.loading='lazy';
    const label=document.createElement('span');label.textContent=site.name;
    button.append(image,label);
    const marker=new Marker({element:button,anchor:'center'}).setLngLat([site.lon,site.lat]).addTo(map);
    function preview(){
      open?.remove();
      const card=document.createElement('article');card.className='landmark-map-card';
      const preview=document.createElement('img');preview.src=landmarkArtwork(site.id);preview.alt='Wildloom rendering of '+site.name;preview.loading='lazy';
      const title=document.createElement('strong');title.textContent=site.name;
      const description=document.createElement('small');description.textContent=site.region;
      const link=document.createElement('a');link.href=landmarkUrl(site);link.textContent='Enter landmark →';
      card.append(preview,title,description,link);
      open=new Popup({offset:28,maxWidth:'260px',closeOnClick:true}).setLngLat([site.lon,site.lat]).setDOMContent(card).addTo(map);
    }
    button.addEventListener('click',event=>{event.stopPropagation();preview();});
    if(site.id===selected)preview();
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
  return ()=>{map.off('moveend',distribute);map.off('resize',distribute);open?.remove();items.forEach(item=>item.marker.remove());};
}
