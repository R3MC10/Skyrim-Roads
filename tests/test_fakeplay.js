// AI travellers (fakeplay.js, fakebrain.js, fakechat.js, fakememory.js): two "phones" see the same travellers in the same
// places, the population controller sends them home as real players come online, their levels and goals move on with
// the days, memory and relations, outlaws rob (never kill) and you can win it back, their trade purse is capped, and
// the chat mix is the same everywhere. Polish strings exist.
//   W=/path/to/game/ node test_fakeplay.js   -> "fakeplay ok (N checks)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const scripts = fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1));
function phone() {
  const c = { console: { log() {}, warn() {}, error() {}, info() {} }, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, process };
  c.localStorage = { getItem: () => null, setItem() {} };
  vm.createContext(c);
  for (const f of scripts) if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) {
    try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ }
  }
  return c;
}
let n = 0;
const OK = (x, m) => { if (!x) { console.log("FAIL " + m); process.exit(1); } n++; };
const A = phone(), B = phone();
const run = (c, code) => vm.runInContext(code, c);
OK(run(A, "typeof FAKEPLAY") === "object" && run(A, "typeof FAKEBRAIN") === "object" && run(A, "typeof FAKECHAT") === "object" && run(A, "typeof FAKEMEM") === "object", "modules load");

// 1. the roster is the same forever and on every phone
const rA = run(A, "JSON.stringify(FAKEBRAIN.roster().map(f=>[f.id,f.name,f.race,f.arch,f.home]))"), rB = run(B, "JSON.stringify(FAKEBRAIN.roster().map(f=>[f.id,f.name,f.race,f.arch,f.home]))");
OK(rA === rB, "same roster on two phones");
const ros = JSON.parse(rA);
OK(ros.length >= 60, "a big roster: " + ros.length);
OK(new Set(ros.map((r) => r[1])).size === ros.length, "names are unique");
for (const k of ["helper", "braggart", "trader", "griefer", "roleplayer", "speedrunner"]) OK(ros.some((r) => r[3] === k), "archetype present: " + k);

// 2. who is on and where, at many moments, matches across phones
const T0 = Math.floor(run(A, "G.now()"));
let seenSome = 0, moving = 0;
for (let i = 0; i < 48; i++) {
  const t = T0 + i * 1800 + 17;
  const a = run(A, `JSON.stringify(FAKEPLAY.online(${t}, 0).map(x=>[x.f.id,x.card.x.toFixed(4),x.card.y.toFixed(4),x.card.level,x.card.loc,x.card.moving,x.card.doing]))`);
  const b = run(B, `JSON.stringify(FAKEPLAY.online(${t}, 0).map(x=>[x.f.id,x.card.x.toFixed(4),x.card.y.toFixed(4),x.card.level,x.card.loc,x.card.moving,x.card.doing]))`);
  OK(a === b, "same travellers in the same places at t+" + i * 1800);
  const L = JSON.parse(a); if (L.length) seenSome++; moving += L.filter((x) => x[5]).length;
  OK(L.length <= run(A, "FAKEPLAY.target()"), "never more than the target");
  for (const x of L) OK(+x[1] >= 0 && +x[1] <= 1 && +x[2] >= 0 && +x[2] <= 1, "on the map");
}
OK(seenSome >= 24, "travellers are around most of the day: " + seenSome + "/48");
OK(moving > 0, "some of them walk the roads");

