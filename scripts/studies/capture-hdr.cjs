// Capture the actual composited frame using the Visual Learning Lab renderer probe.
const {chromium}=require('playwright');
const {installVisualProbe}=require('./visual-quality.cjs');
const sharp=require('sharp');
const fs=require('node:fs/promises');
const sites=require('../../src/lib/forest/landmarks/catalog.json');
const out=process.env.HDR_OUTPUT||'artifacts/hdr-lighting',phase=process.argv[2]||'after';
const seed=encodeURIComponent(process.env.HDR_SEED||'29');
const cases={woodland:'lat=47.6062&lon=-122.3321&encounter=1&habitat=forest',rainforest:'hoh',savanna:'lat=-2.3&lon=35.2&habitat=grassland&encounter=1',alpine:'paine',desert:'deadvlei',sunset:'deadvlei',night:'deadvlei'};
(async()=>{
 await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.LANDMARK_CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{for(const [name,id] of Object.entries(cases)){
  if(process.env.HDR_CASES&&!process.env.HDR_CASES.split(',').includes(name))continue;
  const page=await browser.newPage({viewport:{width:840,height:720},reducedMotion:'reduce'});
  const pending=new Set();
  page.on('request',r=>{if(/\/(assets|data)\//.test(r.url())&&new URL(r.url()).hostname==='localhost')pending.add(r);});
  page.on('requestfinished',r=>pending.delete(r));page.on('requestfailed',r=>pending.delete(r));
  await page.addInitScript(installVisualProbe);
  page.on('console',m=>{if(m.type()==='error')console.error(name,m.text().slice(0,600));});
  page.on('pageerror',e=>console.error(name,e.message));
  const site=sites.find(s=>s.id===id),location=site?'lat='+site.lat+'&lon='+site.lon+'&habitat=forest&landmark='+id:id;
  await page.goto((process.env.WORLDTREE_TEST_URL||'http://localhost:3001')+'/explore?'+location+'&mountains=off&hdr_quality='+(process.env.HDR_QUALITY||'auto')+'&seed='+seed+'&wind=0&camera=human&lightingLab=1&lightEffects=both&timeOfDay='+({night:'moonlight',sunset:'sunset'}[name]||'original'));
  await page.waitForFunction(()=>window.__visual?.s.userData.lightingEffects,null,{timeout:120000});
  if(name==='alpine')await page.waitForFunction(()=>window.__visual.s.userData.landmark?.relief==='ready');
  await page.locator('[data-testid="forest-stage"][data-state="ready"]').waitFor({state:'attached',timeout:120000});
  if(name==='night'||name==='sunset')await page.waitForFunction(()=>window.__visual.s.userData.timeOfDaySkyReady);
  for(let i=0;i<100;i++){
    await page.waitForTimeout(180);
    if(!pending.size){await page.waitForTimeout(250);if(!pending.size)break;}
  }
  if(pending.size)throw Error('Pending scene assets: '+[...pending].map(r=>r.url()).join(', '));
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const variants=phase==='before'?['before']:['aces','agx',...(name==='sunset'?['painterly','golden','luminance','over','bloom']:[])];
  for(const variant of variants){
   const report=await page.evaluate(async variant=>{
    const {r,s,c}=window.__visual,fx=s.userData.lightingEffects;
    r.setPixelRatio(1);r.setSize(640,360,false);c.aspect=16/9;c.updateProjectionMatrix();
    if(fx.configure)fx.configure(variant);
    fx.render();
    const gl=r.getContext(),timer=gl.getExtension('EXT_disjoint_timer_query_webgl2'),q=timer&&gl.createQuery();
    if(q)gl.beginQuery(timer.TIME_ELAPSED_EXT,q);
    const start=performance.now();fx.render();
    if(q)gl.endQuery(timer.TIME_ELAPSED_EXT);
    gl.finish();const elapsed=performance.now()-start;
    const data=r.domElement.toDataURL();
    let gpuMs=null;
    if(q){for(let i=0;i<80&&!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE);i++)await new Promise(resolve=>setTimeout(resolve,10));
     if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)&&!gl.getParameter(timer.GPU_DISJOINT_EXT))gpuMs=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q);}
    return {data,gpuMs,elapsed,calls:r.info.render.calls,triangles:r.info.render.triangles,renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER)};
   },variant);
   const {data,...metrics}=report;await sharp(Buffer.from(data.split(',')[1],'base64')).webp({quality:91}).toFile(out+'/'+name+'-'+variant+'.webp');
   await fs.writeFile(out+'/'+name+'-'+variant+'.json',JSON.stringify(metrics,null,2));console.log(name,variant);
  }await page.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
