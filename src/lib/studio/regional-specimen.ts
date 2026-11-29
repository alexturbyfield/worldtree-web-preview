import * as T from 'three';
import type {SceneTree} from '../forest/recipe';
import type {AtelierSpecimen} from '../forest/render-types';
import {corkOakHero, corkWoodGeometry, mountCorkOakHero} from '../forest/cork-oak-hero';
import {regionalPineModel} from '../forest/tropical-pine';
import {oocarpaGrowth} from './oocarpa';
import {nearBorealNeedles,terminalPineNeedles} from '../forest/wave2-boreal-geometry';

export const regionalStudies = {
  'cork-oak': {name:'Cork oak', scientificName:'Quercus suber', control:'Forward scaffold reach',
    references:'https://trees.stanford.edu/ENCYC/QUEsuber'},
  oocarpa: {name:'Mexican yellow pine', scientificName:'Pinus oocarpa', control:'Lateral crown development',
    references:'https://www.conifers.org/pi/Pinus_oocarpa.php'},
} as const;
export type RegionalStudy = keyof typeof regionalStudies;

export function regionalSpecimen(id:RegionalStudy, source:SceneTree, seed:string, amount:number, scaffold:boolean):AtelierSpecimen {
  const tree:SceneTree={...source,seed:id==='oocarpa'?seed+'|tropical-pine-0':seed,
    position:[0,0,0],rotation:0,species:{...source.species,id,commonName:regionalStudies[id].name,scientificName:regionalStudies[id].scientificName}};
  const cork=id==='cork-oak'?corkOakHero(tree,[0,0,0],amount):undefined;
  if(!cork)tree.model=regionalPineModel(tree.seed,'Pinus oocarpa',1,true);
  if(!cork&&amount>0)tree.model=oocarpaGrowth(tree.model,amount);
  const dimensions=cork?{height:cork.height,crownWidth:11,crownDepth:9}:tree.model.dimensions;
  const focus=cork?cork.sprays[0].position:tree.model.segments.find(s=>s.depth===1&&(s.capEnd||s.r1===.008))!.b;
  return {dimensions,foliageFocus:focus,mount(scene,onError){
    const textures=new Set<T.Texture>(),loader=new T.TextureLoader();
    let pending=0,alive=true;
    const finish=()=>{pending--;if(alive){scene.userData.labAssetsReady=pending===0;scene.userData.recipeShadowDirty=true;scene.userData.artRevision=(scene.userData.artRevision??0)+1;}};
    const load=(path:string,data=false)=>{
      pending++;scene.userData.labAssetsReady=false;
      const t=loader.load(path,finish,undefined,()=>{if(alive){scene.userData.specimenAssetError=path;onError('Could not load specimen texture '+path);}finish();});
      t.colorSpace=data?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;textures.add(t);return t;
    };
    let cleanup:()=>void;
    if(cork){
      const disposeCork=mountCorkOakHero(scene,cork,load);
      const leaves=scene.getObjectByName('cork-oak-hero-leaf-sprays') as T.InstancedMesh;
      leaves.visible=!scaffold;
      cleanup=()=>{leaves.dispose();disposeCork();};
    }else{
      const wood=new T.Mesh(corkWoodGeometry(tree.model.segments),new T.MeshStandardMaterial({
        map:load('/assets/tropical-pine/bark-albedo.webp'),normalMap:load('/assets/tropical-pine/bark-normal.png',true),
        normalScale:new T.Vector2(.45,.45),roughnessMap:load('/assets/tropical-pine/bark-roughness.png',true),color:'#d8c8b4',roughness:.96}));
      const atlas=load('/assets/tropical-pine/pine-sprays.webp');
      const mesh=amount>0?terminalPineNeedles(tree.model,atlas):nearBorealNeedles({seed,trees:[tree]},atlas).mesh;
      mesh.material.alphaTest=amount>0?.24:.47;mesh.material.color.set('#c6d0a3');
      wood.castShadow=wood.receiveShadow=mesh.receiveShadow=true;mesh.visible=!scaffold;
      wood.name='specimen-pine-wood';scene.add(wood,mesh);
      cleanup=()=>{scene.remove(wood,mesh);wood.geometry.dispose();wood.material.dispose();mesh.geometry.dispose();mesh.material.dispose();};
    }
    return ()=>{alive=false;cleanup();textures.forEach(t=>t.dispose());};
  }};
}
