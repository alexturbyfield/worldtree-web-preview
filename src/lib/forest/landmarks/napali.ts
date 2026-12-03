import * as T from 'three';
import {blueWater} from './water-scenes';

// East and south from 22.163 N, 159.655 W. One scene unit represents ten metres.
const span=1200;
const coastNoise=`
float coastHash(vec2 p){return fract(sin(dot(p,vec2(91.7,173.3)))*24631.74);}
float brush(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(coastHash(i),coastHash(i+vec2(1.,0.)),f.x),
    mix(coastHash(i+vec2(0.,1.)),coastHash(i+1.),f.x),f.y);
}
`;

function cliffMaterial(facets:T.Texture){
  const m=new T.MeshStandardMaterial({roughness:.95});
  m.onBeforeCompile=s=>{
    s.uniforms.facetMap={value:facets};
    s.vertexShader='attribute float convexity; varying float ridge; varying vec3 lavaPoint,face;\n'+s.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nridge=convexity;lavaPoint=position;face=normal;');
    s.fragmentShader='uniform sampler2D facetMap; varying float ridge; varying vec3 lavaPoint,face;\n'+coastNoise+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=lavaPoint,n=normalize(face);
      vec2 ground=p.xz;
      vec2 uv=(ground+vec2(150.,510.))/vec2(570.,720.);
      vec2 edge=min(uv,1.-uv);
      float coverage=smoothstep(.0,.009,min(edge.x,edge.y));
      vec3 measured=texture2D(facetMap,(uv*vec2(1425.,1800.)+.5)/vec2(1426.,1801.)).rgb;
      vec2 sides=measured.rg*2.-1.;
      vec3 facet=normalize(vec3(sides.x,sqrt(max(.003,1.-dot(sides,sides))),sides.y));
      vec3 wall=normalize(mix(n,facet,coverage*.93));
      float crag=mix(ridge,measured.b,.77*coverage);
      float broad=brush(ground*.056+.82*brush(ground*.08));
      float grain=brush(ground*vec2(1.1,1.34)+p.y*.24);
      float steep=1.-clamp(wall.y,0.,1.);
      float warm=smoothstep(.28,.86,broad+.29*max(0.,wall.x)+.22*ridge);
      float exposure=smoothstep(.27,.57,steep+.16*(crag-.42)+.11*(grain-.5));
      vec3 grass=mix(vec3(.076,.168,.050),vec3(.28,.304,.097),warm);
      vec3 stone=mix(vec3(.149,.106,.088),vec3(.320,.227,.137),warm*.74+.26*grain);
      float iron=(1.-smoothstep(11.,38.,p.y))*smoothstep(.42,.75,warm+ridge*.20);
      stone=mix(stone,vec3(.32,.091,.041),iron*.89);
      float shrub=brush(ground*.91+brush(ground*.18)*2.);
      vec3 thicket=mix(vec3(.032,.092,.045),vec3(.148,.215,.064),smoothstep(.22,.80,shrub));
      grass=mix(grass,thicket,(1.-smoothstep(.29,.65,ridge))*(1.-smoothstep(.24,.57,steep))*.88);
      float lowSpur=(1.-smoothstep(13.,41.,p.y))*smoothstep(.37,.71,crag+steep*.37);
      grass=mix(grass,vec3(.312,.105,.049),lowSpur*smoothstep(.35,.75,broad+grain*.14)*.82);
      vec3 bank=mix(grass,stone,exposure)*(.82+.23*grain+.09*shrub);
      float beach=(1.-smoothstep(.48,1.5,p.y))*(1.-smoothstep(.08,.30,steep));
      diffuseColor.rgb=mix(bank,vec3(.49,.374,.203)*(.90+.13*grain),beach);
      diffuseColor.rgb*=mix(.72,1.09,smoothstep(.08,.74,ridge*.6+crag*.4));
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize(mat3(viewMatrix)*wall);`);
  };
  return m;
}

function buildCoast(group:T.Group,image:HTMLImageElement,facets:T.Texture,performance:boolean){
  const n=image.naturalWidth,canvas=document.createElement('canvas');
  if(n!==801||n!==image.naturalHeight)throw new Error('Unexpected Nā Pali elevation tile size');
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d')!;
  ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,n,n).data;
  const height=(x:number,z:number)=>{
    const i=4*(Math.max(0,Math.min(n-1,z))*n+Math.max(0,Math.min(n-1,x)));
    return (pixels[i]*256+pixels[i+1])*.01;
  };
  const step=performance?2:1,count=(n-1)/step+1;
  const positions=new Float32Array(count*count*3),crests=new Float32Array(count*count),indices:number[]=[];
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
    const x=i*step,z=j*step,k=j*count+i,h=height(x,z);
    const mean=(height(x-5,z)+height(x+5,z)+height(x,z-5)+height(x,z+5))*.25;
    const relief=h-mean;
    positions[k*3]=(x/(n-1)-.5)*span;
    positions[k*3+1]=h>.17?h+T.MathUtils.clamp(relief*.13,-.9,.9):-1.05;
    positions[k*3+2]=(z/(n-1)-.5)*span;
    crests[k]=T.MathUtils.clamp(.50+relief*.082,0,1);
    if(!i||!j)continue;
    if(h<.17&&height(x-step,z)<.17&&height(x,z-step)<.17&&height(x-step,z-step)<.17)continue;
    const nw=k-count-1,ne=k-count,sw=k-1;
    // Split each cell along the closer elevation pair to preserve narrow divides.
    if(Math.abs(height(x-step,z-step)-h)<Math.abs(height(x,z-step)-height(x-step,z)))
      indices.push(nw,sw,k,nw,k,ne);
    else indices.push(nw,sw,ne,sw,k,ne);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('convexity',new T.BufferAttribute(crests,1));
  geo.setIndex(indices);geo.computeVertexNormals();
  const cliffs=new T.Mesh(geo,cliffMaterial(facets));cliffs.name='Kalalau valley and coastal pali';cliffs.castShadow=cliffs.receiveShadow=true;group.add(cliffs);

  const shore=new T.Texture(image);shore.flipY=false;shore.generateMipmaps=false;shore.minFilter=shore.magFilter=T.LinearFilter;shore.needsUpdate=true;
  const ocean=blueWater(group,14500,.02,out=>out.setRGB(1,1,1),2);
  const oceanMat=ocean.material as T.MeshStandardMaterial;
  const original=oceanMat.onBeforeCompile;
  oceanMat.customProgramCacheKey=()=>'napali-pacific-swell';
  oceanMat.roughness=.65;oceanMat.metalness=.04;
  oceanMat.onBeforeCompile=function(s,r){
    original.call(this,s,r);s.uniforms.coastDistance={value:shore};
    s.fragmentShader='uniform sampler2D coastDistance;\n'+coastNoise+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      vec2 flow=ripplePoint.xz;
      vec2 uv=(flow/1200.+.5)*(800./801.)+.5/801.;
      float inside=step(0.,min(uv.x,uv.y))*step(max(uv.x,uv.y),1.);
      float dist=mix(76.5,texture2D(coastDistance,uv).b*76.5,inside);
      float wind=brush(flow*vec2(.10,.24))+brush(flow*vec2(.36,.92))*.38;
      float shelf=1.-smoothstep(1.,29.,dist+wind*2.);
      float swell=sin(flow.y*.62+flow.x*.13+wind*1.8+landmarkWaterTime*.34);
      vec3 sea=mix(vec3(.026,.116,.239),vec3(.029,.316,.340),shelf);
      sea*=.87+.23*wind+.055*swell;
      float glancing=1.-clamp(normalize(cameraPosition-ripplePoint).y,0.,1.);
      sea+=vec3(.016,.038,.067)*glancing;
      float breaker=dist+wind*1.8;
      float lace=(1.-smoothstep(.65,2.85,abs(breaker-2.2)))+.40*(1.-smoothstep(.25,1.25,abs(breaker-5.3)));
      diffuseColor.rgb=mix(sea,vec3(.75,.89,.78),clamp(lace*(.59+.30*wind),0.,.92));
      #include <roughnessmap_fragment>`);
  };
  return ()=>{shore.dispose();facets.dispose();};
}

export function mountNapali(group:T.Group,performance:boolean,ready:(loaded:boolean)=>void,fallback:()=>void){
  let disposed=false,release:(()=>void)|undefined;
  const loader=new T.ImageLoader();
  Promise.all([loader.loadAsync('/data/landmarks/napali-terrain.png'),loader.loadAsync('/data/landmarks/napali-facets.png')]).then(([height,detail])=>{
    if(disposed)return;
    const facets=new T.Texture(detail);facets.flipY=false;facets.anisotropy=4;facets.needsUpdate=true;
    release=buildCoast(group,height,facets,performance);ready(true);
  }).catch(()=>{if(!disposed){fallback();ready(false);}});
  return ()=>{disposed=true;release?.();};
}
