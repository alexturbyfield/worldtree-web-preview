import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readSeason,seasonTrees} from '../src/lib/forest/season';
import {treeBarkStyle} from '../src/lib/forest/paint-assets';
import {createSceneRecipe} from '../src/lib/forest/recipe';
import {resolveVegetation} from '../src/lib/vegetation';

test('calendar follows hemisphere, month override and local seasonal preview',()=>{
  const date=new Date('2026-10-15T12:00:00Z');
  assert.equal(readSeason('',36,date).season,'fall');
  assert.equal(readSeason('',-36,date).season,'spring');
  assert.equal(readSeason('month=1',-36,date).season,'summer');
  assert.equal(readSeason('season=winter&month=1',-36,date).season,'winter');
  assert.equal(readSeason('month=invalid&season=invalid',36,date).phase,readSeason('',36,date).phase);
});

test('seasonal rendering preserves source trees and evergreen crowns',()=>{
  const geo={ECO_ID:353,ECO_NAME:'Puget lowland forests',BIOME_NUM:5,BIOME_NAME:'Temperate Conifer Forests',REALM:'Nearctic'};
  const profile=resolveVegetation({lat:47.6,lon:-122.3,geography:geo,botanicalArea:{code:'WAS',name:'Washington'},seed:'season'});
  const recipe=createSceneRecipe(profile,{density:2});
  const source=recipe.trees[0];
  const names=['Acer palmatum','Betula pendula','Larix decidua','Pinus taeda','Quercus virginiana','Quercus ilex','Nothofagus dombeyi'];
  const stand={...recipe,trees:names.map((name,i)=>({...source,id:String(i),seed:String(i),species:{...source.species,scientificName:name}}))};
  const winter=seasonTrees(stand,10.5),fall=seasonTrees(stand,7.55);
  assert.equal(winter.trees[1].leafSeason?.retention,0);
  assert.equal(winter.trees[2].leafSeason?.needle,true);
  assert.ok(winter.trees[0].leafSeason!.litter>0);
  assert.notEqual(fall.trees[0].leafSeason!.pigment,fall.trees[1].leafSeason!.pigment);
  assert.notEqual(fall.trees[0].leafSeason!.retention,fall.trees[1].leafSeason!.retention);
  for(let i=3;i<names.length;i++)assert.equal(winter.trees[i],stand.trees[i]);
  assert.equal(seasonTrees(stand,4.55).trees[0],stand.trees[0]);
  assert.deepEqual(seasonTrees(stand,7.55).trees[0].leafSeason,fall.trees[0].leafSeason);
  assert.equal(fall.trees[0].model,stand.trees[0].model);
  assert.equal(stand.trees[0].leafSeason,undefined);
  assert.equal(seasonTrees({...stand,location:{lat:2,lon:0}},7.55).trees,stand.trees);
});

test('bark tile follows species when the scene uses a fallback scaffold',()=>{
  assert.equal(treeBarkStyle('oak','Fagus grandifolia'),2);
  assert.equal(treeBarkStyle('oak','Prunus serrulata'),3);
  assert.equal(treeBarkStyle('spruce','Pinus taeda'),1);
});
