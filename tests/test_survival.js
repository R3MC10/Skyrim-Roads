const __GAME = process.env.W || require("path").join(__dirname, "../game/");
// survival.js: warmth (clothing, regions, wet, races, perks), food / drink / rest, camping, shared party camps and meals,
// save round-trip, old saves, and long-travel sims (gentle: never kills, doesn't nag, consumables cheap)
const fs = require("fs"), vm = require("vm");
const W = process.env.W || __GAME + "";
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String };
vm.createContext(c);
for (const f of ["data.js", "world.js", "terrain.js", "solworld.js", "formulas.js", "perks.js", "perkfx.js", "racefx.js", "legendary.js", "powers.js", "engine.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "weatherfx.js", "enchanting.js", "quests.js", "horses.js", "horsetravel.js", "cooking.js", "party.js", "survival.js", "smithing.js", "ammo.js"])
  if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
vm.runInContext(`
let n = 0; const OK = (x, m) => { if (!x) throw new Error("FAIL " + m); n++; };
const realW = WEVENTS.weather;
const force = (id) => { WEVENTS.weather = (pos, t) => ({ ...realW(pos, t), id, name: WEVENTS.W[id][0], icon: WEVENTS.W[id][1], speed: WEVENTS.W[id][2], sneak: WEVENTS.W[id][3], encounters: WEVENTS.W[id][4] }); };
const mk = (where = "Whiterun", race = "breton") => { const s = G.newSave("sv" + Math.random(), "Sv", race); s.location = null; s.trip = null; [s.x, s.y] = WORLD.places[where]; s.level = 15; for (const sl of ["chest", "head", "hands", "feet"]) G.unequip(s, sl); s.coldV = 0; return s; };
const road = (s) => { s.location = null; s.trip = { status: "travel", path: [[s.x, s.y]], idx: 0, log: [] }; };
const T0 = G.now();
/* run t0 → t0 + mins (real minutes) in 1-minute steps, cold meter too */
function run(s, t0, mins, each) { let t = t0; for (let i = 0; i < mins; i++) { t += 60; WFX.cold(s, t); SURV.update(s, t); if (each) each(s, t, i); } return t; }
force("clear");

// ---- old saves get sensible starting values; nothing breaks on odd data
let s = mk(); delete s.sv;
const v0 = SURV.st(s, T0);
OK(v0.food === 80 && v0.drink === 80 && v0.rest === 85 && v0.wet === 0, "an old save starts fed, not thirsty, fairly rested and dry");
s.sv = { food: "x", drink: null, rest: NaN, wet: undefined, t: 1e15 }; SURV.st(s, T0);
OK(s.sv.food === 80 && s.sv.drink === 80 && s.sv.rest === 85 && s.sv.wet === 0 && s.sv.t === T0, "broken survival data is repaired");
OK(WFX.on({ survival: false }), "survival can't be switched off");

// ---- save round-trip
s = mk(); road(s); SURV.st(s, T0); run(s, T0, 60);
const copy = JSON.parse(JSON.stringify(s));
OK(copy.sv && copy.sv.food === s.sv.food && copy.sv.drink === s.sv.drink && copy.sv.rest === s.sv.rest, "the survival state survives a save round-trip");
SURV.update(copy, T0 + 61 * 60); OK(copy.sv.food <= s.sv.food, "a loaded save carries on");

// ---- rates: road faster than town, nothing counted while the game is closed
s = mk(); road(s); SURV.st(s, T0); run(s, T0, 60); const roadLoss = 80 - s.sv.food;
const s2 = mk("Whiterun"); s2.location = "Whiterun"; SURV.st(s2, T0); run(s2, T0, 60); const townLoss = 80 - s2.sv.food;
OK(roadLoss > 10 && roadLoss < 25, "an hour on the road: a little hungrier " + roadLoss.toFixed(1));
OK(townLoss < roadLoss * 0.5, "in town hunger drops much slower " + townLoss.toFixed(1));
s = mk(); road(s); SURV.st(s, T0); SURV.update(s, T0 + 8 * 3600);
OK(s.sv.food >= 80 - 0.28 * 10 - 0.01 && s.sv.drink >= 80 - 0.4 * 10 * 2, "8 hours closed counts at most 10 minutes: " + s.sv.food + "/" + s.sv.drink);

// ---- never kills, only small minuses
s = mk(); road(s); SURV.st(s, T0); const tEnd = run(s, T0, 30 * 60);
OK(s.sv.food === 0 && s.sv.drink === 0 && s.sv.rest === 0, "30 hours with nothing: every need at its bottom");
OK(G.curHealth(s, tEnd) > 0 && G.maxHealth(s) >= 70 && G.maxStamina(s) >= 60 && G.maxMagicka(s) > 0, "...but alive with modest minuses: hp " + G.maxHealth(s) + " sp " + G.maxStamina(s));
OK((s.fx || []).filter((f) => f.src === "surv").every((f) => f.mag >= -25), "no survival effect is bigger than -25");
OK(SURV.effects(s, tEnd).some((e) => e.name === "Starving") && SURV.effectLines(s, tEnd).length >= 3, "starving, parched and exhausted show up as plain lines");
const sp0 = G.maxStamina(s); s.sv.food = 90; SURV.apply(s, tEnd); OK(G.maxStamina(s) > sp0 && SURV.effects(s, tEnd).some((e) => e.name === "Well fed"), "well fed: a small plus");

// ---- eating and drinking
s = mk(); SURV.st(s, T0); s.sv.food = 30; s.sv.drink = 30;
G.give(s, "food_bread"); let m = COOK.eatFood(s, s.inv.find((r) => r.item === "food_bread").id, T0);
OK(s.sv.food > 45 && /bread/i.test(m), "bread fills you up: " + s.sv.food);
G.give(s, "water_skin"); m = COOK.eatFood(s, s.inv.find((r) => r.item === "water_skin").id, T0);
OK(s.sv.drink >= 75 && s.inv.some((r) => r.item === "water_skin_empty") && /waterskin/i.test(m), "a waterskin quenches thirst and leaves an empty skin");
s.sv.food = 10; G.give(s, "dish_venison_stew"); COOK.eatFood(s, s.inv.find((r) => r.item === "dish_venison_stew").id, T0);
OK(s.sv.food >= 60 && (s.fx || []).some((f) => f.src === "food"), "a cooked stew fills a lot and keeps its buff");
s.sv.food = 20; G.give(s, "food_venison"); COOK.eatFood(s, s.inv.find((r) => r.item === "food_venison").id, T0); OK(s.sv.food > 30, "raw meat helps a little");
const dr = s.sv.drink; s.sv.drink = 20; G.give(s, "potion_health_minor"); const pr = s.inv.find((r) => r.item === "potion_health_minor"); if (pr) { TOWNS.drink(s, pr.id, T0); OK(s.sv.drink > 20, "a potion wets the throat a little"); }
OK(SURV.nutrition("fish_salmon")[0] > 0 && SURV.nutrition("dish_fish_soup")[1] > 0, "fish and soups have nutrition values");
for (const id of ["water_skin", "food_bread", "food_dried_meat", "sv_tent", "sv_bedroll", "fur_cloak"]) OK(D.SHOP_STOCK.general.includes(id) && G.itemStats(id), "general stores sell " + id);
// the inn's hot meal
s = mk("Whiterun"); s.location = "Whiterun"; s.gold = 50; SURV.st(s, T0); s.sv.food = 10; s.sv.drink = 10;
if (TOWNS.INNS.Whiterun) { m = SURV.act(s, "meal", T0); OK(s.sv.food === 100 && s.sv.drink === 100 && s.gold === 50 - SURV.mealPrice(s), "a hot meal at the inn: full for a few coins"); }
// a bed anywhere (s.rested) restores rest and dries you
s = mk(); SURV.st(s, T0); s.sv.rest = 10; s.sv.wet = 80; s.rested = T0 + 2400; SURV.update(s, T0 + 1);
OK(s.sv.rest === 100 && s.sv.wet === 0, "sleeping in a bed (inn, home, hall) rests you fully and dries you");

// ---- warmth: every piece of armour and clothing
const has = (id) => !!D.ITEMS[id];
OK(SURV.itemWarmth("hide_armor") > SURV.itemWarmth("steel_armor") || !has("steel_armor"), "hide is warmer than steel plate");
let warmCount = 0, armCount = 0;
for (const [id, it] of Object.entries(D.ITEMS)) if (["chest", "head", "hands", "feet"].includes(it.slot)) { armCount++; if (SURV.itemWarmth(id) > 0) warmCount++; }
OK(armCount > 20 && warmCount === armCount, "every armour and clothing piece has a warmth value (" + warmCount + "/" + armCount + ")");
s = mk(); G.give(s, "fur_cloak"); OK(SURV.warmth(s) >= 0.5, "a fur cloak in the pack is half your warmth");
s = mk(); G.equip(s, G.give(s, "hide_armor")); G.equip(s, G.give(s, "hide_helmet")); OK(SURV.warmth(s) >= 0.5 && SURV.warmthInfo(s).parts.length === 2, "hide armour + helmet: warm, with a breakdown");

// ---- cold: blizzards, wet clothes, races, perks, regions
const coldAfter = (s, mins, wx = "blizzard") => { force(wx); road(s); s.coldT = T0; s.coldV = 0; SURV.st(s, T0); s.sv.t = T0; WFX.cold(s, T0 + mins * 60); return s.coldV; };
const naked = coldAfter(mk("Winterhold"), 20);
OK(naked >= 70, "20 minutes naked in a Winterhold blizzard: freezing " + naked);
const furred = mk("Winterhold"); G.give(furred, "fur_cloak"); G.equip(furred, G.give(furred, "hide_armor")); G.equip(furred, G.give(furred, "hide_helmet"));
OK(coldAfter(furred, 20) < naked * 0.5, "fur and hide keep most of it out");
const wetS = mk("Winterhold"); SURV.st(wetS, T0).wet = 100; const wetC = coldAfter(wetS, 10), dryC = coldAfter(mk("Winterhold"), 10);
OK(wetC > dryC * 1.4 || wetC >= 100, "soaked clothes let the cold in faster " + dryC + " → " + wetC);
OK(coldAfter(mk("Winterhold", "nord"), 10) < dryC * 0.75, "Nords feel the cold less");
const thick = mk("Winterhold"); thick.perks = { ...(thick.perks || {}), sv_bundled_up: 1, sv_thick_blood: 1 }; OK(coldAfter(thick, 10) < dryC, "Bundled Up and Thick Blood keep you warmer");
OK(PERKS.BY_ID.sv_campcraft && PERKS.BY_ID.sv_trail_hardened && PERKS.BY_ID.sv_hearty_cook && PERKS.BY_ID.weathered_traveller, "new survival perks join the trees; old perk ids stay");
const indoor = mk("Winterhold"); indoor.dungeon = { id: "x" }; OK(SURV.exposure(indoor, T0, 3) === 0, "no cold indoors in a dungeon");
// regions (the new campaign's zones), stubbed
const realZ = SURV.zone; const zoneAs = (z) => { globalThis.NCREGIONS = { zoneAt: () => z }; };
const base = SURV.exposure(mk("Whiterun"), T0, 0.6);
zoneAs("Far-North"); OK(SURV.exposure(mk("Whiterun"), T0, 0.6) > base * 2, "the far north is bitter cold");
zoneAs("Deepvault"); OK(SURV.exposure(mk("Whiterun"), T0, 2) === 0, "deep underground: no cold");
zoneAs("Ashfold"); force("clear"); let hs = mk("Whiterun"); road(hs); OK(SURV.exposure(hs, T0, 1) === 0 && SURV.heat(hs, T0) >= 1, "the ash is hot, not cold");
const hotDrink = SURV.rates(hs, T0).drink; const du = mk("Whiterun", "dunmer"); road(du); const duDrink = SURV.rates(du, T0).drink;
zoneAs(null); const coolDrink = SURV.rates(hs, T0).drink;
OK(hotDrink > coolDrink * 2 && duDrink < hotDrink * 0.8, "heat makes you thirsty (" + coolDrink.toFixed(2) + " → " + hotDrink.toFixed(2) + "), Dark Elves less (" + duDrink.toFixed(2) + ")");
delete globalThis.NCREGIONS;

// ---- wet: rain soaks, fires dry
force("rain"); s = mk(); road(s); SURV.st(s, T0); run(s, T0, 15); OK(s.sv.wet >= 30, "a quarter hour in the rain: wet " + s.sv.wet);
force("clear"); s.trip = null; s.camp = { pos: [s.x, s.y], until: T0 + 3600 * 3 }; const w1 = s.sv.wet; run(s, T0 + 15 * 60, 5); OK(s.sv.wet < w1 - 30, "by a fire you dry quickly " + w1 + " → " + s.sv.wet);
s = mk(); SURV.st(s, T0); s.sv.wet = 60; s.perks = { ...(s.perks || {}), sv_bundled_up: 1 }; const r1 = SURV.rates(s, T0).wet; s.perks.sv_bundled_up = 0; OK(r1 < SURV.rates(s, T0).wet, "Bundled Up dries you faster");

// ---- camping: fire, tent, sleep, follower wood
s = mk(); SURV.st(s, T0); OK(/Firewood/.test(COOK.makeCamp(s, T0)), "no wood, no fire");
s.follower = { id: "lydia" }; m = COOK.makeCamp(s, T0); OK(COOK.campLit(s, T0) && /follower/i.test(m), "a follower gathers wood once a day: " + m);
s.camp = null; OK(/Firewood/.test(COOK.makeCamp(s, T0 + 60)), "...only once a day");
s = mk(); s.perks = { ...(s.perks || {}), sv_campcraft: 2 }; G.give(s, "mat_firewood"); COOK.makeCamp(s, T0); OK(s.camp.until - T0 >= COOK.CAMP_MIN * 60 * 2 - 1, "Campcraft: fires burn longer");
s = mk(); SURV.st(s, T0); s.sv.rest = 20;
OK(/fire|tent/i.test(SURV.act(s, "sleep", T0)), "can't sleep in the open with nothing");
G.give(s, "sv_tent"); SURV.act(s, "tent", T0); OK(SURV.tentHere(s), "pitch a tent");
SURV.act(s, "sleep", T0); OK(s.sv.rest >= 85 && s.sv.rest < 100, "a tent alone: good sleep " + s.sv.rest);
G.give(s, "mat_firewood"); COOK.makeCamp(s, T0); s.sv.rest = 20; SURV.act(s, "sleep", T0); OK(s.sv.rest === 100, "tent + fire: a full night's sleep");
OK(/not tired/i.test(SURV.act(s, "sleep", T0)), "can't sleep when rested");
force("blizzard"); s.coldV = 0; s.coldT = T0; WFX.cold(s, T0 + 300); OK(s.coldV < 10, "by your fire, even a blizzard can't freeze you");
force("clear");
const town = mk("Whiterun"); town.location = "Whiterun"; OK(/inn|town/i.test(SURV.act(town, "sleep", T0)), "in town you sleep at the inn");
// water: drink and fill at rivers (water stubbed) and in town
s = mk("Whiterun"); s.location = "Whiterun"; SURV.st(s, T0); s.sv.drink = 10; G.give(s, "water_skin_empty", 2);
SURV.act(s, "fill", T0); OK(s.inv.filter((r) => r.item === "water_skin").reduce((a, r) => a + r.qty, 0) === 2 && s.sv.drink === 100, "fill waterskins (and drink) in town");
s = mk(); s.location = null; SURV.st(s, T0); s.sv.drink = 10; OK(/no water|nothing/i.test(SURV.act(s, "drink", T0)) || s.sv.drink > 10, "drink with nothing: a clear message");

// ---- party: shared camps and shared meals
const A = mk(), B = mk(); B.x = A.x + 0.0005; SURV.st(A, T0); SURV.st(B, T0);
G.give(A, "mat_firewood"); COOK.makeCamp(A, T0);
const party = { id: "p1", leader: A.id, members: [{ id: A.id }, { id: B.id }] };
const cardOf = (id) => (id === A.id ? { id: A.id, name: "Ann", x: A.x, y: A.y, ...SURV.cardBits(A, T0) } : { id: B.id, name: "Bo", x: B.x, y: B.y, ...SURV.cardBits(B, T0) });
SURV.mount({ S: () => B, party: () => party, cardOf });
OK(PARTY.cardBits(A, party).sv && PARTY.cardBits(A, party).sv.fire, "the party card carries your fire");
OK(!COOK.campLit(B, T0) && SURV.fireNear(B, T0) && COOK.canCook(B), "Bo sits at Ann's fire: warms and can cook there");
force("blizzard"); B.coldV = 50; B.coldT = T0; road(B); B.trip = null; WFX.cold(B, T0 + 300); OK(B.coldV < 50, "...and warms up at it " + B.coldV);
force("clear");
SURV.mount({ S: () => A, party: () => party, cardOf });
G.give(A, "dish_venison_stew"); m = COOK.eatFood(A, A.inv.find((r) => r.item === "dish_venison_stew").id, T0 + 10);
OK(/share/i.test(m) && A.sv.meal, "a meal at the party fire is shared: " + m);
SURV.mount({ S: () => B, party: () => party, cardOf });
B.sv.food = 20; const got = SURV.takeShares(B, T0 + 20); OK(B.sv.food >= 45 && /Ann/.test(got), "Bo gets a share at the same fire: " + got);
const again = SURV.takeShares(B, T0 + 30); OK(!again, "a meal is shared only once");
const C = mk(); C.y = A.y + 0.2; SURV.st(C, T0); SURV.mount({ S: () => C, party: () => ({ ...party, members: [...party.members, { id: C.id }] }), cardOf: (id) => (id === C.id ? null : cardOf(id)) });
OK(!SURV.fireNear(C, T0) && !SURV.takeShares(C, T0 + 20), "a mate far away gets no fire and no share");
SURV.mount(null);

// ---- long-travel sims: doesn't nag, stays cheap, sensible with basic care
function sim(where, wx, hours, kit) {
  force(wx); const s = mk(where); SURV.st(s, T0); road(s); s.gold = 0;
  let warns = 0, spent = 0, t = T0, eats = 0, drinks = 0;
  const shop = { water_skin: 4, food_bread: 3 };
  for (let i = 0; i < hours * 60; i++) {
    t += 60; const ph = i % 120;            // a two-hour loop: 90 min on the road, 30 min in a town
    if (ph < 90) road(s); else { s.trip = null; s.location = where; }
    if (ph === 90 && kit) { s.rested = t; }   // a night at an inn every two hours of play
    WFX.cold(s, t); SURV.update(s, t); if (SURV.warn(s, t)) warns++;
    if (kit) {
      if (s.sv.food < 40) while (s.sv.food < 80) { G.give(s, "food_bread"); spent += shop.food_bread; COOK.eatFood(s, s.inv.find((r) => r.item === "food_bread").id, t); eats++; }   // tap Eat until full
      if (s.sv.drink < 40) { G.give(s, "water_skin"); spent += shop.water_skin; COOK.eatFood(s, s.inv.find((r) => r.item === "water_skin").id, t); drinks++; }
    }
  }
  s.location = null;
  return { s, warns, spent, eats, drinks, perHour: spent / hours, low: ["food", "drink", "rest"].filter((k) => s.sv[k] < 15) };
}
const easy = sim("Whiterun", "clear", 10, true);
OK(easy.warns <= 6, "10 hours of play with basic care: few heads-ups (" + easy.warns + ")");
OK(easy.perHour < 8, "food and water cost little: " + easy.perHour.toFixed(1) + " gold an hour (" + easy.eats + " meals, " + easy.drinks + " drinks)");
OK(!easy.low.length, "with basic care nothing drops to its worst tier");
const careless = sim("Whiterun", "clear", 10, false);
OK(careless.warns <= 3, "no care at all: each need warns once, not over and over (" + careless.warns + ")");
const north = sim("Winterhold", "snow", 6, true);
OK(north.perHour < 12, "the snowy north costs a little more but stays affordable: " + north.perHour.toFixed(1));
console.log("10h easy: " + easy.eats + " meals, " + easy.drinks + " drinks, " + easy.perHour.toFixed(1) + " gold/h, " + easy.warns + " heads-ups · north 6h: " + north.perHour.toFixed(1) + " gold/h");

// ---- HUD and sheet render
s = mk(); SURV.st(s, T0); s.sv.food = 10;
const hud = SURV.hudHTML(s, T0); OK(/svhud/.test(hud) && /Warmth/.test(hud) && /Hungry|Starving/.test(hud) && /bad|low/.test(hud), "the HUD strip shows four meters and flags the low one");
OK(WFX.coldHTML(s, T0) === hud, "the old cold bar now draws the survival strip");
const sheet = SURV.infoHTML(s, T0); OK(/Clothing warmth/.test(sheet) && /How it works/.test(sheet) && /data-act="close"/.test(sheet), "the details sheet renders");
OK(!/Whiterun|Winterhold|Skyrim/.test(sheet + hud + SURV.HELP.join(" ")), "no hard-coded place names in survival text");
console.log("survival ok · " + n + " checks");
`, c);
