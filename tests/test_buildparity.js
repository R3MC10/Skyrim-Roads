// Build parity: the phone app and the PC app get the same game. [parity]
// Builds www like CI (scripts/build.mjs into a temp folder), then checks:
//  - every script in game/index.html (and p2pnet.js, which the app adds) is in a bundle, in index.html's order, and in
//    the ?nobundle fallback list, and the file itself is there for that fallback; test-only files stay out
//  - every file in game/ is in www byte for byte (index.html is rewritten), so pictures, sounds, music, fonts, json and
//    videos referenced by the game are in both apps; every asset name the game's code mentions that exists in game/ is in www
//  - the bundles parse; the fonts the app's fonts.css points at are there
//  - phoneimg.mjs (phone only, after CI keeps the PC copy) only shrinks pictures in place: same file names, the map and
//    other pictures untouched (run on a small sample, not the whole game, so the test stays quick)
//  - CI order: the PC copy (artifact www) and game-pc.zip are taken before phoneimg.mjs; the desktop app uses that copy
// Needs node_modules (npm ci) for esbuild/acorn/sharp; skips with a message without them.
//   node test_buildparity.js            (KEEP=1 keeps the temp build and prints its path)
const fs = require("fs"), path = require("path"), os = require("os"), { execFileSync } = require("child_process");
const ROOT = path.resolve(__dirname, ".."), GAME = path.join(ROOT, "game");
let n = 0, fails = 0;
const ok = (c, what) => { n++; if (!c) { fails++; console.log("FAIL " + what); } };

// ---- CI: the PC gets the full-size copy (no build needed, so it runs everywhere)
const yml = fs.readFileSync(path.join(ROOT, ".github/workflows/android.yml"), "utf8");
const at = (s) => yml.indexOf(s), shrink = at("node scripts/phoneimg.mjs www");
ok(at("npm run build") > 0 && at("npm run build") < shrink, "CI builds www before the phone shrink");
ok(at("name: www") > 0 && at("name: www") < shrink, "CI keeps the full-size www for the PC app before the phone shrink");
ok(at("game-pc.zip") > 0 && at("game-pc.zip") < shrink, "the PC's update zip is packed before the phone shrink");
ok(/download-artifact[\s\S]*name: www[\s\S]*path: desktop\/www/.test(yml), "the PC app is built from that full-size copy");
ok(fs.readFileSync(path.join(ROOT, "package.json"), "utf8").includes("build.mjs"), "npm run build is scripts/build.mjs");

// build.mjs copies every game file but the test-only one
ok(/f !== "testsamples\.js"/.test(fs.readFileSync(path.join(ROOT, "scripts/build.mjs"), "utf8")), "build.mjs copies all of game/ except testsamples.js");

