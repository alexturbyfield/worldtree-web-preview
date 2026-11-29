import * as THREE from 'three';
import {sceneLibraryStudy,librarySettings} from '../../src/lib/forest/library';
import {studioGeometry} from '../../src/lib/studio/geometry';
import {studioFoliageMaterial} from '../../src/lib/studio/renderer';
import {paintedWoodGeometry,treeBarkTexture} from '../../src/lib/forest/paint-assets';
import {batchSpecies} from '../../src/lib/studio/species-v1';
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(640,360);renderer.setPixelRatio(1);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
document.body.appendChild(renderer.domElement);
(window as any).treeStudy={ids:['oak','douglas-v1',...Object.keys(batchSpecies)],async capture(id:string,detail=false){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#bac5cd');
 scene.add(new THREE.HemisphereLight('#d4e3ec','#75634c',1.35));const key=new THREE.DirectionalLight('#ffe2a6',3);key.position.set(-12,18,12);scene.add(key);
 const study=sceneLibraryStudy(id,'29','garden',1)!;
 const foliageGeometry=studioGeometry([study],[0]),foliageMaterial=studioFoliageMaterial(librarySettings(id,'29','garden'),false);
 const atlas=foliageMaterial.uniforms.foliageMap.value;if(!atlas.image?.width)await new Promise<void>((resolve,reject)=>{const start=performance.now();const wait=()=>{if(atlas.image?.width)resolve();else if(performance.now()-start>15000)reject(Error('Foliage atlas did not load'));else setTimeout(wait,25);};wait();});
 foliageMaterial.uniforms.crownMin.value.copy(foliageGeometry.boundingBox!.min);foliageMaterial.uniforms.crownMax.value.copy(foliageGeometry.boundingBox!.max);
 const foliage=new THREE.Mesh(foliageGeometry,foliageMaterial);scene.add(foliage);
 const bark=treeBarkTexture(),woodGeometry=paintedWoodGeometry([{model:study.model,position:[0,0,0],rotation:0}],false,false).geometry;
 const woodMaterial=new THREE.MeshStandardMaterial({map:bark,bumpMap:bark,bumpScale:.024,vertexColors:true,roughness:1});scene.add(new THREE.Mesh(woodGeometry,woodMaterial));
 const box=new THREE.Box3().setFromObject(scene),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
 const camera=new THREE.PerspectiveCamera(35,16/9,.02,500);const distance=Math.max(size.y/2/Math.tan(Math.PI*35/360),size.x/2/Math.tan(Math.PI*35/360)/(16/9))+size.z*.6;
 if(detail){camera.position.set(size.x*.15,size.y*.27,size.y*.48);camera.lookAt(0,size.y*.25,0);foliage.visible=false;}else{camera.position.copy(center).add(new THREE.Vector3(.1,.06,1).normalize().multiplyScalar(distance*1.12));camera.lookAt(center);}
 renderer.render(scene,camera);const result={image:renderer.domElement.toDataURL(),id,detail,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,segments:study.model.segments.length,groups:study.groups.length};
 foliageGeometry.dispose();woodGeometry.dispose();woodMaterial.dispose();bark.dispose();foliageMaterial.uniforms.foliageMap.value.dispose();foliageMaterial.dispose();return result;
}};
