/* Polish letters in every bundled font: for each font family / style / weight declared in the first <style> block of
   game/index.html, the faces together (the main file plus its Latin Extended-A part) must have a glyph for
   ą ć ę ł ń ó ś ź ż and the capitals, so Polish text never falls back to another font.
   No npm packages: WOFF2 is read with node's own brotli, then the cmap table. */
const fs = require("fs"), path = require("path"), zlib = require("zlib");
const W = process.env.W || path.join(__dirname, "../game/");
const PL = "ąćęłńóśźżĄĆĘŁŃÓŚŹŻ";
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log("FAIL", m); } };

/* WOFF2 → the set of code points in its cmap */
function base128(b, o) { let v = 0; for (let i = 0; i < 5; i++) { const x = b[o.i++]; v = (v << 7) | (x & 0x7f); if (!(x & 0x80)) return v; } throw new Error("bad uintbase128"); }
const TAGS = ["cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm", "glyf", "loca", "prep", "CFF ", "VORG", "EBDT", "EBLC", "gasp", "hdmx", "kern", "LTSH", "PCLT", "VDMX", "vhea", "vmtx", "BASE", "GDEF", "GPOS", "GSUB", "EBSC", "JSTF", "MATH", "CBDT", "CBLC", "COLR", "CPAL", "SVG ", "sbix", "acnt", "avar", "bdat", "bloc", "bsln", "cvar", "fdsc", "feat", "fmtx", "fvar", "gvar", "hsty", "just", "lcar", "mort", "morx", "opbd", "prop", "trak", "Zapf", "Silf", "Glat", "Gloc", "Feat", "Sill"];
function cmapOf(file) {
  const b = fs.readFileSync(file);
  if (b.toString("latin1", 0, 4) !== "wOF2") throw new Error(file + ": not woff2");
  const numTables = b.readUInt16BE(12), compLen = b.readUInt32BE(20);
  const o = { i: 48 }, dir = [];
  for (let t = 0; t < numTables; t++) {
    const flags = b[o.i++], ti = flags & 0x3f;
    let tag; if (ti === 63) { tag = b.toString("latin1", o.i, o.i + 4); o.i += 4; } else tag = TAGS[ti];
    const len = base128(b, o), xf = (flags >> 6) & 3;
    const transformed = (tag === "glyf" || tag === "loca") ? xf !== 3 : xf !== 0;
    const tlen = transformed ? base128(b, o) : len;
    dir.push({ tag, len: tlen });
  }
  const data = zlib.brotliDecompressSync(b.subarray(o.i, o.i + compLen));
  let off = 0, cmap = null;
  for (const d of dir) { if (d.tag === "cmap") cmap = data.subarray(off, off + d.len); off += d.len; }
  if (!cmap) throw new Error(file + ": no cmap");
  const cps = new Set(), n = cmap.readUInt16BE(2);
  for (let k = 0; k < n; k++) {
    const so = cmap.readUInt32BE(4 + k * 8 + 4), fmt = cmap.readUInt16BE(so);
    if (fmt === 4) {
      const segX2 = cmap.readUInt16BE(so + 6), ends = so + 14, starts = ends + segX2 + 2, deltas = starts + segX2, ros = deltas + segX2;
      for (let s = 0; s < segX2 / 2; s++) {
        const e = cmap.readUInt16BE(ends + s * 2), st = cmap.readUInt16BE(starts + s * 2), dl = cmap.readInt16BE(deltas + s * 2), ro = cmap.readUInt16BE(ros + s * 2);
        for (let c = st; c <= e && c !== 0xffff; c++) {
          let g; if (!ro) g = (c + dl) & 0xffff; else { g = cmap.readUInt16BE(ros + s * 2 + ro + (c - st) * 2); if (g) g = (g + dl) & 0xffff; }
          if (g) cps.add(c);
        }
      }
    } else if (fmt === 12) {
      const ng = cmap.readUInt32BE(so + 12);
      for (let g = 0; g < ng; g++) { const a = cmap.readUInt32BE(so + 16 + g * 12), z = cmap.readUInt32BE(so + 20 + g * 12); for (let c = a; c <= z; c++) cps.add(c); }
    }
  }
  return cps;
}
/* "U+0100-017F,U+0304" → does it include cp? (no range = everything) */
function inRange(r, cp) {
  if (!r) return true;
  return r.split(",").some((p) => { const m = p.trim().match(/^U\+([0-9A-F]+)(?:-([0-9A-F]+))?$/i); if (!m) return false; const a = parseInt(m[1], 16), z = m[2] ? parseInt(m[2], 16) : a; return cp >= a && cp <= z; });
}

const html = fs.readFileSync(path.join(W, "index.html"), "utf8");
const first = html.slice(html.indexOf("<style>"), html.indexOf("</style>"));
const faces = {};
for (const m of first.matchAll(/@font-face\{([^}]*)\}/g)) {
  const body = m[1], get = (k) => (body.match(new RegExp(k + ":\\s*([^;]+)")) || [])[1];
  const fam = (get("font-family") || "").replace(/"/g, ""), file = (body.match(/url\(([^)]+)\)/) || [])[1];
  if (!fam || !file || fam === "GameIcons") continue;
  const range = get("unicode-range");
  if (range && /E100/i.test(range)) continue;   // the icon twins
  const key = `${fam} ${get("font-style") || "normal"} ${get("font-weight") || "400"}`;
  (faces[key] ||= []).push({ file, range });
}
ok(Object.keys(faces).length >= 10, "found the bundled faces: " + Object.keys(faces).length);
for (const [key, list] of Object.entries(faces)) {
  const sets = list.map((f) => { ok(fs.existsSync(path.join(W, f.file)), `${key}: ${f.file} exists`); return { ...f, cps: cmapOf(path.join(W, f.file)) }; });
  const miss = [...PL].filter((ch) => { const cp = ch.codePointAt(0); return !sets.some((s) => inRange(s.range, cp) && s.cps.has(cp)); });
  ok(!miss.length, `${key}: Polish letters covered (missing: ${miss.join("") || "none"})`);
  // and the plain alphabet still comes from the main file
  ok(sets.some((s) => !s.range && s.cps.has(65) && s.cps.has(122)), `${key}: main file has A–z`);
}
// the extra files stay small (Latin Extended-A only)
for (const f of fs.readdirSync(W).filter((n) => /^font-.*-ext\.woff2$/.test(n))) ok(fs.statSync(path.join(W, f)).size < 16000, `${f} is small`);
console.log(fails ? `${fails} failed` : `fonts: Polish letters in ${Object.keys(faces).length} faces ok`);
process.exit(fails ? 1 : 0);
