/* i18n_dynmod.js: Polish for the dungeons mod (dyndun.js, roadtales.js): the torch, the perks and their descriptions.
   Everything else carries its own Polish (W(en, pl) / [en, pl] pairs). Loaded after i18n.js (calls I18N.add). */
(() => {
  if (typeof I18N === "undefined" || !I18N.add) return;
  const ITEMS = { Torch: "Pochodnia", "Pitch and rag on a stick. Lights a dark dungeon for one visit.": "Smoła i szmata na kiju. Oświetla ciemne podziemia na jedną wizytę." };
  if (typeof I18N_NAMES_PUT !== "undefined") { try { I18N_NAMES_PUT("item", { Torch: "Pochodnia" }, { src: typeof D !== "undefined" ? D.ITEMS : null }); } catch (e) { /* plain table below */ } }
  I18N.add(null, {
    ...ITEMS,
    "Delver's Luck": "Szczęście grotołaza", Lamplighter: "Latarnik", Wayfarer: "Wędrowiec",
    "In dungeons that change between visits you find 10/20% more gold, notice secret doors more easily, and a secret room is more often a vault. [OURS]":
      "W podziemiach, które zmieniają się między wizytami, znajdujesz o 10/20% więcej złota, łatwiej zauważasz ukryte drzwi, a ukryta komnata częściej okazuje się skarbcem. [NASZE]",
    "You never need a torch: pitch-dark dungeons are lit for you, so their traps and ambushes lose their edge. [OURS]":
      "Nigdy nie potrzebujesz pochodni: ciemne podziemia są dla ciebie oświetlone, więc ich pułapki i zasadzki tracą swój pazur. [NASZE]",
    "On the road, the checks in chance meetings are 5/10% easier, and travellers you helped give 15/30% more when you meet them again. [OURS]":
      "Na drodze próby w przypadkowych spotkaniach są o 5/10% łatwiejsze, a podróżni, którym pomogłeś, dają o 15/30% więcej, gdy spotkasz ich znowu. [NASZE]",
    "Finding the trigger: the pressure plate glints more often, sits lower, and you get one more wrong guess. In changing dungeons, hazards and traps hurt 25% less, you get past hazards more often and notice secret doors more easily. [OURS]":
      "Szukanie mechanizmu: płyta naciskowa częściej błyszczy, leży niżej i masz jedną pomyłkę więcej. W zmiennych podziemiach zagrożenia i pułapki ranią o 25% słabiej, częściej omijasz zagrożenia i łatwiej zauważasz ukryte drzwi. [NASZE]",
    "In changing dungeons, hazards and traps hurt 25% less, you get past hazards more often and notice secret doors more easily.":
      "W zmiennych podziemiach zagrożenia i pułapki ranią o 25% słabiej, częściej omijasz zagrożenia i łatwiej zauważasz ukryte drzwi.",
  });
})();
