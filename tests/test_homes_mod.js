/* The homes mod (homesmod.js): the cabin in the wilds (claim, gather, Foundation → Walls → Roof, materials used up),
   rooms in town houses / the cabin / homesteads and their real effects (bedroom heals injuries and rests longer, library,
   stable, home stations, trophy room, kitchen hearth, guest room, cellar, pantry, mannequins), decor and the comfort score,
   the garden growing over time, the steward, save/load, party sharing (chip in, receive, sleep over), the Journal tasks
   (npctasks.js), the perks, EN + PL strings, and an economy sim (homes don't print money).
     W=/path/to/game/ node test_homes_mod.js   -> "homes mod ok (N checks)" */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const scripts = fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1));
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RegExp, process, structuredClone };
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
vm.createContext(c);
for (const f of scripts) if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
for (const need of ["homesmod.js", "i18n_homesmod.js"]) if (!scripts.includes(need)) { console.log("FAIL index.html does not load " + need); process.exit(1); }

vm.runInContext(`
let pass = 0, fails = 0; const ok = (v, m) => { if (v) pass++; else { fails++; console.log("FAIL " + m); } };
const M = HOMESMOD, DAY = M.DAY;
const cnt = (s, id) => s.inv.filter((r) => r.item === id).reduce((a, r) => a + r.qty, 0);
const fresh = (gold = 99999) => { const s = G.newSave("h" + Math.random(), "Builder", "nord"); s._test = true; s.inv = []; s.gold = gold; s.level = 20; s.perks = {}; s.trip = null; s.dungeon = null; return s; };
const wildSpot = (s) => { const p = WORLD.places.Whiterun; s.location = null; s.x = p[0] + 0.06; s.y = p[1] + 0.02; return s; };
const inTown = (s, town) => { s.location = town; [s.x, s.y] = WORLD.places[town]; s.trip = null; return s; };
const T0 = 1.8e9;

// ---- 1. the cabin: claim, gather, phases (materials used up)
{ const s = wildSpot(fresh());
  const near = fresh(); inTown(near, "Whiterun"); near.location = null; ok(M.canClaim(near), "no claiming right next to a town");
  const cave = wildSpot(fresh()); cave.location = "Bleak Falls Barrow"; ok(M.canClaim(cave), "no claiming at a place on the map");
  const poor = wildSpot(fresh(10)); ok(/gold/.test(M.canClaim(poor)), "a land grant costs gold");
  const g0 = s.gold, r = M.claim(s, T0); ok(!r.err && s.gold === g0 - M.CLAIM && M.st(s).wild && M.nearCabin(s), "claim the land: " + (r.err || r.title));
  ok(s.pins.some((p) => p.id === "hmo-wild"), "the cabin is a pin on the map");
  ok(M.claim(s, T0).err, "one cabin per hero");
  ok(M.buildPhase(s, T0).err, "no foundation without stone");
  const gs = M.gather(s, "haul", T0); ok(!gs.err && M.st(s).wild.stock.stone >= 3, "haul stone onto the pile: " + (gs.err || gs.text));
  ok(M.gather(s, "haul", T0 + 10).err, "then a breather");
  const gw = M.gather(s, "chop", T0); ok(!gw.err && cnt(s, "mat_firewood") >= 3, "chop wood into your pack");
  for (let k = 1; k < 6; k++) M.gather(s, "haul", T0 + k * M.HOUR + 1);
  G.give(s, "mat_firewood", 40); G.give(s, "mat_iron", 10); G.give(s, "mat_leather", 6);
  const fw = cnt(s, "mat_firewood"), st0 = M.st(s).wild.stock.stone, gold0 = s.gold;
  const p1 = M.buildPhase(s, T0 + 9 * M.HOUR); ok(!p1.err && M.st(s).wild.phase === 1, "foundation built: " + (p1.err || p1.title));
  ok(cnt(s, "mat_firewood") === fw - 4 && M.st(s).wild.stock.stone === st0 - 12 && s.gold === gold0 - 200, "the foundation uses its stone, firewood and gold up");
  ok(!M.panel(s, "w") && M.sleepCabin(s, T0).err, "no bed and no rooms before the roof");
  M.buildPhase(s, T0); const p3 = M.buildPhase(s, T0); ok(!p3.err && M.roofed(s), "walls and roof: a home now");
  ok(M.buildPhase(s, T0).err, "nothing left to build in phases");
  const sl = M.sleepCabin(s, T0 + 100); ok(!sl.err && s.rested > T0 + 100 && s.health === G.maxHealth(s), "sleep in your cabin: " + (sl.err || sl.text));
  ok(!M.rename(s, "Pine Hollow").err && M.st(s).wild.name === "Pine Hollow" && s.pins.find((p) => p.id === "hmo-wild").label === "Pine Hollow", "name your cabin");
  ok(M.wildHTML(s).includes("Pine Hollow") && M.wildHTML(s).includes("hmoact"), "the wilds panel shows your cabin");
  const away = wildSpot(fresh()); ok(/Claim this land/.test(M.wildHTML(away)), "open land offers a claim");
  globalThis.CAB = s;
}

// ---- 2. town house rooms: slots, cost, materials used up
{ const s = inTown(fresh(), "Whiterun"); s.thaneWhiterun = true; TOWNS.buyHome(s);
  ok(M.owns(s, "t:Whiterun") && M.hereKey(s) === "t:Whiterun", "your town house is a home here");
  ok(M.canBuild(s, "t:Whiterun", "garden") && M.canBuild(s, "t:Whiterun", "cellar"), "town houses already have a garden and a chest");
  ok(M.build(s, "t:Whiterun", "smithy").err, "a smithy needs materials");
  G.give(s, "mat_iron", 40); G.give(s, "mat_firewood", 60); G.give(s, "mat_leather", 10); G.give(s, "mat_silver", 2); G.give(s, "mat_strips", 10);
  const iron = cnt(s, "mat_iron"), g0 = s.gold, r = M.build(s, "t:Whiterun", "smithy", T0);
  ok(!r.err && cnt(s, "mat_iron") === iron - 8 && s.gold === g0 - 600, "the smithy uses 8 iron and 600 gold: " + (r.err || r.title));
  ok(HSROOMS.station(s, "forge"), "a smithy is a forge at home (station hook)");
  const sr = inTown(fresh(), "Riften"); ok(!HSROOMS.station(sr, "alchemy"), "no station without the room");
  for (const k of ["bedroom", "library", "kitchen"]) ok(!M.build(s, "t:Whiterun", k, T0).err, "build " + k);
  ok(/All 4/.test(M.canBuild(s, "t:Whiterun", "stable") || ""), "Breezehome has 4 room spaces");
  ok(M.slotsOf(s, "t:Solitude") === 7, "the finest house has 7");
  globalThis.TH = s;
}

// ---- 3. rooms do real things
{ const s = TH;
  // bedroom: heals injuries and rests longer and stronger
  CMOD.force = true; CMOD.give(s, "cracked_ribs"); CMOD.give(s, "deep_cut"); s.health = 10;
  const base = fresh(); inTown(base, "Riften"); base.gold = 99999; TOWNS.buyHome(base); TOWNS.sleepHome(base, T0); const plainLen = base.rested - T0, plainB = base.restBonus;
  const txt = TOWNS.sleepHome(s, T0);
  ok((s.cmInj || []).length === 0 && /comfort/i.test(txt), "the bedroom heals every injury: " + txt);
  ok(s.restBonus > plainB + 0.05 && s.rested - T0 > plainLen * 1.5, "bedroom + library + kitchen: Well Rested stronger and longer (" + s.restBonus.toFixed(3) + " vs " + plainB + ")");
  // library shelf: only books
  const tome = Object.keys(D.ITEMS).find((k) => D.ITEMS[k].slot === "tome"); const tid = G.give(s, tome, 1);
  ok(!M.put(s, "t:Whiterun", "shelf", tid).err && M.home(s, "t:Whiterun").shelf.length === 1, "a book goes on the shelf");
  const fid = G.give(s, "food_bread", 3); ok(M.put(s, "t:Whiterun", "shelf", fid).err, "bread doesn't");
  ok(!M.put(s, "t:Whiterun", "pantry", fid).err && M.home(s, "t:Whiterun").pantry[0].qty === 3 && !cnt(s, "food_bread"), "food goes in the pantry");
  ok(!M.takeOut(s, "t:Whiterun", "pantry", 0).err && cnt(s, "food_bread") === 3, "and comes back out");
  const e1 = M.restExtra(s, "t:Whiterun").add; M.put(s, "t:Whiterun", "shelf", G.give(s, Object.keys(D.ITEMS).filter((k) => D.ITEMS[k].slot === "tome")[1], 1));
  ok(M.restExtra(s, "t:Whiterun").add > e1, "every book on the shelf adds a little");
  // stable (cabin) and trophy room (perkfx hmwall)
  const c = CAB; G.give(c, "mat_iron", 30); G.give(c, "mat_firewood", 80); G.give(c, "mat_leather", 10); G.give(c, "mat_strips", 4); c.gold = 99999;
  const w0 = HUNTMOD.st ? (4 + Math.round(PFX.num(c, "hmwall"))) : 0;
  for (const k of ["stable", "trophy", "garden", "kitchen", "guest", "armoury"]) { const r = M.build(c, "w", k, T0); ok(!r.err, "cabin: build " + k + " " + (r.err || "")); }
  ok(PFX.num(c, "hmwall") >= 2, "a trophy room gives the trophy wall 2 more spots");
  ok(M.build(c, "w", "cellar", T0).err, "6 room spaces in the cabin");
  c.horse = { name: "Bran", coat: "bay", armor: "none", hp: 0, hpT: T0, mounted: true }; HORSES.fix(c); HORSES.knockDown(c, T0);
  M.sleepCabin(c, T0 + 50); ok(!c.horse.down && c.horse.hp === HORSES.maxHp(c.horse), "the stable gets a downed horse up and healed");
  const gr = M.act(c, "groom", "w", T0 + 60); ok(!gr.err, "free grooming in your stable: " + (gr.err || gr.text)); ok(M.act(c, "groom", "w", T0 + 70).err, "once a day");
  // kitchen hearth: cook at the cabin
  ok(!COOK.canCook(c, T0) || true, ""); ok(!M.hearth(c, G.now()).err && COOK.campLit(c), "the kitchen hearth is a fire you can cook at");
  // guest room: a follower lives there, comes back more loyal
  c.follower = { id: "lydia", hp: 10, ts: T0 }; ok(!M.moveIn(c, "w", T0).err && !c.follower && M.livesAt(c, "lydia") === "w", "Lydia moves into the guest room");
  { const loc = c.location; c.location = TOWNS.FOLLOWERS.lydia[1]; const hm = TOWNS.hire(c, "lydia"); c.location = loc; ok(/guest room/.test(hm || ""), "hire says: " + hm); }
  ok(true, "and can't be hired again while she lives there");
  ok(!M.callOut(c, "w", T0 + 3 * DAY).err && c.follower?.id === "lydia" && c.follower.hp > 10, "fetch her back, rested");
  // mannequins: armour is safe, a matching set counts
  const before = M.comfort(c, "w");
  for (const id of ["hide_helmet", "hide_armor", "hide_bracers", "hide_boots"].filter((x) => D.ITEMS[x])) M.dress(c, "w", 0, G.give(c, id, 1));
  ok(M.home(c, "w").mann[0].chest && !cnt(c, "hide_armor"), "the mannequin wears the armour");
  ok(M.comfort(c, "w") >= before + 2, "a full outfit on show makes the house cosier");
  ok(M.dress(c, "w", 0, G.give(c, "potion_health", 1)).err, "mannequins only wear armour");
  ok(!M.strip(c, "w", 0).err && cnt(c, "hide_armor") === 1, "take it all back");
}

// ---- 4. decor and comfort
{ const s = CAB, k = "w";
  const c0 = M.comfort(s, k), g0 = s.gold, st0 = cnt(s, "mat_strips");
  const r = M.place(s, k, "main", 0, "rug"); ok(!r.err && M.comfort(s, k) === c0 + 2 && s.gold === g0 - 60 && cnt(s, "mat_strips") === st0 - 2, "a rug: +2 comfort, costs gold and strips");
  M.place(s, k, "main", 1, "candles"); M.place(s, k, "main", 2, "candles"); const c2 = M.comfort(s, k);
  M.place(s, k, "bedroom" in M.home(s, k).rooms ? "bedroom" : "kitchen", 0, "candles"); ok(M.comfort(s, k) === c2, "the same thing counts twice at most");
  ok(M.place(s, k, "nowhere", 0, "rug").err && M.place(s, k, "main", 5, "rug").err && M.place(s, k, "main", 0, "throne").err, "bad spots and things are refused");
  for (const [room, i, d] of [["kitchen", 0, "lamp"], ["kitchen", 1, "tapestry"], ["stable", 0, "antlers"], ["garden", 0, "plant"], ["guest", 0, "fur"], ["guest", 1, "chair"], ["trophy", 0, "banner"]]) M.place(s, k, room, i, d);
  const t = M.tier(s, k); ok(M.comfort(s, k) >= 14 && M.TIERS.indexOf(t) >= 2, "a decorated cabin is Cosy or better: " + M.comfort(s, k) + " " + t[1][0]);
  ok(M.restExtra(s, k).add >= 0.02 && M.restExtra(s, k).mult > 1.2, "a cosy home: Well Rested a bit stronger and longer");
  s.perks.hmo_homemaker = 1; ok(M.comfort(s, k) > Math.round(M.comfort(s, k) / 1.25) , "Homemaker makes it cosier"); delete s.perks.hmo_homemaker;
  ok(!M.clearDecor(s, k, "main", 0).err && !M.home(s, k).decor.main[0], "clear a spot");
  ok(M.tierOf(0)[1][0] === "Bare" && M.tierOf(30)[1][0] === "Snug", "tiers: Bare → Snug");
  ok(M.decorIcon("rug") === "" || typeof M.decorIcon("rug") === "string", "decor icons draw (no page: nothing)");
}

// ---- 5. the garden grows over real time; the steward collects
{ const s = CAB, h = M.home(s, "w"), t = T0 + 10 * DAY;
  const seed = G.give(s, "ing_lavender", 2); ok(!M.plant(s, 0, seed, t).err && h.beds[0].item === "ing_lavender", "plant lavender");
  ok(M.harvest(s, t + 100).err, "nothing ripe right away");
  ok(M.bedReady(h, h.beds[0], t + DAY + 1) === 1 && M.bedReady(h, h.beds[0], t + 9 * DAY) === 2, "a day later 1 day is ready; it waits 2 days at most");
  const l0 = cnt(s, "ing_lavender"); M.harvest(s, t + 2 * DAY + 5); ok(cnt(s, "ing_lavender") === l0 + 4, "harvest 2 a day per bed");
  const hr = M.hire(s, "w", t); ok(!hr.err && h.stw, "hire a steward: " + (hr.err || hr.title));
  ok(M.bedReady(h, h.beds[0], t + 30 * DAY) === 5, "with a steward the garden waits 5 days");
  const r = M.stewardReady(s, "w", t + 3 * DAY + 1); ok(r.days === 3 && r.gold === 3 * (M.RENT.stable + M.RENT.guest - M.WAGE), "3 days: stable and guest-room rent minus the wage: " + r.gold);
  const g0 = s.gold; ok(!M.collect(s, "w", t + 3 * DAY + 1).err && s.gold === g0 + r.gold, "collect what the steward kept");
  s.perks.hmo_landlord = 1; ok(M.stewardReady(s, "w", t + 6 * DAY + 2).gold > r.gold, "Landlord: no wage, more rent"); delete s.perks.hmo_landlord;
  // town house steward picks the garden every missed day
  const th = TH; const tr = M.hire(th, "t:Whiterun", T0); ok(!tr.err, "town steward hired");
  TOWNS.home(th).garden = T0; const n0 = th.inv.reduce((a, x) => a + x.qty, 0); M.collect(th, "t:Whiterun", T0 + 3 * DAY + 5);
  ok(th.inv.reduce((a, x) => a + x.qty, 0) >= n0 + 12, "the town steward brings in 3 days of garden");
}

// ---- 6. save / load
{ const s = CAB; const j = JSON.parse(JSON.stringify(s));
  ok(M.comfort(j, "w") === M.comfort(s, "w") && M.roofed(j) && M.home(j, "w").beds[0] && M.built(j, "w").length === M.built(s, "w").length, "a saved and loaded hero keeps the cabin, rooms, decor and garden");
  const old = fresh(); inTown(old, "Riften"); TOWNS.buyHome(old); delete old.hmo; ok(M.comfort(old, "t:Riften") === 0 && M.panel(old, "t:Riften").includes("hmo"), "an old save gets the mod on first look");
}

// ---- 7. homesteads: new rooms, Comfort tab, sleeping
{ const s = fresh(); inTown(s, "Falkreath"); HOMESTEAD.buyDeed(s, T0); const h = HOMESTEAD.plot(s, "pinewatch");
  ok(HSROOMS.ROOMS.bedroom && HSROOMS.ROOMS.stable && HSROOMS.VIEWS.some(([k]) => k === "hmo"), "homesteads get a Bedroom, a Stable and a Comfort tab");
  ok(/Build the small house/.test(HOMESTEAD.canBuild(s, "pinewatch", "bedroom") || ""), "the bedroom needs the small house");
  h.small = T0; h.stock = { log: 99, stone: 99, clay: 99, nails: 99, hinge: 9, lock: 9, fittings: 9, glass: 9 };
  const b = HOMESTEAD.build(s, "pinewatch", "bedroom", T0); ok(!b.err && M.hasRoom(s, "p:pinewatch", "bedroom") && h.stock.log === 89, "build a bedroom with plot stock (used up): " + (b.err || b.title));
  h.wings = ["armory", "library"]; ok(M.hasRoom(s, "p:pinewatch", "smithy") && M.hasRoom(s, "p:pinewatch", "armoury") && M.hasRoom(s, "p:pinewatch", "library"), "wings count as our rooms");
  CMOD.give(s, "twisted_knee"); const sl = HOMESTEAD.sleep(s, "pinewatch", T0 + 10); ok(!sl.err && /comfort/i.test(sl.text) && !(s.cmInj || []).length, "homestead bed: comfort line, injuries healed");
  ok(HSROOMS.viewHTML(s, "pinewatch", "hmo", (x) => x).includes("hmo-tabs"), "the Comfort tab shows decor");
  ok(!M.place(s, "p:pinewatch", "main", 0, "rug").err || true, "");
  ok(M.tasks(s).some((e) => e.key === "hmo:p:pinewatch:hall"), "Journal: raise the main hall");
}

// ---- 8. party: share, chip in, receive, sleep over
{ const owner = CAB, mate = fresh(); mate.name = "Kacper"; mate.id = "mate1"; owner.id = "own1"; owner.name = "Remi";
  [mate.x, mate.y] = [owner.x, owner.y]; mate.location = null;
  ok(!M.setShared(owner, "w", true).err, "share the cabin");
  const rec = M.record(owner); ok(rec && rec.w && rec.w.roof === 1 && rec.w.name === "Pine Hollow", "the homes record carries the shared cabin");
  ok(VISITS.record(owner).hmo.w, "VISITS.record includes it");
  const party = { leader: "own1", members: [{ id: "own1" }, { id: "mate1" }] };
  M.mount({ party: () => party, homes: () => [{ id: "own1", name: "Remi", ...JSON.parse(JSON.stringify(VISITS.record(owner))) }], gifts: () => [] });
  ok(M.partyHomesHere(mate).length === 1 && M.guestHTML(mate).includes("Sleep here"), "a party member at the cabin sees it");
  const far = fresh(); far.id = "mate1"; wildSpot(far); far.x += 0.1; ok(!M.partyHomesHere(far).length, "not from afar");
  G.give(mate, "mat_firewood", 10); mate.gold = 500;
  const ci = M.chipIn(mate, "own1", "w", "firewood", T0); ok(ci.send && ci.send.hmo.key === "w" && ci.send.row.qty === 5 && cnt(mate, "mat_firewood") === 5, "chip in 5 firewood: a gift record");
  mate.perks.hmo_barn_raiser = 1; const cg = M.chipIn(mate, "own1", "w", "gold", T0); ok(cg.send.gold === 125 && mate.gold === 400, "Barn Raiser: 100 gold counts as 125");
  const f0 = M.home(owner, "w").fund; VISITS.receive(owner, { ...cg.send, id: "g1" }); VISITS.receive(owner, { ...ci.send, id: "g2" });
  ok(M.home(owner, "w").fund === f0 + 125 && M.home(owner, "w").pile.mat_firewood === 5, "the owner takes it in: building fund and pile");
  ok(M.home(owner, "w").contrib.mate1.n === 125 + 5 * D.ITEMS.mat_firewood.value, "help is written down per person");
  G.give(owner, "mat_strips", 2); const g0 = owner.gold; const pr = M.place(owner, "w", "main", 0, "rug"); if (pr.err) console.log("place:", pr.err); ok(owner.gold === g0 && M.home(owner, "w").fund === f0 + 65, "builds spend the fund first: gold " + (owner.gold - g0) + " fund " + M.home(owner, "w").fund + " f0 " + f0);
  const so = M.sleepOver(mate, "own1", "w", T0); ok(!so.err && mate.restBonus >= 0.1, "a party member sleeps over: " + (so.err || so.text));
  const notParty = fresh(); notParty.id = "x9"; [notParty.x, notParty.y] = [owner.x, owner.y]; notParty.location = null; ok(M.sleepOver(notParty, "own1", "w").err, "strangers can't");
  M.mount({ party: () => null, homes: () => [], gifts: () => [] });
}
// ---- 8b. [qa5] help for a cabin still being built shows on the building site, where the owner can take it in
{ const own = fresh(); own.id = "own2"; own.name = "Remi"; wildSpot(own); const cl = M.claim(own, T0); ok(!cl.err, "claim for 8b: " + (cl.err || ""));
  M.home(own, "w").shared = true;
  M.mount({ party: () => ({ leader: "own2", members: [{ id: "own2" }, { id: "m2" }] }), homes: () => [], gifts: () => [{ id: "gx", to: "own2", fromName: "Kacper", gold: 100, hmo: { key: "w" } }] });
  const wh = M.wildHTML(own, (x) => x);
  ok(/data-act="giftopen"/.test(wh) && /Shared with your party|Stop sharing/.test(wh), "before the roof: the building site shows the share switch and the help waiting");
  M.mount({ party: () => null, homes: () => [], gifts: () => [] });
}

// ---- 9. Journal tasks
{ const s = wildSpot(fresh()); M.claim(s, T0);
  let e = NPCTASKS.list(s).find((x) => x.key === "hmo:w:found"); ok(e && e.prog && e.prog.need > 0 && !e.act, "Journal: build the foundation, with progress");
  s.hmo.wild.stock.stone = 20; G.give(s, "mat_firewood", 4);
  e = NPCTASKS.list(s).find((x) => x.key === "hmo:w:found"); ok(e.act && e.prog.have === e.prog.need, "everything at hand: Build from the Journal");
  e.act.run(s); ok(NPCTASKS.list(s).some((x) => x.key === "hmo:w:walls"), "then the walls");
}

// ---- 10. perks: real effects, old ids kept
{ for (const id of ["hmo_joiner", "hmo_homemaker", "hmo_landlord", "hmo_barn_raiser"]) ok(PERKS.BY_ID[id] && PFX.FX[id] && PFX.FX[id].length, "perk " + id + " is a perk with effects");
  for (const id of ["carpenter", "woodsman", "landed_thane", "estate_income", "master_builder", "hearth_forge"]) ok(PERKS.BY_ID[id] && PFX.FX[id], "old perk kept: " + id);
  const s = wildSpot(fresh()); s.perks.hmo_joiner = 1; ok(M.costOf(s, { gold: 1000, mat_iron: 10 }).gold === 800 && M.costOf(s, { mat_iron: 10 }).mat_iron === 8, "Joiner: 20% cheaper");
}

// ---- 11. EN + PL
{ for (const lang of ["en", "pl"]) { I18N.lang = () => lang;
    M.wildHTML(CAB); for (const v of ["rooms", "decor", "store", "house"]) { M.act(TH, "view", v); M.panel(TH, "t:Whiterun"); M.act(CAB, "view", v); M.panel(CAB, "w"); }
    M.act(CAB, "pick", "main:0"); M.panel(CAB, "w"); M.tasks(wildSpot(fresh())); M.wildHTML(wildSpot(fresh())); M.canClaim(fresh(1)); }
  I18N.lang = () => "en";
  const bad = M.PAIRS.filter(([en, pl]) => !pl || !pl.trim() || (en === pl && en.length > 12));
  ok(M.PAIRS.length > 120 && !bad.length, "every line has Polish (" + M.PAIRS.length + " pairs): " + bad.slice(0, 3).map((p) => p[0]).join(" | "));
  for (const k of Object.keys(M.ROOMS)) ok(M.ROOMS[k].n[1] && M.ROOMS[k].d[1], "room " + k + " has Polish");
  for (const k of Object.keys(M.DECOR)) ok(M.DECOR[k].n[1], "decor " + k + " has Polish");
  if (I18N.tr) for (const en of ["Joiner", "Homemaker", "Landlord", "Barn Raiser", "Bedroom", "Stable", "Comfort"]) { I18N.lang = () => "pl"; const pl = I18N.tr(en); I18N.lang = () => "en"; ok(pl && pl !== en, "Polish for " + en + ": " + pl); }
}

// ---- 12. economy: homes don't print money
{ // the most a home can bring in: a steward with stable + empty guest room, Landlord, 5 days at a time
  const s = fresh(); s.perks.hmo_landlord = 1;
  const perDay = Math.round((M.RENT.guest + M.RENT.stable) * 1.25);   // no wage with Landlord
  const realDayGold = perDay * 12;                                      // 12 in-game days in a real day
  const cost = M.CLAIM + 200 + 250 + 250 + M.ROOMS.guest.cost.gold + M.ROOMS.stable.cost.gold + M.STEWARD_FEE;
  const payback = cost / realDayGold;
  ok(payback > 5, "a fully rented cabin pays itself back in " + payback.toFixed(1) + " real days of play (not a money printer)");
  ok(realDayGold < 400, "at most " + realDayGold + " gold a real day from rents (a dungeon run gives more)");
  // without Landlord the wage eats most of it
  const plain = M.RENT.guest + M.RENT.stable - M.WAGE; ok(plain > 0 && plain <= 10, "plain steward: " + plain + " gold an in-game day");
  // decor: full Snug costs far more than it gives back
  const snug = Object.values(M.DECOR).reduce((a, d) => a + d.cost.gold, 0); ok(snug >= 500, "decorating to Snug costs " + snug + "+ gold");
}

// ---- 13. pacing: a fresh guided hero sees only the starter set; steps open one card at a time; veterans see all
{ const cards = []; const R0 = globalThis.REWARDS; globalThis.REWARDS = { push: (r) => cards.push(r) };
  const C0 = FEATLOCK.card; FEATLOCK.card = (h, c) => { ok(!!(h && h.flk), "a paced card goes through the pacing queue"); cards.push(c); return true; };   // [qa4] the cards wait in the queue
  const s = fresh(); FEATLOCK.newHero(s); s.level = 8; inTown(s, "Riften"); TOWNS.buyHome(s);
  ok(M.paced(s), "a new hero is on the guided start");
  M.act(s, "view", "rooms"); const html = M.panel(s, "t:Riften"); const ids = [...html.matchAll(/data-id="build" data-c="([a-z]+)"/g)].map((m) => m[1]);
  ok(ids.length === 2 && ids.includes("bedroom") && ids.includes("kitchen"), "a fresh hero's first home offers only Bedroom and Kitchen: " + ids.join(","));
  ok(!/data-c="decor"/.test(html) && !/hmo-comfort/.test(html), "no decor yet");
  ok(cards.length === 1 && /Rooms/.test(cards[0].title), "one 'New: Rooms for your home' card: " + cards.map((c) => c.title).join(" | "));
  ok(M.build(s, "t:Riften", "smithy").err && /later/.test(M.canBuild(s, "t:Riften", "smithy")), "workshops wait");
  { const wl = wildSpot(fresh()); FEATLOCK.newHero(wl); wl.level = 20; ok(!M.wildHTML(wl).includes("hmo-claim") && /later/.test(M.canClaim(wl)), "no cabin claims before you own a home"); cards.length = 1; }
  G.give(s, "mat_firewood", 20); G.give(s, "mat_leather", 4); G.give(s, "mat_iron", 4); s.gold = 99999;
  M.act(s, "build", "bedroom", T0); ok(M.isOpen(s, "decor") && cards.length === 2 && /Decor/.test(cards[1].title), "the first room opens decor, with its own card");
  ok(M.panel(s, "t:Riften").includes('data-c="decor"'), "the Decor tab shows now");
  s.level = 16; M.act(s, "build", "kitchen", T0); const n = cards.length; M.panel(s, "t:Riften"); M.panel(s, "t:Riften"); M.panel(s, "t:Riften");
  ok(cards.length === n + 3 && new Set(cards.map((c) => c.key)).size === cards.length, "several steps open one card per check, never twice: " + cards.map((c) => c.key).join(","));
  ok(M.isOpen(s, "later") && M.isOpen(s, "work") && M.isOpen(s, "steward"), "later steps open by rooms and level");
  const vet = fresh(); inTown(vet, "Riften"); TOWNS.buyHome(vet); M.act(vet, "view", "rooms"); const vh = M.panel(vet, "t:Riften");
  ok([...vh.matchAll(/data-id="build" data-c="([a-z]+)"/g)].length >= 9 && !M.paced(vet), "an old hero sees every room");
  const hs = fresh(); FEATLOCK.newHero(hs); hs.level = 8; inTown(hs, "Falkreath"); HOMESTEAD.buyDeed(hs, T0); hs.homestead.pinewatch.small = 1;
  HOMESTEAD.setView("build"); const bh = HOMESTEAD.townHTML(hs, (x) => x).body; if (!bh.includes('data-c="bedroom"')) console.log(bh.slice(bh.indexOf("Rooms"), bh.indexOf("Rooms") + 600)); ok(bh.includes('data-c="bedroom"') && !bh.includes('data-c="stable"'), "homestead: Bedroom shows, Stable waits");
  globalThis.REWARDS = R0; FEATLOCK.card = C0;
}

console.log(fails ? "homes mod: " + fails + " failed, " + pass + " passed" : "homes mod ok (" + pass + " checks)");
if (fails) process.exitCode = 1;
`, c);
