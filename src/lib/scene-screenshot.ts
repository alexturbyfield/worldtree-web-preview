import {Vector2, type WebGLRenderer} from 'three';

export function captureScene(renderer:WebGLRenderer, render:()=>void):Promise<Blob>{
  const {domElement:canvas}=renderer;
  const gl=renderer.getContext();
  if(!canvas.width||!canvas.height||gl.isContextLost()) throw new Error('Scene is unavailable');

  const size=renderer.getSize(new Vector2());
  const pixelRatio=renderer.getPixelRatio();
  const viewport=gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
  const maxSize=Math.min(3840,renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  const scale=Math.min(maxSize/Math.max(size.x,size.y),viewport[0]/size.x,viewport[1]/size.y);
  const width=Math.max(1,Math.round(size.x*scale));
  const height=Math.max(1,Math.round(size.y*scale));

  try {
    renderer.setDrawingBufferSize(width,height,1);
    if(gl.drawingBufferWidth!==width||gl.drawingBufferHeight!==height) throw new Error('Screenshot resolution unavailable');
    render();
    if(gl.isContextLost()) throw new Error('Scene is unavailable');
    // toBlob snapshots the frame before the drawing buffer is restored.
    return new Promise((resolve,reject)=>{
      canvas.toBlob(blob=>blob ? resolve(blob) : reject(new Error('PNG encoding failed')),'image/png');
    });
  } finally {
    renderer.setDrawingBufferSize(size.x,size.y,pixelRatio);
  }
}
