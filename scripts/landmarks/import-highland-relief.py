"""Build registered terrain, land cover and painterly material maps for three landmarks.
Run from the repository root with GDAL, Pillow, SciPy and NumPy installed.
Pass a cache directory and a directory containing the three licensed hero photographs,
named roraima.jpg, chocolate.jpg and landmannalaugar.jpg.
"""
import argparse
import gzip
import math
import os
import shutil
import subprocess
from urllib.request import urlopen
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_closing, binary_fill_holes, distance_transform_edt, gaussian_filter, label

WORLD = "https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/"
SPECTRAL = "https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/"
ARCTIC = "https://pgc-opendata-dems.s3.us-west-2.amazonaws.com/arcticdem/mosaics/v4.1/10m/15_53/15_53_10m_v4.1_dem.tif"
S2 = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/"
SITES = {
    "chocolate": (9.815,124.150,6400,"N09E123",(.705,.564,.785,.669)),
    "roraima": (5.179,-60.755,14400,"N03W063",(.485,.255,.553,.560)),
    "landmannalaugar": (63.977,-19.086,7200,"N63W021",(.403,.658,.513,.814))
}


def warp(sources, dest, centre, half, size, resampling):
    if dest.exists():
        return
    lat,lon = centre
    extent = half*(1+1/(size-1))
    dx,dy = extent/(111320*math.cos(math.radians(lat))),extent/111130
    env = dict(os.environ, GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY="2")
    pending=dest.with_suffix(".partial.tif")
    subprocess.run(["gdalwarp","-overwrite","-q","-t_srs","EPSG:4326","-te",*map(str,[lon-dx,lat-dy,lon+dx,lat+dy]),
                    "-ts",str(size),str(size),"-r",resampling,*sources,pending],check=True,env=env)
    pending.replace(dest)


def read_rgb(path):
    # GDAL reads the 16-bit four-band annual reflectance composites without a display profile.
    out=path.with_suffix(".raw")
    subprocess.run(["gdal_translate","-q","-of","ENVI","-co","INTERLEAVE=BSQ","-ot","Float32","-b","1","-b","2","-b","3",path,out],check=True)
    return np.fromfile(out,dtype="<f4").reshape(3,1201,1201).transpose(1,2,0)


def roraima_rim(height, reflectance):
    # Some Skadi cells on the summit are hundreds of metres below adjacent valid
    # returns. Restrict correction to the connected summit visible in Sentinel-2.
    outline=[(169,264),(185,258),(205,257),(224,265),(248,261),(262,252),
             (259,220),(264,181),(274,157),(287,127),(295,112),(305,125),
             (313,144),(315,161),(326,177),(324,198),(313,216),(310,249),
             (300,273),(282,297),(278,320),(262,343),(252,351),(242,343),
             (236,325),(222,315),(214,310),(202,300),(187,289),(175,281)]
    size=height.shape[0]
    roi=Image.new("1",(size,size));ImageDraw.Draw(roi).polygon([(x*(size-1)/520,y*(size-1)/520) for x,y in outline],fill=1)
    rough=np.asarray(roi)
    bands=np.asarray(Image.fromarray(np.uint8(np.clip(reflectance/18,0,255))).resize((size,size)),dtype=np.float32)
    bare=bands[:,:,0]>bands[:,:,1]+.4
    mask=(distance_transform_edt(rough)>8) | (bare & (distance_transform_edt(~rough)<10))
    components,_=label(binary_closing(mask,iterations=2))
    summit=binary_fill_holes(components==components[int(size*.57),int(size*.47)])
    observed=summit & (height>2500)
    nearest=distance_transform_edt(~observed,return_distances=False,return_indices=True)
    cap=gaussian_filter(height[tuple(nearest)],5.5)
    # Preserve measured high points and the summit's short-wavelength irregularity.
    cap=np.maximum(height,cap+.48*(height-gaussian_filter(height,3)))
    edge=distance_transform_edt(summit)-distance_transform_edt(~summit)
    weight=np.clip((edge+2.3)/4,0,1)
    return height+(cap-height)*weight*weight*(3-2*weight)


