/* i18n_names_foes.js: Polish names of foes and their fight moves (foekit.js), and of the creatures. Most foe names are in
   i18n_foes.js (an older batch); this file adds what was missing and registers every foe for I18N.name("foe", name).
   Creatures keep the game's established words (olbrzym, skeever, błotny krab, wiedźmokruczyca). Loaded after i18n.js. */
(() => {
  if (typeof I18N === "undefined") return;
  const F = {
    // foe moves (foekit.js), shown over a foe's head and in the fight log
    "Raise shield": "Unosi tarczę", "Wind up": "Bierze zamach", "War cry": "Okrzyk wojenny", "Take aim": "Celuje", "Poison arrow": "Zatruta strzała",
    "Healing spell": "Czar leczenia", "Poisoned blade": "Zatrute ostrze", "Venom spit": "Plucie jadem", "Frost breath": "Mroźny oddech", "Drain life": "Wyssanie życia",
    "Healing potion": "Mikstura leczenia", Channel: "Skupia moc",
    // creature words alone (labels, bestiary)
    Giant: "Olbrzym", Giants: "Olbrzymy", Mudcrab: "Błotny krab", Mudcrabs: "Błotne kraby", Skeever: "Skeever", Skeevers: "Skeevery", Hagraven: "Wiedźmokruczyca",
    Slaughterfish: "Rzeźnicza ryba", Wolf: "Wilk", Wolves: "Wilki", Bear: "Niedźwiedź", Troll: "Troll", Draugr: "Draugr", Dragon: "Smok", Dragons: "Smoki",
  };
  I18N_NAMES_PUT("foe", F);
  // every foe the game names (encounters, the older foe list) under its own name, for I18N.name("foe", name)
  const m = {};
  const add = (n) => { if (n && !(n in m)) { const pl = (I18N.trLoad || I18N.tr)(n); if (pl) m[n] = pl; } };
  if (typeof D !== "undefined" && D.ENCOUNTERS) for (const e of D.ENCOUNTERS) add(e && e.name);
  if (typeof I18N_FOES !== "undefined") for (const k of Object.keys(I18N_FOES.NAMES || {})) add(k);
  if (typeof FOEKIT !== "undefined" && FOEKIT.MOVES) for (const mv of Object.values(FOEKIT.MOVES)) add(mv && (mv.label || mv.name));
  I18N.names("foe", m);
})();
