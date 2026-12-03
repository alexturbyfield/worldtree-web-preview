"""Build Kalalau relief and slope pigment maps. Requires GDAL CLI, NumPy, SciPy and Pillow."""
import argparse
import math
import subprocess
import tempfile
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter

LAT, LON = 22.163, -159.655
EAST, NORTH = 111320 * math.cos(math.radians(LAT)), 110740
PROJECT = "HI_FEMAR9Kauai_2019_D19"
LIDAR = f"https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/{PROJECT}/TIFF"


def download(url, target):
    if not target.exists():
        with urlopen(url, timeout=90) as response:
            target.write_bytes(response.read())
    return target


def sample_grid(inputs, bounds, spacing, folder):
    west, north, east, south = bounds
    # GDAL bounds fall on pixel edges; scene coordinates fall on sample centres.
    padding = spacing / 2
    geo_bounds = [LON+(west-padding)/EAST, LAT-(south+padding)/NORTH,
                  LON+(east+padding)/EAST, LAT-(north-padding)/NORTH]
    width, height = (east-west)//spacing+1, (south-north)//spacing+1
    target = folder/f"grid-{spacing}.bin"
    subprocess.run(["gdalwarp","-q","-overwrite","-of","ENVI","-t_srs","EPSG:4326","-te",
                    *map(str,geo_bounds),"-ts",str(width),str(height),"-r","bilinear","-ot","Float32",
                    "-dstnodata","-9999",*inputs,target], check=True)
    return np.fromfile(target, dtype="<f4").reshape(height,width)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path, help="Directory for USGS source GeoTIFFs")
    parser.add_argument("--output", type=Path, default=Path("public/data/landmarks"))
    args = parser.parse_args()
    args.cache.mkdir(exist_ok=True, parents=True)
    args.output.mkdir(exist_ok=True, parents=True)
    tiffs = []
    for row in [245,246]:
        name = f"USGS_1M_4_x43y{row}_{PROJECT}.tif"
        tiffs.append(download(f"{LIDAR}/{name}", args.cache/name))
    regional = download("https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/"
                        "historical/n23w160/USGS_13_n23w160_20260324.tif", args.cache/"hawaii-seamless.tif")
    with tempfile.TemporaryDirectory() as tmp:
        # The seamless survey preserves the mapped waterline even where cliff faces lack lidar returns.
        h = sample_grid([regional], (-6000,-6000,6000,6000), 15, Path(tmp))
        encoded = np.rint(np.clip(h,0,6500)*10).astype(np.uint16)
        offshore = np.minimum(255, distance_transform_edt(h<1.6)*5)
        Image.fromarray(np.stack([encoded>>8, encoded&255, offshore],axis=2).astype("uint8")).save(args.output/"napali-terrain.png",optimize=True)
        bounds = (-1500,-5100,4200,2100)
        fill = sample_grid([regional], bounds, 4, Path(tmp))
        detail = sample_grid(tiffs, bounds, 4, Path(tmp))
        valid = detail > -9990
        weight = np.minimum(distance_transform_edt(valid)/4, 1)
        detail = np.maximum(0, fill+np.where(valid, detail-fill, 0)*weight)
        south, east = np.gradient(gaussian_filter(detail,.60),4)
        length = np.sqrt(east**2+south**2+1)
        # Signed east/south components of the actual surface normal and local convexity.
        curvature = (detail-gaussian_filter(detail,5))/14
        channels = [-east/length*.5+.5, -south/length*.5+.5, curvature+.5]
        Image.fromarray(np.uint8(np.clip(np.stack(channels,axis=2),0,1)*255+.5)).save(args.output/"napali-facets.png",optimize=True)


if __name__ == "__main__":
    main()
