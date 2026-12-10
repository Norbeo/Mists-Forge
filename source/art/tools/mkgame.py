# Prépare les illustrations du jeu : source/art/cut/*.webp → source/assets/*.webp + source/art/paint.json
import json, numpy as np
from PIL import Image, ImageFilter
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
# monstres : (art du jeu, fichier, hauteur dans la mine en pixels du monde)
MONS = [("rat", "m_rat", 15), ("squelette", "m_sq", 30), ("bat", "m_bat", 20), ("goule", "m_gh", 30), ("archer_os", "m_ar", 32), ("spore", "m_sp", 21), ("araignee", "m_spi", 20), ("spectre", "m_spe", 32), ("cultiste", "m_cu", 32), ("golem", "m_go", 38)]
for art, f, wh in MONS:
    ref = Image.open(f"{R}art/cut/{f}_rest.webp"); k = 420 / ref.height
    for pose, src in (("rest", "rest"), ("atk", "atk")):
        im = Image.open(f"{R}art/cut/{f}_{src}.webp").convert("RGBA"); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        ax, ay, _ = feet(np.asarray(im)); name = f"mon_{art}_{pose}"
        im.save(f"{R}assets/{name}.webp", "WEBP", quality=86, method=6); meta[name] = {"w": im.width, "h": im.height, "ax": ax, "ay": ay, "wh": wh, "ref": 420}
# compagnons : (id, fichier, hauteur dans la mine)
for pid, f, wh in [("loup", "p_loup", 20), ("corbeau", "p_cor", 15), ("chouette", "p_chou", 17), ("chat", "p_chat", 16), ("salamandre", "p_sal", 10), ("drake", "p_dr", 22)]:
    ref = Image.open(f"{R}art/cut/{f}_rest.webp"); k = 300 / ref.height
    for pose in ("rest", "atk"):
        im = Image.open(f"{R}art/cut/{f}_{pose}.webp").convert("RGBA"); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        ax, ay, _ = feet(np.asarray(im)); name = f"pet_{pid}_{pose}"
        im.save(f"{R}assets/{name}.webp", "WEBP", quality=86, method=6); meta[name] = {"w": im.width, "h": im.height, "ax": ax, "ay": ay, "wh": wh, "ref": 300}
# poses refusées (la Reine levait deux pattes du même côté) : remplacées par une bascule du corps dans le code
NO_POSE = {("reine", "up")}
# gardiens : (art du jeu, fichier, hauteur dans la mine) ; poses repos / arme levée (annonce) / frappe
for art, f, wh in [("chevalier_os", "b_ct", 52), ("reine", "b_rn", 40), ("ver", "b_ver", 54), ("dragon", "b_dr", 58)]:
    ref = Image.open(f"{R}art/cut/{f}_rest.webp"); k = 420 / ref.height
    for pose, src in (("rest", "rest"), ("up", "up"), ("atk", "hit")):
        if (art, pose) in NO_POSE: continue
        im = Image.open(f"{R}art/cut/{f}_{src}.webp").convert("RGBA"); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        ax, ay, _ = feet(np.asarray(im)); name = f"mon_{art}_{pose}"
        im.save(f"{R}assets/{name}.webp", "WEBP", quality=86, method=6); meta[name] = {"w": im.width, "h": im.height, "ax": ax, "ay": ay, "wh": wh, "ref": 420}
