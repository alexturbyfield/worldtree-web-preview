import type {SpeciesDesign} from './species-v1';

/** Catalogue-only adult specimens. Dimensions select an artistic individual, in metres.
 * The ecological resolver continues to disclose the original mapped fallback. */
export type Blade = 'fan'|'star'|'tulip'|'maple'|'heart'|'lance'|'oval'|'bipinnate'|'oak'|'paired'|'digitate'|'pinnate'|'bilobed'|'breadfruit'|'trident'|'round'|'whitebeam'|'trifoliate'|'delta';
export interface SpecimenForm {
  coniferStem?:'coast'|'giant'|'yew'|'coppice';
  perchedStem?:boolean;
  fineRamuli?:boolean;
  rodLeaves?:boolean;
  broadLeaflets?:boolean;
  trailingLeaves?:boolean;
  largeOpposite?:boolean;
  compactNeedles?:boolean;
  basalForks?:boolean;
  domedCrown?:boolean;
  longNeedles?:boolean;
  uprightFans?:boolean;
  sweepingBoughs?:boolean;
  mixedPoplarLeaves?:boolean;
  blade?:Blade;
  // Each whorl has several limbs around the same leader node.
  whorls?:{levels:number;arms:number;upperWidth:number;rise:number;hanging:number;spray:number};
  bole?:{top:number;swelling:number;firstArm:number;rise:number};
  needleSurface?:'tufts'|'hanging';
  barkBand?:{lower:string;upper:string;fraction:number};
  maturePine?:'umbrella'|'irregular'|'woodland';
  denseFans?:boolean;
  basalShoots?:boolean;
  greenTwigs?:boolean;
  jointedShoots?:boolean;
  twigTrunk?:{clear:number;bend:number};
  pendants?:'catkin'|'raceme'|'pincushion'|'ohia'|'roseBrush'|'wingnut'|'sumac'|'trumpet'|'sugarbush'|'pepperSpike'|'redBells'|'creamFlowers'|'lilac'|'beadPods'|'stemFruit'|'peaFlowers';
  terminalPanicle?:boolean;
  palmSkirt?:boolean;
  scrambling?:boolean;
  openCompound?:boolean;
  leafletPairs?:number;
  sparseCane?:boolean;
  decumbent?:boolean;
  caudexCanes?:boolean;
  trunkThorns?:boolean;
  zigzagSpray?:boolean;
  leaflets?:number;
  terminalLeaves?:'spoon'|'blade'|'compound'|'fan'|'coconut'|'date'|'dragon'|'royal'|'clusterPalm'|'traveller'|'yucca';
  cordBroom?:boolean;
  bottleBole?:boolean;
  foliageTint?:string;
  succulentColumns?:boolean;
  pillarRoots?:boolean;
  lowerLeader?:boolean;
  seedPreset?:string;
  sprayScale?:number;
  crownFill?:boolean;
  leaderBend?:number;
}

