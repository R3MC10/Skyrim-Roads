/* test_barks.js: voice-like barks (game/barks.js) stay sparse (gaps, chances, a cap a minute), each person keeps a voice,
   races sound a little different, greetings follow the mood, and every bark kind has m and f files. */
const fs = require("fs"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const B = require(path.join(W, "barks.js"));
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL", m); } };

// 1) rate limits: never two within MIN_GAP, a kind never inside its own gap, at most PER_MIN a minute
{
  const C = B.core(), times = [], byKind = {};
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const kinds = Object.keys(B.RULES);
  for (let t = 0; t < 1800; t += 0.25) { const k = kinds[Math.floor(r() * kinds.length)]; if (C.may(k, t, r())) { times.push(t); (byKind[k] ||= []).push(t); } }
  for (let i = 1; i < times.length; i++) ok(times[i] - times[i - 1] >= B.MIN_GAP, "min gap at " + times[i]);
  for (const [k, ts] of Object.entries(byKind)) for (let i = 1; i < ts.length; i++) ok(ts[i] - ts[i - 1] >= B.RULES[k][0], `${k} own gap at ${ts[i]}`);
  for (const t of times) ok(times.filter((x) => x > t - 60 && x <= t).length <= B.PER_MIN, "cap a minute at " + t);
  ok(times.length > 30 && times.length < 1800 / B.MIN_GAP, "sparse but alive: " + times.length + " in 30 min of constant asking");
}
// 2) chances: an effort is skipped most of the time, a knock-down always plays (when the gaps allow)
{
  const C = B.core(); ok(!C.may("effort", 0, 0.9), "effort skipped by chance"); ok(C.may("effort", 10, 0.1), "effort plays on a low roll");
  const D = B.core(); ok(D.may("knock", 0, 0.99), "knock always plays");
  ok(!B.core().may("nonsense", 0, 0), "unknown kind");
}
// 3) voices: stable per person, sex respected, races shift pitch
{
  const a = B.voice({ name: "Hulda", sex: "f", race: "nord" }), b = B.voice({ name: "Hulda", sex: "f", race: "nord" });
  ok(a.sex === "f" && a.rate === b.rate, "same person, same voice");
  ok(B.voice({ name: "X", sex: "m", race: "orc" }).rate < B.voice({ name: "X", sex: "m", race: "bosmer" }).rate, "orc deeper than wood elf");
  ok(["m", "f"].includes(B.voice({ name: "Nobody" }).sex), "unknown sex picks one");
  for (const nm of ["a", "bb", "Ulfric", "Lydia", "x y z"]) { const v = B.voice({ name: nm, race: "Orc" }); ok(v.rate > 0.8 && v.rate < 1.15, "rate in range " + v.rate); }
}
// 4) greeting moods
ok(B.moodOf("merchant", "I've heard about you. Make it quick, and keep your hands where I can see them.", 0.9) === "grumble", "unfriendly → grumble");
ok(B.moodOf("innkeeper", "Welcome!", 0.1) === "laugh", "innkeeper laughs sometimes");
ok(B.moodOf("innkeeper", "Welcome!", 0.9) === "greet", "innkeeper greets otherwise");
ok(["hm", "greet"].includes(B.moodOf("merchant", "Take a look.", 0.3)), "merchant hm/greet");
ok(["hm", "grumble"].includes(B.moodOf("guard", "Move along.", 0.6)), "guard hm/grumble");
// 5) files: every kind in both voices, listed
const list = JSON.parse(fs.readFileSync(path.join(W, "audio.json"), "utf8"));
for (const k of Object.keys(B.RULES)) for (const sx of ["m", "f"]) ok(list.some((f) => f.startsWith(`sfx-bark-${k}-${sx}`)), `file for ${k}-${sx}`);
console.log(`barks: ${fails ? fails + " FAILED of " : ""}${n} checks${fails ? "" : " ok"}`);
process.exit(fails ? 1 : 0);
