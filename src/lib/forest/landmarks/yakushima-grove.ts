import * as T from 'three';
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js';
import {batch} from './geometry';

type Clump=[number,number,number,number];
type Random=()=>number;

// A canopy opening projects a diagonal strip across bark, moss and timber.
// Only direct light is interrupted; the shaded side retains cool sky fill.
const brushNoise=`
float paintHash(vec2 p){return fract(sin(dot(p,vec2(73.57,31.91)))*15837.68);}
float paintNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(paintHash(i),paintHash(i+vec2(1.,0.)),f.x),
    mix(paintHash(i+vec2(0.,1.)),paintHash(i+1.),f.x),f.y);
}
float canopyOpening(vec3 p){
  vec2 q=p.xz+p.y*vec2(.80,-.34);
  float lane=1.-smoothstep(1.,6.,abs(q.x-.24*q.y-.1));
  float gap=paintNoise(q*.32)+.35*paintNoise(q*.89);
  float shade=1.-.64*smoothstep(2.,9.,p.z)*smoothstep(1.2,4.3,abs(p.x-1.));
  return (.24+.76*lane)*smoothstep(.28,.80,gap)*shade;
}
`;

export function paintCanopyLight(material:T.MeshStandardMaterial){
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-golden-canopy';
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.vertexShader='varying vec3 grovePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 groveVertex=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        groveVertex=instanceMatrix*groveVertex;
      #endif
      grovePoint=(modelMatrix*groveVertex).xyz;`);
    shader.fragmentShader='varying vec3 grovePoint;\n'+brushNoise+shader.fragmentShader.replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      float shaft=canopyOpening(grovePoint);
      reflectedLight.directDiffuse*=mix(vec3(.24,.34,.36),vec3(1.20,1.07,.86),shaft);
      reflectedLight.indirectDiffuse*=vec3(.82,1.02,.97);`);
  };
}

// Sculpt the joined bole and spreading roots in one static distance field.
// A soft union between limbs produces a continuous saddle above the opening.
export function archGeometry(performance:boolean,material:T.Material){
  const n=performance?76:106,origin=new T.Vector3(-7.8,-2.5,-5.5),size=new T.Vector3(17,25,14);
  const cube=new MarchingCubes(n,material,false,false,65000);cube.isolation=0;
  cube.field.fill(-3);
  const limbs:Clump[][]=[
    [[1.28,6.15,.0,1.42],[1.45,8.15,-.14,1.51],[1.03,10.95,-.11,1.12],[.71,15,-.52,.89],[1.07,18.9,-.66,.68],[.6,21.2,-.4,.32]],
    [[1.37,7.9,-.04,1.31],[.56,6.32,.19,1.08],[-.53,5.16,.61,.75],[-1.28,3.55,1.03,.60],[-1.85,1.55,1.78,.67],[-2.87,.65,2.64,.55],[-4.22,.06,3.29,.33],[-5.5,-.20,3.87,.13]],
    [[1.50,7.95,-.2,1.12],[1.96,6.30,.12,.93],[2.42,5.0,.42,.61],[2.97,3.95,.67,.62],[3.97,2.92,1.12,.77],[5.36,2.18,1.49,.66],[6.25,1.37,1.94,.46],[6.84,-.02,2.86,.32]],
    [[.94,7.8,-.62,.79],[.73,5.71,-1.26,.62],[.04,4.05,-2.21,.42],[-1.12,2.28,-2.99,.40],[-1.80,.21,-3.38,.37],[-3.15,-.12,-3.55,.18]],
    [[-1.79,1.72,1.77,.48],[-2,1.02,2.65,.47],[-2.33,.24,3.76,.34],[-2.87,-.22,4.89,.16]],
    [[2.58,4.73,.31,.43],[3.27,3.64,-.28,.42],[4.65,2.94,-.44,.32],[5.33,1.59,-.34,.24],[5.80,-.14,-.89,.22]],
  ];
  const delta=size.clone().divideScalar(n);
  for(const path of limbs){
    const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x,y,z)));
    const pieces=(path.length-1)*4,field=new Map<number,number>();
    for(let j=0;j<pieces;j++){
      const a=curve.getPoint(j/pieces),b=curve.getPoint((j+1)/pieces),ab=b.clone().sub(a),l2=ab.lengthSq();
      const k=Math.floor(j/4),t=(j%4)/4,r0=T.MathUtils.lerp(path[k][3],path[k+1][3],t),r1=T.MathUtils.lerp(path[k][3],path[k+1][3],t+.25);
      const pad=Math.max(r0,r1)+.63;
      const lo=a.clone().min(b).addScalar(-pad).sub(origin).divide(delta).floor().max(new T.Vector3(1,1,1));
      const hi=a.clone().max(b).addScalar(pad).sub(origin).divide(delta).ceil().min(new T.Vector3(n-2,n-2,n-2));
      for(let z=lo.z;z<=hi.z;z++)for(let y=lo.y;y<=hi.y;y++)for(let x=lo.x;x<=hi.x;x++){
        const px=origin.x+x*delta.x-a.x,py=origin.y+y*delta.y-a.y,pz=origin.z+z*delta.z-a.z;
        const u=T.MathUtils.clamp((px*ab.x+py*ab.y+pz*ab.z)/l2,0,1);
        const value=r0+(r1-r0)*u-Math.hypot(px-ab.x*u,py-ab.y*u,pz-ab.z*u);
        const id=x+n*(y+n*z);if(value>(field.get(id)??-3))field.set(id,value);
      }
    }
    for(const [id,v] of field){
      const old=cube.field[id],h=Math.max(.61-Math.abs(old-v),0);
      cube.field[id]=Math.max(old,v)+h*h/.61*.25;
    }
  }
  for(let z=1;z<n-1;z++)for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
    const i=x+n*(y+n*z);
    if(Math.abs(cube.field[i])>.5)continue;
    const px=origin.x+x*delta.x,py=origin.y+y*delta.y,pz=origin.z+z*delta.z;
    cube.field[i]+=.062*Math.sin(px*4.2+pz*2.6+py*.46)+.043*Math.sin(pz*6.1-px*2.3+py*.71);
  }
  cube.update();
  const geo=new T.BufferGeometry();
  for(const name of ['position','normal']){
    const data=cube.geometry.getAttribute(name);
    geo.setAttribute(name,new T.BufferAttribute(new Float32Array(data.array.slice(0,cube.count*3)),3));
  }
  cube.geometry.dispose();
  geo.scale(size.x/2,size.y/2,size.z/2);
  geo.translate(origin.x+size.x/2,origin.y+size.y/2,origin.z+size.z/2);
  return geo;
}

