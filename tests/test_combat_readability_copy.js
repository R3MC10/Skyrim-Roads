"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const W = process.env.W || path.join(__dirname, "../game");
const minigame = require(path.join(W, "minigame.js"));
const data = require(path.join(W, "data.js"));
const ctx = vm.createContext({});
for (const f of ["i18n_items.js", "i18n_stacks.js"])
  vm.runInContext(fs.readFileSync(path.join(W, f), "utf8"), ctx, { filename: f });
const pack = data.ENCOUNTERS.find((e) => e.name === "Wolf pack");
assert.equal(pack.text, "A wolf pack bursts out of the tundra grass.");
assert.equal(ctx.I18N_EXTRA.words[pack.text], "Z traw tundry wypada wataha wilków.");
assert.deepEqual([pack.level, pack.health, pack.damage, pack.danger], [6, 75, 14, "medium"]);
assert.equal(ctx.I18N_EXTRA.words.Mistimed, "Nie w porę");
const variants = [
  [{kind: "strike"}, "Mistimed", .8], [{kind: "power"}, "Mistimed", .75],
  [{kind: "strike", toss: true}, "Miss", .8], [{kind: "aim"}, "Miss", .8],
  [{kind: "aim", hard: true}, "Miss", .75], [{kind: "rune"}, "Fizzled", .8],
  [{kind: "parry"}, "Late", .8], [{kind: "shout"}, "Miss", .8],
];
for (const [g, label, mult] of variants) {
  const scale = minigame.GRADES[g.kind === "power" || g.hard ? "power" : "normal"];
  for (const score of [0, .1, .2, .349, .35, .55, .749, .75, .9, 1]) {
    const expected = score >= .75 ? [scale.perfect, "Perfect!", "perfect"]
      : score >= .35 ? [scale.good, "Good", "good"] : [mult, label, "poor"];
    const result = minigame.grade(score, g);
    assert.deepEqual([result.mult, result.label, result.cls], expected, JSON.stringify({g, score, result}));
  }
}
console.log("Combat readability: both locales, unchanged pack attributes, and 80 grade cases passed.");
