import * as T from 'three';
import {BranchBatch,type Point} from './geometry';
import {mountForestCanopy,type ForestCrown} from './forest-canopy';
import {randomSource} from '../random';

// Coordinates are UTM east/south from the photographic GPS position, in tens of metres.
// Separate normal fields retain the 1 m lidar face at the overlook and 3DEP relief across the gorge.
function canyonStone(faces:T.Texture,rim:T.Texture,pigment:T.Texture,grain:T.Texture,beds:T.Texture,horizon:T.Texture,morning:boolean){
  const material=new T.MeshStandardMaterial({roughness:.96});
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{faces:{value:faces},rim:{value:rim},pigment:{value:pigment},grain:{value:grain},beds:{value:beds},horizon:{value:horizon},morning:{value:morning?1:0}});
    s.vertexShader='varying vec3 canyonPoint,canyonNormal;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncanyonPoint=position;canyonNormal=normal;');
    s.fragmentShader=`varying vec3 canyonPoint,canyonNormal;
      uniform sampler2D faces,rim,pigment,grain,beds,horizon;
      uniform float morning;
      vec3 decodeFace(vec2 rg){vec2 side=rg*2.-1.;return normalize(vec3(side.x,sqrt(max(.001,1.-dot(side,side))),side.y));}
      `+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=canyonPoint;
        vec2 uv=(p.xz+vec2(2000.,3200.))/vec2(4200.,3600.);
        vec2 nearUV=(p.xz+vec2(55.,225.))/vec2(150.,270.);
        vec2 edge=min(nearUV,1.-nearUV);
        float local=smoothstep(0.,.025,min(edge.x,edge.y));
        vec3 relief=mix(texture2D(faces,uv).rgb,texture2D(rim,nearUV).rgb,local);
        vec3 surface=decodeFace(relief.rg);
        vec2 margin=min(uv,1.-uv);
        float surveyed=smoothstep(0.,.002,min(margin.x,margin.y));
        vec3 wall=normalize(mix(normalize(canyonNormal),surface,.82*surveyed));
        vec3 mapped=texture2D(pigment,uv).rgb;
        float lum=dot(mapped,vec3(.26,.56,.18));
        float datum=p.y*10.+1000.+p.z*.18+p.x*.037;
        // Approximate thicknesses of the slope- and cliff-forming units, with
        // a gradual regional dip. The relief itself comes from the surveys.
        vec3 rock=mix(vec3(.066,.052,.076),vec3(.18,.178,.15),smoothstep(860.,1020.,datum));
        rock=mix(rock,vec3(.34,.154,.123),smoothstep(1185.,1225.,datum));
        rock=mix(rock,vec3(.369,.099,.067),smoothstep(1420.,1442.,datum));
        rock=mix(rock,vec3(.48,.185,.131),smoothstep(1595.,1608.,datum));
        rock=mix(rock,vec3(.34,.12,.098),smoothstep(1790.,1812.,datum));
        rock=mix(rock,vec3(.62,.49,.388),smoothstep(1898.,1911.,datum));
        rock=mix(rock,vec3(.49,.329,.195),smoothstep(2019.,2034.,datum));
        rock=mix(rock,vec3(.53,.46,.352),smoothstep(2075.,2091.,datum));
        float rust=clamp((mapped.r-mapped.b)*2.2,0.,.6);
        rock=mix(rock,mapped*vec3(1.03,.95,1.06),mix(.72,.40,local));
        float meanLum=dot(texture2D(pigment,uv,4.).rgb,vec3(.26,.56,.18));
        float gravel=clamp((lum+.018)/(meanLum+.018),.52,1.55);
        float wash=clamp(lum*3.1+.14,.31,1.15)*mix(gravel,1.,local);
        float cover=smoothstep(.6,.97,wall.y)*(1.-smoothstep(.09,.23,lum))*(1.-rust);
        rock=mix(rock,vec3(.115,.135,.078),cover*.80);
        // Bring out iron-bearing beds in the diffuse pigment. Pale limestone
        // keeps its chalky highlights and vegetation keeps its own hue.
        float redBeds=smoothstep(1110.,1300.,datum)*(1.-smoothstep(1860.,1950.,datum))*(1.-cover);
        float luminance=dot(rock,vec3(.2126,.7152,.0722));
        rock=max(vec3(.005),mix(vec3(luminance),rock,1.09+.29*redBeds));
        vec3 w=pow(abs(wall),vec3(3.));w/=max(.001,w.x+w.y+w.z);
        vec3 chipX=texture2D(grain,vec2(p.z*.91,-p.y*1.6)).rgb;
        vec3 chipZ=texture2D(grain,vec2(p.x*.85,-p.y*1.6)).rgb;
        vec3 chipY=texture2D(grain,p.xz*1.4).rgb;
        float chip=dot(w,vec3(chipX.b,chipY.b,chipZ.b));
        // Metric triplanar mapping keeps close pitting, larger joints and
        // fluted faces legible at different ranges as the viewer moves.
        vec3 bedX=texture2D(beds,vec2(p.z*.033,-p.y*.11)+.025*sin(p.xy*.13)).rgb;
        vec3 bedZ=texture2D(beds,vec2(p.x*.039,-p.y*.11)+.029*sin(p.zy*.15)).rgb;
        float exposure=1.-smoothstep(.42,.92,wall.y);
        float flutes=mix(bedX.b,bedZ.b,w.z/max(.001,w.x+w.z));
        vec3 rimX=texture2D(grain,vec2(p.z*.28,-p.y*.39)+.065*sin(p.xy*.64)).rgb;
        vec3 rimZ=texture2D(grain,vec2(p.x*.26,-p.y*.39)+.054*sin(p.zy*.71)).rgb;
        float rind=mix(rimX.b,rimZ.b,w.z/max(.001,w.x+w.z));
        float gash=abs(sin(datum*.47+.18*sin((p.x*.66+p.z*.75)*1.7))+.34*sin(datum*1.30));
        float parting=(1.-smoothstep(.012,.116,gash))*(1.-smoothstep(.16,1.,fwidth(datum)*.47));
        float cavity=mix(.35,1.05,relief.b);
        float surfaceDetail=(.66+.64*chip)*mix(1.,.40+1.17*rind,exposure*.90);
        float outcrop=mix(1.,.30+1.35*flutes,exposure*(.88-.55*local));
        vec3 contour=texture2D(horizon,uv).rgb;
        float shadow=smoothstep(.29,.43,contour.r)*morning*surveyed*(1.-local);
        float folds=(.70+.51*contour.g)*(.83+.33*contour.b);
        vec3 shade=mix(vec3(1.),vec3(.217,.32,.56),shadow);
        float debris=mix(1.,.75+.46*flutes,(1.-local)*(1.-exposure));
        diffuseColor.rgb=rock*shade*wash*cavity*surfaceDetail*outcrop*debris*
          mix(folds,1.,local)*(1.-parting*exposure*.25);
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 g=w.x*vec3(0.,-.5+chipX.g,.5-chipX.r)+w.z*vec3(.5-chipZ.r,-.5+chipZ.g,0.)+w.y*vec3(.5-chipY.r,0.,.5-chipY.g);
        normal=normalize(mat3(viewMatrix)*normalize(wall+2.15*(g-wall*dot(g,wall))+exposure*vec3((.5-bedZ.r)*w.z,0.,(.5-bedX.r)*w.x)*.75));
      `);
  };
  return material;
}

function rimWoodland(group:T.Group,locations:Point[],seed:string){
  const rng=randomSource(seed+'-south-rim'),branches=new BranchBatch(),near:ForestCrown[]=[],far:ForestCrown[]=[];
  const bark=new T.Color('#665746');
  for(const xyz of locations){
    const foot=new T.Vector3(...xyz),h=.14+.43*rng()**1.4;
    const fork=foot.clone().add(new T.Vector3((rng()-.5)*h*.24,h*.45,(rng()-.5)*h*.24));
    branches.add(foot,fork,h*.047,h*.026,bark);
    const crowns=Math.hypot(foot.x+.5,foot.z)<13?near:far;
    for(let k=0;k<8;k++){
      const a=k*2.4+rng()*.4,reach=h*(.18+.31*rng()),width=h*(.17+.16*rng());
      const tip=fork.clone().add(new T.Vector3(Math.cos(a)*reach,h*(.15+rng()*.35),Math.sin(a)*reach));
      branches.add(fork,tip,h*.021,h*.007,bark);
      crowns.push({at:tip.toArray(),size:[width,width*.83,width*.98],turn:a,color:['#384b35','#516443','#65704b','#47543b'][k%4]});
    }
  }
  branches.mount(group);
  return mountForestCanopy(group,near,far,seed,false,false,'mather-rim');
}

export function mountGrandCanyon(group:T.Group,seed:string,morning:boolean,ready:(loaded:boolean)=>void){
  const maps:T.Texture[]=[];
  let disposed=false;
  let woodland:ReturnType<typeof rimWoodland>|undefined;
  async function texture(name:string){
    const map=await new T.TextureLoader().loadAsync('/data/landmarks/grand-canyon-'+name+'.webp');
    if(disposed){map.dispose();return map;}
    maps.push(map);map.flipY=false;
    if(name==='color')map.colorSpace=T.SRGBColorSpace;
    if(name==='grain'||name==='beds'){map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;}
    return map;
  }
  async function mount(){
    const [{GLTFLoader},{MeshoptDecoder}]=await Promise.all([import('three/addons/loaders/GLTFLoader.js'),import('three/addons/libs/meshopt_decoder.module.js')]);
    if(disposed)return;
    const [asset,maps]=await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/data/landmarks/grand-canyon.glb'),
      Promise.all([texture('faces'),texture('rim'),texture('color'),texture('grain'),texture('beds'),texture('horizon')])]);
    const mesh=asset.scene.children[0] as T.Mesh<T.BufferGeometry,T.Material>;
    mesh.material.dispose();
    if(disposed){mesh.geometry.dispose();return;}
    mesh.geometry.computeVertexNormals();mesh.material=canyonStone(maps[0],maps[1],maps[2],maps[3],maps[4],maps[5],morning);
    mesh.name='Mather Point and Bright Angel Canyon';mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);woodland=rimWoodland(group,asset.scene.userData.woodland,seed);ready(true);
  }
  mount().catch(()=>{if(!disposed)ready(false);});
  return ()=>{disposed=true;woodland?.dispose();maps.forEach(map=>map.dispose());};
}
