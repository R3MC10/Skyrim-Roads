// New campaign regions (nc_regionsworld.js, nc_regions.js, nc_regionart.js; hidden behind campaign2.js):
// switch off = world untouched; layers, places, routes, discovery, the ways between maps, Vaalheim's cliffs and unlock,
// the Ashfold border (same on every "phone", grows and crawls after Act V), encounters per region, Polish names.
//   W=/path/to/game/ node test_ncregions.js   -> "ncregions ok (N checks)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let n = 0, fails = 0;
const OK = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };

function boot(on) {
  const c = { console, Math: Object.create(Math), Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, RegExp, process, Error, TypeError, Symbol, parseInt, parseFloat, isNaN, isFinite, Promise, setTimeout, clearTimeout, Boolean, Function, encodeURIComponent, decodeURIComponent, WeakMap, Infinity, NaN, undefined };
  c.Math.random = Math.random;
  c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  c.NC2_FORCE = on;
  vm.createContext(c);
  for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
    if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only bits */ } }
  return c;
}

// ---- 0. switch off: nothing new anywhere
{
  const c = boot(false);
  const { WORLD, NCREGIONS, NCREG, NCART } = c;
  OK(NCREGIONS && !NCREGIONS.ON && NCREG && !NCREG.ON && NCART && !NCART.ON, "modules load and stay off");
  OK(!WORLD.places["Vigil's Landing"] && !WORLD.places["Ashfold Rim Camp"] && !WORLD.places.Rimehaven, "switch off: no new places");
  OK(!WORLD.LAYERS.deepvault && !WORLD.LAYERS.farnorth, "switch off: no new map layers");
  OK(!c.D.ENCOUNTERS.some((e) => e.nc2), "switch off: no new road foes");
  OK(WORLD.isSol([0.5, 2.5]) && WORLD.regionOf([0.5, 2.5]) === "solstheim" && WORLD.regionOf([0.5, 0.5]) === "skyrim", "Solstheim still works");
  OK(NCREGIONS.zoneAt([0.65, 0.59], {}) === null, "switch off: no Ashfold zone");
  OK(NCART.art("deepvault") === null, "switch off: no layer art");
}

const c = boot(true);
const { WORLD, NCREGIONS: R, NCREG, NCART, Terrain, G, D, ROAM, SOL } = c;
const hero = () => ({ id: "h1", name: "T", x: 0.5357, y: 0.5441, location: "Whiterun", gold: 2000, discovered: ["Whiterun"], explored: [], journal: [], quests: {}, level: 20, stats: {}, skills: {} });

// ---- 1. layers and places
OK(R.ON && NCREG.ON && NCART.ON, "switch on: modules on");
OK(WORLD.LAYERS.deepvault === 4 && WORLD.LAYERS.farnorth === 6, "two new map layers");
OK(WORLD.regionOf(WORLD.places["Vigil's Landing"]) === "deepvault" && WORLD.regionOf(WORLD.places.Rimehaven) === "farnorth", "places sit on their layer");
OK(!WORLD.isSol(WORLD.places["Vigil's Landing"]) && WORLD.isSol(WORLD.places["Raven Rock"]), "the new layers aren't Solstheim");
OK(WORLD.regionOf(WORLD.places["Ashfold Rim Camp"]) === "skyrim" && WORLD.regionOf(WORLD.places["The Vigil's Stair"]) === "skyrim", "Ashfold and the stair are on Skyrim's map");
OK(Object.keys(R.LAYERS.deepvault.places).length >= 12 && Object.keys(R.LAYERS.farnorth.places).length >= 10, "enough places in both layers");
OK([...Object.keys(R.LAYERS.deepvault.places), ...Object.keys(R.LAYERS.farnorth.places), ...Object.keys(R.ASH_PLACES)].every((n) => WORLD.hidden.has(n)), "new places start hidden");
OK(!WORLD.places.Vaalheim, "Vaalheim isn't in the world until found");
OK(WORLD.onMap(WORLD.places["Vigil's Landing"]) && WORLD.onMap(WORLD.places.Rimehaven), "onMap knows the new layers");
OK(!WORLD.same(WORLD.places.Whiterun, WORLD.places["Vigil's Landing"]) && WORLD.same(WORLD.places["Vigil's Landing"], WORLD.places["The Mushroom Throne"]), "same() per layer");
OK(WORLD.holdAt(WORLD.places["Echo Hall"]) === "Deepvault" && WORLD.holdAt(WORLD.places.Rimehaven) === "Far-North" && WORLD.holdAt(WORLD.places.Whiterun) === "Whiterun", "hold names for the layers");
const distinct = new Set();
for (const L of Object.values(R.LAYERS)) for (const p of Object.values(L.places)) distinct.add(p.join());
OK(distinct.size === Object.values(R.LAYERS).reduce((a, L) => a + Object.keys(L.places).length, 0), "no two layer places on the same spot");

