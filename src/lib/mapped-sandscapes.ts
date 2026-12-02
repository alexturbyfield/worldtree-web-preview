import pointInPolygon from '@turf/boolean-point-in-polygon';
import type {FeatureCollection,MultiPolygon} from 'geojson';
import snapshot from '../../data/mapped-sandscapes.json';
import type {RegionalPlant} from './regional-land-cover';

export const sandscapeLabels = {
  'sandy-beach': 'Sandy beach',
  'shingle-beach': 'Shingle beach',
  foredune: 'Coastal foredunes',
  'high-coastal-dune': 'High coastal dunes',
  'coastal-dunefield': 'Coastal dunefield',
  'inland-dune': 'Inland sand dunes',
} as const;
type SandscapeKind = keyof typeof sandscapeLabels;
type Region = keyof typeof snapshot.regions;
type Point = [number, number];
type SiteFeature = {id:string; kind:SandscapeKind; name:string|null; polygons:Point[][][]};
export interface MappedSandscape {
  kind:SandscapeKind; name:string; region:Region; mapUrl:string;
  shore?:{bearing:number;distanceM:number};
}
export const osmCopyright = 'https://www.openstreetmap.org/copyright';

const regionNames:Record<Region,string> = {
  cod:'Cape Cod',hat:'Cape Hatteras',brighton:'Brighton',pilat:'Arcachon coast',
  oregon:'Oregon Dunes',georgia:'Tybee Island',mesquite:'Mesquite Flat',
};

const mappedRegions = Object.entries(snapshot.regions).map(([region,data]) => ({
  region:region as Region,
  coastlines:data.coastlines as Point[][],
  features:(data.features as unknown as SiteFeature[]).map(feature => {
    const outerRings=feature.polygons.map(polygon=>polygon[0]);
    const points=outerRings.flat();
    const xs=points.map(point=>point[0]),ys=points.map(point=>point[1]);
    return {...feature,bounds:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
  }),
}));

export const mappedSandscapeFootprints:FeatureCollection<MultiPolygon> = {
  type:'FeatureCollection',features:mappedRegions.flatMap(({features})=>features.map(feature=>({
    type:'Feature',properties:{kind:feature.kind},geometry:{type:'MultiPolygon',coordinates:feature.polygons},
  }))),
};

/** Directed OSM coastline ways put land on the left. The right-hand normal faces water. */
function shoreline(lat:number,lon:number,coastlines:Point[][]):MappedSandscape['shore'] {
  const eastScale=111320*Math.cos(lat*Math.PI/180),northScale=111320;
  let best:MappedSandscape['shore'];
  for(const line of coastlines)for(let i=1;i<line.length;i++){
    const [a,b]=[line[i-1],line[i]];
    const x=(a[0]-lon)*eastScale,y=(a[1]-lat)*northScale;
    const dx=(b[0]-a[0])*eastScale,dy=(b[1]-a[1])*northScale;
    const length2=dx*dx+dy*dy;
    if(length2<4)continue;
    const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/length2));
    const distanceM=Math.hypot(x+t*dx,y+t*dy);
    if(!best||distanceM<best.distanceM)best={distanceM,bearing:(Math.atan2(dy,-dx)*180/Math.PI+360)%360};
  }
  return best&&best.distanceM<=6500?best:undefined;
}

export function lookupMappedSandscape(lat:number,lon:number):MappedSandscape|null {
  for(const {region,features,coastlines} of mappedRegions){
    for(const feature of features){
      const [west,south,east,north]=feature.bounds;
      if(lon<west||lon>east||lat<south||lat>north)continue;
      if(!pointInPolygon([lon,lat],{type:'MultiPolygon',coordinates:feature.polygons}))continue;
      const shore=feature.kind==='inland-dune'?undefined:shoreline(lat,lon,coastlines);
      if(feature.kind!=='inland-dune'&&!shore)continue;
      return {kind:feature.kind,name:feature.name??regionNames[region]+' · '+sandscapeLabels[feature.kind],
        region,mapUrl:'https://www.openstreetmap.org/'+feature.id,...(shore?{shore}:{})};
    }
  }
  return null;
}

export function mappedSandscapeForScene(lat:number,lon:number,habitat:string,search:string):MappedSandscape|null {
  const q=new URLSearchParams(search);
  if(habitat==='urban'||['referenceScene','geographicPilot','expansion','wave1','alpine','labCandidate'].some(key=>q.has(key)))return null;
  const water=q.get('waterfront');
  if(water&&water!=='original')return null;
  return lookupMappedSandscape(lat,lon);
}

