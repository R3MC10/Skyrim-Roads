/* worldnames_magic.js: OUR OWN NAMES for all magic: spells, the schools, shouts and their words, magic perks, spell tomes.
   [OURS] Remigiusz, 3 Dec 2026: "Magic and spells should also have new original names." Same spells, same effects, same ids
   (saves, perks, hotbars and network messages keep the old ids); only the names change, in English and Polish.
   Like the rest of NAMES2 they show only with the new campaign on (CAMPAIGN2).
   Two ways in:
     - spellnames.js renames the DATA (spell, perk and shout names, tome titles) and gives every new name its Polish, so the
       spellbook, shops, tooltips, fight log and perk trees show the new names straight away;
     - the rows below that are not "g" also go into the screen rename layer (WORLDNAMES_DATA → worldnames.js), so an old name
       left inside any sentence (help, books, perk text, patch notes, other players on an older build) is swapped too.
       "g" (generic) rows are plain words that also mean something else in the game (Fear, Calm, Healing, Mark, Recall,
       Courage…): those are renamed only in the data, never in free text.
   Row: [id, old English, new English, new Polish, old Polish (nominative; "-" = don't swap the Polish word on screen), note, flags]
   Polish names: sentence case, like the game's other spell names. NAMES2.md lists them (node tests/make_names2.js). */
