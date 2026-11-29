// node scripts/mountains/capture.cjs [all|site:distance,...] [output-directory]
const {chromium}=require('playwright');
const fs=require('node:fs');
const atlas=require('../../public/data/mountains/atlas.json');
const targets={
  cascades:['Mount Rainier',333,[46.785,-121.737]],alps:['Matterhorn',46,[46.0207,7.7491]],
  appalachia:['Mount Mitchell',142,[35.750,-82.274]],himalaya:['Mount Everest',193,[27.958,86.811]],
  patagonia:['Monte Fitz Roy',101,[-49.332,-72.965]],zagros:['Zard Kuh',70,[32.38,50.12]],
  karst:[[24.91,110.50],145,[24.917,110.487]],australia:['Mount Zeil',168,[-23.422,132.395]],
  antarctica:['Vinson Massif',292,[-78.499,-85.80]]
};
const rad=Math.PI/180;
function destination(lat,lon,deg,km){
  const a=lat*rad,b=deg*rad,d=km/6371.009;
  const y=Math.asin(Math.sin(a)*Math.cos(d)+Math.cos(a)*Math.sin(d)*Math.cos(b));
  return [y/rad,lon+Math.atan2(Math.sin(b)*Math.sin(d)*Math.cos(a),Math.cos(d)-Math.sin(a)*Math.sin(y))/rad];
}
function fixture(site,distance){
  const [name,axis,inside]=targets[site],peak=atlas.peaks.find(p=>p.name===name);
  const [lat,lon]=peak?[peak.centerLat,peak.centerLon]:name;
  const [y,x]=distance==='inside'?inside:distance==='seattle'?[47.6062,-122.3321]:destination(lat,lon,axis,Number(distance));
  const delta=(lon-x)*rad;
  const heading=(360+Math.atan2(Math.sin(delta)*Math.cos(lat*rad),Math.cos(y*rad)*Math.sin(lat*rad)-Math.sin(y*rad)*Math.cos(lat*rad)*Math.cos(delta))/rad)%360;
  return {lat:y.toFixed(6),lon:x.toFixed(6),habitat:'forest',seed:'29',structure:'grove-1',appearance:'garden',wind:'0',density:'24',
    mode:'painterly',autoEnvironment:'global-auto-v1',camera:'human',mountains:'on',cameraHeading:heading.toFixed(2)};
}
async function run(){
  const output=process.argv[3]||'artifacts/mountains/transects';fs.mkdirSync(output,{recursive:true});
  const tests=process.argv[2]&&process.argv[2]!=='all'?process.argv[2].split(','):Object.keys(targets).flatMap(site=>['100','50','25','10','5','inside'].map(d=>site+':'+d));
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const mobile=process.env.WILDLOOM_MOBILE==='1';
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1000,height:660},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
    page.on('pageerror',err=>console.error(err.message));
    page.on('console',msg=>{if(msg.type()==='error'&&/shader|WebGL/i.test(msg.text()))console.error(msg.text());});
    await page.addInitScript(()=>{
      window.__THREE_DEVTOOLS__=new EventTarget();
      window.__THREE_DEVTOOLS__.addEventListener('observe',({detail:r})=>{
        if(!r.isWebGLRenderer)return;
        const original=r.render;let depth=0;
        r.render=function(s,c){
          if(!depth&&s.userData.environmentSelection)window.art={r,s,c};
          depth++;
          try{return original.call(this,s,c);}finally{depth--;}
        };
      });
    });
    for(const test of tests){
      const [site,dist,mode,weather,seed]=test.split(':');
      const params=fixture(site,dist);
      if(mode==='opening'&&site==='cascades'&&dist==='seattle'){
        const ref=require('../../src/lib/forest/environment-registry.json').entries.find(e=>e.id==='puget').reference.params;
        Object.assign(params,ref,{mountains:'on',waterfront:'lake'});
        delete params.autoEnvironment;
      }
      if(mode==='off')params.mountains='off';
      if(mode==='away')params.cameraHeading=String((Number(params.cameraHeading)+180)%360);
      if(mode==='river')params.waterfront='river';
      for(const state of (weather??'').split('+')){
        if(state==='moonlight'||state==='sunset')params.timeOfDay=state;else if(state)params.weather=state;
      }
      if(seed)params.seed=seed;
      const url=(process.env.WILDLOOM_URL||'http://localhost:3001')+'/explore?'+new URLSearchParams(params);
      await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
      await page.waitForFunction(off=>window.art&&window.art.s.userData.labAssetsReady!==false&&
        (off||window.art.s.userData.mountains?.status==='ready'),params.mountains==='off',{timeout:90000});
      await page.waitForLoadState('networkidle',{timeout:5000}).catch(()=>{});
      await page.waitForFunction(off=>window.art&&window.art.s.userData.labAssetsReady!==false&&
        (off||window.art.s.userData.mountains?.status==='ready'),params.mountains==='off',{timeout:90000});
      const result=await page.evaluate(measure=>{
        const {r,s,c}=window.art;
        r.setPixelRatio(1);r.setSize(640,360,false);c.aspect=16/9;c.updateProjectionMatrix();
        s.userData.waterfront?.setTime(2.75);s.userData.weather?.setTime(2.75);
        r.shadowMap.needsUpdate=true;r.render(s,c);
        const image=r.domElement.toDataURL('image/png'),m=s.userData.mountains;
        const frame={image,report:m,eye:c.position.toArray(),rotation:c.quaternion.toArray(),fov:c.fov,
          calls:r.info.render.calls,triangles:r.info.render.triangles,route:s.userData.environmentSelection.route.adapter};
        const mountain=s.getObjectByName('geographic-mountain-terrain');
        if(measure&&mountain){
          function cost(visible){
            mountain.visible=visible;
            const start=performance.now();
            for(let i=0;i<3;i++)r.render(s,c);
            return {calls:r.info.render.calls,triangles:r.info.render.triangles,submissionMs:(performance.now()-start)/3};
          }
          frame.cost={off:cost(false),on:cost(true),shadow:r.shadowMap.enabled,dpr:r.getPixelRatio()};
        }
        if(mountain){
          const hidden=[];
          s.traverse(o=>{
            if(o.visible&&(o.isMesh||o.isPoints||o.isLine)&&o!==mountain){
              o.visible=false;hidden.push(o);
            }
          });
          r.render(s,c);frame.relief=r.domElement.toDataURL('image/png');
          hidden.forEach(o=>{o.visible=true;});
        }
        return frame;
      },mobile);
      if(params.mountains==='on'&&result.report?.status!=='ready')throw Error('Mountain report missing at capture');
      const prefix=output+'/'+test.replaceAll(':','-');
      fs.writeFileSync(prefix+'.png',Buffer.from(result.image.split(',')[1],'base64'));delete result.image;
      if(result.relief){
        fs.mkdirSync(output+'/relief',{recursive:true});
        fs.writeFileSync(output+'/relief/'+test.replaceAll(':','-')+'.png',Buffer.from(result.relief.split(',')[1],'base64'));delete result.relief;
      }
      fs.writeFileSync(prefix+'.json',JSON.stringify({url,...result},null,2)+'\n');
      console.log(test,result.report?.triangles,result.report?.features.map(f=>f.name).slice(0,4));
    }
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
