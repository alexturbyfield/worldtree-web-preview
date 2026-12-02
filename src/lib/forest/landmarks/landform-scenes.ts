import * as T from 'three';
import {randomSource} from '../random';
import {batch,terrain,earthMaterial,smooth,mix,clamp,type Point} from './geometry';
import type {LandmarkProfile} from './registry';

type Instances=Parameters<typeof batch>[3];
const tau=2*Math.PI;

export function duneLagoons(group:T.Group,site:LandmarkProfile,seed:string,dry=false){
  const random=randomSource(seed+'|lagoons');
  const lakes=[{x:11,z:-69,w:47,d:89,a:.22},{x:-83,z:-142,w:42,d:67,a:.44},{x:96,z:-206,w:61,d:91,a:.6}];
  for(let i=0;i<30;i++){
    const x=(i%6-2.5)*153+(random()-.5)*64,z=-286-Math.floor(i/6)*128-random()*65;
    lakes.push({x,z,w:37+random()*21,d:54+random()*28,a:.24+random()*.40});
  }
  const distance=(x:number,z:number,lake:typeof lakes[0])=>{
    const dx=x-lake.x,dz=z-lake.z,cs=Math.cos(lake.a),sn=Math.sin(lake.a),u=(dx*cs-dz*sn)/lake.w;
    const v=(dx*sn+dz*cs)/lake.d;
    return Math.hypot(u+.19*v*v-.13*Math.sin(v*4.8),v)+.065*Math.sin(u*7.2+v*4.1);
  };
  const rise=(x:number,z:number)=>{
    const drift=z+x*.24+24*Math.sin(x*.016),ripple=.5+.5*Math.sin(drift*.065+.9*Math.cos(x*.024));
    const h=3+16*Math.pow(ripple,2.35)+3.7*Math.cos(x*.019-z*.019);
    let bed=2;
    for(const lk of lakes)if(Math.abs(x-lk.x)<lk.w*2.9&&Math.abs(z-lk.z)<lk.d*2.2)bed=Math.min(bed,distance(x,z,lk));
    const near=17*Math.exp(-((x+20)**2)/1180-((z-22)**2)/1400);
    return mix(-2.3,h+near,smooth(bed,.53,1.52))+.56*Math.sin(x*.075+z*.047);
  };
  const sunSand=new T.Color(site.palette[0]),shadeSand=new T.Color(site.palette[1]);
  group.add(terrain(1450,252,rise,(out,x,z,h)=>{
    const fold=.52+.29*Math.sin(x*.031-z*.039)+.13*Math.sin(z*.08+x*.092);
    out.copy(sunSand).lerp(shadeSand,fold*.68).multiplyScalar(.96+.055*smooth(h,0,30));
  },earthMaterial('sand')));
  const outside=new T.Mesh(new T.PlaneGeometry(3200,3200),new T.MeshStandardMaterial({color:'#b0bbb2',roughness:.93}));
  outside.rotation.x=-Math.PI/2;outside.position.y=-3;outside.name='dunefield-underlay';group.add(outside);
  const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.13});
  const cyan=new T.Color('#247c87'),mint=new T.Color('#6eb6a4'),film=new T.Color('#abd7c2');
  for(const lake of lakes){
    const span=Math.max(lake.w,lake.d)*2.8;
    const mesh=terrain(span,25,()=>dry?-1.14:.095,(out,x,z)=>{
      const radial=distance(x+lake.x,z+lake.z,lake);
      out.copy(cyan).lerp(mint,smooth(radial,.30,.96)).lerp(film,smooth(radial,.71,1.02)*.87);
      out.multiplyScalar(.88+.12*Math.sin(x*.85+z*.49));
    },surface);
    const pos=mesh.geometry.getAttribute('position'),indices=mesh.geometry.index!;
    const subset=[];
    for(let i=0;i<indices.count;i+=3){
      const a=indices.getX(i),b=indices.getX(i+1),c=indices.getX(i+2);
      const x=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3,z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3;
      if(distance(x+lake.x,z+lake.z,lake)<1.15)subset.push(a,b,c);
    }
    mesh.geometry.setIndex(subset);mesh.position.set(lake.x,0,lake.z);mesh.name='seasonal-dune-lagoon';group.add(mesh);
  }
}

const strataColors=['#9a5143','#b36547','#d08a56','#c99668','#ae765c','#828879','#96968b','#c4aa85',
  '#ba6351','#9d5b53','#bd795e','#d4a36d','#895d57','#917b6a'].map(value=>new T.Color(value));
