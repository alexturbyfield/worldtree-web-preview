"""Extract source-linked palettes and estimate top-connected skylines for Lab review."""
import concurrent.futures
import json
import math
import urllib.request
from collections import deque
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path("visual-lab/landmarks")
ASSETS = Path("public/assets/landmarks")
WIDTH, HEIGHT = 200, 112


def palette(image):
    indexed = image.resize((128, 72)).quantize(colors=7)
    colors = indexed.getpalette()
    return ["#%02x%02x%02x" % tuple(colors[index*3:index*3+3])
            for _, index in sorted(indexed.getcolors(), reverse=True)]


def skyline(image):
    image = ImageOps.fit(image, (WIDTH, HEIGHT)).filter(ImageFilter.GaussianBlur(.8))
    px = image.load()
    high = [px[x, y] for x in range(4, WIDTH, 8) for y in (0, 3, 6)]
    admissible = [
        tuple(sorted(point[k] for point in high)[int(len(high)*q)] for k in range(3))
        for q in (.16, .5, .84)
    ]
    seen = set()
    queue = deque((x, 0) for x in range(WIDTH))
    while queue:
        x, y = queue.popleft()
        if not 0 <= x < WIDTH or not 0 <= y < HEIGHT or (x, y) in seen:
            continue
        rgb = px[x, y]
        if min(math.dist(rgb, c) for c in admissible) > 58:
            continue
        seen.add((x, y))
        queue.extend(((x-1,y), (x+1,y), (x,y+1)))
    curve = [max((y for y in range(HEIGHT) if (x, y) in seen), default=1) for x in range(WIDTH)]
    reliable = len(seen) > WIDTH*HEIGHT*.08 and sum(y>HEIGHT*.9 for y in curve) < WIDTH*.3
    return curve, reliable


def run(path):
    report = json.loads(path.read_text())
    id_ = report["id"]
    hero = report["references"][0]
    request = urllib.request.Request(hero["thumbnail"], headers={"User-Agent": "WildloomResearch/1.0 (photo attribution and skyline study)"})
    with urllib.request.urlopen(request, timeout=20) as response:
        photo = Image.open(BytesIO(response.read())).convert("RGB")
    render = Image.open(ASSETS / (id_ + ".webp")).convert("RGB")
    reference_line, ref_ok = skyline(photo)
    render_line, render_ok = skyline(render)
    reliable = ref_ok and render_ok and id_ not in {"hoh", "yakushima", "uyuni", "pamukkale", "plitvice"}
    report["imageComparison"] = {
        "referencePalette": palette(photo), "renderPalette": palette(render),
        "skyline": reliable, "method": "Top-connected sky color estimate on center-cropped 16:9 views. Mist, canopy and water can confuse the mask."
    }
    if reliable:
        plot = Image.new("RGB", (WIDTH*2+6, HEIGHT), "#a6b7ac")
        draw = ImageDraw.Draw(plot)
        for offset, contour in ((0, reference_line), (WIDTH+6, render_line)):
            points = [(x+offset, y) for x, y in enumerate(contour)] + [(WIDTH-1+offset, HEIGHT), (offset, HEIGHT)]
            draw.polygon(points, fill="#26392f")
        plot.save(ASSETS / (id_ + "-silhouette.webp"), quality=90)
    path.write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n")
    print(id_, "skyline" if reliable else "palette")


def main():
    paths = [p for p in ROOT.glob("*.json") if p.stem != "progress" and (ASSETS / (p.stem + ".webp")).exists()]
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        for path, result in zip(paths, pool.map(run, paths)):
            pass


if __name__ == "__main__":
    main()
