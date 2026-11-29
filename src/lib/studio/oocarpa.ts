import {Vector3} from 'three';
import {randomSource} from '../forest/random';
import type {TreeModel,Segment} from '../forest/tree';
import {HierarchyBuilder} from './hierarchy';

/** Mature open pine: an elevated leader, irregular spreading scaffolds and sunward branch tips. */
export function oocarpaGrowth(baseline:TreeModel, spread:number):TreeModel {
  const height=baseline.parameters.height;
  const rand=randomSource(baseline.seed+'|oocarpa-forks-1');
  const segments:Segment[]=[];
  const builder=new HierarchyBuilder(segments,{persistence:.18,phototropism:.08,gravitropism:.02,
    curvature:.035,tertiaryFrequency:1,attachmentRatio:.78,tipRatio:.16});
  const lean=rand()-.5;
  const top=new Vector3(lean*1.5,height,lean*.55);
  const stem=builder.add([new Vector3(),new Vector3(-lean,height*.58,lean*.7),top],
    baseline.parameters.trunkRadius,0,.985);
  const phase=rand()*Math.PI*2;
  const crownBase=.30+rand()*.07;
  const radius=height*(.24+.18*spread);
  // Node heights share growth increments. Individual boughs can be missing
  // or lift into the adjacent tier as the leading shoot gains height.
  for(let level=0;level<9;level++){
    const t=level/8;
    const count=level===8?3:3+Math.floor(rand()*2);
    for(let arm=0;arm<count;arm++){
      const u=crownBase+t*(.97-crownBase)+(rand()-.5)*.024;
      const start=builder.sample(stem,u).point;
      const azimuth=phase+level*2.399+arm*Math.PI*2/count+(rand()-.5)*.74;
      const radial=new Vector3(Math.cos(azimuth),0,Math.sin(azimuth));
      const side=new Vector3(-radial.z,0,radial.x);
      const reach=radius*(.87+.24*Math.sin(Math.PI*t))*(1-.88*Math.pow(t,1.30))*(.72+rand()*.43);
      const knee=start.clone().addScaledVector(radial,reach*.54).addScaledVector(side,(rand()-.5)*reach*.32);
      knee.y+=reach*(t*.29-.08);
      const tip=start.clone().addScaledVector(radial,reach).addScaledVector(side,(rand()-.5)*reach*.36);
      tip.y+=reach*(.14+t*.39+rand()*.19);
      const main=builder.add([start,knee,tip],(.12+.13*(1-t))*(.85+rand()*.3),1,.9,{path:stem,u});
      for(let fork=0;fork<5;fork++){
        const v=.32+fork*.15,base=builder.sample(main,v).point;
        const length=(.75+reach*.27)*(1.12-.15*fork)*(.78+rand()*.48);
        const end=base.clone().addScaledVector(radial,length*(.22+rand()*.5))
          .addScaledVector(side,length*(fork%2===0?1:-1));
        end.y+=length*(.2+rand()*.63);
        const middle=base.clone().lerp(end,.57);middle.y-=length*.17;
        builder.add([base,middle,end],.045*(1.2-.55*t),2,.9,{path:main,u:v});
      }
    }
  }
  // Preserve endpoints, attachment radii and end tangents. Twigs subtend
  // just a few pixels at whole-tree scale; three intervals capture their bend.
  const display:Segment[]=[];
  for(const path of builder.paths){
    // Keep the exact parent curves where younger axes are attached.
    const intervals=path.depth<2?path.steps:3;
    for(let i=0;i<intervals;i++){
      const first=segments[path.first+Math.floor(i*path.steps/intervals)];
      const last=segments[path.first+Math.floor((i+1)*path.steps/intervals)-1];
      display.push({...first,b:last.b,r1:last.r1,tangentB:last.tangentB,capEnd:last.capEnd});
    }
  }
  return {...baseline,segments:display,parameters:{...baseline.parameters,crownBase,crownRadius:radius},
    dimensions:{height:height+1,crownWidth:radius*2.4,crownDepth:radius*2.4}};
}
