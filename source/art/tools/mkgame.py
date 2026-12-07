# Prépare les illustrations du jeu : source/art/cut/*.webp → source/assets/*.webp + source/art/paint.json
import json, numpy as np
from PIL import Image
R = "/home/claude/mists-forge/source/"
H_REST = 640  # hauteur de la pose repos dans le jeu
SETS = {0: "c", 1: "f", 2: "a", 3: "s"}
POSES = ["rest", "up", "hit"]
meta = {}
def feet(a):
    al = a[..., 3] > 100; ys, xs = np.where(al); yb = ys.max(); sel = ys > yb - 0.06 * (yb - ys.min())
    return int((xs[sel].min() + xs[sel].max()) / 2), int(yb), al
for arm, p in SETS.items():
    ref = Image.open(f"{R}art/cut/{p}_rest.webp"); k = H_REST / ref.height
    for pose in POSES:
        im = Image.open(f"{R}art/cut/{p}_{pose}.webp").convert("RGBA")
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        a = np.asarray(im); ax, ay, al = feet(a)
        m = {"w": im.width, "h": im.height, "ax": ax, "ay": ay}
        if pose == "hit":  # tête du marteau : point le plus à droite dans la moitié haute du corps
            H = im.height; best = None
            for y in range(int(H * .3), int(H * .75)):
                xs = np.where(al[y])[0]
                if len(xs) and (best is None or xs.max() > best[0]): best = (int(xs.max()), y)
            m["hx"], m["hy"] = best[0] - 12, best[1] + 14
        name = f"smith_{arm}_{pose}"; im.save(f"{R}assets/{name}.webp", "WEBP", quality=88, method=6); meta[name] = m
an = Image.open(f"{R}art/cut/anvil.webp").convert("RGBA"); k = 300 / an.height
an = an.resize((round(an.width * k), round(an.height * k)), Image.LANCZOS); ax, ay, _ = feet(np.asarray(an))
an.save(f"{R}assets/anvil.webp", "WEBP", quality=88, method=6); meta["anvil"] = {"w": an.width, "h": an.height, "ax": ax, "ay": ay}
bg = Image.open(f"{R}art/raw/bg_forge.jpg").convert("RGB"); bg.save(f"{R}assets/bg_forge.webp", "WEBP", quality=84, method=6)
meta["bg_forge"] = {"w": bg.width, "h": bg.height, "anvil": [0.43, 0.41]}
json.dump(meta, open(f"{R}art/paint.json", "w"), separators=(",", ":"))
print(json.dumps(meta)[:600])
