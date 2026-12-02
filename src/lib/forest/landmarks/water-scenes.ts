import * as T from 'three';
import {batch,terrain,earthMaterial,smooth,mix,type Point} from './geometry';
import {randomSource} from '../random';
import type {LandmarkProfile} from './registry';

type Instances=Parameters<typeof batch>[3];
const tau=2*Math.PI;
const waterClock=(group:T.Group)=>(group.userData.waterClock??={value:0}) as {value:number};

export function blueWater(group:T.Group,span:number,level:number,paint:(out:T.Color,x:number,z:number)=>void){
  const m=new T.MeshStandardMaterial({vertexColors:true,metalness:.15,roughness:.23});
  m.onBeforeCompile=shader=>{
    shader.uniforms.landmarkWaterTime=waterClock(group);
    shader.vertexShader='varying vec3 ripplePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nripplePoint=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 ripplePoint; uniform float landmarkWaterTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 w=ripplePoint.xz;
      float wave=.55*sin(w.x*.9+w.y*.43+1.6*sin(w.y*.15)-landmarkWaterTime*1.1)+.45*sin(w.x*.51-w.y*1.77+landmarkWaterTime*.83);
      float distanceFade=1.-smoothstep(.12,.72,length(fwidth(w)));
      diffuseColor.rgb*=1.+wave*distanceFade*.095;
    `);
  };
  m.customProgramCacheKey=()=> 'landmark-water-surface';
  waterClock(group);
  const mesh=terrain(span,128,()=>level,paint,m);mesh.name='landmark-water-surface';group.add(mesh);return mesh;
}

export function waterfall(group:T.Group,start:Point,end:Point,width:number,seed:string){
  const random=randomSource(seed),pos:number[]=[],color:number[]=[],index:number[]=[],uvs:number[]=[];
  const a=new T.Vector3(...start),b=new T.Vector3(...end),side=new T.Vector3(b.z-a.z,0,a.x-b.x).normalize();
  if(!side.lengthSq())side.set(1,0,0);
  const lean=b.clone().sub(a).setY(0),pigment=new T.Color();
  for(let row=0;row<=24;row++)for(let col=0;col<=14;col++){
    const u=col/14-.5,v=row/24;
    const p=a.clone().addScaledVector(lean,v*v).addScaledVector(side,u*width*(1+v*.28));
    p.y=mix(a.y,b.y,v)+.19*Math.sin(col*2.37+v*7.2)*Math.sin(v*Math.PI);
    uvs.push(u+.5,v);pos.push(...p.toArray());pigment.set('#e2eeea').lerp(new T.Color('#78a9a7'),.07+random()*.35);
    pigment.toArray(color,color.length);
    if(row&&col){const k=row*15+col,j=k-15;index.push(j-1,k-1,j,k-1,k,j);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(index);g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.60,emissive:'#466b6e',emissiveIntensity:.25});
  m.onBeforeCompile=shader=>{
    shader.uniforms.landmarkWaterTime=waterClock(group);
    shader.vertexShader='varying vec2 waterfallUv;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwaterfallUv=uv;');
    shader.fragmentShader='varying vec2 waterfallUv; uniform float landmarkWaterTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float streamer=sin(waterfallUv.x*46.4+2.1*sin(waterfallUv.x*13.9));
      float flow=sin(waterfallUv.y*35.1+streamer*.9-landmarkWaterTime*4.1);
      diffuseColor.rgb*=.79+.13*streamer+.19*flow+.18*smoothstep(.74,1.,waterfallUv.y);
    `);
  };
  m.customProgramCacheKey=()=> 'landmark-waterfall-sheet';
  waterClock(group);
  const sheet=new T.Mesh(g,m);sheet.name='landmark-waterfall';group.add(sheet);
}

