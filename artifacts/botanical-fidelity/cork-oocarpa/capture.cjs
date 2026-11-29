const {chromium}=require('playwright'),fs=require('node:fs'),sharp=require('sharp');
const {installVisualProbe}=require('../../../scripts/studies/visual-quality.cjs');
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{for(const id of ['cork-oak','oocarpa']){
  const p=await browser.newPage({viewport:{width:1280,height:850}});await p.addInitScript(installVisualProbe);
  const version=process.argv[2]||'retained',seed=process.argv[3]||'29';
  const url='http://localhost:3001/lab?study='+id+'&structure='+seed+'&version='+version;
  await p.goto(url);await p.locator('[data-testid=forest-stage][data-state=ready]').waitFor({timeout:90000});
  await p.waitForFunction(()=>window.__visual?.s.userData.labAssetsReady===true);
  const dir=__dirname+'/'+id+'/'+version+'-'+seed;fs.mkdirSync(dir,{recursive:true});
  const records=await p.evaluate(id=>{
    const {r,s,c}=window.__visual;if(s.userData.specimenAssetError)throw Error(s.userData.specimenAssetError);
    const tree=id==='cork-oak'?s.getObjectByName('cork-oak-hero'):null;
    const wood=tree?tree.children[0]:s.getObjectByName('specimen-pine-wood');
    const leaves=tree?tree.children[1]:s.getObjectByName('boreal-attached-needle-sprays');
    const active=new Set([wood,leaves]);s.traverse(o=>{if(o.isMesh)o.visible=active.has(o);});
    s.fog=null;r.shadowMap.enabled=false;r.setPixelRatio(1);r.setSize(640,360,false);c.aspect=16/9;c.updateProjectionMatrix();
    const height=tree?6.7:22,d=height*2.05;
    return ['front','side','scaffold'].map(view=>{
      leaves.visible=view!=='scaffold';c.position.set(view==='side'?d:0,height*.66,view==='side'?d*.21:d);c.lookAt(0,height*.51,0);c.updateMatrixWorld();r.render(s,c);
      return {view,calls:r.info.render.calls,triangles:r.info.render.triangles,position:c.position.toArray(),png:r.domElement.toDataURL(),fov:c.fov,exposure:r.toneMappingExposure};
    });
  },id);
  for(const row of records){fs.writeFileSync(dir+'/'+row.view+'.png',Buffer.from(row.png.split(',')[1],'base64'));delete row.png;}
  fs.writeFileSync(dir+'/record.json',JSON.stringify({url,seed,version,records},null,2));
  console.log(id,version,seed,records[0].calls,records[0].triangles);await p.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
