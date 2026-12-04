// Journal rework (journal2.js) and the job rules that came with it (owner survey, 3 Dec):
// tabs and their sorting (ready-to-hand-in jobs first, then nearest), every job cap gone, no time-outs on taken jobs,
// rewards only from the giver (towns.js, placestuff.js, ncjobs.js, jobsmod.js, huntmod.js, towndistricts.js),
// live saves migrated (taken jobs keep working, auto-paid ones stay paid), "What should I do now?" suggestions,
// and the panel's HTML (banners, next step, Show the way, Details, empty states) in English and Polish.
//   W=/path/to/game/ node test_journal2.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = { console, Math: Object.create(Math), Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, RegExp, process };
c.Math.random = Math.random;
const mem = {};
c.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
c.NC2_FORCE = true;
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { if (process.env.V) console.log("skip", f, e.message); } }
const gv = (k) => vm.runInContext(`typeof ${k} !== "undefined" ? ${k} : undefined`, c);
const [G, D, J2, TOWNS, NPCTASKS, HM, JM, NCJ, TD, PS, WORLD, QUESTS, PERKS, PFX, I18N] =
  ["G", "D", "JOURNAL2", "TOWNS", "NPCTASKS", "HUNTMOD", "JOBSMOD", "NCJOBS", "TDIST", "PLACESTUFF", "WORLD", "QUESTS", "PERKS", "PFX", "I18N"].map(gv);
let n = 0, fails = 0;
const OK = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };
let seq = 0;
const hero = (lv = 15) => { const s = G.newSave("jr" + ++seq, "Tester", "nord"); s.level = lv; s.gold = 1000; s.discovered = s.discovered || []; s.health = G.maxHealth(s); s.healthTs = G.now(); return s; };
const at = (s, p) => { s.location = p; [s.x, s.y] = WORLD.places[p]; s.trip = null; s.dungeon = null; };
const ent = (s) => J2.entries(s, { pos: [s.x, s.y] });

OK(J2 && TOWNS && NPCTASKS, "journal2.js loads");
OK(J2.TABS.join() === "main,side,jobs,fac,done", "tabs: Main / Side / Jobs / Factions / Done");
OK(J2.norm("active") === "main" && J2.norm("misc") === "jobs" && J2.norm("done") === "done" && J2.norm("nope") === "main" && J2.norm("misc", "j-event") === "side", "old tab names and anchors land on the new tabs");

// ---- 1. town notice-board jobs: no cap, ready -> hand in to the giver only
{ const s = hero(); at(s, "Whiterun");
  const t = G.now(), list = TOWNS.jobsAt(s, "Whiterun", t);
  for (const j of list) TOWNS.takeJob(s, j.id, t);
  at(s, "Riverwood"); for (const j of TOWNS.jobsAt(s, "Riverwood", t)) TOWNS.takeJob(s, j.id, t);
  OK(s.jobs.length >= 5, `no cap of three: ${s.jobs.length} notice-board jobs at once`);
  const dj = s.jobs.find((j) => j.type === "deliver" && j.town === "Whiterun"), g0 = s.gold;
  at(s, dj.target); const m = TOWNS.checkJobs(s);
  OK(dj.ready && s.gold === g0 && s.jobs.includes(dj), "delivered: ready to hand in, not paid yet");
  OK(m.some((x) => /Go back to .* in Whiterun/.test(x)), "the note says where to go back: " + m[0]);
  OK(TOWNS.checkJobs(s).length === 0, "said once only");
  const e = NPCTASKS.list(s).find((x) => x.key === "job:" + dj.id);
  OK(e && e.ready && e.place === "Whiterun" && /Go back to/.test(e.objective) && !e.act, "the Journal points back to the giver; no hand-in button away from them");
  at(s, "Solitude"); OK(/Hand it in to/.test(TOWNS.handIn(s, dj.id)) && s.jobs.includes(dj), "can't hand it in in another town");
  at(s, "Whiterun"); const e2 = NPCTASKS.list(s).find((x) => x.key === "job:" + dj.id);
  OK(e2.act && /Hand it in/.test(e2.act.label), "at the giver: a Hand it in button");
  const r = TOWNS.handIn(s, dj.id);
  OK(s.gold === g0 + dj.reward && !s.jobs.includes(dj) && (s.jobsDone || []).includes(dj.id), "handed in at the giver: paid once: " + r);
  OK(/Nothing to hand in/.test(TOWNS.handIn(s, dj.id)) && s.gold === g0 + dj.reward, "can't be paid twice");
  const gj = s.jobs.find((j) => j.type === "gather" && j.town === "Whiterun");
  G.give(s, gj.item, gj.n); at(s, "Riverwood"); OK(/Hand it in/.test(TOWNS.handIn(s, gj.id)), "gathering jobs too: only at the giver's town");
  at(s, "Whiterun"); const g1 = s.gold; TOWNS.handIn(s, gj.id); OK(s.gold === g1 + gj.reward, "…and paid there");
  const cj = s.jobs.find((j) => j.type === "clear"); s.cleared = { [cj.target]: G.now() + 5 }; const g2 = s.gold; TOWNS.checkJobs(s);
  OK(cj.ready && s.gold === g2, "clearing a place makes the job ready, no auto-pay"); }

