import * as T from 'three';
import {batch} from './geometry';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {randomSource} from '../random';
import type {LandmarkProfile} from './registry';

type Highland='roraima'|'chocolate'|'landmannalaugar';
type Instances=Parameters<typeof batch>[3];
// East and south in ten-metre scene units, relative to the importer's local datum.
const survey={roraima:{span:2880,base:1000},chocolate:{span:1280,base:200},landmannalaugar:{span:1440,base:550}};
const tau=Math.PI*2;

class Relief {
  private pixels:Uint8ClampedArray;
  private n:number;
  constructor(image:HTMLImageElement,readonly span:number,readonly base:number){
    this.n=image.naturalWidth;
    if(this.n!==1025||image.naturalHeight!==this.n)throw new Error('Invalid highland survey grid');
    const c=document.createElement('canvas');c.width=c.height=this.n;
    const ctx=c.getContext('2d')!;ctx.drawImage(image,0,0);this.pixels=ctx.getImageData(0,0,this.n,this.n).data;
  }
  private address(x:number,z:number){return 4*(Math.max(0,Math.min(this.n-1,z))*this.n+Math.max(0,Math.min(this.n-1,x)));}
  private at(x:number,z:number){
    const i=this.address(x,z);
    return (this.pixels[i]*256+this.pixels[i+1])*.01-this.base*.1;
  }
  private cell(x:number){return (x/this.span+.5)*(this.n-1);}
  cover(x:number,z:number){return this.pixels[this.address(Math.round(this.cell(x)),Math.round(this.cell(z)))+2];}
  y(x:number,z:number){
    const u=this.cell(x),v=this.cell(z),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    return (this.at(i,j)*(1-a)+this.at(i+1,j)*a)*(1-b)+(this.at(i,j+1)*(1-a)+this.at(i+1,j+1)*a)*b;
  }
  mesh(site:LandmarkProfile,mat:T.Material,performance:boolean){
    const axis=(dimension:0|2)=>{
      const camera=site.camera.position[dimension],target=site.camera.target[dimension],values:number[]=[];
      for(let i=0;i<this.n;i++){
        const p=(i/(this.n-1)-.5)*this.span;
        const near=p>=Math.min(camera,target)-this.span*.12&&p<=Math.max(camera,target)+this.span*.12;
        if(i%(near?(performance?2:1):(performance?4:2))===0||i===this.n-1)values.push(i);
      }
      return values;
    };
    const xs=axis(0),zs=axis(2),count=xs.length*zs.length;
    const positions=new Float32Array(count*3),indices=new Uint32Array((xs.length-1)*(zs.length-1)*6),biome=new Float32Array(count*2);
    let tri=0;
    for(let j=0;j<zs.length;j++)for(let i=0;i<xs.length;i++){
      const x=xs[i],z=zs[j],k=j*xs.length+i,h=this.at(x,z);
      positions.set([(x/1024-.5)*this.span,h,(z/1024-.5)*this.span],k*3);
      const m=(this.at(x-7,z)+this.at(x+7,z)+this.at(x,z-7)+this.at(x,z+7))*.25;
      biome.set([Number(this.pixels[this.address(x,z)+2]===10),h-m],k*2);
      if(i&&j){const a=k-xs.length-1,b=k-xs.length,c=k-1;
        indices.set(Math.abs(positions[a*3+1]-h)<Math.abs(positions[b*3+1]-positions[c*3+1])?[a,c,k,a,k,b]:[a,c,b,c,k,b],tri);tri+=6;}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));
    geo.setAttribute('landType',new T.BufferAttribute(biome,2));geo.setIndex(new T.BufferAttribute(indices,1));geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,mat);mesh.name=site.name+' elevation surface';mesh.receiveShadow=mesh.castShadow=true;return mesh;
  }
}

