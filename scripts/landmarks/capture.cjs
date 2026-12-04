/** Deterministic landmark renders using the existing ForestCanvas observation hook. */
const {chromium}=require('playwright');
const {mkdir,writeFile}=require('node:fs/promises');
const path=require('node:path');
const sharp=require('sharp');
const {installVisualProbe}=require('../studies/visual-quality.cjs');
const catalog=require('../../src/lib/forest/landmarks/catalog.json');

const args=new Set(process.argv.slice(2));
const options=Object.fromEntries(process.argv.slice(2).filter(s=>s.includes('=')).map(s=>s.split('=')));
const origin=process.env.LANDMARK_PREVIEW_ORIGIN??'http://localhost:3001';
const output=options['--output']??'artifacts/landmarks';
const tier=Number(options['--tier']??1);
const [width,height]=[[640,360],[1280,720],[1920,1080]][tier-1]??[];
const seed=options['--seed']??'73';
const inspection=args.has('--inspection');
const writeThumbnails=args.has('--thumbnails');
const baseline=args.has('--baseline');

async function run(){
  if(!width)throw Error('Tier must be 1, 2, or 3');
  if(tier===3&&!args.has('--approved'))throw Error('Tier 3 requires explicit human approval');
  if(writeThumbnails&&(inspection||baseline||seed!=='73'||tier===3))throw Error('Use a seed-73 hero capture for thumbnails');
  const active=catalog.filter(p=>p.family&&(!options['--ids']||options['--ids'].split(',').includes(p.id)));
  await mkdir(output,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.LANDMARK_CHROMIUM,
    args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:850},reducedMotion:'reduce'});
    await page.addInitScript(installVisualProbe);
    for(const site of active){
      const errors=[];
      const checkConsole=msg=>{if(/invalid operation|INVALID_OPERATION|Shader Error|could not compile/i.test(msg.text()))errors.push(msg.text());};
      const checkPage=error=>errors.push(error.message);
      page.on('console',checkConsole);page.on('pageerror',checkPage);
      const query=new URLSearchParams({lat:site.lat,lon:site.lon,habitat:'forest',seed,wind:'0',lightingLab:'1',lightEffects:args.has('--hdr')?'both':'original',
        ...(baseline?{autoEnvironment:'global-auto-v1'}:{landmark:site.id}),...(inspection?{camera:'inspection'}:{})});
      await page.goto(origin+'/explore?'+query);
      await page.locator('[data-testid="forest-stage"][data-state="ready"]').waitFor({timeout:60000,state:'attached'});
      await page.waitForFunction(()=>!!window.__visual);
      if((['canyon','fjord','buttes','patagonia','flutes','hills','volcanic','tepui','razor'].includes(site.family)||['pamukkale','yakushima','giant-forest'].includes(site.id))&&!baseline)await page.waitForFunction(()=>window.__visual.s.userData.landmark?.relief==='ready');
      const {dataUrl,...report}=await page.evaluate(({width,height,hdr})=>{
        const {r,s,c}=window.__visual;
        r.setPixelRatio(1);r.setSize(width,height,false);c.aspect=width/height;c.updateProjectionMatrix();c.updateMatrixWorld();
        const start=performance.now();
        if(hdr){
          if(!s.userData.lightingEffects)throw Error('HDR capture requires an active scene compositor');
          s.userData.lightingEffects.render();
        }else r.render(s,c);
        const dataUrl=r.domElement.toDataURL('image/png');
        return {dataUrl,readbackMs:performance.now()-start,position:c.position.toArray(),quaternion:c.quaternion.toArray(),
          fov:c.fov,drawCalls:r.info.render.calls,triangles:r.info.render.triangles,renderInfo:r.info.memory,
          landmark:s.userData.landmark??null};
      },{width,height,hdr:args.has('--hdr')});
      if(errors.length)throw Error(errors.join('\n'));
      if(!baseline&&report.landmark?.id!==site.id)throw Error('Wrong route for '+site.id);
      page.off('console',checkConsole);page.off('pageerror',checkPage);
      const name=`${site.id}-${baseline?'baseline':inspection?'inspection':'hero'}-${seed}-${width}`;
      const raw=Buffer.from(dataUrl.split(',')[1],'base64');
      await sharp(raw).webp({quality:91}).toFile(path.join(output,name+'.webp'));
      await writeFile(path.join(output,name+'.json'),JSON.stringify({id:site.id,seed,width,height,...report},null,2)+'\n');
      if(writeThumbnails){
        const thumbnailRoot='public/assets/landmarks';
        await mkdir(thumbnailRoot,{recursive:true});
        await sharp(raw).resize(640,360).webp({quality:84}).toFile(path.join(thumbnailRoot,site.id+'.webp'));
        const left=Math.max(0,Math.min(width-height,Math.round(width*(site.medallionX??.5)-height*.5)));
        await sharp(raw).extract({left,top:0,width:height,height}).resize(180,180).webp({quality:86})
          .toFile(path.join(thumbnailRoot,site.id+'-medallion.webp'));
      }
      console.log(name,report.drawCalls+' calls',report.triangles+' triangles',Math.round(report.readbackMs)+' ms render + readback');
    }
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
