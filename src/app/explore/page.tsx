import {Suspense} from 'react';
import ForestExplorer from '@/components/ForestExplorer';
import queue from '../../../visual-lab/tree-refinement/queue.json';
import {sceneStudyPreset} from '@/lib/forest/library';

// Keep approval history and review evidence on the server.
const approvedSceneStudies: Record<string,string> = {};
for (const entry of queue.entries) {
  if (entry.status !== 'approved' || !('atelierUrl' in entry) || !entry.atelierUrl) continue;
  const url = new URL(entry.atelierUrl, 'https://wildloom.local');
  const preset = sceneStudyPreset(url.searchParams.get('study'));
  if (preset) approvedSceneStudies[entry.scientificName] = preset;
}

export default function Page(){return <Suspense fallback={<main className="forest-loading">Wildloom 0.1 · Opening the procedural forest explorer…</main>}><ForestExplorer approvedSceneStudies={approvedSceneStudies}/></Suspense>;}
