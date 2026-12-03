import * as T from 'three';
import {randomSource} from '../random';
import {batch,terrain,earthMaterial,smooth,mix,clamp,type Point} from './geometry';
import type {LandmarkProfile} from './registry';

type Instances=Parameters<typeof batch>[3];
const tau=2*Math.PI;

export function duneLagoons(group:T.Group,site:LandmarkProfile,seed:string,dry=false){
  const random=randomSource(seed+'|lagoons'),level=dry?-1.14:.095;
  const shore={x:49,z:-53,w:78,d:71,a:.36};
  const backLagoons=[{x:-97,z:-155,w:39,d:61,a:.44},{x:114,z:-223,w:55,d:81,a:.6}];
  for(let i=0;i<30;i++){
    const x=(i%6-2.5)*153+(random()-.5)*64,z=-286-Math.floor(i/6)*128-random()*65;
    backLagoons.push({x,z,w:37+random()*21,d:54+random()*28,a:.24+random()*.40});
  }
  const distance=(x:number,z:number,lake:typeof shore)=>{
    const dx=x-lake.x,dz=z-lake.z,cs=Math.cos(lake.a),sn=Math.sin(lake.a);
    const u=(dx*cs-dz*sn)/lake.w,v=(dx*sn+dz*cs)/lake.d;
    return Math.hypot(u+.14*v*v-.070*Math.sin(v*4.8),v)+.036*Math.sin(u*7.2+v*4.1);
  };
  const rise=(x:number,z:number)=>{
    const drift=z+x*.24+24*Math.sin(x*.016),ripple=.5+.5*Math.sin(drift*.065+.9*Math.cos(x*.024));
    const dunes=3+13.2*Math.pow(ripple,2.55)+3.2*Math.cos(x*.019-z*.019);
    let bed=2;
    for(const lk of backLagoons)if(Math.abs(x-lk.x)<lk.w*2.9&&Math.abs(z-lk.z)<lk.d*2.2)bed=Math.min(bed,distance(x,z,lk));
    const remote=mix(-2.5,dunes,smooth(bed,.50,1.49))+.30*Math.sin(x*.075+z*.047);
    const r=distance(x,z,shore);
    if(r>2.25)return remote;
    const apron=8.7+1.5*Math.sin(x*.031-z*.012);
    const basin=clamp((r-.26)/.74,0,1);
    const profile=mix(-3.15,.095,mix(basin,smooth(basin,0,1),.38)) + apron*smooth(r,1.0,1.61);
    const barZ=-40-.54*(x-24)+2.1*Math.sin(x*.087);
    const taper=smooth(x,13,37)*(1-smooth(x,115,158));
    const tongue=-2.7+(4.69+2.73*smooth(x,44,116))*taper*Math.exp(-((z-barZ)**2)/((5.9+8.7*smooth(x,23,94))**2));
    const local=Math.max(profile,tongue)+.085*Math.sin(x*.084-z*.106)*smooth(Math.abs(r-1),.015,.23);
    return mix(local,remote,smooth(r,1.46,2.25));
  };
  const alabaster=new T.Color(site.palette[0]),ivory=new T.Color(site.palette[1]),damp=new T.Color('#ccbea1');
  // Densify the sampled shoreline within the same sand mesh as the outlying dunes.
  const half=725,warp=(x:number)=>x*(.24+.76*(x/half)**2);
  const sand=terrain(half*2,328,(x,z)=>rise(warp(x),warp(z)),(out,x,z,h)=>{
    const px=warp(x),pz=warp(z);
    const fold=.54+.21*Math.sin(px*.061-pz*.043)+.14*Math.cos(pz*.086+px*.045);
    const wet=(1-smooth(h-level,.03,.49))*smooth(h-level,-.24,.012);
    out.copy(alabaster).lerp(ivory,fold*.45).lerp(damp,wet*.59);
  },earthMaterial('sand'));
  const sandPoints=sand.geometry.getAttribute('position');
  for(let i=0;i<sandPoints.count;i++){
    sandPoints.setX(i,warp(sandPoints.getX(i)));sandPoints.setZ(i,warp(sandPoints.getZ(i)));
  }
  sand.geometry.computeVertexNormals();
  sand.name='lencois-continuous-dunes-and-beach';
  group.add(sand);
  const restinga:Instances=[];
  for(const [x,z,width] of [[-31,-210,26],[33,-221,42],[88,-249,19],[130,-247,23],[175,-266,25]]){
    for(let i=0;i<62;i++){
      const px=x+(random()-.5)*width,pz=z+(random()-.5)*11+(px-x)*.08;
      const h=rise(px,pz);
      if(h<2.1||h>15.5||Math.abs(rise(px+.8,pz)-h)>.37)continue;
      const r=.33+random()*.96;
      restinga.push({at:[px,h+.29*r,pz],size:[r,r*(.40+random()*.23),r*.66],
        color:i%3?'#657252':'#535d49',turn:random()*tau});
    }
  }
  batch(group,'lencois-distant-restinga',new T.IcosahedronGeometry(1,0),restinga);
  const outside=new T.Mesh(new T.PlaneGeometry(3200,3200),new T.MeshStandardMaterial({color:'#c4ceca',roughness:.93}));
  outside.rotation.x=-Math.PI/2;outside.position.y=-3;outside.name='dunefield-underlay';group.add(outside);

  const clock=(group.userData.waterClock={value:0});
  const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.51,metalness:.018});
  surface.customProgramCacheKey=()=> 'lencois-shallow-freshwater';
  surface.onBeforeCompile=shader=>{
    shader.uniforms.lagoonTime=clock;
    shader.vertexShader='attribute float lagoonDepth; varying float waterDepth; varying vec2 ripplePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      waterDepth=lagoonDepth;
      ripplePoint=(modelMatrix*vec4(transformed,1.)).xz;
    `);
    shader.fragmentShader='uniform float lagoonTime; varying float waterDepth; varying vec2 ripplePoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 q=ripplePoint;
      float detail=1.-smoothstep(.24,1.12,length(fwidth(q)));
      float drift=lagoonTime*.67;
      float ripple=.63*sin(q.x*3.3+q.y*5.5+sin(q.x*.75-q.y*.38)*2.70-drift)
        +.37*sin(q.x*7.2-q.y*2.1+sin(q.y*.36)*1.4+drift*.72);
      float shallows=1.-smoothstep(.22,1.62,waterDepth);
      float bedRills=pow(.5+.5*sin(q.y*15.9+q.x*2.9+1.68*sin(q.x*.4)),6.);
      float glints=pow(max(0.,ripple),7.);
      diffuseColor.rgb*=1.+ripple*(.063+.075*shallows)*detail-bedRills*shallows*.13*detail;
      diffuseColor.rgb+=vec3(.27,.31,.29)*glints*detail*.13;
    `);
  };
  const blue=new T.Color('#167b89'),aqua=new T.Color('#58b5ad'),film=new T.Color('#e0d4ae');
  const watercolor=(out:T.Color,x:number,z:number)=>{
    const depth=Math.max(0,level-rise(x,z));
    out.copy(film).lerp(aqua,smooth(depth,.035,.47)).lerp(blue,smooth(depth,.38,2.24)*.92);
    out.multiplyScalar(.94+.07*Math.sin(x*.10+z*.13)*Math.cos(x*.21-z*.16));
  };
  for(const lake of [shore,...backLagoons]){
    const span=Math.max(lake.w,lake.d)*2.8;
    const mesh=terrain(span,lake===shore?124:28,()=>level,(out,x,z)=>watercolor(out,x+lake.x,z+lake.z),surface);
    const pos=mesh.geometry.getAttribute('position'),indices=mesh.geometry.index!,subset:number[]=[];
    const depths=new Float32Array(pos.count);
    for(let i=0;i<pos.count;i++)depths[i]=Math.max(0,level-rise(pos.getX(i)+lake.x,pos.getZ(i)+lake.z));
    for(let i=0;i<indices.count;i+=3){
      const a=indices.getX(i),b=indices.getX(i+1),c=indices.getX(i+2);
      const x=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3,z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3;
      if(distance(x+lake.x,z+lake.z,lake)<1.17)subset.push(a,b,c);
    }
    mesh.geometry.setAttribute('lagoonDepth',new T.BufferAttribute(depths,1));
    mesh.geometry.setIndex(subset);mesh.position.set(lake.x,0,lake.z);mesh.name='seasonal-dune-lagoon';group.add(mesh);
  }
}

