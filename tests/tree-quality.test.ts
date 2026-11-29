import {test} from 'node:test';
import assert from 'node:assert/strict';
import {paintedWoodGeometry,treeBarkStyle,treeBarkTexture} from '../src/lib/forest/paint-assets';
import {generatePainterlyTree,defaultArt} from '../src/lib/forest/painterly';

test('bark families preserve smooth, plated, furrowed and pale-bark distinctions',()=>{
 assert.equal(treeBarkStyle('oak'),0);assert.equal(treeBarkStyle('ponderosa'),1);
 assert.equal(treeBarkStyle('red-mangrove'),2);assert.equal(treeBarkStyle('acai'),2);
 assert.equal(treeBarkStyle('birch'),3);assert.equal(treeBarkStyle('aspen'),3);
 const a=treeBarkTexture(),b=treeBarkTexture();assert.deepEqual(a.image.data,b.image.data);
 assert.equal(a.image.width,512);assert.equal(a.image.height,256);a.dispose();b.dispose();
});
test('curved branch joints close exactly and horizontal wood retains longitudinal texture coordinates',()=>{
 const original=generatePainterlyTree({presetId:'oak',structuralSeed:'29',appearanceSeed:'garden',...defaultArt});
 const model={...original,segments:[{a:[0,0,0] as [number,number,number],b:[1,0,0] as [number,number,number],r0:.3,r1:.2,depth:1},{a:[1,0,0] as [number,number,number],b:[1,1,0] as [number,number,number],r0:.2,r1:.1,depth:1}]};
 const snapshot=JSON.stringify(model),g=paintedWoodGeometry([{model,position:[0,0,0],rotation:0}],false,false).geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=g.getAttribute('uv');
 for(let side=0;side<7;side++)for(let axis=0;axis<3;axis++){
  assert.equal(p.array[(side*6+1)*3+axis],p.array[(42+side*6)*3+axis]);
  assert.equal(n.array[(side*6+1)*3+axis],n.array[(42+side*6)*3+axis]);
 }
 assert.ok(uv.getY(1)>uv.getY(0),'horizontal branches must not collapse to one texture row');
 assert.equal(uv.getY(1),uv.getY(42));assert.equal(p.count,84);
 assert.equal(JSON.stringify(model),snapshot);g.dispose();
 const legacy=paintedWoodGeometry([{model,position:[0,0,0],rotation:0}],false,false,false).geometry;
 assert.equal(legacy.getAttribute('uv').getY(0),legacy.getAttribute('uv').getY(1));legacy.dispose();
});
