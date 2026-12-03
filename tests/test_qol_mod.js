/* The QoL mod: the better world map (mapqol.js) and pouches / bandoliers (pouches.js).
   Map: the key card (every marker with its word, roads vs paths, the four Show toggles) in EN and PL, which places
   each toggle hides, the toggles saved per hero, the view trimmed by them (herbs, ore, rumours, the quest diamond),
   towns heard of but not visited, pin notes (trimmed, capped, kept through a save and load, shared with the party),
   and "Show the way": a road path from you to a pin / place / quest that follows you, comes back if you stray and
   clears when you arrive; map.js draws it (a stub canvas counts the strokes).
   Pouches: tiers add carry weight (best of each kind counts, two kinds stack), sold at general stores and smiths, the
   forge makes them and uses the leather up, Ranger's needs Steel Smithing, the Strapwright perk, a follower's backpack
   grows with one inside and keeps it on a "sell all" errand, EN + PL names and descriptions.
     W=/path/to/game/ node test_qol_mod.js   -> "qol mod ok (N checks)" */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const scripts = fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1));
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RegExp, process, structuredClone };
c.setTimeout = () => 0; c.clearTimeout = () => {};
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
vm.createContext(c);
for (const f of scripts) if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
for (const need of ["mapqol.js", "pouches.js", "i18n_qolmod.js"]) if (!scripts.includes(need)) { console.log("FAIL index.html does not load " + need); process.exit(1); }
const ui = fs.readFileSync(W + "ui.js", "utf8"), mapjs = fs.readFileSync(W + "map.js", "utf8"), pp = fs.readFileSync(W + "placepanel.js", "utf8");

