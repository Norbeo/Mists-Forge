# Cases iso peintes : textures vues de dessus (art/cut/tx_*.png, planche Canva « textures mine »)
# projetées en losanges iso → assets/tiles_<ambiance>.webp (une rangée de cellules) + entrée dans art/paint.json.
# Géométrie du jeu (pixels du monde) : losange 32×16, tranche SLAB 4, bloc haut HW 14 ; ici ×K.
import json, colorsys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = __file__.rsplit("/art/", 1)[0] + "/"
K, TW, TH, HW, SLAB = 8, 32, 16, 14, 4
CW, CH = TW * K, (TH + HW + SLAB) * K          # cellule 256×272
tx = {n: Image.open(f"{R}art/cut/tx_{n}.png").convert("RGB").resize((512, 512), Image.LANCZOS) for n in ["floor", "rubble", "lava", "spikes", "stairs", "pit", "rock", "ore"]}

def dia_mask(oy):
    m = Image.new("L", (CW, CH), 0); ImageDraw.Draw(m).polygon([(0, oy + 64), (128, oy), (256, oy + 64), (128, oy + 128)], fill=255); return m
def top(tex, oy):
    # sortie (u, v) → texture : x = 2u + 4(v-oy) - 256, y = 4(v-oy) - 2u + 256
    return tex.transform((CW, CH), Image.AFFINE, (2, 4, -256 - 4 * oy, -2, 4, 256 - 4 * oy), Image.BICUBIC)
def faces(tex, oy, h):
    # face gauche (0,oy+64)→(128,oy+128) puis vers le bas de h ; face droite (128,oy+128)→(256,oy+64)
    ky = 512 / 18 / K
    L = tex.transform((CW, CH), Image.AFFINE, (4, 0, 0, -.5 * ky, ky, -ky * (oy + 64)), Image.BICUBIC)
    Rt = tex.transform((CW, CH), Image.AFFINE, (4, 0, -512, .5 * ky, ky, -ky * (oy + 192)), Image.BICUBIC)
    ml = Image.new("L", (CW, CH), 0); ImageDraw.Draw(ml).polygon([(0, oy + 64), (128, oy + 128), (128, oy + 128 + h), (0, oy + 64 + h)], fill=255)
    mr = Image.new("L", (CW, CH), 0); ImageDraw.Draw(mr).polygon([(128, oy + 128), (256, oy + 64), (256, oy + 64 + h), (128, oy + 128 + h)], fill=255)
    return L, ml, Rt, mr
def shade(im, f): return Image.fromarray(np.clip(np.asarray(im).astype(float) * f, 0, 255).astype(np.uint8))
def edges(cell, oy, col=(0, 0, 0, 110)):
    d = ImageDraw.Draw(cell); d.line([(0, oy + 64), (128, oy), (256, oy + 64)], fill=(255, 225, 190, 38), width=2)
    d.line([(0, oy + 64), (128, oy + 128), (256, oy + 64)], fill=col, width=2)
def tile(tex, block=False, side=None):
    cell = Image.new("RGBA", (CW, CH), (0, 0, 0, 0)); oy = 0; h = (HW + SLAB) * K if block else SLAB * K
    L, ml, Rt, mr = faces(side or tex, oy, h)
    cell.paste(shade(L, .5), (0, 0), ml); cell.paste(shade(Rt, .3), (0, 0), mr)
    cell.paste(top(tex, oy), (0, 0), dia_mask(oy))
    d = ImageDraw.Draw(cell); d.line([(128, oy + 128), (128, oy + 128 + h)], fill=(0, 0, 0, 140), width=2)
    edges(cell, oy); return cell
def rot(im, n): return im.transpose([None, Image.ROTATE_90, Image.ROTATE_180, Image.ROTATE_270][n]) if n else im
def blend(a, b, t): return Image.blend(a, b, t)
def ore(kind):
    a = np.asarray(tx["ore"]).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.clip((np.maximum(b, g) - r - 8) / 35, 0, 1)[..., None]            # cristaux (bleu-vert)
    l = np.maximum(g, b) * 1.25
    if kind == "fer": c = np.stack([l * .95, l * .97, l], -1)
    elif kind == "ame": c = np.stack([l * .8, l * .5, l * 1.05], -1)
    else: c = np.stack([l * .45, l * .85, l * 1.1], -1)
    return Image.fromarray(np.clip(a * (1 - m) + c * m, 0, 255).astype(np.uint8))
spk_off = blend(tx["floor"], shade(tx["spikes"], .55), .35)
CELLS = [tile(rot(tx["floor"], i)) for i in range(4)] + [tile(tx["rubble"], side=tx["floor"]), tile(tx["lava"], side=tx["rock"]), tile(spk_off, side=tx["floor"]), tile(tx["spikes"], side=tx["floor"]),
         tile(tx["stairs"], side=tx["floor"]), tile(tx["pit"], side=tx["rock"])] + [tile(rot(tx["rock"], i), True) for i in range(3)] + [tile(ore(k), True, side=blend(tx["rock"], ore(k), .5)) for k in ("fer", "argent", "ame")]
NAMES = ["fl0", "fl1", "fl2", "fl3", "rb", "lv", "sp0", "sp1", "st", "pit", "w0", "w1", "w2", "ore_fer", "ore_argent", "ore_ame"]
# 5 ambiances (galeries, puits gris, racines, forges perdues, cœur d'âme) : léger étalonnage de couleur, la lave et les cristaux restent tels quels
GRADE = [(1, 1, 1, 0), (.86, .93, 1.06, .35), (.9, 1.02, .8, .2), (1.08, .86, .76, .1), (.9, .82, 1.1, .25)]
meta = json.load(open(f"{R}art/paint.json"))
for bi, (gr, gg, gb, desat) in enumerate(GRADE):
    atlas = Image.new("RGBA", (CW * len(CELLS), CH), (0, 0, 0, 0))
    for i, c in enumerate(CELLS):
        a = np.asarray(c).astype(float)
        if NAMES[i] not in ("lv",) and not NAMES[i].startswith("ore"):
            l = a[..., :3].mean(2, keepdims=True); a[..., :3] = (a[..., :3] * (1 - desat) + l * desat) * [gr, gg, gb]
        atlas.paste(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), (i * CW, 0))
    atlas.save(f"{R}assets/tiles_{bi}.webp", "WEBP", quality=84, method=6)
    meta[f"tiles_{bi}"] = {"w": atlas.width, "h": CH, "ax": 0, "ay": 0, "cw": CW, "k": K, "cells": NAMES}
# fond de grotte (page 17) : même étalonnage par ambiance, la lueur des braises garde sa teinte
cave = Image.open(f"{R}art/raw/bg_grotte.jpg").convert("RGB").resize((1400, 1400), Image.LANCZOS); ca = np.asarray(cave).astype(float)
warm = np.clip((ca[..., 0] - ca[..., 2] - 30) / 60, 0, 1)[..., None]
for bi, (gr, gg, gb, desat) in enumerate(GRADE):
    l = ca.mean(2, keepdims=True); g = (ca * (1 - desat) + l * desat) * [gr, gg, gb]
    out = g * (1 - warm) + ca * warm
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(f"{R}assets/cave_{bi}.webp", "WEBP", quality=80, method=6)
    meta[f"cave_{bi}"] = {"w": 1400, "h": 1400, "ax": 0, "ay": 0}
json.dump(meta, open(f"{R}art/paint.json", "w"), separators=(",", ":"))
print("tuiles", len(CELLS), CW, CH)
