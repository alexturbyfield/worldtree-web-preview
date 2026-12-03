import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {Refractor} from 'three/addons/objects/Refractor.js';
import {randomSource} from '../random';
import type {Point} from './geometry';

export type Cascade={source:Point;impact:Point;width:number};
type Clock={value:number};
const waterLevel=.06;
const waveNoise=`
  float waterHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float waterNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(waterHash(i),waterHash(i+vec2(1.,0.)),f.x),
      mix(waterHash(i+vec2(0.,1.)),waterHash(i+1.),f.x),f.y);
  }
`;

export function mountPlitvicePool(group:T.Group,bed:(x:number,z:number)=>number,cascades:Cascade[],clock:Clock,performance:boolean){
  return mountRefractivePool(group,bed,cascades,clock,performance,false);
}

export function mountPatagonianLake(group:T.Group,bed:(x:number,z:number)=>number,clock:Clock,performance:boolean){
  return mountRefractivePool(group,bed,[],clock,performance,true);
}

function mountRefractivePool(group:T.Group,bed:(x:number,z:number)=>number,cascades:Cascade[],clock:Clock,performance:boolean,glacial:boolean){
  const span=glacial?4400:180,samples=performance?94:152,level=glacial?.22:waterLevel;
  const geo=new T.PlaneGeometry(span,span,samples,samples);
  const pos=geo.getAttribute('position'),depths=new Float32Array(pos.count);
  for(let i=0;i<pos.count;i++){
    let x=pos.getX(i),y=pos.getY(i);
    if(glacial){
      const warp=(v:number)=>v*(.066+.934*(v/(span*.5))**2);
      x=warp(x);y=warp(y);pos.setXY(i,x,y);
    }
    depths[i]=Math.max(0,level-bed(x,-y));
  }
  geo.setAttribute('poolDepth',new T.BufferAttribute(depths,1));

  const options={textureWidth:performance?320:560,textureHeight:performance?180:320,multisample:0,clipBias:.00018};
  const reflection=new Reflector(geo,options),refraction=new Refractor(geo,options);
  const material=new T.ShaderMaterial({
    fog:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),clock,
      mirror:{value:reflection.getRenderTarget().texture},throughWater:{value:refraction.getRenderTarget().texture},
      mirrorMatrix:(reflection.material as T.ShaderMaterial).uniforms.textureMatrix,
      throughMatrix:refraction.material.uniforms.textureMatrix,
      ...(cascades.length?{splashSites:{value:cascades.map(({impact,width})=>new T.Vector3(impact[0],impact[2],width))}}:{})},
    vertexShader:`
      attribute float poolDepth;
      uniform mat4 mirrorMatrix,throughMatrix;
      varying vec4 reflected,refracted;
      varying vec3 waterPoint;
      varying float depthBelow;
      #include <fog_pars_vertex>
      #include <logdepthbuf_pars_vertex>
      void main(){
        vec4 p=vec4(position,1.);
        waterPoint=(modelMatrix*p).xyz;
        reflected=mirrorMatrix*p;
        refracted=throughMatrix*p;
        depthBelow=poolDepth;
        vec4 mvPosition=modelViewMatrix*p;
        gl_Position=projectionMatrix*mvPosition;
        #include <logdepthbuf_vertex>
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform sampler2D mirror,throughWater;
      uniform float clock;
      ${cascades.length?`uniform vec3 splashSites[${cascades.length}];`:''}
      varying vec4 reflected,refracted;
      varying vec3 waterPoint;
      varying float depthBelow;
      #include <common>
      #include <fog_pars_fragment>
      #include <logdepthbuf_pars_fragment>
      ${waveNoise}
      void main(){
        vec2 p=waterPoint.xz;
        float f1=p.x*.91+p.y*2.64+1.3*sin(p.x*.57-p.y*.24)-clock*1.55;
        float f2=p.x*3.67-p.y*4.03+2.*waterNoise(p*.49)+clock*1.41;
        vec2 ripple=vec2(cos(f1)*.012+cos(f2)*.007,cos(f1)*.019+sin(f2)*.011);
        ${glacial?`
        float ripplesFade=1.-smoothstep(.24,1.4,length(fwidth(p)));
        ripple*=.65*ripplesFade;
        float broad=sin(p.x*.29+p.y*.51-clock*.77+1.3*sin(p.x*.10));
        ripple+=vec2(.002,.004)*broad;
        `:''}
        float foam=0.;
        ${cascades.length?`
        for(int i=0;i<${cascades.length};i++){
          vec2 q=p-splashSites[i].xy;
          float d=length(q),wake=exp(-d*.40)*smoothstep(.1,1.5,d);
          ripple+=normalize(q+vec2(.0001))*sin(d*10.2-clock*5.1)*wake*.014;
          float core=length(q/vec2(.6+splashSites[i].z*.70,.56));
          foam=max(foam,(1.-smoothstep(.48,1.75,core+waterNoise(p*6.)*.53))*.69);
        }
        `:''}
        vec3 eye=normalize(cameraPosition-waterPoint);
        vec3 n=normalize(vec3(-ripple.x*1.75,1.,-ripple.y*1.75));
        vec3 bent=refract(-eye,n,1./1.333);
        vec2 shift=ripple*(.37+.19*min(depthBelow,2.8));
        vec2 belowUv=refracted.xy/refracted.w+shift+bent.xz*.009*min(depthBelow,3.);
        vec2 mirrorUv=reflected.xy/reflected.w+ripple*vec2(.47,.64);
        vec3 reflectedLight=texture2D(mirror,clamp(mirrorUv,vec2(.003),vec2(.997))).rgb;
        vec3 bedLight=texture2D(throughWater,clamp(belowUv,vec2(.003),vec2(.997))).rgb;
        float distanceInWater=depthBelow/max(.36,-bent.y);
        vec3 trans=exp(-vec3(${glacial?'.72,.37,.26':'.89,.19,.35'})*distanceInWater);
        float caustic=pow(.5+.5*sin(p.x*8.7+p.y*4.+1.45*sin(p.y*7.1-clock)+f1),7.);
        float shallow=1.-smoothstep(.12,1.9,depthBelow);
        bedLight*=.84+caustic*.40*shallow*(1.-smoothstep(.10,.65,length(fwidth(p))));
        vec3 waterColor=bedLight*trans+vec3(${glacial?'.020,.225,.274':'.010,.245,.173'})*(1.-trans);
        float fresnel=${glacial?'.075+.26':'.16+.56'}*pow(1.-max(dot(eye,n),0.),3.4);
        ${glacial?`
        fresnel*=.47+.53*smoothstep(.20,1.9,depthBelow);
        waterColor*=.88+.19*waterNoise(p*.37);
        `:''}
        vec3 pigment=mix(waterColor,reflectedLight*vec3(.76,.91,.88),fresnel);
        pigment=mix(pigment,vec3(.58,.75,.69),foam);
        #include <logdepthbuf_fragment>
        gl_FragColor=vec4(pigment,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const surface=new T.Mesh(geo,material);
  surface.name=glacial?'paine-glacial-lake':'plitvice-reflective-refractive-pool';
  surface.rotation.x=-Math.PI/2;surface.position.y=level;
  surface.onBeforeRender=(renderer,scene,camera)=>{
    surface.visible=false;
    reflection.matrixWorld.copy(surface.matrixWorld);
    refraction.matrixWorld.copy(surface.matrixWorld);
    try{
      reflection.onBeforeRender(renderer,scene,camera,geo,material,group);
      refraction.onBeforeRender(renderer,scene,camera,geo,material,group);
    }finally{surface.visible=true;}
  };
  group.add(surface);
  return ()=>{reflection.dispose();refraction.dispose();};
}

export function mountPlitviceCascades(group:T.Group,cascades:Cascade[],clock:Clock,seed:string,performance:boolean){
  const random=randomSource(seed+'|plitvice-waterfall-flow');
  const vertices:number[]=[],uvs:number[]=[],indices:number[]=[],variation:number[]=[];
  for(const {source,impact,width} of cascades){
    const streams=5;
    for(let lane=0;lane<streams;lane++){
      const offset=vertices.length/3,tone=.26+random()*.74;
      const spread=(lane/(streams-1)-.5),startSkew=spread*width*.72;
      for(let row=0;row<=36;row++){
        const t=row/36,run=.20*t+.80*t*t,vertical=.19*t+.81*t*t;
        const center=T.MathUtils.lerp(source[0],impact[0],run)+startSkew*(1+t*.46);
        const y=T.MathUtils.lerp(source[1],impact[1],vertical);
        const z=T.MathUtils.lerp(source[2],impact[2],run);
        const span=width*(.19+tone*.15)*(1+t*t*.64);
        for(let col=0;col<=4;col++){
          const u=col/4,x=center+(u-.5)*span+.05*Math.sin(t*10+lane);
          vertices.push(x,y,z+Math.sin(u*Math.PI)*span*.20+lane*.071);
          uvs.push(u,t);variation.push(tone+lane*.20);
          if(row&&col){const k=offset+row*5+col;indices.push(k-6,k-1,k-5,k-1,k,k-5);}
        }
      }
    }
  }
  const falling=new T.BufferGeometry();
  falling.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  falling.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  falling.setAttribute('streamVariation',new T.Float32BufferAttribute(variation,1));
  falling.setIndex(indices);
  const liquid=new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      attribute float streamVariation;
      varying vec2 flow;varying float lane;
      #include <logdepthbuf_pars_vertex>
      void main(){
        flow=uv;lane=streamVariation;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec2 flow;varying float lane;
      #include <logdepthbuf_pars_fragment>
      ${waveNoise}
      void main(){
        float time=clock*(2.2+.24*lane);
        float channels=waterNoise(vec2(flow.x*18.+lane*13.,flow.y*1.66));
        float streak=waterNoise(vec2(flow.x*12.+lane*23.,flow.y*14.-time*4.8));
        float film=waterNoise(vec2(flow.x*31.+lane*6.,flow.y*5.-time*2.5));
        float edge=smoothstep(0.,.18+channels*.16,flow.x)*smoothstep(0.,.20+film*.18,1.-flow.x);
        float aero=smoothstep(.46,1.,flow.y);
        float density=smoothstep(.16,.76,channels*.48+streak*.41+film*.16);
        float opacity=edge*mix(.17,.90,density)*mix(.68,1.,aero);
        opacity*=smoothstep(0.,.071,flow.y);
        vec3 color=mix(vec3(.38,.47,.44),vec3(1.04,1.12,1.03),density*.72+aero*.18);
        #include <logdepthbuf_fragment>
        gl_FragColor=vec4(color,opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const streams=new T.Mesh(falling,liquid);streams.name='plitvice-water-filaments';streams.renderOrder=2;group.add(streams);

  const origins:number[]=[],motions:number[]=[],spread:number[]=[];
  for(const {impact,width} of cascades){
    for(let i=0;i<(performance?100:211);i++){
      origins.push(impact[0],waterLevel+.055,impact[2]+.18);
      const angle=random()*Math.PI*2;
      const speed=.65+1.1*random();
      motions.push(Math.cos(angle)*speed,Math.sin(angle)*speed,.37+random()*.91,random());
      spread.push(width);
    }
  }
  const cloud=new T.BufferGeometry();
  cloud.setAttribute('position',new T.Float32BufferAttribute(origins,3));
  cloud.setAttribute('splashMotion',new T.Float32BufferAttribute(motions,4));
  cloud.setAttribute('streamWidth',new T.Float32BufferAttribute(spread,1));
  const spraySize={value:310};
  const mist=new T.ShaderMaterial({
    uniforms:{clock,spraySize},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock,spraySize;
      attribute vec4 splashMotion;
      attribute float streamWidth;
      varying float opacity; varying float grain;
      #include <logdepthbuf_pars_vertex>
      void main(){
        float age=fract(splashMotion.w+clock*(.49+.13*splashMotion.z));
        vec3 p=position;
        p.xz+=splashMotion.xy*(.19+age*.95)*vec2(.42+streamWidth*.44,.67);
        p.y+=sin(age*3.14159)*splashMotion.z*(.24+.76*(1.-splashMotion.w));
        vec4 view=modelViewMatrix*vec4(p,1.);
        grain=splashMotion.w;
        opacity=(1.-age)*(.21+.45*grain);
        gl_PointSize=clamp(spraySize*(.09+.53*age+.30*grain)/(-view.z),1.2,48.);
        gl_Position=projectionMatrix*view;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader:`
      varying float opacity; varying float grain;
      #include <logdepthbuf_pars_fragment>
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float mist=pow(max(0.,1.-dot(p,p)),2.48);
        #include <logdepthbuf_fragment>
        gl_FragColor=vec4(.70+.21*grain,.84+.12*grain,.80+.13*grain,mist*opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const particles=new T.Points(cloud,mist);particles.name='plitvice-waterfall-impact-spray';
  const viewport=new T.Vector4();
  particles.onBeforeRender=(renderer,scene,camera)=>{
    spraySize.value=renderer.getCurrentViewport(viewport).w*.5*camera.projectionMatrix.elements[5];
  };
  particles.frustumCulled=false;particles.renderOrder=3;group.add(particles);
  return ()=>{cloud.dispose();mist.dispose();};
}
