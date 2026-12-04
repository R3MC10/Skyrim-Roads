/* test_sfx.js: our own sound pack (tools/sfxgen.py) — files exist, the game refers only to sounds it has,
   loops join without a click, loudness stays in range, and the pack fits its size budget.
   Loop/loudness checks decode with ffmpeg when it's installed (skipped otherwise). */
const fs = require("fs"), path = require("path"), cp = require("child_process");
const W = process.env.W || path.join(__dirname, "../game/");
const ROOT = path.join(W, "..");
let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; console.log("FAIL", m); } };

const list = JSON.parse(fs.readFileSync(path.join(W, "audio.json"), "utf8"));
const pack = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/sfxpack.json"), "utf8"));
const RX = /^(sfx|amb|mus)-([a-z0-9-]+?)(?:-(\d+))?\.(mp3|ogg|m4a)$/;   // the same rule as sound.js loadFiles

// 1) every listed file exists and matches the loader's naming rule; every pack file is listed
for (const f of list) { ok(fs.existsSync(path.join(W, f)), "listed but missing: " + f); ok(RX.test(f), "name the loader can't read: " + f); }
for (const f of pack) ok(list.includes(f), "pack file not in audio.json: " + f);
// the real recordings we had before stay
for (const f of ["sfx-hit.mp3", "sfx-clang.mp3", "sfx-swing.mp3", "sfx-heal.mp3", "sfx-ui-tap.mp3", "mus-title-1.mp3"]) ok(list.includes(f), "kept recording missing: " + f);

// 2) the names the code asks for have something to play
const src = fs.readFileSync(path.join(W, "sound.js"), "utf8");
const names = new Set(list.map((f) => { const m = f.match(RX); return m && m[1] !== "mus" ? (m[1] === "amb" ? "amb-" : "") + m[2] : null; }).filter(Boolean));
const bedVol = src.match(/const FILE_BED_VOL = \{([\s\S]*?)\};/)[1];
const beds = [...bedVol.matchAll(/"?([a-z-]+)"?:\s*[\d.]+/g)].map((m) => m[1]);
ok(beds.length >= 20, "ambience loops listed: " + beds.length);
for (const b of beds) ok(names.has("amb-bed-" + b), "loop the mixer wants has no file: amb-bed-" + b);
const wants = src.match(/function fileWants[\s\S]*?\n  \}/)[0];
for (const m of wants.matchAll(/add\("([a-z-]+)"/g)) ok(beds.includes(m[1]), "fileWants names an unknown loop: " + m[1]);
global.window = undefined;
const HOOKS = require(path.join(W, "sfxhooks.js"));
for (const n of Object.values(HOOKS.ACT)) ok(names.has(n), "button sound has no file: " + n);
for (const n of ["equip", "camp", "eat", "drink", "gate-open", "gate-close", "knockdown", "ember", "quest-add", "lockpick", "lockpick-break", "lock-open", "arrow",
  "spell-fire", "spell-frost", "spell-shock", "hit-crit", "death-shatter", "block", "miss", "trap", "coin", "page", "map", "levelup", "quest"]) ok(names.has(n), "effect has no file: " + n);
for (const g of ["snow", "grass", "stone", "marsh", "hoof"]) ok(names.has("amb-step-" + g), "footsteps missing: " + g);
// [feelfx] menu sounds, stings and voices: every one has a file, quiet ones stay short, barks come in both voices
for (const n of ["menu-open", "menu-close", "journal", "list", "unequip", "perk", "quest-start", "quest-done", "levelup-swell"]) ok(names.has(n), "feel-pass sound has no file: " + n);
for (const k of ["greet", "hm", "grumble", "laugh", "effort", "hurt", "knock"]) for (const sx of ["m", "f"]) ok(names.has(`bark-${k}-${sx}`), `bark missing: ${k}-${sx}`);
for (const f of pack.filter((x) => /^sfx-(list|menu-close|bark-effort|bark-hurt)/.test(x))) ok(fs.statSync(path.join(W, f)).size < 12 * 1024, "short sound too long: " + f);
// every alias (a name some screen uses) ends at a file or a procedural sound
const alias = Object.fromEntries([...src.match(/const ALIAS = \{([\s\S]*?)\};/)[1].matchAll(/"?([a-z-]+)"?:\s*"([a-z-]+)"/g)].map((m) => [m[1], m[2]]));
const fxNames = new Set([...src.match(/const FX = \{([\s\S]*?)\n  \};/)[1].matchAll(/^\s{4}"?([a-z-]+)"?\(t/gm)].map((m) => m[1]));
for (const [a, b] of Object.entries(alias)) ok(fxNames.has(b) || names.has(b) || alias[b], `alias ${a} → ${b} plays nothing`);

// 3) size budget: the whole pack under 6 MB, loops small, effects tiny
let total = 0;
for (const f of pack) {
  const s = fs.statSync(path.join(W, f)).size; total += s;
  if (f.startsWith("amb-bed-")) ok(s < 160 * 1024, `loop too big: ${f} ${(s / 1024).toFixed(0)} KB`);
  else if (f.startsWith("sfx-")) ok(s < 60 * 1024, `effect too big: ${f} ${(s / 1024).toFixed(0)} KB`);
}
ok(total < 6 * 1024 * 1024, `pack ${(total / 1048576).toFixed(2)} MB over 6 MB`);

// 4) decoded checks (ffmpeg): seamless loops, even loudness, no clipping
let ff = true; try { cp.execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); } catch (e) { ff = false; }
const pcm = (f) => { const b = cp.execFileSync("ffmpeg", ["-v", "error", "-i", path.join(W, f), "-f", "f32le", "-ac", "1", "-"], { maxBuffer: 64 << 20 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
const db = (x) => 20 * Math.log10(x + 1e-12);
if (ff) {
  for (const f of pack) {
    const d = pcm(f); let pk = 0, ss = 0; for (const v of d) { pk = Math.max(pk, Math.abs(v)); ss += v * v; }
    const rms = db(Math.sqrt(ss / d.length));
    ok(pk <= 1.0, `${f} clips (peak ${pk.toFixed(3)})`);
    if (!f.startsWith("amb-bed-")) { ok(db(pk) > -6, `${f} too quiet (peak ${db(pk).toFixed(1)} dB)`); continue; }
    ok(rms > -24 && rms < -18, `${f} loudness ${rms.toFixed(1)} dB (want about -21)`);
    // the game skips the encoder's silent lead-in/tail and loops the rest: that join must be no bigger than ordinary steps
    const lim = 1e-3, max = Math.min(d.length >> 2, 8192); let a = 0, e = d.length - 1;
    while (a < max && Math.abs(d[a]) < lim) a++; while (e > d.length - max && Math.abs(d[e]) < lim) e--;
    const steps = []; for (let i = a + 1; i <= e; i++) steps.push(Math.abs(d[i] - d[i - 1])); steps.sort((x, y) => x - y);
    const p999 = steps[Math.floor(steps.length * 0.999)], jump = Math.abs(d[a] - d[e]);
    ok(jump <= p999 * 1.5 + 1e-4, `${f} loop seam jumps ${jump.toFixed(4)} (normal steps up to ${p999.toFixed(4)})`);
    ok((e - a) / 32000 > 14, `${f} loop too short`);
  }
} else console.log("(ffmpeg not found: seam and loudness checks skipped)");

console.log(`sfx: ${fails ? fails + " FAILED of " : ""}${checks} checks, pack ${pack.length} files ${(total / 1048576).toFixed(2)} MB${fails ? "" : " ok"}`);
process.exit(fails ? 1 : 0);
