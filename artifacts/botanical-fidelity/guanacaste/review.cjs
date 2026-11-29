const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp'),crypto=require('node:crypto');
(async()=>{
 const dir=__dirname;
 const cells=[];
 for(const [x,stage,label] of [[0,'before','Retained encounter tree'],[1,'after','Guanacaste candidate']]){
   for(const [y,view] of ['front','side','branches'].entries()){
    const top=y*294,left=x*480;
    const title=Buffer.from('<svg width="480" height="24"><rect width="480" height="24" fill="#23312a"/><text x="12" y="17" fill="white" font-family="Arial" font-size="13">'+label+' · '+view+'</text></svg>');
    cells.push({input:title,left,top},{input:await sharp(path.join(dir,stage,view+'.png')).resize(480,270).png().toBuffer(),left,top:top+24});
   }
 }
 await sharp({create:{width:960,height:882,channels:3,background:'#e2e8e1'}}).composite(cells).png().toFile(path.join(dir,'review.png'));
 const files=['src/lib/studio/guanacaste.ts','src/lib/studio/groups.ts','src/lib/studio/renderer.ts','src/lib/studio/atlas.ts','src/components/TreeLaboratory.tsx','src/lib/forest/tropical-dry-forest.ts'];
 const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
 fs.writeFileSync(path.join(dir,'provenance.json'),JSON.stringify({base:require('child_process').execFileSync('git',['rev-parse','HEAD']).toString().trim(),files:Object.fromEntries(files.map(f=>[f,hash(f)])),render:'playwright, Chromium SwiftShader, 640x360, horizontal/vertical model scale preserved',reviewer:'primary agent, direct visual inspection',humanApproval:null},null,2));
})();
