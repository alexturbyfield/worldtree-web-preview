const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const {installVisualProbe} = require('../../../scripts/studies/visual-quality.cjs');

async function capture(browser, id, version, seed) {
  const params = new URLSearchParams({
    species: id === 'baobab' ? 'oak' : id, structure: seed, appearance: 'garden',
  });
  if (version !== 'before') params.set('study', id + '-botanical');
  const url = 'http://localhost:3001/lab?' + params;
  const page = await browser.newPage({viewport:{width:1280,height:850}});
  try {
    await page.addInitScript(installVisualProbe);
    await page.goto(url);
    await page.locator('[data-testid=unified-stage][data-state=ready]').waitFor({timeout:90000});
    await page.waitForFunction(() => !!window.__visual);
    const specimen = await page.getByLabel('Unified species').inputValue();
    const expected = id === 'baobab' && version === 'before' ? 'oak' : id;
    if (specimen !== expected) throw Error('Unexpected specimen ' + specimen);
    const views = await page.evaluate(id => {
      const {r,s,c} = window.__visual;
      const foliage = s.children.find(o => o.material?.uniforms?.foliageMap);
      const height = {kapok:24,acai:13,baobab:12,avicennia:4.9}[id];
      r.setPixelRatio(1);
      r.setSize(640,360,false);
      r.shadowMap.enabled = false;
      c.aspect = 16/9;
      c.updateProjectionMatrix();
      return (id==='acai'?['front','side','wood','crown']:['front','side','wood']).map(view => {
        const side = view === 'side';
        foliage.visible = view !== 'wood';
        c.position.set(height*(side?1.79:.11),height*.63,height*(side?.25:1.81));
        const target=[0,height*.5,0];
        if(view==='crown'){target[1]=11.8;c.position.set(.48,12.8,6.6);}
        c.lookAt(...target);
        c.updateMatrixWorld();
        r.render(s,c);
        return {view,position:c.position.toArray(),target,fov:c.fov,
          exposure:r.toneMappingExposure,calls:r.info.render.calls,triangles:r.info.render.triangles,
          image:r.domElement.toDataURL()};
      });
    },id);
    const dir = path.join(process.env.WILDLOOM_SPECIMEN_OUTPUT || __dirname,id,version+'-'+seed);
    fs.mkdirSync(dir,{recursive:true});
    for (const v of views) {
      fs.writeFileSync(path.join(dir,v.view+'.png'),Buffer.from(v.image.split(',')[1],'base64'));
      delete v.image;
    }
    fs.writeFileSync(path.join(dir,'record.json'),JSON.stringify({url,specimen,seed,resolution:[640,360],views},null,2));
    console.log(id,version,seed,views[0].calls,views[0].triangles);
  } finally { await page.close(); }
}
(async () => {
  const [version,seed,...ids] = process.argv.slice(2);
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try { for (const id of ids) await capture(browser,id,version,seed); }
  finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
