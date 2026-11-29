import {test} from 'node:test';
import assert from 'node:assert/strict';
import {oocarpaGrowth} from '../src/lib/studio/oocarpa';
import {regionalPineModel} from '../src/lib/forest/tropical-pine';
import {corkOakHero} from '../src/lib/forest/cork-oak-hero';
import {createLabRecipe,parseLabQuery} from '../src/lib/forest/laboratory';

test('cork forward scaffold preserves all original terminal sprays and adds depth',()=>{
 const source=createLabRecipe(parseLabQuery(new URLSearchParams('structure=29'))).trees[0];
 const retained=corkOakHero(source,[0,0,0]),full=corkOakHero(source,[0,0,0],1);
 assert.deepEqual(retained,corkOakHero(source,[0,0,0],0));
 assert.deepEqual(full.sprays.slice(0,retained.sprays.length),retained.sprays);
 assert.ok(Math.max(...full.sprays.map(s=>s.position[2]))>Math.max(...retained.sprays.map(s=>s.position[2])));
 assert.deepEqual(full,corkOakHero(source,[0,0,0],1));
});
test('oocarpa lateral reach preserves scaffold count and produces repeatable connected terminals',()=>{
 const model=regionalPineModel('29|tropical-pine-0','Pinus oocarpa',1,true);
 const before=JSON.stringify(model), wide=oocarpaGrowth(model,1),compact=oocarpaGrowth(model,.15);
 assert.equal(before,JSON.stringify(model));assert.deepEqual(wide,oocarpaGrowth(model,1));
 assert.equal(wide.segments.length,compact.segments.length);
 assert.ok(wide.dimensions.crownWidth>compact.dimensions.crownWidth);
 const paths=new Set(wide.segments.map(s=>s.pathId));
 for(const s of wide.segments)if(s.depth>0){assert.ok(paths.has(s.parentPathId));assert.ok(s.r0>=s.r1);}
 assert.notDeepEqual(wide.segments,oocarpaGrowth({...model,seed:'83'},1).segments);
});
