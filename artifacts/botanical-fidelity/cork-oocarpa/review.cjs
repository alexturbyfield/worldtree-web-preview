const fs=require('node:fs'),sharp=require('sharp'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const {installVisualProbe}=require('../../../scripts/studies/visual-quality.cjs');
(async()=>{
 const dir=__dirname,results={};
 const cells=[];
 for(const [row,[name,base,study]] of [
 ['Guanacaste','../guanacaste/after','../guanacaste/divided'],['Cork oak','cork-oak/retained-29','cork-oak/study-29'],['Pinus oocarpa','oocarpa/retained-29','oocarpa/study-29']
 ].entries()){
  const y=row*221,view=name==='Guanacaste'||name==='Cork oak'?'side':'front';
  for(const [i,folder] of [base,study].entries()){
   const input=await sharp(dir+'/'+folder+'/'+view+'.png').resize(352,198).png().toBuffer();
   const label=Buffer.from('<svg width="352" height="23"><rect width="352" height="23" fill="#23382e"/><text x="9" y="16" fill="white" font-family="Arial" font-size="13">'+name+' · '+(i?'Study':'Baseline')+' · '+view+'</text></svg>');
   cells.push({input:label,left:i*352,top:y},{input,left:i*352,top:y+23});
  }
 }
 await sharp({create:{width:704,height:663,channels:3,background:'#ddd'}}).composite(cells).png().toFile(dir+'/comparison.png');
 for(const id of ['mediterranean','tropical-pine-oak'])for(const view of ['hero','inspection']){
  const n=id+'-'+view+'.png',a=await sharp('artifacts/tree-quality/protected/after/'+n).raw().toBuffer(),b=await sharp(dir+'/regression/after/'+n).raw().toBuffer();assert.ok(a.equals(b));results[n]='pixel-identical';
 }
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:900,height:750}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(installVisualProbe);
  await p.goto('http://localhost:3001/lab/catalogue?q=quercus+suber');
  await p.getByRole('link',{name:'Open botanical study'}).click();
  const ready=()=>p.waitForFunction(()=>window.__visual?.s.userData.labAssetsReady===true);
  await ready();
  const change=async action=>{await p.evaluate(()=>window.prior=window.__visual.s);await action();await p.waitForFunction(()=>window.__visual.s!==window.prior);await ready();};
  const sprays=()=>p.evaluate(()=>window.__visual.s.getObjectByName('cork-oak-hero-leaf-sprays').count);
  const candidate=await sprays();
  await change(()=>p.getByLabel('Retained encounter model').check());assert.ok(await sprays()<candidate);
  await change(()=>p.getByLabel('Inspect branch scaffold').check());
  assert.equal(await p.evaluate(()=>window.__visual.s.getObjectByName('cork-oak-hero-leaf-sprays').visible),false);
  const href=await p.getByText('Permalink to this specimen').getAttribute('href');await p.goto(new URL(href,p.url()).href);await ready();assert.ok(await p.getByLabel('Retained encounter model').isChecked());
  await p.goto('http://localhost:3001/lab/catalogue?q=adansonia+digitata');await p.getByRole('link',{name:/Shared catalogue fallback/}).waitFor();
  assert.deepEqual(errors,[]);results.atelier='catalogue, fallback disclosure, reference toggle, physical foliage removal, growth permalink and browser errors checked';
 }finally{await browser.close();}
 fs.writeFileSync(dir+'/validation.json',JSON.stringify(results,null,2));console.log(results);
})().catch(e=>{console.error(e);process.exitCode=1});
