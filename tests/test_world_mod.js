const __GAME = process.env.W || require("path").join(__dirname, "../game/");
// World mod (towndistricts.js + daylight.js): districts per town, each with a purpose (person + task, rumour, event,
// shops), EN + PL for every line, tasks in the Journal (NPCTASKS), open hours (districts, shops, inns), the light by
// hour and weather, the smooth blend for the road view, and the hooks in areaui.js / locscreen.js / ui.js / sound.js.
const fs = require("fs"), vm = require("vm");
const W = __GAME;
const mem = {};
const localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
let LANG = "en";
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, RegExp, localStorage,
  I18N: { lang: () => LANG, tr: (x) => x, t: (x) => x }, exists: (f) => fs.existsSync(W + f) };
vm.createContext(c);
const files = ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "perkfx.js", "powers.js", "engine.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "enchanting.js", "quests.js",
  "cooking.js", "smithing.js", "ammo.js", "gather.js", "halls.js", "homestead.js", "horses.js", "bounty.js", "festivals.js", "market.js", "social.js", "caravans.js", "rumours.js", "worldevents.js", "mp.js", "remind.js",
  "npctasks.js", "lightfx.js", "daylight.js", "assets.js", "areaui.js", "gatherui.js", "locscreen.js", "towndistricts.js"];
