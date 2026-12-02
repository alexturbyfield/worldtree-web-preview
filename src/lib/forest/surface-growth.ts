import {BufferAttribute,BufferGeometry,Color,DoubleSide,Mesh,MeshStandardMaterial,Vector3,type Scene} from 'three';
import type {SceneRecipe} from './recipe';
import {hashSeed,randomSource} from './random';

export const mossRichEcoregions=[169,349,351,359,360,365,563] as const;
export const patchyGrowthBiomes=[1,4,5,9] as const;
export const lichenGrowthBiomes=[6,10,11] as const;

const profiles={
  wet:{moss:.92,lichen:.48},
  lowland:{moss:.65,lichen:.43},
  woodland:{moss:.29,lichen:.30},
  cold:{moss:.31,lichen:.57},
};

export function surfaceGrowthProfile(recipe:SceneRecipe) {
  const eco=recipe.ecoregion;
  if(!eco||!eco.ECO_ID||recipe.sandscape||recipe.habitat==='urban')return;
  const profile=mossRichEcoregions.some(id=>id===eco.ECO_ID)?profiles.wet:
    eco.ECO_ID===364?profiles.lowland:
    patchyGrowthBiomes.some(id=>id===eco.BIOME_NUM)?profiles.woodland:
    lichenGrowthBiomes.some(id=>id===eco.BIOME_NUM)?profiles.cold:undefined;
  return profile&&{...profile,phase:hashSeed(recipe.seed+'|surface-growth')/4294967296*93};
}

type Profile=NonNullable<ReturnType<typeof surfaceGrowthProfile>>;
type Surface='wood'|'ground'|'stone';

