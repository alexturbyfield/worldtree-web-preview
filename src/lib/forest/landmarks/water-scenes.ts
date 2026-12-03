import * as T from 'three';
import {mountPamukkale} from './pamukkale';
import {batch,terrain,earthMaterial,smooth,mix,type Point} from './geometry';
import {randomSource} from '../random';
import {mountForestCanopy,type ForestCrown} from './forest-canopy';
import {mountPlitvicePool,mountPlitviceCascades,type Cascade} from './plitvice-water';
import type {LandmarkProfile} from './registry';

type Instances=Parameters<typeof batch>[3];
const tau=2*Math.PI;
const waterClock=(group:T.Group)=>(group.userData.waterClock??={value:0}) as {value:number};

export function blueWater(group:T.Group,span:number,level:number,paint:(out:T.Color,x:number,z:number)=>void,segments=128){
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
  const mesh=terrain(span,segments,()=>level,paint,m);mesh.name='landmark-water-surface';group.add(mesh);return mesh;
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

function trimWater(mesh:ReturnType<typeof blueWater>,contains:(x:number,z:number)=>boolean){
  const pos=mesh.geometry.getAttribute('position'),index=mesh.geometry.index!,keep:number[]=[];
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
    if(contains((pos.getX(a)+pos.getX(b)+pos.getX(c))/3,(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3))keep.push(a,b,c);
  }
  mesh.geometry.setIndex(keep);
}

function travertineTerraces(group:T.Group){
  const chalk=new T.Color('#e6e4d9'),cream=new T.Color('#f6eed9'),grey=new T.Color('#a5b2af');
  const aqua=new T.Color('#77b5cc'),pale=new T.Color('#bedee3'),scrub=new T.Color('#85896c');
  const base=(x:number,z:number)=>2.8+.071*Math.max(0,-z)+.44*Math.sin(x*.06+z*.09)
    +12*smooth(-z,120,225)*(.73+.27*Math.cos(x*.026));
  group.add(terrain(690,174,base,(out,x,z)=>{
    out.copy(chalk).lerp(grey,.28+.20*Math.sin(x*.075+z*.104)).lerp(scrub,smooth(-z,126,193)*.88);
  },earthMaterial('stone')));
  const terraces=[
    [-24,22,18,14,4],[15,18,16,13,4.5],[43,12,15,16,4],[-44,1,18,14,5.3],
    [-13,-1,17,13,6],[18,-9,23,14,6.7],[53,-18,18,16,7.5],[-44,-26,22,15,7.7],
    [-9,-25,22,16,8.7],[20,-43,20,17,10.0],[-30,-43,21,16,10.8],[-53,-54,19,15,10.5],
    [49,-52,26,17,10.2],[-10,-67,25,16,12.2],[24,-77,27,19,13.3],[-46,-74,19,15,13.4],
    [56,-87,26,18,14.1],[-18,-94,32,19,15.4],[15,-114,29,18,16.4],
  ];
  for(const [x,z,rx,rz,y] of terraces){
    const span=Math.max(rx,rz)*2.45;
    const edge=(u:number,v:number)=>Math.hypot(u/rx,(v+.11*u)/rz)+.065*Math.sin(u*.31+v*.39)+.019*Math.sin(v*.94-u*.84);
    const surface=terrain(span,74,(u,v)=>{
      const q=edge(u,v),lip=Math.exp(-((q-.90)**2)/.0025)*.32;
      const inside=(y-.54+lip+.16*Math.sin(u*.46+v*.51));
      const flank=1-smooth(q,.93,1.23);
      return mix(base(u+x,v+z)-.56,inside,flank);
    },(out,u,v,h)=>{
      const q=edge(u,v),rim=smooth(q,.72,.96),stain=.5+.5*Math.sin(v*.32+u*.61);
      out.copy(chalk).lerp(cream,rim*.74).lerp(grey,.17*stain+.16*smooth(h,y-1.1,y-.58));
    },earthMaterial('salt'));
    surface.name='pamukkale-mineral-rim';surface.position.set(x,0,z);group.add(surface);
    const water=blueWater(group,span,y-.23,(out,u,v)=>out.copy(aqua).lerp(pale,.24+.51*smooth(edge(u,v),.49,.90)),92);
    trimWater(water,(u,v)=>edge(u,v)<.91);
    water.position.set(x,0,z);
  }
  const shrubs:Instances=[];
  for(let i=0;i<230;i++){
    const x=109*Math.sin(i*2.39996)+31*Math.sin(i*.91),z=-146-(i%53)*1.96;
    const s=1.0+2.3*Math.sin(i*.76)**2;
    shrubs.push({at:[x,base(x,z)+s*.28,z],size:[s,s*.65,s*.91],color:i%3?'#565f43':'#767454',turn:i*.83});
  }
  batch(group,'pamukkale-dry-slope-scrub',new T.IcosahedronGeometry(1,1),shrubs);
}

function plitviceWall(group:T.Group,brink:(x:number)=>number,crest:(x:number)=>number,flows:number[],seed:string){
  const positions:number[]=[],colors:number[]=[],indices:number[]=[];
  const buff=new T.Color('#b77c46'),wet=new T.Color('#544532'),shadow=new T.Color('#101915'),lichen=new T.Color('#626a3b'),tint=new T.Color();
  const pockets=[[-33,6.5,2.8],[-19,5.5,3.8],[-3,8.3,6.1],[11,5.9,3.9],[21,6.8,3.2],[34,8.2,4.1]];
  const recess=(x:number)=>Math.max(...pockets.map(([center,width,depth])=>depth*Math.exp(-((x-center)**2)/(width*width))));
  const random=randomSource(seed+'|plitvice-tufa-face');
  const deposits=Array.from({length:790},()=>({
    x:(random()-.5)*124,y:-.45+random()*15.8,
    width:.19+random()**2*1.33,length:.20+random()**1.8*1.87,
    depth:.12+random()**1.35*.81,lean:random()-.5,phase:random()*tau,
  }));
  const channels=Array.from({length:148},()=>({
    x:(random()-.5)*124,y:-.35+random()*15.6,
    width:.21+random()*.79,length:1.3+random()**1.5*4.9,
    depth:.17+random()*.64,lean:(random()-.5)*1.55,phase:random()*tau,
  }));
  const columns=510,rows=103;
  const crossSections=Array.from({length:columns+1},(_,i)=>{
    const x=(i/columns-.5)*124;
    return {x,rockLip:crest(x),front:brink(x),pocket:recess(x),
      deposits:deposits.filter(d=>Math.abs(x-d.x)<d.width+.74),
      channels:channels.filter(d=>Math.abs(x-d.x)<d.width+1.26),
      runoff:Math.min(...flows.map(flow=>Math.abs(flow-x)))};
  });
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const section=crossSections[i],{x,rockLip,front,pocket,runoff}=section;
    const t=j/rows,y=-.42+(rockLip+.42)*t;
    const seams=.43*Math.sin(x*.69+t*2.7)+.18*Math.sin(x*1.56-t*4.1)+.074*Math.sin(x*6.2+Math.sin(y*.49));
    const shelves=.09*Math.sin(y*1.73+2.1*Math.sin(x*.27));
    let relief=0,ledges=0;
    for(const d of section.deposits){
      const v=(y-d.y)/d.length;
      if(Math.abs(v)>=1)continue;
      const u=(x-d.x-d.lean*v*.66)/d.width;
      const radius=u*u+v*v*(v<0?1.66:.95);
      const lobe=Math.max(0,1-radius);
      const scallop=lobe*(.82+.22*Math.sin(v*5.3+u*1.7+d.phase));
      relief=Math.max(relief,d.depth*scallop);
      ledges=Math.max(ledges,lobe*.74);
    }
    let incision=0;
    for(const cut of section.channels){
      const v=(y-cut.y)/cut.length;
      if(Math.abs(v)>=1)continue;
      const u=(x-cut.x-cut.lean*v-.23*Math.sin(v*3.8+cut.phase))/cut.width;
      const profile=Math.max(0,1-Math.abs(u))*Math.max(0,1-v*v);
      incision=Math.max(incision,cut.depth*Math.pow(profile,1.12));
    }
    const undercut=smooth(t,.25,.61)*(1-smooth(t,.80,1));
    const hollow=pocket*undercut;
    const faceRelief=relief*(.88+.64*smooth(runoff,.6,2.5))-incision;
    const z=front+T.MathUtils.lerp(2.75,-.51,t)+seams+shelves-hollow+faceRelief;
    positions.push(x,y,z);
    const streak=.55+.19*Math.sin(x*.68+Math.sin(y*.51))+.17*Math.sin(x*1.39-y*.21);
    tint.copy(buff).lerp(wet,.40*smooth(t,.20,.83)+.26*(1-smooth(runoff,.40,2.9))+.44*smooth(incision,.05,.66)+.08*(1-ledges));
    const ceiling=smooth(t,.35,.76)*(.72+streak*.21)+.25*smooth(hollow,.38,3.2);
    tint.lerp(shadow,Math.min(ceiling,.98)).lerp(lichen,smooth(t,.89,1)*streak*.29);
    tint.multiplyScalar(.68+.38*streak+.21*ledges);
    tint.toArray(colors,colors.length);
    if(i&&j){const q=j*(columns+1)+i,p=q-columns-1;indices.push(p-1,p,q-1,p,q,q-1);}
  }
  // Carry the rock roof back into the plateau so recesses remain enclosed from above.
  const rimStart=rows*(columns+1);
  for(let j=1;j<=6;j++)for(let i=0;i<=columns;i++){
    const rim=(rimStart+i)*3,x=positions[rim],t=j/6;
    const y=crest(x)+.16*Math.sin(x*.65+t*4.8)*Math.sin(Math.PI*t);
    const z=T.MathUtils.lerp(positions[rim+2],brink(x)-12,t);
    positions.push(x,y,z);
    tint.copy(shadow).lerp(lichen,.30+.22*t).toArray(colors,colors.length);
    if(i){
      const q=rimStart+j*(columns+1)+i,p=q-columns-1;
      indices.push(p-1,p,q-1,p,q,q-1);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const material=earthMaterial('stone'),compile=material.onBeforeCompile;
  material.side=T.DoubleSide;
  material.customProgramCacheKey=()=> 'plitvice-porous-wet-tufa';
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      vec2 face=vec2(landPoint.x,landPoint.y);
      vec2 slab=vec2(face.x+landPoint.z*.41+landNoise(face*.85)*.41,
        face.y+landNoise(face*vec2(.78,1.13))*.52);
      vec2 porePoint=slab*vec2(3.1,3.8)+.24*vec2(landNoise(slab*6.9),landNoise(slab*8.8));
      vec2 cell=floor(porePoint),local=fract(porePoint);
      float pores=0.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 stepCell=vec2(float(i),float(j)),id=cell+stepCell;
        vec2 center=.14+.72*vec2(landHash(id+3.7),landHash(id-7.4));
        float size=.055+.22*pow(landHash(id+19.9),1.85);
        vec2 delta=(stepCell+center-local)*vec2(.83+landHash(id+9.1)*.54,1.);
        float rim=smoothstep(size*.48,size*1.12,length(delta));
        pores=max(pores,(1.-rim)*smoothstep(.21,.58,landHash(id-34.1)));
      }
      float scale=1.-smoothstep(.051,.25,length(fwidth(slab)));
      float cap=landNoise(slab*vec2(8.,11.));
      float wash=landNoise(vec2(slab.x*2.26,slab.y*.47));
      float mineral=landNoise(slab*.94+vec2(1.1,-7.3));
      vec3 crust=mix(vec3(.89,.91,.88),vec3(1.14,1.02,.78),smoothstep(.28,.79,mineral));
      diffuseColor.rgb*=crust*(.74+.29*wash+.22*cap-.43*pores*scale);
      float mineralRelief=.083*cap+.093*wash-.081*pores*scale;
      #include <roughnessmap_fragment>`).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      // Warm bounce from the exposed apron fades before reaching the overhang.
      float apron=(1.-smoothstep(2.,8.6,landPoint.y))*smoothstep(-.5,1.35,landPoint.y);
      float bounce=.24+.61*landNoise(landPoint.xz*.12)+.16*landNoise(landPoint.xz*.36);
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.61,.258,.062)*apron*bounce;
      `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 tufaDx=dFdx(-vViewPosition),tufaDy=dFdy(-vViewPosition);
      vec3 tufaU=cross(tufaDy,normal),tufaV=cross(normal,tufaDx);
      float tufaDet=dot(tufaDx,tufaU);
      normal=normalize(max(.000001,abs(tufaDet))*normal-sign(tufaDet)*(dFdx(mineralRelief)*tufaU+dFdy(mineralRelief)*tufaV));`);
  };
  const cliff=new T.Mesh(geometry,material);
  cliff.name='plitvice-wet-tufa-escarpment';cliff.castShadow=cliff.receiveShadow=true;group.add(cliff);
}

