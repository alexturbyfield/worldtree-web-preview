import {hdrControls,type HDRProfile} from '@/lib/forest/hdr-profile';

export function HdrLightingControls({profile,search}:{profile:HDRProfile;search:string}){
 const query=new URLSearchParams(search);
 function applyStyle(style:string){
   const url=new URL(location.href);
   for(const key of [...url.searchParams.keys()])if(key.startsWith('hdr_'))url.searchParams.delete(key);
   url.searchParams.set('lightingStyle',style);
   if(style==='golden')url.searchParams.set('timeOfDay','sunset');
   if(url.searchParams.get('lightEffects')==='original')url.searchParams.set('lightEffects','both');
   location.assign(url);
 }
 return <details><summary>Lighting studio</summary>
  <label>Lighting preset<select defaultValue={query.get('lightingStyle')??'natural'} onChange={e=>applyStyle(e.target.value)}>
    <option value="natural">Natural cinematic</option><option value="painterly">Painterly luminous</option><option value="golden">Dramatic golden hour</option>
  </select></label>
  <form onSubmit={e=>{
    e.preventDefault();const url=new URL(location.href);
    for(const [key,value] of new FormData(e.currentTarget))url.searchParams.set('hdr_'+key,String(value));
    url.searchParams.set('hdr_bloom',e.currentTarget.querySelector<HTMLInputElement>('[name=bloom]')?.checked?'1':'0');
    if(url.searchParams.get('hdr_bloom')==='1'){
      const fx=url.searchParams.get('lightEffects');
      if(fx==='original'||fx==='volumetric'||!fx)url.searchParams.set('lightEffects',fx==='original'?'bloom':'both');
    }
    location.assign(url);
  }}>
    <label>Lighting quality<select name="quality" defaultValue={query.get('hdr_quality')??'auto'}><option value="auto">Automatic</option><option value="mobile">Mobile</option><option value="desktop">Desktop</option></select></label>
    <label>Output<select name="view" defaultValue={query.get('hdr_view')??'final'}><option value="final">Final composite</option><option value="luminance">HDR luminance (log scale)</option><option value="over">Luminance above 1</option><option value="bloom">Bloom only</option></select></label>
    <label>Tone mapping<select name="operator" defaultValue={profile.operator}><option value="aces">ACES Filmic</option><option value="agx">AgX</option></select></label>
    <label><input type="checkbox" name="bloom" defaultChecked={profile.bloom}/> Enable bloom</label>
    {Object.entries(hdrControls).map(([key,[label,min,max]])=><label key={key}>{label}<input name={key} type="number" min={min} max={max} step=".01" required defaultValue={profile[key as keyof typeof hdrControls]}/></label>)}
    <button>Apply lighting</button>
  </form></details>;
}
