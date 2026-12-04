import * as T from 'three';
import type {LandmarkProfile} from './registry';

const atmosphere=`
uniform vec3 zenith, horizon, cloudTint;
uniform float cloudCover, dawn, salarDaylight, thermalDaylight;
float skyHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float skyNoise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(skyHash(i),skyHash(i+vec2(1,0)),u.x),mix(skyHash(i+vec2(0,1)),skyHash(i+1.),u.x),u.y);
}
float skyFbm(vec2 p){
 return .53*skyNoise(p)+.25*skyNoise(p*2.03)+.13*skyNoise(p*4.13)+.06*skyNoise(p*8.27)+.03*skyNoise(p*16.41);
}
vec3 salarClouds(vec3 ray,float h,vec3 sky){
 vec2 p=ray.xz/(h+.29)*vec2(1.58,1.91)+vec2(1.9,3.7);
 vec2 warp=vec2(skyFbm(p*.52+4.1),skyFbm(p*.57-8.2))-.5;
 vec2 cloudUV=p+warp*.82;
 float billow=skyFbm(cloudUV);
 float eddies=skyFbm(cloudUV*2.6+6.1);
 float volume=mix(billow,eddies,.21);
 float layer=smoothstep(.37,.55,volume)*smoothstep(.001,.044,h);
 float back=skyFbm(cloudUV+vec2(.26,-.18));
 float ridge=clamp(.47+(volume-back)*2.5+(eddies-.5)*.32,.08,1.);
 vec3 cloud=mix(cloudTint*vec3(.36,.47,.63),cloudTint,smoothstep(.13,.80,ridge));
 float horizonMist=1.-smoothstep(.00,.061,h);
 return mix(mix(sky,cloud,layer*.98),horizon,horizonMist*.55);
}
vec3 paintSky(vec3 ray){
 float h=max(0.,ray.y);
 float gradient=pow(clamp(h*2.75,0.,1.),.55);
 vec3 color=mix(horizon,zenith,gradient);
 if(salarDaylight>.5)return salarClouds(ray,h,color);
 if(thermalDaylight>.5){
   vec3 sunward=normalize(vec3(-.55,.31,-1.));
   float glow=pow(max(dot(ray,sunward),0.),13.);
   vec3 haze=mix(horizon,zenith,smoothstep(.0,.22,h)*.95);
   return mix(haze,cloudTint,glow*.86)+vec3(.11,.052,.018)*pow(glow,7.);
 }
 vec2 p=ray.xz/(h+.115)*vec2(1.5,2.0)+vec2(2.1,4.0);
 float n=skyFbm(p*.76);
 float layer=smoothstep(.61-cloudCover*.21,.74-cloudCover*.20,n);
 float high=skyFbm(p*vec2(.77,1.6)+7.6);
 layer=max(layer,smoothstep(.61,.79,high)*.32*cloudCover);
 float tint=smoothstep(.50,.85,n);
 vec3 shadedCloud=mix(cloudTint*vec3(.57,.65,.74),cloudTint,tint);
 color=mix(color,shadedCloud,layer*smoothstep(.015,.085,h)*cloudCover);
 float toSun=max(0.,dot(ray,normalize(vec3(.29,.025,-1.))));
 color=mix(color,cloudTint,pow(toSun,16.)*dawn*.65);
 color+=vec3(1.,.66,.32)*pow(toSun,420.)*dawn*.55;
 return color;
}`;
const skyVert=`
 varying vec3 direction;
 void main(){direction=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}
`;
function uniforms(site:LandmarkProfile){
  const time=new URLSearchParams(location.search).get('timeOfDay');
  const salar=site.family==='salar';
  const colors=salar&&time==='moonlight'?['#071b3a','#31517a','#9fb6d8']:
    salar&&time==='sunset'?['#765b96','#e39c6e','#ffd2a4']:site.sky;
  return {zenith:{value:new T.Color(colors[0])},horizon:{value:new T.Color(colors[1])},cloudTint:{value:new T.Color(colors[2])},
    cloudCover:{value:({slot:.08,ice:.24,thermal:.35,sequoia:.24,brine:.14,canyon:.13,plateau:.49,pillars:.79,pan:.13,fjord:.82,salar:.72,dunelakes:.09,folds:.20,razor:.58,buttes:.085,hills:.63,volcanic:.53,avenue:.29,rainwoods:.72,patagonia:.62,pools:.42,basalt:.73,tepui:.59,flutes:.54})[site.family]},
    thermalDaylight:{value:site.id==='pamukkale'?1:0},dawn:{value:salar&&time==='sunset'?1:0},salarDaylight:{value:salar&&time!=='moonlight'&&time!=='sunset'?1:0}};
}

