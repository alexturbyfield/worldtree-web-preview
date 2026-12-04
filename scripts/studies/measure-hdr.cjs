const {chromium}=require('playwright');
const {installVisualProbe}=require('./visual-quality.cjs');
(async()=>{const b=await chromium.launch({executablePath:process.env.LANDMARK_CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});try{
for(const mode of ['fallback','desktop','mobile']){
 const p=await b.newPage({viewport:{width:700,height:650},reducedMotion:'reduce'});await p.addInitScript(installVisualProbe);
 if(mode==='fallback')await p.addInitScript(()=>{const get=WebGL2RenderingContext.prototype.getExtension;WebGL2RenderingContext.prototype.getExtension=function(name){return name==='EXT_color_buffer_float'?null:get.call(this,name)}});
 await p.goto('http://localhost:3001/explore?landmark=deadvlei&lat=-24.758&lon=15.29&seed=29&lightingLab=1&lightEffects=both&hdr_quality='+mode);
 await p.waitForFunction(()=>window.__visual,null,{timeout:120000});await p.locator('[data-state=ready][data-testid=forest-stage]').waitFor({state:'attached',timeout:120000});
 const stats=await p.evaluate(async()=>{const {s,c,r}=window.__visual,fx=s.userData.lightingEffects;
 r.setSize(640,360,false);r.setPixelRatio(1);c.aspect=16/9;c.updateProjectionMatrix();
 const render=()=>fx?fx.render():r.render(s,c);render();
 const gl=r.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2'),samples=[];
 for(let i=0;i<3;i++){if(!ext)break;const q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q);render();gl.endQuery(ext.TIME_ELAPSED_EXT);gl.flush();
 for(let j=0;j<500&&!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE);j++)await new Promise(y=>setTimeout(y,10));
 if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)&&!gl.getParameter(ext.GPU_DISJOINT_EXT))samples.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q);}
 return {effects:!!fx,skyProbe:!!s.environment,calls:r.info.render.calls,gpuMs:samples,ready:document.querySelector('[data-testid=forest-stage]')?.dataset.state};});
 if(stats.effects!==(mode!=='fallback'))throw Error('Unexpected HDR capability path in '+mode);
 await require('node:fs/promises').writeFile('artifacts/hdr-lighting/device-'+mode+'.json',JSON.stringify(stats,null,2));
 console.log(mode,JSON.stringify(stats));await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
