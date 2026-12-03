import * as T from 'three';
import {randomSource} from '../random';
import {batch,terrain,earthMaterial,smooth,type Point} from './geometry';
import {blueWater,waterfall} from './water-scenes';
import {mountPatagonianLake} from './plitvice-water';
import type {LandmarkProfile} from './registry';

type Instances=Parameters<typeof batch>[3];
export function volcanicHighlands(group:T.Group,site:LandmarkProfile,seed:string){
  const random=randomSource(seed+'|landmannalaugar');
  const valley=(z:number)=>-26+.23*z+39*Math.sin(z*.010);
  const height=(x:number,z:number)=>{
    const d=Math.abs(x-valley(z)),shoulder=smooth(d,13,143);
    const folds=.5+.5*Math.cos(z*.017+x*.015+1.83*Math.sin(x*.011));
    const gullies=Math.pow(.5+.5*Math.sin(x*.105+z*.058+2.3*Math.sin(z*.018)),4);
    const distance=smooth(-z,210,1160);
    const summit=24+167*Math.pow(folds,1.44)+43*Math.sin(x*.010-z*.017);
    const foreground=51*smooth(z,5,67)*Math.exp(-((x+14)**2)/15500);
    const openBeforeRidges=.35+.65*smooth(-z,105,302);
    return .24+shoulder*(summit-gullies*28+distance*144)*openBeforeRidges+foreground+Math.sin(z*.088+x*.049)*1.6;
  };
  const rust=new T.Color('#ae6947'),sulfur=new T.Color('#d7b685'),blue=new T.Color('#626776'),grass=new T.Color('#657345'),dark=new T.Color('#3b3a3a'),snow=new T.Color('#d9dddf');
  group.add(terrain(3800,330,height,(out,x,z,y)=>{
    const band=.5+.5*Math.sin(y*.115+x*.038+z*.018+1.4*Math.sin(z*.072));
    const tone=.5+.44*Math.sin(z*.014-x*.013+1.83*Math.cos(x*.026));
    const slope=Math.abs(height(x+5,z)-height(x-5,z))/10+Math.abs(height(x,z+5)-height(x,z-5))/10;
    out.copy(rust).lerp(sulfur,band*.66).lerp(blue,smooth(tone,.36,.96)*.77).lerp(grass,(1-smooth(y,18,78))*.78);
    const lava=(1-smooth(Math.abs(x-valley(z)+31+24*Math.sin(z*.031)),12,43))*(1-smooth(y,18,86));
    out.lerp(dark,lava*.81).lerp(snow,smooth(y,145,260)*smooth(-z,280,790)*smooth(slope,.38,1.12)*Math.pow(band,4)*.72);
  },earthMaterial('rockface')));
  const water=blueWater(group,520,.38,(out,x,z)=>out.set('#789e9b').lerp(new T.Color('#b1bbb2'),.38+.32*Math.sin(z*.098+x*.14)));
  water.name='landmannalaugar-valley-stream';
  const pos=water.geometry.getAttribute('position'),idx=water.geometry.index!,filtered:number[]=[];
  for(let i=0;i<idx.count;i+=3){
    const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);
    const x=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3,z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3;
    if(Math.abs(x-valley(z))<9.6)filtered.push(a,b,c);
  }
  water.geometry.setIndex(filtered);
  const material=new T.MeshBasicMaterial({color:'#d9dfd0',transparent:true,opacity:.082,depthWrite:false,fog:true});
  const steam=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),material,32),node=new T.Object3D();
  for(let i=0;i<32;i++){
    const drift=i/32,z=-94+drift*9;
    node.position.set(valley(z)+12+(random()-.5)*5+drift*8,1.6+drift*13,z+(random()-.5)*4);
    node.scale.set(1.7+drift*3,1.0+drift*2.6,1.2+drift*2);node.updateMatrix();steam.setMatrixAt(i,node.matrix);
  }
  steam.name='geothermal-steam-bank';group.add(steam);
}

const paineDem={columns:461,rows:361,left:-9200,back:-16400,step:40,scale:.235,eye:44.742};
// Skyline traced from the 760 × 505 review crop of the untagged hero photograph.
const paineSkyline=[
  [0,219],[39,198],[73,189],[102,173],[119,167],[123,139],[139,123],[155,115],
  [172,118],[186,125],[205,113],[222,103],[230,89],[240,99],[243,124],[255,143],[259,163],[265,177],
  [278,143],[299,123],[310,125],[329,149],[351,158],[370,160],[384,152],
  [405,161],[423,157],[443,164],[457,156],[476,166],[497,171],[519,176],[540,186],[561,199],[580,217],
];
// Slab fronts on the exposed shoulders, traced as ledges in the reference.
// Positions and dimensions are in meters on the elevation grid.
const paineLedges=[
  [-2600,-5540,570,320,-.22,67],[-2080,-5370,390,280,-.32,70],
  [-1800,-5720,380,270,-.36,88],[-1440,-5480,330,208,-.16,60],
  [-1140,-5810,285,285,.19,71],[-905,-5480,230,160,.34,51],
  [-645,-5060,190,186,-.30,53],[-335,-4690,260,185,.47,58],
  [160,-5280,340,230,-.36,64],[475,-5870,330,300,.14,72],
  [800,-5680,270,220,.41,62],[1215,-6160,470,300,-.19,84],
  [1580,-6280,285,220,.20,64],
];

function terrainGrain(x:number,z:number){
  const i=Math.floor(x),j=Math.floor(z);
  const u=x-i,v=z-j;
  const hash=(a:number,b:number)=>{
    const n=Math.imul(a,0x9e3779b1)^Math.imul(b,0x85ebca6b);
    return (Math.imul(n^(n>>>16),0x7feb352d)>>>0)/0xffffffff;
  };
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(i,j),hash(i+1,j),u*u*(3-2*u)),
    T.MathUtils.lerp(hash(i,j+1),hash(i+1,j+1),u*u*(3-2*u)),v*v*(3-2*v));
}

const paineFocal=380/Math.tan(19*Math.PI/180);

