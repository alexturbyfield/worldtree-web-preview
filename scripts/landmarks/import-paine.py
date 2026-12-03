"""Sample the Paine massif from Mapzen Terrarium at the photo-fit viewing angle."""
import argparse
import importlib.util
import math
import struct
from pathlib import Path
from statistics import median

spec = importlib.util.spec_from_file_location("terrarium", Path(__file__).with_name("import-milford.py"))
terrain = importlib.util.module_from_spec(spec)
spec.loader.exec_module(terrain)
terrain.ZOOM = 12
terrain.PIXELS = 256 * 2**terrain.ZOOM
terrain.LAT = -51.07618705035971
terrain.LON = -73.07400931507918
terrain.HEADING = math.radians(348)
XS = range(-9200, 9201, 40)
ZS = range(-16400, -1999, 40)

def repair_outliers(grid):
    width, height = len(XS), len(ZS)
    repaired = grid.copy()
    for j in range(height):
        for i in range(width):
            index = j * width + i
            if 0 <= grid[index] <= 3100:
                continue
            for radius in (1, 2, 4, 8):
                window = [grid[y * width + x]
                          for y in range(max(0, j-radius), min(height, j+radius+1))
                          for x in range(max(0, i-radius), min(width, i+radius+1))
                          if 0 <= grid[y * width + x] <= 3100]
                if window:
                    repaired[index] = round(median(window))
                    break
            else:
                raise ValueError(f"No valid elevations near sample {i}, {j}")
    return repaired

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", default="public/data/landmarks/paine-height.bin")
    args = parser.parse_args()
    grid = repair_outliers([terrain.sample(x, z) for z in ZS for x in XS])
    Path(args.output).write_bytes(struct.pack(f"<{len(grid)}h", *grid))
    print(f"{len(XS)} × {len(ZS)}, {min(grid)} to {max(grid)} m")
