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
    [/^Treasure Map ([IVX]+)$/, (m) => `Mapa skarbu ${m[1]}`]);
})();