// Fit the final triangulated crest, including the col between the two horns.
// Screen coordinates here belong to the fixed survey frame; once sculpted,
// these are ordinary world-space vertices from every other camera as well.
function sculptCuernos(positions:Float32Array,indices:number[]){
  const crest=new Float32Array(581).fill(Infinity);
  const photoX=new Float32Array(positions.length/3),photoY=new Float32Array(photoX.length);
  for(let i=0;i<photoX.length;i++){
    const distance=-11-positions[i*3+2];
    photoX[i]=380+paineFocal*(positions[i*3]-9.6)/distance;
    photoY[i]=453-paineFocal*(positions[i*3+1]-5.48)/distance;
  }
  for(let i=0;i<indices.length;i+=3){
    for(let edge=0;edge<3;edge++){
      const a=indices[i+edge],b=indices[i+(edge+1)%3],span=photoX[b]-photoX[a];
      const lo=Math.max(0,Math.ceil(Math.min(photoX[a],photoX[b])));
      const hi=Math.min(580,Math.floor(Math.max(photoX[a],photoX[b])));
      for(let x=lo;x<=hi;x++){
        const t=span===0?0:(x-photoX[a])/span;
        crest[x]=Math.min(crest[x],T.MathUtils.lerp(photoY[a],photoY[b],t));
      }
    }
  }
  const correction=new Float32Array(crest.length);
  let mark=0;
  for(let x=0;x<crest.length;x++){
    while(mark+2<paineSkyline.length&&x>paineSkyline[mark+1][0])mark++;
    const [left,top]=paineSkyline[mark],[right,bottom]=paineSkyline[mark+1];
    correction[x]=crest[x]-T.MathUtils.lerp(top,bottom,(x-left)/(right-left));
  }
  // Start, end, half-width (study pixels), and relief (scene units). Positive
  // runs project rock spurs toward the lake; negative runs carve ravines.
  const spurs=[
    [232,96,212,152,9,15],[211,123,161,161,13,18],[245,125,261,172,6,-10],
    [203,156,122,203,16,20],[213,159,275,237,13,19],[190,178,172,232,6,-13],
    [241,197,280,261,7,-14],[305,128,288,183,8,13],[331,154,311,197,8,-13],
    [382,158,389,203,7,12],[426,165,397,210,6,-12],[467,165,435,224,10,17],
    [493,174,456,222,6,-12],[525,178,552,211,5,9],
  ];
  for(let i=0;i<photoX.length;i++){
    const x=photoX[i];
    if(x<=0||x>=580)continue;
    const left=Math.floor(x),t=x-left;
    const top=T.MathUtils.lerp(crest[left],crest[left+1],t);
    const edge=smooth(x,0,28)*(1-smooth(x,551,580));
    const shift=T.MathUtils.lerp(correction[left],correction[left+1],t)
      *(1-smooth(photoY[i]-top,8,105))*edge;
    const y=photoY[i]-shift;
    let distance=-11-positions[i*3+2];
    positions[i*3+1]+=shift*distance/paineFocal;
    let relief=0;
    for(const [x0,y0,x1,y1,width,lift] of spurs){
      const dx=x1-x0,dy=y1-y0;
      const along=((x-x0)*dx+(y-y0)*dy)/(dx*dx+dy*dy);
      if(along<=0||along>=1)continue;
      const lateral=Math.abs((x-x0)*dy-(y-y0)*dx)/Math.hypot(dx,dy);
      const facet=Math.max(0,1-lateral/width);
      relief+=lift*facet*Math.sin(Math.PI*along);
    }
    distance-=relief*edge;
    positions[i*3]=9.6+(x-380)*distance/paineFocal;
    positions[i*3+1]=5.48+(453-y)*distance/paineFocal;
    positions[i*3+2]=-11-distance;
  }
}

// The nearer moraine hides the base of the Cuernos. Bend its crest in depth
// so the overlapping steppe and exposed bluffs separate in an oblique view.
const moraineProfile=[
  [-400,276],[-125,265],[0,249],[42,246],[77,247],[111,249],[146,255],
  [179,263],[209,271],[242,279],[262,280],[294,271],[330,260],[362,251],
  [390,243],[420,237],[448,230],[480,219],[514,217],[557,215],[580,218],
  [623,224],[660,215],[708,193],[759,182],[950,206],[1170,249],
];
function shapePaineMoraine(positions:Float32Array){
  const coverage=new Float32Array(positions.length/3);
  for(let i=0;i<coverage.length;i++){
    const distance=-11-positions[3*i+2];
    if(distance<469||distance>1130)continue;
    const x=positions[3*i],u=380+paineFocal*(x-9.6)/distance;
    if(u<=-400||u>=1170)continue;
    let k=0;
    while(k+2<moraineProfile.length&&u>moraineProfile[k+1][0])k++;
    const [a,ay]=moraineProfile[k],[b,by]=moraineProfile[k+1];
    const base=T.MathUtils.lerp(ay,by,(u-a)/(b-a));
    const ridge=822+74*Math.exp(-((u-218)**2)/16400)-83*Math.exp(-((u-518)**2)/21300);
    const run=distance-ridge;
    const crown=Math.exp(-Math.pow(run/(run<0?240:135),2));
    // Carry the hidden toe of the rock down to the local DEM foothills.
    const toe=base+.52*Math.max(0,base-166)+39+22*smooth(u,340,610);
    const lip=5.48+distance*(453-toe)/paineFocal;
    const grain=terrainGrain(x*.038,distance*.025);
    const gullies=terrainGrain(x*.010+distance*.005,distance*.0024);
    const intended=crown*(lip+4.3*(grain-.5)+15*(gullies-.5)*(1-crown));
    const existing=positions[i*3+1];
    const taper=smooth(u,-400,-200)*(1-smooth(u,940,1170))*smooth(distance,469,589)
      *(1-smooth(distance,990,1130));
    const lift=Math.max(0,intended-existing)*taper;
    positions[i*3+1]+=lift;
    coverage[i]=smooth(lift,.3,7);
  }
  return coverage;
}

type SteppeStudy={map:{value:T.Texture|null};strength:{value:number}};

