// Vérifie des points de règles précis.  node test/rules.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const code = ["00_util", "01_data", "02_game"].map(f => fs.readFileSync(path.join(__dirname, "../src/" + f + ".js"), "utf8")).join("\n");
new Function("assert", code + `
const ok = (n, f) => { f(); console.log("ok  " + n); };
// étage vide, héros au centre
function room(wpn = "marteau", o = {}) {
  S = newSave(); S.weapons[wpn] = { tier: 0, q: 1 }; S.equip.wpn = wpn; S.equip.rune = o.rune || null; S.pet = o.pet || null; RNG = mkRng(4); startRun();
  const B = S.run.board; for (const r of B.tiles) for (let x = 0; x < COLS; x++) r[x] = { t: "floor" };
  B.units = B.units.filter(u => u.side !== "e"); const h = hero(B); h.x = 2; h.y = 4; return [B, h];
}
const foe = (B, k, x, y, o = {}) => addUnit(B, Object.assign(mkFoe(k, x, y, 1), o));
const boss = (B, id, x, y, hp = 30) => addUnit(B, { kind: "boss", side: "e", boss: id, x, y, hp, dmg: 2, n: 0 });
ok("mourir sur des piques arrête la descente", () => { const [B, h] = room(); foe(B, "golem", 0, 0); h.hp = 1; B.tiles[3][2] = { t: "spikes", on: true }; heroMove(B, 2, 3); assert.equal(B.phase, "dead"); });
ok("mourir dans l'explosion d'une spore qu'on tue, même avec la lame qui soigne", () => { const [B, h] = room("epee"); h.hp = 1; foe(B, "gelee", 2, 3); heroAttack(B, 2, 3); assert.equal(h.hp, 0); assert.equal(B.phase, "dead"); assert(!B.cleared); });
ok("rune d'écho + marteau : les deux coups portent", () => { const [B] = room("marteau", { rune: "echo" }); const g = foe(B, "golem", 2, 3, { hp: 20 }); heroAttack(B, 2, 3); assert.equal(g.hp, 16); assert.equal(g.y, 2); });
ok("la faux frappe un filon voisin", () => { const [B] = room("faux"); foe(B, "golem", 0, 0); B.tiles[3][2] = { t: "ore", ore: "fer", n: 2 }; heroAttack(B, 2, 3); assert.equal(S.run.loot.fer, 2); });
ok("un gardien ne peut pas être repoussé deux tours de suite", () => { const [B, h] = room(); const b = boss(B, "contremaitre", 2, 3); planAll(B); heroAttack(B, 2, 3); assert.equal(b.y, 2); assert.equal(b.intent, null); endPlayerTurn(B); h.hp = 6; h.x = b.x; h.y = b.y + 1; const y = b.y; heroAttack(B, b.x, b.y); assert.equal(b.y, y); assert(b.intent); });
ok("ni étourdi deux tours de suite", () => { const [B, h] = room("fleau"); const b = boss(B, "contremaitre", 2, 3); planAll(B); heroAttack(B, 2, 3); assert(b.st.stun); endPlayerTurn(B); h.x = b.x; h.y = b.y + 1; heroAttack(B, b.x, b.y); assert(!b.st.stun); });
ok("une spore repoussée explose à sa nouvelle place", () => { const [B, h] = room(); const g = foe(B, "gelee", 2, 3, { hp: 9, fuse: 1 }); g.n = 1; planAll(B); assert.equal(g.intent.type, "bomb"); heroAttack(B, 2, 3); assert.equal(g.y, 2); endPlayerTurn(B); assert.equal(g.hp, 0); assert.equal(h.hp, 6); });
ok("changement de phase pendant le tour ennemi : pas de coup surprise", () => { const [B, h] = room("marteau", { pet: "loup" }); const p = addUnit(B, { kind: "pet", side: "p", pet: "loup", x: 1, y: 3, hp: 3, n: 0 }); B.units = B.units.filter(u => u.kind !== "pet" || u === p); boss(B, "dragon", 2, 3, 20).hp = 11; const d = foes(B)[0]; h.x = 4; h.y = 6; planAll(B); const seen = new Set(d.intent.tiles.map(String)); const ev = endPlayerTurn(B); assert(d.phase2); assert(!ev.some(e => e.k === "eatk")); });
ok("campement : soin et faveurs valent dès l'étage suivant", () => { const [B, h] = room(); S.run.hp = h.hp = 2; campHeal(); assert.equal(h.hp, 4); takeBoon("coeur"); assert.equal(h.hp, 8); assert.equal(h.hpMax, 8); const mv = B.mv; takeBoon("leger"); assert.equal(B.mv, mv + 1); takeBoon("pierre"); assert.equal(B.blocks, 1); });
ok("la jauge du forgeron garde son vrai maximum d'un étage à l'autre", () => { const [B, h] = room(); h.hp = 3; nextFloor(); assert.equal(hero(S.run.board).hp, 3); assert.equal(hero(S.run.board).hpMax, 6); });
ok("une potion n'est pas gâchée à pleine santé", () => { const [B] = room(); assert.equal(usePotion(B), null); assert.equal(S.run.potions, 1); });
ok("ascenseur : départs sous chaque gardien vaincu", () => { S = newSave(); S.bossDepth = 10; assert.deepEqual(startDepths(), [1]); S.up.raccourci = 1; assert.deepEqual(startDepths(), [1, 6, 11]); assert.equal(startRun(0, 6).depth, 6); assert.equal(startRun(dailySeed()).depth, 1); });
ok("le défi ne débloque pas de fausse arme", () => { S = newSave(); startDaily(); assert(!achReady().some(a => a.g === "arme" && a.who !== "marteau")); });
`)(assert);
