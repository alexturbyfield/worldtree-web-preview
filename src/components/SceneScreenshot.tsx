'use client';

import {useRef,useState} from 'react';

export default function SceneScreenshot({capture,disabled,name}:{
  capture:()=>Promise<Blob>|undefined;disabled:boolean;name:string;
}){
  const pending=useRef(false);
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  async function download(){
    if(pending.current) return;
    pending.current=true;
    setBusy(true);
    setFailed(false);
    try {
      // Give the button a frame to display its busy state before GPU readback.
      await new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
      const image=await capture();
      if(!image) throw new Error('Scene is unavailable');
      const url=URL.createObjectURL(image);
      const link=document.createElement('a');
      link.href=url;
      link.download='wildloom-'+name+'.png';
      try {link.click();} finally {window.setTimeout(()=>URL.revokeObjectURL(url),30000);}
    } catch {
      setFailed(true);
    } finally {
      pending.current=false;
      setBusy(false);
    }
  }
  const label=busy?'Capturing screenshot…':'Download high-resolution screenshot';
  return <>
    <button type="button" className="scene-screenshot" title={label} aria-label={label} disabled={disabled||busy} onClick={download}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 7h4l2-3h4l2 3h4a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/>
        <circle cx="12" cy="13" r="3.5"/>
      </svg>
    </button>
    {failed&&<span className="scene-screenshot-error" role="status">Screenshot failed. Try again.</span>}
  </>;
}
