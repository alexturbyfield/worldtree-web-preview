"""Unwrap the visible Jomon Sugi bole from Yosemite's CC BY-SA photograph."""
import argparse
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates

# Photo rows and inner wood margins, avoiding foliage and sky between forks.
SECTIONS = [(0,286,357),(30,278,357),(61,267,356),(96,250,356),
            (134,239,364),(162,225,367),(198,217,365),(223,208,367),
            (242,204,365),(266,195,351),(292,188,345),(320,183,346),
            (350,177,342),(375,170,340),(394,164,342),(405,190,326)]

def bake(source,output):
    rgb=np.asarray(Image.open(source).convert('RGB').resize((640,480)),dtype=float)/255
    row,left,right=np.array(SECTIONS).T
    y=np.linspace(0,405,768)[:,None]
    # The front half follows the source; the unseen half returns around the
    # bole using the same mineral-grey fibers. Both meridians meet continuously.
    theta=(np.arange(1024)+.5)*2*np.pi/1024-np.pi
    u=.5+.5*(.72*np.arcsin(np.sin(theta))/(np.pi/2)+.28*np.sin(theta))
    xx=np.interp(y,row,left)+(np.interp(y,row,right)-np.interp(y,row,left))*u
    coords=np.broadcast_arrays(y,xx)
    color=np.stack([map_coordinates(rgb[:,:,i],coords,order=1) for i in range(3)],axis=-1)
    # Keep a finite texel scale around the sides and below the photographed
    # root flare. Crossfade to real, repeating fibers on those unseen surfaces.
    yy,xx=np.indices(color.shape[:2])
    def folded(v,size):
        return size-1-np.abs(np.mod(v,2*(size-1))-(size-1))
    bark=rgb[276+folded(yy//2,81),206+folded(xx//2+(5*np.sin(yy*.018)).astype(int),77)]
    sides=np.clip((np.abs(theta)-1.04)/.42,0,1)[None,:]
    edge=np.maximum(sides,np.clip((y-379)/25,0,1))
    color=color*(1-edge[:,:,None])+bark*edge[:,:,None]
    luma=color @ [.22,.62,.16]
    light=gaussian_filter(luma,(41,56),mode=('nearest','wrap'))
    # Remove broad photographic illumination while retaining the burl grain.
    color*=((.53/(.17+.69*light))**.71)[:,:,None]
    output.mkdir(exist_ok=True,parents=True)
    Image.fromarray(np.uint8(np.clip(color,0,1)*255)).save(output/'yakushima-cedar.webp',quality=94,method=6)
    # Separate fine fissures and wider ridges, for relief under moving light.
    ridges=luma-gaussian_filter(luma,(13,9),mode=('nearest','wrap'))
    relief=.50+1.2*ridges+.34*(luma-light)
    Image.fromarray(np.uint8(np.clip(relief,0,1)*255)).save(output/'yakushima-bark-height.webp',quality=94,method=6)

def tile(source, box, width, size, output):
    source=Image.open(source).convert('RGB')
    ratio=source.width/width
    patch=source.crop(tuple(round(v*ratio) for v in box)).resize(size, Image.Resampling.LANCZOS)
    rgb=np.asarray(patch,dtype=float)/255
    for axis in (0,1):
        t=np.arange(rgb.shape[axis])/rgb.shape[axis]
        w=np.clip((np.abs(t-.5)-.26)/.19,0,1)
        w=(w*w*(3-2*w)).reshape((-1,1,1) if axis==0 else (1,-1,1))
        rgb=rgb*(1-w)+np.roll(rgb,rgb.shape[axis]//2,axis)*w
    Image.fromarray(np.uint8(np.clip(rgb,0,1)*255)).save(output,quality=94,method=6)


def leaf_spray(output):
    # An evergreen shoot carries small glossy, entire leaves in alternate ranks.
    # Use a cutout only for the individual boughs; forest depth is real geometry.
    r=random.Random(818)
    tile=Image.new('RGBA',(512,512))
    draw=ImageDraw.Draw(tile)
    def twig(x,y,angle,length,count,spread):
        dx,dy=math.cos(angle),math.sin(angle)
        def stem(t):
            return (x+length*dx*t-dy*length*t*t*.17,y+length*dy*t+dx*length*t*t*.17)
        draw.line([stem(i/8) for i in range(9)],fill=(135,129,99,255),width=max(1,round(length/95)))
        for i in range(count):
            t=.10+.84*(i+r.random()*.3)/count
            x0,y0=stem(t);side=1 if i%2 else -1
            a=angle+side*r.uniform(.60,1.16)
            lx,ly=math.cos(a),math.sin(a)
            size=r.uniform(.65,1.03)*spread*(1-.27*t)
            width=size*r.uniform(.14,.22);mid=(x0+lx*size*.50,y0+ly*size*.50)
            end=(x0+lx*size,y0+ly*size+size*.12)
            c=r.uniform(.71,1.0)
            def rgb(f):return (int(226*c*f),int(238*c*f),int(206*c*f),255)
            draw.polygon([(x0,y0),(mid[0]-ly*width,mid[1]+lx*width),end,mid],fill=rgb(.93))
            draw.polygon([(x0,y0),mid,end,(mid[0]+ly*width,mid[1]-lx*width)],fill=rgb(1))
    for i in range(8):
        t=.05+i*.105;side=1 if i%2 else -1
        twig(50+t*373,259+18*math.sin(t*3),side*r.uniform(.48,1.07),
             (1-t*.42)*r.uniform(115,180),r.randint(10,15),r.uniform(23,35))
    twig(44,250,.015,408,20,30)
    tile.save(output,lossless=True,method=6)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('source',type=Path)
    p.add_argument('ground',type=Path)
    p.add_argument('--output',type=Path,default=Path('public/data/landmarks'))
    args=p.parse_args();bake(args.source,args.output)
    tile(args.source,(202,279,278,351),640,(192,192),args.output/'yakushima-fibers.webp')
    tile(args.ground,(120,357,207,477),720,(448,512),args.output/'yakushima-duff.webp')
    leaf_spray(args.output/'yakushima-spray.webp')
