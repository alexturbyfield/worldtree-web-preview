import {randomSource} from '../forest/random';
import {batchSpecies} from './species-v1';
import type {StudioSettings} from './groups';
export const studioAtlasLabels=['Oval leaf fan','Lanceolate fan','Layered broadleaf','Small leaf spray','Blossom cloud','Cupped petals','Hanging blossoms','Small flower spray','Fir bough','Drooping fir spray','Needle branchlet','Fine needle fan'];
const cache=new Map<string,HTMLCanvasElement>();
/** Sparse oak sprig study: nine lobed leaves on connected, unequal twig forks. */
function drawOakLeafSpray(ctx:CanvasRenderingContext2D,q:StudioSettings){
  const shape=randomSource(q.structure+'|oak-spray-study'),paint=randomSource(q.appearance+'|oak-spray-study');
  const twig=(points:number[])=>{ctx.beginPath();ctx.moveTo(points[0],points[1]);ctx.bezierCurveTo(points[2],points[3],points[4],points[5],points[6],points[7]);ctx.strokeStyle='#77845a';ctx.lineWidth=.009;ctx.stroke();ctx.strokeStyle='rgba(202,204,137,.55)';ctx.lineWidth=.003;ctx.stroke();};
  twig([.5,.9,.47,.68,.54,.4,.49,.13]);twig([.49,.7,.43,.58,.35,.49,.27,.29]);twig([.5,.56,.61,.54,.68,.44,.73,.28]);twig([.49,.73,.6,.74,.7,.68,.78,.56]);
  const leaves=[ [.45,.72,-2.8,.24],[.57,.72,-.25,.24],[.37,.5,-2.8,.23],[.27,.29,-1.9,.2],[.48,.46,-2.1,.23],[.51,.23,-1.48,.18],[.62,.49,-.9,.24],[.73,.28,-1.15,.19],[.74,.61,-.8,.19] ];
  for(const [x,y,angle,length] of leaves){
    const l=length*(.94+shape()*.12),w=l*(q.palette==='sage'?.66:.48),c=(paint()-.5)*16;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle+(shape()-.5)*.15);ctx.scale(l,w);
    ctx.beginPath();ctx.moveTo(-.065,0);ctx.lineTo(.07,0);ctx.strokeStyle='#87965e';ctx.lineWidth=.026;ctx.stroke();
    const leaf=new Path2D();leaf.moveTo(0,0);
    leaf.bezierCurveTo(.08,-.08,.05,-.28,.18,-.22);leaf.bezierCurveTo(.22,-.5,.4,-.52,.39,-.22);leaf.bezierCurveTo(.48,-.55,.62,-.48,.55,-.18);leaf.bezierCurveTo(.68,-.43,.81,-.34,.72,-.12);leaf.bezierCurveTo(.83,-.25,.91,-.14,1,0);
    leaf.bezierCurveTo(.91,.16,.84,.27,.73,.12);leaf.bezierCurveTo(.81,.35,.66,.45,.56,.19);leaf.bezierCurveTo(.63,.5,.47,.55,.4,.23);leaf.bezierCurveTo(.42,.52,.22,.49,.18,.22);leaf.bezierCurveTo(.06,.29,.08,.08,0,0);leaf.closePath();
    const gradient=ctx.createLinearGradient(.15,-.5,.65,.48);gradient.addColorStop(0,`rgb(${157+c},${188+c},${99+c})`);gradient.addColorStop(.45,`rgb(${99+c},${153+c},${79+c})`);gradient.addColorStop(1,`rgb(${53+c},${104+c},${76+c})`);ctx.fillStyle=gradient;ctx.fill(leaf);
    ctx.save();ctx.clip(leaf);ctx.strokeStyle='rgba(221,222,151,.55)';ctx.lineWidth=.016;ctx.beginPath();ctx.moveTo(.02,0);ctx.quadraticCurveTo(.5,-.025,.94,0);ctx.stroke();
    for(const t of [.24,.44,.64,.8])for(const sign of [-1,1]){ctx.strokeStyle=sign<0?'rgba(225,224,158,.32)':'rgba(31,78,57,.3)';ctx.lineWidth=.009;ctx.beginPath();ctx.moveTo(t-.07,0);ctx.quadraticCurveTo(t+.02,sign*.1,t+.07,sign*.3);ctx.stroke();}ctx.restore();
    ctx.strokeStyle='rgba(206,218,137,.4)';ctx.lineWidth=.012;ctx.stroke(leaf);ctx.restore();
  }
}
/** Tropical sprays share the existing alpha atlas and Sage paint, with distinct leaf architecture. */
function drawEmergentSpray(ctx:CanvasRenderingContext2D,q:StudioSettings){
  const id=q.presetId!,rand=randomSource(q.structure+'|emergent-spray|'+id),paint=randomSource(q.appearance+'|emergent-paint|'+id),palmate=id==='kapok'||batchSpecies[id]?.form==='baobab',pinnate=id==='mahogany',count=palmate?7:pinnate?7:5;
  ctx.strokeStyle='#687750';ctx.lineWidth=.009;ctx.beginPath();ctx.moveTo(.5,.92);ctx.quadraticCurveTo(.48,.57,.5,palmate?.58:.12);ctx.stroke();
  for(let i=0;i<count;i++){
    const side=i%2?1:-1,terminal=pinnate&&i===count-1,t=(i+.7)/(count+1),x=palmate?.5:terminal?.5:.5+side*.15,y=palmate?.64:pinnate?(terminal?.14:.8-Math.floor(i/2)*.2):.85-t*.68;
    const angle=palmate?-Math.PI/2+(i-3)*.37+(rand()-.5)*.07:terminal?-Math.PI/2:side>0?-.52-rand()*.2:Math.PI+.52+rand()*.2;
    const length=(palmate?.37:pinnate?.24:.29)*(.88+rand()*.2),width=length*(batchSpecies[id]?.form==='baobab'?.47:palmate?.27:pinnate?.62:id==='dipterocarp-alatus'?.39:.65);
    ctx.beginPath();ctx.moveTo(.5,y+.055);ctx.lineTo(x,y);ctx.strokeStyle='#72805a';ctx.lineWidth=.007;ctx.stroke();
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);const leaf=new Path2D();leaf.moveTo(0,0);
    leaf.bezierCurveTo(length*.22,-width*.6,length*.7,-width*.55,length*.91,-width*.08);leaf.lineTo(length,0);leaf.bezierCurveTo(length*.69,width*.5,length*.2,width*.62,0,0);leaf.closePath();
    const c=(paint()-.5)*14,g=ctx.createLinearGradient(0,-width,length*.2,width);g.addColorStop(0,`rgb(${160+c},${183+c},${113+c})`);g.addColorStop(.5,`rgb(${100+c},${147+c},${91+c})`);g.addColorStop(1,`rgb(${55+c},${101+c},${80+c})`);ctx.fillStyle=g;ctx.fill(leaf);
    ctx.save();ctx.clip(leaf);ctx.strokeStyle='rgba(212,218,155,.44)';ctx.lineWidth=.003;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(length*.94,0);ctx.stroke();
    for(const t of [.25,.43,.61,.77])for(const sign of [-1,1]){ctx.strokeStyle='rgba(196,209,148,.2)';ctx.lineWidth=.0015;ctx.beginPath();ctx.moveTo(length*(t-.08),0);ctx.quadraticCurveTo(length*t,width*sign*.15,length*(t+.07),width*sign*.38);ctx.stroke();}
    ctx.restore();ctx.restore();
  }
}
/** Palmate blades, strap leaves and pinnate palm fronds use the same cutout atlas. */
function drawSpecialFoliage(ctx:CanvasRenderingContext2D,q:StudioSettings,underside=false){
 const form=batchSpecies[q.presetId!].form,paint=randomSource(q.appearance+'|special-foliage|'+form),shape=randomSource(q.structure+'|special-foliage-shape|'+form),c=(paint()-.5)*12;
 const gradient=ctx.createLinearGradient(.2,.1,.7,.9);gradient.addColorStop(0,`rgb(${(underside?196:165)+c},${(underside?207:188)+c},${(underside?178:122)+c})`);gradient.addColorStop(.48,`rgb(${(underside?156:100)+c},${(underside?179:150)+c},${(underside?151:91)+c})`);gradient.addColorStop(1,`rgb(${(underside?113:52)+c},${(underside?143:100)+c},${(underside?122:79)+c})`);ctx.fillStyle=underside?'#b8c9ad':gradient;
 if(form==='palmate'){
  const shape=randomSource(q.structure+'|palmate-lobes'),leaf=new Path2D();for(let i=0;i<=144;i++){const a=i/144*Math.PI*2-Math.PI/2,r=.17+.27*Math.pow((1+Math.cos((a+Math.PI/2)*8))/2,.28),x=.5+Math.cos(a)*r,y=.5+Math.sin(a)*r*(.94+shape()*.025);if(i)leaf.lineTo(x,y);else leaf.moveTo(x,y);}leaf.closePath();ctx.fill(leaf);ctx.save();ctx.clip(leaf);ctx.strokeStyle='rgba(210,224,167,.62)';ctx.lineWidth=.007;for(let i=0;i<8;i++){const a=i/8*Math.PI*2-Math.PI/2;ctx.beginPath();ctx.moveTo(.5,.5);ctx.lineTo(.5+Math.cos(a)*.41,.5+Math.sin(a)*.41);ctx.stroke();}ctx.restore();
 }else if(form==='rosette'){
  const leaf=new Path2D();leaf.moveTo(.5,.96);leaf.bezierCurveTo(.19,.66,.29,.27,.5,.035);leaf.bezierCurveTo(.71,.28,.81,.67,.5,.96);leaf.closePath();ctx.fill(leaf);ctx.strokeStyle='rgba(210,224,155,.65)';ctx.lineWidth=.012;ctx.beginPath();ctx.moveTo(.5,.93);ctx.quadraticCurveTo(.51,.55,.5,.07);ctx.stroke();
 }else{
  ctx.strokeStyle='#a1b574';ctx.lineWidth=.012;ctx.beginPath();ctx.moveTo(.5,.96);ctx.quadraticCurveTo(.47,.5,.5,.045);ctx.stroke();
  if(q.botanicalForm||['coconut','date'].includes(batchSpecies[q.presetId!].habit?.terminalLeaves??'')){
    // Group fine pinnae into separated tapered marks that survive the small atlas.
    for(let row=0;row<24;row++)for(const side of [-1,1]){
      const t=(row+.5)/24, y=.90-t*.81, reach=.45*Math.pow(Math.sin(t*Math.PI),.58);
      const x=.5+side*reach, tipY=y-.055-shape()*.035;
      ctx.beginPath();ctx.moveTo(.5,y);
      ctx.quadraticCurveTo(.5+side*reach*.62,y-.018,x,tipY);
      ctx.quadraticCurveTo(.5+side*reach*.56,y-.048,.5,y-.017);
      ctx.closePath();ctx.fill();
    }
    return;
  }
  for(let i=0;i<18;i++)for(const sign of [-1,1]){const t=(i+1)/20,y=.91-t*.84,span=.36*Math.pow(Math.sin(t*Math.PI),.62),tipX=.5+sign*span,tipY=y-.1-.035*shape();const leaf=new Path2D();leaf.moveTo(.5,y);leaf.bezierCurveTo(.5+sign*span*.4,y+.014,tipX,tipY+.025,tipX,tipY);leaf.bezierCurveTo(.5+sign*span*.6,y-.078,.5,y-.038,.5,y);leaf.closePath();ctx.fill(leaf);}
 }
}
/** V1 leaf arrangements for the next coverage-priority models; shared cutout material. */
function drawPrioritySpray(ctx:CanvasRenderingContext2D,q:StudioSettings){
 const shape=batchSpecies[q.presetId!].leafShape,rand=randomSource(q.structure+'|priority-leaf'),paint=randomSource(q.appearance+'|priority-pigment');
 ctx.strokeStyle='#778257';ctx.lineWidth=.008;ctx.beginPath();ctx.moveTo(.5,.93);ctx.lineTo(.5,.15);ctx.stroke();
 const leaves: number[][]=[];
 if(shape==='trifoliate'){for(const y of [.66,.33])for(let j=0;j<3;j++)leaves.push([.5,y,-Math.PI/2+(j-1)*.9,.25,.52]);}
 else for(let i=0;i<5;i++){const side=i%2?1:-1;leaves.push([.5+side*.09,.8-i*.14,side>0?-.6:Math.PI+.6,shape==='small-oval'?.2:shape==='large-entire'?.29:.25,shape==='small-oval'?.78:.62]);}
 for(const [x,y,angle,length,width] of leaves){ctx.save();ctx.translate(x,y);ctx.rotate(angle+(rand()-.5)*.12);const l=length*(.94+rand()*.12),w=l*width,leaf=new Path2D();leaf.moveTo(0,0);leaf.bezierCurveTo(l*.2,-w*.63,l*.8,-w*.6,l,0);leaf.bezierCurveTo(l*.75,w*.55,l*.2,w*.63,0,0);leaf.closePath();const c=(paint()-.5)*12,g=ctx.createLinearGradient(0,-w,l*.3,w);g.addColorStop(0,`rgb(${158+c},${184+c},${119+c})`);g.addColorStop(.5,`rgb(${96+c},${143+c},${91+c})`);g.addColorStop(1,`rgb(${53+c},${100+c},${79+c})`);ctx.fillStyle=g;ctx.fill(leaf);ctx.strokeStyle='rgba(212,221,166,.45)';ctx.lineWidth=.003;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(l*.94,0);ctx.stroke();ctx.restore();}
}
/** Reuses the atlas pipeline; silhouette shapes are V1 species design studies. */
function drawLibrarySpray(ctx:CanvasRenderingContext2D,q:StudioSettings){
  const species=batchSpecies[q.presetId!],rand=randomSource(q.structure+'|library-atlas|'+q.presetId),paint=randomSource(q.appearance+'|library-atlas|'+q.presetId);
  const terminal=species.habit?.terminalLeaves;
  if(species.habit?.rodLeaves){
    ctx.fillStyle='#a1ab88';ctx.beginPath();ctx.moveTo(.5,.97);
    ctx.bezierCurveTo(.17,.82,.05,.08,.42,.13);ctx.quadraticCurveTo(.50,.21,.57,.13);
    ctx.bezierCurveTo(.94,.05,.84,.78,.5,.97);ctx.fill();return;
  }
  if(terminal==='yucca'){
    ctx.fillStyle='#9eb1a5';ctx.beginPath();ctx.moveTo(.39,.96);ctx.quadraticCurveTo(.03,.56,.49,.04);
    ctx.quadraticCurveTo(.89,.56,.61,.96);ctx.fill();return;
  }
  if(species.habit?.largeOpposite){
    ctx.strokeStyle='#96a076';ctx.lineWidth=.016;ctx.beginPath();ctx.moveTo(.50,.96);ctx.lineTo(.49,.10);ctx.stroke();
    for(let j=0;j<2;j++)for(const sign of [-1,1]){
      const y=.87-j*.38,x=.49+sign*(.39-j*.06);
      ctx.fillStyle=sign<0?'#8ca174':'#749368';ctx.beginPath();ctx.moveTo(.49,y);
      ctx.bezierCurveTo(.49+sign*.24,y+.08,x+sign*.04,y-.15,x,y-.36);
      ctx.bezierCurveTo(x-sign*.25,y-.36,.49,y-.18,.49,y);ctx.fill();
      ctx.strokeStyle='#a9b388';ctx.lineWidth=.009;ctx.beginPath();ctx.moveTo(.49,y);ctx.lineTo(x,y-.36);ctx.stroke();
    }return;
  }
  if(species.habit?.coniferStem==='coast'||species.habit?.coniferStem==='yew'){
    ctx.strokeStyle='#8e9468';ctx.lineWidth=.026;ctx.beginPath();ctx.moveTo(.5,.96);ctx.lineTo(.5,.055);ctx.stroke();
    for(let j=0;j<13;j++)for(const sign of [-1,1]){
      const t=(j+.5)/13,y=.89-t*.78,reach=.42*Math.pow(Math.sin(Math.PI*t),.60)*(.88+.15*rand());
      ctx.fillStyle=j%3?'#789366':'#9aa983';ctx.beginPath();ctx.moveTo(.5,y);
      ctx.quadraticCurveTo(.5+sign*reach*.57,y-.024,.5+sign*reach,y-.084);
      ctx.quadraticCurveTo(.5+sign*reach*.56,y-.052,.5,y-.027);ctx.fill();
    }return;
  }
  if(terminal==='traveller'){
    ctx.strokeStyle='#a3ab70';ctx.lineWidth=.026;ctx.beginPath();ctx.moveTo(.5,.96);ctx.lineTo(.5,.055);ctx.stroke();
    for(const side of [-1,1])for(let j=0;j<16;j++){
      const y=.94-j*.055, width=(v:number)=>.435*Math.pow(Math.max(0,Math.sin(Math.PI*(v-.045)/.92)),.61);
      const reach=width(y)*(1-.12*rand()),split=j%4===1?.047:0;
      ctx.fillStyle=side<0?(j%3?'#83a16f':'#89a672'):(j%3?'#749560':'#789a65');
      ctx.beginPath();ctx.moveTo(.5,y);ctx.lineTo(.5+side*reach,y-.068-split);
      ctx.lineTo(.5+side*width(y-.055),y-.123);ctx.lineTo(.5,y-.057);ctx.fill();
    }return;
  }
  if(terminal==='royal'||terminal==='clusterPalm'){
    ctx.strokeStyle='#a6ab72';ctx.lineWidth=.017;ctx.beginPath();ctx.moveTo(.5,.96);ctx.lineTo(.5,.045);ctx.stroke();
    const pairs=terminal==='royal'?23:24;
    for(let j=0;j<pairs;j++)for(const side of [-1,1]){
      const f=(j+.55)/pairs,y=.91-.83*f,reach=.45*Math.pow(Math.sin(Math.PI*f),.57)*(.88+.12*rand());
      ctx.fillStyle=j%3?'#7d9d68':'#93aa77';ctx.beginPath();ctx.moveTo(.5,y-.007);
      ctx.quadraticCurveTo(.5+side*reach*.50,y-.058,.5+side*reach,y-.073);
      ctx.quadraticCurveTo(.5+side*reach*.54,y-.026,.5,y+.016);ctx.fill();
    }return;
  }
  if(species.habit?.longNeedles){
    for(let bud=0;bud<3;bud++)for(let j=0;j<15;j++){
      const x=.5+(bud-1)*.066,y=.90-Math.abs(bud-1)*.074;
      const spread=(j/14-.5)*(.68+.10*rand())+(bud-1)*.07,lift=.58+.25*rand();
      ctx.strokeStyle=['#719160','#92a576','#587c59'][j%3];ctx.lineWidth=.014+.008*rand();
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+spread*.43,y-lift*1.28,x+spread,y-lift+.23*Math.abs(spread));ctx.stroke();
    }return;
  }
  if(terminal==='date'){
    ctx.strokeStyle='#849274';ctx.lineWidth=.021;ctx.beginPath();ctx.moveTo(.5,.97);ctx.lineTo(.5,.045);ctx.stroke();
    for(let j=0;j<19;j++)for(const side of [-1,1]){
      const t=(j+.4)/19,y=.93-.83*t,reach=.45*Math.pow(Math.sin(Math.PI*t),.49);
      const x=.5+side*reach;ctx.fillStyle=j%2?'#809e88':'#9cac86';
      ctx.beginPath();ctx.moveTo(.5,y);ctx.lineTo(x,y-.10);ctx.quadraticCurveTo(.5+side*reach*.62,y-.013,.5,y+.030);ctx.fill();
    }
    return;
  }
  if(terminal==='fan'){
    ctx.strokeStyle='#929b69';ctx.lineWidth=.026;
    ctx.beginPath();ctx.moveTo(.5,.97);ctx.lineTo(.5,.69);ctx.stroke();
    // A connected pleated base opens into long, free radial segments.
    for(let i=0;i<21;i++){
      const a=(i-10)*.141,reach=.52+.07*rand(),foot=.21+.035*rand();
      const ray=(angle:number,radius:number)=>[.5+Math.sin(angle)*radius*.82,.71-Math.cos(angle)*radius] as const;
      ctx.fillStyle=i%2?'#94ab73':'#6a8c5b';
      ctx.beginPath();ctx.moveTo(.5,.71);ctx.lineTo(...ray(a-.074,foot));
      ctx.lineTo(...ray(a-.032,reach*.82));ctx.lineTo(...ray(a,reach));
      ctx.lineTo(...ray(a+.028,reach*.80));ctx.lineTo(...ray(a+.074,foot));ctx.closePath();ctx.fill();
    }
    return;
  }
  if(terminal==='spoon'){
    ctx.fillStyle='#89a47b';ctx.beginPath();ctx.moveTo(.5,.96);
    ctx.bezierCurveTo(.44,.75,.08,.42,.13,.22);ctx.bezierCurveTo(.16,-.01,.84,-.01,.87,.22);
    ctx.bezierCurveTo(.92,.42,.56,.75,.5,.96);ctx.fill();
    ctx.strokeStyle='#adc19a';ctx.lineWidth=.018;ctx.beginPath();ctx.moveTo(.5,.92);ctx.lineTo(.50,.13);ctx.stroke();return;
  }
  if(species.habit?.sparseCane||terminal==='dragon'||terminal==='blade'||(species.habit?.succulentColumns&&species.habit.blade==='lance')){
    const width=terminal==='dragon'?.32:.43;
    ctx.fillStyle='#8ca277';ctx.beginPath();ctx.moveTo(.5,.96);
    ctx.bezierCurveTo(.5-width,.74,.5-width,.36,.5,.045);
    ctx.bezierCurveTo(.5+width,.32,.5+width,.72,.5,.96);ctx.fill();
    ctx.strokeStyle='#aec098';ctx.lineWidth=.018;ctx.beginPath();ctx.moveTo(.5,.91);ctx.lineTo(.5,.10);ctx.stroke();return;
  }
  if(terminal==='compound'){
    ctx.strokeStyle='#93a575';ctx.lineWidth=.021;ctx.beginPath();ctx.moveTo(.5,.97);ctx.lineTo(.5,.09);ctx.stroke();
    for(let i=0;i<6;i++)for(const side of [-1,1]){
      const y=.85-i*.126,reach=.22+.19*Math.sin((i+.5)*Math.PI/6);
      ctx.fillStyle=i%2?'#73916b':'#87a178';ctx.beginPath();ctx.moveTo(.5,y);
      ctx.bezierCurveTo(.5+side*reach*.38,y-.10,.5+side*reach*.77,y-.14,.5+side*reach,y-.13);
      ctx.bezierCurveTo(.5+side*reach*.80,y-.02,.5+side*reach*.42,y+.04,.5,y);ctx.fill();
    }return;
  }
  if(terminal==='coconut'){drawSpecialFoliage(ctx,q);return;}
  if(species.habit?.jointedShoots){
    for(let j=0;j<5;j++){
      const x=.11+j*.195,reach=.71+.16*rand();
      for(let k=0;k<6;k++){
        const t=(k+.5)/6;
        ctx.fillStyle=k%2?'#829b80':'#9aaa8b';ctx.beginPath();
        ctx.ellipse(.5+(x-.5)*t,.94-reach*t,.049*(1-.35*t),reach*.114,(x-.5)*.72,0,Math.PI*2);ctx.fill();
      }
    }return;
  }
  if(species.habit?.twigTrunk){
    // Lateral shootlets arise at successive nodes on an assimilating stem.
    ctx.strokeStyle='#8b9a73';ctx.lineWidth=.035;ctx.beginPath();
    ctx.moveTo(.5,.96);ctx.quadraticCurveTo(.42,.52,.55,.045);ctx.stroke();
    for(let j=0;j<9;j++){
      const t=j/10,side=j%2?1:-1,y=.85-t*.78;
      const reach=(.13+.22*(1-t))*(.75+.42*rand());
      ctx.lineWidth=.019+.012*(1-t);ctx.beginPath();ctx.moveTo(.49,y);
      ctx.quadraticCurveTo(.49+side*reach*.58,y-.05,.49+side*reach,y-.18);ctx.stroke();
    }return;
  }
  if(species.habit?.greenTwigs){
    ctx.strokeStyle='#81976c';ctx.lineWidth=.057;
    for(let i=0;i<5;i++){
      const x=.12+i*.19;ctx.beginPath();ctx.moveTo(.5,.95);ctx.lineTo(.5+(x-.5)*.32,.55);
      ctx.lineTo(x,.10+.14*rand());ctx.stroke();
    }
    return;
  }
  if(species.habit?.cordBroom){
    // Thin green assimilating twigs droop along the frond spine.
    for(let j=0;j<5;j++){
      const x=.12+j*.18;
      ctx.strokeStyle=j%2?'#8d977a':'#697b64';ctx.lineWidth=.064;
      ctx.beginPath();ctx.moveTo(.50,.98);ctx.quadraticCurveTo(x+.08,.62,x,.07+rand()*.11);ctx.stroke();
    }
    return;
  }
  if(['palmate','rosette','palm'].includes(species.form)){drawSpecialFoliage(ctx,q);return;}
  if(species.habit?.whorls&&!species.habit.needleSurface){
    // Overlapping brush-shaped lateral shoots give the cutout a central mass.
    // Wide, short pine fascicles and flattened scale sprays keep distinct edges.
    const pine=species.form==='pine';
    ctx.fillStyle='#708b60';
    ctx.beginPath();ctx.moveTo(.50,.94);ctx.quadraticCurveTo(.29,.51,.51,.09);
    ctx.quadraticCurveTo(.68,.53,.50,.94);ctx.fill();
    const levels=pine?8:11;
    for(let j=0;j<levels;j++)for(const sign of [-1,1]){
      const t=(j+.35)/levels,y=.90-.77*t,reach=(.14+.27*Math.sin(Math.PI*t))*(.82+rand()*.26);
      const x=.5+sign*reach,tipY=y-.10-rand()*.09,thickness=pine?.066:.051;
      const g=ctx.createLinearGradient(.5,y,x,tipY);
      g.addColorStop(0,'#426d55');g.addColorStop(.6,'#749467');g.addColorStop(1,'#a2b17a');
      ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(.5,y+thickness);
      ctx.quadraticCurveTo(.5+sign*reach*.66,y+.004,x,tipY);
      for(let tooth=3;tooth>0;tooth--){
        const u=tooth/4;ctx.lineTo(.5+sign*reach*u,y+(tipY-y)*u-thickness*.4);
        ctx.lineTo(.5+sign*reach*(u+.12),y+(tipY-y)*u-thickness*1.5);
      }
      ctx.lineTo(.50,y-thickness);ctx.closePath();ctx.fill();
    }
    return;
  }
  if(species.habit?.blade){
    const blade=species.habit.blade;
    // One branch-owned group of leaves, with a species-specific outline in the shared atlas.
    if(blade==='bipinnate'){drawBipinnateSpray(ctx,species.habit.openCompound?{...q,mode:'leaf'}:q,0);return;}
    if(species.habit.leafletPairs){
      const pairs=species.habit.leafletPairs;
      ctx.strokeStyle='#93875e';ctx.lineWidth=.017;ctx.beginPath();ctx.moveTo(.5,.97);ctx.lineTo(.5,.10);ctx.stroke();
      ctx.fillStyle='#819e69';
      for(let j=0;j<pairs;j++)for(const side of [-1,1]){
        const y=.88-j*.72/pairs,reach=.18+.22*Math.sin((j+.7)*Math.PI/pairs);
        ctx.beginPath();ctx.moveTo(.5,y);ctx.quadraticCurveTo(.5+side*reach*.36,y-(species.habit.broadLeaflets?.18:.10),.5+side*reach,y-.13);
        ctx.quadraticCurveTo(.5+side*reach*.56,y+(species.habit.broadLeaflets?.095:pairs>=12?-.055:.012),.5,y);ctx.fill();
      }
      ctx.beginPath();ctx.ellipse(.5,.095,.029,.071,0,0,Math.PI*2);ctx.fill();return;
    }
    if(blade==='paired'||blade==='digitate'||blade==='trifoliate'){
      // Leaflets radiate from one petiole. Mopane keeps the central cleft.
      const count=blade==='paired'?2:blade==='trifoliate'?3:species.habit.leaflets??5;
      ctx.lineWidth=.017;ctx.strokeStyle='#89945f';ctx.beginPath();ctx.moveTo(.50,.94);ctx.lineTo(.50,.65);ctx.stroke();
      for(let i=0;i<count;i++){
        const a=blade==='paired'?(i===0?-.55:.55):blade==='trifoliate'?(i-1)*.78:species.habit.leaflets?(i-(count-1)/2)*.48:(i-2)*.51;
        const length=blade==='paired'?.49:.53-.065*Math.abs(i-(species.habit.leaflets?(count-1)/2:2)),width=blade==='paired'?.20:.11;
        ctx.save();ctx.translate(.50,.66);ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,0);
        ctx.bezierCurveTo(-width,length*-.22,-width,-length*.68,0,-length);
        ctx.bezierCurveTo(width,-length*.74,width,-length*.25,0,0);
        const g=ctx.createLinearGradient(-width,0,width,-length);g.addColorStop(0,'#527651');g.addColorStop(1,'#9fb47b');
        ctx.fillStyle=g;ctx.fill();ctx.lineWidth=.009;ctx.strokeStyle='#adba84';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-length*.91);ctx.stroke();ctx.restore();
      }
      return;
    }
    const outlines:Record<string,number[][]>={
      delta:[[0,0],[.13,-.44],[.26,-.41],[.26,-.46],[.59,-.28],[.58,-.32],[1,0],[.58,.32],[.59,.28],[.26,.46],[.26,.41],[.13,.44]],
      bilobed:[[0,0],[.22,-.46],[.62,-.54],[.94,-.35],[1,-.19],[.69,0],[1,.19],[.94,.35],[.62,.54],[.22,.46]],
      breadfruit:[[0,0],[.12,-.19],[.33,-.43],[.27,-.13],[.53,-.49],[.46,-.13],[.73,-.43],[.65,-.09],[.87,-.28],[.80,-.06],[1,0],[.80,.06],[.87,.28],[.65,.09],[.73,.43],[.46,.13],[.53,.49],[.27,.13],[.33,.43],[.12,.19]],
      trident:[[0,0],[.47,-.11],[.97,-.24],[.80,-.08],[1,0],[.80,.08],[.97,.24],[.47,.11]],
      round:[[0,0],[.04,-.27],[.20,-.44],[.48,-.48],[.76,-.38],[.94,-.18],[1,0],[.95,.19],[.75,.39],[.45,.48],[.20,.44],[.04,.27]],
      whitebeam:[[0,0],[.21,-.21],[.42,-.32],[.40,-.23],[.61,-.33],[.60,-.23],[.78,-.25],[.77,-.15],[1,0],[.77,.15],[.78,.25],[.60,.23],[.61,.33],[.40,.23],[.42,.32],[.21,.21]],
      oak:[[0,0],[.16,-.20],[.33,-.11],[.41,-.39],[.58,-.17],[.71,-.36],[.66,-.10],[1,0],[.71,.13],[.70,.35],[.55,.17],[.45,.41],[.34,.16],[.19,.22]],
      fan:[[0,0],[.60,-.66],[.95,-.55],[1,-.14],[.79,0],[1,.14],[.95,.55],[.60,.66]],
      tulip:[[0,0],[.15,-.31],[.52,-.30],[.63,-.58],[.96,-.49],[.80,0],[.96,.49],[.63,.58],[.52,.30],[.15,.31]],
      star:[[0,0],[.08,-.49],[.35,-.22],[.46,-.60],[.60,-.18],[1,0],[.60,.18],[.46,.60],[.35,.22],[.08,.49]],
      maple:[[0,0],[.09,-.32],[.29,-.22],[.40,-.50],[.60,-.31],[1,0],[.60,.31],[.40,.50],[.29,.22],[.09,.32]]
    };
    ctx.strokeStyle='#708258';ctx.lineWidth=.011;ctx.beginPath();ctx.moveTo(.51,.93);
    if(species.habit.zigzagSpray){for(let j=0;j<7;j++)ctx.lineTo(j%2?.56:.42,.82-j*.108);}
    else ctx.quadraticCurveTo(.43,.51,.51,.13);
    ctx.stroke();
    for(let i=0;i<7;i++){
      const side=i%2?1:-1,y=.76-Math.floor(i/2)*.18;
      ctx.save();ctx.translate(species.habit.zigzagSpray?(i%2?.54:.43):.49,y);ctx.rotate(i===6?-Math.PI/2:side>0?-.52:Math.PI+.52);
      const outline=species.habit.mixedPoplarLeaves&&i%3!==1?'lance':blade;
      const l=.23+rand()*.08,w=outline==='lance'?.14:blade==='heart'?.46:.28;
      ctx.scale(l,l);ctx.beginPath();const points=outlines[outline];
      if(points){points.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));}
      else {ctx.moveTo(0,0);ctx.bezierCurveTo(blade==='heart'?-.18:.2,-w,.62,-w,.85,-.06);
        ctx.lineTo(blade==='heart'?1.19:1,0);ctx.bezierCurveTo(.66,w,blade==='heart'?-.14:.21,w,0,0);}
      ctx.closePath();const gradient=ctx.createLinearGradient(0,-.3,1,.3);
      gradient.addColorStop(0,'#a7b879');gradient.addColorStop(.46,'#779b64');gradient.addColorStop(1,'#4d7758');ctx.fillStyle=gradient;ctx.fill();
      ctx.strokeStyle='#9bae79';ctx.lineWidth=.017;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(.77,0);ctx.stroke();ctx.restore();
    }
    return;
  }
  if(species.leafShape){drawPrioritySpray(ctx,q);return;}
  if(species.conifer){
    // Pines carry discrete needle fascicles; cedar carries flattened scale sprays.
    // Retain the existing branch-owned cards, alpha layout, pigment and seeds.
    const cedar=species.form==='cedar';
    ctx.lineCap='round';ctx.strokeStyle='#6e8058';ctx.lineWidth=.009;
    ctx.beginPath();ctx.moveTo(.5,.94);ctx.quadraticCurveTo(.46,.52,.51,.10);ctx.stroke();
    for(let i=0;i<(cedar?12:17);i++){
      const t=(i+.5)/(cedar?12:17),side=i%2?1:-1,y=.87-t*.69;
      const reach=(.16+rand()*.11)*(1-t*.35),tipX=.5+side*reach,tipY=y-.13-rand()*.08;
      ctx.strokeStyle='#7c895a';ctx.lineWidth=cedar?.008:.005;
      ctx.beginPath();ctx.moveTo(.5,y+.05);ctx.quadraticCurveTo(.5+side*.09,y,tipX,tipY);ctx.stroke();
      const count=cedar?8:3;
      for(let j=0;j<count;j++){
        const u=cedar?(j+.5)/count:.76,baseX=.5+(tipX-.5)*u,baseY=y+(tipY-y)*u;
        const fan=cedar?(j%2?1:-1)*.065:(j-1)*.065,length=cedar?.085:.19+rand()*.08;
        ctx.strokeStyle=j%3===0?'#a2b478':j%3===1?'#728f60':'#4d7155';ctx.lineWidth=cedar?.014:.022;
        ctx.beginPath();ctx.moveTo(baseX,baseY);ctx.quadraticCurveTo(baseX+side*length*.32+fan,baseY-length*.58,baseX+side*length*.5+fan,baseY-length);ctx.stroke();
      }
    }
    return;
  }
  ctx.strokeStyle='#627254';ctx.lineWidth=.008;ctx.beginPath();ctx.moveTo(.5,.91);ctx.quadraticCurveTo(.45,.5,.52,.1);ctx.stroke();
  if(species.emergent||species.form==='baobab'){drawEmergentSpray(ctx,q);return;}
  const count=species.conifer?7:species.form==='willow'?13:species.form==='silver-birch'?7:species.form==='ash'?9:7;
  for(let i=0;i<count;i++){
    const t=(i+.7)/(count+1),side=i%2?1:-1,terminal=species.form==='ash'&&i===count-1,x=terminal?.5:.5+side*(species.conifer?.12:species.form==='ash'?.15:.17)*(1-t*.25),y=species.form==='ash'?(terminal?.13:.82-Math.floor(i/2)*.16):.84-t*.64;
    ctx.beginPath();ctx.moveTo(.5,y+.07);ctx.quadraticCurveTo(.5+side*.08,y+.03,x,y);ctx.strokeStyle='#6e8058';ctx.lineWidth=.006;ctx.stroke();
    ctx.save();ctx.translate(x,y);ctx.rotate(terminal?-Math.PI/2:species.form==='willow'?1.05+side*.3:side>0?-.5-rand()*.4:Math.PI+.4+rand()*.4);
    const length=(species.conifer?.31:species.form==='maple'?.23:species.form==='willow'?.25:species.form==='silver-birch'?.18:species.form==='ash'?.23:.19)*(.85+rand()*.25),width=length*(species.form==='willow'?.16:species.form==='maple'?1.05:species.form==='aspen'?.92:species.form==='ash'?.38:species.form==='silver-birch'?.83:species.conifer?.65:.62);
    const leaf=new Path2D();
    if(species.form==='maple'){
      const points=[[0,0],[.1,-.2],[.18,-.17],[.15,-.52],[.36,-.36],[.44,-.7],[.57,-.38],[1,0],[.6,.35],[.47,.63],[.37,.35],[.17,.5],[.2,.18],[.08,.16]];
      points.forEach(([a,b],j)=>j?leaf.lineTo(a*length,b*width):leaf.moveTo(a*length,b*width));leaf.closePath();
    }else if(species.form==='willow'){
      leaf.moveTo(0,0);leaf.bezierCurveTo(length*.22,-width*.8,length*.8,-width*.4,length,0);leaf.bezierCurveTo(length*.7,width*.6,length*.15,width*.55,0,0);
    }else{
      leaf.moveTo(0,0);for(let side=0;side<2;side++)for(let k=0;k<=28;k++){const t=side?1-k/28:k/28;
        const contour=species.form==='silver-birch'?(t<.34?t/.34:(1-t)/.66):species.form==='aspen'?Math.sqrt(Math.max(0,1-Math.pow((t-.5)*2,2))):Math.pow(Math.sin(Math.PI*t),.7)*(1-t*.25);
        const lobes=species.conifer?(.76+.24*Math.cos(t*Math.PI*(species.form==='cedar'?8:14))):(.92+.08*Math.cos(t*Math.PI*24));leaf.lineTo(t*length,(side?1:-1)*contour*width*.5*lobes);
      }leaf.closePath();
    }
    const c=(paint()-.5)*15,g=ctx.createLinearGradient(0,-width,length*.3,width);g.addColorStop(0,`rgb(${162+c},${188+c},${120+c})`);g.addColorStop(.45,`rgb(${100+c},${150+c},${91+c})`);g.addColorStop(1,`rgb(${52+c},${102+c},${79+c})`);ctx.fillStyle=g;ctx.fill(leaf);ctx.save();ctx.clip(leaf);ctx.strokeStyle='rgba(214,220,157,.42)';ctx.lineWidth=.002;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(length*.9,0);ctx.stroke();ctx.restore();ctx.restore();
  }
}
// One atlas tile contains several bipinnate leaves. Paired pinnae follow
// each rachis and paired leaflets follow each pinna. Only the spray is meshed.
function drawBipinnateSpray(ctx:CanvasRenderingContext2D,q:StudioSettings,tile:number) {
  const shape=randomSource('bipinnate-spray-'+tile);
  const ink=randomSource(q.appearance+'|pinnae-'+tile);
  const single=q.mode==='leaf';
  const divided=q.dividedSprays&&!single;
  const count=single?1:divided?36:17;
  for(let i=0;i<count;i++){
    const az=i*2.399+shape()*.5, radius=single?0:.31*Math.sqrt(i/count);
    const length=single?.82:divided?.16+shape()*.12:.23+shape()*.19;
    // Place compound leaves along three diverging twigs with gaps between
    // shoots. Preserve the magnified single-leaf morphology.
    const twig=Math.floor(i/12),along=(Math.floor(i%12/2)+.5)/6;
    const direction=(twig-1)*.72+(tile-.5)*.14;
    const side=i%2?1:-1;
    const offset=side*(.065+.04*Math.sin(along*Math.PI));
    ctx.save();
    if(divided){
      ctx.translate(.50+Math.sin(direction)*along*.51+Math.cos(direction)*offset,
        .20+Math.cos(direction)*along*.60+along*.04);
      ctx.rotate(-direction-side*(.68+shape()*.34));
    }else{
      ctx.translate(.5+Math.cos(az)*radius,.5+Math.sin(az)*radius);
      ctx.rotate(single?.25:az+.7);
    }
    ctx.scale(length,length);
    ctx.strokeStyle='#717c50'; ctx.lineWidth=.012;
    ctx.beginPath();ctx.moveTo(0,-.48);ctx.quadraticCurveTo(.025,0,0,.48);ctx.stroke();
    const value=Math.round(ink()*44);
    ctx.fillStyle='rgb('+[96+value,121+value,70+value].join(',')+')';
    ctx.beginPath();
    for(let row=0;row<9;row++)for(const side of [-1,1]){
      const y=-.42+row*.098, span=.12+.19*Math.sin((row+1)*Math.PI/11);
      ctx.moveTo(.01,y);ctx.lineTo(side*span,y+.135);ctx.lineTo(.01,y+.015);
      for(let n=1;n<=7;n++)for(const pair of [-1,1]){
        const x=side*span*n/8, base=y+.13*n/8, tip=base+pair*.045;
        ctx.moveTo(x,base);ctx.quadraticCurveTo(x+side*.01,tip,x+side*.035,tip);
        ctx.quadraticCurveTo(x+side*.033,base,x,base);
      }
    }
    ctx.fill();ctx.restore();
  }
}
export function studioAtlas(q:StudioSettings,mobile=false){
  const bipinnate=q.presetId==='guanacaste-v1';
  const library=!!q.presetId&&!!batchSpecies[q.presetId];
  const oakStudy=q.unified&&q.view==='broadleaf'&&(q.mode==='groups'||q.mode==='trees'&&q.palette==='sage'),tile=mobile?128:256,key=JSON.stringify([q.appearance,q.detail,q.colorVariation,tile,q.unified,q.leafScale,oakStudy,oakStudy?q.structure:'',library?q.presetId:'',library?q.structure:'',bipinnate?q.mode:'',bipinnate&&!!q.dividedSprays,library&&q.presetId==='acai'&&!!q.botanicalForm]);const old=cache.get(key);if(old)return old;
  const canvas=document.createElement('canvas');canvas.width=tile*4;canvas.height=tile*3;const ctx=canvas.getContext('2d')!;
  for(let index=0;index<12;index++){
    const kind=Math.floor(index/4),shape=randomSource('studio-atlas-morphology-'+index),paint=randomSource(q.appearance+'|atlas-'+index),variation=q.colorVariation;
    ctx.save();ctx.translate(index%4*tile,Math.floor(index/4)*tile);ctx.scale(tile,tile);ctx.beginPath();ctx.rect(.035,.035,.93,.93);ctx.clip();ctx.lineCap='round';
    if(bipinnate&&index<2){drawBipinnateSpray(ctx,q,index);}
    else if(library&&batchSpecies[q.presetId!].form==='palmate'&&index===1){drawSpecialFoliage(ctx,q,true);}
    else if(library&&index===1&&batchSpecies[q.presetId!].habit?.palmSkirt){
      drawLibrarySpray(ctx,q);
      // Keep the frond cutout while painting the older hanging leaves as dry straw.
      ctx.globalCompositeOperation='source-atop';
      const straw=ctx.createLinearGradient(0,.1,1,.8);
      straw.addColorStop(0,'#826d4c');straw.addColorStop(.55,'#c0a97c');straw.addColorStop(1,'#967951');
      ctx.fillStyle=straw;ctx.fillRect(0,0,1,1);
    }
    else if(library&&index===1&&batchSpecies[q.presetId!].habit?.terminalPanicle){
      ctx.fillStyle='#cfa75c';ctx.beginPath();ctx.moveTo(.46,.96);ctx.lineTo(.30,.28);
      for(let j=0;j<5;j++)ctx.lineTo(.22+j*.14,j%2?.29:.10);
      ctx.lineTo(.55,.96);ctx.fill();
    }
    else if(library&&index===1&&['wingnut','sumac','trumpet','sugarbush','pepperSpike','redBells','creamFlowers','lilac','beadPods','stemFruit','peaFlowers'].includes(batchSpecies[q.presetId!].habit?.pendants??'')){
      const kind=batchSpecies[q.presetId!].habit!.pendants;
      if(kind==='peaFlowers'){
        ctx.fillStyle='#e6bf4f';ctx.beginPath();ctx.ellipse(.5,.42,.31,.24,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#cba147';ctx.beginPath();ctx.ellipse(.54,.60,.19,.23,-.55,0,Math.PI*2);ctx.fill();
      }else if(kind==='creamFlowers'||kind==='lilac'){
        const lilac=kind==='lilac';
        ctx.strokeStyle='#94a07c';ctx.lineWidth=.028;ctx.beginPath();ctx.moveTo(.50,.94);ctx.lineTo(.5,.32);ctx.stroke();
        for(let j=0;j<52;j++){
          const y=.13+shape()*(lilac?.64:.29),span=lilac?(y+.04)*.44:.39;
          const x=.5+(2*shape()-1)*span;ctx.fillStyle=lilac?(j%2?'#ba94bd':'#986ea8'):(j%2?'#e8e5ce':'#f4efdb');
          ctx.beginPath();ctx.arc(x,y,.027+shape()*.023,0,Math.PI*2);ctx.fill();
        }
      }else if(kind==='stemFruit'||kind==='beadPods'){
        const fruit=kind==='stemFruit';ctx.strokeStyle=fruit?'#907866':'#756c52';ctx.lineWidth=.039;
        ctx.beginPath();ctx.moveTo(.5,.96);ctx.lineTo(.5,.10);ctx.stroke();
        for(let j=0;j<(fruit?12:6);j++){
          const y=.14+(j+.5)*(fruit?.061:.126),x=fruit?.50+(shape()-.5)*.55:.50+Math.sin(j)*.07;
          ctx.fillStyle=fruit?(j%2?'#97434f':'#ae5664'):'#564939';ctx.beginPath();
          ctx.ellipse(x,y,fruit?.115:.29,fruit?.11:.058,.16,0,Math.PI*2);ctx.fill();
        }
      }else if(kind==='pepperSpike'){
        ctx.fillStyle='#b1a674';ctx.beginPath();ctx.moveTo(.28,.94);ctx.lineTo(.28,.18);ctx.lineTo(.49,.045);ctx.lineTo(.69,.18);ctx.lineTo(.66,.94);ctx.fill();
      }else if(kind==='redBells'){
        for(let j=0;j<5;j++){
          const a=j*2.399,x=.5+Math.cos(a)*.25,y=.48+Math.sin(a)*.22;
          ctx.fillStyle=j%2?'#9e353a':'#be4945';ctx.beginPath();ctx.moveTo(.5,.93);
          ctx.quadraticCurveTo(x-.13,y+.06,x-.15,y-.09);ctx.quadraticCurveTo(x,y-.16,x+.15,y-.09);
          ctx.quadraticCurveTo(x+.13,y+.06,.5,.93);ctx.fill();
        }
      }else if(kind==='trumpet'){
        ctx.fillStyle='#8759a7';ctx.beginPath();ctx.moveTo(.39,.90);ctx.lineTo(.44,.36);ctx.lineTo(.16,.15);
        ctx.quadraticCurveTo(.5,.045,.84,.15);ctx.lineTo(.57,.36);ctx.lineTo(.58,.90);ctx.fill();
      }else if(kind==='wingnut'){
        ctx.strokeStyle='#9c9e62';ctx.lineWidth=.027;ctx.beginPath();ctx.moveTo(.5,.95);ctx.lineTo(.5,.07);ctx.stroke();
        for(let j=0;j<19;j++)for(const side of [-1,1]){
          const y=.12+j*.04;ctx.fillStyle=j%2?'#99a772':'#adb17b';ctx.beginPath();
          ctx.ellipse(.5+side*.13,y,.16,.034,side*-.14,0,Math.PI*2);ctx.fill();
        }
      }else{
        const sumac=kind==='sumac',colors=sumac?['#934638','#ad604a']:['#d3d2aa','#e1dcbb'];
        for(let j=0;j<85;j++){
          const y=.13+.73*shape(),width=sumac?(y-.055)*.48:.36*Math.sin(Math.PI*(y-.07));
          ctx.fillStyle=colors[j%2];ctx.beginPath();ctx.ellipse(.50+(shape()*2-1)*width,y,.044,sumac?.040:.085,0,0,Math.PI*2);ctx.fill();
        }
      }
    }
    else if(library&&index===1&&['pincushion','ohia','roseBrush'].includes(batchSpecies[q.presetId!].habit?.pendants??'')){
      const kind=batchSpecies[q.presetId!].habit!.pendants;
      const colors=kind==='pincushion'?['#d49023','#ffdc67']:kind==='ohia'?['#b52e26','#e95238']:['#ac3675','#e75da1'];
      for(let i=0;i<68;i++){
        const a=shape()*Math.PI*2,reach=Math.sqrt(shape()),x=.5+.43*Math.cos(a)*reach,y=.39+.31*Math.sin(a)*reach;
        ctx.strokeStyle=colors[i%2];ctx.lineWidth=kind==='pincushion'?.017:.012;ctx.beginPath();
        ctx.moveTo(.5+(x-.5)*.21,.89);ctx.quadraticCurveTo(.5+(x-.5)*.72,.51,x,y);ctx.stroke();
        ctx.fillStyle=colors[1];ctx.beginPath();ctx.arc(x,y,.014,0,Math.PI*2);ctx.fill();
      }
    }
    else if(library&&index===1&&batchSpecies[q.presetId!].habit?.pendants){
      const catkin=batchSpecies[q.presetId!].habit!.pendants==='catkin';
      ctx.strokeStyle=catkin?'#b9b08a':'#8e9a64';ctx.lineWidth=.028;ctx.beginPath();
      ctx.moveTo(.5,.96);ctx.lineTo(.5,.07);ctx.stroke();
      for(let k=0;k<13;k++){
        const y=.86-k*.062,w=(catkin?.20:.37)*(.78+.22*Math.sin(k*.45));
        ctx.fillStyle=catkin?(k%2?'#d7cfb2':'#bbb797'):(k%2?'#f3d146':'#deac2a');
        ctx.beginPath();ctx.ellipse(.5+(k%2?1:-1)*w*.45,y,w*.68,.053,(k%2?1:-1)*.38,0,Math.PI*2);ctx.fill();
      }
    }
    else if(library&&index===0){drawLibrarySpray(ctx,q);}
    else if(oakStudy&&index===0){drawOakLeafSpray(ctx,q);}
    else if(kind===0){
      const count=q.unified&&index===0?1:(q.unified?100:42)+Math.round(q.detail*24);for(let j=0;j<count;j++){
        const a=j*2.399+index*.6,rad=count===1?0:.34*Math.sqrt((j+.5)/count)*(q.unified?.84+.14*Math.sin(a*3+index)+shape()*.15:1),x=.5+Math.cos(a)*rad,y=.5+Math.sin(a)*rad,l=count===1?.68:(q.unified?.075+shape()*.04:.12+shape()*.075)*(q.leafScale??1),w=l*(q.unified?.7:index===1?.3:.48),angle=a+(shape()-.5)*2;
        ctx.save();ctx.translate(x,y);ctx.rotate(angle);const path=new Path2D();if(q.unified){path.moveTo(-l*.5,0);for(let side=0;side<2;side++)for(let k=0;k<=20;k++){const t=side?1-k/20:k/20,edge=Math.sin(t*Math.PI)*w*.5*(.8+.2*Math.cos(t*Math.PI*8));path.lineTo((t-.5)*l,(side?1:-1)*edge);}path.closePath();}else{path.moveTo(-l*.5,0);path.bezierCurveTo(-l*.2,-w*.7,l*.25,-w*.45,l*.55,0);path.bezierCurveTo(l*.2,w*.55,-l*.2,w*.65,-l*.5,0);}
        const c=(paint()-.5)*variation*22,gradient=ctx.createLinearGradient(-l*.3,-w,l*.2,w);gradient.addColorStop(0,`rgb(${(q.unified?156:191)+c},${211+c},${(q.unified?101:131)+c})`);gradient.addColorStop(.42,`rgb(${(q.unified?91:127)+c},${169+c},${(q.unified?83:105)+c})`);gradient.addColorStop(1,`rgb(${65+c},${114+c},${83+c})`);ctx.fillStyle=gradient;ctx.fill(path);ctx.clip(path);
        ctx.strokeStyle='rgba(217,229,169,.40)';ctx.lineWidth=.002;ctx.beginPath();ctx.moveTo(-l*.4,0);ctx.quadraticCurveTo(0,-w*.05,l*.4,0);ctx.stroke();if(q.detail>.35){ctx.strokeStyle='rgba(44,91,70,.25)';ctx.lineWidth=.0015;for(let v=0;v<3;v++){const t=-l*.2+v*l*.18;ctx.beginPath();ctx.moveTo(t,0);ctx.lineTo(t+l*.1,-w*.3);ctx.stroke();}}ctx.restore();
      }
    }else if(kind===1){
      const count=24+Math.round(q.detail*24);for(let j=0;j<count;j++){
        const a=j*2.399+index,rad=.35*Math.sqrt((j+.5)/count),x=.5+Math.cos(a)*rad,y=.5+Math.sin(a)*rad,r=.026+shape()*.018;
        ctx.save();ctx.translate(x,y);ctx.rotate(shape()*6.28);const c=(paint()-.5)*variation*26;
        for(let petal=0;petal<5;petal++){ctx.save();ctx.rotate(petal*Math.PI*2/5);const path=new Path2D();path.moveTo(0,0);path.bezierCurveTo(-r*.68,-r*.65,-r*.62,-r*1.55,0,-r*1.25);path.bezierCurveTo(r*.61,-r*1.54,r*.7,-r*.55,0,0);const g=ctx.createLinearGradient(0,-r*1.4,0,0);g.addColorStop(0,`rgb(${250+Math.min(0,c)},${216+c},${233+c})`);g.addColorStop(.52,`rgb(${235+c*.4},${164+c},${201+c})`);g.addColorStop(1,`rgb(${149+c},${91+c},${145+c})`);ctx.fillStyle=g;ctx.fill(path);ctx.restore();}ctx.fillStyle='#f9deb1';ctx.beginPath();ctx.arc(0,0,r*.14,0,6.28);ctx.fill();ctx.restore();
      }
    }else{
      // A tapered, feathered Douglas-fir branchlet, not parallel filled leaf strips.
      const bend=(index%4-1.5)*.035,axis=(t:number)=>[.5+Math.sin(t*2.8)*bend,.09+t*.8];
      ctx.strokeStyle='#4f7860';ctx.lineWidth=.005;ctx.beginPath();for(let j=0;j<=20;j++){const [x,y]=axis(j/20);if(j)ctx.lineTo(x,y);else ctx.moveTo(x,y);}ctx.stroke();
      for(let row=0;row<11;row++)for(const side of [-1,1]){
        const t=.1+row*.073,[x,y]=axis(t),span=(.32-row*.019)*(.9+shape()*.2),tipX=x+side*span,tipY=y+.095+shape()*.035;
        ctx.strokeStyle='#71996d';ctx.lineWidth=.0035;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+side*span*.6,y+.025,tipX,tipY);ctx.stroke();
        const count=11+Math.round(q.detail*7);for(let n=0;n<count;n++)for(const s of [-1,1]){
          const u=(n+.3)/count,px=x+(tipX-x)*u,py=y+(tipY-y)*u,l=(.035+shape()*.023)*(1-u*.2)*(q.leafScale??1),c=(paint()-.5)*variation*28;
          ctx.strokeStyle=(row+n)%3===0?`rgb(${181+c},${202+c},${120+c})`:`rgb(${92+c},${143+c},${92+c})`;ctx.lineWidth=.0042;
          ctx.beginPath();ctx.moveTo(px,py);ctx.quadraticCurveTo(px+side*l*.2,py+s*l*.4,px+side*l*.6,py+s*l);ctx.stroke();
        }
      }

    }ctx.restore();
  }cache.set(key,canvas);if(cache.size>4)cache.delete(cache.keys().next().value!);return canvas;
}
