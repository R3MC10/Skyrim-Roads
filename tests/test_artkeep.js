// Keep the real art: placeholders only where a picture is really missing (Remigiusz, 2 Dec 2026).
// - every ARTTODO entry whose own file is already in game/ fails (the code should use the file, and the entry goes)
// - every fallback in ARTFALL points at a painting that exists
// - the screens that used to show real art still ask ARTFALL / the painted sets before drawing a stand-in
// node test_artkeep.js
const fs = require("fs"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
global.window = global;
require(W + "arttodo.js");
const ARTFALL = require(W + "artfall.js");
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL " + m); } };
const has = (key) => ["webp", "png", "jpg"].some((e) => fs.existsSync(W + key + "." + e));

// 1) ARTTODO entries (read statically, the same way test_arttodo.js does) whose file is already painted
const re = /ARTTODO\.add\(\s*("[^"]+"|'[^']+'|`[^`]+`)\s*,\s*(\{[\s\S]*?\})\s*\)/g;
for (const f of fs.readdirSync(W).filter((f) => f.endsWith(".js"))) {
  const src = fs.readFileSync(W + f, "utf8"); let m;
  while ((m = re.exec(src))) {
    const key = m[1].slice(1, -1); if (/\$\{/.test(key)) continue;
    const fm = /file:\s*["'`]([^"'`]+)["'`]/.exec(m[2]); const file = fm ? fm[1] : null;
    if (file && !/[<${]/.test(file)) ok(!fs.existsSync(W + file), `${f}: ${key} is still a placeholder but ${file} is in game/ (use it and drop the ARTTODO entry)`);
    ok(!has(key), `${f}: ${key}.webp exists but ${key} is still listed as missing`);
  }
}

// 1b) [p1-paint] every key ARTTODO lists as painted has its file, and add() really ignores it
for (const k of global.ARTTODO.PAINTED || []) {
  ok(has(k), `ARTTODO.PAINTED ${k}: no ${k}.webp in game/`);
  ok(global.ARTTODO.add(k, { file: k + ".webp" }) === null && !global.ARTTODO.has(k), `ARTTODO.add(${k}) should be ignored once painted`);
}

// 2) every fallback target exists
for (const [k, list] of Object.entries(ARTFALL.MAP)) {
  ok(list.length > 0, `ARTFALL.MAP ${k} has no fallback`);
  for (const x of list) ok(has(x), `ARTFALL.MAP ${k} → ${x}: no such painting in game/`);
  ok(list.some(has), `${k}: none of its fallbacks exist`);
}
for (const [reG, list] of ARTFALL.PATTERNS) for (const x of list) ok(has(x), `ARTFALL pattern ${reG} → ${x}: no such painting`);
for (const [nm, slug] of Object.entries(ARTFALL.FOES)) ok(has("foe-" + slug), `ARTFALL.FOES ${nm} → foe-${slug}: no such painting`);

// 3) known real-art keys must never route to a placeholder: the first fallback is a real painting
const MUST = {
  "intro-dragon": "raid-dragon", "intro-puzzle": "room-puzzle-barrow", "intro-chest": "room-treasure-cave", "intro-hall": "room-fight-barrow",
  "cg-scene-fort": "bs-fort", "cg-scene-college": "place-winterhold", "origin-cutpurse": "place-riften", "tx-chest-dug": "mg-lockpick-chest-bg",
  "gnode-vein": "ore-iron", "icon-trinket-artifact": "icon-hs-torc", "place-ashfold": "biome-ashlands", "place-deepvault": "biome-falmercave",
};
for (const [k, want] of Object.entries(MUST)) ok(ARTFALL.keys(k).includes(want), `${k} should fall back to the real ${want}`);

// 4) the screens ask for real art before drawing a stand-in
const src = (f) => fs.readFileSync(W + f, "utf8");
const USES = {
  "introart.js": /ARTFALL\.(img|url)/, "intro.js": /NPCART\.portrait/, "chargen_scene.js": /ARTFALL\.img/, "chargen_origins.js": /ARTFALL\.url/,
  "chargen.js": /BUSTART\.pick/, "treasurex.js": /ARTFALL\.url/, "trinkets.js": /ARTFALL\.img/, "scenes.js": /ARTFALL\.(img|url)/,
  "nc_regionlife.js": /ARTFALL\.(img|keys)/, "nc_gates.js": /ARTFALL\.img/, "map.js": /ASSETS\.img\("ore-"/, "companions.js": /NPCART\.portrait/,
  "dialogue2.js": /NPCART\.portrait/,
};
for (const [f, rx] of Object.entries(USES)) ok(rx.test(src(f)), `${f} no longer asks for the real art (${rx})`);
ok(!/dlg2-ph">\$\{esc\(n\.charAt/.test(src("dialogue2.js")), "dialogue2.js: talk portraits must not fall back to a letter");
ok(/artfall\.js/.test(src("index.html")), "index.html loads artfall.js");
// the race busts, NPC faces and painted foes the game already had are still wired
ok(/BUSTART/.test(src("avatar.js")) || /bust-/.test(src("avatar.js")), "avatar.js still uses the painted busts");
ok(/FOE_ALIAS/.test(src("nc_hollow.js")), "nc_hollow.js still borrows painted foe pictures");

console.log(fails ? `${fails} FAILED of ${n}` : `artkeep ok (${n} checks)`);
process.exit(fails ? 1 : 0);
