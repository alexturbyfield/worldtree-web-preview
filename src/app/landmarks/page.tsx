import Link from 'next/link';
import {landmarkArtwork,landmarkCatalog,landmarkMapUrl,landmarkProfiles,landmarkUrl} from '@/lib/forest/landmarks/registry';
import socotra from '../../../visual-lab/landmarks/socotra.json';
import zhangjiajie from '../../../visual-lab/landmarks/zhangjiajie.json';
import deadvlei from '../../../visual-lab/landmarks/deadvlei.json';
import milford from '../../../visual-lab/landmarks/milford.json';
import uyuni from '../../../visual-lab/landmarks/uyuni.json';
import './scenic.css';

const reports=[socotra,zhangjiajie,deadvlei,milford,uyuni];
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
          <summary>{site.name} <small>Human approval pending</small></summary>
          <label className="scenic-grid-switch"><input type="checkbox"/> Composition grid</label>
          <div className="scenic-comparison">
            <figure><a href={hero.file}><img src={hero.thumbnail} alt={'Hero reference for '+site.name} loading="lazy"/></a>
              <figcaption>Hero photo · {hero.artist} · <a href={hero.licenseUrl||hero.file}>{hero.license}</a></figcaption></figure>
            <figure><Link href={landmarkUrl(site)}><img src={landmarkArtwork(site.id)} alt={'Current 3D reconstruction of '+site.name} loading="lazy"/></Link>
              <figcaption>Wildloom render · seed 73</figcaption></figure>
          </div>
          <div className="scenic-swatches" aria-label="Hero reference palette">{report.palette.map(color=><span key={color} style={{backgroundColor:color}} title={color}/>)}</div>
          <dl>
            <dt>Composition</dt><dd>{report.composition}</dd>
            <dt>Geographic reconstruction</dt><dd>{report.cameraReconstruction} {site.confidence}</dd>
            <dt>Terrain</dt><dd>{report.terrain}</dd>
            <dt>Vegetation</dt><dd>{report.vegetation}</dd>
            <dt>Lighting and atmosphere</dt><dd>{report.lightAndWeather}</dd>
          </dl>
          <p><b>Candidate review {report.candidateReview.weighted.toFixed(1)} / 100.</b> {report.candidateReview.findings}</p>
          <h3>Visual targets</h3><ul>{report.validationTargets.map(target=><li key={target}>{target}</li>)}</ul>
          <h3>Secondary and reviewed photographs</h3><ul>{report.references.slice(1).map(reference=><li key={reference.file}><a href={reference.file}>{reference.title.replace(/^File:/,'')}</a> · {reference.artist} · {reference.license}</li>)}</ul>
        </details>;
      })}
    </section>
    <details><summary>Upcoming landmarks</summary><ul>{landmarkCatalog.filter(site=>!landmarkProfiles.some(active=>active.id===site.id)).map(site=><li key={site.id}>{site.name} · {site.region}</li>)}</ul></details>
  </main>;
}
