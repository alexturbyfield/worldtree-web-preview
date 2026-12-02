import * as T from 'three';
import type {SceneRecipe} from './recipe';
import type {CameraView} from './render-types';
import {hashSeed,randomSource} from './random';
import {meadowGeometry,meadowMaterial} from './wave1-meadow-detail';

function sandscapePlan(recipe:SceneRecipe){
  const site=recipe.sandscape!, phase=hashSeed(recipe.seed+'|sandscape')/4294967296*Math.PI*2;
  const bearing=T.MathUtils.degToRad(site.shore?.bearing??28);
  const forward=new T.Vector3(Math.sin(bearing),0,-Math.cos(bearing));
  const side=new T.Vector3(-forward.z,0,forward.x);
  const world=(x:number,y:number,depth:number):[number,number,number]=>[
    side.x*x+forward.x*depth,y,side.z*x+forward.z*depth,
  ];
  const dunefield=site.kind==='coastal-dunefield';
  const inland=!site.shore||dunefield&&site.shore.distanceM>700;
  const tall=site.kind==='high-coastal-dune'||dunefield,fore=site.kind==='foredune';
  const shingle=site.kind==='shingle-beach';
  const beach=T.MathUtils.clamp(site.shore?.distanceM??0,fore?33:tall?53:22,tall?112:fore?62:48);
  const dry=(x:number,depth:number)=>beach+.75*Math.sin(x*.045+phase)-depth;
  const viewX=inland?10:tall?12:fore?19:31;
  const viewDepth=inland?68:beach+28;
  const fromCenter=(x:number,depth:number)=>x-depth*viewX/viewDepth;
  function height(x:number,depth:number){
    if(inland){
      const wind=depth+x*(dunefield?.33:.58)+5*Math.sin(x*.052+phase)+6*Math.sin(depth*.038);
      const wave=(1+Math.sin(wind*(dunefield?.105:.145)+phase))/2;
      const crest=Math.pow(wave,dunefield?2.1:3.2);
      const variation=.55+.45*Math.sin(x*.039-depth*.023+phase);
      const ridges=(1.4+(dunefield?8.1:11.5)*T.MathUtils.smoothstep(Math.hypot(x,depth),8,77))*crest*(.54+.46*variation);
      const stage=T.MathUtils.smoothstep(Math.hypot(fromCenter(x,depth)*.87,(depth-4)*.78),4.3,13);
      return .35+ridges*(.12+.88*stage)+.35*Math.sin(x*.13+depth*.062);
    }
    const d=dry(x,depth);
    if(d<0)return Math.max(-8,d*.13);
    const shoreProfile=Math.min(1.9,d*(shingle?.105:.052));
    if(tall){
      const duneHeight=site.region==='pilat'?24:12;
      const crest=0.90+.10*Math.cos(x*.043+depth*.016)-.07*Math.sin(x*.075-depth*.035);
      const shoulder=.54*Math.exp(-(((x+24)/18)**2)-(((depth-27)/43)**2))*T.MathUtils.smoothstep(d,12,48);
      return shoreProfile+duneHeight*(T.MathUtils.smoothstep(d+3.5*Math.sin(x*.075),8,beach+7)*crest+shoulder);
    }
    if(fore){
      const ridge=d-(beach-2.5+2.8*Math.sin(x*.09+phase));
      const shoulders=T.MathUtils.smoothstep(Math.abs(fromCenter(x,depth)),3,15);
      return shoreProfile+Math.exp(-(ridge*ridge)/74)*(.34+(2.3+.9*Math.sin(x*.13+phase))*shoulders)+.55*T.MathUtils.smoothstep(d,31,53);
    }
    return shoreProfile+T.MathUtils.smoothstep(d,18,31)*(.40+.38*Math.sin(x*.14+phase));
  }
  const eye=height(0,0)+1.7;
  const camera:CameraView={position:world(0,eye,0),
    target:world(viewX,inland?eye+1.0:tall?eye*.86:eye*.68,viewDepth)};
  return {site,world,forward,side,bearing,beach,dry,height,fromCenter,camera,inland,tall,fore,shingle,dunefield,phase};
}

export function mappedSandscapeWater(recipe:SceneRecipe) {
  if(!recipe.sandscape?.shore)return;
  const plan=sandscapePlan(recipe);
  if(plan.inland)return;
  const northAtlantic=plan.shingle||plan.site.region==='oregon';
  return {
    mode:'ocean' as const,origin:new T.Vector2(),forward:plan.forward,level:0,reflectionStrength:.43,
    bank:{shallow:northAtlantic?'#54908f':'#489da2',deep:northAtlantic?'#254d67':'#235c79',agitation:1.05},
    uniforms:{
      shoreOrigin:{value:new T.Vector2()},shoreBasis:{value:new T.Vector4(plan.side.x,plan.side.z,plan.forward.x,plan.forward.z)},
      shorePhase:{value:plan.phase},shoreScale:{value:1},mappedBeach:{value:plan.beach},
    },
    shoreShader:`
      uniform vec4 shoreBasis;
      uniform float mappedBeach, shorePhase;
      float shoreDistance(vec2 point){
        vec2 local=vec2(dot(point,shoreBasis.xy),dot(point,shoreBasis.zw));
        return mappedBeach+.75*sin(local.x*.045+shorePhase)-local.y;
      }`,
  };
}

