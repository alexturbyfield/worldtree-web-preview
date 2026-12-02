import * as T from 'three';

export type Point=[number,number,number];
export type Random=()=>number;
export const smooth=T.MathUtils.smoothstep;
export const mix=T.MathUtils.lerp;
export const clamp=T.MathUtils.clamp;

export function terrain(span:number,segments:number,height:(x:number,z:number)=>number,
  paint:(out:T.Color,x:number,z:number,y:number)=>void,material:T.MeshStandardMaterial){
  const geometry=new T.PlaneGeometry(span,span,segments,segments);
  geometry.rotateX(-Math.PI/2);
  const position=geometry.getAttribute('position'),pigment=new T.Color(),colors=new Float32Array(position.count*3);
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),y=height(x,z);
    position.setY(i,y);paint(pigment,x,z,y);pigment.toArray(colors,i*3);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,material);
  mesh.name='landmark-terrain';mesh.receiveShadow=true;
  return mesh;
}

export function batch(group:T.Group,name:string,geometry:T.BufferGeometry,instances:{at:Point;size:Point;color:string|T.Color;turn?:number}[]){
  const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.96}),instances.length);
  const o=new T.Object3D(),pigment=new T.Color();
  for(const [i,item] of instances.entries()){
    o.position.set(...item.at);o.scale.set(...item.size);o.rotation.y=item.turn??0;o.updateMatrix();
    mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,pigment.set(item.color));
  }
  mesh.name=name;mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);return mesh;
}

// Contiguous rings retain taper and radial normals even in narrow twigs.
export class BranchBatch {
  private positions:number[]=[];
  private normals:number[]=[];
  private colors:number[]=[];
  add(a:T.Vector3,b:T.Vector3,r0:number,r1:number,color:T.Color){
    const forward=b.clone().sub(a).normalize(),u=new T.Vector3().crossVectors(forward,
      Math.abs(forward.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize();
    const v=new T.Vector3().crossVectors(forward,u);
    for(let i=0;i<7;i++){
      for(const [end,side] of [[0,i],[0,i+1],[1,i],[0,i+1],[1,i+1],[1,i]]){
        const theta=side*Math.PI*2/7;
        const n=u.clone().multiplyScalar(Math.cos(theta)).addScaledVector(v,Math.sin(theta));
        this.normals.push(n.x,n.y,n.z);
        const point=(end?b:a).clone().addScaledVector(n,end?r1:r0);
        this.positions.push(point.x,point.y,point.z);
        const light=.84+.16*Math.sin(theta+end*.38);
        this.colors.push(color.r*light,color.g*light,color.b*light);
      }
    }
  }
  mount(group:T.Group){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
    geometry.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));
    mesh.name='landmark-hero-wood';mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);return mesh;
  }
}

const noise=`
float landHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float landNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(landHash(i),landHash(i+vec2(1,0)),f.x),mix(landHash(i+vec2(0,1)),landHash(i+1.),f.x),f.y);
}`;

export function earthMaterial(type:'stone'|'pan'|'sand'|'rockface'|'forest'|'salt'){
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.97});
  material.customProgramCacheKey=()=> 'landmark-earth-'+type;
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 landPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nlandPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 landPoint;\n'+noise+'\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=landPoint.xz;
      float n=landNoise(p*.87);float grain=landNoise(p*14.);
      float detail=1.-smoothstep(.07,.24,length(fwidth(p)));
      diffuseColor.rgb*=.89+.21*n+(grain-.5)*.23*detail;
      ${type==='pan'||type==='salt'?`
        vec2 cell=p*${type==='salt'?'1.10':'2.4'},q=fract(cell);
        vec2 id=floor(cell);
        float first=8.,second=8.;
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
          vec2 tag=vec2(float(x),float(y));
          vec2 other=tag+vec2(landHash(id+tag),landHash(id+tag+17.3))*.56+.22;
          float d=dot(other-q,other-q);
          if(d<first){second=first;first=d;}else if(d<second)second=d;
        }
        float seam=1.-smoothstep(.006,.036,second-first);
        diffuseColor.rgb*=1.-seam*detail*${type==='salt'?'.25':'.38'};
      `:''}
      ${type==='sand'?`
        float rip=.5+.5*sin(p.y*13.9+p.x*2.8+2.9*landNoise(p*.32));
        diffuseColor.rgb*=1.-pow(rip,9.)*detail*.16;
      `:''}
      ${type==='rockface'?`
        float fissure=landNoise(vec2((p.x+p.y*.3)*.9,landPoint.y*.031));
        float strata=sin(landPoint.y*1.11+landNoise(p*.04)*3.8);
        float strataDetail=1.-smoothstep(.23,1.7,length(fwidth(landPoint)));
        diffuseColor.rgb*=.88+.15*fissure+.065*strata*strataDetail;
      `:''}`);
  };
  return material;
}
