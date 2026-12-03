/* i18n_qatext.js: Polish for lines a player still saw in English on the released build (QA text pass, 3 Dec 2026):
   the perk tree zoom buttons, the paper doll's slot sheet, world event progress, hunting grounds, "from <town>" under a
   follower, enchanted gear with the newer enchantments, ticks after item names and a few more.
   Loaded after i18n_plfinal.js, so its exact lines win (I18N.add). Checked by tests/test_qatext.js. */
(() => {
  if (typeof I18N === "undefined") return;
  const W = {
    // perk tree (skyui.js): the zoom buttons' labels, read out and shown on long-press
    "Zoom the stars": "Przybliżanie gwiazd", "Zoom out": "Oddal", "Zoom in": "Przybliż", "Show the whole tree": "Pokaż całe drzewko",
    // paper doll slot sheet (dollart.js)
    "Tap one to put it on.": "Stuknij, żeby założyć.", "Nothing in this slot.": "Nic tu nie masz.", "Nothing here.": "Nic tu nie ma.",
    "Take it off": "Zdejmij", "(second hand)": "(druga ręka)", "(first hand)": "(pierwsza ręka)", "No enchantment yet": "Jeszcze bez zaklęcia",
    "You have nothing for this slot. Blacksmiths and the forge can help.": "Nie masz nic na to miejsce. Pomogą kowale i kuźnia.",
    "You can wear one amulet and two rings. Their magic is what counts: enchant plain ones at an arcane enchanter.":
      "Możesz nosić jeden amulet i dwa pierścienie. Liczy się ich magia: zwykłe zaklnij przy magicznym zaklinaczu.",
    // the town page (fishhunt.js puts the hunting grounds into the Area tab)
    "Hunting grounds": "Tereny łowieckie", " Hunting grounds": " Tereny łowieckie",
  };
  const P = [
    ["Wearing {item} ({n} armor).", "Masz na sobie: {item} ({n} pancerza)."],
    ["Wearing {item} ({n} damage).", "W ręku: {item} ({n} obrażeń)."],
    ["Wearing {item}.", "Masz na sobie: {item}."],
    ["Your {item} needs both hands: it comes off if you put on a shield.", "{item} wymaga obu rąk: zdejmiesz to, jeśli założysz tarczę."],
    ["{item} ✓", "{item} ✓"],
    // world events (worldevents.js): the dragon flight's progress line
    ["{n}/{m} dragons down", "Strącone smoki: {n}/{m}"],
    ["{n}/{m} dragons down · {k} hunting", "Strącone smoki: {n}/{m} · polujących: {k}"],
    ["{what} · in {n} days", "{what} · za {n} {n:pl:dzień|dni|dni}"], ["{what} · in {n} day", "{what} · za {n} dzień"],
    // a follower's card (tooltip.js): "Follower · from Whiterun"
    ["from {place}", "z {place}"],
    ["Follower · from {place}", "Towarzysz · z {place}"],
  ];
  /* enchanted gear (enchants2.js): "<item> of <suffix>" with the newer enchantments → "<przedmiot> <dopełniacz>" */
  const OF = {
    Storms: "burz", Bloodthirst: "żądzy krwi", Numbing: "odrętwienia", Wildfire: "pożogi", "the Wyrm": "pogromcy smoków", Banishing: "wygnania",
    Thunder: "gromu", Reaping: "żniwa", Sundering: "skruszenia", Silence: "ciszy", Echoes: "echa", Venom: "jadu",
    Thorns: "cierni", "the Last Ward": "ostatniej osłony", Fortune: "fortuny", "the Mana Shield": "magicznej tarczy", Swiftness: "chyżości",
    Dragonward: "smoczej osłony", "the Gravewarden": "strażnika grobów", "the Executioner": "kata", "the Huntsman": "łowcy", "the Ambush": "zasadzki",
  };
  for (const [en, pl] of Object.entries(OF)) P.push([`{item} of ${en}`, `{item} ${pl}`]);
  I18N.add(null, W, P);
  if (typeof globalThis !== "undefined") globalThis.I18N_QATEXT = { W, P, OF };
})();
