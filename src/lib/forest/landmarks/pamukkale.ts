import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {batch,earthMaterial,terrain,smooth} from './geometry';
import {mountForestCanopy,type ForestCrown} from './forest-canopy';
import {randomSource} from '../random';
import type {LandmarkProfile} from './registry';

const field={left:-460,top:135,step:2,width:956,height:378};
const focal=271.5/Math.tan(T.MathUtils.degToRad(47/2)),pitch=Math.atan(11/42);

// Inverse perspective of the traced hero composition, with an independently
// estimated elevation for every sample. UVs stay on the hillside during orbit.
function surveyPoint(u:number,v:number,h:number){
  const slope=(271.5-v)/focal;
  const depth=(11-h)/(Math.sin(pitch)-slope*Math.cos(pitch));
  return [(u-495)*depth/focal,30-depth*(Math.cos(pitch)+slope*Math.sin(pitch))];
}

function buildTerraces(pixels:Uint8ClampedArray,performance:boolean){
  const rock:number[]=[],uv:number[]=[],faces:number[]=[];
  const water:number[]=[],depth:number[]=[],wetFaces:number[]=[];
  const stride=performance?2:1,columns=Math.ceil(field.width/stride);
  const waterIds=new Int32Array(columns*Math.ceil(field.height/stride)).fill(-1);
  for(let j=0,row=0;j<field.height;j+=stride,row++){
    for(let i=0,col=0;i<field.width;i+=stride,col++){
      const k=row*columns+col,p=(j*field.width+i)*4;
      const u=field.left+i*field.step,v=field.top+j*field.step;
      const crest=(17*(1-smooth(u,-40,330))+2.5*Math.sin(u*.012))*(1-smooth(v,135,179));
      const y=(pixels[p]*256+pixels[p+1])/4000-4,level=pixels[p+2]/50;
      // A continuous survey datum lets opposite banks share a footprint.
      // Mineral relief can rise vertically without stretching pixels along a viewing ray.
      const datum=1.28+2.7*Math.exp(-Math.max(0,v-145)/117)+.75*(u-495)/990;
      const [x,z]=surveyPoint(u,v+crest,.80*datum+.20*(level||y));
      rock.push(x,y,z);uv.push(u/990,1-(v-135)/408);
      if(level){
        waterIds[k]=depth.length;water.push(x,level,z);depth.push(Math.max(0,level-y));
      }
      if(!row||!col)continue;
      const a=k-columns-1,b=k-columns,c=k-1;
      faces.push(a,c,b,b,c,k);
      for(const [p0,p1,p2] of [[a,c,b],[b,c,k]]){
        const w0=waterIds[p0],w1=waterIds[p1],w2=waterIds[p2];
        if(w0>=0&&w1>=0&&w2>=0&&water[w0*3+1]===water[w1*3+1]&&water[w0*3+1]===water[w2*3+1])wetFaces.push(w0,w1,w2);
      }
    }
  }
  // Extend the deposit into dry down-slope shelves and the vegetated plateau.
  // These rings share the actual boundary vertices of the reconstructed core.
  const rows=Math.ceil(field.height/stride),edge:number[]=[];
  for(let x=0;x<columns;x++)edge.push(x);
  for(let z=1;z<rows;z++)edge.push(z*columns+columns-1);
  for(let x=columns-2;x>=0;x--)edge.push((rows-1)*columns+x);
  for(let z=rows-2;z>0;z--)edge.push(z*columns);
  let previous=edge;
  for(const reach of [1.2,3.1,5.8,10,16,24,35,52,78,112,155]){
    const ring:number[]=[];
    for(const id of edge){
      const x=rock[id*3],y=rock[id*3+1],z=rock[id*3+2];
      const direction=Math.atan2(z+9,x),dx=Math.cos(direction),dz=Math.sin(direction);
      const relief=.5+.26*Math.sin(direction*7+.4)+.19*Math.sin(direction*13.3);
      const r=reach*(.91+.18*relief);
      const outerX=x+dx*r,outerZ=z+dz*r;
      const valley=smooth(dz,-.70,.36);
      const base=y+(.56+.30*relief)*Math.sin(reach*.39+direction*5)*smooth(reach,0,8)
        -valley*(2.1+2.8*relief)*smooth(reach,5,49);
      const far=valleyFloor(outerX,outerZ)-.3;
      const h=T.MathUtils.lerp(base,far,smooth(reach,35,150));
      ring.push(rock.length/3);rock.push(outerX,h,outerZ);uv.push(-1,-1);
    }
    for(let i=0;i<edge.length;i++){
      const j=(i+1)%edge.length;faces.push(previous[i],previous[j],ring[i],previous[j],ring[j],ring[i]);
    }
    previous=ring;
  }
  const rockMesh=new T.BufferGeometry();
  rockMesh.setAttribute('position',new T.Float32BufferAttribute(rock,3));
  rockMesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  rockMesh.setIndex(faces);rockMesh.computeVertexNormals();
  const pools=new T.BufferGeometry();
  pools.setAttribute('position',new T.Float32BufferAttribute(water,3));
  pools.setAttribute('poolDepth',new T.Float32BufferAttribute(depth,1));
  pools.setIndex(wetFaces);
  return {rockMesh,pools};
}

