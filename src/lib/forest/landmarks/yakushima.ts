import * as T from 'three';
import {batch,terrain,earthMaterial,smooth,type Point} from './geometry';
import {mountForestCanopy,type ForestCrown} from './forest-canopy';
import {archGeometry,boardwalk,groveSunlight,mossMaterial,mossyStones,paintCanopyLight,trailX} from './yakushima-grove';
import {randomSource} from '../random';

type Instances=Parameters<typeof batch>[3];
const tau=Math.PI*2;
const floor=(x:number,z:number)=>.12+.20*Math.sin(x*.47+z*.19)+.13*Math.cos(z*.65-x*.33)
  +.35*Math.sin(x*.21-z*.15)+smooth(-z,3,52)*(3.6+2.7*Math.sin(x*.12+z*.053))
  +smooth(Math.abs(x),5,25)*(1.6+.7*Math.cos(z*.28))-.35*smooth(z,2,9);

// Joined rings follow each bent branch and carry the grain along its length.
class CedarWood{
  vertices:number[]=[];colors:number[]=[];uvs:number[]=[];faces:number[]=[];
  limb(points:Point[],radii:number[],color:string,sides=7){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const steps=(points.length-1)*(sides>10?5:2),frames=path.computeFrenetFrames(steps,false);
    const first=this.vertices.length/3,pigment=new T.Color(color),length=path.getLength();
    for(let j=0;j<=steps;j++){
      const t=j/steps,p=path.getPointAt(t),pos=t*(radii.length-1),lo=Math.min(radii.length-2,Math.floor(pos));
      const radius=T.MathUtils.lerp(radii[lo],radii[lo+1],pos-lo);
      for(let i=0;i<=sides;i++){
        const a=tau*i/sides,r=radius*(1+.085*Math.sin(a*3+t*3.7)+.047*Math.cos(5*a-t*4));
        const v=p.clone().addScaledVector(frames.normals[j],r*Math.cos(a)).addScaledVector(frames.binormals[j],r*Math.sin(a));
        this.vertices.push(v.x,v.y,v.z);this.uvs.push(i/sides*Math.max(.34,Math.min(3.2,radii[0]*2.9)),t*length*.72);
        this.colors.push(pigment.r,pigment.g,pigment.b);
        if(i&&j){const k=first+j*(sides+1)+i,b=k-sides-1;this.faces.push(b-1,b,k-1,b,k,k-1);}
      }
    }
  }
  mesh(material:T.Material){
    const g=new T.BufferGeometry();
    for(const [name,values,size] of [['position',this.vertices,3],['color',this.colors,3],['uv',this.uvs,2]] as const)
      g.setAttribute(name,new T.Float32BufferAttribute(values,size));
    g.setIndex(this.faces);g.computeVertexNormals();
    const m=new T.Mesh(g,material);m.name='yakushima-crooked-limbs-and-roots';m.castShadow=m.receiveShadow=true;return m;
  }
}

