/* test_feelfx.js: quest banners (game/feelfx.js) — which banners are quest banners (EN and PL titles), they queue one at a
   time, wait out fights / story scenes / menus, the objective joins its quest banner, floods are trimmed; the level-up
   flourish markup; and the new sounds are wired (sound.js aliases, sfxhooks). */
const fs = require("fs"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const F = require(path.join(W, "feelfx.js"));
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL", m); } };

// 1) which banners
ok(F.questKind("quest", "Quest started") === "start", "started");
ok(F.questKind("quest", "Rozpoczęto zadanie") === "start", "started PL");
ok(F.questKind("quest", "Quest completed") === "done", "completed");
ok(F.questKind("quest", "Zadanie ukończone") === "done", "completed PL");
ok(F.questKind("quest", "Questline completed") === "line", "line");
ok(F.questKind("quest", "Job done") === "job", "job");
ok(F.questKind("quest", "World event") === null, "world events keep the centre banner");
ok(F.questKind("quest", "Crisis over") === null, "crises keep the centre banner");
ok(F.questKind("skill", "Quest started") === null, "only quest banners");

// 2) the queue
{
  const C = F.core(); let t = 0;
  ok(C.push({ kind: "start", name: "The Long Road" }, t) === "queued", "queued");
  ok(C.push({ kind: "objective", name: "Talk to the steward" }, t) === "joined", "objective joins");
  ok(C.push({ kind: "objective", name: "Something else" }, t) === "dropped", "a second objective is dropped");
  ok(C.push({ kind: "start", name: "The Long Road" }, t) === "merged", "same quest twice");
  ok(C.push({ kind: "done", name: "Rats in the Cellar" }, t) === "queued", "second banner waits");
  ok(C.tick(t, { fight: true }) === null, "waits out a fight");
  ok(C.tick(t, { scene: true }) === null, "waits out a story scene");
  ok(C.tick(t, { menu: true }) === null, "waits out a menu");
  const a = C.tick(t, {}); ok(a && a.name === "The Long Road" && a.objective === "Talk to the steward", "first shows with its objective");
  ok(a.end - a.start === F.LIFE.start, "life");
  ok(C.tick(t + 1000, {}) === null, "one at a time");
  ok(C.push({ kind: "objective", name: "Late objective" }, t + 500) === "dropped", "objective with a done banner waiting: dropped (start has one)");
  const b = C.tick(a.end + 1, {}); ok(b && b.name === "Rats in the Cellar", "next after the first ends");
  ok(C.push({ kind: "objective", name: "Lonely" }, b.end + 10) === "dropped", "an objective with no quest banner goes to the old banner");
  const D = F.core(); for (let i = 0; i < 12; i++) D.push({ kind: "job", name: "Job " + i }, i);
  ok(D.queue.length === 5 && D.queue[0].name === "Job 7", "a flood keeps the newest five");
  const E = F.core(); E.push({ kind: "start", name: "A" }, 0); const e1 = E.tick(0, {});
  ok(E.push({ kind: "objective", name: "Go north" }, 100) === "joined" && e1.objective === "Go north" && e1.dirty, "objective joins the banner on screen");
}
// 3) markup
{
  const h = F.html({ kind: "start", name: "<b>Bad</b> & Good", objective: "Find the \"key\"" });
  ok(h.includes("qbn-start") && h.includes("&lt;b&gt;Bad&lt;/b&gt; &amp; Good") && h.includes("qbn-rule") && h.includes("qbn-ob"), "banner markup escaped, ink rule, objective");
  const fl = F.flourishHTML(12, true);
  ok((fl.match(/<i style="--r:/g) || []).length === 12 && (fl.match(/<b style="--r:/g) || []).length === 8 && fl.includes('data-lvf="go"'), "flourish: 12 rays, 8 diamonds, choose button");
  ok(!F.flourishHTML(12, false).includes("data-lvf"), "no button without a level-up to spend");
}
// 4) wiring
const snd = fs.readFileSync(path.join(W, "sound.js"), "utf8"), hooks = fs.readFileSync(path.join(W, "sfxhooks.js"), "utf8");
for (const k of ["menu-open", "menu-close", "journal", "list", "unequip", "perk", "quest-start", "quest-done", "levelup-swell"]) ok(new RegExp(`"?${k}"?: "`).test(snd), "sound.js has a fallback for " + k);
ok(/hook\(G0, "unequip", "unequip"/.test(hooks) && /jtab: "journal"/.test(hooks), "sfxhooks: take off + Journal pages");
const lv = fs.readFileSync(path.join(W, "levelup.js"), "utf8");
ok(/FEELFX\.flourishHTML/.test(lv) && /levelup-swell/.test(lv) && /SCENES\.playing/.test(lv), "levelup.js: flourish, swell, waits for scenes");
const html = fs.readFileSync(path.join(W, "index.html"), "utf8");
for (const f of ["musicdir.js", "barks.js", "feelfx.js", "i18n_feelfx.js"]) ok(html.includes(`<script src="${f}"></script>`), "loaded: " + f);
ok(html.indexOf('src="i18n_feelfx.js"') < html.indexOf('src="i18n.js"'), "Polish words before i18n.js");
ok(html.indexOf('src="feelfx.js"') > html.indexOf('src="polish.js"') && html.indexOf('src="feelfx.js"') < html.indexOf('src="ui.js"'), "feelfx after polish.js, before ui.js");
console.log(`feelfx: ${fails ? fails + " FAILED of " : ""}${n} checks${fails ? "" : " ok"}`);
process.exit(fails ? 1 : 0);
