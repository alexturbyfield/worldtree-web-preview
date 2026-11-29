"""Bake higher resolution summit patches after prepare.py. Downloaded COGs stay in the temp directory."""
import concurrent.futures
import gzip
import json
import math
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import rasterio
from rasterio.transform import from_bounds
from rasterio.warp import reproject, Resampling

root = Path(__file__).resolve().parents[2] / "public/data/mountains"
patches = json.loads(Path(__file__).with_name("landmarks.json").read_text())
patches["guilin"] = dict(centerLat=24.91, centerLon=110.50)
cache = Path(tempfile.gettempdir()) / "wildloom-copdem"
cache.mkdir(exist_ok=True)

def bake(item):
    key, point = item
    lat, lon = point["centerLat"], point["centerLon"]
    dy, dx = .30, .30 / math.cos(math.radians(lat))
    bounds = [lon-dx, lat-dy, lon+dx, lat+dy]
    target = np.full((600, 600), -32768, dtype="float32")
    for y in range(math.floor(lat-dy), math.ceil(lat+dy)):
        for x in range(math.floor(lon-dx), math.ceil(lon+dx)):
            tile = f"Copernicus_DSM_COG_30_{'N' if y>=0 else 'S'}{abs(y):02}_00_{'E' if x>=0 else 'W'}{abs(x):03}_00_DEM"
            file = cache / (tile + ".tif")
            if not file.exists():
                url = f"https://copernicus-dem-90m.s3.amazonaws.com/{tile}/{tile}.tif"
                subprocess.run(["curl.exe", "-fsSL", "--retry", "2", url, "-o", str(file)], check=True)
            with rasterio.open(file) as src:
                reproject(rasterio.band(src, 1), target, dst_transform=from_bounds(*bounds,600,600),
                          dst_crs="EPSG:4326",dst_nodata=-32768,init_dest_nodata=False,resampling=Resampling.bilinear)
    assert (target > -32768).all(), key
    values = np.rint(target/4).astype("<i2")
    values[:, 1:] = np.diff(values, axis=1)
    (root / f"{key}.bin.gz").write_bytes(gzip.compress(values.tobytes(), compresslevel=6, mtime=0))
    return dict(id=key, bounds=bounds)

with concurrent.futures.ThreadPoolExecutor(4) as pool:
    details = list(pool.map(bake, patches.items()))
atlas = json.loads((root / "atlas.json").read_text("utf8"))
atlas["details"] = details
(root / "atlas.json").write_text(json.dumps(atlas,separators=(",", ":")), "utf8")
