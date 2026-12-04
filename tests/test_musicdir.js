/* test_musicdir.js: the music director (game/musicdir.js) picks the right slot for each situation, falls back to music we
   have, respects the per-situation switches, fades fast into fights and slowly out, leaves quiet gaps only after wandering
   music, never repeats one of the last two pieces; and every slot is written up in MUSIC_LIST.md. */
const fs = require("fs"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const M = require(path.join(W, "musicdir.js"));
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL", m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);

// 1) slot chains, best first
eq(M.pick({ mood: "title", scene: "title" }), ["title"], "title");
eq(M.pick({ mood: "day", scene: "wild", region: "tundra" }), ["tundra", "explore"], "plains by day");
eq(M.pick({ mood: "night", scene: "wild", region: "coast" }), ["night", "coast", "explore"], "coast at night");
eq(M.pick({ mood: "day", scene: "wild", region: "farnorth" }), ["farnorth", "snow", "explore"], "Far-North falls back to snow");
eq(M.pick({ mood: "day", scene: "wild", region: "ashfold" }), ["ashfold", "explore"], "Ashfold");
eq(M.pick({ mood: "day", scene: "wild", region: "rift", weather: "snow" }), ["snow", "rift", "explore"], "snowfall first");
eq(M.pick({ mood: "day", scene: "wild", region: "reach", riding: true }), ["ride", "reach", "explore"], "riding by day");
eq(M.pick({ mood: "night", scene: "wild", region: "reach", riding: true, camp: true }), ["camp", "night", "reach", "explore"], "camp at night, no ride music");
eq(M.pick({ mood: "day", scene: "town", region: "marsh" }), ["town-marsh", "town"], "town by region");
eq(M.pick({ mood: "night", scene: "town", region: "marsh" }), ["town-night", "town-marsh", "town"], "town at night");
eq(M.pick({ mood: "day", scene: "town", region: "rift", festival: true }), ["festival", "town-rift", "town"], "festival");
eq(M.pick({ mood: "day", scene: "inn", region: "rift" }), ["inn", "town-rift", "town"], "inn");
eq(M.pick({ mood: "day", scene: "forge" }), ["town"], "forge is in town");
eq(M.pick({ mood: "dungeon", scene: "dungeon" }), ["dungeon"], "dungeon");
eq(M.pick({ mood: "dungeon", scene: "dungeon", realm: true }), ["dungeon-realm", "dungeon"], "demon realm");
eq(M.pick({ mood: "dungeon", scene: "dungeon", deep: true }), ["dungeon-deep", "dungeon"], "deep ruins");
eq(M.pick({ mood: "dungeon", scene: "dungeon", region: "deepvault" }), ["dungeon-deep", "dungeon"], "Deepvault dungeons");
eq(M.pick({ mood: "combat", scene: "wild" }), ["combat"], "fight");
eq(M.pick({ mood: "combat", scene: "dungeon", boss: true }), ["boss", "combat"], "boss");
eq(M.pick({ mood: "combat", scene: "dungeon", boss: true, dragon: true }), ["boss-dragon", "boss", "combat"], "dragon");
eq(M.pick({ mood: "combat", scene: "town", raid: true }), ["combat-raid", "combat"], "raid");
eq(M.pick({ mood: "dungeon", scene: "dungeon", story: {} }), ["story", "dungeon"], "story scene falls back to its mood");
eq(M.pick({ mood: "day", scene: "wild", story: { tone: "dark" } })[0], "story-dark", "story tone");
eq(M.pick({ mood: "day", scene: "wild", region: "Nowhere" }), ["explore"], "unknown region");
eq(M.pick(null), ["explore"], "no situation");
for (const sit of [{ mood: "day", scene: "wild", region: "tundra" }, { mood: "night", scene: "town" }, { mood: "combat", boss: true, dragon: true }]) for (const k of M.pick(sit)) ok(M.SLOTS[k], "every picked slot is known: " + k);

// 2) choosing what we have: the files in game/ today
const list = JSON.parse(fs.readFileSync(path.join(W, "audio.json"), "utf8"));
const have = new Set(list.map((f) => (f.match(/^mus-([a-z0-9-]+?)(?:-\d+)?\.mp3$/) || [])[1]).filter(Boolean));
const H = (k) => have.has(k);
for (const k of ["title", "town", "dungeon", "combat", "boss", "explore", "snow"]) ok(H(k), "existing music still listed: " + k);
eq(M.choose(M.pick({ mood: "day", scene: "wild", region: "tundra" }), H), "explore", "plains → explore for now");
eq(M.choose(M.pick({ mood: "day", scene: "wild", region: "farnorth" }), H), "snow", "Far-North → snow for now");
eq(M.choose(M.pick({ mood: "day", scene: "inn" }), H), "town", "inn → town for now");
eq(M.choose(M.pick({ mood: "combat", boss: true, dragon: true }), H), "boss", "dragon → boss for now");
eq(M.choose(M.pick({ mood: "dungeon", scene: "dungeon", realm: true }), H), "dungeon", "realm → dungeon for now");
eq(M.choose(M.pick({ mood: "day", scene: "wild" }), H, { road: true }), null, "music on the road off: quiet");
eq(M.choose(M.pick({ mood: "combat" }), H, { road: true }), "combat", "road off doesn't touch fights");
eq(M.choose(M.pick({ mood: "combat" }), H, { fight: true }), null, "fight music off");
eq(M.choose(["title"], H, { fight: true, town: true, road: true, dungeon: true }), "title", "title always plays");
eq(M.choose(["nothing"], H), null, "no file at all: quiet (sound.js then uses its made-on-the-fly tunes only if no files exist)");
eq(M.choose(M.pick({ mood: "day", scene: "wild", region: "tundra" }), (k) => k === "tundra" || H(k)), "tundra", "a new region file wins as soon as it exists");

// 3) fades (time constants: a fade is ~done after 4 of them)
const f1 = M.fade("explore", "combat"), f2 = M.fade("combat", "explore"), f3 = M.fade("town", "inn"), f4 = M.fade("title", "explore");
ok(f1.in * 4 <= 1.2 && f1.out * 4 <= 1.4, "into a fight within ~1 s: " + JSON.stringify(f1));
ok(f2.in * 4 >= 4 && f2.out > f1.out, "out of a fight slowly: " + JSON.stringify(f2));
ok(f3.in * 4 >= 2.5 && f3.in * 4 <= 4, "ordinary crossfade ~3 s: " + JSON.stringify(f3));
ok(f4.in >= f3.in, "title fades out gently");
eq(M.fade(null, "explore"), { in: 0.8, out: 0.7 }, "start from silence");
eq(M.fade("boss", "combat"), { in: 0.25, out: 0.3 }, "fight to fight stays quick");

// 4) quiet gaps: only after wandering music, 25-90 s, switchable
ok(M.gap("explore", 0) === 25000 && M.gap("explore", 1) === 90000, "gap range 25-90 s");
for (const k of ["combat", "boss", "title", "inn", "festival", "story"]) ok(M.gap(k, 0.5) === 0, "no gap in " + k);
for (const k of ["explore", "night", "town", "dungeon", "tundra", "town-coast"]) ok(M.gap(k, 0.5) > 0, "gap after " + k);
ok(M.gap("explore", 0.5, false) === 0, "gaps switched off");

// 5) rotation: never one of the last two (when there are enough pieces)
{
  const files = ["a", "b", "c", "d"], hist = []; let r = 0.13;
  for (let i = 0; i < 200; i++) { r = (r * 9301 + 49297) % 233280 / 233280; const f = M.nextFile(files, hist, r); ok(!hist.slice(-2).includes(f), "repeat within two at " + i); hist.push(f); if (hist.length > 4) hist.shift(); }
  const two = [], h2 = []; for (let i = 0; i < 20; i++) { const f = M.nextFile(["x", "y"], h2, (i * 0.37) % 1); two.push(f); h2.push(f); }
  ok(two.every((f, i) => i === 0 || f !== two[i - 1]), "two pieces alternate");
  eq(M.nextFile(["solo"], ["solo"], 0.5), "solo", "one piece loops");
  eq(M.nextFile([], [], 0.5), null, "none");
}

// 6) the hold / zone names map to regions; settings rows
eq(M.holdSlot("Whiterun"), "tundra", "hold → region"); eq(M.holdSlot("Far-North"), "farnorth", "zone → region"); eq(M.holdSlot("x"), null, "unknown hold");
const seg = (k, opts, cur) => `[${k}:${cur}]`;
const html = M.settingsHTML(seg);
for (const k of ["musOffFight", "musOffTown", "musOffRoad", "musOffDungeon", "musGaps", "barks"]) ok(html.includes(`[${k}:`), "settings row " + k);
ok(!M.pref("volume", "true"), "pref ignores other keys");

// 7) MUSIC_LIST.md describes every slot and sting, with a Suno prompt and loop info, and names no other game
const doc = fs.readFileSync(path.join(W, "../MUSIC_LIST.md"), "utf8");
for (const k of Object.keys(M.SLOTS)) ok(doc.includes("`mus-" + k + "`") || doc.includes("`mus-" + k + "-1.mp3`"), "MUSIC_LIST.md has slot " + k);
for (const k of M.STINGS) ok(doc.includes("mus-sting-" + k), "MUSIC_LIST.md has sting " + k);
ok((doc.match(/Suno prompt/gi) || []).length >= Object.keys(M.SLOTS).length - M.REGIONS.length * 2 + 2, "Suno prompts written");
ok(!/skyrim|elder scrolls|bethesda|jeremy soule|dragonborn/i.test(doc), "MUSIC_LIST.md names no other game or composer");

console.log(`musicdir: ${fails ? fails + " FAILED of " : ""}${n} checks${fails ? "" : " ok"}`);
process.exit(fails ? 1 : 0);