export function layeredPools(group:T.Group,site:LandmarkProfile,seed:string,performance:boolean){
  if(site.id==='pamukkale')return mountPamukkale(group,site,seed,performance,()=>travertineTerraces(group));
  const random=randomSource(seed+'|plitvice');
  const brink=(x:number)=>-27+2.9*Math.sin(x*.074)+.82*Math.sin(x*.29);
  const crest=(x:number)=>14.4+.91*Math.sin(x*.23)+1.02*Math.cos(x*.077);
  const flows=[-24,-15,-10,7,10,20,24];
  const lakeSide=(z:number)=>30+10*smooth(-z,1,42)+4*Math.sin(z*.17);
  const rock=(x:number,z:number)=>{
    const distance=z-brink(x);
    const bank=smooth(Math.abs(x),lakeSide(z)-7,lakeSide(z)+14);
    const cliff=(1-smooth(distance,-10.5,-8.1))*(crest(x)+2.2+2.8*smooth(-z,48,122));
    const talus=(1-smooth(distance,3.5,11))*(.89+.49*Math.sin(x*.54));
    const cove=.72*Math.cos(x*.19+z*.143)+.36*Math.sin(x*.59-z*.48);
    return -3.15+cove+bank*(7.4+2.4*Math.sin(z*.14+x*.07))+cliff+talus+1.0*smooth(z,27,45);
  };
  const riverbank=new T.Color('#745f44'),silt=new T.Color('#b9a77e'),moss=new T.Color('#435834');
  const land=terrain(350,252,rock,(out,x,z,y)=>{
    const a=.46+.19*Math.sin(x*.63+z*.44)+.17*Math.cos(x*.28-z*.73);
    out.copy(riverbank).lerp(silt,(1-smooth(y,-3.2,1.8))*a).lerp(moss,smooth(y,-.1,7.9)*.82);
  },earthMaterial('rockface'));land.castShadow=true;group.add(land);
  plitviceWall(group,brink,crest,flows,seed);

  const cascades:Cascade[]=flows.map((x,i)=>{
    const z=brink(x),drift=[.68,-.37,-1.18,-.47,.28,-3.72,-3.38][i],height=[.25,0,-.76,-.32,-.98,-3.41,-4.25][i];
    return {source:[x,crest(x)+height,z+1.19],impact:[x+drift,.12,z+4.7+(i%3)*.28],
      width:[2.51,1.69,1.48,1.32,.60,1.73,2.04][i]};
  });
  const clock=waterClock(group);
  const releasePool=mountPlitvicePool(group,rock,cascades,clock,performance);
  const releaseSpray=mountPlitviceCascades(group,cascades,clock,seed,performance);

  const near:ForestCrown[]=[],far:ForestCrown[]=[],logs:Instances=[];
  const hues=['#354a2d','#4e6533','#708246','#587239','#79894b'];
  for(let i=0;i<650;i++){
    const z=47-random()*212,x=(random()-.5)*185,y=rock(x,z),s=1.32+random()*3.44;
    if(y<1.1||z>8&&Math.abs(x)<28)continue;
    const trunk=s*(.92+random()*.48);
    logs.push({at:[x,y+trunk*.48,z],size:[s*.075,trunk,s*.075],color:'#675642',turn:random()*tau});
    const nearby=z>-73&&Math.abs(x)<63,crowns=nearby?near:far;
    const clusters=nearby?4:2;
    for(let j=0;j<clusters;j++){
      const a=j*2.4+i*.58,r=s*(j===0?0:.55+.26*random()),h=s*(.64+random()*.48);
      crowns.push({at:[x+r*Math.cos(a),y+trunk+(j===0?s*.68:s*.34),z+r*Math.sin(a)],
        size:[h*1.09,h*.82,h*.83],color:hues[(i+j)%hues.length],turn:a,broadleaf:true});
    }
  }
  for(let i=0;i<296;i++){
    const x=(random()-.5)*102,z=brink(x)+random()*2.35-1.25;
    const y=crest(x)-.50+random()*2.15,s=.40+random()*.96;
    near.push({at:[x,y,z],size:[s*1.41,s*(.45+random()*.75),s*.80],
      color:hues[i%hues.length],turn:random()*tau,broadleaf:true});
  }
  for(let i=0;i<96;i++){
    const x=(random()-.5)*114,z=brink(x)-7-random()*12;
    const y=crest(x)+3.8+random()*7.4,s=1.3+random()*2.8;
    near.push({at:[x,y,z],size:[s*1.12,s*.85,s*.91],color:hues[(i+2)%hues.length],
      turn:random()*tau,broadleaf:true});
  }
  // Ledges and vines partially veil the cliff rim and the heads of the falls.
  for(const [center,drop,extent] of [[-31,4.9,9],[-21,2.7,6],[-7,3.5,6],[.8,5.2,8],[10.2,2.9,5],[16,4.6,5],[26,5.2,9],[35,7.5,10]]){
    for(let i=0;i<34;i++){
      const x=center+(random()-.5)*extent,t=random()**1.75;
      const size=.31+random()*.78;
      near.push({at:[x,crest(x)-t*drop,brink(x)+.46+t*2.31],size:[size*.69,size*(.78+random()*.63),size*.62],
        color:hues[(i+1)%hues.length],turn:random()*tau,broadleaf:true});
    }
  }
  for(let i=0;i<164;i++){
    const x=(random()<.5?-1:1)*(21+random()*23),z=brink(x)+4+random()*22,y=rock(x,z);
    if(y<.03)continue;
    const s=.43+random()*1.6;
    near.push({at:[x,y+s*.57,z],size:[s,s*.62,s*.86],color:hues[i%hues.length],turn:random()*tau,broadleaf:true});
  }
  batch(group,'plitvice-woodland-trunks',new T.CylinderGeometry(1,1,1,6),logs);
  const canopy=mountForestCanopy(group,near,far,seed+'|plitvice-leaves',false,performance,'plitvice');
  return {leafCards:canopy.leafCards,dispose:()=>{canopy.dispose();releasePool();releaseSpray();}};
}

