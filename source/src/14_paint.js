/* ═══════════════════════ Illustrations peintes (Canva) ═══════════════════════
   Images dans assets/ ; window.PAINT_META (injecté au build) : taille et point d'appui (pieds) de chaque image.
   Tant qu'une image n'est pas chargée, le jeu garde le dessin en pixels. */
const PAINT_META = (HASWIN && window.PAINT_META) || {};
const PAINT = {};
function paintImg(name) {
  if (!HASWIN || !PAINT_META[name]) return null;
  let p = PAINT[name];
  if (!p) { const im = new Image(); p = PAINT[name] = { im, ok: false }; im.onload = () => { p.ok = true; }; im.src = "assets/" + name + ".webp?v=" + (window.ART_V || 1); }
  return p.ok ? p.im : null;
}
function preloadPaint() { for (const k in PAINT_META) paintImg(k); }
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
