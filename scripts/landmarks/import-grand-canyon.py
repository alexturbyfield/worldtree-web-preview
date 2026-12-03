"""Bake Mather Point's adaptive elevation mesh and registered surface maps.
Pass a source cache containing USGS n37w112.tif, n37w113.tif and the 2019
B19 1m lidar tiles x39y400 and x40y400. See public/data/landmarks/SOURCES.txt.
Requires GDAL, Pillow, NumPy, SciPy and the project's meshoptimizer package.
"""
import json
import os
import struct
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

cache=Path(sys.argv[1])
assets=Path('public/data/landmarks')
east,north=400204.527,3991345.168
bounds=(-20000,-32000,22000,4000)  # local east/south in metres
def warp(name,files,box,step):
    path=cache/(name+'.tif')
    if not path.exists():
        x,z,r,b=box
        ext=[east+x-step/2,north-b-step/2,east+r+step/2,north-z+step/2]
        subprocess.run(['gdalwarp','-q','-overwrite','-t_srs','EPSG:32612','-te',*map(str,ext),'-tr',str(step),str(step),'-r','bilinear','-co','TILED=YES',*map(str,files),path],check=True,env={**os.environ,'GDAL_DISABLE_READDIR_ON_OPEN':'EMPTY_DIR'})
    return path

regional=[cache/'n37w113.tif',cache/'n37w112.tif']
lidar=sorted(cache.glob('USGS_1M_*_AZ_GrandCanyonNP_2019_B19.tif'))
assert len(lidar)==2
near=(-550,-2250,950,450)
def heights(name,files,box,step):
    # GDAL's floating-point geotiff is single-band.
    return np.asarray(Image.open(warp(name,files,box,step)),dtype='f')
outer_bounds=(-52000,-52000,35000,4400)
outer=heights('outer',regional,outer_bounds,60)
wide=heights('regional',regional,bounds,10)
local=heights('local',regional+lidar,near,1)
def sample(x,z):
    def at(a,b,s):return map_coordinates(a,[(z-b[1])/s,(x-b[0])/s],order=1,mode='nearest')
    interior=np.clip(np.minimum.reduce([x-bounds[0],bounds[2]-x,z-bounds[1],bounds[3]-z])/90,0,1)
    h=interior*at(wide,bounds,10)+(1-interior)*at(outer,outer_bounds,60)
    blend=np.clip(np.minimum.reduce([x-near[0],near[2]-x,z-near[1],near[3]-z])/26,0,1)
    return h*(1-blend)+at(local,near,1)*blend

# The same surface spans the handrail-distance cliff and the far rim.
def axis(lo,hi):
    a=np.unique(np.concatenate([np.arange(lo,hi,150),np.arange(max(lo,-32000),min(hi,22000),65),np.arange(max(lo,-4900),min(hi,4900),20),
        np.arange(-850,851,5),np.arange(-160,161,1),[lo,hi]]))
    return a[(a>=lo)&(a<=hi)]
x,z=np.meshgrid(axis(outer_bounds[0],outer_bounds[2]),axis(outer_bounds[1],outer_bounds[3]))
h=sample(x,z)
assert h.min()>500 and h.max()<3200
p=np.stack([x/10,(h-1000)/10,z/10],axis=-1).astype('<f4').reshape(-1,3)
# Exposed Kaibab beds project from steep lidar faces. Sub-metre weathering
# is an interpretation; taper it away on the walking surface and far terrain.
gz,gx=np.gradient(h,z[:,0],x[0,:])
slope=np.hypot(gx,gz)
nearby=np.clip(1-np.hypot(x,z)/520,0,1)
# Intersect tilted near-horizontal partings with irregular vertical cracks.
# Kaibab joint spacing and undercuts below lidar resolution are inferred.
strike=x*.66+z*.75
cross=x*.91-z*.42
geolayer=h*.47+.16*np.sin(strike*.17)+.08*np.sin(cross*.31)
seam=np.abs(np.sin(geolayer)+.34*np.sin(geolayer*2.77+.18*np.sin(strike*.22)))
split=np.abs(np.sin(strike*.46+.54*np.sin(cross*.28)+h*.026))
ledge=(.32*np.sin(geolayer)-1.08*np.exp(-(seam/.14)**2)-.63*np.exp(-(split/.15)**2)
       +.17*np.sin(cross*1.7+np.sin(h*.62)))*nearby*np.clip((slope-.37)/1.25,0,1)
