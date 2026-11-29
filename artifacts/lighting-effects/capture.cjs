const fs = require('node:fs');
const {chromium} = require('playwright');
const registry = require('../../src/lib/forest/environment-registry.json');
const approvedRiver = require('../../visual-lab/feedback/puget-river-reference.json');

const cases = {
  puget: registry.entries.find(entry => entry.id === 'puget').reference.params,
  river: Object.fromEntries(new URLSearchParams(approvedRiver.preview.split('?')[1])),
  georgia: {lat:'33.75',lon:'-84.39',habitat:'forest',seed:'1',density:'18',structure:'grove-1',appearance:'garden',wind:'0',autoEnvironment:'global-auto-v1'},
  rainforest: {lat:'-3.12',lon:'-60.02',habitat:'forest',seed:'29',density:'36',structure:'grove-1',appearance:'garden',wind:'0',encounter:'1',camera:'human',rainforest:'v5'},
};

async function capture() {
  const root = process.env.WILDLOOM_LIGHT_OUTPUT || 'artifacts/lighting-effects/round-1';
  const mobile = process.argv[3] === 'mobile';
  fs.mkdirSync(root,{recursive:true});
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:mobile ? {width:390,height:844} : {width:1440,height:900},
      deviceScaleFactor:mobile ? 2 : 1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror',error => errors.push(error.message));
    page.on('console',message => { if (message.type() === 'error' && !/404|ERR_ABORTED/.test(message.text())) {
      errors.push(message.text());
      console.error(message.text());
    }});
    await page.addInitScript(() => {
      window.__THREE_DEVTOOLS__ = new EventTarget();
      window.__THREE_DEVTOOLS__.addEventListener('observe',({detail:renderer}) => {
        if (!renderer.isWebGLRenderer) return;
        const render = renderer.render;
        let nesting = 0, installed = false;
        renderer.render = function (scene,camera) {
          if (!installed) {
            installed = true;
            const fallback = this.debug.onShaderError;
            this.debug.onShaderError = (gl,program,vertex,fragment) => {
              console.error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment)].join('\n'));
              fallback?.(gl,program,vertex,fragment);
            };
          }
          if (!nesting && scene.userData.environmentSelection) window.__visual = {renderer,scene,camera};
          nesting++;
          try { return render.call(this,scene,camera); } finally { nesting--; }
        };
      });
    });
    for (const test of (process.argv[2] || 'puget:original,puget:both,georgia:volumetric').split(',')) {
      const [site,preset,timeOfDay,weather] = test.split(':');
      const params = new URLSearchParams(cases[site]);
      if (preset !== 'original') params.set('lightEffects',preset);
      if (timeOfDay) params.set('timeOfDay',timeOfDay);
      if (weather) params.set('weather',weather);
      if (process.env.WILDLOOM_LIGHT_SEED) params.set('seed',process.env.WILDLOOM_LIGHT_SEED);
      await page.goto('http://localhost:3001/explore?' + params,{waitUntil:'domcontentloaded',timeout:90000});
      await page.locator('[data-testid=forest-stage][data-state=ready]').waitFor({timeout:90000}).catch(error => {
        throw Error(errors.join('\n') || error.message);
      });
      await page.waitForFunction(({preset,timeOfDay,weather}) => {
        const art = window.__visual?.scene.userData;
        return art && art.labAssetsReady !== false && (!timeOfDay || art.timeOfDaySkyReady) && (!weather || art.weatherSkyReady)
          && (art.lightingEffects?.preset ?? 'original') === preset;
      },{preset,timeOfDay,weather},{timeout:60000});
      const frame = await page.evaluate(mobile => {
        const {renderer,scene,camera} = window.__visual;
        const art = scene.userData;
        renderer.setPixelRatio(mobile ? .85 : 1);
        renderer.setSize(640,360,false);
        camera.aspect = 16/9;
        if (art.recipeEye) { camera.position.fromArray(art.recipeEye.position); camera.lookAt(...art.recipeEye.target); }
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        art.waterfront?.setTime(2.75);
        art.weather?.setTime(2.75);
        renderer.shadowMap.needsUpdate = true;
        const draw = art.lightingEffects?.render ?? (()=>renderer.render(scene,camera));
        draw();
        const start = performance.now();
        for (let i=0;i<3;i++) draw();
        const cpuSubmissionMs = (performance.now()-start)/3;
        const target = art.lightingEffects?.target;
        return {image:renderer.domElement.toDataURL(),camera:camera.position.toArray(),orientation:camera.quaternion.toArray(),
          fov:camera.fov,exposure:renderer.toneMappingExposure,quality:renderer.getPixelRatio(),cpuSubmissionMs,
          calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,shadowMap:renderer.shadowMap.enabled,
          gatherSize:target ? [target.width,target.height] : null,steps:art.lightingEffects?.steps ?? 0};
      },mobile);
      if (errors.length) throw Error(errors.join('\n'));
      const name = [site,preset,timeOfDay,weather,mobile?'mobile':''].filter(Boolean).join('-');
      fs.writeFileSync(root+'/'+name+'.png',Buffer.from(frame.image.split(',')[1],'base64'));
      delete frame.image;
      fs.writeFileSync(root+'/'+name+'.json',JSON.stringify({url:page.url(),...frame},null,2)+'\n');
      console.log(name,frame.calls,frame.triangles,frame.gatherSize,frame.cpuSubmissionMs.toFixed(2));
    }
  } finally {await browser.close();}
}
capture().catch(error=>{console.error(error);process.exitCode=1;});
