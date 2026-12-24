/* ═══════════════════════ La mine : la grille, les tours, les animations ═══════════════════════ */
const MV = { vis: {}, fx: [], txt: [], busy: false, shake: 0, flash: 0, banner: null, sel: null, lay: null };
const mwait = ms => new Promise(r => setTimeout(r, ms * (S && S.opts.fast ? .5 : 1)));
// mise en page : un monde en pixels agrandi d'un facteur entier (kd pixels d'écran par pixel)
function mlayout() {
  const sw = sidePanelW(), topH = ($("#top").offsetHeight || 60), botH = sw ? 0 : ($("#bot").offsetHeight || 130), dpr = SC.dpr;
  const Wd = (SC.w - sw) * dpr, Hd = SC.h * dpr, avD = Math.max(100, (SC.h - topH - botH) * dpr);
  const BW = (COLS + ROWS) * 16 + 2, BH = (COLS + ROWS) * 8 + 50;
  // sur téléphone, la largeur limite : on rapproche la caméra (elle suit le forgeron, on peut la faire glisser)
  const kw = Wd / BW, kh = avD / BH, narrow = kw < kh * .98, zoom = narrow && S.opts.zoom !== 0 ? Math.min(1.28, kh / kw) : 1;
  let kd = Math.min(kw, kh) * zoom; kd = kd >= 5 ? Math.floor(kd) : Math.max(1, Math.floor(kd * 4) / 4);
  const wW = Wd / kd, wH = Hd / kd, top = topH * dpr / kd, av = avD / kd, fullW = SC.w * dpr / kd;
  const old = MV.lay || {};
  MV.lay = { kd, wW: fullW, viewW: wW, wH, top, av, BH, zoomed: zoom > 1, narrow, OX: Math.round(wW / 2 + (ROWS - COLS) * 8), OY: Math.round(top + (av - BH) / 2 + 38), camX: old.camX || 0, camY: old.camY || 0 };
  if (!MV.pan) MV.pan = [0, 0];
}
// caméra : centrée sur le forgeron, bornée au plateau
function camTarget() {
  const L = MV.lay, B = S.run.board, h = hero(B); if (!L.zoomed) return [0, 0];
  const v = h && MV.vis[h.id]; let [hx, hy] = v ? wpos(v.gx, v.gy) : wpos(2, ROWS - 1);
  // on cadre entre le forgeron et les monstres, pour garder la menace en vue
  const F = foes(B); if (F.length && !B.cleared) { let ax = 0, ay = 0; for (const e of F) { const [a, b] = wpos(e.x, e.y); ax += a; ay += b; } hx = hx * .5 + ax / F.length * .5; hy = hy * .5 + ay / F.length * .5; }
  const cx0 = L.OX + (COLS - ROWS) * 8, cy0 = L.OY + 48, mx = Math.max(0, (COLS + ROWS) * 16 / 2 + 8 - L.viewW / 2), my = Math.max(0, (L.BH - L.av) / 2 + 6);
  return [clamp(hx - cx0 + MV.pan[0], -mx, mx), clamp(hy - 10 - cy0 + MV.pan[1], -my, my)];
}
// centre d'une case (au sol), en pixels du monde
const wpos = (gx, gy) => [MV.lay.OX + (gx - gy) * 16, MV.lay.OY + (gx + gy) * 8 + 8];
const toCss = (wx, wy) => [(wx - MV.lay.camX) * MV.lay.kd / SC.dpr, (wy - MV.lay.camY) * MV.lay.kd / SC.dpr];
const toWorld = (px, py) => [px * SC.dpr / MV.lay.kd + MV.lay.camX, py * SC.dpr / MV.lay.kd + MV.lay.camY];
function visOf(u) { let v = MV.vis[u.id]; if (!v) { v = MV.vis[u.id] = { gx: u.x, gy: u.y, tgx: u.x, tgy: u.y, a: 0, flash: 0, pose: "idle", pt: 0, off: [0, 0], face: u.side === "e" ? -1 : 1 }; } return v; }
const vpos = v => { const [a, b] = wpos(v.gx, v.gy); return [a + v.off[0], b + v.off[1]]; };
function syncVis(B, snap) { for (const u of B.units) { const v = visOf(u); v.tgx = u.x; v.tgy = u.y; if (snap) { v.gx = u.x; v.gy = u.y; } } }
const scrDir = (dx, dy) => sgn(dx - dy);
SCREENS.mine = {
  top: () => { const run = S.run, B = run.board, h = hero(B), mx = runHpMax(); return `${run.daily ? `<span class="pill" style="color:#c49cff">${ico("daily", "#c49cff")}Défi</span>` : ""}<span class="pill">${ico("map", "#e8c878")}<b>${run.depth}</b></span><span class="life ${h.hp <= mx / 3 ? "low" : ""}" role="img" aria-label="${h.hp} points de vie sur ${mx}"><i style="width:${Math.round(100 * Math.max(0, h.hp) / mx)}%"></i><b>${ico("heart", "#ffe0d0")}${Math.max(0, h.hp)}<small>/${mx}</small></b></span><span class="grow"></span><span class="loot">${oreChips(run.loot)}</span><button class="btn ghost icon" data-a="mPause" aria-label="Pause">${ico("pause")}</button>`; },
  bot: () => { const run = S.run, B = run.board; const hint = MV.hint || defaultHint(B); return `<p class="hint">${hint}</p><div class="row w"><button class="btn ${run.potions && (hero(B).hp < runHpMax() || hero(B).st.web) ? "" : "off"}" data-a="mPotion">${ico("potion", "#ff6a5a")}Potion ×${run.potions}</button><button class="btn ${B.cleared || B.phase !== "player" ? "off" : ""} ${B.phase === "player" && !B.cleared && !canStrike(B) && !canMove(B) ? "call" : ""}" data-a="mEnd">${ico("skip")}Fin du tour</button></div>`; },
  scene: () => drawMine,
  mount: () => { MV.vis = {}; MV.fx = []; MV.txt = []; MV.busy = false; MV.hint = null; mlayout(); syncVis(S.run.board, true); for (const u of S.run.board.units) visOf(u).a = 1; SC.tap = mineTap; SC.long = mineLong; SC.drag = mineDrag; MV.pan = [0, 0]; refreshBars(); musicPlay(S.run.board.boss ? "boss" : "b" + bIdx(S.run.depth)); floorIntro(); },
  resize: () => { mlayout(); syncVis(S.run.board, true); },
};
const canMove = B => !hero(B).st.web && B.mv > 0 && reachable(B, hero(B), B.mv).size > 0;
const canStrike = B => B.atk > 0 && weaponTargets(B, hero(B)).length > 0;
function defaultHint(B) {
  if (B.cleared) return "Étage nettoyé : touchez <b>l'escalier</b> pour descendre.";
  const h = hero(B), mv = canMove(B), at = canStrike(B), d = B.phase === "player" ? dangerMap(B).get(key(h.x, h.y)) || 0 : 0;
  const risk = d ? ` <span class="risk">Ici, vous risquez −${d} PV.</span>` : "";
  if (h.st.web) return "<b>Englué</b> : impossible de bouger ce tour-ci." + (at ? " Vous pouvez <b>frapper</b>." : "") + risk;
  if (mv && at) return "<b>Bougez</b> et <b>frappez</b>, dans l'ordre de votre choix." + risk;
  if (at) return "Vous pouvez encore <b>frapper</b>." + risk;
  if (mv) return (B.atk > 0 ? "Personne à portée : <b>bougez</b>." : "Vous pouvez encore <b>bouger</b>.") + risk;
  return "Buvez une <b>potion</b> ou terminez le tour." + risk;
}
async function floorIntro() {
  const B = S.run.board;
  MV.banner = { title: B.boss ? BOSSES[(B.depth / 5 - 1) % BOSSES.length].n : "Profondeur " + S.run.depth, sub: B.boss ? "Gardien de la mine" : S.run.depth === 1 ? "La mine maudite" : "", t: 0, life: B.boss ? 2 : 1.2 };
  if (S.run.depth === 1 && !S.tuto.mine) { S.tuto.mine = 1; setTimeout(() => toast("Touchez une case lumineuse pour avancer."), 900); }
}
// le bloc (mur, filon) dessiné à l'écran contient-il ce point ?
function blockHit(gx, gy, wx, wy) { const [cx2, cy2] = wpos(gx, gy); const inD = (a, b) => Math.abs(wx - a) / 16 + Math.abs(wy - b) / 8 <= 1; return inD(cx2, cy2 - HW) || inD(cx2, cy2) || (Math.abs(wx - cx2) <= 16 && wy >= cy2 - HW && wy <= cy2); }
function tileFromXY(px, py) {
  const B = S.run.board, h = hero(B), L = MV.lay, [wx, wy] = toWorld(px, py);
  const R = h && !h.st.web ? reachable(B, h, B.mv) : new Map(), T = h && B.atk > 0 ? weaponTargets(B, h) : [];
  const isT = (x, y) => T.some(t => t.x === x && t.y === y), useful = (x, y) => R.has(key(x, y)) || isT(x, y) || unitAtXY(B, x, y) || tileAt(B, x, y).t === "stairs";
  // 1) une silhouette qu'on peut frapper
  let best = null, bd = -1, info = null, id = -1;
  for (const u of B.units) { if (u.hp <= 0) continue; const [ux, uy] = wpos(u.x, u.y), hgt = u.kind === "boss" ? 44 : 26; if (Math.abs(wx - ux) <= 9 && wy <= uy + 4 && wy >= uy - hgt) { if (isT(u.x, u.y) && u.x + u.y > bd) { bd = u.x + u.y; best = [u.x, u.y]; } if (u.x + u.y > id) { id = u.x + u.y; info = [u.x, u.y]; } } }
  if (best) return best;
  // un filon à frapper, touché sur son dessus, reste prioritaire
  for (const t of T) if (t.mine) { const [cx2, cy2] = wpos(t.x, t.y); if (Math.abs(wx - cx2) / 16 + Math.abs(wy - cy2 + HW) / 8 <= 1) return [t.x, t.y]; }
  // 2) la case au sol, même cachée derrière un décor ou une silhouette, si on peut y faire quelque chose
  const a = (wx - L.OX) / 32, b = (wy - L.OY) / 16, gx = Math.floor(a + b), gy = Math.floor(b - a), g = inB(gx, gy) ? [gx, gy] : null;
  if (g && !solid(tileAt(B, gx, gy)) && (R.has(key(gx, gy)) || isT(gx, gy) || tileAt(B, gx, gy).t === "stairs")) return g;
  if (info) return info;
  if (g && !solid(tileAt(B, gx, gy)) && useful(gx, gy)) return g;
  // 3) un bloc en relief (filon à frapper, ou simple mur)
  let blk = null; bd = -1;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (solid(B.tiles[y][x]) && blockHit(x, y, wx, wy)) { const sc = (T.some(t => t.x === x && t.y === y) ? 100 : 0) + x + y; if (sc > bd) { bd = sc; blk = [x, y]; } }
  if (blk && bd >= 100) return blk;
  if (g && !solid(tileAt(B, gx, gy))) return g;
  return blk || g;
}
function mineDrag(dx, dy) { const L = MV.lay; if (!L || !L.zoomed) return; MV.pan[0] -= dx * SC.dpr / L.kd; MV.pan[1] -= dy * SC.dpr / L.kd; }
ACT.mZoom = () => { S.opts.zoom = S.opts.zoom === 0 ? 1 : 0; saveF(); MV.pan = [0, 0]; mlayout(); ACT.mPause(); };
async function mineTap(px, py) {
  const B = S.run.board; if (MV.busy || B.phase !== "player") return;
  const g = tileFromXY(px, py); if (!g) return; const [x, y] = g, h = hero(B);
  const tg = weaponTargets(B, h).find(t => t.x === x && t.y === y);
  let ev = null;
  if (tg && B.atk > 0) ev = heroAttack(B, x, y);
  else if (!h.st.web && reachable(B, h, B.mv).has(key(x, y))) ev = heroMove(B, x, y);
  else { const u = unitAtXY(B, x, y); if (u && u.side === "e") unitCard(u); else if (u && u.kind === "pet") toast(`<b>${PETS[u.pet].n}</b> · ${u.hp} PV`); else tileInfo(x, y); return; }
  if (!ev) return;
  MV.pan = [0, 0]; MV.busy = true; await play(ev); MV.busy = false;
  afterAction();
}
async function afterAction() {
  const B = S.run.board;
  if (B.descend) return floorDone();
  refreshBars(); saveF(); achCheck();
  if (B.phase === "dead") return runOver(true);
  // plus rien à faire : le tour se termine seul, sauf si une potion serait la bienvenue
  const h = hero(B), thirsty = S.run.potions > 0 && h.hp <= runHpMax() / 2;
  if (B.phase === "player" && !B.cleared && !canMove(B) && !canStrike(B) && !thirsty) { MV.busy = true; await mwait(220); MV.busy = false; if (S.run && S.run.board === B) doEndTurn(); }
}
async function doEndTurn() {
  const B = S.run.board; if (MV.busy || B.phase !== "player" || B.cleared) return;
  MV.busy = true; refreshBars();
  const ev = endPlayerTurn(B);
  await play(ev);
  MV.busy = false; refreshBars(); saveF();
  if (B.phase === "dead") return runOver(true);
}
ACT.mEnd = () => doEndTurn();
// ── fiches : appui long sur une unité ou une case ──
function intentText(u) {
  if (u.st.stun) return "Étourdi : il ne fera rien ce tour-ci.";
  if (u.under) return "Sous terre : il va jaillir près de vous.";
  const I = u.intent; if (!I) return u.kind === "foe" && MONSTERS[u.foe].slow && u.n % 2 === 1 ? "Reprend son souffle (il agit un tour sur deux)." : "Se rapproche pour attaquer.";
  if (I.type === "threat" && u.foe && MONSTERS[u.foe].phase && u.n % 2 === 0) return "Va devenir intangible : il ne frappera pas au prochain tour.";
  const d = I.dmg ? ` (${I.dmg} dégât${I.dmg > 1 ? "s" : ""})` : "";
  return { threat: `Frappe dès qu'il arrive à votre contact${d}. Sa zone de menace est en rouge pâle.`, shot: `Tire en ligne droite${d} sur les cases en rouge.`, web: `Crache une toile${d} : touché, vous ne pourrez plus bouger au tour suivant.`, summon: "Prépare une invocation.", fuse: `Explose dans ${I.fuse} tour${I.fuse > 1 ? "s" : ""}, sur 3×3 cases.`, bomb: `Explose maintenant sur 3×3 cases${d}.`, slam: `Coup de masse sur les cases en rouge${d}.`, burrow: "S'enfouit sous terre.", emerge: `Jaillit sous vos pieds${d} : quittez les cases rouges.`, fire: `Souffle du feu sur les cases en rouge${d}.`, melee: `Frappe tout autour de lui${d}.` }[I.type] || "Prépare un coup.";
}
function unitCard(u) {
  const boss = u.kind === "boss", M = boss ? BOSSES.find(b => b.id === u.boss) : MONSTERS[u.foe], art = M.art, id = boss ? u.boss : u.foe, kills = (S.bestiary || {})[id] || 0;
  const st = [u.st.stun && "étourdi", u.st.brace && "inébranlable (ni recul ni étourdissement)", u.st.mark && "marqué (+1 dégât reçu)", u.st.phased && "intangible", u.st.burn && "brûle", u.phase2 && "enragé", u.under && "sous terre"].filter(Boolean);
  sfx("open");
  sheet(`<div class="card-foe"><canvas data-cv="foe:${art}" width="${boss ? 180 : 132}" height="${boss ? 168 : 132}" class="px portrait"></canvas><div class="grow"><h2 style="margin:0">${M.n}</h2><p class="small dim" style="margin:2px 0 8px">${boss ? "Gardien de la mine" : "Profondeur " + (M.from || 1) + " et plus"}${kills ? ` · ${kills} terrassé${kills > 1 ? "s" : ""}` : ""}</p>
    <div class="hpbar"><i style="width:${Math.round(100 * u.hp / u.hpMax)}%"></i><span>${u.hp} / ${u.hpMax} PV</span></div>
    <p class="small" style="margin:8px 0 0">${ico("swords", "#ff8a6a")} <b>${u.dmg}</b> dégât${u.dmg > 1 ? "s" : ""} par coup${!boss && M.fly ? " · vole" : ""}${!boss && M.move ? ` · ${M.move} case${M.move > 1 ? "s" : ""}/tour` : ""}</p></div></div>
    <div class="intent"><b>Prochaine action</b><br>${intentText(u)}</div>${st.length ? `<p class="small" style="color:var(--ember2)">État : ${st.join(", ")}</p>` : ""}<p class="lore">${M.d}</p>`, { mount: paintMarks });
}
const TILE_INFO = { ore: "Un filon : placez-vous à côté et frappez-le pour récolter du minerai.", spikes: "Des piques : elles sortent un tour sur deux et blessent d'1 PV.", lava: "De la lave : infranchissable à pied. Un monstre poussé dedans subit 3 dégâts.", pit: "Un gouffre : on ne peut pas y marcher. Un monstre poussé dedans y tombe.", stairs: "L'escalier vers la profondeur suivante.", wall: "La roche : elle bloque le passage et les tirs." };
function tileInfo(x, y) { const t = tileAt(S.run.board, x, y); const k = t.t === "spikes" ? "spikes" : t.t; if (TILE_INFO[k]) toast(TILE_INFO[k] + (t.t === "spikes" ? (t.on ? " <b>Sorties</b> en ce moment." : " <b>Rentrées</b> en ce moment.") : "")); }
function mineLong(px, py) {
  const B = S.run.board; if (!B) return; const g = tileFromXY(px, py); if (!g) return;
  const u = unitAtXY(B, g[0], g[1]) || B.units.find(v => v.under && v.hp > 0 && v.x === g[0] && v.y === g[1]);
  if (u && u.side === "e") return unitCard(u);
  if (u && u.kind === "pet") { const P = PETS[u.pet]; return sheet(`<div class="card-foe"><canvas data-cv="pet:${u.pet}" width="132" height="110" class="px portrait"></canvas><div class="grow"><h2 style="margin:0">${P.n}</h2><div class="hpbar" style="margin-top:8px"><i style="width:${Math.round(100 * u.hp / u.hpMax)}%;background:#7ad07a"></i><span>${u.hp} / ${u.hpMax} PV</span></div><p class="small">${P.d}</p></div></div>`, { mount: paintMarks }); }
  if (u && u.kind === "hero") return toast(`<b>Le forgeron</b> · ${u.hp}/${runHpMax()} PV · ${heroDmg(S.run)} dégâts · ${WEAPONS[S.equip.wpn].n}`);
  tileInfo(g[0], g[1]);
}
ACT.mPotion = async () => { const B = S.run.board; if (MV.busy) return; const ev = usePotion(B); if (!ev) return; MV.busy = true; await play(ev); MV.busy = false; afterAction(); };
// ── animations ──
const ORE_TXT = { fer: "Fer", argent: "Argent", ame: "Âme" };
function pop(x, y, text, col, big) { MV.txt.push({ x, y, text, col, big, t: 0, life: big ? 1.4 : 1 }); }
function sparks(x, y, col, n = 12, sp = 55) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = sp * (.3 + Math.random()); MV.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, g: 120, col, t: 0, life: .45 + Math.random() * .4, sz: Math.random() < .3 ? 2 : 1 }); } }
function U(id) { return S.run.board.units.find(u => u.id === id); }
async function play(ev) {
  for (const e of ev) {
    const u = e.id != null ? U(e.id) : null, v = u ? visOf(u) : null, P = v ? vpos(v) : null;
    switch (e.k) {
      case "move": if (v) { v.face = scrDir(e.to[0] - e.from[0], e.to[1] - e.from[1]) || v.face; v.tgx = e.to[0]; v.tgy = e.to[1]; if (u.kind === "hero") sfx("step"); await mwait(u.kind === "hero" ? 160 : 110); } break;
      case "atk": case "patk": case "eatk": {
        if (!v) break;
        const to = e.to || (e.tiles && e.tiles[0]); if (to) v.face = scrDir(to[0] - u.x, to[1] - u.y) || v.face;
        v.pose = "strike"; v.pt = .35;
        if (e.tiles) for (const [a, b] of e.tiles) MV.fx.push({ tile: [a, b], col: e.k === "eatk" ? "#ff3a2a" : "#ffb060", t: 0, life: .35 });
        if (to) { const [tx, ty] = wpos(to[0], to[1]), [fx, fy] = wpos(u.x, u.y), dx = tx - fx, dy = ty - fy, L = Math.hypot(dx, dy) || 1, r = Math.min(L * .45, 9); v.off = [dx / L * r, dy / L * r]; }
        if (e.kind === "shot" || e.kind === "web" || (u.kind === "hero" && WEAPONS[S.equip.wpn].shot)) { const [tx, ty] = wpos(to[0], to[1]); MV.fx.push({ proj: 1, x0: P[0], y0: P[1] - 14, x1: tx, y1: ty - 12, col: e.kind === "web" ? "#e8e8e0" : "#ffd08a", t: 0, life: .18 }); sfx(u.kind === "hero" ? "w_arbalete" : "shoot"); }
        else if (e.kind === "fire") { sfx("fire"); MV.flash = .3; }
        else if (e.kind === "slam" || e.kind === "emerge") { sfx("heavy"); MV.shake = .3; }
        else sfx(u.kind === "hero" ? "w_" + S.equip.wpn : u.kind === "pet" ? "p_" + u.pet : "hit");
        await mwait(e.k === "eatk" ? 170 : 130); break;
      }
      case "hit": if (v) { v.flash = 1; v.pose = "hurt"; v.pt = .3; sparks(P[0], P[1] - 14, u.side === "e" ? "#ffb060" : "#ff4a3a", 10); pop(P[0], P[1] - 30, "-" + e.dmg, u.side === "h" ? "#ff5a4a" : "#ffe0a0", u.kind === "hero"); if (u.kind === "hero") { MV.shake = .25; MV.flash = .25; refreshBars(); } sfx("hit"); await mwait(90); } break;
      case "die": if (v) { v.dying = 1; sparks(P[0], P[1] - 12, "#6a4a3a", 16, 45); sfx(u.kind === "boss" ? "die" : "hit");
        if (u.kind === "boss") { // le gardien s'effondre en cendres : secousse, vagues de braises et de cendre, titre
          MV.shake = .7; sfx("fall"); pop(P[0], P[1] - 70, "Gardien vaincu", "#ffcf8a", true);
          for (let w = 0; w < 5; w++) { sparks(P[0] + (Math.random() - .5) * 20, P[1] - 10 - w * 9, w % 2 ? "#ff8a3a" : "#8a7a6a", 22, 40 + w * 10); await mwait(260); }
        } else await mwait(180); } break;
      case "push": if (v) { v.tgx = e.to[0]; v.tgy = e.to[1]; pop(P[0], P[1] - 32, "Repoussé", "#ffb060"); await mwait(120); } break;
      case "bump": if (v) { const [a, b] = wpos(u.x + e.dir[0], u.y + e.dir[1]), [c, d] = wpos(u.x, u.y); v.off = [(a - c) * .3, (b - d) * .3]; MV.shake = .15; pop(P[0], P[1] - 36, "Choc !", "#ffb060"); sfx("heavy"); await mwait(90); } break;
      case "mine": { const [x0, y0] = wpos(e.x, e.y); sparks(x0, y0 - 16, ORE_GLOW[e.ore], 22, 70); pop(x0, y0 - 26, `+${e.n} ${ORE_TXT[e.ore]}`, ORE_GLOW[e.ore], true); sfx("mine"); refreshBars(); await mwait(160); break; }
      case "drop": { const [x0, y0] = wpos(e.x, e.y); pop(x0, y0 - 26, `+${e.n} ${ORE_TXT[e.ore]}`, ORE_GLOW[e.ore]); sfx("coin"); refreshBars(); break; }
      case "collapse": { const [x0, y0] = wpos(e.x, e.y); sparks(x0, y0 - 10, "#6a5a4a", 10, 35); break; }
      case "boom": { const [x0, y0] = wpos(e.x, e.y); for (const [a, b] of [[0, 0], ...DIRS8]) MV.fx.push({ tile: [e.x + a, e.y + b], col: "#c8f04a", t: 0, life: .5 }); sparks(x0, y0 - 10, "#c8f04a", 40, 100); MV.shake = .4; sfx("crit"); await mwait(220); break; }
      case "stairs": { const [x0, y0] = wpos(e.x, e.y); sparks(x0, y0 - 6, "#ffb04a", 30, 70); sfx("win"); MV.hint = null; MV.banner = { title: "L'escalier s'ouvre", sub: "", t: 0, life: 1.1 }; await mwait(300); break; }
      case "heal": if (v) { pop(P[0], P[1] - 32, "+" + e.v, "#9fe07a"); sparks(P[0], P[1] - 14, "#9fe07a", 10, 30); refreshBars(); } break;
      case "potion": sfx("heal"); break;
      case "block": if (v) { pop(P[0], P[1] - 32, "Bloqué", "#a0c8ff", true); sfx("forge"); await mwait(120); } break;
      case "stun": if (v) pop(P[0], P[1] - 36, "Étourdi", "#ffd84a"); break;
      case "brace": if (v) { pop(P[0], P[1] - 36, "Inébranlable", "#a0c8ff"); sfx("heavy"); await mwait(120); } break;
      case "web": if (v) pop(P[0], P[1] - 36, "Englué", "#e8e8e0", true); break;
      case "phase": if (v) pop(P[0], P[1] - 32, "Intangible", "#a0c0ff"); break;
      case "spawn": if (v) { v.a = 0; sparks(P[0], P[1] - 8, "#9a6aff", 14, 35); sfx("dark"); await mwait(150); } break;
      case "burrow": if (v) { sparks(P[0], P[1] - 4, "#6a5040", 24, 55); MV.shake = .3; sfx("heavy"); await mwait(200); } break;
      case "emerge": if (v) { v.tgx = v.gx = u.x; v.tgy = v.gy = u.y; const Q = vpos(v); sparks(Q[0], Q[1] - 4, "#6a5040", 30, 75); MV.shake = .4; await mwait(150); } break;
      case "rock": { const [x0, y0] = wpos(e.x, e.y); MV.fx.push({ rockfall: 1, x: x0, y: y0 - 6, t: 0, life: .3 }); sparks(x0, y0 - 6, "#6a5a4a", 14, 45); sfx("heavy"); await mwait(60); break; }
      case "rumble": MV.shake = .3; MV.hint = "La mine gronde : des <b>rochers</b> vont tomber !"; break;
      case "msg": pop(MV.lay.OX + (COLS - ROWS) * 8, MV.lay.OY + 30, e.text, "#ffb060", true); break;
      case "phase2": if (v) { MV.banner = { title: e.text, sub: "Le gardien change de tactique", t: 0, life: 1.6 }; MV.shake = .5; MV.flash = .3; sparks(P[0], P[1] - 20, "#ff7a2a", 40, 90); sfx("ult"); await mwait(650); } break;
      case "pit": { const [x0, y0] = wpos(e.x, e.y); sparks(x0, y0, "#5a4030", 18, 50); MV.shake = .3; sfx("heavy"); await mwait(120); break; }
      case "fall": if (v) { v.off = [0, 8]; pop(P[0], P[1] - 30, "Chute !", "#c8a0ff", true); sfx("fall"); await mwait(200); } break;
      case "petcast": if (v) { sparks(P[0], P[1] - 14, "#ffe8a0", 10, 30); sfx("heal"); } break;
    }
  }
  await mwait(80);
}
// ── fin d'étage ──
async function floorDone() {
  const run = S.run, B = run.board, wasBoss = B.boss, depth = run.depth;
  MV.busy = true; sfx("door");
  MV.banner = { title: "Plus bas…", sub: "", t: 0, life: .9 }; await mwait(650);
  let rune = null; if (wasBoss) rune = bossReward();
  nextFloor();
  const evk = wasBoss ? null : eventFor(depth);
  run.stage = wasBoss ? { k: "gate", rune } : evk ? { k: "event", id: evk } : (run.depth - 1) % 5 === 3 ? campStage() : null;
  saveF(); showStage();
}
// ce qui attend entre deux étages (passage, événement, campement) : enregistré, donc retrouvé si on ferme le jeu
function campStage() { return { k: "camp", ch: campChoices() }; }
function showStage() {
  const run = S.run, st = run.stage; if (!st) return enterFloor();
  if (st.k === "event") return showEvent(st.id);
  if (st.k === "camp") return camp();
  {
    const R = st.rune ? RUNES[st.rune] : null;
    sheet(`<div class="center"><div class="big">Gardien vaincu</div><p class="lore">La mine tremble. Un passage s'ouvre vers la profondeur ${run.depth}.</p>${R ? `<div class="item on" style="text-align:left">${ico(R.ic, "#c49cff", 34)}<div class="grow"><h3 style="margin:0">${R.n}</h3><p class="small dim">${R.d} (à graver à la forge)</p></div></div>` : ""}<p>${run.daily ? "Votre score est acquis. Continuer ne peut que l'augmenter." : `Remonter maintenant, c'est garder <b>tout</b> votre minerai. Tomber plus bas, c'est en perdre ${Math.round((1 - keepShare()) * 100)} %.`}</p>${run.daily ? "" : `<div class="row" style="justify-content:center;margin:8px 0">${oreChips(run.loot, true)}</div>`}<div class="row w"><button class="btn" data-a="goUp">${ico("up")}Remonter</button><button class="btn main" data-a="goOn">Continuer</button></div></div>`, { close: false });
  }
}
// ── événements entre les étages ──
const lootCost = c => `<span class="cost">${Object.keys(c).map(k => `<span class="${S.run.loot[k] >= c[k] ? "" : "no"}" style="color:${S.run.loot[k] >= c[k] ? ORES[k].c : ""}">${ico(ORES[k].ic, ORES[k].c)}${c[k]}</span>`).join("")}</span>`;
function showEvent(id) {
  const E = EVENTS[id]; sfx(id === "autel" ? "dark" : id === "source" ? "holy" : "open");
  sheet(`<h2 class="center">${ico(E.ic, "#ffb060")} ${E.n}</h2><p class="center lore">${E.d}</p>${eventChoices(id).map(c => `<button class="btn ghost boon ${c.ok ? "" : "off"}" data-a="evc" data-v="${id}:${c.k}"><b>${c.n}</b>${c.d}${c.cost ? " · " + lootCost(c.cost) : ""}</button>`).join("")}<p class="small dim center">Le minerai se paie sur celui de la descente.</p>`, { close: false });
}
ACT.evc = v => { const [id, k] = v.split(":"), msg = applyEvent(id, k); if (msg == null) return; S.run.stage = (S.run.depth - 1) % 5 === 3 ? campStage() : null; saveF(); refreshBars(); sfx(k === "leave" ? "click" : "buff");
  if (k === "leave") return afterEvent();
  sheet(`<h2 class="center">${EVENTS[id].n}</h2><p class="center lore">${msg}</p><div class="center"><button class="btn main" data-a="evDone" style="min-width:220px">Continuer</button></div>`, { close: false }); };
