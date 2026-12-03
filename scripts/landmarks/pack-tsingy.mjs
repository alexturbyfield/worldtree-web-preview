// Encode the baked sculpture using the glTF meshopt extension supported by Three.
import {readFileSync,writeFileSync} from 'node:fs';
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready]);
const path=process.argv[2],raw=readFileSync(path),jsonEnd=20+raw.readUInt32LE(12);
const doc=JSON.parse(raw.toString('utf8',20,jsonEnd)),start=raw.byteOffset+jsonEnd+8;
const positions=new Float32Array(raw.buffer,start,doc.accessors[0].count*3);
const indices=new Uint32Array(raw.buffer,start+positions.byteLength,doc.accessors[1].count);
// A regional survey spans tens of kilometres. Keep a tighter absolute error
// around the camera and lock the shared boundary before combining the indices.
function simplifySurvey(){
  const near=[],far=[];
  for(let t=0;t<indices.length;t+=3){
    const i=indices[t]*3;
    const target=Math.abs(positions[i])<55&&Math.abs(positions[i+2])<75?near:far;
    target.push(indices[t],indices[t+1],indices[t+2]);
  }
  const simplify=(selection,budget,error)=>MeshoptSimplifier.simplify(new Uint32Array(selection),
    positions,3,budget,error,['LockBorder','Sparse','ErrorAbsolute'])[0];
  const rim=simplify(near,390000,.021),region=simplify(far,1050000,1.55);
  const result=new Uint32Array(rim.length+region.length);result.set(rim);result.set(region,rim.length);return result;
}
const faces=process.argv[3]==='--survey'?simplifySurvey():MeshoptSimplifier.simplify(indices,positions,3,960000,.0012)[0];
const [remap,count]=MeshoptEncoder.reorderMesh(faces,true,true);
const sorted=new Float32Array(count*3);
for(let i=0;i<remap.length;i++){
  if(remap[i]===0xffffffff)continue;
  for(let k=0;k<3;k++)sorted[remap[i]*3+k]=Math.round(positions[i*3+k]*256)/256;
}
const attr=MeshoptEncoder.encodeGltfBuffer(new Uint8Array(sorted.buffer),count,12,'ATTRIBUTES');
const index=MeshoptEncoder.encodeGltfBuffer(new Uint8Array(faces.buffer,faces.byteOffset,faces.byteLength),faces.length,4,'TRIANGLES');
const ext='EXT_meshopt_compression';
doc.extensionsUsed=doc.extensionsRequired=[ext];
const pad=n=>(4-(n%4))%4;
const bin=Buffer.concat([attr,Buffer.alloc(pad(attr.length)),index,Buffer.alloc(pad(index.length))]);
doc.buffers=[{byteLength:bin.length},{byteLength:sorted.byteLength+faces.byteLength,extensions:{[ext]:{fallback:true}}}];
doc.bufferViews=[{buffer:1,byteLength:sorted.byteLength,byteStride:12,target:34962,extensions:{[ext]:{buffer:0,byteOffset:0,byteLength:attr.length,byteStride:12,count,mode:'ATTRIBUTES'}}},
  {buffer:1,byteOffset:sorted.byteLength,byteLength:faces.byteLength,target:34963,extensions:{[ext]:{buffer:0,byteOffset:attr.length+pad(attr.length),byteLength:index.length,byteStride:4,count:faces.length,mode:'TRIANGLES'}}}];
doc.accessors[0].count=count;doc.accessors[1].count=faces.length;
const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
for(let i=0;i<sorted.length;i++){const j=i%3;lo[j]=Math.min(lo[j],sorted[i]);hi[j]=Math.max(hi[j],sorted[i]);}
doc.accessors[0].min=lo;doc.accessors[0].max=hi;
const json=Buffer.from(JSON.stringify(doc)),text=Buffer.concat([json,Buffer.alloc(pad(json.length),32)]);
const head=Buffer.alloc(20),binHead=Buffer.alloc(8);
head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+text.length+bin.length,8);
head.writeUInt32LE(text.length,12);head.write('JSON',16);
binHead.writeUInt32LE(bin.length);binHead.write('BIN\0',4);
writeFileSync(path,Buffer.concat([head,text,binHead,bin]));
console.log(faces.length/3,'triangles,',head.readUInt32LE(8),'bytes');
