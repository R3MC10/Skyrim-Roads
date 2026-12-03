/* i18n_perks2x.js: Polish for the perk overhaul (perks2x.js): perk names (descriptions go straight into PERKDESC_PL
   from perks2x.js), the free reset card, style locks and the new fight lines. Loaded BEFORE i18n.js (like
   i18n_magic.js): exact lines → I18N_EXTRA.words, lines with numbers or names → I18N_EXTRA.pat. i18n_names_perks.js
   then files every perk name under its id. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const W = {
    ...(typeof PERKS2X !== "undefined" ? PERKS2X.PL_NAMES : {}),
    "The perk trees have grown": "Drzewka atutów urosły",
    "Every skill now has new perks and styles to pick from. Take all your perk points back for free, once, and build again. No shrine needed.": "Każda umiejętność ma teraz nowe atuty i style do wyboru. Odbierz wszystkie punkty atutów za darmo, jeden raz, i zbuduj postać od nowa. Kapliczka niepotrzebna.",
    "Free perk reset": "Darmowy reset atutów",
    "Nothing to take back.": "Nie ma czego odbierać.",
    "One style per tree.": "Jeden styl na drzewko.",
    "You follow {perk} already: one style per tree (a perk reset frees it).": "Podążasz już stylem {perk}: jeden styl na drzewko (reset atutów go zwalnia).",
    "The perk trees have grown: all {n} perk points are back to spend.": "Drzewka atutów urosły: wszystkie punkty atutów ({n}) wracają do wydania.",
    Momentum: "Rozpęd", Fury: "Szał", Grit: "Hart", "Guard dented": "Wgnieciona garda", Marked: "Oznaczony", Focus: "Skupienie",
    "Momentum: hits in a row hit harder. A blow on you resets it.": "Rozpęd: kolejne trafienia biją mocniej. Cios w ciebie go zeruje.",
    "Fury: every blow you take makes you hit harder. Cools on quiet turns.": "Szał: każdy przyjęty cios sprawia, że bijesz mocniej. Stygnie w spokojnych turach.",
    "Grit: every blow you take hardens you. Softens on quiet turns.": "Hart: każdy przyjęty cios cię hartuje. Słabnie w spokojnych turach.",
    "Focus: the same element again hits harder.": "Skupienie: ten sam żywioł raz za razem bije mocniej.",
    "Marked: your hits on it do more, for a few turns.": "Oznaczony: przez kilka tur twoje trafienia zadają mu więcej.",
    "Guard dented: its blows on you are weaker.": "Wgnieciona garda: jego ciosy w ciebie są słabsze.",
    marked: "oznaczony", "riposte ready": "riposta gotowa", "finished off": "dobity", "your shield staggers it": "twoja tarcza go ogłusza",
    "◇ style: one per tree": "◇ styl: jeden na drzewko",
  };
  for (const [k, v] of Object.entries(W)) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v;
  I18N_EXTRA.pat.push(
    [/^You follow (.+) already: one style per tree \(a perk reset frees it\)\.$/, (m) => `Podążasz już stylem ${typeof I18N !== "undefined" && I18N.tr ? I18N.tr(m[1]) || m[1] : m[1]}: jeden styl na drzewko (reset atutów go zwalnia).`],
    [/^The perk trees have grown: all (\d+) perk points are back to spend\.$/, (m) => `Drzewka atutów urosły: wszystkie punkty atutów (${m[1]}) wracają do wydania.`],
    [/^(.+) hesitates and lets the moment pass$/, (m) => `${m[1]} waha się i przepuszcza okazję`],
    [/^You parry (.+)'s blow · riposte ready$/, (m) => `Parujesz cios (${m[1]}) · riposta gotowa`],
    [/^(.+) strikes your mirror image, and it shatters$/, (m) => `${m[1]} trafia w twoje lustrzane odbicie, które pęka`],
    [/^guard dented \((\d)\)$/, (m) => `garda wgnieciona (${m[1]})`],
    [/^drinks (\d+)$/, (m) => `wypija ${m[1]}`],
    [/^drains (\d+) life$/, (m) => `wysysa ${m[1]} życia`],
    [/^spikes bite back (\d+)$/, (m) => `kolce oddają ${m[1]}`],
    [/^you bash back (\d+)$/, (m) => `oddajesz tarczą ${m[1]}`],
    [/^last stand: you rally \(\+(\d+)\)$/, (m) => `ostatni bastion: zbierasz się (+${m[1]})`],
    [/^the spell echoes \((\d+)\)$/, (m) => `czar odbija się echem (${m[1]})`],
    [/^your bond heals you (\d+)$/, (m) => `więź leczy cię o ${m[1]}`],
  );
})();
