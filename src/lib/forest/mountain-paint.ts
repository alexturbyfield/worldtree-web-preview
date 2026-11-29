import * as T from 'three';
import {clamp,destination,inverse,RAD,type GeoPoint} from './mountain-geography';

// Camera-calibrated paintings. Each covers one surveyed view sector. The
// projection is fixed in geographic space and fades as parallax diverges.
const plates=[
  {id:'matterhorn',lat:46.0207,lon:7.7491,heading:234.85,pitch:1.164,elevation:1612.28},
  {id:'zeil',lat:-23.422,lon:132.395,heading:2.15,pitch:-.737,elevation:871.76},
];

export async function loadMountainPlate(point:GeoPoint,loader:T.TextureLoader){
  for(const plate of plates){
    const {distanceKm,bearingDegrees}=inverse(plate,point);
    if(distanceKm>=3)continue;
    const texture=await loader.loadAsync('/assets/mountains/'+plate.id+'.webp').catch(()=>null);
    if(!texture)return;
    texture.colorSpace=T.SRGBColorSpace;
    const angle=bearingDegrees*RAD;
    return {texture,origin:new T.Vector3(Math.sin(angle)*distanceKm,Math.cos(angle)*distanceKm,-plate.elevation/1000),
      axis:new T.Vector4(Math.sin(plate.heading*RAD),Math.cos(plate.heading*RAD),Math.sin(plate.pitch*RAD),Math.cos(plate.pitch*RAD)),
      weight:1-T.MathUtils.smoothstep(distanceKm,.35,3)};
  }
}

/** Relief normals and curvature at a finer spacing than the visible mesh. */
export function mountainReliefMap(origin:GeoPoint,dem:(p:GeoPoint)=>number,mobile:boolean) {
  const size=mobile?512:768, span=100, spacing=span/size;
  const heights=new Float32Array((size+2)**2), stride=size+2;
  for(let row=0;row<stride;row++)for(let col=0;col<stride;col++){
    const x=(col-.5-size*.5)*spacing, y=(row-.5-size*.5)*spacing;
    heights[row*stride+col]=dem(destination(origin,Math.atan2(x,y)/RAD,Math.hypot(x,y)));
  }
  const pixels=new Uint8Array(size*size*4);
  const ridgeSteps=Math.round(1.15/spacing);
  const heightAt=(col:number,row:number)=>heights[clamp(row,0,stride-1)*stride+clamp(col,0,stride-1)];
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){
    const k=(row+1)*stride+col+1, h=heights[k];
    const west=heights[k-1], east=heights[k+1], south=heights[k-stride], north=heights[k+stride];
    const dst=(row*size+col)*4;
    const write=(channel:number,value:number)=>{pixels[dst+channel]=Math.round(clamp(value)*255);};
    write(0,.5+(east-west)/(4*spacing*1000));
    write(1,.5+(north-south)/(4*spacing*1000));
    write(2,.5+(h-(west+east+south+north)*.25)/(spacing*900));
    const x=col+1,y=row+1;
    const left=heightAt(x-ridgeSteps,y),right=heightAt(x+ridgeSteps,y);
    const back=heightAt(x,y-ridgeSteps),forward=heightAt(x,y+ridgeSteps);
    // Pair opposite directions so a uniform slope does not darken as a ravine.
    const shelter=Math.max(0,Math.min(left,right)-h,Math.min(back,forward)-h);
    write(3,h<0?0:.48+.52*clamp(shelter/335));
  }
  const texture=new T.DataTexture(pixels,size,size);
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return {texture,span};
}

