// Writes NAMES2.md (the naming bible) from game/worldnames_data.js.   node tests/make_names2.js
const fs = require("fs"), path = require("path");
global.window = global;
const W = process.env.W || path.join(__dirname, "../game/");
require(W + "worldnames_data.js");
require(W + "worldnames_magic.js");
const D = global.WORLDNAMES_DATA, MG = global.MAGICNAMES;
const MAGICK = new Set(["spell", "school", "shout", "perk", "magicword", "voiceword"]);
const TITLE = { land: "The land and the lands around it", hold: "Holds", town: "Towns and cities", race: "Races", god: "Gods and princes",
  faction: "Factions and orders", title: "Titles and ranks", creature: "Creatures", word: "Words, things and artifacts", place: "Places on the map", people: "People", calendar: "Calendar" };
const nom = (s) => String(s || "").split("|")[0].split(",")[0];
const by = {};
for (const [kind, oldEn, newEn, oldPl, newPl, note] of D) if (!MAGICK.has(kind)) (by[kind] = by[kind] || []).push({ oldEn, newEn, oldPl: nom(oldPl), newPl: nom(newPl), note });
let md = `# NAMES2 — our own names for everything that came from Skyrim\n\n` +
  `Remigiusz, 2 Dec 2026: same map, same places and creatures, only new **original** names. They show only with the new campaign on ` +
  `(CAMPAIGN2), from \`game/worldnames.js\`; ids, saves and quest keys keep the old names.\n\n` +
  `Generated from \`game/worldnames_data.js\` by \`node tests/make_names2.js\` — edit the data file, not this one. ${D.length} names on screen.\n` +
  `Polish column: the nominative; the data file has every case.\n`;
for (const k of Object.keys(TITLE)) {
  if (!by[k]) continue;
  md += `\n## ${TITLE[k]} (${by[k].length})\n\n| Old (Skyrim) | Ours (EN) | Ours (PL) | Note |\n|---|---|---|---|\n`;
  for (const r of by[k]) md += `| ${r.oldEn.startsWith("#") ? "(Polish only)" : r.oldEn} | ${r.newEn} | ${r.newPl || r.newEn} | ${String(r.note || "").replace(/\|/g, "/")} |\n`;
}
// ---- magic (worldnames_magic.js): every row, the plain-word ones too ("data only": renamed in the spell/perk data, not in sentences)
const cell = (s) => String(s || "").split("|")[0].replace(/\|/g, "/");
md += `\n# Magic (Remigiusz, 3 Dec 2026: "Magic and spells should also have new original names")\n\n` +
  `From \`game/worldnames_magic.js\`; \`game/spellnames.js\` puts them into the data. Ids never change. "data only" = a plain word ` +
  `that also means other things in the game, so it is renamed in the spell/perk/shout itself but not inside other sentences.\n`;
const sect = (title, rows, f) => { md += `\n## ${title} (${rows.length})\n\n| Old (Skyrim) | Ours (EN) | Ours (PL) | Old PL | Note |\n|---|---|---|---|---|\n`; for (const r of rows) md += f(r); };
sect("Schools of magic", MG.SCHOOL, ([id, o, n, pl, opl, note]) => `| ${o} | ${n} | ${cell(pl)} | ${cell(opl)} | ${note} |\n`);
sect("Spells", MG.SPELL, ([id, o, n, pl, opl, note, fl]) => `| ${o} | ${n} | ${pl} | ${opl === "-" ? "" : opl} | ${note}${/g/.test(fl || "") ? " (data only)" : ""} |\n`);
sect("Magic perks", MG.PERK, ([id, o, n, pl, opl, note, fl]) => `| ${o} | ${n} | ${pl} | ${opl} | ${note}${/g/.test(fl || "") ? " (data only)" : ""} |\n`);
sect("Shouts of the Voicefire", MG.SHOUT, ([id, o, n, pl, opl, w, fl]) => `| ${o} (${MG.OLDWORDS[id]}) | ${n} (${w}) | ${pl} | ${opl} | ${/g/.test(fl || "") ? "(data only)" : ""} |\n`);
sect("Magic words, staffs and scrolls", [...MG.TERM, ...MG.ITEMS], ([o, n, pl, opl, note]) => `| ${o} | ${n} | ${cell(pl) || n} | ${opl === "-" ? "" : cell(opl)} | ${note || ""} |\n`);
fs.writeFileSync(path.join(__dirname, "../NAMES2.md"), md);
console.log("NAMES2.md: " + D.length + " names");
