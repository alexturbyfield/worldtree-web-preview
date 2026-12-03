import * as T from 'three';
import {BranchBatch,batch,terrain,earthMaterial,smooth,type Point} from './geometry';
import {mountForestCanopy,type ForestCrown} from './forest-canopy';
import {installSurfaceGrowth} from '../surface-growth';
import {randomSource} from '../random';
import {reedGeometry,tuftGeometry} from '../savanna-recipe';
import type {LandmarkProfile} from './registry';

type Instances=Parameters<typeof batch>[3];
const tau=2*Math.PI;

export function baobabAvenue(group:T.Group,seed:string,performance:boolean){
  const random=randomSource(seed+'|avenue'),grassRandom=randomSource(seed+'|avenue-grass');
  const height=(x:number,z:number)=>.21*Math.cos(x*.079+z*.13)+.36*Math.sin(z*.079)*smooth(Math.abs(x),5,15);
  const roadCenter=(z:number)=>2.1*Math.sin(z*.029);
  const earth=earthMaterial('stone'),compileEarth=earth.onBeforeCompile;
  earth.customProgramCacheKey=()=> 'avenue-dusty-lane';
  earth.onBeforeCompile=function(shader,renderer){
    compileEarth.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      vec2 soil=landPoint.xz;
      float edge=abs(soil.x-2.1*sin(soil.y*.029));
      float wear=1.-smoothstep(3.6,5.9,edge+(landNoise(soil*.74)-.5)*.95);
      float dust=landNoise(soil*vec2(1.22,.27));
      float grit=(landNoise(soil*9.1)-.5)*(1.-smoothstep(.09,.41,length(fwidth(soil))));
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.40,.243,.120),vec3(.53,.355,.204),dust)*(1.+grit*.15),wear*.95);
      #include <roughnessmap_fragment>`);
  };
  const offroad=new T.Color('#92704c'),verge=new T.Color('#887d4a');
  group.add(terrain(770,150,height,(out,x,z)=>{
    out.copy(offroad).lerp(verge,.43+.36*Math.sin(x*.22+Math.sin(z*.13)*1.8));
  },earth));
  const placements:Point[]=[[-11,21,25],[14,-17,24],[-19,-35,25],[10,-47,19],[-13,-71,24],[17,-86,25],[-15,-112,23],
    [11,-140,21],[-24,-137,22],[7,-173,24],[-16,-201,22],[29,-195,24],[-34,-219,21],[12,-249,20],
    [-42,-70,19],[67,-97,17],[-58,-154,22],[45,-145,16],[72,-189,21],[-61,-201,18]];
  const near:ForestCrown[]=[],far:ForestCrown[]=[],wood=new BaobabWood();
  const leafColors=['#606c44','#718054','#7d8254','#52643d'];
  for(const [x,z,h] of placements){
    const phase=random()*tau,nearby=z>-57&&Math.abs(x)<31;
    const base=new T.Vector3(x,height(x,z)-.28,z),lean=(random()-.5)*h*.143;
    const trunk=new T.CatmullRomCurve3([base,...[.07,.35,.66,.79,.86].map(t=>base.clone().add(
      new T.Vector3(lean*t*t,h*t,Math.sin(phase)*h*.045*t*t)))]);
    const thick=h*(.064+random()*.025);
    const bark=new T.Color('#8b766e').offsetHSL((random()-.5)*.035,0,(random()-.5)*.11);
    // Grandidier's baobabs keep most of their girth up to the crown.
    wood.add(trunk,[1.21,1.04,1,.97,.93,.87,.79,.43,.018].map(r=>r*thick),nearby?22:13,nearby?22:13,bark,phase,.078);
    const branchBark=bark.clone().multiplyScalar(.88),crown=nearby?near:far;
    const limbs=5+Math.floor(random()*3),spread=.8+random()*.36;
    for(let i=0;i<limbs;i++){
      const angle=phase+i*tau/limbs+(random()-.5)*.52;
      const radial=new T.Vector3(Math.sin(angle),0,Math.cos(angle));
      const root=trunk.getPoint(.79+random()*.18).addScaledVector(radial,thick*.28);
      const fork=root.clone().addScaledVector(radial,h*(.095+random()*.086)*spread);
      fork.y+=h*(.034+random()*.048);
      const radius=thick*(.48+random()*.23),limb=baobabBow(root,fork,-h*.016);
      wood.add(limb,[radius,radius*.63,radius*.35],6,nearby?10:7,branchBark,angle,.044);
      for(const sign of [-1,1]){
        const heading=angle+sign*(.21+random()*.59),reach=h*(.11+random()*.10)*spread;
        const from=limb.getPoint(sign===1?.76:.95);
        const end=from.clone().add(new T.Vector3(Math.sin(heading)*reach,h*(.012+random()*.038),Math.cos(heading)*reach));
        const bough=baobabBow(from,end,h*.009);
        wood.add(bough,[radius*.53,radius*.28,.022],5,7,branchBark,heading);
        const count=nearby?5:3;
        for(let j=0;j<count;j++){
          const t=.40+(j+.3)/count*.58,twigRoot=bough.getPoint(t);
          const twigAngle=heading+(j%2===0?-1:1)*(.33+random()*.77);
          const len=h*(.035+random()*.032)*(1-.41*t);
          const twigEnd=twigRoot.clone().add(new T.Vector3(Math.sin(twigAngle)*len,h*(.012+random()*.037),Math.cos(twigAngle)*len));
          wood.add(baobabBow(twigRoot,twigEnd,h*.005),[radius*.17*(1-.50*t),.041,.009],3,5,branchBark,twigAngle);
          if(nearby)for(const offset of [-.62,.57]){
            const start=twigRoot.clone().lerp(twigEnd,.62+random()*.25);
            const tip=start.clone().add(new T.Vector3(Math.sin(twigAngle+offset)*len*.50,h*.016,Math.cos(twigAngle+offset)*len*.50));
            wood.add(baobabBow(start,tip,0),[.038,.007],2,4,branchBark,twigAngle);
          }
          if(random()>.24){
            const s=h*(.024+random()*.019)*(nearby?1:1.08);
            crown.push({at:twigEnd.toArray(),size:[s*1.43,s*.24,s*.87],color:leafColors[(i+j)%leafColors.length],turn:twigAngle,broadleaf:true});
          }
        }
      }
    }
  }
  wood.mount(group);
  const tufts:Instances[]=[[],[]],grassColors=['#9b8752','#ac915d','#8b844e','#b8a172','#797c48'];
  const patches=[[-11,38,7,10],[10,34,6.5,11],[-15,18,8,15],[11,7,6,14],[-20,-17,10,14],
    [14,-27,8,16],[-15,-47,8,16],[17,-65,8,17],[-23,-90,10,19],[13,-113,8,22]];
  for(const [cx,cz,rx,rz] of patches)for(let i=0;i<235;i++){
    const a=grassRandom()*tau,spread=Math.sqrt(grassRandom());
    const x=cx+Math.cos(a)*rx*spread,z=cz+Math.sin(a)*rz*spread;
    if(Math.abs(x-roadCenter(z))<5.55||placements.some(([px,pz,h])=>Math.hypot(x-px,z-pz)<h*.083))continue;
    if(Math.sin(x*1.5+z*.68)+Math.cos(z*.61-x*.38)>1.25)continue;
    const tall=(.34+grassRandom()*.89)*(1-.35*spread),wide=.67+grassRandom()*.68;
    tufts[z>-13?0:1].push({at:[x,height(x,z)+.015,z],size:[wide,tall,wide],color:grassColors[i%grassColors.length],turn:grassRandom()*tau});
  }
  batch(group,'avenue-long-verge-grass',reedGeometry(),tufts[0]).material.side=T.DoubleSide;
  batch(group,'avenue-dry-grass-patches',tuftGeometry('c',false),tufts[1]).material.side=T.DoubleSide;
  return mountForestCanopy(group,near,far,seed+'|avenue-foliage',false,performance,'baobab');
}