export function basaltCauseway(group:T.Group,site:LandmarkProfile,seed:string){
  const random=randomSource(seed+'|basalt');
  const inlet=(x:number)=>-38+.30*x+12*Math.sin(x*.038);
  const inletWidth=(x:number)=>15*Math.exp(-((x+16)**2)/300);
  const land=(x:number,z:number)=>{
    const d=z-inlet(x)-inletWidth(x),outer=smooth(Math.abs(x+9),20,52);
    const headland=outer*(12+20*smooth(x,1,50))*(.76+.24*Math.sin(z*.044+x*.059));
    const swell=.7+.82*Math.sin(x*.114+z*.063)+.39*Math.cos(z*.19);
    return mix(-5.3,swell+headland,smooth(d,-16,15));
  };
  const grass=new T.Color('#797d59'),stone=new T.Color('#57554e'),wave=new T.Color('#9bb6b8');
  group.add(terrain(1020,211,land,(out,x,z,y)=>out.copy(stone).lerp(grass,smooth(y,5,22)*.79),earthMaterial('rockface')));
  const sea=blueWater(group,1400,.03,(out,x,z)=>{
    const shore=land(x,z),foam=(.5+.5*Math.sin(z*.77+x*.25+2.8*Math.sin(x*.15)));
    out.set('#426a76').lerp(wave,smooth(shore,-4.5,.4)*(.36+.54*Math.pow(foam,4)));
  },204);
  const compile=sea.material.onBeforeCompile;
  sea.material.customProgramCacheKey=()=> 'causeway-broken-surf';
  sea.material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      vec2 tide=ripplePoint.xz;
      float inlet=-38.+.30*tide.x+12.*sin(tide.x*.038)+15.*exp(-pow(abs(tide.x+16.),2.)/300.);
      float breakers=tide.y-inlet;
      float crest=sin(breakers*1.62+.85*sin(tide.x*.44)+.35*sin(tide.x*1.74)-landmarkWaterTime*1.4);
      float foam=pow(max(0.,crest),9.)*(1.-smoothstep(7.,24.,abs(breakers+2.6)));
      foam*=.25+.75*smoothstep(-.39,.81,sin(tide.x*.61+tide.y*.86)+.42*sin(tide.x*2.8));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.57,.69,.71),foam*.67);
      #include <roughnessmap_fragment>`);
  };
  const basalt:Instances=[],size=.57,boulders:Instances=[];
  for(let j=0;j<109;j++)for(let i=0;i<128;i++){
    const x=(i-64+(j%2)*.5)*size*1.73,z=27-j*size*1.5;
    const tongue=12+9*smooth(z,-39,14)+4*Math.sin(z*.076);
    if(z < inlet(x)+inletWidth(x)-9||Math.abs(x+5+.18*z)>tongue)continue;
    const plan=land(x,z);
    const shelf=smooth(Math.abs(x+2),12,31)*smooth(z,-40,-5);
    const h=.30+Math.max(0,Math.cos(x*.12+z*.066)+.13)*1.16+random()*.24+shelf*4.7;
    const basaltColor=['#6b6557','#504e47','#5d594d','#786e55','#49504d'][Math.floor(random()*5)];
    basalt.push({at:[x,plan+h*.42,z],size:[size*(.93+random()*.055),h,size*(.93+random()*.055)],color:basaltColor,turn:Math.PI/6});
  }
  for(let i=0;i<185;i++){
    const x=(random()-.5)*120,z=-55+random()*53,y=land(x,z),s=.22+random()**3*2.55;
    if(y>.72||y< -2.8)continue;
    boulders.push({at:[x,Math.max(-.7,y)+s*.19,z],size:[s,s*.64,s*.74],color:i%2?'#535953':'#6f6a5a',turn:random()*tau});
  }
  const columns=new T.LatheGeometry([new T.Vector2(0,-.5),new T.Vector2(1,-.5),new T.Vector2(1,.43),
    new T.Vector2(.89,.50),new T.Vector2(0,.50)],6).toNonIndexed();
  columns.deleteAttribute('normal');columns.computeVertexNormals();
  const cut=batch(group,'beveled-hexagonal-basalt',columns,basalt);
  cut.material.roughness=.69;cut.castShadow=true;
  batch(group,'causeway-wave-worn-boulders',new T.IcosahedronGeometry(1,1),boulders).castShadow=true;
}