if (!fs.existsSync(path.join(ROOT, "node_modules/esbuild")) || !fs.existsSync(path.join(ROOT, "node_modules/acorn"))) {
  console.log(fails ? `buildparity: ${fails} failed of ${n}` : `buildparity: CI checks ok · ${n}; build part skipped (run npm ci first)`); process.exit(fails ? 1 : 0);
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rotn-parity-")), www = path.join(tmp, "www");
try {
  execFileSync(process.execPath, [path.join(ROOT, "scripts/build.mjs")], { env: { ...process.env, WWW: www, NOBUNDLE: "" }, stdio: "pipe" });
} catch (e) { console.log("FAIL build.mjs: " + String(e.stderr || e.message).slice(0, 400)); process.exit(1); }

// ---------------------------------------------------------------- scripts and bundles
const srcHtml = fs.readFileSync(path.join(GAME, "index.html"), "utf8"), outHtml = fs.readFileSync(path.join(www, "index.html"), "utf8");
const want = [...srcHtml.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
want.splice(want.indexOf("store.js"), 0, "p2pnet.js");   // build.mjs adds the phone-to-phone networking before store.js
const bundles = fs.readdirSync(www).filter((f) => /^game\.bundle\d*\.js$/.test(f)).sort((a, b) => (a.length - b.length) || a.localeCompare(b));
ok(bundles.length >= 1, "the app has its bundles");
const inBundles = bundles.flatMap((b) => [...fs.readFileSync(path.join(www, b), "utf8").matchAll(/^;?\/\*([\w.-]+\.js)\*\/$/gm)].map((m) => m[1]));
const missingB = want.filter((f) => !inBundles.includes(f));
ok(!missingB.length, "every script of index.html is in a bundle: missing " + missingB.join(", "));
ok(JSON.stringify(inBundles) === JSON.stringify(want.filter((f) => inBundles.includes(f))), "bundles keep index.html's order");
const fallback = [...outHtml.matchAll(/var L=(\[[^\]]*\])/g)].flatMap((m) => JSON.parse(m[1]));
ok(JSON.stringify(fallback) === JSON.stringify(inBundles), "the ?nobundle fallback loads the same scripts in the same order");
const noFile = fallback.filter((f) => !fs.existsSync(path.join(www, f)));
ok(!noFile.length, "the fallback's files are all in www: missing " + noFile.join(", "));
ok(/<script src="app\.js"><\/script>/.test(outHtml) && fs.existsSync(path.join(www, "app.js")) && !inBundles.includes("app.js"), "app.js (Android glue) stays its own script");
ok(!fs.existsSync(path.join(www, "testsamples.js")) && !/testsamples/.test(outHtml) && !inBundles.includes("testsamples.js"), "test-only testsamples.js stays out of the apps");
ok(/__bundle/.test(outHtml) && /nobundle=1/.test(outHtml), "a bundle that throws falls back to the separate files");
const acorn = require(path.join(ROOT, "node_modules/acorn"));
for (const b of bundles) {
  let err = ""; try { acorn.parse(fs.readFileSync(path.join(www, b), "utf8"), { ecmaVersion: "latest", sourceType: "script" }); } catch (e) { err = e.message; }
  ok(!err, `${b} parses ${err}`);
}
// scripts loaded later by the game itself (not in index.html) must still ship
for (const f of ["three.min.js"]) ok(fs.existsSync(path.join(www, f)), `${f} (loaded on demand) is in the app`);

// ---------------------------------------------------------------- every game file, byte for byte
const gameFiles = fs.readdirSync(GAME).filter((f) => fs.statSync(path.join(GAME, f)).isFile());
const lost = [], changed = [];
for (const f of gameFiles) {
  if (f === "testsamples.js") continue;
  const o = path.join(www, f);
  if (!fs.existsSync(o)) { lost.push(f); continue; }
  if (f !== "index.html" && !fs.readFileSync(o).equals(fs.readFileSync(path.join(GAME, f)))) changed.push(f);
}
ok(!lost.length, "every game file is in the app: missing " + lost.slice(0, 20).join(", "));
ok(!changed.length, "game files are copied unchanged: " + changed.slice(0, 20).join(", "));
const kinds = {}; for (const f of gameFiles) { const x = path.extname(f).slice(1).toLowerCase(); kinds[x] = (kinds[x] || 0) + 1; }
ok(kinds.webp > 100 && kinds.mp3 > 20 && kinds.woff2 > 3 && kinds.mp4 >= 1 && kinds.json >= 1, "pictures, sounds, music, fonts, videos and json all ship: " + JSON.stringify(kinds));

// asset names the code mentions: the ones that exist in game/ must be in the app (the rest are art still to come,
// ARTTODO / ARTFALL fall back on both alike)
const refRe = /["'`(/]([A-Za-z0-9_.-]+\.(?:webp|png|jpg|jpeg|mp3|ogg|wav|json|woff2|mp4|webm|svg|ico))[`"')?#]/g;
const refs = new Set();
for (const f of gameFiles.filter((f) => /\.(js|html|webmanifest)$/.test(f))) for (const m of fs.readFileSync(path.join(GAME, f), "utf8").matchAll(refRe)) refs.add(m[1]);
const sfx = path.join(ROOT, "tools/sfxpack.json");
if (fs.existsSync(sfx)) for (const m of fs.readFileSync(sfx, "utf8").matchAll(/"([\w.-]+\.(?:mp3|ogg|wav))"/g)) refs.add(m[1]);
const refLost = [...refs].filter((r) => fs.existsSync(path.join(GAME, r)) && !fs.existsSync(path.join(www, r)));
ok(refs.size > 100 && !refLost.length, `referenced assets (${refs.size}) in the app: missing ` + refLost.join(", "));
const fontsCss = fs.readFileSync(path.join(www, "fonts/fonts.css"), "utf8");
const fontLost = [...fontsCss.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]).filter((f) => !fs.existsSync(path.join(www, "fonts", f)));
ok(!fontLost.length, "fonts.css points only at fonts in the app: " + fontLost.join(", "));
const atFace = [...srcHtml.matchAll(/url\(([\w.-]+\.woff2)\)/g)].map((m) => m[1]).filter((f) => !fs.existsSync(path.join(www, f)));
ok(!atFace.length, "index.html's own @font-face files are in the app: " + atFace.join(", "));

// ---------------------------------------------------------------- the phone's smaller pictures: in place, nothing dropped
(async () => {
  let sharp = null; try { sharp = require(path.join(ROOT, "node_modules/sharp")); } catch (e) { /* optional */ }
  if (sharp) {
    const ph = path.join(tmp, "phone"); fs.mkdirSync(ph);
    const pic = (w, h) => sharp({ create: { width: w, height: h, channels: 3, background: { r: 90, g: 80, b: 70 } } }).webp({ quality: 90 }).toBuffer();
    const sample = { "bs-test.webp": await pic(2400, 1200), "map-test.webp": await pic(2400, 1600), "ui-test.webp": await pic(2000, 400), "foe-test.webp": await pic(600, 800) };
    for (const [f, b] of Object.entries(sample)) fs.writeFileSync(path.join(ph, f), b);
    fs.writeFileSync(path.join(ph, "mus-test.mp3"), "not really music");   // < 1.5 MB: left as it is
    execFileSync(process.execPath, [path.join(ROOT, "scripts/phoneimg.mjs"), ph], { stdio: "pipe" });
    ok(JSON.stringify(fs.readdirSync(ph).sort()) === JSON.stringify([...Object.keys(sample), "mus-test.mp3"].sort()), "phoneimg keeps every file name (nothing dropped, nothing added)");
    const meta = async (f) => sharp(path.join(ph, f)).metadata();
    ok((await meta("bs-test.webp")).width === 1800, "a fight backdrop is shrunk for phones");
    ok((await meta("map-test.webp")).width === 2400 && fs.readFileSync(path.join(ph, "map-test.webp")).equals(sample["map-test.webp"]), "the map keeps every pixel");
    ok(fs.readFileSync(path.join(ph, "ui-test.webp")).equals(sample["ui-test.webp"]) && fs.readFileSync(path.join(ph, "foe-test.webp")).equals(sample["foe-test.webp"]), "other pictures and small ones are untouched");
  } else console.log("buildparity: sharp missing, phoneimg sample skipped");

  if (process.env.KEEP) console.log("kept: " + www); else fs.rmSync(tmp, { recursive: true, force: true });
  console.log(fails ? `buildparity: ${fails} failed of ${n}` : `buildparity: all ok · ${n} checks`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
