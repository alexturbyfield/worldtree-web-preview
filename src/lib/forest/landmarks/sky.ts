import * as T from 'three';
import type {LandmarkProfile} from './registry';

const atmosphere=`
uniform vec3 zenith, horizon, cloudTint;
uniform float cloudCover, dawn;
float skyHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float skyNoise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(skyHash(i),skyHash(i+vec2(1,0)),u.x),mix(skyHash(i+vec2(0,1)),skyHash(i+1.),u.x),u.y);
}
float skyFbm(vec2 p){
 return .53*skyNoise(p)+.25*skyNoise(p*2.03)+.13*skyNoise(p*4.13)+.06*skyNoise(p*8.27)+.03*skyNoise(p*16.41);
}
vec3 paintSky(vec3 ray){
 float h=max(0.,ray.y);
 float gradient=pow(clamp(h*2.75,0.,1.),.55);
 vec3 color=mix(horizon,zenith,gradient);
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
  const colors=site.family==='salar'&&time==='moonlight'?['#071b3a','#31517a','#9fb6d8']:
    site.family==='salar'&&time==='sunset'?['#765b96','#e39c6e','#ffd2a4']:site.sky;
  return {zenith:{value:new T.Color(colors[0])},horizon:{value:new T.Color(colors[1])},cloudTint:{value:new T.Color(colors[2])},
    cloudCover:{value:({plateau:.49,pillars:.79,pan:.13,fjord:.82,salar:.72,dunelakes:.64,folds:.36,razor:.58,buttes:.36,hills:.63,volcanic:.53,avenue:.29,rainwoods:.72,patagonia:.62,pools:.42,basalt:.73,tepui:.59,flutes:.54})[site.family]},dawn:{value:site.family==='salar'&&time!=='moonlight'?1:0}};
}

export function mountLandmarkSky(group:T.Group,site:LandmarkProfile){
  const shader=new T.ShaderMaterial({uniforms:uniforms(site),vertexShader:skyVert,side:T.BackSide,depthWrite:false,toneMapped:false,
    fragmentShader:`${atmosphere}
    varying vec3 direction;
    void main(){gl_FragColor=vec4(paintSky(normalize(direction)),1.);
     #include <colorspace_fragment>
    }`});
  const sky=new T.Mesh(new T.BoxGeometry(2,2,2),shader);
  sky.renderOrder=-9000;sky.frustumCulled=false;sky.name='landmark-sky';group.add(sky);return sky;
}

// Horizontal mirror film on a real 3D plane. The reflected ray uses the same
// procedural sky function as the atmosphere and changes with observer position.
export function saltMirror(group:T.Group,site:LandmarkProfile){
  const material=new T.ShaderMaterial({uniforms:uniforms(site),toneMapped:false,
    vertexShader:`varying vec3 waterPoint;void main(){waterPoint=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(waterPoint,1.);}`,
    fragmentShader:`${atmosphere}
    varying vec3 waterPoint;
    void main(){
      vec2 p=waterPoint.xz;
      vec3 ray=normalize(waterPoint-cameraPosition);
      float near=1.-smoothstep(8.,78.,distance(cameraPosition,waterPoint));
      vec2 ripple=vec2(sin(p.x*3.6+p.y*.41),sin(p.y*3.9-p.x*.52));
      ray.y=-ray.y+near*.0008*ripple.x;
      ray.x+=ripple.y*near*.0018;
      vec3 glass=paintSky(normalize(ray));
      vec3 salt=vec3(.32,.31,.29);
      float grains=skyNoise(p*41.);
      float dry=near*smoothstep(.57,.86,skyNoise(p*.88));
      vec3 color=mix(glass*.82,salt,near*.16+dry*.24)+near*(grains-.5)*.016;
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`});
  for(const [span,steps,level] of [[52000,32,-.018],[1200,44,0]]){
    const plane=new T.Mesh(new T.PlaneGeometry(span,span,steps,steps),material);
    plane.rotation.x=-Math.PI/2;plane.position.y=level;plane.name='landmark-salar-mirror';group.add(plane);
  }
}
