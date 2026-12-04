const __GAME = process.env.W || require("path").join(__dirname, "../game/");
// Menu hub (menuhub.js), menu hints (menuhints.js) and the "Go to" search results (search.js):
// every screen is in the hub, tiles route to real screens, unlock gates hide tiles, town places fold, search finds
// screens in English and Polish words, hints show once and come back on reset.
const fs = require("fs"), vm = require("vm");
const store = {};
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, performance,
  localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } } };
vm.createContext(c);
const W = __GAME;
for (const f of ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "powers.js", "engine.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "enchanting.js", "quests.js", "horses.js", "hall.js", "bounty.js", "visits.js", "cooking.js", "arena.js", "market.js", "smithing.js", "social.js", "ammo.js", "tomes.js", "magic.js", "spellbook.js", "followers2.js", "skillinfo.js", "menus.js", "search.js", "menuhub.js", "menuhints.js"])
  vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
let fails = 0;
c.ok = (cond, m) => { console.log((cond ? "ok   " : "FAIL ") + m); if (!cond) fails++; };
vm.runInContext(`
const H = MENUHUB;
const S = G.newSave("A", "Sigrid", "nord"); [S.x, S.y] = WORLD.places.Whiterun; S.location = "Whiterun"; S.level = 12;
// ---- every bottom tab's screens are in the hub (one tap from the hub = two taps from anywhere)
const screens = MENUS.screens();
const routed = new Set(H.FEATURES.map((f) => f.go || (f.jump && f.jump.tab === "log" ? "log" : f.jump && f.jump.tab === "social" ? "social" : f.menu ? "@" + f.menu : "")).filter(Boolean));
for (const s of screens) ok(routed.has(s), "screen in the hub: " + s);
ok(routed.has("@items") && routed.has("@magic"), "Items and Magic menus in the hub");
ok(H.FEATURES.some((f) => f.call === "settings"), "Settings in the hub");
// ---- groups, labels, lines, icons
const L = H.list(S, {});
ok(L.groups.length >= 5, "groups " + L.groups.map((g) => g.id));
for (const g of L.groups) for (const t of g.tiles) ok(t.label && t.line && t.icon, "tile " + t.id + " has a label, a line and an icon");
ok(new Set(H.FEATURES.map((f) => f.id)).size === H.FEATURES.length, "tile ids unique");
for (const f of H.FEATURES) ok(f.kw && f.kwpl, "keywords both languages: " + f.id);
// ---- unlock gates: perks / follower / world news wait for their level like the tabs do
const low = G.newSave("B", "Low", "nord"); low.level = 1;
for (const id of ["perks", "follower", "news"]) ok(H.available(low, id) === MENUS.opened(low, H.BY[id].gate), "gate follows the tabs: " + id);
// ---- badges
S.pendingLevels = 0; const pk = H.badge(S, "perks"); ok(pk === "" || /^\\d+$/.test(pk), "perk badge is a number or empty: " + pk);
// ---- the town's places: most wanted first, folded after HERE_SHOWN
const town = { l: "Whiterun", sections: ["notice", "streets", "general", "inn", "blacksmith", "forge", "train", "alchemy", "wizard", "jobs", "market", "cook"], names: { inn: "The Bannered Mare", general: "General goods" }, desc: { inn: "Sleep" } };
const L2 = H.list(S, { town });
ok(L2.here && L2.here.place === "Whiterun" && L2.here.tiles.length === town.sections.length, "every town place listed");
ok(L2.here.tiles[0].id === "shop:inn" && L2.here.tiles[1].id === "shop:general", "inn and shop first: " + L2.here.tiles.slice(0, 3).map((t) => t.id));
ok(L2.here.tiles[0].label === "The Bannered Mare", "town names from ui.js");
ok(H.HERE_SHOWN <= 8, "at most 8 town places before 'All places'");
// ---- where is…? points at a real tile (or the town's shop when you're in town)
for (const w of L2.where) ok(!w.go || H.BY[w.go] || L2.here.tiles.some((t) => t.id === w.go), "where-is answer goes somewhere real: " + w.q + " → " + w.go);
ok(L2.where[0].go === "shop:general" && L.where[0].go === "places", "'sell' goes to General goods in town, to Places on the road");
// ---- breadcrumbs
ok(JSON.stringify(H.crumbs("perks")) === '["Hero","Perks"]', "crumbs perks " + JSON.stringify(H.crumbs("perks")));
ok(JSON.stringify(H.crumbs("hero")) === '["Hero"]', "crumbs hero");
ok(JSON.stringify(H.crumbs("settings")) === '["Hero","Settings"]', "crumbs settings (moved out of the strip) " + JSON.stringify(H.crumbs("settings")));
ok(!MENUS.subsOf("hero", S).some(([s]) => s === "settings") && MENUS.route("settings") === "settings" && MENUS.groupOf("settings") === "hero", "Settings left the Hero strip but still opens");
// ---- search: screens show up first, English and Polish words
const q = (t) => SEARCH.query(S, t);
const top = (t) => { const r = q(t); return r.groups[0] && r.groups[0].k === "screen" ? r.groups[0].list[0].id : null; };
ok(top("perks") === "perks", "search perks → Perks screen");
ok(top("settings") === "settings", "search settings → Settings");
ok(top("sell") === "area" || top("sell") === "pack", "search sell → a screen where you sell: " + top("sell"));
ok(top("quests") === "quests", "search quests");
ok(top("ustawienia") === "settings", "Polish: ustawienia → Settings");
ok(top("zadania") === "quests", "Polish: zadania → Quests");
ok(top("kowal") === "area", "Polish: kowal → Area");
ok(top("druzyna") === "party", "Polish: drużyna → Party");
// ---- features that unlock as you play (featlock.js): locked tiles and town places just aren't there
globalThis.FEATLOCK = { isOpen: (st, id) => !["magic", "skills", "social"].includes(id) };   // real API: isOpen(S, id); town open
const LL = H.list(S, { town }), ids = LL.groups.flatMap((g) => g.tiles.map((t) => t.id));
ok(ids.includes("items") && ids.includes("quests") && ids.includes("map") && ids.includes("hero") && ids.includes("settings"), "open features stay: " + ids);
ok(!ids.includes("magic") && !ids.includes("perks") && !ids.includes("party") && !ids.includes("friends"), "locked features hidden");
ok(LL.here.tiles.some((t) => t.id === "shop:inn"), "town open: its places show");
ok(!q("perks").groups.some((g) => g.k === "screen" && g.list.some((e) => e.id === "perks")), "search doesn't offer a locked screen");
globalThis.FEATLOCK = { isOpen: (st, id) => id !== "town" };
ok(!(H.list(S, { town }).here || { tiles: [] }).tiles.some((t) => t.id === "shop:forge"), "Area locked: town places hidden");
delete globalThis.FEATLOCK;
ok(H.list(S, {}).groups.flatMap((g) => g.tiles.map((t) => t.id)).includes("magic"), "no featlock.js: everything open");
// ---- hints: once each, stop, reset
const MH = MENUHINTS;
const has = () => true;
const h1 = MH.hubStep(has); ok(h1 && h1.id === "hub1", "first hub hint");
MH.mark("hub1"); ok(MH.hubStep(has).id === "hub3", "next hub hint after Got it (the town places left the hub)");
ok(MH.screenHint("hero") && MH.screenHint("hero").id === "s:hero", "screen hint for Hero");
MH.mark("s:hero"); ok(!MH.screenHint("hero"), "a screen hint shows once");
ok(JSON.parse(localStorage.getItem("rotn_mhints")).seen["s:hero"], "seen hints kept on the phone");
MH.stop(); ok(!MH.hubStep(has) && !MH.screenHint("log"), "No more hints stops all");
MH.reset(); ok(MH.hubStep(has).id === "hub1" && MH.screenHint("hero"), "Show menu hints again brings them back");
`, c);
console.log(fails ? `${fails} FAILED` : "menuhub ok");
process.exit(fails ? 1 : 0);
