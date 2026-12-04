/* i18n_herotab.js: Polish for the Hero tab redesign (starsky.js, herohub.js and invmarks.js build their own Polish lines;
   this covers the lines that come from invqol.js, skyui.js and ui.js and go through the page translation).
   Loaded before i18n.js: exact lines go in I18N_EXTRA.words, lines with a name in them in I18N_EXTRA.pat. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
Object.assign(I18N_EXTRA.words, {
  "Junk": "Rupiecie", "Junk ✓": "Rupieć ✓", "Marked junk": "Oznaczone jako rupieć", "you marked it junk": "oznaczono jako rupieć",
  "Favourites": "Ulubione", "See it": "Pokaż",
});
I18N_EXTRA.pat = I18N_EXTRA.pat || [];
(() => {
  const nm = (t) => { try { return (typeof I18N !== "undefined" && I18N.tr && I18N.tr(t)) || t; } catch (e) { return t; } };
  I18N_EXTRA.pat.push(
    [/^(.+) marked Junk\. Sell all your junk in one tap at any shop\.$/, (m) => `${nm(m[1])}: oznaczono jako rupieć. Wszystkie rupiecie sprzedasz jednym dotknięciem w każdym sklepie.`],
    [/^(.+) is no longer marked Junk\.$/, (m) => `${nm(m[1])}: już nie jest rupieciem.`],
    [/^(.+) is needed for a quest: it can't be junk\.$/, (m) => `${nm(m[1])} jest potrzebne do zadania: nie może być rupieciem.`],
    [/^(.+) \(can take\) \(planned\)$/, (m) => `${m[1]} (do wzięcia) (w planie)`],
    [/^(.+) \(skill too low\) \(planned\)$/, (m) => `${m[1]} (za niska umiejętność) (w planie)`],
    [/^(.+) \(needs another perk first\) \(planned\)$/, (m) => `${m[1]} (najpierw potrzebny inny atut) (w planie)`],
    [/^(.+) \(planned\)$/, (m) => `${m[1]} (w planie)`],
  );
})();
