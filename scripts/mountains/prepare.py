"""Bake same-origin relief for Wildloom. Usage: python prepare.py ETOPO.tif ranges.geojson peaks.geojson

Inputs: NOAA ETOPO 2022 60 arc-second ice-surface GeoTIFF (doi:10.25921/fd45-gt74),
Natural Earth 1:10m geography_regions_polys and geography_regions_elevation_points.
Build-time only: numpy, rasterio, shapely. No network service is needed at runtime.
"""
import gzip
import json
import sys
from pathlib import Path

import numpy as np
import rasterio
from rasterio.features import geometry_mask
from rasterio.windows import Window, from_bounds
from shapely.geometry import shape

root = Path(__file__).resolve().parents[2] / "public/data/mountains"
root.mkdir(parents=True, exist_ok=True)
dem = rasterio.open(sys.argv[1])
assert (dem.width, dem.height) == (21600, 10800)
tiles = []
for row in range(18):
    for col in range(36):
        window = Window(col * 600, row * 600, 600, 600)
        heights = dem.read(1, window=window)
        if heights.max() <= 0:
            continue
        # Land heights in 8 m units; keep sub-sea-level land/shore transitions.
        values = np.rint(np.clip(heights, -512, 9000) / 8).astype("<i2")
        values[:, 1:] = np.diff(values, axis=1)
        tile = row * 36 + col
        (root / f"{tile}.bin.gz").write_bytes(gzip.compress(values.tobytes(), compresslevel=6, mtime=0))
        tiles.append(tile)

def features(path):
    return json.loads(Path(path).read_text("utf8"))["features"]

ranges = []
for i, item in enumerate(features(sys.argv[2])):
    p = item["properties"]
    if p["FEATURECLA"] != "Range/mtn":
        continue
    geom = shape(item["geometry"]).simplify(.035, preserve_topology=True)
    for j, part in enumerate(geom.geoms if geom.geom_type == "MultiPolygon" else [geom]):
        # Natural Earth provides broad label areas. Geometry always comes from relief.
        window = from_bounds(*part.bounds, dem.transform).round_offsets().round_lengths()
        if window.width < 1 or window.height < 1:
            continue
        heights = dem.read(1, window=window)
        mask = geometry_mask([part], heights.shape, dem.window_transform(window), invert=True)
        land = heights[mask & (heights > 0)]
        if not land.size:
            continue
        coord = lambda ring: [[round(x, 3), round(y, 3)] for x, y in ring.coords]
        ranges.append(dict(id=f"ne-r{i}-{j}", name=p["NAME_EN"] or p["NAME"],
                           bounds=[round(v, 3) for v in part.bounds],
                           centerLon=round(part.centroid.x, 3), centerLat=round(part.centroid.y, 3),
                           footprint=[coord(r) for r in [part.exterior, *part.interiors]],
                           maxElevationMeters=int(land.max()), meanElevationMeters=int(land.mean())))
peaks = []
landmarks = json.loads(Path(__file__).with_name("landmarks.json").read_text())
for i, item in enumerate(features(sys.argv[3])):
    p = item["properties"]
    if p["name"] and p["featurecla"] == "mountain" and p["elevation"] > 0:
        lon, lat = item["geometry"]["coordinates"]
        peak = dict(id=f"ne-p{i}", name=p["name"], centerLat=lat, centerLon=lon, maxElevationMeters=p["elevation"])
        if p["wikidataid"] in landmarks:
            peak.update(landmarks[p["wikidataid"]])
        peaks.append(peak)
(root / "atlas.json").write_text(json.dumps(dict(tiles=tiles, ranges=ranges, peaks=peaks),
                                              separators=(",", ":"), allow_nan=False), "utf8")
