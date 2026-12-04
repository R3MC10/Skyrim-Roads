/* i18n_warbeat.js: Polish for the Warbeat (warbeat.js, warbeat_ui.js, warbeat_roles.js). Term list: COMBAT2.md.
   Loaded before i18n.js; exact lines go in I18N_EXTRA.words, patterns in I18N_EXTRA.pat. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  Object.assign(I18N_EXTRA.words, {
    "New combat (beta)": "Nowa walka (beta)",
    "Fight pace": "Tempo walki",
    "Calm": "Spokojne",
    "Brisk": "Żwawe",
    "Warbeat": "Rytm bitwy",
    "Your beat bar": "Twój pasek rytmu",
    "Unleash": "Uwolnij",
    "Fire now": "Teraz",
    "Hold & guard": "Czekaj i osłaniaj",
    "Auto": "Auto",
    "Auto plays your next bar": "Auto zagra twój następny pasek",
    "Take out": "Wyjmij",
    "Not enough beats yet": "Jeszcze za mało taktów",
    "Line up a move first": "Najpierw ustaw ruch w szyku",
    "Your bar is full": "Twój pasek jest pełny",
    "The fight is over": "Walka skończona",
    "Attack": "Atak",
    "Power attack": "Potężny cios",
    "Guard": "Garda",
    "Shield bash": "Uderzenie tarczą",
    "Flee": "Ucieczka",
    "Potion": "Mikstura",
    "Shout": "Okrzyk",
    "Hold": "Czekaj",
    // roles and banners (warbeat_roles.js)
    "Hewer": "Rębacz", "Emberhand": "Rozpalacz", "Bonesetter": "Znachor", "Shieldwall": "Ściana Tarcz", "Hexweaver": "Urocznik", "Skald": "Skald",
    "Blows and power attacks": "Ciosy i potężne ciosy",
    "Fire, frost and shock spells": "Czary ognia, mrozu i błyskawic",
    "Heals, wards and potions": "Leczenie, osłony i mikstury",
    "Guard, shield bash, takes the blows": "Garda, uderzenie tarczą, przyjmuje ciosy",
    "Fear, calm, paralysis and poison": "Strach, uspokojenie, paraliż i trucizny",
    "Armour spells, wards and shouts": "Czary pancerza, osłony i okrzyki",
    "Wolf banner": "Chorągiew Wilka", "Bear banner": "Chorągiew Niedźwiedzia", "Raven banner": "Chorągiew Kruka", "Banner": "Chorągiew",
    "Banners": "Chorągwie", "Edit banners": "Zmień chorągwie", "you": "ty", "You": "Ty", "Done": "Gotowe",
    "Tap a role to change it. Raise a banner in the fight with one tap.": "Dotknij roli, by ją zmienić. W walce podnosisz chorągiew jednym dotknięciem.",
    "That banner is already up": "Ta chorągiew już powiewa",
    "Not yet: the last banner went up a moment ago": "Jeszcze nie: poprzednia chorągiew dopiero poszła w górę",
    "No such banner": "Nie ma takiej chorągwi",
    // role perks
    "Hewer's Edge": "Ostrze Rębacza", "Hewer's Weight": "Ciężar Rębacza", "Hewer's Draw": "Naciąg Rębacza", "Emberhand's Spark": "Iskra Rozpalacza",
    "Bonesetter's Touch": "Dotyk Znachora", "Shieldwall Stance": "Postawa Ściany Tarcz", "Hexweaver's Knot": "Węzeł Urocznika", "Skald's Verse": "Strofa Skalda",
    "New combat (beta): as a Hewer your one-handed blows do 10% more on top of the role's bonus. [OURS]": "Nowa walka (beta): jako Rębacz zadajesz bronią jednoręczną 10% więcej, ponad premię roli.",
    "New combat (beta): as a Hewer your two-handed blows do 10% more on top of the role's bonus. [OURS]": "Nowa walka (beta): jako Rębacz zadajesz bronią dwuręczną 10% więcej, ponad premię roli.",
    "New combat (beta): as a Hewer your arrows do 10% more on top of the role's bonus. [OURS]": "Nowa walka (beta): jako Rębacz twoje strzały zadają 10% więcej, ponad premię roli.",
    "New combat (beta): as an Emberhand your damage spells do 10% more on top of the role's bonus. [OURS]": "Nowa walka (beta): jako Rozpalacz twoje czary obrażeń zadają 10% więcej, ponad premię roli.",
    "New combat (beta): as a Bonesetter your heals restore 10% more and your bar fills 10% faster. [OURS]": "Nowa walka (beta): jako Znachor leczysz o 10% więcej, a twój pasek rytmu napełnia się 10% szybciej.",
    "New combat (beta): as a Shieldwall you take a further 10% less damage. [OURS]": "Nowa walka (beta): jako Ściana Tarcz dostajesz jeszcze 10% mniej obrażeń.",
    "New combat (beta): as a Hexweaver your moves knock a foe's bar back twice as far. [OURS]": "Nowa walka (beta): jako Urocznik cofasz pasek rytmu wroga dwa razy dalej.",
    "New combat (beta): as a Skald your side's bars fill a further 5% faster. [OURS]": "Nowa walka (beta): jako Skald paski rytmu twojej strony napełniają się jeszcze 5% szybciej.",

    "Not enough stamina or magicka for this one yet": "Na ten ruch brakuje jeszcze wytrzymałości albo magii",
  });
  const tury = (n) => (n === "1" ? "tura" : "tury");
  const ROLE = { Hewer: "Rębacz", Emberhand: "Rozpalacz", Bonesetter: "Znachor", Shieldwall: "Ściana Tarcz", Hexweaver: "Urocznik", Skald: "Skald" };
  const BAN = { Wolf: "Wilka", Bear: "Niedźwiedzia", Raven: "Kruka" };
  const roles = (t) => t.replace(/\b(Hewer|Emberhand|Bonesetter|Shieldwall|Hexweaver|Skald)\b/g, (w) => ROLE[w]).replace(/^you /, "ty ").replace(/, you /, ", ty ");
  I18N_EXTRA.pat.push(
    [/^You raise the (Wolf|Bear|Raven) banner: (.+)$/, (m) => `Podnosisz Chorągiew ${BAN[m[1]]}: ${roles(m[2])}`],
    [/^Needs (\d+) beats$/, (m) => `Potrzeba ${m[1]} taktów`],
    [/^Your bar stops \((\d+) turns?\)$/, (m) => `Twój pasek staje (${m[1]} ${tury(m[1])})`],
    [/^Your bar freezes \((\d+) turns?\)$/, (m) => `Twój pasek zamarza (${m[1]} ${tury(m[1])})`],
    [/^(.+)'s bar stops \((\d+) turns?\)$/, (m) => `Pasek: ${m[1]} staje (${m[2]} ${tury(m[2])})`],
    [/^(.+)'s bar freezes \((\d+) turns?\)$/, (m) => `Pasek: ${m[1]} zamarza (${m[2]} ${tury(m[2])})`],
  );
})();
