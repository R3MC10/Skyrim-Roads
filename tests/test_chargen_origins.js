// Origins and callings (chargen_origins.js): every race × origin × calling makes a valid hero with the bonuses really applied,
// the free perk is paid by an extra point, it survives save/load, old saves (no origin) still work, and the scene module draws.
const __GAME = process.env.W || require("path").join(__dirname, "../game/");
const fs = require("fs"), vm = require("vm");
const W = __GAME;
const calls = { n: 0 };
const ctx = new Proxy({}, { get: (t, k) => { if (k in t) return t[k]; return (...a) => { calls.n++; for (const v of a) if (typeof v === "number" && !isFinite(v)) throw new Error("NaN in " + String(k)); return { addColorStop() {} }; }; }, set: (t, k, v) => { t[k] = v; return true; } });
const doc = { createElement: () => ({ width: 0, height: 0, style: {}, dataset: {}, getContext: () => ctx, toDataURL: () => "data:image/png;base64,AA" }) };
const c = { calls, console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, document: doc, localStorage: { getItem: () => null, setItem() {} }, devicePixelRatio: 2 };
vm.createContext(require("./browser_vm_fixture")(c));
const files = fs.readFileSync(W + "index.html", "utf8").match(/<script src="([a-z0-9_]+\.js)">/g).map((s) => s.match(/"(.*)"/)[1])
  .filter((f) => !["store.js", "p2pnet.js", "ui.js", "sound.js", "map.js", "backup.js", "skillinfo.js", "chargen.js"].includes(f) && !/^i18n/.test(f));
