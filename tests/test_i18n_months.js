// Polish calendar: dates read "13 Gwiazdy Porannej" in Polish, "13 Morning Star" in English; glossary has all 12 months.
const fs = require("fs"), path = require("path"), vm = require("vm");
const W = process.env.W || path.join(__dirname, "../game/");
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? "ok   " : "FAIL ") + m); };
function load(lang) {
  const ctx = { console, Date, Math, JSON, D: { ITEMS: {} } };
  ctx.window = ctx; ctx.globalThis = ctx;
  ctx.I18N = { lang: () => lang };
  ctx.G = { clock: (t) => ({ day: Math.floor(t / 86400) + 1 }) };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(W + "wevents.js", "utf8") + "\n;this.WEVENTS = WEVENTS;", ctx);
  return ctx.WEVENTS;
}
const EN = load("en"), PL = load("pl");
const t = 0;   // day 1 = 17 Last Seed
ok(EN.dateText(t) === "17 Last Seed", "English date: " + EN.dateText(t));
ok(PL.dateText(t) === "17 Ostatniego Siewu", "Polish date uses the genitive: " + PL.dateText(t));
ok(PL.monthName("Morning Star") === "Gwiazda Poranna" && PL.monthName("Morning Star", true) === "Gwiazdy Porannej", "Polish month name and genitive");
ok(EN.monthName("Frostfall") === "Frostfall", "English stays English");
ok(PL.MONTHS.length === 12 && PL.MONTHS_PL.length === 12, "12 months both ways");
for (let d = 0; d < 365; d++) { const s = PL.dateText(d * 86400); if (/[A-Z][a-z]+ [A-Z][a-z]+$/.test(s) && !/[ąćęłńóśźż]|Siewu|Roku|Ogniska|Mrozów|Słońca|Porannej|Wieczornej|Deszczu/.test(s)) { ok(false, "English month in Polish on day " + d + ": " + s); break; } }
global.window = global;
require(W + "i18n_glossary.js");
const G = global.I18N_GLOSSARY || (typeof I18N_GLOSSARY !== "undefined" ? I18N_GLOSSARY : null);
const gsrc = fs.readFileSync(W + "i18n_glossary.js", "utf8");
ok(/months:\s*\{/.test(gsrc) && PL.MONTHS.every(([m]) => gsrc.includes(`"${m}"`) || gsrc.includes(`${m}:`)), "glossary lists every month");
for (const f of ["ui.js", "locscreen.js", "tabmenu.js"]) ok(fs.readFileSync(W + f, "utf8").includes("WEVENTS.dateText()"), f + " shows the date through WEVENTS.dateText");
console.log(fails ? `${fails} FAILED` : "months ok");
process.exit(fails ? 1 : 0);