export function mossMaterial(wood:boolean,instanced=false){
  const mat=new T.MeshStandardMaterial({roughness:.93});
  mat.customProgramCacheKey=()=>wood?'yakushima-painted-heartwood':'yakushima-moss-stone';
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 surfacePoint,surfaceNormal;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 wp=vec4(transformed,1.);
      vec3 wn=objectNormal;
      ${instanced?'wp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;':''}
      surfacePoint=(modelMatrix*wp).xyz;surfaceNormal=normalize(mat3(modelMatrix)*wn);`);
    shader.fragmentShader='varying vec3 surfacePoint,surfaceNormal;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      vec3 p=surfacePoint,n=normalize(surfaceNormal);
      float facets=paintNoise(vec2(p.x+.43*p.z,p.y-.18*p.z)*2.);
      float grain=paintNoise(vec2((p.x+.67*p.z)*2.8,p.y*.55)+facets*.54);
      float veil=paintNoise(p.xz*.67+p.y*.23);
      float nap=paintNoise((p.xz+vec2(.4*p.y,-.53*p.y))*13.);
      vec2 grainUV=vec2((p.x+.41*p.z)*10.,p.y*1.25-p.z*.75);
      float twist=paintNoise(grainUV*vec2(.22,.32))*2.1;
      float cuts=paintNoise(grainUV+vec2(twist,0.));
      float ridges=smoothstep(.28,.65,cuts);
      float flecks=paintNoise(p.xz*18.+vec2(p.y*17.,-p.y*12.));
      float cover=smoothstep(-.30,.21,n.y*.85+.36*veil+.22*facets${wood?'- .34-.21*n.x':'-.20'});
      vec3 moss=mix(vec3(.027,.103,.029),vec3(.31,.437,.085),smoothstep(.24,.80,veil*.52+.48*facets));
      moss*=(.66+.36*nap+.20*flecks)*(.83+.26*ridges);
      vec3 base=${wood?'mix(vec3(.087,.030,.017),vec3(.39,.154,.056),smoothstep(.26,.74,grain))':'mix(vec3(.052,.062,.057),vec3(.17,.171,.123),facets)'};
      base*=.44+.70*ridges+.12*flecks;
      diffuseColor.rgb=mix(base,moss,smoothstep(.18,.9,cover+.23*(cuts-.5)));
      vec2 faceUV=abs(n.y)>.72?p.xz:vec2(p.x+.62*p.z,p.y);
      float stipple=paintNoise(faceUV*32.+vec2(nap,veil));
      float tufts=smoothstep(.53,.78,paintNoise(faceUV*8.)*.43+stipple*.57);
      diffuseColor.rgb*=.83+.24*stipple;
      diffuseColor.rgb+=cover*tufts*vec3(.068,.12,.032);
      float brushHeight=.030*cuts+.003*flecks+.004*tufts;

      #include <roughnessmap_fragment>`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 du=dFdx(-vViewPosition),dv=dFdy(-vViewPosition);
      vec3 u=cross(dv,normal),v=cross(normal,du);
      float det=dot(du,u);
      normal=normalize(normal-sign(det)*(dFdx(brushHeight)*u+dFdy(brushHeight)*v)/max(abs(det),.000001));`);
  };
  paintCanopyLight(mat);
  return mat;
}

export const trailX=(z:number)=>.48+.11*z+1.48*Math.sin(z*.24+.30);

export function boardwalk(group:T.Group,ground:(x:number,z:number)=>number,r:Random){
  const wood:number[]=[],colors:number[]=[],indices:number[]=[];
  const tint=new T.Color();
  for(let i=0;i<65;i++){
    const z=7.2-i*.47,x=trailX(z)+(r()-.5)*.11,y=ground(x,z)+.145+(r()-.5)*.045;
    const angle=Math.atan(.11+.355*Math.cos(z*.24+.30))+(r()-.5)*.08;
    const c=Math.cos(angle),s=Math.sin(angle),half=.69+r()*.22;
    const offset=wood.length/3;
    tint.set(['#846f52','#9f8d69','#7c694e','#afa385','#8f8164'][i%5]);
    const end=(r()-.5)*.12;
    for(const level of [-.18,0])for(const [u,v] of [[-half,-.230],[half+end,-.223],[half-.035,.238],[-half-.04,.231]]){
      wood.push(x+c*u+s*v,y+level+u*.028+(v+.2)*.04,z-s*u+c*v);
      const shade=level<0?.68:1;colors.push(tint.r*shade,tint.g*shade,tint.b*shade);
    }
    for(const id of [4,7,5,5,7,6,0,4,1,1,4,5,1,5,2,2,5,6,2,6,3,3,6,7,3,7,0,0,7,4])indices.push(offset+id);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(wood,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,flatShading:true});
  mat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    float fiber=paintNoise(vec2(grovePoint.x*.76,grovePoint.z*25.)+paintNoise(grovePoint.xz*3.)*.27);
    diffuseColor.rgb*=.76+.32*smoothstep(.22,.67,fiber);
    #include <roughnessmap_fragment>`);};
  paintCanopyLight(mat);const mesh=new T.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true;mesh.name='yakushima-timber-walk';group.add(mesh);
}

