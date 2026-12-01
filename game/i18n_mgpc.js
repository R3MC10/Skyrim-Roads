/* i18n_mgpc.js: Polish for the PC fight mini-games (mg_pc.js: hints, key names, Settings → Fights → Mini-game
   controls) and their patch note. Loaded before i18n.js. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const WORDS = {
    // settings
    "Mini-game controls": "Sterowanie mini-gier", "Phone (touch)": "Telefon (dotyk)", "PC (mouse + keys)": "PC (mysz + klawisze)",
    // key caps
    "Left click": "Lewy przycisk", "Right click": "Prawy przycisk", Mouse: "Mysz", Space: "Spacja",
    // hints
    "Press each key on its beat: three quick ones": "Wciśnij każdy klawisz w rytm: trzy szybkie",
    "Press each key on its beat": "Wciśnij każdy klawisz w rytm",
    "Hold the left button and drag along the arc with the glint, let go at the end": "Przytrzymaj lewy przycisk i prowadź po łuku za błyskiem, puść na końcu",
    "Hold the right button (or Space) to wind up, let go at the top": "Przytrzymaj prawy przycisk (albo Spację), by się zamachnąć, puść na górze",
    "Press A or D (the way it swings) as the mace goes through the bottom": "Wciśnij A albo D (w stronę zamachu), gdy buława mija dół",
    "Hold the right button, let go in the gold, then left click on the mark": "Przytrzymaj prawy przycisk, puść na złotym, potem kliknij lewym na znaku",
    "Hold Space to charge, let go in the sweet spot (not too long!)": "Przytrzymaj Spację, by naładować, puść w dobrym miejscu (nie za długo!)",
    "Press F as the hammer hits the ring": "Wciśnij F, gdy młot uderza w pierścień",
    "Press W to thrust when the gap lines up": "Wciśnij W, by pchnąć, gdy szczelina się zrówna",
    "Aim with the mouse, hold the left button to draw, let go on the gold ring": "Celuj myszą, przytrzymaj lewy przycisk, by naciągnąć, puść na złotym kręgu",
    "Keep the mouse on the mark, click when the crosshair settles": "Trzymaj mysz na znaku, kliknij, gdy celownik się uspokoi",
    "Left or right click as each side lights up": "Kliknij lewym albo prawym, gdy zaświeci się dana strona",
    "Left click for the left orb, right click for the right, on the line": "Lewy przycisk dla lewej kuli, prawy dla prawej, na linii",
    "Left click, then right click, as each blade hits the line": "Lewy, potem prawy przycisk, gdy każde ostrze dotknie linii",
    "Press the arrow key for the side the arrow comes from, as it arrives": "Wciśnij strzałkę od strony, z której leci strzała, gdy doleci",
    "Press the arrow key for the side the claws come from": "Wciśnij strzałkę od strony, z której atakują pazury",
    "Press the arrow key for the side the spell comes from": "Wciśnij strzałkę od strony, z której leci czar",
    "Press the arrow key for the side the blow comes from": "Wciśnij strzałkę od strony, z której pada cios",
    "Press Shift to shove as the foe meets your shield": "Wciśnij Shift, by pchnąć, gdy wróg trafi na tarczę",
    "Press Space on every word": "Wciśnij Spację na każde słowo",
    "Press Space as the word glows, and again on its echo": "Wciśnij Spację, gdy słowo świeci, i znowu na jego echo",
    "Keep the mouse still, press E while the foe looks away": "Nie ruszaj myszą, wciśnij E, gdy wróg odwróci wzrok",
    "Press the number keys in order (or click the points)": "Wciskaj klawisze z cyframi po kolei (albo klikaj punkty)",
    "Hold Space (or the left button) and keep the mouse on the crystal": "Przytrzymaj Spację (albo lewy przycisk) i trzymaj mysz na krysztale",
    "Press 1, 2 or 3 to turn a piece until its spike meets a dot": "Wciskaj 1, 2 albo 3, by obracać kawałki, aż kolec trafi w kropkę",
    "Press 1 to 5 in order, then hold Space and let go on the gold ring": "Wciśnij od 1 do 5 po kolei, potem przytrzymaj Spację i puść na złotym kręgu",
    "Press the key on the mirror image of each glowing point": "Wciśnij klawisz na lustrzanym odbiciu każdego świecącego punktu",
  };
  for (const [k, v] of Object.entries(WORDS)) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v;
})();
