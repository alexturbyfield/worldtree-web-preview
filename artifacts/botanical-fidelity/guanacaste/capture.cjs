const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const {installVisualProbe} = require('../../../scripts/studies/visual-quality.cjs');
const registry = require('../../../src/lib/forest/environment-registry.json');
const entry = registry.entries.find(e => e.id === 'tropical-dry-forest');
async function capture(browser, name, seed, habitat) {
  const baseline = name === 'before';
  const params = baseline ? new URLSearchParams(entry.reference.params) :
    new URLSearchParams({study:'guanacaste-v1',structure:String(seed),appearance:'garden',habit:habitat});
  if(name.startsWith('divided'))params.set('spray','divided');
  if (baseline) { params.set('referenceScene',entry.id); params.set('autoEnvironment','bounded-auto-v1'); }
  const url = 'http://localhost:3001/' + (baseline?'explore':'lab') + '?' + params;
  const page = await browser.newPage({viewport:{width:1280,height:850}});
  try {
    await page.addInitScript(installVisualProbe);
    await page.goto(url);
    await page.locator('[data-testid="'+(baseline?'forest-stage':'unified-stage')+'"][data-state=ready]').waitFor({timeout:90000});
    await page.waitForFunction(b => window.__visual && (!b || window.__visual.s.userData.labAssetsReady !== false && !!window.__visual.s.getObjectByName('tropical-dry-woodland')),baseline);
    if(!baseline && await page.getByLabel('Unified species').inputValue() !== 'guanacaste-v1') throw Error('Incorrect study');
    const views=await page.evaluate(b=>{
      const {r,c,s:original}=window.__visual, s=new original.constructor();
      const root=b?original.getObjectByName('tropical-dry-woodland').children.find(o=>o.isGroup).clone(true):null;
      if(root){root.position.set(0,0,0);root.rotation.set(0,0,0);s.add(root);}
      else for(const o of original.children.filter(o=>o.isMesh))s.add(o.clone());
      const sun=original.children.find(o=>o.isDirectionalLight).clone();
      sun.position.set(-8,12,10);sun.target.position.set(0,0,0);sun.color.set('#fff0d8');sun.intensity=2.5;
      const hemi=original.children.find(o=>o.isHemisphereLight).clone();
      hemi.intensity=2;hemi.color.set('#d9e9ef');hemi.groundColor.set('#667658');
      s.add(sun,sun.target,hemi);s.background=hemi.color.clone().set('#e2e8e1');
      r.shadowMap.enabled=false;r.toneMapping=4;r.toneMappingExposure=1.15;r.setPixelRatio(1);r.setSize(640,360,false);
      c.fov=38;c.aspect=16/9;c.updateProjectionMatrix();
      return [['front',[2,12,53]],['side',[48,15,19]],['branches',[2,12,53]]].map(([view,pos])=>{
        s.traverse(o=>{if(o.isMesh)o.visible=view!=='branches'||!(b?o.isInstancedMesh:o.material.uniforms?.foliageMap);});
        c.position.fromArray(pos);c.lookAt(0,8,0);c.updateMatrixWorld();r.render(s,c);
        return {view,png:r.domElement.toDataURL(),calls:r.info.render.calls,triangles:r.info.render.triangles,position:pos,target:[0,8,0]};
      });
    },baseline);
    const dir=path.join(__dirname,name);fs.mkdirSync(dir,{recursive:true});
    for(const v of views){fs.writeFileSync(path.join(dir,v.view+'.png'),Buffer.from(v.png.split(',')[1],'base64'));delete v.png;}
    fs.writeFileSync(path.join(dir,'record.json'),JSON.stringify({url,seed,habitat,resolution:[640,360],fov:38,exposure:1.15,views},null,2));
    console.log(name,views[0].calls,views[0].triangles);
  } finally {await page.close();}
}
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});try{
  const targets={before:[29,'retained'],after:[29,'open'],woodland:[29,'woodland'],variation:[41,'open'],divided:[29,'open'],'divided-83':[83,'open']};
  for(const name of process.argv.slice(2))await capture(b,name,...targets[name]);
} finally {await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
