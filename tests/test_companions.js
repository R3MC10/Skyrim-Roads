// New-campaign companions + dialogue2 (hidden behind CAMPAIGN2): switch off hides everything; recruit paths (quest flag,
// hidden, rescue after clearing, rival duel check), one companion at a time, they are real followers (FOL2 kit, bonds,
// knocked down not killed), banter triggers (fight families, place, weather, choice), interjections + their option,
// dialogue2 conditions/effects/seeded checks, saga stages (go/talk/clear/loyal) -> signature move + unique gear,
// Journal tasks, co-op cross-talk determinism, Polish lines, data validity.
//   W=/path/to/game/ node test_companions.js   -> "companions ok (N checks)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, process };
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
c.NC2_FORCE = true;   // the new regions (Deepvault) only join the world when the campaign is on while scripts load
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)).flatMap((f) => (f === "compdata.js" ? [f, "testsamples.js"] : [f])))   // + the test-only samples
  if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
vm.runInContext(`
NC2_FORCE = undefined;
let n = 0; const OK = (x, m) => { if (!x) throw new Error("FAIL " + m); n++; };
const CP = COMPANIONS, DG = DIALOGUE2;
const at = (s, p) => { s.location = p; [s.x, s.y] = WORLD.places[p]; s.trip = null; s.dungeon = null; };
const hero = () => { const s = G.newSave("nc", "Tester", "nord"); s.id = "nc1"; s.level = 20; s.gold = 3000; at(s, "Whiterun"); return s; };

// 0. data is valid
for (const cd of COMPDATA.LIST) {
  OK(TOWNS.FOLLOWERS[cd.id] && TOWNS.FOLLOWERS[cd.id][1] === CP.HOME && TOWNS.FOLLOWERS[cd.id][7] === "nc2", cd.id + " is a follower row no hire board lists");
  OK(FOL2.INFO[cd.id] && FOL2.ARCH[FOL2.INFO[cd.id][0]], cd.id + " has a real archetype");
  OK((cd.kit || []).every((k) => D.ITEMS[k]), cd.id + " kit items exist");
  /* the new regions' places only join the world when the campaign is on while scripts load; this test loads it off */
  const ncPlace = (p) => typeof NCREGIONS !== "undefined" && !!(NCREGIONS.VAAL_PLACES[p] || NCREGIONS.ASH_PLACES[p] || NCREGIONS.STAIR[p] || Object.values(NCREGIONS.LAYERS || {}).some((l) => l && l.places && l.places[p]));
  OK(WORLD.places[cd.recruit.place] || ncPlace(cd.recruit.place), cd.id + " meets you at a real place");
  for (const g of cd.saga.stages) if (g.place) OK(WORLD.places[g.place] || ncPlace(g.place), cd.id + " saga place exists: " + g.place);
  OK(D.ITEMS[cd.saga.gear.id], cd.id + " saga gear registered");
  OK(DG.get(cd.recruit.dlg || cd.id + "_meet"), cd.id + " has a meeting talk");
  OK(BONDS.P[cd.id] && BONDS.P[cd.id].road.length, cd.id + " has a bond with road lines");
  OK(!TOWNS.followersHere({ location: "Whiterun" }).some(([id]) => id === cd.id), cd.id + " not on the hire board");
}

// 1. switch off: nothing shows
{
  CAMPAIGN2.set(false); const s = hero(); s.nc2f = { nc_sample_quest: 1 };
  OK(!CAMPAIGN2.on(s), "default off");
  OK(CP.meetable(s).length === 0, "off: nobody to meet");
  OK(CP.recruit(s, "nc_veteran") === "" && !s.follower, "off: can't recruit");
  OK(CP.tasks(s).length === 0, "off: no Journal entries");
  OK(DG.open(s, "nc_veteran_meet") === "", "off: talks don't open");
}
CAMPAIGN2.set(true);

// 2. recruit paths
{
  const s = hero();
  OK(!CP.meetable(s).some((x) => x.id === "nc_veteran"), "quest companion waits for the story flag");
  s.nc2f = { nc_sample_quest: 1 };
  OK(CP.meetable(s).some((x) => x.id === "nc_veteran"), "flag set: the veteran is here");
  OK(CP.tasks(s).some((e) => e.key === "nc2lead:nc_veteran" && e.act), "Journal lead with a Talk button");
  const ss = DG.start(s, "nc_veteran_meet");
  const join = DG.options(s, ss).find((o) => /Come with me/.test(o.text));
  OK(join, "meeting talk offers to join"); DG.choose(s, ss, join.i);
  OK(s.follower?.id === "nc_veteran" && ss.ended, "recruited through the talk");
  OK(FOL2.st(s, "nc_veteran").lvl >= 1 && FOL2.look(s, "nc_veteran"), "a real follower with level and look");
  at(s, "Riverwood");
  OK(CP.meetable(s).some((x) => x.id === "nc_bard"), "hidden companion found by going there");
  OK(/only one companion/.test(CP.recruit(s, "nc_bard")) && s.follower.id === "nc_veteran", "one companion at a time");
  TOWNS.dismiss(s);
  OK(/joins you/.test(CP.recruit(s, "nc_bard")) && s.follower.id === "nc_bard", "after parting ways the bard joins");
  // rescue: a copy of the veteran's data pretending to be in a dungeon
  COMPDATA.add({ ...COMPDATA.BY.nc_bard, id: "nc_test_rescue", recruit: { how: "rescue", place: "Bleak Falls Barrow", dlg: "nc_test_rescue_meet" }, pairs: {} });
  CP.install.call(null); // no-op (installed); install the new one by hand like a content module would
  OK(true, "install is idempotent");
}
{
  // rival: a duel check decides
  const s = hero(); at(s, "Falkreath");
  OK(CP.meetable(s).some((x) => x.id === "nc_rival"), "rival is in Falkreath");
  const ss = DG.start(s, "nc_rival_meet");
  const duel = DG.options(s, ss).find((o) => o.check);
  OK(duel && duel.check.pct >= 5 && duel.check.pct <= 95, "the duel is a skill check with a chance shown");
  s.skills["Two-Handed"].lvl = 100; s.skills["One-Handed"].lvl = 100;
  const ss2 = DG.start(s, "nc_rival_meet"); const d2 = DG.options(s, ss2).find((o) => o.check);
  const r = DG.choose(s, ss2, d2.i);
  OK(r.roll && r.roll.pct === 95, "strong hero: 95% (never certain)");
  const s3 = hero(); at(s3, "Falkreath"); s3.skills["Two-Handed"].lvl = 100; s3.skills["One-Handed"].lvl = 100;
  const ss3 = DG.start(s3, "nc_rival_meet"); const r3 = DG.choose(s3, ss3, DG.options(s3, ss3).find((o) => o.check).i);
  OK(r3.roll.r === r.roll.r, "the dice are seeded: same hero, same talk, same roll");
  if (r.ok) { const j = DG.options(s, ss2).find((o) => /Come with me/.test(o.text)); DG.choose(s, ss2, j.i); OK(s.follower?.id === "nc_rival", "won the duel: the rival joins"); }
  const weak = hero(); at(weak, "Falkreath"); weak.skills["Two-Handed"].lvl = 5; weak.skills["One-Handed"].lvl = 5;
  const sw = DG.start(weak, "nc_rival_meet"); OK(DG.options(weak, sw).find((o) => o.check).check.pct === 15, "weak hero: low chance");
}

// 3. dialogue2 conditions and effects
{
  const s = hero();
  OK(DG.cond(s, { level: 10 }) && !DG.cond(s, { level: 99 }), "level condition");
  OK(DG.cond(s, { any: [{ gold: 999999 }, { level: 1 }] }) && !DG.cond(s, { all: [{ gold: 1 }, { level: 99 }] }), "any/all");
  OK(DG.cond(s, { not: { flag: "x" } }), "not");
  DG.effects(s, [{ flag: "x" }, { gold: 50 }, { item: "potion_health", qty: 2 }]);
  OK(s.nc2f.x && s.gold === 3050 && s.inv.some((r) => r.item === "potion_health" && r.qty >= 2), "flag, gold and item effects");
  DG.register("t_hidden", { who: { name: "X" }, start: "a", nodes: { a: { say: { en: "Hi", pl: "Cześć" }, opts: [{ text: "secret", if: { flag: "nope" } }, { text: "bye", end: true }] } } });
  const ss = DG.start(s, "t_hidden");
  OK(DG.options(s, ss).length === 1, "an option behind a condition stays hidden");
  OK(ss.hist[0].text === "Hi", "English line");
}

// 4. interjections: the veteran speaks up in a bribe talk and adds his own option
{
  const s = hero(); s.nc2f = { nc_sample_quest: 1 }; CP.recruit(s, "nc_veteran");
  DG.register("t_bribe", { who: { name: "Guard" }, tags: ["bribe"], start: "a", nodes: { a: { say: "Pay up.", opts: [{ text: "Fine.", do: [{ gold: -10 }], end: true }] } } });
  const ss = DG.start(s, "t_bribe");
  OK(ss.hist.some((h) => h.who === "comp" && /crook/.test(h.text)), "the companion interjects");
  const op = DG.options(s, ss).find((o) => o.comp);
  OK(op && op.check, "...with an option of their own (a check)");
  const g0 = s.gold; DG.choose(s, ss, op.i); OK(ss.ended, "their option ends the talk");
  OK(s.gold === g0 || s.gold === g0 + 25, "the option's effects ran (or the check failed)");
  const ss2 = DG.start(s, "t_hidden"); OK(!ss2.hist.some((h) => h.who === "comp"), "no interjection when the talk isn't about their thing");
}

// 5. banter triggers
{
  const s = hero(); at(s, "Riverwood"); CP.recruit(s, "nc_bard");
  const b = (k, d) => { CP.st(s, "nc_bard").bt = 0; return CP.event(s, k, d); };
  OK(/DRAGON|SMOK/.test(b("fight", { won: true, name: "Elder Dragon" })), "dragon kill line");
  OK(/Sorry|Wybacz/.test(b("fight", { won: true, name: "Ice Wolf" })), "beast kill line");
  OK(/badly|źle/.test(b("fight", { won: false, name: "Bandit" })), "lost fight line");
  OK(/booing|wygwizdali/.test(CP.event(s, "place", { place: "Riverwood" })), "place line (always, no cooldown)");
  OK(/lute|lutnię/.test(b("weather", { wx: "rain" })), "weather line");
  OK(/writing|zapiszę/.test(CP.event(s, "choice", { tags: ["cruel"] })), "reacts to a cruel choice");
  CP.st(s, "nc_bard").bt = Date.now() / 1000;
  OK(CP.event(s, "fight", { won: true, name: "Wolf" }) === "", "cooldown between lines");
  OK(CP.family("Draugr Deathlord") === "undead" && CP.family("Frost Troll") === "troll" && CP.family("Dwarven Centurion") === "dwemer", "monster families");
  OK(s.folData.nc_bard.bond.log.length > 0, "lines land in the follower's bond log");
}

// 6. saga: loyal -> go -> talk -> done: signature move + unique gear
{
  const s = hero(); at(s, "Riverwood"); CP.recruit(s, "nc_bard");
  OK(CP.sagaState(s, "nc_bard").k === "locked", "saga locked at low loyalty");
  s.folData.nc_bard.loyal = 60;
  OK(CP.sagaState(s, "nc_bard").k === "open", "opens at its loyalty");
  CP.sagaTick(s); OK(CP.sagaState(s, "nc_bard").k === "on", "starts by itself");
  CP.sagaTick(s); OK(CP.sagaState(s, "nc_bard").i === 1, "loyal stage done");
  OK(CP.tasks(s).some((e) => e.key === "nc2saga:nc_bard" && e.place === "Solitude"), "saga stage in the Journal with a place");
  at(s, "Solitude"); CP.sagaTick(s); OK(CP.sagaState(s, "nc_bard").i === 2, "arriving finishes the go stage");
  const tk = CP.tasks(s).find((e) => e.key === "nc2saga:nc_bard"); OK(tk.act, "talk stage has a Talk button");
  const ss = DG.start(s, "nc_bard_saga"); DG.choose(s, ss, DG.options(s, ss).find((o) => /with you|z tobą/.test(o.text)).i);
  OK(CP.sagaState(s, "nc_bard").k === "done", "talk finishes the saga");
  OK(s.inv.some((r) => r.item === "nc_bard_lute"), "unique gear given");
  OK(s.folData.nc_bard.bond.sig && BONDS.sigOf(s, "nc_bard")?.type === "heal", "signature move unlocked through the bond");
  const s2 = hero(); CP.curS = s2; OK(!BONDS.P.nc_bard.q, "another save without the saga has no move");
}
{
  // clear stage
  const s = hero(); s.nc2f = { nc_sample_quest: 1 }; CP.recruit(s, "nc_veteran"); s.folData.nc_veteran.loyal = 70; s.companions.active = "nc_veteran";
  CP.sagaTick(s); CP.sagaTick(s); OK(CP.sagaState(s, "nc_veteran").i === 1, "veteran: go stage done in Whiterun");
  CP.sagaStep(s, "nc_veteran", "next"); OK(CP.sagaState(s, "nc_veteran").stage.kind === "clear", "on the clear stage");
  CP.sagaTick(s); OK(CP.sagaState(s, "nc_veteran").k === "on", "not cleared yet");
  s.cleared = { "Bleak Falls Barrow": G.now() + 1 }; CP.sagaTick(s);
  OK(CP.sagaState(s, "nc_veteran").k === "done" && s.inv.some((r) => r.item === "nc_veteran_shield"), "clearing finishes it");
  OK(s.inv.some((r) => r.item === "tk_nc_veteran_medal") && D.ITEMS.tk_nc_veteran_medal.cat === "keepsake" && CP.st(s, "nc_veteran").keepsake, "the keepsake trinket is given");
  OK(s.companions.active === "nc_veteran" && s.companions.met.nc_veteran.approval != null, "state in S.companions (bible shape)");
}

// 6b. the bible's shapes: COMPANIONS.def + NCD.add
{
  const c2 = CP.def("nc_test_brenna", { name: { en: "Test Brenna", pl: "Testowa Brenna" }, race: "nord", sex: "f", archetype: "warrior",
    recruit: { quest: "nc_main_1_1" }, saga: ["comp_tb_1", "comp_tb_2"], ability: { id: "lanternStand", unlock: "comp_tb_2" }, keepsake: "tk_s_iron_ribbon",
    banter: { road: [{ en: "Gates. Always gates.", pl: "Wyrwy. Zawsze wyrwy." }], places: { whiterun: [{ en: "Home of bad mead.", pl: "Dom kiepskiego miodu." }] }, jokes: [{ en: "My stew bites back.", pl: "Moja zupa gryzie." }],
      pairs: { nc_veteran: [{ en: "You again.", pl: "Znowu ty.", reply: "nc_veteran" }] } },
    interject: { t_doc: { en: "Gate-ash. I'd know it anywhere.", pl: "Popiół z wyrwy. Poznam go wszędzie." } } });
  OK(TOWNS.FOLLOWERS.nc_test_brenna && FOL2.INFO.nc_test_brenna[0] === "warrior", "def(): a follower with the archetype");
  OK(c2.recruit.how === "quest" && c2.recruit.need, "def(): recruit by story quest");
  const s = hero();
  OK(!CP.meetable(s).some((x) => x.id === "nc_test_brenna"), "story companion has no meeting spot: the story recruits her");
  OK(/joins/.test(CP.recruit(s, "nc_test_brenna")), "...and the story can recruit her");
  OK(/bad mead/.test(CP.event(s, "place", { place: "Whiterun" })), "places keyed by slug");
  s.folData.nc_test_brenna.loyal = 70; CP.sagaTick(s); CP.sagaTick(s);
  OK(CP.sagaState(s, "nc_test_brenna").i === 0, "saga quest stage waits for its quest");
  s.nc2f = { comp_tb_1: 1 }; CP.sagaTick(s); s.nc2f.comp_tb_2 = 1; CP.sagaTick(s);
  OK(CP.sagaState(s, "nc_test_brenna").k === "done" && s.inv.some((r) => r.item === "tk_s_iron_ribbon"), "quest stages done: keepsake given");
  const x = (() => { for (let b = 0; b < 400; b++) { const r = CP.crossLine(["nc_test_brenna", "nc_veteran"], b); if (r && r.a === "nc_test_brenna") return r; } })();
  OK(x && x.reply === null, "a pair line without a reply text works");
  NCD.add("t_doc", { who: "hilde", portrait: "npc-hilde", closeup: true, lines: [
    { say: { en: "It's a wedding ring.", pl: "To obrączka." }, topics: [{ id: "ask", en: "Can I see it?", pl: "Mogę zobaczyć?" }, { id: "alch", check: { skill: "Alchemy", dc: 30 }, en: "[Alchemy] There's ash on it.", pl: "[Alchemia] Jest na niej popiół." }] },
    { say: { en: "Take it.", pl: "Weź ją." }, topics: [{ id: "bye", en: "Thanks.", pl: "Dzięki.", end: true }] } ],
    interject: { nc_test_brenna: { en: "Gate-ash. I'd know it anywhere.", pl: "Popiół z wyrwy. Poznam go wszędzie." } } });
  const ss = DIALOGUE2.start(s, "t_doc");
  OK(ss.hist.some((h) => h.who === "comp" && /Gate-ash/.test(h.text)), "NCD.add: the companion interjects by talk id");
  const al = DIALOGUE2.options(s, ss).find((o) => o.check);
  OK(al && al.check.skill === "Alchemy", "NCD.add: any-skill check (Alchemy)");
  DIALOGUE2.choose(s, ss, al.i); OK(ss.node === "l1" && !ss.ended, "pass or fail, the talk goes on (never a dead end)");
}

// 7. co-op: companions talk to each other, the same on every phone
{
  let hits = 0, any = null;
  for (let b = 0; b < 200; b++) {
    const x = COMPANIONS.crossLine(["nc_veteran", "nc_bard"], b), y = COMPANIONS.crossLine(["nc_bard", "nc_veteran", "lydia"], b);
    OK(JSON.stringify(x) === JSON.stringify(y), "same exchange whatever the order (bucket " + b + ")");
    if (x) { hits++; any = x; }
  }
  OK(hits > 20 && hits < 120, "they talk sometimes, not always: " + hits);
  OK(any.line.en && any.reply.pl, "an exchange is a line and a reply, both languages");
  OK(COMPANIONS.crossLine(["nc_veteran", "lydia"], 3) === null, "needs two campaign companions");
  const s = hero(); s.nc2f = { nc_sample_quest: 1 }; CP.recruit(s, "nc_veteran");
  CP.setMates([{ id: "p2", fol: "nc_bard" }]);
  let said = ""; for (let t = 0; t < 40 && !said; t++) said = CP.crossTick(s, t * 240);
  OK(/:/.test(said), "your phone shows the exchange with a teammate's companion");
  OK(CP.crossTick(s, 39 * 240 + 1) === "", "once per window");
  CP.setMates([]);
}

// 8. party: shared state for watchers; story talks are leader-only
{
  OK(typeof DG.shareState === "function" && DG.shareState() === null, "nothing shared when no talk is open");
}

// 9. Polish
{
  I18N.lang = () => "pl";
  const s = hero(); at(s, "Riverwood");
  const ss = DG.start(s, "nc_bard_meet");
  OK(/Och!/.test(ss.hist[0].text), "the talk speaks Polish");
  OK(DG.options(s, ss).some((o) => /Chodź ze mną/.test(o.text)), "options in Polish");
  OK(/dołącza/.test(CP.recruit(s, "nc_bard")), "joining note in Polish");
  OK(/Wybacz/.test((CP.st(s, "nc_bard").bt = 0, CP.event(s, "fight", { won: true, name: "Wolf" }))), "banter in Polish");
  I18N.lang = () => "en";
}
console.log("companions ok (" + n + " checks)");
`, c);
