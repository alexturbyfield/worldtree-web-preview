import * as T from 'three';
import {BranchBatch,batch,terrain,earthMaterial,smooth,type Point} from './geometry';
import {installSurfaceGrowth} from '../surface-growth';
import {randomSource} from '../random';
import type {LandmarkProfile} from './registry';

type Instances=Parameters<typeof batch>[3];
const tau=2*Math.PI;

export function baobabAvenue(group:T.Group,site:LandmarkProfile,seed:string){
  const random=randomSource(seed+'|avenue'),wood=new BranchBatch(),leaves:Instances=[],ground:Instances=[];
  const height=(x:number,z:number)=>.21*Math.cos(x*.079+z*.13)+.36*Math.sin(z*.079)*smooth(Math.abs(x),5,15);
  const offroad=new T.Color('#9d7954'),trail=new T.Color('#b3825d');
  group.add(terrain(770,150,height,(out,x,z)=>{
    const road=1-smooth(Math.abs(x-3*Math.sin(z*.031)),4.1,7.2);
    out.copy(offroad).lerp(trail,road).multiplyScalar(.91+.12*Math.sin(x*.16+z*.16));
  },earthMaterial('stone')));
  const placements:Point[]=[[-9.4,2,24],[12,-19,23],[-18,-34,25],[9.5,-47,19],[-12,-71,24],[17,-86,25],[-15,-112,23],
    [11,-140,21],[-22,-138,22],[6,-173,24],[-16,-201,22],[29,-195,24],[-34,-219,21],[12,-249,20]];
  for(const [x,z,h] of placements){
    const p=new T.Vector3(x,height(x,z),z),q=p.clone().add(new T.Vector3(.12,h*.18,.13)),
      r=p.clone().add(new T.Vector3(-.22,h*.57,.15)),tip=p.clone().add(new T.Vector3(.2,h*.76,.02));
    const bark=new T.Color('#8e766b'),branch=new T.Color('#726153');
    wood.add(p,q,h*.096,h*.084,bark);wood.add(q,r,h*.084,h*.071,bark);wood.add(r,tip,h*.071,h*.047,bark);
    const phase=random()*tau;
    for(let i=0;i<8;i++){
      const angle=phase+i*tau/8+random()*.2,axis=new T.Vector3(Math.sin(angle),0,Math.cos(angle));
      const joint=tip.clone().addScaledVector(axis,h*(.10+random()*.09));joint.y+=h*(.06+random()*.095);
      wood.add(tip,joint,h*.026,h*.015,branch);
      for(const sign of [-1,1]){
        const branchAngle=angle+sign*.37,outer=joint.clone().add(new T.Vector3(Math.sin(branchAngle)*h*.123,h*(.068+random()*.06),Math.cos(branchAngle)*h*.123));
        wood.add(joint,outer,h*.014,h*.005,branch);
        for(let j=0;j<4;j++){
          const v=outer.clone().add(new T.Vector3((random()-.5)*h*.073,random()*h*.049,(random()-.5)*h*.077));
          wood.add(outer,v,h*.003,.013,branch);
          if(random()>.44){const s=h*(.032+random()*.017);leaves.push({at:v.toArray(),size:[s,s*.47,s*.86],color:i%2?'#595f32':'#687346',turn:angle});}
        }
      }
    }
  }
  for(let i=0;i<475;i++){
    const x=(random()-.5)*150,z=22-random()*255;if(Math.abs(x-3*Math.sin(z*.031))<7)continue;
    const r=.13+Math.pow(random(),3)*1.24;
    ground.push({at:[x,height(x,z)+r*.25,z],size:[r,r*.52,r*.89],color:i%2?'#777544':'#868248',turn:random()*tau});
  }
  wood.mount(group);batch(group,'baobab-leaf-clusters',new T.IcosahedronGeometry(1,1),leaves).castShadow=true;
  batch(group,'avenue-dry-grass-edge',new T.IcosahedronGeometry(1,0),ground);
}

