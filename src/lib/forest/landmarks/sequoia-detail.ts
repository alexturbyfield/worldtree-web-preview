import * as T from 'three';
import {batch, type BranchBatch, type Random, type Point} from './geometry';

const tau=Math.PI*2;
type Ground=(x:number,z:number)=>number;

// Short, knuckled buttresses share the bole mesh. Their bark and shadow stay
// continuous from the high shoulders to the places where the toes disappear.
export function sequoiaBole(x:number,z:number,r:number,h:number,phase:number,ground:Ground){
  const close=Math.hypot(x,z+4)<34,segments=close?104:34,rings=close?46:22;
  const geo=new T.PlaneGeometry(1,1,segments,rings);
  const vertices=geo.attributes.position,uv=geo.attributes.uv;
  const colors=new Float32Array(vertices.count*3),pigment=new T.Color();
  const lobes=Array.from({length:6},(_,k)=>({
    angle:phase+k*tau/6+.27*Math.sin(7.3*k+phase),
    reach:.35+.66*(.5+.5*Math.sin(2.7*k-phase)),
    width:.14+.15*(.5+.5*Math.cos(4.7*k+phase)),
    shoulder:.25+.43*(.5+.5*Math.cos(k*1.9-phase))
  }));
  const groundCenter=ground(x,z),wraps=Math.max(1,Math.round(tau*r/1.8));
  for(let j=0;j<=rings;j++){
    const t=(j/rings)**1.92,y=t*h,v=y/r;
    for(let i=0;i<=segments;i++){
      const a=i/segments*tau, bend=.07*Math.sin(v*.72+phase)+.024*Math.sin(v*2.36+2*a);
      let root=0,scar=0;
      for(const [k,lobe] of lobes.entries()){
        const diff=2*Math.sin((a-lobe.angle-bend)/2)/lobe.width;
        const ridge=Math.exp(-diff*diff);
        const toe=Math.exp(-v*3.6),knee=Math.exp(-(((v-lobe.shoulder)/.33)**2));
        root+=ridge*lobe.reach*(.38*toe+.44*knee+.54*Math.exp(-v*1.18));
        if(k===1||k===4){
          const hollow=2*Math.sin((a-lobe.angle-.37-bend)/2)/(.12+.14*Math.exp(-v));
          const shoulderLine=v+.082*Math.sin(a*17+phase)+.06*Math.cos(a*31-v*6);
          scar+=Math.exp(-hollow*hollow)*Math.exp(-((shoulderLine/(.52+lobe.shoulder))**2));
        }
      }
      const grainAngle=a+.03*Math.sin(v*.63+phase+2*a);
      const ribs=.039*Math.sin(grainAngle*11+phase)+.022*Math.cos(grainAngle*19-phase)+.012*Math.sin(grainAngle*27+phase);
      const radius=r*(1-.88*t**1.38+Math.exp(-v*1.4)*.20+root-.34*scar+ribs);
      const px=x+radius*Math.cos(a)+t*t*Math.sin(phase)*2,pz=z+radius*Math.sin(a);
      const k=j*(segments+1)+i;
      const foot=T.MathUtils.lerp(groundCenter,ground(px,pz),Math.exp(-v*1.5))-.25;
      vertices.setXYZ(k,px,foot+y,pz);
      // A slow weave across the grain carries the fibers around each root shoulder.
      uv.setXY(k,phase+i/segments*wraps+.13*Math.sin(a*5+phase+v*.5)*Math.exp(-v*.38)+.044*Math.sin(y*.46+2*a),
        phase*.63+(y-r*root*.89)/3.45+.11*Math.cos(3*a+phase));
      const weatheredFoot=Math.exp(-v*4)*(.35+.52*(.5+.5*Math.cos(a*5+phase)));
      pigment.setRGB(1,.80,.68).multiplyScalar((.98+1.55*ribs)*(1-.94*Math.min(1,scar))*(1-weatheredFoot));
      pigment.toArray(colors,k*3);
    }
  }
  geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.computeVertexNormals();
  return geo;
}