function sandMaterial(shingle:boolean) {
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:shingle?.91:.96});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 sandLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nsandLocal=position;');
    shader.fragmentShader=`
      varying vec3 sandLocal;
      float sandHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float sandNoise(vec2 p){
        vec2 f=fract(p),i=floor(p);
        f=f*f*(3.-2.*f);
        return mix(mix(sandHash(i),sandHash(i+vec2(1,0)),f.x),mix(sandHash(i+vec2(0,1)),sandHash(i+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 ground=sandLocal.xz;
      float ripplePhase=dot(ground,vec2(5.9,19.7))+3.4*sandNoise(ground*vec2(.44,.75));
      float ripple=(.47+.53*sin(ripplePhase))* ${shingle?'.0':'.085'};
      float grain=sandNoise(ground*${shingle?'74.':'105.'});
      float resolution=1.-smoothstep(.06,.23,length(fwidth(ground)));
      float speckle=sandNoise(ground*6.7);
      diffuseColor.rgb*=.92+.16*speckle+resolution*((grain-.5)*.21-ripple);
    `);
  };
  material.customProgramCacheKey=()=>shingle?'mapped-shingle':'mapped-sand';
  return material;
}

function makeSprig() {
  const vertices:number[]=[];
  for(let i=0;i<7;i++){
    const angle=i*2.4,radial=new T.Vector3(Math.cos(angle),0,Math.sin(angle)),cross=new T.Vector3(-radial.z,0,radial.x);
    const origin=new T.Vector3(0,.055+i*.021,0),mid=origin.clone().addScaledVector(radial,.15+i*.014).add(new T.Vector3(0,.10,0));
    const tip=mid.clone().addScaledVector(radial,.12);
    const left=mid.clone().addScaledVector(cross,.058),right=mid.clone().addScaledVector(cross,-.058);
    for(const point of [origin,left,mid,origin,mid,right,mid,left,tip,mid,tip,right])vertices.push(...point.toArray());
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.computeVertexNormals();
  return geometry;
}

export const mappedSandscapeStudy={
  id:'mapped-sandscape',biome:0,
  compose:(recipe:SceneRecipe)=>recipe,
  camera:(recipe:SceneRecipe)=>sandscapePlan(recipe).camera,
  mount(scene:T.Scene,recipe:SceneRecipe,sun:T.DirectionalLight,fill:T.DirectionalLight){
    const plan=sandscapePlan(recipe);
    const group=new T.Group();group.name='mapped-sandscape';
    for(const child of scene.children){
      if(child instanceof T.Mesh&&['PlaneGeometry','BoxGeometry'].includes(child.geometry.type))child.visible=false;
    }
    scene.add(group);
    scene.background=new T.Color(plan.inland?'#9cc6de':'#86b7d0');
    scene.fog=new T.Fog(scene.background,125,1050);
    const skyMap=new T.TextureLoader().load('/assets/puget-v1/sky-matte-v1.webp',()=>{
      scene.userData.artRevision=(scene.userData.artRevision??0)+1;
    });
    skyMap.colorSpace=T.SRGBColorSpace;
    const sky=new T.Mesh(new T.SphereGeometry(1100,32,20),
      new T.MeshBasicMaterial({map:skyMap,side:T.BackSide,depthWrite:false,fog:false,toneMapped:false}));
    sky.name='mapped-sandscape-sky';sky.rotation.y=-plan.bearing+.72;group.add(sky);
    sun.position.fromArray(plan.world(-48,31,33));sun.target.position.fromArray(plan.world(0,0,32));sun.intensity=3.05;
    sun.color.set(plan.inland?'#ffe4bc':'#ffedd1');
    sun.shadow.intensity=.72;sun.shadow.normalBias=.045;
    fill.intensity=.27;fill.color.set('#a3bfd1');
    scene.children.forEach(child=>{
      if(child instanceof T.HemisphereLight){
        child.intensity=.76;child.color.set('#a8cddf');child.groundColor.set('#c6a37b');
      }
    });
    const terrainMaterial=sandMaterial(plan.shingle);
    const light=new T.Color(plan.shingle?'#a29a8e':plan.dunefield?'#d7c5a5':plan.inland?'#d4a065':'#e2c49d');
    const shadow=new T.Color(plan.shingle?'#766d65':plan.dunefield?'#b6a691':plan.inland?'#b58459':'#be9f7b');
    const shade=new T.Color('#86929e');
    const wet=new T.Color(plan.shingle?'#66625c':'#9a846c'),color=new T.Color();
    const land=new T.Group();land.rotation.y=-plan.bearing;group.add(land);
    for(const [size,steps,gap] of [[192,192,0],[840,210,96]]){
      const geometry=new T.PlaneGeometry(size,size,steps,steps);
      geometry.rotateX(-Math.PI/2);
      const pos=geometry.getAttribute('position'), colors=new Float32Array(pos.count*3);
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),depth=-pos.getZ(i),height=plan.height(x,depth);
        pos.setY(i,height);
        const texture=.51+.23*Math.sin(x*.13+depth*.11)+.19*Math.sin(x*.31-depth*.12+plan.phase);
        color.copy(shadow).lerp(light,texture);
        const sideShade=T.MathUtils.smoothstep(Math.abs(plan.fromCenter(x,depth))+2*Math.sin(depth*.3+x*.44),2,11);
        const nearShade=1-T.MathUtils.smoothstep(depth+2.2*Math.sin(x*.42),-.5,6);
        const cloudEdge=1-T.MathUtils.smoothstep(depth+1.8*Math.sin(x*.67)+3*Math.sin(x*.24),5,25);
        color.lerp(shade,.36*Math.max(nearShade,sideShade*cloudEdge));
        if(!plan.inland)color.lerp(wet,1-T.MathUtils.smoothstep(plan.dry(x,depth),-.3,3.3));
        color.toArray(colors,i*3);
      }
      if(gap){
        const index=geometry.index!,triangles:number[]=[];
        for(let i=0;i<index.count;i+=3){
          const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
          const x=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3,z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3;
          if(Math.abs(x)>=gap||Math.abs(z)>=gap)triangles.push(a,b,c);
        }
        geometry.setIndex(triangles);
      }
      geometry.setAttribute('color',new T.BufferAttribute(colors,3));
      geometry.computeVertexNormals();
      const terrain=new T.Mesh(geometry,terrainMaterial);
      terrain.name='mapped-sandscape-terrain';terrain.receiveShadow=true;terrain.castShadow=!gap;
      land.add(terrain);
    }
    const random=randomSource(recipe.seed+'|sandscape-plants'),transform=new T.Object3D(),counts:Record<string,number>={};
    for(const plant of recipe.landCover??[]){
      const grassy=plant.growthForm==='grass';
      const max=plan.fore?(grassy?570:115):plan.tall?130:plan.inland?76:plan.shingle?52:112;
      const geometry=grassy?meadowGeometry(false):makeSprig();
      const material=grassy?meadowMaterial():new T.MeshStandardMaterial({side:T.DoubleSide,roughness:1});
      const mesh=new T.InstancedMesh(geometry,material,max);
      mesh.name='sandscape-plant:'+plant.id;
      let placed=0;
      for(let attempt=0;attempt<max*18&&placed<max;attempt++){
        const close=attempt%3===0&&!plan.tall;
        const x=(random()-.5)*(close?24:plan.tall?218:148),depth=close?-5+random()*29:-25+random()*(plan.beach+42);
        const d=plan.dry(x,depth),height=plan.height(x,depth);
        const patch=.53+.28*Math.sin(x*.59+depth*.31+plan.phase)+.19*Math.cos(depth*.61-x*.24);
        if(depth<14&&Math.abs(plan.fromCenter(x,depth))<3.2)continue;
        if(plan.inland?height>(plan.dunefield?2.1:1.15):d<(plan.tall?10:17)||plan.tall&&d>(plant.id==='sand-couch'?33:50)||plan.fore&&plant.growthForm==='shrub'&&d<39)continue;
        if(random()>patch*.68)continue;
        const size=(.57+random()*.69)*(plan.fore?1.12:plan.shingle?.86:plan.inland&&!grassy?1.75:.98);
        transform.position.set(x,height-.035,-depth);
        transform.rotation.set(0,random()*Math.PI*2,0);transform.scale.set(size,size,size);
        transform.updateMatrix();mesh.setMatrixAt(placed,transform.matrix);
        mesh.setColorAt(placed,color.set(plan.inland?'#92956a':grassy?'#9caa65':'#8caa7c').lerp(new T.Color('#b4a371'),random()*.45));
        placed++;
      }
      mesh.count=placed;mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();
      land.add(mesh);counts[plant.scientificName]=placed;
    }
    if(plan.shingle){
      const pebbles=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.96}),4200);
      pebbles.name='mapped-shingle-pebbles';
      for(let i=0;i<pebbles.count;i++){
        const close=i%3!==0;
        const x=(random()-.5)*(close?17:64),depth=close?-2+random()*21:-14+random()*(plan.beach+14);
        const size=.012+Math.pow(random(),2.15)*.075;
        transform.position.set(x,plan.height(x,depth),-depth);transform.scale.set(size*1.35,size*.56,size);
        transform.rotation.set(.2,random()*Math.PI*2,.1);transform.updateMatrix();
        pebbles.setMatrixAt(i,transform.matrix);
        pebbles.setColorAt(i,color.copy(shadow).lerp(wet,random()).multiplyScalar(.72+random()*.64));
      }
      pebbles.receiveShadow=true;pebbles.computeBoundingSphere();land.add(pebbles);
    }
    scene.userData.mappedSandscape={site:plan.site,vegetation:counts};
    scene.userData.recipeShadowDirty=true;
    return ()=>skyMap.dispose();
  },
};
