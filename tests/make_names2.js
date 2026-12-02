// Writes NAMES2.md (the naming bible) from game/worldnames_data.js.   node tests/make_names2.js
const fs = require("fs"), path = require("path");
global.window = global;
const W = process.env.W || path.join(__dirname, "../game/");
require(W + "worldnames_data.js");
const D = global.WORLDNAMES_DATA;
const TITLE = { land: "The land and the lands around it", hold: "Holds", town: "Towns and cities", race: "Races", god: "Gods and princes",
  faction: "Factions and orders", creature: "Creatures", word: "Words, things and artifacts", place: "Places on the map", people: "People", calendar: "Calendar" };
const nom = (s) => String(s || "").split("|")[0].split(",")[0];
const by = {};
for (const [kind, oldEn, newEn, oldPl, newPl, note] of D) (by[kind] = by[kind] || []).push({ oldEn, newEn, oldPl: nom(oldPl), newPl: nom(newPl), note });
let md = `# NAMES2 — our own names for everything that came from Skyrim\n\n` +
  `Remigiusz, 2 Dec 2026: same map, same places and creatures, only new **original** names. They show only with the new campaign on ` +
  `(CAMPAIGN2), from \`game/worldnames.js\`; ids, saves and quest keys keep the old names.\n\n` +
  `Generated from \`game/worldnames_data.js\` by \`node tests/make_names2.js\` — edit the data file, not this one. ${D.length} names.\n` +
  `Polish column: the nominative; the data file has every case.\n`;
for (const k of Object.keys(TITLE)) {
  if (!by[k]) continue;
  md += `\n## ${TITLE[k]} (${by[k].length})\n\n| Old (Skyrim) | Ours (EN) | Ours (PL) | Note |\n|---|---|---|---|\n`;
  for (const r of by[k]) md += `| ${r.oldEn.startsWith("#") ? "(Polish only)" : r.oldEn} | ${r.newEn} | ${r.newPl || r.newEn} | ${String(r.note || "").replace(/\|/g, "/")} |\n`;
}
fs.writeFileSync(path.join(__dirname, "../NAMES2.md"), md);
console.log("NAMES2.md: " + D.length + " names");
