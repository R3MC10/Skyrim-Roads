/* i18n_comps.js: Polish for the new campaign's companions and conversations (companions.js, dialogue2.js). [OURS]
   The companions' own lines carry their Polish in compdata.js ({ en, pl }); this file is the screen and log words. */
(function () {
  if (typeof I18N === "undefined" || !I18N.add) return;
  I18N.add(null, {
    "Your leader is talking": "Twój przywódca rozmawia",
    "Your leader does the talking.": "Rozmowę prowadzi twój przywódca.",
    "Leave": "Odejdź",
    "Success": "Udało się",
    "Failed": "Nie udało się",
    "Talk": "Porozmawiaj",
    "{0} joins you.": "{0} dołącza do ciebie.",
    "{0} is already with you.": "{0} już jest z tobą.",
    "{0} is with you. Part ways with them first: only one companion at a time.": "{0} jest z tobą. Najpierw się rozstańcie: naraz może iść z tobą tylko jeden towarzysz.",
    "New quest: {0}.": "Nowe zadanie: {0}.",
    "{0} complete. {1} learned {2}": "{0}: ukończone. {1} uczy się: {2}",
    "and gave you {0}.": "i daje ci: {0}.",
    "Someone in {0}": "Ktoś w: {0}",
    "Talk to {0}": "Porozmawiaj: {0}",
    "{0}: {1}": "{0}: {1}",
  });
})();
