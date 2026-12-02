/* nc_side_eastmarch.js: hand-written side quests in Eastmarch. Theme: heat, war veterans, the old ways. [OURS, new campaign, HIDDEN]
   Data for NCSIDE (nc_side.js). CAMPAIGN2.md §10.3 #63, #65, #70. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_eastmarch.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };

  // ---------------------------------------------------------------- #63 Veterans' Table
  A("npc-sq-veteran-table", "Three old soldiers at a long table in Candlehearth Hall, one pointing at a battle map scratched into the wood");
  NCSIDE.add("sq:eastmarch:veterans_table", {
    region: "eastmarch", level: 8, place: "Windhelm", art: "npc-sq-veteran-table",
    giver: { en: "Old Brunwulf, a veteran", pl: "Stary Brunwulf, weteran" },
    name: { en: "Veterans' Table", pl: "Stół weteranów" },
    surprise: "one of the battles they argue about never happened; its memories were planted by a Smiler hiding among them",
    stages: [
      { title: { en: "Old Wars", pl: "Stare wojny" }, text: { en: "Three veterans in Candlehearth Hall argue about a battle.", pl: "Trzech weteranów w Sali Świecznika kłóci się o pewną bitwę." },
        talk: "start", nodes: {
          a: { say: { en: "The Battle of Grey Ford! We held the bridge for three days. Tell him, he says it never happened!", pl: "Bitwa pod Szarym Brodem! Trzymaliśmy most przez trzy dni. Powiedz mu, bo twierdzi, że jej nie było!" },
            opts: [
              { text: { en: "[Streetwise] Who first told the Grey Ford story?", pl: "[Obeznanie] Kto pierwszy opowiedział o Szarym Brodzie?" }, check: { skill: "Streetwise", dc: 35 }, ok: "who", fail: "b" },
              { text: { en: "Let me check the regiment rolls.", pl: "Sprawdzę rejestry pułku." }, go: "b" },
            ] },
          b: { say: { en: "The rolls in the Palace of the Kings show no Grey Ford. No bridge. Only a fourth name at the table, added last spring.", pl: "W rejestrach w Pałacu Królów nie ma żadnego Szarego Brodu. Żadnego mostu. Jest tylko czwarte imię przy stole, dopisane zeszłej wiosny." },
            opts: [{ text: { en: "A fourth veteran?", pl: "Czwarty weteran?" }, go: "who" }] },
          who: { say: { en: "There's a fourth chair. The man in it smiles and pours everyone more mead. Nobody remembers him joining.", pl: "Jest czwarte krzesło. Człowiek na nim się uśmiecha i dolewa wszystkim miodu. Nikt nie pamięta, kiedy się przysiadł." },
            opts: [{ text: { en: "Excuse me, friend.", pl: "Przepraszam, przyjacielu." }, adv: true }] },
        } },
      { title: { en: "The Fourth Chair", pl: "Czwarte krzesło" }, text: { en: "Deal with the man in the fourth chair.", pl: "Zajmij się człowiekiem z czwartego krzesła." },
        talk: "smiler", who: { name: { en: "The smiling veteran", pl: "Uśmiechnięty weteran" } }, nodes: {
          a: { say: { en: "Grey Ford was a good battle. I gave it to them. Old men need one more glory. What's the harm?", pl: "Szary Bród to była dobra bitwa. Dałem im ją. Starzy ludzie potrzebują jeszcze jednej chwały. Co w tym złego?" },
            opts: [
              { text: { en: "[Speech] They're forgetting their real friends to make room for it.", pl: "[Retoryka] Zapominają prawdziwych przyjaciół, żeby zrobić jej miejsce." }, check: { skill: "Speech", dc: 45 }, okFin: "talk", fail: "out" },
              { text: { en: "Take your gift and leave. Now.", pl: "Zabieraj swój prezent i wynoś się. Już." }, go: "out" },
            ] },
          out: { say: { en: "He shrugs, stands, and walks into the snow toward Mzulft. The veterans blink, as if waking up.", pl: "Wzrusza ramionami, wstaje i idzie w śnieg w stronę Mzulft. Weterani mrugają, jakby się budzili." },
            opts: [{ text: { en: "Not so fast.", pl: "Nie tak szybko." }, adv: true }, { text: { en: "Let him go.", pl: "Niech idzie." }, fin: "mercy" }] },
        } },
      { title: { en: "Into the Snow", pl: "W śnieg" }, text: { en: "Catch the Smiler at Mzulft.", pl: "Złap Uśmiechniętego w Mzulft." }, clear: "Mzulft" },
    ],
    items: { nc_sq_veteran_medal: { name: { en: "Veteran's Medal", pl: "Medal weterana" }, slot: "amulet", value: 600, weight: 0.3,
      desc: { en: "For a battle that really happened. Brunwulf insisted. Old soldiers nod when they see it.", pl: "Za bitwę, która naprawdę się odbyła. Brunwulf się upierał. Starzy żołnierze kiwają głowami, gdy go widzą." } } },
    reward: { gold: 120, items: ["nc_sq_veteran_medal"], xp: ["Speech", 30] },
  });

  // ---------------------------------------------------------------- #65 The Ice Fisher's Catch
  A("npc-sq-talking-fish", "A large silver salmon with a very human, very offended face, in an ice-fisher's bucket");
  NCSIDE.add("sq:eastmarch:ice_fishers_catch", {
    region: "eastmarch", level: 4, place: "Windhelm", art: "npc-sq-talking-fish",
    giver: { en: "Oengul, an ice fisher", pl: "Oengul, rybak podlodowy" },
    name: { en: "The Ice Fisher's Catch", pl: "Połów rybaka" },
    surprise: "the talking fish is a cursed man, not a prince, and he's terrible company; his wife cursed him for a reason",
    stages: [
      { title: { en: "A Fish That Talks", pl: "Gadająca ryba" }, text: { en: "Oengul caught a fish that won't stop talking.", pl: "Oengul złowił rybę, która nie przestaje gadać." },
        talk: "start", who: { name: { en: "Oengul and his fish", pl: "Oengul i jego ryba" } }, nodes: {
          a: { say: { en: "\"I am a man! Release me! Also, your knots are amateur.\" Oengul: \"It's been like this since dawn.\"", pl: "„Jestem człowiekiem! Uwolnij mnie! A poza tym twoje węzły są amatorskie”. Oengul: „Tak od świtu”." },
            opts: [{ text: { en: "Who cursed you, fish?", pl: "Kto cię przeklął, rybo?" }, go: "b" }] },
          b: { say: { en: "\"My wife. Over nothing. I merely said her cooking tasted of… fish.\" He pauses. \"In hindsight.\"", pl: "„Żona. O nic. Powiedziałem tylko, że jej kuchnia smakuje… rybą”. Pauza. „Z perspektywy czasu…”" },
            opts: [
              { text: { en: "[Restoration] Lift the curse.", pl: "[Przywracanie] Zdejmij klątwę." }, check: { skill: "Restoration", dc: 40 }, ok: "man", fail: "wife" },
              { text: { en: "Let's ask his wife.", pl: "Zapytajmy jego żonę." }, go: "wife" },
              { text: { en: "Throw him back.", pl: "Wrzuć go z powrotem." }, fin: "river" },
            ] },
          wife: { say: { en: "His wife sighs: \"One more week. He's learning.\" The fish mutters something that sounds like an apology.", pl: "Żona wzdycha: „Jeszcze tydzień. Uczy się”. Ryba mamrocze coś, co brzmi jak przeprosiny." },
            opts: [{ text: { en: "Fair. One week.", pl: "Uczciwie. Tydzień." }, fin: "wife" }] },
          man: { say: { en: "With a pop, a soaking wet man lies on the ice. \"Finally. Oengul, your bait is also amateur.\"", pl: "Z cichym pyknięciem na lodzie ląduje przemoczony mężczyzna. „Nareszcie. Oengul, twoja przynęta też jest amatorska”." },
            opts: [{ text: { en: "You're welcome.", pl: "Nie ma za co." }, fin: "talk" }] },
        } },
    ],
    items: { nc_sq_lucky_rod: { name: { en: "Oengul's Lucky Rod", pl: "Szczęśliwa wędka Oengula" }, slot: "misc", value: 300, weight: 3,
      desc: { en: "It once caught a man. Now it seems to catch only the best fish.", pl: "Kiedyś złowiła człowieka. Teraz łapie chyba same najlepsze ryby." } } },
    reward: { gold: 30, items: ["nc_sq_lucky_rod"] },
    ways: { river: { gold: 20 } },
  });

  // ---------------------------------------------------------------- #70 The Lost Mammoth
  A("npc-sq-mammoth-gate", "A frightened mammoth wedged in Windhelm's gate, guards pushing from one side, a little girl offering it a cabbage");
  NCSIDE.add("sq:eastmarch:lost_mammoth", {
    region: "eastmarch", level: 11, place: "Windhelm", art: "npc-sq-mammoth-gate",
    giver: { en: "Jorleif, the steward", pl: "Jorleif, zarządca" },
    name: { en: "The Lost Mammoth", pl: "Zagubiony mamut" },
    surprise: "the mammoth isn't lost, it's hiding: a pack of Gnawhounds hunts it, and it came to the only walls it knows",
    stages: [
      { title: { en: "A Mammoth in the Gate", pl: "Mamut w bramie" }, text: { en: "A mammoth has walked into Windhelm and won't leave.", pl: "Do Wichrowego Tronu wszedł mamut i nie chce wyjść." },
        talk: "start", nodes: {
          a: { say: { en: "It's eaten the market's cabbages, sat on a cart and refuses to move. The Jarl wants it gone.", pl: "Zjadł kapustę z targu, usiadł na wozie i nie chce się ruszyć. Jarl chce się go pozbyć." },
            opts: [
              { text: { en: "[Speech] Calm, big fellow. What scared you?", pl: "[Retoryka] Spokojnie, wielkoludzie. Co cię wystraszyło?" }, check: { skill: "Speech", dc: 25 }, ok: "b", fail: "b" },
              { text: { en: "Look at its legs.", pl: "Obejrzyj mu nogi." }, go: "b" },
            ] },
          b: { say: { en: "Bite marks, ash-grey, on all four legs. Out on the plain, something howls. The mammoth trembles.", pl: "Ślady ugryzień, szare od popiołu, na wszystkich czterech nogach. Na równinie coś wyje. Mamut drży." },
            opts: [{ text: { en: "I'll deal with what's out there.", pl: "Zajmę się tym, co tam jest." }, adv: true }] },
        } },
      { title: { en: "The Hounds", pl: "Ogary" }, text: { en: "Hunt the pack in Bleakwind Basin.", pl: "Dopadnij sforę w Kotlinie Przejmującego Wiatru." }, clear: "Bleakwind Basin" },
      { title: { en: "Safe Again", pl: "Znowu bezpiecznie" }, text: { en: "Go back to the mammoth in Windhelm.", pl: "Wróć do mamuta w Wichrowym Tronie." },
        talk: "end", who: { name: { en: "The mammoth", pl: "Mamut" } }, nodes: {
          a: { say: { en: "The mammoth stands, sniffs your hair, and walks out of the gate. Behind it, from under the cart, a calf follows.", pl: "Mamut wstaje, obwąchuje ci włosy i wychodzi z bramy. Spod wozu wychodzi za nim młode." },
            opts: [{ text: { en: "There was a calf the whole time?", pl: "Cały czas było tam młode?" }, go: "b" }] },
          b: { say: { en: "At the gate the mother stops, nudges the calf toward you, and leaves. The calf stays. Jorleif groans.", pl: "W bramie matka się zatrzymuje, popycha młode w twoją stronę i odchodzi. Młode zostaje. Jorleif jęczy." },
            opts: [{ text: { en: "I suppose it's mine now.", pl: "Chyba jest teraz moje." }, fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_mammoth_tuft", name: { en: "Mammoth Calf's Tuft", pl: "Kosmyk mamuciątka" }, cat: "keepsake", value: 450, weight: 0.2,
      desc: { en: "The calf follows you a while, then goes home. It left you this. You carry more, and big things hit softer.", pl: "Młode chodzi za tobą przez chwilę, a potem wraca do domu. Zostawiło ci to. Dźwigasz więcej, a wielkie stwory biją słabiej." },
      pfx: [["in", -0.05, { tough: 1 }]], on: [{ ev: "block", ch: 0.3, do: { guard: 0.15 } }] }],
    reward: { gold: 200, items: ["tk_sq_mammoth_tuft"], xp: ["Speech", 20] },
  });
})();
