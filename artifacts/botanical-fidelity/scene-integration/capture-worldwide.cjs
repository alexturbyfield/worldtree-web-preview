const fs=require('node:fs'), path=require('node:path'),{chromium}=require(process.cwd()+'/node_modules/playwright');
const {installVisualProbe}=require(process.cwd()+'/scripts/studies/visual-quality.cjs');
const url='http://localhost:3001/explore?lat=33.75&lon=-84.39&habitat=forest&seed=1&density=18&structure=grove-1&appearance=garden&wind=0&autoEnvironment=global-auto-v1';
(async()=>{const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});try{
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,acceptDownloads:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(installVisualProbe);await page.goto(url);
await page.locator('[data-testid=forest-stage][data-state=ready]').waitFor({timeout:65000});
await page.waitForFunction(()=>window.__visual&&window.__visual.s.userData.labAssetsReady!==false);
const shot=await page.evaluate(()=>{const{r,s,c}=window.__visual;const size=r.getDrawingBufferSize(c.position.clone());const eye=s.userData.recipeEye;if(!eye)throw Error("Missing composed camera");r.setPixelRatio(1);r.setSize(1280,720,false);c.aspect=16/9;c.position.fromArray(eye.position);c.lookAt(...eye.target);c.updateProjectionMatrix();c.updateMatrixWorld();r.shadowMap.needsUpdate=true;r.render(s,c);const models=[];s.traverse(o=>{if(o.name.startsWith("atelier-study:")&&o.parent.visible)models.push(o.name.slice(14));});return{models,depth:s.userData.temperateDepth,calls:r.info.render.calls,triangles:r.info.render.triangles,image:r.domElement.toDataURL(),position:c.position.toArray(),quaternion:c.quaternion.toArray(),fov:c.fov,sourceSize:[size.x,size.y]};});
const download=page.waitForEvent('download');await page.getByRole('button',{name:/Download scene recipe/}).click();const recipe=JSON.parse(fs.readFileSync(await (await download).path(),'utf8'));
const pines=recipe.trees.filter(t=>['Pinus palustris','Pinus taeda'].includes(t.species.scientificName)).map(t=>({scientificName:t.species.scientificName,model:t.model.presetId,approvedStudy:t.species.visual.atelierStudy}));
if(recipe.environmentSelection?.route?.regional?.site?.family!=='temperate'||!shot.models.includes('pinus-palustris')||!shot.models.includes('pinus-taeda')||errors.length)throw Error(JSON.stringify({pines,errors}));
const dir='artifacts/botanical-fidelity/scene-integration';fs.writeFileSync(path.join(dir,'georgia-worldwide-encounter.png'),Buffer.from(shot.image.split(',')[1],'base64'));delete shot.image;
const result={url,camera:shot,pines,approvedPlants:recipe.trees.filter(t=>t.species.visual.atelierStudy===t.model.presetId).length,plants:recipe.trees.length,route:recipe.environmentSelection.route,errors};
fs.writeFileSync(path.join(dir,'georgia-worldwide-encounter.json'),JSON.stringify(result,null,2));console.log(result);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