function leafSpray(){
  const r=randomSource('yakushima-evergreen-spray'),p:number[]=[],n:number[]=[],color:number[]=[],idx:number[]=[];
  // Four tapered, arching shoots; two ranks of individually folded broad leaves.
  for(let shoot=0;shoot<4;shoot++){
    const angle=shoot*2.39996+.36*r(),dx=Math.cos(angle),dz=Math.sin(angle);
    for(let j=0;j<10;j++)for(const side of [-1,1]){
      const t=(j+r()*.47)/10,reach=t*(.52+.43*r()),x=dx*reach,z=dz*reach;
      const y=t*.31-.35*t*t+(r()-.5)*.12;
      const heading=angle+side*(.52+.52*r()),lx=Math.cos(heading),lz=Math.sin(heading);
      const len=.12+.18*r(),w=len*(.15+.06*r()),lift=.08*r()-.035;
      const first=p.length/3,hue=.62+.37*r();
      for(const [along,width,height] of [[0,0,0],[.45,-1,.015],[.52,0,.039],[.43,1,.008],[1,0,-.056]]){
        p.push(x+lx*len*along-lz*w*width,y+height+lift*along,z+lz*len*along+lx*w*width);
        const normal=new T.Vector3(lx*.23-lz*width*.31,.79,lz*.23+lx*width*.31).normalize();
        n.push(normal.x,normal.y,normal.z);color.push(hue*(.88+.12*along),hue*(.95+.09*along),hue*.83);
      }
      for(const k of [0,2,1,0,3,2,1,2,4,2,3,4])idx.push(first+k);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(idx);return g;
}

function evergreenCards(){
  const p:number[]=[],n:number[]=[],uv:number[]=[],idx:number[]=[];
  for(let shoot=0;shoot<5;shoot++){
    const a=shoot*2.40,dx=Math.cos(a),dz=Math.sin(a),base=p.length/3;
    for(let j=0;j<3;j++)for(const side of [-1,1]){
      const t=j*.5,w=side*.47;
      p.push(dx*(t*1.42-.37)-dz*w,.07+.29*Math.sin(t*2.85)+w*(shoot%2?.61:-.78),dz*(t*1.42-.37)+dx*w);
      uv.push(t,side>0?1:0);
      const normal=new T.Vector3(dx*.50-dz*w*.45,.83,dz*.50+dx*w*.45).normalize();n.push(normal.x,normal.y,normal.z);
    }
    for(const i of [0,1,2,1,3,2,2,3,4,3,5,4])idx.push(base+i);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);return geo;
}

function fernFrond(){
  const vertices:number[]=[],colors:number[]=[],faces:number[]=[];
  for(let j=0;j<13;j++)for(const side of [-1,1]){
    const t=.06+j*.071,y=.61*Math.sin(t*2.47),z=t*1.14;
    const w=side*(.05+.23*Math.sin(Math.PI*t))*(1-.49*t),base=vertices.length/3;
    for(const [x,h,d,c] of [[0,0,0,.68],[w*.47,.034,.012,.82],[w,.055,.13,1.],
      [w*.48,-.01,.095,.92],[0,0,.05,.65]]){
      vertices.push(x,y+h,z+d);colors.push(c*.88,c,c*.72);
    }
    for(const k of [0,1,4,1,3,4,1,2,3])faces.push(base+k);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setIndex(faces);geometry.computeVertexNormals();
  return geometry;
}

function fallenLeaf(){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([0,0,-.52,-.18,.03,-.08,0,.09,.05,.18,.01,-.06,.04,0,.54],3));
  geo.setIndex([0,2,1,0,3,2,1,2,4,2,3,4]);geo.computeVertexNormals();return geo;
}

export function mountYakushima(group:T.Group,seed:string,performance:boolean){
  const r=randomSource(seed+'|jomon-sugi'),wood=new CedarWood(),leafy:Instances=[],litter:Instances=[];
  const scenic=randomSource(seed+'|root-arch');
  const soilMap:{value:T.Texture|null}={value:null},soilReady={value:0};
  const earth=earthMaterial('forest'),baseCompile=earth.onBeforeCompile;
  earth.customProgramCacheKey=()=> 'yakushima-humus';
  earth.onBeforeCompile=function(shader,renderer){
    baseCompile.call(this,shader,renderer);
    shader.uniforms.soilMap=soilMap;shader.uniforms.soilReady=soilReady;
    shader.fragmentShader='uniform sampler2D soilMap; uniform float soilReady;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      vec2 soil=landPoint.xz;
      float bed=landNoise(soil*.96+landNoise(soil*.44)*1.4);
      float fragments=landNoise(soil*vec2(16.,8.)+bed*2.);
      float moss=smoothstep(.49,.84,bed*.60+landNoise(soil*.25)*.40);
      vec3 duff=mix(vec3(.051,.032,.026),vec3(.17,.102,.055),fragments);
      vec3 cushion=mix(vec3(.042,.064,.021),vec3(.139,.158,.052),fragments);
      vec3 layerA=texture2D(soilMap,soil*.43).rgb;
      vec3 layerB=texture2D(soilMap,mat2(.68,-.73,.73,.68)*soil*.23+vec2(.2,1.3)).rgb;
      duff=mix(duff,(layerA*.79+layerB*.21)*1.28,soilReady*.22);
      diffuseColor.rgb=mix(duff,cushion,moss*.85)*(.77+.32*bed);
      #include <roughnessmap_fragment>`);
  };
  paintCanopyLight(earth);
  const warp=(x:number)=>x*(.17+.83*(x/105)**2);
  const floorMesh=terrain(210,215,(x,z)=>floor(warp(x),warp(z)),c=>c.set('#75634e'),earth);
  const pos=floorMesh.geometry.getAttribute('position');
  for(let k=0;k<pos.count;k++){pos.setX(k,warp(pos.getX(k)));pos.setZ(k,warp(pos.getZ(k)));}
  floorMesh.geometry.computeVertexNormals();floorMesh.name='yakushima-root-bank';group.add(floorMesh);
  const heroMat=mossMaterial(true);
  const hero=new T.Mesh(archGeometry(performance,heroMat),heroMat);
  hero.name='yakushima-hollow-root-cedar';hero.castShadow=hero.receiveShadow=true;group.add(hero);
  const elders=new CedarWood();
  elders.limb([[6.4,-.5,2.3],[6.5,1.5,2.0],[7,3.4,2.0],[6.1,5.1,1.9],[6.8,9.8,1.6],[6.6,17,1.2]],
    [1.21,1.05,.89,.70,.62,.36],'#ffffff',18);
  elders.limb([[6.7,3.4,2.0],[5.5,4.4,1.8],[4.2,4.9,1.7],[3.8,6.4,1.4],[3.45,7.42,1.1],[2.85,7.65,.96]],
    [.76,.58,.42,.24,.095,.022],'#ffffff',16);
  elders.limb([[-6.3,-.6,.9],[-6,1.3,.5],[-6.4,3.7,.3],[-5.6,7.1,-.1],[-4.7,13.8,-.4]],
    [1.0,.78,.62,.55,.31],'#ffffff',17);
  elders.limb([[-6,1.5,.6],[-5.4,.65,1.7],[-4.7,.25,2.1],[-3.9,-.2,2.4]],
    [.56,.43,.27,.10],'#ffffff',13);
  elders.limb([[-6.4,3.9,.25],[-7.7,5.7,-.6],[-8.6,7.2,-.9],[-9.6,10,-1.5]],
    [.44,.33,.20,.04],'#ffffff',12);
  // Trailing root ribs break the outline at the foot; their warm inner
  // faces catch light where the older, moss-covered wood peels apart.
  elders.limb([[.74,6.62,1.01],[-.60,5.24,1.27],[-1.16,3.68,1.66],[-1.54,2.38,2.05],
    [-2.03,1.09,2.55],[-3.29,.40,3.19],[-4.64,.08,3.72]],[.19,.23,.17,.13,.24,.23,.035],'#ffffff',10);
  elders.limb([[-1.78,2.30,2.05],[-2.09,1.45,2.49],[-2.54,.90,3.17],[-3.28,.29,4.04],
    [-3.83,.02,4.24]],[.15,.18,.19,.12,.025],'#ffffff',10);
  elders.limb([[2.13,5.98,.81],[2.56,4.90,.98],[3.31,3.66,1.37],[4.50,2.75,1.72],
    [5.57,1.99,1.94],[6.26,1.10,2.35]],[.20,.17,.15,.18,.15,.03],'#ffffff',11);
  group.add(elders.mesh(heroMat));
  boardwalk(group,floor,scenic);mossyStones(group,floor,scenic);
  const branchMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide});
  paintCanopyLight(branchMat);
  const forestLayers:Instances=[],cedarSprays:ForestCrown[]=[];
  const shades=['#337041','#57883f','#397650','#829b4a','#518247'];
  const spray=(x:number,y:number,z:number,s:number,tint:string)=>{
    if(z<-.5||Math.abs(x)>9||y>7){
      forestLayers.push({at:[x,y,z],size:[s*1.2,s*.74,s],color:tint,turn:r()*tau});return;
    }
    leafy.push({at:[x,y,z],size:[s*(.89+r()*.35),s*(.84+r()*.29),s],color:tint,turn:r()*tau});
  };
  // Slim, irregular secondary stems behind the ancient cedar; their branch tips
  // carry fans of leaves at different heights and leave windows into the mist.
  for(let i=0;i<(performance?118:193);i++){
    const x=(r()-.5)*76,z=3-r()*77;
    if(z>-10&&Math.abs(x)<4.2)continue;
    const y=floor(x,z),h=5.3+r()**1.5*13.1,w=(.05+r()**2*.25)*(h/12);
    const bend=(r()-.45)*3.1,dz=(r()-.52)*2.0,tone=i%3?'#948c77':'#abb0a2';
    const p1:Point=[x+bend*.23,y+h*.43,z+dz*.16],p2:Point=[x+bend,y+h*.78,z+dz*.65];
    wood.limb([[x,y-.13,z],p1,p2,[x+bend*.73,y+h,z+dz]],[w*1.43,w*.91,w*.55,.029],tone);
    for(let j=0;j<6;j++){
      const t=.27+(j+r()*.85)*.105,angle=r()*tau,length=1.4+r()*3.8;
      const start:Point=[x+bend*t,y+h*t,z+dz*t];
      const ex=start[0]+Math.cos(angle)*length,ez=start[2]+Math.sin(angle)*length,ey=start[1]+.5+r()*2.6;
      wood.limb([start,[start[0]*.56+ex*.44,start[1]+.14,start[2]*.56+ez*.44],[ex,ey,ez]],[w*.47,w*.28,.018],tone,5);
      for(let k=0;k<3;k++)spray(ex+(r()-.5)*2.3,ey+(r()-.5)*1.8,ez+(r()-.5)*2.3,1.12+r()*1.68,shades[(i+j)%5]);
    }
  }
  // Layered evergreen scrub on each bank; the base of the cedar stays legible.
  const patches=[[-8,2.4,3.2,3.8,4.7],[7.4,4.0,3,2.3,2.35],[9.4,-2,4.7,3.7,4.8],
    [-10.1,3.9,4.2,3.9,4.7],[-7.6,-4.3,4,3.3,9.2],[7.5,-11,3.4,5.2,5.6],[-4,-10,4.6,3.7,3.8],[1,-17,4.2,5,3.2],
    [15,-15,7.1,4.6,4.4],[-16,-19,6.9,6.2,4.5],[4,-30,16,8,4.4]];
  for(const [cx,cz,rx,rz,high] of patches){
    for(let i=0;i<(performance?29:52);i++){
      const a=r()*tau,d=Math.sqrt(r()),x=cx+Math.cos(a)*d*rx,z=cz+Math.sin(a)*d*rz;
      if(Math.abs(x-trailX(z))<1.5||(z>0&&z<8&&Math.abs(x-.7)<2.7))continue;
      const y=floor(x,z),h=(.48+.52*r())*(.65+.35*(1-d))*high;
      const dx=(r()-.5)*1.4,dz=(r()-.5)*1.4;
      wood.limb([[x,y-.05,z],[x+dx*.36,y+h*.61,z+dz*.20],[x+dx,y+h,z+dz]],[.036,.019,.006],'#b2a68c',5);
      for(let j=0;j<9;j++){
        const t=.39+.61*r(),s=.51+.59*r(),side=(r()-.5)*1.23;
        const ez=z+dz*t+(r()-.5)*1.25,ex=x+dx*t+side;
        if(j%3===0)wood.limb([[x+dx*t*.77,y+h*t-.20,z+dz*t*.77],
          [(x+dx*t+ex)*.5,y+h*t-.12,(z+dz*t+ez)*.5],[ex,y+h*t,ez]],
          [.018,.010,.004],'#b3a78d',4);
        spray(ex,y+h*t,ez,s,shades[(i+j)%5]);
      }
    }
  }
  for(const [cx,cy,cz] of [[2.9,7.7,1.0],[-8.8,8.2,-1.1],[-4.9,8.5,-.6]]){
    for(let j=0;j<16;j++){
      const angle=j*2.4,length=.48+scenic()*1.5;
      const x=cx+Math.cos(angle)*length,z=cz+Math.sin(angle)*length,y=cy+.18+scenic()*.65;
      wood.limb([[cx,cy,cz],[(cx+x)/2,y-.28,(cz+z)/2],[x,y,z]],[.054,.031,.008],'#8e846c',5);
      spray(x,y,z,.76+scenic()*.68,shades[j%5]);
    }
  }
  // Cloud-pruned crown: long leaning arms and secondary leaders carry dense
  // evergreen sprays overhead, with a few epiphytes caught in the old fork.
  for(let i=0;i<25;i++){
    const y=9+i*.51,a=i*2.39996+.28*r(),x=1.03,z=-.15;
    const dx=Math.cos(a)*(2.6+3.3*r()),dz=Math.sin(a)*(2.5+3.6*r());
    wood.limb([[x,y,z],[x+dx*.42,y+.45,z+dz*.40],[x+dx*.77,y+1.55,z+dz*.76],[x+dx,y+2.05,z+dz]],
      [.46-i*.013,.24,.12,.028],'#a59f93',9);
    for(let j=0;j<8;j++){
      const t=.45+r()*.62;
      cedarSprays.push({at:[x+dx*t+(r()-.5)*1.65,y+1.85*t+(r()-.5)*1.3,z+dz*t+(r()-.5)*1.65],
        size:[1.48,.74,1.27],color:shades[(i+j)%4],turn:a});
    }
  }
  for(const [x,y,z] of [[.32,6.25,.4],[2.65,5.2,.15],[6.14,5.17,.65]]){
    for(let i=0;i<18;i++)spray(x+(r()-.5)*1.76,y+(r()-.5)*.93,z+(r()-.5)*1.37,.44+r()*.43,shades[i%5]);
  }
  for(let i=0;i<480;i++){
    const x=(r()-.5)*43,z=13-r()*48,len=.23+r()**2*1.54,a=r()*tau;
    const endX=x+len*Math.cos(a),endZ=z+len*Math.sin(a);
    wood.limb([[x,floor(x,z)+.045,z],[(x+endX)/2,floor((x+endX)/2,(z+endZ)/2)+.045,(z+endZ)/2],
      [endX,floor(endX,endZ)+.025,endZ]],[.012+r()*.023,.014,.005],'#aa9782',4);
  }
  for(let i=0;i<5500;i++){
    const x=(r()-.5)*31,z=13-r()*33,s=.07+.14*r();
    litter.push({at:[x,floor(x,z)+.029+r()*.02,z],size:[s,s,s],turn:r()*tau,color:['#74624a','#8f704c','#534531','#ad9166'][i%4]});
  }
  group.add(wood.mesh(branchMat));
  const fronds:Instances=[];
  for(let i=0;i<155;i++){
    const z=8-scenic()*32,x=(scenic()-.5)*26;
    if(Math.abs(x-trailX(z))<1.65)continue;
    for(let j=0;j<8;j++){
      const scale=.39+scenic()*.65;
      fronds.push({at:[x,floor(x,z)+.04,z],size:[scale,scale*(.55+scenic()*.55),scale],
        turn:j*2.4+scenic()*.6,color:['#4a8344','#678e46','#386c41'][j%3]});
    }
  }
  const ferns=batch(group,'yakushima-bank-ferns',fernFrond(),fronds);
  ferns.material.vertexColors=true;ferns.material.side=T.DoubleSide;paintCanopyLight(ferns.material);
  const crowns=mountForestCanopy(group,cedarSprays,[],seed+'|cloud-forest',true,performance,'yakushima');
  const boughs=batch(group,'yakushima-layered-boughs',evergreenCards(),forestLayers);
  boughs.material.side=T.DoubleSide;boughs.material.roughness=.82;boughs.material.alphaTest=.32;boughs.visible=false;
  const leaves=batch(group,'yakushima-evergreen-leaf-sprays',leafSpray(),leafy);
  leaves.material.side=T.DoubleSide;leaves.material.vertexColors=true;leaves.material.roughness=.72;
  leaves.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal *= faceDirection;');};
  boughs.material.onBeforeCompile=leaves.material.onBeforeCompile;
  const trash=batch(group,'yakushima-broadleaf-litter',fallenLeaf(),litter);trash.material.side=T.DoubleSide;
  paintCanopyLight(leaves.material);paintCanopyLight(boughs.material);paintCanopyLight(trash.material);
  groveSunlight(group);
  let disposed=false;
  const maps:T.Texture[]=[];
  const scene=group.parent as T.Scene;
  const load=(file:string,apply:(map:T.Texture)=>void)=>new T.TextureLoader().loadAsync('/data/landmarks/'+file).then(map=>{
    if(disposed){map.dispose();return;}
    maps.push(map);map.anisotropy=4;apply(map);
  }).catch(()=>{});
  Promise.all([load('yakushima-fibers.webp',map=>{
    map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
    branchMat.bumpMap=map;branchMat.bumpScale=.015;branchMat.needsUpdate=true;
  }),load('yakushima-spray.webp',map=>{
    map.colorSpace=T.SRGBColorSpace;boughs.material.map=map;boughs.material.needsUpdate=true;boughs.visible=true;
  }),load('yakushima-duff.webp',map=>{
    map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;soilMap.value=map;soilReady.value=1;
  })]).then(()=>{
    if(disposed)return;
    if(!boughs.visible){
      boughs.geometry.dispose();boughs.geometry=leafSpray();boughs.material.vertexColors=true;
      boughs.material.alphaTest=0;boughs.material.needsUpdate=true;boughs.visible=true;boughs.computeBoundingSphere();
    }
    scene.userData.landmark.relief=maps.length===3?'ready':'fallback';
    scene.userData.artRevision=(scene.userData.artRevision??0)+1;scene.userData.recipeShadowDirty=true;
  });
  return {leafCards:crowns.leafCards+leafy.length*80+forestLayers.length*5,dispose:()=>{disposed=true;crowns.dispose();maps.forEach(map=>map.dispose());}};
}
