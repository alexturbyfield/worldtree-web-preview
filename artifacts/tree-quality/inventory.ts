import fs from 'node:fs';
import {mapVisual} from '../../src/lib/forest/presets';
import {batchSpecies} from '../../src/lib/studio/species-v1';
const taxa=JSON.parse(fs.readFileSync('data/global/taxa.json','utf8'));
const models=new Set(['oak','douglas-v1',...Object.keys(batchSpecies)]);
const records=taxa.map((t:any)=>{const visual=mapVisual(t.scientificName,t.archetype??'');return {name:t.scientificName,genus:t.genus,...visual,dedicatedLibraryModel:models.has(visual.rendererPresetId??visual.presetId)};});
fs.writeFileSync('artifacts/tree-quality/catalogue-audit.json',JSON.stringify({catalogueTaxa:records.length,libraryModels:[...models],exactDesignMappings:records.filter((r:any)=>!r.fallback).length,fallbackMappings:records.filter((r:any)=>r.fallback).length,records,warning:'Catalogue mappings are not verified local occurrences. Generic fallbacks are not species reconstructions. Custom regional models may supersede these mappings.'},null,2));
console.log({taxa:records.length,models:models.size,exact:records.filter((r:any)=>!r.fallback).length,fallback:records.filter((r:any)=>r.fallback).length});
