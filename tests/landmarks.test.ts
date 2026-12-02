import assert from 'node:assert/strict';
import {test} from 'node:test';
import {activeLandmark,geographicRelation,landmarkCatalog,landmarkProfiles,landmarkUrl} from '../src/lib/forest/landmarks/registry';
import {resolveEnvironmentSelection} from '../src/lib/forest/environment-registry';

test('Landmark registry preserves unique identities, addresses and activation boundaries',()=>{
  assert.equal(landmarkCatalog.length,20);
  assert.equal(new Set(landmarkCatalog.map(site=>site.id)).size,20);
  for(const profile of landmarkProfiles){
    const query=landmarkUrl(profile).split('?')[1];
    assert.equal(activeLandmark(profile,query)?.id,profile.id);
    assert.equal(activeLandmark({lat:0,lon:0},query),undefined);
    assert.equal(activeLandmark(profile,query+'&referenceScene=puget'),undefined);
    assert.equal(activeLandmark(profile,query+'&mode=diagram'),undefined);
    const selection=resolveEnvironmentSelection({location:profile,ecoregion:null},query);
    assert.equal(selection.route.landmark?.id,profile.id);
    assert.equal(selection.checkpoint,null);
    assert.equal(selection.individualInspection,false);
  }
});

test('Discovery bearing uses the shortest spherical arc across the date line',()=>{
  const result=geographicRelation({lat:0,lon:179.9},{lat:0,lon:-179.9});
  assert.ok(Math.abs(result.km-22.24)<.1);
  assert.equal(result.bearing,90);
});
