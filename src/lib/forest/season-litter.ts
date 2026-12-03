import * as T from 'three';
import {randomSource} from './random';
import type {SceneRecipe} from './recipe';

function litterTile(needles:boolean){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d')!,rand=randomSource('windblown-litter-v1');
  for(let i=0;i<(needles?1400:620);i++){
    const x=rand()*512,y=rand()*512,angle=rand()*Math.PI*2;
    const length=needles?3+rand()*4:5+rand()*8,width=length*(needles?.07:.28+rand()*.18);
    const luma=.44+rand()*.5,lobed=i%3===0;
    // Wrap individual blades over the tile edges so banks of litter stay seamless.
    for(const dx of [-512,0,512])for(const dy of [-512,0,512]){
      if(x+dx< -length||x+dx>512+length||y+dy< -length||y+dy>512+length)continue;
      ctx.save();ctx.translate(x+dx,y+dy);ctx.rotate(angle);ctx.scale(length,width);
      ctx.fillStyle='rgb('+Math.round(255*luma)+' '+Math.round(234*luma)+' '+Math.round(194*luma)+')';
      ctx.beginPath();ctx.moveTo(-1,0);
      for(const side of [1,-1])for(let j=1;j<=12;j++){
        const t=side===1?j/12:1-j/12;
        ctx.lineTo(2*t-1,side*Math.sin(Math.PI*t)*(lobed&&j%2?.68:1)+.18*t);
      }
      ctx.fill();
      if(!needles){
        ctx.strokeStyle='rgba(62,41,28,.55)';ctx.lineWidth=.10;
        ctx.beginPath();ctx.moveTo(-1.16,-.08);ctx.quadraticCurveTo(-.3,.26,.93,.18);ctx.stroke();
      }
      ctx.restore();
    }
  }
  const texture=new T.CanvasTexture(canvas);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4;
  return texture;
}

export function mountSeasonLitter(scene:T.Scene,recipe:SceneRecipe,phase:number){
  if(recipe.habitat!=='forest'||phase<6||!recipe.location||Math.abs(recipe.location.lat)<23.44)return;
  const winter=phase>=9;
  const donors=recipe.trees.flatMap(tree=>{
    const state=tree.leafSeason;
    if(state?.litter)return [{tree,pigment:state.pigment,needle:state.needle,amount:state.litter}];
    if(/^(Pinus|Picea|Abies|Pseudotsuga|Tsuga) /.test(tree.species.scientificName??''))
      return [{tree,pigment:'#b38a52',needle:true,amount:winter?.29:.38}];
    return [];
  });
  if(!donors.length)return;
  const materials=new Set<T.MeshStandardMaterial>();
  scene.traverseVisible(o=>{
    if(o instanceof T.Mesh&&!(o instanceof T.InstancedMesh)&&o.material instanceof T.MeshStandardMaterial&&
      (/(terrain|substrate|alluvial-fan)/.test(o.name)||o.receiveShadow&&o.geometry.type==='PlaneGeometry'))materials.add(o.material);
  });
  if(!materials.size)return;
  const size=128,minX=Math.min(...donors.map(({tree})=>tree.position[0]))-18,minZ=Math.min(...donors.map(({tree})=>tree.position[2]))-18;
  const spanX=Math.max(...donors.map(({tree})=>tree.position[0]))+18-minX,spanZ=Math.max(...donors.map(({tree})=>tree.position[2]))+18-minZ;
  const field=new Float32Array(size*size*4),color=new T.Color();
  for(const {tree,pigment,needle,amount} of donors){
    const [x,,z]=tree.position;
    const radius=Math.max(5.5,(tree.model.dimensions.crownWidth+tree.model.dimensions.crownDepth)*.52);
    color.set(pigment).lerp(new T.Color(winter?'#70503b':'#ab7944'),winter?.78:.36);
    for(let row=0;row<size;row++)for(let col=0;col<size;col++){
      const dx=minX+(col+.5)*spanX/size-x-1.5,dz=minZ+(row+.5)*spanZ/size-z;
      const d=(dx*dx*.72+dz*dz)/(radius*radius);
      if(d>5)continue;
      const w=amount*Math.exp(-d*.84),i=(row*size+col)*4;
      field[i]+=color.r*w;field[i+1]+=color.g*w;
      field[i+2]+=needle?w:0;field[i+3]+=w;
    }
  }
  const pixels=new Uint8Array(field.length);
  for(let i=0;i<field.length;i+=4){
    const weight=field[i+3];if(!weight)continue;
    for(let j=0;j<3;j++)pixels[i+j]=Math.round(255*field[i+j]/weight);
    pixels[i+3]=Math.round(255*(1-Math.exp(-weight*2.6)));
  }
  const deposit=new T.DataTexture(pixels,size,size);
  deposit.minFilter=deposit.magFilter=T.LinearFilter;deposit.needsUpdate=true;
  const leaves=litterTile(false),needles=litterTile(true);
  for(const material of materials){
    const prev=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.onBeforeCompile=function(shader,renderer){
      prev.call(this,shader,renderer);
      Object.assign(shader.uniforms,{seasonDeposit:{value:deposit},seasonBlades:{value:leaves},seasonNeedles:{value:needles},
        seasonBounds:{value:new T.Vector4(minX,minZ,spanX,spanZ)}});
      shader.vertexShader='varying vec2 litterWorld;\n'+shader.vertexShader.replace('#include <project_vertex>','litterWorld=(modelMatrix*vec4(transformed,1.)).xz;\n#include <project_vertex>');
      shader.fragmentShader='varying vec2 litterWorld; uniform sampler2D seasonDeposit,seasonBlades,seasonNeedles; uniform vec4 seasonBounds;\n'+shader.fragmentShader.replace('#include <lights_physical_fragment>',`
        vec2 bankUv=(litterWorld-seasonBounds.xy)/seasonBounds.zw;
        vec4 bank=texture2D(seasonDeposit,bankUv);
        float bounds=step(0.,min(bankUv.x,bankUv.y))*step(max(bankUv.x,bankUv.y),1.);
        vec2 drift=litterWorld*.17;
        float pockets=.70+.16*sin(drift.x+sin(drift.y))+.14*cos(drift.y*1.7-drift.x);
        vec2 leafUv=litterWorld/2.7+.11*vec2(sin(drift.y),cos(drift.x));
        vec4 litterBlade=texture2D(seasonBlades,leafUv),needle=texture2D(seasonNeedles,leafUv);
        vec3 dryLeaf=vec3(bank.r,bank.g,.032)*(.50+litterBlade.r*.72);
        // Compressed, older leaves form a broken bed underneath newly fallen blades.
        float bed=bank.a*(1.-bank.b)*smoothstep(.50,.93,pockets)*bounds;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.097,.045)*(.64+litterBlade.r*.62),bed*.72);
        diffuseColor.rgb=mix(diffuseColor.rgb,dryLeaf,litterBlade.a*bank.a*(1.-bank.b)*pockets*bounds);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.135,.05)*needle.r,needle.a*bank.a*bank.b*pockets*bounds);
        #include <lights_physical_fragment>`);
    };
    material.customProgramCacheKey=()=>key+'|seasonal-leaf-litter';
  }
  return ()=>{deposit.dispose();leaves.dispose();needles.dispose();};
}