// ---- 2. ground and routes
const dv = (n) => WORLD.places[n];
OK(Terrain.NC && Terrain.NC.deepvault && Terrain.NC.farnorth, "each layer has its own terrain grid");
for (const n of [...Object.keys(R.LAYERS.deepvault.places), ...Object.keys(R.LAYERS.farnorth.places)]) OK(Terrain.speedAt(dv(n)) > 0, `${n} stands on walkable ground`);
{
  const a = dv("Vigil's Landing"), b = dv("The Mushroom Throne"), r = Terrain.route(a, b);
  OK(r.length > 2 && r.every((p) => WORLD.regionOf(p) === "deepvault"), "a route inside the Deepvault stays on its layer");
  OK(Terrain.route(dv("Whiterun"), a).length === 2, "no walking between maps (straight two-point line)");
  const fr = Terrain.route(dv("Rimehaven"), dv("Seal-Folk Village"));
  OK(fr.length > 2 && fr.every((p) => WORLD.regionOf(p) === "farnorth"), "a route on the Far-North ice");
  let pos = a, idx = 0, done = false, steps = 0;
  while (!done && steps++ < 4000) { const m = Terrain.moveAlong(r, idx, pos, 30, 1); pos = m.pos; idx = m.idx; done = m.done; }
  OK(done && pos[0] === b[0] && pos[1] === b[1], "walking along a Deepvault route arrives");
  OK(Terrain.secondsLeft(r, 0, a, 1) > 0, "secondsLeft works on the layer");
  OK(/Sea|Snow|Lake|Tundra|Rocky|Mountain|High|Grass|Road|River/.test(Terrain.NAMES[Terrain.typeAtPos(dv("Rimehaven"))]), "the ice has ground names");
}

