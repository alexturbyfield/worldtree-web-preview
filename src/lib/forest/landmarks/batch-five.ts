import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {terrain, earthMaterial, batch, BranchBatch, type Point} from './geometry';
import {shadeGlacierIce} from './glacier-ice';
import {mountAntelopeRim} from './antelope-rim';
import {mountForestCanopy,type ForestCrown} from './forest-canopy';
import {randomSource} from '../random';
import type {LandmarkProfile} from './registry';

const {sin,cos,abs,exp,PI,pow}=Math;
const tau=PI*2;
const wave=(x:number,z:number)=>sin(x*.63+sin(z*.82))*cos(z*.49)+.47*sin(x*1.72-z*1.31)+.21*cos(x*3.57+z*2.81);
const pigment=(hex:string)=>new T.Color(hex);

// Rings follow a bent passage. The sandstone has an open roof slot. Ice closes
// overhead and admits daylight through the mouth and the thin ceiling.
export function mountPassage(group:T.Group,site:LandmarkProfile){
  const ice=site.family==='ice',rows=ice?180:256,columns=ice?96:168;
  const geo=new T.PlaneGeometry(1,1,columns,rows);
  const pos=geo.attributes.position,colors=new Float32Array(pos.count*3);
  const shade=pigment(site.palette[2]),body=pigment(site.palette[0]),lit=pigment(site.palette[1]),col=new T.Color();
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const z=18-j/rows*(ice?47:67);
    const a=ice?PI*(i/columns):PI*(.44-i/columns*1.89);
    const bend=ice?1.65*sin(z*.12):1.05*sin(z*.34)+.76*sin(z*.56)+.11*Math.max(0,-z-7);
    let x:number,y:number;
    if(ice){
      const scallop=wave(a*6,z*.85)+.29*wave(a*17,z*2.3)+.13*wave(a*31,z*5.2);
      const r=(site.passage?.width??6.3)+.85*sin(z*.27+a*2)+.42*scallop;
      x=bend+r*cos(a);y=-.64+((site.passage?.height??4.7)+.65*sin(z*.29)+.39*scallop)*sin(a);
      const thin=T.MathUtils.clamp(.38+.40*sin(a)*cos(z*.16+.55)+scallop*.13,0,1);
      col.copy(shade).lerp(body,.55).lerp(lit,thin*thin).multiplyScalar(.68+thin*1.28);
    }else{
      const r=(site.passage?.width??4.45)+1.05*sin(3*a+z*.35)+.68*sin(6*a-z*.47);
      x=bend+r*cos(a)+.55*sin(z*.6+a*4);y=5.2+(site.passage?.height??5.9)*sin(a)+.45*sin(z*.24+a);
      // Narrow lips cut across only a portion of each sweeping wall.
      const side=cos(a)>=0?1:-1;
      for(const [level,center,length,depth] of [[3.2,-1,6,.83],[6.6,-7,8,.94],[8.5,4,5,.60]]){
        const offset=y-level-.58*sin(z*.48+side*1.8)-.095*z*side;
        const envelope=exp(-((z-center-side*2.4)**2)/(length*length));
        const fin=exp(-abs(offset)*(offset<0?5:1.7));
        x-=side*depth*fin*envelope;
        y-=.15*fin*envelope;
      }
      const mouth=T.MathUtils.smoothstep(Math.min(18-z,z+49),0,8);
      y=T.MathUtils.lerp(-.18,y,mouth);
      const high=T.MathUtils.clamp(y/10+.23*sin(z*.49+a*2),0,1);
      col.copy(shade).lerp(body,.28+high*.56).lerp(lit,high*high*.74);
    }
    const k=j*(columns+1)+i;pos.setXYZ(k,x,y,z);col.toArray(colors,k*3);
  }
  geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.computeVertexNormals();
  const mat=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,roughness:ice?.28:.93,
    transmission:site.passage?.transmission??0,thickness:ice?1.2:0,ior:ice?1.31:1.48,attenuationColor:pigment('#35b8df'),attenuationDistance:2.8,clearcoat:ice?.42:0});
  if(ice)shadeGlacierIce(mat);
  else {
    mat.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 passage;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n passage=position;');
      s.fragmentShader='varying vec3 passage;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 p=passage;float fold=p.y+.47*sin(.84*p.z+.56*p.x)+.26*sin(p.z*.32-p.x);
      float beds=sin(fold*28.+.7*sin(fold*7.))*sin(fold*4.3);
      diffuseColor.rgb*=(.91+.12*beds+.09*sin(fold*5.));
      `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      float micro=beds*.008;
      normal=normalize(normal+clamp(dFdx(micro)*cross(dFdy(vViewPosition),normal)+dFdy(micro)*cross(normal,dFdx(vViewPosition)),vec3(-.16),vec3(.16)));`);
    };
    mat.customProgramCacheKey=()=>'slot-stone';
  }
  const wall=new T.Mesh(geo,mat);wall.castShadow=wall.receiveShadow=true;group.add(wall);
  if(!ice)mountAntelopeRim(group,geo,rows,columns);
  if(ice){
    const gravel:Palettes=[],rng=randomSource('glacial-outwash');
    for(let i=0;i<4400;i++){
      const x=(rng()-.5)*16,z=17-rng()*52,size=.03+.19*pow(rng(),4);
      gravel.push({at:[x,-.15+.085*wave(x,z)+size*.22,z],size:[size*1.4,size*.65,size],color:rng()>.46?'#58636a':'#30363c',turn:rng()*tau});
    }
    batch(group,'glacial outwash',new T.IcosahedronGeometry(1,0),gravel);
  }
  const snow=pigment('#d8eef6');
  const ground=pigment(ice?'#363e42':'#bc896d');
  group.add(terrain(112,160,(x,z)=>-.15+.085*wave(x,z),(c,x,z)=>{c.copy(ground);if(ice)c.lerp(snow,T.MathUtils.smoothstep(-z+.8*wave(x,z),23,36));c.multiplyScalar(.9+.15*wave(x,z));},earthMaterial(ice?'stone':'sand')));
  const lamps=ice?[[1,3,-29,0xe1f6ff,230],[-2,3,-14,0x83dbff,65],[2,2,5,0x53bafa,28]]:[[.2,6,-4,0xffb27d,175],[-2,3,-15,0xff7745,115]];
  for(const [x,y,z,color,power] of lamps){const light=new T.PointLight(color,power,27,2);light.position.set(x,y,z);group.add(light);}
  if(!ice){
    const beam=new T.Mesh(new T.ConeGeometry(.78,11,48,1,true),new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`varying vec3 local;varying vec3 ray;void main(){
        local=position;ray=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader:`varying vec3 local;varying vec3 ray;void main(){
        vec3 dir=normalize(ray);float thick=0.;
        for(int i=0;i<16;i++){
          vec3 p=local+dir*(float(i)+.5)*.11;
          float t=clamp(.5-p.y/11.,0.,1.);
          float r=.78*t;
          float edge=length(p.xz)/max(.001,r);
          thick+=pow(max(0.,1.-edge*edge),2.)*smoothstep(-5.5,-5.2,p.y)*step(p.y,5.5)*.11;
        }
        gl_FragColor=vec4(vec3(1.55,1.29,.98),thick*.32);
      }`}));
    beam.position.set(.1,5.45,-4);beam.rotation.z=-.12;group.add(beam);
    const spot=new T.SpotLight('#fff0d4',250,20,.088,.62,2);spot.position.set(.75,10.8,-4);spot.target.position.set(-.56,-.18,-4);group.add(spot,spot.target);
  }
}

// The same continuous radial field drives mineral bathymetry, pigment and
// pool extent, so the shoreline follows the surface in alternative views.
export function mountSpring(group:T.Group,site:LandmarkProfile,seed:string){
  const thermal=site.family==='thermal',rng=randomSource(seed+site.id);
  const poolScale=site.hydrothermal?.poolScale??1;
  const basins=thermal?[[0,0,51,39]]:[[-5,0,7,4],[6,-4,6,4],[0,10,5,3],[1,-15,8,5],[-15,-9,5,4],[14,9,7,4]];
  const field=(x:number,z:number)=>{
    let r=30;
    for(const [cx,cz,rx,rz] of basins){
      const u=(x-cx)/(rx*poolScale),v=(z-cz)/(rz*poolScale),a=Math.atan2(v,u);
      const rim=.056*sin(5*a+.8)+.034*sin(9*a)+.024*sin(a*17+1)+.024*wave(x*.35,z*.35);
      r=Math.min(r,Math.hypot(u,v)+rim+(thermal?.12*Math.max(0,Math.hypot(u,v)-.84)*sin(39*a+4*sin(7*a)+2*Math.hypot(u,v)):0));
    }return r;
  };
  const palette=(thermal?['#065388','#137faa','#37baac','#aab858','#f1b348','#bc591f','#d2b69a','#b7a289']:['#57812e','#8aa72c','#ada12c','#dfc740','#e8d947','#e0a538','#b55a29','#935139']).map(pigment);
  const stops=[.15,.56,.79,.89,.99,1.10,1.32,1.68];
  const scale=thermal?260:116;
  const height=(x:number,z:number)=>{
    const r=field(x,z),w=wave(x*.4,z*.4);
    const hills=thermal?Math.max(0,-z-60)*(.096+.025*sin(x*.04))+.6*Math.max(0,abs(x)-85)*.12:Math.max(0,-z-34)*(.068+.033*sin(x*.1));
    return r<1?-.10-(1-r)*(thermal?5:1.1):hills+.05+Math.min(r-1,2)*.7+(thermal?.14:.37)*w+.12*sin(r*44)*exp(-abs(r-1)*2);
  };
  const mesh=terrain(scale,thermal?336:290,height,()=>{},earthMaterial('salt'));
  const points=mesh.geometry.attributes.position,colors=mesh.geometry.attributes.color,c=new T.Color();
  const spread=(v:number)=>v*(1+1.9*pow(abs(v)/(scale*.5),4));
  for(let i=0;i<points.count;i++){
    const x=spread(points.getX(i)),z=spread(points.getZ(i)),y=height(x,z);
    points.setXYZ(i,x,y,z);
    const r=field(x,z)+.023*wave(x*.8,z*.8);
    // A normalized radial cooling profile controls microbial pigment zones.
    const temperature=thermal?Math.max(30,(site.hydrothermal?.ventCelsius??87)-r*(site.hydrothermal?.coolingGradient??33)):0;
    const pigmentZone=thermal?(87-temperature)/33:r;
    let band=0;while(band<6&&pigmentZone>stops[band+1])band++;
    c.copy(palette[band]).lerp(palette[band+1],T.MathUtils.smoothstep(pigmentZone,stops[band],stops[band+1]));
    if(thermal&&r>1.1){
      const channel=Math.sin(Math.atan2(z,x)*45+2.8*sin(x*.11)+sin(z*.25));
      c.lerp(palette[5],exp(-abs(channel)*11)*exp(-abs(r-1.4)*1.7));
      c.lerp(pigment('#526345'),T.MathUtils.smoothstep(-z,58,84));
    }
    const ledge=thermal?0:.12*sin(r*82+wave(x,z)*2)*exp(-abs(r-1.05)*2.5);
    c.multiplyScalar(.92+.105*wave(x,z)+ledge);colors.setXYZ(i,c.r,c.g,c.b);
  }
  mesh.geometry.computeVertexNormals();group.add(mesh);
  const water=new T.Mesh(new T.PlaneGeometry(scale,scale),new T.MeshPhysicalMaterial({color:thermal?'#8ce0e1':'#cad45e',transparent:true,opacity:.23,roughness:.19,metalness:.13,depthWrite:false}));
  water.rotation.x=-PI/2;water.position.y=-.11;group.add(water);
  const stones:Palettes=[];const trees:Palettes=[];
  for(let i=0;i<(thermal?1900:3400);i++){
    if(thermal){
      const x=(rng()-.5)*340,z=-61-rng()*65,y=3+3*sin(x*.025)+2*sin(z*.11);
      trees.push({at:[x,height(x,z)+y*.5,z],size:[.7+rng(),y+4*rng(),1.2],color:rng()>.45?'#344c3c':'#586343'});
    }else{
      const x=(rng()-.5)*77,z=(rng()-.5)*77,r=field(x,z);
      if(r<.99||r>1.9)continue;
      const h=.08+pow(rng(),5)*.95*(.75+.45*wave(x*.25,z*.25));
      stones.push({at:[x,height(x,z),z],size:[.17+h*.39,h,.25+h*.24],turn:rng()*tau,color:r<1.16?(rng()>.42?'#ffee75':'#d2b82c'):(rng()>.4?'#a34b21':'#c6803d')});
    }
  }
  if(trees.length)batch(group,'lodgepole woodland',new T.ConeGeometry(1,1,7),trees);
  if(stones.length)batch(group,'hydrothermal precipitates',new T.ConeGeometry(1,1,7,3),stones);
  if(thermal){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const ctx=canvas.getContext('2d')!;
    const g=ctx.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
    const m=new T.SpriteMaterial({map:new T.CanvasTexture(canvas),color:'#eadfce',opacity:.46,transparent:true,depthWrite:false});
    for(let i=0;i<56;i++){const s=new T.Sprite(m);s.position.set((rng()-.5)*55,1+rng()*3,-6-rng()*20);s.scale.set(8+rng()*11,3+rng()*6,1);group.add(s);}
  }
}
type Palettes={at:Point;size:Point;color:string;turn?:number}[];

export function mountSequoias(group:T.Group,site:LandmarkProfile,seed:string,performance:boolean){
  const rng=randomSource(seed+site.id),trunks:T.BufferGeometry[]=[],crowns:ForestCrown[]=[],branches=new BranchBatch();
  const soil=pigment('#956c4a'),duff=pigment('#504e33');
  const floor=(x:number,z:number)=>.46*wave(x*.13,z*.13)+.15*sin(x*.8+z*.3);
  group.add(terrain(214,180,floor,(c,x,z)=>c.copy(soil).lerp(duff,.47+.28*wave(x*.43,z*.43)),earthMaterial('forest')));
  const trees=[[-7,-2,2.5,61],[6,-8,3.5,68],[-3,-27,3.3,73],[-14,-12,2.7,65],[11,-29,2.9,62]];
  for(let i=0;i<142;i++){
    const x=(rng()-.5)*135,z=13-rng()*110;
    if(z>-34&&abs(x)<14)continue;
    trees.push([x,z,.6+rng()*1.65,28+rng()*37]);
  }
  const col=new T.Color(),bark=pigment(site.palette[0]),furrow=pigment('#482e28');
  for(const [x,z,baseRadius,baseHeight] of trees){
    const r=baseRadius*(site.grove?.girthScale??1),h=baseHeight*(site.grove?.heightScale??1);
    const base=floor(x,z)-.3,phase=rng()*tau;
    const segments=r>2.4?100:38,rings=24;
    const geo=new T.PlaneGeometry(1,1,segments,rings),p=geo.attributes.position,colors=new Float32Array(p.count*3);
    for(let j=0;j<=rings;j++)for(let i=0;i<=segments;i++){
      const t=pow(j/rings,1.45),a=i/segments*tau,flute=sin(a*13+t*4+phase)+.43*sin(a*29-t*6);
      const root=exp(-t*22)*(.5+.38*cos(a*6+phase));
      const radius=r*(1-.89*pow(t,1.4)+root+.055*flute);
      const k=j*(segments+1)+i;p.setXYZ(k,x+radius*cos(a)+t*t*sin(phase)*2,base+t*h,z+radius*sin(a));
      col.copy(furrow).lerp(bark,T.MathUtils.clamp(.54+.26*flute+.13*cos(a*6),0,1));col.toArray(colors,k*3);
    }
    geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.computeVertexNormals();trunks.push(geo);
    for(let i=0;i<12;i++){
      const t=.48+i*.043,a=i*2.4+phase,reach=(1.12-t)*h*.24;
      const start=new T.Vector3(x,base+t*h,z),end=start.clone().add(new T.Vector3(cos(a)*reach,2+rng()*3,sin(a)*reach));
      branches.add(start,end,r*(1-t)*.57,.13,bark);
      crowns.push({at:end.toArray(),size:[reach*.59+1,reach*.57+1,reach*.53+1],color:rng()>.45?'#385944':'#536c45'});
    }
  }
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.98});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 barkPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n barkPoint=position;');
    shader.fragmentShader='varying vec3 barkPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=barkPoint;float u=p.x*.91+p.z*.72;
      float fiber=sin(u*34.+sin(p.y*1.3+u*4.)+sin(u*11.+p.y*.3));
      float strips=sin(u*7.+sin(p.y*.47+u)*1.4)+.39*sin(u*17.-p.y*.34);
      diffuseColor.rgb*=.67+.32*smoothstep(-.8,.45,strips)+.16*fiber;
    `);
  };
  const wood=new T.Mesh(mergeGeometries(trunks),mat);trunks.forEach(g=>g.dispose());wood.castShadow=wood.receiveShadow=true;group.add(wood);branches.mount(group);
  const understory:Palettes=[];
  for(let i=0;i<4200;i++){const x=(rng()-.5)*95,z=22-rng()*95;if(wave(x*.29,z*.29)<.35)continue;
    const s=.18+rng()*.55;understory.push({at:[x,floor(x,z)+s*.28,z],size:[s,s*.8,s*.63],turn:rng()*tau,color:rng()>.5?'#798151':'#526744'});}
  const leaves:number[]=[];
  for(let f=0;f<7;f++){
    const a=f*2.4,dx=cos(a),dz=sin(a);
    for(let l=1;l<8;l++){
      const t=l/11,w=.14*sin(PI*t),y=.65*sin(t*2.1);
      for(const side of [-1,1])leaves.push(t*dx,y,t*dz,(t+.12)*dx-w*side*dz,y+.035,(t+.12)*dz+w*side*dx,(t+.08)*dx,y+.04,(t+.08)*dz);
    }
  }
  const fern=new T.BufferGeometry();fern.setAttribute('position',new T.Float32BufferAttribute(leaves,3));fern.computeVertexNormals();
  batch(group,'forest-floor fronds',fern,understory).material.side=T.DoubleSide;
  return mountForestCanopy(group,crowns.slice(0,60),crowns.slice(60),seed,false,performance,'sequoias').dispose;
}