// ---- 2. save migration: jobs taken before this build
{ const s = hero(); at(s, "Whiterun"); const t = G.now() - 500;
  s.jobs = [{ id: "Whiterun-1-d", type: "deliver", town: "Whiterun", target: "Riverwood", reward: 80, t, text: "old" }];
  s.jobsDone = ["Whiterun-0-c"];   // an old job the old rules already paid on the road
  const g0 = s.gold;
  OK(/Nothing to hand in/.test(TOWNS.handIn(s, "Whiterun-0-c")) && s.gold === g0, "an auto-paid old job stays paid (not paid again)");
  at(s, "Riverwood"); TOWNS.checkJobs(s); at(s, "Whiterun");
  OK(!/Hand it in|Not done/.test(TOWNS.handIn(s, "Whiterun-1-d")) && s.gold === g0 + 80, "an old taken job keeps working: ready on arrival, paid by its giver");
  // lodge bounties with an old deadline
  const h = hero(); at(h, "Whiterun"); const o = HM.offers(h, "Whiterun")[0]; HM.take(h, o.key);
  const b = HM.st(h).bnt[0]; b.due = G.now() - 10; HM.expire(h, G.now() + 99 * 7200);
  OK(HM.st(h).bnt.length === 1 && !b.due, "an old bounty past its old deadline is kept (the deadline is dropped)");
  // new-campaign job with an old deadline: no "late" penalty
  const q = hero(30); at(q, "Whiterun"); const off = NCJ.offers(q, "Whiterun", 5e6).find((j) => j.type === "deliver" && !j.nc.rankup);
  if (off) { NCJ.take(q, off.id, 5e6); const j = q.jobs.find((x) => x.id === off.id); j.nc.due = 5e6 + 10;
    at(q, j.target); TOWNS.checkJobs(q); at(q, j.town); const m = TOWNS.handIn(q, j.id);
    OK(!/late|późno/i.test(m) && !q.jobs.includes(j), "an old new-campaign job with a deadline is paid in full (no 'late'): " + m.slice(0, 80)); }
  else OK(false, "a new-campaign delivery job to test"); }