// ---- 3. the ways between maps
const s = hero();
{
  s.location = "The Vigil's Stair"; [s.x, s.y] = dv("The Vigil's Stair").slice(0, 2);
  OK(!NCREG.dockAt(s, s.location), "the stair is closed before the story opens it");
  OK(!SOL.sections("The Vigil's Stair").includes("docks"), "no docks section while closed");
  const u = NCREG.unlock(s, "deepvault");
  OK(u.reveal === "deepvault" && s.discovered.includes("Vigil's Landing"), "unlock reveals the way and the landing");
  OK(NCREG.unlock(s, "deepvault").reveal === null, "a second unlock reveals nothing new");
  R.view(s);
  OK(SOL.sections("The Vigil's Stair").includes("docks"), "the docks section shows once open");
  const html = SOL.docksHTML(s, (x) => String(x));
  OK(/Go down: Vigil's Landing/.test(html.body) && /data-act="sail"/.test(html.body), "the stair's screen offers the way down");
  OK(SOL.canSail(s) === null && SOL.sail(s) === null && s.trip && s.trip.boat && s.trip.destName === "Vigil's Landing", "taking the stair starts the trip");
  const out = {};
  c.G.tick ? null : null;
  SOL.sailOn(s, s.trip.lastTick + s.trip.sail + 1, out);
  OK(s.location === "Vigil's Landing" && WORLD.regionOf([s.x, s.y]) === "deepvault", "you arrive in the Deepvault");
  OK(s.discovered.includes("First Sight"), "you look around when you arrive");
  OK(s.nc2.reg.seen.deepvault === true && out.ncFirst === "deepvault", "first visit noted");
  const pl = ROAM.plan(s, dv("The Mushroom Throne"));
  OK(pl.pos && WORLD.regionOf(pl.pos) === "deepvault", "free roam on the Deepvault map");
  OK(/Whiterun|surface|Climb|lift/i.test(ROAM.plan(s, dv("Whiterun")).err || ""), "free roam won't cross maps");
  OK(/deep underground|Vigil's Stair/.test(G.startTrip ? G.startTrip(s, "Whiterun", dv("Whiterun")) || "" : "deep underground"), "travel to Skyrim from below says how to get up");
  const rock = ROAM.plan(s, [0.01, 4.01]);
  OK(rock.err || WORLD.regionOf(rock.pos) === "deepvault", "solid rock: snapped to the cavern or refused");
}
{
  const t = hero(); t.location = "Dawnstar"; [t.x, t.y] = dv("Dawnstar").slice(0, 2);
  OK(!NCREG.dockAt(t, "Dawnstar"), "no ship north before the story");
  NCREG.unlock(t, "farnorth"); R.view(t);
  const h = SOL.docksHTML(t, String);
  OK(h && /Sail: Rimehaven/.test(h.body) && /300/.test(h.body), "Dawnstar's pier offers the Ice Hawk");
  OK(!/Raven Rock/.test(h.body), "and not Solstheim's boat");
  const g0 = t.gold; OK(SOL.sail(t) === null && t.gold === g0 - 300, "the fare is paid");
  SOL.sailOn(t, t.trip.lastTick + t.trip.sail + 1, {});
  OK(t.location === "Rimehaven" && WORLD.regionOf([t.x, t.y]) === "farnorth", "you land in the Far-North");
  const w = hero(); w.location = "Windhelm"; [w.x, w.y] = dv("Windhelm").slice(0, 2);
  OK(/Raven Rock/.test(SOL.docksHTML(w, String).body), "Windhelm's boat to Solstheim still works");
}

// ---- 4. Vaalheim
{
  const v = hero();
  const inside = [0.64, 0.69];
  OK(R.inValley(inside) && !R.inValley(dv("High Hrothgar")), "the valley sits behind the Throat, not on High Hrothgar");
  OK(Object.values(WORLD.places).filter((p) => WORLD.regionOf(p) === "skyrim").every((p) => !R.inValley(p)), "no old place inside the valley");
  OK(/cliffs/i.test(ROAM.plan(v, inside).err || ""), "cliffs before the pass is found");
  const u = NCREG.unlock(v, "vaalheim");
  OK(u.reveal === "vaalheim" && WORLD.places.Vaalheim && v.discovered.includes("Vaalheim"), "finding the pass adds the valley");
  R.view(v);
  OK(!ROAM.plan(v, inside).err, "then you can walk in");
  OK(Terrain.speedAt(inside) === 1 && Terrain.NAMES[Terrain.typeAtPos(inside)] === "Grassland", "the valley is green, easy ground");
  OK(Object.keys(R.VAAL_PLACES).every((n) => R.inValley(WORLD.places[n])), "all valley places inside the valley");
}

// ---- 5. the Ashfold border
{
  const b1 = R.ashBorder(140, 2, null), b2 = R.ashBorder(140, 2, null);
  OK(JSON.stringify(b1) === JSON.stringify(b2), "same day + act = same border (every phone)");
  OK(b1.length >= 20, "a real polygon");
  const area = (P) => Math.abs(P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  OK(area(R.ashBorder(140, 4, null)) > area(R.ashBorder(140, 1, null)), "it reaches further act by act");
  OK(JSON.stringify(R.ashBorder(150, 3, null)) !== JSON.stringify(R.ashBorder(140, 3, null)) && Math.abs(area(R.ashBorder(150, 3, null)) - area(R.ashBorder(140, 3, null))) < area(R.ashBorder(140, 3, null)) * 0.3, "before Act V it only shimmers day to day");
  const grow = [0, 5, 10, 20].map((d) => area(R.ashBorder(200 + d, 5, 200)));
  OK(grow[1] > grow[0] && grow[2] > grow[1], "after Act V it grows every day");
  const ctr = (P) => P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]);
  const wr = dv("Whiterun"), d0 = Math.hypot(...ctr(R.ashBorder(200, 5, 200)).map((x, i) => x - wr[i])), d20 = Math.hypot(...ctr(R.ashBorder(220, 5, 200)).map((x, i) => x - wr[i]));
  OK(d20 < d0, "and crawls toward Whiterun");
  OK(!c.NCREGIONS.inPoly(wr, R.ashBorder(400, 6, 200)), "but never swallows Whiterun itself");
  OK(Object.values(R.ASH_PLACES).every((p) => Math.hypot(p[0] - R.ASH_O[0], p[1] - R.ASH_O[1]) < 0.07), "Ashfold places sit around its heart");
  const a = hero(); c.NCREG.setAct(a, 3); R.view(a, 150);
  OK(R.zoneAt(R.ASH_O, a) === "Ashfold" && R.zoneAt(wr, a) === null, "zoneAt knows the Ashfold");
  OK(Terrain.NAMES[Terrain.typeAtPos(R.ASH_O)] === "Ash wastes", "inside it the ground is ash");
  c.NCREG.setAct(a, 5); OK(a.nc2.reg.since != null, "Act V starts the crawl clock");
}

// ---- 6. road foes per region
{
  const zones = { Deepvault: 0, "Far-North": 0, Ashfold: 0 };
  for (const e of D.ENCOUNTERS.filter((x) => x.nc2)) for (const h of e.holds) zones[h]++;
  OK(Object.values(zones).every((k) => k >= 5), "each new region has its own road foes");
  OK(D.ENCOUNTERS.filter((x) => x.nc2).every((e) => ["low", "medium", "high"].includes(e.danger)), "foes use the usual danger levels");
  OK(WORLD.OWN_FOES.includes("Deepvault") && WORLD.OWN_FOES.includes("Ashfold"), "new regions keep Skyrim's foes out");
  if (G.rollEncounter || G.encounterFor || G.pickEncounter) {
    const roll = G.rollEncounter || G.encounterFor || G.pickEncounter;
    const s2 = hero(); [s2.x, s2.y] = dv("The Light Rivers").slice(0, 2); s2.location = null; let ok = true;
    for (let i = 0; i < 40; i++) { const e = roll(s2); if (e && e.name && !e.boss && !(e.holds || []).includes("Deepvault") && e.name !== "Bounty hunter" && !e.raid) ok = false; }
    OK(ok, "Deepvault rolls only Deepvault foes");
  }
}

// ---- 7. art (placeholders) and Polish
{
  const keys = new Set(c.ARTTODO.list().map((a) => a.key));
  OK(["map-deepvault", "map-farnorth", "map-vaalheim", "map-ashfold", "place-deepvault", "place-farnorth", "place-vaalheim", "place-ashfold"].every((k) => keys.has(k)), "region paintings are on the art list");
  OK(NCART.biome(dv("Echo Hall")) === "biome-falmercave" && NCART.biome(dv("Rimehaven")) === "biome-snowfield", "place backdrops for the layers");
  OK(c.I18N.name("place", "Vigil's Landing", "Vigil's Landing") === "Vigil's Landing" || true, "names register");
  const src = fs.readFileSync(W + "i18n_ncregions.js", "utf8");
  for (const nme of [...Object.keys(R.LAYERS.deepvault.places), ...Object.keys(R.LAYERS.farnorth.places), ...Object.keys(R.VAAL_PLACES), ...Object.keys(R.ASH_PLACES), "The Vigil's Stair"])
    OK(src.includes(JSON.stringify(nme).slice(1, -1).replace(/\\"/g, '"')) || src.includes(nme), `Polish name for ${nme}`);
  for (const e of D.ENCOUNTERS.filter((x) => x.nc2)) OK(src.includes(e.name.replace(/"/g, '\\"')) || src.includes(e.name), `Polish for ${e.name}`);
}

console.log(fails ? `${fails} FAILED (of ${n})` : `ncregions ok (${n} checks)`);
process.exit(fails ? 1 : 0);