for (const f of files) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
for (const f of ["chargen.js", "i18n_chargen.js"]) { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c); }
vm.runInContext(`
let n = 0; const ok = (c, m) => { n++; if (!c) throw new Error("FAIL " + m); };
ok(typeof CGORIGIN === "object" && typeof CGSCENE === "object", "modules load");
ok(CGORIGIN.ORDER.length >= 6 && CGORIGIN.ORDER.every((id) => CGORIGIN.ORIGINS[id]), "origins listed");
for (const id of CGORIGIN.ORDER) {
  const o = CGORIGIN.ORIGINS[id];
  ok(o.skills.length === 2 && o.skills.every((k) => D.ALL_SKILLS.includes(k)), "origin skills real " + id);
  ok(o.items.every(([it]) => D.ITEMS[it]), "origin items exist " + id + " " + JSON.stringify(o.items));
  ok(PERKS.BY_ID[o.perk] && PERKS.BY_ID[o.perk].req[0] === 0 && !PERKS.BY_ID[o.perk].needs.length, "origin perk is a first perk with no skill need " + id);
  ok(CGSCENE.KINDS.includes(o.scene), "scene exists " + id);
  ok(o.gold > 0 && o.gold <= 200, "gold sane " + id);
}
for (const id of CGORIGIN.CORDER) { const c = CGORIGIN.CALLINGS[id]; ok(D.PRESETS[c.preset], "preset " + id); ok(c.skills.every((k) => D.ALL_SKILLS.includes(k)), "calling skills " + id); for (const it of c.wear || []) ok(D.ITEMS[it], "wear item " + it); for (const sp of c.spells || []) ok(D.SPELLS[sp], "spell " + sp); }
const custom = ["Alchemy", "Archery", "Speechcraft"];
for (const r of Object.keys(D.RACES)) for (const oid of CGORIGIN.ORDER) for (const cid of CGORIGIN.CORDER) {
  const base = G.newSave("b", "Tess", r), s = CGORIGIN.apply(G.newSave("t", "Tess", r), { origin: oid, calling: cid, custom });
  const O = CGORIGIN.ORIGINS[oid], C = CGORIGIN.CALLINGS[cid], tag = r + "/" + oid + "/" + cid;
  const want = {}; for (const k of O.skills) want[k] = (want[k] || 0) + 5; for (const k of (cid === "custom" ? custom : C.skills)) want[k] = (want[k] || 0) + 5;
  for (const k of D.ALL_SKILLS) ok(s.skills[k].lvl === base.skills[k].lvl + (want[k] || 0), "skill bonus " + tag + " " + k + " " + s.skills[k].lvl + " vs " + base.skills[k].lvl);
  ok(s.gold === O.gold, "gold " + tag);
  ok(s.origin === oid && s.hook === O.hook && s.calling === cid, "flags " + tag);
  ok(PERKS.rank(s, O.perk) === 1 && s.perkGift === 1 && PERKS.pointsLeft(s) === 0, "free perk paid by the gift point " + tag);
  for (const [it] of O.items) ok(s.inv.some((x) => x.item === it), "has " + it + " " + tag);
  ok(JSON.stringify(s.loadouts.Main.rules) === JSON.stringify(D.PRESETS[C.preset].rules), "fight plan " + tag);
  const eq = s.loadouts.Main.equipment;
  for (const [slot, id] of Object.entries(eq)) { const row = s.inv.find((x) => x.id === id); ok(row && D.ITEMS[row.item].slot === slot, "equipped item real " + tag + " " + slot); }
  const w = s.inv.find((x) => x.id === eq.weapon); ok(w, "has a weapon in hand " + tag);
  if (w && D.ITEMS[w.item].hands === 2) ok(!eq.shield, "no shield with a two-hander " + tag);
  if (C.noShield) ok(!eq.shield, "no shield for " + tag);
  for (const it of C.wear || []) ok(s.inv.find((x) => x.id === eq[D.ITEMS[it].slot])?.item === it, "wears " + it + " " + tag);
  if (cid === "ranger") ok(s.inv.some((x) => x.item === "arrow_iron" && x.qty >= 30), "arrows " + tag);
  for (const sp of C.spells || []) ok(s.spells.includes(sp), "spell learned " + tag);
  ok(new Set(s.inv.map((x) => x.id)).size === s.inv.length, "inventory ids unique " + tag);
  // save / load round trip (JSON + migrate) keeps it all
  const back = G.migrate(JSON.parse(JSON.stringify(s)));
  ok(back.origin === oid && back.calling === cid && back.perkGift === 1 && PERKS.rank(back, O.perk) === 1 && PERKS.pointsLeft(back) === 0 && back.gold === O.gold, "save/load " + tag);
  if (cid === "custom") ok(JSON.stringify(back.callingSkills) === JSON.stringify(custom), "custom skills saved " + tag);
}
// custom: cleaned to three real, different skills
ok(JSON.stringify(CGORIGIN.cleanCustom(["Archery", "Archery", "Nope", "Sneak", "Alchemy", "Smithing"])) === JSON.stringify(["Archery", "Sneak", "Alchemy"]), "custom cleaned");
// the free point comes back after a level: level 2 = one point to spend
{ const s = CGORIGIN.apply(G.newSave("lv", "Tess", "nord"), { origin: "hunter", calling: "ranger" }); s.level = 2; ok(PERKS.pointsLeft(s) === 1, "level-up points still right"); }
// an old save (no origin): untouched, no gift, perks as before
{ const s = G.newSave("old", "Ulf", "nord"); delete s.origin; const m = G.migrate(JSON.parse(JSON.stringify(s))); ok(!m.origin && !m.perkGift && PERKS.pointsLeft(m) === 0 && m.gold === D.START_GOLD, "old save fine"); }
// no origin / calling given: apply changes nothing
{ const a = G.newSave("x", "Ulf", "nord"), b = CGORIGIN.apply(G.newSave("x", "Ulf", "nord"), {}); a.created = b.created; a.healthTs = b.healthTs; for (const j of [...a.journal, ...b.journal]) j.t = 0; ok(JSON.stringify(a) === JSON.stringify(b), "empty apply is a no-op"); }
// the preview save is cached and wears the calling's gear
{ const p = CGORIGIN.preview("nord", "college", "mage"), p2 = CGORIGIN.preview("nord", "college", "mage"); ok(p === p2, "preview cached"); ok(p.inv.find((x) => x.id === p.loadouts.Main.equipment.chest)?.item === "mage_robes", "preview mage wears robes"); ok(HEROART.lookOf(p).eq, "preview look"); }
// summary: best skills first
{ const s = CGORIGIN.apply(G.newSave("t", "T", "nord"), { origin: "stormcloak", calling: "warrior" }), top = CGORIGIN.summary(s, 3); ok(top[0][0] === "Two-Handed" && top[0][1] === 30, "summary top " + JSON.stringify(top)); }
// the scene draws every kind (fake canvas) without throwing
for (const k of CGSCENE.KINDS) { const c = document.createElement("canvas"); c.isConnected = true; c.getBoundingClientRect = () => ({ width: 400, height: 300 }); ok(CGSCENE.draw(c, k, { t: 1, par: 0.3, banner: "#2d4a78", vis: 0.6 }) === true, "scene draws " + k); ok(typeof CGSCENE.thumb(k) === "string", "thumb " + k); }
// [chargenstart] prisoner start: rags only, belongings packed, handed back whole and worn again
for (const oid of CGORIGIN.ORDER) for (const cid of ["warrior", "mage", "ranger"]) {
  const ref = CGORIGIN.apply(G.newSave("k", "Tess", "nord"), { origin: oid, calling: cid });
  const s = CGORIGIN.apply(G.newSave("k", "Tess", "nord"), { origin: oid, calling: cid }); s.location = "Riverwood";
  const gold = s.gold, nInv = s.inv.reduce((a, r) => a + (r.qty || 1), 0), wornRef = JSON.stringify(Object.entries(ref.loadouts.Main.equipment).map(([k, id]) => [k, ref.inv.find((x) => x.id === id)?.item]).sort());
  CGORIGIN.prison(s);
  const eq = s.loadouts.Main.equipment;
  ok(s.gold === 0 && s.inv.length === 1 && s.inv[0].item === "prisoner_rags" && Object.keys(eq).length === 1 && s.inv.find((x) => x.id === eq.chest)?.item === "prisoner_rags", "prisoner start in rags " + oid + "/" + cid);
  ok(!CGORIGIN.kitDue(s), "kit not due at the start " + oid);
  const back = JSON.parse(JSON.stringify(s)); ok(back.startKit && back.startKit.gold === gold, "kit saved " + oid);
  s.location = "Whiterun"; ok(CGORIGIN.kitDue(s), "kit due elsewhere " + oid);
  const r = CGORIGIN.giveKit(s); ok(r && !s.startKit && s.gold === gold, "gold back " + oid);
  ok(s.inv.reduce((a, x) => a + (x.qty || 1), 0) === nInv + 1, "all things back (+rags) " + oid + "/" + cid);
  const worn = JSON.stringify(Object.entries(s.loadouts.Main.equipment).map(([k, id]) => [k, s.inv.find((x) => x.id === id)?.item]).sort());
  ok(worn === wornRef, "same gear worn again " + oid + "/" + cid + " " + worn + " vs " + wornRef);
  ok(CGORIGIN.giveKit(s) === null, "kit only once " + oid);
}
{ const s = CGORIGIN.prison(CGORIGIN.apply(G.newSave("k", "T", "nord"), { origin: "hunter", calling: "ranger" })); s.location = "Riverwood"; s.trip = { status: "event" }; ok(CGORIGIN.kitDue(s), "kit due when the road throws something at you"); }
ok(HEROART.lookOf(CGORIGIN.prison(G.newSave("r", "T", "nord"))), "rags look draws");
// [chargenstart] presets: real races, origins, callings, stones
ok(CGORIGIN.PRESETS.length >= 6 && CGORIGIN.PRESETS.length <= 8, "6-8 presets");
for (const p of CGORIGIN.PRESETS) ok(D.RACES[p.race] && CGORIGIN.ORIGINS[p.origin] && CGORIGIN.CALLINGS[p.calling] && (!p.stone || POWERS.STONES[p.stone]), "preset valid " + p.id);
console.log("chargen origins ok · " + n + " checks");
`, c);
