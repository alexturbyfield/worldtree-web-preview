import * as T from 'three';
import {randomSource} from '../random';
import {batch,terrain,earthMaterial,smooth,type Point} from './geometry';
import {polygonStacks} from './landform-scenes';
import {blueWater,waterfall} from './water-scenes';
import type {LandmarkProfile} from './registry';

type Rock=Parameters<typeof polygonStacks>[1][number];
type Instances=Parameters<typeof batch>[3];
export function volcanicHighlands(group:T.Group,site:LandmarkProfile,seed:string){
  const random=randomSource(seed+'|landmannalaugar');
  const valley=(z:number)=>-17+.16*z+36*Math.sin(z*.009);
  const height=(x:number,z:number)=>{
    const d=Math.abs(x-valley(z)),shoulder=smooth(d,17,151);
    const slopes=Math.pow(.5+.5*Math.cos(z*.023+x*.013+1.7*Math.sin(x*.012)),1.9);
    return .29+shoulder*(24+122*slopes+30*Math.sin(x*.014-z*.007))+
      smooth(z,13,45)*4.3+.75*Math.sin(x*.038+z*.042);
  };
  const rust=new T.Color('#a86946'),sulfur=new T.Color('#c3a279'),blue=new T.Color('#7d7c82'),grass=new T.Color('#657c45'),dark=new T.Color('#494e48');
  group.add(terrain(3800,270,height,(out,x,z,y)=>{
    const band=.51+.36*Math.sin(y*.117+x*.022+z*.010);
    const tone=.51+.46*Math.sin(z*.022-x*.016+1.83*Math.cos(x*.008));
    out.copy(rust).lerp(sulfur,band*.69).lerp(blue,smooth(tone,.28,.92)*.64).lerp(grass,(1-smooth(y,6,32))*.86);
    out.lerp(dark,.30*smooth(z,-15,33)*(1-smooth(y,20,45)));
  },earthMaterial('rockface')));
  const water=blueWater(group,520,.38,(out,x,z)=>out.set('#789e9b').lerp(new T.Color('#b1bbb2'),.38+.32*Math.sin(z*.098+x*.14)));
  water.name='landmannalaugar-valley-stream';
  const pos=water.geometry.getAttribute('position'),idx=water.geometry.index!,filtered:number[]=[];
  for(let i=0;i<idx.count;i+=3){
    const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);
    const x=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3,z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3;
    if(Math.abs(x-valley(z))<9.6)filtered.push(a,b,c);
  }
  water.geometry.setIndex(filtered);
  const material=new T.MeshBasicMaterial({color:'#d9dfd0',transparent:true,opacity:.082,depthWrite:false,fog:true});
  const steam=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),material,32),node=new T.Object3D();
  for(let i=0;i<32;i++){
    const drift=i/32,z=-94+drift*9;
    node.position.set(valley(z)+12+(random()-.5)*5+drift*8,1.6+drift*13,z+(random()-.5)*4);
    node.scale.set(1.7+drift*3,1.0+drift*2.6,1.2+drift*2);node.updateMatrix();steam.setMatrixAt(i,node.matrix);
  }
  steam.name='geothermal-steam-bank';group.add(steam);
}

export function patagonia(group:T.Group,site:LandmarkProfile,seed:string){
  const r=randomSource(seed+'|paine');
  const rise=(x:number,z:number)=>{
    const bank=Math.abs(x-19*Math.sin(z*.008)),gap=z+99+27*Math.sin(x*.023);
    const plains=4.1*Math.sin(x*.028+z*.152)+27*smooth(bank,115,245);
    return Math.max(-5,plains+15*smooth(gap,-18,53)-22*(1-smooth(bank,210,384))*(1-smooth(z,-21,29)));
  };
  const grass=new T.Color('#a49660'),dark=new T.Color('#6d6c4d');
  group.add(terrain(7500,222,rise,(out,x,z,h)=>out.copy(dark).lerp(grass,.52+.27*Math.sin(x*.045-z*.027)+.15*Math.sin(x*.29+z*.28)),earthMaterial('forest')));
  blueWater(group,4400,.22,(out,x,z)=>out.set('#589a9e').lerp(new T.Color('#a0beb6'),.16+.23*smooth(Math.abs(x),90,340)));
  const mountain:Rock[]=[
    {x:-136,z:-1130,y:-2,w:170,d:136,h:289,kind:'mesa',turn:.74},
    {x:33,z:-1190,y:-2,w:35,d:69,h:426,kind:'tower',turn:.9},
    {x:90,z:-1230,y:-2,w:39,d:54,h:455,kind:'tower',turn:-.53},
    {x:164,z:-1270,y:-2,w:40,d:66,h:399,kind:'tower',turn:.42},
    {x:299,z:-1301,y:-2,w:115,d:91,h:337,kind:'tower',turn:.91},
    {x:510,z:-1511,y:0,w:234,d:226,h:326,kind:'mesa',turn:.2},
    {x:-348,z:-1393,y:0,w:122,d:86,h:349,kind:'spike',turn:.4},
    {x:-609,z:-1621,y:0,w:243,d:155,h:456,kind:'spike',turn:.38},
  ];
  polygonStacks(group,mountain,site,seed);
  const tussocks:Instances=[];
  for(let i=0;i<600;i++){
    const x=(r()-.5)*138,z=52-r()*130,s=.14+r()*.63,y=rise(x,z);
    if(y<.5||Math.abs(x)<4&&z>30)continue;
    tussocks.push({at:[x,y+s*.19,z],size:[s,s*.51,s*.83],color:i%2?'#989052':'#ab9657'});
  }
  batch(group,'patagonian-tussock-steppe',new T.IcosahedronGeometry(1,0),tussocks);
}

export function tepui(group:T.Group,site:LandmarkProfile,seed:string){
  const random=randomSource(seed+'|roraima');
  const ground=(x:number,z:number)=>6+.08*Math.sin(z*.069)*x+5*Math.sin(x*.038+z*.033)+12*smooth(Math.abs(x),9,83);
  const green=new T.Color('#748454'),savanna=new T.Color('#a59a63'),dark=new T.Color('#465d43');
  group.add(terrain(5900,216,ground,(out,x,z,y)=>out.copy(green).lerp(savanna,.39+.25*Math.cos(x*.056-z*.026)).lerp(dark,.25*smooth(y,3,25)),earthMaterial('forest')));
  const roraima:Rock[]=[
    {x:3,z:-950,y:2,w:490,d:210,h:367,kind:'mesa',turn:-.22},
    {x:-493,z:-1350,y:3,w:332,d:240,h:333,kind:'mesa',turn:.23},
    {x:615,z:-1485,y:0,w:256,d:273,h:302,kind:'mesa',turn:.31},
    {x:1030,z:-2080,y:1,w:394,d:260,h:329,kind:'mesa',turn:.04},
  ];
  polygonStacks(group,roraima,site,seed);
  for(const [x,z,y] of [[-155,-786,311],[146,-801,353],[295,-872,314]]){
    waterfall(group,[x,y,z],[x+10,46,z+69],2.7+random()*2,seed+x);
  }
  const bushes:Instances=[];
  for(let i=0;i<370;i++){
    const x=(random()-.5)*162,z=41-random()*254,s=.14+random()*1.22;
    if(Math.abs(x)<4&&z>30)continue;
    bushes.push({at:[x,ground(x,z)+s*.20,z],size:[s,s*.46,s*.81],color:i%3?'#7f8651':'#8f8a54',turn:random()*3.14});
  }
  batch(group,'gran-sabana-shrubland',new T.IcosahedronGeometry(1,0),bushes);
}