// Each fir has a leader and radial, upswept sprays using the existing fir atlas.
// Three-dimensional crowns keep their outlines when seen across or along the grove.
function youngFir(rng:Random){
  const positions:number[]=[],uvs:number[]=[],colors:number[]=[],indices:number[]=[];
  for(let tier=0;tier<9;tier++){
    const level=.12+tier*.094,branches=7-Math.floor(tier*.45),rotation=rng()*tau;
    for(let j=0;j<branches;j++){
      const a=rotation+(j+rng()*.36)*tau/branches,reach=.32*(1-level)**.69*(.73+.45*rng());
      const y=level+(rng()-.5)*.08,dx=Math.cos(a),dz=Math.sin(a),w=reach*(.40+.17*rng());
      const start=positions.length/3,tile=Math.floor(rng()*4),u=(tile%2)*.5,v=Math.floor(tile/2)*.5;
      const tipRise=.09+.085*rng(),tone=.69+.26*rng();
      for(const [offset,distance,height,s,t] of [[-w*.65,0,y-.07,0,0],[w*.65,0,y-.07,1,0],
          [-w,reach*.62,y+.008,0,.55],[w,reach*.62,y+.008,1,.55],
          [-w*.76,reach,y+tipRise,0,1],[w*.76,reach,y+tipRise,1,1]]){
        positions.push(distance*dx-offset*dz,height,distance*dz+offset*dx);
        uvs.push(u+.008+s*.484,v+.008+t*.484);colors.push(tone,tone,tone);
      }
      for(const k of [0,2,1,1,2,3,2,4,3,3,4,5])indices.push(start+k);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();return geo;
}

export function groveDetails(group:T.Group,rng:Random,ground:Ground,trees:number[][],
  bark:T.MeshStandardMaterial,soil:T.MeshStandardMaterial,stems:BranchBatch,performance:boolean){
  const scene=group.parent as T.Scene,loader=new T.TextureLoader(),maps:T.Texture[]=[];
  let disposed=false;
  const saplings:{at:Point;size:Point;turn:number;color:string}[]=[];
  for(let cluster=0;cluster<(performance?46:64);cluster++){
    const x=(rng()-.5)*148,z=-19-rng()*87;
    const cohort=5+rng()*13;
    for(let j=0;j<6;j++){
      const px=x+(rng()-.5)*15,pz=z+(rng()-.5)*13;
      if(trees.some(([tx,tz,r])=>Math.hypot(tx-px,tz-pz)<r*1.55))continue;
      const h=cohort*(.45+rng()*.94);
      saplings.push({at:[px,ground(px,pz)-.12,pz],size:[h,h,h],turn:rng()*tau,color:rng()>.5?'#cad2c1':'#a2b5a0'});
    }
  }
  // In canopy gaps the next generation rises in small groups of unequal age.
  // A few taller groups interrupt the bright low horizon between the old trunks.
  for(const [gx,gz] of [[-24,-12],[31,-24],[-8,-46],[23,-49],[50,-17],[-49,-32]]){
    for(let j=0;j<7;j++){
      const x=gx+(rng()-.5)*13,z=gz+(rng()-.5)*13;
      if(trees.some(([tx,tz,r])=>Math.hypot(tx-x,tz-z)<r*1.6))continue;
      const h=8+rng()*13;
      saplings.push({at:[x,ground(x,z)-.12,z],size:[h,h,h],turn:rng()*tau,color:'#cad3b9'});
    }
  }
  const saplingBark=new T.Color('#706954');
  for(const tree of saplings){
    const foot=new T.Vector3(...tree.at),height=tree.size[1];
    const top=foot.clone();top.y+=height*.96;
    stems.add(foot,top,height*.012,.015,saplingBark);
  }
  const firs=[0,1].map(variant=>{
    const mesh=batch(group,'giant-forest-young-firs-'+variant,youngFir(rng),saplings.filter((_,i)=>i%2===variant));
    mesh.material.vertexColors=true;mesh.material.side=T.DoubleSide;mesh.material.alphaTest=.32;mesh.visible=false;
    return mesh;
  });
  // Bark shed at the feet breaks up the contact line. Keep larger pieces
  // in loose drifts beside the old trees, with bare soil between them.
  const chips:{at:Point;size:Point;turn:number;color:string}[]=[];
  for(const [x,z,r] of trees){
    if(Math.hypot(x,z)>45)continue;
    for(let j=0;j<42;j++){
      const a=rng()*tau,d=r*(1.18+rng()**2*2.4);
      const px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d,s=.06+.17*rng()**2;
      chips.push({at:[px,ground(px,pz)+s*.055,pz],size:[s*1.9,s*.15,s*.63],turn:a+rng()*2,
        color:['#825d48','#5c493b','#ab8564','#736350'][j%4]});
    }
  }
  batch(group,'shed sequoia bark',new T.IcosahedronGeometry(1,0),chips);
  const load=(path:string,apply:(texture:T.Texture)=>void)=>loader.loadAsync(path).then(map=>{
    if(disposed){map.dispose();return false;}
    maps.push(map);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
    apply(map);return true;
  }).catch(()=>false);
  Promise.all([
    load('/data/landmarks/sequoia-bark.webp',map=>{
      map.wrapS=map.wrapT=T.RepeatWrapping;bark.map=map;bark.bumpMap=map;bark.bumpScale=.085;
      bark.color.set('#ffffff');bark.needsUpdate=true;
    }),
    load('/assets/tropical-pine/floor-albedo.webp',map=>{
      map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(148,148);
      soil.map=map;soil.bumpMap=map;soil.bumpScale=.028;soil.color.setRGB(1.99,2.25,2.48);soil.needsUpdate=true;
    }),
    load('/assets/conifer-v2/fir-sprays-v1.png',map=>{
      for(const mesh of firs){mesh.material.map=map;mesh.material.needsUpdate=true;mesh.visible=true;}
    })
  ]).then(results=>{
    if(disposed)return;
    scene.userData.landmark.relief=results.every(Boolean)?'ready':'fallback';
    scene.userData.artRevision=(scene.userData.artRevision??0)+1;
  });
  return ()=>{disposed=true;maps.forEach(map=>map.dispose());};
}
