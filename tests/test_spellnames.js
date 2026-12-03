// Our own names for all magic (worldnames_magic.js + spellnames.js): with the new campaign on, every spell, school, shout and
// magic perk that came from Skyrim shows a new English and Polish name; none is left in the spellbook, tomes, perks or shouts.
//   node tests/test_spellnames.js   -> "spellnames ok (N checks)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let n = 0, fails = 0; const bad = [];
const OK = (x, m) => { n++; if (!x) { fails++; if (bad.length < 80) bad.push(m); } };
function load(lang, on) {
  const c = { console: { log() {}, warn() {}, error() {} }, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, RegExp, process };
  c.localStorage = { getItem: (k) => (k === "rotn_prefs" ? JSON.stringify({ lang }) : null), setItem() {}, removeItem() {} };
  c.NC2_FORCE = on; vm.createContext(c);
  for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
    if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/gm, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
  return c;
}
// Skyrim's (and the older games') spell, shout and magic perk names: none may show with the new campaign on
const SKYRIM = ("Flames|Frostbite|Sparks|Firebolt|Ice Spike|Lightning Bolt|Fireball|Chain Lightning|Ice Storm|Incinerate|Icy Spear|Thunderbolt|Fire Rune|" +
  "Frost Rune|Lightning Rune|Flame Cloak|Frost Cloak|Lightning Cloak|Wall of Flames|Wall of Frost|Wall of Storms|Fire Storm|Blizzard|Lightning Storm|" +
  "Healing|Fast Healing|Close Wounds|Grand Healing|Healing Hands|Heal Other|Grand Heal Other|Lesser Ward|Steadfast Ward|Greater Ward|Turn Lesser Undead|" +
  "Turn Undead|Repel Undead|Circle of Protection|Guardian Circle|Bane of the Undead|Sun Fire|Vampire's Bane|Stendarr's Aura|Oakflesh|Stoneflesh|Ironflesh|" +
  "Ebonyflesh|Dragonhide|Candlelight|Magelight|Transmute Mineral Ore|Paralyze|Mass Paralysis|Telekinesis|Equilibrium|Waterbreathing|Detect Life|Detect Dead|" +
  "Clairvoyance|Conjure Familiar|Flaming Familiar|Conjure Flame Atronach|Conjure Frost Atronach|Conjure Storm Atronach|Conjure Dremora Lord|Conjure Seeker|" +
  "Bound Sword|Bound Battleaxe|Bound Bow|Bound Dagger|Raise Zombie|Reanimate Corpse|Revenant|Dread Zombie|Dead Thrall|Banish Daedra|Command Daedra|Soul Trap|" +
  "Fury|Frenzy|Mayhem|Courage|Rally|Call to Arms|Calm|Pacify|Harmony|Fear|Rout|Hysteria|Muffle|Invisibility|Dispel|Mark|Recall|Spell Absorption|Absorb Magicka|" +
  "Reflect Spell|Divine Intervention|" +
  "Unrelenting Force|Fire Breath|Frost Breath|Ice Form|Become Ethereal|Disarm|Kyne's Peace|Dragon Aspect|Whirlwind Sprint|Aura Whisper|Bend Will|Marked for Death|" +
  "Slow Time|Dragonrend|Storm Call|Elemental Fury|Clear Skies|Throw Voice|Animal Allegiance|Call of Valor|Call Dragon|Dismay|" +
  "Augmented Flames|Augmented Frost|Augmented Shock|Impact|Intense Flames|Deep Freeze|Disintegrate|Rune Master|Destruction Dual Casting|Regeneration|Recovery|" +
  "Respite|Necromage|Avoid Death|Ward Absorb|Restoration Dual Casting|Mage Armor|Magic Resistance|Stability|Atronach|Alteration Dual Casting|Summoner|" +
  "Elemental Potency|Twin Souls|Atromancy|Necromancy|Dark Souls|Soul Stealer|Oblivion Binding|Animage|Kindred Mage|Quiet Casting|Master of the Mind|" +
  "Hypnotic Gaze|Aspect of Terror|Rage|Enchanter|Soul Squeezer|Soul Siphon|Fire Enchanter|Frost Enchanter|Storm Enchanter|Insightful Enchanter|" +
  "Corpus Enchanter|Extra Effect|Destruction|Restoration|Alteration|Conjuration|Illusion|Mysticism").split("|");
const SKY = new Set(SKYRIM);

// ---- the switch off: nothing changes
const off = load("en", false);
OK(off.D.SPELLS.flames.name === "Flames" && off.D.SPELLS.fireball.name === "Fireball", "switch off: spells keep their names");
OK(off.POWERS.SHOUTS.unrelenting_force[0] === "Unrelenting Force", "switch off: shouts keep their names");

