/* nc_side_rift.js: hand-written side quests in the Rift. Theme: secrets, thieves. [OURS, new campaign, HIDDEN]
   Data for NCSIDE (nc_side.js). CAMPAIGN2.md §10.3 #72, #75, #78. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_rift.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };

  // ---------------------------------------------------------------- #72 Honey and Hunger
  A("npc-sq-beekeeper", "Tova, a beekeeper, in a veiled hat, holding a frame of black, crumbling honeycomb");
  NCSIDE.add("sq:rift:honey_and_hunger", {
    region: "rift", level: 10, place: "Riften", art: "npc-sq-beekeeper",
    giver: { en: "Tova, a beekeeper", pl: "Tova, pszczelarka" },
    name: { en: "Honey and Hunger", pl: "Miód i głód" },
    surprise: "the bees are eating their own honey until they die, the same rot as the miners; it comes from a gift hive Maven Black-Briar was sent",
    stages: [
      { title: { en: "Black Honey", pl: "Czarny miód" }, text: { en: "The meadery's bees are eating their own honey and dying.", pl: "Pszczoły z miodosytni zjadają własny miód i padają." },
        talk: "start", nodes: {
          a: { say: { en: "They eat and eat and die fat. The comb's gone black. Maven will skin me before winter.", pl: "Jedzą i jedzą, i padają tłuste. Plastry poczerniały. Maven obedrze mnie ze skóry przed zimą." },
            opts: [
              { text: { en: "[Alchemy] Let me taste it. Carefully.", pl: "[Alchemia] Daj spróbować. Ostrożnie." }, check: { skill: "Alchemy", dc: 35 }, ok: "b", fail: "b" },
              { text: { en: "Which hive went bad first?", pl: "Który ul zepsuł się pierwszy?" }, go: "b" },
            ] },
          b: { say: { en: "The new one. A gift for Maven, no sender. Carved like a little feast hall.", pl: "Ten nowy. Prezent dla Maven, bez nadawcy. Rzeźbiony jak mała sala biesiadna." },
            opts: [{ text: { en: "I'll look at that hive.", pl: "Obejrzę ten ul." }, adv: true }] },
        } },
      { title: { en: "The Gift Hive", pl: "Ul w prezencie" }, text: { en: "Deal with the gift hive.", pl: "Zajmij się ulem w prezencie." },
        talk: "hive", who: { name: { en: "The carved hive", pl: "Rzeźbiony ul" } }, nodes: {
          a: { say: { en: "Inside the hive, a tiny table, set for a feast. A smell like a cellar full of meat. Somewhere far off, someone chews.", pl: "W ulu malutki stół, nakryty do uczty. Zapach jak w piwnicy pełnej mięsa. Gdzieś daleko ktoś przeżuwa." },
            opts: [
              { text: { en: "[Destruction] Burn it. Now.", pl: "[Zniszczenie] Spal go. Teraz." }, check: { skill: "Destruction", dc: 30 }, okFin: "fire", fail: "swarm" },
              { text: { en: "[Sneak] Carry it out without waking what's inside.", pl: "[Skradanie] Wynieś go, nie budząc tego, co w środku." }, check: { skill: "Sneak", dc: 40 }, ok: "carry", fail: "swarm" },
            ] },
          swarm: { say: { en: "Black bees boil out of the hive and stream away, toward the old Rift Watchtower.", pl: "Z ula wylewają się czarne pszczoły i lecą w stronę starej Strażnicy Bursztynowej Doliny." },
            opts: [{ text: { en: "Follow the swarm.", pl: "Za rojem." }, to: 2 }] },
          carry: { say: { en: "You carry it to the lake and sink it. The chewing stops. The healthy hives hum again by evening.", pl: "Zanosisz go do jeziora i zatapiasz. Przeżuwanie ustaje. Do wieczora zdrowe ule znowu brzęczą." },
            opts: [{ text: { en: "Good riddance.", pl: "Dobra nasza." }, fin: "sneak" }] },
        } },
      { title: { en: "The Swarm", pl: "Rój" }, text: { en: "Destroy the black swarm at Rift Watchtower.", pl: "Zniszcz czarny rój przy Strażnicy Bursztynowej Doliny." }, clear: "Rift Watchtower" },
    ],
    items: { nc_sq_blackbriar_reserve: { name: { en: "Black-Briar Reserve", pl: "Rezerwa Czarnego Wrzośca" }, slot: "food", value: 350, weight: 0.5,
      desc: { en: "The last bottle from before the rot. Maven wanted it for herself. Tova gave it to you.", pl: "Ostatnia butelka sprzed zgnilizny. Maven chciała ją dla siebie. Tova dała ją tobie." } } },
    reward: { gold: 150, items: ["nc_sq_blackbriar_reserve", "nc_sq_blackbriar_reserve"], xp: ["Alchemy", 25] },
  });

  // ---------------------------------------------------------------- #75 Fog over Lake Honrich
  A("npc-sq-fog-fisherman", "The ghost of fisherman Gisli in the lake fog, half-made of mist, reading the weather from a wet piece of bark");
  NCSIDE.add("sq:rift:fog_over_honrich", {
    region: "rift", level: 7, place: "Riften", art: "npc-sq-fog-fisherman",
    giver: { en: "Wylandriah's apprentice", pl: "Uczennica Wylandrii" },
    name: { en: "Fog over Lake Honrich", pl: "Mgła nad jeziorem Honrich" },
    surprise: "the fog that speaks is a dead fisherman's last weather report, and he's still waiting for someone to say 'thanks, Gisli'",
    stages: [
      { title: { en: "The Talking Fog", pl: "Gadająca mgła" }, text: { en: "Every morning the fog on Lake Honrich says something.", pl: "Co rano mgła nad jeziorem Honrich coś mówi." },
        talk: "start", nodes: {
          a: { say: { en: "\"Wind from the north, rain by noon, mind the rocks.\" Every morning. And it's always right.", pl: "„Wiatr z północy, deszcz do południa, uważajcie na skały”. Co rano. I zawsze ma rację." },
            opts: [{ text: { en: "I'll go and listen.", pl: "Pójdę posłuchać." }, adv: true }] },
        } },
      { title: { en: "By the Shore", pl: "Na brzegu" }, text: { en: "Walk to the shore at Ivarstead at dawn.", pl: "Idź o świcie na brzeg koło Ivarstead." }, go: "Ivarstead" },
      { title: { en: "Gisli's Forecast", pl: "Prognoza Gisliego" }, text: { en: "Talk to the fog.", pl: "Porozmawiaj z mgłą." },
        talk: "fog", at: "Ivarstead", who: { name: { en: "The fog", pl: "Mgła" } }, nodes: {
          a: { say: { en: "\"…mind the rocks. Did they hear me? Did the boats come back? I said mind the rocks.\"", pl: "„…uważajcie na skały. Usłyszeli mnie? Łodzie wróciły? Mówiłem: uważajcie na skały”." },
            opts: [
              { text: { en: "[Speech] They heard you, Gisli. Every boat came home.", pl: "[Retoryka] Usłyszeli cię, Gisli. Wszystkie łodzie wróciły." }, check: { skill: "Speech", dc: 30 }, ok: "rest", fail: "doubt" },
              { text: { en: "[Restoration] Bless the water so he can rest.", pl: "[Przywracanie] Pobłogosław wodę, żeby mógł odpocząć." }, check: { skill: "Restoration", dc: 35 }, ok: "rest", fail: "doubt" },
            ] },
          doubt: { say: { en: "\"You're just being kind. I need to hear it from the boats.\"", pl: "„Jesteś po prostu miły. Muszę to usłyszeć od łodzi”." },
            opts: [{ text: { en: "Ring the boat bells, all of them.", pl: "Zadzwoń wszystkimi dzwonami na łodziach." }, go: "rest" }] },
          rest: { say: { en: "The fog lifts for the first time in fifty years. A voice, very faint: \"Thanks. Rain by noon, though.\"", pl: "Mgła podnosi się pierwszy raz od pięćdziesięciu lat. Bardzo cichy głos: „Dzięki. Ale do południa będzie padać”." },
            opts: [{ text: { en: "Thanks, Gisli.", pl: "Dzięki, Gisli." }, fin: "talk" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_gisli_bark", name: { en: "Gisli's Weather Bark", pl: "Kora pogodowa Gisliego" }, cat: "keepsake", value: 350, weight: 0.2,
      desc: { en: "It tells the weather a day ahead. Storms slow you down less.", pl: "Przepowiada pogodę na dzień naprzód. Burze mniej cię spowalniają." },
      pfx: [["travel", 0.04, {}]], on: [{ ev: "intent", ch: 0.1, do: { guard: 0.1 } }] }],
    reward: { gold: 60, items: ["tk_sq_gisli_bark"], xp: ["Speech", 15] },
  });

  // ---------------------------------------------------------------- #78 Lockpicker's Lament
  A("npc-sq-lockpicker", "Old Halvor, a master lockpick with bandaged fingers and a broken pick in his mouth");
  NCSIDE.add("sq:rift:lockpickers_lament", {
    region: "rift", level: 14, place: "Riften", art: "npc-sq-lockpicker",
    giver: { en: "Old Halvor, a lockpick", pl: "Stary Halvor, włamywacz" },
    name: { en: "Lockpicker's Lament", pl: "Lament włamywacza" },
    surprise: "a lock no one can pick opens only for someone with no past; it opens for you without a touch",
    stages: [
      { title: { en: "The Unpickable Lock", pl: "Zamek nie do otwarcia" }, text: { en: "An old thief in the Ragged Flagon is obsessed with a lock nobody can open.", pl: "Stary złodziej w Pękniętym Kuflu ma obsesję na punkcie zamka, którego nikt nie otworzy." },
        talk: "start", nodes: {
          a: { say: { en: "Forty years of picks, broken on one lock. In Avanchnzel, on a door with no keyhole. I want to see what's inside before I die.", pl: "Czterdzieści lat wytrychów połamanych na jednym zamku. W Avanchnzel, na drzwiach bez dziurki od klucza. Chcę zobaczyć, co jest w środku, zanim umrę." },
            opts: [{ text: { en: "Take me there.", pl: "Zabierz mnie tam." }, adv: true }] },
        } },
      { title: { en: "The Door", pl: "Drzwi" }, text: { en: "Fight your way to the door deep in Avanchnzel.", pl: "Przebij się do drzwi głęboko w Avanchnzel." }, clear: "Avanchnzel" },
      { title: { en: "No Keyhole", pl: "Bez dziurki od klucza" }, text: { en: "Try the lock.", pl: "Spróbuj otworzyć zamek." },
        talk: "door", at: "Avanchnzel", who: { name: { en: "The door with no keyhole", pl: "Drzwi bez dziurki od klucza" } }, nodes: {
          a: { say: { en: "Halvor kneels, picks shaking. Nothing. The door hums like a held breath.", pl: "Halvor klęka, wytrychy mu drżą. Nic. Drzwi brzęczą jak wstrzymany oddech." },
            opts: [
              { text: { en: "[Lockpicking] Let me try.", pl: "[Otwieranie zamków] Daj, spróbuję." }, check: { skill: "Lockpicking", dc: 60 }, ok: "open", fail: "touch" },
              { text: { en: "Just put your hand on it.", pl: "Po prostu połóż na nich rękę." }, go: "touch" },
            ] },
          touch: { say: { en: "You lean on the door to think, and it swings open with a click. Halvor stares at you. \"Who *are* you?\"", pl: "Opierasz się o drzwi, żeby pomyśleć, a one otwierają się z kliknięciem. Halvor się na ciebie gapi. „Kim ty jesteś?”" },
            opts: [{ text: { en: "I wish I knew.", pl: "{g:Chciałbym|Chciałabym} wiedzieć." }, go: "open" }] },
          open: { say: { en: "Inside: one key, made of no metal you know, on a cushion. Halvor laughs until he cries. \"Take it. I just wanted to see.\"", pl: "W środku: jeden klucz, z metalu, którego nie znasz, na poduszce. Halvor śmieje się do łez. „Bierz. Chciałem tylko zobaczyć”." },
            opts: [{ text: { en: "Take the key.", pl: "Weź klucz." }, fin: "talk" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_keyless_key", name: { en: "The Keyless Key", pl: "Klucz bez klucza" }, cat: "artifact", value: 1200, weight: 0.1,
      desc: { en: "It fits no lock and opens many. Sneak attacks find the gap in any guard.", pl: "Nie pasuje do żadnego zamka, a otwiera wiele. Ataki z ukrycia znajdują lukę w każdej gardzie." },
      pfx: [["hide", 0.05, {}]], on: [{ ev: "hit", ch: 0.15, do: { dmgPct: 0.25 } }] }],
    reward: { gold: 250, items: ["tk_sq_keyless_key"], xp: ["Lockpicking", 40] },
  });
})();
