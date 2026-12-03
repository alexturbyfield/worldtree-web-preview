import * as T from 'three';
import {batch,earthMaterial,smooth,type Point} from './geometry';
import {randomSource} from '../random';
import {monumentButtes} from './landform-scenes';
import type {LandmarkProfile} from './registry';
import roads from './monument-roads.json';

function range(start:number,end:number,step:number){
  return Array.from({length:Math.floor((end-start)/step)+1},(_,i)=>start+step*i);
}

// Keep these axes in sync with the Terrarium importer. The coarse outer
// region and detailed valley share vertices at their boundary.
const east=[...range(-12000,-2101,110),...range(-2100,2100,10),...range(2210,12000,110)];
const north=[...range(-23200,-4601,150),...range(-4600,400,10),...range(510,8210,110)];

function shadeBoundary(x:number){
  return -15.5+4.5*Math.cos(x*.15)+3.2*Math.sin(x*.33)-Math.min(Math.abs(x)*.15,7.5);
}

function sandstone(site:LandmarkProfile){
  const material=earthMaterial('sand'),base=material.onBeforeCompile;
  material.customProgramCacheKey=()=> 'monument-sandstone-terrarium';
  material.onBeforeCompile=function(shader,renderer){
    base.call(this,shader,renderer);
    shader.uniforms.monumentOverlook={value:new T.Vector2(site.camera.position[0],site.camera.position[2])};
    shader.fragmentShader='uniform vec2 monumentOverlook;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 bluff=landPoint;
      vec3 outward=abs(normalize(cross(dFdx(bluff),dFdy(bluff))));
      float wall=smoothstep(.08,.77,1.-outward.y);
      vec2 face=vec2(mix(bluff.x,bluff.z,outward.x/(outward.x+outward.z+.001)),bluff.y);
      float mineral=landNoise(face*vec2(.038,.088));
      float wash=landNoise(face*vec2(.14,.019)+mineral*.8);
      float jointCoord=face.x*.093+landNoise(face*vec2(.038,.016))*.47;
      float joint=1.-smoothstep(.055,.19,abs(fract(jointCoord)-.5));
      joint*=.33+.67*smoothstep(.19,.78,landNoise(vec2(floor(jointCoord),face.y*.047)));
      float bedCoord=(face.y+2.9*landNoise(bluff.xz*.012))*.106;
      float bed=(1.-smoothstep(.035,.19,abs(fract(bedCoord)-.17)))*(.12+.70*mineral);
      float erosion=landNoise(face*.38);
      float stoneGrain=1.-smoothstep(1.3,7.,length(fwidth(face)));
      float sandWash=landNoise(bluff.xz*.024);
      float desert=landNoise(bluff.xz*.19);
      float rill=landNoise(bluff.xz*.46);
      diffuseColor.rgb*=mix(.72+.34*sandWash+.19*desert+.17*rill,
        .68+wash*.44+mineral*.20+erosion*.14*stoneGrain-joint*.24-bed*.19,wall);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.14,.091),wall*joint*.27);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.18,.058),
        (1.-wall)*smoothstep(.42,.79,desert)*smoothstep(.28,.62,sandWash)*.57);
      float talus=smoothstep(.035,.24,1.-outward.y)*(1.-wall);
      diffuseColor.rgb*=1.-talus*.39*smoothstep(.30,.86,landNoise(bluff.xz*.085+rill*.44));
      vec2 verge=bluff.xz-monumentOverlook;
      float vergeEdge=-15.5+4.5*cos(verge.x*.15)+3.2*sin(verge.x*.33)-min(abs(verge.x)*.15,7.5);
      float vergeShadow=smoothstep(vergeEdge-2.5,vergeEdge+.75,verge.y)*(1.-smoothstep(48.,90.,abs(verge.x)));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.30,.34,.43),vergeShadow);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      float erosionDepth=wall*(wash*1.7+erosion*.42*stoneGrain-joint*.83-bed*.75);
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      vec3 tx=cross(dy,normal),ty=cross(normal,dx);
      float det=dot(dx,tx);
      normal=normalize(max(abs(det),.000001)*normal-sign(det)*(dFdx(erosionDepth)*tx+dFdy(erosionDepth)*ty));
    `);
  };
  return material;
}

type Caprock={x:number;z:number;base:number;top:number;w:number;d:number;turn:number;phase:number;form?:'west'|'east'|'merrick'};

const caprocks:Caprock[]=[
  {x:-578,z:-1565,base:-46,top:177,w:69,d:87,turn:.13,phase:1.7,form:'west'},
  {x:-498,z:-1569,base:-23,top:63,w:20,d:51,turn:.30,phase:1.31},
  {x:-461,z:-1559,base:-27,top:136,w:7.1,d:15,turn:-.24,phase:.3},
  {x:51,z:-3853,base:-16,top:109,w:9.3,d:17,turn:.29,phase:1.2},
  {x:135,z:-3852,base:-30,top:193,w:64,d:68,turn:.21,phase:2.6,form:'east'},
  {x:761,z:-2185,base:-57,top:183,w:127,d:111,turn:-.22,phase:2.1,form:'merrick'},
];

function restoreCliffEdges(group:T.Group,site:LandmarkProfile){
  // The DEM retains the talus and surveyed summit heights. Small, steep wall
  // features below the cell spacing use photo-guided geometry on those bases.
  const positions:number[]=[],colors:number[]=[],indices:number[]=[];
  const brown=new T.Color(site.palette[0]),sun=new T.Color(site.palette[1]),shade=new T.Color(site.palette[2]),color=new T.Color();
  const sides=48,rings=23,tau=Math.PI*2;
  for(const cap of caprocks){
    const start=positions.length/3,cs=Math.cos(cap.turn),sn=Math.sin(cap.turn);
    for(let j=0;j<=rings;j++)for(let i=0;i<=sides;i++){
      const a=tau*i/sides,t=j/rings,u=Math.cos(a),v=Math.sin(a);
      const square=1/Math.pow(u**6+v**6,1/6),flutes=.99+.047*Math.sin(a*13+cap.phase)+.037*Math.sin(a*22-t*.65)+.046*Math.cos(a*4+cap.phase);
      const shelf=1+.076*(1-smooth(t,0,.16))-.057*smooth(t,.13,.93)-.115*smooth(t,.89,1)+.042*smooth(t,.70,.78);
      const groove=Math.exp(-((u+.40)**2)/.008)*smooth(v,.32,.95);
      const faceCut=cap.form==='west'?1-.24*groove*smooth(t,.2,.82):1;
      const shoulder=cap.form==='merrick'?1-.20*smooth(t,.78,.98):1;
      const x=u*cap.w*square*flutes*shelf*shoulder,z=v*cap.d*square*flutes*shelf*faceCut*shoulder;
      const lip=cap.form==='west'?-6.8*smooth(u,-.23,.85):cap.form==='merrick'?-13*Math.pow(Math.abs(u),2.4):cap.form==='east'?-10*(1-smooth(u,-.71,.65)):0;
      const y=cap.base+(cap.top-cap.base)*t+(lip+2.9*Math.sin(a+cap.phase)+1.8*Math.sin(a*3))*t*t*t;
      positions.push(cap.x+cs*x-sn*z+cap.w*.09*t*t,y,cap.z+sn*x+cs*z);
      color.copy(brown).lerp(sun,.26+.21*Math.sin(a*10+t*.37)+.18*smooth(t,.83,.99))
        .lerp(shade,.28*(1-smooth(t,.03,.37))).multiplyScalar(cap.form==='west'?1-.57*groove*smooth(t,.19,.72):1).toArray(colors,colors.length);
      if(i&&j){const b=start+j*(sides+1)+i,k=b-sides-1;indices.push(k-1,b-1,k,b-1,b,k);}
    }
    const center=positions.length/3,top=start+rings*(sides+1);
    positions.push(cap.x+cap.w*.09,cap.top+1,cap.z);
    color.toArray(colors,colors.length);
    for(let i=0;i<sides;i++)indices.push(top+i,center,top+i+1);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
  const rock=new T.Mesh(geo,sandstone(site));rock.name='monument-cliff-edges';rock.castShadow=rock.receiveShadow=true;group.add(rock);
}

function interval(axis:number[],value:number){
  let a=0,b=axis.length-1;
  while(b-a>1){const mid=(a+b)>>1;if(axis[mid]>value)b=mid;else a=mid;}
  return a;
}

function altitude(ground:T.BufferAttribute|T.InterleavedBufferAttribute,x:number,z:number){
    const i=interval(east,x),j=interval(north,z),v=j*east.length+i;
    const fx=(x-east[i])/(east[i+1]-east[i]),fz=(z-north[j])/(north[j+1]-north[j]);
    const b=ground.getY(v+1),c=ground.getY(v+east.length);
    if(fx+fz<=1)return ground.getY(v)*(1-fx-fz)+b*fx+c*fz;
    return ground.getY(v+east.length+1)*(fx+fz-1)+b*(1-fz)+c*(1-fx);
  }

function mountValleyDrive(group:T.Group,ground:T.BufferAttribute|T.InterleavedBufferAttribute){
  const positions:number[]=[],colors:number[]=[],indices:number[]=[];
  const color=new T.Color('#ac7449'),worn=new T.Color('#97603a'),ink=new T.Color();
  for(const route of roads){
    const points=route.map(([x,z])=>new T.Vector3(x,0,z));
    const drive=new T.CatmullRomCurve3(points),length=drive.getLength(),segments=Math.ceil(length/4);
    const start=positions.length/3;
    for(let j=0;j<=segments;j++){
      const t=j/segments,p=drive.getPointAt(t),axis=drive.getTangentAt(t);
      for(let k=0;k<5;k++){
        const edge=(k-2)*1.58,x=p.x-axis.z*edge,z=p.z+axis.x*edge;
        positions.push(x,altitude(ground,x,z)+.23,z);
        ink.copy(color).lerp(worn,k%2?.13:.48+.15*Math.sin(j*.42)).toArray(colors,colors.length);
        if(j&&k){const a=start+j*5+k,b=a-5;indices.push(b-1,a-1,b,b,a-1,a);}
      }
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,earthMaterial('stone'));mesh.material.side=T.DoubleSide;mesh.name='monument-valley-scenic-drive';mesh.receiveShadow=true;group.add(mesh);
}

function scrubSprigs(grass:boolean){
  const points:number[]=[],colors:number[]=[],indices:number[]=[];
  const base=new T.Color(grass?'#8b6941':'#766449'),leaf=new T.Color(grass?'#ddd08c':'#bdc482');
  const blades=grass?15:12;
  for(let i=0;i<blades;i++){
    const a=i*2.39996,x=Math.cos(a),z=Math.sin(a);
    const length=.32+.54*Math.sin(i*1.9+.8)**2,height=.34+.67*Math.cos(i*.83)**2;
    const spread=grass?.69:1.0,wide=grass?.025:.11,start=points.length/3;
    points.push(x*.09,0,z*.09,x*length*.62-z*wide,height*.66,z*length*.62+x*wide,
      x*length*.62+z*wide,height*.66,z*length*.62-x*wide,x*length*spread,height,z*length*spread);
    for(const color of [base,leaf,leaf,leaf])color.toArray(colors,colors.length);
    indices.push(start,start+1,start+2,start+1,start+3,start+2);
    if(!grass){
      const end=points.length/3,tx=x*length*.81,tz=z*length*.81,y=height*.83,s=.13+.10*Math.sin(i*1.55)**2;
      points.push(tx-x*s*.8,y-.42*s,tz-z*s*.8,tx-z*s,y,tz+x*s,
        tx+x*s*.76,y+.24*s,tz+z*s*.76,tx+z*s,y,tz-x*s,tx,y+s*.62,tz);
      for(const tint of [base,leaf,leaf,leaf,leaf])tint.toArray(colors,colors.length);
      indices.push(end,end+1,end+4,end+1,end+2,end+4,end+2,end+3,end+4,end+3,end,end+4);
    }
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}

function mountScrub(group:T.Group,site:LandmarkProfile,seed:string,ground:T.BufferAttribute|T.InterleavedBufferAttribute){
  const random=randomSource(seed+'|monument-dry-scrub');
  type Instances=Parameters<typeof batch>[3];
  const brush:Instances[]= [[],[]];
  const [eyeX,,eyeZ]=site.camera.position;
  const tones=['#7b7940','#94904b','#b09c51','#a48946','#757841'].map(color=>new T.Color(color));
  const shadowTone=new T.Color('#5d6251');
  for(let i=0;i<12200;i++){
    const near=i<8000,side=(random()-.5)*(near?155:1120),ahead=near?154*random()-12:790*random()+120;
    const x=eyeX+side,z=eyeZ-ahead;
    const patch=.50+.27*Math.sin(x*.109+z*.19)+.19*Math.cos(z*.117-x*.071)+.14*Math.sin(x*.31+z*.252);
    if(Math.hypot(side,ahead)<2.4||random()>.26+patch*.74)continue;
    const y=altitude(ground,x,z);
    if(Math.abs(altitude(ground,x+1,z)-y)+Math.abs(altitude(ground,x,z-1)-y)>.85)continue;
    const kind=random()>.57?1:0;
    const s=(kind?.13:.28)+Math.pow(random(),2)*(kind?.47:1.24);
    const shade=smooth(-ahead,shadeBoundary(side)-2.5,shadeBoundary(side)+.75)*(1-smooth(Math.abs(side),48,90));
    const color=tones[Math.floor(random()*tones.length)].clone().lerp(shadowTone,shade*.43).multiplyScalar(1-shade*.52);
    const size:Point=[s*(.94+random()*.64),s*(kind?.84:.55),s*(.8+random()*.36)];
    brush[kind].push({at:[x,y-.025,z],size,color,turn:random()*Math.PI*2});
  }
  for(let i=0;i<brush.length;i++){
    const mesh=batch(group,i?'monument-dry-bunchgrass':'monument-saltbush-and-blackbrush',scrubSprigs(i===1),brush[i]);
    mesh.material.vertexColors=true;mesh.material.side=T.DoubleSide;mesh.castShadow=true;
  }
}

function buildTerrain(data:DataView,site:LandmarkProfile){
  const width=east.length,height=north.length,count=width*height;
  const positions=new Float32Array(count*3),colors=new Float32Array(count*3);
  const indices=new Uint32Array((width-1)*(height-1)*6);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const v=j*width+i,x=east[i],z=north[j],sample=data.getInt16(v*2,true);
    const mitten=(1-smooth(Math.abs(x+527),141,183))*(1-smooth(Math.abs(z+1566),130,169));
    const talus=1.5-49*smooth(Math.abs(x+570),62,246)-18*smooth(Math.abs(z+1566),85,190);
    const eastMitten=(1-smooth(Math.abs(x-132),71,117))*(1-smooth(Math.abs(z+3850),62,105));
    const merrick=(1-smooth(Math.abs(x-765),143,181))*(1-smooth(Math.abs(z+2180),107,142));
    const y=sample-Math.max(0,sample-talus)*mitten-Math.max(0,sample-14)*eastMitten-Math.max(0,sample-9)*merrick;
    const detail=1-smooth(Math.hypot(x,z),130,428);
    positions[v*3]=x;positions[v*3+2]=z;
    positions[v*3+1]=y+detail*(.39*Math.sin(x*.13+z*.18)+.44*Math.sin(x*.25-z*.16));
    if(i&&j){
      const a=v-width-1,b=v-width,c=v-1,k=((j-1)*(width-1)+i-1)*6;
      indices.set([a,c,b,b,c,v],k);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  geometry.setIndex(new T.BufferAttribute(indices,1));geometry.computeVertexNormals();
  const normals=geometry.getAttribute('normal');
  const dust=new T.Color('#b86531'),clay=new T.Color('#a74f27'),rock=new T.Color(site.palette[0]);
  const cap=new T.Color(site.palette[1]),scree=new T.Color(site.palette[2]),sage=new T.Color('#a19548'),color=new T.Color();
  for(let v=0;v<count;v++){
    const x=positions[v*3],y=positions[v*3+1],z=positions[v*3+2];
    const slope=1-normals.getY(v),cliff=smooth(slope,.15,.68);
    const stain=.45+.24*Math.sin(x*.081-z*.089)+.21*Math.sin(x*.023+z*.034);
    color.copy(dust).lerp(clay,stain).lerp(sage,.36*smooth(Math.sin(x*.03+z*.027),.31,.94));
    color.lerp(scree,smooth(slope,.025,.24)*.66)
      .lerp(rock,cliff).lerp(cap,cliff*(.17+.22*smooth(y,35,178)));
    color.toArray(colors,v*3);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  const terrain=new T.Mesh(geometry,sandstone(site));
  terrain.name='monument-valley-elevation';
  terrain.castShadow=terrain.receiveShadow=true;
  return terrain;
}

export function mountMonumentValley(group:T.Group,site:LandmarkProfile,seed:string,changed:(state:'ready'|'fallback')=>void){
  const controller=new AbortController();
  fetch('/data/landmarks/monument-height.bin',{signal:controller.signal}).then(response=>{
    if(!response.ok)throw new Error('Monument Valley elevation asset unavailable');
    return response.arrayBuffer();
  }).then(buffer=>{
    if(controller.signal.aborted)return;
    if(buffer.byteLength!==east.length*north.length*2)throw new Error('Monument Valley elevation grid size mismatch');
    const ground=buildTerrain(new DataView(buffer),site);
    group.add(ground);
    restoreCliffEdges(group,site);
    mountValleyDrive(group,ground.geometry.getAttribute('position'));
    mountScrub(group,site,seed,ground.geometry.getAttribute('position'));
    changed('ready');
  }).catch(()=>{
    if(controller.signal.aborted)return;
    const fallback=new T.Group();
    fallback.scale.set(2.6,1.25,3.2);fallback.position.set(0,-18,-450);
    monumentButtes(fallback,site,seed);
    group.add(fallback);changed('fallback');
  });
  return ()=>controller.abort();
}