bg = Image.open(f"{R}art/raw/bg_forge.jpg").convert("RGB"); bg.save(f"{R}assets/bg_forge.webp", "WEBP", quality=84, method=6)
meta["bg_forge"] = {"w": bg.width, "h": bg.height, "anvil": [0.43, 0.41], "hit": [540, 744], "smith": 1.1}
# enclume du décor détourée (cut.py), posée entière devant le forgeron ; la tête du marteau est redessinée par-dessus pendant la frappe
oc = Image.open(f"{R}art/cut/anvil_bg.png").convert("RGBA"); OX, OY, CLIP = 239, 776, 776
oc = oc.crop((0, CLIP - OY, oc.width, oc.height)); oc.save(f"{R}assets/bg_forge_front.webp", "WEBP", quality=88, method=6)
meta["bg_forge_front"] = {"w": oc.width, "h": oc.height, "ax": 0, "ay": 0, "x": OX, "y": CLIP}
json.dump(meta, open(f"{R}art/paint.json", "w"), separators=(",", ":"))
print(json.dumps(meta)[:600])
# écran-titre (page 23, MAHdXhj_I1w) : le puits de la mine vu d'en haut, la forge au fond
tl = Image.open(f"{R}art/raw/bg_title.png").convert("RGB"); tl.save(f"{R}assets/bg_title.webp", "WEBP", quality=82, method=6)
tl.resize((tl.width // 8, tl.height // 8), Image.LANCZOS).filter(ImageFilter.GaussianBlur(6)).save(f"{R}assets/bg_title_blur.webp", "WEBP", quality=70)
meta["bg_title"] = {"w": tl.width, "h": tl.height, "ax": 0, "ay": 0, "forge": [0.61, 0.86]}; meta["bg_title_blur"] = {"w": tl.width // 8, "h": tl.height // 8, "ax": 0, "ay": 0}
json.dump(meta, open(f"{R}art/paint.json", "w"), separators=(",", ":"))
meta["ui_icons"] = {"w": 128 * 12, "h": 128, "ax": 0, "ay": 0, "cells": ["iron", "gem", "essence", "ember", "map", "daily", "anvil", "paw", "book", "gear", "star", "hammer"]}  # planche page 24 (MAHdXjUgpcU), atlas fait à la main (cut.py par case)
json.dump(meta, open(f"{R}art/paint.json", "w"), separators=(",", ":"))
# forge en paysage (page 25, MAHdXq2W-Ao) + son enclume détourée (cut.py) posée devant le forgeron
fl = Image.open(f"{R}art/raw/bg_forge_l.jpg").convert("RGB"); fl.save(f"{R}assets/bg_forge_l.webp", "WEBP", quality=82, method=6)
meta["bg_forge_l"] = {"w": fl.width, "h": fl.height, "ax": 0, "ay": 0, "anvil": [0.49, 0.53], "hit": [1060, 499], "smith": 1.19, "fire": [0.183, 0.43]}
ol = Image.open(f"{R}art/cut/anvil_l.png").convert("RGBA"); ol.save(f"{R}assets/bg_forge_l_front.webp", "WEBP", quality=88, method=6)
meta["bg_forge_l_front"] = {"w": ol.width, "h": ol.height, "ax": 0, "ay": 0, "x": 684, "y": 529}
json.dump(meta, open(f"{R}art/paint.json", "w"), separators=(",", ":"))
# écran-titre en paysage (page 26, MAHdXuHgbP4)
tL = Image.open(f"{R}art/raw/bg_title_l.png").convert("RGB"); tL.save(f"{R}assets/bg_title_l.webp", "WEBP", quality=82, method=6)
meta["bg_title_l"] = {"w": tL.width, "h": tL.height, "ax": 0, "ay": 0, "forge": [0.527, 0.895]}
json.dump(meta, open(f"{R}art/paint.json", "w"), separators=(",", ":"))
# armes peintes une par une (page 27 et suivantes) : art/cut/w_<art>.png → assets/wpn_<art>.webp (hauteur 420)
import os
for f in sorted(os.listdir(f"{R}art/cut")):
    if f.startswith("w_") and f.endswith(".png"):
        art = f[2:-4]; im = Image.open(f"{R}art/cut/{f}").convert("RGBA"); im = im.resize((round(im.width * 420 / im.height), 420), Image.LANCZOS)
        im.save(f"{R}assets/wpn_{art}.webp", "WEBP", quality=88, method=6); meta[f"wpn_{art}"] = {"w": im.width, "h": im.height, "ax": im.width / 2, "ay": im.height}
json.dump(meta, open(f"{R}art/paint.json", "w"), separators=(",", ":"))
import runpy; runpy.run_path(f"{R}art/tools/mktiles.py")
