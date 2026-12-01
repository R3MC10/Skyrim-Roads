/* i18n_fightstuck.js: Polish for the "Fights no longer freeze" patch note. Loaded before i18n.js. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const WORDS = {
    "Fights no longer freeze": "Walki już się nie zatrzymują",
    "Fights could look frozen between turns: nobody breathed or moved, as if time had stopped. That happened while the painted backdrop of the fight was still loading (or couldn't load), because the fighters waited for it before moving again. Now they keep moving right away and the painting fades in when it's ready.":
      "Walki potrafiły zamarznąć między turami: nikt nie oddychał ani się nie ruszał, jakby czas stanął. Działo się tak, gdy malowane tło walki jeszcze się wczytywało (albo nie dało się go wczytać), bo walczący czekali na nie, zanim znów się ruszyli. Teraz ruszają się od razu, a obraz pojawia się, gdy jest gotowy.",
    "A mini-game that got left behind (closed some unusual way) can no longer keep the fight paused under it.":
      "Minigra, która została na ekranie (zamknięta w jakiś nietypowy sposób), nie może już trzymać walki w miejscu.",
  };
  for (const [k, v] of Object.entries(WORDS)) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v;
})();
