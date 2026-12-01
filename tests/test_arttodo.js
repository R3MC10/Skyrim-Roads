// Prints every placeholder picture tagged "to replace" (ARTTODO.add in game files).
// node test_arttodo.js        → list + checks that each entry says what/where/size
const fs = require("fs"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
global.window = global;
require(W + "arttodo.js");
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? "ok   " : "FAIL ") + m); };
// Load only the files that register placeholders (they must be safe to load alone or be skipped).
for (const f of fs.readdirSync(W).filter((f) => f.endsWith(".js") && f !== "arttodo.js")) {
  const src = fs.readFileSync(W + f, "utf8");
  if (!/ARTTODO\.add\(/.test(src)) continue;
  // Pull out each ARTTODO.add({...}) call text and evaluate just that call.
  const re = /ARTTODO\.add\(\s*("[^"]+"|'[^']+')\s*,\s*(\{[\s\S]*?\})\s*\)/g;
  let m, n = 0;
  while ((m = re.exec(src))) { n++;
    try { (0, eval)("ARTTODO.add(" + m[1] + "," + m[2] + ")"); }
    catch (e) { ok(false, f + ": can't read ARTTODO.add(" + m[1] + "): " + e.message); }
  }
  if (!n && /module\.exports/.test(src)) { try { require(W + f); } catch (e) { /* needs a page: skipped */ } }   // entries added in a loop (introart.js)
}
const list = ARTTODO.list();
console.log(`\nArt to replace: ${list.length}`);
for (const a of list) {
  console.log(` - ${a.key}  ${a.size || "?"}  ${a.file || ""}\n     ${a.what || ""}\n     at: ${a.where || ""}`);
  ok(a.what && a.where && a.size, a.key + " has what/where/size");
}
ok(ARTTODO.add("x", { what: "a", where: "b", size: "1" }).tag === "to replace", "entries are tagged 'to replace'");
console.log(fails ? `${fails} FAILED` : "all ok");
process.exit(fails ? 1 : 0);
