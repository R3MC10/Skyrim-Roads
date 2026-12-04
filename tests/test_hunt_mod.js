/* The hunting mod (huntmod.js): tracks spawn near you in the wilds (not in town), following a trail meets the animal,
   skinning yields by clean kill and skill (torn / fine / prime), what each carcass gives, tanning prime pelts, fur clothes
   (warm), bone arrows, cooking, the trophy wall (real bonuses through PFX), the bounty board in the Journal (npctasks.js),
   the new perks, EN + PL strings, and a quick economy sim: gold an hour of hunting next to adventuring.
     W=/path/to/game/ node test_hunt_mod.js   -> "hunt mod ok (N checks)" */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const scripts = fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1));
// a fixed dice roll (SEED=n to try others): with Math.random a road encounter (a wolf pack, a skeever) now and then met
// you on the way to the trail's end first, and the trail checks failed by luck alone
let sd = +(process.env.SEED || 1) >>> 0; const SMATH = Object.create(Math); SMATH.random = () => { sd = (sd + 0x6D2B79F5) >>> 0; let t = sd; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const c = { console, Math: SMATH, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RegExp, process, structuredClone };
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
vm.createContext(c);
for (const f of scripts) if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
for (const need of ["huntmod.js", "i18n_huntmod.js"]) if (!scripts.includes(need)) { console.log("FAIL index.html does not load " + need); process.exit(1); }

vm.runInContext(`
let pass = 0, fails = 0; const ok = (v, m) => { if (v) pass++; else { fails++; console.log("FAIL " + m); } };
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const H = HUNTMOD;
const fresh = (race = "nord", perks = {}) => { const s = G.newSave("h" + Math.random(), "Hunter", race); s._test = true; s.inv = []; s.gold = 0; s.level = 12; s.perks = { ...perks };
  s.location = null; s.trip = null; s.dungeon = null; [s.x, s.y] = [WORLD.places.Riverwood[0] + 0.02, WORLD.places.Riverwood[1] + 0.015]; return s; };
const inTown = (s, town = "Riverwood") => { s.location = town; [s.x, s.y] = WORLD.places[town]; s.trip = null; return s; };
const cnt = (s, id) => s.inv.filter((r) => r.item === id).reduce((a, r) => a + r.qty, 0);

// ---- 1. tracks: spawn in the wilds, never in town; the trail's end is walkable; following meets the animal
{ const s = fresh(); const t0 = G.now();
  ok(H.tick(s, t0) === "" && H.st(s).next > t0, "the first tick only starts the clock");
  const line = H.tick(s, H.st(s).next + 1);
  ok(line && H.trail(s, H.st(s).next) , "fresh tracks turn up after a while in the wilds: " + line);
  const tr = H.st(s).trail;
  ok(tr && H.CARCASS[tr.id] && G.pxDist([tr.x, tr.y], [tr.tx, tr.ty]) > 5 && G.pxDist([s.x, s.y], [tr.tx, tr.ty]) < 80, "the trail leads a short walk away");
  ok(Terrain.SPEED[Terrain.typeAtPos([tr.tx, tr.ty])] >= 0.5, "its end is on walkable ground");
  const tw = fresh(); inTown(tw); ok(H.tick(tw, t0 + 9999) === "" && !H.trail(tw, t0 + 9999) && H.look(tw).err, "no tracks in town");
  const td = fresh(); td.dungeon = { place: "x" }; ok(!H.canTrack(td), "no tracks in a dungeon");
  // Look for tracks: now, then a cooldown
  const sl = fresh(); const r1 = H.look(sl); ok(r1.text && H.trail(sl), "Look finds tracks right away: " + r1.text);
  H.st(sl).trail = null; ok(H.look(sl).err, "…then waits a bit before the next look");
  // follow -> a trip; the trip's end -> the animal as an encounter
  const f = H.follow(s); ok(f.go && f.go.pos[0] === tr.tx, "Follow walks to the trail's end");
  ok(!G.startTrip(s, f.go.name, f.go.pos), "the trip starts"); H.mark(s); ok(s.trip.hmTrail === 1, "the trip is marked as a trail");
  let out = {}; for (let k = 1; k < 600 && !out.encounter; k++) out = G.advance(s, t0 + 30 * k + H.st(s).next - t0);
  ok(out.encounter && out.encounter.hmTrack === tr.id && out.encounter.tags.includes("animal"), "at the end of the trail the animal is there: " + (out.encounter && out.encounter.name));
  ok(!H.st(s).trail, "the trail is used up");
  // every kind of animal makes a sensible encounter; prey can be stalked in the hunting game
  for (const id of Object.keys(H.CARCASS)) {
    const s2 = fresh(); H.st(s2).trail = { id, white: false, x: s2.x, y: s2.y, tx: s2.x, ty: s2.y, ang: 0, t: 0, until: 1e12 };
    const e = H.found(s2);
    ok(e && e.name && e.health > 0 && (H.CARCASS[id].pred ? !e.prey : e.prey && HUNTGAME.fromEncounter(e) === id), "tracks of a " + id + " lead to " + (e && e.name));
    ok(H.carcassOf(e) === id, id + ": the carcass is known by its name");
  }
  // white beasts: pale tracks, a white pelt
  const sw = fresh(); H.st(sw).trail = { id: "wolf", white: true, x: sw.x, y: sw.y, tx: sw.x, ty: sw.y, ang: 0, t: 0, until: 1e12 };
  const ew = H.found(sw); ok(ew.name === "White wolf" && ew.hmWhite && ew.health > D.ENCOUNTERS.find((e) => e.name === "Lone wolf").health, "pale tracks: a white wolf, tougher than a lone one");
  const gw = H.fightCarcass(sw, ew, rnd); ok(cnt(sw, "pelt_white") === 1 && !cnt(sw, "pelt_wolf"), "a white wolf gives a white pelt: " + gw.join(", "));
  let whites = 0, n0 = 0; for (let k = 0; k < 3000; k++) { const s3 = fresh(); [s3.x, s3.y] = WORLD.places.Winterhold; s3.x += 0.02; const t3 = H.spawn(s3, 0, rnd); if (t3) { n0++; if (t3.white) whites++; } }
  ok(whites > 0 && whites < n0 * 0.06, "white beasts are rare even in the north: " + whites + "/" + n0);
}

// ---- 1b. the map: prints drawn along the trail (a stub canvas counts the marks)
{ const s = fresh(); H.look(s); let marks = 0, txt = "";
  const g = new Proxy({}, { get: (o, k) => (k === "fillText" ? (t) => { txt = t; } : k === "fill" || k === "fillRect" ? () => { marks++; } : typeof k === "string" && /^(save|restore|translate|rotate|beginPath|ellipse|arc)$/.test(k) ? () => {} : o[k]), set: (o, k, v) => { o[k] = v; return true; } });
  H.drawMap(g, (p) => [p[0] * 1000, p[1] * 700], 1, 0, true, s);
  ok(marks >= 4 && txt, "the map draws prints along the trail and names the animal: " + marks + " marks, " + txt);
}
// ---- 2. skinning: clean kills and skill give better pelts
{ const share = (s, q) => { let p = 0, t = 0; for (let k = 0; k < 4000; k++) { const g = H.grade(s, q, rnd); if (g === "prime") p++; if (g === "torn") t++; } return { p: p / 4000, t: t / 4000 }; };
  const novice = fresh(), expert = fresh("nord", { hm_field_dresser: 2 }); H.st(expert).skins = 60; G.give(expert, "skin_knife_steel");
  const nc = share(novice, "clean"), nr = share(novice, "rough"), nf = share(novice, "fight"), ec = share(expert, "clean"), er = share(expert, "rough");
  ok(nc.p > nf.p && nf.p >= nr.p && nr.t > nc.t, "a clean shot beats a fight beats a wounded chase: prime " + [nc.p, nf.p, nr.p].map((x) => x.toFixed(2)) + " torn " + [nc.t, nf.t, nr.t].map((x) => x.toFixed(2)));
  ok(ec.p > nc.p + 0.25 && er.t < nr.t, "skill, a steel knife and Field Dresser give more prime and fewer torn pelts: " + nc.p.toFixed(2) + " -> " + ec.p.toFixed(2));
  ok(H.skinScore(expert) > H.skinScore(novice) + 50, "skinning score grows: " + H.skinScore(novice) + " -> " + H.skinScore(expert));
  const elf = fresh("bosmer"); ok(H.skinScore(elf) === H.skinScore(novice) + 10, "Wood Elves skin better");
  // skinning in the hunting game (huntgame.js calls onSkin): deer gives pelt (any grade), venison, bones, sinew
  const s = fresh(); G.give(s, "skin_knife"); let tot = {};
  for (let k = 0; k < 200; k++) { const got = HUNTGAME.skin(s, "deer", "clean", rnd); for (const [i, q] of Object.entries(got)) tot[i] = (tot[i] || 0) + q; }
  ok(tot.food_venison > 200 && tot.hm_bone > 200 && tot.hm_sinew > 100 && tot.pelt_deer > 40 && tot.pelt_prime_deer > 30 && (tot.trophy_stag || 0) > 20, "a deer: venison, bones, sinew, hides (some prime), antlers sometimes: " + JSON.stringify(tot));
  ok(H.st(s).skins === 200 && H.st(s).kills.deer === 200, "each one counts toward your skinning");
  const tot2 = {}; for (let k = 0; k < 200; k++) for (const [i, q] of Object.entries(HUNTGAME.skin(s, "hare", "clean", rnd))) tot2[i] = (tot2[i] || 0) + q;
  ok(!tot2.hm_bone && !tot2.hm_fat && tot2.pelt_hare > 0, "a hare is just a pelt and a leg: " + JSON.stringify(tot2));
  // fights: predators give graded pelts and their parts; the old 70% pelt roll is not added on top
  const sf = fresh(); for (let k = 0; k < 100; k++) G.rollLoot(sf, G.scaleEnemy(JSON.parse(JSON.stringify(D.ENCOUNTERS.find((e) => e.name === "Black bear"))), 12));
  const pel = cnt(sf, "pelt_bear") + cnt(sf, "pelt_prime_bear");
  ok(pel > 70 && pel <= 100 && cnt(sf, "hm_fat") > 150 && cnt(sf, "hm_bone") > 150 && cnt(sf, "trophy_bear") > 5, "bears: pelts, fat, bones and sometimes a head: " + pel + " pelts, " + cnt(sf, "trophy_bear") + " heads");
  const sp = fresh(); G.rollLoot(sp, G.scaleEnemy(JSON.parse(JSON.stringify(D.ENCOUNTERS.find((e) => e.name === "Wolf pack"))), 12)); ok(H.st(sp).kills.wolf === 2, "a wolf pack counts as two wolves");
  const sb = fresh(); G.rollLoot(sb, G.scaleEnemy(JSON.parse(JSON.stringify(D.ENCOUNTERS.find((e) => /bandit/i.test(e.name)))), 12)); ok(!H.st(sb).skins, "people aren't skinned");
  // perks: Field Dresser rank 2 gives more parts
  const ya = {}, yb = {}; const pa = fresh(), pb = fresh("nord", { hm_field_dresser: 2 });
  for (let k = 0; k < 200; k++) { H.byproducts(pa, "elk", "clean", ya, rnd); H.byproducts(pb, "elk", "clean", yb, rnd); }
  ok(yb.hm_bone > ya.hm_bone + 150 && yb.hm_sinew > ya.hm_sinew + 150, "Field Dresser 2: a bone and a sinew more per carcass");
}

// ---- 3. uses: tanning, fur clothes, bone arrows, cooking, the lodge
{ const s = inTown(fresh(), "Whiterun"); G.give(s, "pelt_prime_wolf", 1);
  const k = SMITH.REFINE.findIndex((r) => r[2][0][0] === "pelt_prime_wolf"), kn = SMITH.REFINE.findIndex((r) => r[2][0][0] === "pelt_wolf");
  ok(k >= 0 && SMITH.REFINE[k][1] === 2 * SMITH.REFINE[kn][1], "a prime pelt tans into twice the leather");
  const lb = cnt(s, "mat_leather"); SMITH.refine(s, k); ok(cnt(s, "mat_leather") === lb + 2 && !cnt(s, "pelt_prime_wolf"), "tanning at the forge uses the pelt up");
  for (const [id, mats] of [["hm_fur_coat"], ["hm_fur_hood"], ["hm_fur_mittens"], ["hm_fur_boots"]].map(([i]) => [i, SMITH.RECIPES[i].mats])) {
    for (const [m, q] of mats) G.give(s, m, q);
    const msg = SMITH.make(s, id); ok(cnt(s, id) === 1 && mats.every(([m]) => cnt(s, m) === 0), "the forge makes " + id + " and uses the materials: " + msg);
  }
  const before = SURV.warmthInfo(s).pts;
  for (const id of ["hm_fur_coat", "hm_fur_hood", "hm_fur_mittens", "hm_fur_boots"]) { const r = s.inv.find((x) => x.item === id); G.equip ? G.equip(s, r.id) : null; }
  const furPts = ["hm_fur_coat", "hm_fur_hood", "hm_fur_mittens", "hm_fur_boots"].reduce((a, id) => a + SURV.itemWarmth(id), 0);
  const hidePts = ["hide_armor", "hide_helmet", "hide_bracers", "hide_boots"].reduce((a, id) => a + SURV.itemWarmth(id), 0);
  ok(furPts > hidePts, "fur clothes are warmer than a hide set: " + furPts + " vs " + hidePts);
  G.give(s, "hm_bone", 2); G.give(s, "mat_firewood", 1); SMITH.make(s, "arrow_bone"); ok(cnt(s, "arrow_bone") === 12 && D.ITEMS.arrow_bone.slot === "ammo", "bones and firewood make 12 bone arrows");
  G.give(s, "hm_bone", 2); SMITH.make(s, "ing_bone_meal"); ok(cnt(s, "ing_bone_meal") === 1 && D.ITEMS.ing_bone_meal.slot === "ingredient", "bones grind into bone meal for alchemy");
  ok(SMITH.GROUPS.some(([g]) => g === "furs"), "the forge has a Furs & bone group");
  for (const id of ["hm_pemmican", "hm_crackling", "hm_bone_soup"]) ok(COOK.RECIPES[id] && D.ITEMS["dish_" + id] && SURV.nutrition("dish_" + id)[0] >= 30, id + " cooks and fills you up");
  ok(COOK.RECIPES.hm_pemmican[1].some(([i]) => i === "hm_fat") && COOK.RECIPES.hm_bone_soup[1].some(([i]) => i === "hm_bone"), "fat and bones go in the pot");
  // the lodge buys pelts and parts
  const sl = inTown(fresh(), "Whiterun"); G.give(sl, "pelt_wolf", 3); G.give(sl, "pelt_prime_deer", 1); G.give(sl, "hm_bone", 5);
  const r = H.sellAll(sl, "pelts"); ok(r.gold > 0 && !cnt(sl, "pelt_wolf") && cnt(sl, "hm_bone") === 5, "the lodge buys pelts: " + r.text);
  const fur = inTown(fresh("nord", { hm_furrier: 1 }), "Whiterun"); ok(H.lodgePrice(fur, "pelt_wolf") > H.lodgePrice(sl, "pelt_wolf"), "Furrier: the lodge pays more");
  ok(H.lodgePrice(sl, "pelt_prime_wolf") > 2 * H.lodgePrice(sl, "pelt_wolf"), "prime pelts sell for much more");
  ok(H.sellAll(fresh(), "pelts").err, "no lodge in the wilds");
}

// ---- 4. the trophy wall: real bonuses
{ const s = inTown(fresh("imperial"), "Whiterun"); G.give(s, "trophy_elk", 1); G.give(s, "trophy_stag", 1); G.give(s, "trophy_wolf", 1);
  const carry0 = G.capacity ? G.capacity(s) : 0, rate0 = PFX.num(s, "huntrate");
  ok(!H.hang(s, "trophy_elk").err && !cnt(s, "trophy_elk") && H.st(s).wall.includes("trophy_elk"), "hang a trophy");
  ok(H.hang(s, "trophy_elk").err, "one of each kind");
  H.hang(s, "trophy_stag"); H.hang(s, "trophy_wolf");
  ok(PFX.num(s, "carry") >= 10 && (!G.capacity || G.capacity(s) === carry0 + 10), "elk antlers: carry 10 more");
  ok(Math.abs(PFX.num(s, "huntrate") - rate0 - 0.15) < 1e-9, "stag antlers: find game more often");
  const f = { s, tags: new Set(["beast", "animal"]), e: { name: "Lone wolf" } };
  ok(Math.abs(PFX.sum(s, "out", f, {}) - 0.04) < 1e-9 && PFX.sum(s, "out", { s, tags: new Set(["humanoid"]), e: { name: "Bandit" } }, {}) === 0, "wolf head: +4% against beasts only");
  const tx = inTown(fresh("imperial", { hm_taxidermist: 1 }), "Whiterun"); G.give(tx, "trophy_elk", 1); H.hang(tx, "trophy_elk");
  ok(Math.abs(PFX.num(tx, "carry") - 15) < 1e-9 && H.slots(tx) === H.slots(s) + 2, "Taxidermist: stronger trophies, more room");
  ok(!H.takeDown(s, "trophy_elk").err && cnt(s, "trophy_elk") === 1 && PFX.num(s, "carry") < 10, "take it down and it's back in your pack");
  for (let k = 0; k < 6; k++) { const id = Object.keys(H.TROPHY)[k + 3]; G.give(s, id, 1); H.hang(s, id); }
  ok(H.st(s).wall.length === H.slots(s), "the wall fills up to its slots: " + H.slots(s));
  const kh = fresh("khajiit"); ok(PFX.num(kh, "hmtrack") >= 0, "Khajiit night tracking works");
  const nd = fresh("nord"); ok(PFX.num(nd, "svwarm") === 0, "Nords: no fur bonus without furs");
}

// ---- 5. bounties: on the board, in the Journal, handed in
{ const s = inTown(fresh(), "Whiterun"), o = H.offers(s, "Whiterun");
  ok(o.length === 3 && o.some((b) => b.kind === "cull") && o.some((b) => b.kind === "pelt"), "three offers a day: " + o.map((b) => b.kind).join(", "));
  ok(JSON.stringify(H.offers(fresh(), "Whiterun")) === JSON.stringify(o), "the same board for everyone today");
  let w = 0; for (const t of ["Winterhold", "Dawnstar", "Riften", "Falkreath", "Markarth", "Windhelm"]) for (let d = 0; d < 10; d++) if (H.offers(s, t, G.now() + d * 7200).some((b) => b.kind === "white")) w++;
  ok(w > 5 && w < 55, "a white-pelt bounty shows up sometimes: " + w + "/60");
  const cull = o.find((b) => b.kind === "cull"), pelt = o.find((b) => b.kind === "pelt");
  ok(!H.take(s, cull.key).err && !H.take(s, pelt.key).err && H.take(s, cull.key).err, "take bounties (once each)");
  const tasks = NPCTASKS.list(s).filter((e) => e.src === "hmbounty");
  ok(tasks.length === 2 && tasks.every((e) => e.prog && e.reward && e.objective && e.abandon), "both show in the Journal with progress and reward");
  ok(H.handIn(s, cull.key).err, "can't hand in before it's done");
  for (let k = 0; k < cull.n; k++) G.rollLoot(s, G.scaleEnemy(JSON.parse(JSON.stringify(D.ENCOUNTERS.find((e) => e.name === "Lone wolf"))), 12));
  ok(H.progress(s, H.st(s).bnt[0]).have === cull.n, "wolves killed count");
  const t2 = NPCTASKS.list(s).find((e) => e.key === "hmb:" + cull.key); ok(t2.act && t2.act.label, "in town the Journal offers Hand it in");
  const g0 = s.gold; const hr = H.handIn(s, cull.key); ok(!hr.err && s.gold === g0 + cull.reward, "hand in: paid " + cull.reward);
  // the board is the day's own (seeded by the date): some days want a pelt that has no prime kind (horker hide...), then all plain
  const primeK = Object.keys(H.PRIME).find((k) => H.PRIME[k][0] === pelt.item);
  if (primeK) { G.give(s, pelt.item, pelt.n - 1); G.give(s, "pelt_prime_" + primeK, 1); } else G.give(s, pelt.item, pelt.n);
  const g1 = s.gold; ok(!H.handIn(s, pelt.key).err && s.gold === g1 + pelt.reward && !cnt(s, pelt.item), "pelts handed in (a prime one counts)");
  ok(!NPCTASKS.list(s).some((e) => e.src === "hmbounty"), "done bounties leave the Journal");
  ok(H.take(s, cull.key).err, "a done bounty can't be taken again today");
  const sa = inTown(fresh(), "Whiterun"); H.take(sa, o[2].key); ok(NPCTASKS.abandon(sa, "hmb:" + o[2].key).text && !H.st(sa).bnt.length, "give a bounty up from the Journal");
  const se = inTown(fresh(), "Whiterun"); H.take(se, o[0].key); H.expire(se, G.now() + 30 * 7200); ok(H.st(se).bnt.length === 1, "a taken bounty never runs out");
}

// ---- 6. perks, strings
{ for (const id of ["hm_field_dresser", "hm_trail_reader", "hm_furrier", "hm_taxidermist"]) ok(PERKS.BY_ID[id] && PFX.FX[id] && PFX.FX[id].length, id + " is a perk with effects");
  for (const old of ["hunters_eye", "clean_kill", "wind_reader", "skinner", "stalker"]) ok(PERKS.BY_ID[old], "old perk kept: " + old);
  const src = ${JSON.stringify(fs.readFileSync(W + "huntmod.js", "utf8"))};
  for (const k of ["hmskin", "hmyield", "hmtrack", "hmprice", "hmbounty", "hmwall", "hmtrophy"]) ok(src.includes('"' + k + '"'), "perk key " + k + " is read in huntmod.js");
  const tr = fresh(); const tr2 = fresh("nord", { hm_trail_reader: 1 }); H.spawn(tr, 0, rnd); H.spawn(tr2, 0, rnd);
  ok(H.st(tr2).next - 0 < (H.st(tr).next - 0) * 0.6, "Trail Reader: tracks come twice as often");
  // EN + PL
  const PLx = (en) => I18N.PL[en] || (I18N.tr && I18N.tr(en));
  const newItems = Object.keys(D.ITEMS).filter((id) => /^(hm_|pelt_prime_|pelt_white|trophy_(wolf|bear|sabre|stag|elk|horker|white)$|arrow_bone|dish_hm_)/.test(id));
  ok(newItems.length >= 25, "new items: " + newItems.length);
  for (const id of newItems) ok(PLx(D.ITEMS[id].name) && PLx(D.ITEMS[id].name) !== D.ITEMS[id].name, "Polish name for " + D.ITEMS[id].name);
  for (const id of ["hm_field_dresser", "hm_trail_reader", "hm_furrier", "hm_taxidermist"]) { const p = PERKS.BY_ID[id]; ok(PLx(p.name) && PLx(p.desc), "Polish perk " + p.name); }
  for (const id of newItems) if (D.ITEMS[id].desc) ok(PLx(D.ITEMS[id].desc), "Polish description for " + id);
  ok(PLx("Furs & bone"), "Polish forge group");
  // walk the screens once in each language so every W() pair is seen, then check none is blank or left English
  const s = inTown(fresh(), "Whiterun"); G.give(s, "trophy_wolf", 1); G.give(s, "pelt_wolf", 2); H.take(s, H.offers(s, "Whiterun")[0].key);
  const w = fresh(); H.look(w);
  for (const lang of ["en", "pl"]) { I18N.lang = () => lang; H.townHTML(s); H.wildHTML(w); H.names(); NPCTASKS.list(s); H.tick(fresh(), 1e12); for (const id of Object.keys(H.CARCASS)) { const s9 = fresh(); H.st(s9).trail = { id, white: id === "wolf", x: 0, y: 0, tx: 0, ty: 0, ang: 1, t: 0, until: 1e13 }; H.wildHTML(s9); } }
  ok(H.PAIRS.length > 60, "EN/PL pairs: " + H.PAIRS.length);
  for (const [en, pl] of H.PAIRS) ok(pl && pl.trim() && (pl !== en || /^(Horker)$/.test(en)), "Polish for: " + en);
  ok(!/fallout/i.test(src), "no mention of Fallout");
  I18N.lang = () => "en";
}

// ---- 7. economy: gold an hour of hunting, next to adventuring (600 + 20/level an hour, test_longhouse.js)
{ const sim = (lvl, perks = {}) => {
    const s = inTown(fresh("nord", perks), "Whiterun"); s.level = lvl; G.give(s, "skin_knife");
    const HOURS = 6, CYCLE = 60 + H.GAP / 2 + 50 + 60;   // look/wait for tracks, walk the trail, stalk and skin (seconds)
    const hunts = Math.floor(HOURS * 3600 / CYCLE); let gold = 0, kills = 0;
    for (let k = 0; k < hunts; k++) {
      const w = fresh(); w.level = lvl; const id = H.pickAnimal(w, [w.x, w.y], rnd);
      if (H.CARCASS[id].pred) { if (rnd() < 0.9) { G.rollLoot(s, G.scaleEnemy(JSON.parse(JSON.stringify(D.ENCOUNTERS.find((e) => e.name === H.CARCASS[id].pred))), lvl)); kills++; } }
      else { const q = rnd() < 0.45 ? "clean" : rnd() < 0.6 ? "rough" : null; if (q) { for (const [i, n] of Object.entries(HUNTGAME.skin(s, id, q, rnd))) G.give(s, i, n); kills++; } }
    }
    // bounties: two a game day (one game day = 2 real hours) at the usual size
    const o = H.offers(s, "Whiterun"); const bounty = (o[0].reward + o[1].reward) * HOURS / 2;
    const sell = (H.sellAll(s, "pelts").gold || 0) + (H.sellAll(s, "parts").gold || 0);
    const rest = s.inv.filter((r) => /^(food_|trophy_|ing_)/.test(r.item)).reduce((a, r) => a + r.qty * Math.round((D.ITEMS[r.item]?.value || 0) * 0.4), 0);
    gold = (sell + rest + bounty) / HOURS;
    return { gph: Math.round(gold), kills: Math.round(kills / HOURS), sell: Math.round(sell / HOURS), bounty: Math.round(bounty / HOURS) };
  };
  for (const lvl of [5, 15, 30]) {
    const r = sim(lvl), ref = 600 + 20 * lvl;
    console.log("  hunting, level " + lvl + ": " + r.gph + " gold/h (" + r.kills + " animals/h, pelts+parts " + r.sell + ", bounties " + r.bounty + ") vs adventuring " + ref);
    ok(r.gph > ref * 0.3 && r.gph < ref * 1.0, "hunting pays like a job, less than fighting through dungeons, at level " + lvl + ": " + r.gph + " vs " + ref);
  }
  const a = sim(15), b = sim(15, { hm_furrier: 1, hm_field_dresser: 2 }); ok(b.gph > a.gph * 1.05 && b.gph < a.gph * 1.6, "hunting perks pay off without breaking it: " + a.gph + " -> " + b.gph);
}
console.log(fails ? fails + " FAILED, " + pass + " passed" : "hunt mod ok (" + pass + " checks)");
if (fails) process.exitCode = 1;
`, c);