export function mossyStones(group:T.Group,ground:(x:number,z:number)=>number,r:Random){
  const stones:Parameters<typeof batch>[3]=[];
  for(let i=0;i<750;i++){
    const x=(r()-.5)*(i<320?22:65),z=12-r()*(i<320?24:70),s=.11+1.04*r()**2.8;
    if(Math.abs(x-trailX(z))<1.13+s*.7)continue;
    stones.push({at:[x,ground(x,z)-s*.20,z],size:[s*1.12,s*(.50+r()*.43),s*(.69+r()*.42)],color:'#ffffff',turn:tau*r()});
  }
  const geo=new T.IcosahedronGeometry(1,2),pos=geo.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),v=1+.10*Math.sin(x*4+y*3)*Math.cos(2*z-y)+.04*Math.sin(z*7+x);
    pos.setXYZ(i,x*v+.16*y,Math.min(.73+.10*x,y*v),z*v);
  }
  // The original radial normals keep the hummocks rounded across triangle boundaries.
  const mesh=batch(group,'yakushima-moss-pillows',geo,stones);mesh.material.dispose();mesh.material=mossMaterial(false,true);mesh.castShadow=true;
}
const tau=2*Math.PI;

// Integrate sunlight on parallel eye-facing slices. Opaque trunks and stones
// depth-test against every slice, so light recedes behind the arch on orbit.
export function groveSunlight(group:T.Group){
  const params=new URLSearchParams(location.search);
  if(![null,'original'].includes(params.get('timeOfDay'))||![null,'original'].includes(params.get('weather')))return;
  const p:number[]=[],idx:number[]=[];
  for(let j=0;j<32;j++){
    const d=-23+j*1.37,k=j*4;
    p.push(-24,-19,d,24,-19,d,24,19,d,-24,19,d);
    idx.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(idx);
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`varying vec3 beamPoint;void main(){
      vec3 anchor=vec3(0.,6.,-6.);
      vec3 wp=anchor+position*mat3(viewMatrix);beamPoint=wp;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader:`varying vec3 beamPoint;${brushNoise}
      void main(){
        vec3 p=beamPoint;vec2 q=p.xz+p.y*vec2(.80,-.34);
        float a=exp(-dot((q-vec2(.7,-3.0))*vec2(.78,.44),(q-vec2(.7,-3.0))*vec2(.78,.44)));
        float b=exp(-pow(abs(q.x+.84+.13*q.y)*1.4,2.)-pow(abs(q.y+2.)*.29,2.));
        float c=exp(-pow(abs(q.x-4.1)*1.35,2.)-pow(abs(q.y+8.)*.34,2.));
        float h=smoothstep(.0,1.8,p.y)*(1.-smoothstep(12.,19.,p.y));
        float intensity=(a+b*.56+c*.50)*h*(.36+.64*paintNoise(q*2.3));
        gl_FragColor=vec4(vec3(1.,.76,.40),min(.20,intensity*.23));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const mesh=new T.Mesh(geo,material);mesh.name='yakushima-sun-through-canopy';mesh.frustumCulled=false;mesh.renderOrder=15;group.add(mesh);
}
