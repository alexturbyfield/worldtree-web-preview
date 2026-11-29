import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStudioStudy,studioDefaults,type StudioSettings} from '../src/lib/studio/groups';
import {guanacasteId} from '../src/lib/studio/guanacaste';
import {mapVisual,presets} from '../src/lib/forest/presets';

const settings:StudioSettings={...studioDefaults,unified:true,presetId:guanacasteId,mode:'trees',view:'broadleaf'};
const grow=(patch:Partial<StudioSettings>={})=>createStudioStudy('broadleaf',{...settings,...patch});
test('guanacaste separates structural and pigment seeds and owns every leaf guide',()=>{
  const first=grow(),repeated=grow(),pigment=grow({appearance:'lichen'});
  assert.deepEqual(first,repeated);
  assert.deepEqual(first.segments,pigment.segments);
  assert.deepEqual(first.groups,pigment.groups);
  assert.notEqual(first.fronds[0].color,pigment.fronds[0].color);
  assert.deepEqual(first.fronds.map(({color,...rest})=>rest),pigment.fronds.map(({color,...rest})=>rest));
  for(const group of first.groups)assert.equal(first.segments[group.branchIndex].pathId,group.branchId);
  assert.notDeepEqual(first.segments[0],grow({structure:'41'}).segments[0]);
});
test('growth habitat, fork height and crown reach change the appropriate dimensions',()=>{
  const open=grow(),woodland=grow({growthHabitat:'woodland'});
  assert.ok(woodland.model.dimensions.height>open.model.dimensions.height);
  assert.ok(woodland.model.dimensions.crownWidth<open.model.dimensions.crownWidth);
  assert.ok(grow({clearStem:.5}).segments[19].b[1]>open.segments[19].b[1]);
  assert.ok(grow({lateralReach:1.2}).model.dimensions.crownWidth>open.model.dimensions.crownWidth);
  assert.equal(grow({mode:'leaf'}).fronds.length,1);
  assert.equal(grow({mode:'groups'}).groups.length,1);
});
test('botanical study stays outside production routing and sliders leave other species intact',()=>{
  assert.equal(Object.hasOwn(presets,guanacasteId),false);
  assert.notEqual(mapVisual('Enterolobium cyclocarpum').presetId,guanacasteId);
  const other={presetId:'oak'};
  assert.deepEqual(grow(other),grow({...other,growthHabitat:'woodland',lateralReach:1.3,clearStem:.5}));
});