function baobabBow(from:T.Vector3,to:T.Vector3,bend:number){
  const elbow=from.clone().lerp(to,.48);elbow.y+=bend;
  return new T.CatmullRomCurve3([from,elbow,to]);
}

class BaobabWood {
  private positions:number[]=[];
  private colors:number[]=[];
  private indices:number[]=[];

  add(path:T.CatmullRomCurve3,radii:number[],rings:number,sides:number,color:T.Color,phase:number,flute=0){
    const offset=this.positions.length/3;
    const point=new T.Vector3(),frames=path.computeFrenetFrames(rings,false);
    for(let j=0;j<=rings;j++){
      const t=j/rings,key=t*(radii.length-1),a=Math.min(radii.length-2,Math.floor(key));
      const radius=T.MathUtils.lerp(radii[a],radii[a+1],key-a);
      path.getPointAt(t,point);
      const radial=frames.normals[j],around=frames.binormals[j];
      for(let k=0;k<sides;k++){
        const angle=k*tau/sides;
        const r=radius*(1+flute*(.61*Math.sin(angle*3+phase+t*.77)+.39*Math.cos(angle*5-phase)));
        const u=Math.cos(angle)*r,v=Math.sin(angle)*r;
        this.positions.push(point.x+radial.x*u+around.x*v,point.y+radial.y*u+around.y*v,point.z+radial.z*u+around.z*v);
        const tone=1+flute*.77*Math.cos(angle*4+phase)-.19*(1-smooth(t,0,.14));
        this.colors.push(color.r*tone,color.g*tone,color.b*tone);
        if(j<rings){
          const here=offset+j*sides+k,next=offset+j*sides+(k+1)%sides;
          this.indices.push(here,next,here+sides,next,next+sides,here+sides);
        }
      }
    }
  }

