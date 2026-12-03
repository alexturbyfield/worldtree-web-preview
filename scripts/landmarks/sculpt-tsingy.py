"""Bake the Bemaraha limestone, in local scene units, from intersecting joint and erosion fields.

Run from the project root with numpy, scipy, VTK and Pillow. Pass a local copy of
Olivier Lejade's "Tsingy - 105.jpg" to rebuild the tiled surface-grain texture.
The landform is a photographic reconstruction, not a survey of a particular ravine.
"""
import argparse
import json
import struct
import subprocess
from pathlib import Path

import numpy as np
import vtk
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from vtk.util.numpy_support import numpy_to_vtk, vtk_to_numpy

ASSETS = Path('public/data/landmarks')
STEP = .34
X = np.arange(-84, 85, STEP, dtype='f')
Z = np.arange(-143, 38, STEP, dtype='f')
Y = np.arange(-14, 52, STEP, dtype='f')


def smooth(t):
    t = np.clip(t, 0, 1)
    return t*t*(3-2*t)


def joint_distance(q, spacing, seed):
    """Unequal joint spacing within a fracture family, measured in metres."""
    rng = np.random.default_rng(seed)
    lines = np.cumsum(rng.uniform(.60, 1.45, 500)*spacing)-spacing*200
    i = np.searchsorted(lines, q)
    return np.minimum(q-lines[i-1], lines[i]-q).astype('f')


def make_sculpt():
    x,z = np.meshgrid(X,Z)
    rng = np.random.default_rng(1947)
    def field(size):
        grid=rng.uniform(-1,1,(int(len(Z)/size)+5,int(len(X)/size)+5))
        j,i=np.indices(x.shape,dtype='f')/size+1
        return map_coordinates(grid,[j,i],order=3).astype('f')
    hills, blocks, rubble, chips = [field(s) for s in (78,29,7.3,2.6)]
    region = 30.8+4.3*hills+2.3*blocks+.021*(-z)+4.2*np.exp(-((x+9)/11)**2-((z+13)/16)**2)
    center = 3.9+3.8*np.sin(z*.062)+2.6*np.cos((z+22)*.115)
    width = 4.35+3.7*np.exp(-((z+22)/20)**2)+.83*blocks
    # A widening side cleft cuts the near left shoulder diagonally and rejoins
    # the main rift. Its end dies inside the bank, leaving an attached buttress.
    tributary = np.abs(x+.36*z+4.7+1.3*blocks)-1.75+np.maximum(0,-z-25)*.30
    # Cut asymmetrical bays into the banks, leaving a broad rock nose where
    # the front of the left bank turns back toward the crossing.
    center += 4.4*np.exp(-((z+13)/6.8)**2)-3.2*np.exp(-((z+3)/7)**2)
    # A broad shoulder on the inside bend gives the flutes a shared face.
    snout=4.8*np.exp(-((z+15)/8.7)**2)*smooth((center-x)/3)
    major = np.abs(x-center)-width+snout+np.maximum(0,-z-61)*.58
    shoulder = smooth((blocks+hills*.55+.74)/1.65)
    cross = joint_distance(x*.81+z*.58+1.05*blocks,14.1,288)
    longitudinal = joint_distance(x*.97-z*.24+1.24*hills+.53*blocks,8.2,37)
    # Discontinuous caprock and undercut bedding follow one gently dipping bed.
    bed = 26.5+.025*x-.028*z+.47*hills
    exposed = .50+.50*smooth((blocks+.30)*1.25)
    flutes=joint_distance(z+.30*x+.42*blocks+.20*rubble,1.85,706)
    small=joint_distance(z*.70-x*.68+.34*blocks+.12*rubble,.98,309)
    flutes=np.exp(-(flutes/.49)**2)
    small=np.exp(-(small/.27)**2)
    top=region+3.1+.74*rubble+.16*chips+.68*np.minimum(1.25,longitudinal)
    top-=(.51+1.43*shoulder)*flutes+(.40+.71*shoulder)*small
    top-=4.4*np.exp(-cross/2.3)+3.7*np.exp(-longitudinal/1.65)
    joint_distance_pre=joint_distance(z+.36*x+.54*blocks,5.8,912)
    density=np.empty((len(Y),len(Z),len(X)),dtype='f')
    # High-pass, photo-derived channels displace the actual face at two
    # scales. A little sideways drift lets neighbouring runnels coalesce.
    sample=np.asarray(Image.open(ASSETS/'tsingy-karst-grain.webp'),dtype='f')[:,:,2]/255-.5
    column=(z*.87+x*.27+1.45*blocks)*sample.shape[1]/11.
    for j,y in enumerate(Y):
        crest=smooth((y-region+11)/15)
        layer=exposed*(3.7*np.exp(-((y-bed)/1.27)**2)+.39*np.exp(-((y-bed+8.3)/.65)**2))
        # Runnels merge down the tilted wall. Their rounded shoulders, sharp
        # lips and interruptions at bedding planes are actual surface relief.
        fluteMask=.62+.23*np.sin(y*.13+blocks*1.7)+.13*np.sin(y*.36+rubble)
        g=flutes*fluteMask+.47*small
        rough=.19*np.sin(y*.69+5*rubble)+.16*chips
        scallop=1.85*np.exp(-(joint_distance_pre/1.15)**2)
        photoRelief=map_coordinates(sample,[np.broadcast_to((37-y)*sample.shape[0]/15.1,x.shape),
            column+9.2*np.sin(y*.13+blocks)],order=1,mode='wrap')
        belly=1.56*np.cos((y-bed)*.35+.6*blocks)*np.exp(-((y-bed)/9.7)**2)
        retreat=(1.67+1.2*shoulder)*g+scallop+.81*rubble+.64*blocks+rough+layer-belly+1.45*photoRelief
        ravine=major-retreat-.067*(y-15)-1.28*crest
        sideRift=tributary-.69*retreat+.041*(15-y)
        # Blind joints stop at different depths; the parent mass remains joined.
        jointA=np.maximum(cross-.48-.72*crest-.65*g-.61*layer+.37*belly-.62*photoRelief, (13+9*hills+4*blocks-y)*.42)
        jointB=np.maximum(longitudinal-.29-.61*crest-.54*g-.48*layer+.32*belly-.54*photoRelief,(22+7*blocks+3*hills-y)*.42)
        density[j]=np.maximum(np.minimum.reduce([top-y,ravine,sideRift,jointA,jointB]),-10+.95*blocks-y)
    return density


