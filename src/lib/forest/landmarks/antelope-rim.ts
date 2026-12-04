import * as T from 'three';
import {batch,type Point} from './geometry';
import {randomSource} from '../random';

const {sin,cos,exp,abs}=Math;
const smooth=T.MathUtils.smoothstep;
const ridge=(x:number)=>exp(-x*x);

// Follow both actual top edges of the slot. Outside the chamber, the banks
// converge into the dry wash, then climb into the more distant plateau.
export function mountAntelopeRim(group:T.Group,wall:T.BufferGeometry,rows:number,columns:number){
  const edge=wall.getAttribute('position'),rng=randomSource('antelope-rim');
  const grid=144,extension=88,along=rows+2*extension;
  const shrubs:{at:Point;size:Point;color:string;turn:number}[]=[];
  const warm=new T.Color('#c68261'),pale=new T.Color('#dcac80'),color=new T.Color();
  const material=new T.MeshStandardMaterial({roughness:.95,side:T.DoubleSide,vertexColors:true});
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 rim;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rim=position;');
    s.fragmentShader='varying vec3 rim;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float bed=rim.y+.065*rim.x+.06*rim.z+.14*sin(rim.z*.54+rim.x*.31);
      float phase=bed*63.+2.4*sin(bed*7.2)+.8*sin(rim.z*1.45+.5*sin(rim.x));
      float fine=sin(phase)*(1.-smoothstep(.25,2.8,fwidth(phase)));
      float grain=fract(sin(dot(floor(rim.xz*95.),vec2(19.7,73.3)))*3415.6);
      diffuseColor.rgb*=.98+.030*fine+.015*sin(bed*8.)+.048*(grain-.5);
    `);
  };
  for(const side of [-1,1]){
    const geo=new T.PlaneGeometry(1,1,grid,along),p=geo.attributes.position;
    const colors=new Float32Array(p.count*3);
    for(let j=0;j<=along;j++){
      const row=T.MathUtils.clamp(j-extension,0,rows);
      const iEdge=row*(columns+1)+(side===1?0:columns);
      const opposite=row*(columns+1)+(side===1?columns:0);
      const outside=abs(j-extension-row);
      const run=outside*(.42+.038*outside);
      const z=edge.getZ(iEdge)+(j<extension?run:-run);
      const merge=smooth(run,0,16);
      const mid=(edge.getX(iEdge)+edge.getX(opposite))*.5;
      const midY=(edge.getY(iEdge)+edge.getY(opposite))*.5;
      const lipX=T.MathUtils.lerp(edge.getX(iEdge),mid,merge);
      const lipY=T.MathUtils.lerp(edge.getY(iEdge),midY,merge);
      for(let i=0;i<=grid;i++){
        const u=i/grid,d=8*u+445*u*u, x=lipX+side*d;
        const k=j*(grid+1)+i;
        const shoulder=1-exp(-d*.65);
        const distantWash=smooth(run,10,68);
        const wash=lipY*(1-smooth(run,0,15))+.8*sin(z*.041)*merge+8.8*distantWash;
        const pedestal=(10.8-8.8*distantWash)*smooth(d,0,16)*smooth(run,0,15);
        const crest=d-24-6*sin(z*.052+side);
        const knoll= ridge(crest/13)*(side<0?6:3.9);
        const rolling=.81*sin(x*.12+z*.091)+.37*sin(x*.32-z*.17)+.15*sin(z*.43+x*.29);
        const shelf=d+.21*z+2.2*sin(z*.17)+1.3*sin(x*.19);
        // Individual ledges peter out along the wash. A tight transition
        // on their lower face catches light along a broken bedding edge.
        const bench=d-6.4-2.1*sin(z*.19+side)-.14*z*side;
        const lip=exp(-abs(bench)*(bench<0?4.5:.48))*ridge((z+4*side)/17);
        const escarpment=1.85*smooth(crest,-7,-5.7)*ridge((crest+4)/7);
        const steps=.76*lip+escarpment+.29*sin(shelf*.78)*ridge((d-6)/10);
        const mesas=smooth(Math.hypot(x,z),57,145)*(8+7*sin(.021*x+.011*z)+4*cos(z*.048))+
          2*smooth(-z,95,180)*Math.tanh(3*sin(.021*x+.007*z));
        const y=wash+pedestal+shoulder*(knoll+rolling+steps+mesas);
        p.setXYZ(k,x,y,z);color.copy(warm).lerp(pale,.21+.15*sin(shelf*.54)+.13*cos(z*.28+x*.47));
        color.multiplyScalar(.97-.13*exp(-abs(bench+.20)*4)*ridge((z+4*side)/17));color.toArray(colors,k*3);
        if(d>12&&d<120&&abs(z)<160&&rng()<.026*(.6+.4*cos(z*.41+d*.29))){
          const size=.21+rng()*.37;
          shrubs.push({at:[x,y+.12,z],size:[size*1.25,size*.7,size],color:rng()>.5?'#746e46':'#85805a',turn:rng()*6.28});
        }
      }
    }
    // Build discontinuous bedding ledges directly on the banks. Each lower
    // ring samples the local ground, burying the foot even on a steep slope.
    const slabPositions:number[]=[],slabColors:number[]=[],indices:number[]=[];
    const sample=(u:number,v:number)=>{
      const i=Math.min(grid-1,Math.max(0,Math.floor(u))),j=Math.min(along-1,Math.max(0,Math.floor(v)));
      const k=j*(grid+1)+i, f=u-i,g=v-j;
      const read=(axis:0|1|2)=>T.MathUtils.lerp(
        T.MathUtils.lerp(p.getComponent(k,axis),p.getComponent(k+1,axis),f),
        T.MathUtils.lerp(p.getComponent(k+grid+1,axis),p.getComponent(k+grid+2,axis),f),g);
      return [read(0),read(1),read(2)];
    };
    for(let patch=0;patch<64;patch++){
      const u=10+rng()*29,v=extension+12+rng()*(rows-24),phase=rng()*6.28;
      const width=3+rng()*4,length=5+rng()*21,height=.23+rng()*.83;
      const start=slabPositions.length/3,sides=34;
      const center=sample(u,v);
      const rings=[[.90,-.24],[.94,.19],[1.0,.28],[.94,.35],[.96,.57],[1.0,.65],[.95,.72],[.75,.90],[.37,.98],[.001,1]];
      rings.forEach(([radius,h],ring)=>{
        for(let a=0;a<sides;a++){
          const t=a*2*Math.PI/sides,form=radius*(1+.08*sin(t*3+phase)+.05*cos(t*5-phase));
          const [x,floor,z]=sample(u+width*form*cos(t),v+length*form*sin(t));
          // The uphill side disappears into the bed, leaving a broken
          // exposed edge on the downhill side.
          const emergence=.63+.45*cos(t+phase)*radius;
          const y=T.MathUtils.lerp(floor,center[1],.15*radius)+height*(h*emergence-.23);
          slabPositions.push(x,ring===0?Math.min(y,floor-.18):y,z);
          color.set('#cf916b').multiplyScalar([.69,.72,.95,.78,.83,1,.87,.99,1.02,1.01][ring]);
          slabColors.push(color.r,color.g,color.b);
          if(ring){const a0=start+(ring-1)*sides+a,b0=start+(ring-1)*sides+(a+1)%sides;
            indices.push(a0,b0,a0+sides,b0,b0+sides,a0+sides);}
        }
      });
    }
    const slabs=new T.BufferGeometry();
    slabs.setAttribute('position',new T.Float32BufferAttribute(slabPositions,3));
    slabs.setAttribute('color',new T.Float32BufferAttribute(slabColors,3));
    slabs.setIndex(indices);slabs.computeVertexNormals();
    const ledges=new T.Mesh(slabs,material);ledges.castShadow=ledges.receiveShadow=true;group.add(ledges);
    geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.computeVertexNormals();
    const bank=new T.Mesh(geo,material);bank.name='Navajo sandstone rim';bank.receiveShadow=bank.castShadow=true;group.add(bank);
  }
  batch(group,'desert scrub',new T.IcosahedronGeometry(1,0),shrubs);
}
