const fs=require('fs'),p='src/lib/forest/tropical-pine.ts';let s=fs.readFileSync(p,'utf8');const needle='hero.height*=sy;disposeOaks.push';const replacement=`hero.height*=sy;
+ if(overhead){
+  // Frozen reference-sun projection creates shared physical openings across overlapping crowns.
+  // Leaves are actually absent in these apertures; all receiving surfaces use the normal shadow map.
+  const openings=(x:number,z:number)=>expansionCommunity(p,x*8,z*8)*.68+expansionCommunity(p,x*23+17,z*23-11)*.32;
+  hero.sprays=hero.sprays.filter(s=>{const wx=x+s.position[0],wy=height(x,z)+s.position[1],wz=z+s.position[2];let gx=wx,gz=wz;for(let step=0;step<3;step++){const drop=Math.max(0,wy-height(gx,gz));gx=wx+drop*30/38;gz=wz-drop*22/38;}const gap=Math.max(openings(gx,gz),openings(gx+.45,gz),openings(gx-.45,gz),openings(gx,gz+.45),openings(gx,gz-.45));return gap<.54;});
+ }
+ disposeOaks.push`.replaceAll('\n+','\n');if(!s.includes(needle))throw Error('Target not found');s=s.replace(needle,replacement);fs.writeFileSync(p,s);const capture=fs.readFileSync('artifacts/tropical-pine-full-canopy/capture.cjs','utf8').replaceAll('artifacts/tropical-pine-full-canopy/','artifacts/tropical-pine-dapple/');fs.writeFileSync('artifacts/tropical-pine-dapple/capture.cjs',capture);
