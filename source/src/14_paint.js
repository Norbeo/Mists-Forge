/* ═══════════════════════ Illustrations peintes (Canva) ═══════════════════════
   Images dans assets/ ; window.PAINT_META (injecté au build) : taille et point d'appui (pieds) de chaque image.
   Tant qu'une image n'est pas chargée, le jeu garde le dessin en pixels. */
const PAINT_META = (HASWIN && window.PAINT_META) || {};
const PAINT = {}, PAINT_N = { done: 0 };
function paintImg(name) {
  if (!HASWIN || !PAINT_META[name]) return null;
  let p = PAINT[name];
  if (!p) { const im = new Image(); p = PAINT[name] = { im, ok: false }; im.onload = () => { p.ok = true; PAINT_N.done++; }; im.onerror = () => { PAINT_N.done++; }; im.src = "assets/" + name + ".webp?v=" + (window.ART_V || 1); }
  return p.ok ? p.im : null;
}
function preloadPaint() { for (const k in PAINT_META) paintImg(k); }
// écran de chargement : on attend les illustrations peintes avant d'afficher le jeu (plus d'images en pixels entre-temps)
function paintGate(done) {
  const n = Object.keys(PAINT_META).length, el = document.createElement("div"); el.id = "pgate";
  el.style.cssText = "position:fixed;inset:0;z-index:99;background:#050302;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#d8c8b0;font-family:Alegreya,serif;font-size:17px";
  el.innerHTML = '<div style="font-size:26px;color:#ffb060;letter-spacing:1px">La Forge des Brumes</div><div style="width:220px;height:6px;background:#1e1612;border-radius:3px;overflow:hidden"><i style="display:block;height:100%;width:0;background:linear-gradient(90deg,#a8401a,#ffb060)"></i></div><div class="t">Les braises s\'allument…</div>';
  document.body.appendChild(el); const bar = el.querySelector("i"), t0 = performance.now();
  const tick = () => { bar.style.width = Math.round(100 * PAINT_N.done / Math.max(1, n)) + "%";
    if (PAINT_N.done >= n || performance.now() - t0 > 20000) { done(); el.style.transition = "opacity .4s"; el.style.opacity = 0; setTimeout(() => el.remove(), 450); } else requestAnimationFrame(tick); };
  tick();
}
const PAINT_WHITE = {};
function paintWhite(name) { const im = paintImg(name); if (!im) return null; if (!PAINT_WHITE[name]) { const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d"); g.drawImage(im, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#fff4e0"; g.fillRect(0, 0, c.width, c.height); PAINT_WHITE[name] = c; } return PAINT_WHITE[name]; }
// dessine l'image, pieds en (px, py), à l'échelle s (pixels écran par pixel d'image)
function drawPaint(x, name, px, py, s, flip, alpha = 1, img) {
  const im = img || paintImg(name), m = PAINT_META[name]; if (!im || !m) return false;
  x.save(); x.globalAlpha = alpha; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
  x.translate(px, py); if (flip) x.scale(-1, 1);
  x.drawImage(im, -m.ax * s, -m.ay * s, m.w * s, m.h * s); x.restore(); return true;
}
// forgeron peint : armure portée, pose rest / up / hit
const smithPaint = (pose, armor) => "smith_" + (armor != null ? armor : S ? S.equip.armor : 0) + "_" + pose;
const smithPainted = armor => !!paintImg(smithPaint("rest", armor));

// cases iso peintes : atlas tiles_<ambiance> (une rangée de cellules 32×34 du monde ×k), repli sur les pixels tant qu'il n'est pas chargé
function paintTileCell(depth, t, gx, gy, block) {
  const nm = "tiles_" + bIdx(depth), m = PAINT_META[nm]; if (!m || !paintImg(nm)) return -1;
  let c;
  if (block) c = t.t === "ore" ? "ore_" + t.ore : "w" + Math.floor(hash2(gx, gy, depth + 9) * 3);
  else c = t.t === "pit" ? "pit" : t.t === "spikes" ? "sp" + (t.on ? 1 : 0) : t.t === "lava" ? "lv" : t.t === "stairs" ? "st" : t.rubble ? "rb" : "fl" + Math.floor(hash2(gx, gy, depth) * 4);
  return m.cells.indexOf(c);
}
// dessine la cellule : sol ancré au centre du losange (16, 8), bloc au centre de sa base (16, 8 + HW)
function drawTilePaint(x, depth, t, gx, gy, px, py, block, alpha = 1) {
  const i = paintTileCell(depth, t, gx, gy, block); if (i < 0) return false;
  const nm = "tiles_" + bIdx(depth), m = PAINT_META[nm], im = paintImg(nm), w = m.cw / m.k, h = m.h / m.k, oy = block ? 8 + HW : 8;
  x.save(); x.globalAlpha = alpha; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
  x.drawImage(im, i * m.cw, 0, m.cw, m.h, px - 16, py - oy, w, h); x.restore(); return true;
}
