import {useState} from 'react';
import type {MountainReport} from '@/lib/forest/mountain-view';
import {RAD} from '@/lib/forest/mountain-geography';

export default function MountainControls({mode,heading,report,change}:{mode:'on'|'off';heading:number;report?:MountainReport;
  change:(key:'mountains'|'cameraHeading',value:string)=>void}){
  const [draft,setDraft]=useState(heading);
  const features=report?.features??[];
  return <div>
    <label>Mountain background<select value={mode} onChange={e=>change('mountains',e.target.value)}>
      <option value="on">Geographic relief</option><option value="off">Authored scenery</option>
    </select></label>
    {mode==='on'&&<details><summary>Mountain bearings &amp; visibility</summary>
      <form onSubmit={e=>{e.preventDefault();change('cameraHeading',String(draft));}}>
        <label>Encounter heading (° true)<input type="number" min="0" max="359.99" step="any" required value={draft} onChange={e=>setDraft(Number(e.target.value))}/></label>
        <button type="submit">Set heading</button>
      </form>
      {!report?<p>Reading local elevation…</p>:<>
        <p>{report.message}</p>
        {report.status==='ready'&&<><p>Observer {Math.round(report.elevation).toLocaleString()} m · looking {report.heading}° true</p>
          <svg viewBox="0 0 200 180" role="img" aria-label="North-up mountain bearings from the observer. Numbered markers match the list below." width="100%" style={{maxWidth:290}}>
            <defs><clipPath id="mountain-map-extent"><circle cx="100" cy="91" r="69"/></clipPath></defs>
            <g clipPath="url(#mountain-map-extent)">{report.outlines?.map((outline,i)=><path key={i} d={outline.path} fill="#72956d" fillOpacity=".26" stroke="#72956d" strokeWidth=".6" fillRule="evenodd"><title>{outline.name}</title></path>)}</g>
            <circle cx="100" cy="91" r="69" fill="none" stroke="currentColor" opacity=".3"/>
            <text x="100" y="16" fill="currentColor" textAnchor="middle">N</text>
            <path d="M100 91 l-5 -12 5 -15 5 15 z" transform={`rotate(${report.heading} 100 91)`} fill="#c7a15e"/>
            <circle cx="100" cy="91" r="3" fill="currentColor"/><text x="100" y="107" textAnchor="middle" fontSize="7" fill="currentColor">PLAYER</text>
            {features.map((f,i)=>{
              const r=69*f.realDistanceKm/report.rangeKm,a=f.bearingDegrees*RAD;
              return <text key={f.id} x={100+r*Math.sin(a)} y={91-r*Math.cos(a)} textAnchor="middle" fontSize="10" fill="currentColor">
                <title>{f.name} · {f.realDistanceKm.toFixed(1)} km</title>{i+1}</text>;
            })}
            <text x="100" y="175" fill="currentColor" textAnchor="middle" fontSize="9">{report.rangeKm} km to outer ring</text>
          </svg>
          <ol>{features.map(f=><li key={f.id}><b>{f.name}</b><br/>{f.archetype.replaceAll('-',' ')} · {f.lod}<br/>
            {f.realDistanceKm.toFixed(1)} km at {Math.round(f.bearingDegrees)}° · {Math.round(f.mountainElevationMeters).toLocaleString()} m · {f.angularHeightDegrees.toFixed(2)}° above horizontal<br/>
            {f.summitScreened&&<>Upper face visible · summit screened<br/></>}
            {f.highestVisibleElevationMeters>f.mountainElevationMeters+20&&<>Highest visible section {Math.round(f.highestVisibleElevationMeters).toLocaleString()} m<br/></>}
            {f.inside?'Inside range · ':f.footprintDistanceKm!==f.realDistanceKm?`Range edge ${f.footprintDistanceKm.toFixed(1)} km · `:''}
            Visibility {f.visibilityScore.toFixed(2)} · snow {f.snow.toFixed(2)} · haze {f.atmosphereAmount.toFixed(2)}</li>)}</ol>
          <small>Range markers identify the most visible sampled section. Snow and haze are modeled. <a href="/data/mountains/SOURCES.txt">Terrain sources and resolution</a></small>
        </>}
      </>}
    </details>}
  </div>;
}
