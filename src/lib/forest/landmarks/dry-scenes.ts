import * as T from 'three';
import {BranchBatch,batch,terrain,earthMaterial,smooth,type Point,type Random} from './geometry';
import type {LandmarkProfile} from './registry';
import {randomSource} from '../random';

type PlantBatch=Parameters<typeof batch>[3];
const tau=2*Math.PI;

function dracaenaRosette(){
  const positions:number[]=[],colors:number[]=[],indices:number[]=[];
  const shades=[new T.Color('#a3a860'),new T.Color('#d7cb82'),new T.Color('#f0dfa2')];
  for(let i=0;i<12;i++){
    const a=i*2.39996,dx=Math.cos(a),dz=Math.sin(a),length=.67+.31*Math.sin(i*1.71)**2;
    const w=.068+.042*Math.sin(i*.72)**2,start=positions.length/3;
    positions.push(0,0,0,
      dx*length*.49-dz*w,.34,dz*length*.49+dx*w,
      dx*length*.50,.36,dz*length*.50,
      dx*length*.49+dz*w,.34,dz*length*.49-dx*w,
      dx*length,.23+.24*Math.sin(i*1.34)**2,dz*length);
    for(const j of [0,1,2,1,2])shades[j].toArray(colors,colors.length);
    indices.push(start,start+1,start+2,start,start+2,start+3,start+1,start+4,start+2,start+2,start+4,start+3);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}

function dracaena(wood:BranchBatch,caps:PlantBatch,random:Random,x:number,y:number,z:number,height:number,lean:number){
  const origin=new T.Vector3(x,y,z),join=origin.clone().add(new T.Vector3(lean,height*.429,-.12*height));
  const knee=origin.clone().lerp(join,.49).add(new T.Vector3(-lean*.36,0,.14));
  const bark=new T.Color('#93806c'),branch=new T.Color('#a58462');
  const crownRandom=randomSource('dracaena|'+[x,y,z,height].join('|'));
  const greens=['#5d6333','#787a3c','#858344','#9b9552'];
  wood.add(origin,knee,height*.075,height*.057,bark);
  wood.add(knee,join,height*.057,height*.047,bark);
  const baseTurn=random()*tau;
  for(let j=0;j<12;j++){
    const angle=baseTurn+j*tau/12+random()*.22;
    const radial=new T.Vector3(Math.cos(angle),0,Math.sin(angle));
    const wrist=join.clone().addScaledVector(radial,height*(.14+.05*random())).add(new T.Vector3(0,height*.20,0));
    wood.add(join,wrist,height*(.022+.009*random()),height*.015,branch);
    for(const delta of [-.20,.20]){
      const phi=angle+delta;
      const outer=new T.Vector3(Math.cos(phi),0,Math.sin(phi));
      const elbow=join.clone().addScaledVector(outer,height*(.32+.04*random())).add(new T.Vector3(0,height*.35,0));
      wood.add(wrist,elbow,height*.015,height*.009,branch);
      for(const fork of [-.09,.07]){
        const far=join.clone().addScaledVector(new T.Vector3(Math.cos(phi+fork),0,Math.sin(phi+fork)),height*(.52+.075*random()));
        far.y+=height*(.39+.022*random());
        wood.add(elbow,far,height*.008,height*.0029,branch);
        for(const ending of [-1,1]){
          const angle=phi+fork+ending*(.045+.035*crownRandom());
          const reach=height*(.59+.05*crownRandom());
          const tip=join.clone().add(new T.Vector3(Math.cos(angle)*reach,height*(.448+.015*crownRandom()),Math.sin(angle)*reach));
          if(z>-70)wood.add(far,tip,height*.0029,height*.0008,branch);
          const s=height*(.050+.022*crownRandom());
          caps.push({at:tip.toArray(),size:[s,s*1.12,s],color:greens[Math.floor(crownRandom()*4)],turn:angle});
        }
      }
    }
  }
  const clusters=z>-70?144:54;
  for(let i=0;i<clusters;i++){
    const angle=i*2.39996+baseTurn,r=Math.sqrt((i+.5)/clusters);
    const dx=Math.cos(angle)*height*r*.59,dz=Math.sin(angle)*height*r*.58;
    const top=join.y+height*(.449+.133*(1-r*r)+.007*Math.sin(angle*4+r*6));
    const radius=height*(.070+random()*.024),rise=1.4+.43*random(),color=greens[Math.floor(random()*4)];
    caps.push({at:[join.x+dx,top,join.z+dz],size:[radius,radius*rise,radius],color,turn:angle});
    if(z>-70){
      const tip=new T.Vector3(join.x+dx,top,join.z+dz);
      const stem=join.clone().add(new T.Vector3(dx*.72,height*(.292+.06*r),dz*.72));
      const fork=join.clone().add(new T.Vector3(dx*.40,height*(.17+.06*r),dz*.40));
      wood.add(fork,stem,height*.0034,height*.0024,branch);
      wood.add(stem,tip,height*.0024,height*.0009,branch);
      for(const side of [-1,1]){
        const size=radius*(.71+.22*crownRandom());
        caps.push({at:[tip.x+Math.cos(angle+side*1.57)*radius*.48,top+radius*(.20+crownRandom()*.27),
          tip.z+Math.sin(angle+side*1.57)*radius*.48],size:[size,size*rise,size],color,turn:angle+side*.71});
      }
    }
  }
}

export function socotra(group:T.Group,site:LandmarkProfile,seed:string){
  const random=randomSource(seed+'|socotra');
  const height=(x:number,z:number)=>-.12+.42*Math.sin(x*.091-z*.035)+.48*Math.sin(x*.031+z*.093)-
    2.6*smooth(-z,35,86)+.26*Math.sin(z*.21-x*.17);
  const base=new T.Color(site.palette[0]),limestone=new T.Color(site.palette[1]),soil=new T.Color(site.palette[2]);
  group.add(terrain(450,132,height,(out,x,z)=>{
    out.copy(base).lerp(limestone,.33+.31*Math.sin(x*.26+z*.12)*Math.sin(z*.3-x*.22)).lerp(soil,.14*Math.sin(x*.19-z*.08)+.16);
  },earthMaterial('stone')));
  const woods=new BranchBatch(),caps:PlantBatch=[],stones:PlantBatch=[],scrub:PlantBatch=[];
  const silhouettes:Point[]=[[-6,-5,8.6],[7,-14,6.6],[-16,-19,6.4],[-.3,-37,6.9],[16,-41,7.1],[-13,-52,6.0],
    [26,-56,4.5],[4,-70,6.1],[-25,-66,5.4],[20,-87,6.2],[-36,-84,5.1]];
  for(const [x,z,h] of silhouettes)dracaena(woods,caps,random,x,height(x,z),z,h,(random()-.5)*h*.16);
  for(let i=0;i<34;i++){
    const x=(random()-.5)*225,z=-74-random()*157;
    dracaena(woods,caps,random,x,height(x,z),z,3.5+random()*4.5,(random()-.5)*.72);
  }
  for(let i=0;i<2000;i++){
    const close=i<1300,x=(random()-.5)*(close?69:260),z=close?19-random()*95:21-random()*240;
    const s=(.055+Math.pow(random(),3)*.85)*(Math.abs(x)<2.3&&z>2?.45:1);
    stones.push({at:[x,height(x,z)-s*.20,z],size:[s,s*(.31+random()*.39),s*(.70+random())],
      color:[site.palette[1],'#b3a491','#9a8374','#cfc0aa'][Math.floor(random()*4)],turn:random()*tau});
    if(i%13===0&&!(z>0&&Math.abs(x)<3)){
      const s=.14+random()*.58;
      scrub.push({at:[x,height(x,z)+s*.22,z],size:[s,s*.51,s*.92],color:i%2?'#72714a':'#85854d'});
    }
  }
  // Adenium obesum subsp. socotranum at the sheltered sides of the limestone path.
  const blossom:PlantBatch[]=[[],[]];
  for(const [x,z,scale] of [[-5,8,.94],[8,2,1.12],[-12,-15,.73],[11,-27,.66]]){
    const p=new T.Vector3(x,height(x,z),z);
    const top=p.clone().add(new T.Vector3(.10,scale*1.18,-.08));
    woods.add(p,top,scale*.43,scale*.12,new T.Color('#a18f77'));
    for(let i=0;i<8;i++){
      const a=i*2.4,tip=top.clone().add(new T.Vector3(Math.sin(a)*scale*.44,scale*(.36+random()*.68),Math.cos(a)*scale*.44));
      woods.add(top,tip,scale*.083,scale*.018,new T.Color('#9b896e'));
      blossom[0].push({at:tip.toArray(),size:[.19,.10,.21],color:'#667549',turn:a});
      for(let k=0;k<3;k++)blossom[1].push({at:[tip.x+(random()-.5)*.25,tip.y+.038+random()*.13,tip.z+(random()-.5)*.25],
        size:[.060,.043,.058],color:k===1?'#bc4c65':'#e68ca1'});
    }
  }
  woods.mount(group);
  const canopy=batch(group,'dragon-blood-rosette-canopies',dracaenaRosette(),caps);
  canopy.material.vertexColors=true;canopy.material.side=T.DoubleSide;canopy.castShadow=true;
  // The narrow rosette leaves transmit warm daylight through the canopy rim.
  canopy.material.customProgramCacheKey=()=> 'landmark-dracaena-transmission';
  canopy.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * vec3(.66,.70,.33);
    `);
  };
  batch(group,'limestone-shale-stones',new T.IcosahedronGeometry(1,0),stones);
  batch(group,'plateau-sparse-scrub',new T.IcosahedronGeometry(1,1),scrub);
  batch(group,'desert-rose-leaves',new T.IcosahedronGeometry(1,1),blossom[0]);
  batch(group,'desert-rose-flowers',new T.IcosahedronGeometry(1,1),blossom[1]);
  const walls=(x:number,z:number)=>{
    const crest=-105+32*Math.sin(x*.008)+23*Math.cos(x*.018);
    return 23*Math.exp(-((z-crest+100)**2)/4700)*(.53+.25*Math.cos(x*.016)+.17*Math.sin(x*.049))-7;
  };
  group.add(terrain(1200,96,walls,(out,x,z,y)=>out.set(y>5?'#afa192':'#887d76').lerp(limestone,.10+.08*Math.sin(x*.08+z*.07)),earthMaterial('rockface')));
}

function snags(wood:BranchBatch,seed:string,x:number,z:number,h:number,lean:number){
  const random=randomSource(seed),bark=new T.Color('#58483a').offsetHSL(0,-.05,(random()-.5)*.11);
  const trunk=[new T.Vector3(x,-.06,z),new T.Vector3(x-lean*.29,h*.24,z+.12),
    new T.Vector3(x+lean*.28,h*.48,z-.15),new T.Vector3(x+lean*.63,h*.67,z-.22)];
  for(let i=1;i<trunk.length;i++)wood.add(trunk[i-1],trunk[i],h*(.056-i*.009),h*(.047-i*.009),bark);
  const taper=(a:T.Vector3,r:number,azimuth:number,reach:number,depth:number)=>{
    const joint=a.clone().add(new T.Vector3(Math.cos(azimuth)*reach*.43,reach*(.51+random()*.22),Math.sin(azimuth)*reach*.43));
    const tip=joint.clone().add(new T.Vector3(Math.cos(azimuth+.24)*reach*.29,reach*(.24+random()*.32),Math.sin(azimuth+.24)*reach*.29));
    wood.add(a,joint,r,r*.54,bark);
    wood.add(joint,tip,r*.54,depth===0?.006:r*.23,bark);
    if(depth>0){
      taper(joint,r*.47,azimuth+.53+(random()-.5)*.6,reach*.59,depth-1);
      if(random()>.19)taper(tip,r*.26,azimuth-.28,reach*.42,depth-1);
    }
  };
  const turn=random()*tau;
  for(let i=0;i<6;i++){
    const a=trunk[1+(i%3)].clone();
    if(i%2)a.lerp(trunk[0],.15);
    taper(a,h*(.015+random()*.006),turn+i*2.42,h*(.22+random()*.28),i<4?2:1);
  }
  for(let i=0;i<4;i++){
    const theta=i*2.44+turn;
    const to=trunk[0].clone().add(new T.Vector3(Math.sin(theta)*h*.19,.13,Math.cos(theta)*h*.19));
    wood.add(trunk[0].clone().add(new T.Vector3(0,.22,0)),to,h*.029,.017,bark);
  }
}

export function deadvlei(group:T.Group,site:LandmarkProfile,seed:string){
  const random=randomSource(seed+'|pan'),clay=new T.Color(site.palette[0]),edges=new T.Color('#c9a179');
  group.add(terrain(500,92,(x,z)=>.045*Math.sin(x*.36+z*.21)+.035*Math.cos(x*.43-z*.17),(out,x,z)=>
    out.copy(clay).lerp(edges,smooth(Math.abs(x+z*.1),55,103)*.72+.12*Math.sin(x*.17+z*.19)),earthMaterial('pan')));
  const pigment=new T.Color('#c97344'),glow=new T.Color('#de9053'),deep=new T.Color('#a65c3c');
  const ridge=(x:number,z:number,xc:number,zc:number,w:number,h:number)=>{
    const d=x-xc,crest=zc+.12*d+24*Math.sin(d*.008);
    const f=(z-crest)/(z<crest?94:52);
    return h*Math.exp(-(d*d)/(w*w))*Math.exp(-f*f)*(.94+.065*Math.cos(d*.031));
  };
  const height=(x:number,z:number)=>Math.max(-.6,
    (ridge(x,z,-143,-213,209,65)+ridge(x,z,224,-258,165,82)+ridge(x,z,-358,-334,232,89))*
    (1-smooth(z,-93,-42))-.6);
  const dunes=terrain(1700,230,height,(out,x,z,y)=>{
    const crest=-186+(x+102)*.12+24*Math.sin((x+102)*.008);
    out.copy(pigment).lerp(glow,.14+.26*Math.sin(x*.010-z*.024)).lerp(deep,smooth(crest-z,-15,42)*.49)
      .multiplyScalar(.92+.09*smooth(y,0,85));
  },earthMaterial('sand'));
  group.add(dunes);
  const wood=new BranchBatch(),layout:Point[]=[[-7.3,8,5.9],[5.5,6,7.8],[2.5,3,4.2],[-14,-9,5.2],[17,-23,3.7],[-1,-32,4.9],
    [-34,-40,4.4],[43,-54,5.2],[-11,-69,4.5],[17,-70,3.7],[-48,-75,3.8],[57,-76,3.1],[-62,-93,3.3]];
  layout.forEach(([x,z,h],i)=>snags(wood,seed+'|snag|'+i,x,z,h,(random()-.52)*h*.36));
  const fallen=new T.Color('#665245');
  for(const [x,z,s] of [[6.6,6,1.65],[-7.7,7.7,1.45],[2.1,2,1.1],[-15,-10,1.3]]){
    const a=new T.Vector3(x,.10,z),b=new T.Vector3(x+s,.16,z-.38*s);
    wood.add(a,a.clone().lerp(b,.52).add(new T.Vector3(0,.09,.31)),.062,.043,fallen);
    wood.add(a.clone().lerp(b,.52).add(new T.Vector3(0,.09,.31)),b,.043,.012,fallen);
    wood.add(b,b.clone().add(new T.Vector3(.43,.14,-.37)),.017,.006,fallen);
  }
  wood.mount(group);
  const debris:PlantBatch=[];
  for(let i=0;i<235;i++){
    const x=(random()-.5)*101,z=21-random()*125,s=.02+Math.pow(random(),4)*.19;
    debris.push({at:[x,.046,z],size:[s,.37*s,.7*s],color:i%3?'#baa48c':'#926d50',turn:random()*tau});
  }
  batch(group,'pan-mineral-crumbs',new T.IcosahedronGeometry(1,0),debris);
}