// The same pasture is resolved at blade, tussock and bluff scales. World-space
// sampling keeps the material attached to the slope through camera movement.
function addSteppeStudy(shader:Parameters<T.Material['onBeforeCompile']>[0],study:SteppeStudy){
  shader.uniforms.steppeMap=study.map;
  shader.uniforms.steppeStrength=study.strength;
  shader.fragmentShader=`
    uniform sampler2D steppeMap;
    uniform float steppeStrength;
    vec3 paineTurf(vec3 p, float span, float dryness, float slope, vec3 base){
      vec2 ground=vec2(p.x+p.z*.10,p.z*.88-p.y*.39);
      vec2 uv=ground/span;
      vec2 rotated=mat2(.83,.56,-.56,.83)*uv;
      vec2 bend=vec2(landNoise(uv*.77),landNoise(uv*.61+16.))*.23;
      vec3 a=texture2D(steppeMap,uv+bend).rgb;
      vec3 b=texture2D(steppeMap,rotated*.57-bend+vec2(.28,.52)).rgb;
      float sward=a.g*.62+b.g*.38;
      float straw=clamp(.45*dryness+.52*a.b+.16*b.r-.16,0.,1.);
      vec3 pigment=mix(vec3(.047,.104,.024),vec3(.37,.315,.107),straw);
      float blade=texture2D(steppeMap,ground*.41+bend).r;
      pigment*=clamp(.85+(sward-.5)*1.83+(blade-.5)*.82,.24,1.58);
      // Elongated gravel seams interrupt the turf on eroding banks.
      float terrace=landNoise(vec2(p.x/span*.95,(p.y+.068*p.x)/span*4.4)+b.g*.28);
      float bluff=smoothstep(.61,.80,terrace+.20*(.50-sward));
      float gravel=max(smoothstep(.28,.79,slope+.42*(.50-sward)),
        bluff*smoothstep(.052,.36,slope+.22*(1.-sward)));
      vec3 stone=mix(vec3(.043,.049,.037),vec3(.20,.185,.136),a.r);
      return mix(base,mix(pigment,stone,gravel),steppeStrength);
    }
  `+shader.fragmentShader;
  // landNoise is supplied by earthMaterial after this helper.
  shader.fragmentShader='float landNoise(vec2 p);\n'+shader.fragmentShader;
}

