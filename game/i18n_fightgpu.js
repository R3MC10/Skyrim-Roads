/* i18n_fightgpu.js: Polish for the GPU fight backdrop work (fightart.js / glrender.js): the Settings → Performance
   "Graphics engine" row and the b396 patch note. Loaded before i18n.js; exact lines go in I18N_EXTRA.words. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  Object.assign(I18N_EXTRA.words, {
    "Graphics engine": "Silnik grafiki",
    "GPU": "GPU",
    "Auto lets the graphics chip draw the big painted pictures when that runs smoother on your device. It checks once, in the first seconds of a fight, and again after an update. GPU always uses it, Classic never does. They all look the same.":
      "Auto pozwala układowi graficznemu rysować duże malowane obrazy, gdy na twoim urządzeniu działa to płynniej. Sprawdza to raz, w pierwszych sekundach walki, i ponownie po aktualizacji. GPU używa go zawsze, Klasyczny nigdy. Wszystkie wyglądają tak samo.",
    "Smoother fights on phones": "Płynniejsze walki na telefonach",
    "The painted backdrop no longer slows the fight down. When your phone's graphics chip draws it, it now sits right behind the fighters instead of being copied into the picture every frame, and the painted scenery is loaded once instead of every time the fight screen changes.":
      "Malowane tło nie spowalnia już walki. Gdy rysuje je układ graficzny telefonu, leży teraz tuż za walczącymi, zamiast być co klatkę kopiowane do obrazu, a malowana sceneria wczytuje się raz, a nie przy każdej zmianie ekranu walki.",
    "On Auto, the game now times whole frames both ways in your first fight and keeps whichever runs smoother on your device, so phones where the graphics chip is slower stay on Classic. It remembers the choice and checks again after an update. Nothing looks different.":
      "W trybie Auto gra mierzy teraz całe klatki na oba sposoby w twojej pierwszej walce i zostawia ten, który działa płynniej na twoim urządzeniu, więc telefony z wolniejszym układem graficznym zostają przy trybie Klasycznym. Zapamiętuje wybór i sprawdza ponownie po aktualizacji. Nic nie wygląda inaczej.",
  });
})();
