const fs=require('fs'),sharp=require('sharp'),crypto=require('crypto'),cp=require('child_process');
const root='artifacts/tree-quality';
(async()=>{
const ids=['oak','ponderosa','cedar','silver-birch'],tiles=[];
for(let i=0;i<ids.length;i++)for(const [j,mode]of ['before','after'].entries()){
 const id=ids[i],file=`${root}/${mode}/${id}${id==='ponderosa'||id==='cedar'?'':'-wood'}.png`;
 tiles.push({input:await sharp(file).resize(480,270).extend({top:26,background:'#24332c'}).composite([{input:Buffer.from(`<svg width="480" height="26"><text x="10" y="19" fill="white" font-size="16">${mode.toUpperCase()} · ${id}</text></svg>`),top:0,left:0}]).png().toBuffer(),left:j*480,top:i*296});
}
await sharp({create:{width:960,height:1184,channels:3,background:'#24332c'}}).composite(tiles).png().toFile(root+'/comparison.png');
for(const view of ['hero','inspection']){
 const entries=require('../../src/lib/forest/environment-registry.json').entries,parts=[];
 for(let i=0;i<entries.length;i++)for(const [j,mode]of ['before','after'].entries()){
 const id=entries[i].id,idx=i*2+j;parts.push({input:await sharp(`${root}/protected/${mode}/${id}-${view}.png`).resize(320,180).extend({top:24,background:'#24332c'}).composite([{input:Buffer.from(`<svg width="320" height="24"><text x="6" y="18" fill="white" font-size="14">${id} · ${mode}</text></svg>`),top:0,left:0}]).png().toBuffer(),left:idx%4*320,top:Math.floor(idx/4)*204});
 }await sharp({create:{width:1280,height:Math.ceil(entries.length*2/4)*204,channels:3,background:'#24332c'}}).composite(parts).png().toFile(`${root}/protected/${view}-comparison.png`);
}
const before=require('./before/stats.json'),after=require('./after/stats.json');
const stats=after.map((r,i)=>({...r,geometryCountsPreserved:r.triangles===before[i].triangles&&r.calls===before[i].calls}));
const files=['src/lib/forest/paint-assets.ts','src/lib/forest/painted-renderer.ts','src/lib/studio/atlas.ts','src/lib/studio/renderer.ts'];
fs.writeFileSync(root+'/provenance.json',JSON.stringify({baseCommit:cp.execFileSync('git',['rev-parse','HEAD']).toString().trim(),seed:'29',appearance:'garden',resolution:[640,360],wind:false,source:files.map(path=>({path,sha256:crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex')})),stats,texture:{width:512,height:256,estimatedRGBABytesWithMipmaps:Math.ceil(512*256*4*4/3)},humanApproved:false},null,2));
console.log('comparison, protected sheets and provenance written');
})().catch(e=>{console.error(e);process.exitCode=1});
