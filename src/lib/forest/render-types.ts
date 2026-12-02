export interface RenderStats {heading?:number;mountains?:import('./mountain-view').MountainReport;calls:number;triangles:number;quality:string;lod:string;frames:number;camera:string;buildMs?:number;renderCpuMs?:number;geometries?:number;textureCount?:number;foliageCards?:number;foliageMasses?:number;atlasSize?:string;wind?:boolean}
export interface CameraView {position:[number,number,number];target:[number,number,number]}
export interface BenchmarkResult {durationMs:number;frames:number;fps:number;medianFrameMs:number;p95FrameMs:number;meanRenderCpuMs:number;calls:number;triangles:number;quality:string;renderer:string;viewport:string;pixelRatio:number;method:string;foliageCards?:number;foliageMasses?:number}
export interface AtelierSpecimen {
  dimensions:{height:number;crownWidth:number;crownDepth:number};
  foliageFocus:[number,number,number];
  mount:(scene:import('three').Scene,onError:(message:string)=>void)=>()=>void;
}
export interface RenderOptions {specimen?:AtelierSpecimen;lab?:boolean;debug?:'none'|'wireframe'|'skeleton'|'cards';onReferenceViewChange?:(matches:boolean)=>void}
