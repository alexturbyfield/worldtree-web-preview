import * as T from 'three';
import {randomSource} from '../random';
import {batch,BranchBatch,terrain} from './geometry';
import type {LandmarkProfile} from './registry';

type Instances=Parameters<typeof batch>[3];
type Pocket=[number,number,number,number];
type Point=[number,number,number];

function limestone(site:LandmarkProfile,grain:T.Texture,channels:T.Texture){
  const mat=new T.MeshStandardMaterial({roughness:.91});
  mat.onBeforeCompile=s=>{
    s.uniforms.grainMap={value:grain};s.uniforms.channels={value:channels};
    s.uniforms.chalk={value:new T.Color(site.palette[1])};
    s.uniforms.stone={value:new T.Color(site.palette[0])};
    s.uniforms.patina={value:new T.Color(site.palette[2])};
    s.vertexShader='varying vec3 rockPoint,rockNormal;\n'+s.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nrockPoint=position;rockNormal=normal;');
    s.fragmentShader=`varying vec3 rockPoint,rockNormal;
      uniform sampler2D grainMap,channels;
      uniform vec3 chalk,stone,patina;
      vec3 quarry(vec2 uv){return texture2D(grainMap,uv).rgb;}
      `+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=rockPoint,n=normalize(rockNormal);
        vec3 weight=pow(abs(n),vec3(4.));weight/=max(.0001,dot(weight,vec3(1.)));
        vec2 bend=vec2(.17*sin(p.y*.135+p.z*.18),.21*sin(p.x*.19-p.z*.24));
        vec3 rockX=quarry(vec2(p.z+.087*p.y,-p.y)/vec2(4.2,6.1)+bend*.20);
        vec3 rockY=quarry(p.xz/4.8+bend*.27);
        vec3 rockZ=quarry(vec2(p.x-.068*p.y,-p.y)/vec2(4.5,6.6)-bend*.23);
        float streak=dot(weight,vec3(rockX.b,rockY.b,rockZ.b));
        float grit=dot(weight,vec3(quarry(p.zy*1.02).b,quarry(p.xz*1.17).b,quarry(p.xy*.98).b));
        float minerals=dot(weight,vec3(quarry(p.zy*vec2(.084,.051)).b,
                                      quarry(p.xz*.081).b,quarry(p.xy*vec2(.094,.049)).b));
        vec2 drift=.18*vec2(sin(p.y*.103+p.z*.063),sin(p.x*.059+p.y*.072));
        vec3 rillX=texture2D(channels,vec2(p.z+.097*p.y+drift.x,p.y)/vec2(6.4,10.)).rgb;
        vec3 rillZ=texture2D(channels,vec2(p.x-.065*p.y+drift.y,p.y)/vec2(6.4,10.)).rgb;
        float erosion=.57+.35*minerals;
        float cavities=weight.x*rillX.b+weight.y+weight.z*rillZ.b;
        float exposure=smoothstep(7.,35.,p.y);
        float wash=clamp(-.12+.38*streak+.26*n.y+.25*exposure+.49*minerals,0.,1.);
        diffuseColor.rgb=mix(stone,chalk,wash);
        float stain=smoothstep(.50,.82,minerals+.16*(.5-streak))*(1.-max(0.,n.y));
        diffuseColor.rgb=mix(patina,diffuseColor.rgb,(.44+.56*exposure)*(1.-.39*stain));
        diffuseColor.rgb*=(.59+.78*streak)*(.80+.40*grit)*mix(1.,cavities,.78*erosion);
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // The grain map stores signed slopes in surface space. Mips soften
        // the pores with distance while the sculpt carries the large flutes.
        vec2 gx=rockX.rg*2.-1.,gy=rockY.rg*2.-1.,gz=rockZ.rg*2.-1.;
        vec3 grad=weight.x*vec3(0.,-gx.y,gx.x)+weight.y*vec3(gy.x,0.,gy.y)+weight.z*vec3(gz.x,-gz.y,0.);
        vec2 flutesX=(rillX.rg-.5)*4.,flutesZ=(rillZ.rg-.5)*4.;
        grad=grad*.61+erosion*(weight.x*vec3(0.,flutesX.y,flutesX.x)+weight.z*vec3(flutesZ.x,flutesZ.y,0.));
        normal=normalize(mat3(viewMatrix)*normalize(n-grad+n*dot(grad,n)));
      `);
  };
  return mat;
}

function suspensionBridge(group:T.Group,left:T.Vector3,right:T.Vector3){
  const rope=new BranchBatch(),boards:Instances=[];
  const rail=new T.Color('#dcc4a1'),hangers=new T.Color('#ac9574'),clips=new T.Color('#615547');
  const across=right.clone().sub(left);across.y=0;across.normalize();
  const sideways=new T.Vector3(-across.z,0,across.x);
  const n=Math.ceil(left.distanceTo(right)*3.55);
  const deck=(t:number)=>left.clone().lerp(right,t).add(new T.Vector3(0,-1.5*4*t*(1-t),0));
  for(let i=0;i<=n;i++){
    const t=i/n,p=deck(t);
    boards.push({at:p.toArray(),size:[.235,.085,.88],color:i%3?'#b89c7c':'#c7ad89',turn:-Math.atan2(across.z,across.x)});
    for(const side of [-1,1]){
      const edge=p.clone().addScaledVector(sideways,side*.46),next=deck(Math.min(1,(i+1)/n)).addScaledVector(sideways,side*.46);
      if(i<n){
        rope.add(edge,next,.025,.025,clips);
        rope.add(edge.clone().add(new T.Vector3(0,1.01,0)),next.clone().add(new T.Vector3(0,1.01,0)),.045,.045,rail);
      }
      if(i%4===0||i===n){
        const upper=edge.clone().add(new T.Vector3(0,i===0||i===n?1.22:1.01,0));
        rope.add(edge,upper,i===0||i===n?.08:.018,i===0||i===n?.07:.018,hangers);
      }
    }
  }
  const cables=rope.mount(group);cables.name='tsingy-suspension-bridge-cables';
  batch(group,'tsingy-suspension-bridge-deck',new T.BoxGeometry(),boards).castShadow=true;
}

// Small sprays with folded leaflets keep the light passing through the dry canopy.
function leafSpray(){
  const vertices:number[]=[],normals:number[]=[];
  const rng=randomSource('bemaraha-leaf-spray');
  for(let i=0;i<30;i++){
    const a=rng()*Math.PI*2,r=Math.sqrt(rng()),x=r*Math.cos(a),z=r*Math.sin(a);
    const y=(1-r*r)*.32+rng()*.36,w=.104+rng()*.12;
    const dx=Math.cos(i*2.4)*w,dz=Math.sin(i*2.4)*w;
    const tip=[x+dx*2.2,y+w,z+dz*2.2],base=[x-dx,y-.03,z-dz],fold=[x,y+.05,z];
    const left=[x-dz*.66,y,z+dx*.66],right=[x+dz*.66,y,z-dx*.66];
    vertices.push(...base,...left,...fold,...left,...tip,...fold,...fold,...tip,...right,...base,...fold,...right);
    const normal=new T.Vector3(x,.68,z).normalize();
    for(let j=0;j<12;j++)normals.push(normal.x,normal.y,normal.z);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));return g;
}

function scrub(group:T.Group,pockets:Pocket[],seed:string){
  const rand=randomSource(seed+'|bemaraha-woodland'),wood=new BranchBatch(),leaves:Instances=[];
  const bark=new T.Color('#726045');
  const hues=['#93aa42','#9da138','#bbad38','#7d8844','#9aa74e','#d8a647'];
  for(const [x,y,z,h] of pockets){
    const base=new T.Vector3(x,y,z),knee=base.clone().add(new T.Vector3((rand()-.5)*h*.23,h*.51,(rand()-.5)*h*.23));
    wood.add(base,knee,h*.036,h*.021,bark);
    const tint=hues[Math.floor(rand()*hues.length)],bare=rand()<.23;
    for(let j=0;j<5;j++){
      const a=rand()*6.28,dx=Math.cos(a),dz=Math.sin(a),reach=(.18+rand()*.21)*h;
      const fork=knee.clone().add(new T.Vector3(dx*reach,h*(.24+rand()*.2),dz*reach));
      wood.add(knee,fork,h*.020,h*.009,bark);
      for(let k=0;k<3;k++){
        const b=a+(k-1)*.9,tip=fork.clone().add(new T.Vector3(Math.cos(b)*h*.23,(.11+rand()*.21)*h,Math.sin(b)*h*.23));
        wood.add(fork,tip,h*.008,h*.002,bark);
        if(bare)continue;
        const w=h*(.14+rand()*.18);
        leaves.push({at:tip.toArray(),size:[w,w*.85,w*(.84+rand()*.42)],turn:b,color:tint});
      }
    }
  }
  wood.mount(group).name='dry-deciduous branches rooted in fissures';
  const mesh=batch(group,'seasonal limestone woodland',leafSpray(),leaves);
  mesh.material.side=T.DoubleSide;mesh.castShadow=true;
}

export function tsingyRavine(group:T.Group,site:LandmarkProfile,seed:string,ready:(loaded:boolean)=>void){
  let disposed=false;
  const fallback=()=>{
    if(disposed)return;
    const shelf=terrain(290,170,(x,z)=>30-38*Math.exp(-((x-4*Math.sin(z*.07))**2)/48)+2.8*Math.sin(z*.18+x*.27),
      out=>out.set(site.palette[0]),new T.MeshStandardMaterial({vertexColors:true,roughness:.93}));
    group.add(shelf);ready(false);
  };
  const loader=new T.TextureLoader(),maps:T.Texture[]=[];
  async function texture(file:string){
    const map=await loader.loadAsync('/data/landmarks/'+file);
    if(disposed){map.dispose();return map;}
    map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;maps.push(map);return map;
  }
  async function mount(){
    const [grain,channels]=await Promise.all([texture('tsingy-karst-grain.webp'),texture('tsingy-solution-channels.webp')]);
    if(disposed)return;
    const [{GLTFLoader},{MeshoptDecoder}]=await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),import('three/addons/libs/meshopt_decoder.module.js'),
    ]);
    if(disposed)return;
    const asset=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/data/landmarks/tsingy-limestone.glb');
    const rock=asset.scene.children[0] as T.Mesh<T.BufferGeometry,T.Material>;
    rock.material.dispose();
    if(disposed){rock.geometry.dispose();return;}
    rock.geometry.computeVertexNormals();rock.material=limestone(site,grain,channels);rock.name='rain-carved Bemaraha limestone';
    rock.receiveShadow=rock.castShadow=true;
    const {landing,pockets}=asset.scene.userData as {landing:Point[];pockets:Pocket[]};
    const [left,right]=landing.map(point=>new T.Vector3(...point).add(new T.Vector3(0,.2,0)));
    const ravine=new T.Group();ravine.add(rock);
    suspensionBridge(ravine,left,right);scrub(ravine,pockets,seed);group.add(ravine);ready(true);
  }
  mount().catch(fallback);
  return ()=>{disposed=true;maps.forEach(map=>map.dispose());};
}