export function paintedMountainMaterial(relief:ReturnType<typeof mountainReliefMap>,pigment:T.Texture,
  {air,snow,shade,light,moon,sunset,weather}:{air:T.Color;snow:T.Color;shade:T.Color;light:T.Vector3;moon:boolean;sunset:boolean;weather:string},
  plate?:Awaited<ReturnType<typeof loadMountainPlate>>){
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.FrontSide,fog:false,toneMapped:false,
    transparent:weather!=='original'});
  if(plate)material.defines={WILDLOOM_LANDMARK:1};
  material.onBeforeCompile=shader=>{
    if(plate)Object.assign(shader.uniforms,{plateMap:{value:plate.texture},plateOrigin:{value:plate.origin},
      plateAxis:{value:plate.axis},plateWeight:{value:plate.weight}});
    Object.assign(shader.uniforms,{
      reliefMap:{value:relief.texture},reliefSpan:{value:relief.span},pigmentMap:{value:pigment},mountainAir:{value:air},
      snowPaint:{value:snow},shadowPaint:{value:shade},mountainSun:{value:light},
      mountainNight:{value:Number(moon)},mountainDusk:{value:Number(sunset)},
    });
    shader.vertexShader=`#ifdef WILDLOOM_LANDMARK
      uniform vec3 plateOrigin;
      uniform vec4 plateAxis;
      varying vec3 plateRay;
      #endif
      attribute vec4 landform; attribute vec4 geology;
      varying vec4 vLandform; varying vec4 vGeology;
    `+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vLandform=landform; vGeology=geology;
      #ifdef WILDLOOM_LANDMARK
      vec3 ray=landform.xyz+plateOrigin;
      float range=length(ray.xy);
      float renderedRange=140.*log(1.+range*1000./140.);
      float join=smoothstep(.035,.885,range);
      ray.z=(ray.z-range*range/12742.)*join-(1.-join)*6.*range/max(.001,renderedRange);
      float ahead=dot(ray.xy,plateAxis.xy);
      plateRay=vec3(dot(ray.xy,vec2(plateAxis.y,-plateAxis.x)),
        ray.z*plateAxis.w-ahead*plateAxis.z,ahead*plateAxis.w+ray.z*plateAxis.z)*renderedRange/max(.001,range);
      #endif
      `);
    shader.fragmentShader=`varying vec4 vLandform; varying vec4 vGeology;
      #ifdef WILDLOOM_LANDMARK
      uniform sampler2D plateMap;
      uniform vec4 plateAxis;
      varying vec3 plateRay;
      uniform float plateWeight;
      #endif
      uniform sampler2D reliefMap,pigmentMap;
      uniform vec3 mountainAir,snowPaint,shadowPaint,mountainSun;
      uniform float reliefSpan,mountainNight,mountainDusk;
    `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 site=vLandform.xy, uv=site/reliefSpan+.5;
      float reach=1.-smoothstep(.39,.49,max(abs(uv.x-.5),abs(uv.y-.5)));
      vec4 relief=texture2D(reliefMap,uv);
      vec2 gradient=mix(vGeology.xy,relief.xy*4.-2.,reach*.93);
      float land=mix(smoothstep(-.75,-.05,vGeology.w),smoothstep(.11,.45,relief.a),reach);
      float shelter=clamp((relief.a-.48)*1.92,0.,1.)*reach;
      float forest=clamp(vGeology.w,0.,1.);
      float edge=(relief.b-.5)*reach;
      float slope=length(gradient);
      float solidFace=smoothstep(.07,.48,slope);
      float kmPerPixel=length(fwidth(site));
      // Cross-fade plan paint into two upright projections. This keeps rock
      // strokes from stretching into horizontal bands on steep faces.
      vec2 broad=vec2(site.x*.80+site.y*.35,site.y*.78-site.x*.38);
      vec3 underpaint=texture2D(pigmentMap,broad*.28+vec2(.17,.29)).rgb;
      vec3 turf=texture2D(pigmentMap,broad*1.37).rgb;
      vec3 eastFace=texture2D(pigmentMap,vec2(site.y*.83+site.x*.17,-vLandform.z*1.76+site.x*.13)).rgb;
      vec3 northFace=texture2D(pigmentMap,vec2(site.x*.92-site.y*.21,-vLandform.z*1.91+site.y*.18)+.35).rgb;
      float aspect=abs(gradient.y)/(abs(gradient.x)+abs(gradient.y)+.05);
      vec3 brush=mix(turf,mix(eastFace,northFace,aspect),smoothstep(.13,.70,slope));
      float bed=mix(underpaint.g,underpaint.b,forest);
      float fracture=brush.g;
      float darkCuts=smoothstep(.28,.72,fracture)*.58 + edge;
      float face=smoothstep(.18,.86,dot(normalize(vec3(-gradient,1.)),mountainSun));
      float slab=smoothstep(.16,.78,face*.86+edge*1.55+(fracture-.50)*.57);
      float snowInput=vGeology.z;
      float gully=(brush.r-.5)*mix(.27,.72,solidFace)+(underpaint.r-.5)*.16-edge*1.6;
      float snow=land*smoothstep(.27,.74,snowInput*(1.38-slope*.68)+gully-
        .19*smoothstep(.34,1.6,slope))*smoothstep(.08,.52,snowInput);
      float stroke=smoothstep(.21,.68,mix(brush.b,fracture,clamp(slope*1.25,0.,1.)));
      float textureGain=mix(.39,1.,solidFace)/(1.+kmPerPixel*.85);
      vec3 base=diffuseColor.rgb;
      float greenStroke=smoothstep(.35,.74,brush.b)*forest;
      vec3 rockLight=base*vec3(1.29,1.16,.99)+mix(vec3(.047,.033,.017),vec3(.047,.027,.013),mountainDusk);
      vec3 rockDark=base * vec3(.67,.77,.93)*.61+shadowPaint*.24;
      vec3 painted=mix(rockDark,rockLight,slab);
      painted*=1.+((bed-.43)*.54+(stroke-.48)*.82)*textureGain;
      painted+=vec3(.014,.064,.022)*greenStroke*textureGain;
      vec3 iceShade=mix(shadowPaint, snowPaint,.32+slab*.30);
      vec3 ice=mix(iceShade,snowPaint,smoothstep(.11,.83,slab*.65+brush.r*.43+edge*1.4));
      ice*=.81+stroke*.27+edge*.23;
      painted=mix(painted,ice,snow);
      painted*=1.+(darkCuts-.26)*.35*textureGain;
      painted=mix(painted,painted*.62+shadowPaint*.19,shelter*.75);
      #ifdef WILDLOOM_LANDMARK
      float depth=plateRay.z;
      vec2 plateUV=.5+plateRay.xy/(max(.001,depth)*vec2(1.5459,.8696));
      vec2 borders=min(plateUV,1.-plateUV);
      float weight=smoothstep(0.,.08,min(borders.x,borders.y))*step(.05,depth)*plateWeight;
      painted=mix(painted,texture2D(plateMap,plateUV).rgb,weight*land);
      #endif
      float haze=vLandform.w;
      painted=mix(painted,painted*vec3(.98,.86,1.04)+shadowPaint*.082,mountainDusk);
      painted=mix(painted,painted*vec3(.23,.36,.65)+shadowPaint*.22,mountainNight);
      vec3 surface=mix(base,painted,land);
      diffuseColor.rgb=mix(surface,mountainAir,clamp(1.-haze+.025,0.,1.));
      diffuseColor.a*=smoothstep(.009,.12,haze);
      if(diffuseColor.a<.004)discard;`);
  };
  return material;
}