const en = load("en", true), pl = load("pl", true);
en.WORLDNAMES._lang("en"); pl.WORLDNAMES._lang("pl");
const M = en.MAGICNAMES, rnE = (t) => en.WORLDNAMES.rn(t, "en"), rnP = (t) => pl.WORLDNAMES.rn(t, "pl");
OK(M && M.SPELL.length >= 90, "the magic table is loaded: " + (M ? M.SPELL.length : 0) + " spells");
const nom = (s) => String(s || "").split("|")[0];

// ---- every row has a new English and Polish name, new and original
const OLD_EN = new Set(), OLD_PL = new Set();
for (const [, , oldEn, , , oldPl] of M.all()) { OLD_EN.add(oldEn); for (const x of String(oldPl || "").split(/[|,]/)) if (x && x !== "-") OLD_PL.add(x.trim()); }
for (const [kind, id, oldEn, newEn, newPl] of M.all()) {
  OK(newEn && newEn !== oldEn, `${kind} ${id}: a new English name`);
  OK(nom(newPl) && !OLD_PL.has(nom(newPl)), `${kind} ${id}: a new Polish name (${nom(newPl)})`);
  OK(!OLD_EN.has(newEn) && !SKY.has(newEn), `${kind} ${id}: "${newEn}" is an old name`);
  OK(rnE(newEn) === newEn, `${kind} ${id}: "${newEn}" is renamed again on screen → "${rnE(newEn)}"`);
  OK(rnP(nom(newPl)) === nom(newPl), `${kind} ${id}: "${nom(newPl)}" is renamed again on screen → "${rnP(nom(newPl))}"`);
}
// no two spells, perks or shouts share a name (in either language), and no renamed spell takes the name of one of ours
const uniq = (list, what) => { const seen = new Map(); for (const [k, v] of list) { OK(!seen.has(v), `${what}: "${v}" twice (${seen.get(v)}, ${k})`); seen.set(v, k); } };
uniq(Object.entries(en.D.SPELLS).filter(([, s]) => !s.hidden && !s.custom).map(([id, s]) => [id, s.name]), "English spell names");
uniq(Object.entries(pl.D.SPELLS).filter(([, s]) => !s.hidden && !s.custom).map(([id, s]) => [id, pl.I18N.name("spell", id, s.name)]), "Polish spell names");
uniq(M.PERK.map((r) => [r[0], r[2]]), "English perk names"); uniq(M.PERK.map((r) => [r[0], r[3]]), "Polish perk names");
uniq(M.SHOUT.map((r) => [r[0], r[2]]), "English shout names"); uniq(M.SHOUT.map((r) => [r[0], r[3]]), "Polish shout names");
uniq(M.SCHOOL.map((r) => [r[0], r[2]]), "English school names");
{ const w = M.SHOUT.flatMap((r) => r[5].split(" ").map((x) => [r[0], x])); uniq(w, "shout words");
  const old = new Set(Object.values(M.OLDWORDS).join(" ").split(" ")); for (const [id, x] of w) OK(!old.has(x), `shout word ${x} is an old word`); }

// ---- the spells: data, tomes, Polish
for (const [id, oldEn, newEn, newPl] of M.SPELL) {
  const s = en.D.SPELLS[id];
  OK(!!s, `spell ${id} exists`); if (!s) continue;
  OK(s.name === newEn, `spell ${id}: "${s.name}", wanted "${newEn}"`);
  OK(s.en0 === oldEn, `spell ${id}: keeps its old name for the code (${s.en0})`);
  OK(pl.I18N.name("spell", id, pl.D.SPELLS[id].name) === newPl, `spell ${id} in Polish: "${pl.I18N.name("spell", id, pl.D.SPELLS[id].name)}", wanted "${newPl}"`);
  OK(pl.I18N.tr(newEn) === newPl, `spell ${id}: the Polish dictionary knows "${newEn}"`);
  const tome = en.D.ITEMS[`tome_${id}`];
  if (tome) {
    OK(rnE(tome.name) === `Grimoire: ${newEn}`, `tome ${id}: "${rnE(tome.name)}"`);
    const tp = rnP(pl.I18N.tr(pl.D.ITEMS[`tome_${id}`].name) || "");
    OK(tp === `Grymuar: ${newPl}`, `tome ${id} in Polish: "${tp}"`);
  }
}
// no spell anywhere in the game shows a Skyrim name (English or Polish), the tomes neither
for (const [id, s] of Object.entries(en.D.SPELLS)) {
  if (s.hidden || s.custom) continue;
  OK(!SKY.has(rnE(s.name)), `spell ${id} still shows "${rnE(s.name)}"`);
  const p = rnP(pl.I18N.name("spell", id, pl.D.SPELLS[id].name));
  OK(!OLD_PL.has(p), `spell ${id} still shows "${p}" in Polish`);
}
for (const [id, it] of Object.entries(en.D.ITEMS)) if (it && /^(Spell Tome|Staff of|Scroll of)/.test(it.name || "")) {
  const r = rnE(it.name); const m = r.match(/^(?:Grimoire: |Staff of (?:the )?|Scroll of (?:the )?)(.+)$/);
  OK(m && !SKY.has(m[1]) && !/^(Spell Tome|Staffs? of (Flames|Frostbite|Sparks|Courage|Calming|Paralysis|Zombies))/.test(r), `item ${id} still reads "${r}"`);
}
// the code that reads a look from the name still sees the old one (storm sky effects, healing colour)
OK(/storm|blizzard/i.test(en.D.SPELLS.blizzard.en0) && /storm/i.test(en.D.SPELLS.fire_storm.en0), "storm spells keep their look");

