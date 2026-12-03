// Exposure, environment and sun are multipliers of the authored scene lighting.
export const hdrControls = {
  exposure:['Exposure',.25,3], strength:['Bloom strength',0,2], threshold:['Bloom threshold',.1,5],
  radius:['Bloom radius',0,2], knee:['Bloom soft knee',0,1], environment:['Environment lighting',0,3],
  sun:['Sun intensity',0,3], transmission:['Foliage transmission',0,3], scattering:['Atmospheric scattering',0,3],
} as const;
type Numeric = keyof typeof hdrControls;
export type HDRProfile = Record<Numeric,number> & {operator:'aces'|'agx'; bloom:boolean};
export const candidates:Record<'natural'|'painterly'|'golden',HDRProfile>={
 natural:{operator:'aces',bloom:true,exposure:1,strength:.32,threshold:1.08,radius:.88,knee:.38,environment:.55,sun:1,transmission:.85,scattering:1},
 painterly:{operator:'aces',bloom:true,exposure:1.04,strength:.50,threshold:.96,radius:1.15,knee:.46,environment:.69,sun:1.12,transmission:1.2,scattering:1.16},
 golden:{operator:'aces',bloom:true,exposure:1.02,strength:.58,threshold:1.1,radius:1.35,knee:.38,environment:.45,sun:1.32,transmission:1.45,scattering:1.35},
};
export type HDRLayers={hdr?:Partial<HDRProfile>;timeLighting?:Record<string,Partial<HDRProfile>>};
export function hdrProfile(search:string,profile?:HDRLayers):HDRProfile{
 const q=new URLSearchParams(search),style=q.get('lightingStyle');
 const settings={...candidates[style==='painterly'||style==='golden'?style:'natural'],...profile?.hdr,...profile?.timeLighting?.[q.get('timeOfDay')||'original']};
 for(const key of Object.keys(hdrControls) as Numeric[]){
  const raw=q.get('hdr_'+key),value=raw===null?settings[key]:Number(raw);
  const [,min,max]=hdrControls[key];settings[key]=Number.isFinite(value)?Math.max(min,Math.min(max,value)):candidates.natural[key];
 }
 const op=q.get('hdr_operator');if(op==='aces'||op==='agx')settings.operator=op;
 if(q.has('hdr_bloom'))settings.bloom=q.get('hdr_bloom')!=='0';
 return settings;
}
