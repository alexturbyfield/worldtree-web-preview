"""Build a rock-only material atlas from Indies1's CC BY 4.0 Paine reference.

Usage: python scripts/landmarks/import-paine-stone.py path/to/reference.jpg
Channels describe tonal relief, warm granite exposure and snow. The polygon
excludes sky and steppe. Edge dilation permits filtered sampling at the crest.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter

# Photo coordinates in the 760 x 505 study. Trace the rock side of the edge.
crest = [
    (0,223),(40,202),(75,193),(104,176),(122,167),(125,141),(137,135),
    (140,125),(151,121),(161,117),(178,121),(186,127),(195,121),
    (208,115),(218,108),(226,104),(231,94),(239,101),(244,126),
    (248,135),(254,145),(258,153),(259,165),(265,178),(270,169),
    (276,147),(283,143),(293,134),(300,129),(310,125),(317,135),
    (323,145),(333,150),(342,158),(357,166),(370,161),(385,155),
    (400,163),(407,160),(423,166),(439,160),(455,166),(467,162),
    (482,170),(497,175),(515,178),(536,187),(548,195),(562,203),(578,217)
]
foot = [(578,215),(556,215),(515,216),(480,218),(448,230),(420,237),
        (390,242),(362,252),(329,260),(293,270),(265,278),(242,277),
        (209,271),(179,263),(146,255),(110,249),(77,247),(45,245),(0,249)]
scale = 3
box = (0, 85, 580, 284)

def build(source):
    photo = Image.open(source).convert('RGB').resize((760*scale,505*scale), Image.Resampling.LANCZOS)
    photo = photo.crop(tuple(v*scale for v in box))
    mask = Image.new('1',photo.size)
    ImageDraw.Draw(mask).polygon([(x*scale,(y-box[1])*scale) for x,y in [(x,y+2) for x,y in crest]+foot],fill=1)
    valid = np.asarray(mask).astype(bool)
    rgb = np.asarray(photo,dtype=float)/255
    nearest = distance_transform_edt(~valid,return_distances=False,return_indices=True)
    red,green,blue = rgb[tuple(nearest)].transpose(2,0,1)
    luminance = .25*red+.56*green+.19*blue
    # Separate the etched joints from the broad diffuse falloff on each face.
    average = gaussian_filter(luminance,9*scale)
    tone = .08+.68*luminance+.65*(luminance-average)
    warmth = np.clip(.38+(red-blue)*2.8,0,1)
    snow = np.clip((luminance-.55)*3.4,0,1)*np.clip(.86+(blue-red)*4,0,1)
    # Confidence falls to zero in the unseen bedrock behind the grass line.
    x = np.arange(photo.width)/scale
    bottom = np.interp(x,*zip(*reversed(foot)))
    confidence = np.clip((bottom[None,:]-(np.arange(photo.height)[:,None]/scale+box[1])+3)/8,0,1)
    channels = np.stack([tone,warmth,snow,confidence],axis=-1)
    # Stretch only the concealed lower rock to the local foothill elevation.
    # Keep the crest fixed in every column, including the lower side shoulders.
    hinge = np.maximum(166, np.interp(x,*zip(*crest))+4)
    v = np.arange(270*scale)[:,None]/scale + box[1]
    source_y = (v - np.maximum(0,v-hinge)*(.52/1.52) - box[1])*scale
    row = np.clip(source_y,0,channels.shape[0]-1)
    lo = row.astype(int)
    frac = (row-lo)[...,None]
    column = np.arange(photo.width)
    pixels = channels[lo,column]*(1-frac)+channels[np.minimum(lo+1,channels.shape[0]-1),column]*frac
    return Image.fromarray(np.uint8(np.clip(pixels,0,1)*255))

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('--output',default='public/data/landmarks/paine-stone.png')
    options = parser.parse_args()
    build(options.source).save(options.output,optimize=True)
