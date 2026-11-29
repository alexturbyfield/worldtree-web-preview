import * as T from 'three';
import type {SceneRecipe} from './recipe';
import type {CameraView} from './render-types';
import {angularHeight,clamp,loadRelief,RAD,wrap,type MountainAtlas} from './mountain-geography';
import {alpineHeight,type AlpinePlan} from './alpine-recipe';
import {buildMountainView,rangeLimit,type MountainReport} from './mountain-view';
import {loadMountainPlate,mountainReliefMap,paintedMountainMaterial} from './mountain-paint';

// The authored encounter axis faces geographic north unless a compass heading
// is supplied. The resulting transform stays fixed throughout orbit and reflection.
export function mountMountains(scene:T.Scene,camera:T.PerspectiveCamera,recipe:SceneRecipe,eye:CameraView,
  mobile:boolean,weather:string,time:string,search:URLSearchParams,sun:T.DirectionalLight){
  if(!recipe.location)return;
  const point=recipe.location,heading=Number(search.get('cameraHeading')??0);
  const forward=new T.Vector3(...eye.target).sub(new T.Vector3(...eye.position));
  const yaw=Math.atan2(forward.x,-forward.z)-(Number.isFinite(heading)?wrap(heading):0)*RAD;
  const controller=new AbortController();
  const radius=rangeLimit(weather);
  let report:MountainReport|undefined;
  let ownedTextures:T.Texture[]=[];
  const cameraForward=new T.Vector3();
  function updateHeading(){
    if(!report)return;
    camera.getWorldDirection(cameraForward);
    const degrees=Math.round(wrap((Math.atan2(cameraForward.x,-cameraForward.z)-yaw)/RAD))%360;
    if(report.heading!==degrees){report={...report,heading:degrees};scene.userData.mountains=report;}
  }
  async function load(){
    const pigmentLoader=new T.TextureLoader();
    const pigmentSource=search.get('mountainFinish')==='legacy'?Promise.resolve(null):
      pigmentLoader.loadAsync('/assets/puget-v1/mountain-brush-atlas.webp').then(texture=>{
        if(controller.signal.aborted){texture.dispose();return null;}
        ownedTextures.push(texture);
        texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping;
        return texture;
      },()=>null);
    const res=await fetch('/data/mountains/atlas.json',{signal:controller.signal});
    if(!res.ok)throw Error('Mountain atlas unavailable');
    const atlas:MountainAtlas=await res.json(),dem=await loadRelief(point,radius,atlas,controller.signal);
    const pigment=await pigmentSource;
    const plate=pigment?await loadMountainPlate(point,pigmentLoader):undefined;
    if(controller.signal.aborted){plate?.texture.dispose();return;}
    if(plate)ownedTextures.push(plate.texture);
    const biome=recipe.ecoregion?.BIOME_NUM??0,moisture=recipe.environment.requested.moisture;
    const humidity=moisture==='wet'||biome===1?.88:moisture==='dry'||biome===13?.14:.47;
    const rawMonth=Number(search.get('month')??7);
    const supplied=search.get('observerElevation'),value=Number(supplied);
    const inputs={...point,seed:recipe.seed,elevation:supplied!==null&&supplied.trim()!==''&&Number.isFinite(value)&&value>=-500&&value<=9000?value:recipe.environment.requested.elevationM,
      month:Number.isInteger(rawMonth)&&rawMonth>=1&&rawMonth<=12?rawMonth:7,weather,biome,moisture:humidity,paintedRelief:!!pigment};
    const {vertices,indices,elevation,features,outlines}=buildMountainView(inputs,atlas,dem,mobile);
    const rawScale=Number(search.get('mountainScaleExaggeration')??1);
    const scale=Number.isFinite(rawScale)?clamp(rawScale,.85,1.15):1;
    if(indices.length){
      const positions:number[]=[],colors:number[]=[],surface:number[]=[],landform:number[]=[],geology:number[]=[];
      const moon=time==='moonlight',sunset=time==='sunset';
      const air=new T.Color(weather==='fog'?'#bfcbd0':weather==='rain'?'#a1b0ba':weather==='snow'?'#c4d0e0':moon?'#405779':sunset?'#b48b9e':'#a9c8d9');
      if(weather!=='original'&&scene.fog)air.copy(scene.fog.color);
      const snowColor=new T.Color(moon?'#9dbcd8':sunset?'#ffceb4':'#e3ebed');
      const light=sun.position.clone().normalize(),shade=new T.Color(moon?'#182d50':sunset?'#655677':'#586b80');
      const c=new T.Color(),rock=new T.Color(),green=new T.Color();
      const basis=Math.cos(yaw),cross=Math.sin(yaw);
      for(const v of vertices){
        const dWorld=140*Math.log1p(v.d*1000/140), near=clamp((v.d-.035)/.85);
        const x=(v.x*basis+v.y*cross)/v.d, z=(v.x*cross-v.y*basis)/v.d;
        // Compress horizontal and vertical distance together, preserving the view angle.
        // An inset apron joins the existing stage outside the character clearing.
        const water=v.z<0 && elevation>=0;
        const angle=(water?angularHeight(v.d,0,elevation+1.7):v.angle)*RAD;
        const join=near*near*(3-2*near);
        positions.push(eye.position[0]+x*dWorld,eye.position[1]+dWorld*Math.tan(angle)*scale*join-(1-join)*6,eye.position[2]+z*dWorld);
        const style=v.style.profile,slope=Math.hypot(v.dx,v.dy);
        const forest=style.vegetationCoverage*clamp((style.treelineMeters+320-v.z)/600)*clamp(1.22-slope);
        const stone=clamp(style.rockExposure*(.35+slope)+.45*(1-forest));
        const sunDot=(-v.dx*(light.x*basis+light.z*cross)-v.dy*(light.x*cross-light.z*basis)+light.y)/Math.hypot(1,slope);
        const lit=clamp(.12+sunDot*.88);
        c.copy(green.set(style.foothillColor)).lerp(rock.set(style.rockPalette),stone);
        if(pigment){
          if(water)c.set(moon?'#304860':sunset?'#947f91':'#86abb9');
          colors.push(c.r,c.g,c.b);
          landform.push(v.x,v.y,v.z*.001,1-v.haze);
          geology.push(v.dx,v.dy,v.snow,water?-1:forest);
          continue;
        }
        // Steep rock ribs shed snow. Retain blue reflected light on lee faces.
        const snow=clamp(v.snow*(1.18-.87*slope)+v.channel*.16*v.snow);
        c.lerp(snowColor,snow).multiplyScalar(.50+lit*.69+style.strataStrength*v.channel*.07);
        c.lerp(shade,(1-lit)*(.37+.29*snow));
        if(moon)c.lerp(shade,.54).multiplyScalar(.65);
        if(sunset)c.lerp(shade,.16+.15*v.haze);
        if(water)c.set(moon?'#304860':sunset?'#947f91':'#86abb9');
        c.lerp(air,clamp(v.haze*(moon?.83:1)+.035));
        colors.push(c.r,c.g,c.b);
        surface.push(v.x,v.y,water?0:(1-v.haze)*(.55+.45*forest),1-v.haze);
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geometry.setIndex(indices);
      let material:T.MeshBasicMaterial;
      if(pigment){
        geometry.setAttribute('landform',new T.Float32BufferAttribute(landform,4));
        geometry.setAttribute('geology',new T.Float32BufferAttribute(geology,4));
        const relief=mountainReliefMap(point,dem,mobile);
        ownedTextures.push(relief.texture);
        light.set(light.x*basis+light.z*cross,light.x*cross-light.z*basis,light.y);
        material=paintedMountainMaterial(relief,pigment,{air,snow:snowColor,shade,light,moon,sunset,weather},plate);
      }else{
        geometry.setAttribute('mountainSurface',new T.Float32BufferAttribute(surface,4));
        material=new T.MeshBasicMaterial({vertexColors:true,side:T.FrontSide,fog:false,toneMapped:false,transparent:weather!=='original'});
        material.onBeforeCompile=shader=>{
        shader.vertexShader='attribute vec4 mountainSurface; varying vec4 vMountain;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMountain=mountainSurface;');
        shader.fragmentShader=`varying vec4 vMountain;
          float mountainHash(vec2 p){return fract(sin(mod(dot(p,vec2(27.31,63.19)),6.28318))*4375.813);}
          float mountainPaint(vec2 p){
            vec2 k=floor(p),f=fract(p); f=f*f*(3.-2.*f);
            return mix(mix(mountainHash(k),mountainHash(k+vec2(1,0)),f.x),
                       mix(mountainHash(k+vec2(0,1)),mountainHash(k+vec2(1)),f.x),f.y);
          }\n`+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          vec2 q=vMountain.xy;
          float cuts=mountainPaint(q*2.3);
          float brush=mountainPaint(q*vec2(17.,11.)+cuts*2.);
          float canopy=mountainPaint(q*79.+brush);
          float coverage=length(fwidth(q));
          diffuseColor.rgb *= 1.+vMountain.z*((cuts-.5)*.40/(1.+coverage*3.)+
             (brush-.5)*.31/(1.+coverage*13.)+(canopy-.5)*.24/(1.+coverage*75.));
          diffuseColor.a*=smoothstep(.009,.12,vMountain.w);
          if(diffuseColor.a<.004)discard;`);
        };
      }
      const mesh=new T.Mesh(geometry,material);mesh.name='geographic-mountain-terrain';scene.add(mesh);
      camera.far=Math.max(camera.far,1700+Math.hypot(...eye.position));camera.updateProjectionMatrix();
    }
    // Only retire substitute mountain art after a successful geographic lookup.
    scene.traverse(o=>{
      if(o.name==='encounter-landscape-ridge'||o.name==='alpine-illustrated-distance')o.visible=false;
      if(o.name==='landscape-matte-cordillera-blanca-puna-v1'||o.name==='landscape-matte-guatemala-pine-oak-v1')
        o.children.forEach(layer=>{layer.visible=false;});
      if(o instanceof T.Mesh && o.name==='lab-savanna-hills' && o.geometry.type==='CylinderGeometry')o.visible=false;
      const alpine=(recipe as SceneRecipe&{alpinePlan?:AlpinePlan}).alpinePlan;
      if(alpine && o instanceof T.Mesh && o.name==='alpine-terrain'){
        const ground={...alpine,ridges:[]},p=o.geometry.getAttribute('position');
        for(let i=0;i<p.count;i++){
          const x=p.getX(i),z=p.getZ(i);
          // Remove only the old synthetic mountain term, retaining shore carving.
          if(42-z>140)p.setY(i,p.getY(i)+alpineHeight(ground,x,z)-alpineHeight(alpine,x,z));
        }
        p.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();
      }
    });
    report={status:'ready',observer:point,elevation,heading:0,rangeKm:radius,features,outlines,triangles:indices.length/3,
      message:indices.length?'Terrain sampled in all directions.':'No significant exposed relief in this atmosphere.'};
    scene.userData.mountains=report;updateHeading();
    scene.userData.artRevision=(scene.userData.artRevision??0)+1;
  }
  load().catch(()=>{
    if(controller.signal.aborted)return;
    report={status:'unavailable',observer:point,elevation:0,heading:0,rangeKm:radius,features:[],triangles:0,
      message:'Elevation data unavailable. Showing the authored scenery.'};
    scene.userData.mountains=report;scene.userData.artRevision=(scene.userData.artRevision??0)+1;
  });
  return {updateHeading,dispose:()=>{
    controller.abort();
    ownedTextures.forEach(texture=>texture.dispose());
    ownedTextures=[];
  }};
}
