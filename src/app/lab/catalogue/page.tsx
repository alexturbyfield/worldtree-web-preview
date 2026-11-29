import {Suspense} from 'react';
import queue from '../../../../visual-lab/tree-refinement/queue.json';
import {batchSpecies} from '@/lib/studio/species-v1';
import BotanicalCatalogue from '@/components/BotanicalCatalogue';

export default function Catalogue() {
  const records=queue.entries.map(e=>{
    const preset=('rendererPresetId' in e.modelMapping&&e.modelMapping.rendererPresetId)||e.modelMapping.presetId;
    const previous=!batchSpecies[preset]&&!['oak','douglas','douglas-v1'].includes(preset);
    const href='/lab?'+new URLSearchParams({species:preset,structure:'29',...(previous?{editor:'previous'}:{})});
    return {id:e.id,scientificName:e.scientificName,status:e.status,preset,href,fallback:e.modelMapping.fallback,
      study:'atelierUrl' in e&&typeof e.atelierUrl==='string'?e.atelierUrl:undefined};
  });
  return <Suspense fallback={<p>Loading botanical catalogue…</p>}>
    <BotanicalCatalogue records={records} statuses={queue.allowedStatuses}/>
  </Suspense>;
}
