/* i18n_trinkets.js: Polish for the trinket slots (trinkets.js, new campaign, hidden) and their sample trinkets.
   Loaded before i18n.js. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const WORDS = {
    Trinket: "Talizman", Trinkets: "Talizmany", Artifact: "Artefakt", Trophy: "Trofeum", Keepsake: "Pamiątka", "Faction token": "Odznaka frakcji",
    "You can't wear this yet.": "Jeszcze nie możesz tego nosić.", "You can wear two trinkets at once.": "Możesz nosić naraz dwa talizmany.",
    "+1 AP": "+1 PA", "the foe falters": "wróg się waha", "the wound bleeds": "rana krwawi", "guard up": "garda w górę",
    damage: "obrażeń", "damage taken": "otrzymywanych obrażeń", "chance to stagger": "szansy na zachwianie", bleeding: "krwawienia",
    "chance of a second strike": "szansy na drugi cios", "chance to dodge": "szansy na unik", "more from blocking": "więcej z blokowania",
    "faster travel": "szybszej podróży", "harder to spot": "trudniej cię wypatrzyć", "stronger potions": "silniejszych mikstur",
    "better forge improvements": "lepszych ulepszeń w kuźni", "better odds when talking": "lepszych szans w rozmowie",
    "more ore from veins": "więcej rudy z żył", "more gems from veins": "więcej klejnotów z żył", "more from gathering": "więcej ze zbierania",
    "more to the others an area attack catches": "więcej dla pozostałych trafionych atakiem obszarowym", "faster stamina": "szybszej wytrzymałości",
    "critical chance": "szansy na trafienie krytyczne", "more gold found": "więcej znalezionego złota", "cheaper bribes": "tańszych łapówek", "stronger enchantments": "silniejszych zaklęć na przedmiotach",
    "when your turn starts": "na początku twojej tury", "when a round starts": "na początku rundy", "when you hit": "gdy trafiasz", "when you cast a spell": "gdy rzucasz czar",
    "when you beat a foe": "gdy pokonasz wroga", "when you raise your guard": "gdy podnosisz gardę", "when you heal": "gdy się leczysz", "when an area attack lands": "gdy trafi atak obszarowy",
    // sample flavour
    "it beats faster": "bije szybciej", "the claw tears": "pazur rozdziera", "a moment stands still": "chwila staje w miejscu", "embers flow back": "żar wraca",
    "it stares the foe down": "patrzy wrogowi w oczy", "you breathe in": "bierzesz oddech", "you think of home": "myślisz o domu", "thunder rolls": "grzmi",
    "Still warm. Still beating.": "Wciąż ciepłe. Wciąż bije.", "Hunts with you.": "Poluje razem z tobą.", "Heavy blows land heavier.": "Ciężkie ciosy spadają jeszcze ciężej.",
    "Time stumbles around you.": "Czas potyka się wokół ciebie.", "Fire answers fire.": "Ogień odpowiada ogniem.", "It sees the blow before it comes.": "Widzi cios, zanim nadejdzie.",
    "Every ending feeds you.": "Każdy koniec cię karmi.", "A friend's gift: stand your ground.": "Prezent od przyjaciela: nie ustępuj.",
    "A small portrait, a smaller lock of hair.": "Mały portret, jeszcze mniejszy kosmyk włosów.", "When it rains, it pours.": "Jak pada, to leje.",
    "Doors open, roads shorten.": "Drzwi się otwierają, drogi skracają.", "Proof you learned from the best.": "Dowód, że uczyłeś się od najlepszych.",
    "Trinket Lore": "Wiedza o talizmanach",
    "Every effect of the trinkets you wear is 20/40% stronger: more damage, more healing, better odds. [OURS]": "Każdy efekt noszonych talizmanów jest o 20/40% silniejszy: więcej obrażeń, więcej leczenia, lepsze szanse. [OURS]",
  };
  const PAT = [
    [/^Trinket · (.+)$/, (m, t) => `Talizman · ${t(m[1])}`],
    [/^(\d+) more damage$/, (m) => `${m[1]} obrażeń więcej`],
    [/^(\d+)% more damage$/, (m) => `${m[1]}% obrażeń więcej`],
    [/^\+(\d+) (health|magicka|stamina)$/, (m) => `+${m[1]} ${{ health: "zdrowia", magicka: "magii", stamina: "wytrzymałości" }[m[2]]}`],
    [/^\+(\d+)% health$/, (m) => `+${m[1]}% zdrowia`],
  ];
  Object.assign(I18N_EXTRA.words, WORDS);
  I18N_EXTRA.pat = (I18N_EXTRA.pat || []).concat(PAT.map(([re, fn]) => [re, (m) => fn(m, (x) => WORDS[x] || x)]));
})();