export function layeredPools(group:T.Group,site:LandmarkProfile,seed:string){
  const travertine=site.id==='pamukkale',random=randomSource(seed+'|pools');
  const turquoise=new T.Color(travertine?'#70bfc9':'#258d88'),shallow=new T.Color(travertine?'#addce0':'#74bac0');
  const ground=new T.Color(travertine?'#dcdcd0':'#586745'),warm=new T.Color(travertine?'#f3eee2':'#8f8d6a');
  const low=(x:number,z:number)=>-.5+.19*Math.sin(x*.33+z*.52)+2.6*smooth(z,47,71)+
    (travertine?.82:4.85)*smooth(Math.abs(x),travertine?57:37,110);
  group.add(terrain(930,155,low,(out,x,z)=>out.copy(ground).lerp(warm,.32+.23*Math.cos(x*.088+z*.14)),earthMaterial('stone')));
  blueWater(group,222,.01,(out,x,z)=>out.copy(turquoise).lerp(shallow,.15+.33*smooth(Math.abs(x+6*Math.sin(z*.10)),20,56)));
  const rimGrowth:Instances=[];
  const basins=travertine?
    [[-17,-13,30,22,6],[28,-37,37,26,8],[-23,-54,38,23,13],[14,-80,49,27,18],[-32,-94,30,22,21],[16,-118,57,31,26]]:
    [[6,-31,32,22,4],[-12,-53,44,25,7],[9,-80,37,24,12],[-9,-112,56,34,15]];
  for(const [x,z,rx,rz,h] of basins){
    const span=Math.max(rx,rz)*2.8;
    const basin=(u:number,v:number)=>Math.hypot(u/rx,v/rz)+.043*Math.sin(u*.42+v*.39)+.025*Math.sin(v*.79-u*.32);
    const rim=terrain(span,108,(u,v)=>{
      const q=basin(u,v),wall=1-smooth(q,.88,1.17),lip=Math.exp(-((q-.91)**2)/.008)*.67;
      return -1+wall*(h+1)+lip-.83*(1-smooth(q,.66,.89));
    },(out,u,v,y)=>out.copy(ground).lerp(warm,.56+.26*Math.sin(y*1.83+u*.21+v*.18)),earthMaterial(travertine?'stone':'rockface'));
    rim.position.set(x,0,z);rim.castShadow=true;group.add(rim);
    const water=blueWater(group,span,h-.13,(out,u,v)=>out.copy(turquoise).lerp(shallow,smooth(basin(u,v),.44,.88)*.88));
    const attr=water.geometry.getAttribute('position'),idx=water.geometry.index!,keep:number[]=[];
    for(let i=0;i<idx.count;i+=3){
      const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);
      const u=(attr.getX(a)+attr.getX(b)+attr.getX(c))/3,v=(attr.getZ(a)+attr.getZ(b)+attr.getZ(c))/3;
      if(basin(u,v)<.89)keep.push(a,b,c);
    }
    water.geometry.setIndex(keep);water.position.set(x,0,z);
    if(!travertine){
      for(let i=0;i<124;i++){
        const angle=random()*tau;
        if(Math.sin(angle)>.22&&Math.abs(Math.cos(angle))<.57)continue;
        const u=Math.cos(angle)*rx,v=Math.sin(angle)*rz,scale=.4+random()*1.6;
        rimGrowth.push({at:[x+u,h*(.28+.50*random()),z+v],size:[scale,scale*.65,scale*.78],
          color:['#4c6345','#60794a','#658457'][i%3],turn:angle});
      }
      for(let i=0;i<3;i++){
        const sx=x+(i-1)*rx*.38,front=z+rz*.86;
        waterfall(group,[sx,h+.12,front],[sx+1,.065,front+rz*.26],3.2+random()*3.1,seed+'|'+x+'|'+i);
      }
    }
  }
  if(!travertine){
    batch(group,'plitvice-travertine-bank-plants',new T.IcosahedronGeometry(1,1),rimGrowth);
    const crown:Instances=[],logs:Instances=[];
    for(let i=0;i<990;i++){
      const z=62-random()*270,x=(random()>.5?1:-1)*(32+random()*126),y=low(x,z),s=1.6+random()*4.5;
      crown.push({at:[x,y+s*1.80,z],size:[s,s*(.86+random()*.75),s*.81],color:['#2f4f3d','#526f48','#617b48','#426442'][i%4],turn:random()*tau});
      logs.push({at:[x,y+s*.61,z],size:[s*.07,s*1.45,s*.07],color:'#574e40'});
    }
    batch(group,'plitvice-woodland-crowns',new T.IcosahedronGeometry(1,1),crown);
    batch(group,'plitvice-woodland-trunks',new T.CylinderGeometry(1,1,1,5),logs);
  }
}