function valleyFloor(x:number,z:number){
  const far=smooth(-z,90,310),ridge=.58+.23*Math.sin(x*.013+z*.016)+.16*Math.sin(x*.040-z*.024);
  return -2.3+far*(4.3+6.9*ridge)+1.4*Math.sin(x*.023)*far;
}

function flowstone(detail:T.Texture){
  const material=earthMaterial('stone'),parent=material.onBeforeCompile;
  material.vertexColors=false;material.side=T.DoubleSide;material.color.set('#f2f4fe');
  material.customProgramCacheKey=()=> 'pamukkale-white-flowstone';
  material.onBeforeCompile=function(shader,renderer){
    parent.call(this,shader,renderer);
    shader.uniforms.calciteField={value:detail};
    shader.vertexShader='varying vec2 studyUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstudyUV=uv;');
    shader.fragmentShader='uniform sampler2D calciteField; varying vec2 studyUV;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      vec3 mineralPoint=landPoint;
      float field=texture2D(calciteField,studyUV).r-.5;
      vec2 limit=min(studyUV,1.-studyUV);
      field*=smoothstep(0.,.032,min(limit.x,limit.y));
      float flow=landNoise(mineralPoint.xz*.45)+.42*landNoise(mineralPoint.xz*1.23);
      float course=mineralPoint.y*8.6+mineralPoint.x*.35+mineralPoint.z*.72+flow*2.3;
      float ridge=1.-smoothstep(.045,.19+fwidth(course)*.32,abs(fract(course)-.5));
      ridge*=1.-smoothstep(.30,1.2,fwidth(course));
      float flutes=landNoise(vec2(mineralPoint.x*5.1+mineralPoint.z*2.2,mineralPoint.y*.56));
      float steep=1.-abs(normalize(cross(dFdx(mineralPoint),dFdy(mineralPoint))).y);
      float relief=field*.012+ridge*.008+(flutes-.5)*steep*.016;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.82,1.00),.20*steep+.11*(1.-flow*.6));
      diffuseColor.rgb*=clamp(.99+field*.45+ridge*.09+(flutes-.5)*steep*.20,.62,1.25);
      float plateau=1.-smoothstep(-104.+9.*sin(mineralPoint.x*.043),-81.+9.*sin(mineralPoint.x*.043),mineralPoint.z);
      float scrub=smoothstep(.24,.81,flow+(flutes-.5)*.23);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.21,.17,.095),vec3(.105,.146,.064),scrub),plateau*.92);
      #include <roughnessmap_fragment>`).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      vec3 sx=cross(dy,normal),sy=cross(normal,dx);
      float determinant=dot(dx,sx);
      normal=normalize(max(1.e-8,abs(determinant))*normal-sign(determinant)*(dFdx(relief)*sx+dFdy(relief)*sy));`);
  };
  return material;
}

function thermalWater(group:T.Group,geometry:T.BufferGeometry,performance:boolean,site:LandmarkProfile){
  const mirror=new Reflector(new T.PlaneGeometry(1,1),{textureWidth:performance?384:768,textureHeight:performance?216:432,multisample:0,clipBias:.0002});
  mirror.rotation.x=-Math.PI/2;mirror.position.y=1.65;mirror.updateMatrixWorld();
  const clock=(group.userData.waterClock??={value:0});
  const lightDirection=new T.Vector3(...site.light.position).sub(new T.Vector3(...site.camera.target)).normalize();
  const material=new T.ShaderMaterial({fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),
    reflection:{value:mirror.getRenderTarget().texture},mirrorMatrix:(mirror.material as T.ShaderMaterial).uniforms.textureMatrix,
    clock,lightDir:{value:lightDirection},sunStrength:{value:1},sunTint:{value:new T.Color('#fff0cb')}},
    vertexShader:`attribute float poolDepth;uniform mat4 mirrorMatrix;
      varying vec3 point;varying vec4 reflectionUV;varying float depth;
      #include <fog_pars_vertex>
      #include <logdepthbuf_pars_vertex>
      void main(){
        point=(modelMatrix*vec4(position,1.)).xyz;depth=poolDepth;
        reflectionUV=mirrorMatrix*vec4(point.x, -(point.z),0.,1.);
        vec4 mvPosition=viewMatrix*vec4(point,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <logdepthbuf_vertex>
        #include <fog_vertex>
      }`,
    fragmentShader:`uniform sampler2D reflection;uniform float clock,sunStrength;uniform vec3 lightDir,sunTint;
      varying vec3 point;varying vec4 reflectionUV;varying float depth;
      #include <common>
      #include <fog_pars_fragment>
      #include <logdepthbuf_pars_fragment>
      void main(){
        vec2 p=point.xz;
        float wave=sin(p.x*19.+p.y*21.+2.7*sin(p.x*3.1+p.y*1.85)-clock*.88);
        float crossWave=sin(p.x*23.-p.y*17.+2.3*sin(p.y*3.7-p.x*1.09)+clock*.64);
        float fine=1.-smoothstep(.13,.83,length(fwidth(p)));
        vec2 ripple=(vec2(wave+.66*crossWave,wave-.82*crossWave)*.020*fine
          +.008*vec2(sin(p.y*2.+clock*.3),cos(p.x*2.14-p.y*.68)));
        vec3 eye=normalize(cameraPosition-point),n=normalize(vec3(ripple.x,1.,ripple.y));
        vec3 reflected=texture2D(reflection,clamp(reflectionUV.xy/reflectionUV.w+ripple*.12,.002,.998)).rgb;
        float feather=smoothstep(.025,.38,depth);
        vec3 calcium=mix(vec3(.72,.91,.95),vec3(.032,.45,.66),feather);
        calcium*=1.+.036*(wave+crossWave)*fine;
        float fresnel=.11+.55*pow(1.-max(dot(eye,n),0.),3.);
        vec3 color=mix(calcium,reflected,fresnel);
        vec3 halfVector=normalize(lightDir+eye);
        float alignment=max(0.,dot(halfVector,n));
        float glint=.09*pow(alignment,64.)+2.5*pow(alignment,670.);
        color=color*clamp(.35+.65*sunStrength,.22,1.)+sunTint*glint*sunStrength;
        #include <logdepthbuf_fragment>
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`});
  const water=new T.Mesh(geometry,material);water.name='pamukkale-thermal-pools';
  water.onBeforeRender=(renderer,scene,camera)=>{
    const sun=scene.children.find(o=>o instanceof T.DirectionalLight&&scene.children.includes(o.target)) as T.DirectionalLight|undefined;
    if(sun){
      lightDirection.copy(sun.position).sub(sun.target.position).normalize();
      material.uniforms.sunStrength.value=Math.min(1.2,sun.intensity/site.light.intensity);
      material.uniforms.sunTint.value.copy(sun.color);
    }
    water.visible=false;
    try{mirror.onBeforeRender(renderer,scene,camera,mirror.geometry,material,group);}
    finally{water.visible=true;}
  };
  group.add(water);
  return ()=>{mirror.geometry.dispose();mirror.dispose();};
}

export function mountPamukkale(group:T.Group,site:LandmarkProfile,seed:string,performance:boolean,fallback:()=>void){
  group.userData.waterClock={value:0};
  const random=randomSource(seed+'|pamukkale-ridge'),crowns:ForestCrown[]=[];
  const trunks:Parameters<typeof batch>[3]=[];
  // The tree line breaks into slender cypresses on the left and a denser grove on the right.
  for(let i=0;i<148;i++){
    const right=i>72;
    const u=right?555+random()*171:139+random()*408;
    const [x,z]=surveyPoint(u,145+random()*3,4.07);
    const h=right?4.0+random()*2.5:1.0+random()**1.4*3.6;
    const cypress=!right&&i%3!==0,w=cypress?h*.13:h*(.34+.13*random());
    trunks.push({at:[x,3.05+h*.36,z],size:[.12,h*.76,.12],color:'#5a5248'});
    for(let j=0;j<(cypress?3:4);j++)crowns.push({at:[x+(random()-.5)*w,3.23+h*(.50+j*.105),z+(random()-.5)*w],
      size:[w*(1-j*.13),h*(cypress?.39:.27),w*(1-j*.11)],color:right?'#84927e':'#9b9c7e',turn:random()*6.28,broadleaf:!cypress});
  }
  batch(group,'pamukkale-ridge-trunks',new T.CylinderGeometry(.66,1,1,5),trunks);
  const canopy=mountForestCanopy(group,[],crowns,seed,false,performance,'pamukkale');
  const haze=new T.Color('#c8c4c5'),foothill=new T.Color('#958f80');
  group.add(terrain(1900,160,valleyFloor,(out,x,z)=>out.copy(foothill).lerp(haze,smooth(-z,60,240)),earthMaterial('stone')));
  let disposed=false,detail:T.Texture|undefined,releaseWater:(()=>void)|undefined;
  const scene=group.parent as T.Scene;
  const ready=(status:string)=>{scene.userData.landmark.relief=status;scene.userData.artRevision=(scene.userData.artRevision??0)+1;scene.userData.recipeShadowDirty=true;};
  const loader=new T.TextureLoader();
  const micro=loader.loadAsync('/data/landmarks/pamukkale-calcite.webp').then(map=>{
    if(disposed){map.dispose();return;}
    detail=map;return map;
  }).catch(()=>undefined);
  Promise.all([new T.ImageLoader().loadAsync('/data/landmarks/pamukkale-basins.png'),micro]).then(([img,map])=>{
    if(disposed)return;
    if(img.width!==field.width||img.height!==field.height)throw new Error('Unexpected Pamukkale field size');
    const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
    const ctx=canvas.getContext('2d')!;ctx.drawImage(img,0,0);
    const geom=buildTerraces(ctx.getImageData(0,0,img.width,img.height).data,performance);
    const material=map?flowstone(map):new T.MeshStandardMaterial({color:'#edf2fa',side:T.DoubleSide});
    const slope=new T.Mesh(geom.rockMesh,material);
    slope.name='pamukkale-travertine';slope.receiveShadow=slope.castShadow=true;group.add(slope);
    releaseWater=thermalWater(group,geom.pools,performance,site);ready('ready');
  }).catch(()=>{
    if(disposed)return;
    fallback();ready('fallback');
  });
  return {leafCards:canopy.leafCards,dispose:()=>{disposed=true;canopy.dispose();releaseWater?.();detail?.dispose();}};
}
