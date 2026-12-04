import Link from 'next/link';
import {landmarkArtwork,landmarkMapUrl,landmarkProfiles,landmarkUrl} from '@/lib/forest/landmarks/registry';
import './scenic.css';
import socotra from '../../../visual-lab/landmarks/socotra.json';
import zhangjiajie from '../../../visual-lab/landmarks/zhangjiajie.json';
import deadvlei from '../../../visual-lab/landmarks/deadvlei.json';
import milford from '../../../visual-lab/landmarks/milford.json';
import uyuni from '../../../visual-lab/landmarks/uyuni.json';
import lencois from '../../../visual-lab/landmarks/lencois.json';
import zhangye from '../../../visual-lab/landmarks/zhangye.json';
import tsingy from '../../../visual-lab/landmarks/tsingy.json';
import monument from '../../../visual-lab/landmarks/monument.json';
import chocolate from '../../../visual-lab/landmarks/chocolate.json';
import landmannalaugar from '../../../visual-lab/landmarks/landmannalaugar.json';
import baobabs from '../../../visual-lab/landmarks/baobabs.json';
import yakushima from '../../../visual-lab/landmarks/yakushima.json';
import paine from '../../../visual-lab/landmarks/paine.json';
import plitvice from '../../../visual-lab/landmarks/plitvice.json';
import causeway from '../../../visual-lab/landmarks/causeway.json';
import pamukkale from '../../../visual-lab/landmarks/pamukkale.json';
import hoh from '../../../visual-lab/landmarks/hoh.json';
import roraima from '../../../visual-lab/landmarks/roraima.json';
import grandCanyon from '../../../visual-lab/landmarks/grand-canyon.json';
import napali from '../../../visual-lab/landmarks/napali.json';

import antelope from '../../../visual-lab/landmarks/antelope.json';
import vatnajokull from '../../../visual-lab/landmarks/vatnajokull.json';
import grandprismatic from '../../../visual-lab/landmarks/grand-prismatic.json';
import giantforest from '../../../visual-lab/landmarks/giant-forest.json';
import dallol from '../../../visual-lab/landmarks/dallol.json';

type Review={
  id:string;composition:string;cameraReconstruction:string;terrain:string;vegetation:string;lightAndWeather:string;
  palette:string[];validationTargets:string[];
  humanApproval?:string;privateCompositionReference?:string;
  references:{file:string;thumbnail:string;title:string;artist:string;license:string;licenseUrl:string}[];
  candidateReview?:{weighted:number;findings:string};
  imageComparison?:{referencePalette:string[];renderPalette:string[];skyline:boolean;method:string};
  measurements?:{drawCalls:number;triangles:number;readbackMs:number};
};
const reports:Review[]=[socotra,zhangjiajie,deadvlei,milford,uyuni,lencois,zhangye,tsingy,monument,chocolate,
  landmannalaugar,baobabs,yakushima,paine,plitvice,causeway,pamukkale,hoh,roraima,napali,grandCanyon,antelope,vatnajokull,grandprismatic,giantforest,dallol];
export default function LandmarkGallery(){
  return <main className="scenic-gallery">
    <nav><Link href="/">← World map</Link><Link href="/lab">Tree Atelier</Link></nav>
    <h1>Wildloom landmarks</h1>
    <div className="scenic-grid">{landmarkProfiles.map(site=><article key={site.id} className="scenic-card">
      <Link href={landmarkUrl(site)}><img src={landmarkArtwork(site.id)} width="640" height="360" alt={'Wildloom rendering of '+site.name} loading="lazy"/></Link>
      <div><small>{site.region}</small><h2>{site.name}</h2>
      <p><Link href={landmarkUrl(site)}>Enter scene →</Link> <Link href={landmarkMapUrl(site)}>On the map</Link> <a href={'#review-'+site.id}>Visual review</a></p></div>
    </article>)}</div>
    <section className="scenic-reviews">
      <h2>Visual Learning Lab</h2>
      {reports.map(report=>{
        const site=landmarkProfiles.find(item=>item.id===report.id)!;
        const hero=report.references[0];
        return <details id={'review-'+site.id} key={site.id} className="scenic-review">
          <summary>{site.name} <small>{report.humanApproval==='rejected'?'Rejected in review':report.humanApproval==='approved'?'Approved in review':'Human approval pending'}</small></summary>
          <label className="scenic-grid-switch"><input type="checkbox"/> Composition grid</label>
          <div className="scenic-comparison">
            {!report.privateCompositionReference&&<figure><a href={hero.file}><img src={hero.thumbnail} alt={'Hero reference for '+site.name} loading="lazy"/></a>
              <figcaption>Hero photo · {hero.artist} · <a href={hero.licenseUrl||hero.file}>{hero.license}</a></figcaption></figure>}
            <figure><Link href={landmarkUrl(site)}><img src={landmarkArtwork(site.id)} alt={'Current 3D reconstruction of '+site.name} loading="lazy"/></Link>
              <figcaption>Wildloom render · seed 73</figcaption></figure>
          </div>
          <div className="scenic-palette">
            <small>Reference colors</small><div className="scenic-swatches">{(report.imageComparison?.referencePalette??report.palette).map((color,i)=><span key={i} style={{backgroundColor:color}} title={color}/>)}</div>
            {report.imageComparison&&<><small>Rendered colors</small><div className="scenic-swatches">{report.imageComparison.renderPalette.map((color,i)=><span key={i} style={{backgroundColor:color}} title={color}/>)}</div></>}
          </div>
          {report.imageComparison?.skyline&&<figure className="scenic-silhouette"><img src={'/assets/landmarks/'+site.id+'-silhouette.webp'} alt={'Estimated skyline silhouettes for '+site.name} loading="lazy"/><figcaption>Estimated skyline · photo on left, render on right. {report.imageComparison.method}</figcaption></figure>}
          <dl>
            <dt>Composition</dt><dd>{report.composition}</dd>
            <dt>Geographic reconstruction</dt><dd>{report.cameraReconstruction} {site.confidence}</dd>
            <dt>Terrain</dt><dd>{report.terrain}</dd>
            <dt>Vegetation</dt><dd>{report.vegetation}</dd>
            <dt>Lighting and atmosphere</dt><dd>{report.lightAndWeather}</dd>
          </dl>
          {report.candidateReview&&<p><b>Candidate review {report.candidateReview.weighted.toFixed(1)} / 100.</b> {report.candidateReview.findings}</p>}
          {report.measurements&&<p>{report.measurements.drawCalls} draw calls · {report.measurements.triangles.toLocaleString('en-US')} triangles · {Math.round(report.measurements.readbackMs)} ms software WebGL render and readback.</p>}
          <p><Link href={landmarkUrl(site,{camera:'inspection'})}>Open alternate camera →</Link></p>
          <details><summary>Editable profile values</summary><pre className="scenic-config">{JSON.stringify(site,null,2)}</pre></details>
          <h3>Visual targets</h3><ul>{report.validationTargets.map(target=><li key={target}>{target}</li>)}</ul>
          <h3>Secondary and reviewed photographs</h3><ul>{report.references.slice(report.privateCompositionReference?0:1).map((reference,i)=><li key={i}><a href={reference.file}>{reference.title.replace(/^File:/,'')}</a> · {reference.artist} · {reference.license}</li>)}</ul>
        </details>;
      })}
    </section>
  </main>;
}