vm.runInContext(`
let pass = 0, fails = 0; const ok = (v, m) => { if (v) pass++; else { fails++; console.log("FAIL " + m); } };
const M = MAPQOL, PO = POUCHES;
const fresh = () => { const s = G.newSave("q" + Math.random(), "Mapper", "nord"); s._test = true; s.inv = []; s.gold = 0; s.level = 10; s.perks = {};
  s.location = null; s.trip = null; s.dungeon = null; [s.x, s.y] = WORLD.places.Riverwood.slice(0, 2); return s; };
const cnt = (s, id) => s.inv.filter((r) => r.item === id).reduce((a, r) => a + r.qty, 0);
const setLang = (l) => { I18N.lang = () => l; };

// ====================================================================== 1. the map key: toggles, categories, the card
{ const s = fresh();
  ok(M.CATS.join() === "quests,shops,gather,dungeons", "four Show toggles");
  ok(M.catOf("Whiterun", "city") === "shops" && M.catOf("Riverwood", "town") === "shops", "cities and towns are Shops");
  const dun = Object.keys(WORLD.places).find((n) => WORLD.places[n][2] === "dungeon" && !(SMITH.MINES || {})[n]);
  ok(M.catOf(dun, "dungeon") === "dungeons" && M.catOf("x", "fort") === "dungeons" && M.catOf("x", "camp") === "dungeons" && M.catOf("x", "lair") === "dungeons", "caves, forts, camps, lairs are Dungeons");
  ok(M.catOf("x", "farm") === "gather" && M.catOf("Embershard Mine", "dungeon") === "gather", "farms and mines are Gathering");
  ok(M.catOf("x", "stone") === null && M.catOf("x", "shrine") === null && M.catOf("x", "landmark") === null, "stones, shrines, landmarks always show");
  ok(M.shows(s, "dungeons") && M.toggle(s, "dungeons") === false && !M.shows(s, "dungeons") && s.mapq.off.dungeons, "a toggle turns a kind off");
  ok(M.toggle(s, "dungeons") === true && M.shows(s, "dungeons"), "...and back on");
  ok(M.toggle(s, "nonsense") === false && !s.mapq.off.nonsense, "unknown toggles are ignored");
  // the card, both languages
  for (const lang of ["en", "pl"]) {
    setLang(lang);
    const h = M.keyHTML(s, { questPos: () => WORLD.places.Whiterun });
    const words = lang === "en" ? ["Map key", "Quests", "Shops", "Gathering", "Dungeons", "City", "Cave or ruin", "Dragon lair", "Standing stone", "Quest target", "Herb", "Animal tracks", "Your pin", "Main road", "Path", "Heard of, not visited", "Show the way to your quest"]
      : ["Legenda mapy", "Zadania", "Sklepy", "Zbieranie", "Lochy", "Miasto", "Jaskinia lub ruiny", "Smocze leże", "Kamień", "Cel zadania", "Zioło", "Tropy zwierząt", "Twoja pinezka", "Główna droga", "Ścieżka", "Znane, nieodwiedzone", "Pokaż drogę do zadania"];
    for (const w of words) ok(h.includes(w), lang + " key has: " + w);
    ok((h.match(/<li/g) || []).length === 21, lang + ": 21 rows in the key (10 places, 8 markers, 3 lines): " + (h.match(/<li/g) || []).length);
    ok((h.match(/data-act="mqf"/g) || []).length === 4 && (h.match(/class="mq-chip on"/g) || []).length === 4, lang + ": four chips, all on");
    ok(/<svg|<img/.test(h) && !/undefined|NaN/.test(h), lang + ": drawn icons, no blanks");
    ok(M.button().includes('id="mqBtn"') && M.button().includes("aria-label"), lang + ": the map button");
  }
  setLang("en");
  M.toggle(s, "gather"); const h2 = M.keyHTML(s, {});
  ok(/class="mq-chip" data-act="mqf" data-id="gather" aria-pressed="false"/.test(h2) && (h2.match(/mq-off/g) || []).length === 4, "an off toggle greys its chip and its 4 key rows (farm, herb, ore, tracks)");
  ok(!h2.includes("Show the way to your quest"), "no quest: no quest button");
}

// ====================================================================== 2. the view: trimmed by the toggles, towns heard of
{ const s = fresh(); M._reset();
  const known = (n) => s.discovered.includes(n) || (["city", "town"].includes(WORLD.places[n][2]) && !WORLD.hidden?.has(n));
  const mk = () => ({ player: [s.x, s.y], herbs: [{ pos: [0.5, 0.5] }], gnodes: [{ pos: [0.5, 0.5] }], herbRange: { pos: [0, 0] }, rumours: [{ pos: [0.4, 0.4] }], tmaps: [{ pos: [0.3, 0.3] }], mask: [0.2, 0.2], quest: [0.6, 0.6] });
  let v = M.decorate(mk(), s, { known });
  ok(v.qol && v.herbs.length === 1 && v.gnodes.length === 1 && v.quest && v.rumours.length === 1, "all on: nothing hidden");
  ok(v.qol.keep("Whiterun", "city") && v.qol.keep("x", "dungeon") && v.qol.keep("x", "stone"), "keep() lets everything through");
  const gh = v.qol.ghosts.map((g) => g.n);
  ok(gh.length > 3 && gh.every((n) => !s.discovered.includes(n) && ["city", "town"].includes(WORLD.places[n][2])), "towns heard of but not visited: " + gh.length);
  ok(!gh.includes("Riverwood") || !s.discovered.includes("Riverwood"), "visited towns are not ghosts");
  M.toggle(s, "gather"); v = M.decorate(mk(), s, { known });
  ok(!v.herbs.length && !v.gnodes.length && !v.herbRange && v.qol.off.gather, "Gathering off: no herbs, ore or deadwood");
  ok(!v.qol.keep("x", "farm") && v.qol.keep("x", "city"), "Gathering off hides farms only");
  M.toggle(s, "quests"); v = M.decorate(mk(), s, { known });
  ok(!v.quest && !v.rumours.length && !v.tmaps.length && !v.mask, "Quests off: no quest diamond, rumours, X's or mask");
  M.toggle(s, "shops"); v = M.decorate(mk(), s, { known });
  ok(!v.qol.keep("Whiterun", "city") && !v.qol.ghosts.length, "Shops off: no towns, no ghost towns");
  M.toggle(s, "dungeons"); v = M.decorate(mk(), s, { known });
  ok(!v.qol.keep("x", "camp") && v.qol.keep("x", "shrine"), "Dungeons off hides camps, keeps shrines");
  // saved per hero: the save carries it through a reload
  const back = JSON.parse(JSON.stringify(s)); if (G.migrate) G.migrate(back);
  ok(back.mapq && back.mapq.off.gather && back.mapq.off.quests && back.mapq.off.shops && back.mapq.off.dungeons, "toggles saved per hero");
  const other = fresh(); ok(M.shows(other, "gather") && M.shows(other, "quests"), "another hero has their own");
  // routing to the quest keeps its diamond even with Quests off
  M.setRoute(s, "quest"); v = M.decorate(mk(), s, { known, questPos: () => WORLD.places.Whiterun });
  ok(v.quest, "with the way to the quest on, its diamond stays");
  M.setRoute(s, null);
  // map.js reads them
  ok(/v\\.qol\\.keep\\(n, kind\\)/.test(MAPJS) && /shown: shownAll/.test(MAPJS) && /MAPQOL\\.drawGhosts/.test(MAPJS) && /MAPQOL\\.drawRoute/.test(MAPJS) && /v\\.qol\\.off\\.gather/.test(MAPJS), "map.js filters places, keeps town lights, draws ghosts and the way, hides tracks");
  ok(/MAPQOL\\.decorate\\(view/.test(UI) && /MAPQOL\\.button\\(\\)/.test(UI) && /MAPQOL\\.sig\\(S\\)/.test(UI) && /MAPQOL\\.closeKey\\(\\)/.test(UI), "ui.js: decorate, button, still-map signature, back closes the key");
}

// ====================================================================== 3. pin notes
{ const s = fresh(); s.pins = [{ id: "p1", x: 0.5, y: 0.5, label: "Bears", icon: "" }];
  ok(M.setNote(s.pins[0], "  bears   here,\\ncome back at 10  ") === "bears here, come back at 10" && s.pins[0].note === "bears here, come back at 10", "a note is tidied");
  ok(M.setNote(s.pins[0], "x".repeat(400)).length === M.NOTE_MAX && s.pins[0].note.length === 120, "notes are capped at 120 letters");
  ok(M.setNote(s.pins[0], "   ") === "" && !("note" in s.pins[0]), "an empty note is removed");
  M.setNote(s.pins[0], "Good ore in the cave");
  const back = JSON.parse(JSON.stringify(s)); if (G.migrate) G.migrate(back);
  ok(back.pins[0].note === "Good ore in the cave", "notes survive a save and load");
  ok(/id="pinnote"/.test(UI) && /addPin\\(x, y, label, icon, note\\)/.test(UI) && /note: p\\.note/.test(UI) && /d\\.pin\\.note/.test(UI), "the pin window has a note box; Share sends the note; Add to my map keeps it");
  const sp = PLACEPANEL.spec(s, "__pin:p1", { fmtMin: (m) => m + " min", KIND: {}, party: null });
  ok(sp.rows.some((r) => r[1] === "Good ore in the cave"), "the pin's panel shows its note");
  ok(sp.actions.filter(Boolean).some((a) => a.data.act === "mqnote") && sp.actions.filter(Boolean).some((a) => a.data.act === "mqroute" && a.data.k === "pin"), "the pin's panel: Edit note and Show the way");
  const sp2 = PLACEPANEL.spec(s, "Whiterun", { fmtMin: (m) => m + " min", KIND: { city: "City" }, party: null });
  ok(sp2.actions.some((a) => a.data.act === "mqroute" && a.data.k === "place" && a.data.id === "Whiterun"), "a place's panel: Show the way");
}

// ====================================================================== 4. show the way
{ const s = fresh(); M._reset();
  s.pins = [{ id: "far", x: WORLD.places.Whiterun[0] + 0.01, y: WORLD.places.Whiterun[1] + 0.01, label: "Camp", icon: "" }];
  ok(M.setRoute(s, "pin", "far") === true && M.routeOn(s, "pin", "far"), "the way to a pin is on");
  let t0 = Date.now(); const r = M.routePath(s, [s.x, s.y], null, 1000); const ms = Date.now() - t0;
  ok(r && r.pts.length > 3 && r.pts[0][0] === s.x && Math.hypot(r.pts[r.pts.length - 1][0] - s.pins[0].x, r.pts[r.pts.length - 1][1] - s.pins[0].y) < 1e-9, "a path from you to the pin: " + (r && r.pts.length) + " points");
  const mt = G.minutesTo(s, [s.pins[0].x, s.pins[0].y]); ok(r.mins > 0.5 && Math.abs(r.mins - mt) < mt * 0.25 + 0.2 && r.label.includes("Camp"), "with the time it takes: " + r.mins.toFixed(1) + " min (travel says " + mt.toFixed(1) + ")");
  ok(ms < 400, "found in " + ms + " ms");
  // it follows the roads Terrain.route prefers: most of its points are on a road or a path
  const onRoad = r.pts.filter((p) => [Terrain.T.ROAD, Terrain.T.BRIDGE].includes(Terrain.typeAtPos(p))).length;
  ok(onRoad >= r.pts.length * 0.4, "most of the way is on roads: " + onRoad + "/" + r.pts.length);
  // walk along it: trimmed, not found again
  const mid = r.pts[Math.floor(r.pts.length / 2)]; t0 = Date.now(); const r2 = M.routePath(s, mid, null, 1500);
  ok(r2.pts.length < r.pts.length && r2.pts[0] === mid && r2.mins < r.mins, "walking along trims it: " + r2.pts.length + " points left");
  // stray far off: found again (after the 1.5 s wait)
  const off = [s.x + 0.06, s.y + 0.05]; const r3 = M.routePath(s, off, null, 9000);
  ok(r3.pts[0] === off && r3.pts.length > 2, "straying off finds the way again");
  // arrive: the way clears itself
  const at = [s.pins[0].x, s.pins[0].y]; const r4 = M.routePath(s, at, null, 20000);
  ok(r4 && r4.arrived && !s.mapq.route, "it clears when you get there");
  // the toggle: same target again turns it off; a removed pin ends it
  M.setRoute(s, "pin", "far"); ok(M.setRoute(s, "pin", "far") === false && !s.mapq.route, "tapping Show the way again hides it");
  M.setRoute(s, "pin", "far"); s.pins = []; ok(M.routePath(s, [s.x, s.y], null, 30000) === null && !s.mapq.route, "a removed pin ends the way");
  M.setRoute(s, "place", "Whiterun"); const rp = M.routePath(s, [s.x, s.y], null, 40000); ok(rp && rp.pts.length > 2, "the way to a place");
  M.setRoute(s, "quest"); ok(M.routePath(s, [s.x, s.y], () => null, 50000) === null && !s.mapq.route, "no quest: no way");
  M.setRoute(s, "quest"); const rq = M.routePath(s, [s.x, s.y], () => WORLD.places.Whiterun, 60000); ok(rq && rq.pts.length > 2, "the way to the quest");
  // map.js draws it (a stub canvas counts strokes)
  let strokes = 0, arcs = 0; const g = new Proxy({}, { get: (o, k) => k === "stroke" ? () => strokes++ : k === "arc" ? () => arcs++ : k in o ? o[k] : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  M.drawRoute(g, rq, (p) => [p[0] * 1000, p[1] * 700], 1, 0, false); ok(strokes >= 4 && arcs === 1, "the gold way: glow, edge, dashed line, ring (" + strokes + " strokes)");
  let lab = null; M.routeLabel(rq, (p) => [p[0] * 1000, p[1] * 700], 1, (t) => { lab = t; }); ok(lab && /Your quest · \\d/.test(lab), "its label: " + lab);
  M.routeLabel(rp, (p) => [p[0] * 1000, p[1] * 700], 1, (t) => { lab = t; }); ok(lab && /^\\d+ (min|h)/.test(lab), "a place's way just says how long: " + lab);
  strokes = 0; M.drawGhosts(g, [{ n: "Whiterun", pos: WORLD.places.Whiterun, kind: "city" }], (p) => [p[0] * 1000, p[1] * 700], 1, 1, () => {}); ok(strokes === 1, "a ghost town: one dashed ring");
  ok(/act\\(b\\)/.test(UI) && /a\\.startsWith\\("mq"\\)/.test(UI), "ui.js passes mq buttons to the map key");
}

// ====================================================================== 5. pouches: carry, tiers, shops
{ const s = fresh(); const base = G.capacity(s);
  const ids = Object.keys(PO.LIST);
  ok(ids.length === 5 && ids.every((id) => D.ITEMS[id] && D.ITEMS[id].slot === "misc" && D.ITEMS[id].weight > 0 && D.ITEMS[id].value > 0), "5 pouches and bandoliers are items");
  G.give(s, "qol_pouch_leather"); ok(G.capacity(s) === base + 15, "a leather belt pouch: +15 carry");
  G.give(s, "qol_pouch_double"); ok(G.capacity(s) === base + 30, "a better belt pouch: only the best counts (+30)");
  G.give(s, "qol_band_hunter"); ok(G.capacity(s) === base + 50, "a bandolier stacks with the pouch (+20)");
  G.give(s, "qol_pouch_travel"); G.give(s, "qol_band_ranger"); ok(G.capacity(s) === base + 90, "the best of both: +50 +40");
  ok(PO.detail(s, "qol_pouch_travel").startsWith("Worn") && PO.detail(s, "qol_pouch_leather").startsWith("Spare"), "item details say worn or spare");
  ok(/\\+90 carry weight/.test(PO.summary(s)), "summary: " + PO.summary(s));
  s.perks.qol_strapwright = 1; ok(G.capacity(s) === base + 135, "Strapwright: half again (+135)");
  ok(PERKS.BY_ID.qol_strapwright && PERKS.BY_ID.qol_strapwright.tree === "Smithing" || (PERKS.BY_ID.qol_strapwright && /Smithing/.test(JSON.stringify(PERKS.BY_ID.qol_strapwright))), "the perk sits in the Smithing tree");
  // shops: plain ones at general stores and smiths, the best two only at the forge
  for (const shop of ["general", "blacksmith"]) {
    ok(["qol_pouch_leather", "qol_pouch_double", "qol_band_hunter"].every((id) => D.SHOP_STOCK[shop].includes(id)), shop + " sells the plain ones");
    ok(!D.SHOP_STOCK[shop].includes("qol_pouch_travel") && !D.SHOP_STOCK[shop].includes("qol_band_ranger"), shop + " doesn't sell the best two");
  }
  ok(SHOPCAP.filter(["qol_pouch_leather"]).length === 1, "traders may sell them (not capped as gear)");
  const town = Object.keys(D.SHOPS).find((l) => D.SHOPS[l].includes("general"));
  ok(G.shopStock(town).includes("qol_pouch_leather"), "on the shelf in " + town);
  const b = fresh(); b.location = town; [b.x, b.y] = WORLD.places[town] || [b.x, b.y]; b.gold = 1000; const before = G.capacity(b);
  let tb = G.now(), msg = ""; for (let k = 0; k < 48; k++) { msg = G.buy(b, "qol_pouch_leather", 1, tb) || ""; if (!/closed/.test(msg)) break; tb += 1800 / G.GAME_SPEED; }   // in shop hours ok(cnt(b, "qol_pouch_leather") === 1 && b.gold < 1000 && G.capacity(b) === before + 15, "buying one adds carry at once: " + msg);
  ok(!INVQOL.junk(b).some((x) => x.r.item === "qol_pouch_leather"), "never sold as junk");
}

// ====================================================================== 6. the forge
{ const s = fresh(); const smith = Object.keys(D.SHOPS).find((l) => D.SHOPS[l].includes("blacksmith") && WORLD.places[l]);
  s.location = smith; [s.x, s.y] = WORLD.places[smith].slice(0, 2);
  ok(SMITH.GROUPS.some((g) => g[0] === "pouches") && Object.keys(PO.LIST).every((id) => SMITH.RECIPES[id] && SMITH.RECIPES[id].group === "pouches"), "a forge group with all five");
  ok(/forge in|Missing/.test(SMITH.make(s, "qol_pouch_leather")) && cnt(s, "qol_pouch_leather") === 0, "no leather, no pouch");
  G.give(s, "mat_leather", 6); G.give(s, "mat_strips", 6); G.give(s, "mat_iron", 1); G.give(s, "mat_steel", 1);
  const m1 = SMITH.make(s, "qol_pouch_leather");
  ok(cnt(s, "qol_pouch_leather") === 1 && cnt(s, "mat_leather") === 5 && cnt(s, "mat_strips") === 5, "making a pouch uses 1 leather and 1 strip: " + m1);
  SMITH.make(s, "qol_pouch_travel"); ok(cnt(s, "qol_pouch_travel") === 1 && cnt(s, "mat_leather") === 2 && cnt(s, "mat_strips") === 2 && cnt(s, "mat_iron") === 0, "Traveller's Belt uses 3 leather, 3 strips, 1 iron");
  const r = SMITH.make(s, "qol_band_ranger"); ok(/Steel Smithing/.test(r) && cnt(s, "qol_band_ranger") === 0 && cnt(s, "mat_steel") === 1, "Ranger's Bandolier needs Steel Smithing: " + r);
  s.perks.steel_smithing = 1; G.give(s, "mat_leather", 1);
  SMITH.make(s, "qol_band_ranger"); ok(cnt(s, "qol_band_ranger") === 1 && cnt(s, "mat_steel") === 0 && cnt(s, "mat_leather") === 0, "...then it's made, materials gone");
  const away = fresh(); G.give(away, "mat_leather", 2); G.give(away, "mat_strips", 2); ok(/forge/.test(SMITH.make(away, "qol_pouch_leather")) && cnt(away, "mat_leather") === 2, "only at a forge");
}

// ====================================================================== 7. the follower's backpack
{ const f = { lvl: 1, bag: [] }; const base = FERRAND.bagCap(f);
  f.bag.push({ id: 1, item: "qol_pouch_double", qty: 1 }); ok(FERRAND.bagCap(f) === base + 30, "a pouch in the backpack: +30 room");
  f.bag.push({ id: 2, item: "qol_band_hunter", qty: 1 }, { id: 3, item: "qol_pouch_leather", qty: 1 }, { id: 4, item: "mat_leather", qty: 2 });
  ok(FERRAND.bagCap(f) === base + 50, "pouch + bandolier: +50 (a spare pouch doesn't count)");
  const keep = PO.wornRows(f.bag); ok(keep.has(1) && keep.has(2) && !keep.has(3) && !keep.has(4), "a sell-all errand keeps the two they wear, sells the spare");
  ok(/POUCHES\\.wornRows\\(f\\.bag\\)/.test(fs_ferr), "followerrand.js uses it for 'all'");
}

// ====================================================================== 8. Polish
{ setLang("pl");
  for (const id of Object.keys(PO.LIST)) {
    const en = D.ITEMS[id].name, pl = I18N.PL[en];
    ok(pl && pl !== en, "Polish name: " + en + " -> " + pl);
    const d = I18N.PL[D.ITEMS[id].desc]; ok(d && d !== D.ITEMS[id].desc && /udźwig/.test(d), "Polish description for " + id);
  }
  ok(I18N.PL["Pouches & bandoliers"] && I18N.PL.Strapwright && I18N.PL[PERKS.BY_ID.qol_strapwright.desc], "Polish forge group and perk");
  for (const en of ["A short note (optional)", "Pin note", "Note", "Edit note", "Add a note", "A few words for later"]) ok(I18N.PL[en], "Polish: " + en);
  const s = fresh(); G.give(s, "qol_pouch_leather");
  ok(/udźwig/.test(PO.detail(s, "qol_pouch_leather")) && /Udźwig/.test(PO.summary(s)), "pouch lines in Polish");
  const sp = PLACEPANEL.spec(s, "Whiterun", { fmtMin: (m) => m + " min", KIND: { city: "City" }, party: null });
  ok(sp.actions.some((a) => a.label === "Pokaż drogę"), "Show the way in Polish");
  setLang("en");
}
console.log(fails ? fails + " failed, " + pass + " passed" : "qol mod ok (" + pass + " checks)");
if (fails) process.exitCode = 1;
`, Object.assign(c, { MAPJS: mapjs, UI: ui, PP: pp, fs_ferr: fs.readFileSync(W + "followerrand.js", "utf8") }), { filename: "test_qol_mod.js" });