type Plant = readonly [id:string,commonName:string,scientificName:string,growthForm:'grass'|'forb'|'shrub',habitat:string,source:string];
const cape='https://www.mass.gov/info-details/coastal-landscaping-in-massachusetts-plant-list';
const outerBanks='https://www.nps.gov/caha/learn/nature/plants.htm';
const pilat='https://www.latestedebuch.fr/dune-du-pilat/';
const shingle='https://design.brighton-hove.gov.uk/news/2023/spiders-sea-kale-how-black-rocks-vegetated-shingle-thriving-0';
const tybee='https://www.sas.usace.army.mil/Portals/61/TybeeDraftEAandFONSI_HIMSup31July2019.pdf#page=36';
const palettes:Record<Region,readonly Plant[]>={
  cod:[
    ['american-beachgrass','American beachgrass','Ammophila breviligulata','grass','Upper beach and exposed foredunes',cape],
    ['sea-rocket','American sea rocket','Cakile edentula','forb','Dry upper beach and wrack line',cape],
    ['beach-heather','Beach heather','Hudsonia tomentosa','shrub','Sheltered stable dune sand','https://www.nps.gov/caco/learn/nature/plants.htm'],
  ],
  hat:[
    ['sea-oats','Sea oats','Uniola paniculata','grass','Outer Banks foredunes and dry upper beach',outerBanks],
    ['bitter-panicgrass','Bitter panicgrass','Panicum amarum','grass','Dry dune faces and upper sandy shore',outerBanks],
  ],
  pilat:[
    ['marram','Marram grass','Ammophila arenaria','grass','Patches of active coastal sand',pilat],
    ['sand-couch','Sand couch','Elymus farctus','grass','Low pioneer dunes near the beach',pilat],
  ],
  brighton:[
    ['sea-kale','Sea kale','Crambe maritima','forb','Stable upper shingle at Black Rock',shingle],
    ['yellow-horned-poppy','Yellow horned poppy','Glaucium flavum','forb','Dry, stable shingle at Black Rock',shingle],
  ],
  oregon:[
    ['dunegrass','American dunegrass','Leymus mollis','grass','Pacific coastal foredunes and stabilizing margins','https://edit.sc.egov.usda.gov/catalogs/esd/004A/R004AB201OR'],
  ],
  georgia:[
    ['sea-oats','Sea oats','Uniola paniculata','grass','Dry upper beach and Tybee Island foredunes','https://coast.noaa.gov/states/stories/tybee-island.html'],
    ['railroad-vine','Railroad vine','Ipomoea pes-caprae','forb','Dry foredune toe and upper beach at Tybee Island',tybee],
  ],
  mesquite:[
    ['creosote','Creosote bush','Larrea tridentata','shrub','Low-elevation desert scrub at sheltered dune margins','https://www.usgs.gov/geology-and-ecology-of-national-parks/ecology-death-valley-national-park-0'],
  ],
};

export function sandscapePlants(site:MappedSandscape):RegionalPlant[] {
  return palettes[site.region]
    .filter(([id])=>id!=='beach-heather'||site.kind==='foredune')
    .filter(()=>site.region!=='brighton'||site.mapUrl.endsWith('/way/904680097'))
    .map(([id,commonName,scientificName,growthForm,habitat,source])=>({
      id,commonName,scientificName,growthForm,habitat,representation:growthForm==='grass'?'dune-grass':growthForm==='shrub'?'low-scrub':'coastal-forb',
      conditional:false,renderEligible:true,evidenceLevel:'regional_ecological_site',
      localOccurrenceVerified:false,taxonomyStatus:'Name reported by habitat source',sources:[source],
    }));
}

/** Search shortcuts lie inside the imported polygons, including narrow shore strips. */
export const mappedSandscapePlaces = [
  {name:'Cape Cod sandy beach',lat:42.026099,lon:-70.042817},
  {name:'Cape Cod foredunes',lat:42.027285,lon:-70.091282},
  {name:'Cape Hatteras beach',lat:35.232199,lon:-75.552742},
  {name:'Tybee Island beach',lat:32.002543,lon:-80.841598},
  {name:'Brighton shingle beach',lat:50.813181,lon:-.107963},
  {name:'Dune du Pilat',lat:44.588508,lon:-1.214199},
  {name:'Oregon Dunes',lat:43.906675,lon:-124.128146},
  {name:'Mesquite Flat Sand Dunes',lat:36.662831,lon:-117.111834},
];