p[:,0]-=(ledge*gx/np.maximum(.01,slope)/10).ravel()
p[:,2]-=(ledge*gz/np.maximum(.01,slope)/10).ravel()

# Register rooted woodland pockets to the sampled local ground.
rng=np.random.default_rng(733)
tx,tz=rng.uniform(-280,240,3900),rng.uniform(-215,175,3900)
ty=sample(tx,tz)
incline=np.hypot(sample(tx+1,tz)-ty,sample(tx,tz+1)-ty)
patch=(np.sin(tx*.045+tz*.028)+np.cos(tz*.071-tx*.015))*.5
keep=(ty>2085)&(incline<.71)&(np.hypot(tx+5,tz)>8)&(rng.random(tx.size)<(.13+.50*np.maximum(0,patch)))
# Root dry woodland on lidar benches at the ends of the photographed outcrop.
for ex,ez in [[-67.3, -51.7], [-67.6, -56.8], [-71.5, -64.2], [-67.1, -66.4], [-11.9, -6.7], [-44.0, -37.2], [-50.5, -37.0], [-33.6, -59.8], [-59.9, -115.2], [-62.0, -100.0]]:
    tx=np.append(tx,ex);tz=np.append(tz,ez);ty=np.append(ty,sample(np.array([ex]),np.array([ez]))[0]);keep=np.append(keep,True)
locations=np.stack([tx[keep],ty[keep]-1000,tz[keep]],axis=1)/10
ids=np.arange(h.size,dtype='<u4').reshape(h.shape);a,b,c,d=ids[:-1,:-1],ids[:-1,1:],ids[1:,:-1],ids[1:,1:]
tri=np.stack([a,c,b,b,c,d],axis=-1).ravel()
raw=p.tobytes()+tri.tobytes()
doc=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[0],extras=dict(woodland=locations.round(3).tolist()))],nodes=[dict(mesh=0)],meshes=[dict(primitives=[dict(attributes=dict(POSITION=0),indices=1)])],buffers=[dict(byteLength=len(raw))],bufferViews=[dict(buffer=0,byteLength=p.nbytes,target=34962),dict(buffer=0,byteOffset=p.nbytes,byteLength=tri.nbytes,target=34963)],accessors=[dict(bufferView=0,componentType=5126,count=len(p),type='VEC3',min=p.min(axis=0).tolist(),max=p.max(axis=0).tolist()),dict(bufferView=1,componentType=5125,count=tri.size,type='SCALAR')])
j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
f=cache/'canyon.glb'
f.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(j)+len(raw))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(raw),b'BIN\0')+raw)
subprocess.run(['node','scripts/landmarks/pack-tsingy.mjs',str(f),'--survey'],check=True)
(assets/'grand-canyon.glb').write_bytes(f.read_bytes())
def normalmap(a,step,path):
    dz,dx=np.gradient(a,step);m=np.sqrt(1+dx*dx+dz*dz)
    # Average the enclosing terrain angles in eight directions. Crevices and
    # enclosed side canyons receive less skylight under every lighting preset.
    opening=np.zeros_like(a)
    for azimuth in np.arange(8)*np.pi/4:
        skyline=np.zeros_like(a)
        for distance in [2,6,17,45,105]:
            shifted=np.roll(a,(-round(distance*np.sin(azimuth)),-round(distance*np.cos(azimuth))),axis=(0,1))
            skyline=np.maximum(skyline,(shifted-a)/(distance*step))
        opening+=1/np.sqrt(1+skyline**2)/8
    Image.fromarray(np.uint8(np.clip(np.stack([.5-.5*dx/m,.5-.5*dz/m,np.clip((opening-.38)/.62,0,1)],axis=-1),0,1)*255)).save(assets/path,quality=95,method=6)