/** World-space colonies hold their positions through camera moves, lighting and seasonal changes. */
export function installSurfaceGrowth(material:MeshStandardMaterial,profile:Profile,surface:Surface) {
  const previous=material.onBeforeCompile,cache=material.customProgramCacheKey;
  const wood=surface==='wood',ground=surface==='ground';
  material.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    Object.assign(shader.uniforms,{
      sgCover:{value:profile.moss},sgLichen:{value:profile.lichen},sgPhase:{value:profile.phase},
    });
    const varying='varying vec3 sgWorld;\n'+(wood?'varying float sgHeight;\n':'');
    shader.vertexShader=varying+(wood?'attribute float growthHeight;\n':'')+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec4 sgPosition=vec4(transformed,1.0);
      #ifdef USE_INSTANCING
        sgPosition=instanceMatrix*sgPosition;
      #endif
      sgWorld=(modelMatrix*sgPosition).xyz;
      ${wood?'sgHeight=growthHeight;':''}
    `);
    shader.fragmentShader=varying+`
      uniform float sgCover,sgLichen,sgPhase;
      float sgHash(vec2 p){
        vec3 q=fract(vec3(p.xyx)*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float sgNoise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        vec2 u=f*f*(3.-2.*f);
        return mix(mix(sgHash(i),sgHash(i+vec2(1,0)),u.x),mix(sgHash(i+vec2(0,1)),sgHash(i+1.),u.x),u.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 sgUp=normalize(cross(dFdx(sgWorld),dFdy(sgWorld)));
      float sgTop=abs(sgUp.y);
      vec2 sgP=sgWorld.xz+vec2(sgPhase,-sgPhase*.61);
      ${ground?'':'sgP+=vec2(.73,1.19)*sgWorld.y;'}
      vec2 sgStretch=sgP*${wood?'vec2(2.3,1.25)':ground?'vec2(.83,.91)':'vec2(2.7,3.2)'};
      float sgBroad=sgNoise(sgStretch*.42);
      float sgEdge=sgNoise(sgStretch*2.7);
      float sgFuzz=sgNoise(sgStretch*12.0);
      float sgFine=mix(.5,sgFuzz,1.-smoothstep(.28,1.2,length(fwidth(sgStretch))*12.));
      float sgField=.49*sgBroad+.34*sgEdge+.17*sgFine;
      float sgShelter=${wood?'mix(.28,1.,1.-smoothstep(.6,9.0,sgHeight))+.20*sgTop':ground?'mix(.54,1.,sgTop)':'mix(.25,1.,sgTop)'};
      float sgLimit=${ground?'.80':'.87'}-.43*sgCover*sgShelter;
      float sgMoss=smoothstep(sgLimit-.025,sgLimit+.056,sgField);
      ${ground?`
        // Retain lighter sand and duff between damp forest-floor colonies.
        float sgBare=smoothstep(.32,.53,diffuseColor.r-diffuseColor.b);
        sgMoss*=1.-.38*sgBare;
      `:''}
      vec3 sgCushion=mix(vec3(.048,.080,.020),vec3(.191,.246,.065),smoothstep(.22,.82,.47*sgEdge+.53*sgFine));
      ${ground?'':`
        float sgCluster=sgNoise(sgP*5.7);
        float sgCrust=.57*sgCluster+.43*sgNoise(sgP*24.0);
        float sgLichenLimit=.91-.38*sgLichen;
        float sgIslands=smoothstep(sgLichenLimit,sgLichenLimit+.105,sgCrust)*(1.-sgMoss);
        float sgRim=smoothstep(sgLichenLimit-.035,sgLichenLimit,sgCrust)-smoothstep(sgLichenLimit,sgLichenLimit+.039,sgCrust);
        vec3 sgLichenColor=mix(vec3(.15,.20,.175),vec3(.51,.57,.48),sgFine);
        diffuseColor.rgb*=1.-.18*sgRim*(1.-sgMoss);
        diffuseColor.rgb=mix(diffuseColor.rgb,sgLichenColor,sgIslands*.78);
      `}
      diffuseColor.rgb=mix(diffuseColor.rgb,sgCushion,sgMoss*${ground?'.79':'.92'});
    `);
  };
  material.customProgramCacheKey=()=>cache.call(material)+'|surface-growth-'+surface;
  material.needsUpdate=true;
}

export function bindBarkGrowth(geometry:BufferGeometry,faces:{end:number;treeIndex:number}[],trees:SceneRecipe['trees']) {
  const position=geometry.getAttribute('position');
  const relative=new Float32Array(position.count);
  let start=0;
  for(const {end,treeIndex} of faces){
    const base=trees[treeIndex].position[1];
    for(let i=start;i<end*3;i++)relative[i]=position.getY(i)-base;
    start=end*3;
  }
  geometry.setAttribute('growthHeight',new BufferAttribute(relative,1));
}

type Wood = Pick<SceneRecipe['trees'][number],'model'|'position'|'rotation'>;

/** A single batch of close, hanging moss shoots rooted along existing branches. */
export function branchMoss(woods:Wood[],eye:Vector3,seed:string) {
  const positions:number[]=[],colors:number[]=[];
  const a=new Vector3(),b=new Vector3(),axis=new Vector3(),side=new Vector3(),anchor=new Vector3();
  const green=new Color('#54703b'),tip=new Color('#a0af55'),color=new Color();
  for(const {model,position,rotation} of woods){
    if(Math.hypot(position[0]-eye.x,position[2]-eye.z)>42)continue;
    const random=randomSource(seed+'|branch-moss|'+model.seed);
    const cs=Math.cos(rotation),sn=Math.sin(rotation);
    const toWorld=(p:Vector3,point:readonly number[])=>p.set(
      point[0]*cs-point[2]*sn+position[0],point[1]+position[1],point[0]*sn+point[2]*cs+position[2]);
    let patches=0;
    for(const segment of model.segments){
      if(!segment.depth||segment.depth>2||segment.r0<.06||segment.a[1]>11||patches>=8)continue;
      toWorld(a,segment.a);toWorld(b,segment.b);axis.subVectors(b,a);
      const length=axis.length();
      if(length<.35||Math.abs(axis.y)>.57*length||random()>.34)continue;
      side.set(-axis.z,0,axis.x).normalize();axis.normalize();patches++;
      for(let shoot=0;shoot<17;shoot++){
        const along=.12+random()*.72,radius=segment.r0+(segment.r1-segment.r0)*along;
        anchor.copy(a).lerp(b,along).addScaledVector(side,(random()-.5)*radius*1.15);
        anchor.y-=radius*.8;
        const fall=(.14+random()*.40)*Math.min(1.38,.8+radius);
        const lean=(random()-.5)*.27;
        const angle=random()*Math.PI,dx=Math.cos(angle),dz=Math.sin(angle);
        for(let sprig=0;sprig<6;sprig++){
          const t=sprig/6,y=anchor.y-fall*t,x=anchor.x+axis.x*lean*t*t,z=anchor.z+axis.z*lean*t*t;
          const width=(.014+.048*(1-t))*(sprig%2?1:-1),drop=fall*.25;
          positions.push(x,y,z,x+dx*width,y-drop*.63,z+dz*width,x+axis.x*lean*.15,y-drop,z+axis.z*lean*.15);
          color.copy(green).lerp(tip,random()*.42+t*.28);
          for(const scale of [.66,1.12,.91])colors.push(color.r*scale,color.g*scale,color.b*scale);
        }
      }
    }
  }
  if(!positions.length)return;
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(positions),3));
  geometry.setAttribute('color',new BufferAttribute(new Float32Array(colors),3));
  geometry.computeVertexNormals();
  const mesh=new Mesh(geometry,new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:1}));
  mesh.name='branch-moss-shoots';mesh.receiveShadow=true;
  return mesh;
}

export function mountTerrainGrowth(scene:Scene,profile:Profile) {
  const materials=new Map<MeshStandardMaterial,Surface>();
  scene.traverseVisible(object=>{
    const mesh=object as Mesh;
    if(!mesh.isMesh||Array.isArray(mesh.material))return;
    const material=mesh.material as MeshStandardMaterial;
    if(!material.isMeshStandardMaterial||material.transparent)return;
    if(/terrain|substrate|rootbanks|alluvial-fan/.test(mesh.name)||
      (!mesh.name&&mesh.geometry.type==='PlaneGeometry'&&mesh.receiveShadow)){
      materials.set(material,'ground');
    }else if(/stone|boulder|(^|-)rocks?($|-)/.test(mesh.name)){
      if(!materials.has(material))materials.set(material,'stone');
    }
  });
  for(const [material,surface] of materials)installSurfaceGrowth(material,profile,surface);
  scene.userData.surfaceGrowth={moss:profile.moss,lichen:profile.lichen,terrainMaterials:materials.size,
    branchVertices:(scene.getObjectByName('branch-moss-shoots') as Mesh|undefined)?.geometry.getAttribute('position').count??0};
}
