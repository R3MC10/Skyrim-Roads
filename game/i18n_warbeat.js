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
    "Not enough stamina or magicka for this one yet": "Na ten ruch brakuje jeszcze wytrzymałości albo magii",
  });
  const tury = (n) => (n === "1" ? "tura" : "tury");
  I18N_EXTRA.pat.push(
    [/^Needs (\d+) beats$/, (m) => `Potrzeba ${m[1]} taktów`],
    [/^Your bar stops \((\d+) turns?\)$/, (m) => `Twój pasek staje (${m[1]} ${tury(m[1])})`],
    [/^Your bar freezes \((\d+) turns?\)$/, (m) => `Twój pasek zamarza (${m[1]} ${tury(m[1])})`],
    [/^(.+)'s bar stops \((\d+) turns?\)$/, (m) => `Pasek: ${m[1]} staje (${m[2]} ${tury(m[2])})`],
    [/^(.+)'s bar freezes \((\d+) turns?\)$/, (m) => `Pasek: ${m[1]} zamarza (${m[2]} ${tury(m[2])})`],
  );
})();
