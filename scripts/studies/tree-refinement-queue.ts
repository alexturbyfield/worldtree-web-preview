import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {mapVisual} from '../../src/lib/forest/presets';
import {labSpecies} from '../../src/lib/forest/laboratory';

const file = 'visual-lab/tree-refinement/queue.json';
const statuses = ['unreviewed','researched','in progress','awaiting approval','approved','blocked'];
const priorityNames = ['Enterolobium cyclocarpum','Quercus suber','Pinus oocarpa'];
type Taxon = {
  id:string; scientificName:string; genus:string; growthForm:string; assetArchetype?:string;
  archetype?:string; synonyms?:string[];
};
type Habitat = {habitats:Record<string,{scientific_name:string;archetype:string}[]>};
type Review = {scientificName:string;status:string;[key:string]:unknown};
const previous = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : {};
const saved = new Map<string,Review>((previous.entries ?? []).map((row:Review)=>[row.scientificName,row]));
const records = new Map<string,{taxon:Taxon;sources:Set<string>;uses:number}>();
const aliases = new Map<string,string>();
const inputs = createHash('sha256');
function read(source:string) {
  const data=fs.readFileSync(source);
  inputs.update(source).update(data);
  return JSON.parse(data.toString());
}
function add(taxon:Taxon, source:string) {
  const name=aliases.get(taxon.scientificName) ?? taxon.scientificName;
  const current=records.get(name) ?? {taxon,sources:new Set<string>(),uses:0};
  current.sources.add(source);
  current.uses++;
  records.set(name,current);
}
function addName(name:string,source:string,archetype='',growthForm='regional tree study'){
  add({id:'regional:'+name,scientificName:name,genus:name.split(' ')[0],archetype,growthForm},source);
}
const catalogue='data/global/taxa.json';
for(const taxon of read(catalogue) as Taxon[]){
  for(const alias of taxon.synonyms ?? [])aliases.set(alias,taxon.scientificName);
  add(taxon,catalogue);
}
for (const [source,profiles] of [
  ['data/species_associations.json',read('data/species_associations.json').locality_profiles],
  ['data/profiles.json',Object.values(read('data/profiles.json').regions)],
] as [string,Habitat[]][]){
  for(const profile of profiles)for(const row of Object.values(profile.habitats).flat()){
    addName(row.scientific_name,source,row.archetype);
  }
}
for(const row of read('data/prairie-land-cover.json').plants){
  if(row.growthForm==='tree')addName(row.scientificName,'data/prairie-land-cover.json',row.representation,'tree');
}
for(const name of new Set(Object.values(labSpecies)))addName(name,'src/lib/forest/laboratory.ts');
for(const name of ['Enterolobium cyclocarpum','Bursera simaruba','Tabebuia rosea']){
  addName(name,'src/lib/forest/tropical-dry-forest.ts');
}
for(const name of ['Pinus oocarpa','Pinus maximinoi'])addName(name,'src/lib/forest/tropical-pine.ts');

const entries=Array.from(records.values(),({taxon,sources,uses})=>{
  const name=taxon.scientificName, mapping=mapVisual(name,taxon.assetArchetype ?? taxon.archetype);
  const index=priorityNames.indexOf(name);
  const distinctive=/^(Euterpe|Pandanus|Cecropia|Rhizophora|Avicennia|Ceiba|Adansonia|Araucaria|Taxodium|Salix|Ficus)$/.test(taxon.genus);
  const priority=index>=0?index:distinctive?10:uses>=3&&mapping.fallback?15:mapping.fallback?30:20;
  const prior=saved.get(name);
  if(prior && !statuses.includes(prior.status))throw Error('Unknown review status for '+name);
  return {...prior,id:taxon.id,scientificName:name,genus:taxon.genus,growthForm:taxon.growthForm,
    catalogueSource:[...sources][0],sources:[...sources],catalogueUses:uses,priority,
    priorityReason:index>=0?'Requested order':distinctive?'Distinctive growth architecture':
      priority===15?'Repeated catalogue use with a generic representation':mapping.reason,
    modelMapping:mapping,requiresHabitReview:/shrub|scrambling|caudex|monocarpic/i.test(taxon.growthForm),
    localOccurrenceVerified:prior?.localOccurrenceVerified ?? false,
    status:prior?.status ?? 'unreviewed',botanicalApproval:prior?.botanicalApproval ?? null};
}).sort((a,b)=>a.priority-b.priority||b.catalogueUses-a.catalogueUses||a.scientificName.localeCompare(b.scientificName));
const omitted=[...saved.keys()].filter(name=>!records.has(name));
if(omitted.length)throw Error('Resolve removed or renamed catalogue records before reconciling: '+omitted.join(', '));
const queue={schemaVersion:1,project:'continuous-botanical-fidelity',allowedStatuses:statuses,
  catalogueSha256:inputs.digest('hex'),scope:'Named catalogue and regional tree records, including ambiguous habits pending review. Genus-only habitat placeholders have no species identity.',
  checkpoint:previous.checkpoint ?? {maxSpecies:50,reviewInterval:50,current:entries.slice(0,50).map(e=>e.scientificName),next:entries.slice(50,100).map(e=>e.scientificName),stopForHumanReview:true},
  resume:'Read progress.md and the current species evidence. Reconcile with npx tsx scripts/studies/tree-refinement-queue.ts. Human review controls approval.',entries};
fs.mkdirSync('visual-lab/tree-refinement',{recursive:true});
fs.writeFileSync(file+'.tmp',JSON.stringify(queue,null,2)+'\n');
fs.renameSync(file+'.tmp',file);
console.log(entries.length+' resumable entries');