const rockFace=`
  float face=smoothstep(.36,.69,1.-n.y)*smoothstep(88.,129.,p.y);
  float cleft=brush(vec2((p.x*.87+p.z*.49)*.46,p.y*.043)+.46*mottle);
  vec2 bedding=vec2(p.x*.75+p.z*.66,p.y);
  float joint=brush(bedding*vec2(.91,.061)+.22*mottle);
  float wet=smoothstep(.29,.72,cleft+.14*grain);
  float seam=abs(fract(p.y*.101+brush(bedding*.018)*.76)-.49);
  float layer=brush(vec2(p.y*.54+.44*mottle,(p.x-p.z)*.032));
  vec3 quartzite=mix(vec3(.087,.059,.054),vec3(.47,.307,.161),smoothstep(.22,.78,.46*grain+.38*wet+.16*layer));
  quartzite*=(.54+.44*wet+.21*layer)*(.65+.51*joint+.20*grain);
  quartzite=mix(quartzite*.52,quartzite,smoothstep(.012,.074,seam));
  vec3 savanna=mix(vec3(.18,.139,.057),vec3(.235,.235,.081),vegetation);
  vec3 talus=mix(savanna,vec3(.050,.105,.038),clamp(tree*.70+smoothstep(72.,126.,p.y)*.49,0.,1.));
  talus=mix(talus,vec3(.104,.092,.069),smoothstep(147.,160.,p.y));
  diffuseColor.rgb=mix(talus,quartzite,face)*(.75+.36*grain+.15*mottle);
`;
const karst=`
  float valley=(1.-smoothstep(.20,1.25,types.y))*tree;
  float grazing=clamp(.24+vegetation*.49+.22*mottle+.12*grain,0.,1.);
  vec3 turf=mix(dryTurf,greenTurf,grazing);
  vec3 canopy=mix(vec3(.027,.086,.036),vec3(.115,.218,.070),clamp(vegetation*.65+mottle*.39,0.,1.));
  float tuft=brush(vec2(p.x*2.9+p.z*.57,p.z*2.3-p.y*.65));
  diffuseColor.rgb=mix(turf,canopy,valley*.96)*(.70+.37*grain+.24*mottle+.18*tuft);
`;
const rhyolite=`
  float l=dot(pig,vec3(.28,.53,.19));
  float ferric=clamp((pig.r-pig.b)*3.4,0.,1.);
  vec3 minerals=mix(pig,vec3(l*.99,l*.94,l*.92),.34);
  // Cross-slope coordinates keep rills descending the faces as the aspect changes.
  vec2 aspect=normalize(n.xz+vec2(.00001));
  vec2 local=p.xz-floor(p.xz/16.)*16.;
  vec2 strata=vec2(dot(p.xz,vec2(.92,.38)),p.y);
  float incision=brush(strata*vec2(.83,.12)+vec2(.6*mottle,.13));
  float fans=brush(p.xz*.82+brush(p.xz*.13));
  float scree=brush(vec2(dot(local,vec2(-aspect.y,aspect.x))*2.2,p.y*.43));
  float facet=clamp(.43+.35*incision+.21*fans+.19*scree,.40,1.16);
  minerals*=facet;
  float snow=smoothstep(.70,.93,l)*(1.-ferric*.6);
  float lava=1.-smoothstep(.12,.32,l);
  vec3 obsidian=mix(vec3(.039,.034,.042),vec3(.122,.113,.119),grain);
  minerals=mix(minerals,obsidian*(.76+.40*fans),lava*.72);
  minerals=mix(minerals,vec3(.82,.86,.88),snow*.91);
  diffuseColor.rgb=minerals*(.66+.56*grain+.25*mottle);
`;
function groundMaterial(id:Highland,pigment:T.Texture,detail:T.Texture,dry:boolean){
  const material=new T.MeshStandardMaterial({roughness:.92});
  material.customProgramCacheKey=()=>id+'-survey-'+dry;
  material.onBeforeCompile=s=>{
    s.uniforms.surveyPigment={value:pigment};s.uniforms.surveyDetail={value:detail};
    s.vertexShader='attribute vec2 landType; varying vec2 types; varying vec3 terrainPoint,terrainNormal;\n'+s.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\ntypes=landType;terrainPoint=position;terrainNormal=normal;');
    s.fragmentShader=`varying vec3 terrainPoint,terrainNormal; varying vec2 types;
      uniform sampler2D surveyPigment,surveyDetail;
      float brush(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
        vec4 k=fract(sin(dot(i,vec2(37.31,79.87))+vec4(0.,37.31,79.87,117.18))*18435.12);
        return mix(mix(k.x,k.y,f.x),mix(k.z,k.w,f.x),f.y);}
      `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=terrainPoint,n=normalize(terrainNormal);
      vec2 uv=p.xz/${survey[id].span.toFixed(1)}+.5;
      vec3 pig=texture2D(surveyPigment,uv).rgb;
      float vegetation=clamp(.46+(pig.g-pig.r)*3.3+(pig.g-pig.b)*1.45,0.,1.);
      float tree=clamp(types.x,0.,1.);
      float mottle=brush(p.xz*.31+p.y*.071);
      vec3 w=pow(abs(n),vec3(3.));w/=max(.001,w.x+w.y+w.z);
      float repeatSize=${id==='roraima'?'9.5':id==='chocolate'?'2.9':'4.3'};
      float grain=dot(w,vec3(texture2D(surveyDetail,p.zy/repeatSize).r,texture2D(surveyDetail,p.xz/repeatSize).r,texture2D(surveyDetail,p.xy/repeatSize).r));
      vec3 dryTurf=${dry?'vec3(.352,.277,.096)':'vec3(.133,.241,.055)'};
      vec3 greenTurf=${dry?'vec3(.237,.264,.078)':'vec3(.197,.321,.071)'};
      ${id==='roraima'?rockFace:id==='chocolate'?karst:rhyolite}
      `);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),u=cross(dy,normal),v=cross(normal,dx);
      float det=dot(dx,u),bump=(grain-.5)*${id==='roraima'?'.090':'.021'};
      normal=normalize(normal-sign(det)*(dFdx(bump)*u+dFdy(bump)*v)/max(abs(det),.000001));`);
  };
  return material;
}

