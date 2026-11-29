const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict'),sharp=require('sharp');
const {installVisualProbe}=require('../../../scripts/studies/visual-quality.cjs');
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:850}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(installVisualProbe);
  await p.goto('http://localhost:3001/lab?study=guanacaste-v1&structure=29&appearance=garden');
  const ready=()=>p.locator('[data-testid=unified-stage][data-state=ready]').waitFor();
  const changed=async(f)=>{await p.evaluate(()=>window.previousRenderer=window.__visual.r);await f();await p.waitForFunction(()=>window.__visual.r!==window.previousRenderer);await ready();};
  await ready();
  await changed(()=>p.getByLabel('Inspect branch scaffold').check());
  assert.equal(await p.evaluate(()=>window.__visual.r.info.render.calls),1);
  await changed(()=>p.getByLabel('Growth habitat').selectOption('woodland'));
  assert.equal(await p.getByRole('slider',{name:'Trunk fork height fraction'}).inputValue(),'0.43');
  const link=await p.getByText('Permalink to this growth variant').getAttribute('href');
  await p.goto(new URL(link,p.url()).href);await ready();
  assert.equal(await p.getByLabel('Growth habitat').inputValue(),'woodland');
  async function frame(name,overhead=false){
    const png=await p.evaluate(overhead=>{
      const {r,s,c}=window.__visual;
      const foliage=s.children.find(o=>o.material?.uniforms?.foliageMap);
      const box=foliage.geometry.boundingBox.clone();for(const mesh of s.children.filter(o=>o.isMesh&&o.visible && o!==foliage)){mesh.geometry.computeBoundingBox();box.union(mesh.geometry.boundingBox);}
      const span=box.getSize(c.position.clone()),center=box.getCenter(c.position.clone());
      const dir=c.position.clone().set(.15,overhead?1.4:.13,1).normalize();
      c.position.copy(center).addScaledVector(dir,Math.max(span.y,span.x*.7,overhead?span.z:0)*2+span.z*.4);
      r.setPixelRatio(1);r.setSize(640,360,false);c.aspect=16/9;c.lookAt(center);c.updateProjectionMatrix();r.render(s,c);return r.domElement.toDataURL();
    },overhead);
    fs.writeFileSync(__dirname+'/'+name+'.png',Buffer.from(png.split(',')[1],'base64'));
  }
  await frame('woodland/framed');
  await changed(()=>p.getByLabel('Preview mode').selectOption('leaf'));await frame('leaf-detail',true);
  await changed(()=>p.getByLabel('Preview mode').selectOption('groups'));await frame('spray-detail',true);
  assert.deepEqual(errors,[]);console.log('Atelier branch inspection, habitat, permalink, leaf and spray views passed');
  for(const view of ['hero','inspection']){
    const name='tropical-dry-forest-'+view+'.png';
    const old=await sharp('artifacts/tree-quality/protected/after/'+name).raw().toBuffer();
    const fresh=await sharp(__dirname+'/regression/after/'+name).raw().toBuffer();
    console.log(view,'pixelIdentical',old.equals(fresh));assert.ok(old.equals(fresh));
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