function paineGranite(measured=false,stone?:T.Texture,study?:SteppeStudy){
  const material=earthMaterial('stone'),compile=material.onBeforeCompile;
  material.customProgramCacheKey=()=> 'cuernos-jointed-cliffs-'+measured+'-'+Boolean(stone);
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    if(study)addSteppeStudy(shader,study);
    if(stone){
      shader.uniforms.paineStone={value:stone};
      shader.vertexShader='attribute float moraine; varying float paineSteppe;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\npaineSteppe=moraine;');
      shader.fragmentShader='uniform sampler2D paineStone; varying float paineSteppe;\n'+shader.fragmentShader;
    }
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      vec3 rockPoint=landPoint;
      vec3 outward=abs(normalize(cross(dFdx(rockPoint),dFdy(rockPoint))));
      vec2 face=vec2(rockPoint.x+rockPoint.z*.23,rockPoint.y+rockPoint.z*.07);
      float fractures=landNoise(vec2(face.x*.096,face.y*.024)+landNoise(face*.033)*.88);
      float slabs=landNoise(face*vec2(.031,.041));
      float scree=landNoise(face*vec2(.36,.48));
      float chips=landNoise(face*vec2(.93,1.18));
      float atScale=1.-smoothstep(.62,2.8,length(fwidth(face)));
      ${measured?`
      float east=(rockPoint.x-9.6)/.235;
      float north=(rockPoint.z+11.)/.235;
      float altitude=(rockPoint.y-5.48)/.235+44.742;
      float capContact=1830.+42.*sin(east*.0027)-340.*smoothstep(-815.,-245.,east)
        -.121*(north+6250.)+270.*smoothstep(30.,740.,east);
      float contact=(altitude-capContact)*.235;
      `: `float contact=rockPoint.y-(326.-rockPoint.x*.086+(rockPoint.z+1130.)*.078+13.2*sin(rockPoint.x*.008));`}
      contact+=(slabs-.5)*14.+(fractures-.5)*8.;
      float band=smoothstep(${measured?'-46.,-35.':'-62.,-51.'},contact)*(1.-smoothstep(-7.,5.,contact));
      float cap=smoothstep(-9.,9.,contact);
      vec3 bare=diffuseColor.rgb*vec3(.84,.99,1.14);
      vec3 intrusion=mix(vec3(.17,.207,.233),vec3(.54,.51,.42),.29+.47*slabs+.18*fractures);
      vec3 horn=mix(vec3(.033,.052,.077),vec3(.109,.134,.153),.24+.65*fractures);
      diffuseColor.rgb=mix(mix(bare,intrusion,band*.96),horn,cap*.94);
      float joints=smoothstep(.64,.90,fractures*.61+slabs*.39);
      diffuseColor.rgb*=.66+.44*slabs+.21*scree-.33*joints+(chips-.5)*.23*atScale;
      ${measured?`
      float stoneSlope=1.-outward.y;
      float cliff=smoothstep(.12,.58,stoneSlope)*smoothstep(540.,1490.,altitude);
      float displacement=landNoise(face*.019);
      float steepCourse=(face.x-face.y*.19)*.049+displacement*1.23;
      float crossCourse=(face.y+face.x*.28)*.075+landNoise(face*vec2(.018,.046))*.69;
      float jointGate=landNoise(vec2(floor(steepCourse),face.y*.037)+9.86);
      float faultWidth=.022+.105*jointGate;
      float fault=1.-smoothstep(faultWidth,faultWidth+.087+fwidth(steepCourse)*.22,abs(fract(steepCourse)-.52));
      float split=1.-smoothstep(.025,.14+fwidth(crossCourse)*.19,abs(fract(crossCourse)-.49));
      fault*=smoothstep(.21,.69,jointGate);
      split*=smoothstep(.26,.84,landNoise(vec2(face.x*.075,floor(crossCourse))));
      float brokenEdge=smoothstep(.33,.58,abs(fract(steepCourse)-.29));
      float chipShade=.56+.54*landNoise(vec2(floor(steepCourse),floor(crossCourse))*.52);
      vec2 bedding=vec2(face.x*.061,(face.y+face.x*.31)*.117);
      float brokenBed=landNoise(bedding+vec2(landNoise(face*.044)*.35,slabs*.72));
      float seam=smoothstep(.43,.64,brokenBed)*(1.-smoothstep(.72,.89,brokenBed));
      float ledgeLight=smoothstep(.38,.79,landNoise(bedding*2.1));
      diffuseColor.rgb*=.74+.38*ledgeLight+.19*seam;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.031,.051,.070),joints*.29+stoneSlope*(1.-seam)*.18);
      diffuseColor.rgb*=mix(1.,chipShade*(.91+.28*brokenEdge),cliff*.77);
      diffuseColor.rgb*=1.-cliff*(.52*fault+.30*split);
      diffuseColor.rgb+=vec3(.064,.061,.051)*cliff*brokenEdge*(1.-fault)*(band*.68+.19);
      float drift=landNoise(vec2(rockPoint.x*.093+rockPoint.z*.061,rockPoint.y*.017)+slabs*.65);
      float westernNotch=exp(-pow(abs(east+550.)/270.,2.));
      float easternRidge=smoothstep(-235.,130.,east)*(1.-smoothstep(1100.,1750.,east));
      float snow=smoothstep(.42,.71,drift)*smoothstep(1210.,1660.,altitude)
        *(1.-smoothstep(.40,.79,stoneSlope))*max(westernNotch*.9,easternRidge*.68);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.77,.82),snow*.92);
      `:''}
      float asperity=slabs*2.2+fractures*2.7+scree*.62+chips*.23*atScale${measured?'+seam*1.15+cliff*(brokenEdge*.92-fault*1.45-split*.72)':''};
      ${stone?`
      float surveyDepth=max(1.,-11.-rockPoint.z);
      vec2 study=vec2(380.+${paineFocal}*(rockPoint.x-9.6)/surveyDepth,
        453.-${paineFocal}*(rockPoint.y-5.48)/surveyDepth);
      float toeY=study.y-max(0.,study.y-225.)*.27;
      vec2 stoneUV=vec2(study.x/580.,1.-(toeY-85.)/270.);
      vec4 geology=texture2D(paineStone,stoneUV);
      float mask=geology.a*smoothstep(-18.,16.,study.x)*(1.-smoothstep(564.,595.,study.x))
        *(1.-smoothstep(329.,355.,toeY));
      float value=clamp((geology.r-.10)*1.53,0.,1.);
      vec3 mineral=mix(vec3(.11,.155,.235),vec3(.62,.54,.43),geology.g);
      vec3 fractureTone=mix(vec3(.026,.049,.095),mineral,pow(value,.87));
      fractureTone*=.63+1.30*value;
      fractureTone=mix(fractureTone,vec3(.77,.84,.91),geology.b*.95);
      diffuseColor.rgb=mix(diffuseColor.rgb,fractureTone,mask);
      asperity=mix(asperity,(geology.r-.42)*.83+(chips-.5)*.03,mask);
      float turf=landNoise(rockPoint.xz*vec2(.021,.039)+slabs*.65);
      float runoff=landNoise(vec2(rockPoint.x*.096+rockPoint.z*.031,rockPoint.z*.025));
      float grassCover=clamp(.27+.68*turf+.29*runoff-.70*smoothstep(.2,.64,stoneSlope),0.,1.);
      vec3 moraineRock=mix(vec3(.065,.078,.082),vec3(.23,.22,.165),scree*.65+slabs*.28);
      vec3 steppe=mix(vec3(.046,.073,.033),vec3(.26,.245,.084),turf*.59+runoff*.36);
      // The same foothill continues across DEM cells already above the sculpt.
      float foothill=max(paineSteppe,(1.-mask)*(1.-smoothstep(930.,1290.,surveyDepth))
        *smoothstep(289.,362.,study.y));
      vec3 cover=mix(moraineRock,steppe,grassCover);
      ${study?'if(foothill>.001)cover=paineTurf(rockPoint,46.,turf,stoneSlope,cover);':''}
      diffuseColor.rgb=mix(diffuseColor.rgb,cover,foothill);
      asperity=mix(asperity,(scree+runoff*.8)*.42,foothill);`:''}
      #include <roughnessmap_fragment>`).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 cliffDx=dFdx(-vViewPosition),cliffDy=dFdy(-vViewPosition);
      vec3 cliffU=cross(cliffDy,normal),cliffV=cross(normal,cliffDx);
      float cliffDet=dot(cliffDx,cliffU);
      normal=normalize(max(.000001,abs(cliffDet))*normal-sign(cliffDet)*(dFdx(asperity)*cliffU+dFdy(asperity)*cliffV));`);
  };
  return material;
}

function hardenPaineFaces(geometry:T.BufferGeometry){
  const position=geometry.getAttribute('position'),normal=geometry.getAttribute('normal');
  const color=geometry.getAttribute('color'),index=geometry.getIndex()!;
  const apron=geometry.getAttribute('moraine');
  const extraPositions:number[]=[],extraNormals:number[]=[],extraColors:number[]=[],extraApron:number[]=[];
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),face=new T.Vector3(),unit=new T.Vector3();
  for(let i=0;i<index.count;i+=3){
    const v0=index.getX(i),v1=index.getX(i+1),v2=index.getX(i+2);
    if(Math.max(position.getY(v0),position.getY(v1),position.getY(v2))<120)continue;
    a.fromBufferAttribute(position,v0);b.fromBufferAttribute(position,v1);c.fromBufferAttribute(position,v2);
    face.crossVectors(b.sub(a),c.sub(a)).normalize();
    if(face.y>.91)continue;
    for(let corner=0;corner<3;corner++){
      const v=index.getX(i+corner);
      unit.fromBufferAttribute(normal,v);
      if(unit.dot(face)>.82)continue;
      // Keep rounded talus interpolated, but split normals at sharp bed and slab edges.
      index.setX(i+corner,position.count+extraPositions.length/3);
      extraPositions.push(position.getX(v),position.getY(v),position.getZ(v));
      extraNormals.push(face.x,face.y,face.z);
      extraApron.push(apron.getX(v));
      extraColors.push(color.getX(v),color.getY(v),color.getZ(v));
    }
  }
  for(const [name,attribute,extra] of [
    ['position',position,extraPositions],['normal',normal,extraNormals],['color',color,extraColors],['moraine',apron,extraApron],
  ] as const){
    if(!extra.length)continue;
    const values=new Float32Array(attribute.array.length+extra.length);
    values.set(attribute.array);values.set(extra,attribute.array.length);
    geometry.setAttribute(name,new T.BufferAttribute(values,attribute.itemSize));
  }
}

function paineElevationMesh(buffer:ArrayBuffer,study:SteppeStudy,stone?:T.Texture){
  const {columns,rows,left,back,step,scale,eye}=paineDem;
  if(buffer.byteLength!==columns*rows*2)throw Error('Paine elevation grid has an unexpected size');
  const heights=new DataView(buffer);
  const axis=(start:number,count:number,min:number,max:number)=>{
    const values:number[]=[];
    for(let i=0;i<count;i++){
      const value=start+i*step;
      values.push(value);
      if(value>=min&&value<max)values.push(value+step/2);
    }
    return values;
  };
  const across=axis(left,columns,-2880,2650),along=axis(back,rows,-9000,-4200);
  const width=across.length,positions=new Float32Array(width*along.length*3);
  const colors=new Float32Array(positions.length),faces:number[]=[];
  const granite=new T.Color('#687687'),talus=new T.Color('#414e58'),grass=new T.Color('#636b47'),tone=new T.Color();
  const sample=(col:number,row:number)=>heights.getInt16((row*columns+col)*2,true);
  const surface=(x:number,z:number)=>{
    const u=T.MathUtils.clamp((x-left)/step,0,columns-1),v=T.MathUtils.clamp((z-back)/step,0,rows-1);
    const col=Math.min(columns-2,Math.floor(u)),row=Math.min(rows-2,Math.floor(v));
    return T.MathUtils.lerp(T.MathUtils.lerp(sample(col,row),sample(col+1,row),u-col),
      T.MathUtils.lerp(sample(col,row+1),sample(col+1,row+1),u-col),v-row);
  };
  const focal=380/Math.tan(19*Math.PI/180),pixelStep=3,visible=195;
  const originalSky=new Float32Array(visible+1).fill(-Infinity),adjustment=new Float32Array(visible+1);
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
    const x=left+col*step,z=back+row*step,bin=Math.round((380+focal*x/-z)/pixelStep);
    if(bin<0||bin>visible)continue;
    const slope=(heights.getInt16((row*columns+col)*2,true)-eye)/-z;
    originalSky[bin]=Math.max(originalSky[bin],slope);
  }
  let k=0;
  for(let i=0;i<=visible;i++){
    const pixel=i*pixelStep;
    while(k+2<paineSkyline.length&&paineSkyline[k+1][0]<pixel)k++;
    const [a,ya]=paineSkyline[k],[b,yb]=paineSkyline[k+1];
    const target=(453-T.MathUtils.lerp(ya,yb,T.MathUtils.clamp((pixel-a)/(b-a),0,1)))/focal;
    const surveyed=originalSky[i];
    adjustment[i]=Number.isFinite(surveyed)?target-surveyed:0;
  }
  const fit=adjustment.map((offset,i)=>(adjustment[Math.max(0,i-1)]+offset*2+
    adjustment[Math.min(visible,i+1)])*.25);
  for(let row=0;row<along.length;row++)for(let col=0;col<width;col++){
    const rawX=across[col],rawZ=along[row];
    const x=9.6+rawX*scale,z=-11+rawZ*scale,id=row*width+col;
    const meters=surface(rawX,rawZ);
    const pix=380+focal*rawX/-rawZ,bin=pix/pixelStep;
    let height=meters,skyline=0;
    if(bin>=0&&bin<visible){
      const leftBin=Math.floor(bin),fraction=bin-leftBin;
      const surveyed=T.MathUtils.lerp(originalSky[leftBin],originalSky[leftBin+1],fraction);
      const distanceBelow=surveyed-(meters-eye)/-rawZ;
      const summit=(1-smooth(distanceBelow,.006,.057))*smooth(meters,650,1220)
        *smooth(pix,0,43)*(1-smooth(pix,547,584));
      if(Number.isFinite(surveyed)){
        skyline=summit;
        const offset=T.MathUtils.lerp(fit[leftBin],fit[leftBin+1],fraction)*(-rawZ);
        height+=T.MathUtils.clamp(offset,-185,135)*summit;
      }
    }
    const interior=smooth(-rawZ,2000,3290)*smooth(rawZ,-16400,-15100)
      *(1-smooth(Math.abs(rawX),8120,9200));
    const fragmentation=smooth(meters,490,1390);
    const brokenRidge=terrainGrain(rawX*.009+rawZ*.003,rawZ*.0042);
    const clefts=terrainGrain((rawX+.38*rawZ)*.019,rawZ*.0047);
    const rubble=terrainGrain(rawX*.032,rawZ*.041);
    // Make angular breaks and erosion gullies within the measured ridges.
    const serration=31*(brokenRidge-.45)+11*(rubble-.48)-41*smooth(clefts,.52,.93);
    const terrace=terrainGrain(rawX*.015-rawZ*.005,meters*.018);
    height+=fragmentation*(serration+13*(terrace-.52))*(1-.63*smooth(pix,-15,20)*(1-smooth(pix,570,600)))*(1-.38*smooth(height,1770,2150));
    // Stair-step intersecting beds along each shoulder and cut slots between buttresses.
    const gradeX=(surface(rawX+15,rawZ)-surface(rawX-15,rawZ))/30;
    const gradeZ=(surface(rawX,rawZ+15)-surface(rawX,rawZ-15))/30;
    const erodedFace=smooth(Math.hypot(gradeX,gradeZ),.38,1.12)*smooth(meters,665,1430)*(1-.60*skyline);
    const shear=height+rawX*.18+rawZ*.12+(brokenRidge-.5)*53;
    const key=shear/77,course=key-Math.floor(key);
    const bedStep=(smooth(course,.19,.45)-course)*55;
    const joint=((rawX+rawZ*.175)+(brokenRidge-.5)*65+(terrace-.5)*24)/117;
    const jointFraction=Math.abs(joint-Math.floor(joint)-.46);
    const chute=(1-smooth(jointFraction,.045,.24))*smooth(clefts,.38,.77);
    height+=erodedFace*(bedStep-42*chute+24*smooth(brokenRidge,.43,.73));
    let buttress=0,brokenFace=0;
    for(const [ridgeX,ridgeZ,span,depth,tilt,lift] of paineLedges){
      const dx=rawX-ridgeX;
      if(Math.abs(dx)>=span)continue;
      const run=(rawZ-ridgeZ-dx*tilt)/depth;
      if(run<=-1||run>=.62)continue;
      const side=Math.abs(dx)/span;
      const end=.30+(terrace-.5)*.23;
      const footprint=(1-smooth(side,.36,1))*smooth(run,-1,-.42);
      const scarp=1-smooth(run,end,end+.19);
      const interruption=.84+.24*brokenRidge-.32*chute;
      buttress=Math.max(buttress,lift*footprint*scarp*interruption);
      brokenFace=Math.max(brokenFace,footprint*smooth(run,end-.14,end)*(1-smooth(run,end,end+.21)));
    }
    const shoulder=smooth(meters,430,1060)*(1-.70*skyline);
    height+=buttress*shoulder;
    const y=T.MathUtils.lerp(-10,5.48+(height-eye)*scale,interior);
    positions[id*3]=x;positions[id*3+1]=y;positions[id*3+2]=z;
    const weathering=.17+.47*clefts+.22*brokenRidge;
    tone.copy(granite).lerp(talus,weathering).lerp(grass,(1-smooth(meters,180,770))*(.5+.34*brokenRidge));
    tone.multiplyScalar(1-.29*brokenFace*shoulder);
    tone.toArray(colors,id*3);
    if(row&&col){const top=id-width;faces.push(top-1,id-1,top,id-1,id,top);}
  }
  sculptCuernos(positions,faces);
  const moraine=shapePaineMoraine(positions);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('moraine',new T.BufferAttribute(moraine,1));
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  geometry.setIndex(faces);geometry.computeVertexNormals();
  hardenPaineFaces(geometry);
  const mesh=new T.Mesh(geometry,paineGranite(true,stone,study));
  mesh.name='paine-surveyed-massif';
  return mesh;
}

function patagoniaMeadow(study:SteppeStudy){
  const material=earthMaterial('forest'),compile=material.onBeforeCompile;
  material.customProgramCacheKey=()=> 'paine-reference-steppe';
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    addSteppeStudy(shader,study);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      vec2 meadow=landPoint.xz;
      vec3 slope=normalize(cross(dFdx(landPoint),dFdy(landPoint)));
      float damp=landNoise(meadow*.086+vec2(7.2,2.9));
      float clumps=landNoise(meadow*.37+landNoise(meadow*.12)*1.35);
      float grassDetail=1.-smoothstep(.16,.82,length(fwidth(meadow)));
      float straw=mix(landNoise(meadow*.91),landNoise(meadow*2.7),grassDetail);
      float dryMatter=smoothstep(.37,.78,damp*.59+clumps*.41);
      float crust=smoothstep(.53,.81,clumps*.51+straw*.49);
      float upland=smoothstep(.55,3.2,landPoint.y);
      float exposed=smoothstep(.08,.41,1.-abs(slope.y));
      vec3 turf=mix(vec3(.081,.119,.027),vec3(.233,.216,.083),dryMatter);
      float bare=exposed*smoothstep(.56,.81,clumps*.53+straw*.47);
      turf=mix(turf,vec3(.214,.181,.109),bare*.57);
      turf*=.77+.24*clumps+.29*straw-.18*crust+.09*damp;
      float hill=smoothstep(35.,155.,length(meadow-vec2(9.6,-11.)));
      turf=paineTurf(landPoint,mix(6.,29.,hill),dryMatter,1.-abs(slope.y),turf);
      diffuseColor.rgb=mix(diffuseColor.rgb,turf,upland*.97);
      #include <roughnessmap_fragment>`);
  };
  return material;
}

