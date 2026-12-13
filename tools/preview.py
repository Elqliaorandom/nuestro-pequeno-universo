"""Compone las capas generadas en una imagen estática (solo para revisión visual)."""
import json, os, sys
from PIL import Image
from pxlib import ASSETS, W, H
sys.path.insert(0, os.path.dirname(__file__))

def load(rel):
    return Image.open(os.path.join(ASSETS, rel)).convert("RGBA")

def compose(order, out, scale=3, frame=0, flowers=True):
    scene = json.load(open(os.path.join(ASSETS, "data", "scene.json")))
    L = scene["layers"]
    base = Image.new("RGBA", (W, H), (8, 13, 32, 255))
    for key in order:
        if key not in L:
            continue
        info = L[key]
        im = load(info["file"].split("assets/", 1)[1])
        if "frames" in info:
            fw, fh = info["frameW"], info["frameH"]
            im = im.crop((0, frame * fh, fw, (frame + 1) * fh)) if fh * info["frames"] == im.height else im.crop((frame * fw, 0, (frame + 1) * fw, fh))
        ox, oy = info["x"], info["y"]
        sx, sy = max(0, -ox), max(0, -oy)
        if sx < im.width and sy < im.height:
            base.alpha_composite(im, (max(0, ox), max(0, oy)), (sx, sy))
    if flowers:
        fm = scene["flowerMeta"]
        sheets = {}
        for f in scene["flowers"]:
            if f["c"] not in sheets:
                sheets[f["c"]] = load("sprites/flowers/flowers-%s.png" % f["c"])
            cw, ch = fm["cellW"], fm["cellH"]
            cell = sheets[f["c"]].crop((f["v"] * cw, 0, (f["v"] + 1) * cw, ch))
            base.alpha_composite(cell, (f["x"] - 6, f["y"] - 19))
    base.resize((W * scale, H * scale), Image.NEAREST).save(out)

if __name__ == "__main__":
    order = ["sky", "moonHalo", "moon", "mountainsFar", "mountainsNear", "forestBack", "cliff", "waterfallLarge", "waterfallSmall",
             "forestMid", "cabin", "river", "ground", "props", "bridge", "willowLeavesBack", "willowTrunk", "willowLeavesFront",
             "mailbox", "grassFront", "pineFrame", "vignette"]
    compose(order, sys.argv[1] if len(sys.argv) > 1 else "/tmp/preview.png")