// 3. population controller: real players send them home
const tEve = (() => { for (let i = 0; i < 96; i++) { const t = T0 + i * 900; if (run(A, `FAKEPLAY.online(${t},0).length`) >= 6) return t; } return T0; })();
const n0 = run(A, `FAKEPLAY.online(${tEve}, 0).length`), n4 = run(A, `FAKEPLAY.online(${tEve}, 4).length`), nAll = run(A, `FAKEPLAY.online(${tEve}, FAKEPLAY.target()).length`);
OK(n4 <= Math.max(0, n0 - 0) && n4 <= run(A, "FAKEPLAY.target()") - 4, `4 real players → fewer travellers (${n0} → ${n4})`);
OK(nAll === 0, "with as many real players as the target there are none");
run(A, `localStorage.getItem = (k) => k === "rotn_fp_target" ? "0" : null`);
OK(run(A, `FAKEPLAY.online(${tEve}, 0).length`) === 0, "target 0 turns them off");
run(A, `localStorage.getItem = () => null`);
const merged = JSON.parse(run(A, `JSON.stringify(FAKEPLAY.merge([{ id: "real1", name: "Remi", updated: ${tEve * 1000} }], null, ${tEve}).map(o=>[o.id,!!o.fp]))`));
OK(merged[0][0] === "real1" && !merged[0][1] && merged.slice(1).every((x) => x[1]), "merge keeps real players and adds travellers");
OK(merged.length - 1 === run(A, `FAKEPLAY.online(${tEve}, 1).length`), "one real player online sends one traveller home");

// 4. they grow over the days and chase goals
const f0 = run(A, "JSON.stringify(FAKEBRAIN.roster()[3])"), fid = JSON.parse(f0).id;
const lv1 = run(A, `FAKEBRAIN.level(FAKEBRAIN.byId("${fid}"), ${T0})`), lv2 = run(A, `FAKEBRAIN.level(FAKEBRAIN.byId("${fid}"), ${T0 + 30 * 86400})`);
OK(lv2 >= lv1, `levels don't go down over a month (${lv1} → ${lv2})`);
OK(run(A, `(() => { let up = 0; for (const f of FAKEBRAIN.roster()) if (FAKEBRAIN.level(f, ${T0 + 60 * 86400}) > FAKEBRAIN.level(f, ${T0})) up++; return up; })()`) > 20, "many of them level up over two months");
const g = JSON.parse(run(A, `JSON.stringify(FAKEBRAIN.goal(FAKEBRAIN.byId("${fid}"), ${T0}))`));
OK(g && g.k && g.need > 0 && g.have >= 0 && g.have <= g.need, "each has a goal this week: " + (g && g.k));
OK(run(A, `JSON.stringify(FAKEBRAIN.goal(FAKEBRAIN.byId("${fid}"), ${T0}))`) === run(B, `JSON.stringify(FAKEBRAIN.goal(FAKEBRAIN.byId("${fid}"), ${T0}))`), "same goal on both phones");
OK(typeof run(A, `FAKEBRAIN.mood(FAKEBRAIN.byId("${fid}"), ${T0})`) === "string", "they have a mood");

// 5. memory and relations (kept in your own save)
run(A, `var S = G.newSave("fp", "Tester", "nord"); S.id = "tester1"; S.level = 15; S.gold = 1000; S.location = "Whiterun"; [S.x, S.y] = WORLD.places.Whiterun;`);
OK(run(A, `FAKEMEM.rel(S, "${fid}")`) === 0 && run(A, `FAKEMEM.label(S, "${fid}")`) === "stranger", "strangers at first");
run(A, `FAKEMEM.note(S, "${fid}", "helped"); FAKEMEM.note(S, "${fid}", "partied"); FAKEMEM.note(S, "${fid}", "helped")`);
OK(run(A, `FAKEMEM.rel(S, "${fid}")`) > 20, "helping makes friends");
run(A, `for (let i = 0; i < 6; i++) FAKEMEM.note(S, "${fid}", "youRobbed")`);
OK(run(A, `FAKEMEM.rel(S, "${fid}")`) < 0, "robbing them makes a grudge");
OK(run(A, `FAKEMEM.rel(S, "${fid}") >= -100`), "relations stay in range");
OK(run(A, `JSON.stringify(JSON.parse(JSON.stringify(S)).fpm)`) === run(A, "JSON.stringify(S.fpm)"), "memory survives a save round-trip");

