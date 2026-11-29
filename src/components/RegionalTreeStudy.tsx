'use client';
import {useMemo,useState} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import ForestCanvas from './ForestCanvas';
import {createLabRecipe,type LabQuery} from '@/lib/forest/laboratory';
import {regionalSpecimen,regionalStudies,type RegionalStudy} from '@/lib/studio/regional-specimen';

export default function RegionalTreeStudy({id,initial}:{id:RegionalStudy;initial:LabQuery}){
  const search=useSearchParams(),study=regionalStudies[id];
  const [seed,setSeed]=useState(initial.structuralSeed), [scaffold,setScaffold]=useState(search.get('scaffold')==='1');
  const raw=search.get('growth'),value=raw===null?1:Number(raw);
  const [amount,setAmount]=useState(Number.isFinite(value)?Math.max(.05,Math.min(1,value)):1);
  const [retained,setRetained]=useState(search.get('version')==='retained');
  const base=useMemo(()=>createLabRecipe({...initial,wind:false,renderMode:'painterly'}),[initial]);
  const recipe=useMemo(()=>({...base,trees:[],palette:[],requestedTreeCount:0}),[base]);
  const specimen=useMemo(()=>regionalSpecimen(id,base.trees[0],seed,retained?0:amount,scaffold),[id,base,seed,retained,amount,scaffold]);
  const href='/lab?'+new URLSearchParams({study:id,structure:seed,growth:String(amount),version:retained?'retained':'study',scaffold:scaffold?'1':'0'});
  return <main className="forest-app atelier-app"><header className="forest-header"><Link href="/lab">← Tree Atelier</Link><span className="forest-brand">Wildloom</span></header>
    <div className="forest-layout atelier-layout"><section className="forest-view atelier-view">
      <ForestCanvas lab recipe={recipe} specimen={specimen} selected={null} focusRequest={null} onPick={()=>{}}/>
    </section><aside className="forest-sidebar atelier-sidebar"><h1>{study.name}</h1><p><i>{study.scientificName}</i></p>
      <label>Structural seed<input value={seed} maxLength={64} onChange={e=>setSeed(e.target.value)}/></label>
      <label><input type="checkbox" checked={retained} onChange={e=>setRetained(e.target.checked)}/> Retained encounter model</label>
      <label>{study.control}<input aria-label={study.control} type="range" min=".05" max="1" step=".05" disabled={retained} value={amount} onChange={e=>setAmount(Number(e.target.value))}/></label>
      <label><input type="checkbox" checked={scaffold} onChange={e=>setScaffold(e.target.checked)}/> Inspect branch scaffold</label>
      <a href={href}>Permalink to this specimen</a><a href={study.references}>Botanical photographs</a>
    </aside></div></main>;
}
