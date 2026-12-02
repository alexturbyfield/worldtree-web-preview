import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {batch,terrain,earthMaterial,smooth,mix,clamp,type Point,type Random} from './geometry';
import type {LandmarkProfile} from './registry';
import {randomSource} from '../random';

type Instances=Parameters<typeof batch>[3];
type Pillar={x:number;z:number;y:number;width:number;depth:number;height:number;turn:number;lean:number};
const tau=2*Math.PI;

function erodedPillars(group:T.Group,pillars:Pillar[],site:LandmarkProfile,random:Random){
  const vertices:number[]=[],colors:number[]=[],index:number[]=[],crowns:Instances[]=[];
  const stone=new T.Color(site.palette[0]),sun=new T.Color(site.palette[1]),ash=new T.Color(site.palette[2]),green=new T.Color('#405436'),pigment=new T.Color();
  const sides=27,rings=17;
  for(const p of pillars){
    const start=vertices.length/3,foliage:Instances=[];
    const phase=random()*tau;
    const radius=(a:number,t:number)=>{
      const corners=.89+.10*Math.cos(a*3+phase)+.06*Math.cos(a*7-phase)+.045*Math.cos(a*11);
      const scars=.035*Math.sin(t*41+a*3)+.04*Math.cos(t*14+a*6);
      return (corners+scars)*(1.22-.36*t+.12*Math.sin(t*5+phase)*Math.sin(a+phase))*(1-.92*smooth(t,.90,1));
    };
    const at=(a:number,t:number,r:number):Point=>{
      const xc=p.x+p.lean*(t*t-.01),zc=p.z+Math.sin(phase)*p.width*.31*t;
      const x=Math.cos(a)*r*p.width,z=Math.sin(a)*r*p.depth;
      return [xc+Math.cos(p.turn)*x-Math.sin(p.turn)*z,p.y+p.height*t,zc+Math.sin(p.turn)*x+Math.cos(p.turn)*z];
    };
    for(let j=0;j<=rings;j++)for(let i=0;i<=sides;i++){
      const a=i*tau/sides,t=j/rings,pigmentNoise=.29+.24*Math.cos(t*61+a*.47)+.14*Math.sin(a*8+t*9);
      const r=radius(a,t),pos=at(a,t,r);
      vertices.push(...pos);
      const drip=smooth(Math.sin(a*8+phase)+.30*Math.cos(t*17+phase),.49,.89)*smooth(t,.22,.5);
      pigment.copy(stone).lerp(sun,pigmentNoise).lerp(ash,.35*(1-smooth(t,.1,.48))).lerp(green,drip*.65);
      if(j>rings*.87)pigment.lerp(green,.5);
      pigment.toArray(colors,colors.length);
      if(i>0&&j>0){
        const b=start+j*(sides+1)+i,a=b-sides-1;
        index.push(a-1,b-1,a,b-1,b,a);
      }
    }
    for(let i=0;i<105;i++){
      const a=random()*tau,t=i<88?.86+.137*random():.48+random()*.40;
      const r=radius(a,t),base=at(a,t,r*.96);
      const size=clamp(p.width*(.026+random()*.061)*(i>=88?.57:1),.40,3.2);
      foliage.push({at:[base[0],base[1]+size*.17,base[2]],size:[size,size*(.55+random()*.82),size*(.73+random()*.52)],
        color:['#35452d','#506844','#6f7945','#526647'][Math.floor(random()*4)],turn:a});
    }
    crowns.push(foliage);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(index);g.computeVertexNormals();
  const material=earthMaterial('rockface');material.side=T.DoubleSide;
  const mesh=new T.Mesh(g,material);mesh.name='sandstone-eroded-pillars';mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  batch(group,'pillar-ledge-vegetation',new T.IcosahedronGeometry(1,0),crowns.flat()).castShadow=true;
}

function heightMist(group:T.Group,site:LandmarkProfile){
  for(const object of group.children){
    if(!(object instanceof T.Mesh)||!(object.material instanceof T.MeshStandardMaterial))continue;
    const mat=object.material,previous=mat.onBeforeCompile,key=mat.customProgramCacheKey;
    mat.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer);
      shader.uniforms.valleyMist={value:new T.Color(site.air)};
      shader.vertexShader='varying vec3 mistPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec4 mistLocal=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      mistLocal=instanceMatrix*mistLocal;
      #endif
      mistPos=(modelMatrix*mistLocal).xyz;`);
      shader.fragmentShader='varying vec3 mistPos; uniform vec3 valleyMist;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
        #include <fog_fragment>
        float ed=length(mistPos-cameraPosition);
        float billow=sin(mistPos.x*.015+sin(mistPos.z*.023)*1.9)*sin(mistPos.z*.027);
        float layer=1.-smoothstep(23.,88.,mistPos.y+billow*15.);
        float loft=exp(-abs(mistPos.y-72.+billow*9.)*.059)*.21;
        float veil=(1.-exp(-max(ed-45.,0.)*.017))*(layer*.83+loft);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(valleyMist,1.)).rgb,veil);
      `);
    };
    mat.customProgramCacheKey=()=>key.call(mat)+'|valley-height-mist';
  }
}