// 6. outlaws rob, never kill; you can win it back
const out = run(A, `FAKEBRAIN.roster().find(f => f.arch === "griefer").id`);
run(A, `G.give(S, "potion_health", 4); S.hpBefore = S.hp; var took = FAKEPLAY.stealFrom(S, FAKEBRAIN.byId("${out}"), ${T0})`);
OK(run(A, "S.gold") < 1000 && run(A, "S.gold") >= 700, "an outlaw takes a cut, not everything: " + run(A, "S.gold"));
OK(!run(A, "S.dead") && run(A, "S.hp === S.hpBefore"), "robbery is not murder");
OK(run(A, `!!FAKEMEM.owed(S, "${out}")`), "what they took is remembered");
const task = JSON.parse(run(A, `JSON.stringify(NPCTASKS.list(S).filter(e => e.key === "fpowed:${out}").map(e => [e.title, e.giver]))`));
OK(task.length === 1, "it shows in the Journal to win back");
const back = run(A, `(() => { const g0 = S.gold; const o = FAKEMEM.settle(S, "${out}"); S.gold += o.gold || 0; return S.gold - g0; })()`);
OK(back > 0 && !run(A, `FAKEMEM.owed(S, "${out}")`), "winning it back returns the gold and clears the debt");

// 7. trade: their purse is capped per day; prices are sane
const tr = run(A, `FAKEBRAIN.roster().find(f => f.arch === "trader").id`);
OK(run(A, `FAKEPLAY.purse(S, "${tr}", ${T0})`) === 400, "a traveller spends at most 400 gold a day buying from you");
run(A, `FAKEMEM.get(S, "${tr}").ps = 390`);
OK(run(A, `FAKEPLAY.purse(S, "${tr}", ${T0})`) === 10, "the purse goes down as you sell");
OK(run(A, `FAKEPLAY.purse(S, "${tr}", ${T0 + 86400})`) === 400, "and refills the next day");
const offs = JSON.parse(run(A, `JSON.stringify(FAKEPLAY.offers(FAKEBRAIN.byId("${tr}"), ${T0}))`));
OK(offs.every((o) => o.price >= run(A, `D.ITEMS["${o.item}"].value`) && o.qty >= 1 && o.qty <= 5), "their prices are at or above shop value, small stacks");

// 8. chat is the same on every phone, in the phone's language
const chA = run(A, `JSON.stringify(FAKECHAT.mix([], FAKEPLAY.online(${tEve}, 0), ${tEve}, "en", (tt) => FAKEPLAY.online(tt, 0)).map(d => [d.id, d.from, d.text]))`);
const chB = run(B, `JSON.stringify(FAKECHAT.mix([], FAKEPLAY.online(${tEve}, 0), ${tEve}, "en", (tt) => FAKEPLAY.online(tt, 0)).map(d => [d.id, d.from, d.text]))`);
OK(chA === chB, "same chat lines on both phones");
OK(JSON.parse(chA).length > 0, "they chat in the world channel");
const chPl = JSON.parse(run(A, `JSON.stringify(FAKECHAT.mix([], FAKEPLAY.online(${tEve}, 0), ${tEve}, "pl", (tt) => FAKEPLAY.online(tt, 0)).map(d => [d.id, d.text]))`));
OK(chPl.length === JSON.parse(chA).length && chPl.some((x, i) => x[1] !== JSON.parse(chA)[i][2]), "Polish phones read Polish lines");
OK(JSON.parse(chA).every((d) => d[2].length < 120), "lines are short like people type");

// 9. they never touch Math.random or the fight's dice; Polish strings exist
for (const f of ["fakeplay.js", "fakebrain.js", "fakechat.js", "fakememory.js"]) OK(!/Math\.random\(/.test(fs.readFileSync(W + f, "utf8")), f + " doesn't use Math.random");
const pl = fs.readFileSync(W + "i18n_fakeplay.js", "utf8");
for (const s of ["Win back what was taken", "Invite to travel with you", "Talk your way out"]) OK(pl.includes(JSON.stringify(s).slice(1, -1)) || pl.includes(s), "Polish for: " + s);
OK(scripts.indexOf("i18n_fakeplay.js") < scripts.indexOf("i18n.js") && scripts.indexOf("fakeplay.js") < scripts.indexOf("ui.js"), "load order");

console.log(`fakeplay ok (${n} checks)`);
