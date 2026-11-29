"""Assemble the saved renderer captures and a browsable report; never synthesizes scene imagery."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[2] / "artifacts/mountains"
sites = [("cascades","Cascades"),("alps","Swiss Alps"),("appalachia","Appalachians"),
         ("himalaya","Himalayas"),("patagonia","Patagonia"),("zagros","Zagros"),
         ("karst","Guilin karst"),("australia","MacDonnell Ranges"),("antarctica","Ellsworth Mountains")]
distances = ["100","50","25","10","5","inside"]
font = ImageFont.load_default(size=16)

def sheet(rows, file, diagnostic=False):
    width, height, header = 224, 126, 34
    image = Image.new("RGB", (width*6,header+(height+28)*len(rows)), "#192723")
    draw = ImageDraw.Draw(image)
    for col, d in enumerate(distances):
        draw.text((width*col+8,8),d+" km" if d!="inside" else "Interior viewpoint",font=font,fill="#e1e7df")
    for row,(site,label) in enumerate(rows):
        y=header+row*(height+28)
        for col,d in enumerate(distances):
            folder=root/"transects"
            j=json.loads((folder/f"{site}-{d}.json").read_text())
            if diagnostic: folder=folder/"relief"
            frame=folder/f"{site}-{d}.png"
            if frame.exists():
                image.paste(Image.open(frame).convert("RGB").resize((width,height),Image.Resampling.LANCZOS),(col*width,y))
            elif not diagnostic or j["report"]["triangles"]:
                raise ValueError(f"Missing {frame}")
            else:
                draw.text((col*width+8,y+50),"No significant relief",font=font,fill="white")
        draw.text((8,y+height+4),label,fill="#d9e6dd",font=font)
    image.save(root/file,quality=90,optimize=True)

sheet(sites,"encounters.jpg")
sheet(sites,"relief.jpg",True)
rows=[]
for site,label in sites:
    for dist in distances:
        stem=f"{site}-{dist}"
        j=json.loads((root/"transects"/f"{stem}.json").read_text())
        if j.get("report",{}).get("status")!="ready":
            raise ValueError(f"Incomplete scene: {stem}")
        rows.append({"site":label,"station":dist,"observer":j["report"]["observer"],
                     "observerMeters":round(j["report"]["elevation"]),"triangles":j["report"]["triangles"],
                     "route":j["route"],"preview":j["url"],"capture":"transects/"+stem+".png"})
(root/"locations.json").write_text(json.dumps(rows,indent=2)+"\n")
