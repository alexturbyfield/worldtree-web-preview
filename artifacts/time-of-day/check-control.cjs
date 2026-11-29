const fs=require('node:fs'),{chromium}=require(process.cwd()+'/node_modules/playwright');const {installVisualProbe}=require(process.cwd()+'/scripts/studies/visual-quality.cjs');
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});try{
const page=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,acceptDownloads:true});page.setDefaultTimeout(90000);let errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(installVisualProbe);
const q='lat=33.75&lon=-84.39&habitat=forest&seed=1&density=18&structure=grove-1&appearance=garden&wind=0&autoEnvironment=global-auto-v1';await page.goto('http://localhost:3001/explore?'+q);const control=page.getByLabel('Time of day',{exact:true}),record={};
for(const expected of ['original','sunset','moonlight','original']){
 if(await control.inputValue()!==expected){await control.selectOption(expected);}
 await page.waitForURL(u=>(u.searchParams.get('timeOfDay')||'original')===expected);
 await page.locator('[data-testid=forest-stage][data-state=ready]').waitFor({timeout:100000});
 await page.waitForFunction(t=>{const v=window.__visual;return !!v&&(v.s.userData.timeOfDay?.preset??'original')===t&&(t==='original'||v.s.userData.timeOfDaySkyReady);},expected,{timeout:90000});
 record[expected]=await page.evaluate(()=>{const{r,s,c}=window.__visual;r.render(s,c);return {seed:new URLSearchParams(location.search).get('seed'),calls:r.info.render.calls,triangles:r.info.render.triangles,adapter:s.userData.environmentSelection?.route?.adapter,pixelRatio:r.getPixelRatio(),position:c.position.toArray(),preset:s.userData.timeOfDay?.preset??'original'}});
 if(expected==='moonlight'){const dl=page.waitForEvent('download');await page.getByRole('button',{name:/Download scene recipe/}).click();record.packagedPreset=JSON.parse(fs.readFileSync(await (await dl).path(),'utf8')).timeOfDay;}
}
if(record.packagedPreset!=='moonlight'||errors.length||Object.values(record).filter(r=>typeof r==='object').some(r=>r.seed!=='1'||r.adapter!=='temperate'))throw Error(JSON.stringify({record,errors}));
await page.goto('http://localhost:3001/explore?'+q+'&mode=diagram&timeOfDay=moonlight');await page.locator('[data-testid=forest-stage][data-state=ready][data-mode=diagram]').waitFor();await page.waitForFunction(()=>window.__visual?.s.userData.timeOfDay?.preset==='moonlight'&&window.__visual.s.userData.timeOfDaySkyReady);record.diagramMoonlight=true;fs.writeFileSync('artifacts/time-of-day/control-and-mobile.json',JSON.stringify({record,errors},null,2));console.log(record);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