export function foldedRidges(group:T.Group,site:LandmarkProfile){
  const height=(x:number,z:number)=>{
    const d=z+x*.58+37*Math.sin(x*.012)+18*Math.sin(x*.036);
    const spine=11+Math.pow(.5+.5*Math.sin(d*.044+1.4),1.9)*72;
    const swells=.74+.18*Math.sin(x*.014-z*.014)+.14*Math.cos(x*.043+z*.037);
    const gulleys=Math.pow(Math.abs(Math.sin(x*.083+z*.04)),1.9)*9;
    const back=19*smooth(-z,145,373);
    const eyeShelf=1-smooth(Math.hypot(x*.92,(z-74)*1.02),15,62);
    return mix((spine-gulleys)*swells+back,14,eyeShelf);
  };
  group.add(terrain(1700,328,height,(out,x,z,h)=>{
    const bed=(h*.094+x*.058-z*.038+2.1*Math.sin((x+z)*.024)+.85*Math.cos(z*.031));
    const u=((bed%strataColors.length)+strataColors.length)%strataColors.length;
    const i=Math.floor(u);
    out.copy(strataColors[i]).lerp(strataColors[(i+1)%strataColors.length],smooth(u-i,.63,.96));
    const near=smooth(Math.hypot(x,z-74),22,120);
    out.lerp(new T.Color(site.palette[2]),.27*(1-near)).multiplyScalar(.83+.13*Math.sin(x*.13+z*.077)+.1*smooth(h,12,80));
  },earthMaterial('rockface')));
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

export function limestoneForest(group:T.Group,site:LandmarkProfile,seed:string){
  const random=randomSource(seed+'|tsingy');
  const ground=(x:number,z:number)=>1.8+2.7*Math.sin(x*.02+z*.032)+2.9*Math.cos(z*.028)+17*smooth(z,35,63);
  group.add(terrain(1300,128,ground,(out,x,z)=>out.set('#4c6347').lerp(new T.Color('#65714d'),.44+.33*Math.sin(x*.05-z*.04)),earthMaterial('stone')));
  const rocks:Parameters<typeof polygonStacks>[1]=[],canopy:Instances=[];
  for(let i=0;i<420;i++){
    const x=(random()-.5)*(i<200?196:620),z=48-random()*(i<200?290:630);
    const gap=11+12*Math.sin(z*.021);
    if(Math.abs(x-gap)<8&&z>-85)continue;
    const y=ground(x,z),h=17+Math.pow(random(),.83)*44+11*Math.sin(x*.072+z*.038);
    const w=2.4+random()*8;
    rocks.push({x,z,y:y-3,w,d:w*(.18+random()*.47),h,kind:'spike',turn:random()*tau});
    for(let j=0;j<2;j++){
      const s=1.85+random()*2.8;
      canopy.push({at:[x+w*.6+j*1.4,y+s*.45,z+3],size:[s,s*.85,s],color:j?'#536449':'#627b42',turn:random()*tau});
    }
  }
  polygonStacks(group,rocks,site,seed);
  batch(group,'tsingy-seasonal-forest',new T.IcosahedronGeometry(1,1),canopy);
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
  hills.push([-35,-41,46],[48,-115,51],[-95,-147,42],[111,-270,50],[4,-235,56],[-178,-203,41]);
  for(const [x,z,r] of hills)lumps.push({x,z,r,y:r*(.92+random()*.3)});
  for(let row=0;row<13;row++)for(let j=0;j<12;j++){
    const z=-281-row*137-random()*115,x=(j-5.5)*(88+row*15)+(random()-.5)*77,r=22+random()*58+row*1.2;
    lumps.push({x,z,r,y:r*(.62+random()*.62)});
  }
  const near=(x:number,z:number)=>1.8*Math.sin(x*.036+z*.03)+2.2*Math.cos(z*.018);
  function heights(x:number,z:number){
    let peak=0,foot=0;
    for(const l of lumps){
      if(Math.abs(x-l.x)>l.r*1.1||Math.abs(z-l.z)>l.r*1.1)continue;
      const q=Math.hypot(x-l.x,(z-l.z)*.96)/l.r;
      const influence=l.y*Math.pow(Math.max(0,1-q*q),2.35);
      peak=Math.max(peak,influence);foot=Math.max(foot,influence/l.y);
    }
    const eye=54*smooth(z,10,55)*Math.exp(-x*x/3900);
    return {y:peak+near(x,z)+eye,foot};
  }
  const green=new T.Color('#556d3d'),brown=new T.Color(dry?'#9a7950':'#789651'),light=new T.Color(dry?'#be975c':'#789158');
  const color=(out:T.Color,x:number,z:number)=>{
    const {foot}=heights(x,z);
    const pigment=.52+.29*Math.sin(x*.05+z*.03)+.14*Math.cos(x*.34-z*.15);
    out.copy(green).lerp(brown,smooth(foot,.12,.67)*.93).lerp(light,pigment*.18);
  };
  group.add(terrain(4800,242,(x,z)=>heights(x,z).y,color,earthMaterial('forest')));
  const foreground=terrain(520,132,(x,z)=>heights(x,z).y+.06,color,earthMaterial('forest'));group.add(foreground);
  const low:Instances=[];
  for(let i=0;i<730;i++){
    const x=(random()-.5)*351,z=54-random()*460,{y,foot}=heights(x,z);
    if(foot>.18||Math.abs(x)<5&&z>16)continue;
    const s=1.1+Math.pow(random(),2)*3.5;
    low.push({at:[x,y+s*.51,z],size:[s,s*(.76+random()*.59),s*.8],color:i%3?'#3a5636':'#5a7740',turn:random()*tau});
  }
  batch(group,'bohol-valley-tree-groups',new T.IcosahedronGeometry(1,1),low);
}
