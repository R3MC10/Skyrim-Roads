/* Gameplay QA round 3 (Dec 2026): regressions for what turned up while playing acts 2-6, side and faction quests,
   jobs, hunting, spells, gear and a 2-player party on a phone, in English and Polish.
   node test_qa_play3.js   (W=/path/to/game/ for another copy)
   - the Polish fight log: the timing mini-game notes ("(mistimed)", "(shaky)", "(perfect!)") and the combat mod's
     flank attacks and dodge rolls ("darts in from the side: misses", "attacks, but you dodge") come out Polish
   - a greyed Hire button answers a tap with why, in Polish too ("Jenassa wants 500 gold.")
   - the "wants a word" chip offers a local quest giver before a quest offered in any town
   - story scenes: every map effect has a finite size (a single-number radius gave NaN: a page error in Act IV) */
const fs = require("fs"), path = require("path"), vm = require("vm");
const W = process.env.W || path.join(__dirname, "../game/");
const html = fs.readFileSync(W + "index.html", "utf8");
const files = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((f) => !/^http/.test(f));
const c = { process: { env: {} }, console: { log() {}, warn() {}, error() {}, info() {} }, Math: Object.create(Math), Date, JSON, Float64Array, Float32Array, Uint8Array, Uint8ClampedArray, Int32Array, Uint16Array, Int16Array, Uint32Array,
  Object, Array, Set, Map, WeakMap, WeakSet, Proxy, Reflect, Number, String, RegExp, Symbol, Promise, Error, TypeError, structuredClone, performance: { now: () => 0 },
  setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0,
  navigator: { language: "pl-PL", languages: ["pl-PL"] }, localStorage: { getItem: (k) => (k === "rotn_prefs" ? JSON.stringify({ lang: "pl" }) : null), setItem() {}, removeItem() {} } };
c.window = c; c.globalThis = c; c.NC2_FORCE = true;
vm.createContext(c);
for (const f of files) {
  if (!fs.existsSync(W + f)) continue;
  try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^(const|let|class) (\w+)/gm, (m, k, n) => (k === "class" ? `var ${n} = class ${n}` : `var ${n}`)), c, { filename: f }); } catch (e) { /* screens that need a browser */ }
}
const { I18N, G, TOWNS, NCSIDE, CAMPAIGN2, WORLD } = c;
c.NC2_FORCE = undefined; CAMPAIGN2.set(true);
I18N.setSex("m");
let n = 0, fails = 0; const ok = (x, m) => { n++; if (!x) { fails++; console.error("FAIL " + m); } };

// ---- the Polish fight log: timing notes
for (const [en, pl] of [["Attack: 9 (mistimed) +flank", "Atak: 9 (nie w porę) +z flanki"], ["Power attack: 20 (mistimed)", "Potężny atak: 20 (nie w porę)"],
  ["Healing: +20 (shaky)", "Leczenie: +20 (niepewnie)"],
  [" Flank attack → you: Lone wolf darts in from the side: misses", " Atak z flanki → ty: Samotny wilk doskakuje z boku: pudło"],
  ["Ash wraith's aimed shot flies: attacks, but you dodge (dodge roll)", "Popielny upiór oddaje wycelowany strzał: atakuje, ale robisz unik (przewrót)"], ["Healing: +20 (perfect!)", "Leczenie: +20 (idealnie!)"], ["Attack: 12 (perfect timing!) +flank", "Atak: 12 (idealne wyczucie!) +z flanki"]])
  ok(I18N.tr(en) === pl, `fight log in Polish: ${en} -> ${I18N.tr(en)}`);

