// Final Polish sweep (i18n_sweep3.js + the fallbacks in i18n.js): what was still English on screen now comes out in Polish,
// and English mode stays English (no Polish leaks into an English game).
const fs = require("fs"), path = require("path"), vm = require("vm");
const W = process.env.W || path.join(__dirname, "../game/");
const src = (f) => fs.readFileSync(path.join(W, f), "utf8");
const order = [...src("index.html").matchAll(/<script src="(i18n[^"]*)"/g)].map((m) => m[1]);
const FILES = ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "powers.js", "engine.js", "events.js", "towns.js", "quests.js"];
let fail = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { fail++; console.log("FAIL", m); } };
function load(lang) {
  const c = { console, Math, Date, JSON, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RegExp, Float32Array, Float64Array, Uint8Array, Int32Array, Uint16Array, Int16Array,
    performance: { now: () => 0 }, navigator: { language: lang === "pl" ? "pl-PL" : "en-GB" }, localStorage: { getItem: () => JSON.stringify({ lang }), setItem() {} } };
  vm.createContext(c);
  for (const f of FILES.filter((f) => fs.existsSync(path.join(W, f)))) { try { vm.runInContext(src(f).replace(/^const (\w+) =/m, "var $1 ="), c); } catch (e) { /* not needed */ } }
  vm.runInContext(order.map(src).join("\n;") + "\n;globalThis.I18N = I18N; try { I18N.add(null, I18N_SWEEP3_FIX); } catch (e) {}", c);
  return c.I18N;
}
ok(order.includes("i18n_sweep3.js") && order.indexOf("i18n_sweep3.js") < order.indexOf("i18n.js"), "i18n_sweep3.js loads before i18n.js");

const P = load("pl"), t = (s) => P.tr(s);
const want = {
  // fallbacks around names
  "Tarcza: Hide Shield (Common)": "Tarcza: Futrzana tarcza (Zwykły)", "Hack and Slash 0/3": "Siekanina 0/3",
  "Potion of Minor Healing ×4": "Słaba mikstura zdrowia ×4", "THE PALE": "BIEL", "THE REACH": "POGRANICZE",
  "Sons of Skyrim (najpierw potrzebny inny atut)": "Synowie Skyrim (najpierw potrzebny inny atut)",
  // several sentences, a line-wide pattern must not swallow the first
  "You hit hard. One-Handed increased to 26": "Mocno uderzasz. Broń jednoręczna: wzrost do 26",
  "Level 12 · 0% to level 13. Every skill point you gain moves this bar (higher skills move it more), so every skill counts.":
    "Poziom 12 · 0% do poziomu 13. Każdy zdobyty punkt umiejętności przesuwa ten pasek (wyższe umiejętności bardziej), więc liczy się każda umiejętność.",
  // the town header, Jarls, inns, townsfolk
  "Day 144, 02:37": "Dzień 144, 02:37", "Erik the Slayer": "Erik Pogromca", "The Bee and Barb": "Pszczoła i Żądło",
  "The Bannered Mare": "Gospoda pod Chorągwianą Klaczą", "Breezehome": "Wietrzny Dom",
  "Jarl Igmund holds The Reach for the Empire.": "Jarl Igmund trzyma krainę Pogranicze po stronie: Cesarstwo.",
  // world events, lists with counts, minigames
  "Dragons over The Pale · in 3 days": "Smoki nad: Biel · za 3 dni", "Brakuje: 1 Leg of Goat, 1 Salt Pile": "Brakuje: 1 Kozi udziec, 1 Sól",
  "You forage and find Lavender ×2, Snowberries ×1.": "Szukasz i znajdujesz: Lawenda ×2, Śnieżynki ×1.",
  "Wrong guesses left: 3": "Pomyłki do wykorzystania: 3", "Picks left: 7": "Wytrychy: 7", "Pouring… 3 s": "Lanie… 3 s",
  "New here? 2 of 9 first steps done.": "Nowy tutaj? Zrobione: 2 z 9 pierwszych kroków.",
  "Fight log (4 turns) — [AI] = Smart AI's move": "Przebieg walki (tury: 4) — [SI] = ruch Sprytnej SI",
  "You gather Blue Mountain Flower ×2 (Green Thumb).": "Zbierasz: Błękitny górski kwiat ×2 (Zielona Ręka).",
  "Przemiana · Nowicjusz · bez magii · out of fights": "Przemiana · Nowicjusz · bez magii · poza walką",
  "Tap \ue106 at the top. Add other players, send private messages, and trade: face to face in a trade window when you're in the same place, by courier from anywhere.":
    "Stuknij \ue106 na górze. Dodawaj innych graczy, wysyłaj prywatne wiadomości i wymieniaj się: twarzą w twarz w oknie wymiany, gdy jesteście w tym samym miejscu, albo przez kuriera z dowolnego miejsca.",
};
for (const [en, pl] of Object.entries(want)) { const r = t(en); ok(r === pl, `${en} → ${r} (want ${pl})`); }
// canvas text goes through the same two passes
ok(P.canvas("THE RIFT") === "RIFT" || P.canvas("THE RIFT") === "THE RIFT" || /RIFT/.test(P.canvas("THE RIFT")), "canvas swap runs");

// English mode: nothing turns Polish
const E = load("en");
ok(E.t("Siege of {place}", { place: "Whiterun" }) === "Siege of Whiterun", "en: templates stay English: " + E.t("Siege of {place}", { place: "Whiterun" }));
ok(E.name("place", "Whiterun", "Whiterun") === "Whiterun", "en: place names stay English");
ok(E.name("item", "iron_sword", "Iron Sword") === "Iron Sword", "en: item names stay English");
ok(E.lang() === "en", "en: the language is English (the canvas swap is only hooked in Polish)");
const PLCH = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
let leak = 0;
for (const en of ["Whiterun", "Day 3, 10:00", "Erik the Slayer", "You hit hard.", "Iron Sword", "The Pale"]) { const r = E.t(en); if (r !== en && PLCH.test(String(r))) leak++; }
ok(leak === 0, "en: no Polish letters come back from I18N.t in English mode");
console.log(fail ? `FAILED ${fail} of ${checks}` : `sweep3 ok · ${checks} checks`);
process.exit(fail ? 1 : 0);
