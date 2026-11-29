import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createSceneRecipe} from '../src/lib/forest/recipe';
import {sceneStudyPreset} from '../src/lib/forest/library';
import {resolveVegetation} from '../src/lib/vegetation';
import {resolveEnvironmentSelection} from '../src/lib/forest/environment-registry';
import {wave1Study} from '../src/lib/forest/wave1';
import {regionalPilotStudy} from '../src/lib/forest/regional-pilot-study';

test('approved studies replace only the visual model of eligible trees', () => {
  const geography = {
    ECO_ID: 330, ECO_NAME: 'Appalachian Piedmont forests', BIOME_NUM: 4,
    BIOME_NAME: 'Temperate Broadleaf & Mixed Forests', REALM: 'Nearctic',
  };
  const profile = resolveVegetation({
    lat: 33.75, lon: -84.39, geography, seed: 'grove-1',
    botanicalArea: {code: 'GEO', name: 'Georgia'},
  });
  const pine = profile.species.find(species => species.scientificName === 'Pinus palustris');
  assert.ok(pine, 'longleaf pine is a documented regional candidate');
  const singleSpeciesProfile = {...profile, species: [pine]};
  const options = {seed: '29', density: 2};
  const preset = sceneStudyPreset('pinus-palustris-botanical');
  assert.ok(preset);
  const approvedSceneStudies = {
    'Pinus palustris': preset,
    'Sequoia sempervirens': 'sequoia-sempervirens',
  };
  const baseline = createSceneRecipe(singleSpeciesProfile, options);
  const study = createSceneRecipe(singleSpeciesProfile, {...options, approvedSceneStudies});
  const geometryKeys = (recipe: typeof study) => recipe.trees.map(tree => [
    tree.id, tree.position, tree.rotation, tree.seed, tree.appearanceSeed, tree.species.id,
  ]);
  assert.deepEqual(geometryKeys(study), geometryKeys(baseline));
  assert.equal(study.palette.length, 1);
  assert.equal(study.palette[0].visual.atelierStudy, preset);
  assert.equal(study.palette[0].visual.presetId, baseline.palette[0].visual.presetId);
  assert.ok(study.trees.every(tree => tree.studio?.model.presetId === preset));

  const diagram = createSceneRecipe(singleSpeciesProfile, {...options, approvedSceneStudies, renderMode: 'diagram'});
  assert.ok(diagram.trees.every(tree => !tree.studio && !tree.species.visual.atelierStudy));
  const blocked = createSceneRecipe({...singleSpeciesProfile, status: 'insufficient_data'}, {...options, approvedSceneStudies});
  assert.deepEqual(blocked.palette, []);
  assert.deepEqual(blocked.trees, []);
});

test('worldwide tropical pine encounter carries eligible Atelier geometry into the stand', () => {
  const profile = resolveVegetation({
    lat: 19.03, lon: -70.92, seed: 'grove-1',
    geography: {ECO_ID: 555, ECO_NAME: 'Hispaniolan pine forests', BIOME_NUM: 3,
      BIOME_NAME: 'Tropical & Subtropical Coniferous Forests', REALM: 'Nearctic'},
    botanicalArea: {code: 'DOM', name: 'Dominican Republic'},
  });
  const options = {seed: '29', density: 18, approvedSceneStudies: {'Pinus occidentalis': 'pinus-occidentalis'}};
  const recipe = createSceneRecipe(profile, options);
  const query = 'autoEnvironment=global-auto-v1&seed=29&habitat=forest';
  const {route} = resolveEnvironmentSelection(recipe, query);
  assert.equal(route.adapter, 'tropicalpine');
  const stand = wave1Study(recipe, query, route)!.compose(recipe);
  assert.equal(stand.trees.length, 48);
  assert.ok(stand.trees.every(tree => tree.species.scientificName === 'Pinus occidentalis' &&
    tree.model.presetId === 'pinus-occidentalis' && tree.studio?.model.presetId === tree.model.presetId));

  const empty = wave1Study(recipe, query, route)!.compose({...recipe, requestedTreeCount: 0, trees: []});
  assert.deepEqual(empty.trees, []);

  // Exercise the dedicated model with an injected eligible source. This is
  // a rendering contract test and does not establish regional occurrence.
  const original = recipe.trees.find(tree => tree.species.scientificName === 'Pinus occidentalis')!;
  const oocarpa = {...original,studio:undefined,species:{...original.species,
    scientificName:'Pinus oocarpa',visual:{presetId:'pine',fallback:true,reason:'Test fallback',dedicatedStudy:'oocarpa'}}};
  const regional = route.regional!;
  const dedicated = regionalPilotStudy({...regional,
    eligibleTreeCandidates:[{scientificName:'Pinus oocarpa',sources:['test fixture']}]})!;
  const dedicatedStand = dedicated.compose({...recipe,trees:[oocarpa]});
  assert.ok(dedicatedStand.trees.slice(0,6).every(tree => !tree.species.visual.fallback &&
    tree.model.segments.some(segment => segment.depth === 2 && segment.capEnd)));
  assert.ok(dedicatedStand.trees.slice(6).every(tree => tree.species.visual.fallback));
});