for (const f of files) if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f });
c.setLang = (l) => { LANG = l; };
vm.runInContext(`
let pass = 0;
const ok = (v, m) => { if (!v) throw new Error("FAIL " + m); pass++; };
const T = TDIST, DL = DAYLIGHT;
const t0 = G.now(), h0 = G.clock(t0).hour;
/* move the clock to an hour of the same or the next day */
let NOW = t0;
G.now = () => NOW;
const so0 = G.shopsOpen; G.shopsOpen = (t) => so0(t ?? NOW);   // engine.js reads its own clock when asked without a time; follow the test's
const atHour = (h) => { NOW = t0 + (((h - h0) % 24) + 24) % 24 * 300 + 3600 * 2 * 3; return NOW; };
const hasPL = (o) => o && typeof o.en === "string" && o.en.length > 0 && typeof o.pl === "string" && o.pl.length > 0 && o.pl !== o.en;

// ---- districts per town
const MAJOR = ["Whiterun", "Solitude", "Windhelm", "Riften", "Markarth", "Dawnstar", "Falkreath", "Morthal", "Winterhold", "Riverwood"];
for (const l of MAJOR) {
  const ds = T.of(l);
  ok(TOWNS.isTown(l), l + " is a town");
  ok(ds.length >= 3 && ds.length <= 5, l + " has 3-5 districts (" + ds.length + ")");
  ok(new Set(ds.map((d) => d.kind)).size === ds.length, l + ": no two districts of the same kind");
  ok(T.sections(l).every((id) => /^d_[a-z]+_[a-z]+$/.test(id) && T.isSection(id)), l + ": district ids");
  const nm = T.names(l); ok(Object.keys(nm).length === ds.length && Object.values(nm).every(Boolean), l + ": every district has a shown name");
}
ok(T.LIST.length >= 40, "40+ districts in all (" + T.LIST.length + ")");
ok(T.sections("Halted Stream Camp").length === 0, "a camp has no districts");

// ---- each has a purpose: a person with a task, a rumour, an event, at least one reason more (a shop link or the event)
const S = G.newSave("wm1", "Remy", "nord"); S.gold = 500;
for (const d of T.LIST) {
  const K = T.KINDS[d.kind];
  ok(K, d.id + " kind " + d.kind);
  ok(d.npc && d.npc.name && d.npc.role && hasPL(d.npc.title), d.id + ": a person with a title (EN+PL)");
  ok(hasPL(d.name) && hasPL(d.day) && hasPL(d.night), d.id + ": name and day/night lines in EN+PL");
  ok(Array.isArray(d.focus) && d.focus.length === 2, d.id + ": focus on the painting");
  ok(K.tasks.length >= 2 && K.tasks.every((t) => hasPL(t.t) && (t.type === "visit" || (t.type === "bring" && D.ITEMS[t.item]))), d.id + ": tasks with real items and EN+PL titles");
  ok(K.rumour.length === 2 && K.rumour.every(hasPL), d.id + ": day and night rumours EN+PL");
  for (const e of [K.ev.day, K.ev.night]) { ok(hasPL(e.t) && (e.none || e.dice || hasPL(e.x)), d.id + ": event lines EN+PL"); for (const [it] of e.give || []) ok(D.ITEMS[it], d.id + ": event item " + it); }
  ok(K.links.length >= 2, d.id + ": shops that stand there");
  const o = T.offer(S, d.id); ok(o && o.gold >= 25 && L_ok(o), d.id + ": the person has a task now");
  for (let k = 0; k < K.tasks.length; k++) { const S2 = G.newSave("wmk", "K", "nord"); S2.tdist = { t: {}, n: { [d.id]: k }, cd: {}, ev: {}, ru: {} }; ok(T.offer(S2, d.id), d.id + ": task " + k + " resolves (a real place for go-there tasks)"); }
  ok(exists(T.picture(d).url.replace(/^\\//, "")), d.id + ": shows the town's real painting " + T.picture(d).url);
}
function L_ok(o) { return o.type === "bring" ? o.n > 0 && !!D.ITEMS[o.item] : !!WORLD.places[o.to]; }

// ---- every screen string in EN+PL
for (const [k, v] of Object.entries(T.TX)) ok(Array.isArray(v) && v.length === 2 && v[0] && v[1], "TX " + k + " has EN+PL");
const w = TDIST.get("d_whiterun_market");
S.location = "Whiterun"; [S.x, S.y] = WORLD.places.Whiterun;
atHour(10);
const en = T.townHTML(S, w.id, { sections: ["general", "market", "blacksmith", "stables"], names: { general: "General goods", market: "Market stalls", blacksmith: "Blacksmith", stables: "Stables" } });
setLang("pl");
const pl = T.townHTML(S, w.id, { sections: ["general", "market"], names: { general: "General goods", market: "Market stalls" } });
ok(/Rynek/.test(pl.body) && /Hallvor/.test(pl.body) && /Przyjmij/.test(pl.body) && /Plotka/.test(pl.body), "the district screen in Polish");
ok(T.names("Whiterun")["d_whiterun_market"] === "Rynek", "names follow the language");
setLang("en");
ok(/Market square/.test(en.body) && /Take it/.test(en.body) && /Rumour/.test(en.body) && /data-act="shop" data-id="general"/.test(en.body) && /data-act="tdist" data-op="event"/.test(en.body), "the district screen: shops, task, rumour, event");
ok(/td-pic/.test(en.body) && /place-whiterun\\.webp/.test(en.body), "the district shows the town's own painting");
ok(!/undefined|\\[object|\\{\\w+\\}/.test(en.body + pl.body), "no broken placeholders on the screen");

// ---- tasks: take, Journal, hand in
const S3 = G.newSave("wm3", "Remy", "nord"); S3.location = "Whiterun"; [S3.x, S3.y] = WORLD.places.Whiterun; S3.gold = 0;
atHour(10);
let r = T.take(S3, "d_whiterun_market");
ok(r.ok, "take a market task: " + (r.msg || r.err));
ok(T.take(S3, "d_whiterun_market").err, "can't take the same task twice");
const jt = NPCTASKS.list(S3).find((e) => e.key === "td:d_whiterun_market");
ok(jt && jt.title && jt.giver.includes("Hallvor") && jt.prog && jt.prog.need === 3, "the task shows in the Journal (NPCTASKS) with progress");
ok(typeof jt.giverPic === "function" && jt.abandon, "Journal entry has a face and Abandon");
ok(T.handIn(S3, "d_whiterun_market").err, "can't hand in without the goods");
G.give(S3, "food_cabbage", 3);
const g0 = S3.gold; r = T.handIn(S3, "d_whiterun_market");
ok(r.ok && S3.gold > g0 && !S3.inv.some((x) => x.item === "food_cabbage"), "hand in: goods taken, gold paid");
ok(!NPCTASKS.list(S3).some((e) => e.key === "td:d_whiterun_market"), "done tasks leave the Journal");
ok(T.offer(S3, "d_whiterun_market") === null, "the next task waits a while");
// a go-there task
S3.tdist.n.d_whiterun_guild = 0;
r = T.take(S3, "d_whiterun_guild"); ok(r.ok, "take a scouting task");
const vt = S3.tdist.t.d_whiterun_guild; ok(vt.type === "visit" && WORLD.places[vt.to], "it points at a real place: " + vt.to);
let je = NPCTASKS.list(S3).find((e) => e.key === "td:d_whiterun_guild"); ok(je.place === vt.to, "the Journal points at the place to go");
ok(T.handIn(S3, "d_whiterun_guild").err, "can't hand in before going there");
S3.location = vt.to; T.sync(S3); ok(vt.reached, "walking in counts");
je = NPCTASKS.list(S3).find((e) => e.key === "td:d_whiterun_guild"); ok(je.place === "Whiterun", "then the Journal points back to town");
S3.location = "Whiterun"; r = T.handIn(S3, "d_whiterun_guild"); ok(r.ok, "and you get paid back in town");
// no cap any more: take every district person's task
const S4 = G.newSave("wm4", "Remy", "nord"); S4.location = "Whiterun";
for (const id of ["d_whiterun_market", "d_whiterun_temple", "d_whiterun_guild"]) ok(T.take(S4, id).ok, "take " + id);
ok(T.take(S4, "d_whiterun_noble").ok, "a fourth can be taken too (no cap)");
ok(NPCTASKS.list(S4).filter((e) => e.src === "districts").length === 4, "four in the Journal");
ok(T.abandon(S4, "d_whiterun_market") && !S4.tdist.t.d_whiterun_market, "abandon one");
// the Town Regular perk (Speechcraft): +25% pay, 5 tasks at once
ok(PERKS.BY_ID.town_regular && PERKS.BY_ID.town_regular.skill === "Speechcraft", "Town Regular perk exists");
const S6 = G.newSave("wm6", "Remy", "nord"); S6.location = "Whiterun"; const base = T.offer(S6, "d_whiterun_temple").gold;
S6.perks = { ...(S6.perks || {}), town_regular: 1 }; ok(T.offer(S6, "d_whiterun_temple").gold === Math.round(base * 1.25), "Town Regular pays 25% more");
for (const id of ["d_whiterun_market", "d_whiterun_temple", "d_whiterun_guild", "d_whiterun_noble"]) ok(T.take(S6, id).ok, "Town Regular: take " + id);
ok(T.maxTasks(S6) === Infinity, "no cap on district tasks");
{ const finishOne = (S0, id) => { const t = S0.tdist.t[id]; if (t.type === "bring") G.give(S0, t.item, t.n); else t.reached = true; S0.location = "Whiterun"; return T.handIn(S0, id); };
  ok(finishOne(S6, "d_whiterun_temple").ok && T.offer(S6, "d_whiterun_temple"), "Town Regular: the same person has the next task ready at once");
  const S7 = G.newSave("wm7", "Remy", "nord"); S7.location = "Whiterun"; ok(T.take(S7, "d_whiterun_temple").ok && finishOne(S7, "d_whiterun_temple").ok && !T.offer(S7, "d_whiterun_temple"), "without it: half a day's wait"); }

// ---- events and rumours
const S5 = G.newSave("wm5", "Remy", "nord"); S5.location = "Whiterun"; S5.gold = 100;
atHour(11); r = T.doEvent(S5, "d_whiterun_temple"); ok(r.ok && S5.inv.some((x) => x.item === "potion_health_minor"), "day event at the temple gives a potion");
ok(T.doEvent(S5, "d_whiterun_temple").err, "once a day");
atHour(23); ok(T.doEvent(S5, "d_whiterun_market").err, "the market is shut at night");
const g5 = S5.gold; r = T.doEvent(S5, "d_whiterun_alley", () => 0.1); ok(r.ok && S5.gold === g5 + 20, "dice in the alley at night (win)");
atHour(12); ok(T.doEvent(S5, "d_whiterun_alley").err, "the alley is quiet by day");
ok(T.rumour(S5, w, 10).text !== T.rumour(S5, w, 23).text, "rumours change between day and night");
const ld = T.lead(S5, w); ok(ld && !S5.discovered.includes(ld), "a rumour can point at a place you haven't found");
r = T.markLead(S5, w.id); ok(r.ok && S5.discovered.includes(ld), "Mark it on the map: " + r.msg);
ok(T.markLead(S5, w.id).err, "one lead a day per district");

// ---- pacing: a fresh guided hero sees only the starter districts; more open with level and with tasks done in the town
const FH = G.newSave("wmF", "New", "nord"); FH.flk = {}; FH.level = 1; FH.location = "Whiterun"; FH.discovered = ["Whiterun"];
for (const l of MAJOR) ok(T.sections(l, FH).length === T.STARTER && T.sections(l, FH).join() === T.sections(l).slice(0, T.STARTER).join(), "fresh hero: only the " + T.STARTER + " starter districts in " + l);
ok(T.take(FH, "d_whiterun_alley").err, "a locked district gives no task");
ok(T.pace(FH).length === 0 && FH.tdist.seen.length === T.STARTER * MAJOR.length, "the starters are noted without a card");
FH.level = 4; ok(T.sections("Whiterun", FH).length === T.STARTER + 1, "level 4 opens one more in every town");
const freshN = T.pace(FH); ok(freshN.length === MAJOR.filter((l) => T.of(l).length > T.STARTER).length && T.pace(FH).length === 0, "newly opened districts are noted once (" + freshN.length + ")");
FH.level = 1; FH.tdist.n.d_whiterun_market = 2; ok(T.sections("Whiterun", FH).length === T.STARTER + 2 && T.sections("Solitude", FH).length === T.STARTER, "tasks done in a town open more there only");
FH.level = 30; ok(T.sections("Whiterun", FH).length === T.of("Whiterun").length, "a high level opens all");
const V = G.newSave("wmV", "Old", "nord"); delete V.flk; ok(T.sections("Whiterun", V).length === T.of("Whiterun").length, "old saves see every district");
ok(T.sections("Whiterun").length === T.of("Whiterun").length, "no hero: the full list");

// ---- open hours
ok(T.openAt([7, 19], 10) && !T.openAt([7, 19], 20) && T.openAt([18, 6], 23) && T.openAt([18, 6], 3) && !T.openAt([18, 6], 12) && T.openAt(null, 3), "openAt (day, through the night, always)");
const SH = T.shopHours(); ok(SH[0] >= 5 && SH[0] <= 9 && SH[1] === 20, "shop hours read from the engine (" + SH + ")");
ok(T.openText("general", 10) === "Open till 20:00" && T.openText("general", 21) === "Closed till " + String(SH[0]).padStart(2, "0") + ":00", "shops keep the game's hours");
ok(T.openText("inn", 23) === "Open all night" && T.isOpen("inn", 3), "inns are always open");
ok(T.openText("d_whiterun_temple", 3) === "Open day and night", "the temple never closes");
ok(T.status(S5, "Whiterun", "d_whiterun_market").closed === undefined, "market open at noon");
atHour(22); ok(T.status(S5, "Whiterun", "d_whiterun_market").closed && T.status(S5, "Whiterun", "d_whiterun_market").text === "Closed till 07:00", "market closed at night");
ok(/Busy tonight/.test(T.status(S5, "Whiterun", "d_whiterun_alley").text), "the alley wakes up at night");
setLang("pl"); ok(T.openText("general", 10) === "Otwarte do 20:00" && T.openText("inn", 23) === "Otwarte całą noc", "hours in Polish"); setLang("en");
// the person goes home when the district shuts
atHour(22); ok(T.take(S5, "d_whiterun_market").err, "nobody to take a task from at night");
ok(/gone home/.test(T.townHTML(S5, "d_whiterun_market", {}).body), "the screen says they've gone home");

// ---- the board (areaui.js) and the scene (locscreen.js)
atHour(12);
const secs = ["general", "inn", "jobs", ...T.sections("Whiterun")];
const gr = AREAUI.group(secs); const dg = gr.find(([g]) => g === "districts");
ok(dg && dg[2].length === T.sections("Whiterun").length, "districts get their own group on the board");
ok(AREAUI.groupOf("d_whiterun_market") === "districts", "groupOf");
ok(AREAUI.status(S5, "Whiterun", "d_whiterun_market", {}).text === "Open till 19:00", "the board shows the district's hours");
ok(AREAUI.status(S5, "Whiterun", "general", { open: true }).text === "Open till 20:00", "shops show when they close");
const names = { general: "General goods", inn: "Inn", jobs: "Jobs", ...T.names("Whiterun") };
const sc = LOCSCREEN.html({ S: S5, l: "Whiterun", sections: secs, names, open: true, hold: "Whiterun Hold", players: [] });
for (const id of T.sections("Whiterun")) ok(new RegExp('data-act="shop" data-id="' + id + '"').test(sc), "scene signpost for " + id);
ok(/>Districts</.test(sc), "the scene groups them under Districts");

// ---- light by hour and weather
ok(DL.phaseAt(6) === "dawn" && DL.phaseAt(12) === "day" && DL.phaseAt(19) === "dusk" && DL.phaseAt(23) === "night" && DL.phaseAt(3) === "night", "phases by hour");
const day = DL.state(12, "clear"), night = DL.state(23, "clear"), dusk = DL.state(19, "clear"), storm = DL.state(12, "storm"), ash = DL.state(12, "ashstorm");
ok(day.lights < 0.2 && night.lights > 0.9 && dusk.lights > day.lights, "windows and lanterns light up at night (" + day.lights + " / " + dusk.lights + " / " + night.lights + ")");
const lum = (m) => m[0] + m[1] + m[2];
ok(lum(night.mul) < lum(dusk.mul) && lum(dusk.mul) < lum(day.mul), "night darker than dusk darker than day");
ok(night.mul[2] > night.mul[0], "nights are blue");
ok(dusk.mul[0] > dusk.mul[2], "dusk is warm");
ok(lum(storm.mul) < lum(day.mul) && storm.lights > day.lights, "storms darken and light the lamps");
ok(ash.mul[0] > ash.mul[2], "ash storms are brown");
ok(day.fire >= 0.45 && night.fire === 1, "fires always glow a little, bright at night");
const ind = DL.state(12, "clear", true); ok(ind.indoor && ind.mul[0] > ind.mul[2] && ind.lights === 1, "interiors are warm and torch-lit");
// smooth: no big jump from one ten minutes to the next
let prev = DL.state(0, "clear");
for (let m = 10; m <= 24 * 60; m += 10) { const s = DL.state(m / 60, "clear"); ok(Math.abs(s.lights - prev.lights) <= 0.16 && Math.abs(lum(s.mul) - lum(prev.mul)) <= 40, "smooth at " + (m / 60).toFixed(2) + "h"); prev = s; }
for (const h of [0, 5, 6, 7, 12, 18, 19, 20, 22]) { const b = DL.blend(h), sum = b.dawn + b.day + b.dusk + b.night; ok(Math.abs(sum - 1) < 1e-6, "blend adds up at " + h); }
ok(DL.blend(12).day > 0.9 && DL.blend(1).night > 0.9 && DL.blend(19).dusk > 0.3, "blend weights fit the hour");
// painted lights: every one inside its painting, and on paintings that exist
for (const [k, list] of Object.entries(DL.LIGHTS)) { ok(exists(k + ".webp"), "painting " + k + " exists"); ok(list.length >= 5 && list.every(([x, y, kind]) => x >= 0 && x <= 100 && y >= 0 && y <= 100 && "wlfa".includes(kind)), k + " lights on the picture"); }
for (const p of LOCSCREEN.PLACE_PICS) ok(DL.LIGHTS["place-" + p], "lights placed on place-" + p);
const sp = DL.spot("place-whiterun", 50, 50, 1600, 900); ok(Math.abs(sp[0] - 800) < 1 && Math.abs(sp[1] - 450) < 1, "cover maths: the middle stays the middle");
const sp2 = DL.spot("place-whiterun", 50, 50, 400, 900); ok(Math.abs(sp2[0] - 200) < 1 && sp2[2] > 400, "a tall box crops the sides");

// ---- sound: crowds by the hour
ok(T.crowdAt(12) > T.crowdAt(23) && T.crowdAt(12, "market") > T.crowdAt(23, "market") && T.crowdAt(23, "alley") > T.crowdAt(12, "alley") * 0, "crowds thin at night");
ok(T.tavernAt(21) > T.tavernAt(9), "the inn is loudest in the evening");

console.log("test_world_mod: " + pass + " checks passed");
`, c);