export function zhangjiajie(group:T.Group,site:LandmarkProfile,seed:string){
  const random=randomSource(seed+'|pillars');
  const specimens:Pillar[]=[
    {x:-25,z:-32,y:-3,width:15,depth:14,height:110,turn:.4,lean:-4},
    {x:-11,z:-70,y:-2,width:9,depth:10,height:100,turn:.22,lean:-5},
    {x:37,z:-82,y:-4,width:23,depth:17,height:117,turn:.8,lean:-6},
    {x:69,z:-99,y:0,width:12,depth:13,height:129,turn:.8,lean:4},
    {x:10,z:-149,y:-3,width:13,depth:15,height:98,turn:2.1,lean:-3},
    {x:-58,z:-128,y:0,width:21,depth:15,height:123,turn:.2,lean:-4},
    {x:-40,z:-185,y:0,width:15,depth:15,height:125,turn:.5,lean:3},
    {x:31,z:-202,y:-6,width:14,depth:21,height:129,turn:1.3,lean:8},
  ];
  for(let row=0;row<5;row++)for(let col=0;col<9;col++){
    const z=-183-row*91-random()*97,x=(col-4)*(36+row*8)+(random()-.5)*35;
    const width=9+random()*22;
    specimens.push({x,z,y:-8+random()*15,width,depth:width*(.57+random()*.52),
      height:55+random()*109+row*5,turn:random()*tau,lean:(random()-.5)*17});
  }
  const height=(x:number,z:number)=>3+9*Math.sin(x*.018+Math.sin(z*.017)*2)+4*Math.sin(x*.08-z*.034)+8*Math.cos(z*.018);
  group.add(terrain(1300,100,height,(out,x,z)=>out.set('#415540').lerp(new T.Color('#51684a'),.46+.36*Math.sin(x*.021-z*.005)),earthMaterial('forest')));
  erodedPillars(group,specimens,site,random);
  const ledge=(x:number,z:number)=>8+(87+2.1*Math.sin(x*.11+z*.07))*smooth(z+(Math.abs(x)>13?3.5:0),17,43)
    -11*smooth(Math.abs(x),18,47);
  const foreground=terrain(95,114,(x,z)=>ledge(x,z+35),(out,x,z,y)=>
    out.set('#465441').lerp(new T.Color('#72725a'),smooth(y,79,98)*.56+.2*Math.cos(x*.15-z*.22)),earthMaterial('rockface'));
  foreground.position.z=35;group.add(foreground);
  const plants:Instances=[];
  for(let i=0;i<210;i++){
    const x=(random()-.5)*73,z=-2+random()*46,y=ledge(x,z),s=.25+Math.pow(random(),2)*1.75;
    if(y<78||Math.abs(x)<9)continue;
    plants.push({at:[x,y+s*.17,z],size:[s,s*(.46+random()*.53),s*.94],color:i%2?'#536f42':'#344d36',turn:random()*tau});
  }
  batch(group,'overlook-laurel-scrub',new T.IcosahedronGeometry(1,1),plants);
  heightMist(group,site);
}