const danxiaBeds=['#825041','#b54e34','#dc713f','#bc5337','#933f36','#cb8252','#e0aa67',
  '#ac7655','#9b6560','#52636b','#728481','#a7a596','#ddd2a8','#987955','#bf623d','#7c4941'].map(value=>new T.Color(value));

function tiltedSandstone(){
  const material=earthMaterial('rockface'),base=material.onBeforeCompile;
  material.customProgramCacheKey=()=> 'zhangye-tilted-sandstone-beds';
  material.onBeforeCompile=function(shader,renderer){
    base.call(this,shader,renderer);
    shader.uniforms.danxiaBeds={value:danxiaBeds};
    shader.fragmentShader='uniform vec3 danxiaBeds[16];\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 rock=landPoint;
      float sheet=rock.y+rock.x*.53-rock.z*.57
        +15.2*sin(rock.z*.014+rock.x*.007)+8.3*sin(rock.x*.030-rock.z*.010)
        +3.5*(landNoise(rock.xz*.024)-.5);
      float sequence=sheet*.115+sin(sheet*.067)*.90+sin(sheet*.238)*.23;
      float idx=floor(sequence);
      int bed=int(mod(idx,16.)),nextBed=int(mod(idx+1.,16.));
      float width=clamp(fwidth(sequence)*.6,.045,.31);
      vec3 danxiaPigment=mix(danxiaBeds[bed],danxiaBeds[nextBed],smoothstep(1.-width,1.,fract(sequence)));
      float seam=(1.-smoothstep(.025,.105+width*.42,abs(fract(sequence+.022)-.5)));
      float thin=smoothstep(.18,.80,landNoise(rock.xz*.098));
      danxiaPigment*=1.-seam*thin*.15;
      float lamina=sin(sheet*2.55+.8*landNoise(rock.xz*.31));
      danxiaPigment*=1.+.085*lamina*(1.-smoothstep(.42,1.42,fwidth(sheet)));
      float mineral=landNoise(rock.xz*.095),clast=landNoise(rock.xz*.378+rock.y*.105);
      float grainLOD=1.-smoothstep(.35,1.36,length(fwidth(rock.xz)));
      float sandGrain=landNoise(rock.xz*2.82+rock.y*.61);
      float rillCoord=rock.x*.37+rock.z*.11+2.35*landNoise(rock.xz*.016);
      float rill=pow(max(0.,sin(rillCoord)+.16*sin(rock.z*.142)),4.)*.56;
      float wind=landNoise(vec2(rock.x+rock.z*.17,rock.z*.71)*.04);
      // Erosion exposes different beds on different slopes. Weathered debris
      // softens the bands in shaded gullies while the bare crests retain them.
      float weathering=landNoise(rock.xz*.015+vec2(3.4,2.9));
      float leftRavine=(1.-smoothstep(-110.,-30.,rock.x))*smoothstep(-245.,-78.,rock.z);
      vec2 rustDistance=(rock.xz-vec2(107.,-159.))/vec2(109.,119.);
      float rustFace=exp(-dot(rustDistance,rustDistance));
      vec3 scree=mix(vec3(.078,.103,.114),vec3(.19,.177,.139),smoothstep(.22,.79,wind));
      danxiaPigment=mix(danxiaPigment,scree,.22*smoothstep(.43,.83,weathering)+leftRavine*.52);
      danxiaPigment=mix(danxiaPigment,danxiaPigment*vec3(1.22,.81,.68)+vec3(.12,.028,.009),rustFace*.58);
      float ochre=smoothstep(-12.,16.,rock.z)*smoothstep(-23.,12.,rock.x+rock.z*.27)*smoothstep(39.,57.,rock.y);
      float gravel=landNoise(rock.xz*1.53+rock.y*.37);
      float pebble=smoothstep(.59,.83,gravel)*grainLOD;
      float rubble=smoothstep(.49,.74,clast);
      vec3 ridgeSoil=mix(vec3(.57,.369,.169),vec3(.183,.137,.100),.43*rubble+.48*pebble);
      float fragments=smoothstep(.56,.92,clast)*smoothstep(.41,.71,mineral);
      danxiaPigment*=.76+.33*mineral+.23*clast+(sandGrain-.5)*.32*grainLOD;
      danxiaPigment*=1.-rill*(.13+.20*wind)-fragments*grainLOD*.28;
      // Fine sediment gathers at the bottom of the drainage.
      float sediment=(1.-smoothstep(8.,15.,rock.y))*smoothstep(-490.,-220.,rock.z);
      danxiaPigment=mix(danxiaPigment,vec3(.38,.245,.144)*(.80+.35*clast),sediment*.61);
      danxiaPigment=mix(danxiaPigment,ridgeSoil*(.86+.32*sandGrain*grainLOD),ochre*.91);
      diffuseColor.rgb=danxiaPigment;
      float etched=clast*.37+mineral*.46-rill*.49+(sandGrain-.5)*.15*grainLOD;
      etched=mix(etched,clast*.085+sandGrain*.055*grainLOD,ochre);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 danxiaDx=dFdx(-vViewPosition),danxiaDy=dFdy(-vViewPosition);
      vec3 danxiaT=cross(danxiaDy,normal),danxiaB=cross(normal,danxiaDx);
      float danxiaDet=dot(danxiaDx,danxiaT);
      normal=normalize(max(.000001,abs(danxiaDet))*normal-sign(danxiaDet)*(dFdx(etched)*danxiaT+dFdy(etched)*danxiaB));
    `);
  };
  return material;
}

export function foldedRidges(group:T.Group,site:LandmarkProfile){
  // Long tilted spines make overlapping faces that drain into the central ravine.
  const ridges=[
    [-95,13,-.51,94,36,31,1.4],[-134,-67,.39,104,42,42,2.5],[-65,-113,-.51,60,24,24,3.6],
    [77,-65,-.74,83,38,34,1.2],[141,-151,-.63,135,51,77,3.1],[48,-178,-.63,108,35,48,3.3],
    [-118,-168,.53,119,47,57,4.7],[-241,-227,-.53,153,49,85,.9],
    [49,-253,-.47,111,45,57,2.1],[159,-282,-.41,151,50,79,5.5],[292,-326,-.65,176,54,90,6.1],
    [-142,-381,-.62,177,47,99,2.8],[78,-432,-.45,154,53,83,4.2],[213,-454,-.64,187,61,108,4.8],
    [-347,-514,-.22,189,61,105,1.7],[83,-595,-.55,185,68,87,5.0],[-203,-618,-.49,202,60,99,2.4],
    [394,-636,-.51,237,52,132,1.8],[-416,-673,-.47,247,79,89,4.1],[240,-746,-.55,211,70,118,3.7],
    [-98,-804,-.59,226,75,126,5.4],[-308,-881,-.47,230,74,120,1.6],[510,-897,-.52,242,77,131,.4],
  ].map(([x,z,angle,length,shoulder,h,phase])=>({x,z,c:Math.cos(angle),s:Math.sin(angle),length,shoulder,h,phase}));
  const height=(x:number,z:number)=>{
    let mass=0;
    for(const ridge of ridges){
      const dx=x-ridge.x,dz=z-ridge.z;
      if(Math.abs(dx)>ridge.length+ridge.shoulder||Math.abs(dz)>ridge.length+ridge.shoulder)continue;
      const along=dx*ridge.c+dz*ridge.s;
      const spine=4.9*Math.sin(along*.043+ridge.phase)+2.9*Math.sin(along*.101-ridge.phase);
      const across=-dx*ridge.s+dz*ridge.c-spine;
      const stretch=across>0?1.13:.81;
      const extent=1-smooth(Math.abs(along),ridge.length*.46,ridge.length);
      const side=Math.abs(across)/(ridge.shoulder*stretch);
      const peak=Math.pow(Math.max(0,1-side),1.14)*smooth(1-side,0,.33);
      const run=.5+.5*Math.sin(along*.26+across*.105+ridge.phase+.65*Math.cos(along*.073));
      const channels=(run**4)*smooth(side,.05,.27)*(1-smooth(side,.75,1.0));
      const crest=.87+.13*Math.cos(along*.033+ridge.phase)+.075*Math.sin(along*.059-ridge.phase);
      mass=Math.max(mass,ridge.h*extent*(peak*crest-channels*.19));
    }
    // A narrow drainage beside the foreground opens into a basin between
    // the ridge ends before merging into the farther folded slopes.
    const upstream=Math.max(0,40-z);
    const gullyX=-24-.091*upstream+18*Math.sin(upstream*.019)+9*Math.sin(upstream*.008);
    const gullyWidth=14+.06*upstream;
    const gully=(1-smooth(Math.abs(x-gullyX),gullyWidth*.16,gullyWidth))
      *smooth(upstream,0,40)*(1-smooth(upstream,420,565));
    const groundRelief=4.3*Math.sin(x*.046+z*.031)+2.2*Math.cos(z*.085-x*.072);
    const gullyFloor=3+.021*upstream+.65*Math.sin(upstream*.103+x*.15);
    const ribs=.72*Math.sin(x*.42+z*.24)*Math.cos(z*.31-x*.11);
    const crestX=-.6+.63*Math.max(0,76-z)+3.8*Math.sin((z-76)*.061)*smooth(Math.abs(z-76),5,21);
    const local=4+56.7*Math.exp(-((x-crestX)**2)/1000-((z-76)**2)/1920)+ribs*.58;
    const uncut=Math.max(4+mass+groundRelief+ribs,local);
    return T.MathUtils.lerp(uncut,Math.min(uncut,gullyFloor),gully);
  };
  const shade=new T.Color(site.palette[0]),stone=new T.Color(site.palette[1]);
  const half=1200,warp=(v:number)=>v*(.27+.73*(v/half)**2);
  const layers=terrain(half*2,430,(x,z)=>height(warp(x),warp(z)),(out,x,z,y)=>
    out.copy(shade).lerp(stone,.30+.27*smooth(y,20,98)),tiltedSandstone());
  const positions=layers.geometry.getAttribute('position');
  for(let i=0;i<positions.count;i++){
    positions.setX(i,warp(positions.getX(i)));positions.setZ(i,warp(positions.getZ(i)));
  }
  layers.geometry.computeVertexNormals();layers.name='zhangye-eroded-striped-ridges';
  group.add(layers);
}

export function polygonStacks(group:T.Group,specs:{x:number;z:number;y:number;w:number;d:number;h:number;kind:'spike'|'mesa'|'mitten'|'tower';turn:number}[],site:LandmarkProfile,seed:string){
  const random=randomSource(seed+'|rockStacks'),vertices:number[]=[],colors:number[]=[],indices:number[]=[];
  const solid=new T.Color(site.palette[0]),weathered=new T.Color(site.palette[1]),dark=new T.Color(site.palette[2]),out=new T.Color();
  for(const rock of specs){
    const start=vertices.length/3,sides=rock.kind==='spike'?7:20,rings=15;
    const phase=random()*tau,cs=Math.cos(rock.turn),sn=Math.sin(rock.turn);
    for(let j=0;j<=rings;j++)for(let i=0;i<=sides;i++){
      const t=j/rings,angle=tau*i/sides,rawX=Math.cos(angle),rawZ=Math.sin(angle);
      const rounded=rock.kind==='spike'?1:1/Math.pow(Math.pow(Math.abs(rawX),4)+Math.pow(Math.abs(rawZ),4),.25);
      const foot=rock.kind==='spike'?(1-.72*smooth(t,.18,1)):(rock.kind==='tower'?1.20-.40*smooth(t,0,.56)-.52*smooth(t,.85,1):1.69-.56*smooth(t,.02,.40)-.19*t-.86*smooth(t,.922,1));
      const profile=foot*rounded*(.94+.082*Math.sin(angle*5+phase)+.025*Math.sin(t*47+angle*8+phase));
      const x=rawX*rock.w*profile,z=rawZ*rock.d*profile,y=rock.h*t;
      const knife=rock.kind==='spike'?.11*rock.h*t*Math.sin(phase+t):.03*rock.h*t*Math.sin(phase);
      vertices.push(rock.x+cs*x-sn*z+knife,rock.y+y+(rock.kind==='spike'? .21:.018)*y*Math.sin(angle+phase),rock.z+sn*x+cs*z);
      const face=.43+.21*Math.sin(angle*3.7+phase)+.18*Math.sin(t*89+angle*.7);
      out.copy(solid).lerp(weathered,face).lerp(dark,rock.kind==='spike'?.24*(1-t):.28*(.5+.5*Math.cos(y*.27)));
      out.toArray(colors,colors.length);
      if(i&&j){const b=start+j*(sides+1)+i,a=b-sides-1;indices.push(a-1,b-1,a,b-1,b,a);}
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const material=earthMaterial('rockface');material.side=T.DoubleSide;
  const mass=new T.Mesh(geometry,material);mass.name='landmark-eroded-stacks';mass.castShadow=mass.receiveShadow=true;group.add(mass);
}

export function monumentButtes(group:T.Group,site:LandmarkProfile,seed:string){
  const random=randomSource(seed+'|monument');
  const height=(x:number,z:number)=>2.5*Math.sin(x*.025+z*.019)+3.6*Math.cos(z*.013)+6*smooth(z,20,83)+.43*Math.cos(x*.16+z*.17);
  const paint=new T.Color('#a7674a'),light=new T.Color('#d39670');
  group.add(terrain(8050,210,height,(out,x,z)=>out.copy(paint).lerp(light,.52+.26*Math.sin(x*.031+z*.011)+.12*Math.sin(z*.16-x*.085)),earthMaterial('sand')));
  const rocks:Parameters<typeof polygonStacks>[1]=[
    {x:-147,z:-435,y:0,w:72,d:56,h:152,kind:'mitten',turn:.27},
    {x:-258,z:-428,y:2,w:13,d:16,h:108,kind:'mitten',turn:.34},
    {x:97,z:-608,y:3,w:89,d:68,h:176,kind:'mitten',turn:-.38},
    {x:210,z:-603,y:1,w:15,d:19,h:131,kind:'mitten',turn:-.32},
    {x:338,z:-762,y:1,w:106,d:66,h:175,kind:'mesa',turn:.42},
    {x:-520,z:-1077,y:0,w:223,d:162,h:186,kind:'mesa',turn:.48},
    {x:509,z:-1378,y:0,w:209,d:94,h:148,kind:'mesa',turn:1.13},
    {x:-55,z:-1608,y:0,w:124,d:89,h:139,kind:'mesa',turn:.98},
    {x:120,z:-1958,y:0,w:219,d:176,h:176,kind:'mesa',turn:.18},
  ];
  polygonStacks(group,rocks,site,seed);
  const sage:Instances=[],gravel:Instances=[];
  for(let i=0;i<770;i++){
    const x=(random()-.5)*128,z=86-random()*186;
    if(Math.abs(x)<4&&z>37)continue;
    const s=.045+Math.pow(random(),3)*.46;
    gravel.push({at:[x,height(x,z),z],size:[s,s*.49,s*.81],color:i%2?'#906b56':'#b78368',turn:random()*tau});
    if(i%7===0){const s=.13+random()*.43;sage.push({at:[x,height(x,z)+s*.23,z],size:[s,s*.68,s],color:i%2?'#756e46':'#62715a'});}
  }
  batch(group,'mesa-foreground-gravel',new T.IcosahedronGeometry(1,0),gravel);
  batch(group,'four-corners-shrub-forms',new T.IcosahedronGeometry(1,1),sage);
}

export function chocolateHills(group:T.Group,site:LandmarkProfile,seed:string,dry:boolean){
  const random=randomSource(seed+'|bohol'),hills:Point[]=[];
  const lumps:{x:number;z:number;r:number;y:number}[]=[];
  hills.push([-63,-78,53],[61,-119,58],[-107,-157,48],[111,-270,60],[4,-226,51],[-173,-207,45]);
  for(const [x,z,r] of hills)lumps.push({x,z,r,y:r*(.68+random()*.21)});
  for(let row=0;row<13;row++)for(let j=0;j<12;j++){
    const z=-281-row*137-random()*115,x=(j-5.5)*(88+row*15)+(random()-.5)*77,r=22+random()*58+row*1.2;
    lumps.push({x,z,r,y:r*(.62+random()*.41)});
  }
  const near=(x:number,z:number)=>1.8*Math.sin(x*.036+z*.03)+2.2*Math.cos(z*.018);
  function heights(x:number,z:number){
    let peak=0,foot=0;
    for(const l of lumps){
      if(Math.abs(x-l.x)>l.r*1.1||Math.abs(z-l.z)>l.r*1.1)continue;
      const q=Math.hypot(x-l.x,(z-l.z)*.96)/l.r;
      const influence=l.y*Math.pow(Math.max(0,1-q*q),1.65);
      peak=Math.max(peak,influence);foot=Math.max(foot,influence/l.y);
    }
    const eye=54*smooth(z,10,55)*Math.exp(-x*x/3900);
    return {y:peak+near(x,z)+eye,foot};
  }
  const green=new T.Color('#556d3d'),brown=new T.Color(dry?'#9b8457':'#789651'),light=new T.Color(dry?'#bd9e68':'#789158');
  const color=(out:T.Color,x:number,z:number)=>{
    const {foot}=heights(x,z);
    const pigment=.52+.29*Math.sin(x*.05+z*.03)+.14*Math.cos(x*.34-z*.15);
    out.copy(green).lerp(brown,smooth(foot,.12,.67)*.93).lerp(light,pigment*.18);
  };
  const extent=2400,warp=(v:number)=>v*(.41+.59*(v/extent)**2);
  const relief=terrain(extent*2,369,(x,z)=>heights(warp(x),warp(z)).y,
    (out,x,z)=>color(out,warp(x),warp(z)),earthMaterial('forest'));
  const vertices=relief.geometry.getAttribute('position');
  for(let i=0;i<vertices.count;i++){
    vertices.setX(i,warp(vertices.getX(i)));vertices.setZ(i,warp(vertices.getZ(i)));
  }
  relief.geometry.computeVertexNormals();group.add(relief);
  const low:Instances=[];
  for(let i=0;i<3150;i++){
    const x=(random()-.5)*1040,z=54-random()*991,{y,foot}=heights(x,z);
    if(foot>.20||Math.abs(x)<21&&z>21||Math.sin(x*.073-z*.064)+Math.cos(z*.083+x*.036)<-.56)continue;
    const s=1.3+Math.pow(random(),1.5)*4.4;
    low.push({at:[x,y+s*.51,z],size:[s,s*(.76+random()*.59),s*.8],color:i%3?'#2c4b3a':'#537342',turn:random()*tau});
  }
  for(let i=0;i<290;i++){
    const x=(random()-.5)*158,z=22-random()*76,{y,foot}=heights(x,z);
    if(foot>.15||Math.abs(x)<9&&z>10||Math.cos(x*.089)*Math.sin(z*.137)>.49)continue;
    const s=1.64+random()*3.3;
    low.push({at:[x,y+s*.49,z],size:[s,s*.86,s*.81],color:i%2?'#38563d':'#476743',turn:random()*tau});
  }
  batch(group,'bohol-valley-tree-groups',new T.IcosahedronGeometry(1,1),low);
}