  mount(group:T.Group){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    geometry.setIndex(this.indices);geometry.computeVertexNormals();
    const material=earthMaterial('stone'),compile=material.onBeforeCompile;
    material.customProgramCacheKey=()=> 'baobab-silver-bark';
    material.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        vec2 rind=vec2(landPoint.x+landPoint.z*.83,landPoint.y);
        vec2 weave=vec2(rind.x+.14*rind.y,rind.y+.21*sin(rind.x*2.4));
        float mottling=landNoise(weave*vec2(1.5,.59));
        float wrinkles=sin(weave.y*7.1+4.9*landNoise(weave*vec2(.74,1.39)));
        float scars=smoothstep(.68,.90,landNoise(weave*vec2(4.9,2.7)));
        float crisp=1.-smoothstep(.06,.39,length(fwidth(rind)));
        diffuseColor.rgb*=.94+.12*mottling+crisp*(.082*wrinkles-.26*scars);
        #include <roughnessmap_fragment>`);
    };
    const mesh=new T.Mesh(geometry,material);mesh.name='baobab-sculpted-trunks-and-forks';
    mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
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

function mossFibers(hanging:boolean){
  const vertices:number[]=[],colors:number[]=[];
  const random=randomSource(hanging?'hoh-moss-fronds':'hoh-moss-tips');
  const tone=new T.Color(),count=hanging?15:27;
  for(let i=0;i<count;i++){
    const angle=i*2.39996,u=Math.cos(angle),v=Math.sin(angle),radius=Math.sqrt(random())*(hanging?.43:1);
    const length=hanging?.26+random()*.81:.45+random()*.59;
    const lean=(hanging?.13:.25)+random()*(hanging?.30:.37);
    const root=new T.Vector3(u*radius,hanging?.46:-.04,v*radius);
    const point=(t:number)=>root.clone().add(new T.Vector3(u*lean*t*t,(hanging?-1:1)*length*t,v*lean*t*t));
    const normal=new T.Vector3(-v,0,u),segments=hanging?5:2;
    for(let j=0;j<segments;j++){
      const t=j/segments,next=(j+1)/segments;
      const a=point(t),b=point(next),width=(hanging?.073:.055)*(1-t),tip=width*(1-next);
      const left=a.clone().addScaledVector(normal,-width),right=a.clone().addScaledVector(normal,width);
      const nextLeft=b.clone().addScaledVector(normal,-tip),nextRight=b.clone().addScaledVector(normal,tip);
      for(const pt of [left,right,nextLeft,right,nextRight,nextLeft]){
        vertices.push(pt.x,pt.y,pt.z);
        tone.setScalar(.66+.29*t+.17*random()).toArray(colors,colors.length);
      }
      if(hanging&&j>0&&j<segments-1){
        const fork=b.clone().addScaledVector(normal,(j%2?1:-1)*(.08+.13*random())).add(new T.Vector3(u*.12,-.18,v*.12));
        for(const pt of [left,right,fork]){
          vertices.push(pt.x,pt.y,pt.z);
          tone.setScalar(.68+.26*random()).toArray(colors,colors.length);
        }
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return geometry;
}

function hohTrail(z:number){
  return -3.6*Math.sin((z-23)*.079)+.76*Math.sin((z-23)*.168);
}

function hohLeafGeometry(){
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    -.53,0,0, -.32,.08,-.19, .05,.15,0, .16,.044,-.30, .48,.025,0,
    .19,.016,.24, -.16,.10,.29, -.26,.026,.12,
  ],3));
  geometry.setIndex([0,1,2,1,3,2,3,4,2,4,5,2,5,6,2,6,7,2,7,0,2]);
  geometry.computeVertexNormals();
  return geometry;
}

function installHohMoss(material:T.MeshStandardMaterial,wood:boolean){
  const compile=material.onBeforeCompile;
  const cacheKey=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>cacheKey+'|hoh-moss-'+(wood?'bark':'floor');
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    if(wood)shader.vertexShader='attribute float growthHeight; varying float mossHeight; varying vec3 mossSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nmossSurface=(modelMatrix*vec4(transformed,1.)).xyz; mossHeight=growthHeight;');
    shader.fragmentShader=(wood?`
      varying vec3 mossSurface; varying float mossHeight;
      float landNoise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 a=vec4(0.,1.,0.,1.),b=vec4(0.,0.,1.,1.);
        vec4 n=fract(sin((i.x+a)*127.1+(i.y+b)*311.7)*43758.5453);
        return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
      }
      `:'')+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      vec2 mossP=${wood?'mossSurface.xz*2.8+vec2(.22,.35)*mossSurface.y':'landPoint.xz'};
      float shade=landNoise(mossP*.62),grainMoss=landNoise(mossP*6.7);
      float mossDetail=1.-smoothstep(.16,1.08,length(fwidth(mossP))*7.);
      float tuft=mix(.5,landNoise(mossP*24.),mossDetail);
      float mossLight=smoothstep(.18,.81,shade*.57+grainMoss*.29+tuft*.14);
      vec3 mossTint=mix(vec3(.027,.049,.012),vec3(.143,.192,.044),mossLight);
      mossTint=mix(mossTint,vec3(.199,.171,.061),smoothstep(.67,.92,shade)*.31);
      ${wood?`
      float seam=landNoise(mossSurface.xz*14.+vec2(.21,.32)*mossSurface.y);
      float barkDry=smoothstep(1.4,9.5,mossHeight);
      float coverage=mix(.94,.51,barkDry)*smoothstep(.07,.47,shade*.57+seam*.43);
      diffuseColor.rgb*=.58+.64*seam;
      mossTint*=.96+.21*tuft;
      `:`
      float trailCenter=-3.6*sin((mossP.y-23.)*.079)+.76*sin((mossP.y-23.)*.168);
      float edge=abs(mossP.x-trailCenter)+.43*(shade-.5);
      float trail=1.-smoothstep(1.08,2.39,edge);
      float litter=landNoise(mossP*1.9)*.65+grainMoss*.24+.11*tuft;
      vec3 leafBed=mix(vec3(.105,.028,.021),vec3(.294,.094,.054),litter)*(.80+.36*tuft);
      vec3 trailSoil=vec3(.127,.059,.047)*(.82+.25*grainMoss+.13*tuft);
      diffuseColor.rgb=mix(leafBed,trailSoil,trail*.69);
      float coverage=smoothstep(.37,.84,shade*.70+grainMoss*.30)*(1.-trail)*.77;
      `}
      diffuseColor.rgb=mix(diffuseColor.rgb,mossTint,coverage);
      float mossRelief=grainMoss*${wood?'.019':'.025'}+tuft*.014;
      #include <roughnessmap_fragment>`).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 mossDx=dFdx(-vViewPosition),mossDy=dFdy(-vViewPosition);
      vec3 mossU=cross(mossDy,normal),mossV=cross(normal,mossDx);
      float mossDet=dot(mossDx,mossU);
      normal=normalize(max(.000001,abs(mossDet))*normal-sign(mossDet)*(dFdx(mossRelief)*mossU+dFdy(mossRelief)*mossV));`);
  };
}

export function temperateRainforest(group:T.Group,site:LandmarkProfile,seed:string,performance:boolean){
  const japanese=site.id==='yakushima',random=randomSource(seed+'|rainforest');
  const trailOffset=japanese?(z:number)=>-2.7*Math.sin(z*.088):hohTrail;
  const h=(x:number,z:number)=>-.18+.7*Math.sin(x*.104-z*.053)+1.54*Math.cos(z*.055)+.71*Math.sin(x*.26+z*.23) +
    (japanese?4.89:1.25)*smooth(Math.abs(x),12,34)*Math.sin(z*.088-x*.074);
  const moss=new T.Color(japanese?'#5a754f':'#4b673c'),loam=new T.Color('#64574a'),path=new T.Color(japanese?'#867955':'#797454');
  const ground=earthMaterial('forest');
  if(!japanese)installHohMoss(ground,false);
  group.add(terrain(420,190,h,(out,x,z)=>{
    const moisture=.41+.31*Math.cos(x*.19+Math.sin(z*.073)*2.8)+.26*Math.sin(z*.163-x*.11);
    const open=1-smooth(Math.abs(x+2.7*Math.sin(z*.088)),1.8,5.2);
    out.copy(loam).lerp(moss,smooth(moisture,.01,1)*.91).lerp(path,open*.39);
  },ground));
  const wood=new BranchBatch(),green:ForestCrown[]=[],nearGreen:typeof green=[],ferns:Instances=[],rocks:Instances=[],mats:Instances=[],pendants:Instances=[];
  const shades=japanese?['#2d4a35','#405b3a','#58704b','#567043']:['#3a5d2f','#527644','#63884b','#64804b'];
  const samples:Point[]=japanese?[[-6,2,34],[8,4,29],[-13,-21,23],[13,-19,29],[-19,-39,30],[17,-39,25]]:
    [[-9.4,8,40],[7.2,-3,43],[-15,-18,33],[20,-22,45],[-24,-35,41],[9,-47,33],[-5.7,14,34],[9,10,38]];
  for(let i=0;i<75;i++){
    const x=(random()-.5)*168,z=12-random()*191;
    if(Math.abs(x)<8&&z>-57)continue;
    samples.push([x,z,(japanese?16:23)+random()*(japanese?17:24)]);
  }
  if(!japanese){
    const margin=randomSource(seed+'|hoh-grove-margin');
    for(let i=0;i<12;i++){
      const z=-21-margin()*51,x=17+(i%4)*9+margin()*9;
      samples.push([x,z,16+margin()*15]);
    }
  }
  for(const [x,z,height] of samples){
    const y=h(x,z),trunk=new T.Vector3(x,y-.09,z),bend=(random()-.5)*(japanese?4.1:1.37),
      base=trunk.clone().add(new T.Vector3(bend*.16,Math.min(4.1,height*.16),-.18));
    const crown=trunk.clone().add(new T.Vector3(bend,height*.77,-.6)),top=crown.clone().add(new T.Vector3(-bend*.26,height*.23,-.33));
    const ancient=japanese&&x===-6&&z===2;
    const r=height*(ancient?.078:japanese?.042:.034)*(x<0?1:.84),bark=new T.Color(japanese?'#827a6e':'#66665a');
    if(ancient){
      // The irregular ribs of the old cedar continue into its fused base.
      for(let i=0;i<10;i++){
        const a=i*2.39996,dx=Math.cos(a),dz=Math.sin(a),w=.31+random()*.51;
        const root=trunk.clone().add(new T.Vector3(dx*r*.89,h(x+dx*r,z+dz*r)-y-.11,dz*r*.89));
        const mid=root.clone().lerp(base,.54).add(new T.Vector3(dx*r*.37,.36+random()*1.74,dz*r*.37));
        const top=trunk.clone().lerp(crown,.30+random()*.44).add(new T.Vector3(dx*r*.68,.1,dz*r*.68));
        const seam=bark.clone().offsetHSL(0,0,(random()-.5)*.18);
        wood.add(root,mid,w*.95,w*.73,seam);wood.add(mid,top,w*.73,w*.22,seam);
      }
    }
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
        const s=reach*(.22+random()*.30),roll=random()*tau;
        (z>-52&&Math.abs(x)<28?nearGreen:green).push({at:off.toArray(),size:japanese?[s,s*.83,s*.93]:[s*1.19,s*(.25+.055*((i+j)%3)),s*.53],color:shades[i%4],turn:japanese?roll:-d+roll*.16});
      }
      if(!japanese&&z>-33&&i<9&&i%2===0){
        for(let j=0;j<13;j++){
          const off=start.clone().lerp(end,.24+j*.050),len=.43+random()*1.36;
          pendants.push({at:[off.x+(random()-.5)*.18,off.y-len*.47,off.z],size:[.11+random()*.16,len,.095+random()*.15],color:j%2?'#7b9051':'#536d43',turn:d});
        }
      }
    }
  }
  for(let i=0;i<1810;i++){
    const x=(random()-.5)*(i<850?36:126),z=22-random()*(i<850?55:150),y=h(x,z);
    if(Math.abs(x-trailOffset(z))<2.85||Math.sin(x*.31+z*.22)+Math.cos(z*.48-x*.13)<-.75)continue;
    const s=.32+Math.pow(random(),1.5)*(japanese?1.48:2.0);
    if(i%5===0){
      const stone=japanese?s:s*.55;
      rocks.push({at:[x,y+stone*.10,z],size:[stone,stone*(.32+random()*.33),stone*.91],
        color:japanese?(i%2?'#627054':'#787865'):(i%2?'#525849':'#667258'),turn:random()*tau});
    }
    else ferns.push({at:[x,y-.03,z],size:[s,s*.91,s],color:i%2?'#7c9050':japanese?'#446b42':'#557f40',turn:random()*tau});
    if(japanese&&i%5===0)mats.push({at:[x,y+s*.11,z],size:[s*.83,s*.14,s*.83],color:'#627b43'});
  }
  if(!japanese){
    const spread=randomSource(seed+'|hoh-moss-carpets');
    const leafRandom=randomSource(seed+'|hoh-red-leaf-litter'),leaves:Instances[]=[[],[]];
    const leafColors=['#8b402a','#a85435','#66392c','#be7950','#873429','#a46942','#593127','#b88858'];
    const grid=420/190;
    for(let i=0;i<(performance?6400:15200);i++){
      const z=23-leafRandom()*(i<7900?23:59),x=(leafRandom()-.5)*(i<7900?18:45);
      const distance=Math.abs(x-hohTrail(z));
      const patches=.68+.20*Math.sin(x*1.44+z*.95)+.11*Math.cos(z*.72-x*.97);
      if(leafRandom()>(distance<1.28?.24:patches))continue;
      // Follow the same two triangles as the terrain so thin leaves sit on the ground.
      const west=Math.floor(x/grid)*grid,north=Math.floor(z/grid)*grid;
      const u=(x-west)/grid,v=(z-north)/grid;
      const y=u+v<1?h(west,north)*(1-u-v)+h(west+grid,north)*u+h(west,north+grid)*v:
        h(west+grid,north+grid)*(u+v-1)+h(west+grid,north)*(1-v)+h(west,north+grid)*(1-u);
      const s=.061+leafRandom()**1.24*.23;
      leaves[distance<1.28?0:1].push({at:[x,y+.016+leafRandom()*.017,z],
        size:[s,s*.61,s*(.51+leafRandom()*.57)],color:leafColors[i%leafColors.length],turn:leafRandom()*tau});
    }
    for(const [index,bed] of leaves.entries()){
      const leafMesh=batch(group,index?'hoh-leaves-along-the-trail':'hoh-worn-trail-leaves',hohLeafGeometry(),bed);
      leafMesh.material.side=T.DoubleSide;
    }
    const tuftColors=['#506637','#656e38','#70783e','#354f2c','#78804a'];
    for(let i=0;i<(performance?1600:2550);i++){
      const x=(spread()-.5)*(i<1360?30:104),z=23-spread()*(i<1360?43:113);
      const bank=Math.abs(x-hohTrail(z)),thickness=smooth(bank,2,5.8);
      const clustering=.52+.25*Math.sin(x*.68+z*.57)+.21*Math.sin(x*1.55-z*1.1);
      if(spread()>clustering*thickness*.75)continue;
      const s=.16+spread()**2*.59;
      mats.push({at:[x,h(x,z)+.022,z],size:[s,s*(.085+.18*thickness),s*.78],
        color:tuftColors[i%tuftColors.length],turn:spread()*tau});
    }
    // Bigleaf maple forks bridge the opening at Hall of Mosses height.
    const maple=new T.Color('#686b53'),root=new T.Vector3(-13,h(-13,2),2),fork=new T.Vector3(-11,5.9,.6);
    const depth=randomSource(seed+'|hoh-interior-groves');
    for(let i=0;i<106;i++){
      const row=Math.floor(i/17),z=-17-row*13-depth()*13;
      const x=(i%17-8)*5.9+(depth()-.5)*7.2;
      if(z>-29&&Math.abs(x-hohTrail(z))<3.7)continue;
      const y=h(x,z),height=10+depth()*24,lean=(depth()-.5)*3.4,radius=.24+depth()*.61;
      const foot=new T.Vector3(x,y-.11,z),fork=new T.Vector3(x+lean*.31,y+height*.43,z+.25);
      const top=new T.Vector3(x+lean,y+height,z-1.1);
      wood.add(foot,fork,radius*1.19,radius*.72,maple);
      wood.add(fork,top,radius*.72,.043,maple);
      for(let j=0;j<4;j++){
        const p=fork.clone().lerp(top,j*.226),angle=depth()*tau,reach=1.6+depth()*3.4;
        const tip=p.clone().add(new T.Vector3(Math.cos(angle)*reach,1.2+depth()*2,Math.sin(angle)*reach));
        wood.add(p,tip,radius*.22,.033,maple);
        green.push({at:tip.toArray(),size:[reach*.76,reach*.24,reach*.53],color:shades[(i+j)%4],turn:-angle,broadleaf:j===0});
      }
    }
    const logStart=new T.Vector3(-10.3,h(-10.3,10)+.30,10),logEnd=new T.Vector3(-3.7,h(-3.7,5.5)+.22,5.5);
    const jog=logStart.clone().lerp(logEnd,.55).add(new T.Vector3(0,.13,.12));
    wood.add(logStart,jog,.41,.34,maple);wood.add(jog,logEnd,.34,.19,maple);
    wood.add(root,fork,1.03,.59,maple);
    for(const [x,y,z] of [[-17,9,-6],[-5,9.7,-4],[1.6,8.3,-7],[-3.7,10,-13],[-5.6,8.45,3.3]]){
      const b=new T.Vector3(x,y,z),elbow=fork.clone().lerp(b,.46).add(new T.Vector3(0,.65,-.63));
      wood.add(fork,elbow,.46,.27,maple);wood.add(elbow,b,.27,.075,maple);
      for(let j=0;j<42;j++){
        const p=fork.clone().lerp(b,.30+random()*.68);
        const len=.53+Math.pow(random(),.8)*2.93;
        pendants.push({at:[p.x+(random()-.5)*.43,p.y-len*.48,p.z+(random()-.5)*.37],
          size:[.25+random()*.33,len,.22+random()*.27],color:j%2?'#a2a064':'#6b713d',turn:random()*tau});
        if(j%3===0){
          const s=.57+random()*1.2;
          nearGreen.push({at:[b.x+(random()-.5)*4,b.y+random()*1.45,b.z+(random()-.5)*4.2],size:[s*1.24,s*.28,s*.74],color:'#5c7847',turn:random()*tau,broadleaf:true});
        }
      }
    }
    const branchRoot=new T.Vector3(7.2,h(7.2,-3)+7.5,-3),elbow=new T.Vector3(5.2,7.9,-3.7);
    const tip=new T.Vector3(1.7,9.4,-6);
    wood.add(branchRoot,elbow,.48,.24,maple);wood.add(elbow,tip,.24,.046,maple);
    for(let i=0;i<38;i++){
      const t=spread(),p=t<.4?branchRoot.clone().lerp(elbow,t/.4):elbow.clone().lerp(tip,(t-.4)/.6);
      const length=.45+spread()**1.3*2.45;
      pendants.push({at:[p.x+(spread()-.5)*.33,p.y-length*.45,p.z+(spread()-.5)*.40],
        size:[.21+spread()*.31,length,.17+spread()*.23],color:i%2?'#9c9a60':'#61703d',turn:spread()*tau});
    }
  }else{
    const knots:Instances=[];
    for(let i=0;i<340;i++){
      const x=(random()-.5)*42,z=23-random()*59;
      if(Math.abs(x)<3.4&&z>4)continue;
      const size=.20+Math.pow(random(),3)*1.15;
      knots.push({at:[x,h(x,z)+size*.18,z],size:[size,size*.56,size*.72],color:i%2?'#596d4c':'#6f7e65',turn:random()*tau});
    }
    batch(group,'shiratani-mossy-granite',new T.IcosahedronGeometry(1,1),knots);
  }
  // Low, irregular woodland shoots break up the open center at either side.
  for(let i=0;i<95;i++){
    const z=12-random()*86,x=(random()<.5?-1:1)*(4.9+random()*25);
    const s=.52+random()*1.25,y=h(x,z);
    (z>-35?nearGreen:green).push({at:[x,y+s*.66,z],size:japanese?[s,s*.56,s*.83]:[s*1.13,s*.29,s*.61],color:japanese?'#597848':'#67834c',broadleaf:true});
  }
  if(!japanese){
    // Staggered thickets fill the lower gaps between the distant trunks.
    const underbrush=randomSource(seed+'|hoh-background-underbrush');
    const patches=[
      [-15,-17,11,8],[16,-21,12,8],[-29,-36,13,12],[8,-40,10,8],[-10,-47,11,10],
      [30,-53,15,12],[-32,-62,14,10],[2,-67,17,13],[22,-78,20,14],[-20,-91,23,16],
    ];
    const colors=['#263c2a','#354e32','#45643c','#4e6b3c','#63804b'];
    for(const [cx,cz,rx,rz] of patches){
      for(let i=0;i<(performance?37:66);i++){
        const angle=underbrush()*tau,spread=Math.sqrt(underbrush());
        const x=cx+Math.cos(angle)*rx*spread,z=cz+Math.sin(angle)*rz*spread;
        if(z>-40&&Math.abs(x-hohTrail(z))<3.2)continue;
        const size=.82+underbrush()**1.3*1.94;
        const y=h(x,z);
        green.push({at:[x,y+size*(.52+underbrush()*.47),z],size:[size*1.25,size*.62,size*.73],
          color:colors[i%colors.length],turn:angle,broadleaf:true});
        if(i%3===0){
          const dx=Math.cos(angle)*.77,dz=Math.sin(angle)*.77;
          green.push({at:[x+dx,y+size*1.35,z+dz],size:[size*.85,size*.70,size*.72],
            color:colors[(i+2)%colors.length],turn:angle+1.1,broadleaf:true});
        }
      }
    }
  }
  const bark=wood.mount(group);
  const position=bark.geometry.getAttribute('position'),heightData=new Float32Array(position.count);
  for(let i=0;i<position.count;i++)heightData[i]=position.getY(i)-h(position.getX(i),position.getZ(i));
  bark.geometry.setAttribute('growthHeight',new T.BufferAttribute(heightData,1));
  if(japanese)installSurfaceGrowth(bark.material,{moss:.81,lichen:.44,phase:random()*93},'wood');
  else installHohMoss(bark.material,true);
  const canopy=mountForestCanopy(group,nearGreen,green,seed+'|foliage',japanese,performance,japanese?'rainforest':'hoh');
  if(japanese)batch(group,'rainforest-surface-moss-cushions',new T.IcosahedronGeometry(1,0),mats);
  else for(const [hanging,instances] of [[false,mats],[true,pendants]] as const){
    const mossMesh=batch(group,hanging?'hoh-hanging-moss':'hoh-moss-shoots',mossFibers(hanging),instances);
    mossMesh.material.side=T.DoubleSide;mossMesh.material.vertexColors=true;
  }
  batch(group,'rainforest-stones',new T.IcosahedronGeometry(1,1),rocks);
  const fan=batch(group,'rainforest-fern-fronds',fernGeometry(),ferns);
  (fan.material as T.MeshStandardMaterial).side=T.DoubleSide;
  return canopy;
}
