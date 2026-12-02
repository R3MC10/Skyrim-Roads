/* i18n_perks2x.js: Polish for the perk overhaul (perks2x.js): perk names (descriptions go straight into PERKDESC_PL
   from perks2x.js), the free reset card, style locks and the new fight lines. Loaded after i18n.js, before
   i18n_names_perks.js (which then files every perk name under its id). */
(() => {
  if (typeof I18N === "undefined" || typeof PERKS2X === "undefined") return;
  I18N.add({
    "You follow {perk} already: one style per tree (a perk reset frees it).": "Podążasz już stylem {perk}: jeden styl na drzewko (reset atutów go zwalnia).",
    "The perk trees have grown: all {n} perk points are back to spend.": "Drzewka atutów urosły: wszystkie {n} punkty atutów wracają do wydania.",
    "{foe} hesitates and lets the moment pass": "{foe} waha się i przepuszcza okazję",
    "You parry {foe}'s blow · riposte ready": "Parujesz cios: {foe} · riposta gotowa",
    "{foe} strikes your mirror image, and it shatters": "{foe} trafia w twoje lustrzane odbicie, które pęka",
  }, {
    ...PERKS2X.PL_NAMES,
    "The perk trees have grown": "Drzewka atutów urosły",
    "Every skill now has new perks and styles to pick from. Take all your perk points back for free, once, and build again. No shrine needed.": "Każda umiejętność ma teraz nowe atuty i style do wyboru. Odbierz wszystkie punkty atutów za darmo, jeden raz, i zbuduj postać od nowa. Kapliczka niepotrzebna.",
    "Free perk reset": "Darmowy reset atutów",
    "Nothing to take back.": "Nie ma czego odbierać.",
    "One style per tree.": "Jeden styl na drzewko.",
    "Momentum": "Rozpęd", "Fury": "Szał", "Grit": "Hart", "Guard dented": "Wgnieciona garda", "Marked": "Oznaczony", "Focus": "Skupienie",
    "marked": "oznaczony", "riposte ready": "riposta gotowa", "finished off": "dobity",
    "your shield staggers it": "twoja tarcza go ogłusza",
  }, [
    [/^guard dented \((\d)\)$/, (m) => `garda wgnieciona (${m[1]})`],
    [/^drinks (\d+)$/, (m) => `wypija ${m[1]}`],
    [/^drains (\d+) life$/, (m) => `wysysa ${m[1]} życia`],
    [/^spikes bite back (\d+)$/, (m) => `kolce oddają ${m[1]}`],
    [/^you bash back (\d+)$/, (m) => `oddajesz tarczą ${m[1]}`],
    [/^last stand: you rally \(\+(\d+)\)$/, (m) => `ostatni bastion: zbierasz się (+${m[1]})`],
    [/^the spell echoes \((\d+)\)$/, (m) => `czar odbija się echem (${m[1]})`],
    [/^your bond heals you (\d+)$/, (m) => `więź leczy cię o ${m[1]}`],
    [/^\+(\d+) stamina$/, (m) => `+${m[1]} Wytrzymałości`],
  ]);
})();