def anchors(density):
    top=Y[np.maximum(0,len(Y)-1-(density[::-1]>0).argmax(axis=0))]
    def height(x,z):
        return float(map_coordinates(top,[[(z-Z[0])/STEP],[(x-X[0])/STEP]],order=1)[0])
    z=-23.
    # Find outcrops on either side with a firm approach, at comparable heights.
    seats=[]
    for x in np.arange(-15,22,.25):
        h=height(x,z)
        if h>25 and min(height(x+dx,z+dz) for dx,dz in [(-.5,0),(.5,0),(0,-.5),(0,.5)])>h-.9:
            seats.append((float(x),h,z))
    left=max(p for p in seats if p[0]<2)
    right=min((p for p in seats if p[0]>10),key=lambda p:abs(p[1]-left[1])+.25*p[0])
    rng=np.random.default_rng(847); pockets=[]
    for _ in range(850):
        x,z=rng.uniform(-80,80),rng.uniform(-138,26)
        h=height(x,z)
        relief=max(height(x+dx,z+dz) for dx,dz in [(2,0),(-2,0),(0,2),(0,-2)])-h
        # Root plants in pockets where soil accumulates, with taller woodland
        # behind the rock field. Keep exposed ridges and bridge seats clear.
        back=z<-83 and h>20
        if (1.1<relief<8.5 and h>5 or back) and (abs(z+23)>3 or abs(x-5)>20):
            pockets.append([round(x,2),round(h-.20,2),round(z,2),round(float(rng.uniform(2.1,6.0) if back else rng.uniform(1.4,4.1)),2)])
    return dict(landing=[list(left),list(right)],pockets=pockets)


def export_glb(density):
    image=vtk.vtkImageData()
    image.SetDimensions(len(X),len(Z),len(Y));image.SetOrigin(float(X[0]),float(Z[0]),float(Y[0]));image.SetSpacing(STEP,STEP,STEP)
    image.GetPointData().SetScalars(numpy_to_vtk(density.ravel(),deep=False))
    surf=vtk.vtkFlyingEdges3D();surf.SetInputData(image);surf.SetValue(0,0);surf.ComputeNormalsOff()
    reduce=vtk.vtkQuadricDecimation();reduce.SetInputConnection(surf.GetOutputPort());reduce.SetTargetReduction(.85);reduce.Update()
    mesh=reduce.GetOutput()
    vertices=vtk_to_numpy(mesh.GetPoints().GetData())[:,[0,2,1]].copy().astype('<f4')
    # Slight bedding dip and varying rake to the solution flutes. Shear
    # upper and lower faces together so connected ledges stay continuous.
    x,y,z=vertices.T
    vertices[:,0]+=(y-30)*(.062+.040*np.sin(z*.091))
    vertices[:,2]+=(y-30)*(.074+.034*np.sin(x*.071))
    triangles=vtk_to_numpy(mesh.GetPolys().GetConnectivityArray()).reshape(-1,3).copy().astype('<u4')
    # Swapping VTK's second and third axes reverses winding.
    triangles=triangles[:,[0,2,1]].copy()
    binary=vertices.tobytes()+triangles.tobytes()
    views=[dict(buffer=0,byteOffset=0,byteLength=vertices.nbytes,target=34962),dict(buffer=0,byteOffset=vertices.nbytes,byteLength=triangles.nbytes,target=34963)]
    locations=anchors(density)
    for point in [*locations['landing'], *locations['pockets']]:
        x,y,z=point[:3]
        point[0]=float(x+(y-30)*(.062+.040*np.sin(z*.091)))
        point[2]=float(z+(y-30)*(.074+.034*np.sin(x*.071)))
    document=dict(asset=dict(version='2.0',generator='Wildloom Bemaraha limestone sculpt'),scene=0,scenes=[dict(nodes=[0],extras=locations)],nodes=[dict(mesh=0)],meshes=[dict(primitives=[dict(attributes=dict(POSITION=0),indices=1)])],buffers=[dict(byteLength=len(binary))],bufferViews=views,accessors=[dict(bufferView=0,componentType=5126,count=len(vertices),type='VEC3',min=vertices.min(axis=0).tolist(),max=vertices.max(axis=0).tolist()),dict(bufferView=1,componentType=5125,count=triangles.size,type='SCALAR')])
    header=json.dumps(document,separators=(',',':')).encode()
    header+=b' '*(-len(header)%4)
    out=struct.pack('<4sII',b'glTF',2,28+len(header)+len(binary))+struct.pack('<I4s',len(header),b'JSON')+header+struct.pack('<I4s',len(binary),b'BIN\0')+binary
    encoded=ASSETS/'tsingy-limestone.glb'
    staged=encoded.with_suffix('.partial.glb')
    staged.write_bytes(out)
    subprocess.run(['node','scripts/landmarks/pack-tsingy.mjs',str(staged)],check=True)
    staged.replace(encoded)


