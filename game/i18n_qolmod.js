/* i18n_qolmod.js: Polish for the QoL mod: pouches and bandoliers (pouches.js: names, descriptions, the forge group, the
   Strapwright perk) and the better map (mapqol.js carries its own Polish via W(en, pl); here the words ui.js and
   placepanel.js show: the pin note box, the pin panel's rows and buttons). Loaded after i18n.js (I18N.add / I18N.names). */
(() => {
  if (typeof I18N === "undefined" || !I18N.add) return;
  const NAMES = {
    qol_pouch_leather: "Skórzana sakiewka u pasa", qol_pouch_double: "Podwójna sakiewka u pasa", qol_pouch_travel: "Pas podróżnika",
    qol_band_hunter: "Bandolier myśliwego", qol_band_ranger: "Bandolier tropiciela",
  };
  if (I18N.names) I18N.names("item", NAMES);
  const EXACT = {};
  const BEST_PL = { belt: "Liczy się tylko twoja najlepsza sakiewka u pasa.", band: "Liczy się tylko twój najlepszy bandolier." };
  if (typeof POUCHES !== "undefined") for (const [id, [kind, c, , , en]] of Object.entries(POUCHES.LIST)) {
    EXACT[en] = NAMES[id];
    EXACT[POUCHES.descOf(id)] = `Nosisz to samo z siebie, kiedy jest w plecaku: udźwig +${c}. ${BEST_PL[kind]} Włóż do plecaka towarzysza, a jego plecak pomieści ${c} więcej.`;
  }
  Object.assign(EXACT, {
    "Pouches & bandoliers": "Sakiewki i bandoliery",
    Strapwright: "Rymarz",
    "The belt pouch and bandolier you wear hold half again as much, and so do the ones in your follower's backpack. [OURS]": "Sakiewka u pasa i bandolier, które nosisz, mieszczą o połowę więcej, tak samo te w plecaku twojego towarzysza. [OURS]",
    "The belt pouch and bandolier you wear hold half again as much, and so do the ones in your follower's backpack.": "Sakiewka u pasa i bandolier, które nosisz, mieszczą o połowę więcej, tak samo te w plecaku twojego towarzysza.",
    // the pin window (ui.js) and the pin / place panel (placepanel.js)
    "A short note (optional)": "Krótka notatka (opcjonalnie)", "Pin note": "Notatka pinezki",
    Note: "Notatka", "Edit note": "Zmień notatkę", "Add a note": "Dodaj notatkę", "A few words for later": "Kilka słów na później",
    "Map key and filters": "Legenda i filtry mapy",
  });
  I18N.add(null, EXACT);
})();