// ---- 3. every cap gone, no expiry
{ const s = hero(20); at(s, "Whiterun");
  for (const town of ["Whiterun", "Riverwood", "Solitude", "Markarth"]) { at(s, town); for (const o of HM.offers(s, town)) HM.take(s, o.key); }
  OK(HM.st(s).bnt.length > 3, `lodge bounties: ${HM.st(s).bnt.length} at once (no cap of three)`);
  OK(HM.st(s).bnt.every((b) => !b.due), "lodge bounties have no deadline");
  HM.expire(s, G.now() + 1e6); OK(HM.st(s).bnt.length > 3, "…and never run out");
  const b = HM.st(s).bnt.find((x) => x.kind !== "cull"); if (b) { G.give(s, b.item, b.n); at(s, b.town === "Whiterun" ? "Riverwood" : "Whiterun");
    OK(HM.handIn(s, b.key).err, "a lodge bounty can't be handed in at another lodge"); at(s, b.town); OK(!HM.handIn(s, b.key).err, "…only at the lodge that posted it"); }
  OK(NCJ.MAXJOBS === Infinity, "new-campaign jobs: no cap");
  const q = hero(30); at(q, "Whiterun"); let took = 0;
  for (const town of ["Whiterun", "Solitude", "Riften"]) { at(q, town); for (const o of NCJ.offers(q, town, 5e6)) if (!NCJ.take(q, o.id, 5e6).err) took++; }
  OK(took > 3 && q.jobs.filter((j) => j.nc).length === took, `new-campaign jobs: took ${took} (more than three)`);
  OK(q.jobs.filter((j) => j.nc).every((j) => !j.nc.due), "new-campaign jobs: no deadline");
  OK(TD.MAX_TASKS === Infinity, "district tasks: no cap");
  // Town Regular keeps its id, gets a new real effect
  const p = PERKS.BY_ID.town_regular; OK(p && /next task ready right away/.test(p.desc), "Town Regular: new effect described: " + (p && p.desc));
  const fx = PFX.FX.town_regular || []; OK(fx.some((x) => x[0] === "tdsoon") && !fx.some((x) => x[0] === "tdslots"), "Town Regular: real effect (tdsoon), no more slots");
  // careers: no cap, hand in at the giver's town
  const k = hero(20); at(k, "Whiterun"); JM.st(k).bard.joined = 1;
  let kt = 0; for (const town of ["Whiterun", "Riverwood", "Solitude"]) { at(k, town); for (const cc of ["bard", "merchant", "hunter"]) for (const o of JM.offers(k, cc)) if (!JM.takeJob(k, cc, o.key).err) kt++; }
  const byC = (cc) => JM.st(k).jobs.filter((x) => x.c === cc).length;
  OK(["bard", "merchant", "hunter"].some((cc) => byC(cc) > 2), `career jobs: more than two of a kind (${byC("bard")}/${byC("merchant")}/${byC("hunter")})`);
  const job = JM.st(k).jobs[0], other = job.from === "Whiterun" ? "Riverwood" : "Whiterun";
  at(k, other); const r1 = JM.handIn(k, job.id); OK(r1.err && /Hand it in to|Oddaj/.test(r1.err), "a career job can't be handed in away from its giver: " + r1.err);
  OK(!JM.conExpire(k, G.now() + 1e7), "caravan contracts never run out"); }

