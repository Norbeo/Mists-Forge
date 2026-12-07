# split.py planche.png nom1,nom2,... [coupes x séparées par des virgules]
# Sépare les figures d'une planche (fond gris uni) en images carrées raw/<nom>.png, prêtes pour cut.py.
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
src, names = sys.argv[1], sys.argv[2].split(",")
cuts = [int(v) for v in sys.argv[3].split(",")] if len(sys.argv) > 3 and sys.argv[3] else []
im = Image.open(src).convert("RGB"); a = np.asarray(im).astype(int); bg = a[5, 5]; BG = tuple(int(v) for v in bg)
g = nd.binary_closing(np.abs(a - bg).sum(2) > 45, iterations=3)
for c in cuts: g[:, c] = False
lab, n = nd.label(g); sz = nd.sum(g, lab, range(1, n + 1)); F = nd.find_objects(lab)
big = [i + 1 for i in np.argsort(sz)[::-1][:len(names)]]
objs = sorted([(F[k - 1], k) for k in big], key=lambda o: o[0][1].start)
H, W = g.shape
for (sl, k), nm in zip(objs, names):
    m = nd.binary_dilation(lab == k, iterations=20)
    lo = max([c for c in cuts if c <= sl[1].start] + [0]); hi = min([c for c in cuts if c >= sl[1].stop] + [W])
    m[:, :lo] = False; m[:, hi:] = False
    b = np.where(m[..., None], a, bg).astype(np.uint8)
    y0, y1 = max(0, sl[0].start - 40), min(H, sl[0].stop + 40); x0, x1 = max(0, sl[1].start - 40), min(W, sl[1].stop + 40)
    c = Image.fromarray(b).crop((x0, y0, x1, y1)); S = max(c.size); sq = Image.new("RGB", (S, S), BG)
    sq.paste(c, ((S - c.width) // 2, S - c.height)); sq.save(f"/tmp/claude-0/canva/raw/{nm}.png"); print(nm, (sl[1].start, sl[1].stop), c.size)
