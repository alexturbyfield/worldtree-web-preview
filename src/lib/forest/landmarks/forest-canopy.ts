import * as T from 'three';
import {generateCanopyBillboards,type CanopyBillboard} from '../canopy-billboards';
import {canopyBillboardGeometry,installCanopyShader} from '../canopy-billboard-material';
import {getFoliageAtlas,coverageMipmaps} from '../foliage-atlas';
import type {CanopyClump} from '../canopy';
import type {Point} from './geometry';

export type ForestCrown={at:Point;size:Point;color:string;turn?:number;broadleaf?:boolean};

export function mountForestCanopy(group:T.Group,near:ForestCrown[],far:ForestCrown[],seed:string,japanese:boolean,performance:boolean,name='rainforest'){
  const hoh=name==='hoh';
  const atlas=getFoliageAtlas(seed,performance?256:512,!hoh);
  const texture=new T.CanvasTexture(atlas.canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.mipmaps=coverageMipmaps(atlas);texture.generateMipmaps=false;texture.anisotropy=2;
  const time={value:0},wind={value:0},object=new T.Object3D(),color=new T.Color(),lightLeaf=new T.Color('#859461');
  let leafCards=0;

  for(const [crowns,distant] of [[near,false],[far,true]] as const){
    const cards:CanopyBillboard[]=[];
    for(const [i,crown] of crowns.entries()){
      const bough:CanopyClump={id:i,position:crown.at,scale:crown.size,rotation:crown.turn??0,variant:0,
        kind:'bough',color:crown.color,interior:false,attachmentIndex:0,attachmentPoint:crown.at};
      const species=crown.broadleaf?'oak':japanese?'spruce':'douglas';
      const leaves=generateCanopyBillboards([bough],species,seed,seed,distant,performance,distant?0:.65);
      // At distance a staggered subset of larger sprays covers the same bough.
      for(const [j,leaf] of leaves.entries()){
        if(distant&&(j+i)%2||hoh&&!distant&&(j+i)%4===0)continue;
        if(distant)leaf.size=[leaf.size[0]*1.15,leaf.size[1]*1.12];
        cards.push(leaf);
      }
    }
    if(!cards.length)continue;
    const cutout={map:texture,alphaTest:distant?.34:.29,side:T.DoubleSide};
    const material=new T.MeshStandardMaterial({...cutout,roughness:.96});
    const cameraBias=hoh?(distant?.45:.23):distant?.57:.38;
    installCanopyShader(material,time,wind,cameraBias);
    const mesh=new T.InstancedMesh(canopyBillboardGeometry(cards),material,cards.length);
    for(const [i,leaf] of cards.entries()){
      object.position.set(...leaf.position);object.quaternion.set(...leaf.rotation);
      object.scale.set(...leaf.size,1);object.updateMatrix();
      mesh.setMatrixAt(i,object.matrix);mesh.setColorAt(i,color.set(leaf.color).lerp(lightLeaf,.18));
    }
    mesh.name=name+(distant?'-distant-leaf-cards':'-near-leaf-cards');
    mesh.userData.foliageBillboards=true;mesh.receiveShadow=true;
    mesh.castShadow=!distant;
    if(mesh.castShadow){
      const shadow=new T.MeshDepthMaterial({...cutout,depthPacking:T.RGBADepthPacking});
      installCanopyShader(shadow,time,wind,cameraBias);mesh.customDepthMaterial=shadow;
    }
    mesh.computeBoundingSphere();group.add(mesh);
    leafCards+=cards.length;
  }

  return {leafCards,dispose:()=>texture.dispose()};
}