// ---- hiring: every reason a greyed Hire button gives has Polish
{
  const s = G.newSave("h" + Math.random(), "Tess", "nord"); s.location = "Whiterun"; s.gold = 10; s.thaneWhiterun = true;
  const poor = TOWNS.hire(s, "jenassa");
  ok(/wants 500 gold/.test(poor) && !s.follower, "too poor: says the price (" + poor + ")");
  ok(I18N.tr(poor) && !/wants/.test(I18N.tr(poor)), "price reason in Polish: " + I18N.tr(poor));
  const got = TOWNS.hire(s, "lydia"); ok(s.follower && s.follower.id === "lydia", "the free housecarl joins (" + got + ")");
  const again = TOWNS.hire(s, "lydia");
  ok(/already with you/.test(again), "tapping Hire again says she's already with you (" + again + ")");
  ok(I18N.tr(again) && !/already/.test(I18N.tr(again)), "…in Polish too: " + I18N.tr(again));
  const ui = fs.readFileSync(W + "ui.js", "utf8"), line = ui.split("\n").find((l) => l.includes('data-act="hire"'));
  ok(line && !/\? "disabled" : ""\}>\$\{S\.follower\?\.id === id/.test(line) && /aria-disabled/.test(line), "the Hire button stays tappable when greyed (aria-disabled), so a tap explains why");
}

// ---- the side-quest chip: a quest offered in every town doesn't hide the local givers
{
  const s = G.newSave("c" + Math.random(), "Tess", "nord"); s.level = 20; delete s.intro;
  let seen = 0;
  for (const town of ["Riften", "Morthal", "Markarth", "Solitude", "Windhelm"]) {
    s.location = town; [s.x, s.y] = WORLD.places[town]; s.trip = null; s.dungeon = null;
    const list = NCSIDE.talksHere(s), h = NCSIDE.pickTalk(list);
    if (!list.some((x) => NCSIDE.Q[x.id].place === "*town") || !list.some((x) => NCSIDE.Q[x.id].place === town)) continue;
    seen++; ok(h && NCSIDE.Q[h.id].place === town, `${town}: the chip offers a local giver first (${h && h.id}), not the any-town quest`);
  }
  ok(seen >= 2, "found towns with both a local giver and an any-town quest (" + seen + ")");
  // many people want a word in one town (17 in Kornhald at level 20): the chip says "+N more" and opens a pick list
  s.location = "Whiterun"; [s.x, s.y] = WORLD.places.Whiterun;
  const many = NCSIDE.talksHere(s).length, src = fs.readFileSync(W + "nc_side.js", "utf8");
  ok(many > 3 && typeof NCSIDE.picker === "function" && /\+\{0\} more/.test(src) && /data-ncsp/.test(src), "several talks here: +N more on the chip and a pick list (" + many + " here)");
  ok(/#tkadd\{width:min\(94vw,460px\)/.test(fs.readFileSync(W + "index.html", "utf8")), "the Quest added card takes its full width on phones");
}

// ---- story scenes: every map effect's size is a real number at every moment
{
  const { SCENES } = c; const bad = []; let seen = 0;
  const src = fs.readdirSync(W).filter((f) => /^nc_act\d\.js$/.test(f));
  for (const f of src) for (const m of fs.readFileSync(W + f, "utf8").matchAll(/\{ type: "(glow|patches|reveal)"[^}]*\}/g)) {
    let fx; try { fx = vm.runInContext("(" + m[0].replace(/\bt\(([^)]*)\)/g, "null") + ")", c); } catch (e) { continue; }
    seen++;
    for (const t of [0, 500, 2000, 5000]) { const r = SCENES.fxAt(fx, t, 4000).r; if (!isFinite(r)) bad.push(f + " " + m[0].slice(0, 60)); }
  }
  ok(seen > 5 && !bad.length, "scene effects have a finite size (" + seen + " checked) " + bad.slice(0, 3).join(" | "));
  ok(isFinite(SCENES.fxAt({ type: "glow", r: 0.05, t0: 0, t1: 1000 }, 500, 4000).r), "a single-number radius works");
}

console.log(fails ? `qa_play3 FAILED ${fails}/${n}` : `qa_play3 ok · ${n} checks`);
process.exit(fails ? 1 : 0);