function reflectFjord(group:T.Group,site:LandmarkProfile){
  const water=new Reflector(new T.PlaneGeometry(26000,26000),{textureWidth:720,textureHeight:405,multisample:0,clipBias:.00002});
  const material=water.material as T.ShaderMaterial;
  material.uniforms.tint={value:new T.Color('#486c70')};
  material.vertexShader='varying vec3 fjordPoint;\n'+material.vertexShader.replace('vUv = textureMatrix',
    'fjordPoint=(modelMatrix*vec4(position,1.)).xyz; vUv = textureMatrix');
  material.fragmentShader=`
    uniform sampler2D tDiffuse;
    uniform vec3 tint;
    varying vec4 vUv;
    varying vec3 fjordPoint;
    void main(){
      vec2 a=fjordPoint.xz;
      float distanceToView=length(fjordPoint-cameraPosition);
      float local=1.-smoothstep(15.,620.,distanceToView);
      float ripple=.62*sin(a.x*.191+a.y*.42+.7*sin(a.x*.43))+.38*sin(a.x*.074-a.y*.53);
      vec4 uv=vUv;uv.x+=sin(a.x*.29-a.y*.607)*vUv.w*.00055*local;
      uv.y+=ripple*vUv.w*(.00025+local*.0011);
      vec3 mirror=texture2DProj(tDiffuse,uv).rgb;
      vec3 eye=normalize(cameraPosition-fjordPoint);
      float reflection=mix(.91,.33,pow(max(eye.y,0.),.43));
      vec3 col=mix(tint,mirror*.76,reflection)+.017*max(ripple,0.)*local;
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  water.rotation.x=-Math.PI/2;water.position.y=.08;water.name='fjord-reflective-water';
  group.add(water);return ()=>water.dispose();
}

export function milford(group:T.Group,site:LandmarkProfile,seed:string,changed:()=>void){
  const random=randomSource(seed+'|fjord');
  const dispose=reflectFjord(group,site),controller=new AbortController();
  const width=241,span=18000;
  function build(array:Int16Array){
    const height=(x:number,z:number)=>{
      const s=clamp((x/span+.5)*(width-1),0,width-1.0001),t=clamp((z/span+.5)*(width-1),0,width-1.0001);
      const u=Math.floor(s),v=Math.floor(t);
      const at=(x:number,z:number)=>array[z*width+x];
      const h=mix(mix(at(u,v),at(u+1,v),s-u),mix(at(u,v+1),at(u+1,v+1),s-u),t-v);
      return h<=1.2?-2+Math.max(0,h)*.8:h;
    };
    const forest=new T.Color(site.palette[0]),rainforest=new T.Color(site.palette[1]),
      scree=new T.Color(site.palette[2]),snow=new T.Color('#b8c4c4'),tidal=new T.Color('#a8a48b');
    const rock=terrain(span,width-1,height,(out,x,z,y)=>{
      const slope=Math.hypot(height(x+45,z)-height(x-45,z),height(x,z+45)-height(x,z-45))/90;
      const variation=.54+.27*Math.sin(x*.012+z*.008)+.18*Math.sin(x*.049-z*.043);
      const slab=Math.max(smooth(slope,.53,1.45),smooth(y,530,1160));
      out.copy(forest).lerp(rainforest,variation*.67).lerp(scree,slab*.89);
      out.lerp(tidal,(1-smooth(y,0,22))*.86).lerp(snow,smooth(y,1320,1930)*(1-.68*smooth(slope,.68,1.5)));
    },earthMaterial('forest'));
    rock.name='milford-elevation-terrain';group.add(rock);
    const shoreShape=(x:number,z:number)=>{
      const dx=x-site.camera.position[0],dz=z-site.camera.position[2];
      const edge=18+dx*.34+6*Math.sin(dx*.108);
      const bed=dz+edge;
      return bed*.064+.31*Math.sin(dx*.11+dz*.22)*smooth(bed,0,14);
    };
    const nearer=terrain(110,92,(x,z)=>Math.min(3.6,shoreShape(x+site.camera.position[0],z+site.camera.position[2])),
      (out,x,z,y)=>out.copy(tidal).lerp(forest,.16+.14*Math.sin(x*.82+z*.16)).multiplyScalar(.72+.26*smooth(y,0,.83)),
      earthMaterial('stone'));
    nearer.position.set(site.camera.position[0],0,site.camera.position[2]);group.add(nearer);
    const shores:Instances=[],plants:Instances=[];
    const tide=(x:number,z:number)=>Math.max(height(x,z),shoreShape(x,z),.08);
    for(let i=0;i<510;i++){
      const x=site.camera.position[0]+(random()-.5)*119,z=site.camera.position[2]+14-random()*98,h=height(x,z);
      if(tide(x,z)<.14||h>7||Math.abs(x-site.camera.position[0])<2.6&&z>site.camera.position[2]-4)continue;
      const s=.08+Math.pow(random(),3)*.51;
      shores.push({at:[x,tide(x,z)+s*.24,z],size:[s,s*.57,s*.97],color:i%2?'#827e6b':'#afac93',turn:random()*tau});
      if(i%13===0&&h>.7)plants.push({at:[x,tide(x,z)+.28,z],size:[.63,.84,.65],color:'#6f7952'});
    }
    batch(group,'milford-foreshore-stones',new T.IcosahedronGeometry(1,0),shores);
    batch(group,'milford-foreshore-ground-cover',new T.IcosahedronGeometry(1,1),plants);
    // Bowen Falls is on the north shore east of the main sightline. The
    // source is fixed in geography, not aimed arbitrarily into the hero view.
    const east=(167.9262033-167.925167)*111200*Math.cos(site.lat*Math.PI/180),north=(-44.665108+44.667981)*111200;
    const heading=site.heading*Math.PI/180,x=Math.cos(heading)*east-Math.sin(heading)*north,z=-Math.sin(heading)*east-Math.cos(heading)*north;
    const start=new T.Vector3(x,Math.max(162,height(x,z)+3),z),end=new T.Vector3(x-31,.38,z+31);
    const bend=start.clone().lerp(end,.57).add(new T.Vector3(8,-6,13));
    const stream=new T.CatmullRomCurve3([start,bend,end]);
    const ribbon=new T.Mesh(new T.TubeGeometry(stream,18,4.1,5,false),
      new T.MeshStandardMaterial({color:'#d6e7de',roughness:.64,emissive:'#536970',emissiveIntensity:.3}));
    ribbon.name='bowen-falls-water';group.add(ribbon);
    group.userData.elevation='Mapzen Terrarium · sampled 75 m grid';
  }
  fetch('/data/landmarks/milford-height.bin',{signal:controller.signal}).then(response=>{
    if(!response.ok)throw new Error('Milford elevation asset unavailable');
    return response.arrayBuffer();
  }).then(buffer=>{
    if(controller.signal.aborted)return;
    if(buffer.byteLength!==width*width*2)throw new Error('Milford elevation grid size mismatch');
    const data=new DataView(buffer),samples=new Int16Array(width*width);
    for(let i=0;i<samples.length;i++)samples[i]=data.getInt16(i*2,true);
    build(samples);group.userData.reliefState='ready';changed();
  }).catch(()=>{if(!controller.signal.aborted){group.userData.reliefState='unavailable';changed();}});
  return ()=>{controller.abort();dispose();};
}
