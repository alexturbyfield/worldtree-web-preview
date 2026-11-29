const fs=require('node:fs'),path=require('node:path'),{chromium}=require(process.cwd()+'/node_modules/playwright');
const {installVisualProbe}=require(process.cwd()+'/scripts/studies/visual-quality.cjs');
const sites={hispaniola:[19.03,-70.92,'forest'],rainforest:[1.4925973095,112.8235346853,'forest'],boreal:[66.5,26,'forest'],conifer:[52.8453842085,-127.2909917096,'forest'],mangrove:[22.160026979,89.1116338275,'coastal'],mediterranean:[38.367403217,-8.271978633,'forest'],tropicalpine:[22.43424455,-84.18066864,'forest'],dryforest:[10.85,-85.61,'forest'],prairie:[36.5736504415,-98.3419281896,'grassland','1']};
const [stage,selected,mode]=process.argv.slice(2), mobile=mode==='mobile';
const dir=path.join('artifacts/botanical-fidelity/worldwide-plant-rollout',stage);fs.mkdirSync(dir,{recursive:true});
(async()=>{const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});try{
const queue=(selected?selected.split(','):Object.keys(sites));
async function render(){for(let name;(name=queue.shift());){const [lat,lon,habitat,conditional='0']=sites[name];
const q=new URLSearchParams({lat:String(lat),lon:String(lon),habitat,conditional,seed:process.env.WILDLOOM_REVIEW_SEED||'29',density:'18',structure:'grove-1',appearance:'garden',wind:'0',autoEnvironment:'global-auto-v1'});
const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,acceptDownloads:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{await page.addInitScript(installVisualProbe);await page.goto('http://localhost:3001/explore?'+q);await page.locator('[data-testid=forest-stage][data-state=ready]').waitFor({timeout:100000});await page.waitForFunction(()=>window.__visual?.s.userData.recipeEye&&window.__visual.s.userData.labAssetsReady!==false,{},{timeout:90000});
const snapshot=await page.evaluate(mobile=>{const {r,s,c}=window.__visual,eye=s.userData.recipeEye;r.setPixelRatio(mobile?.85:1);r.setSize(640,360,false);c.aspect=16/9;c.position.fromArray(eye.position);c.lookAt(...eye.target);c.updateProjectionMatrix();c.updateMatrixWorld();r.shadowMap.needsUpdate=true;r.render(s,c);const models=new Set();s.traverse(o=>{if(o.name.startsWith('atelier-study:')&&o.visible&&o.parent.visible)models.add(o.name.slice(14));});return {position:c.position.toArray(),quaternion:c.quaternion.toArray(),fov:c.fov,calls:r.info.render.calls,triangles:r.info.render.triangles,pixelRatio:r.getPixelRatio(),shadows:r.shadowMap.enabled,models:[...models],cork:s.userData.corkHero?.species?.scientificName,image:r.domElement.toDataURL()};},mobile);
fs.writeFileSync(path.join(dir,name+'.png'),Buffer.from(snapshot.image.split(',')[1],'base64'));delete snapshot.image;
const dl=page.waitForEvent('download');await page.getByRole('button',{name:/Download scene recipe/}).click();const recipe=JSON.parse(fs.readFileSync(await (await dl).path(),'utf8'));
const info={query:q.toString(),route:recipe.environmentSelection.route,palette:recipe.palette.map(s=>[s.scientificName,s.visual.atelierStudy??null]),sourceModels:[...new Set(recipe.trees.map(t=>t.model.presetId))],...snapshot,errors};
fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(info,null,2));console.log(name,info.route.adapter,snapshot.calls,snapshot.triangles,snapshot.models.join(','),errors.join(';'));
}catch(e){console.log(name,e.message,errors);process.exitCode=1;}finally{await page.close()}}}
await Promise.all([render(),render()]);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
