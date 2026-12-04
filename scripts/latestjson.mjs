// latest.json for phones: a small release file the app reads (no GitHub API rate limit) to see the newest build,
// which files it has, their sizes and SHA-256 checksums (the app checks the game zip before unpacking it).
// The Windows app reads it too (desktop/gameupdate.js): pcshell is the PC app's "rotnShell" these game files need.
//   node scripts/latestjson.mjs BUILD SHELL [DIR] > latest.json      (release notes come from $CHANGES, PC shell from desktop/package.json)
// {build, shell, pcshell, date, notes, game:{name,size,sha256}, deltas:{from:{name,size,sha256}}, apk:{name,size},
//  pcgame:{...}, pcdeltas:{from:{...}}}   (pcgame: the PC's full-size game files, game-pc.zip)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const fileInfo = (dir, name, hash = true) => {
  const p = path.join(dir, name), out = { name, size: fs.statSync(p).size };
  if (hash) out.sha256 = crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
  return out;
};

export function makeManifest(dir, build, shell, notes = "", date = new Date().toISOString(), pcshell = 1) {
  const files = fs.readdirSync(dir);
  const full = `game-shell${shell}.zip`;
  if (!files.includes(full)) throw new Error(`${full} is missing`);
  const apk = files.find((f) => /\.apk$/i.test(f));
  if (!apk) throw new Error("no .apk");
  const deltas = {};
  for (const f of files.sort()) {
    const m = new RegExp(`^game-shell${shell}-from(\\d+)\\.zip$`).exec(f);
    if (m) deltas[m[1]] = fileInfo(dir, f);
  }
  const out = { build: +build, shell: +shell, pcshell: +pcshell || 1, date, notes: String(notes || "").trim(), game: fileInfo(dir, full), deltas, apk: fileInfo(dir, apk, false) };
  // [parity] the PC app's own game files, full-size pictures and music (game: the phone's, shrunk by phoneimg.mjs)
  if (files.includes("game-pc.zip")) {
    out.pcgame = fileInfo(dir, "game-pc.zip"); out.pcdeltas = {};
    for (const f of files) { const m = /^game-pc-from(\d+)\.zip$/.exec(f); if (m) out.pcdeltas[m[1]] = fileInfo(dir, f); }
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [build, shell, dir = "."] = process.argv.slice(2);
  if (!(+build > 0) || !(+shell > 0)) { console.error("usage: node scripts/latestjson.mjs BUILD SHELL [DIR]"); process.exit(2); }
  let pcshell = 1;
  try { pcshell = +JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../desktop/package.json"), "utf8")).rotnShell || 1; } catch (e) { /* no desktop app here */ }
  process.stdout.write(JSON.stringify(makeManifest(dir, build, shell, process.env.CHANGES || "", undefined, pcshell), null, 1) + "\n");
}