normalmap(wide[::2,::2],20,'grand-canyon-faces.webp')
normalmap(local,1,'grand-canyon-rim.webp')
print('camera ground',sample(np.array([0.]),np.array([0.])),flush=True)
tiles=['N36W113','N36W112']
urls=['/vsicurl/https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/N36/ESA_WorldCover_10m_2021_v200_'+t+'_S2RGBNIR.tif' for t in tiles]
path=warp('reflectance',urls,bounds,20)
out=cache/'bands.raw'
subprocess.run(['gdal_translate','-q','-of','ENVI','-co','INTERLEAVE=BSQ','-ot','Float32','-b','1','-b','2','-b','3',path,out],check=True)
rgb=np.fromfile(out,'<f4').reshape(3,1801,2101).transpose(1,2,0)
Image.fromarray(np.uint8(np.clip(rgb/3400,.01,1)**.56*255)).save(assets/'grand-canyon-color.webp',quality=93)

# Isolate rock from the CC0 hero photo. No landscape photograph is shown in the scene.
photo=Image.open(cache/'photo8.jpg').convert('L')
w,h=photo.size
a=np.asarray(photo.crop((int(w*.025),int(h*.475),int(w*.25),int(h*.66))).resize((512,288)),dtype='f')
# Keep bed breaks at the metre scale plus pitting. Suppress broad photographic
# light so the surface responds to the interactive sun and other cameras.
relief=.67*(gaussian_filter(a,1.5)-gaussian_filter(a,26))+.67*(a-gaussian_filter(a,3))
v=np.clip(.52+relief/(max(1,relief.std())*4.2),0,1)
v=np.block([[v,v[:,::-1]],[v[::-1,:],v[::-1,::-1]]])
dy,dx=np.gradient(gaussian_filter(v,1.25))
Image.fromarray(np.uint8(np.stack([np.clip(.5+dx*2.7,0,1),np.clip(.5+dy*3.2,0,1),v],axis=-1)*255)).save(assets/'grand-canyon-grain.webp',quality=96)

# Redwall exposure: isolate the interior of a cliff, remove the large-scale
# photographic light, and tile its fluting at outcrop scale on steep faces.
photo=Image.open(cache/'photo15.jpg').convert('L')
w,h=photo.size
a=np.asarray(photo.crop((int(w*.025),int(h*.51),int(w*.32),int(h*.70))).resize((512,224)),dtype='f')
relief=a-gaussian_filter(a,42)
v=np.clip(.5+relief/(3.8*max(1,relief.std())),0,1)
v=np.block([[v,v[:,::-1]],[v[::-1,:],v[::-1,::-1]]])
dy,dx=np.gradient(gaussian_filter(v,1.4))
Image.fromarray(np.uint8(np.stack([np.clip(.5+3.2*dx,0,1),np.clip(.5+3.2*dy,0,1),v],axis=-1)*255)).save(assets/'grand-canyon-beds.webp',quality=96)


# Local horizon angle towards morning light, independent of the rock color.
# Store signed curvature separately to recover narrow gullies on distant faces.
a=wide[::2,::2]
angle=np.zeros_like(a)
for dist in [1,2,3,5,8,13,21,34,55,89,144,233,377]:
    z_off,x_off=-round(dist*.45),-round(dist*.893)
    upstream=np.roll(a,(z_off,x_off),axis=(0,1))
    angle=np.maximum(angle,(upstream-a)/(dist*20))
curvature=np.tanh((a-gaussian_filter(a,3))/9)
larger=np.tanh((a-gaussian_filter(a,10))/29)
data=np.stack([np.clip(angle/1.55,0,1),.5+.5*curvature,.5+.5*larger],axis=-1)
Image.fromarray(np.uint8(data*255)).save(assets/'grand-canyon-horizon.webp',quality=96,method=6)
