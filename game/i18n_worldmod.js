/* i18n_worldmod.js: Polish for the world mod's shared lines (the "Districts" group on the town board and scene).
   The districts themselves (towndistricts.js) and the light (daylight.js) carry their Polish next to the English.
   Loaded after i18n_story.js and before i18n.js; adds to I18N_STORY.ex (never replaces a line that's already translated). */
(() => {
  if (typeof I18N_STORY === "undefined") return;
  const PL = { "Districts": "Dzielnice" };
  for (const [k, v] of Object.entries(PL)) if (I18N_STORY.ex[k] == null) I18N_STORY.ex[k] = v;
})();
