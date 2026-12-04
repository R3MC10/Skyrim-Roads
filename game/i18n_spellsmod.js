/* i18n_spellsmod.js: Polish for the spells mod (spellsmod.js, spellresearch.js): the new spell and rite names, their
   Magic menu lines, fight lines (hexes, drains, rites, combos), the combo banners, the new perks, the research screen
   and the spellbook's Favourites / Rituals. Loaded before i18n.js; exact lines in I18N_EXTRA.words, lines with numbers or
   names in I18N_EXTRA.pat. The world rename layer (worldnames.js) runs after this, like for every other Polish line. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const N = (t) => { if (typeof I18N === "undefined") return t; const r = I18N.tr(t); return r == null ? t : r; };
  const FOE = (t) => { const a = N(t); if (a !== t) return a; const c = t.charAt(0).toUpperCase() + t.slice(1); const b = N(c); if (b !== c) return b.toLowerCase();
    /* [qa_top] named bosses come lower-cased in the line ("the avatar of the hollow smile"): try them in Title Case too */
    const tc = t.split(" ").map((w, i) => (i && /^(of|the|and|in|on|at)$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(" "), d = N(tc); return d !== tc ? d : t; };
  const TB = (n) => { n = +n; return `${n} ${n === 1 ? "turę" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "tury" : "tur"}`; };
  const RD = (n) => { n = +n; return `${n} ${n === 1 ? "rundę" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "rundy" : "rund"}`; };
  const NAMES = {
    "Ember Needle": "Żarowa igła", "Rime Dart": "Szronowa strzałka", "Arc Whip": "Bicz błyskawic", Cinderfall: "Deszcz żaru", "Glacier Lance": "Lodowcowa lanca",
    Thunderhead: "Chmura burzowa", "Ashen Mantle": "Popielny płaszcz", "Winter's Maw": "Paszcza zimy", "Mending Breath": "Kojący oddech", "Dawn Lance": "Lanca świtu",
    "Kindled Vigor": "Rozpalony wigor", Lifebloom: "Rozkwit życia", "Hallowed Aegis": "Uświęcona egida", "Mercy's Tide": "Fala litości", "Brittle Touch": "Kruchy dotyk",
    "Leaden Limbs": "Ołowiane członki", "Granite Hide": "Granitowa skóra", "Crack the Shell": "Pęknięta skorupa", Quickening: "Przyspieszenie", Mirrorskin: "Lustrzana skóra",
    "Amber Prison": "Bursztynowe więzienie", "Bone Hound": "Kościany ogar", "Ash Wisp": "Popielny ognik", "Gloam Blade": "Ostrze zmierzchu", "Phantom Pack": "Widmowa sfora",
    "Barrow Warden": "Strażnik kurhanu", "Hollow Knight": "Pusty rycerz", Unnerve: "Zastraszenie", "War Chant": "Pieśń wojenna", Dazzle: "Oślepienie", "Dread Mask": "Maska grozy",
    "Glamour Veil": "Zasłona uroku", "Waking Nightmare": "Koszmar na jawie", "Soul Leech": "Pijawka dusz", "Echo Ward": "Osłona echa", "Spirit Tithe": "Dziesięcina ducha",
    "Void Brand": "Piętno pustki", "Mana Rift": "Szczelina many", "Starless Hunger": "Bezgwiezdny głód", "Abyssal Communion": "Komunia otchłani",
    "Emberfall Rite": "Obrzęd spadającego żaru", "Hoarfrost Rite": "Obrzęd szadzi", "Hearthwake Vigil": "Czuwanie przy palenisku", "Choir of the Drowned": "Chór utopionych",
    "Hall of Mirrors": "Sala luster", "Rite of Unmaking": "Obrzęd rozplecenia",
    // combos
    "Steam Burst": "Wybuch pary", "Brittle Spark": "Krucha iskra", "Arc Flash": "Błysk łuku", "Soul Mend": "Zszycie duszy", "Panic Strike": "Cios paniki",
    "Stone Bloom": "Kamienny rozkwit", "Soul Leash": "Smycz duszy", "Hallowed Flame": "Uświęcony płomień", Shatterpoint: "Punkt pęknięcia", "Dread Feast": "Uczta grozy",
    // perks
    "Elemental Weave": "Splot żywiołów", Hexwright: "Mistrz klątw", "Rousing Chant": "Porywająca pieśń", "Patient Rite": "Cierpliwy obrzęd", "Circle of Binding": "Krąg spętania",
    "Deep Hunger": "Głęboki głód", "Arcane Scholar": "Uczony arkanów",
    // the summon names in fight lines
    "drowned choir": "chór utopionych", "bone hound": "kościany ogar", "ash wisp": "popielny ognik", "phantom pack": "widmowa sfora", "barrow warden": "strażnik kurhanu", "hollow knight": "pusty rycerz",
  };
  Object.assign(I18N_EXTRA.words, NAMES, {
    // perks
    "School combos (Steam Burst, Brittle Spark, Arc Flash...) hit 40% harder and can take a bit more of a foe's health. [OURS · spells mod]": "Kombinacje szkół (Wybuch pary, Krucha iskra, Błysk łuku...) biją o 40% mocniej i mogą zabrać wrogowi trochę więcej zdrowia.",
    "Hex and Expose spells (Brittle Touch, Leaden Limbs, Void Brand...) add one more stack. [OURS · spells mod]": "Klątwy i odsłonięcia (Kruchy dotyk, Ołowiane członki, Piętno pustki...) dokładają jeden ładunek więcej.",
    "Empower spells (War Chant, Kindled Vigor, Quickening) add one more stack of Might. [OURS · spells mod]": "Zaklęcia mocy (Pieśń wojenna, Rozpalony wigor, Przyspieszenie) dokładają jeden ładunek Siły więcej.",
    "Rites land one round sooner, and a third of the time your reagents survive. [OURS · spells mod]": "Obrzędy działają rundę wcześniej, a w co trzecim przypadku twoje składniki przetrwają.",
    "Rites are 25% stronger: more fire, deeper ice, a bigger ward, stronger drowned singers. [OURS · spells mod]": "Obrzędy są o 25% silniejsze: więcej ognia, głębszy lód, większa osłona, silniejsi utopieni śpiewacy.",
    "Drain spells (Soul Leech, Spirit Tithe, Starless Hunger...) give back 50% more health. [OURS · spells mod]": "Zaklęcia wysysające (Pijawka dusz, Dziesięcina ducha, Bezgwiezdny głód...) oddają o 50% więcej zdrowia.",
    "Spell research at the College takes half the time and 25% less gold. [OURS · spells mod]": "Badania nad zaklęciami w Akademii trwają o połowę krócej i kosztują o 25% mniej złota.",
    // Magic menu
    Favourites: "Ulubione", Rituals: "Obrzędy", "☆ Star": "☆ Oznacz", "★ Starred": "★ Oznaczone", "Unstarred.": "Odznaczono.", "★ Starred: find it under Favourites.": "★ Oznaczono: znajdziesz je w Ulubionych.",
    "its blows land 4% softer a stack": "jego ciosy są o 4% słabsze na ładunek", "+3% damage taken a stack": "+3% otrzymywanych obrażeń na ładunek",
    "+4% damage a stack, allies too": "+4% obrażeń na ładunek, sojusznicy też", "a great rite": "wielki obrzęd",
    "Fire rains on the foe and the ground keeps burning": "Ogień spada na wroga, a ziemia dalej płonie",
    "Ice locks the foe in place: frozen, chilled and weakened": "Lód więzi wroga: zamarznięty, wychłodzony i osłabiony",
    "You and your friends heal fully, the fallen stand again, and a ward rises": "Ty i twoi przyjaciele wracacie do pełni zdrowia, powaleni wstają, a wokół ciebie wznosi się osłona",
    "Drowned singers rise and fight for you for the rest of the fight": "Utopieni śpiewacy powstają i walczą za ciebie do końca walki",
    "You vanish among reflections, and the foe attacks them instead of you": "Znikasz wśród odbić, a wróg atakuje je zamiast ciebie",
    "The foe takes much more damage, hits softer, and you regain magicka": "Wróg dostaje dużo więcej obrażeń, bije słabiej, a ty odzyskujesz magię",
    "or cast it in a town": "albo rzuć je w mieście", "or cast it in a dungeon": "albo rzuć je w lochu", "or cast it at night": "albo rzuć je nocą",
    "A rite can't be dual cast": "Obrzędu nie da się rzucić oburącz", "you're already chanting a rite": "już odprawiasz obrzęd", "one rite a fight": "jeden obrzęd na walkę",
    "You're already chanting a rite": "Już odprawiasz obrzęd", "One rite a fight": "Jeden obrzęd na walkę",
    // research
    "Spell research": "Badania nad zaklęciami", "Pick a school, an effect and a shape. The scholars need gold, reagents and time; your skill sets how strong it gets.":
      "Wybierz szkołę, efekt i kształt. Uczeni potrzebują złota, składników i czasu; twoja umiejętność decyduje, jak silne będzie zaklęcie.",
    "Pick a school.": "Wybierz szkołę.", "Pick an effect.": "Wybierz efekt.", "Pick a shape.": "Wybierz kształt.", "Call off": "Przerwij", "None yet.": "Jeszcze żadnych.",
    "Name it (optional)": "Nazwij je (opcjonalnie)", "Spells are researched only at the mages' College.": "Zaklęcia bada się tylko w Akademii magów.",
    "The scholars are already working on one of your spells.": "Uczeni już pracują nad jednym z twoich zaklęć.", "Nothing is being researched.": "Nic nie jest badane.",
    "Bolt (row)": "Pocisk (rząd)", Bolt: "Pocisk", "Burst (row)": "Wybuch (rząd)", "Lingering (over time)": "Trwanie (z czasem)",
    Fire: "Ogień", Frost: "Mróz", Shock: "Porażenie", Healing: "Leczenie", Sunlight: "Słońce", "Stone skin": "Kamienna skóra", Expose: "Odsłonięcie", Summon: "Przyzwanie",
    "Bound blade": "Przywołane ostrze", Fear: "Strach", Hex: "Klątwa", Empower: "Wzmocnienie", "Drain life": "Wysysanie życia", "Absorb magicka": "Pochłonięcie magii",
  });
  const SR_PL = { Fire: "Ogień", Frost: "Mróz", Shock: "Porażenie", Healing: "Leczenie", Sunlight: "Słońce", Ward: "Osłona", "Stone skin": "Kamienna skóra", Expose: "Odsłonięcie", Summon: "Przyzwanie",
    "Bound blade": "Przywołane ostrze", Fear: "Strach", Hex: "Klątwa", Empower: "Wzmocnienie", "Drain life": "Wysysanie życia", "Absorb magicka": "Pochłonięcie magii", Bolt: "pocisk", Burst: "wybuch", Lingering: "trwanie",
    Novice: "nowicjusz", Apprentice: "uczeń", Adept: "adept", Expert: "ekspert", Master: "mistrz" };
  const STACK = { Weak: "Osłabienie", Vulnerable: "Podatność", Might: "Siła", Burn: "Podpalenie" };
  const PLACE = { "in a town": "w mieście", "in a dungeon": "w lochu", "at night": "nocą" };
  const SCH = { Destruction: "Zniszczenie", Restoration: "Przywrócenie", Alteration: "Przemiana", Conjuration: "Przywołanie", Illusion: "Iluzja", Mysticism: "Mistycyzm" };
  const LV = { Novice: "Nowicjusz", Apprentice: "Uczeń", Adept: "Adept", Expert: "Ekspert", Master: "Mistrz" };
  I18N_EXTRA.pat.push(
    // Magic menu numbers and descriptions
    [/^(Weak|Vulnerable|Might) ×(\d+)$/, (m) => `${STACK[m[1]]} ×${m[2]}`],
    [/^(\d+) damage$/, (m) => `${m[1]} obrażeń`],
    [/^\+(\d+) health back$/, (m) => `+${m[1]} zdrowia z powrotem`],
    [/^(\d+) rounds? of chanting · once a fight$/, (m) => `${RD(m[1])} zaklinania · raz na walkę`],
    [/^\(?needs (\d+)× (.+?)(?: \((or cast it .+)\))?\)?$/, (m) => `wymaga ${m[1]}× ${N(m[2])}${m[3] ? ` (${N(m[3])})` : ""}`],
    [/^Needs (\d+)× (.+?)(?: \(or cast it (in a town|in a dungeon|at night)\))?$/, (m) => `Wymaga ${m[1]}× ${N(m[2])}${m[3] ? ` (albo rzuć je ${PLACE[m[3]]})` : ""}`],
    [/^The foe is Weak: its blows land softer \(Weak ×(\d+)\)$/, (m) => `Wróg jest osłabiony: jego ciosy są słabsze (Osłabienie ×${m[1]})`],
    [/^The foe is Vulnerable: it takes more damage from everything \(Vulnerable ×(\d+)\)$/, (m) => `Wróg jest podatny: dostaje więcej obrażeń od wszystkiego (Podatność ×${m[1]})`],
    [/^You and your allies hit harder \(Might ×(\d+)\)$/, (m) => `Ty i twoi sojusznicy bijecie mocniej (Siła ×${m[1]})`],
    [/^(\d+) damage, and you drink back half of it as health$/, (m) => `${m[1]} obrażeń, a połowę z tego wypijasz jako zdrowie`],
    [/^Ritual: (.+?)\. Needs (\d+)× (.+?)(?: \(or cast it (in a town|in a dungeon|at night)\))?\. Takes (\d+) rounds of chanting, once a fight$/,
      (m) => `Obrzęd: ${N(m[1])}. Wymaga ${m[2]}× ${N(m[3])}${m[4] ? ` (albo rzuć je ${PLACE[m[4]]})` : ""}. Zaklinanie trwa ${RD(m[5])}, raz na walkę`],
    [/^Combos: (.+)$/, (m) => `Kombinacje: ${m[1].split(", ").map(N).join(", ")}`],
    [/^Ritual Tome: (.+)$/, (m) => `Księga obrzędu: ${N(m[1])}`],
    // fight lines
    [/^(.+?): the (.+?)'s strength ebbs \(Weak ×(\d+)\)$/, (m) => `${N(m[1])}: ${FOE(m[2])} słabnie (Osłabienie ×${m[3]})`],
    [/^(.+?): the (.+?)'s guard cracks \(Vulnerable ×(\d+)\)$/, (m) => `${N(m[1])}: obrona ${FOE(m[2])} pęka (Podatność ×${m[3]})`],
    [/^(.+?): power surges through you( and your allies)? \(Might ×(\d+)\)$/, (m) => `${N(m[1])}: moc przepływa przez ciebie${m[2] ? " i twoich sojuszników" : ""} (Siła ×${m[3]})`],
    [/^(.+?): (\d+), and you drink back (\d+) health( \(little life in it\))?$/, (m) => `${N(m[1])}: ${m[2]}, a ty wypijasz ${m[3]} zdrowia${m[4] ? " (mało w tym życia)" : ""}`],
    [/^(.+?): you begin the rite \((\d+)× (.+?) used\)\. It lands in (\d+) rounds?, keep chanting!$/, (m) => `${N(m[1])}: zaczynasz obrzęd (zużyto ${m[2]}× ${N(m[3])}). Zadziała za ${RD(m[4])}, zaklinaj dalej!`],
    [/^(.+?): you begin the rite \((a town|the deep dark|the night) gives it strength\)\. It lands in (\d+) rounds?, keep chanting!$/, (m) => `${N(m[1])}: zaczynasz obrzęd (${{ "a town": "miasto", "the deep dark": "głęboki mrok", "the night": "noc" }[m[2]]} dodaje mu siły). Zadziała za ${RD(m[3])}, zaklinaj dalej!`],
    [/^(.+?): you begin the rite \(your reagents survive the rite\)\. It lands in (\d+) rounds?, keep chanting!$/, (m) => `${N(m[1])}: zaczynasz obrzęd (twoje składniki przetrwały). Zadziała za ${RD(m[2])}, zaklinaj dalej!`],
    [/^(.+?): the chant goes on \((\d+) more rounds?\)$/, (m) => `${N(m[1])}: zaklinanie trwa (jeszcze ${RD(m[2])})`],
    [/^You keep chanting (.+?): end your turn \(it lands at the end of this round\)$/, (m) => `Wciąż odprawiasz ${N(m[1])}: zakończ turę (obrzęd zadziała na końcu tej rundy)`],
    [/^Chanting (.+)$/, (m) => `Odprawiasz: ${N(m[1])}`],
    [/^(.+?): needs (\d+)× (.+?)(?: \(or cast it (in a town|in a dungeon|at night)\))?$/, (m) => `${N(m[1])}: wymaga ${m[2]}× ${N(m[3])}${m[4] ? ` (albo rzuć je ${PLACE[m[4]]})` : ""}`],
    [/^Needs (\d+)× ([^·]+)$/, (m) => `Wymaga ${m[1]}× ${N(m[2])}`],
    [/^Emberfall: fire rains from the sky \((\d+)\), the ground keeps burning \(Burn ×(\d+)\)$/, (m) => `Spadający żar: ogień spada z nieba (${m[1]}), ziemia dalej płonie (Podpalenie ×${m[2]})`],
    [/^Hoarfrost: ice locks the (.+?) \((\d+)\)(, frozen solid for (\d+) turns?)?$/, (m) => `Szadź: lód więzi ${FOE(m[1])} (${m[2]})${m[3] ? `, zamarza na ${TB(m[4])}` : ""}`],
    [/^Hearthwake: warm light fills everyone \(\+(\d+) health, a ward of (\d+)\)(, (\d+) fallen friends? stands? again)?$/, (m) => `Czuwanie: ciepłe światło wypełnia wszystkich (+${m[1]} zdrowia, osłona ${m[2]})${m[3] ? `, powaleni przyjaciele wstają (${m[4]})` : ""}`],
    [/^Choir of the Drowned: pale singers rise from the floor and fight for you \((\d+) a turn\)$/, (m) => `Chór utopionych: bladzi śpiewacy wstają z ziemi i walczą za ciebie (${m[1]} na turę)`],
    [/^Hall of Mirrors: a hundred of you surround the (.+?); it lashes at reflections$/, (m) => `Sala luster: setka twoich odbić otacza ${FOE(m[1])}; wróg rzuca się na odbicia`],
    [/^Unmaking: the (.+?) comes apart at the seams \(Vulnerable ×(\d+)\)(, its magic ward torn in half)?, \+(\d+) magicka$/, (m) => `Rozplecenie: ${FOE(m[1])} rozpada się w szwach (Podatność ×${m[2]})${m[3] ? ", jego magiczna osłona rozdarta na pół" : ""}, +${m[4]} magii`],
    // combos (log: "Combo! Steam Burst +23", banners use the names above)
    [/^Combo! (.+?) (\+.*)$/, (m) => `Kombo! ${N(m[1])} ${m[2].replace(/ \+flank\b/g, " +z flanki").replace(/Vulnerable ×/, "Podatność ×").replace(/Burn ×/, "Podpalenie ×").replace(/ health$/, " zdrowia").replace(/ ward$/, " osłony")
      .replace(/, your summon stays 3 turns longer/, ", twoje przyzwanie zostaje 3 tury dłużej").replace(/\+25% summon damage \((\d+)\)/, "+25% obrażeń przyzwania ($1)").replace(/\+25% bound weapon damage/, "+25% obrażeń przywołanej broni").replace(/\+25% to your next summon/, "+25% dla następnego przyzwania")}`],
    // research
    [/^(Novice|Apprentice|Adept|Expert|Master) (.+?) (Bolt|Burst|Lingering)( II)?$/, (m) => `${SR_PL[m[2]] || N(m[2])}: ${SR_PL[m[3]]} (${SR_PL[m[1]]})${m[4] || ""}`],
    [/^(Destruction|Restoration|Alteration|Conjuration|Illusion|Mysticism) · (Novice|Apprentice|Adept|Expert|Master) · (\d+) magicka$/, (m) => `${N(m[1])} · ${LV[m[2]]} · ${m[3]} magii`],
    [/^(Destruction|Restoration|Alteration|Conjuration|Illusion|Mysticism) · (Novice|Apprentice|Adept|Expert|Master) · ready in about (\d+) in-game (hours|minutes)$/, (m) => `${N(m[1])} · ${LV[m[2]]} · gotowe za około ${m[3]} ${m[4] === "hours" ? "godz." : "min"} w grze`],
    [/^Needs (.+) · (\d+) in-game hours$/, (m) => `Wymaga: ${m[1].split(", ").map((x) => x.replace(/^(\d+)× (.+?) \((\d+)\)$/, (q, a, b, c) => `${a}× ${N(b)} (${c})`)).join(", ")} · ${m[2]} godz. w grze`],
    [/^Research for (\d+) gold$/, (m) => `Zbadaj za ${m[1]} zł`],
    [/^Your researched spells · (\d+)\/(\d+)$/, (m) => `Twoje zbadane zaklęcia · ${m[1]}/${m[2]}`],
    [/^You can keep (\d+) researched spells\. Forget one first\.$/, (m) => `Możesz mieć ${m[1]} zbadanych zaklęć. Najpierw zapomnij jedno.`],
    [/^The research costs (\d+) gold\. You have (\d+)\.$/, (m) => `Badania kosztują ${m[1]} zł. Masz ${m[2]}.`],
    [/^The research needs (\d+)× (.+?) \(you have (\d+)\)\.$/, (m) => `Badania wymagają ${m[1]}× ${N(m[2])} (masz ${m[3]}).`],
    [/^The College's scholars start work on "(.+?)" \((\d+) gold\)\. It will be ready in (\d+(?:\.\d+)?) in-game hours?\.(.*)$/, (m) => `Uczeni z Akademii zaczynają pracę nad „${N(m[1])}” (${m[2]} zł). Będzie gotowe za ${m[3]} godz. w grze.${m[4] ? N(m[4].trim()) && " " + N(m[4].trim()) : ""}`],
    [/^Research done: "(.+?)" is in your spellbook\.$/, (m) => `Badania skończone: „${N(m[1])}” jest w twojej księdze zaklęć.`],
    [/^You call off the research on "(.+?)"\. The gold and reagents are spent\.$/, (m) => `Przerywasz badania nad „${N(m[1])}”. Złoto i składniki przepadły.`],
  );
})();
