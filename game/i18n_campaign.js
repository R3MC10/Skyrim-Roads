/* i18n_campaign.js: Polish for featlock.js (features that open as you play), campaign.js (lessons, trainer quests,
   the Journal's first Track, party progress) and their patch note. Loaded before i18n.js. Official Polish Skyrim names. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const WORDS = {
    // featlock.js
    New: "Nowość", "The Area tab": "Zakładka Okolica", "Skills and stats": "Umiejętności i statystyki", Magic: "Magia", "Friends and party": "Znajomi i drużyna",
    "Shops, the inn, trainers and jobs of the place you're standing in. Open it from the tab bar.": "Sklepy, karczma, trenerzy i zlecenia w miejscu, w którym stoisz. Otwórz ją z paska zakładek.",
    "See your skills, what they do and how they grow. Every skill rises by using it.": "Zobacz swoje umiejętności, co robią i jak rosną. Każda umiejętność rośnie, gdy jej używasz.",
    "Your spells, powers and shouts. Pick one to cast it, or put it on a hand for fights.": "Twoje zaklęcia, moce i krzyki. Wybierz jedno, by go użyć, albo przypisz je do ręki na walki.",
    "Friends, messages, trades and parties. Invite a friend and travel together.": "Znajomi, wiadomości, wymiany i drużyny. Zaproś znajomego i podróżujcie razem.",
    "Show all features": "Pokaż wszystkie funkcje", "As I play": "W miarę gry", Everything: "Wszystko",
    // lessons (campaign.js)
    "On the road to Bleak Falls Barrow, herbs grow everywhere.": "Na drodze do Kurhanu pod Urwiskiem wszędzie rosną zioła.",
    "Farengar teaches you a little magic for the Dragonstone.": "W zamian za Smoczy Kamień Farengar uczy cię odrobiny magii.",
    "A dragon is coming. Its soul will be yours to spend.": "Nadlatuje smok. Jego dusza będzie twoja.",
    "The Jarl names you Thane: Lydia is yours to command, and High Hrothgar is far — take a horse.": "Jarl mianuje cię tanem: Lydia jest pod twoimi rozkazami, a Wysoki Hrothgar jest daleko — weź konia.",
    "Ustengrav is a proper dungeon: elite rooms and better loot.": "Ustengrav to prawdziwy loch: elitarne komnaty i lepsze łupy.",
    "Delphine shows you how to put magic on your gear.": "Delphine pokazuje ci, jak nałożyć magię na ekwipunek.",
    "The roads are quiet and the herbs grow thick: worth picking what you pass.": "Drogi są ciche, a zioła gęste: warto zbierać, co mijasz.",
    "A little magic, for what's coming. Someone left a tome with your name on it.": "Trochę magii na to, co nadchodzi. Ktoś zostawił księgę z twoim imieniem.",
    "You don't have to walk this alone: hire a sword arm, and buy a horse for the long roads.": "Nie musisz iść {g:sam|sama}: najmij kogoś z mieczem i kup konia na długie drogi.",
    "The ruins here go deeper than they should: elite rooms and better loot.": "Tutejsze ruiny sięgają głębiej, niż powinny: elitarne komnaty i lepsze łupy.",
    "Old runes on a gate taught you how magic sits on steel. Try it on your own gear.": "Stare runy na bramie pokazały ci, jak magia osiada na stali. Spróbuj na własnym ekwipunku.",
    // trainer quests
    "Hot Iron": "Gorące żelazo", "Make Something": "Wykuj coś", "A Pinch of This": "Szczypta tego", "Brew a Potion": "Uwarz miksturę",
    "What the Land Gives": "Co daje ziemia", "Pick Three": "Zbierz trzy", "Sparks and Spells": "Iskry i zaklęcia", "Cast in a Fight": "Rzuć zaklęcie w walce",
    "Quiet Hands": "Ciche dłonie", "Pick a Lock or Sneak": "Otwórz zamek albo się skradaj", "Saddle Up": "Na koń", "Get a Horse": "Zdobądź konia",
    "Stronger Together": "Razem silniejsi", "Travel With a Friend": "Podróżuj ze znajomym", "Start lesson": "Zacznij lekcję",
    "Adrianne lets you use her forge in Whiterun (Area tab, Forge). Make or improve one thing: an Iron Dagger is the cheapest start.":
      "Adrianne pozwala ci używać swojej kuźni w Białej Grani (zakładka Okolica, Kuźnia). Wykuj albo ulepsz jedną rzecz: najtańszy na początek jest żelazny sztylet.",
    "Arcadia shows you her alchemy table in Whiterun (Area tab, Alchemy). Mix two ingredients that share an effect into one potion.":
      "Arcadia pokazuje ci swój stół alchemiczny w Białej Grani (zakładka Okolica, Alchemia). Połącz dwa składniki o wspólnym efekcie w jedną miksturę.",
    "Faendal says the land feeds whoever looks. Pick three plants or creature parts: they show as leaves on the map, walk close and gather.":
      "Faendal mówi, że ziemia karmi każdego, kto się rozejrzy. Zbierz trzy rośliny albo części stworzeń: na mapie widać je jako liście, podejdź i zbieraj.",
    "Farengar wants to see you cast. Open Magic, put a spell on a hand, then use it in any fight.":
      "Farengar chce zobaczyć, jak rzucasz zaklęcia. Otwórz Magię, przypisz zaklęcie do ręki i użyj go w dowolnej walce.",
    "\"Locks and shadows. Learn them before the bandits do.\" Pick a lock (a chest or a door in a dungeon) or sneak up on a foe.":
      "„Zamki i cienie. Naucz się ich, zanim zrobią to bandyci”. Otwórz zamek (skrzynię albo drzwi w lochu) albo podkradnij się do wroga.",
    "Skulvar sells horses at the Whiterun Stables (Area tab, Stables). Buy one and ride it: every trip is faster and it carries more.":
      "Skulvar sprzedaje konie w stajniach Białej Grani (zakładka Okolica, Stajnie). Kup konia i jedź: każda podróż jest szybsza, a koń więcej uniesie.",
    "Hulda says the roads are kinder to groups. Open Social, invite a friend into a party (or join theirs), then travel together. Story quests you share move on together.":
      "Hulda mówi, że drogi są łaskawsze dla grup. Otwórz Społeczność, zaproś znajomego do drużyny (albo dołącz do jego) i podróżujcie razem. Wspólne zadania fabularne posuwają się razem.",
    "Tap to follow this quest": "Stuknij, by śledzić to zadanie", "Quest tracked": "Zadanie śledzone", "+25 gold": "+25 sztuk złota",
    "Tracked! The compass, the map's gold marker and your goal line follow this quest now. (+25 gold)":
      "Śledzone! Kompas, złoty znacznik na mapie i twój cel pokazują teraz to zadanie. (+25 sztuk złota)",
    // patch note
    "A campaign that teaches everything": "Kampania, która uczy wszystkiego",
    "New heroes start simple: Items, the Journal and the Map. Everything else opens as the story gets there, with a short card and a glowing button showing where it is.":
      "Nowi bohaterowie zaczynają prosto: Przedmioty, Dziennik i Mapa. Wszystko inne otwiera się, gdy dotrze tam historia, z krótką kartą i świecącym przyciskiem, który pokazuje, gdzie to jest.",
    "Each step of the main quest teaches one new thing: gathering on the way to Bleak Falls Barrow, magic from Farengar, shouts at the first dragon, Lydia and horses when you become Thane, proper dungeons at Ustengrav, enchanting with Delphine.":
      "Każdy krok głównego zadania uczy jednej nowej rzeczy: zbierania w drodze do Kurhanu pod Urwiskiem, magii od Farengara, krzyków przy pierwszym smoku, Lydii i koni, gdy zostajesz tanem, prawdziwych lochów w Ustengrav i zaklinania z Delphine.",
    "Optional lessons from trainers in the Journal: the forge, alchemy, magic, locks and sneaking, gathering, horses and playing in a party. Starting one opens that part of the game right away, finishing it gives a small reward.":
      "Opcjonalne lekcje od trenerów w Dzienniku: kuźnia, alchemia, magia, zamki i skradanie, zbieranie, konie i gra w drużynie. Rozpoczęcie lekcji od razu otwiera tę część gry, a jej ukończenie daje małą nagrodę.",
    "The Journal glows when something new is in it, and the first time you track a quest you get 25 gold.":
      "Dziennik świeci, gdy jest w nim coś nowego, a za pierwsze śledzenie zadania dostajesz 25 sztuk złota.",
    "In a party, story quests you all have active move on together when the leader finishes a step.":
      "W drużynie zadania fabularne, które wszyscy macie aktywne, posuwają się razem, gdy przywódca ukończy krok.",
    "Old characters see everything as before. Veterans can open everything for a new hero in Settings → Show all features.":
      "Starsze postacie widzą wszystko jak dotąd. Weterani mogą otworzyć wszystko dla nowego bohatera w Ustawieniach → Pokaż wszystkie funkcje.",
  };
  for (const [k, v] of Object.entries(WORDS)) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v;
  if (!("Lesson" in I18N_EXTRA.words)) I18N_EXTRA.words.Lesson = "Lekcja";
  I18N_EXTRA.pat.push(
    [/^Lesson: (.+)$/, (m) => `Lekcja: ${(I18N_EXTRA.words[m[1]] || m[1])}`],
    // the "Quest added" toast and card put the lesson after another prefix ("Nowe zadanie: Lesson: Na koń")
    [/^Quest added: Lesson: (.+)$/, (m) => `Nowe zadanie: Lekcja: ${(I18N_EXTRA.words[m[1]] || m[1])}`],
    [/^Party progress: (.+)$/, (m) => `Postęp drużyny: ${m[1]}`],
    [/^(.+) shows you how\.$/, (m) => `${m[1]} pokazuje ci, jak to się robi.`],
  );
})();
