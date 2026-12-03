import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {batch,terrain,earthMaterial,smooth,mix,clamp,type Point,type Random} from './geometry';
import type {LandmarkProfile} from './registry';
import {randomSource} from '../random';

type Instances=Parameters<typeof batch>[3];
type Pillar={x:number;z:number;y:number;width:number;depth:number;height:number;turn:number;lean:number};
const tau=2*Math.PI;

function sandstoneFaces(){
  const material=earthMaterial('rockface'),earth=material.onBeforeCompile;
  material.customProgramCacheKey=()=> 'landmark-bedded-sandstone';
  material.onBeforeCompile=function(shader,renderer){
    earth.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 rock=landPoint;
      vec3 axis=abs(normalize(cross(dFdx(rock),dFdy(rock))));
      vec2 face=mix(rock.xy,rock.zy,axis.x/(axis.x+axis.z+.001));
      float warp=landNoise(rock.xz*.14)*2.3+landNoise(face*.29)*.65;
      float bedCoord=(rock.y+warp)*.47+landNoise(face*.039)*3.1;
      float bedId=floor(bedCoord);
      float bed=1.-smoothstep(.018,.18+fwidth(bedCoord)*.4,abs(fract(bedCoord)-.12));
      bed*=smoothstep(.19,.79,landNoise(vec2(face.x*.34,bedId+2.)));
      float seamCoord=face.x*.61+landNoise(face*vec2(.18,.12))*.42;
      float seam=(1.-smoothstep(.01,.135,abs(fract(seamCoord)-.50)));
      seam*=.24+.59*smoothstep(.26,.75,landNoise(vec2(floor(seamCoord),face.y*.17)));
      float chips=landNoise(face*.87),grit=landNoise(face*2.9);
      float fine=1.-smoothstep(.19,.72,length(fwidth(face)));
      float mineral=landNoise(face*.105)*.65+landNoise(face*.3)*.35;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.35,.29,.23),.56*smoothstep(.32,.79,mineral));
      diffuseColor.rgb*=.78+.49*chips+(grit-.5)*.27*fine-.27*bed-.17*seam;
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 rockDx=dFdx(-vViewPosition),rockDy=dFdy(-vViewPosition);
      vec3 rockRight=cross(rockDy,normal),rockUp=cross(normal,rockDx);
      float rockDet=dot(rockDx,rockRight);
      float relief=chips*.36+grit*.055*fine-bed*.31-seam*.14;
      normal=normalize(max(.000001,abs(rockDet))*normal-sign(rockDet)*(dFdx(relief)*rockRight+dFdy(relief)*rockUp));
    `);
  };
  material.side=T.DoubleSide;
  return material;
}

function erodedPillars(group:T.Group,pillars:Pillar[],site:LandmarkProfile,random:Random){
  const vertices:number[]=[],colors:number[]=[],index:number[]=[],crowns:Instances[]=[];
  const stone=new T.Color(site.palette[0]),sun=new T.Color(site.palette[1]),ash=new T.Color(site.palette[2]),green=new T.Color('#405436'),pigment=new T.Color();
  for(const p of pillars){
    const sides=p.z>-210?34:24,rings=p.z>-210?37:23;
    const start=vertices.length/3,foliage:Instances=[];
    const phase=random()*tau;
    const radius=(a:number,t:number)=>{
      const corners=.89+.10*Math.cos(a*3+phase)+.06*Math.cos(a*7-phase)+.045*Math.cos(a*11);
      const beds=.028*Math.tanh(3*Math.sin(t*76+Math.sin(a*3)*.42))+.021*Math.sin(t*41+a*3);
      const fractures=.058*Math.tanh(2.8*Math.sin(a*9+phase+t*.42))+.033*Math.cos(t*14+a*6);
      return (corners+beds+fractures)*(1.22-.36*t+.12*Math.sin(t*5+phase)*Math.sin(a+phase))*(1-.92*smooth(t,.90,1));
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
  const material=sandstoneFaces();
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

function milfordSurface(foreshore:boolean){
  const material=earthMaterial(foreshore?'stone':'forest'),base=material.onBeforeCompile;
  material.customProgramCacheKey=()=>foreshore?'milford-tidal-gravel':'milford-schist-and-forest';
  material.onBeforeCompile=function(shader,renderer){
    base.call(this,shader,renderer);
    if(!foreshore){
      shader.vertexShader='attribute float snowCatchment; varying float alpineCatchment;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        alpineCatchment=snowCatchment;
      `);
      shader.fragmentShader='varying float alpineCatchment;\n'+shader.fragmentShader;
    }
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 surface=landPoint;
      ${foreshore?`
      vec2 gravel=surface.xz*8.3;
      float footprint=length(fwidth(gravel));
      float grainDetail=1.-smoothstep(.36,1.43,footprint);
      float wet=1.-smoothstep(.12,.85,surface.y+landNoise(surface.xz*.53)*.18);
      float seamPatch=landNoise(surface.xz*.52)*.66+landNoise(surface.xz*1.76)*.34;
      float tideTrace=landNoise(surface.xz*vec2(.18,.61));
      diffuseColor.rgb*=.68+.32*seamPatch+.13*tideTrace;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.161,.090),smoothstep(.54,.78,seamPatch)*.53);
      float pebbleLift=0.;
      if(grainDetail>.01){
        vec2 id=floor(gravel),f=fract(gravel);
        float edge=3.,tone=0.,body=0.;
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          vec2 tile=vec2(float(i),float(j)),key=id+tile;
          float seed=landHash(key+2.6);
          vec2 shift=vec2(seed,landHash(key+31.1))*.78+.11;
          vec2 q=tile+shift-f;
          q.y+=q.x*(seed-.5)*.67;
          float radius=mix(.18,.44,landHash(key+7.));
          float distance=length(q*vec2(1.,.68+seed*.46))/radius;
          if(distance<edge){edge=distance;tone=seed;body=landHash(key+5.4);}
        }
        float inset=1.-smoothstep(.78,1.14+footprint*.24,edge);
        float surround=(1.-smoothstep(1.,1.43,edge))*(1.-inset);
        vec3 stone=mix(vec3(.095,.111,.115),vec3(.47,.462,.406),tone*tone);
        stone=mix(stone,vec3(.31,.250,.161),smoothstep(.77,1.,body)*.53);
        diffuseColor.rgb=mix(diffuseColor.rgb,stone,inset*grainDetail*.85);
        diffuseColor.rgb*=1.-surround*grainDetail*.36;
        pebbleLift=sqrt(max(0.,1.-edge*edge))*.024*grainDetail;
      }
      diffuseColor.rgb*=mix(vec3(1.),vec3(.53,.64,.69),wet*.64);
      float materialRelief=pebbleLift;
      `:`
      vec3 wall=abs(normalize(cross(dFdx(surface),dFdy(surface))));
      vec2 face=mix(surface.xy,surface.zy,wall.x/(wall.x+wall.z+.001));
      float ledge=smoothstep(.13,.46,1.-wall.y);
      float bare=clamp(ledge*(.44+.40*smoothstep(360.,1070.,surface.y))+smoothstep(690.,1400.,surface.y)*.70,0.,1.);
      float growth=landNoise(surface.xz*.014)*.50+landNoise(surface.xz*.069)*.32+landNoise(surface.xz*.19)*.18;
      float distantForest=smoothstep(2250.,5480.,length(surface.xz));
      vec2 crownGrid=mix(surface.xz,face,smoothstep(.06,.36,1.-wall.y))*mix(.079,.056,distantForest);
      float crownPixel=length(fwidth(crownGrid));
      float crownLOD=1.-smoothstep(.50,1.63,crownPixel);
      float canopyCover=smoothstep(16.,46.,surface.y)*(1.-smoothstep(860.,1100.,surface.y))*(1.-smoothstep(.31,.64,1.-wall.y));
      float canopyRelief=0.,canopyShade=.83;
      if(crownLOD>.01 && canopyCover>.01){
        vec2 id=floor(crownGrid),uv=fract(crownGrid),crownPoint=vec2(0.);
        float nearest=3.,treeTone=0.;
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          vec2 cell=vec2(float(i),float(j)),key=id+cell;
          vec2 offset=vec2(landHash(key+9.7),landHash(key+31.2))*.68+.16;
          vec2 q=uv-cell-offset;
          float radius=.37+.30*landHash(key+5.3);
          float d=length(q*vec2(1.,.88))/radius;
          if(d<nearest){nearest=d;treeTone=landHash(key+17.);crownPoint=q/radius;}
        }
        float outline=1.-smoothstep(.72,1.08+crownPixel*.18,nearest);
        float crownLight=clamp(.77+dot(crownPoint,vec2(-.21,.24)),.47,1.15);
        float crownLobes=landNoise(crownGrid*2.3+treeTone*2.);
        canopyShade=mix(.53, (.94+treeTone*.27+(.15*crownLobes))*crownLight,outline);
        canopyRelief=sqrt(max(0.,1.-nearest*nearest))*.91*crownLOD*canopyCover;
      }
      float rockWarp=landNoise(face*.008)*37.+landNoise(face*.033)*8.;
      vec2 sheared=vec2(face.x+face.y*.38+rockWarp,face.y-face.x*.19);
      float mineral=landNoise(sheared*vec2(.038,.091));
      float jointCoord=sheared.x*.034;
      float fracture=(1.-smoothstep(.025,.17+fwidth(jointCoord)*.46,abs(fract(jointCoord)-.49)))
        *smoothstep(.24,.74,landNoise(vec2(floor(jointCoord),sheared.y*.018)));
      float seams=landNoise(sheared*vec2(.099,.016));
      float erosion=landNoise(sheared*.105);
      float forestShade=.58+.50*growth;
      float rockShade=.67+.31*mineral+.27*erosion-.27*fracture+.22*seams;
      diffuseColor.rgb*=mix(forestShade,rockShade,bare);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.151,.165),bare*fracture*.32);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.042,.079,.057)*(.57+growth*.92),canopyCover*distantForest*.71);
      diffuseColor.rgb*=mix(1.,canopyShade,canopyCover*crownLOD*.80);
      float gully=landNoise(sheared*vec2(.018,.004));
      float eastRidge=smoothstep(2750.,6250.,surface.x);
      float alpineLine=1330.+landNoise(surface.xz*.0038)*172.+landNoise(sheared*.010)*76.-eastRidge*110.;
      float high=surface.y+alpineCatchment*.46+gully*75.;
      float settle=smoothstep(.37,.76,wall.y+gully*.41+smoothstep(1450.,1820.,surface.y)*.34);
      float snow= smoothstep(alpineLine-14.,alpineLine+54.,high)*settle;
      snow*=smoothstep(2400.,3300.,length(surface.xz));
      float snowMelt=landNoise(sheared*.049)*.46+landNoise(sheared*.14)*.54;
      snow*=.44+.56*smoothstep(.18,.68,snowMelt);
      vec3 ice=mix(vec3(.49,.59,.66),vec3(.84,.88,.92),snowMelt);
      diffuseColor.rgb=mix(diffuseColor.rgb,ice,snow);
      float materialRelief=mix(growth*2.3,mineral*1.9+erosion*.94-fracture*1.80,bare)*(1.-snow*.65)+canopyRelief;
      `}
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      ${foreshore?'roughnessFactor=mix(roughnessFactor,.51,wet*.73);':''}
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 materialDx=dFdx(-vViewPosition),materialDy=dFdy(-vViewPosition);
      vec3 materialRight=cross(materialDy,normal),materialUp=cross(normal,materialDx);
      float materialDet=dot(materialDx,materialRight);
      normal=normalize(max(.000001,abs(materialDet))*normal-sign(materialDet)*
        (dFdx(materialRelief)*materialRight+dFdy(materialRelief)*materialUp));
    `);
  };
  return material;
}

function tidePebbles(group:T.Group,site:LandmarkProfile,seed:string,positions:T.BufferAttribute|T.InterleavedBufferAttribute,segments:number){
  const random=randomSource(seed+'|milford-gravel'),pebbles:Instances=[];
  const [eyeX,,eyeZ]=site.camera.position,[targetX,,targetZ]=site.camera.target;
  const forward=new T.Vector2(targetX-eyeX,targetZ-eyeZ).normalize(),span=110;
  const colors=['#777775','#8b8878','#a3a694','#666d6d','#b0a38e','#6d675d'].map(hex=>new T.Color(hex));
  for(let i=0;i<2600;i++){
    const across=(random()-.5)*48,ahead=1.1+random()**1.24*37;
    const x=forward.x*ahead-forward.y*across,z=forward.y*ahead+forward.x*across;
    const u=(x/span+.5)*segments,v=(z/span+.5)*segments,c=Math.floor(u),r=Math.floor(v),s=u-c,t=v-r;
    const top=r*(segments+1)+c,bottom=top+segments+1;
    const y=s+t<1?positions.getY(top)*(1-s-t)+positions.getY(top+1)*s+positions.getY(bottom)*t:
      positions.getY(bottom+1)*(s+t-1)+positions.getY(top+1)*(1-t)+positions.getY(bottom)*(1-s);
    const patch=.57+.23*Math.sin(x*.46+z*.53)+.19*Math.sin(z*.83-x*.28);
    if(y<.115||random()>patch)continue;
    const size=.022+random()**2*.10,vertical=size*(.33+random()*.34);
    const color=colors[Math.floor(random()*colors.length)].clone().multiplyScalar(mix(.73,1,smooth(y,.15,.85)));
    pebbles.push({at:[x+eyeX,y+vertical*.24,z+eyeZ],size:[size,vertical,size*(.72+random()*.56)],color,turn:random()*tau});
  }
  batch(group,'milford-tide-rounded-pebbles',new T.IcosahedronGeometry(1,1),pebbles);
}

function beechCrowns(near:boolean){
  const source=new T.IcosahedronGeometry(1,0),vertices=source.getAttribute('position');
  const positions:number[]=[],colors:number[]=[],normals:number[]=[];
  const lobes=near?[[-.28,.45,.01,.60,.49],[.26,.47,.17,.58,.47],[.04,.70,-.18,.62,.38]]:
    [[-.23,.46,.04,.68,.49],[.20,.65,-.13,.68,.43]];
  for(const [x,y,z,w,h] of lobes){
    for(let i=0;i<vertices.count;i++){
      const a=vertices.getX(i),b=vertices.getY(i),c=vertices.getZ(i);
      positions.push(x+a*w,y+b*h,z+c*w);
      const length=Math.hypot(a/w,b/h,c/w);
      normals.push(a/(w*length),b/(h*length),c/(w*length));
      const light=.61+.39*smooth(b,-.68,.91);
      colors.push(light,light,light*.91);
    }
  }
  source.dispose();
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return geometry;
}

function mountFjordForest(group:T.Group,site:LandmarkProfile,seed:string,grid:T.BufferAttribute|T.InterleavedBufferAttribute,width:number){
  const random=randomSource(seed+'|milford-southern-beech'),trees:Instances[]=[[],[]];
  const greens=['#355039','#42583a','#506445','#3c5740','#566c4d','#384d3b'].map(hex=>new T.Color(hex));
  const [eyeX,,eyeZ]=site.camera.position,forward=new T.Vector2(site.camera.target[0]-eyeX,site.camera.target[2]-eyeZ).normalize();
  const cell=grid.getX(1)-grid.getX(0);
  for(let row=0;row<width-1;row++)for(let col=0;col<width-1;col++){
    const i=row*width+col,x=grid.getX(i),z=grid.getZ(i),dx=x+cell*.5-eyeX,dz=z+cell*.5-eyeZ;
    const distance=Math.hypot(dx,dz);
    if(distance<280||distance>3420||dx*forward.x+dz*forward.y<.14*distance)continue;
    const a=grid.getY(i),b=grid.getY(i+1),c=grid.getY(i+width),d=grid.getY(i+width+1);
    if(Math.max(a,b,c,d)<22||Math.min(a,b,c,d)>1100)continue;
    const near=distance<1710,divisions=near?6:distance<2200?5:3;
    for(let j=0;j<divisions;j++)for(let k=0;k<divisions;k++){
      const u=(k+.10+.80*random())/divisions,v=(j+.10+.80*random())/divisions;
      const lower=u+v<=1;
      const y=lower?a*(1-u-v)+b*u+c*v:d*(u+v-1)+b*(1-v)+c*(1-u);
      const sx=(lower?b-a:d-c)/cell,sz=(lower?c-a:d-b)/cell;
      const slope=Math.hypot(sx,sz),px=x+u*cell,pz=z+v*cell;
      const patch=.79+.13*Math.sin(px*.038+pz*.028)+.10*Math.cos(pz*.051-px*.078);
      const cover=patch*smooth(y,21,61)*(1-smooth(y,830,1100))*(1-smooth(slope,1.34,2.12));
      if(random()>cover)continue;
      const h=(7.8+random()**.74*11.3)*(1-.23*smooth(y,680,1110));
      const color=greens[Math.floor(random()*greens.length)].clone().multiplyScalar(clamp(.88+sx*.14-sz*.08,.65,1.13));
      trees[near?0:1].push({at:[px,y-h*.13,pz],size:[h*(.68+random()*.22),h,h*(.64+random()*.21)],color,turn:random()*tau});
    }
  }
  for(let i=0;i<trees.length;i++){
    const canopy=batch(group,i===0?'milford-southern-beech-canopies':'milford-distant-beech-canopies',beechCrowns(i===0),trees[i]);
    canopy.material.vertexColors=true;
  }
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
    const forest=new T.Color('#354d3e'),rainforest=new T.Color('#596651'),
      scree=new T.Color('#667681'),tidal=new T.Color('#938d76');
    const rock=terrain(span,width-1,height,(out,x,z,y)=>{
      const slope=Math.hypot(height(x+45,z)-height(x-45,z),height(x,z+45)-height(x,z-45))/90;
      const variation=.54+.27*Math.sin(x*.012+z*.008)+.18*Math.sin(x*.049-z*.043);
      const slab=Math.max(smooth(slope,.80,1.79),smooth(y,650,1230));
      out.copy(forest).lerp(rainforest,variation*.67).lerp(scree,slab*.89);
      out.lerp(tidal,(1-smooth(y,0,22))*.86);
    },milfordSurface(false));
    const position=rock.geometry.getAttribute('position'),catchment=new Float32Array(position.count);
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),z=position.getZ(i),y=position.getY(i),radius=88;
      catchment[i]=clamp((height(x-radius,z)+height(x+radius,z)+height(x,z-radius)+height(x,z+radius))*.25-y,-90,112);
    }
    rock.geometry.setAttribute('snowCatchment',new T.BufferAttribute(catchment,1));
    rock.name='milford-elevation-terrain';group.add(rock);
    mountFjordForest(group,site,seed,position,width);
    const shoreShape=(x:number,z:number)=>{
      const dx=x-site.camera.position[0],dz=z-site.camera.position[2];
      const edge=18+dx*.34+6*Math.sin(dx*.108);
      const bed=dz+edge;
      return bed*.064+.31*Math.sin(dx*.11+dz*.22)*smooth(bed,0,14);
    };
    const segments=110;
    const nearer=terrain(110,segments,(x,z)=>Math.min(3.6,shoreShape(x+site.camera.position[0],z+site.camera.position[2])),
      (out,x,z,y)=>out.copy(tidal).lerp(forest,.16+.14*Math.sin(x*.82+z*.16)).multiplyScalar(.72+.26*smooth(y,0,.83)),
      milfordSurface(true));
    nearer.position.set(site.camera.position[0],0,site.camera.position[2]);group.add(nearer);
    tidePebbles(group,site,seed,nearer.geometry.getAttribute('position'),segments);
    const shores:Instances=[],plants:Instances=[];
    const tide=(x:number,z:number)=>Math.max(height(x,z),shoreShape(x,z),.08);
    for(let i=0;i<510;i++){
      const x=site.camera.position[0]+(random()-.5)*119,z=site.camera.position[2]+14-random()*98,h=height(x,z);
      if(tide(x,z)<.14||h>7||Math.abs(x-site.camera.position[0])<2.6&&z>site.camera.position[2]-4)continue;
      const s=.06+Math.pow(random(),3)*.40;
      shores.push({at:[x,tide(x,z)+s*.20,z],size:[s,s*.48,s*.95],color:i%2?'#6f7168':'#96968a',turn:random()*tau});
      if(i%13===0&&h>.7)plants.push({at:[x,tide(x,z)+.28,z],size:[.63,.84,.65],color:'#6f7952'});
    }
    batch(group,'milford-foreshore-stones',new T.IcosahedronGeometry(1,0),shores);
    batch(group,'milford-foreshore-ground-cover',new T.IcosahedronGeometry(1,1),plants);
    // Bowen Falls is on the north shore east of the main sightline. The
    // source is fixed in geography, not aimed arbitrarily into the hero view.
    const east=(167.9262033-167.925167)*111200*Math.cos(site.lat*Math.PI/180),north=(-44.665108+44.667981)*111200;
    const heading=285*Math.PI/180,x=Math.cos(heading)*east-Math.sin(heading)*north,z=-Math.sin(heading)*east-Math.cos(heading)*north;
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