export function napaliCliffs(group:T.Group,site:LandmarkProfile,seed:string){
  const random=randomSource(seed+'|napali');
  const shore=(z:number)=>-22+.29*z+21*Math.sin(z*.012)+11*Math.sin(z*.028);
  const relief=(x:number,z:number)=>{
    const d=x-shore(z),headlands=.63+.24*Math.sin(z*.015+1.1)+.14*Math.sin(z*.032);
    const ribAxis=z+.26*d+14*Math.sin(d*.012);
    const incision=Math.pow(.5+.5*Math.cos(ribAxis*.103+1.32*Math.sin(ribAxis*.024)),3.1);
    const fissure=.5+.5*Math.sin(ribAxis*.235-d*.028);
    const erodedRib=12*Math.cos(ribAxis*.17+d*.029)*smooth(d,13,41)*(1-smooth(d,82,150));
    const wetCliff=260*headlands*smooth(d,-6,123)-65*incision*smooth(d,-2,30)*(1-smooth(d,125,211))+erodedRib;
    const inland=115*smooth(d,81,415)*(.66+.34*Math.sin(z*.010-x*.016));
    const foot=112*Math.exp(-((x-54)**2)/3850-((z-153)**2)/1200)*smooth(x,-14,34);
    const beyondLookout=.21+.79*smooth(-z,-55,123);
    return -5+(wetCliff+inland)*beyondLookout+foot+8*fissure*smooth(d,2,61);
  };
  const grass=new T.Color('#7b8d4a'),canopy=new T.Color('#37623c'),basalt=new T.Color('#766957'),surf=new T.Color('#bbb58a');
  const coast=terrain(2450,372,(x,z)=>relief(x,z-230),(out,x,localZ,h)=>{
    const z=localZ-230;
    const xSlope=(relief(x+4,z)-relief(x-4,z))/8,zSlope=(relief(x,z+4)-relief(x,z-4))/8;
    const slope=Math.hypot(xSlope,zSlope),wave=.5+.5*Math.sin(z*.13+x*.062);
    const stratum=.5+.5*Math.sin(h*.23+z*.012+x*.018);
    out.copy(grass).lerp(canopy,.36+.36*wave).lerp(basalt,smooth(slope,.77,1.91)*(.52+.28*stratum));
    out.lerp(surf,(1-smooth(h,1,10))*.44).multiplyScalar(.88+.19*stratum);
  },earthMaterial('rockface'));
  coast.position.z=-230;group.add(coast);
  blueWater(group,4700,.056,(out,x,z)=>{
    const off=shore(z)-x,reef= .54+.38*Math.sin(z*.036)+.08*Math.cos(z*.17+x*.18);
    out.set('#1d526d').lerp(new T.Color('#55a2a0'),(1-smooth(off,1,105))*(.66+reef*.23));
    out.lerp(new T.Color('#b6ccc6'),(1-smooth(Math.abs(off),1,13))*.57*reef);
  },226);
  for(const z of [-149,-338,-581]){
    const x=shore(z)+50,y=relief(x,z),foot=shore(z)+4;
    waterfall(group,[x,y+.25,z],[foot,Math.max(.4,relief(foot,z+.25))+.1,z+.25],1.35+random()*1.6,seed+z);
  }
}