def grain(photo):
    img=Image.open(photo).convert('L')
    # Crop exposed fluted limestone below the central ledge; remove broad
    # illumination and separate the scale of pitting from the channel relief.
    w,h=img.size
    crop=img.crop((int(.275*w),int(.404*h),int(.39*w),int(.65*h))).resize((256,352),Image.Resampling.LANCZOS)
    a=np.asarray(crop,dtype='f')
    fine=a-gaussian_filter(a,3.2); broad=gaussian_filter(a,2.8)-gaussian_filter(a,17)
    def channel(v):return np.uint8(np.clip(128+v*(40/max(1,v.std())),0,255))
    value=channel(fine*.68+broad*.48).astype('f')/255
    value=np.concatenate([value,value[:,::-1]],axis=1)
    value=np.concatenate([value,value[::-1]],axis=0)
    # Signed, mip-filterable surface slopes avoid quad-sized screen-space
    # derivative artifacts at grazing angles.
    dy,dx=np.gradient(gaussian_filter(value,1.2))
    tile=np.uint8(255*np.stack([np.clip(.5+2.45*dx,0,1),np.clip(.5+2.45*dy,0,1),value],axis=-1))
    Image.fromarray(tile).save(ASSETS/'tsingy-karst-grain.webp',quality=94)


def runnel_map():
    """Periodic solution channels, in metres of wall relief. Drainage paths
    braid and converge within each catchment; mineral beds interrupt their lips."""
    n=768
    v,u=np.mgrid[0:1:complex(n+1),0:1:complex(n+1)][:,:-1,:-1]
    rng=np.random.default_rng(2814)
    relief=np.zeros_like(u);deposit=np.zeros_like(u)
    for _ in range(14):
        origin=rng.uniform()
        phase=rng.uniform(-np.pi,np.pi,4)
        trunk=origin+.019*np.sin(2*np.pi*v+phase[0])+.008*np.sin(4*np.pi*v+phase[1])
        widths=rng.uniform(.006,.015)
        for j in range(rng.integers(2,5)):
            catchment=.5+.5*np.sin(2*np.pi*v+phase[2]+.27*j)
            path=trunk+(j-1.3)*(.002+.016*catchment)+.0025*np.sin(6*np.pi*v+phase[3]+j)
            dist=(u-path+.5)%1-.5
            width=widths*(.76+.38*catchment)
            t=dist/width
            channel=np.exp(-t*t)
            lip=np.exp(-((abs(t)-1.45)/.59)**2)
            depth=(.05+.11*catchment)/(1+.32*j)
            relief+=depth*(.30*lip-channel)
            deposit+=channel*(.34+.36*catchment)
    parting=np.sin(2*np.pi*(2*v+.034*np.sin(2*np.pi*u)))+.3*np.sin(2*np.pi*(u+v))
    relief-=.036*np.exp(-(parting/.068)**2)*(.5+.5*np.cos(2*np.pi*u))
    dy,dx=np.gradient(relief)
    dx=np.clip(dx*n/6.4,-1.9,1.9);dy=np.clip(dy*n/10.,-1.9,1.9)
    occlusion=np.clip(1-.25*deposit+.44*relief,.26,1.)
    tile=np.uint8(np.stack([.5+dx/4,.5+dy/4,occlusion],axis=-1)*255)
    Image.fromarray(tile).save(ASSETS/'tsingy-solution-channels.webp',quality=95)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--photo',type=Path);args=parser.parse_args()
    runnel_map()
    if args.photo:grain(args.photo)
    export_glb(make_sculpt())
