import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lookupMappedSandscape,mappedSandscapeForScene,mappedSandscapePlaces} from '../src/lib/mapped-sandscapes';
import {resolveVegetation,defaultEnvironment} from '../src/lib/vegetation';
import {resolveEnvironmentSelection} from '../src/lib/forest/environment-registry';
import {mappedSandscapeWater} from '../src/lib/forest/mapped-sandscape-study';
import {createSceneRecipe} from '../src/lib/forest/recipe';

test('mapped scenes require polygon membership, including multipolygon holes',()=>{
  const kinds=['sandy-beach','foredune','sandy-beach','sandy-beach','shingle-beach','high-coastal-dune','coastal-dunefield','inland-dune'];
  assert.deepEqual(mappedSandscapePlaces.map(({lat,lon})=>lookupMappedSandscape(lat,lon)?.kind),kinds);
  assert.equal(lookupMappedSandscape(42.026099,-70.037),null);
  assert.equal(lookupMappedSandscape(43.906680636,-124.12939018),null);
  assert.equal(lookupMappedSandscape(0,0),null);
});

test('mapped plants stay regional and unsupported filters withhold them',()=>{
  const {lat,lon}=mappedSandscapePlaces[3];
  const input={lat,lon,geography:null,sandscape:lookupMappedSandscape(lat,lon)!};
  const profile=resolveVegetation(input);
  const recipe=createSceneRecipe(profile,{density:60});
  assert.deepEqual(recipe.landCover?.map(plant=>plant.scientificName),['Uniola paniculata','Ipomoea pes-caprae']);
  assert.ok(recipe.landCover?.every(plant=>!plant.localOccurrenceVerified&&plant.sources.length));
  assert.equal(recipe.trees.length,0);
  assert.equal(resolveVegetation({...input,environment:{...defaultEnvironment,moisture:'wet'}}).landCover?.length,0);
  assert.equal(resolveEnvironmentSelection(recipe,'autoEnvironment=global-auto-v1').route.adapter,'mapped-sandscape');
  assert.equal(resolveEnvironmentSelection({...recipe,renderMode:'diagram'},'mode=diagram').route.kind,'diagram');
});

test('explicit scene choices take precedence and inland dunes never gain an ocean',()=>{
  const [{lat,lon}]=mappedSandscapePlaces;
  for(const search of ['referenceScene=puget','geographicPilot=1','wave1=mangrove','waterfront=lake']){
    assert.equal(mappedSandscapeForScene(lat,lon,'forest',search),null);
  }
  assert.equal(mappedSandscapeForScene(lat,lon,'urban',''),null);
  const recipe=(lat:number,lon:number)=>createSceneRecipe(resolveVegetation({lat,lon,geography:null,sandscape:lookupMappedSandscape(lat,lon)!}));
  const water=mappedSandscapeWater(recipe(lat,lon));
  assert.equal(water?.mode,'ocean');
  assert.ok(water&&water.forward.x>0&&water.forward.z<0);
  for(const site of mappedSandscapePlaces.slice(-2))assert.equal(mappedSandscapeWater(recipe(site.lat,site.lon)),undefined);
});
