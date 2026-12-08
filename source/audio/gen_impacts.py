# Bruitages enregistrés : Kenney « Impact Sounds » (CC0, www.kenney.nl ; copie dans /tmp/claude-0/snd/jr/kenney-impact-sounds)
# mixés en mp3 → source/sfx/<clé>_<n>.mp3. Le jeu les joue à la place de la synthèse (20_audio.js, SFX_REC).
import subprocess, numpy as np, os, sys
SRC = "/tmp/claude-0/snd/jr/kenney-impact-sounds/audio/Audio/"
OUT = os.path.dirname(os.path.abspath(__file__)) + "/../sfx/"
SR = 44100
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)
def load(name):
    raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", SRC + name + ".ogg", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def R(base, i=None, rate=1.0):
    a = load(f"{base}_{(i if i is not None else rng.integers(5)):03d}")
    if rate != 1.0: n = int(len(a) / rate); a = np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a).astype(np.float32)
    return a
def buf(sec): return np.zeros(int(SR * sec), np.float32)
def put(B, a, at=0.0, g=1.0):
    s = int(at * SR); e = min(len(B), s + len(a)); B[s:e] += a[:e - s] * g
def verb(B, wet=.15, size=.06):
    out = B.copy()
    for k, d in enumerate([size, size * 1.7, size * 2.6, size * 3.9, size * 5.3]):
        s = int(d * SR); out[s:] += B[:-s] * wet * (.75 ** k)
    return out
def save(B, name):
    B = B / max(1e-6, np.abs(B).max()) * .89
    tail = np.nonzero(np.abs(B) > .003)[0]; B = B[:tail[-1] + 1] if len(tail) else B
    f = len(B); fade = min(f, int(.05 * SR)); B[-fade:] *= np.linspace(1, 0, fade)
    subprocess.run(["ffmpeg", "-v", "quiet", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-b:a", "96k", OUT + name + ".mp3"], input=B.tobytes())
# enclume : métal lourd + cloche (le chant de l'enclume) + petite salle de pierre
def forge(i):
    B = buf(1.8); put(B, R("impactMetal_heavy", i), 0, 1.); put(B, R("impactBell_heavy", (i + 2) % 5, 1.35), .002, .35); put(B, R("impactPlate_light", i), 0, .3)
    return verb(B, .14, .05)
GEN = {
    "forge": (3, forge),
    "w_marteau": (2, lambda i: verb(sum_(buf(1.2), [(R("impactPunch_heavy", i), 0, 1.), (R("impactMetal_heavy", i + 1, .9), .005, .45), (R("impactMining", i), .01, .4)]), .1)),
    "w_hache": (2, lambda i: verb(sum_(buf(1.), [(R("impactPlank_medium", i, .85), 0, .8), (R("impactPunch_heavy", i + 2), .01, .9)]), .08)),
    "w_lance": (2, lambda i: verb(sum_(buf(.9), [(R("impactPunch_medium", i), 0, 1.), (R("impactMetal_light", i, 1.1), 0, .35)]), .08)),
    "w_arbalete": (2, lambda i: verb(sum_(buf(1.), [(R("impactPlank_medium", i, 1.3), 0, .6), (R("impactPunch_medium", i + 1), .09, .9)]), .08)),
    "w_faux": (2, lambda i: verb(sum_(buf(1.), [(R("impactMetal_light", i, .8), 0, .5), (R("impactPunch_medium", i + 3), .02, .9)]), .1)),
    "w_fleau": (2, lambda i: verb(sum_(buf(1.3), [(R("impactMetal_light", i, 1.2), 0, .3), (R("impactMetal_light", i + 1, 1.3), .05, .3), (R("impactPunch_heavy", i), .12, 1.), (R("impactPlate_heavy", i), .12, .5)]), .12)),
    "w_epee": (2, lambda i: verb(sum_(buf(1.2), [(R("impactPunch_medium", i), 0, .9), (R("impactMetal_medium", i, 1.1), 0, .5), (R("impactBell_heavy", i, 2.2), .004, .12)]), .12)),
    "hit": (3, lambda i: verb(sum_(buf(.9), [(R("impactPunch_heavy", i), 0, 1.), (R("impactPlate_light", i), .003, .25)]), .08)),
    "heavy": (2, lambda i: verb(sum_(buf(1.2), [(R("impactPunch_heavy", i + 1, .85), 0, 1.), (R("impactMining", i, .9), .01, .5)]), .1)),
    "crit": (2, lambda i: verb(sum_(buf(1.3), [(R("impactPunch_heavy", i, .9), 0, 1.), (R("impactMetal_heavy", i + 3), .004, .5), (R("impactPlate_heavy", i), .004, .4)]), .14)),
    "mine": (3, lambda i: verb(sum_(buf(1.), [(R("impactMining", i), 0, 1.), (R("impactGlass_light", i, .8), .01, .18)]), .1)),
    "step": (4, lambda i: sum_(buf(.5), [(R("footstep_concrete", i), 0, .8)])),
    "door": (1, lambda i: verb(sum_(buf(1.6), [(R("impactPlank_medium", 0, .6), 0, .9), (R("impactMining", 2, .6), .05, .6)]), .2, .09)),
    "fall": (1, lambda i: verb(sum_(buf(1.6), [(R("impactPunch_heavy", 3, .7), 0, 1.), (R("impactPlate_heavy", 2, .8), .08, .4)]), .16, .08)),
}
def sum_(B, parts):
    for a, at, g in parts: put(B, a, at, g)
    return B
for k, (n, f) in GEN.items():
    for i in range(n): save(f(i % 5), f"{k}_{i + 1}")
print("bruitages :", ", ".join(f"{k}×{n}" for k, (n, f) in GEN.items()))
