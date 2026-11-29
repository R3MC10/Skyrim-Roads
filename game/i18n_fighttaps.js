/* i18n_fighttaps.js: Polish for the faster fight taps work (tbfight.js / combat2.js / foeintent.js / fightart.js): the b398
   patch note. Loaded before i18n.js; exact lines go in I18N_EXTRA.words. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  Object.assign(I18N_EXTRA.words, {
    "Fights react faster to taps": "Walki szybciej reagują na dotyk",
    "Fights react faster to taps on phones. Opening Magic or Items, going back, pinning a spell or opening the log now only redraws the action bar instead of the whole fight screen, so the button answers about three times sooner on a slow phone.":
      "Walki szybciej reagują na dotyk na telefonach. Otwarcie Magii lub Przedmiotów, powrót, przypięcie czaru czy otwarcie dziennika rysuje teraz od nowa tylko pasek akcji, a nie cały ekran walki, więc na wolnym telefonie przycisk odpowiada mniej więcej trzy razy szybciej.",
    "The arrow showing who your foe goes for next is only drawn again when it really moves, and the screen spends less time looking for new fight pictures after every change. Nothing looks different.":
      "Strzałka pokazująca, kogo wróg zaatakuje następnie, jest rysowana od nowa tylko wtedy, gdy naprawdę się przesuwa, a ekran po każdej zmianie traci mniej czasu na szukanie nowych obrazów walki. Nic nie wygląda inaczej.",
  });
})();
