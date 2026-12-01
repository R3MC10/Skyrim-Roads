/* i18n_names_npcs.js: Polish titles of people. Personal names stay as they are (Balgruuf, Lydia, Mother Crowe…); titles are
   translated, with the place in the right case: "Jarl of Whiterun" → "Jarl Białej Grani". Loaded after i18n.js. */
(() => {
  if (typeof I18N === "undefined") return;
  // names that stay as they are (dragon priests, people, pets): listed so the audit knows they are kept on purpose
  const KEEP = ["Hevnoraak", "Krosis", "Morokei", "Nahkriin", "Otar", "Rahgot", "Vokun", "Volsung", "Meeko", "Mother Crowe", "Konahrik"];
  const N = {};
  for (const k of KEEP) N[k] = k;
  Object.assign(N, {
    "Sung in the halls": "Śpiewany w halach",
    // titles alone
    Jarl: "Jarl", Steward: "Zarządca", "Court Wizard": "Nadworny mag", Housecarl: "Huskarl", Thane: "Tan", "Captain of the Northern Maiden": "Kapitan Północnej Panny",
  });
  I18N_NAMES_PUT("npc", N);
  // titles built in code (npcart.js, holds.js…): the hold goes in the genitive
  I18N.pats([
    ["Jarl of {hold}", "Jarl {hold:gen}"], ["Steward of {hold}", "Zarządca {hold:gen}"], ["Guard of {hold}", "Strażnik {hold:gen}"],
    ["Hero of {hold}", "Bohater {hold:gen}"], ["Hero of {hold}! It's an honour.", "Bohater {hold:gen}! To zaszczyt."],
    ["Court Wizard of {hold}", "Nadworny mag {hold:gen}"], ["Thane of {hold}", "Tan {hold:gen}"], ["Housecarl of {hold}", "Huskarl {hold:gen}"],
    ["{who}, Jarl of {hold}", "{who}, jarl {hold:gen}"], ["{who}, Steward of {hold}", "{who}, zarządca {hold:gen}"],
  ]);
})();
