// Translation engine (i18n.js): Polish plurals, the hero's sex, data names, templates with values, story patterns,
// canvas text, observer batching, English mode untouched, and speed (precompiled, cached).
const fs = require("fs"), path = require("path"), vm = require("vm");
const W = process.env.W || path.join(__dirname, "../game/");
const src = (f) => fs.readFileSync(path.join(W, f), "utf8");
let fail = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { fail++; console.log("FAIL", m); } };
const eq = (a, b, m) => ok(a === b, `${m}: got ${JSON.stringify(a)} want ${JSON.stringify(b)}`);

const html = src("index.html");
const order = [...html.matchAll(/<script src="(i18n[^"]*)"/g)].map((m) => m[1]);
ok(order.includes("i18n_glossary.js") && order.indexOf("i18n_glossary.js") < order.indexOf("i18n.js"), "i18n_glossary.js loads before i18n.js");
function load(lang, save) {
  const c = { console, Math, Date, JSON, Object, Array, Set, Map, WeakMap, Number, String, RegExp, performance: { now: () => Date.now() },
    navigator: { language: lang === "pl" ? "pl-PL" : "en-GB" }, localStorage: { getItem: () => JSON.stringify({ lang }), setItem() {} } };
  c.window = c; c.__dbg = { save: () => save.S };
  vm.createContext(c);
  vm.runInContext(order.map(src).join("\n;") + "\n;globalThis.I18N = I18N; globalThis.G = typeof I18N_GLOSSARY !== 'undefined' ? I18N_GLOSSARY : null;", c);
  return c;
}
const hero = { S: { sex: "m" } };
const c = load("pl", hero), I = c.I18N;

// ---- plurals: 1 / 2–4 / 5+, teens are "many", 22–24 "few" again
const P = (n) => I.plural(n, "wilk", "wilki", "wilków");
eq(P(1), "wilk", "1"); eq(P(2), "wilki", "2"); eq(P(4), "wilki", "4"); eq(P(5), "wilków", "5"); eq(P(0), "wilków", "0");
eq(P(11), "wilków", "11"); eq(P(12), "wilków", "12"); eq(P(14), "wilków", "14"); eq(P(21), "wilków", "21"); eq(P(22), "wilki", "22");
eq(P(25), "wilków", "25"); eq(P(101), "wilków", "101"); eq(P(102), "wilki", "102"); eq(P(112), "wilków", "112"); eq(P(1.5), "wilki", "1.5");
eq(P("3"), "wilki", "string 3"); eq(P("1 234"), "wilki", "spaced thousands");
// in templates
I.add({ "{n} wolves attack": "Atakuje {n} {n:pl:wilk|wilki|wilków}", "You found {n} gold.": "{g:Znalazłeś|Znalazłaś} {n} {n:pl:sztukę|sztuki|sztuk} złota." });
eq(I.t("{n} wolves attack", { n: 3 }), "Atakuje 3 wilki", "t plural 3"); eq(I.t("{n} wolves attack", { n: 5 }), "Atakuje 5 wilków", "t plural 5");
eq(I.t("{n} wolves attack", { n: 1 }), "Atakuje 1 wilk", "t plural 1");
// in story patterns (on-screen swap), added after load the way late modules do
const c2 = (() => { const s = { S: { sex: "m" } }; const x = load("pl", s); x.I18N.pats([["The pack of {n} wolves howls.", "Wataha {n} {n:pl:wilka|wilków|wilków} wyje."], ["You give {item} to {name}.", "{g:Dałeś|Dałaś} {item} postaci {name}."]]); return [x, s]; })();
const I2 = c2[0].I18N;
eq(I2.tr("The pack of 22 wolves howls."), "Wataha 22 wilków wyje.", "story plural 22");
eq(I2.tr("The pack of 1 wolves howls."), "Wataha 1 wilka wyje.", "story plural 1");
eq(I2.tr("You give Iron Sword to Lydia."), "Dałeś " + (I2.tr("Iron Sword") ?? "Iron Sword") + " postaci Lydia.", "story gender m + known word filled");
c2[1].S.sex = "f";
ok(/^Dałaś /.test(I2.tr("You give Iron Sword to Lydia.")), "story gender f: " + I2.tr("You give Iron Sword to Lydia."));

// ---- the hero's sex
hero.S.sex = "m";
eq(I.t("You found {n} gold.", { n: 2 }), "Znalazłeś 2 sztuki złota.", "gender m");
hero.S.sex = "f";
eq(I.t("You found {n} gold.", { n: 2 }), "Znalazłaś 2 sztuki złota.", "gender f from the save");
eq(I.fin("Znalazłeś skarb."), "Znalazłaś skarb.", "auto -łeś → -łaś");
eq(I.fin("Mógłbyś odpocząć."), "Mogłabyś odpocząć.", "mógłbyś → mogłabyś");
eq(I.fin("Poszedłeś dalej, wszedłeś do środka."), "Poszłaś dalej, weszłaś do środka.", "poszedłeś/wszedłeś");
eq(I.fin("Pomógłeś mu i niosłeś go."), "Pomogłaś mu i niosłaś go.", "pomógłeś/niosłeś");
eq(I.fin("Jesteś {g:ranny|ranna}."), "Jesteś ranna.", "{g:} adjective f");
eq(I.fin("Jesteś gotowy? Jesteś."), "Jesteś gotowy? Jesteś.", "no -łeś left alone");
eq(I.tr("You found the Dragonstone in Bleak Falls Barrow."), "Znalazłaś Smoczy Kamień w Kurhanie pod Urwiskiem.", "existing dictionary line, woman hero");
I.setSex("m"); eq(I.fin("Znalazłeś skarb."), "Znalazłeś skarb.", "setSex m overrides the save");
I.setSex(null); hero.S.sex = "m";
eq(I.tr("You found the Dragonstone in Bleak Falls Barrow."), "Znalazłeś Smoczy Kamień w Kurhanie pod Urwiskiem.", "man hero");
hero.S = null; eq(I.fin("Znalazłeś."), "Znalazłeś.", "no save yet → man's form"); hero.S = { sex: "m" };

