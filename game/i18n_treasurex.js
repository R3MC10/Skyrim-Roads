/* i18n_treasurex.js: Polish for the tappable treasure-map X (treasurex.js: its map panel, the "Show map" and
   "Dig here?" windows) and its patch note. Loaded before i18n.js. The maps' hints are in i18n_story.js. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const WORDS = {
    "Treasure map": "Mapa skarbu", "You're on the spot": "Jesteś na miejscu", "You're on the road": "Jesteś w drodze", Near: "W pobliżu",
    Dig: "Kop", "Dig where the X says": "Kop tam, gdzie wskazuje X", "Go there": "Idź tam", "Walk to the X": "Idź do X",
    "Show map": "Pokaż mapę", "Read the map again": "Przeczytaj mapę jeszcze raz", "The X is near {place}.": "X jest w pobliżu: {place}.",
    "This is the spot on your treasure map. Dig here?": "To miejsce z twojej mapy skarbu. Kopać tutaj?",
    "Not now": "Nie teraz", Close: "Zamknij", "That treasure is already dug up.": "Ten skarb jest już wykopany.",
    // the buried chest
    "Open the chest": "Otwórz skrzynię", "Pick its lock": "Otwórz jej zamek wytrychem", "Pick the lock": "Otwórz zamek wytrychem",
    "Leave it": "Zostaw", "Buried treasure": "Zakopany skarb", "The buried chest": "Zakopana skrzynia", "Unbreakable pick": "Niezniszczalny wytrych",
    Novice: "Nowicjusz", Apprentice: "Uczeń", Adept: "Adept", Expert: "Ekspert", Master: "Mistrz",
    "Out of picks. Come back later.": "Wytrychy się skończyły. Wróć później.",
    "Your dug-up chest is still here, locked.": "Twoja wykopana skrzynia wciąż tu jest, zamknięta.",
    "The chest is already dug up. Its lock is waiting.": "Skrzynia jest już wykopana. Zamek czeka.",
    "Snap. The pick breaks.": "Trzask. Wytrych pęka.",
    "Your last pick snaps. The chest stays shut. Come back later and try again.": "Pęka ostatni wytrych. Skrzynia zostaje zamknięta. Wróć później i spróbuj jeszcze raz.",
    "Dig first.": "Najpierw wykop skrzynię.",
    // patch note b407
    "Treasure chests are locked": "Skrzynie ze skarbem są zamknięte",
    "Digging at a treasure map's X now uncovers a locked chest. Open it with the lockpicking mini-game (or Quick pick, if you turned the mini-game off).":
      "Kopanie w miejscu X z mapy skarbu odsłania teraz zamkniętą skrzynię. Otwierasz ją w minigrze z wytrychem (albo szybkim otwieraniem, jeśli wyłączysz minigrę).",
    "Better maps have tougher locks: maps I–II Novice, III–IV Apprentice, V Adept, VI–VII Expert, VIII Master. Your Lockpicking skill and lock perks help, and opening it trains Lockpicking.":
      "Lepsze mapy mają trudniejsze zamki: mapy I–II Nowicjusz, III–IV Uczeń, V Adept, VI–VII Ekspert, VIII Mistrz. Pomaga umiejętność Otwierania zamków i atuty do zamków, a otwarcie skrzyni ją trenuje.",
    "You get 3 picks a try. If they all snap, the chest stays dug up at the X and the map stays with you: come back in 10 minutes and try again.":
      "Masz 3 wytrychy na próbę. Jeśli wszystkie pękną, skrzynia zostaje wykopana przy X, a mapa zostaje u ciebie: wróć za 10 minut i spróbuj jeszcze raz.",
    // patch note
    "Tap the treasure X to dig": "Stuknij X na mapie skarbu, by kopać",
    "The red X of a treasure map on your world map can now be tapped. It opens a card with the map's name, its hint and how far away it is.":
      "Czerwony X z mapy skarbu na mapie świata da się teraz stuknąć. Otwiera kartę z nazwą mapy, jej wskazówką i odległością.",
    "Far away, the card has Go there, which walks you straight to the X (in a party, the leader still decides where you go). Standing on the X, it has Dig, which digs up the treasure right away. Show map reads the map's hint again.":
      "Z daleka karta ma przycisk Idź tam, który prowadzi cię prosto do X (w drużynie dalej decyduje przywódca). Gdy stoisz na X, ma przycisk Kop, który od razu wykopuje skarb. Pokaż mapę czyta jeszcze raz wskazówkę z mapy.",
    "When you arrive at the X, the game asks if you want to dig there.": "Gdy dotrzesz do X, gra zapyta, czy chcesz tam kopać.",
    "In the Journal, Show on map next to a treasure map now takes you to the X itself instead of the nearby town.":
      "W Dzienniku przycisk Pokaż na mapie przy mapie skarbu prowadzi teraz do samego X zamiast do pobliskiego miasta.",
  };
  for (const [k, v] of Object.entries(WORDS)) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v;
  I18N_EXTRA.pat.push([/^The X is near (.+)\.$/, (m) => `X jest w pobliżu: ${m[1]}.`],
    [/^Treasure map · (.+)$/, (m) => `Mapa skarbu · ${m[1]}`],
    [/^Treasure Map ([IVX]+)$/, (m) => `Mapa skarbu ${m[1]}`],
    [/^(Novice|Apprentice|Adept|Expert|Master) lock$/, (m) => `Zamek: ${{ Novice: "Nowicjusz", Apprentice: "Uczeń", Adept: "Adept", Expert: "Ekspert", Master: "Mistrz" }[m[1]]}`],
    [/^(\d+) picks?$/, (m) => { const n = +m[1], d = n % 10, h = n % 100; return `${n} ${n === 1 ? "wytrych" : d >= 2 && d <= 4 && (h < 12 || h > 14) ? "wytrychy" : "wytrychów"}`; }],
    [/^You're out of picks\. Come back in (\d+) min\.$/, (m) => `Wytrychy się skończyły. Wróć za ${m[1]} min.`],
    [/^You dig where the X says\. A chest, bound in iron\. (\w+) lock\.$/, (m) => `Kopiesz tam, gdzie wskazuje X. Skrzynia okuta żelazem. Zamek: ${{ Novice: "Nowicjusz", Apprentice: "Uczeń", Adept: "Adept", Expert: "Ekspert", Master: "Mistrz" }[m[1]] || m[1]}.`],
    [/^Click\. The lid creaks open\. Inside: (.+)\.$/, (m) => `Klik. Wieko skrzypi i się unosi. W środku: ${m[1]}.`]);
})();