def prepare(site, cache, photos, assets):
    lat,lon,half,cover,crop = SITES[site]
    prefix=cache/site
    height=prefix.with_name(site+"-height.tif")
    color=prefix.with_name(site+"-color.tif")
    mask=prefix.with_name(site+"-cover.tif")
    if site=="roraima":
        tile=cache/"N05W061.hgt"
        if not height.exists() and not tile.exists():
            url="https://s3.amazonaws.com/elevation-tiles-prod/skadi/N05/N05W061.hgt.gz"
            pending=tile.with_suffix(".partial")
            with urlopen(url,timeout=90) as response, gzip.GzipFile(fileobj=response) as archive, pending.open("wb") as out:
                shutil.copyfileobj(archive,out)
            pending.replace(tile)
        src=[str(tile)]
    elif site=="landmannalaugar":
        src=["/vsicurl/"+ARCTIC]
    else:
        tile="Copernicus_DSM_COG_10_N09_00_E124_00_DEM"
        src=[f"/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/{tile}/{tile}.tif"]
    warp(src,height,(lat,lon),half,1025,"bilinear" if site=="landmannalaugar" else "cubicspline")
    warp(["/vsicurl/"+WORLD+f"ESA_WorldCover_10m_2021_v200_{cover}_Map.tif"],mask,(lat,lon),half,1201,"near")
    if site=="landmannalaugar":
        colors=[S2+"27/W/WM/2025/8/S2A_27WWM_20250820_0_L2A/TCI.tif",S2+"27/V/WL/2023/7/S2B_27VWL_20230718_0_L2A/TCI.tif"]
    else:
        key="N05W061" if site=="roraima" else "N09E124"
        colors=[SPECTRAL+f"{key[:3]}/ESA_WorldCover_10m_2021_v200_{key}_S2RGBNIR.tif"]
    warp(["/vsicurl/"+s for s in colors],color,(lat,lon),half,1201,"bilinear")
    h=np.asarray(Image.open(height),dtype=np.float32)
    if not np.all(np.isfinite(h)) or h.min()<0:
        raise ValueError(f"Incomplete elevation coverage for {site}")
    rgb=read_rgb(color)
    if site=="roraima":h=roraima_rim(h,rgb)
    encoded=np.rint(h*10).astype(np.uint16)
    cover=np.asarray(Image.open(mask).resize((1025,1025),Image.Resampling.NEAREST))
    Image.fromarray(np.uint8(np.stack([encoded>>8,encoded&255,cover],axis=2))).save(assets/(site+"-survey.png"),optimize=True)
    if site=="landmannalaugar":
        # Keep the observed lava, rhyolite and summer snow boundaries. Compress illumination
        # in the satellite mosaic so local terrain lighting can describe the ridges.
        rgb=np.clip(rgb/255,.018,1)
        lum=np.mean(rgb,axis=2,keepdims=True)
        rgb=np.clip((rgb/(lum+.001))**1.40 * (.15+lum**.85*.80),0,1)
    else:
        rgb=np.clip(rgb/2800,.015,1)**.57
    Image.fromarray(np.uint8(rgb*255)).save(assets/(site+"-pigment.webp"),quality=90)
    source=Image.open(photos/(site+".jpg")).convert("L")
    box=tuple(round(q*(source.width if i%2==0 else source.height)) for i,q in enumerate(crop))
    tile=np.asarray(source.crop(box).resize((256,256),Image.Resampling.LANCZOS),dtype=np.float32)
    grain=tile-gaussian_filter(tile,13)
    grain=np.uint8(np.clip(128+grain*36/max(grain.std(),1),0,255))
    # Mirror both edges so only surface grain repeats, without photographic silhouettes.
    grain=np.block([[grain,grain[:,::-1]],[grain[::-1,:],grain[::-1,::-1]]])
    Image.fromarray(grain).save(assets/(site+"-grain.webp"),quality=90)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache",type=Path);parser.add_argument("photos",type=Path)
    args=parser.parse_args();args.cache.mkdir(parents=True,exist_ok=True)
    for name in SITES:prepare(name,args.cache,args.photos,Path("public/data/landmarks"))
