// A task that ends while its "Quest added" card is still on screen (a hunting bounty handed in right after taking it):
// the card goes away instead of offering Track on a finished task.   node tests/test_tkadd.js -> "tkadd ok (N checks)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let n = 0, fails = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL " + m); } };
const els = {};
const mk = (id) => ({ id, className: "", dataset: {}, innerHTML: "", setAttribute() {}, onclick: null });
const document = { getElementById: (id) => els[id] || null, createElement: () => mk(""), body: { appendChild: (e) => { els[e.id] = e; } } };
const c = { console, Math, Date, JSON, Object, Array, Set, Map, String, Number, RegExp, Error, document, setTimeout: () => 1, clearTimeout() {} };
c.window = c; vm.createContext(c);
vm.runInContext(fs.readFileSync(W + "npctasks.js", "utf8").replace(/^const NPCTASKS =/m, "var NPCTASKS ="), c);
const T = c.NPCTASKS;
const S = { bnt: [] };
T.register("t", (s) => s.bnt.map((k) => ({ key: k, title: "Wolf cull", giver: "The hunters' lodge" })));
const ctx = { S, persist() {}, render() {}, toast() {} };
T.tick(ctx);                      // first look: nothing yet
S.bnt.push("b1"); T.tick(ctx);    // the bounty is taken: the card shows
ok(els.tkadd && els.tkadd.className === "show" && els.tkadd.dataset.key === "b1", "Quest added card shows for the new bounty");
S.bnt = []; T.tick(ctx);          // handed in right away
ok(els.tkadd.className === "", "the card goes when the task is handed in");
ok((S.taskLog || []).some((x) => x.key === "b1" && x.how === "done"), "the bounty is logged as finished");
// another task ending does not hide a card that is still about a live task
S.bnt = ["b2", "b3"]; T.tick(ctx); S.bnt = ["b3"]; T.tick(ctx);
ok(els.tkadd.className === "show" && els.tkadd.dataset.key === "b3", "a different task ending leaves the current card alone");
// handed in through the Journal's own button (taskact polls by itself)
S.bnt = ["b3", "b4"]; T.tick(ctx); ok(els.tkadd.dataset.key === "b4" && els.tkadd.className === "show", "card for b4");
T.register("t", (s) => s.bnt.map((k) => ({ key: k, title: "Wolf cull", giver: "lodge", act: { label: "Hand it in", run: (s2) => { s2.bnt = s2.bnt.filter((x) => x !== k); return "Paid."; } } })));
T.onClick("taskact", "b4", ctx);
ok(els.tkadd.className === "", "handing in from the Journal hides the card too");
console.log(fails ? `FAILED ${fails} of ${n}` : `tkadd ok (${n} checks)`);
process.exit(fails ? 1 : 0);