var MAGICNAMES = (() => {
  const SPELL = [
    // ---- Elementalism (was Destruction)
    ["flames", "Flames", "Emberstream", "Strumień żaru", "Płomienie", "a jet of fire from the palm", "g"],
    ["frostbite", "Frostbite", "Rime Breath", "Szronowy dech", "Odmrożenie", "a stream of biting cold", "g"],
    ["sparks", "Sparks", "Crackling Hands", "Trzeszczące dłonie", "Iskry", "a spray of sparks between the fingers", "g"],
    ["firebolt", "Firebolt", "Cinder Bolt", "Żarowy pocisk", "Ognisty pocisk", "a thrown bolt of fire"],
    ["ice_spike", "Ice Spike", "Rime Shard", "Szronowy odłamek", "Lodowy kolec", "a shard of ice"],
    ["lightning_bolt", "Lightning Bolt", "Skybolt", "Grot nieba", "-", "a single bolt of lightning"],
    ["fireball", "Fireball", "Blazing Orb", "Płonąca kula", "Kula ognista", "a ball of fire that bursts"],
    ["chain_lightning", "Chain Lightning", "Leaping Storm", "Skacząca burza", "Wyładowanie łańcuchowe", "lightning that jumps from foe to foe"],
    ["ice_storm", "Ice Storm", "Rime Gale", "Szronowa wichura", "Lodowa burza", "a rolling cloud of frost"],
    ["incinerate", "Incinerate", "Pyreflash", "Błysk stosu", "-", "a white-hot blast"],
    ["icy_spear", "Icy Spear", "Frost Javelin", "Mroźny oszczep", "Lodowa włócznia", "a thrown spear of ice"],
    ["thunderbolt", "Thunderbolt", "Sky Hammer", "Młot nieba", "-", "a huge strike of lightning"],
    ["fire_rune", "Fire Rune", "Ember Rune", "Runa żaru", "Runa ognia", "a trap of fire on the ground"],
    ["frost_rune", "Frost Rune", "Rime Rune", "Runa szronu", "Runa mrozu", "a trap of frost on the ground"],
    ["lightning_rune", "Lightning Rune", "Storm Rune", "Runa burzy", "Runa błyskawicy", "a trap of lightning on the ground"],
    ["flame_cloak", "Flame Cloak", "Blazing Shroud", "Płonący całun", "Płaszcz płomieni", "fire around you burns whoever comes close"],
    ["frost_cloak", "Frost Cloak", "Rime Shroud", "Szronowy całun", "Płaszcz mrozu", "frost around you"],
    ["lightning_cloak", "Lightning Cloak", "Storm Shroud", "Burzowy całun", "Płaszcz błyskawic", "lightning around you"],
    ["wall_of_flames", "Wall of Flames", "Ember Rampart", "Wał żaru", "Ściana płomieni", "a burning line on the ground"],
    ["wall_of_frost", "Wall of Frost", "Rime Rampart", "Wał szronu", "Ściana mrozu", "a freezing line on the ground"],
    ["wall_of_storms", "Wall of Storms", "Storm Rampart", "Wał burzy", "Ściana burzy", "a crackling line on the ground"],
    ["fire_storm", "Fire Storm", "Ember Tempest", "Żarowa nawałnica", "Burza ognista", "a blast of fire all around"],
    ["blizzard", "Blizzard", "Whiteout", "Biała zawierucha", "Zamieć", "a storm of ice over every foe", "g"],
    ["lightning_storm", "Lightning Storm", "Thousand Bolts", "Tysiąc gromów", "Burza z piorunami", "a beam of lightning that never stops"],
    // ---- Mending (was Restoration)
    ["sun_fire", "Sun Fire", "Dayflare", "Dzienny rozbłysk", "Słoneczny ogień", "sunlight that burns the dead and the blood-drinkers"],
    ["healing", "Healing", "Mending Hand", "Kojąca dłoń", "Leczenie", "heals you", "g"],
    ["fast_healing", "Fast Healing", "Quick Mend", "Szybkie opatrzenie", "Szybkie leczenie", "heals you quickly"],
    ["close_wounds", "Close Wounds", "Knit Flesh", "Zrastanie ran", "Zasklepienie ran", "heals you a lot"],
    ["stendarrs_aura", "Stendarr's Aura", "Burning Halo", "Płonąca aureola", "Aura Stendarra", "light around you that burns the dead"],
    ["lesser_ward", "Lesser Ward", "Glimmer Shield", "Migotliwa tarcza", "Mniejsza ochrona", "a small shield of light against spells"],
    ["steadfast_ward", "Steadfast Ward", "Bright Shield", "Jasna tarcza", "Niezłomna ochrona", "a shield of light against spells"],
    ["greater_ward", "Greater Ward", "Radiant Shield", "Promienna tarcza", "Większa ochrona", "a big shield of light against spells"],
    ["turn_lesser_undead", "Turn Lesser Undead", "Lesser Grave Rebuke", "Słabsze zgromienie umarłych", "Odpędzanie mniejszych nieumarłych", "weak dead flee"],
    ["turn_undead", "Turn Undead", "Grave Rebuke", "Zgromienie umarłych", "Odpędzanie nieumarłych", "the dead flee"],
    ["repel_undead", "Repel Undead", "Grave Banishing", "Wygnanie umarłych", "Odrzucanie nieumarłych", "even strong dead flee"],
    ["grand_healing", "Grand Healing", "Great Mending", "Wielkie uzdrowienie", "Potężne leczenie", "heals you and everyone near"],
    ["guardian_circle", "Guardian Circle", "Hearth Ring", "Krąg ogniska", "Krąg strażniczy", "a ring of warmth that heals every turn"],
    ["healing_hands", "Healing Hands", "Warm Palms", "Ciepłe dłonie", "Uzdrawiający dotyk", "heals a friend"],
    ["heal_other", "Heal Other", "Kindred Balm", "Balsam druha", "Uzdrowienie przyjaciela", "heals a friend more"],
    ["grand_heal_other", "Grand Heal Other", "Greater Kindred Balm", "Większy balsam druha", "Potężne uzdrowienie przyjaciela", "heals a friend a lot"],
    ["circle_of_protection", "Circle of Protection", "Warding Ring", "Krąg odpędzenia", "Krąg ochronny", "a ring the dead won't cross"],
    ["vampires_bane", "Vampire's Bane", "Sunwrath", "Gniew słońca", "Zguba wampirów", "sunlight that burns blood-drinkers"],
    ["bane_of_the_undead", "Bane of the Undead", "Gravefire", "Ogień grobów", "Zguba nieumarłych", "a holy fire that sets the dead ablaze"],
    // ---- Shaping (was Alteration)
    ["oakflesh", "Oakflesh", "Birch Hide", "Brzozowa skóra", "Dębowe ciało", "skin as tough as bark"],
    ["stoneflesh", "Stoneflesh", "Flint Hide", "Krzemienna skóra", "Kamienne ciało", "skin as hard as flint"],
    ["ironflesh", "Ironflesh", "Bronze Hide", "Brązowa skóra", "Żelazne ciało", "skin as hard as bronze"],
    ["ebonyflesh", "Ebonyflesh", "Obsidian Hide", "Obsydianowa skóra", "Ebonowe ciało", "skin as hard as black glass"],
    ["dragonhide", "Dragonhide", "Wyrmscale", "Łuska żmija", "Smocza łuska", "skin like a wyrm's scales"],
    ["candlelight", "Candlelight", "Wisplight", "Ogniste światełko", "Płomień świecy", "a small floating light"],
    ["magelight", "Magelight", "Starlamp", "Gwiezdna lampa", "Magiczne światło", "a bright orb over your head"],
    ["transmute", "Transmute Mineral Ore", "Ore Turning", "Przekucie rudy", "Transmutacja", "turns iron ore to silver and silver to gold"],
    ["paralyze", "Paralyze", "Stillbind", "Bezruch", "Paraliż", "the foe can't move", "g"],
    ["mass_paralysis", "Mass Paralysis", "Great Stillbind", "Wielki bezruch", "Grupowy paraliż", "no foe can move"],
    ["telekinesis", "Telekinesis", "Unseen Hands", "Niewidzialne dłonie", "Telekineza", "heavy things float along beside you"],
    ["equilibrium", "Equilibrium", "Blood Tap", "Upust krwi", "-", "trade your health for magicka"],
    ["waterbreathing", "Waterbreathing", "Seal's Blood", "Krew foki", "Oddychanie pod wodą", "cold water can't chill you", "g"],
    // ---- Summoning (was Conjuration)
    ["conjure_familiar", "Conjure Familiar", "Call Spirit Wolf", "Wezwanie widmowego wilka", "Przywołanie chowańca", "a ghostly wolf fights for you"],
    ["flaming_familiar", "Flaming Familiar", "Call Ember Wolf", "Wezwanie żarowego wilka", "Płonący chowaniec", "a burning wolf that bursts"],
    ["flame_atronach", "Conjure Flame Atronach", "Call Flame Wrathbound", "Wezwanie ognistego gniewca", "Przywołanie atronacha ognia", "a body of fire fights for you"],
    ["frost_atronach", "Conjure Frost Atronach", "Call Frost Wrathbound", "Wezwanie mroźnego gniewca", "Przywołanie atronacha mrozu", "a body of ice fights for you"],
    ["storm_atronach", "Conjure Storm Atronach", "Call Storm Wrathbound", "Wezwanie burzowego gniewca", "Przywołanie atronacha burzy", "a body of storm fights for you"],
    ["dremora_lord", "Conjure Dremora Lord", "Call Vharkin Lord", "Wezwanie władcy vharkinów", "Przywołanie władcy dremor", "an armoured lord of the Abyss fights for you"],
    ["spectral_archer", "Conjure Spectral Archer", "Call Barrow Bowman", "Wezwanie łucznika z kurhanu", "Przywołanie widmowego łucznika", "a ghost archer shoots for you"],
    ["seeker", "Conjure Seeker", "Call Watcher", "Wezwanie Patrzącego", "Przywołanie poszukiwacza", "a floating thing of eyes and ink fights for you"],
    ["bound_sword", "Bound Sword", "Wraith Sword", "Widmowy miecz", "Spętany miecz", "a ghostly sword in your hand"],
    ["bound_battleaxe", "Bound Battleaxe", "Wraith Axe", "Widmowy topór", "Spętany topór bojowy", "a ghostly battleaxe"],
    ["bound_bow", "Bound Bow", "Wraith Bow", "Widmowy łuk", "Spętany łuk", "a ghostly bow"],
    ["bound_dagger", "Bound Dagger", "Wraith Knife", "Widmowy nóż", "Spętany sztylet", "a ghostly dagger"],
    ["bound_arms", "Bound Arms", "Wraith Arms", "Widmowy oręż", "Spętany oręż", "ghostly weapons for the whole party"],
    ["raise_zombie", "Raise Zombie", "Wake the Dead", "Zbudzenie zmarłego", "Wskrzeszenie zombie", "a weak corpse fights for you"],
    ["reanimate_corpse", "Reanimate Corpse", "Raise the Fallen", "Powstanie poległego", "Ożywienie zwłok", "a corpse fights for you"],
    ["revenant", "Revenant", "Grave Walker", "Kroczący z grobu", "Ożywieniec", "a strong corpse fights for you"],
    ["dread_zombie", "Dread Zombie", "Dread Walker", "Straszliwy kroczący", "Straszliwy zombie", "a very strong corpse fights for you"],
    ["dead_thrall", "Dead Thrall", "Grave Servant", "Sługa z grobu", "Martwy sługa", "a corpse that serves you for good"],
    ["banish_daedra", "Banish Daedra", "Abyss Banishing", "Wygnanie bezdeńca", "Wypędzenie daedry", "sends a being of the Abyss back"],
    ["command_daedra", "Command Daedra", "Abyss Leash", "Smycz Bezdeni", "Kontrola nad daedrą", "a being of the Abyss fights for you"],
    // ---- Soulcraft (was Mysticism)
    ["soul_trap", "Soul Trap", "Soul Snare", "Sidła duszy", "Pułapka duszy,Pułapka dusz,Pułapkę dusz,Pułapkę duszy", "a foe's soul goes into a soul gem when it dies"],
    ["detect_life", "Detect Life", "Heartsense", "Wyczucie serc", "Wykrycie życia", "feel the living near you"],
    ["detect_dead", "Detect Dead", "Gravesense", "Wyczucie grobów", "Wykrycie śmierci", "feel the dead near you"],
    ["dispel", "Dispel", "Unweave", "Rozsupłanie", "Rozproszenie", "takes magic off you", "g"],
    ["mark", "Mark", "Waystone", "Kamień drogi", "Znak", "remember this place", "g"],
    ["recall", "Recall", "Waystone Return", "Powrót do kamienia", "Odwołaj", "go back to the remembered place", "g"],
    ["spell_absorb", "Spell Absorption", "Spellthirst", "Pragnienie czarów", "Pochłanianie zaklęć", "spells cast at you feed your magicka"],
    ["absorb_magicka", "Absorb Magicka", "Mana Leech", "Pijawka many", "Pochłonięcie magii", "drinks a foe's magicka"],
    ["reflect_spell", "Reflect Spell", "Spell Mirror", "Lustro czarów", "Odbicie zaklęcia", "throws a spell back at its caster"],
    ["divine_intervention", "Divine Intervention", "Temple Call", "Wezwanie świątyni", "Boska interwencja", "takes you to the nearest temple"],
    // ---- Glamour (was Illusion)
    ["clairvoyance", "Clairvoyance", "Pathsight", "Widzenie ścieżki", "Jasnowidzenie", "a glowing trail to your goal"],
    ["courage", "Courage", "Steel Heart", "Stalowe serce", "Odwaga", "a friend fights harder", "g"],
    ["rally", "Rally", "Bold Hearts", "Śmiałe serca", "Okrzyk", "your friends fight harder", "g"],
    ["call_to_arms", "Call to Arms", "Warhorn Call", "Zew rogu wojennego", "Wezwanie do walki", "your whole side fights much harder"],
    ["fury", "Fury", "Red Rage", "Czerwony gniew", "Furia", "a foe attacks anyone near", "g"],
    ["frenzy", "Frenzy", "Blood Madness", "Krwawe szaleństwo", "Szał", "foes attack anyone near", "g"],
    ["mayhem", "Mayhem", "Bedlam", "Obłęd", "-", "every foe attacks anyone near"],
    ["calm", "Calm", "Hush", "Uciszenie", "Spokój", "a foe stops fighting", "g"],
    ["pacify", "Pacify", "Lull", "Ukojenie", "Uspokojenie", "a stronger foe stops fighting"],
    ["harmony", "Harmony", "Great Hush", "Wielka cisza", "-", "every foe stops fighting"],
    ["fear", "Fear", "Fright", "Popłoch", "Strach", "a foe runs away", "g"],
    ["rout", "Rout", "Scatter", "Rozpierzchnięcie", "Rozgromienie", "a stronger foe runs away"],
    ["hysteria", "Hysteria", "Blind Panic", "Ślepa panika", "-", "every foe runs away"],
    ["muffle", "Muffle", "Soft Step", "Cichy krok", "Wyciszenie", "your steps go quiet", "g"],
    ["invisibility", "Invisibility", "Fade from Sight", "Zniknięcie z oczu", "Niewidzialność", "no one can see you for a while", "g"],
  ];
  /* the schools are skills: keys never change ("Destruction" stays in saves and code), only the shown name */
  const SCHOOL = [
    ["Destruction", "Destruction", "Elementalism", "Magia żywiołów|Magii żywiołów|Magii żywiołów|Magię żywiołów|Magią żywiołów|Magii żywiołów",
      "Zniszczenie|Zniszczenia|Zniszczeniu|Zniszczenie|Zniszczeniem|Zniszczeniu", "fire, frost and lightning"],
    ["Restoration", "Restoration", "Mending", "Uzdrawianie|Uzdrawiania|Uzdrawianiu|Uzdrawianie|Uzdrawianiem|Uzdrawianiu",
      "Przywracanie,Przywrócenie|Przywracania,Przywrócenia|Przywracaniu,Przywróceniu|Przywracanie,Przywrócenie|Przywracaniem,Przywróceniem|Przywracaniu,Przywróceniu", "healing, wards and light against the dead"],
    ["Alteration", "Alteration", "Shaping", "Kształtowanie|Kształtowania|Kształtowaniu|Kształtowanie|Kształtowaniem|Kształtowaniu",
      "Przemiana|Przemiany|Przemianie|Przemianę|Przemianą|Przemianie", "stone skin, light, holding foes still"],
    ["Conjuration", "Conjuration", "Summoning", "Przyzywanie|Przyzywania|Przyzywaniu|Przyzywanie|Przyzywaniem|Przyzywaniu",
      "Przywołanie|Przywołania|Przywołaniu|Przywołanie|Przywołaniem|Przywołaniu", "calling allies, ghost weapons, raising the dead"],
    ["Illusion", "Illusion", "Glamour", "Mamienie|Mamienia|Mamieniu|Mamienie|Mamieniem|Mamieniu",
      "Iluzja|Iluzji|Iluzji|Iluzję|Iluzją|Iluzji", "fear, calm, rage and courage in other minds ('mamić' = to beguile)"],
    ["Mysticism", "Mysticism", "Soulcraft", "Sztuka dusz|Sztuki dusz|Sztuce dusz|Sztukę dusz|Sztuką dusz|Sztuce dusz",
      "Mistycyzm|Mistycyzmu|Mistycyzmowi|Mistycyzm|Mistycyzmem|Mistycyzmie", "souls, the unseen, taking magic apart"],
  ];
  /* the shouts (retired in the new story, still listed in the codex) and their three words each */
  const SHOUT = [
    ["unrelenting_force", "Unrelenting Force", "Thunder Shove", "Gromowe pchnięcie", "Nieustępliwa siła", "HRAM VEL TOR"],
    ["fire_breath", "Fire Breath", "Ember Roar", "Żarowy ryk", "Ognisty oddech", "KAEL BRAN ESK"],
    ["frost_breath", "Frost Breath", "Rime Roar", "Szronowy ryk", "Mroźny oddech", "ISK VORN HALE"],
    ["ice_form", "Ice Form", "Frozen Hold", "Lodowy uścisk", "Lodowa postać", "KRYS ODD MAR"],
    ["become_ethereal", "Become Ethereal", "Mist Body", "Mgliste ciało", "Eteryczność", "SVEI NEB ULM"],
    ["disarm", "Disarm", "Blunting Cry", "Stępiający krzyk", "Rozbrojenie", "BRAK EGG STUR", "g"],
    ["kynes_peace", "Kyne's Peace", "Beast Hush", "Uciszenie bestii", "Pokój Kyne", "DYRA SVEF HJA"],
    ["dragon_aspect", "Dragon Aspect", "Wyrm Mantle", "Płaszcz żmija", "Aspekt smoka", "ORM HAMR VALD"],
    ["whirlwind_sprint", "Whirlwind Sprint", "Gale Dash", "Pęd wichru", "Wirujący sprint", "VIND SKYND FAR"],
    ["aura_whisper", "Aura Whisper", "Heart Echo", "Echo serc", "Szept aury", "HJART OMR SKYN"],
    ["bend_will", "Bend Will", "Will Breaker", "Łamacz woli", "Nagięcie woli", "VILJ BEYG THRA"],
    ["marked_for_death", "Marked for Death", "Doom Brand", "Piętno zguby", "Naznaczony śmiercią", "FEIG MERK DAU"],
    ["slow_time", "Slow Time", "Time Drag", "Wleczenie czasu", "Spowolnienie czasu", "STUND SEIN DVEL", "g"],
    ["dragonrend", "Dragonrend", "Wyrmfall Cry", "Krzyk upadku żmija", "Smoczy rozpruwacz", "NIDR FELD ORMR"],
    ["storm_call", "Storm Call", "Call the Tempest", "Zew nawałnicy", "Wezwanie burzy", "GNY HRIM STORR"],
    ["elemental_fury", "Elemental Fury", "Wind in the Blade", "Wiatr w ostrzu", "Furia żywiołów", "VAG SNAR EGGR"],
    ["clear_skies", "Clear Skies", "Sky Parting", "Rozstąpienie chmur", "Czyste niebo", "HEID BLA LOFT", "g"],
    ["throw_voice", "Throw Voice", "Far Voice", "Daleki głos", "Rzut głosem", "ROST FJAR KALL"],
    ["animal_allegiance", "Animal Allegiance", "Beast Kinship", "Pokrewieństwo bestii", "Zwierzęca lojalność", "VARG BJORN VIN"],
    ["call_of_valor", "Call of Valor", "Hero's Horn", "Róg bohatera", "Zew męstwa", "HELT LUR SAL"],
    ["call_dragon", "Call Dragon", "Wyrm Call", "Zew żmija", "Wezwanie smoka", "DREK VAKN STIG"],
    ["dismay", "Dismay", "Dread Shout", "Krzyk trwogi", "Przerażenie", "OTT SKELF RYN", "g"],
  ];
  /* the old words of each shout (Dovahzul) → the new ones above, word by word */
  const OLDWORDS = {
    unrelenting_force: "FUS RO DAH", fire_breath: "YOL TOOR SHUL", frost_breath: "FO KRAH DIIN", ice_form: "IIZ SLEN NUS",
    become_ethereal: "FEIM ZII GRON", disarm: "ZUN HAAL VIIK", kynes_peace: "KAAN DREM OV", dragon_aspect: "MUL QAH DIIV",
    whirlwind_sprint: "WULD NAH KEST", aura_whisper: "LAAS YAH NIR", bend_will: "GOL HAH DOV", marked_for_death: "KRII LUN AUS",
    slow_time: "TIID KLO UL", dragonrend: "JOOR ZAH FRUL", storm_call: "STRUN BAH QO", elemental_fury: "SU GRAH DUN",
    clear_skies: "LOK VAH KOOR", throw_voice: "ZUL MEY GUT", animal_allegiance: "RAAN MIR TAH", call_of_valor: "HUN KAAL ZOOR",
    call_dragon: "OD AH VIING", dismay: "FAAS RU MAAR",
  };
  /* magic perks named like Skyrim's (ids never change). Tier perks ("Novice Destruction") follow their school's new name. */
  const PERK = [
    ["augmented_flames", "Augmented Flames", "Hotter Embers", "Gorętszy żar", "Wzmocnione płomienie", "fire spells hit harder"],
    ["augmented_frost", "Augmented Frost", "Deeper Rime", "Głębszy szron", "Wzmocniony mróz", "frost spells hit harder"],
    ["augmented_shock", "Augmented Shock", "Sharper Storms", "Ostrzejsze burze", "Wzmocnione porażenie", "lightning spells hit harder"],
    ["impact", "Impact", "Staggering Casts", "Ogłuszające czary", "Uderzenie", "two-handed casts stagger", "g"],
    ["intense_flames", "Intense Flames", "Panic Fire", "Paniczny ogień", "Intensywne płomienie", "weak foes flee the fire"],
    ["deep_freeze", "Deep Freeze", "Bone Chill", "Mróz do kości", "Głęboki mróz", "frost can freeze a weak foe still"],
    ["disintegrate", "Disintegrate", "Turn to Ash", "Obrócenie w popiół", "Dezintegracja", "lightning finishes a weak foe", "g"],
    ["rune_master", "Rune Master", "Rune Lord", "Władca run", "Mistrz run", "runes last and reach further"],
    ["destruction_dual_casting", "Destruction Dual Casting", "Twinned Elements", "Bliźniacze żywioły", "Zniszczenie: podwójne rzucanie", "both hands at once"],
    ["ad_focus", "Aldmeri Focus", "Gilded Focus", "Złote skupienie", "Skupienie Aldmerów", "the Gilded Eye's way of casting"],
    ["ad_justiciar", "Justiciar's Rebuke", "Gilded Rebuke", "Złota nagana", "Odprawa Justycjariusza", "the Gilded Eye's punishing spell"],
    ["regeneration", "Regeneration", "Deep Mending", "Głębokie uzdrawianie", "Regeneracja", "healing spells heal more", "g"],
    ["recovery", "Recovery", "Steady Spirit", "Spokojny duch", "Powrót do sił", "magicka comes back faster", "g"],
    ["respite", "Respite", "Breather", "Złapany oddech", "Wytchnienie", "healing also gives stamina", "g"],
    ["necromage", "Necromage", "Gravewise", "Znawca grobów", "Nekromag", "spells work better on the dead"],
    ["avoid_death", "Avoid Death", "Last Mending", "Ostatnie uzdrowienie", "Uniknięcie śmierci", "a heal by itself when you're about to fall"],
    ["ward_absorb", "Ward Absorb", "Drinking Ward", "Chłonna osłona", "Pochłanianie osłoną", "your shield of light drinks spells"],
    ["restoration_dual_casting", "Restoration Dual Casting", "Twinned Mending", "Bliźniacze uzdrawianie", "Przywracanie: podwójne rzucanie", "both hands at once"],
    ["mage_armor", "Mage Armor", "Robeguard", "Strzeżona szata", "Pancerz maga", "skin spells are stronger without armour"],
    ["magic_resistance", "Magic Resistance", "Hexproof Skin", "Skóra odporna na czary", "Odporność na magię", "spells hurt you less", "g"],
    ["stability", "Stability", "Steady Shaping", "Stałe kształtowanie", "Stabilność", "shaping spells last longer", "g"],
    ["atronach", "Atronach", "Spellsink", "Pochłaniacz czarów", "Atronach", "some spells cast at you feed your magicka", "g"],
    ["alteration_dual_casting", "Alteration Dual Casting", "Twinned Shaping", "Bliźniacze kształtowanie", "Przemiana: podwójne rzucanie", "both hands at once"],
    ["ad_wellspring", "Wellspring of Aldmeris", "Wellspring of the Isles", "Źródło Wysp", "Źródło Aldmeris", "magicka of the Gilded Isles"],
    ["summoner", "Summoner", "Far Caller", "Daleki przyzywacz", "Przywoływacz", "summons are stronger", "g"],
    ["elemental_potency", "Elemental Potency", "Wrathbound Might", "Moc gniewców", "Moc żywiołów", "your wrathbound are stronger"],
    ["twin_souls", "Twin Souls", "Two Bindings", "Podwójna więź", "Bliźniacze dusze", "two summons at once"],
    ["atromancy", "Atromancy", "Wrathcraft", "Sztuka gniewców", "Atromancja", "your wrathbound stay longer"],
    ["necromancy", "Necromancy", "Gravecraft", "Sztuka grobów", "Nekromancja", "your raised dead are stronger", "g"],
    ["dark_souls", "Dark Souls", "Hardy Dead", "Twardzi umarli", "Mroczne dusze", "your raised dead have more health"],
    ["soul_stealer", "Soul Stealer", "Soul Gleaner", "Zbieracz dusz", "Złodziej dusz", "ghost weapons snare souls"],
    ["oblivion_binding", "Oblivion Binding", "Abyss Binding", "Więzy Bezdeni", "Więzy Otchłani", "ghost weapons send summons back"],
    ["animage", "Animage", "Beastwhisper", "Szept do bestii", "Animag", "glamour works on stronger beasts"],
    ["kindred_mage", "Kindred Mage", "Kinwhisper", "Szept do ludzi", "Pokrewny mag", "glamour works on stronger people"],
    ["quiet_casting", "Quiet Casting", "Hushed Casting", "Ściszone czary", "Ciche rzucanie", "your spells make no sound"],
    ["master_of_the_mind", "Master of the Mind", "Mindlord", "Pan umysłów", "Mistrz umysłu", "glamour works on the dead and the Abyss"],
    ["hypnotic_gaze", "Hypnotic Gaze", "Lulling Eyes", "Kojące oczy", "Hipnotyczne spojrzenie", "calming spells reach stronger foes"],
    ["aspect_of_terror", "Aspect of Terror", "Face of Dread", "Oblicze trwogi", "Oblicze grozy", "fear spells reach stronger foes"],
    ["rage", "Rage", "Red Mist", "Czerwona mgła", "Wściekłość", "rage spells reach stronger foes", "g"],
    ["spell_absorption", "Spell Absorption", "Thirsting Soul", "Spragniona dusza", "Pochłanianie zaklęć", "(the perk) spells feed your magicka", "g"],
    ["detect_life", "Detect Life", "Keen Heartsense", "Bystre wyczucie serc", "Wykrycie życia", "(the perk) feel the living", "g"],
    ["soul_trap", "Soul Trap", "Snare Mastery", "Mistrzostwo sideł", "Pułapka dusz", "(the perk) catch souls", "g"],
    ["spell_reflection", "Spell Reflection", "Turning Mirror", "Odwracające lustro", "Odbicie zaklęć", "spells bounce back"],
    ["dispel_aura", "Dispel Aura", "Unweaving Aura", "Aura rozsupłania", "Aura rozproszenia", "takes magic off foes around you"],
    ["telekinetic_ward", "Telekinetic Ward", "Unseen Ward", "Niewidzialna osłona", "Telekinetyczna osłona", "arrows aimed at you go soft"],
    ["enchanter", "Enchanter", "Inscriber", "Grawer zaklęć", "Zaklinacz", "enchantments are stronger", "g"],
    ["soul_squeezer", "Soul Squeezer", "Soul Wringer", "Wyżymacz dusz", "Wyciskacz dusz", "soul gems recharge more"],
    ["soul_siphon", "Soul Siphon", "Soul Skimmer", "Zbieracz okruchów dusz", "Syfon dusz", "kills recharge your weapon"],
    ["fire_enchanter", "Fire Enchanter", "Ember Inscriber", "Grawer żaru", "Zaklinacz ognia", "fire enchantments are stronger"],
    ["frost_enchanter", "Frost Enchanter", "Rime Inscriber", "Grawer szronu", "Zaklinacz mrozu", "frost enchantments are stronger"],
    ["storm_enchanter", "Storm Enchanter", "Storm Inscriber", "Grawer burzy", "Zaklinacz burzy", "lightning enchantments are stronger"],
    ["insightful_enchanter", "Insightful Enchanter", "Keen Inscriber", "Bystry grawer", "Wnikliwy zaklinacz", "skill enchantments are stronger"],
    ["corpus_enchanter", "Corpus Enchanter", "Body Inscriber", "Grawer ciała", "Zaklinacz ciała", "health, magicka and stamina enchantments are stronger"],
    ["extra_effect", "Extra Effect", "Double Inscription", "Podwójny napis", "Dodatkowy efekt", "two enchantments on one thing", "g"],
  ];
  /* words: [kind, old English, new English, new Polish forms, old Polish forms, note, flags] (straight into the rename layer) */
  const TERM = [
    ["Spell Tome/Spell Tomes", "Grimoire/Grimoires", "Grymuar|Grymuaru|Grymuarowi|Grymuar|Grymuarem|Grymuarze|Grymuary|Grymuarów|Grymuarom|Grymuary|Grymuarami|Grymuarach",
      "Księga zaklęć|Księgi zaklęć|Księdze zaklęć|Księgę zaklęć|Księgą zaklęć|Księdze zaklęć|Księgi zaklęć|Ksiąg zaklęć|Księgom zaklęć|Księgi zaklęć|Księgami zaklęć|Księgach zaklęć", "a book that teaches one spell"],
    ["spell tome/spell tomes", "grimoire/grimoires", "", "-", "(the same, in a sentence)", "cs"],
    ["Fus Ro Dah", "Hram Vel Tor", "Hram Vel Tor", "-", "the most famous shout, said aloud", "cs"],
    ["Fus-Ro-Dah", "Hram-Vel-Tor", "Hram-Vel-Tor", "-", "(the same, with dashes)", "cs"],
    // the schools in plain sentences ("Novice destruction spells cost half")
    ["destruction spell/destruction spells", "elemental spell/elemental spells", "", "-", "(Elementalism in a sentence)"],
    ["restoration spell/restoration spells", "mending spell/mending spells", "", "-", "(Mending in a sentence)"],
    ["alteration spell/alteration spells", "shaping spell/shaping spells", "", "-", "(Shaping in a sentence)"],
    ["conjuration spell/conjuration spells", "summoning spell/summoning spells", "", "-", "(Summoning in a sentence)"],
    ["illusion spell/illusion spells", "glamour spell/glamour spells", "", "-", "(Glamour in a sentence)"],
    ["mysticism spell/mysticism spells", "soulcraft spell/soulcraft spells", "", "-", "(Soulcraft in a sentence)"],
    ["destruction magic", "elemental magic", "", "-", "(Elementalism in a sentence)"],
    ["restoration magic", "mending magic", "", "-", "(Mending in a sentence)"],
  ];
  // staffs and scrolls named after a plain-word spell: their whole name is renamed on screen (the spell word alone isn't)
  const ITEMS = [
    ["Staff of Flames", "Staff of Emberstream", "Kostur strumienia żaru"], ["Staff of Frostbite", "Staff of Rime Breath", "Kostur szronowego tchu"],
    ["Staff of Sparks", "Staff of Crackling Hands", "Kostur trzeszczących dłoni"], ["Staff of Courage", "Staff of Steel Heart", "Kostur stalowego serca"],
    ["Staff of Firebolts", "Staff of Cinder Bolts", "Kostur żarowych pocisków"], ["Staff of Ice Spikes", "Staff of Rime Shards", "Kostur szronowych odłamków"],
    ["Staff of Lightning Bolts", "Staff of Skybolts", "Kostur grotów nieba"], ["Staff of Fireballs", "Staff of Blazing Orbs", "Kostur płonących kul"],
    ["Staff of Zombies", "Staff of the Waking Dead", "Kostur budzenia zmarłych"], ["Staff of Turn Undead", "Staff of Grave Rebuke", "Kostur zgromienia umarłych"],
    ["Staff of Calming", "Staff of Hushing", "Kostur uciszenia"], ["Staff of Paralysis", "Staff of Stillbind", "Kostur bezruchu"],
    ["Scroll of Fireball", "Scroll of Blazing Orb", "Zwój: Płonąca kula"], ["Scroll of Fast Healing", "Scroll of Quick Mend", "Zwój: Szybkie opatrzenie"],
    ["Scroll of Oakflesh", "Scroll of Birch Hide", "Zwój: Brzozowa skóra"],
  ];
  const all = () => [...SPELL.map((r) => ["spell", ...r]), ...SCHOOL.map((r) => ["school", ...r]), ...SHOUT.map((r) => ["shout", ...r]), ...PERK.map((r) => ["perk", ...r])];
  return { SPELL, SCHOOL, SHOUT, PERK, TERM, ITEMS, OLDWORDS, all };
})();
if (typeof globalThis !== "undefined") globalThis.MAGICNAMES = MAGICNAMES;
/* the screen rename layer: every non-generic old name, its Polish too ("cs": spell names are always written with a capital) */
if (typeof WORLDNAMES_DATA !== "undefined") (() => {
  const R = WORLDNAMES_DATA, M = MAGICNAMES;
  const push = (kind, oldEn, newEn, oldPl, newPl, note, flags) => R.push([kind, oldEn, newEn, oldPl === "-" ? "-" : oldPl || "", newPl || "", note, flags || ""]);
  for (const [id, oldEn, newEn, newPl, oldPl, note, fl] of M.SPELL) if (!/g/.test(fl || "")) push("spell", oldEn, newEn, oldPl, newPl, note, "cs");
  for (const [id, oldEn, newEn, newPl, oldPl, note] of M.SCHOOL) push("school", oldEn, newEn, oldPl, newPl, note, "cs");
  for (const [id, oldEn, newEn, newPl, oldPl, words, fl] of M.SHOUT) {
    if (!/g/.test(fl || "")) push("shout", oldEn, newEn, oldPl, newPl, "a shout of the Voicefire (" + words + ")", "cs");
    const ow = (M.OLDWORDS[id] || "").split(" "), nw = words.split(" ");
    if (ow.length === 3) {
      push("voiceword", ow.join(" "), nw.join(" "), "-", nw.join(" "), "the words of " + newEn + " said together", "cs");
      ow.forEach((w, i) => push("voiceword", w, nw[i], "-", nw[i], "a word of " + newEn, "cs"));
    }
  }
  for (const [id, oldEn, newEn, newPl, oldPl, note, fl] of M.PERK) if (!/g/.test(fl || "")) push("perk", oldEn, newEn, oldPl, newPl, note, "cs");
  for (const [oldEn, newEn, newPl, oldPl, note, fl] of M.TERM) push("magicword", oldEn, newEn, oldPl, newPl, note, fl);
  for (const [oldEn, newEn, newPl] of M.ITEMS) push("magicword", oldEn, newEn, "", newPl, "a staff or scroll of a plain-word spell", "cs");
})();
