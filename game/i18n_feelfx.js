/* i18n_feelfx.js: Polish for the feel pass (feelfx.js quest banners and level-up flourish, musicdir.js sound settings).
   Loaded before i18n.js; exact lines go in I18N_EXTRA.words (merged into I18N.PL). */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  Object.assign(I18N_EXTRA.words, {
    // (the banner labels "Quest started", "Objective" … and "Choose what grows" are in i18n_stables.js / i18n_levelup.js)
    "Music in fights": "Muzyka w walkach", "Music in towns and inns": "Muzyka w miastach i karczmach", "Music on the road": "Muzyka w drodze",
    "Music in dungeons": "Muzyka w podziemiach", "Quiet between songs": "Cisza między utworami", "Voices (hums and grunts)": "Głosy (mruczenie i stękanie)",
  });
})();
