import * as T from 'three';

// Tetrahedral gradient noise keeps fracture fields independent of the cave mesh and UVs.
const iceField = /* glsl */`
vec3 iceGradient(vec3 cell) {
  vec3 p = fract(cell * vec3(.1031,.1030,.0973));
  p += dot(p,p.yxz+33.33);
  return fract((p.xxy+p.yzz)*p.zyx)*2.-1.;
}
float iceNoise(vec3 p) {
  vec3 cell=floor(p+dot(p,vec3(1./3.)));
  vec3 v=p-cell+dot(cell,vec3(1./6.));
  vec3 order=step(v.yzx,v.xyz), other=1.-order;
  vec3 i=min(order,other.zxy),j=max(order,other.zxy);
  vec3 a=v-i+1./6.,b=v-j+1./3.,c=v-.5;
  vec4 w=max(.6-vec4(dot(v,v),dot(a,a),dot(b,b),dot(c,c)),0.);
  w*=w;
  return 40.*dot(w*w,vec4(dot(iceGradient(cell),v),dot(iceGradient(cell+i),a),
    dot(iceGradient(cell+j),b),dot(iceGradient(cell+1.),c)));
}
float iceLens(vec3 p) {
  vec3 q=vec3(p.x+.38*p.z,p.y-.15*p.z,p.z);
  float bend=iceNoise(q*.43);
  return iceNoise(q*vec3(.62,2.7,.88)+bend*1.1)+.23*iceNoise(q*3.1);
}
`;

export function shadeGlacierIce(material:T.MeshPhysicalMaterial){
  material.roughness=.37;
  material.clearcoat=.27;
  material.clearcoatRoughness=.33;
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 icePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nicePoint=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 icePoint;\n'+iceField+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float rind=iceNoise(icePoint*3.7)+.18*iceNoise(icePoint*12.7);
      diffuseColor.rgb*=.88+.22*rind;
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      vec3 tx=cross(dy,normal),ty=cross(normal,dx);
      float det=dot(dx,tx);
      normal=normalize(normal-sign(det)*.014*(dFdx(rind)*tx+dFdy(rind)*ty)/max(abs(det),.000001));
      vec3 inwardView=refract(normalize(-vViewPosition),normal,1./1.31);
      vec3 ray=inverseTransformDirection(inwardView,viewMatrix);
      float cosine=max(.35,-dot(inwardView,normal));
      // Sample inclined, clouded seams at three physical depths along the refracted ray.
      vec3 inclusions=vec3(0.);
      for(int layer=0;layer<3;layer++){
        float depth=.09+.28*float(layer*layer);
        vec3 samplePoint=icePoint+ray*(depth/cosine);
        float lens=iceLens(samplePoint);
        float haze=smoothstep(-.17,.74,lens);
        float seam=1.-smoothstep(.013,.065+fwidth(lens),abs(lens-.20));
        float broken=smoothstep(-.4,.36,iceNoise(samplePoint*1.3));
        vec3 tint=mix(vec3(.10,.35,.43),vec3(.012,.13,.29),depth*.8);
        inclusions+=tint*(.23*haze+seam*broken*.65)*exp(-depth*.9);
      }
      diffuseColor.rgb+=inclusions*.43;
      totalEmissiveRadiance+=inclusions*(.19+.33*smoothstep(8.,29.,-icePoint.z));
    `);
  };
  material.customProgramCacheKey=()=>'glacier-refracted-layers-v1';
}