export function basaltCauseway(group:T.Group,site:LandmarkProfile,seed:string){
  const random=randomSource(seed+'|basalt'),up=new T.Color('#7a785f'),blue=new T.Color('#607982');
  const shoreline=(x:number)=>-49+.25*x+18*Math.sin(x*.035);
  const land=(x:number,z:number)=>{
    const d=z-shoreline(x),lift=smooth(z,-18,66)*smooth(Math.abs(x+14),13,67);
    const shelf=.48+smooth(d,1,28)*2.05+38*lift+.55*Math.sin(x*.067-z*.029);
    return mix(-5.3,shelf,smooth(d,-12,4));
  };
  group.add(terrain(1060,164,land,(out,x,z,y)=>out.set('#5d6755').lerp(up,.35+.18*Math.sin(x*.062-z*.071)).lerp(blue,.29*(1-smooth(y,0,7))),earthMaterial('stone')));
  blueWater(group,1550,.03,(out,x,z)=>out.set('#527c85').lerp(new T.Color('#a2b6b5'),.58*(1-smooth(shoreline(x)-z,1,24))));
  const basalt:Instances=[],size=.56;
  for(let j=0;j<132;j++)for(let i=0;i<128;i++){
    const x=(i-64+(j%2)*.5)*size*1.73,z=26-j*size*1.49;
    if(z<shoreline(x)-7||Math.abs(x+4)>(24+13*Math.sin(z*.04)))continue;
    const h=.18+Math.max(0,Math.cos(x*.11+z*.06)+.24)*2.2+random()*.26;
    const shelf=smooth(x,13,45)*(1-smooth(z,16,47));
    const notch=Math.round((h+7*shelf)/.18)*.18;
    basalt.push({at:[x,land(x,z)+notch*.43,z],size:[size*(.89+random()*.12),notch,size*(.90+random()*.1)],
      color:['#777262','#545652','#625e55','#808071','#555d57'][Math.floor(random()*5)],turn:Math.PI/6});
  }
  batch(group,'hexagonal-basalt-columns',new T.CylinderGeometry(1,1,1,6),basalt).castShadow=true;
}

export function napaliCliffs(group:T.Group,site:LandmarkProfile,seed:string){
  const random=randomSource(seed+'|napali');
  const shore=(z:number)=>-43+z*.22+26*Math.sin(z*.009)+18*Math.sin(z*.021);
  const relief=(x:number,z:number)=>{
    const d=shore(z)-x,p=(1+Math.sin(z*.036+Math.sin(z*.013)*2.5))/2;
    const flutes=.45+.39*p+.20*Math.sin(z*.118)+.072*Math.cos(z*.247+x*.04);
    return -4+265*smooth(d,-5,184)*flutes*(.81+.28*Math.sin(z*.012))+
      24*Math.cos(z*.08)*smooth(d,-8,110)+6*Math.sin(z*.31+x*.043)*smooth(d,5,90);
  };
  const grass=new T.Color('#647f3f'),canopy=new T.Color('#3b6740'),basalt=new T.Color('#8a7555'),surf=new T.Color('#cad0a3');
  group.add(terrain(2700,296,relief,(out,x,z,h)=>{
    const g=Math.abs(relief(x+4,z)-relief(x-4,z))/8;
    out.copy(grass).lerp(canopy,.39+.28*Math.cos(z*.14+x*.05)).lerp(basalt,smooth(g,1.05,2.6)*.69);
    out.lerp(surf,(1-smooth(h,0,14))*.65);
  },earthMaterial('rockface')));
  blueWater(group,4700,.056,(out,x,z)=>out.set('#2a7183').lerp(new T.Color('#7bb7b4'),(1-smooth(x-shore(z),0,106))*.73));
  for(const z of [-156,-338,-592]){
    const x=shore(z)-69,y=relief(x,z);
    waterfall(group,[x,y+.25,z],[shore(z)+1,1,z+.25],1.5+random()*2.8,seed+z);
  }
}
