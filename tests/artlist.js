// Builds ART_NEEDS.md: every placeholder picture still waiting for real art (ARTTODO), sorted by priority.
//   node tests/artlist.js            -> rewrites ../ART_NEEDS.md
//   node tests/artlist.js --print    -> prints the table only
// Loads the whole game (new campaign switched on) in a sandbox, so entries made in loops (companions, gates, scenes…) are
// all collected, then adds the ones the static reader finds (same rule as test_arttodo.js) and notes which real painting
// each one borrows today (game/artfall.js).
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const OUT = path.join(__dirname, "../ART_NEEDS.md");
const c = { console: { log() {}, warn() {}, error() {}, info() {} }, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array,
  Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, RegExp, Error, process, setTimeout() {}, clearTimeout() {} };
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
c.NC2_FORCE = true; c.window = c;
vm.createContext(c);
const srcOf = {};   // key -> file that registered it
const files = fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1));
for (const f of files) {
  if (!fs.existsSync(W + f) || /^(store|ui)\.js$/.test(f)) continue;
  c.__file = f;
  try {
    vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/gm, "var $1 ="), c, { filename: f });
  } catch (e) { /* needs a page: skipped, the static pass below still reads its literal entries */ }
  if (f === "arttodo.js" && c.ARTTODO && !c.ARTTODO.__wrapped) {
    const add = c.ARTTODO.add; c.ARTTODO.add = function (k, info) { if (!srcOf[k]) srcOf[k] = c.__file; return add.call(this, k, info); };
    c.ARTTODO.__wrapped = true;
  }
}
// static pass for literal entries inside functions that never ran here
const re = /ARTTODO\.add\(\s*("[^"]+"|'[^']+')\s*,\s*(\{[\s\S]*?\})\s*\)/g;
for (const f of fs.readdirSync(W).filter((x) => x.endsWith(".js") && x !== "arttodo.js")) {
  const src = fs.readFileSync(W + f, "utf8"); let m;
  while ((m = re.exec(src))) {
    const key = m[1].slice(1, -1);
    if (!c.ARTTODO.has(key)) { try { vm.runInContext("ARTTODO.add(" + m[1] + "," + m[2] + ")", c); } catch (e) { continue; } }
    if (!srcOf[key]) srcOf[key] = f;
  }
}
const list = c.ARTTODO.list().filter((a) => a.key !== "x");
const FALL = c.ARTFALL ? (k) => c.ARTFALL.keys(k).filter((x) => x !== k) : () => [];

/* priority: P1 = what every player sees in the first hour of the new campaign + Remigiusz's top asks
   (realm + gate art, new region map paintings); P2 = Acts II–III; P3 = the rest */
const ACT1_COMPS = /^(comp|portrait|npc)-(brenna|odalys|saska|torbjorn|torvar)/;
function tier(a) {
  const k = a.key, w = (a.where || "") + " " + (srcOf[k] || "");
  if (/^(intro-|intro_|prisoner|rig-rags|cg-|origin-|sc-nc1|nc1-|letter|nc-letter|map-|place-(ashfold|deepvault|farnorth|vaalheim)|realm-|gate-|room-x-gate|icon-trinket|ui-)/.test(k)) return 1;
  if (ACT1_COMPS.test(k) || /nc_act1|nc_comps_act1|intro|chargen|nc_gates|nc_endgame.*realm|nc_regionart/.test(w)) return 1;
  if (/nc_act2|nc_act3|nc_comps_act2|nc_comps_act3|nc_side_act2|nc_side_act3|^(nc2|nc3)-/.test(w + " " + k)) return 2;
  return 3;
}
const fileName = (a) => a.file || `${a.key}.webp`;
const esc = (s) => String(s == null ? "" : s).replace(/\|/g, "/").replace(/\s+/g, " ").trim();
const rows = list.map((a) => ({ a, t: tier(a), src: srcOf[a.key] || "?", fb: FALL(a.key) }))
  .sort((x, y) => x.t - y.t || (x.fb.length ? 1 : 0) - (y.fb.length ? 1 : 0) || x.a.key.localeCompare(y.a.key));   // code-drawn ones first in each tier
const by = [1, 2, 3].map((t) => rows.filter((r) => r.t === t));
const table = (rs) => ["| Key | Deliver as | Size | What to paint | Where it shows | Today it borrows |", "|---|---|---|---|---|---|",
  ...rs.map(({ a, src, fb }) => `| \`${esc(a.key)}\` | \`${esc(fileName(a))}\` | ${esc(a.size || "?")} | ${esc(a.what)} | ${esc(a.where || src)} | ${fb.length ? fb.map((x) => "`" + x + "`").join(", ") : "code-drawn placeholder"} |`)].join("\n");
const md = `# Art needs (generated)

Everything the game still shows as a placeholder tagged "to replace" (\`ARTTODO\`), sorted by priority.
**Regenerate:** \`node tests/artlist.js\` (reads every \`ARTTODO.add\` with the new campaign switched on).

- **Style:** hand-drawn, painterly, Skyrim-like, same as the existing paintings in \`game/\` (no pixel art).
- **Deliver:** WebP, dropped flat into \`game/\` under the exact file name below (see \`game/assets.js\`). When the file lands, the
  game uses it automatically and the entry should be removed from the code (\`tests/test_artkeep.js\` flags leftovers).
- **"Today it borrows":** an existing painting shown meanwhile (\`game/artfall.js\`); otherwise a code-drawn stand-in.
- **Names:** a rename of Skyrim names is in progress (branch \`claude/rename\`): names change on screen only — art keys and
  file names stay the same.
- **Priority:** P1 = seen by every player in the first hour of the new campaign, plus Remigiusz's top asks (realm + gate art,
  new region map paintings); P2 = Acts II–III; P3 = everything else.

Totals: **${rows.length}** pictures — P1 **${by[0].length}**, P2 **${by[1].length}**, P3 **${by[2].length}**
(${rows.filter((r) => !r.fb.length).length} of them show only a code-drawn stand-in today; within each tier those come first).

## P1 — first hour, realms, gates, new regions (${by[0].length})

${table(by[0])}

## P2 — Acts II–III (${by[1].length})

${table(by[1])}

## P3 — the rest (${by[2].length})

${table(by[2])}
`;
if (process.argv.includes("--print")) console.log(md);
else { fs.writeFileSync(OUT, md); process.stdout.write(`ART_NEEDS.md: ${rows.length} (P1 ${by[0].length}, P2 ${by[1].length}, P3 ${by[2].length})\n`); }