// A shared, irregular silhouette for the broadleaf canopy. Each crown is
// assembled once; instances vary its tint, width, height and orientation.
function treeCrown(distant=false){
  const stem=new T.CylinderGeometry(.055,.082,.74,5).toNonIndexed();stem.translate(0,.31,0);
  const components:T.BufferGeometry[]=[stem];
  for(let j=0;j<(distant?3:6);j++){
    const a=j*2.4,g=new T.IcosahedronGeometry(1,j===0&&!distant?1:0),w=j===0?.64:.40+.075*Math.sin(a);
    g.scale(w,j===0?.52:.34,w*.88);g.translate(j===0?0:Math.cos(a)*.41,j===0?.71:.51+.09*Math.sin(a),j===0?0:Math.sin(a)*.36);
    components.push(g);
  }
  for(const [index,g] of components.entries()){
    const xyz=g.getAttribute('position'),colors=new Float32Array(xyz.count*3);
    for(let j=0;j<xyz.count;j++){
      const light=index===0?.43:.65+.30*xyz.getY(j)+.10*Math.sin(xyz.getX(j)*9+xyz.getZ(j)*7);
      colors.set([light*(index===0?1.35:.96),light,light*(index===0?.72:.90)],j*3);
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));
  }
  const merged=mergeGeometries(components)!;components.forEach(g=>g.dispose());return merged;
}

