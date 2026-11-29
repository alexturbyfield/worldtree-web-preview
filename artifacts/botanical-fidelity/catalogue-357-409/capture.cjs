const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const {installVisualProbe}=require('../../../scripts/studies/visual-quality.cjs');
const root=__dirname;
async function run(){
 const [stage='before',seed='29']=process.argv.slice(2);
 const audit=stage==='previous-audit',inputRoot=audit?path.join(root,'../catalogue-307-356'):root;
 const rows=JSON.parse(fs.readFileSync(path.join(inputRoot,'batch.json'),'utf8'));
 const wide=stage.startsWith('wide-'),after=!['before','wide-before'].includes(stage);
 const changes=require(path.join(inputRoot,stage==='round1'?'round1-variants.json':'variants.json'));
 const mobile=process.env.WILDLOOM_MOBILE_REVIEW==='1';
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try {
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},deviceScaleFactor:mobile?2:1});await page.addInitScript(installVisualProbe);
  const done=new Set();
  for(const row of rows){
   if(process.env.WILDLOOM_SPECIMENS&&!process.env.WILDLOOM_SPECIMENS.split(',').includes(String(row.index)))continue;
   const study=changes[row.name]; if(after&&!study)continue;
   const key=after?study:row.base;if(done.has(key))continue;done.add(key);
   const previous=!after&&['spruce','pine','acacia'].includes(row.base);
   const params=new URLSearchParams({species:row.base,structure:seed,appearance:'garden',wind:'0'});
   if(after)params.set('study',study+'-botanical');if(previous)params.set('editor','previous');
   const url='http://localhost:3001/lab?'+params;
   await page.goto(url);await page.locator('[data-testid='+ (previous?'forest-stage':'unified-stage')+'][data-state=ready]').waitFor({timeout:90000});
   await page.waitForFunction(()=>!!window.__visual);
   if(!previous&&await page.getByLabel('Unified species').inputValue()!==key)throw Error('Wrong specimen '+key);
   const baseline=after?JSON.parse(fs.readFileSync(path.join(inputRoot,wide?'wide-before-29':'before-29',row.base,'record.json'))):null;
   const result=await page.evaluate(async ({previous,base,baseline,mobile,wide,audit})=>{
    const {r,s,c}=window.__visual;r.setPixelRatio(mobile?r.getPixelRatio():1);r.setSize(mobile?390:640,mobile?219:360,false);c.aspect=16/9;c.updateProjectionMatrix();r.shadowMap.enabled=false;
    const foliage=s.children.find(o=>o.material?.uniforms?.foliageMap),vector=c.position.clone();
    if(previous){
     s.background=s.children.find(o=>o.isLight).color.clone().set('#e2e8e1');s.fog=null;
     const dirs=s.children.filter(o=>o.isDirectionalLight);
     dirs.forEach((o,i)=>{o.visible=i===0;if(!i){o.position.set(-8,12,10);o.color.set('#fff0d8');o.intensity=2.5;}});
     const hemi=s.children.find(o=>o.isHemisphereLight);hemi.color.set('#d9e9ef');hemi.groundColor.set('#667658');hemi.intensity=2;
     s.traverse(o=>{if(o.isMesh&&o.geometry.type!=='BufferGeometry')o.visible=false;});
     r.toneMapping=4;r.toneMappingExposure=1.15;
    }
    const meshes=[];s.traverseVisible(o=>{if(o.isMesh)meshes.push(o);});
    const sizes=meshes.filter(o=>o.isMesh&&o.visible).map(o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)});
    const bounds=sizes[0]?.clone();if(bounds)for(const b of sizes.slice(1))bounds.union(b);
    const fit={height:bounds.max.y,width:bounds.max.x-bounds.min.x,depth:bounds.max.z-bounds.min.z};
    const original=c.position.clone(),forward=c.getWorldDirection(vector);
    const target=vector.set(0,fit.height*.50,0);
    // Each pair shares the same camera and visual scale. Reserve space above short fallbacks.
    const h=Math.max(fit.height,fit.width*.63,fit.depth*.63,.5);
    const fixed=(previous||wide)&&['pine','spruce','acacia'].includes(base)?{acacia:16,pine:18,spruce:29}:{oak:14,'douglas-v1':16,avicennia:4.9};
    if(wide&&base==='oak')fixed.oak=25;
    if(wide&&base==='douglas-v1')fixed['douglas-v1']=37;
    const span=2.12*(fixed[base]||h);
    if(fixed[base])target.y=fixed[base]*.47;
    const dirs=vector.clone().set(.06,.12,1).normalize();
    const views=(previous?['front','side','habit']:['front','side','wood','habit']).map(view=>{
     if(foliage)foliage.visible=view!=='wood';
     const direction=view==='side'?dirs.clone().set(dirs.z,dirs.y,-dirs.x):dirs;
     const aim=target.clone();let distance=span;
     if(view==='habit'&&!previous){aim.y=fit.height*.5;distance=2.12*h;{distance=2.12*Math.max(fit.height,fit.width*.63,fit.depth*.63,.012);c.near=Math.min(c.near,distance*.04);c.updateProjectionMatrix();}}
     c.position.copy(aim).addScaledVector(direction,distance);
     const match=baseline?.views.find(v=>v.view===view);
     if(match&&view!=='habit'){aim.fromArray(match.target);c.position.fromArray(match.camera);c.fov=match.fov;c.updateProjectionMatrix();}
     c.lookAt(aim);c.updateMatrixWorld();r.render(s,c);
     return {view,image:r.domElement.toDataURL(),camera:c.position.toArray(),target:aim.toArray(),fov:c.fov,exposure:r.toneMappingExposure,calls:r.info.render.calls,triangles:r.info.render.triangles};
    });
    if(mobile){
     const first=views[0];if(foliage)foliage.visible=true;
     c.position.fromArray(first.camera);c.lookAt(...first.target);c.updateMatrixWorld();
     const intervals=[],gl=r.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
     let previousTime=await new Promise(requestAnimationFrame);
     for(let n=0;n<18;n++){const now=await new Promise(requestAnimationFrame);r.render(s,c);
       if(n>=3)intervals.push(now-previousTime);previousTime=now;}
     intervals.sort((a,b)=>a-b);
     return {fit,views:[first],mobile:{calls:first.calls,triangles:first.triangles,pixelRatio:r.getPixelRatio(),
       buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],shadows:r.shadowMap.enabled,
       renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
       medianFrameMs:intervals[7],p95FrameMs:intervals[14],samples:intervals.length}};
    }
    return {fit,views};
   },{previous,base:row.base,baseline,mobile,wide,audit});
   if(audit){
     for(const view of result.views){
       const actual=Buffer.from(view.image.split(',')[1],'base64');
       const expected=fs.readFileSync(path.join(inputRoot,'final-29',key,view.view+'.png'));
       if(!actual.equals(expected))throw Error('Previously reviewed image changed: '+key+' '+view.view);
     }
     console.log('Matched previous study '+key);continue;
   }
   const dir=path.join(root,(mobile?'mobile-':'')+stage+'-'+seed,key);fs.mkdirSync(dir,{recursive:true});
   for(const v of result.views){fs.writeFileSync(path.join(dir,v.view+'.png'),Buffer.from(v.image.split(',')[1],'base64'));delete v.image;}
   fs.writeFileSync(path.join(dir,'record.json'),JSON.stringify({key,seed,url,...result},null,2));console.log(key);
  }
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1});
