const __GAME = process.env.W || require("path").join(__dirname, "../game/");
// menufind.js: Search and the Menu hub find the newer systems (survival, sell junk, careers, lodge, museum, research,
// favourite spells, districts, homes, map key, expeditions); each only once its system is open (pacing); hub stays short.
const fs = require("fs"), vm = require("vm");
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, performance };
vm.createContext(c);
const W = process.env.W || __GAME + "";
for (const f of ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "powers.js", "engine.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "enchanting.js", "quests.js", "horses.js", "hall.js", "bounty.js", "visits.js", "cooking.js", "arena.js", "market.js", "smithing.js", "social.js", "ammo.js", "tomes.js", "magic.js", "spellbook.js", "followers2.js", "skillinfo.js", "search.js", "menuhub.js", "menufind.js"])
  vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
vm.runInContext(`
const ok = (c, m) => { if (!c) throw new Error("FAIL " + m); console.log("ok   " + m); };
const S = G.newSave("A", "Sigrid", "nord"); [S.x, S.y] = WORLD.places.Riverwood; S.location = "Riverwood";
ok(MENUFIND.FEAT.length >= 10, "new entries listed");
for (const [id] of MENUFIND.FEAT) ok(MENUHUB.BY[id] && MENUHUB.FEATURES.includes(MENUHUB.BY[id]), "in the hub's list: " + id);
ok(MENUHUB.FEATURES.filter((f) => f.id === "survival").length === 1, "installing twice adds nothing");
MENUFIND.install(); ok(MENUHUB.FEATURES.filter((f) => f.id === "survival").length === 1, "install() is idempotent");
const screens = (q) => (SEARCH.query(S, q).groups.find((g) => g.k === "screen")?.list || []).map((e) => e.id);
// systems whose module isn't loaded here (SURV, MUSEUM...) must not show: ok() says no
ok(!screens("survival").includes("survival"), "survival hidden when its module isn't loaded");
ok(!screens("museum").includes("museum"), "museum hidden when its module isn't loaded");
// pretend the modules are loaded; FEATLOCK says the museum is still locked for this hero
globalThis.SURV = {}; globalThis.INVQOL = { junk: () => [] }; globalThis.MUSEUM = { TOWN: "Whiterun" }; globalThis.HUNTMOD = {}; globalThis.MAPQOL = {};
globalThis.FEATLOCK = { isOpen: (s, id) => id !== "museum" };
ok(screens("survival").includes("survival"), "survival found");
ok(screens("eat").includes("survival") && screens("hungry").includes("survival"), "eat / hungry → survival");
ok(screens("glod").includes("survival"), "Polish keyword glod → survival");
ok(screens("sell junk").includes("selljunk"), "sell junk found");
ok(screens("hunters lodge").includes("lodge") && screens("pelts").includes("lodge"), "lodge found");
ok(screens("map key").includes("mapkey") && screens("legenda").includes("mapkey"), "map key found (EN + PL)");
ok(!screens("museum").includes("museum"), "a locked system stays hidden (pacing)");
FEATLOCK.isOpen = () => true;
ok(screens("museum").includes("museum"), "museum found once open");
// the hub: survival shows, search-only entries don't crowd it
const tiles = MENUHUB.list(S, {}).groups.flatMap((g) => g.tiles.map((t) => t.id));
ok(tiles.includes("survival"), "Survival tile in the hub");
ok(!tiles.includes("selljunk") && !tiles.includes("mapkey") && !tiles.includes("museum"), "search-only entries stay out of the hub");
ok(MENUHUB.SHOP_KW.jmstage && MENUHUB.SHOP_KW.hmlodge && MENUHUB.SHOP_IC.hmlodge === "paw", "new town places have keywords and icons");
console.log("menufind ok");
`, c);