ACT.evDone = () => afterEvent();
function afterEvent() { showStage(); }
function enterFloor() { S.run.stage = null; saveF(); MV.busy = false; closeSheet(); go("mine"); }
ACT.goUp = () => { closeSheet(); runOver(false); };
ACT.goOn = () => { S.run.stage = campStage(); saveF(); camp(); };
function camp() {
  const st = S.run.stage, ch = st.ch; if (!st.rested) { st.rested = 1; campHeal(); saveF(); refreshBars(); }
  sheet(`<h2 class="center">${ico("camp", "#ff9a3a")} Campement</h2><p class="center lore">Un feu de mineur, encore tiède. Vous reprenez 2 PV. Une faveur vous attend :</p>${ch.map(k => `<button class="btn ghost boon" data-a="boon" data-v="${k}">${ico(BOONS[k].ic, "#ffb060")} <b>${BOONS[k].n}</b>${BOONS[k].d}</button>`).join("")}`, { close: false });
}
ACT.boon = k => { takeBoon(k); saveF(); sfx("buff"); enterFloor(); };
function runOver(dead) {
  const res = endRun(dead); saveF(); MV.busy = false;
  go("result", res);
}
SCREENS.result = {
  scene: () => (x, t, dt) => drawForgeScene(x, t, dt, { dark: .85, dim: .45 }),
  mid: r => r.daily ? `<div class="title" style="pointer-events:auto;justify-content:center"><div class="big">Défi du jour</div><p class="lore">${r.dead ? `Tombé à la profondeur ${r.depth}.` : `Remonté de la profondeur ${r.depth - 1}.`} ${r.kills} monstres terrassés.</p><div class="score">${r.score}<small>${r.rec ? "nouveau record du jour !" : "record du jour : " + r.best}</small></div>${r.embers ? `<span class="pill" style="color:#ffb060">${ico("ember", "#ff8a3a")}+${r.embers} braises</span>` : `<p class="small dim">Les braises du défi ne se gagnent qu'une fois par jour.</p>`}<div class="row" style="flex-wrap:wrap;justify-content:center"><button class="btn" data-a="dailyShare" data-v="${r.score}|${r.depth}">${ico("swap")}Partager</button><button class="btn main" data-a="toForge" style="min-width:200px">${ico("anvil")}À la forge</button></div></div>` : `<div class="title" style="pointer-events:auto;justify-content:center"><div class="big">${r.dead ? "Vous êtes tombé" : "De retour à la forge"}</div><p class="lore">${r.dead ? `La mine vous a pris à la profondeur ${r.depth}. Des mineurs vous ont remonté, mais une partie du minerai est restée en bas.` : `Vous remontez de la profondeur ${r.depth - 1}, les poches pleines.`}</p><div class="row" style="flex-wrap:wrap;justify-content:center">${oreChips(r.got, true)}<span class="pill" style="color:#ffb060">${ico("ember", "#ff8a3a")}+${r.embers}</span></div>${r.dead && r.lost && Object.values(r.lost).some(v => v) ? `<p class="small dim">Perdu : ${Object.keys(r.lost).filter(k => r.lost[k]).map(k => r.lost[k] + " " + ORE_TXT[k]).join(", ")}</p>` : ""}<p class="small dim">${r.kills} monstres terrassés · record ${S.best}</p><button class="btn main" data-a="toForge" style="min-width:240px">${ico("anvil")}À la forge</button></div>`,
  mount: r => { sfx(r.dead ? "lose" : "win"); musicPlay("bastion"); achCheck(); },
};
ACT.toForge = () => go("forge");
// ── pause : équipement et faveurs de la descente, options, abandon ──
ACT.mPause = () => {
  const run = S.run; if (!run) return; const W = WEAPONS[S.equip.wpn], w = S.weapons[S.equip.wpn], R = S.equip.rune ? RUNES[S.equip.rune] : null;
  const n = {}; for (const b of run.boons) n[b] = (n[b] || 0) + 1;
  const line = (ic, name, d, col = "#ffb060") => `<div class="fav">${ico(ic, col, 24)}<div class="grow"><b>${name}</b><span>${d}</span></div></div>`;
  sheet(`<h2>Pause</h2><p class="center small dim">Profondeur ${run.depth} · ${run.kills} monstre${run.kills > 1 ? "s" : ""} terrassé${run.kills > 1 ? "s" : ""}</p>
    ${line(W.ic, `${W.n} · ${TIERS[w.tier].n}`, `${heroDmg(run)} dégâts. ${W.d}`)}${R ? line(R.ic, R.n, R.d, "#c49cff") : ""}
    ${Object.keys(n).length ? `<h3>Faveurs</h3>${Object.keys(n).map(k => line(BOONS[k].ic, BOONS[k].n + (n[k] > 1 ? ` ×${n[k]}` : ""), BOONS[k].d)).join("")}` : `<p class="small dim center">Aucune faveur pour l'instant : la première vous attend au campement.</p>`}
    <h3>Options</h3>${optRows()}${MV.lay && MV.lay.narrow ? optRow("Vue rapprochée", S.opts.zoom !== 0, "mZoom") : ""}
    <div class="row w" style="margin:14px auto 0"><button class="btn ghost" style="color:var(--bad)" data-a="mQuit">Abandonner</button><button class="btn" data-a="close">Reprendre</button></div>`);
};
ACT.mQuit = () => sheet(`<h2>Abandonner ?</h2><p class="center">${S.run.daily ? "Votre score du défi sera compté tel quel." : `La descente s'arrête ici, comme si vous étiez tombé : vous ne gardez que ${Math.round(keepShare() * 100)} % du minerai.`}</p><div class="row w" style="margin:14px auto 0"><button class="btn" data-a="mPause">Retour</button><button class="btn ghost" style="color:var(--bad)" data-a="mQuitYes">Abandonner</button></div>`);
ACT.mQuitYes = () => { if (MV.busy || !S.run) return; closeSheet(); runOver(true); };
// ── dessin de la mine : monde en pixels, losanges iso, tri par profondeur ──
function unitSprite(u, v) {
  const strike = v.pose === "strike";
  if (u.kind === "hero") return smithPix(smithLook(), strike ? "strike" : v.pose === "hurt" ? "hurt" : "idle");
  if (u.kind === "pet") return petPix(u.pet, strike);
  const art = u.kind === "boss" ? BOSSES.find(b => b.id === u.boss).art : MONSTERS[u.foe].art;
  return foeArt(art, strike, { under: u.under });
}
const paintBase = u => u.kind === "pet" ? "pet_" + u.pet : u.kind === "boss" ? "mon_" + BOSSES.find(b => b.id === u.boss).art : u.kind === "foe" ? "mon_" + MONSTERS[u.foe].art : null;
const WHITE = new Map();
function whiteSpr(c) { let w = WHITE.get(c); if (!w) { w = whiteOf(c); w.ax = c.ax; w.ay = c.ay; WHITE.set(c, w); } return w; }
function drawMine(x, t, dt) {
  const run = S.run; if (!run) return; const B = run.board, L = MV.lay; if (!L) return;
  const k = L.kd; x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false;
  const cave = paintImg("cave_" + bIdx(B.depth));
  if (cave) { // fond de grotte peint : couvre l'écran, centré, légère respiration de la lueur
    // en portrait on garde les parois de roche visibles : l'image peut laisser une bande noire en haut et en bas, fondue
    const cw = L.wW * k, ch = L.wH * k, cs = Math.max(cw / (cave.width * .68), Math.min(ch / cave.height, cw / (cave.width * .5)) * .74), iw = cave.width * cs, ih = cave.height * cs, iy = (ch - ih) / 2;
    x.fillStyle = "#030202"; x.fillRect(0, 0, cw, ch);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(cave, (cw - iw) / 2, iy, iw, ih);
    if (iy > 0) for (const [a, d] of [[iy, 1], [iy + ih, -1]]) { const g = x.createLinearGradient(0, a, 0, a + d * ih * .12); g.addColorStop(0, "#030202"); g.addColorStop(1, "rgba(3,2,2,0)"); x.fillStyle = g; x.fillRect(0, Math.min(a, a + d * ih * .12), cw, ih * .12); }
    x.fillStyle = `rgba(0,0,0,${.18 + Math.sin(t * .7) * .04})`; x.fillRect(0, 0, cw, ch); x.imageSmoothingEnabled = false;
  } else { x.fillStyle = "#030202"; x.fillRect(0, 0, L.wW * k, L.wH * k); }
  let sx = 0, sy = 0; if (MV.shake > 0) { MV.shake -= dt; sx = Math.round((Math.random() - .5) * 5 * MV.shake * 2); sy = Math.round((Math.random() - .5) * 4 * MV.shake * 2); }
  const ct = camTarget(), cf = Math.min(1, dt * 6); L.camX += (ct[0] - L.camX) * cf; L.camY += (ct[1] - L.camY) * cf;
  x.setTransform(k, 0, 0, k, Math.round((sx - L.camX) * k), Math.round((sy - L.camY) * k));
  const hov = SC.mx != null && !MV.busy ? toWorld(SC.mx, SC.my) : null;
  const h = hero(B), frame = Math.floor(t * 4) % 4, pulse = .55 + Math.sin(t * 5) * .25;
  // 1) le sol (dalles), de l'arrière vers l'avant
  const order = []; for (let d = 0; d < COLS + ROWS - 1; d++) for (let gx = 0; gx < COLS; gx++) { const gy = d - gx; if (gy >= 0 && gy < ROWS) order.push([gx, gy]); }
  for (const [gx, gy] of order) { const tl = B.tiles[gy][gx], [px, py] = wpos(gx, gy); const ft = solid(tl) ? { t: "floor" } : tl; drawTilePaint(x, B.depth, ft, gx, gy, px, py, false); }
  // 2) aides de jeu sur le sol
  const playing = B.phase === "player" && !MV.busy;
  const threat = !B.cleared ? threatMap(B) : new Map();
  for (const [k2] of threat) { const [gx, gy] = k2.split(",").map(Number); if (solid(tileAt(B, gx, gy))) continue; const [px, py] = wpos(gx, gy); diaVec(x, "#ff3c1e", "inner", px, py, .15); }
  for (const e of foes(B)) if (e.intent && e.intent.tiles) for (const [gx, gy] of e.intent.tiles) { if (!inB(gx, gy) || solid(tileAt(B, gx, gy))) continue; const [px, py] = wpos(gx, gy); diaVec(x, "#ff2a14", "inner", px, py, .3 + pulse * .25); diaVec(x, "#ff6a4a", "edge", px, py, .7); }
  if (B.rocks) for (const [gx, gy] of B.rocks) { const [px, py] = wpos(gx, gy); diaVec(x, "#000000", "inner", px, py, .35 + pulse * .2); drawIcon(x, "boom", px, py, .3, "rgba(255,180,120,.9)", 1); }
  if (playing && h) {
    // cases accessibles : point doré si l'on y est à l'abri, chiffre rouge = PV risqués en y finissant le tour
    if (!h.st.web && !B.cleared) { const dg = dangerMap(B); for (const [k2] of reachable(B, h, B.mv)) { const [gx, gy] = k2.split(",").map(Number), [px, py] = wpos(gx, gy), d = dg.get(k2) || 0;
      if (d) { x.save(); x.globalAlpha = .75 + pulse * .25; x.font = `700 7.5px ${PIXFONT}`; x.textAlign = "center"; x.lineWidth = 2; x.lineJoin = "round"; x.strokeStyle = "#120402"; x.strokeText("−" + d, px, py + 2.6); x.fillStyle = "#ff9a80"; x.fillText("−" + d, px, py + 2.6); x.restore(); }
      else diaVec(x, "#ffd27a", "dot", px, py, .55 + pulse * .3);
      diaVec(x, "#ffd27a", "edge", px, py, d ? .3 : .4); } }
    if (B.atk > 0) for (const tg of weaponTargets(B, h)) { const [px, py] = wpos(tg.x, tg.y); diaVec(x, "#ff9a3a", "corner", px, py - (solid(tileAt(B, tg.x, tg.y)) ? HW : 0), .7 + pulse * .3); }
  }
  if (B.cleared && B.stairs) { const [px, py] = wpos(B.stairs[0], B.stairs[1]); diaVec(x, "#ffd27a", "edge", px, py, .5 + pulse * .5); }
  for (const f of MV.fx) if (f.tile) { f.t += dt; const q = f.t / f.life; if (q >= 1) { f.done = 1; continue; } const [gx, gy] = f.tile; if (!inB(gx, gy)) continue; const [px, py] = wpos(gx, gy); diaVec(x, f.col, "fill", px, py, .5 * (1 - q)); }
  // 3) blocs et unités triés par profondeur
  const units = B.units.filter(u => (u.hp > 0 || (MV.vis[u.id] && MV.vis[u.id].a > .02)));
  const D = [];
  for (const [gx, gy] of order) { const tl = B.tiles[gy][gx]; if (solid(tl)) D.push([gx + gy + gx * .01, 0, gx, gy, tl]); }
  for (const u of units) { const v = visOf(u); D.push([v.tgx + v.tgy + .5 + v.tgx * .01, 1, u, v]); }
  D.sort((a, b) => a[0] - b[0]);
  // un décor devient transparent sous la souris (ou le doigt), et à moitié s'il cache une unité ou un piège
  const hides = (gx, gy) => [[gx - 1, gy], [gx, gy - 1], [gx - 1, gy - 1]].some(([a, b]) => { if (!inB(a, b)) return false; const t2 = B.tiles[b][a]; return B.units.some(u => u.hp > 0 && u.x === a && u.y === b) || ["spikes", "lava", "pit", "stairs"].includes(t2.t); });
  for (const d of D) {
    if (d[1] !== 0) { drawUnit(x, d[2], d[3], t, dt); continue; }
    const [gx, gy, tl] = [d[2], d[3], d[4]], [px, py] = wpos(gx, gy), over = hov && blockHit(gx, gy, hov[0], hov[1]);
    const al = over ? .14 : hides(gx, gy) ? .6 : 1;
    drawTilePaint(x, B.depth, tl, gx, gy, px, py, true, al);
    if (al < 1) diaVec(x, tl.t === "ore" ? ORE_GLOW[tl.ore] : "#d8c8b0", "edge", px, py - HW, over ? .55 : .25);
  }
  // 4) lumières (lave, filons, escalier, lanterne du forgeron)
  x.save(); x.globalCompositeOperation = "lighter";
  for (const [gx, gy] of order) { const tl = B.tiles[gy][gx], [px, py] = wpos(gx, gy); if (tl.t === "lava") glow(x, px, py, 22, "#ff5a1a", .22 + Math.sin(t * 3 + gx) * .04); if (tl.t === "ore") glow(x, px, py - 16, 14, ORE_GLOW[tl.ore], .16 + Math.sin(t * 2 + gy) * .05); if (tl.t === "stairs") { glow(x, px, py, 18, biomeOf(B.depth).glow, .25 + pulse * .1); } }
  if (h && MV.vis[h.id]) { const P = vpos(MV.vis[h.id]); glow(x, P[0], P[1] - 12, 46, "#ff9a4a", .1); }
  // projectiles et étincelles (pixels)
  for (const f of MV.fx) { if (f.tile) continue; f.t += dt; const q = f.t / f.life; if (q >= 1) { f.done = 1; continue; }
    if (f.proj) { const px = Math.round(lerp(f.x0, f.x1, q)), py = Math.round(lerp(f.y0, f.y1, q)); x.fillStyle = f.col; x.fillRect(px - 1, py, 3, 1); glow(x, px, py, 5, f.col, .8); continue; }
    if (f.rockfall) { const yy = Math.round(f.y - (1 - q) * 40); x.fillStyle = "#8a7a6a"; x.fillRect(f.x - 2, yy - 2, 4, 4); continue; }
    f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; x.globalAlpha = 1 - q; x.fillStyle = f.col; x.fillRect(Math.round(f.x), Math.round(f.y), f.sz, f.sz); x.globalAlpha = 1; }
  x.restore(); MV.fx = MV.fx.filter(f => !f.done);
  // 5) textes, bandeau, voile (en pixels CSS)
  x.setTransform(SC.dpr, 0, 0, SC.dpr, 0, 0);
  const tsz = Math.max(13, k / SC.dpr * 6.5);
  for (const p of MV.txt) { p.t += dt; const q = p.t / p.life; if (q >= 1) { p.done = 1; continue; } const [cx2, cy2] = toCss(p.x + sx, p.y + sy - easeOut(q) * 14), a = q < .75 ? 1 : (1 - q) * 4; x.save(); x.globalAlpha = a; x.font = `700 ${Math.round(tsz * (p.big ? 1.25 : 1))}px ${PIXFONT}`; x.textAlign = "center"; x.lineWidth = 4; x.strokeStyle = "#000"; x.strokeText(p.text, cx2, cy2); x.fillStyle = p.col; x.fillText(p.text, cx2, cy2); x.restore(); }
  MV.txt = MV.txt.filter(p => !p.done);
  if (MV.flash > 0) { x.fillStyle = `rgba(255,60,30,${MV.flash * .3})`; x.fillRect(0, 0, SC.w, SC.h); MV.flash -= dt * 2; }
  const cyB = toCss(0, L.OY + 48)[1];
  if (MV.banner) { const b = MV.banner; b.t += dt; const q = b.t / b.life; if (q >= 1) MV.banner = null; else { const a = q < .15 ? q / .15 : q > .8 ? (1 - q) / .2 : 1, yy = cyB; x.save(); x.globalAlpha = a; x.fillStyle = "rgba(0,0,0,.82)"; x.fillRect(0, yy - 34, SC.w, 62); x.fillStyle = "#5a2a14"; x.fillRect(0, yy - 34, SC.w, 2); x.fillRect(0, yy + 26, SC.w, 2); x.textAlign = "center"; x.font = `700 ${Math.round(Math.min(30, SC.w / 13))}px ${PIXFONT}`; x.fillStyle = "#ffe2b0"; x.shadowColor = "#ff5a1a"; x.shadowBlur = 12; x.fillText(b.title, SC.w / 2, yy + 4); if (b.sub) { x.shadowBlur = 0; x.font = `600 13px ${PIXFONT}`; x.fillStyle = "#ffb060"; x.fillText(b.sub.toUpperCase(), SC.w / 2, yy + 20); } x.restore(); } }
  const vg = x.createRadialGradient(SC.w / 2, cyB, Math.min(SC.w, SC.h) * .35, SC.w / 2, cyB, Math.max(SC.w, SC.h) * .75); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.65)"); x.fillStyle = vg; x.fillRect(0, 0, SC.w, SC.h);
}
function drawIcon(x, name, px, py, s, col, lw = 2) { const p = new Path2D(IC[name] || IC.star); x.save(); x.translate(px - 12 * s, py - 12 * s); x.scale(s, s); x.strokeStyle = col; x.lineWidth = lw / s; x.lineCap = "round"; x.lineJoin = "round"; x.stroke(p); x.restore(); }
function drawUnit(x, u, v, t, dt) {
  const f = Math.min(1, dt * 14);
  v.gx += (v.tgx - v.gx) * f; v.gy += (v.tgy - v.gy) * f;
  v.off = [v.off[0] * Math.pow(.0004, dt), v.off[1] * Math.pow(.0004, dt)];
  if (v.pt > 0) { v.pt -= dt; if (v.pt <= 0) v.pose = "idle"; }
  v.flash = Math.max(0, v.flash - dt * 4);
  if (u.hp <= 0 || v.dying) v.a = Math.max(0, v.a - dt * (u.kind === "boss" ? .55 : 2.2)); else v.a = Math.min(1, v.a + dt * 3);
  const [bx, by] = wpos(v.gx, v.gy), px = Math.round(bx + v.off[0]), py = Math.round(by + v.off[1]);
  // (sprite en pixels supprimé)
  if (u.under) {
    // ver enfoui : seul le tas de gravats de l'illustration dépasse du sol, qui tremble
    const base = paintBase(u), nm = base && base + "_rest", m = nm && PAINT_META[nm];
    if (m && paintImg(nm)) { const s = m.wh / m.ref, hh = m.h * s * .2, j = Math.sin(t * 30) * .6;
      x.save(); x.beginPath(); x.rect(px - 40, py - hh, 80, hh + 6); x.clip(); drawPaint(x, nm, px + j, py + 2, s, false, v.a); x.restore(); }
    // (pas de repli en pixels)
    return;
  }
  const big = u.kind === "boss";
  x.fillStyle = "rgba(0,0,0,.45)"; x.beginPath(); x.ellipse(px, py + 1, big ? 13 : 7, big ? 4 : 2.5, 0, 0, 7); x.fill();
  const B = S.run.board, hh = hero(B);
  let face = v.face; if (u.side === "e" && hh) { const d = scrDir(hh.x - u.x, hh.y - u.y); face = d || face; v.face = face; }
  const fly = (u.kind === "foe" && MONSTERS[u.foe].fly) || u.fly, bob = fly ? Math.round(Math.sin(t * 3 + u.id) * 2) - (u.kind === "boss" ? 10 : 5) : (v.pose === "idle" && Math.sin(t * 2.6 + u.id) > .55 ? -1 : 0);
  const al = v.a * (u.st.phased ? .45 : 1);
  let topY = py + bob - 30;
  if (u.kind === "hero" && smithPainted()) {
    // forgeron peint : marteau levé puis frappe ; petit rebond quand il marche
    const pose = v.pose === "strike" ? (v.pt > .2 ? "up" : "hit") : "rest", nm = smithPaint(pose), s = 36 / 640;
    const walk = Math.hypot(v.tgx - v.gx, v.tgy - v.gy) > .03, wb = walk ? -Math.abs(Math.sin(t * 16)) * 2.2 : 0;
    const flip = face < 0, yy = py + 1 + wb, rot = walk ? Math.sin(t * 16) * .04 : 0;
    x.save(); x.translate(px, yy); x.rotate(rot); if (!walk && pose === "rest") { const br = Math.sin(t * 2) * .016; x.scale(1 - br * .4, 1 + br); }
    drawPaint(x, nm, 0, 0, s, flip, al);
    if (v.flash > 0) drawPaint(x, nm, 0, 0, s, flip, v.flash * .8 * al, paintWhite(nm));
    x.restore(); topY = yy - 36;
  } else if (paintBase(u) && paintImg(paintBase(u) + "_rest")) {
    // monstre, gardien ou compagnon peint : pose d'attaque pendant le coup, arme levée quand un gardien annonce ses cases
    const base = paintBase(u), up = u.kind === "boss" && ((u.intent && u.intent.tiles) || u.fly) && PAINT_META[base + "_up"]; // en vol : ailes ouvertes
    const nm = base + "_" + (v.pose === "strike" || (u.foe === "gelee" && u.fuse <= 1) ? "atk" : up ? "up" : "rest"), m = PAINT_META[nm], s = m.wh / m.ref;
    const yy = py + bob + 1;
    // gardien sans pose « arme levée » : il se cabre (bascule vers l'arrière) pendant qu'il annonce ses cases
    const rear = u.kind === "boss" && u.intent && u.intent.tiles && !up && v.pose !== "strike" ? -.1 - Math.sin(t * 6) * .02 : 0;
    x.save(); x.translate(px, yy); if (rear) { x.rotate(face < 0 ? -rear : rear); x.translate(0, -1.5); }
    if (v.pose !== "strike") { const br = Math.sin(t * (fly ? 5 : 2.2) + u.id * 1.7) * (u.kind === "boss" ? .022 : .028); x.scale(1 - br * .4, 1 + br); x.rotate(Math.sin(t * 1.3 + u.id) * .012); } // respiration, léger balancement
    if (u.kind === "boss" && (u.hp <= 0 || v.dying)) x.filter = `grayscale(${1 - v.a}) brightness(${.35 + .65 * v.a})`; // cendres
    drawPaint(x, nm, 0, 0, s, face < 0, al);
    if (v.flash > 0) drawPaint(x, nm, 0, 0, s, face < 0, v.flash * .8 * al, paintWhite(nm));
    x.restore();
    topY = yy - m.wh;
  } // plus de sprites en pixels : l'illustration peinte arrive avant l'affichage (paintGate)
  if (u.hp <= 0) return;
  // points de vie : jauge forgée sous les pieds (cadre sombre, liseré laiton, crans par PV, lueur de la couleur du camp)
  { const n = u.hpMax, w = Math.min(big ? 34 : 24, 6 + n * 2.6), ty = py + 4.5, hpF = Math.max(0, u.hp) / n, col = u.side === "e" ? ["#ff6a4a", "#a8201a"] : ["#9ff08a", "#2e8a3a"];
    v.hpShow = v.hpShow == null ? hpF : v.hpShow + (hpF - v.hpShow) * Math.min(1, dt * 6);
    const rr = (X, Y, W, H, R) => { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); };
    x.save(); x.globalAlpha *= v.a;
    rr(px - w / 2 - 1.2, ty - 1.2, w + 2.4, 4.4, 1.6); x.fillStyle = "#0a0605"; x.fill(); x.lineWidth = .6; x.strokeStyle = "#8a6a40"; x.stroke();
    if (v.hpShow > hpF) { x.fillStyle = "#f0e0c0"; rr(px - w / 2, ty, w * v.hpShow, 2, .9); x.fill(); } // dégât qui s'efface
    const g = x.createLinearGradient(0, ty, 0, ty + 2); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); x.fillStyle = g;
    if (hpF > 0) { rr(px - w / 2, ty, Math.max(1.4, w * hpF), 2, .9); x.fill(); }
    if (n > 1 && n <= 16) { x.fillStyle = "#0a0605cc"; for (let k = 1; k < n; k++) x.fillRect(px - w / 2 + w * k / n - .25, ty, .5, 2); }
    x.restore(); }
  if (u.side === "e") {
    const top = topY;
    let tag = null; if (u.st.stun) tag = ["stun", "#ffd84a"]; else if (u.st.brace) tag = ["shield", "#a0c8ff"]; else if (u.kind === "foe" && u.foe === "gelee") tag = [String(u.fuse), "#c8f04a"]; else if (u.intent && u.intent.type === "summon") tag = ["skull", "#c49cff"]; else if (u.st.mark) tag = ["mark", "#ff5a5a"];
    const showD = u.intent && u.intent.dmg && (u.intent.tiles || (u.intent.type === "threat" && !(u.foe && MONSTERS[u.foe].phase && u.n % 2 === 0)));
    if (showD || tag) {
      x.save(); x.setTransform(SC.dpr, 0, 0, SC.dpr, 0, 0); const [cx2, cy2] = toCss(px, top - 3), fs = Math.max(11, MV.lay.kd / SC.dpr * 5);
      x.textAlign = "center"; x.font = `700 ${Math.round(fs)}px ${PIXFONT}`; x.lineWidth = 3; x.strokeStyle = "#000";
      if (showD) { x.strokeText("⚔" + u.intent.dmg, cx2, cy2); x.fillStyle = u.intent.tiles ? "#ff7a5a" : "#ffb8a0"; x.fillText("⚔" + u.intent.dmg, cx2, cy2); }
      if (tag) { const ty2 = cy2 - fs * 1.2; if (IC[tag[0]]) drawIcon(x, tag[0], cx2, ty2 - fs * .3, fs / 22, tag[1]); else { x.strokeText(tag[0], cx2, ty2); x.fillStyle = tag[1]; x.fillText(tag[0], cx2, ty2); } }
      x.restore();
    }
  }
}
