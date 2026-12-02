import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {EcoProperties} from '../src/lib/geography';
import {defaultEnvironment,resolveVegetation} from '../src/lib/vegetation';
import {createSceneRecipe} from '../src/lib/forest/recipe';
import {resolveEnvironmentSelection} from '../src/lib/forest/environment-registry';
import {openTreeCount} from '../src/lib/forest/open-tree-policy';
import {landscapeField} from '../src/lib/forest/wave1-fields';
import {wave1Study} from '../src/lib/forest/wave1';

const search='autoEnvironment=global-auto-v1&seed=73';
const sites=[
  {region:399,biome:8,realm:'Nearctic',area:'MSI',lat:32.89386,lon:-88.50888,habitat:'grassland'},
  {region:57,biome:7,realm:'Afrotropic',area:'TAN',lat:-2.3,lon:35.2,habitat:'grassland'},
  {region:581,biome:9,realm:'Nearctic',area:'FLA',lat:26.20995,lon:-80.93838,habitat:'wetland'},
  {region:749,biome:10,realm:'Palearctic',area:'ALT',lat:49.65422,lon:87.34323,habitat:'grassland'},
  {region:208,biome:13,realm:'Australasia',area:'NTA',lat:-24.27839,lon:132.85323,habitat:'grassland'},
  {region:824,biome:13,realm:'Palearctic',area:'MON',lat:43.17029,lon:105.50863,habitat:'grassland'},
  {region:103,biome:13,realm:'Afrotropic',area:'NAM',lat:-23.97638,lon:15.07421,habitat:'grassland'},
] as const;
function input(site:typeof sites[number]){
  const geography:EcoProperties={ECO_ID:site.region,ECO_NAME:'Test region',BIOME_NUM:site.biome,BIOME_NAME:'Test biome',REALM:site.realm};
  return {lat:site.lat,lon:site.lon,geography,habitat:site.habitat,botanicalArea:{code:site.area,name:site.area}};
}
function compose(profile:ReturnType<typeof resolveVegetation>,density=36){
  const recipe=createSceneRecipe(profile,{density,seed:'73',includeRegionalOpenTrees:true});
  const selection=resolveEnvironmentSelection(recipe,search);
  const study=wave1Study(recipe,search,selection.route);
  assert.ok(study);
  return {selection,result:study.compose(recipe)};
}

for(const site of sites)test('World encounter retains sourced trees in ecoregion '+site.region,()=>{
  const profile=resolveVegetation(input(site));
  assert.ok(profile.species.length);
  const {selection,result}=compose(profile);
  assert.ok(result.trees.length>0);
  assert.ok(result.trees.length<=openTreeCount(36,site.biome,site.region));
  assert.deepEqual(result.trees.map(t=>t.position),compose(profile).result.trees.map(t=>t.position));
  assert.equal(compose(profile,0).result.trees.length,0);
  const names=new Set(selection.regional?.eligibleTreeCandidates.map(t=>t.scientificName));
  for(const tree of result.trees){
    assert.ok(tree.species.scientificName&&names.has(tree.species.scientificName));
    if(site.biome===9)assert.ok(landscapeField('flooded',result.seed,tree.position[0],tree.position[2]).height>=.13);
  }
});

test('Longleaf dominates the pine savanna and the worldwide rule respects source gates',()=>{
  const site=input(sites[0]),profile=resolveVegetation(site);
  const {result}=compose(profile,60);
  const longleaf=result.trees.filter(t=>t.species.scientificName==='Pinus palustris');
  assert.ok(longleaf.length>result.trees.length/2);
  assert.ok(result.trees.some(t=>t.species.scientificName==='Pinus taeda'));
  const diagram=createSceneRecipe(profile,{renderMode:'diagram'});
  assert.equal(diagram.trees.length,18);
  assert.equal(resolveVegetation({...site,botanicalArea:null}).species.length,0);
  assert.equal(resolveVegetation({...site,environment:{...defaultEnvironment,moisture:'wet'}}).species.length,0);
  assert.equal(resolveVegetation({...site,includeOpenHabitat:false}).species.length,0);
  assert.equal(resolveVegetation({...site,geography:{...site.geography,ECO_ID:576},botanicalArea:{code:'AGE',name:'Argentina'}}).species.length,0);
});
