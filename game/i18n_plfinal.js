/* i18n_plfinal.js: Polish for lines a new player still saw in English on the real (bundled, campaign) build.
   Loaded after i18n.js and every other i18n file, so its exact lines win (I18N.add). Found by STRICT=1 tests/i18n_audit_ui.py. */
(() => {
  if (typeof I18N === "undefined") return;
  const W = {
    "taken": "wzięty",
  };
  // perk tooltips: "Two-Handed perk · rank 0/5"
  try { for (const sk of Object.keys(PERKS.TREES)) W[`${sk} perk`] = `Atut: ${I18N.t(sk)}`; } catch (e) { /* no perk trees */ }
  I18N.add(null, W);
})();