// ---- 4. the Journal's shape and sorting
{ const s = hero(18); at(s, "Whiterun"); QUESTS.ensure(s);
  const t = G.now(); for (const j of TOWNS.jobsAt(s, "Whiterun", t)) TOWNS.takeJob(s, j.id, t);
  at(s, "Riverwood"); for (const j of TOWNS.jobsAt(s, "Riverwood", t)) TOWNS.takeJob(s, j.id, t);
  const dj = s.jobs.find((j) => j.type === "deliver" && j.town === "Riverwood"); dj.ready = 1;
  at(s, "Whiterun");
  const L = ent(s), jobs = J2.byTab(L, "jobs");
  OK(jobs.length === s.jobs.length, "every taken job is on the Jobs tab");
  OK(jobs[0].ready && jobs[0].tkey === "job:" + dj.id, "a job ready to hand in sits on top");
  const ds = jobs.slice(1).map((x) => (x.far ? (x.far.here ? 0 : x.far.d) : 5e5));
  OK(ds.every((d, i) => i === 0 || d >= ds[i - 1]), "then by distance");
  OK(jobs.every((x) => x.kind === "jobs" && x.steps.length === 3 && x.steps[0].done), "jobs have a 3-step checklist (taken ✓, work, hand in)");
  OK(jobs[0].steps[1].done && jobs[0].steps[2].cur, "ready job: work ticked, hand-in is the current step");
  OK(/Ready to hand in/.test(jobs[0].next) && /go back to/.test(jobs[0].next), "ready job's next step: " + jobs[0].next);
  OK(J2.questKind("main") === "main" && J2.questKind("cw_imperial") === "fac" && J2.questKind("companions") === "fac" && J2.questKind("dae_azura") === "side" && J2.questKind("dragonborn") === "side", "old quest lines sort into tabs");
  OK(J2.taskKind({ src: "ncfac", key: "ncfac:college" }) === "fac" && J2.taskKind({ src: "hmbounty" }) === "jobs" && J2.taskKind({ src: "districts" }) === "jobs" && J2.taskKind({ src: "rumours" }) === "side" && J2.taskKind({ src: "nc2comps", key: "x" }) === "side", "tasks sort into tabs (companions under Side)");
  // a side quest from the new campaign; a faction one under Factions
  const NCSIDE = gv("NCSIDE"); if (NCSIDE) {
    const ids = Object.keys(NCSIDE.Q), f = ids.find((i) => NCSIDE.Q[i].fac), sd = ids.find((i) => !NCSIDE.Q[i].fac && /^sq:comp:/.test(i)) || ids.find((i) => !NCSIDE.Q[i].fac);
    NCSIDE.startQ(s, f); NCSIDE.startQ(s, sd);
    const L2 = ent(s);
    OK(L2.some((x) => x.kind === "fac" && x.fac === NCSIDE.Q[f].fac), "a faction quest is on Factions with its faction");
    OK(L2.some((x) => x.kind === "side" && x.tkey === "ncsq:" + sd), "a side / companion quest is on Side");
  }
  // HTML: banners, next step, Show the way, Details, reward, in EN and PL
  const h = J2.panel(s, "jobs", { pos: [s.x, s.y] });
  OK(/class="seg jseg jq-tabs"/.test(h) && (h.match(/data-act="jtab"/g) || []).length === 5, "five tabs in a slidable tab bar");
  OK(/>JOB</.test(h) && /jq-note/.test(h) && /Ready to hand in/.test(h), "job cards: JOB banner, pinned note, Ready to hand in");
  OK(/data-act="jway"/.test(h) && /Show the way/.test(h) && /<details class="jq-more"/.test(h) && /Reward/.test(h), "Show the way, Details and the reward on every card");
  OK(/jq-mini/.test(h), "a small map preview");
  OK(/What should I do now\?/.test(h) && /How the Journal works/.test(h), "the What-now button and the first-time hint");
  s.ux = { jhint: 1 }; OK(!/How the Journal works/.test(J2.panel(s, "jobs", { pos: [s.x, s.y] })), "the hint goes once dismissed");
  const e0 = J2.panel(hero(), "fac", {}); OK(/jq-empty/.test(e0) && /haven't joined a faction/.test(e0), "clear empty state");
  const mainH = J2.panel(s, "main", { pos: [s.x, s.y] }); OK(/MAIN STORY/.test(mainH) || /jq-empty/.test(mainH), "main tab: MAIN STORY banner or an empty state");
  const lang0 = I18N.lang; I18N.lang = () => "pl";
  const hp = J2.panel(s, "jobs", { pos: [s.x, s.y] });
  OK(/Główne/.test(hp) && /Zlecenia/.test(hp) && /ZLECENIE/.test(hp) && /Gotowe do oddania/.test(hp) && /Pokaż drogę/.test(hp) && /Co mam teraz robić\?/.test(hp), "Polish: tabs, banner, Ready, Show the way, What now");
  I18N.lang = lang0; }

// ---- 5. "What should I do now?"
{ const s = hero(18); at(s, "Whiterun");
  s.sv = { food: 10, drink: 80, rest: 80, wet: 0, t: G.now() };
  OK(J2.whatNow(s, []).why === "rest", "worn out: eat / rest first");
  s.sv = { food: 90, drink: 90, rest: 90, wet: 0, t: G.now() };
  const ready = { key: "t:job:a", kind: "jobs", title: "Parcel", next: "Ready to hand in", ready: true, place: "Whiterun", far: { d: 0, here: true }, track: null };
  const main = { key: "q:main", kind: "main", title: "Story", next: "Go to Riverwood", place: "Riverwood", far: { d: 80, min: 5 }, track: { on: false }, low: false };
  const lowMain = { ...main, low: true, rec: 30 };
  const near = { key: "t:job:b", kind: "jobs", title: "Wolves", next: "Kill wolves", place: "Riverwood", far: { d: 80, min: 5 }, track: { on: false } };
  const farJob = { ...near, key: "t:job:c", far: { d: 900, min: 60 } };
  OK(J2.whatNow(s, [main, ready, near]).why === "handin", "a hand-in close by comes first");
  OK(J2.whatNow(s, [main, near]).why === "main", "then the main story when it fits your level");
  const w = J2.whatNow(s, [lowMain, farJob, near]); OK(w.why === "near" && w.key === "t:job:b" && /level 30/.test(w.text), "story too tough: the nearest job, and why: " + w.text);
  OK(J2.whatNow(s, [{ ...ready, far: { d: 900, min: 60 } }, lowMain]).why === "handin", "a far hand-in still beats nothing");
  OK(J2.whatNow(s, []).why === "board", "nothing at all: go to a town's notice board"); }

console.log(fails ? `${fails} FAILED, ${n - fails} passed` : `journal2 ok (${n} checks)`);
process.exitCode = fails ? 1 : 0;