function patagonianGrass(form:'tussock'|'fine'|'short'){
  const positions:number[]=[],tones:number[]=[],normals:number[]=[],index:number[]=[];
  const count=form==='short'?9:form==='fine'?13:17;
  const r=randomSource('paine-blades-'+form);
  for(let i=0;i<count;i++){
    const angle=i*2.39996+(r()-.5)*.8,dx=Math.cos(angle),dz=Math.sin(angle);
    const radius=.02+.20*r(),height=(.42+.63*r())*(form==='short'?.46:form==='fine'?1.18:1);
    const spread=(.12+.59*r())*(form==='short'?.67:1);
    const width=(.028+r()*.027)*(form==='fine'?.65:1);
    const cured=r(),twist=(r()-.5)*.88,offset=positions.length/3;
    for(let j=0;j<=3;j++){
      const t=j/3,reach=radius+spread*t*t;
      const y=height*(t-.31*t*t*t);
      const tx=Math.cos(angle+twist*t),tz=Math.sin(angle+twist*t);
      for(const side of [-1,1]){
        const half=width*(1-.97*t)*side;
        positions.push(dx*reach-tz*half+.18*t*t,y,dz*reach+tx*half);
        const light=.64+.46*t;
        tones.push(light*(.87+.26*cured),light*(.94+.08*cured),light*(.77+.20*cured));
        const normal=new T.Vector3(dx*.43-tz*side*.11,.77+t*.21,dz*.43+tx*side*.11).normalize();
        normals.push(normal.x,normal.y,normal.z);
      }
      if(j===3)continue;
      const a=offset+j*2;index.push(a,a+1,a+2,a+1,a+3,a+2);
    }
  }
  if(form==='fine'){
    for(let i=0;i<4;i++){
      const x=(r()-.5)*.23,z=(r()-.5)*.23,h=.88+r()*.43,lean=.28+.17*r();
      const start=positions.length/3;
      for(const [t,width] of [[0,.016],[.71,.012],[.81,.032],[.92,.021],[1,.002]]){
        const bend=t*t;
        for(const side of [-1,1]){
          positions.push(x+lean*bend+side*width,h*t,z+.09*bend);
          tones.push(1.31+t*.38,1.20+t*.28,.95+t*.16);
          normals.push(.18,.97,.16);
        }
      }
      for(let j=0;j<4;j++){
        const a=start+j*2;index.push(a,a+1,a+2,a+1,a+3,a+2);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geometry.setIndex(index);
  return geometry;
}

function grassMaterial(material:T.MeshStandardMaterial){
  material.side=T.DoubleSide;material.vertexColors=true;
  // Both sides of each ribbon share the tuft's outward lighting normal.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;');
  };
}

export function patagonia(group:T.Group,site:LandmarkProfile,seed:string,performance:boolean,onRelief:(state:'ready'|'fallback')=>void){
  const r=randomSource(seed+'|paine');
  const controller=new AbortController();
  const study:SteppeStudy={map:{value:null},strength:{value:0}};
  const meadowReady=new T.TextureLoader().loadAsync('/data/landmarks/paine-steppe.webp').then(map=>{
    if(controller.signal.aborted){map.dispose();return;}
    map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
    study.map.value=map;study.strength.value=1;
  }).catch(()=>{});
  const rise=(x:number,z:number)=>{
    const bank=Math.abs(x-27*Math.sin(z*.009)),gap=z+43+43*Math.sin(x*.024);
    const plains=2.3*Math.sin(x*.028+z*.089)+26*smooth(bank,79,218)+19*smooth(z,-6,67);
    const nearBank=21*Math.exp(-((x-47)**2)/4200-((z-30)**2)/5520);
    const basin=plains+nearBank+15*smooth(gap,-18,53)-22*(1-smooth(bank,210,384))*(1-smooth(z,-21,29));
    const forwardShore=smooth(-z,14,26);
    const shelfEdge=11.2+.22*(-z-11)+1.8*Math.sin((z+13)*.111)-1.7*forwardShore;
    const shoreBank=.22+(x-shelfEdge)*(.32+.095*forwardShore)+.28*Math.sin(x*.84+z*.46);
    const point=smooth(z,-61,-43)*(1-smooth(z,-8,8))*smooth(x,2,13)*(1-smooth(x,45,75));
    const distantShore=-159+19*Math.sin(x*.031)+9*Math.cos(x*.061);
    const eastShoulder=14*Math.exp(-((x-123)**2)/7000-((z+216)**2)/12100);
    const rolls=terrainGrain(x*.066,z*.049)-.46,banks=terrainGrain(x*.18,z*.12)-.5;
    const farBank=smooth(distantShore-z,0,43)*(22+3.8*Math.sin(x*.018+z*.016)+2.4*Math.cos(x*.013-z*.04)+eastShoulder+4.6*rolls+1.6*banks);
    const raw=basin+Math.max(0,shoreBank-basin)*point+farBank;
    const hummocks=(rolls*.49+banks*.28)*smooth(raw,.65,3.1);
    // A shallow glacial shelf slopes into the deeper basin before the far bank.
    const shallows=raw<.22?.22+(raw-.22)*(.13+.87*smooth(.22-raw,4.5,12.7)):raw;
    return Math.max(-8,shallows+hummocks);
  };
  const grass=new T.Color('#929455'),dark=new T.Color('#5d6841'),shore=new T.Color('#8d7964'),silt=new T.Color('#a19887');
  const span=3750,segments=320,warp=(value:number)=>value*(.103+.897*(value/span)**2);
  const steppe=terrain(span*2,segments,(x,z)=>rise(warp(x),warp(z)),(out,x,z,y)=>{
    x=warp(x);z=warp(z);
    out.copy(dark).lerp(grass,.52+.27*Math.sin(x*.045-z*.027)+.15*Math.sin(x*.29+z*.28));
    out.lerp(shore,(1-smooth(y,.10,2.45))*.94).lerp(silt,(1-smooth(y,-2.6,-.21))*.77);
  },patagoniaMeadow(study));
  const vertices=steppe.geometry.getAttribute('position');
  for(let i=0;i<vertices.count;i++){
    vertices.setX(i,warp(vertices.getX(i)));vertices.setZ(i,warp(vertices.getZ(i)));
  }
  steppe.geometry.computeVertexNormals();group.add(steppe);
  const grid=Array.from({length:segments+1},(_,i)=>warp(-span+i*(span*2/segments)));
  const locate=(value:number)=>{
    let lo=0,hi=segments;
    while(hi-lo>1){const middle=(lo+hi)>>>1;if(grid[middle]>value)hi=middle;else lo=middle;}
    return lo;
  };
  const bed=(x:number,z:number)=>{
    const col=locate(x),row=locate(z),base=row*(segments+1)+col;
    const u=(x-grid[col])/(grid[col+1]-grid[col]),v=(z-grid[row])/(grid[row+1]-grid[row]);
    const a=vertices.getY(base),b=vertices.getY(base+1),c=vertices.getY(base+segments+1),d=vertices.getY(base+segments+2);
    return u+v<=1?a*(1-u-v)+b*u+c*v:d*(u+v-1)+b*(1-v)+c*(1-u);
  };
  const clock=(group.userData.waterClock={value:0});
  const disposeLake=mountPatagonianLake(group,bed,clock,performance);
  // The joined Cuernos massif carries dark caps above pale granite faces.
  const peaks=[
    [-430,-1320,390,318,491],[-284,-1110,233,206,493],[-151,-1150,142,187,565],
    [34,-1190,145,181,462],[140,-1260,105,161,405],[261,-1380,185,160,370],
    [465,-1630,326,219,325],[-650,-1700,310,273,391],
  ];
  const massif=(x:number,z:number)=>{
    let crown=-8;
    for(const [px,pz,rx,rz,h] of peaks){
      const u=(x-px)/rx,v=(z-pz)/rz,q=Math.hypot(u,v);
      const rib=Math.atan2(v,u);
      const flute=.86+.08*Math.cos(rib*9+x*.014)+.049*Math.sin(z*.078+x*.094)
        +.025*Math.sin(rib*19+1.9*Math.sin(z*.023))*smooth(q,.20,.51);
      crown=Math.max(crown,h*Math.pow(Math.max(0,1-q*.74),1.28)*flute);
    }
    return -8+crown;
  };
  const granite=new T.Color('#89959b'),cap=new T.Color('#414951'),ice=new T.Color('#d9e3e4'),foot=new T.Color('#4f5852');
  const fallback=()=>terrain(3600,346,(x,z)=>massif(x,z-1120),(out,x,localZ,y)=>{
    const z=localZ-1120;
    const face=Math.abs(massif(x+7,z)-massif(x-7,z))/14;
    const seams=.5+.5*Math.sin(x*.048+z*.032+2.1*Math.sin(x*.011-z*.029));
    const boundary=254-46*Math.sin(x*.005)+13*Math.sin(x*.042);
    out.copy(granite).lerp(foot,(1-smooth(y,32,220))*.69).lerp(cap,smooth(y,boundary-20,boundary+17)*.93);
    const snowline=smooth(y,192,362)*(1-smooth(y,388,496));
    out.lerp(ice,snowline*smooth(seams,.40,.78)*(1-smooth(face,1.83,3.9))*.94);
  },paineGranite());
  let rockTexture:T.Texture|undefined;
  const elevation=fetch('/data/landmarks/paine-height.bin',{signal:controller.signal}).then(response=>{
    if(!response.ok)throw Error('Paine elevation grid could not be loaded');
    return response.arrayBuffer();
  });
  const rockStudy=new T.TextureLoader().loadAsync('/data/landmarks/paine-stone.png').catch(()=>undefined);
  Promise.all([elevation,rockStudy,meadowReady]).then(([buffer,stone])=>{
    if(controller.signal.aborted){stone?.dispose();return;}
    rockTexture=stone;
    group.add(paineElevationMesh(buffer,study,stone));onRelief('ready');
  }).catch(()=>{
    void rockStudy.then(texture=>texture?.dispose());
    if(controller.signal.aborted)return;
    const mountains=fallback();mountains.position.z=-1120;group.add(mountains);onRelief('fallback');
  });
  const forms=['tussock','fine','short'] as const;
  const tussocks:Instances[]=[[],[],[]],bankGrass:Instances=[];
  const wetColors=['#808749','#94a452','#819543','#a7a55e','#7e9145'];
  const dryColors=['#b2a46a','#c1b67c','#cbbd86','#ae9f64','#b8aa73'];
  const plant=(x:number,z:number,y:number,s:number)=>{
    const damp=terrainGrain(x*.086+7.2,z*.086+2.9);
    const clumps=terrainGrain(x*.37,z*.37);
    const exposed=smooth(Math.abs(bed(x+1.7,z)-bed(x-1.7,z)),.18,1.37);
    const patch=damp*.64+clumps*.23+exposed*.13;
    const palette=patch>.54?dryColors:wetColors;
    const type=patch>.60?1:clumps>.51?0:2;
    const at:Point=[x,y-.035,z],size:Point=[s*(.89+r()*.41),s*(.46+r()*.47),s*(.67+r()*.34)];
    return {type,item:{at,size,color:palette[Math.floor(r()*palette.length)],turn:2*Math.PI*r()},patch};
  };
  for(let i=0;i<(performance?4100:9100);i++){
    const foreground=i<(performance?2800:6500);
    const x=13+(r()-.47)*(foreground?42:165),z=foreground?4-r()*45:50-r()*135,s=.26+r()**1.55*.73,y=bed(x,z);
    if(y<.70||Math.abs(x-7.8)<1.7&&z>-13.5)continue;
    const clump=plant(x,z,y,s);
    const groundCover=.30+.68*terrainGrain(x*.22+6.4,z*.22-3.2)-.19*smooth(clump.patch,.61,.83);
    if(r()>groundCover)continue;
    tussocks[clump.type].push(clump.item);
    // Short satellites around tussocks leave irregular lanes of exposed shingle.
    if(foreground&&groundCover>.53){
      const nx=x+(r()-.5)*1.1,nz=z+(r()-.5)*.7,ny=bed(nx,nz);
      if(ny>.70&&!(Math.abs(nx-7.8)<1.7&&nz>-13.5)){
        tussocks[2].push(plant(nx,nz,ny,s*(.45+.42*r())).item);
      }
    }
  }
  for(const [i,tussock] of tussocks.entries()){
    const mesh=batch(group,'paine-'+forms[i]+'-grass',patagonianGrass(forms[i]),tussock);
    grassMaterial(mesh.material);
  }
  for(let i=0;i<(performance?1650:3470);i++){
    const x=(r()-.5)*210,z=-145-r()*76,y=bed(x,z);
    if(y<.32||y>35||r()>.30+.66*terrainGrain(x*.19,z*.15))continue;
    const s=.48+r()*.82;
    bankGrass.push(plant(x,z,y,s).item);
  }
  const distantGrass=batch(group,'paine-grass-around-far-shore',patagonianGrass('short'),bankGrass);
  grassMaterial(distantGrass.material);
  const shingle:Instances=[];
  for(let i=0;i<1620;i++){
    const x=(r()-.4)*99,z=17-r()*74,y=bed(x,z);
    if(y<-1.55||y>2.5&&i%7!==0||Math.abs(x-7.8)<1.8&&z>-13.5)continue;
    const s=.08+r()**3*(y>.22?.83:.43);
    shingle.push({at:[x,y+s*.18,z],size:[s,s*.41,s*.77],color:i%2?'#8f8171':'#aca898',turn:r()*6.28});
  }
  batch(group,'paine-glacial-shingle',new T.IcosahedronGeometry(1,1),shingle);
  return ()=>{controller.abort();rockTexture?.dispose();study.map.value?.dispose();disposeLake();};
}

export function tepui(group:T.Group,site:LandmarkProfile,seed:string){
  const random=randomSource(seed+'|roraima');
  const ground=(x:number,z:number)=>6+.08*Math.sin(z*.069)*x+5*Math.sin(x*.038+z*.033)+12*smooth(Math.abs(x),9,83);
  const green=new T.Color('#748454'),savanna=new T.Color('#a59a63'),dark=new T.Color('#465d43');
  group.add(terrain(5900,216,ground,(out,x,z,y)=>out.copy(green).lerp(savanna,.39+.25*Math.cos(x*.056-z*.026)).lerp(dark,.25*smooth(y,3,25)),earthMaterial('forest')));
  // One asymmetric sandstone escarpment, with near-vertical joints
  // above a dark talus apron. The rim stays connected across the summit.
  const walls=[
    [-12,-956,507,217,341],[-520,-1410,317,219,281],[594,-1510,284,239,299],
  ];
  const escarpment=(x:number,z:number)=>{
    let y=-8;
    for(const [px,pz,rx,rz,h] of walls){
      const u=(x-px)/rx,v=(z-pz+(x-px)*.115)/rz;
      const q=Math.pow(Math.abs(u)**3.2+Math.abs(v)**3.2,1/3.2);
      const flute=.052*Math.sin(x*.113+z*.064)+.024*Math.cos(x*.194-z*.077);
      const edge=q+flute;
      const table=(1-smooth(edge,.817,1.04))*(h-104+23*Math.sin(x*.004)+6*Math.sin(x*.027));
      const talus=114*(1-smooth(q,.67,1.62));
      y=Math.max(y,table+talus-6);
    }
    return y;
  };
  const ochre=new T.Color('#a58b60'),shadow=new T.Color('#4c493e'),vegetation=new T.Color('#5b6348');
  const mesa=terrain(3350,354,(x,z)=>escarpment(x,z-1080),(out,x,localZ,y)=>{
    const z=localZ-1080,groove=.5+.5*Math.sin(x*.13+z*.043+1.7*Math.sin(z*.019));
    const streak=.5+.5*Math.sin(x*.053-z*.088);
    out.copy(shadow).lerp(ochre,smooth(y,110,184)*(.53+.34*groove));
    out.lerp(vegetation,(1-smooth(y,75,143))*.71).multiplyScalar(.82+.21*streak+.11*Math.sin(y*.15));
  },earthMaterial('rockface'));mesa.position.z=-1080;group.add(mesa);
  for(const x of [-167,133,282]){
    const z=-793-.115*x;
    const y=escarpment(x,z-24);
    if(y>137)waterfall(group,[x,y,z-24],[x+7,76,z+39],1.45+random()*1.4,seed+x);
  }
  const bushes:Instances=[];
  for(let i=0;i<370;i++){
    const x=(random()-.5)*162,z=41-random()*254,s=.14+random()*1.22;
    if(Math.abs(x)<4&&z>30)continue;
    bushes.push({at:[x,ground(x,z)+s*.20,z],size:[s,s*.46,s*.81],color:i%3?'#7f8651':'#8f8a54',turn:random()*3.14});
  }
  batch(group,'gran-sabana-shrubland',new T.IcosahedronGeometry(1,0),bushes);
}
