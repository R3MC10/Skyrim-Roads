/* i18n_homesmod.js: Polish for the homes mod (homesmod.js): the four perks, and the homestead's new rooms (Bedroom,
   Stable) and Comfort tab, which homestead.js shows in English. Dynamic lines in homesmod.js carry their own Polish
   (W(en, pl)). Loaded right after i18n.js (calls I18N.add). */
(() => {
  if (typeof I18N === "undefined" || !I18N.add) return;
  const PERKS = {
    Joiner: "Cieśla domowy", Homemaker: "Gospodarz", Landlord: "Właściciel czynszowy", "Barn Raiser": "Budowniczy stodół",
    "Your cabin, rooms, decor and land grants cost 20% less gold and materials. [OURS]":
      "Twoja chata, pokoje, wystrój i nadania ziemi kosztują o 20% mniej złota i materiałów. [NASZE]",
    "Your homes feel 25% cosier: every point of Comfort counts a quarter more. [OURS]":
      "Twoje domy są o 25% przytulniejsze: każdy punkt Wygody liczy się o ćwierć więcej. [NASZE]",
    "Your stewards work without a wage, and the rents they collect are 25% higher. [OURS]":
      "Twoi rządcy pracują bez pensji, a czynsze, które zbierają, są o 25% wyższe. [NASZE]",
    "Materials and gold you chip in for a friend's home count a quarter more. [OURS]":
      "Materiały i złoto, które dokładasz do domu przyjaciela, liczą się o ćwierć więcej. [NASZE]",
  };
  const LINES = {
    Bedroom: "Sypialnia", Stable: "Stajnia", Comfort: "Wygoda",
    "A real bed under thick furs, away from the hall. Sleeping here heals every injury, and Well Rested is 5% stronger and lasts half again as long.":
      "Prawdziwe łóżko pod grubymi futrami, z dala od sali. Sen tutaj leczy wszystkie rany, a Wypoczęcie jest o 5% silniejsze i trwa o połowę dłużej.",
    "A stall and a hay loft. Your horse is back on its feet and at full health when you sleep here, and grooming it here is free once a day.":
      "Boks i stryszek na siano. Gdy tu śpisz, koń wstaje na nogi i wraca do pełni zdrowia, a raz dziennie oporządzisz go tu za darmo.",
    "Built the bedroom": "Zbudowano sypialnię", "Built the stable": "Zbudowano stajnię",
  };
  I18N.add(null, { ...PERKS, ...LINES });
})();
