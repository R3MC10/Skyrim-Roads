/* i18n_names_misc.js: Polish names that don't fit the other name files: quest titles, recipes and crafting sets, festivals,
   follower tactics, races and factions, gods, fight roles. Loaded after i18n.js. */
(() => {
  if (typeof I18N === "undefined") return;
  // quest titles (quests.js)
  I18N_NAMES_PUT("quest", {
    "Boethiah's Calling": "Wezwanie Boethiah", Bromjunaar: "Bromjunaar", "Falion's Ritual": "Rytuał Faliona", Gorgon: "Gorgon", "Meridia's Beacon": "Latarnia Meridii",
    "Shagrol's Hammer": "Młot Shagrola", "Vile's Bargain": "Układ Vile'a", Whispers: "Szepty", Bthardamz: "Bthardamz", Largashbur: "Largashbur", Morvunskar: "Morvunskar",
  });
  // crafting sets and recipes (craftfair.js)
  I18N_NAMES_PUT("recipe", {
    "Ancient Nord Smithing": "Starożytne nordyckie kowalstwo", "Dragon Smithing": "Smocze kowalstwo", "Forsworn Crafts": "Rzemiosło Krzywoprzysięzców",
    "Skyforge Steel": "Stal z Podniebnej Kuźni",
  });
  // festivals and their rewards (worldevents.js, festivals.js)
  I18N_NAMES_PUT("event", {
    "Harvest's End": "Koniec Żniw", "Heart's Day": "Dzień Serca", "Second Planting": "Drugie Sianie", "The Merchants' Festival": "Święto Kupców",
    Frostwalker: "Mroźny wędrowiec", Reveler: "Biesiadnik",
  });
  // follower tactics (followerai.js), dungeon games, rumours, party traps
  I18N_NAMES_PUT("other", {
    Aggressive: "Agresywnie", Defensive: "Obronnie", Ranged: "Z dystansu", "Let them decide": "Niech sami zdecydują", "Dash through": "Przebiegnij",
    "Find the trigger": "Znajdź spust", "Someone's missing": "Ktoś zaginął", "Skaal creek": "Potok Skaalów", Imperials: "Cesarscy",
    "hurt, and their armour dented": "ranny, z wgniecionym pancerzem", "hurt, and their purse spilled": "ranny, z rozsypaną sakiewką",
    // fight roles (names.js): already Polish, listed so they are known
    Tarczownik: "Tarczownik", Siepacz: "Siepacz", Strzelec: "Strzelec", Czarownik: "Czarownik", Uzdrowiciel: "Uzdrowiciel", Nożownik: "Nożownik", Odrastacz: "Odrastacz", Dowódca: "Dowódca",
  });
  // races, factions, gods: official names win over older lines
  I18N_NAMES_PUT("race", {
    Nord: "Nord", Imperial: "Cesarski", Breton: "Bretończyk", Redguard: "Redgard", Altmer: "Altmer", Bosmer: "Bosmer", Dunmer: "Dunmer", Orc: "Ork",
    Khajiit: "Khajiit", Argonian: "Argonianin", "High Elf": "Wysoki elf", "Wood Elf": "Leśny elf", "Dark Elf": "Mroczny elf",
  }, { src: typeof D !== "undefined" ? D.RACES : null });
  I18N_NAMES_PUT("faction", {
    Stormcloaks: "Gromowładni", "Imperial Legion": "Legion Cesarski", "Aldmeri Dominion": "Dominium Aldmerów", Companions: "Towarzysze", "College of Winterhold": "Akademia w Zimowej Twierdzy",
    "Thieves Guild": "Gildia Złodziei", "Dark Brotherhood": "Mroczne Bractwo", Dawnguard: "Straż Świtu", Volkihar: "Volkihar", Greybeards: "Siwobrodzi", Blades: "Ostrza",
    "Bards College": "Kolegium Bardów",
  });
  I18N_NAMES_PUT("god", { Boethiah: "Boethiah", Hircine: "Hircyn" }, { force: true });
  // skills under their ids, with the official names (SKILLS in i18n.js)
  const sk = {}; for (const [en, pl] of Object.entries(I18N.SKILLS || {})) sk[en] = pl;
  I18N.names("skill", sk);
})();