function fernGeometry(){
  const positions:number[]=[];
  for(let i=0;i<8;i++){
    const a=i*2.39996,dx=Math.cos(a),dz=Math.sin(a);
    for(let j=0;j<9;j++){
      const t=.13+j*.092,reach=Math.sin(t*1.38)*1.14,y=.06+.73*Math.sin(t*2.28);
      const width=.19*(1-t)*(.44+.6*Math.sin(t*2.5));
      for(const s of [-1,1]){
        const x=dx*reach,z=dz*reach;
        positions.push(x,y,z,x+dx*.11+dz*s*width,y+.025,z+dz*.11-dx*s*width,x+dx*.13,y+.07,z+dz*.13);
      }
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.computeVertexNormals();return geo;
}

export function temperateRainforest(group:T.Group,site:LandmarkProfile,seed:string){
  const japanese=site.id==='yakushima',random=randomSource(seed+'|rainforest');
  const h=(x:number,z:number)=>-.18+.7*Math.sin(x*.104-z*.053)+1.54*Math.cos(z*.055)+.71*Math.sin(x*.26+z*.23) +
    (japanese?4.89:1.25)*smooth(Math.abs(x),12,34)*Math.sin(z*.088-x*.074);
  const moss=new T.Color(japanese?'#5a754f':'#4b673c'),loam=new T.Color('#64574a'),path=new T.Color(japanese?'#867955':'#797454');
  group.add(terrain(420,190,h,(out,x,z)=>{
    const moisture=.41+.31*Math.cos(x*.19+Math.sin(z*.073)*2.8)+.26*Math.sin(z*.163-x*.11);
    const open=1-smooth(Math.abs(x+2.7*Math.sin(z*.088)),2.5,7.7);
    out.copy(loam).lerp(moss,moisture).lerp(path,open*.63);
  },earthMaterial('forest')));
  const wood=new BranchBatch(),green:Instances=[],nearGreen:Instances=[],ferns:Instances=[],rocks:Instances=[],mats:Instances=[],pendants:Instances=[];
  const samples:Point[]=japanese?[[-9,6,27],[8,3,29],[-13,-21,23],[13,-19,29],[-19,-39,30],[17,-39,25]]:
    [[-10,8,40],[9,-1,43],[-15,-18,33],[20,-22,45],[-24,-35,41],[9,-47,33]];
  for(let i=0;i<75;i++){
    const x=(random()-.5)*168,z=12-random()*191;
    if(Math.abs(x)<8&&z>-57)continue;
    samples.push([x,z,(japanese?16:23)+random()*(japanese?17:24)]);
  }
  for(const [x,z,height] of samples){
    const y=h(x,z),trunk=new T.Vector3(x,y-.09,z),bend=(random()-.5)*(japanese?4.1:1.37),
      base=trunk.clone().add(new T.Vector3(bend*.16,Math.min(4.1,height*.16),-.18));
    const crown=trunk.clone().add(new T.Vector3(bend,height*.77,-.6)),top=crown.clone().add(new T.Vector3(-bend*.26,height*.23,-.33));
    const r=height*(japanese?.041:.034)*(x<0?1:.84),bark=new T.Color(japanese?'#766252':'#66665a');
    wood.add(trunk,base,r*1.52,r*.78,bark);wood.add(base,crown,r*.78,r*.28,bark);wood.add(crown,top,r*.28,.1,bark);
    const turn=random()*tau;
    for(let i=0;i<8;i++){
      const d=turn+i*tau/8+random()*.28,len=r*(1.68+random()*2.27);
      const end=trunk.clone().add(new T.Vector3(Math.sin(d)*len,.085,Math.cos(d)*len));
      end.y=h(end.x,end.z)+.09;
      const knee=trunk.clone().lerp(end,.56);knee.y=Math.max(h(knee.x,knee.z)+r*.30,knee.y);
      const greenRoot=new T.Color(i%3?'#526641':'#6c694d');
      wood.add(trunk.clone().add(new T.Vector3(0,r*.99,0)),knee,r*.46,r*.27,greenRoot);wood.add(knee,end,r*.27,.04,greenRoot);
    }
    for(let i=0;i<16;i++){
      const t=.29+i*.040,d=i*2.39996+turn,reach=(1-t)*height*.25;
      const start=trunk.clone().lerp(top,t),end=start.clone().add(new T.Vector3(Math.sin(d)*reach,reach*.15,Math.cos(d)*reach));
      wood.add(start,end,r*(1-t)*.30,.048,bark);
      for(let j=0;j<5;j++){
        const off=start.clone().lerp(end,.44+j*.13).add(new T.Vector3((random()-.5)*reach*.74,random()*reach*.39,(random()-.5)*reach*.63));
        const s=reach*(.22+random()*.30);
        (z>-52&&Math.abs(x)<28?nearGreen:green).push({at:off.toArray(),size:[s,s*(japanese?.83:.54),s*.93],color:['#2d4a35','#405b3a','#58704b','#567043'][i%4],turn:random()*tau});
      }
      if(!japanese&&z>-33&&i<9&&i%2===0){
        for(let j=0;j<13;j++){
          const off=start.clone().lerp(end,.24+j*.050),len=.43+random()*1.36;
          pendants.push({at:[off.x+(random()-.5)*.18,off.y-len*.47,off.z],size:[.11+random()*.16,len,.095+random()*.15],color:j%2?'#7b9051':'#536d43',turn:d});
        }
      }
    }
  }
  for(let i=0;i<1090;i++){
    const x=(random()-.5)*(i<440?60:126),z=19-random()*(i<440?75:150),y=h(x,z);
    if(Math.abs(x+2.7*Math.sin(z*.088))<2.5)continue;
    const s=.23+Math.pow(random(),2)*1.75;
    if(i%3===0)rocks.push({at:[x,y+s*.10,z],size:[s,s*(.32+random()*.33),s*.91],color:i%2?'#627054':'#787865',turn:random()*tau});
    else ferns.push({at:[x,y-.03,z],size:[s,s*.91,s],color:i%2?'#71894a':'#4e773f',turn:random()*tau});
    if(i%5===0)mats.push({at:[x,y+s*.11,z],size:[s*.83,s*.14,s*.83],color:'#627b43'});
  }
  if(!japanese){
    // Bigleaf maple forks bridge the opening at Hall of Mosses height.
    const maple=new T.Color('#686b53'),root=new T.Vector3(-13,h(-13,2),2),fork=new T.Vector3(-11,5.9,.6);
    wood.add(root,fork,1.03,.59,maple);
    for(const [x,y,z] of [[-17,9,-6],[-5,9.7,-4],[1.6,8.3,-7],[-3.7,10,-13]]){
      const b=new T.Vector3(x,y,z),elbow=fork.clone().lerp(b,.46).add(new T.Vector3(0,.65,-.63));
      wood.add(fork,elbow,.32,.21,maple);wood.add(elbow,b,.21,.065,maple);
      for(let j=0;j<42;j++){
        const p=fork.clone().lerp(b,.30+random()*.68);
        const len=.30+Math.pow(random(),.8)*1.75;
        pendants.push({at:[p.x+(random()-.5)*.43,p.y-len*.52,p.z+(random()-.5)*.37],
          size:[.105+random()*.23,len,.093+random()*.16],color:j%2?'#81955b':'#536d43',turn:random()*tau});
        if(j%3===0){
          const s=.57+random()*1.2;
          nearGreen.push({at:[b.x+(random()-.5)*4,b.y+random()*1.45,b.z+(random()-.5)*4.2],size:[s,s*.49,s*.92],color:'#567243',turn:random()*tau});
        }
      }
    }
  }else{
    const knots:Instances=[];
    for(let i=0;i<340;i++){
      const x=(random()-.5)*42,z=23-random()*59;
      if(Math.abs(x)<3.4&&z>4)continue;
      const size=.25+Math.pow(random(),3)*1.6;
      knots.push({at:[x,h(x,z)+size*.18,z],size:[size,size*.56,size*.72],color:i%2?'#596d4c':'#6f7e65',turn:random()*tau});
    }
    batch(group,'shiratani-mossy-granite',new T.IcosahedronGeometry(1,1),knots);
  }
  const bark=wood.mount(group),position=bark.geometry.getAttribute('position'),heightData=new Float32Array(position.count);
  for(let i=0;i<position.count;i++)heightData[i]=position.getY(i)-h(position.getX(i),position.getZ(i));
  bark.geometry.setAttribute('growthHeight',new T.BufferAttribute(heightData,1));
  installSurfaceGrowth(bark.material,{moss:japanese?.81:.96,lichen:.44,phase:random()*93},'wood');
  batch(group,'rainforest-near-canopy',new T.IcosahedronGeometry(1,1),nearGreen).castShadow=true;
  batch(group,'temperate-rainforest-canopy',new T.IcosahedronGeometry(1,0),green).castShadow=true;
  batch(group,'rainforest-surface-moss-cushions',new T.IcosahedronGeometry(1,0),mats);
  batch(group,'rainforest-moss-pendants',new T.ConeGeometry(1,1,5).rotateZ(Math.PI),pendants);
  batch(group,'rainforest-stones',new T.IcosahedronGeometry(1,1),rocks);
  const fan=batch(group,'rainforest-fern-fronds',fernGeometry(),ferns);
  (fan.material as T.MeshStandardMaterial).side=T.DoubleSide;
}