// ---- data names
I.names("item", { iron_sword: "Żelazny miecz" });
eq(I.name("item", "iron_sword", "Iron Sword"), "Żelazny miecz", "name by id");
eq(I.name("skill", "x", "Smithing"), "Kowalstwo", "skill by English name");
eq(I.name("item", "nope", "Zzqx Thing"), "Zzqx Thing", "unknown → English");
eq(I.name("place", "Whiterun", "Whiterun"), "Biała Grań", "place takes its official Polish name");
// place names take the case the word before them asks for, or the one the marker names
I.add({ "Back in {town}.": "Wracasz w {town}.", "Go to {place}": "Idź do {place}", "Jarl of {h}": "Jarl {h:gen}", "Here: {town}": "Tu: {town}" });
eq(I.t("Back in {town}.", { town: "Whiterun" }), "Wracasz w Białej Grani.", "locative after w");
eq(I.t("Go to {place}", { place: "Riften" }), "Idź do Pękniny", "genitive after do");
eq(I.t("Jarl of {h}", { h: "The Reach" }), "Jarl Pogranicza", "case asked for by the marker");
eq(I.t("Here: {town}", { town: "Solitude" }), "Tu: Samotnia", "nominative after a colon");
eq(I.tr("Hide"), "Ukryj", "the button Hide stays a verb");
eq(I.name("npc", "x"), "x", "no English → id");
ok(I.NAMES.item.iron_sword === "Żelazny miecz", "names registry");

// ---- glossary
ok(c.G && Object.keys(c.G).filter((k) => k[0] !== "_").length >= 9, "glossary has its sections");
if (c.G) {
  for (const sec of ["places", "factions", "skills", "races", "gods", "materials", "spells", "shouts", "creatures"]) ok(c.G[sec] && Object.keys(c.G[sec]).length >= 5, "glossary section " + sec);
  eq(I.tr("Greybeards"), "Siwobrodzi", "glossary → dictionary (Greybeards)");
  ok(I.tr("Iron") == null || I.tr("Iron") === c.I18N.PL.Iron, "materials stay out of the screen dictionary unless added on purpose");
}

// ---- canvas text
eq(I.canvas("Victory"), "Zwycięstwo", "canvas word"); eq(I.canvas("  Victory "), "  Zwycięstwo ", "canvas keeps spaces");
eq(I.canvas("12"), "12", "canvas number"); eq(I.canvas(7), 7, "canvas non-string"); eq(I.canvas("Ulfric"), "Ulfric", "canvas unknown name");

// ---- observer batching: a node inside another added node is walked once
{
  let walked = 0;
  const mk = (p) => ({ nodeType: 1, parentNode: p, isConnected: true, getAttribute: () => null, closest: () => null });
  // run onMut with fake nodes; walk uses document.createTreeWalker, so give it one that counts
  c.document = { body: { nodeType: 1 }, createTreeWalker: () => { walked++; return { nextNode: () => null }; } };
  c.NodeFilter = { SHOW_TEXT: 4, SHOW_ELEMENT: 1 };
  const a = mk(c.document.body), b = mk(a), d = mk(c.document.body);
  I._mut([{ type: "childList", addedNodes: [a] }, { type: "childList", addedNodes: [b, d] }, { type: "childList", addedNodes: [a] }]);
  eq(walked, 2, "deduped walks (a once, b inside a skipped, d once)");
}

// ---- English mode untouched
{
  const e = load("en", { S: { sex: "f" } }).I18N;
  eq(e.t("{n} wolves attack", { n: 3 }), "3 wolves attack", "en template");
  eq(e.name("item", "iron_sword", "Iron Sword"), "Iron Sword", "en name");
  eq(e.lang(), "en", "en lang");
}

// ---- speed: precompiled patterns, cache hits are cheap
{
  const lines = ["You found the Dragonstone in Bleak Falls Barrow.", "Level 12", "Close menu", "The pack of 7 wolves howls.", "Zzqx unknown sentence with words."];
  let t0 = Date.now();
  for (const l of lines) I2.tr(l);
  const first = Date.now() - t0;
  t0 = Date.now();
  for (let i = 0; i < 20000; i++) I2.tr(lines[i % lines.length]);
  const hot = Date.now() - t0;
  console.log(`speed: first ${first} ms, 20000 cached lookups ${hot} ms`);
  ok(hot < 400, "20000 cached lookups under 400 ms: " + hot);
  t0 = Date.now();
  for (let i = 0; i < 300; i++) I2.tr("Some brand new English sentence number " + i + " that nobody wrote.");
  const miss = Date.now() - t0;
  console.log(`speed: 300 misses ${miss} ms`);
  ok(miss < 3000, "300 unknown sentences under 3 s: " + miss);
}

console.log(fail ? `i18n engine: ${fail} of ${checks} FAILED` : `i18n engine ok · ${checks} checks`);
process.exit(fail ? 1 : 0);