function palm(){
  const points:number[]=[],cols:number[]=[],indices:number[]=[];
  const vertex=(x:number,y:number,z:number,t:T.Color)=>{points.push(x,y,z);cols.push(t.r,t.g,t.b);};
  const wood=new T.Color('#a5936c');
  for(let j=0;j<3;j++)for(let k=0;k<7;k++){
    const a=k*tau/7,r=.039-j*.008;vertex(j*j*.023+Math.cos(a)*r,j*.49,Math.sin(a)*r,wood);
    if(j){const i=j*7+k,b=j*7+(k+1)%7;indices.push(i-7,i,b-7,i,b,b-7);}
  }
  for(let k=0;k<11;k++){
    const a=k*2.399,dx=Math.cos(a),dz=Math.sin(a),len=.44+.10*Math.sin(k*2.1);
    for(let j=0;j<11;j++)for(const side of [-1,1]){
      const t=j/11,h=1.02+.19*Math.sin(t*3.3)-.17*t*t,w=side*(.03+.105*Math.sin(Math.PI*t));
      const x=.093+dx*len*t,z=dz*len*t,b=points.length/3;
      const c=new T.Color(k%3?'#61864e':'#8a9c58');
      vertex(x,h,z,c);vertex(x+dx*.072-dz*w,h-.046-Math.abs(w)*.4,z+dz*.072+dx*w,c);vertex(x+dx*.048,h+.006,z+dz*.048,c);
      indices.push(b,b+1,b+2);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setIndex(indices);g.computeVertexNormals();return g;
}

function dress(group:T.Group,id:Highland,field:Relief,site:LandmarkProfile,seed:string,performance:boolean){
  const rand=randomSource(seed+'|survey|'+id),trees:Instances=[],farTrees:Instances=[],palms:Instances=[],stones:Instances=[],grass:Instances=[];
  const [cx,,cz]=site.camera.position,range=id==='roraima'?330:id==='chocolate'?210:128;
  const n=(performance?.58:1)*(id==='landmannalaugar'?6900:25000);
  for(let i=0;i<n;i++){
    const a=rand()*tau,d=range*(i%4===0?rand()**1.5:Math.sqrt(rand())),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;
    if(d<(id==='chocolate'?5:1.4))continue;
    const y=field.y(x,z),slope=Math.hypot(field.y(x+.7,z)-field.y(x-.7,z),field.y(x,z+.7)-field.y(x,z-.7))/1.4;
    const cover=field.cover(x,z),w=rand(),turn=rand()*tau;
    if(id==='landmannalaugar'){
      if(cover===70||cover===80||slope>1.5)continue;
      const pocket=Math.sin(x*.58+Math.sin(z*.29))*Math.cos(z*.67+x*.18);
      if(pocket<.06&&w<.91)continue;
      const size=.028+.23*w**2;
      stones.push({at:[x,y-size*.27,z],size:[size*(1+rand()),size*.65,size],turn,color:['#48454c','#605858','#6b5f57','#746454'][i%4]});continue;
    }
    const hollow=(field.y(x-4,z)+field.y(x+4,z)+field.y(x,z-4)+field.y(x,z+4))*.25-y;
    if(cover===10&&slope<1.27&&(id==='chocolate'?hollow>-.35:y<144)){
      const t=.25+rand()**.7*(id==='chocolate'?.44:.84);
      if(id==='chocolate'&&slope<.55&&i%6===0){
        palms.push({at:[x,y-.045,z],size:[t*1.47,t*1.87,t*1.47],turn,color:'#e6f0cd'});
      }else (d>40?farTrees:trees).push({at:[x,y-.12,z],size:[t*1.3,t*1.36,t*1.25],turn,color:['#40643b','#5f7d42','#416e46','#71894c','#486e37'][i%5]});
    }else if(id==='roraima'&&d<150&&(slope>.45||w>.91)){
      const s=.073+.41*rand()**2;stones.push({at:[x,y-s*.17,z],size:[s*1.5,s*.74,s],turn,color:i%2?'#706956':'#81715e'});
    }else if(d<34&&slope<1.15&&cover!==80){
      const s=.035+.092*rand();grass.push({at:[x,y-.025,z],size:[s,s*1.65,s],turn,color:i%3?'#92914e':'#af995e'});
    }
  }
  for(const foliage of [trees,farTrees]){
    if(!foliage.length)continue;
    const o=batch(group,'wooded gullies',treeCrown(foliage===farTrees),foliage);o.castShadow=true;o.material.vertexColors=true;
    o.material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 crownPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncrownPoint=(instanceMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader='varying vec3 crownPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 l=crownPoint*14.;
        float stipple=sin(l.x+l.y*.69)*sin(l.z*.81-l.y)+.6*sin(l.z*2.+l.x);
        diffuseColor.rgb*=.96+.21*stipple;`);
    };
  }
  if(palms.length){const o=batch(group,'lowland coconut palms',palm(),palms);o.material.vertexColors=true;o.material.side=T.DoubleSide;o.castShadow=true;}
  if(stones.length)batch(group,'weathered blocks',new T.DodecahedronGeometry(1,0),stones).castShadow=true;
  if(grass.length){
    const g=new T.BufferGeometry(),p:number[]=[];
    for(let i=0;i<9;i++){const a=i*2.4,x=Math.cos(a),z=Math.sin(a);p.push(x*.18-.13,0,z*.18,x*.18+.13,0,z*.18,x*.69,.79+.31*Math.sin(i),z*.69);}
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();
    batch(group,'savanna grass tussocks',g,grass).material.side=T.DoubleSide;
  }
}

export function mountHighland(group:T.Group,site:LandmarkProfile,seed:string,performance:boolean,dry:boolean,ready:(loaded:boolean)=>void,fallback:()=>void){
  let disposed=false;const textures:T.Texture[]=[];
  const id=site.id as Highland,config=survey[id],loader=new T.ImageLoader();
  Promise.all(['survey.png','pigment.webp','grain.webp'].map(file=>loader.loadAsync('/data/landmarks/'+id+'-'+file))).then(([heights,color,grain])=>{
    if(disposed)return;
    const field=new Relief(heights,config.span,config.base),pigment=new T.Texture(color),detail=new T.Texture(grain);
    textures.push(pigment,detail);pigment.flipY=false;pigment.colorSpace=T.SRGBColorSpace;
    detail.wrapS=detail.wrapT=T.RepeatWrapping;detail.anisotropy=4;pigment.needsUpdate=detail.needsUpdate=true;
    const landscape=new T.Group();
    landscape.add(field.mesh(site,groundMaterial(id,pigment,detail,dry),performance));
    dress(landscape,id,field,site,seed,performance);group.add(landscape);
    ready(true);
  }).catch(()=>{if(!disposed){fallback();ready(false);}});
  return ()=>{disposed=true;textures.forEach(t=>t.dispose());};
}
