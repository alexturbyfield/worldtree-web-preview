const fs = require('node:fs');
const {chromium} = require('playwright');
const {installVisualProbe} = require('../../scripts/studies/visual-quality.cjs');
const registry = require('../../src/lib/forest/environment-registry.json');

const cases = {
  puget: registry.entries.find(entry => entry.id === 'puget').reference.params,
  georgia: {lat:'33.75',lon:'-84.39',habitat:'forest',seed:'1',density:'18',structure:'grove-1',appearance:'garden',wind:'0',autoEnvironment:'global-auto-v1'},
  mangrove: {lat:'22.160026979',lon:'89.1116338275',habitat:'coastal',seed:'29',density:'18',structure:'grove-1',appearance:'garden',wind:'0',autoEnvironment:'global-auto-v1'},
  rainforest: {lat:'1.4925973095',lon:'112.8235346853',habitat:'forest',seed:'29',density:'18',structure:'grove-1',appearance:'garden',wind:'0',autoEnvironment:'global-auto-v1'},
};

async function capture() {
  const target = process.env.WILDLOOM_WATERFRONT_OUTPUT || 'artifacts/waterfront/round-1';
  fs.mkdirSync(target, {recursive: true});
  const queue = (process.argv[2] || 'puget:original,puget:lake,puget:river,puget:ocean').split(',');
  const mobile = process.argv[3] === 'mobile';
  const frameTimes = (process.env.WILDLOOM_WATERFRONT_FRAMES || '2.75').split(',').map(Number);
  const browser = await chromium.launch({args: ['--enable-unsafe-swiftshader']});
  const page = await browser.newPage({viewport: mobile ? {width:390,height:844} : {width:1440,height:900},
    deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce'});
  await page.addInitScript(installVisualProbe);
  await page.addInitScript(() => {
    window.__THREE_DEVTOOLS__.addEventListener('observe', event => {
      const renderer = event.detail;
      if (!renderer.isWebGLRenderer) return;
      const render = renderer.render;
      renderer.render = function (...args) {
        if (!this.debug.weatherDiagnostic) {
          const report = this.debug.onShaderError;
          this.debug.onShaderError = (gl, program, vertex, fragment) => {
            console.error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment)].join('\n'));
            report?.(gl, program, vertex, fragment);
          };
          this.debug.weatherDiagnostic = true;
        }
        return render.apply(this, args);
      };
    });
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && !/404|ERR_ABORTED/.test(message.text())) {
      errors.push(message.text());
      console.error(message.text());
    }
  });
  try {
    for (const item of queue) {
      const [name, weather, active = weather] = item.split(':');
      const params = new URLSearchParams(cases[name]);
      if (process.env.WILDLOOM_WATERFRONT_SEED) params.set('seed', process.env.WILDLOOM_WATERFRONT_SEED);
      if (process.env.WILDLOOM_WATERFRONT_TIME) params.set('timeOfDay', process.env.WILDLOOM_WATERFRONT_TIME);
      if (weather !== 'original') params.set('waterfront', weather);
      if (process.env.WILDLOOM_WATERFRONT_WEATHER) params.set('weather',process.env.WILDLOOM_WATERFRONT_WEATHER);
      await page.goto('http://localhost:3001/explore?' + params, {waitUntil:'domcontentloaded',timeout:120000});
      await page.locator('[data-testid=forest-stage][data-state=ready]').waitFor({timeout:90000}).catch(error => {
        throw new Error(errors.join('\n') || error.message);
      });
      await page.waitForFunction(preset => window.__visual?.s.userData.labAssetsReady !== false &&
        (preset === 'original' ? !!window.__visual : window.__visual?.s.userData.waterfront?.reflections), active, {timeout:90000});
      const result = await page.evaluate(({mobile,frameTimes}) => {
        const {r,s,c} = window.__visual, eye = s.userData.recipeEye;
        r.setPixelRatio(mobile ? .85 : 1);
        r.setSize(640,360,false);
        c.aspect = 16/9;
        if (eye) { c.position.fromArray(eye.position); c.lookAt(...eye.target); }
        c.updateProjectionMatrix();
        c.updateMatrixWorld();
        s.userData.weather?.setTime(2.75);
        r.shadowMap.needsUpdate = true;
        const images = frameTimes.map(time => {
          s.userData.waterfront?.setTime(time);
          r.render(s,c);
          return r.domElement.toDataURL();
        });
        const {mode:preset,level,reflections} = s.userData.waterfront ?? {};
        return {images, preset, level, reflections, route:s.userData.environmentSelection?.route?.adapter,
          position:c.position.toArray(), quaternion:c.quaternion.toArray(), fov:c.fov,
          calls:r.info.render.calls, triangles:r.info.render.triangles, points:r.info.render.points, lines:r.info.render.lines,
          available:[...document.querySelectorAll('select[aria-label="Waterfront"] option')].map(option=>option.value),
          pixelRatio:r.getPixelRatio(), time:frameTimes.length === 1 ? frameTimes[0] : frameTimes};
      }, {mobile,frameTimes});
      if ((result.preset ?? 'original') !== active || errors.length) throw Error(JSON.stringify({active,actual:result.preset,errors}));
      const id = [name, weather, mobile ? 'mobile' : ''].filter(Boolean).join('-');
      result.images.forEach((image,i) => {
        const suffix = result.images.length > 1 ? '-frame-' + String(i).padStart(2,'0') : '';
        fs.writeFileSync(target + '/' + id + suffix + '.png', Buffer.from(image.split(',')[1], 'base64'));
      });
      delete result.images;
      fs.writeFileSync(target + '/' + id + '.json', JSON.stringify({url:page.url(),...result}, null, 2) + '\n');
      console.log(id, result.route, result.calls, result.triangles, result.reflections);
    }
  } finally {
    await browser.close();
  }
}
capture().catch(error => { console.error(error); process.exitCode = 1; });