export function catalogueDesigns(base:Record<string,SpeciesDesign>):Record<string,SpeciesDesign>{
  const designs:Record<string,SpeciesDesign>={};
  function add(name:string,profile:SpeciesDesign,details:Partial<SpeciesDesign>){
    const id=name.toLowerCase().replace(/ /g,'-');
    designs[id]={...profile,...details,name:name+' · botanical study',scientificName:name};
  }
  function broad(name:string,height:number,radius:number,trunk:number,baseHeight:number,
    width:[number,number,number],rise:number,blade:Blade,bark:string,extra:Partial<SpeciesDesign>={}){
    const emergent=base.mahogany.emergent!;
    add(name,base.mahogany,{height,radius,trunk,base:baseHeight,branches:13,bark,
      habit:{blade,crownFill:true},emergent:{...emergent,buttressCount:0,buttressReach:0,leaderTop:.92,
        limb:.49,forks:3,clusterSize:Math.max(.8,radius*.29),rise,secondaryRise:.48,
        architecture:{...emergent.architecture!,radiusProfile:width,dominance:.20,
          apicalBias:.16,curvature:.12,occupancy:.91}},...extra});
  }
  function tiers(name:string,height:number,radius:number,trunk:number,baseHeight:number,
    levels:number,arms:number,upperWidth:number,rise:number,hanging:number,spray:number,
    template:SpeciesDesign,extra:SpecimenForm={}){
    add(name,template,{height,radius,trunk,base:baseHeight,
      habit:{whorls:{levels,arms,upperWidth,rise,hanging,spray},...extra}});
  }
  function baobab(name:string,height:number,radius:number,trunk:number,top:number,
    swelling:number,firstArm:number,rise:number,bark:string){
    add(name,base.baobab,{height,radius,trunk,bark,habit:{bole:{top,swelling,firstArm,rise}}});
  }
  add('Avicennia marina',base.avicennia,{habit:{lowerLeader:true,seedPreset:'avicennia'},roots:{...base.avicennia.roots!,count:32}});
  add('Rhizophora mangle',base['red-mangrove'],{habit:{seedPreset:'red-mangrove'},roots:{kind:'prop',count:17,
    structuralCount:12,reach:3.2,height:4.4,branching:.78}});
  add('Rhizophora mucronata',base['red-mangrove'],{height:15,radius:6.5,trunk:.56,
    base:.32,roots:{kind:'prop',count:19,structuralCount:12,reach:3.7,height:5.2}});
  add('Rhizophora stylosa',base['stilt-mangrove'],{habit:{seedPreset:'stilt-mangrove'},base:.44,
    roots:{...base['stilt-mangrove'].roots!,count:17,structuralCount:8,reach:3.25}});
  add('Pandanus tectorius',base.pandanus,{habit:{seedPreset:'pandanus'}});
  baobab('Adansonia grandidieri',24,8.8,2.05,.83,.035,.88,.025,'#a88974');
  baobab('Adansonia gregorii',12,7.4,2.05,.60,.48,.54,.23,'#948b7f');
  baobab('Adansonia za',20,7.4,1.38,.73,.13,.74,.27,'#968e80');
  tiers('Araucaria angustifolia',23,8,.60,.68,4,6,.63,.45,.12,1.50,base.ponderosa,{needleSurface:'tufts'});
  tiers('Araucaria heterophylla',23,6.1,.45,.15,8,5,.035,.04,.15,1.15,base.cedar);
  tiers('Tsuga heterophylla',23,5.3,.48,.14,9,5,.025,.03,.62,1.14,base.cedar,{needleSurface:'hanging',leaderBend:1.05});
  tiers('Taxodium distichum',20,5.8,.66,.16,8,5,.14,.19,.27,1.29,base.cedar);
  tiers('Pinus taeda',26,4.8,.42,.55,6,4,.54,.27,.11,1.04,base.ponderosa,{
    compactNeedles:true,needleSurface:'tufts',longNeedles:true,maturePine:'woodland',
    foliageTint:'#63784e',barkBand:{lower:'#625145',upper:'#816d55',fraction:.63},
  });
  tiers('Pinus sylvestris',18,5.6,.48,.52,5,4,.52,.30,.14,1.34,base.ponderosa,{needleSurface:'tufts'});
  broad('Agathis australis',23,7.1,1.14,.61,[.82,1,.52],.53,'oval','#929182');
  broad('Ficus benghalensis',13,8.5,.95,.27,[1.06,1.06,.66],.15,'oval','#a09b85',
    {habit:{blade:'oval',pillarRoots:true}});
  broad('Ficus religiosa',17,7,.66,.38,[1,.98,.55],.35,'heart','#928b7a');
  broad('Salix nigra',13,5.8,.50,.22,[.85,1,.63],.41,'lance','#766950',
    {branching:{leaders:2,forkHeight:.19,leaderSpread:1.65,secondaryStart:.21}});
  broad('Prunus serrulata',9,4.6,.32,.25,[.53,.93,.87],.59,'oval','#7d6c62');
  broad('Fagus sylvatica',18,7.3,.75,.22,[.72,1,.42],.40,'oval','#a6a297');
  broad('Ginkgo biloba',16,4.8,.45,.30,[.83,.98,.34],.72,'fan','#958d7c');
  broad('Liquidambar styraciflua',18,5.0,.48,.19,[1,.80,.12],.44,'star','#8e8071');
  broad('Liriodendron tulipifera',22,5.9,.60,.34,[.91,1,.24],.49,'tulip','#918777');
  broad('Zelkova serrata',15,6.6,.59,.23,[.58,1.02,.91],.62,'oval','#9b8b78',
    {branching:{leaders:3,forkHeight:.24,leaderSpread:1.65,secondaryStart:.28}});
  broad('Acer saccharum',17,6.5,.57,.24,[.75,1,.55],.48,'maple','#928574');
  broad('Angophora costata',15,6.7,.55,.31,[.89,1,.64],.39,'lance','#bd8069',
    {branching:{leaders:2,forkHeight:.29,leaderSpread:2.1,secondaryStart:.27}});
  broad('Artocarpus hirsutus',22,6.0,.69,.51,[.85,1,.51],.31,'oval','#868377');
  broad('Quercus falcata',18,7.4,.70,.31,[.78,1.12,.62],.42,'oak','#817363');
  broad('Salix tenuijulis',3.2,1.45,.048,.075,[.65,1,.48],.84,'lance','#9b926e',
    {habit:{blade:'lance',crownFill:true},branching:{leaders:6,forkHeight:.045,leaderSpread:.68,secondaryStart:.26}});
  broad('Vachellia tortilis',8,6,.48,.23,[1.04,1.14,.83],.10,'bipinnate','#857965',
    {branching:{leaders:3,forkHeight:.26,leaderSpread:1.55,secondaryStart:.38}});
  tiers('Pinus ponderosa',23,5.1,.62,.52,5,4,.48,.28,.17,1.65,base.ponderosa);
  tiers('Picea abies',21,4.7,.46,.12,9,6,.032,.10,.82,1.19,base.cedar,{needleSurface:'hanging'});
  for(const [name,key,branches,scale] of [
    ['Betula papyrifera','birch',14,1.48],['Populus tremuloides','aspen',18,1.42],
    ['Fraxinus excelsior','ash',13,1.36],['Acer macrophyllum','maple',14,1.41],
    ['Betula pendula','silver-birch',18,1.20]
  ] as const){
    add(name,base[key],{branches,habit:{seedPreset:key,sprayScale:scale}});
  }
  // Mature umbrella thorn carries most sprays beyond the first major fork.
  const thorn=designs['vachellia-tortilis'];
  thorn.base=.50;thorn.emergent={...thorn.emergent!,leaderTop:.70,clusterSize:1.02,
    secondaryRise:.19,architecture:{...thorn.emergent!.architecture!,leafInterval:[.60,.99],apicalBias:.06}};
  // The tropical emergents share a high scaffold. Only documented buttresses are enabled.
  function emergentCanopy(name:string,height:number,radius:number,trunk:number,clear:number,
    buttresses:number,reach:number,blade:Blade,bark:string){
    broad(name,height,radius,trunk,clear,[.84,1.05,.63],.28,blade,bark);
    const tree=designs[name.toLowerCase().replace(/ /g,'-')];
    tree.emergent={...tree.emergent!,buttressCount:buttresses,buttressHeight:trunk*3.4,
      buttressReach:reach,leaderTop:.96};
  }
  broad('Beilschmiedia tawa',22,5.2,.58,.46,[.64,1,.41],.32,'lance','#77736b');
  emergentCanopy('Bertholletia excelsa',34,10.1,1.19,.70,0,0,'oval','#928b82');
  tiers('Chamaecyparis obtusa',19,4.5,.46,.15,8,5,.12,.10,.27,1.29,base.cedar,{needleSurface:'hanging'});
  broad('Colophospermum mopane',10,4.8,.43,.21,[.57,1,.77],.55,'paired','#827b72',
    {branching:{leaders:2,forkHeight:.17,leaderSpread:1.45,secondaryStart:.26}});
  broad('Corymbia maculata',25,5.9,.72,.62,[.83,1,.51],.37,'lance','#bab4a5');
  tiers('Dacrydium cupressinum',25,6.4,.65,.70,5,5,.61,.16,.86,1.36,base.cedar,{needleSurface:'hanging'});
  emergentCanopy('Dipterocarpus indicus',29,6.9,.83,.58,4,1.6,'oval','#90877d');
  emergentCanopy('Dryobalanops aromatica',33,8.0,.99,.67,5,2.4,'oval','#887566');
  emergentCanopy('Entandrophragma cylindricum',32,7.3,.95,.65,4,1.5,'pinnate','#89796c');
  broad('Eucalyptus pilularis',27,6.0,.73,.56,[.75,1,.49],.41,'lance','#776e61');
  broad('Eucalyptus saligna',26,5.8,.67,.62,[.74,1,.46],.37,'lance','#b6bab3');
  broad('Fagus grandifolia',19,7.4,.79,.21,[.82,1,.41],.39,'oval','#a6a49b');
  emergentCanopy('Gilbertiodendron dewevrei',22,7.2,.80,.39,0,0,'pinnate','#958878');
  emergentCanopy('Koompassia excelsa',35,9.9,1.12,.72,6,3.1,'pinnate','#afaaa1');
  broad('Lagerstroemia indica',7,3.8,.21,.19,[.54,1,.87],.70,'oval','#b79885',
    {branches:8,branching:{leaders:3,forkHeight:.09,leaderSpread:1.2,secondaryStart:.27}});
  tiers('Larix decidua',23,5.2,.52,.22,9,5,.045,.10,.5,1.16,base.ponderosa,{needleSurface:'tufts'});
  broad('Magnolia grandiflora',18,5.9,.59,.13,[1.08,.91,.26],.42,'oval','#8f8980');
  broad('Metrosideros excelsa',11,8,.79,.21,[.89,1.15,.69],.19,'oval','#82786f',
    {branches:8,branching:{leaders:3,forkHeight:.15,leaderSpread:3.2,secondaryStart:.24}});
  emergentCanopy('Milicia excelsa',29,8.3,1.01,.58,4,1.7,'oval','#8c8375');
  broad('Nothofagus pumilio',16,5.9,.57,.28,[.74,1,.48],.50,'oval','#8e8982');
  tiers('Picea sitchensis',26,5.1,.77,.19,10,5,.05,.10,.31,1.27,base.cedar,{needleSurface:'hanging'});
  tiers('Pinus halepensis',14,5.1,.39,.55,4,4,.54,.25,.09,1.42,base.ponderosa,{needleSurface:'tufts'});
  tiers('Pinus pinea',17,7.2,.57,.69,4,6,.72,.34,.08,1.62,base.ponderosa,{needleSurface:'tufts'});
  tiers('Pinus strobus',24,5.8,.55,.40,7,5,.28,.19,.20,1.28,base.ponderosa,{needleSurface:'tufts'});
  broad('Quercus ilex',14,7.2,.76,.24,[.98,1.04,.56],.30,'oval','#736e65');
  emergentCanopy('Rubroshorea leprosula',30,7.1,.89,.61,5,2.0,'oval','#94867a');
  broad('Sclerocarya birrea',13,6.9,.75,.31,[.90,1.06,.63],.34,'pinnate','#a19b8c');
  broad('Senegalia senegal',7,4.8,.27,.16,[.74,1.09,.76],.39,'bipinnate','#978879',
    {branches:7,branching:{leaders:3,forkHeight:.14,leaderSpread:1.5,secondaryStart:.32}});
  broad('Tabebuia rosea',16,6.9,.60,.40,[.70,1.05,.71],.48,'digitate','#8c8175');
  tiers('Tsuga canadensis',20,5.2,.51,.13,8,5,.04,.07,.52,1.16,base.cedar,{needleSurface:'hanging',leaderBend:.72});
  broad('Vachellia erioloba',10,6.6,.55,.31,[1,1.09,.61],.22,'bipinnate','#797065',
    {branches:8,branching:{leaders:2,forkHeight:.28,leaderSpread:2.2,secondaryStart:.36}});
  emergentCanopy('Vateria indica',25,6.6,.79,.51,0,0,'oval','#928c83');
  broad('Acacia aneura',6.2,2.9,.21,.13,[.52,1,.44],.81,'lance','#827b6c',
    {branches:7,branching:{leaders:3,forkHeight:.08,leaderSpread:.95,secondaryStart:.24}});
  broad('Acer palmatum',8.2,4.6,.28,.22,[.62,1,.75],.41,'maple','#948d80',
    {branches:8,branching:{leaders:2,forkHeight:.18,leaderSpread:1.45,secondaryStart:.26}});
  broad('Aesculus hippocastanum',17,6.7,.67,.20,[.86,1,.41],.46,'digitate','#918779');
  emergentCanopy('Agathis lanceolata',26,6.2,.88,.66,0,0,'oval','#a48d79');
  broad('Albizia suluensis',12,6.2,.46,.31,[.77,1.12,.68],.37,'bipinnate','#968978');
  add('Alluaudia procera',base.baobab,{height:10,radius:2.4,trunk:.24,bark:'#aaa393',branches:9,
    habit:{succulentColumns:true,blade:'paired'}});

  // Retain the different lengths of persistent lower bark on these two gums.
  designs['eucalyptus-pilularis'].habit!.barkBand={lower:'#665b4c',upper:'#ccbeb1',fraction:.52};
  designs['eucalyptus-saligna'].habit!.barkBand={lower:'#8d8172',upper:'#c4cbca',fraction:.12};
  for(const id of ['chamaecyparis-obtusa','picea-sitchensis']){
    designs[id].habit!.denseFans=true;
  }
  // Open-grown Brazil nut and tualang widen into spreading emergent crowns.
  for(const id of ['bertholletia-excelsa','koompassia-excelsa']){
    const tree=designs[id],growth=tree.emergent!;
    tree.radius*=1.23;tree.trunk*=1.21;
    tree.emergent={...growth,leaderTop:.90,rise:.12,secondaryRise:.16,
      architecture:{...growth.architecture!,radiusProfile:[.90,1.08,.78],apicalBias:.07}};
  }
  broad('× Amelasorbus jackii',2.65,1.48,.054,.08,[.70,1,.53],.76,'oval','#8f8578',
    {branches:7,branching:{leaders:4,forkHeight:.06,leaderSpread:.57,secondaryStart:.25}});
  broad('× Arsorbus thuringiaca',12,4.3,.38,.25,[.48,1,.29],.70,'oak','#92877c');
  broad('× Pyraria irregularis',8,3.1,.26,.27,[.70,1,.44],.55,'oval','#8c877a');
  broad('Allophylus grotei',7.8,3.1,.23,.20,[.75,1,.65],.48,'oval','#958e83',
    {branches:10,branching:{leaders:2,forkHeight:.18,leaderSpread:.81,secondaryStart:.23}});
  for(const id of ['corymbia-maculata','eucalyptus-pilularis','eucalyptus-saligna','lagerstroemia-indica']){
    const tree=designs[id],growth=tree.emergent!,myrtle=id==='lagerstroemia-indica';
    tree.habit={...tree.habit,crownFill:false,sprayScale:myrtle?.83:.92};
    tree.radius*=myrtle?1.10:1.28;
    tree.emergent={...growth,secondaryRise:myrtle?.42:-.15,architecture:{...growth.architecture!,
      leafInterval:[.56,.98],dominance:.36,curvature:myrtle?.24:.17,occupancy:.84}};
    if(myrtle)tree.branching={...tree.branching!,secondaryStart:.49,leaderSpread:1.78};
  }
  designs['pinus-pinea'].habit!.maturePine='umbrella';
  designs['pinus-halepensis'].habit!.maturePine='irregular';
  // Basal shoots share a crown footprint. The whole shoot, including its
  // terminal foliage, scales down for thickets and saxicolous subshrubs.
  function shrub(name:string,height:number,radius:number,stem:number,shoots:number,clear:number,
    blade:Blade,bark:string,spray:number,foliageTint?:string){
    add(name,base.mahogany,{height,radius,trunk:stem,emergent:undefined,branches:shoots,base:clear,bark,
      habit:{basalShoots:true,blade,sprayScale:spray,foliageTint}});
  }
  broad('Calpocalyx atlanticus',7,2.2,.055,.34,[.72,1,.57],.46,'pinnate','#8f8473');
  broad('Aspidosperma reductum',1.5,.64,.026,.28,[.74,1,.49],.50,'lance','#8d8475',
    {emergent:{...base.mahogany.emergent!,clusterSize:.16,forks:2,buttressCount:0,buttressReach:0}});
  broad('Aria franconica',8.2,3.5,.24,.26,[.69,1,.54],.45,'whitebeam','#91897d');
  broad('Caraipa parvifolia',16,4.5,.35,.43,[.72,1,.55],.41,'lance','#92887e');
  broad('Caryodaphnopsis poilanei',12,3.7,.25,.36,[.70,1,.62],.46,'oval','#928579');
  broad('Casearia septandra',19,4.7,.22,.49,[.71,1,.56],.41,'lance','#92877d');
  shrub('Amelanchier gaspensis',.82,.70,.020,8,.21,'oval','#888374',.89);
  broad('Arbutus canariensis',11,5.6,.42,.27,[.72,1,.61],.38,'lance','#af7251',
    {branches:9,branching:{leaders:2,forkHeight:.22,leaderSpread:1.6,secondaryStart:.35}});
  shrub('Arctostaphylos columbiana',2.8,2.2,.105,4,.53,'oval','#884a39',.74,'#b7c8b4');
  broad('Aria bristoliensis',8,3.8,.25,.24,[.74,1,.58],.49,'whitebeam','#93887c',
    {branches:8,branching:{leaders:2,forkHeight:.19,leaderSpread:1.05,secondaryStart:.29}});
  broad('Aria leighensis',8,3.2,.24,.29,[.59,1,.48],.53,'whitebeam','#989083');
  shrub('Artemisia tridentata',1.2,1.28,.045,8,.24,'trident','#867765',.97,'#b9c6bc');
  broad('Artocarpus altilis',15,6.5,.62,.27,[.86,1,.51],.41,'breadfruit','#998875');
  shrub('Atraphaxis teretifolia',.46,.49,.009,8,.17,'lance','#9a8772',.60,'#b8c3ac');
  broad('Azadirachta indica',14,7,.70,.33,[.97,1.11,.54],.31,'pinnate','#817566');
  shrub('Baccharis halimifolia',3.0,1.65,.046,7,.19,'oval','#978a79',.94);
  broad('Balanites aegyptiaca',8.1,4.9,.38,.29,[.89,1.07,.66],.29,'paired','#857661');
  shrub('Baphia speciosa',1.7,1.26,.031,5,.18,'oval','#aa805e',.86);
  shrub('Bauhinia lunarioides',4.2,2.65,.083,4,.31,'bilobed','#a99989',.88);
  add('Betula pubescens',base.birch,{height:16,radius:4.6,trunk:.34,branches:13,
    form:'birch',bark:'#d0c8b7',branching:{leaders:1,forkHeight:.20,leaderSpread:.27,secondaryStart:.29},
    habit:{sprayScale:1.84}});
  shrub('Blepharis dhofarensis',3.4,1.45,.041,4,.17,'lance','#968775',.73);
  broad('Bobea sandwicensis',8.4,3.0,.26,.36,[.71,1,.59],.44,'oval','#928474');
  shrub('Boswellia sacra',4.7,2.9,.17,4,.40,'pinnate','#c0ab90',.77);
  broad('Brachychiton rupestris',12,5.6,.76,.56,[.94,1,.58],.34,'lance','#999582',
    {habit:{blade:'lance',crownFill:true,bottleBole:true}});
  shrub('Brongniartia papyracea',4.3,2.15,.068,4,.28,'pinnate','#ac8e75',.91);
  broad('Bursera simaruba',13,6.6,.53,.31,[.92,1,.64],.30,'pinnate','#b67250',
    {habit:{blade:'pinnate'},branches:10,branching:{leaders:2,forkHeight:.29,leaderSpread:1.62,secondaryStart:.48}});
  shrub('Buxus sempervirens',3.2,1.8,.068,7,.15,'oval','#9d907b',1.25);
  shrub('Calliandra longipedicellata',5.5,2.55,.060,6,.23,'bipinnate','#9f8c78',.87);
  tiers('Callitropsis nootkatensis',21,4.7,.52,.16,9,5,.07,.05,.82,1.19,base.cedar,{needleSurface:'hanging',leaderBend:.45});
  broad('Camellia assimiloides',5.3,2.25,.16,.23,[.72,1,.55],.57,'lance','#a49c91');
  broad('Camphora officinarum',17,8.1,.81,.30,[.93,1.14,.61],.32,'oval','#877b6c');
  shrub('Canthium sarmentosum',3.1,1.65,.042,5,.23,'oval','#968374',.79);
  shrub('Capparis canescens',3.6,1.8,.05,5,.27,'oval','#968778',.90);
  shrub('Caragana korshinskii',2.0,1.25,.025,9,.20,'pinnate','#a3957d',.80,'#b7c0ad');
  emergentCanopy('Cardwellia sublimis',24,6.4,.66,.51,3,1.25,'pinnate','#98897a');
  add('Carmichaelia stevensonii',base.mahogany,{height:7.2,radius:2.8,trunk:.23,branches:8,bark:'#a29987',
    emergent:undefined,habit:{cordBroom:true}});
  broad('Carpinus hebestroma',9,3.7,.29,.27,[.70,1,.44],.50,'oval','#938a7f');
  shrub('Cartrema floridanum',5.2,1.72,.057,4,.30,'lance','#9c9483',.98);
  shrub('Carya floridana',5.9,2.7,.108,4,.30,'pinnate','#9d9080',.88);
  shrub('Cassipourea atanganae',2.35,1.10,.030,4,.27,'lance','#9c8e7c',.87);
  shrub('Ceanothus parryi',3.3,1.62,.047,5,.27,'lance','#9a8976',.90);
  tiers('Cedrus atlantica',20,6.1,.65,.27,7,5,.22,.26,.15,1.31,base.ponderosa,{needleSurface:'tufts'});
  tiers('Cedrus libani',19,8.3,.72,.36,5,6,.56,.06,.12,1.51,base.ponderosa,{needleSurface:'tufts'});
  broad('Celtis lindheimeri',10,4.9,.39,.28,[.82,1,.53],.39,'oval','#999183');
  shrub('Cercis occidentalis',4.1,2.9,.094,4,.30,'round','#927e72',.98);

  function shootShrub(name:string,height:number,radius:number,stem:number,shoots:number,tint:string){
    add(name,base.mahogany,{height,radius,trunk:stem,branches:shoots,emergent:undefined,
      bark:'#928475',habit:{greenTwigs:true,foliageTint:tint}});
  }
  function tufted(name:string,height:number,radius:number,trunk:number,branches:number,
    leaves:NonNullable<SpecimenForm['terminalLeaves']>,bark:string){
    add(name,base.mahogany,{height,radius,trunk,branches,emergent:undefined,bark,habit:{terminalLeaves:leaves}});
  }
  shootShrub('Chamaebuxus balansae',1.25,.75,.025,10,'#879c87');
  broad('Cheirodendron bastardianum',6,2.1,.13,.32,[.7,1,.54],.51,'digitate','#91867a');
  broad('Chytranthus ellipticus',8.3,2.8,.19,.32,[.70,1,.50],.44,'pinnate','#958579');
  broad('Cinnamomum filipedicellatum',9.5,3.2,.25,.38,[.69,1,.42],.46,'lance','#8a7c70');
  broad('Cleistanthus pallidus',3,1.2,.042,.30,[.70,1,.47],.40,'lance','#878178',{branches:7});
  tufted('Clermontia grandiflora',3.8,1.55,.087,5,'blade','#978575');
  shrub('Clethra acuminata',5.8,2.65,.13,4,.35,'oval','#ad795e',.92);
  shrub('Cnidoscolus rupestris',2.6,1.35,.05,4,.41,'oval','#a69888',.9);
  tufted('Coccothrinax viridescens',3.3,1.05,.045,1,'fan','#9b917f');
  tufted('Cocos nucifera',16.5,6.1,.23,1,'coconut','#a29887');
  broad('Cojoba bahorucensis',4,1.65,.08,.34,[.68,1,.6],.45,'bipinnate','#938476',{branches:8});
  tufted('Commidendrum rotundifolium',3.0,1.55,.12,6,'spoon','#8d7765');
  tufted('Commidendrum spurium',2.65,1.12,.095,5,'spoon','#927d69');
  shrub('Convolvulus floridus',2.5,1.55,.062,5,.22,'lance','#948478',.91);
  broad('Cordia micronesica',6,2.15,.052,.24,[.66,1,.63],.48,'oval','#99877b',{branches:9});
  shootShrub('Corethrodendron scoparium',2.1,1.2,.029,12,'#819570');
  broad('Cormus domestica',15.2,5.1,.45,.32,[.76,1,.49],.51,'pinnate','#8d7e6d');
  shrub('Cornus iberica',3.65,1.9,.073,5,.26,'oval','#947765',.89);
  shrub('Corylus maxima',5.3,2.85,.10,7,.23,'round','#928578',.94);
  broad('Corymbia calophylla',27,9.6,.98,.39,[.88,1.08,.57],.27,'lance','#776a60',
    {branches:10,habit:{blade:'lance'},branching:{leaders:2,forkHeight:.30,leaderSpread:2.0,secondaryStart:.44}});
  shrub('Cotinus coggygria',4.1,2.65,.082,5,.30,'round','#82776a',1.04);
  shrub('Crataegus taurica',3.65,2,.085,4,.32,'whitebeam','#937e6e',.84);
  broad('Croton damayeshu',6.8,2.6,.19,.29,[.67,1,.53],.46,'oval','#928477');
  tiers('Cupressus dupreziana',17,4.3,1.02,.18,8,5,.36,.66,.30,1.18,base.cedar,{needleSurface:'hanging',denseFans:true,foliageTint:'#879988'});
  tufted('Cyanea aculeatiflora',4.3,1.48,.084,1,'blade','#938773');
  broad('Cyrtandra giffardii',4.5,1.65,.10,.27,[.65,1,.52],.52,'lance','#968979',{branches:8});
  shrub('Cytisus aeolicus',4.5,2.35,.10,4,.33,'trifoliate','#8f8173',.80);
  broad('Dalbergia manongarivensis',14,4.9,.18,.43,[.75,1,.58],.40,'pinnate','#90897d');
  shrub('Dalea frutescens',1.0,.82,.022,7,.18,'pinnate','#8c8070',.83);
  broad('Damburneya mirafloris',6.4,2.5,.14,.33,[.64,1,.52],.49,'lance','#938574');
  tufted('Deinbollia cauliflora',3.5,1.15,.07,1,'compound','#988774');
  shrub('Dendromecon harfordii',4.3,2.05,.074,5,.27,'oval','#a09782',.96,'#a0ab92');
  shrub('Dermatophyllum arizonicum',2.7,1.65,.056,6,.23,'pinnate','#a4937e',.90);
  shrub('Descurainia millefolia',.70,.49,.017,7,.19,'bipinnate','#aca794',.84,'#b5bdad');
  add('Didierea madagascariensis',base.baobab,{height:5.8,radius:1.7,trunk:.23,bark:'#a29a88',branches:7,
    habit:{succulentColumns:true,blade:'lance'}});
  broad('Diplotropis strigulosa',20,5.2,.17,.45,[.71,1,.55],.44,'pinnate','#8b8177');
  shrub('Dombeya longebracteolata',3.1,1.6,.065,4,.27,'heart','#a48f79',1.02);
  tufted('Dracaena cinnabari',8.8,4.9,.45,5,'dragon','#968b7a');
  shrub('Elaeagnus commutata',2.9,1.85,.047,8,.21,'lance','#97897b',.89,'#b8bfb3');
  shrub('Elaeocarpus kusanoi',10,3.4,.11,4,.32,'oval','#918577',.92);
  shrub('Elaeodendron brachycremastron',3,1.4,.051,5,.27,'oval','#938473',.93);
  shootShrub('Ephedra fedtschenkoae',.097,.105,.0026,11,'#86a186');
  shootShrub('Eremosparton flaccidum',1.7,1.23,.023,10,'#94a487');
  shrub('Erica scoparia',2.25,1.0,.030,9,.19,'lance','#978876',.57);
  shrub('Eriolarynx iochromoides',3.6,1.8,.06,4,.29,'oval','#94816c',.88);
  shrub('Erythrophysa septentrionalis',3.25,1.85,.076,5,.39,'pinnate','#a08470',.82);

  broad('Esenbeckia runyonii',5.2,2.25,.10,.25,[.90,1.04,.72],.32,'trifoliate','#99978a');
  shrub('Eubotrys recurvus',1.9,1.4,.035,7,.17,'oval','#9f8478',.86);
  broad('Eucalyptus camaldulensis',27,11.8,.99,.27,[.91,1.18,.62],.26,'lance','#bcb8a6',
    {branches:8,branching:{leaders:3,forkHeight:.25,leaderSpread:3.4,secondaryStart:.38}});
  broad('Eucalyptus marginata',32,7.6,.81,.54,[.86,1.06,.52],.36,'lance','#776650');
  broad('Eucalyptus regnans',64,10.8,1.32,.68,[.72,1.03,.53],.40,'lance','#bcb9ad',
    {branches:10,habit:{blade:'lance',barkBand:{lower:'#786958',upper:'#c2beb2',fraction:.22}}});
  broad('Euonymus maackii',6.6,2.5,.14,.24,[.76,1,.52],.46,'oval','#8f897d');
  broad('Euphorbia smithii',4.1,1.85,.11,.26,[.76,1,.56],.43,'oval','#a18a76',{branches:8});
  broad('Eurya zigzag',4.2,1.42,.083,.26,[.65,1,.42],.49,'lance','#918478',
    {branches:8,habit:{blade:'lance',zigzagSpray:true}});
  emergentCanopy('Eusideroxylon zwageri',31,7,.76,.55,4,1.1,'oval','#817767');
  broad('Fagus crenata',23,7.5,.62,.34,[.80,1.08,.50],.43,'oval','#a19f94');
  tiers('Fitzroya cupressoides',34,5.3,.94,.49,7,4,.59,.29,.36,1.26,base.cedar,{foliageTint:'#829381'});
  broad('Fleurydora felicis',5.2,2.05,.13,.29,[.77,1,.59],.46,'oval','#9a8c79',{branches:9});
  add('Fouquieria fasciculata',base.mahogany,{height:3.3,radius:1.60,trunk:.32,branches:13,bark:'#98947c',emergent:undefined,habit:{caudexCanes:true,blade:'oval'}});
  broad('Frangula purshiana',10.5,3.9,.27,.25,[.83,1,.51],.41,'oval','#938d82');
  shrub('Gardenia actinocarpa',2.25,.98,.043,4,.27,'oval','#908678',.88);
  shrub('Garrya elliptica',3.3,2.30,.085,6,.22,'oval','#887d70',.98,'#809178');
  designs['garrya-elliptica'].habit!.pendants='catkin';
  add('Genista etnensis',base.mahogany,{height:5.1,radius:2.15,trunk:.15,branches:13,emergent:undefined,bark:'#948d7c',habit:{greenTwigs:true,twigTrunk:{clear:.38,bend:.045},foliageTint:'#819473'}});
  broad('Geoffroea subtropicalis',9.6,4.2,.47,.25,[.85,1.06,.63],.35,'pinnate','#a49474',
    {branches:9,branching:{leaders:2,forkHeight:.21,leaderSpread:1.40,secondaryStart:.32}});
  broad('Gleditsia caspica',12.8,5.6,.34,.33,[.85,1.05,.55],.33,'pinnate','#8c8071',
    {branches:10,habit:{blade:'pinnate',trunkThorns:true}});
  broad('Glochidion hylandii',8.9,3.1,.19,.29,[.80,1,.54],.42,'oval','#93887b');
  broad('Goniothalamus carolinensis',8,2.6,.20,.36,[.68,1,.49],.47,'oval','#989185');
  shootShrub('Gonocytisus angulatus',2.05,.92,.031,9,'#80966c');
  broad('Grewia cyclopetala',7.2,2.81,.19,.33,[.75,1,.58],.46,'oval','#918477',{branches:9});
  broad('Guaiacum officinale',6.8,3.9,.28,.21,[.90,1.10,.73],.27,'paired','#7e7367',
    {branches:10,branching:{leaders:3,forkHeight:.16,leaderSpread:1.2,secondaryStart:.27},habit:{blade:'pinnate'}});
  shrub('Guapira globosa',1.65,1.10,.037,5,.24,'round','#968b7d',.93);
  broad('Gymnocladus dioicus',21,7,.59,.42,[.72,1,.65],.49,'bipinnate','#867c70',{branches:8});
  add('Halostachys caspica',base.mahogany,{height:1.48,radius:.88,trunk:.033,branches:12,emergent:undefined,bark:'#988e7c',
    habit:{greenTwigs:true,jointedShoots:true,foliageTint:'#92a294'}});
  add('Haloxylon ammodendron',base.mahogany,{height:4.7,radius:2.2,trunk:.20,branches:12,emergent:undefined,bark:'#a29a86',habit:{greenTwigs:true,twigTrunk:{clear:.24,bend:.16},foliageTint:'#9b9c7b'}});
  shrub('Hamamelis vernalis',2.75,2.15,.070,6,.17,'round','#907d70',.97);
  broad('Haptanthus hazlettii',6.2,2.05,.13,.35,[.69,1,.48],.48,'oval','#958b7d',{branches:8});
  shrub('Hedlundia hornadensis',4.3,1.9,.084,4,.25,'whitebeam','#95897e',.93);
  broad('Heptapleurum poomae',3.4,1.4,.075,.34,[.74,1,.52],.52,'digitate','#9a8a78',
    {branches:7,habit:{blade:'digitate',leaflets:7}});
  emergentCanopy('Hernandia nukuhivensis',16.8,6.2,.71,.36,0,0,'oval','#928876');
  tiers('Hesperocyparis abramsiana',13,4.6,.33,.18,7,4,.42,.54,.13,1.28,base.cedar,{foliageTint:'#839680'});
  shrub('Hesperolaburnum platycarpum',1.2,.74,.031,6,.23,'trifoliate','#a29685',.77);
  broad('Humiriastrum dentatum',7,2.58,.17,.33,[.72,1,.51],.44,'oval','#8e8177');
  shrub('Ilex sugerokii',2.5,1.2,.054,4,.28,'oval','#92867a',.87);
  broad('Illicium modestum',2.8,1.08,.051,.25,[.63,1,.57],.52,'lance','#938778',{branches:7});
  shrub('Indigofera sokotrana',2.45,1.35,.043,6,.24,'pinnate','#998b7c',.84);
  broad('Ivodea macrocarpa',5,1.75,.11,.34,[.68,1,.50],.48,'oval','#958a7d',{branches:8});
  broad('Ixora spathoidea',3,1.3,.071,.29,[.70,1,.63],.47,'oval','#96897a',{branches:7});
  broad('Juglans hispanica',12,6.3,.62,.24,[.94,1.17,.72],.24,'pinnate','#958f84',
    {branches:11,branching:{leaders:3,forkHeight:.25,leaderSpread:1.9,secondaryStart:.32}});
  tiers('Juniperus procera',24,6.9,.62,.46,5,4,.65,.37,.29,1.28,base.cedar,{needleSurface:'hanging',denseFans:true,leaderBend:1.12,foliageTint:'#779077'});
  tiers('Juniperus virginiana',13.8,3.05,.33,.075,8,4,.075,.50,.10,1.26,base.cedar,{foliageTint:'#78927d'});
  broad('Laburnum alpinum',7.8,3.2,.17,.26,[.71,1,.55],.54,'trifoliate','#8c8774',
    {branches:9,branching:{leaders:2,forkHeight:.16,leaderSpread:1.0,secondaryStart:.27},habit:{blade:'trifoliate',pendants:'raceme'}});
  tiers('Larix gmelinii',20,5.6,.50,.23,8,4,.12,.12,.39,1.47,base.ponderosa,{needleSurface:'tufts',foliageTint:'#9fae81'});

  tiers('Larix sibirica',21,5.8,.45,.21,8,5,.18,.17,.41,1.48,base.ponderosa,{needleSurface:'tufts',foliageTint:'#a1b783'});
  shrub('Lasianthus glomeruliflorus',3.7,1.45,.053,4,.35,'lance','#948f70',1.04);
  shrub('Leitneria pilosa',2.7,1.45,.045,7,.76,'lance','#908775',.76);
  designs['leitneria-pilosa'].habit!.sparseCane=true;
  broad('Leucospermum conocarpodendron',4.4,3.1,.24,.20,[.98,1.08,.71],.26,'oval','#756d61',
    {branches:9,branching:{leaders:3,forkHeight:.19,leaderSpread:.83,secondaryStart:.31},habit:{blade:'oval',pendants:'pincushion'}});
  broad('Licaria hirsuta',13.5,3.9,.27,.42,[.70,1,.56],.44,'oval','#948879');
  broad('Lithocarpus yongfuensis',13.5,4.2,.31,.38,[.71,1,.56],.47,'lance','#928679',
    {branches:9,branching:{leaders:2,forkHeight:.37,leaderSpread:.8,secondaryStart:.46},habit:{blade:'lance',sprayScale:.87}});
  shrub('Lonicera kabylica',2.7,1.8,.060,5,.22,'oval','#918476',.88);
  broad('Macaranga brachytricha',9.8,3.65,.19,.36,[.83,1.06,.65],.38,'heart','#a0998b');
  broad('Maclura pomifera',11,6.7,.51,.22,[.92,1.13,.69],.28,'oval','#9c7757',
    {branches:9,branching:{leaders:3,forkHeight:.19,leaderSpread:1.7,secondaryStart:.32}});
  shrub('Macrolearia lyallii',4.1,4.25,.30,4,.53,'round','#817969',.77,'#849981');
  designs['macrolearia-lyallii'].habit!.decumbent=true;
  broad('Madhuca montana',5.1,2.3,.078,.29,[.69,1,.56],.46,'oval','#938779',
    {branches:8,branching:{leaders:2,forkHeight:.28,leaderSpread:.58,secondaryStart:.39},habit:{blade:'oval'}});
  shrub('Malacothamnus nuttallii',1.9,1.1,.025,8,.24,'round','#a09382',.65,'#9daba0');
  broad('Malus crescimannoi',7.2,3.6,.24,.23,[.77,1.06,.59],.41,'oval','#877862',
    {branches:9,branching:{leaders:2,forkHeight:.19,leaderSpread:1.0,secondaryStart:.31}});
  broad('Marila biflora',4,1.64,.072,.28,[.66,1,.54],.48,'oval','#9c8c77',{branches:8});
  tufted('Medemia argun',10.8,2.9,.23,1,'fan','#9d8d74');
  designs['medemia-argun'].habit!.palmSkirt=true;
  broad('Meiogyne amygdalina',4.8,1.86,.078,.34,[.69,1,.57],.45,'lance','#948b7c',{branches:8});
  shrub('Melaleuca similis',.59,.54,.014,8,.16,'lance','#998d7f',.79);
  designs['melaleuca-similis'].habit!.pendants='roseBrush';
  shrub('Melhania ebenus',1.8,1.55,.054,5,.22,'lance','#94816d',.84,'#8e9c7e');
  broad('Melicope kaalaensis',5.5,2.23,.12,.32,[.74,1,.59],.46,'oval','#948979',{branches:9});
  broad('Metrosideros polymorpha',9.2,4.3,.38,.29,[.83,1.10,.69],.35,'oval','#8b877e',
    {branches:9,branching:{leaders:2,forkHeight:.25,leaderSpread:1.4,secondaryStart:.32},habit:{blade:'oval',pendants:'ohia'}});
  shrub('Microdesmis afrodecandra',3.1,1.26,.048,3,.37,'oval','#968773',.96);
  shrub('Mimosa canahuensis',1.55,2.2,.026,7,.20,'bipinnate','#8f806d',.75);
  Object.assign(designs['mimosa-canahuensis'].habit!,{scrambling:true,openCompound:true,sprayScale:.52});
  broad('Monoon patinatum',26,5.6,.21,.50,[.69,1,.54],.40,'lance','#807c70');
  broad('Morus nigra',8.6,5.7,.54,.19,[.95,1.13,.72],.25,'heart','#807360',
    {branches:9,branching:{leaders:3,forkHeight:.15,leaderSpread:1.6,secondaryStart:.27}});
  tufted('Musschia wollastonii',1.48,.74,.038,1,'blade','#938574');
  designs['musschia-wollastonii'].habit!.terminalPanicle=true;
  broad('Mwasumbia alba',2.7,1.08,.023,.37,[.67,1,.53],.46,'oval','#8b8274',{branches:7});
  shrub('Myrica integra',2.55,1.35,.056,5,.24,'lance','#706f66',.84);
  broad('Neea alumnorum',15,4.6,.31,.43,[.73,1,.58],.41,'oval','#948d7f');
  broad('Noronhia divaricata',5,2.15,.10,.29,[.80,1,.59],.42,'oval','#978b7a',{branches:8});
  broad('Nothofagus antarctica',6.1,3.4,.22,.15,[.92,1.09,.66],.33,'round','#897e6d',
    {branches:8,branching:{leaders:3,forkHeight:.13,leaderSpread:1.0,secondaryStart:.24}});
  emergentCanopy('Nothofagus fusca',26.5,6.6,.77,.46,5,1.35,'whitebeam','#8f7662');
  broad('Notholithocarpus densiflorus',20.5,5.9,.53,.39,[.70,1.07,.55],.40,'whitebeam','#817569');
  broad('Ocotea thouvenotii',14.7,4.15,.13,.43,[.68,1,.52],.45,'oval','#8d8170');
  broad('Octoknema bakossiensis',1.08,.47,.017,.36,[.70,1,.55],.46,'oval','#9a8977',
    {branches:6,habit:{blade:'oval',sprayScale:.31}});
  shrub('Oemleria cerasiformis',2.75,2,.065,7,.22,'lance','#917e67',.90);
  broad('Oreopanax andreanus',7.8,2.9,.071,.43,[.78,1,.63],.41,'oval','#988b73');
  broad('Ormosia saxatilis',13.6,3.95,.21,.43,[.68,1,.51],.44,'pinnate','#978879');
  designs['ormosia-saxatilis'].habit!.leafletPairs=9;
  broad('Ostrya carpinifolia',13.1,4.7,.35,.29,[.76,1.09,.63],.43,'whitebeam','#82796c');
  broad('Pachira aracamuniana',4.6,2.05,.11,.29,[.72,1,.59],.45,'digitate','#988b78',{branches:8});
  shrub('Paliurus spina-christi',3.3,2.05,.069,6,.22,'round','#8b7865',.90);
  designs['paliurus-spina-christi'].habit!.zigzagSpray=true;
  broad('Parkinsonia texana',4.5,3.1,.15,.20,[.96,1.09,.64],.30,'bipinnate','#839067',
    {branches:7,branching:{leaders:3,forkHeight:.17,leaderSpread:1,secondaryStart:.29},habit:{blade:'bipinnate',sprayScale:.75,openCompound:true}});
  broad('Parrotia persica',8.4,5.4,.32,.14,[.93,1.10,.70],.30,'oval','#ac9c85',
    {branches:9,branching:{leaders:3,forkHeight:.10,leaderSpread:1.5,secondaryStart:.22}});
  shrub('Parrotiopsis jacquemontiana',4.4,2.1,.09,6,.32,'round','#938777',.94);
  shrub('Paxistima canbyi',.34,.96,.015,9,.15,'oval','#8c806c',.58);
  designs['paxistima-canbyi'].habit!.sprayScale=.39;
  broad('Persoonia toru',8.4,2.45,.15,.33,[.56,.94,.43],.62,'lance','#9a8a74',{branches:10});
  tufted('Phoenix dactylifera',11.5,4.1,.38,1,'date','#968775');
  Object.assign(designs['phoenix-dactylifera'].habit!,{palmSkirt:true,foliageTint:'#889b7b'});
  broad('Phragmotheca prolifera',19.4,5,.34,.46,[.76,1,.58],.39,'round','#978975');

  shrub('Phylica arborea',3.9,2.8,.095,8,.21,'lance','#8b8070',.77,'#81917b');
  broad('Phyllanthus raivavensis',4.9,2.2,.105,.31,[.81,1,.60],.27,'oval','#a79b87',{branches:9});
  shrub('Physocarpus capitatus',3.1,2.35,.058,7,.25,'maple','#a08069',.68);
  broad('Picconia azorica',8.8,3.6,.27,.28,[.74,1.06,.67],.41,'lance','#968877');
  tiers('Picea laxa',22,3.3,.39,.13,10,4,.04,.24,.17,1.16,base.cedar,{compactNeedles:true,foliageTint:'#899e90'});
  tiers('Picea obovata',23,4.2,.48,.17,9,5,.07,.06,.46,1.23,base.cedar,{compactNeedles:true,foliageTint:'#778c77'});
  tiers('Pinus canariensis',25,5.9,.60,.29,7,4,.26,.58,.32,1.63,base.ponderosa,{compactNeedles:true,needleSurface:'tufts',longNeedles:true});
  tiers('Pinus maximinoi',28,6.4,.45,.47,6,4,.54,.28,.59,1.77,base.ponderosa,{compactNeedles:true,needleSurface:'tufts',longNeedles:true,maturePine:'irregular'});
  tiers('Pinus occidentalis',23,5.7,.42,.45,6,4,.46,.26,.11,1.59,base.ponderosa,{compactNeedles:true,needleSurface:'tufts',maturePine:'irregular'});
  tiers('Pinus palustris',29,5.2,.38,.61,6,3,.64,.20,.21,1.36,base.ponderosa,{
    compactNeedles:true,needleSurface:'tufts',longNeedles:true,maturePine:'woodland',
    foliageTint:'#567451',barkBand:{lower:'#584b43',upper:'#806955',fraction:.67},
  });
  tiers('Pinus roxburghii',24,6.6,.55,.38,6,4,.43,.60,.38,1.76,base.ponderosa,{compactNeedles:true,needleSurface:'tufts',longNeedles:true});
  tiers('Pinus sibirica',22,5.0,.57,.23,8,5,.30,.36,.13,1.61,base.ponderosa,{compactNeedles:true,needleSurface:'tufts',foliageTint:'#83977c'});
  shrub('Piper rigidomucronatum',3.6,2.02,.055,7,.30,'heart','#8c846a',.80);
  designs['piper-rigidomucronatum'].habit!.pendants='pepperSpike';
  broad('Pistacia atlantica',9.4,5.5,.43,.28,[.87,1.03,.46],.40,'pinnate','#877764',
    {branches:15,branching:{leaders:3,forkHeight:.24,leaderSpread:1.20,secondaryStart:.29},habit:{blade:'pinnate',leafletPairs:4,domedCrown:true}});
  tufted('Pladaroxylon leucadendron',4.8,2.3,.16,7,'spoon','#967f73');
  tiers('Platycladus orientalis',10.5,3.35,.27,.08,7,4,.27,.81,.06,1.22,base.cedar,{compactNeedles:true,uprightFans:true,foliageTint:'#8a9e72'});
  broad('Plerandra grayi',5.2,2.15,.12,.39,[.74,1,.59],.44,'digitate','#9b917b',{branches:7,habit:{blade:'digitate',leaflets:7}});
  broad('Podocarpus latifolius',19,6.3,.49,.43,[.88,1.08,.72],.26,'lance','#908577',{branches:11,habit:{blade:'lance',crownFill:true}});
  emergentCanopy('Polyosma kamialiensis',13.2,3.2,.086,.53,4,.36,'oval','#84796a');
  broad('Populus deltoides',25,7.1,.68,.29,[.64,1.05,.43],.73,'delta','#8a8172',
    {branches:16,branching:{leaders:2,forkHeight:.29,leaderSpread:1.03,secondaryStart:.42},habit:{blade:'delta',crownFill:true}});
  broad('Populus euphratica',11.3,4.8,.43,.25,[.85,1.10,.72],.32,'round','#958a77',
    {branches:9,branching:{leaders:3,forkHeight:.18,leaderSpread:1.5,secondaryStart:.24},habit:{blade:'round',mixedPoplarLeaves:true}});
  shrub('Prinsepia sinensis',2.35,2.10,.052,7,.22,'lance','#8c8068',.83);
  tufted('Pritchardia pacifica',8.4,2.85,.21,1,'fan','#998c78');
  broad('Prosopis cineraria',7.2,3.8,.19,.24,[.84,1.08,.63],.29,'bipinnate','#93816a',
    {branches:9,branching:{leaders:2,forkHeight:.18,leaderSpread:1.07,secondaryStart:.26},habit:{blade:'bipinnate',openCompound:true}});
  shrub('Protea lanceolata',2.8,1.4,.072,5,.40,'lance','#967e68',.74);
  designs['protea-lanceolata'].habit!.pendants='sugarbush';
  broad('Pseudopanax discolor',4.5,1.85,.095,.27,[.7,1,.57],.48,'digitate','#938578',{branches:8,habit:{blade:'digitate',leaflets:5}});
  shootShrub('Psoralea peratica',3.2,1.22,.055,11,'#829471');
  broad('Psychotria pleeana',6.3,2.3,.14,.31,[.71,1,.55],.47,'oval','#918877',{branches:9});
  broad('Pterocarpus angolensis',15,6.9,.47,.38,[.89,1.13,.64],.28,'pinnate','#8d795f',
    {branches:10,branching:{leaders:2,forkHeight:.33,leaderSpread:1.7,secondaryStart:.38},habit:{blade:'pinnate',leafletPairs:6}});
  broad('Pterocarya fraxinifolia',18,8.5,.70,.21,[.92,1.16,.68],.31,'pinnate','#94836d',
    {branches:10,branching:{leaders:3,forkHeight:.18,leaderSpread:2.2,secondaryStart:.24},habit:{blade:'pinnate',leafletPairs:8,pendants:'wingnut'}});
  broad('Pterospermum obtusifolium',13.2,4.7,.31,.36,[.77,1.05,.61],.39,'oval','#a49279');
  tufted('Ptychosperma lineare',7.2,2.9,.03,4,'clusterPalm','#93977c');
  broad('Punjuba lehmannii',6.9,2.7,.14,.34,[.77,1,.60],.43,'bipinnate','#958877',
    {branches:9,habit:{blade:'bipinnate',openCompound:true}});
  shrub('Purshia tridentata',1.52,1.30,.043,8,.18,'trident','#93836d',.72,'#9ca98c');
  shrub('Pyrularia pubera',3.35,1.42,.057,3,.34,'oval','#998b76',.88);
  broad('Pyrus cossonii',10.8,4.15,.19,.33,[.74,1,.58],.45,'oval','#968776',{branches:10});
  broad('Quercus virginiana',13.6,10.6,.98,.19,[1.05,1.00,.27],.28,'oval','#807461',
    {branches:18,branching:{leaders:3,forkHeight:.18,leaderSpread:1.7,secondaryStart:.26},habit:{blade:'oval',sweepingBoughs:true,domedCrown:true,crownFill:true}});
  tufted('Ravenala madagascariensis',7.7,4.5,.28,1,'traveller','#9c8c70');
  shrub('Reaumuria botschantzevii',.51,.53,.014,7,.16,'lance','#a28e76',.67,'#a0ad91');
  broad('Remijia sipapoensis',9.8,2.65,.05,.45,[.70,1,.54],.46,'oval','#978975',{branches:9});
  broad('Rhamnus persicifolia',4.6,2.4,.19,.22,[.77,1,.58],.42,'lance','#8c7d69',
    {branches:8,branching:{leaders:2,forkHeight:.18,leaderSpread:.65,secondaryStart:.25}});
  broad('Rhaphithamnus venustus',7.2,2.85,.18,.29,[.68,1,.60],.45,'oval','#948776',{branches:9,habit:{blade:'oval',pendants:'trumpet'}});
  shrub('Rhus coriaria',3.4,2.05,.074,6,.27,'pinnate','#95826e',.9);
  Object.assign(designs['rhus-coriaria'].habit!,{leafletPairs:5,pendants:'sumac'});
  shrub('Ribes bracteosum',2.35,1.75,.049,6,.24,'maple','#96816e',1.06);
  shrub('Rosa fujisanensis',1.9,1.65,.036,8,.25,'pinnate','#8f806e',.73);
  designs['rosa-fujisanensis'].habit!.leafletPairs=4;
  tufted('Roystonea regia',18,4.85,.35,1,'royal','#b1a995');
  shrub('Rytigynia longipedicellata',3.25,1.42,.057,4,.28,'oval','#9a8975',.83);

  add('Polyscias farinosa',base.mahogany,{height:5.1,radius:2.28,trunk:.12,branches:3,emergent:undefined,
    bark:'#988572',habit:{basalForks:true,blade:'pinnate',leafletPairs:3}});
  shrub('Rhododendron sikkimense',3.75,2.25,.077,8,.26,'oval','#937c69',.80,'#8da07a');
  designs['rhododendron-sikkimense'].habit!.pendants='redBells';
  shrub('Sambucus williamsii',4.7,2.7,.09,5,.27,'pinnate','#a18e76',.89);
  Object.assign(designs['sambucus-williamsii'].habit!,{leafletPairs:3,pendants:'creamFlowers'});
  shrub('Sanguisorba menendezii',2.15,1.4,.079,6,.22,'pinnate','#958775',.70,'#a0ac95');
  designs['sanguisorba-menendezii'].habit!.leafletPairs=5;
  broad('Santalum austrocaledonicum',8.7,3.2,.195,.29,[.74,1,.59],.46,'oval','#8c8271',{branches:10});
  broad('Sarcopteryx caudata',13.5,3.7,.16,.44,[.73,1,.62],.44,'pinnate','#877768',
    {branches:9,habit:{blade:'pinnate',leafletPairs:3}});
  shrub('Saurauia chaparensis',4.3,2.0,.072,4,.31,'oval','#95856f',.98);
  shrub('Sciodaphyllum tipuanicum',2.3,1.42,.048,4,.41,'digitate','#9a8a70',.68);
  Object.assign(designs['sciodaphyllum-tipuanicum'].habit!,{perchedStem:true,leaflets:5});
  shrub('Searsia pentaphylla',2.8,1.85,.095,6,.27,'pinnate','#958876',.72);
  designs['searsia-pentaphylla'].habit!.leafletPairs=2;
  emergentCanopy('Semecarpus kathalekanensis',21,4.9,.38,.48,0,0,'lance','#958b7c');
  tiers('Sequoia sempervirens',64,8.1,1.62,.44,11,4,.20,.23,.44,2.10,base.cedar,
    {compactNeedles:true,coniferStem:'coast',foliageTint:'#71876f'});
  tiers('Sequoiadendron giganteum',53,9.4,2.65,.33,10,5,.52,.42,.24,2.52,base.cedar,
    {compactNeedles:true,coniferStem:'giant',foliageTint:'#849580'});
  shrub('Sesbania marchionica',3.2,1.75,.071,5,.31,'pinnate','#95856a',.78);
  designs['sesbania-marchionica'].habit!.leafletPairs=10;
  broad('Shawia lineata',6.7,3.8,.29,.20,[.95,1.08,.63],.20,'lance','#857b6c',
    {branches:10,branching:{leaders:3,forkHeight:.18,leaderSpread:1.22,secondaryStart:.32},habit:{blade:'lance',trailingLeaves:true,foliageTint:'#93a392'}});
  emergentCanopy('Shorea robusta',33,7.4,.85,.53,3,1.1,'oval','#8e7e67');
  broad('Sideroxylon spinosum',7.6,4.2,.31,.21,[.97,1.05,.52],.30,'lance','#88765e',
    {branches:12,branching:{leaders:3,forkHeight:.18,leaderSpread:1.45,secondaryStart:.26},habit:{blade:'lance',domedCrown:true}});
  emergentCanopy('Sindora beccariana',37,8.5,.58,.55,4,1.5,'pinnate','#948574');
  designs['sindora-beccariana'].habit!.leafletPairs=3;
  broad('Sloanea dussii',30,6.3,.38,.54,[1.16,.78,.18],.62,'oval','#918371',{branches:14});
  shrub('Sorbus faohraei',6.1,2.7,.13,4,.34,'pinnate','#978a77',.77);
  designs['sorbus-faohraei'].habit!.leafletPairs=4;
  shrub('Spiraea virginiana',1.55,1.1,.025,8,.20,'lance','#9b8976',.74);
  designs['spiraea-virginiana'].habit!.pendants='creamFlowers';
  shrub('Spiraeanthus schrenkianus',1.37,1.06,.034,8,.24,'pinnate','#9f9277',.48,'#9ea585');
  designs['spiraeanthus-schrenkianus'].habit!.leafletPairs=12;
  shrub('Staphylea bolanderi',3.35,1.75,.065,4,.31,'trifoliate','#958773',.86);
  broad('Stemonurus grandifolius',24,5.2,.17,.48,[.81,1.06,.63],.43,'oval','#988d79',{branches:12});
  shrub('Strombocarpa abbreviata',2.7,1.82,.058,5,.27,'bipinnate','#968570',.49);
  designs['strombocarpa-abbreviata'].habit!.openCompound=true;
  broad('Styphnolobium affine',6.6,3.7,.19,.22,[.90,1.05,.60],.30,'pinnate','#958570',
    {branches:10,branching:{leaders:2,forkHeight:.19,leaderSpread:1.17,secondaryStart:.35},habit:{blade:'pinnate',leafletPairs:7,pendants:'beadPods'}});
  broad('Swietenia mahagoni',18.4,7,.48,.32,[.85,1.1,.58],.38,'pinnate','#997a67',
    {branches:12,habit:{blade:'pinnate',leafletPairs:4,domedCrown:true}});
  shrub('Syringa josikaea',3.6,2.2,.085,6,.24,'oval','#948371',.78);
  designs['syringa-josikaea'].habit!.pendants='lilac';
  broad('Syzygium thompsonii',13.2,4.4,.31,.32,[.81,1.02,.61],.42,'oval','#a08a73',
    {branches:11,habit:{blade:'oval',pendants:'stemFruit'}});
  broad('Tabernaemontana mocquerysii',2.7,1.19,.046,.29,[.69,1,.58],.44,'oval','#a19179',{branches:7});
  broad('Talbotiella eketensis',17,4.5,.26,.42,[.78,1,.61],.40,'pinnate','#9a8974',
    {branches:11,habit:{blade:'pinnate',leafletPairs:9}});
  shootShrub('Tamarix negevensis',3.3,1.9,.093,9,'#90a28c');
  designs['tamarix-negevensis'].habit!.twigTrunk={clear:.34,bend:.12};
  designs['tamarix-negevensis'].habit!.fineRamuli=true;
  tiers('Taxus brevifolia',8.7,3.9,.28,.20,5,4,.31,.14,.54,.94,base.cedar,
    {compactNeedles:true,coniferStem:'yew',foliageTint:'#758967'});
  broad('Tectona grandis',24,7.1,.48,.41,[.82,1.12,.60],.38,'oval','#9e8a72',
    {branches:11,habit:{blade:'oval',largeOpposite:true}});
  broad('Tepuianthus yapacanensis',8.3,2.55,.14,.38,[.73,1,.54],.49,'oval','#998b77',{branches:9});
  broad('Terminalia dhofarica',8.1,3.75,.26,.24,[.89,1.06,.61],.35,'oval','#907b65',{branches:11});
  tiers('Tetraclinis articulata',8.4,3.15,.23,.18,6,4,.22,.53,.12,.86,base.cedar,
    {compactNeedles:true,coniferStem:'coppice',foliageTint:'#91a080'});
  broad('Tilia maximowicziana',18.7,6.1,.46,.32,[.77,1.07,.52],.48,'heart','#948674',{branches:13});
  broad('Ulmus elliptica',19,6.2,.51,.31,[.72,1.05,.61],.62,'whitebeam','#93826d',
    {branches:12,branching:{leaders:2,forkHeight:.30,leaderSpread:1.7,secondaryStart:.32},habit:{blade:'whitebeam'}});
  broad('Vaccinium fraternum',5.3,2.1,.092,.25,[.80,1,.56],.50,'oval','#958673',{branches:14});
  broad('Vangueria schliebenii',8.6,2.85,.17,.33,[.70,1.04,.60],.44,'oval','#9a8973',{branches:9});
  shrub('Vauquelinia angustifolia',3.4,1.56,.073,5,.28,'lance','#9c8b75',.78);
  broad('Vepris dainellii',7.4,2.75,.14,.33,[.74,1,.57],.46,'trifoliate','#9a9486',{branches:10});
  shrub('Viburnum wrightii',3.3,2.18,.067,6,.22,'oval','#94846f',.81);
  designs['viburnum-wrightii'].habit!.pendants='creamFlowers';
  shrub('Wurdastom bullata',4.4,1.95,.068,4,.26,'oval','#9b8570',.81);
  designs['wurdastom-bullata'].habit!.largeOpposite=true;
  broad('Xanthophyllum nigricans',12.4,3.05,.087,.43,[.7,1,.57],.45,'lance','#9a8d79',{branches:9});
  broad('Xylopia niyomdhamii',24.7,4.7,.32,.55,[.88,.97,.46],.35,'lance','#918573',{branches:12});
  tufted('Yucca luminosa',3.1,.94,.145,2,'yucca','#a28b70');
  Object.assign(designs['yucca-luminosa'].habit!,{palmSkirt:true,foliageTint:'#9cafa6'});
  shrub('Ziziphus hajarensis',3.6,2.12,.096,6,.26,'oval','#947d63',.71);
  designs['ziziphus-hajarensis'].habit!.zigzagSpray=true;
  shrub('Zygocarpum dhofarense',2.85,1.66,.061,6,.24,'pinnate','#a08c71',.74);
  Object.assign(designs['zygocarpum-dhofarense'].habit!,{leafletPairs:5,pendants:'peaFlowers'});
  broad('Swartzia lanata',4.65,1.60,.074,.27,[.74,1,.63],.43,'pinnate','#968372',
    {branches:8,habit:{blade:'pinnate',leafletPairs:3,broadLeaflets:true}});
  broad('Symplocos shilanensis',5.8,1.76,.094,.32,[.74,.98,.60],.41,'oval','#958b7c',
    {branches:9,habit:{blade:'oval',sprayScale:.70}});
  broad('Synsepalum tsounkpe',5.6,1.59,.089,.33,[.65,1,.54],.47,'lance','#958676',
    {branches:8,habit:{blade:'lance',sprayScale:.79}});
  broad('Xylosma lifuana',9.8,2.73,.15,.34,[.79,1,.60],.43,'oval','#967466',
    {branches:11,habit:{blade:'oval',sprayScale:.64}});
  shrub('Zygophyllum darvasicum',.92,.58,.020,5,.27,'round','#a29b8f',.66,'#a9ad96');
  designs['zygophyllum-darvasicum'].habit!.rodLeaves=true;

  return designs;
}