export function mountLandmarkSky(group:T.Group,site:LandmarkProfile){
  const shader=new T.ShaderMaterial({uniforms:{...uniforms(site),skyRadiance:{value:site.family==='ice'?8:1}},vertexShader:skyVert,side:T.BackSide,depthWrite:false,toneMapped:false,
    fragmentShader:`${atmosphere}
    varying vec3 direction;uniform float skyRadiance;
    void main(){gl_FragColor=vec4(skyRadiance*paintSky(normalize(direction)),1.);
     #include <colorspace_fragment>
    }`});
  const sky=new T.Mesh(new T.BoxGeometry(2,2,2),shader);
  sky.renderOrder=-9000;sky.frustumCulled=false;sky.name='landmark-sky';group.add(sky);return sky;
}

// Shallow brine refracts toward the salt bed and reflects the same sky as the backdrop.
export function saltMirror(group:T.Group,site:LandmarkProfile){
  const material=new T.ShaderMaterial({uniforms:uniforms(site),toneMapped:false,
    vertexShader:`varying vec3 waterPoint;void main(){waterPoint=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(waterPoint,1.);}`,
    fragmentShader:`${atmosphere}
    varying vec3 waterPoint;
    vec3 submergedSalt(vec2 p,float footprint){
      const float spacing=.8660254;
      vec2 q=p*1.48+(vec2(skyNoise(p*4.6),skyNoise(p*5.2+2.8))-.5)*.10;
      vec2 base=floor(q/vec2(1.,spacing));
      float a=9.,b=9.,panel=0.;
      vec2 first=vec2(0.),second=vec2(0.);
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
        vec2 cell=base+vec2(float(i),float(j));
        float hash=skyHash(cell+3.7);
        vec2 jitter=(vec2(hash,skyHash(cell-7.1))-.5)*.42;
        vec2 center=vec2(cell.x+.5*mod(cell.y,2.),cell.y*spacing)+jitter;
        vec2 delta=center-q;
        float d=dot(delta,delta);
        if(d<a){b=a;second=first;a=d;first=delta;panel=hash;}
        else if(d<b){b=d;second=delta;}
      }
      float seam=(b-a)/max(2.*length(second-first),.35);
      float detail=1.-smoothstep(.22,.72,footprint);
      float rim=1.-smoothstep(.018,.073+footprint*.13,seam);
      float fissure=1.-smoothstep(.007,.028+footprint*.07,seam);
      float coarse=skyNoise(p*9.1);
      float crystalLOD=1.-smoothstep(.052,.21,footprint);
      float crystal=(skyNoise(p*56.)-.5)*crystalLOD;
      vec3 chalk=mix(vec3(.335,.375,.402),vec3(.53,.557,.56),.28+.38*panel+.22*coarse);
      chalk+=(coarse-.5)*.079+crystal*.105;
      chalk+=rim*detail*mix(.052,.161,smoothstep(.15,.74,coarse));
      chalk-=fissure*detail*mix(.06,.145,coarse);
      return chalk;
    }
    void main(){
      vec2 p=waterPoint.xz;
      vec3 ray=normalize(waterPoint-cameraPosition);
      float range=length(waterPoint-cameraPosition);
      float local=1.-smoothstep(5.,53.,range);
      vec2 ripple=vec2(sin(p.x*2.1+p.y*.68),sin(p.y*3.2-p.x*.52));
      vec3 normal=normalize(vec3(ripple.x*.0015*local,1.,ripple.y*.0013*local));
      vec3 glass=paintSky(reflect(ray,normal));
      float cosEye=clamp(dot(-ray,normal),0.,1.);
      float reflectance=.22+.78*pow(1.-cosEye,4.5);
      reflectance=max(reflectance,mix(.22,.995,smoothstep(4.2,28.,range)));
      vec3 bent=refract(ray,normal,1./1.333);
      vec2 bed=p+bent.xz*(.026/max(-bent.y,.08));
      float footprint=length(fwidth(bed));
      vec3 salt=vec3(.42,.46,.48);
      if(reflectance<.99)salt=submergedSalt(bed,footprint);
      if(salarDaylight<.5)salt*=mix(zenith,horizon,.64)*1.15;
      vec3 color=mix(salt,glass*vec3(.84,.88,.92),reflectance);
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`});
  for(const [span,steps,level] of [[52000,32,-.018],[1200,44,0]]){
    const plane=new T.Mesh(new T.PlaneGeometry(span,span,steps,steps),material);
    plane.rotation.x=-Math.PI/2;plane.position.y=level;plane.name='landmark-salar-mirror';group.add(plane);
  }
}
