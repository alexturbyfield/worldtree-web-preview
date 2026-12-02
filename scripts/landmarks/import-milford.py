"""Sample the public Mapzen terrain tile dataset around the Milford foreshore."""
import argparse
import math
import struct
import urllib.request
import xml.etree.ElementTree as ET
from functools import lru_cache
from io import BytesIO
from pathlib import Path

from PIL import Image

SIZE, SPAN, ZOOM = 241, 18000, 12
LAT, LON, HEADING = -44.667981, 167.925167, math.radians(285)
PIXELS = 256 * 2**ZOOM


@lru_cache(maxsize=36)
def tile(x, y):
    url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{ZOOM}/{x}/{y}.png"
    with urllib.request.urlopen(url, timeout=30) as response:
        return Image.open(BytesIO(response.read())).convert("RGB")


def pixel(x, y):
    r, g, b = tile(x // 256, y // 256).getpixel((x % 256, y % 256))
    return r * 256 + g + b / 256 - 32768


def sample(x, z):
    east = math.cos(HEADING) * x - math.sin(HEADING) * z
    north = -math.sin(HEADING) * x - math.cos(HEADING) * z
    lat = LAT + north / 111200
    lon = LON + east / (111200 * math.cos(math.radians(LAT)))
    tx = (lon + 180) / 360 * PIXELS - .5
    ty = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * PIXELS - .5
    ix, iy = math.floor(tx), math.floor(ty)
    fx, fy = tx - ix, ty - iy
    return round((pixel(ix, iy)*(1-fx)+pixel(ix+1, iy)*fx)*(1-fy) +
                 (pixel(ix, iy+1)*(1-fx)+pixel(ix+1, iy+1)*fx)*fy)


def coastline_mask(path):
    root = ET.parse(path).getroot()
    nodes = {node.attrib["id"]: (float(node.attrib["lat"]), float(node.attrib["lon"]))
             for node in root.findall("node")}
    ways = {way.attrib["id"]: [tag.attrib["ref"] for tag in way.findall("nd")] for way in root.findall("way")}
    joins = ["481296843", "481296842", "99446863"]
    line = ways[joins[0]] + ways[joins[1]][1:] + ways[joins[2]][1:]
    sea = Image.new("1", (SIZE, SIZE))
    from PIL import ImageDraw
    def local(node):
        lat, lon = nodes[node]
        north = (lat - LAT) * 111200
        east = (lon - LON) * 111200 * math.cos(math.radians(LAT))
        x = math.cos(HEADING)*east - math.sin(HEADING)*north
        z = -math.sin(HEADING)*east - math.cos(HEADING)*north
        return round((x/SPAN+.5)*(SIZE-1)), round((z/SPAN+.5)*(SIZE-1))
    path = list(map(local, line))
    ImageDraw.Draw(sea).polygon(path, fill=1)
    return sea


def apply_coast(grid, sea):
    for j in range(SIZE):
        for i in range(SIZE):
            k = j*SIZE+i
            h = grid[k]
            if sea.getpixel((i,j)):
                grid[k] = -2
            elif h < 0:
                grid[k] = 0
            elif h < 345 and any(sea.getpixel((x,y)) for x in range(max(0,i-2),min(SIZE,i+3))
                                 for y in range(max(0,j-2),min(SIZE,j+3))):
                # Remove the near-shore 256 m offsets visible in this tile series.
                grid[k] = max(1,h-256) if h>=240 else h
    return grid


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", default="public/data/landmarks/milford-height.bin")
    parser.add_argument("--coastline-xml", help="OSM map extract from 167.823,-44.691,167.954,-44.601")
    args = parser.parse_args()
    grid = [sample(SPAN*(x/(SIZE-1)-.5), SPAN*(z/(SIZE-1)-.5))
            for z in range(SIZE) for x in range(SIZE)]
    if args.coastline_xml:
        grid = apply_coast(grid, coastline_mask(args.coastline_xml))
    Path(args.output).write_bytes(struct.pack(f"<{len(grid)}h", *grid))
    print(f"{SIZE} x {SIZE}, {min(grid)} to {max(grid)} m")


if __name__ == "__main__":
    main()
