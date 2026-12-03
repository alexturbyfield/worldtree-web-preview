"""Sample the Monument Valley overlook and Mittens from Mapzen Terrarium tiles."""
import argparse
import importlib.util
import math
import struct
from pathlib import Path

# Reuse the same Terrarium decoder and geographic projection as the Milford importer.
spec = importlib.util.spec_from_file_location("terrarium", Path(__file__).with_name("import-milford.py"))
terrarium = importlib.util.module_from_spec(spec)
spec.loader.exec_module(terrarium)
terrarium.ZOOM = 14
terrarium.PIXELS = 256 * 2**terrarium.ZOOM
terrarium.LAT = 36.982825
terrarium.LON = -110.111787
terrarium.HEADING = math.radians(78.6)

XS = [*range(-12000, -2100, 110), *range(-2100, 2101, 10), *range(2210, 12001, 110)]
ZS = [*range(-23200, -4600, 150), *range(-4600, 401, 10), *range(510, 8211, 110)]

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", nargs="?", default="public/data/landmarks/monument-height.bin")
args = parser.parse_args()
heights = [terrarium.sample(x, z) - 1710 for z in ZS for x in XS]
Path(args.output).write_bytes(struct.pack(f"<{len(heights)}h", *heights))
print(f"{len(XS)} × {len(ZS)} heights, {min(heights)} to {max(heights)} m relative to 1710 m")