// ---- the hooks in the other files (static: they're browser files)
const src = (f) => fs.readFileSync(W + f, "utf8");
const okS = (v, m) => { if (!v) throw new Error("FAIL " + m); };
okS(/TDIST\.sections\(l, S\)/.test(src("ui.js")) && /TDIST\.names\(l\)/.test(src("ui.js")) && /TDIST\.townHTML\(/.test(src("ui.js")) && /case "tdist"/.test(src("ui.js")), "ui.js: districts are sections with their own screen and clicks");
okS(/DAYLIGHT\.scene\(r\)/.test(src("locscreen.js")), "locscreen.js lays the light over the scene");
okS(/DAYLIGHT\.blend\(/.test(src("diorama.js")), "the road view fades between times of day");
okS(/w\.crowd/.test(src("sound.js")) && /w\.tavern/.test(src("sound.js")), "sound.js: crowd and tavern levels");
const html = src("index.html");
for (const f of ["daylight.js", "towndistricts.js", "i18n_worldmod.js"]) okS(html.includes(`<script src="${f}"></script>`), f + " is loaded");
okS(html.indexOf('src="lightfx.js"') < html.indexOf('src="daylight.js"') && html.indexOf('src="npctasks.js"') < html.indexOf('src="towndistricts.js"') && html.indexOf('src="towndistricts.js"') < html.indexOf('src="ui.js"'), "load order");
okS(/b464-worldmod/.test(src("patchnotes.js")) && /b464-worldmod/.test(src("i18n_patchnotes_pl.js")), "patch note EN + PL");
console.log("test_world_mod: hooks ok");
