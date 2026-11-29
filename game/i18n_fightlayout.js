/* i18n_fightlayout.js: Polish for build 397's lighter fight screen (the patch note only: the change itself shows no text).
   Loaded before i18n.js. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  Object.assign(I18N_EXTRA.words, {
    "Fights stutter less on phones": "Walki mniej się zacinają na telefonach",
    "The first-fight hints next to Attack and End turn no longer keep re-measuring the fight screen. They only move when the button they point at does.":
      "Podpowiedzi z pierwszych walk przy Ataku i Zakończ turę nie mierzą już w kółko ekranu walki. Przesuwają się tylko wtedy, gdy przesunie się przycisk, na który wskazują.",
    "Opening Magic or Items in your first fights no longer makes the hint vanish and the fight screen rearrange itself each time.":
      "Otwieranie Magii albo Przedmiotów w pierwszych walkach nie sprawia już, że podpowiedź znika, a ekran walki za każdym razem się przestawia.",
    "The round message-history button, the big banners and the messages at the top check for buttons under them only when something on screen actually changed, instead of measuring every button over and over.":
      "Okrągły przycisk historii wiadomości, duże banery i wiadomości u góry sprawdzają, czy pod nimi są przyciski, tylko gdy coś na ekranie naprawdę się zmieniło, zamiast w kółko mierzyć każdy przycisk.",
    "The fight log scrolls to its newest line with one quick step instead of three, so tapping a move reacts quicker. Nothing looks different.":
      "Dziennik walki przewija się do najnowszej linijki jednym szybkim krokiem zamiast trzech, więc ruchy szybciej reagują na dotknięcie. Wygląda wszystko tak samo.",
  });
})();
