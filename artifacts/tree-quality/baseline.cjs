const fs=require('fs'),cp=require('child_process');
const files=['src/lib/forest/paint-assets.ts','src/lib/forest/painted-renderer.ts','src/lib/studio/renderer.ts','src/lib/studio/atlas.ts'];
const changed=files.map(file=>[file,fs.readFileSync(file)]);
try{for(const file of files)fs.writeFileSync(file,cp.execFileSync('git',['show','HEAD:'+file]));
const r=cp.spawnSync(process.execPath,['artifacts/bounded-resolver/protected-capture.cjs','before'],{stdio:'inherit',env:{...process.env,WILDLOOM_CAPTURE_ROOT:'artifacts/tree-quality/protected'}});if(r.status)process.exitCode=r.status;
}finally{for(const [file,buffer]of changed)fs.writeFileSync(file,buffer);}
