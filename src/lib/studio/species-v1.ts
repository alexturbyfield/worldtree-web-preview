import {catalogueDesigns,type SpecimenForm} from './catalogue-designs';
import {HierarchyBuilder,type GrowthHierarchy,type Attachment} from './hierarchy';
import {growthProfileStudy,type TreeGrowthProfile} from './growth-profile';
import {CatmullRomCurve3,Vector3,Quaternion,Color} from 'three';
import {randomSource} from '../forest/random';
import type {Point,Segment} from '../forest/tree';
import type {PaintedTree} from '../forest/painterly';
import type {StudioSettings,StudioStudy,FoliageGroup,StudioFrond} from './groups';
/** Growth constraints, not closed crown meshes or species-specific generators. */
export interface CrownArchitecture {radiusProfile:[number,number,number];initiationBias:number;dominance:number;curvature:number;apicalBias:number;fanAngle:number;occupancy:number;leafInterval:[number,number]}
export interface EmergentGrowth {architecture?:CrownArchitecture;leaderTop:number;rise:number;secondaryRise:number;forks:number;clusterSize:number;trunkTaper:number;limb:number;buttressCount:number;buttressHeight:number;buttressReach:number}
export interface SpeciesDesign {habit?:SpecimenForm;visualGrammar?:TreeGrowthProfile;name:string;scientificName:string;height:number;radius:number;trunk:number;base:number;branches:number;form:'pine'|'cedar'|'birch'|'maple'|'aspen'|'willow'|'silver-birch'|'ash'|'emergent'|'palmate'|'rosette'|'palm'|'baobab';bark:string;conifer:boolean;hierarchy?:GrowthHierarchy;branching?:{leaders:number;forkHeight:number;leaderSpread:number;secondaryStart:number;crownLean?:number;levels?:number[];pods?:number};leafShape?:'small-oval'|'leathery'|'large-entire'|'trifoliate';roots?:{kind:'pencil'|'prop';count:number;reach:number;height:number;substrateY?:number;structuralCount?:number;branching?:number};emergent?:EmergentGrowth}
/** Visual design presets only: no geographic presence or measured botanical dimensions implied. */
export const batchSpecies:Record<string,SpeciesDesign>={
 'avicennia':{branching:{leaders:3,forkHeight:.17,leaderSpread:2.4,secondaryStart:.18,crownLean:.22},name:'Grey mangrove',scientificName:'Avicennia marina',height:8,radius:5.2,trunk:0.32,base:0.12,branches:8,form:'emergent',bark:'#959581',conifer:false,leafShape:'small-oval',roots:{"kind":"pencil","count":18,"reach":3.6,"height":0.6},emergent:{leaderTop:0.63,rise:0.14,secondaryRise:0.2,forks:3,clusterSize:1.1,trunkTaper:.63,limb:.4,buttressCount:0,buttressHeight:1,buttressReach:0,architecture:{radiusProfile:[.9,1,.4],initiationBias:1.15,dominance:.33,curvature:.24,apicalBias:.3,fanAngle:1.1,occupancy:.94,leafInterval:[.15,.98]}}},
 'red-mangrove':{hierarchy:{persistence:.55,phototropism:.07,gravitropism:.06,curvature:.12,tertiaryFrequency:.4},branching:{leaders:2,forkHeight:.18,leaderSpread:1.5,secondaryStart:.2},name:'Red mangrove',scientificName:'Rhizophora mangle',height:11,radius:5.8,trunk:0.46,base:0.15,branches:8,form:'emergent',bark:'#776e5a',conifer:false,leafShape:'leathery',roots:{"kind":"prop","count":10,"reach":4,"height":3.8,structuralCount:6},emergent:{leaderTop:0.7,rise:0.09,secondaryRise:0.12,forks:3,clusterSize:1.55,trunkTaper:.63,limb:.4,buttressCount:0,buttressHeight:1,buttressReach:0,architecture:{radiusProfile:[.9,1,.4],initiationBias:1.15,dominance:.24,curvature:.26,apicalBias:.3,fanAngle:1.1,occupancy:.94,leafInterval:[.15,.98]}}},
 'stilt-mangrove':{hierarchy:{persistence:.65,phototropism:.16,gravitropism:.03,curvature:.07,tertiaryFrequency:.28},branching:{leaders:1,forkHeight:0,leaderSpread:.35,secondaryStart:.18},name:'Stilt-root mangrove',scientificName:'Rhizophora stylosa',height:15,radius:4.6,trunk:0.4,base:0.54,branches:9,form:'emergent',bark:'#817b68',conifer:false,leafShape:'leathery',roots:{"kind":"prop","count":12,"reach":2.3,"height":4.4,structuralCount:5},emergent:{leaderTop:0.91,rise:0.45,secondaryRise:0.42,forks:3,clusterSize:1.35,trunkTaper:.63,limb:.4,buttressCount:0,buttressHeight:1,buttressReach:0,architecture:{radiusProfile:[.52,1,.22],initiationBias:.88,dominance:.2,curvature:.18,apicalBias:.18,fanAngle:1.1,occupancy:.94,leafInterval:[.4,.98]}}},
 'cacao':{hierarchy:{persistence:.38,phototropism:.05,gravitropism:.12,curvature:.1,tertiaryFrequency:.4,jorquetteHeight:.36},branching:{leaders:1,forkHeight:0,leaderSpread:.25,secondaryStart:.14,levels:[.29,.32,.35,.38,.41],pods:5},name:'Cacao',scientificName:'Theobroma cacao',height:7,radius:3.6,trunk:0.24,base:0.12,branches:5,form:'emergent',bark:'#82745e',conifer:false,leafShape:'large-entire',emergent:{leaderTop:0.54,rise:0.34,secondaryRise:0.32,forks:3,clusterSize:1.2,trunkTaper:.63,limb:.4,buttressCount:0,buttressHeight:1,buttressReach:0,architecture:{radiusProfile:[1,1.12,.75],initiationBias:1.15,dominance:.2,curvature:.2,apicalBias:.18,fanAngle:1.1,occupancy:.94,leafInterval:[.3,.98]}}},
 'rubber':{hierarchy:{persistence:.45,phototropism:.07,gravitropism:.025,curvature:.12,tertiaryFrequency:.45},branching:{leaders:3,forkHeight:.38,leaderSpread:2.8,secondaryStart:.16},name:'Rubber tree',scientificName:'Hevea brasiliensis',height:23,radius:5.9,trunk:0.5,base:0.34,branches:8,form:'emergent',bark:'#92917e',conifer:false,leafShape:'trifoliate',emergent:{leaderTop:0.82,rise:0.26,secondaryRise:0.3,forks:3,clusterSize:2.15,trunkTaper:.63,limb:.4,buttressCount:0,buttressHeight:1,buttressReach:0,architecture:{radiusProfile:[.76,1.08,.73],initiationBias:1.15,dominance:.2,curvature:.2,apicalBias:.16,fanAngle:1.1,occupancy:.94,leafInterval:[.15,.98]}}},
 cecropia:{name:'Cecropia',scientificName:'Cecropia peltata',height:14,radius:4,trunk:.2,base:.62,branches:8,form:'palmate',bark:'#9b9d84',conifer:false},
 pandanus:{name:'Screw pine',scientificName:'Pandanus tectorius',height:5.5,radius:2.5,trunk:.29,base:.3,branches:4,form:'rosette',bark:'#918473',conifer:false},
 baobab:{name:'African baobab Ã‚Â· botanical study',scientificName:'Adansonia digitata',height:19,radius:10,trunk:2.6,base:.47,branches:6,form:'baobab',bark:'#978478',conifer:false},
 acai:{name:'Forest acai palm',scientificName:'Euterpe precatoria',height:24,radius:4.2,trunk:.15,base:.93,branches:0,form:'palm',bark:'#949582',conifer:false},
 mahogany:{name:'Bigleaf mahogany',scientificName:'Swietenia macrophylla',height:31,radius:9.5,trunk:.83,base:.42,branches:9,form:'emergent',bark:'#806753',conifer:false,emergent:{leaderTop:.92,rise:.18,secondaryRise:.26,forks:4,clusterSize:2.35,trunkTaper:.6,limb:.38,buttressCount:4,buttressHeight:2.2,buttressReach:1.15,architecture:{radiusProfile:[.85,1.08,.58],initiationBias:1.05,dominance:.23,curvature:.15,apicalBias:.18,fanAngle:1.1,occupancy:.95,leafInterval:[.12,.97]}}},
 'dipterocarp-alatus':{name:'Dipterocarpus alatus',scientificName:'Dipterocarpus alatus',height:42,radius:9.5,trunk:1.02,base:.62,branches:8,form:'emergent',bark:'#8b7c65',conifer:false,emergent:{leaderTop:.95,rise:.5,secondaryRise:.5,forks:4,clusterSize:2.1,trunkTaper:.55,limb:.33,buttressCount:4,buttressHeight:3.2,buttressReach:1.55,architecture:{radiusProfile:[.85,.98,.62],initiationBias:1.25,dominance:.07,curvature:.12,apicalBias:.18,fanAngle:1.2,occupancy:.94,leafInterval:[.15,.98]}}},
 'dipterocarp-grandiflorus':{name:'Dipterocarpus grandiflorus',scientificName:'Dipterocarpus grandiflorus',height:38,radius:11,trunk:1.1,base:.53,branches:9,form:'emergent',bark:'#776c5b',conifer:false,emergent:{leaderTop:.9,rise:.3,secondaryRise:.28,forks:4,clusterSize:2.5,trunkTaper:.57,limb:.44,buttressCount:5,buttressHeight:4.2,buttressReach:2.8,architecture:{radiusProfile:[1.06,.95,.26],initiationBias:1.35,dominance:.36,curvature:.19,apicalBias:.22,fanAngle:1.25,occupancy:.85,leafInterval:[.14,.97]}}},
 kapok:{name:'Kapok',scientificName:'Ceiba pentandra',height:45,radius:14,trunk:1.85,base:.64,branches:7,form:'emergent',bark:'#7c8069',conifer:false,emergent:{leaderTop:.88,rise:.17,secondaryRise:.08,forks:4,clusterSize:3,trunkTaper:.48,limb:.5,buttressCount:5,buttressHeight:7,buttressReach:5,architecture:{radiusProfile:[1.12,.98,.18],initiationBias:1.8,dominance:.52,curvature:.29,apicalBias:.08,fanAngle:1.12,occupancy:.77,leafInterval:[.28,.98]}}},
 ponderosa:{name:'Ponderosa pine',scientificName:'Pinus ponderosa',height:23,radius:4.5,trunk:.54,base:.55,branches:8,form:'pine',bark:'#b17c49',conifer:true},
 cedar:{name:'Western red cedar',scientificName:'Thuja plicata',height:22,radius:4,trunk:.6,base:.15,branches:24,form:'cedar',bark:'#86604d',conifer:true},
 'silver-birch':{name:'Silver birch',scientificName:'Betula pendula',height:17,radius:3.5,trunk:.25,base:.26,branches:13,form:'silver-birch',bark:'#dedfd6',conifer:false},
 ash:{name:'European ash',scientificName:'Fraxinus excelsior',height:18,radius:5,trunk:.5,base:.25,branches:8,form:'ash',bark:'#817c70',conifer:false},
 birch:{name:'Paper birch',scientificName:'Betula papyrifera',height:15,radius:3.3,trunk:.21,base:.3,branches:5,form:'birch',bark:'#e1dace',conifer:false},
 maple:{name:'Bigleaf maple',scientificName:'Acer macrophyllum',height:15,radius:5,trunk:.64,base:.27,branches:8,form:'maple',bark:'#7c7767',conifer:false},
 aspen:{name:'Quaking aspen',scientificName:'Populus tremuloides',height:17,radius:2.7,trunk:.29,base:.36,branches:10,form:'aspen',bark:'#bdc9b6',conifer:false},
 willow:{name:'Weeping willow',scientificName:'Salix babylonica',height:12,radius:5,trunk:.64,base:.28,branches:7,form:'willow',bark:'#82745e',conifer:false}
};
export const catalogueSpecimens=catalogueDesigns(batchSpecies);
Object.assign(batchSpecies,catalogueSpecimens);
export function speciesV1Study(id:string,q:StudioSettings,patches:(g:FoliageGroup,q:StudioSettings)=>StudioFrond[],override?:SpeciesDesign):StudioStudy{
 if(override?.visualGrammar)return growthProfileStudy(id,override.visualGrammar,q);
 const source=batchSpecies[id];
 const p:SpeciesDesign=id==='kapok'&&q.botanicalForm ? {...source,base:.48,branches:9,emergent:{
   ...source.emergent!,rise:.24,secondaryRise:.46,clusterSize:3.45,
   architecture:{...source.emergent!.architecture!,radiusProfile:[.94,1.12,.72],initiationBias:1.12,
     dominance:.26,curvature:.10,apicalBias:.18}
 }} : source;
 const rand=randomSource(q.structure+'|species-v1|'+(p.habit?.seedPreset??id)),h=p.height*(.93+rand()*.14),r=p.radius*(.9+rand()*.2),phase=rand()*Math.PI*2,emergent=p.emergent,architecture=emergent?.architecture,branching=p.branching;
 // Smooth radius constraint affects branch growth; foliage is never clipped against a shell.
 const crownRadius=(f:number)=>{if(!architecture)return 1;const u=f<.5?f*2:(f-.5)*2,k=f<.5?0:1,t=u*u*(3-2*u);return architecture.radiusProfile[k]*(1-t)+architecture.radiusProfile[k+1]*t;};
 const segments:Segment[]=[],groups:FoliageGroup[]=[],fronds:StudioFrond[]=[],stems=branching?.leaders??(p.form==='birch'?3:1);
 const builder=p.hierarchy?new HierarchyBuilder(segments,p.hierarchy,p.roots?.substrateY??0):undefined;
 const line=(points:Vector3[],radius:number,depth:number,taper=depth===0&&emergent?emergent.trunkTaper:.92,attachment?:Attachment)=>{if(builder)return builder.add(points,radius,depth,taper,attachment);const curve=new CatmullRomCurve3(points),first=segments.length,steps=p.habit?.compactNeedles?(depth===0?12:depth===1?4:1):p.habit?(depth===0?16:depth===1?7:4):depth===0?20:id==='kapok'&&q.botanicalForm&&depth===3?3:10;for(let i=0;i<steps;i++){const t=i/steps,u=(i+1)/steps;segments.push({a:curve.getPoint(t).toArray() as Point,b:curve.getPoint(u).toArray() as Point,r0:radius*Math.pow(1-t*taper,1.1),r1:radius*Math.pow(1-u*taper,1.1),depth});}return {curve,first,steps};};
 const leafy=(path:ReturnType<typeof line>,samples:number,size:number,start=.28,end=.94)=>{size*=p.habit?.sprayScale??1;for(let j=0;j<samples;j++){// Omit only some inner guides; every living branch retains its terminal spray.
 if(architecture&&j>0&&j<samples-1&&randomSource(q.structure+'|crown-opening|'+path.first+'|'+j)()>architecture.occupancy)continue;
 const t=start+(end-start)*(samples===1?.5:j/(samples-1)),center=path.curve.getPointAt(t),index=path.first+Math.min(path.steps-1,Math.floor(path.curve.getUtoTmapping(t,0)*path.steps));const group:FoliageGroup={id:groups.length,anchor:center.toArray() as Point,center:center.toArray() as Point,radii:[size,size*.78,size*.94],branchIndex:index,axis:path.curve.getTangentAt(t).toArray() as Point};groups.push(group);const surfaces=patches(group,{...q,palette:'sage'});for(const f of p.habit?.openCompound?surfaces.slice(0,3):p.habit?.whorls?surfaces.slice(0,4):surfaces){
   f.tile=0;
   if(p.habit?.foliageTint)f.color=p.habit.foliageTint;
   if(p.habit?.whorls&&!p.habit.needleSurface){f.length*=1.17;f.width*=1.18;}
   if(p.habit?.trailingLeaves){f.width*=.73;f.droop+=.65;}
   if(p.form==='silver-birch'){f.width*=.84;f.length*=1.08;}if(p.form==='ash'){f.width*=1.06;f.length*=.95;}
   if(p.form==='willow'){f.width*=.67;f.length*=1.25;}if(p.form==='cedar'){f.width*=.84;f.length*=1.18;}if(p.form==='pine'){f.width*=1.14;f.length*=.83;}
   fronds.push(f);
 }}};
 // Unusual growth forms reuse the same stem curves, atlas cards, material and batch.
 const paint=randomSource(q.appearance+'|special-pigment|'+id);
 const guide=(center:Vector3,size:number,branchIndex:number,axis:Vector3)=>{const g:FoliageGroup={id:groups.length,anchor:center.toArray() as Point,center:center.toArray() as Point,radii:[size,size*.45,size],axis:axis.toArray() as Point,branchIndex};groups.push(g);return g.id;};
 const tint=()=>{const c=new Color('#7c9c70').offsetHSL((paint()-.5)*.035,(paint()-.5)*.07,(paint()-.5)*.07);return '#'+c.getHexString();};
 const ribbon=(base:Vector3,middle:Vector3,tip:Vector3,width:number,groupId:number,roll=0)=>{
  const across=new Vector3(-(tip.z-base.z),0,tip.x-base.x).normalize();
  if(roll)across.applyAxisAngle(tip.clone().sub(base).normalize(),roll);
  const normal=across.clone().cross(tip.clone().sub(base)).normalize();if(normal.y<0)normal.negate();
  const rotation=new Quaternion().setFromUnitVectors(new Vector3(1,0,0),across);
  fronds.push({position:base.toArray() as Point,rotation:rotation.toArray(),width,length:base.distanceTo(tip),curve:.06,droop:0,tile:0,color:tint(),normal:normal.toArray() as Point,interior:.92,groupId,essential:true,spine:[base.toArray() as Point,middle.toArray() as Point,tip.toArray() as Point]});
 };
 const leavesAtTip=p.habit?.terminalLeaves;
 if(leavesAtTip==='yucca'){
   const fork=new Vector3(.05,h*.51,0);line([new Vector3(),fork.clone().multiplyScalar(.48),fork],p.trunk,0,.18);
   for(let stem=0;stem<p.branches;stem++){
     const a=phase+stem*2.8,axis=new Vector3(Math.cos(a),0,Math.sin(a));
     const head=fork.clone().addScaledVector(axis,r*(stem?.57:.29));head.y=h*(stem?.81:1);
     const neck=line([fork,fork.clone().lerp(head,.54),head],p.trunk*(stem?.62:.81),1,.15);
     const group=guide(head,r,neck.first+neck.steps-1,axis);
     for(let leaf=0;leaf<131;leaf++){
       const t=leaf/130,az=a+leaf*2.399,angle=.12+t*(leaf>91?2.98:2.61);
       const reach=r*(.81+.22*rand()),ray=new Vector3(Math.cos(az),0,Math.sin(az));
       const tip=head.clone().addScaledVector(ray,Math.sin(angle)*reach);tip.y+=Math.cos(angle)*reach;
       const mid=head.clone().lerp(tip,.50);mid.y+=reach*(t>.75?.10:.026);
       ribbon(head,mid,tip,reach*(.135+.029*rand()),group,(leaf%2?1:-1)*.72);
       if(leaf>91)fronds[fronds.length-1].tile=1;
     }
   }
 }else if(p.habit?.perchedStem){
   const perch=new Vector3(r*.12,h*.32,0);
   for(let root=0;root<3;root++){
     const a=phase+root*2.399,foot=new Vector3(Math.cos(a)*r*.21,0,Math.sin(a)*r*.21);
     const knee=foot.clone().lerp(perch,.44);knee.x+=r*(root?.036:-.15);
     line([perch,knee,foot],p.trunk*(root?.19:1.10),1,.32);
   }
   for(let arm=0;arm<4;arm++){
     const a=phase+arm*2.399,dir=new Vector3(Math.cos(a),0,Math.sin(a));
     const end=perch.clone().addScaledVector(dir,r*(.36+.41*rand()));end.y=h*(.79+.22*rand());
     const elbow=perch.clone().lerp(end,.51);elbow.y-=h*.15;
     const branch=line([perch,elbow,end],p.trunk*.75,1,.81);
     for(let tip=0;tip<4;tip++){
       const start=branch.curve.getPointAt(.45+.15*tip),az=a+(tip%2?1:-1)*.91;
       const bud=start.clone().add(new Vector3(Math.cos(az)*r*.31,h*.16,Math.sin(az)*r*.31));
       leafy(line([start,start.clone().lerp(bud,.46),bud],p.trunk*.23,2),2,r*.27,.64,.99);
     }
   }
 }else if(p.habit?.basalForks){
   // The field collection describes several equal woody axes dividing from the base.
   for(let j=0;j<p.branches;j++){
     const a=phase+j*2.4,dir=new Vector3(Math.cos(a),0,Math.sin(a)),base=dir.clone().multiplyScalar(p.trunk*.66);
     const fork=base.clone().addScaledVector(dir,r*(.20+.10*rand()));fork.y=h*(.36+.08*rand());
     line([base,base.clone().lerp(fork,.5),fork],p.trunk*(.78+.2*rand()),0,.44);
     for(const side of [-1,1]){
       const angle=a+side*.66,ray=new Vector3(Math.cos(angle),0,Math.sin(angle));
       const elbow=fork.clone().addScaledVector(ray,r*(.32+.13*rand()));elbow.y+=h*(.24+.06*rand());
       const limb=line([fork,fork.clone().lerp(elbow,.46),elbow],p.trunk*.39,1,.49);
       for(const sign of [-1,1]){
         const b=angle+sign*.76,reach=r*(.32+.26*rand());
         const end=elbow.clone().add(new Vector3(Math.cos(b)*reach,h*(.21+.12*rand()),Math.sin(b)*reach));
         const twig=line([elbow,elbow.clone().lerp(end,.54),end],p.trunk*.20,2);
         leafy(twig,3,r*.39,.38,.98);
       }
       leafy(limb,1,r*.28,.74,.93);
     }
   }
 }else if(leavesAtTip==='traveller'){
   const head=new Vector3(.09,h*.57,.04);
   const bole=line([new Vector3(),head.clone().multiplyScalar(.52),head],p.trunk,0,.19);
   const yaw=.13+.28*rand(),axis=new Vector3(Math.cos(yaw),0,Math.sin(yaw));
   for(let j=0;j<19;j++){
     const theta=(j-9)*.163+(rand()-.5)*.038;
     const length=r*(.88+.18*rand()),dir=axis.clone().multiplyScalar(Math.sin(theta));
     dir.y=Math.cos(theta);
     const origin=head.clone().addScaledVector(axis,Math.sin(theta)*p.trunk*.6);
     origin.y-=Math.abs(theta)*p.trunk*.50;
     const foot=origin.clone().addScaledVector(dir,length*(.36+.09*rand()));
     const petiole=line([origin,origin.clone().lerp(foot,.5),foot],p.trunk*.105,1,.58);
     for(let k=petiole.first;k<petiole.first+petiole.steps;k++)segments[k].color='#9eab77';
     const end=origin.clone().addScaledVector(dir,length);end.y-=length*.084;
     end.z+=(rand()-.5)*length*.105;
     const mid=foot.clone().lerp(end,.49);mid.y+=length*.073;
     const group=guide(foot,length*.26,bole.first+bole.steps-1,dir);
     ribbon(foot,mid,end,length*.172,group,1.17+(rand()-.5)*.34);
   }
 }else if(leavesAtTip==='royal'||leavesAtTip==='clusterPalm'){
   const royal=leavesAtTip==='royal';
   for(let stem=0;stem<p.branches;stem++){
     const a=phase+stem*2.4,dir=new Vector3(Math.cos(a),0,Math.sin(a));
     const foot=dir.clone().multiplyScalar(royal?0:r*.19);
     const top=foot.clone().addScaledVector(dir,royal?r*.07:r*(.21+.14*rand()));
     top.y=h*(royal?.88:.53+.12*stem+.045*rand());const collar=foot.clone().lerp(top,royal?.89:.91);
     const bole=line([foot,foot.clone().lerp(collar,.45),collar],p.trunk,0,.13);
     if(royal)for(let k=0;k<bole.steps;k++){
       const seg=segments[bole.first+k];
       seg.r0*=1+.25*Math.sin(Math.PI*k/bole.steps);seg.r1*=1+.25*Math.sin(Math.PI*(k+1)/bole.steps);
     }
     const shaft=line([collar,collar.clone().lerp(top,.50),top],p.trunk*.86,1,.28);
     for(let k=shaft.first;k<shaft.first+shaft.steps;k++)segments[k].color='#879a63';
     const count=royal?16:9,offset=rand()*Math.PI*2;
     for(let j=0;j<count;j++){
       const age=(j+.5)/count,angle=offset+j*2.399,length=r*(royal?1:.67)*(.89+.19*rand());
       const ray=new Vector3(Math.cos(angle),0,Math.sin(angle));
       const end=top.clone().addScaledVector(ray,length*(.19+.90*Math.sqrt(age)));
       end.y+=length*(.61-age*(royal?1.12:.96));
       const mid=top.clone().lerp(end,.52);mid.y+=length*(.29+.11*age);
       ribbon(top,mid,end,length*(royal?.57:.47),guide(top,length*.5,shaft.first+shaft.steps-1,ray),(j%2?1:-1)*(.28+.45*rand()));
       fronds[fronds.length-1].droop=royal?.68:.27;
     }
   }
 }else if(leavesAtTip){
   const dragon=leavesAtTip==='dragon',fan=leavesAtTip==='fan',coconut=leavesAtTip==='coconut';
   const date=leavesAtTip==='date',feather=coconut||date;
   const palm=fan||feather,lean=coconut?r*.52:dragon?r*.07:r*.10;
   const trunkTop=new Vector3(lean,h*(p.habit?.terminalPanicle?.40:dragon?.42:palm?.94:p.branches>1?.48:.91),0);
   const trunk=line([new Vector3(),trunkTop.clone().multiplyScalar(.50).add(new Vector3(-lean*.24,0,0)),trunkTop],p.trunk,0,palm?.23:.37);
   const heads:{point:Vector3;branch:number}[]=[];
   if(dragon){
     // Successive pairs of short forks carry rosettes at the living tips.
     const fork=(start:Vector3,angle:number,level:number,spread:number)=>{
       const reach=r*[.42,.31,.23,.16][level]*spread*(.80+.33*rand());
       const rise=h*[.19,.13,.085,.056][level]*(1.40-.45*spread)*(.85+.27*rand());
       const dir=new Vector3(Math.cos(angle),0,Math.sin(angle));
       const tip=start.clone().addScaledVector(dir,reach);tip.y+=rise;
       const elbow=start.clone().lerp(tip,.55);elbow.y-=rise*.12;
       const arm=line([start,elbow,tip],p.trunk*Math.pow(.64,level+1),level+1,.42);
       if(level===3){heads.push({point:tip,branch:arm.first});return;}
       for(const sign of [-1,1])fork(tip,angle+sign*(.53+.36*rand()),level+1,spread);
     };
     for(let i=0;i<7;i++)fork(trunk.curve.getPointAt(.85+.15*rand()),phase+i*2.399,0,i<5?1:.34);
   }else if(palm||p.branches===1){heads.push({point:trunkTop,branch:trunk.first});}
   else{
     for(let i=0;i<p.branches;i++){
       const angle=phase+i*2.399,from=trunk.curve.getPointAt(.46+.51*rand());
       const tip=new Vector3(Math.cos(angle)*r*.56,h*(.70+.23*rand()),Math.sin(angle)*r*.56);
       const arm=line([from,from.clone().lerp(tip,.52),tip],p.trunk*.43,1,.80);
       heads.push({point:tip,branch:arm.first});
       if(leavesAtTip==='spoon'){
         for(const sign of [-1,1]){
           const start=arm.curve.getPointAt(.70),a=angle+sign*.94;
           const end=start.clone().add(new Vector3(Math.cos(a)*r*.28,h*.17,Math.sin(a)*r*.28));
           const twig=line([start,start.clone().lerp(end,.48),end],p.trunk*.19,2,.78);
           heads.push({point:end,branch:twig.first});
         }
       }
     }
   }
   for(const head of heads){
     const count=p.habit?.terminalPanicle?26:dragon?12:date?50:fan?17:coconut?20:leavesAtTip==='spoon'?11:18,offset=rand()*Math.PI*2;
     const group=guide(head.point,r*.25,head.branch,new Vector3(0,1,0));
     for(let j=0;j<count;j++){
       const age=(j+.4)/count,angle=offset+j*2.399,dir=new Vector3(Math.cos(angle),0,Math.sin(angle));
       const length=r*(date?1.24:dragon?.39:leavesAtTip==='spoon'?.34:fan?1.14:feather?1:p.branches===1?.95:.74)*(.85+.25*rand());
       const tip=head.point.clone().addScaledVector(dir,length*(.30+.69*Math.sqrt(age)));
       tip.y+=length*((date?.97:dragon?.88:fan?1.14:.80)-(date?1.66:coconut?1.65:dragon?1.13:fan?1.69:1.38)*age);
       const shoulder=head.point.clone().lerp(tip,.48);shoulder.y+=length*(date?.25:coconut?.45:dragon?.04:.19);
       const width=length*(p.habit?.terminalPanicle?.31:fan?1.06:date?.44:coconut?.42:dragon?.20:leavesAtTip==='spoon'?.52:leavesAtTip==='compound'?.54:.52);
       ribbon(head.point,shoulder,tip,width,group,(j%2?1:-1)*(fan?.67:dragon?.35:.42));
     }
   }
   if(p.habit?.palmSkirt){
     const group=guide(trunkTop,r*.32,trunk.first,new Vector3(0,-1,0));
     for(let i=0;i<26;i++){
       const dir=new Vector3(Math.cos(phase+i*2.399),0,Math.sin(phase+i*2.399));
       const start=trunkTop.clone();start.y-=r*(.05+.13*rand());
       const length=r*(.75+.62*rand());
       const shoulder=start.clone().addScaledVector(dir,r*(.40+.23*rand()));
       const end=start.clone().addScaledVector(dir,r*(.28+.23*rand()));end.y-=length;
       ribbon(start,shoulder,end,r*(fan?.54:.36),group,.34);
       fronds[fronds.length-1].tile=1;
     }
   }
   if(p.habit?.terminalPanicle){
     // Flowering Musschia carries a branched panicle above its one leaf rosette.
     const apex=trunkTop.clone();apex.y=h;
     const stalk=line([trunkTop,trunkTop.clone().lerp(apex,.54),apex],p.trunk*.43,1,.93);
     for(let i=0;i<35;i++){
       const u=.17+.79*i/35,foot=stalk.curve.getPointAt(u),angle=phase+i*2.399;
       const dir=new Vector3(Math.cos(angle),0,Math.sin(angle)),reach=r*(1.05-u)*(.46+.33*rand());
       const tip=foot.clone().addScaledVector(dir,reach);tip.y+=h*(.045+.07*rand());
       const arm=line([foot,foot.clone().lerp(tip,.5),tip],p.trunk*.14,2,.88);
       for(const pos of [.55,.78,1]){
         const base=arm.curve.getPointAt(pos),end=base.clone().addScaledVector(dir,r*.045);end.y+=r*.09;
         const group=guide(base,r*.05,arm.first,dir);
         ribbon(base,base.clone().lerp(end,.50),end,r*.07,group);fronds[fronds.length-1].tile=1;
       }
     }
   }
 }else if(p.habit?.caudexCanes){
   // A short water-storing trunk divides into upright, leafy whip branches.
   const top=new Vector3(r*.06,h*.31,0);
   const trunk=line([new Vector3(),new Vector3(-r*.025,h*.13,0),top],p.trunk,0,.48);
   for(let j=0;j<trunk.steps;j++){
     const segment=segments[trunk.first+j];
     const swell=(t:number)=>1+1.12*Math.sin(Math.PI*t)**.86;
     segment.r0*=swell(j/trunk.steps);segment.r1*=swell((j+1)/trunk.steps);
   }
   for(let j=0;j<p.branches;j++){
     const angle=phase+j*2.399,direction=new Vector3(Math.cos(angle),0,Math.sin(angle));
     const start=trunk.curve.getPointAt(.58+.41*rand()),reach=r*(.22+.77*rand());
     const end=start.clone().addScaledVector(direction,reach);end.y=h*(1.13-.37*reach/r);
     const mid=start.clone().lerp(end,.50).addScaledVector(direction,reach*.18);
     const cane=line([start,mid,end],p.trunk*(.10+.07*rand()),1,.92);
     for(let k=0;k<12;k++){
       const u=.12+.86*k/11,foot=cane.curve.getPointAt(u),rot=angle+k*2.399;
       const side=new Vector3(Math.cos(rot),0,Math.sin(rot)),len=r*(.14+.055*rand());
       const tip=foot.clone().addScaledVector(side,len);tip.y+=len*.77;
       const g=guide(foot,len,cane.first+Math.floor(u*cane.steps),side);
       ribbon(foot,foot.clone().lerp(tip,.55),tip,len*.85,g,.6);
     }
   }
 }else if(p.habit?.greenTwigs){
   // An older saxaul or tree broom bears its green shoots on a woody scaffold.
   const trunk=p.habit.twigTrunk;
   const bole=trunk?line([new Vector3(),new Vector3(-r*trunk.bend,h*trunk.clear*.46,r*.05),
     new Vector3(r*trunk.bend*.5,h*trunk.clear,0)],p.trunk,0,.52):undefined;
   // The photosynthetic shoots supply most of the canopy in reduced-leaf shrubs.
   for(let i=0;i<p.branches;i++){
     const angle=phase+i*2.399,dir=new Vector3(Math.cos(angle),0,Math.sin(angle));
     const base=bole?bole.curve.getPointAt(.43+.57*rand()):dir.clone().multiplyScalar(r*.14*rand());
     const reach=bole?r*(.21+.91*rand()):r*(.18+.70*rand());
     const top=base.clone().addScaledVector(dir,reach);top.y=h*(1.08-.39*reach/r);
     const bend=base.clone().lerp(top,.45);bend.y*=.83;
     if(bole)bend.addScaledVector(dir,reach*.29);
     const stem=line([base,bend,top],bole?p.trunk*.41:p.trunk,bole?1:0,.94);
     for(let j=0;j<7;j++){
       const origin=stem.curve.getPointAt(.16+.12*j),a=angle+(j%2?1:-1)*(.45+.88*rand());
       const heading=new Vector3(Math.cos(a),0,Math.sin(a)),span=r*(.18+.24*rand());
       const end=origin.clone().addScaledVector(heading,span);end.y+=h*(.15+.18*rand());
       const twig=line([origin,origin.clone().lerp(end,.51),end],p.trunk*(bole?.10:.31),bole?2:1,.91);
       for(let k=twig.first;k<twig.first+twig.steps;k++)segments[k].color=p.habit.foliageTint??'#819568';
       const foot=twig.curve.getPointAt(.52),g=guide(foot,span,twig.first,heading);
       const tip=end.clone().addScaledVector(heading,span*.32);tip.y+=h*(bole?(j%3===0?-.08:.045):.16);
       ribbon(foot,end,tip,span*(p.habit.jointedShoots?.90:.56),g);
       if(p.habit.fineRamuli)for(let k=0;k<5;k++){
         const u=.24+k*.14,base=twig.curve.getPointAt(u),az=a+(k%2?1:-1)*.85;
         const ray=new Vector3(Math.cos(az),.54,Math.sin(az)),bud=base.clone().addScaledVector(ray,span*.61);
         ribbon(base,base.clone().lerp(bud,.6),bud,span*.26,g,.44);
       }
     }
   }
 }else if(p.habit?.basalShoots){
   for(let i=0;i<p.branches;i++){
     const a=phase+i*2.399,dir=new Vector3(Math.cos(a),0,Math.sin(a));
     const base=dir.clone().multiplyScalar(r*(.06+.15*rand()));
     if(p.habit.rodLeaves)base.multiplyScalar(.09);
     const reach=r*(.10+.69*rand()),tall=h*(1.05-.32*reach/r+.15*rand());
     const top=base.clone().addScaledVector(dir,reach);top.y=tall;
     const elbow=base.clone().addScaledVector(dir,reach*.74);elbow.y=tall*.39;
     if(p.habit?.decumbent){
       base.multiplyScalar(.24);
       elbow.copy(dir).multiplyScalar(reach*.97);elbow.y=tall*(.10+.10*rand());
       top.addScaledVector(dir,r*(.12+.20*rand()));
     }
     if(p.habit?.scrambling){
       elbow.addScaledVector(dir,r*.32);elbow.y=tall;
       top.addScaledVector(dir,r*.52);top.y=tall*(.33+.32*rand());
       top.x+=Math.sin(a)*r*.42;top.z-=Math.cos(a)*r*.42;
     }
     const stem=line([base,elbow,top],p.trunk*(.65+.35*rand()),0,.96);
     if(p.habit?.rodLeaves){
       for(let j=0;j<10;j++){
         const u=.22+.74*j/10,foot=stem.curve.getPointAt(u),az=a+j*2.399;
         const side=new Vector3(Math.cos(az),0,Math.sin(az)),len=h*(.067+.035*rand());
         const tip=foot.clone().addScaledVector(side,len);tip.y+=len*.37;
         ribbon(foot,foot.clone().lerp(tip,.5),tip,len*.9,guide(foot,len,stem.first+Math.floor(u*stem.steps),side),.55);
       }
       continue;
     }
     if(p.habit?.sparseCane){
       for(let j=0;j<15;j++){
         const u=.72+.27*j/15,origin=stem.curve.getPointAt(u),a=i+j*2.399;
         const side=new Vector3(Math.cos(a),0,Math.sin(a));
         const end=origin.clone().addScaledVector(side,h*(.10+.065*rand()));end.y+=h*(.045-.07*rand());
         const bend=origin.clone().lerp(end,.5);bend.y+=h*.047;
         const group=guide(origin,h*.06,stem.first,side);
         ribbon(origin,bend,end,h*(.074+.012*rand()),group);
       }
       continue;
     }
     for(let j=0;j<5;j++){
       const u=p.base+(.95-p.base)*j/4,origin=stem.curve.getPointAt(u);
       const angle=a+(j%2?1:-1)*(.65+1.83*rand());
       const outward=new Vector3(Math.cos(angle),0,Math.sin(angle));
       const length=r*(.32+.22*rand())*(1.18-.50*u);
       const end=origin.clone().addScaledVector(outward,length);end.y+=h*(.12+.11*rand());
       const bend=origin.clone().lerp(end,.45);bend.y-=h*.029;
       const twig=line([origin,bend,end],p.trunk*(.29-.13*u),1,.94);
       leafy(twig,2,r*(.35+.08*rand()),.49,1);
     }
   }
 }else if(p.habit?.cordBroom){
   const trunk=line([new Vector3(),new Vector3(.12,h*.3,.04),new Vector3(-.09,h*.80,.14)],p.trunk,0,.76);
   for(let i=0;i<p.branches;i++){
     const a=phase+i*2.399,dir=new Vector3(Math.cos(a),0,Math.sin(a));
     const from=trunk.curve.getPointAt(.45+.51*rand()),reach=r*(.52+.42*rand());
     const tip=from.clone().addScaledVector(dir,reach);tip.y=h*(.79+.17*rand());
     const shoulder=from.clone().lerp(tip,.59);shoulder.y+=h*.09;
     const arm=line([from,shoulder,tip],p.trunk*.29,1,.94);
     for(let j=0;j<26;j++){
       const foot=arm.curve.getPointAt(.31+.67*rand()),side=a+(rand()-.5)*2.4;
       const outward=new Vector3(Math.cos(side),0,Math.sin(side));
       const end=foot.clone().addScaledVector(outward,r*(.11+.28*rand()));end.y-=h*(.20+.24*rand());
       const bend=foot.clone().addScaledVector(outward,r*.22);bend.y-=h*.07;
       const g=guide(foot,.25,arm.first,outward);
       ribbon(foot,bend,end,r*.26,g);
     }
   }
 }else if(p.habit?.succulentColumns){
   const axis=line([new Vector3(),new Vector3(-.10,h*.45,.12),new Vector3(.10,h,0)],p.trunk,0,.84);
   const shoots=[axis];
   for(let i=0;i<p.branches;i++){
     const origin=axis.curve.getPointAt(.11+.47*rand()),angle=phase+i*2.399;
     const reach=r*(.48+.54*rand()),dir=new Vector3(Math.cos(angle),0,Math.sin(angle));
     const base=origin.clone().addScaledVector(dir,reach*.77);base.y+=h*.11;
     const tip=origin.clone().addScaledVector(dir,reach);tip.y=h*(.64+.33*rand());
     shoots.push(line([origin,base,base.clone().lerp(tip,.56).addScaledVector(dir,.18),tip],p.trunk*(.46+.17*rand()),1,.80));
   }
   if(p.habit.blade==='lance'){
     // Didierea bears leaves and several spines together on short lateral shoots.
     for(const shoot of shoots)for(let j=0;j<32;j++){
       const u=.16+.82*j/31,point=shoot.curve.getPointAt(u),angle=phase+j*2.399;
       const radial=new Vector3(Math.cos(angle),0,Math.sin(angle));
       const foot=point.clone().addScaledVector(radial,p.trunk*.42);
       const g=guide(foot,.20,shoot.first+Math.min(shoot.steps-1,Math.floor(u*shoot.steps)),radial);
       for(let k=0;k<3;k++){
         const a=angle+(k-1)*.69,side=new Vector3(Math.cos(a),0,Math.sin(a));
         const spine=foot.clone().addScaledVector(side,.14);spine.y+=.04*(k-1);
         segments.push({a:foot.toArray() as Point,b:spine.toArray() as Point,r0:.011,r1:.001,depth:3});
         const end=foot.clone().addScaledVector(side,.24);end.y+=.13+.11*rand();
         ribbon(foot,foot.clone().lerp(end,.5),end,.055,g,.32*k);
       }
     }
   }else
   // Paired succulent leaves and solitary spines alternate up the live stem.
   for(const shoot of shoots){
     for(let j=0;j<44;j++){
       const u=.12+.86*j/43,point=shoot.curve.getPointAt(u),a=j*2.399+phase;
       const dir=new Vector3(Math.cos(a),0,Math.sin(a)),size=.14+.08*rand();
       const foot=point.clone().addScaledVector(dir,.033),tip=foot.clone().addScaledVector(dir,size);
       tip.y+=size*.57;
       segments.push({a:foot.toArray() as Point,b:tip.toArray() as Point,r0:.016,r1:.001,depth:3});
       const end=foot.clone().addScaledVector(dir,size*.71);end.y+=size*1.46;
       const g=guide(foot,size,shoot.first+Math.min(shoot.steps-1,Math.floor(u*shoot.steps)),dir);
       ribbon(foot,foot.clone().lerp(end,.52),end,size*1.40,g);
     }
   }
 }else if(p.form==='palmate'){
  const leader=line([new Vector3(),new Vector3(.1,h*.5,-.08),new Vector3(.25,h,0)],p.trunk,0,.48);
  for(let i=0;i<8;i++){
   const tier=Math.floor(i/3),angle=phase+i*Math.PI*2/3+tier*.48+(rand()-.5)*.12,start=leader.curve.getPointAt(.63+tier*.135),length=r*(1-tier*.18)*(.85+rand()*.2),dir=new Vector3(Math.cos(angle),0,Math.sin(angle)),end=start.clone().addScaledVector(dir,length);end.y+=length*.24;
   const branch=line([start,start.clone().lerp(end,.5).add(new Vector3(0,.35,0)),end],p.trunk*.3,1,.82);
   for(let j=0;j<3;j++){
    const a=angle+(j-1)*.95,origin=branch.curve.getPointAt(.78+j*.075),reach=1.15+rand()*.35,leafCenter=origin.clone().add(new Vector3(Math.cos(a)*reach,.45+rand()*.3,Math.sin(a)*reach));line([origin,origin.clone().lerp(leafCenter,.55),leafCenter],.023,2,.7);
    const lift=j===0?.27:.72;
    const normal=new Vector3(Math.cos(a)*.65,lift,Math.sin(a)*.65).normalize(),g=guide(leafCenter,.8,branch.first,new Vector3(Math.cos(a),.1,Math.sin(a))),rotation=new Quaternion().setFromUnitVectors(new Vector3(0,0,1),normal);
    fronds.push({position:leafCenter.toArray() as Point,rotation:rotation.toArray(),width:2.65*(.9+rand()*.2),length:2.65*(.9+rand()*.2),curve:.16,droop:0,tile:j===0?1:0,color:j===0?'#cdd6bc':tint(),normal:normal.toArray() as Point,interior:.95,groupId:g,essential:true});
   }
  }
 }else if(p.form==='rosette'){
  const leader=line([new Vector3(0,.3,0),new Vector3(.12,h*.25,0),new Vector3(.3,h*.62,-.1)],p.trunk,0,.55),terminals:{point:Vector3;branch:number}[]=[];
  for(let i=0;i<4;i++){const a=phase+i*2.399,from=leader.curve.getPointAt(.48+i*.12),tip=new Vector3(Math.cos(a)*r*(.85+rand()*.25),h*(.74+rand()*.26),Math.sin(a)*r*.95),fork=line([from,from.clone().lerp(tip,.5).add(new Vector3(0,-.3,0)),tip],p.trunk*.57,1,.62);terminals.push({point:tip,branch:fork.first});}
  // Prop roots meet the stem above ground and splay to individual ground contacts in the same wood batch.
  for(let i=0;i<8;i++){const a=phase+i*Math.PI/4+(rand()-.5)*.2,from=leader.curve.getPointAt(.32+rand()*.22),foot=new Vector3(Math.cos(a)*(1.8+rand()*.55),.02,Math.sin(a)*(1.8+rand()*.55));line([from,from.clone().lerp(foot,.55).add(new Vector3(Math.cos(a)*.15,-.12,Math.sin(a)*.15)),foot],.17+rand()*.04,1,.46);}
  for(const terminal of terminals){const g=guide(terminal.point,2,terminal.branch,new Vector3(0,1,0));for(let j=0;j<(id==='pandanus-tectorius'?42:30);j++){const a=phase+j*2.399,length=3+rand()*.8,base=terminal.point.clone(),dir=new Vector3(Math.cos(a),0,Math.sin(a)),age=(j%5)/4,rise=.6+(1-age)*1.6,tip=base.clone().addScaledVector(dir,length);tip.y+=1.1-age*3.7;const mid=base.clone().addScaledVector(dir,length*.52);mid.y+=rise;
   if(id==='pandanus-tectorius'){tip.y-=age*.83;mid.y+=(1-age)*.72;tip.x+=Math.sin(a)*.28*age;}
   ribbon(base,mid,tip,(id==='pandanus-tectorius'?.62:.9)+rand()*.2,g);}}
 }else if(p.form==='palm'){
  const top=new Vector3(.35,h,0);line([new Vector3(),new Vector3(.1,h*.5,-.1),top],p.trunk,0,.16);
  const shaft=line([new Vector3(.32,h*.925,0),new Vector3(.34,h*.98,0),new Vector3(.36,h*1.035,0)],p.trunk*1.27,0,.18);for(let i=shaft.first;i<segments.length;i++)segments[i].color='#6f9664';
  const base=new Vector3(.36,h*1.035,0),g=guide(base,r,shaft.first,new Vector3(0,1,0));
  if(q.botanicalForm){
    const count=13;
    for(let i=0;i<count;i++){
      const age=i/(count-1), angle=phase+i*2.399+(rand()-.5)*.22;
      const dir=new Vector3(Math.cos(angle),0,Math.sin(angle));
      const reach=r*(.36+.69*Math.sqrt(age))*(.92+.15*rand());
      const tip=base.clone().addScaledVector(dir,reach);
      tip.y+=2.8-5.1*age;
      const mid=base.clone().addScaledVector(dir,reach*.42);
      mid.y+=3.1-age*.9;
      ribbon(base,mid,tip,1.75+rand()*.32,g);
      fronds[fronds.length-1].droop=.98;
    }
  }else for(let i=0;i<15;i++){const a=phase+i*2.399+(rand()-.5)*.15,age=(i%5)/4,length=r*(.7+age*.3+rand()*.15),dir=new Vector3(Math.cos(a),0,Math.sin(a)),tip=base.clone().addScaledVector(dir,length);tip.y+=1.6-age*5;const mid=base.clone().addScaledVector(dir,length*.48);mid.y+=1.6+(1-age)*1.6+rand()*.3;ribbon(base.clone(),mid,tip,2.3+rand()*.45,g);}
 }else if(p.habit?.whorls){
   const maturePine=p.habit.maturePine;
    const woodlandPine=maturePine==='woodland';
   const surface=p.habit.needleSurface,tufts=surface==='tufts';
   const form=p.habit.whorls,bend=p.habit.leaderBend??0;
   const stemType=p.habit.coniferStem,irregular=stemType==='yew'||stemType==='coppice';
    const lean=woodlandPine?new Vector3(Math.cos(phase),0,Math.sin(phase)).multiplyScalar(h*(.015+.022*rand())):new Vector3();
    const leader=line([new Vector3(),new Vector3(irregular?r*.23:.1,h*.56,0).addScaledVector(lean,.34),
      new Vector3(irregular?-r*.10:.12,h*.92,0).addScaledVector(lean,.83),
      new Vector3(.14+bend,h,-bend*.25).add(lean)],p.trunk,0,.99);
   if(stemType){
     const bark=stemType==='giant'?'#a87755':stemType==='coast'?'#976f59':stemType==='yew'?'#876c55':'#958777';
     const flare=stemType==='giant'?1.00:stemType==='coast'?.61:.16;
     for(let k=leader.first;k<leader.first+leader.steps;k++){
       const seg=segments[k];seg.r0*=1+flare*Math.exp(-9*seg.a[1]/h);seg.r1*=1+flare*Math.exp(-9*seg.b[1]/h);seg.color=bark;
     }
   }
   // Low subsidiary axes carry their own arms on coppiced trees and spreading yews.
   const basalAxes=irregular?[0,1].map(n=>{
     const a=phase+n*2.8,top=new Vector3(Math.cos(a)*r*(n?.55:.78),h*(n?.56:.71),Math.sin(a)*r*(n?.55:.78));
     const base=leader.curve.getPointAt(stemType==='yew'?.13:.025);
     return {path:line([base,base.clone().lerp(top,.48),top],p.trunk*(n?.41:.54),0,.94),base,top};
   }):[];
    if(woodlandPine){
      // A few weathered branch remnants break up the otherwise clear bole.
      for(let i=0;i<5;i++){
        const start=leader.curve.getPointAt(p.base*(.43+.12*i+(rand()-.5)*.13));
        const angle=phase+i*2.399,length=.27+rand()*.52;
        const end=start.clone().add(new Vector3(Math.cos(angle)*length,.10+rand()*.21,Math.sin(angle)*length));
        line([start,start.clone().lerp(end,.55),end],p.trunk*(.12+rand()*.07),2,.90);
      }
    }
   for(let tier=0;tier<form.levels;tier++){
     const level=tier/(form.levels-1),rotation=phase+tier*1.59;
     const fraction=p.base+((tufts?.94:.95)-p.base)*level;
     const regular=id==='araucaria-heterophylla';
     const spacing=(.95-p.base)/form.levels;
     // Broader middle whorls and shorter high and low limbs form a rounded crown.
     const crownSpread=.24+.76*Math.pow(Math.sin(Math.PI*(.13+.825*level)),.85);
     for(let j=0;j<form.arms;j++){
        const attachment=fraction+(rand()-.5)*(woodlandPine?spacing*1.46:tufts?.018:spacing*(regular?.26:.96));
       const axis=basalAxes[(tier+j)%3],at=Math.min(1,Math.max(0,attachment));
       const start=axis&&at*h<axis.top.y?axis.path.curve.getPointAt(Math.max(0,(at*h-axis.base.y)/(axis.top.y-axis.base.y))):leader.curve.getPointAt(at);
        const angle=rotation+(j+(rand()-.5)*(woodlandPine?.82:.22))*Math.PI*2/form.arms;
       const dir=new Vector3(Math.cos(angle),0,Math.sin(angle));
        const reachVariation=woodlandPine?.80+.36*rand():irregular?.49+.73*rand():maturePine?.64+.56*rand():.83+.28*rand();
       const redwood=stemType==='coast'||stemType==='giant';
       const taper=stemType==='giant'?Math.pow(level,2.3):level;
       const length=r*(woodlandPine?crownSpread:1-taper*(1-form.upperWidth))*reachVariation*(redwood?.72+.47*rand():1);
       const end=start.clone().addScaledVector(dir,length);
       end.y+=length*(form.rise+(tufts?0:(rand()-.5)*(regular?.08:.38)));
       if(redwood)end.y+=length*(rand()-.35)*.65;
       if(maturePine==='umbrella')end.y=h*(.90+.04*level+.045*rand());
        if(maturePine==='irregular'||woodlandPine)end.y+=length*(rand()-.45)*(woodlandPine?.58:.48);
       const shoulder=start.clone().lerp(end,.53);shoulder.y-=length*.10;
        if(woodlandPine)shoulder.addScaledVector(new Vector3(-dir.z,0,dir.x),(rand()-.5)*length*.36);
       const arm=line([start,shoulder,end],p.trunk*(.25-.14*level),1,.98);
        const shoots=woodlandPine?6:5;
        for(let k=0;k<shoots;k++){
          // Inner shoots join the outer needle clusters across adjacent limbs.
          const sign=k%2?1:-1,u=woodlandPine?.30+.70*k/(shoots-1):maturePine?.49+.12*k:.27+.17*k;
          const origin=arm.curve.getPointAt(u),terminal=woodlandPine&&k===shoots-1;
          const a=angle+sign*(terminal?.12+rand()*.24:tufts?.53+rand()*.42:.64+rand()*.54);
          const reach=length*(woodlandPine?.20+.18*rand():tufts?.29-.11*u:.44-.18*u);
          let rise=-form.hanging;
          if(woodlandPine){
            // Upright forks thread through adjacent whorls and soften the layered outline.
            const upright=(k===1||k===3)&&tier<form.levels-1;
            rise=terminal?.24:upright?.65+.32*rand():.62*rand()-.24;
          }
          const tip=origin.clone().add(new Vector3(Math.cos(a)*reach,reach*rise,Math.sin(a)*reach));
          const middle=origin.clone().lerp(tip,.5);
          if(woodlandPine)middle.y-=reach*.16;
          const twig=line([origin,middle,tip],p.trunk*(woodlandPine?.072:.042),2,.97);
         if(p.habit.longNeedles){
            const size=form.spray*(woodlandPine?(1.45-.28*level)*(.86+.30*rand()):1.32-.54*level);
            const g=guide(tip,size,twig.first+twig.steps-1,dir);
            const sprays=woodlandPine?7:5;
            for(let spray=0;spray<sprays;spray++){
              const foot=twig.curve.getPointAt(woodlandPine?.40+spray*.10:.54+spray*.11);
              const az=a+(spray-(sprays-1)*.5)*(woodlandPine?.74:.70)+(rand()-.5)*.36,len=size*(.71+.43*rand());
             const outward=new Vector3(Math.cos(az),0,Math.sin(az));
             const mid=foot.clone().addScaledVector(outward,len*.43);mid.y+=len*(woodlandPine?.24:.13);
             const end=foot.clone().addScaledVector(outward,len*(.6+.19*rand()));
             end.y-=len*((woodlandPine?.14:.25)+form.hanging*.96+.20*rand());
              ribbon(foot,mid,end,len*(woodlandPine?.97:.72),g,(spray%2?1:-1)*.55);
           }
           continue;
         }
         if(tufts){
           leafy(twig,2,form.spray*(.96-.46*level)*(.85+rand()*.27),.42,.95);
           continue;
         }
         // Branch-owned fans overlap along a shoot. Their weight bends the
         // outer half, preserving the rachis and the species' terminal gesture.
         const g=guide(origin,reach,twig.first,twig.curve.getTangentAt(.45));
         // Oblique tuft surfaces keep needles visible when the rachis faces the eye.
         // More tissue survives at the tips of older pines than near the trunk.
         if(!surface&&(k>=2||p.form!=='pine'))leafy(twig,1,form.spray*(1.52-.58*level),.71,.92);
         if(p.habit.denseFans){
           // Set one tuft across the plane of each fan so its silhouette survives side views.
           leafy(twig,1,form.spray*(1.35-.46*level),.52,.79);
         }
         for(let fan=0;fan<(surface?3:2);fan++){
           const foot=twig.curve.getPointAt(.14+fan*.29);
           const heading=a+(surface?(fan-1)*.64:(fan-.5)*.86),spread=form.spray*(1.52-.74*level)*(.81+rand()*.35);
           const outer=foot.clone().add(new Vector3(Math.cos(heading)*spread,
             spread*(form.rise*.48-form.hanging*(.70+rand()*.64)),Math.sin(heading)*spread));
           const middle=foot.clone().lerp(outer,.46);middle.y+=spread*.24;
           ribbon(foot,middle,outer,spread*(p.form==='pine'?1.04:1.31),g,p.habit.uprightFans?1.16:0);
         }
       }
     }
   }
   leafy(leader,3,form.spray*(woodlandPine?.61:.50),.94,1);
 }else if(p.form==='baobab'){
   const axis=new Vector3(.55,h*(p.habit?.bole?.top??.67),-.28);
   const bole=line([new Vector3(),new Vector3(-.22,h*.3,.14),axis],p.trunk,0,.78);
   // A mature bole holds its girth above the base before dividing into heavy arms.
   const radiusAt=(t:number)=>p.trunk*(1+(p.habit?.bole?.swelling??.16)*Math.sin(t*Math.PI)-(id==='adansonia-grandidieri'?.25:.60)*Math.pow(t,3));
   for(let j=0;j<bole.steps;j++){
     segments[j].r0=radiusAt(j/bole.steps);
     segments[j].r1=radiusAt((j+1)/bole.steps);
   }
   for(let i=0;i<p.branches;i++){
     const first=p.habit?.bole?.firstArm??.58;
     const u=i===0?1:first+(.96-first)*rand(),origin=bole.curve.getPointAt(u);
     const angle=phase+i*2.399+(rand()-.5)*.32,dir=new Vector3(Math.cos(angle),0,Math.sin(angle));
     const reach=r*(.52+.37*rand()),tip=origin.clone().addScaledVector(dir,reach);
     tip.y+=h*((p.habit?.bole?.rise??.12)+.27*(1-u)+.12*rand());
     const shoulder=origin.clone().lerp(tip,.41);
     shoulder.y+=h*(.10+.09*rand());
     const armRadius=i===0?radiusAt(1):p.trunk*(.35+.11*rand());
     // The leading arm continues the bole's ring and tangent. Lateral arms stay
     // embedded until their shoulders clear the swollen outer trunk.
     const axisTangent=bole.curve.getTangentAt(u);
     const neck=origin.clone().addScaledVector(axisTangent,i===0?1.25:.75);
     const arm=line([origin,neck,shoulder,tip],armRadius,i===0?0:1,.94);
     for(let j=0;j<4;j++){
       const junction=j===3?1:.32+j*.22;
       const fork=arm.curve.getPointAt(junction),tangent=arm.curve.getTangentAt(junction);
       const a=angle+(j%2?1:-1)*(.37+rand()*.87);
       const end=fork.clone().add(new Vector3(Math.cos(a)*(2+rand()*2.6),.7+rand()*3,Math.sin(a)*(2+rand()*2.6)));
       const bend=fork.clone().lerp(end,.5);bend.y+=.4+rand()*.8;
       const thickness=Math.min(p.trunk*(.13-.019*j),armRadius*(1-.94*junction));
       const limb=line([fork,fork.clone().addScaledVector(tangent,.80),bend,end],thickness,2,.96);
       for(let k=0;k<3;k++){
         const start=limb.curve.getPointAt(.48+.26*k),b=a+(k-1)*.81;
         const flat=id==='adansonia-grandidieri', extension=flat?2.95:1.8;
         const terminal=start.clone().add(new Vector3(Math.cos(b)*extension,(.8+rand()*1.6)*(flat?.35:1),Math.sin(b)*extension));
         const twig=line([start,start.clone().lerp(terminal,.48),terminal],thickness*(.36-.15*k),3,.97);
         leafy(twig,2,1.13,.51,.97);
       }
     }
   }
 }else {
 if(branching&&stems>1){const fork=new Vector3(0,h*branching.forkHeight,0);line([new Vector3(),fork.clone().multiplyScalar(.5),fork],p.trunk,0,.25);}
 for(let stem=0;stem<stems;stem++){
  const a=phase+stem*2.399,lean=branching?branching.leaderSpread:stems>1?1.5:p.form==='silver-birch'?.6+rand()*.35:.15+rand()*.25,stemH=h*(stems>1?.86+rand()*.14:1),leaderTop=(p.hierarchy?.uprightContinuation?undefined:p.hierarchy?.jorquetteHeight)??(emergent?emergent.leaderTop:p.form==='pine'?.91:p.form==='maple'?.65:p.form==='ash'?.61:p.form==='willow'?.55:1);
  const root=branching?new Vector3(0,stems>1?h*branching.forkHeight:0,0):new Vector3(Math.cos(a)*stem*.13,0,Math.sin(a)*stem*.13),top=new Vector3(Math.cos(a)*lean,stemH*leaderTop,Math.sin(a)*lean);
  if(p.habit?.lowerLeader&&stem===1){
    top.x+=Math.cos(a)*1.6;top.z+=Math.sin(a)*1.6;top.y*=.67;
  }
  // Opt-in compositional gesture shared by all leaders, not measured environmental wind.
  if(branching?.crownLean){top.x+=h*branching.crownLean;top.z+=h*branching.crownLean*.18;}
  const middle=root.clone().lerp(top,.55);middle.x+=.18;const leader=line([root,middle,top],p.trunk*(stems>1?.8:1),0);
  const primaryCount=branching?Math.ceil(p.branches/stems):p.branches;
  for(let i=0;i<primaryCount;i++){
   const f=i/Math.max(1,primaryCount-1),hierarchy=architecture?1+architecture.dominance*Math.cos(phase+i*2.399):1,t=p.base+(leaderTop-p.base)*(.08+Math.pow(f,architecture?.initiationBias??1)*.84),origin=leader.curve.getPointAt(p.hierarchy?.jorquetteHeight?(p.hierarchy.uprightContinuation?p.hierarchy.jorquetteHeight/leaderTop:Math.min(1,.96+i*.01)):branching?.levels?.[i]??t/leaderTop),angle=phase+stem*1.3+i*2.399+(rand()-.5)*.65,dir=new Vector3(Math.cos(angle),0,Math.sin(angle));
   let length=r*(.75+rand()*.35),rise=stemH*.16;
   if(p.form==='cedar'){length=r*Math.pow(1-f,.65)*(.9+rand()*.28)+.2;rise=-length*.13;}
   if(p.form==='pine'){length=r*(.65+rand()*.4)*(1-f*.45);rise=length*.24;}
   if(p.form==='aspen'||p.form==='birch'){length=r*(.55+rand()*.28)*(1-f*.5);rise=length*(p.form==='aspen'?1.05:.8);}
   if(p.form==='silver-birch'){length=r*(.28+.72*Math.pow(Math.sin(Math.PI*f),.72))*(.85+rand()*.25);rise=length*.56;}
   if(p.form==='ash'){length=r*(.85+rand()*.3)*(1-f*.18);rise=length*(.56+rand()*.2);}
   if(emergent){length=r*(.8+rand()*.27)*(architecture?crownRadius(f)*hierarchy:1-f*.18);rise=length*(emergent.rise+(rand()-.5)*.14);if(architecture)rise=rise*(1-architecture.apicalBias)+(h*.96-origin.y)*architecture.apicalBias;}
   if(p.form==='willow'){length=r*(.72+rand()*.3);rise=h*(.28-f*.12);}
   const tip=origin.clone().addScaledVector(dir,length);tip.y+=rise;const shoulder=origin.clone().lerp(tip,.55);shoulder.y+=length*(architecture?.curvature??(p.form==='willow'?.27:.09));if(architecture)shoulder.add(new Vector3(-dir.z,0,dir.x).multiplyScalar(length*architecture.curvature*.25*Math.sin(angle+phase)));
   if(p.habit?.sweepingBoughs)shoulder.y=origin.y+rise*.33-length*.18*(1-f);
   const primary=line([origin,shoulder,tip],p.trunk*(emergent?emergent.limb*Math.sqrt(hierarchy):p.form==='maple'||p.form==='willow'?.48:p.form==='ash'?.45:.28)*(1-f*.5),1,undefined,builder?{path:leader as import('./hierarchy').HierarchyPath,u:p.hierarchy?.jorquetteHeight?(p.hierarchy.uprightContinuation?p.hierarchy.jorquetteHeight/leaderTop:Math.min(1,.96+i*.01)):t/leaderTop}:undefined);
   if(p.habit?.pillarRoots&&i%2===0){
     const start=primary.curve.getPointAt(.46+rand()*.44);
     const foot=start.clone().add(new Vector3(.12+rand()*.17,0,(rand()-.5)*.45));foot.y=0;
     const thickness=p.trunk*(.12+rand()*.39),bow=start.clone().lerp(foot,.48);
     bow.x+=(rand()-.5)*.48;
     line([start,bow,foot],thickness,1,.11);
     if(i%4===0){
       const partner=primary.curve.getPointAt(.41+rand()*.13);
       line([partner,partner.clone().lerp(foot,.64),foot.clone().add(new Vector3(.22,0,.16))],thickness*.55,1,.26);
     }
   }
   const children=emergent?emergent.forks:p.form==='willow'?5:3;
   for(let j=0;j<children;j++){
    const u=branching?branching.secondaryStart+Math.pow(j/(children-1),.85)*(.94-branching.secondaryStart):.3+j/(children-1)*.62,start=primary.curve.getPointAt(u),b=angle+(architecture?(j/(children-1)*2-1)*architecture.fanAngle+(rand()-.5)*.22:(j%2?-1:1)*(.4+rand()*.5)),span=length*(.32+rand()*.18),end=start.clone().add(new Vector3(Math.cos(b)*span,0,Math.sin(b)*span));
    if(p.form==='willow'){
      end.y=Math.max(.8,start.y-(3.3+rand()*2.8));const bend=start.clone().lerp(end,.33);bend.x+=Math.cos(b)*.6;bend.z+=Math.sin(b)*.6;const hanging=line([start,bend,end],p.trunk*.065,2);leafy(hanging,5,.73,.12,.97);
    }else{
      end.y+=span*(emergent?emergent.secondaryRise:p.form==='silver-birch'?-.95:p.form==='ash'?.92:p.form==='cedar'?-.7:p.form==='pine'?.22:.72);const bend=start.clone().lerp(end,.5);bend.y+=span*.16;const secondary=line([start,bend,end],p.trunk*(emergent?.13:p.form==='ash'?.17:.1)*(1-f*.5),2,undefined,builder?{path:primary as import('./hierarchy').HierarchyPath,u}:undefined);
      if(p.habit?.crownFill&&j===1){
        const from=secondary.curve.getPointAt(.52),heading=angle+(i%2?1:-1)*1.15;
        const size=p.emergent!.clusterSize,length=size*(.78+rand()*.37);
        const tip=from.clone().add(new Vector3(Math.cos(heading)*length,length*(.44+rand()*.54),Math.sin(heading)*length));
        const spur=line([from,from.clone().lerp(tip,.55),tip],p.trunk*.05,3,.96);
        leafy(spur,2,size*.92,.40,.98);
      }
      if(id==='kapok'&&q.botanicalForm&&j%2===0){
        const attach=secondary.curve.getPointAt(.62), heading=b+(j===0?.95:-1.05);
        const crownTip=attach.clone().add(new Vector3(Math.cos(heading)*span*.80,span*.52,Math.sin(heading)*span*.80));
        const shoot=line([attach,attach.clone().lerp(crownTip,.48),crownTip],p.trunk*.048,3,.96);
        leafy(shoot,2,2.85,.46,.98);
      }
      if(builder&&p.hierarchy&&randomSource(q.structure+'|tertiary|'+primary.first+'|'+j)()<p.hierarchy.tertiaryFrequency){const parent=secondary as import('./hierarchy').HierarchyPath,attach=builder.sample(parent,.72),direction=parent.curve.getTangentAt(.72),tip=attach.point.clone().addScaledVector(direction,span*.44).add(new Vector3(Math.cos(b+1)*span*.22,span*.15,Math.sin(b+1)*span*.22));line([attach.point,attach.point.clone().lerp(tip,.5),tip],parent.radius*.35,3,.96,{path:parent,u:.72});}
      const size=emergent?emergent.clusterSize:p.form==='silver-birch'?.65:p.form==='ash'?1.05:p.form==='maple'?1.25:p.form==='pine'?1.05:p.form==='cedar'?.9:p.form==='birch'?.72:.83;leafy(secondary,emergent||p.conifer?3:2,size*(.9+rand()*.16),architecture?.leafInterval[0]??.22,architecture?.leafInterval[1]??.94);
      if(p.form==='silver-birch'){
        const a=secondary.curve.getPointAt(.66),tip=a.clone().add(new Vector3(Math.cos(b)*span*.18,-.75-span*.55,Math.sin(b)*span*.18));
        const fine=line([a,a.clone().lerp(tip,.5).add(new Vector3(.08,0,-.06)),tip],p.trunk*.025,3);leafy(fine,2,.46,.3,.92);
      }
    }
   }
   if(p.form==='pine'||p.form==='cedar')leafy(primary,3,p.form==='pine'?1.15:.86,.32,.97);
   if(emergent)leafy(primary,3,emergent.clusterSize*.94,architecture?Math.max(.35,architecture.leafInterval[0]+.18):.4,.96);
   if(p.form==='ash')leafy(primary,2,1.07,.58,.96);
   if(p.form==='maple')leafy(primary,3,1.35,.32,.92);
  }
  if(p.habit?.domedCrown&&emergent){
    const from=leader.curve.getPointAt(.82);
    for(let j=0;j<3;j++){
      const az=phase+stem*1.7+j*2.10,reach=r*(.20+.12*rand());
      const tip=from.clone().add(new Vector3(Math.cos(az)*reach,h*(.28+.09*rand()),Math.sin(az)*reach));
      const elbow=from.clone().lerp(tip,.57);elbow.y+=h*.025;
      const limb=line([from,elbow,tip],p.trunk*.13,2,.95);
      leafy(limb,3,emergent.clusterSize*1.06,.39,.96);
    }
  }
  if(emergent&&(!p.hierarchy?.jorquetteHeight||p.hierarchy.uprightContinuation))leafy(leader,4,emergent.clusterSize*.84,.83,.99);
  else if(p.form==='aspen')leafy(leader,7,.9,.43,.96);
  else if(p.form==='silver-birch')leafy(leader,4,.5,.72,.98);
  else if(p.form==='ash')leafy(leader,3,.92,.66,.98);
  else if(p.form==='birch')leafy(leader,4,.75,.5,.97);
  else if(p.form==='cedar')leafy(leader,3,.55,.83,.98);
 }
 }
 if(p.roots&&builder&&p.roots.kind==='prop'){
  const roots=randomSource(q.structure+'|grounded-roots-v2'),ground=p.roots.substrateY??0;
  const candidates=builder.paths.filter(path=>path.role==='wood'&&path.depth<=1).flatMap(path=>Array.from({length:20},(_,i)=>({path,u:(i+.5)/20}))).filter(a=>{const y=builder.sample(a.path,a.u).point.y;return y>ground+.65&&y<ground+p.roots!.height;});
  for(let i=0;i<p.roots.count;i++){const attachment=candidates[Math.floor(roots()*candidates.length)],anchor=builder.sample(attachment.path,attachment.u);if(anchor.point.y<ground+.35)continue;const angle=roots()*Math.PI*2,spread=p.roots.reach*(.6+roots()*.65),foot=anchor.point.clone().add(new Vector3(Math.cos(angle)*spread,0,Math.sin(angle)*spread));foot.y=ground;const bend=anchor.point.clone().lerp(foot,.45).add(new Vector3(Math.cos(angle)*spread*.22,.35+spread*.2,Math.sin(angle)*spread*.22));const thickness=.25+roots()*.13,major=p.roots.structuralCount!==undefined&&i<p.roots.structuralCount;if(catalogueSpecimens[id]){
     // The main load-bearing root bends out before descending to the mud.
     bend.y=anchor.point.y*(.71+roots()*.13);
     bend.x=anchor.point.x+(foot.x-anchor.point.x)*.70;
     bend.z=anchor.point.z+(foot.z-anchor.point.z)*.70;
   }
   const root=builder.add([anchor.point,bend,foot],p.trunk*(p.roots.structuralCount===undefined?thickness:major?.54+(thickness-.25)*.7:.17+(thickness-.25)*.4),1,.95,attachment,'root');
   if(roots()<(p.roots.branching??.7)){const at=.4+roots()*.2,origin=builder.sample(root,at),end=foot.clone().add(new Vector3(Math.cos(angle+.7)*spread*.35,0,Math.sin(angle+.7)*spread*.35));end.y=ground;builder.add([origin.point,origin.point.clone().lerp(end,.5).add(new Vector3(0,.2,0)),end],origin.radius*.6,2,.97,{path:root,u:at},'root');}
  }
 }else if(p.roots){const roots=randomSource(q.structure+'|root-architecture|'+id);for(let i=0;i<p.roots.count;i++){
  const a=roots()*Math.PI*2,reach=p.roots.reach*Math.sqrt(.06+roots()*.94),foot=new Vector3(Math.cos(a)*reach,.025,Math.sin(a)*reach);
  if(p.roots.kind==='pencil'){const tip=foot.clone().add(new Vector3((roots()-.5)*.1,p.roots.height*(.3+roots()*1.2),0));line([foot,foot.clone().lerp(tip,.5),tip],.025+roots()*.025,1,.85);}
  else{const origin=new Vector3(0,p.roots.height*(.35+roots()*.65),0),side=new Vector3(-Math.sin(a),0,Math.cos(a)).multiplyScalar((roots()-.5)*reach*.5),bend=origin.clone().lerp(foot,.38).add(side);bend.y+=reach*(.3+roots()*.25);const root=line([origin,bend,foot],p.trunk*(.22+roots()*.12),1,.82);if(roots()>.35){const fork=root.curve.getPointAt(.35+roots()*.35),end=foot.clone().add(new Vector3(Math.cos(a+.6)*(.4+roots()*.6),0,Math.sin(a+.6)*(.4+roots()*.6))),middle=fork.clone().lerp(end,.5).addScaledVector(side,.5);middle.y+=.2;line([fork,middle,end],p.trunk*.13,1,.75);}}
 }}
 if(branching?.pods){const pods=randomSource(q.structure+'|cauliflorous-pods');for(let i=0;i<branching.pods;i++){
  const older=segments.filter(s=>s.depth<=1&&s.a[1]>h*.12&&s.a[1]<h*.45),support=older[Math.floor(pods()*older.length)],a=pods()*Math.PI*2,center=new Vector3(...support.a).add(new Vector3(Math.cos(a)*(support.r0+.1),-.12,Math.sin(a)*(support.r0+.1))),length=.42+pods()*.18;
  segments.push({a:new Vector3(...support.a).add(new Vector3(Math.cos(a)*support.r0,0,Math.sin(a)*support.r0)).toArray() as Point,b:center.toArray() as Point,r0:.018,r1:.012,depth:2});
  for(let j=0;j<6;j++){const t=j/6,u=(j+1)/6;segments.push({a:center.clone().add(new Vector3(0,-t*length,0)).toArray() as Point,b:center.clone().add(new Vector3(0,-u*length,0)).toArray() as Point,r0:.012+.1*Math.pow(Math.sin(Math.PI*t),.75),r1:.012+.1*Math.pow(Math.sin(Math.PI*u),.75),depth:2,color:i%2?'#aa7a45':'#b29c54'});}
 }}
 if(builder)for(const path of builder.paths.filter(p=>p.role==='wood'&&p.depth===0)){
  const end=path.curve.getPoint(1),hasFork=builder.paths.some(child=>child.parentId===path.id&&child.curve.getPoint(0).distanceTo(end)<path.radius*.5);
  const continuations=builder.paths.filter(child=>child.parentId===path.id&&child.depth===0&&child.curve.getPoint(0).distanceTo(end)<path.radius*.5);
  if(continuations.length){const target=Math.max(...continuations.map(child=>child.radius)),start=segments[path.first+path.steps-3].r0;for(let j=path.steps-3;j<path.steps;j++){const a=(j-(path.steps-3))/3,b=(j+1-(path.steps-3))/3,segment=segments[path.first+j];segment.r0=start+(target-start)*a;segment.r1=start+(target-start)*b;segment.capEnd=false;}}
  if(!hasFork)for(let j=path.steps-3;j<path.steps;j++){const a=(j-(path.steps-3))/3,b=(j+1-(path.steps-3))/3,segment=segments[path.first+j];segment.r0*=Math.pow(1-a,1.3);segment.r1=Math.max(.0007,segment.r1*Math.pow(1-b,1.3));}
 }
 if(p.habit?.pendants==='stemFruit'){
   // Cauliflorous clusters sit against older wood, including the bare trunk.
   const bark=segments.filter(seg=>seg.depth===0&&seg.a[1]>h*.16&&seg.a[1]<h*.74);
   for(let j=0;j<bark.length;j++){
     const seg=bark[j],az=phase+j*2.4,dir=new Vector3(Math.cos(az),0,Math.sin(az));
     const foot=new Vector3(...seg.a).lerp(new Vector3(...seg.b),.52).addScaledVector(dir,seg.r0*.92);
     const end=foot.clone().addScaledVector(dir,.18);end.y-=.48;
     ribbon(foot,foot.clone().lerp(end,.48),end,.45,guide(foot,.24,segments.indexOf(seg),dir),.31);
     fronds[fronds.length-1].tile=1;
   }
 }else if(p.habit?.pendants){
   const kind=p.habit.pendants,tassel=kind==='catkin';
   const brush=kind==='pincushion'||kind==='ohia'||kind==='roseBrush'||kind==='sugarbush'||kind==='sumac'||kind==='pepperSpike'||kind==='creamFlowers'||kind==='lilac';
   const bloom=randomSource(q.structure+'|pendant-flowers|'+id);
   // Attach hanging inflorescences to occupied shoots. Reuse the foliage batch.
   for(const group of groups){
     if(bloom()>(tassel?.59:.74))continue;
     const origin=new Vector3(...group.anchor),angle=bloom()*Math.PI*2;
     const outward=new Vector3(Math.cos(angle),0,Math.sin(angle));
     const length=(kind==='peaFlowers'?.13:kind==='creamFlowers'?.23:kind==='lilac'?.34:kind==='beadPods'?.22:kind==='pepperSpike'?.16:kind==='redBells'?.23:kind==='sumac'?.22:kind==='sugarbush'?.18:kind==='trumpet'?.15:kind==='wingnut'?.51:kind==='roseBrush'?.065:kind==='ohia'?.30:kind==='pincushion'?.25:tassel?.31:.48)*(.79+bloom()*.40);
     const point=origin.clone().addScaledVector(outward,group.radii[0]*(brush?.55:.38));
     if(kind==='peaFlowers')point.addScaledVector(outward,group.radii[0]*.41);
     if(kind==='creamFlowers'||kind==='lilac')point.addScaledVector(outward,group.radii[0]*.39);
     if(brush){
       point.y+=group.radii[1]*(kind==='roseBrush'?.22:.51);
       if(kind!=='roseBrush'){
         const shoot=point.clone();shoot.y+=length*.10;
         segments.push({a:origin.toArray() as Point,b:shoot.toArray() as Point,r0:length*.048,r1:length*.025,depth:3,color:'#819164'});
       }
     }
     if(kind==='redBells'||kind==='trumpet'){
       point.addScaledVector(outward,group.radii[0]*.36);point.y-=group.radii[1]*.35;
       segments.push({a:origin.toArray() as Point,b:point.toArray() as Point,r0:.009,r1:.004,depth:3});
     }
     const end=point.clone().addScaledVector(outward,length*.17);end.y+=brush?length:-length;
     const mid=point.clone().lerp(end,.5).addScaledVector(outward,length*.11);
     ribbon(point,mid,end,length*(kind==='peaFlowers'?1.16:kind==='creamFlowers'?1.62:kind==='beadPods'?.26:kind==='pepperSpike'?.085:kind==='redBells'?.99:kind==='sumac'?.47:kind==='wingnut'?.18:brush?1.08:tassel?.22:.36),group.id);
     fronds[fronds.length-1].tile=1;
   }
 }
 if(p.habit?.trunkThorns){
   // Branched spines emerge from the bark along the older exposed trunk.
   const wood=segments.filter(segment=>segment.depth===0&&segment.b[1]<h*.62);
   const spine=(a:Vector3,b:Vector3,radius:number)=>segments.push({a:a.toArray() as Point,b:b.toArray() as Point,r0:radius,r1:.002,depth:3,color:'#6e5947'});
   for(const [j,segment] of wood.entries()){
     for(const offset of [0,.5]){
       const angle=phase+(j+offset)*2.399,dir=new Vector3(Math.cos(angle),.20,Math.sin(angle));
       const at=new Vector3(...segment.a).lerp(new Vector3(...segment.b),.25+offset);
       const foot=at.addScaledVector(dir,segment.r0*.88),length=p.trunk*(.76+.48*rand());
       const end=foot.clone().addScaledVector(dir,length);
       spine(foot,end,length*.067);
       const fork=foot.clone().lerp(end,.48);
       spine(fork,fork.clone().addScaledVector(dir,length*.29).add(new Vector3(0,length*.35,0)),length*.043);
     }
   }
 }
 const max=new Vector3(),min=new Vector3();for(const s of segments)for(const a of [s.a,s.b]){max.max(new Vector3(...a));min.min(new Vector3(...a));}
 const specialShape=!!leavesAtTip||!!p.habit?.greenTwigs||['palmate','rosette','palm'].includes(p.form);
 if(specialShape)for(const f of fronds){
  const include=(v:Vector3)=>{max.max(v);min.min(v);};
  if(f.spine){for(let i=0;i<=8;i++){const t=i/8,u=1-t,[a,b,c]=f.spine,v=new Vector3(u*u*a[0]+2*u*t*b[0]+t*t*c[0],u*u*a[1]+2*u*t*b[1]+t*t*c[1],u*u*a[2]+2*u*t*b[2]+t*t*c[2]);include(v.clone().add(new Vector3(f.width*.5,0,f.width*.5)));include(v.clone().sub(new Vector3(f.width*.5,0,f.width*.5)));}}
  else{const rotation=new Quaternion(...f.rotation),x=new Vector3(f.width*.5,0,0).applyQuaternion(rotation),y=new Vector3(0,f.length*.5,0).applyQuaternion(rotation);for(const a of [-1,1])for(const b of [-1,1])include(new Vector3(...f.position).addScaledVector(x,a).addScaledVector(y,b));}
 }
 if(p.habit?.bottleBole){
   const girth=(y:number)=>{const t=Math.min(1,y/(h*.66));return 1+1.31*Math.pow(Math.sin(t*Math.PI),1.22);};
   for(const segment of segments)if(segment.depth===0){
     segment.r0*=girth(segment.a[1]);segment.r1*=girth(segment.b[1]);
   }
 }
 if(p.habit?.barkBand){
   const band=p.habit.barkBand;
   for(const segment of segments){
     const y=(segment.a[1]+segment.b[1])*.5;
     const transition=Math.max(0,Math.min(1,(y/h-band.fraction+.055)/.11));
     segment.color='#'+new Color(band.lower).lerp(new Color(band.upper),transition).getHexString();
   }
 }
 const model:PaintedTree={kind:'painterly',seed:q.structure,appearanceSeed:q.appearance,presetId:id,segments,foliage:[],art:{stylization:.7,foliageDensity:q.density,asymmetry:q.asymmetry??.7},palette:{name:'Painterly Sage',shadow:'#294135',body:'#6e9462',light:'#d9c976',bark:p.bark},parameters:{height:max.y,crownRadius:r,crownBase:p.base,trunkRadius:p.trunk,taper:.94,recursion:2,whorls:0,spread:1,droop:p.form==='willow'?.8:.15},dimensions:{height:max.y+(specialShape?0:1.4),crownWidth:max.x-min.x+(specialShape?0:2.8),crownDepth:max.z-min.z+(specialShape?0:2.8)}};
 if(catalogueSpecimens[id]&&q.mode!=='trees'){
   const sample=fronds[Math.floor(fronds.length*.6)];
   const visible=q.mode==='leaf'?[sample]:fronds.filter(f=>f.groupId===sample.groupId);
   return {kind:'broadleaf',model:{...model,segments:[]},groups:[groups[sample.groupId]],fronds:visible,segments:[],scale:.48,offset:[0,0,0]};
 }
 return {kind:'broadleaf',model,groups,fronds,segments,scale:.48,offset:[0,0,0]};
}