// ---- the schools (skills): shown with their new names, keys unchanged
for (const [key, , newEn, newPl] of M.SCHOOL) {
  OK(rnE(key) === newEn, `school ${key} → "${rnE(key)}"`);
  OK(rnE(`Novice ${key}`) === `Novice ${newEn}`, `perk "Novice ${key}" → "${rnE(`Novice ${key}`)}"`);
  const p = rnP(pl.I18N.name("skill", key, key));
  OK(p === nom(newPl), `school ${key} in Polish → "${p}", wanted "${nom(newPl)}"`);
  OK(!!(en.D.SPELLS && Object.values(en.D.SPELLS).some((s) => s.school === key)) || key === "Mysticism", `school key ${key} is still used by spells`);
}
// ---- shouts and their words
for (const [id, oldEn, newEn, newPl, , words] of M.SHOUT) {
  const sh = en.POWERS.SHOUTS[id];
  OK(sh && sh[0] === newEn, `shout ${id}: "${sh && sh[0]}"`);
  OK(pl.I18N.name("shout", id, newEn) === newPl, `shout ${id} in Polish: "${pl.I18N.name("shout", id, newEn)}"`);
  OK(rnE(M.OLDWORDS[id]) === words, `shout words ${M.OLDWORDS[id]} → "${rnE(M.OLDWORDS[id])}"`);
  if (sh) OK(sh[1].map((w) => rnE(w)).join(" ") === words, `each word of ${id} → "${sh[1].map((w) => rnE(w)).join(" ")}"`);
}
OK(rnE("Fus Ro Dah!") === "Hram Vel Tor!", "the famous shout said aloud: " + rnE("Fus Ro Dah!"));
// ---- magic perks: ids kept, names new in both languages
for (const [id, oldEn, newEn, newPl] of M.PERK) {
  const p = en.PERKS.BY_ID[id];
  OK(!!p, `perk ${id} exists`); if (!p) continue;
  OK(p.name === newEn, `perk ${id}: "${p.name}"`);
  const tree = Object.values(en.PERKS.TREES).flat().find((x) => x[0] === id);
  OK(tree && tree[1] === newEn, `perk ${id} in its tree: "${tree && tree[1]}"`);
  OK(pl.I18N.name("perk", id, newEn) === newPl, `perk ${id} in Polish: "${pl.I18N.name("perk", id, newEn)}"`);
}
for (const [sk, list] of Object.entries(en.PERKS.TREES)) if (/^(Destruction|Restoration|Alteration|Conjuration|Illusion|Mysticism|Enchanting)$/.test(sk)) for (const p of list) OK(!SKY.has(rnE(p[1])), `perk ${p[0]} still shows "${rnE(p[1])}"`);
// ---- sentences: an old name in a sentence reads with the new one (EN + PL)
const S = [
  ["en", "Cast Fireball, then Chain Lightning.", "Cast Blazing Orb, then Leaping Storm."],
  ["en", "Novice destruction spells cost half.", "Novice elemental spells cost half."],
  ["en", "Spell Tome: Fireball", "Grimoire: Blazing Orb"],
  ["en", "Read the spell tome to learn it.", "Read the grimoire to learn it."],
  ["en", "Fortify Destruction", "Fortify Elementalism"],
  ["pl", "Rzucasz Kula ognista.", "Rzucasz Płonąca kula."],
  ["pl", "Zniszczenie · Nowicjusz", "Magia żywiołów · Nowicjusz"],
  ["pl", "Księga zaklęć: Kula ognista", "Grymuar: Płonąca kula"],
  ["en", "the fear of the dark", "the fear of the dark"],
  ["en", "Healing potion", "Healing potion"],
  ["en", "Daedric Mark", "Abyssal Mark"],
];
for (const [l, a, b] of S) { const r = l === "pl" ? rnP(a) : rnE(a); OK(r === b, `sample ${l}: "${a}" → "${r}", wanted "${b}"`); }

console.log(`${M.SPELL.length} spells, ${M.SCHOOL.length} schools, ${M.SHOUT.length} shouts, ${M.PERK.length} perks renamed`);
if (fails) { console.log(bad.join("\n")); console.log(`${fails} FAILED of ${n}`); process.exit(1); }
console.log(`spellnames ok (${n} checks)`);
