'use client';
import {automaticModeSuffix,artHabitat} from '@/lib/forest/bounded-resolver';
import {landmarkById,landmarkMapUrl,landmarkUrl} from '@/lib/forest/landmarks/registry';
import MountainControls from './MountainControls';
import {mountainMode} from '@/lib/forest/mountain-geography';
import type {MountainReport} from '@/lib/forest/mountain-view';
import MaterialWorkbench from './MaterialWorkbench';
import EnvironmentReferencePanel from './EnvironmentReferencePanel';
import {HdrLightingControls} from "./HdrLightingControls";
import {hdrProfile} from "@/lib/forest/hdr-profile";
import {environmentById,resolveEnvironmentSelection,mergeEnvironmentSearch,exportEnvironmentScene} from '@/lib/forest/environment-registry';
import LandCoverCandidates from './LandCoverCandidates';
import {useEffect,useMemo,useState} from 'react';
import {useSearchParams} from 'next/navigation';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {composeEncounter} from '@/lib/forest/encounter';
import {createSceneRecipe} from '@/lib/forest/recipe';
import {parseSceneQuery,sceneQuery,type SceneQuery} from '@/lib/forest/query';
import {resolveVegetation,taxa} from '@/lib/vegetation';
import {georgiaCanopyCount,isGeorgiaPiedmont,isGeorgiaPine,planGeorgiaPineStand} from '@/lib/forest/georgia-pine-stand';
import {hashSeed} from '@/lib/forest/random';
import {readTimeOfDay,timeOfDayOptions} from '@/lib/forest/time-of-day';
import {readSeason,seasons} from '@/lib/forest/season';
import {allowsSnow,readWeather,weatherOptions} from '@/lib/forest/weather-settings';
import {readWaterfront,waterfrontOptions} from '@/lib/forest/waterfront-settings';
import {mappedSandscapeForScene,osmCopyright} from '@/lib/mapped-sandscapes';
import {openTreeCount,openTreeLimit} from '@/lib/forest/open-tree-policy';
import {readLightingEffects,lightingEffectOptions} from '@/lib/forest/scene-lighting';
import type {EcoProperties} from '@/lib/geography';
import type {BotanicalArea} from '@/lib/global-types';
const ForestCanvas=dynamic(()=>import('./ForestCanvas'),{ssr:false,loading:()=> <div className="forest-stage forest-loading">Preparing the 3D engine…</div>});
const georgiaPineTaxa=taxa.filter(taxon=>isGeorgiaPine(taxon.scientificName));
export default function ForestExplorer({approvedSceneStudies}:{approvedSceneStudies:Readonly<Record<string,string>>}){
  const params=useSearchParams();
  const parsed=useMemo(()=>{try{
    const site=landmarkById(params.get('landmark'));
    const request=new URLSearchParams(params.toString());
    if(site&&!params.has('lat')&&!params.has('lon')){
      for(const [key,value] of new URLSearchParams(landmarkUrl(site).split('?')[1]))if(!request.has(key))request.set(key,value);
    }
    return {value:parseSceneQuery(request),error:''};
  }catch(e){return {value:null,error:(e as Error).message};}},[params]);
  if(!parsed.value)return <main className="forest-invalid"><Link href="/">← Back to map</Link><h1>Choose a location first</h1><p role="alert">{parsed.error}</p><EnvironmentReferencePanel selection={null}/></main>;
  return <SceneSession key={`${parsed.value.lat}:${parsed.value.lon}:${params.get("referenceScene")??params.get('landmark')??""}`} initial={parsed.value} approvedSceneStudies={approvedSceneStudies}/>;
}
function SceneSession({initial,approvedSceneStudies}:{initial:SceneQuery;approvedSceneStudies:Readonly<Record<string,string>>}){
  const encounterParams=useSearchParams(),encounter=encounterParams.get('encounter')==='1',inspection=encounterParams.get('camera')==='inspection';
  const timeOfDay=readTimeOfDay(encounterParams.toString());
  const applyPresentation=(setting:'season'|'timeOfDay'|'weather'|'waterfront'|'lightEffects'|'mountains'|'cameraHeading'|'pineShare',value:string)=>{
    const url=new URL(window.location.href);
    if((value==='original'&&setting!=='lightEffects')||(setting==='season'&&value==='auto'))url.searchParams.delete(setting);
    else url.searchParams.set(setting,value);
    if(setting==='lightEffects')url.searchParams.delete('hdr_bloom');
    window.location.assign(url);
  };
  useEffect(()=>{if(process.env.NODE_ENV==='production'&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).then(reg=>reg.active?.postMessage({type:'CACHE_ASSETS',urls:performance.getEntriesByType('resource').map(r=>r.name)})).catch(()=>{});},[]);
  const [query,setQuery]=useState(initial),[draftSeed,setDraftSeed]=useState(initial.seed),[draftDensity,setDraftDensity]=useState(initial.density),[draftStructure,setDraftStructure]=useState(initial.structureSeed??'grove-1'),[draftAppearance,setDraftAppearance]=useState(initial.appearanceSeed??'pigment-1');
  const [geo,setGeo]=useState<{region:EcoProperties|null;botanicalArea:BotanicalArea|null;error:string;rangeWarning:string}|null>(null);
  const [selected,setSelected]=useState<number|null>(null),[focus,setFocus]=useState<{index:number;revision:number}|null>(null),[notice,setNotice]=useState('');
  useEffect(()=>{const w=new Worker('/geo-worker.js');w.onmessage=({data})=>setGeo({region:data.region??null,botanicalArea:data.botanicalArea??null,error:data.error??'',rangeWarning:data.rangeWarning??''});w.onerror=()=>setGeo({region:null,botanicalArea:null,error:'Geographic lookup failed. No tree species have been inferred.',rangeWarning:''});w.postMessage({id:1,lat:initial.lat,lon:initial.lon});return()=>w.terminate();},[initial.lat,initial.lon]);
  const profile=useMemo(()=>{
    if(!geo)return null;
    const input={lat:query.lat,lon:query.lon,geography:geo.region,botanicalArea:geo.botanicalArea,
      habitat:artHabitat(query.habitat,geo.region?.BIOME_NUM,encounterParams.toString()) as SceneQuery['habitat'],
      seed:query.structureSeed??'grove-1',environment:query.environment};
    const search=encounterParams.toString();
    const route=resolveEnvironmentSelection({location:query,ecoregion:geo.region,habitat:input.habitat,
      botanicalArea:geo.botanicalArea,renderMode:query.renderMode},search);
    const profile=resolveVegetation({...input,includeOpenHabitat:!route.checkpoint?.exactSettings,
      sandscape:mappedSandscapeForScene(query.lat,query.lon,query.habitat,search)??undefined});
    if(profile.evidenceLevel!=='documented_regional_range'||route.regional?.version!=='global-auto-v1')return profile;
    const {regional}=route;
    if(!isGeorgiaPiedmont(geo.botanicalArea?.code,geo.region?.ECO_ID,regional??undefined))return profile;
    // Check the designated pines with the same evidence rules before the seeded palette cap.
    const pines=resolveVegetation({...input,catalog:georgiaPineTaxa}).species;
    const species=[...new Map([...pines,...profile.species].map(taxon=>[taxon.id,taxon])).values()].slice(0,12);
    return {...profile,species};
  },[geo,query.lat,query.lon,query.habitat,query.structureSeed,query.environment,query.renderMode,encounterParams]);
  const recipe=useMemo(()=>{
    if(!profile)return null;
    const route=resolveEnvironmentSelection({location:profile.location,ecoregion:profile.geography,habitat:profile.habitat,renderMode:query.renderMode},encounterParams.toString());
    const worldwideEncounter=route.route.regional?.version==='global-auto-v1';
    const useStudies=!route.checkpoint?.exactSettings&&(route.vegetationCoverage==='canonical'||worldwideEncounter);
    const baseline=createSceneRecipe(profile,{...query,...(route.route.landmark?{density:0}:{}),includeRegionalOpenTrees:worldwideEncounter,approvedSceneStudies:useStudies?approvedSceneStudies:undefined});
    return encounter&&!route.route.landmark?composeEncounter(baseline,inspection?'inspection':'human'):baseline;
  },[profile,query,encounter,inspection,encounterParams,approvedSceneStudies]);
  const [viewMatches,setViewMatches]=useState(false);
  const selection=useMemo(()=>recipe?resolveEnvironmentSelection(recipe,encounterParams.toString()):null,[recipe,encounterParams]);
  const georgiaStand=useMemo(()=>recipe?planGeorgiaPineStand(recipe,selection?.route.regional,encounterParams.toString()):undefined,[recipe,selection,encounterParams]);
  const openBiome=recipe?.ecoregion?.BIOME_NUM??0,openRegion=recipe?.ecoregion?.ECO_ID??0;
  const openLandscape=openTreeLimit(openBiome,openRegion)!==undefined;
  const hasOpenCanopy=openLandscape&&recipe?.palette.some(t=>t.scientificName&&t.sources.length);
  const worldwideOpenLandscape=openLandscape&&selection?.regional?.version==='global-auto-v1';
  const openDensity=openTreeCount(draftDensity,openBiome,openRegion);
  const designedDensity=recipe?.sandscape?0:georgiaStand?georgiaCanopyCount(draftDensity):hasOpenCanopy?
    (recipe?.landCover?.length?Math.min(openDensity,6):openDensity):worldwideOpenLandscape?0:draftDensity;
  const [mountainReport,setMountainReport]=useState<MountainReport>();
  const mountainParams=new URLSearchParams(encounterParams.toString());
  const mountainSetting=mountainMode(mountainParams,!!selection?.checkpoint?.exactSettings,encounter||selection?.route.kind==='wave'||selection?.route.kind==='alpine');
  const season=readSeason(encounterParams.toString(),query.lat);
  const pinnedReference=!!selection?.requestedReference&&!!selection.checkpoint?.exactSettings;
  const referenceSeason=pinnedReference&&!encounterParams.has('month');
  const weatherContext={location:query,ecoregion:geo?.region??null};
  const weather=query.renderMode==='diagram'?'original':readWeather(encounterParams.toString(),weatherContext);
  const waterfront=query.renderMode==='diagram'?'original':readWaterfront(encounterParams.toString());
  const lightEffects=query.renderMode==='diagram'?'original':readLightingEffects(encounterParams.toString(),pinnedReference);
  const landmark=selection?.route.landmark;
  const hdr=hdrProfile(encounterParams.toString(),landmark??environmentById(selection?.route.sceneId??""));
  const availableWeather=weatherOptions.filter(option=>landmark?landmark.weather.includes(option.value):option.value!=='snow'||allowsSnow(weatherContext));
  const mappedScene=!!landmark||selection?.route.adapter==='mapped-sandscape';
  const inspectionAvailable=selection?.individualInspection??true;
  const tree=inspectionAvailable?recipe?.trees.find(t=>t.index===selected):undefined;
  const update=(next:SceneQuery)=>{setQuery(next);window.history.replaceState(null,'','/explore?'+mergeEnvironmentSearch(encounterParams.toString(),sceneQuery(next)));setNotice('');};
  const regenerate=()=>{const seed=String(hashSeed(query.seed+'|next'));setDraftSeed(seed);setSelected(null);setFocus(null);update({...query,seed,revisions:{}});};
  const regenerateTree=()=>{if(selected===null)return;const revision=query.revisions[selected]??0;if(revision>=1000){setNotice('This individual has reached its revision limit. Regenerate the scene to start a new series.');return;}update({...query,revisions:{...query.revisions,[selected]:revision+1}});};
  const download=()=>{if(!recipe||!selection)return;const exported={...selection,checkpoint:selection.checkpoint?{...selection.checkpoint,exactSettings:selection.checkpoint.exactSettings&&viewMatches}:null};
    const standComposition=georgiaStand&&{...georgiaStand,trees:georgiaStand.trees.map(({species,...placement})=>({...placement,species:species.scientificName}))};
    const blob=new Blob([JSON.stringify(exportEnvironmentScene({...recipe,...(query.renderMode!=='diagram'?{season:referenceSeason&&season.setting==='auto'?{setting:'reference'}:season}:{}),timeOfDay,weather,waterfront,lightEffects,hdr,...(standComposition?{standComposition}:{}),...(query.renderMode!=='diagram'?{mountains:mountainSetting,mountainReport}: {})},exported,window.location.href),null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`wildloom-scene-${query.seed.replace(/[^a-z0-9_-]/gi,'_')}.json`;a.click();URL.revokeObjectURL(url);setNotice('Scene recipe exported with individual seeds, design geometry and ecological evidence.');};
  return <main className="forest-app">
    <header className="forest-header"><Link className="forest-back" href={landmark?landmarkMapUrl(landmark):`/?${sceneQuery(query)}${automaticModeSuffix(encounterParams.toString())}`}>← <span>Back to map</span></Link><Link href="/" className="forest-brand">Wildloom <span>FOREST EXPLORER</span></Link><span className="preview-badge">PREVIEW <b>0.1</b></span></header>
    <div className="forest-layout"><section className="forest-view" aria-label="3D location explorer">
      {recipe?<ForestCanvas key={`${query.lat}:${query.lon}:${query.seed}:${query.density}:${query.conditional}:${encounter}:${inspection}`} recipe={recipe} landmark={landmark} onMetrics={stats=>setMountainReport(stats.mountains)} selected={inspectionAvailable?selected:null} onPick={inspectionAvailable?setSelected:()=>{}} focusRequest={inspectionAvailable?focus:null} onReferenceViewChange={setViewMatches} onDiagramFallback={()=>update({...query,renderMode:'diagram'})}/>:<div className="forest-stage forest-loading">Resolving geographic and botanical evidence…</div>}
      <div className="forest-caption"><div><span className="eyebrow">{query.lat.toFixed(4)}°, {query.lon.toFixed(4)}° · {recipe?.habitat??query.habitat}</span><h1>{landmark?.name??recipe?.sandscape?.name??geo?.region?.ECO_NAME??(geo?'No terrestrial ecoregion':'Opening location…')}</h1><p>{geo?.region?`${geo.region.BIOME_NAME} · ${geo.region.REALM}`:'Terrain is a synthetic design study, not a reconstruction of this point.'}</p></div><div className="forest-count"><b>{georgiaStand?.trees.length??recipe?.trees.length??'—'}</b><span>{georgiaStand?'DESIGNED CANOPY TREES':selection?.vegetationCoverage==='canonical'?'DESIGNED TREES':'INPUT TREE RECORDS'}</span></div></div>
      {recipe&&!landmark&&<div className={`forest-evidence-note ${recipe.trees.length||recipe.sandscape?'':'forest-empty'}`} role="status"><b>{recipe.sandscape?'Mapped landform':selection?.vegetationCoverage!=='canonical'?'Regional artistic study':recipe.trees.length?(recipe.conditionalStudy?'Conditional canopy study':recipe.evidenceLevel.replaceAll('_',' ')):'No tree palette generated'}</b><p>{selection?.vegetationCoverage!=='canonical'?'Ecological input: ':''}{(recipe.sandscape?null:geo?.error)||recipe.message}</p>{!recipe.sandscape&&geo?.rangeWarning&&<p>{geo.rangeWarning}</p>}<span>Terrain, tree dimensions and placement are procedural design values. Current vegetation is unmeasured.{selection?.vegetationCoverage!=='canonical'?' The input tree records do not enumerate all vegetation rendered by this study.':''}</span></div>}
    </section>
    <aside className="forest-sidebar" aria-label="Scene and tree controls">{!landmark&&<EnvironmentReferencePanel selection={selection} viewMatches={viewMatches}/>}{landmark&&<section className="forest-controls"><h2>{landmark.name}</h2><p>{landmark.season}</p><p>{landmark.confidence}</p><Link href={landmarkUrl(landmark)}>Reset hero composition</Link> · <Link href="/landmarks">Landmark gallery</Link></section>}
    {georgiaStand&&<section className="forest-controls" data-testid="georgia-canopy-mix">
      <h2>Canopy mix</h2>
      <form onSubmit={event=>{event.preventDefault();const share=new FormData(event.currentTarget).get('pineShare');if(typeof share==='string')applyPresentation('pineShare',share);}}>
        <label>Target pine share (%)<input name="pineShare" type="number" min="0" max="100" step="1" required defaultValue={georgiaStand.pineShare}/></label>
        <button type="submit">Apply pine share</button>
      </form>
      <p>Canopy trees grow in seeded groves and hardwood patches around the opening. These are design counts.</p>
      {georgiaStand.ranking.length>0&&<ol aria-label="Canopy trees by species">{georgiaStand.ranking.map(species=><li key={species.id}>{species.name} · {species.count} ({Math.round(species.count*100/georgiaStand.trees.length)}%)</li>)}</ol>}
    </section>}
    <section className="forest-controls"><div className="eyebrow">YOUR FIELD STUDY</div><h2>Shape the scene</h2>{geo?.region&&[364,57,473].includes(geo.region.ECO_ID)&&<p><Link href={`/explore?${sceneQuery(query)}`}>Existing forest</Link> · <Link href={`/explore?${sceneQuery(query)}&encounter=1&camera=human`}>Encounter camera</Link> · <Link href={`/explore?${sceneQuery(query)}&encounter=1&camera=inspection`}>Elevated inspection</Link></p>}<Link className="atelier-link" href="/lab">Open the Tree Atelier ↗</Link>{query.renderMode!=='diagram'&&<label>Season<select aria-label="Season" value={season.setting} onChange={event=>applyPresentation('season',event.target.value)}><option value="auto">{referenceSeason?'Reference season':'Local calendar'}</option>{seasons.map(s=><option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}</select></label>}<label>Time of day<select aria-label="Time of day" value={timeOfDay} onChange={event=>applyPresentation('timeOfDay',event.target.value)}>{timeOfDayOptions.map(preset=><option key={preset.value} value={preset.value}>{preset.label}</option>)}</select></label>{query.renderMode!=='diagram'&&<label>Weather<select aria-label="Weather" value={weather} onChange={event=>applyPresentation('weather',event.target.value)}>{availableWeather.map(preset=><option key={preset.value} value={preset.value}>{preset.label}</option>)}</select></label>}{query.renderMode!=='diagram'&&!landmark&&<label>Waterfront<select aria-label="Waterfront" value={waterfront} onChange={event=>applyPresentation('waterfront',event.target.value)}>{waterfrontOptions.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></label>}{query.renderMode!=='diagram'&&<label>Lighting effects<select aria-label="Lighting effects" value={lightEffects} onChange={event=>applyPresentation('lightEffects',event.target.value)}>{lightingEffectOptions.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></label>}{query.renderMode!=='diagram'&&!mappedScene&&<MountainControls mode={mountainSetting} heading={Number(encounterParams.get('cameraHeading'))||0} report={mountainReport} change={applyPresentation}/>}{query.renderMode!=='diagram'&&<HdrLightingControls profile={hdr} search={encounterParams.toString()}/>}<label>Forest renderer<select aria-label="Forest renderer" value={query.renderMode??'painterly'} onChange={e=>update({...query,renderMode:e.target.value as 'painterly'|'performance'|'diagram'})}><option value="painterly">Painterly</option><option value="performance">Performance · larger clumps</option><option value="diagram">Diagram · preserved renderer</option></select></label>{!mappedScene&&<><label>Fluffiness<input type="range" aria-label="Forest fluffiness" min="0" max="1" step="0.1" value={query.fluffiness??.78} onChange={e=>update({...query,fluffiness:Number(e.target.value)})}/></label><label className="foliage-wind"><input type="checkbox" aria-label="Forest foliage wind" checked={query.wind??true} onChange={e=>update({...query,wind:e.target.checked})}/> Subtle foliage wind</label></>}<form onSubmit={e=>{e.preventDefault();setSelected(null);setFocus(null);update({...query,seed:draftSeed,structureSeed:draftStructure,appearanceSeed:draftAppearance,density:draftDensity,revisions:{}});}}><label>Scene placement seed<input aria-label="Scene seed" maxLength={64} value={draftSeed} onChange={e=>setDraftSeed(e.target.value)}/></label>{!mappedScene&&<><label>Tree structural seed<input aria-label="Tree structural seed" maxLength={64} value={draftStructure} onChange={e=>setDraftStructure(e.target.value)}/></label><label>Appearance seed<input aria-label="Forest appearance seed" maxLength={64} value={draftAppearance} onChange={e=>setDraftAppearance(e.target.value)}/></label><label>Design density <output>{designedDensity} trees</output><input aria-label="Design density" aria-valuetext={designedDensity+' designed trees'} type="range" min="0" max="60" step="1" value={draftDensity} onChange={e=>setDraftDensity(Number(e.target.value))}/></label><p>Placement, tree structure and pigments have independent seeds. Density is a design choice, not ecological abundance. Mobile uses simpler crowns and shadows.</p></>}<button className="forest-primary" type="submit">{mappedScene?'Apply scene seed':'Apply seeds & density'}</button></form><button onClick={regenerate} disabled={!recipe}>Regenerate scene</button>
      {profile&&!profile.environment.unvalidated.length&&profile.status!=='naturally_treeless'&&profile.growthForms.some(f=>f.conditional&&/canopy|tree|krummholz/.test(f.archetype))&&<label className="forest-conditional"><input type="checkbox" checked={query.conditional} onChange={e=>{setSelected(null);update({...query,conditional:e.target.checked});}}/> {profile.landCover?.some(p=>p.growthForm==='tree')?'Explore regional riparian trees':'Explore conditional unnamed canopy'} <small>Habitat and species presence remain unverified.</small></label>}
    </section>
    {recipe?.sandscape&&<section className="forest-controls" aria-label="Mapped landform">
      <h2>{profile?.title}</h2><p>{profile?.description}</p>
      <p><a href={recipe.sandscape.mapUrl}>Mapped feature</a> · <a href={osmCopyright}>© OpenStreetMap contributors</a></p>
    </section>}
    <LandCoverCandidates plants={profile?.landCover}/>
    {recipe&&encounterParams.get("workbench")==="1"&&encounterParams.get("expansion")==="prairie"&&<MaterialWorkbench/>}
    {!mappedScene&&<section className="forest-tree-inspector" aria-live="polite"><div className="eyebrow">INDIVIDUAL TREE</div><h2>{tree?'Growth study':'Inspect a tree'}</h2>{!inspectionAvailable?<p>This study creates its vegetation separately from the ecological input tree records. Individual-tree inspection is unavailable for this reference scene; the ecological candidates remain separate.</p>:tree?<div data-testid="selected-tree" data-tree-index={tree.index} data-individual-seed={tree.seed}><h3>{tree.species.commonName}</h3>{tree.species.scientificName&&<p className="scientific">{tree.species.scientificName}</p>}<span className="evidence-badge">{tree.species.confidence.replaceAll('_',' ')}</span><p>{tree.species.origin}</p><p className="forest-visual-label">{tree.species.visual.atelierStudy?'APPROVED ATELIER STUDY':tree.species.visual.fallback?'VISUAL ARCHETYPE FALLBACK':'SPECIES DESIGN PRESET'}</p><p>{tree.species.visual.reason}</p><dl><dt>Architecture</dt><dd>{tree.model.presetId} · {tree.species.visual.fallback?'generic ':''}{tree.model.presetId==='acacia'?'umbrella canopy':tree.studio?.kind==='conifer'||['spruce','pine','douglas'].includes(tree.model.presetId)?'conifer':tree.species.visual.atelierStudy?'species study':'broadleaf'}</dd><dt>Structural seed</dt><dd>{tree.seed}</dd><dt>Appearance seed</dt><dd>{tree.appearanceSeed??'—'}</dd><dt>Design height</dt><dd>{tree.model.dimensions.height.toFixed(1)} m</dd><dt>Crown envelope width × depth</dt><dd>{tree.model.dimensions.crownWidth.toFixed(1)} × {tree.model.dimensions.crownDepth.toFixed(1)} m</dd><dt>Revision</dt><dd>{tree.revision}</dd></dl><p className="forest-design-note">Dimensions describe this generated mesh. Botanical height and crown traits remain unknown.</p><details><summary>Growth parameters</summary><dl>{Object.entries(tree.model.parameters).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{Number(value.toFixed(3))}</dd></div>)}</dl><p>{tree.model.segments.length} wood segments · {tree.model.foliage.length} foliage clusters</p></details><button className="forest-primary" onClick={regenerateTree}>Regenerate this tree</button><button onClick={()=>setFocus({index:tree.index,revision:(focus?.revision??0)+1})}>Focus camera on tree</button>{tree.species.sources.slice(0,3).map(url=><a className="forest-source" href={url} key={url} target="_blank" rel="noreferrer">Ecological source ↗</a>)}</div>:<><p>Tap a trunk or foliage cluster to inspect its evidence, procedural shape and individual seed.</p>{recipe&&recipe.trees.length>0&&<button onClick={()=>{setSelected(recipe.trees[0].index);setFocus({index:recipe.trees[0].index,revision:(focus?.revision??0)+1});}}>Inspect first tree</button>}{recipe&&!recipe.trees.length&&<p>{profile?.landCover?.some(p=>p.growthForm==='tree'&&p.renderEligible)?'Regional trees are available as conditional riparian studies. Enable Explore regional riparian trees above.':'This ecological profile provides no drawable tree palette. Try a supported forest location on the map.'}</p>}</>}
    </section>}<button className="forest-download" onClick={download} disabled={!recipe}>Download scene recipe · JSON</button>{notice&&<p className="forest-notice" role="status">{notice}</p>}
    <details className="forest-limitations"><summary>Evidence & visual limits</summary>{recipe?.limitations.map(l=><p key={l}>{l}</p>)}<p>Eligible species use approved Atelier designs where available. The tree inspector identifies the model and its ecological evidence.</p><p>RESOLVE / TDWG CC BY 4.0 · WCVP 16 CC BY 3.0 · <a href="/third-party/three-LICENSE.txt" target="_blank" rel="noreferrer">Three.js MIT license</a>.</p></details></aside></div>
  </main>;
}
