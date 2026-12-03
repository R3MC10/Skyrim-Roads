/* nc_comps_more.js: the rest of the roster (CAMPAIGN2.md §7.1: 4, 6, 8, 11, 12, 14, 15, 18, 19). [OURS] Hidden behind CAMPAIGN2.
   Acts I–II brought Brenna, Odalys, Saska, Torbjorn, Nilsa, Kaskar, Hessa and Ottar; Act III brings Torvar and Veyla.
   These nine are found in the world: by their own recruit quests (nc_side_comps.js), hidden in a barrow, or as rivals first.
   Same shape as nc_comps_act2.js: one at a time, real followers (followers2.js), knocked down never killed; a meeting talk,
   banter, pair lines for co-op, interjections, a 3-stage saga with a signature move, saga gear and a keepsake trinket.
   Polish lines aimed at the hero avoid gendered past forms.
   - Grima Thrice-Bitten (Orc monster hunter; "Three Bites" at the Lodge) · saga "Old Mother Hunger" (revenge)
   - Hrolf of the Barrow (a draugr who remembers; hidden in Yngol Barrow) · saga "Hrolf's Wedding" (family)
   - Old Gunnhild (the Pale's sharpest tongue; "Gunnhild's Village") · saga "The Last Who Remembers" (family)
   - Arnbjorn the Ashborn (smith from a town the Ashfold ate; "Arnbjorn's Lock") · saga "A New Lock" (redemption)
   - Lady Elspeth Coldharbour (masked duelist; rival first in "The Masked Duelist") · saga "The Spare Face" (love/identity)
   - Sela Brightwater (Far-North sailor; "Frozen Crew") · saga "Thaw" (revenge)
   - Mirri Underhill (very short, very angry hedge-mage + Duchess the spider; "Mirri's Brother") · saga "Aunt Mirri" (family)
   - Ingrid Snow-in-Summer (first to leave Vaalheim in centuries; "The Leaving Feast") · saga "Letters to Eirik" (love)
   - The Unnamed (a Blank that found a name; follow the chalk marks) · saga "A Real Name" (identity) */
(() => {
  if (typeof COMPANIONS === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const R = (id, def) => { if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.register(id, def); };
  const end = (en, pl, extra = {}) => ({ text: t(en, pl), end: true, ...extra });
  const later = () => end("Later.", "Później.");
  const join = (id) => ({ text: t("Come with me.", "Chodź ze mną."), do: [{ recruit: id }], end: true });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add("comp-" + k, { size: "512×512", file: "comp-" + k + ".webp", what, where: "nc_comps_more.js (companion portrait: talks, party card, Journal)" }); } catch (e) { /* list only */ } };
  const GRIMA = t("Grima Thrice-Bitten", "Grima Trzykroć Pogryziona"), HROLF = t("Hrolf of the Barrow", "Hrolf z Kurhanu"), GUNN = t("Old Gunnhild", "Stara Gunnhild"),
    ARN = t("Arnbjorn the Ashborn", "Arnbjorn Popielny"), ELS = t("Lady Elspeth Coldharbour", "Pani Elspeth Coldharbour"), SELA = t("Sela Brightwater", "Sela Jasnowoda"),
    MIRRI = t("Mirri Underhill", "Mirri Podgórka"), INGRID = t("Ingrid Snow-in-Summer", "Ingrid Śnieg-w-Lecie"), UNN = t("The Unnamed", "Bezimienny");
  /* the hunt for Old Mother Hunger (ncjobsdata.js, LEGHUNT id nc_hunger) counts once she has been killed */
  const hungerDown = (S) => !!(S.lhunt && S.lhunt.best && S.lhunt.best.nc_hunger && S.lhunt.best.nc_hunger.kills > 0) || !!(S.nc2f && S.nc2f.nc_grima_hunger);
  const regOpen = (S, r) => !!(S && S.nc2 && S.nc2.reg && S.nc2.reg.open && S.nc2.reg.open[r]) || (r === "vaalheim" && typeof WORLD !== "undefined" && !!WORLD.places.Vaalheim);

  A("nc_grima", "Orc monster hunter woman, missing two fingers on her left hand, a necklace of teeth and claws, big grin, fur over steel");
  A("nc_hrolf", "a draugr who remembers: ancient Nordic bronze armour, blue-glowing eyes, neat braided beard, courtly bow, sad smile");
  A("nc_gunnhild", "Nord grandmother in her 70s, cane, knitted shawl, eyebrows that could cut iron, a bag of knitting needles");
  A("nc_arnbjorn", "huge gentle Nord blacksmith, ash caught in his beard, leather apron over burned clothes, a horseshoe on a cord");
  A("nc_elspeth", "Breton noble duelist in an elegant silver half-mask she never removes, rapier-like sword, lace cuffs, poised");
  A("nc_sela", "Redguard sailor woman, sea-charts tattooed down both arms, frost-white streak in her hair, big coat, swagger");
  A("nc_mirri", "very short Bosmer hedge-mage woman (an adult, and angry about it), wild hair, staff taller than her, a big spider on her shoulder");
  A("nc_ingrid", "young Nord woman from a hidden green valley, flower in her braid, simple wool dress under a borrowed fur, wide amazed eyes");
  A("nc_unnamed", "a faceless figure of smooth pale ash, simple cloak, holding a stub of chalk; misspelled name chalked on its chest");

  // ================================================================ GRIMA THRICE-BITTEN
  R("nc_grima_meet", { who: { name: GRIMA, comp: "nc_grima" }, tags: ["meet", "beast"], start: "a", nodes: {
    a: { say: t("You held the troll's stare and didn't blink. Most people blink. Most people are now soup. I hunt big things and I hate small talk. You in?", "Wytrzymano spojrzenie trolla bez mrugnięcia. Większość mruga. Większość jest teraz zupą. Poluję na duże rzeczy i nie znoszę pogaduszek. Wchodzisz?"), opts: [
      join("nc_grima"),
      { text: t("What happened to your fingers?", "Co się stało z twoimi palcami?"), go: "fingers" }, later() ] },
    fingers: { say: t("First bite: a frostbite spider. Second bite: a sabre cat. Third bite: my own fault, I was eating. Ask again and I'll tell you a longer, worse version.", "Pierwsze ugryzienie: lodowy pająk. Drugie: tygrys szablozębny. Trzecie: moja wina, jadłam. Zapytasz jeszcze raz, opowiem dłuższą i gorszą wersję."), opts: [join("nc_grima"), later()] },
  } });
  R("nc_grima_s1", { who: { name: GRIMA, comp: "nc_grima" }, party: true, tags: ["saga", "beast"], start: "a", nodes: {
    a: { say: t("The Lodge put a name on the board. Old Mother Hunger. She ate my teacher, Brokk, nine winters ago. I've hunted everything in the Pale except her. Help me finish the list.", "Loża wywiesiła imię na tablicy. Stara Matka Głód. Zjadła mojego nauczyciela, Brokka, dziewięć zim temu. Upolowałam w Bieli wszystko oprócz niej. Pomóż mi skończyć listę."), opts: [
      end("We'll find her.", "Znajdziemy ją.", { do: [{ saga: ["nc_grima", 1] }, { loyal: ["nc_grima", 5] }] }), later() ] },
  } });
  R("nc_grima_s3", { who: { name: GRIMA, comp: "nc_grima" }, party: true, tags: ["saga", "beast"], start: (S) => (hungerDown(S) ? "a" : "wait"), nodes: {
    wait: { say: t("She's still out there. Take the Lodge contract and bring the right oil. Then come back and we'll talk.", "Ona wciąż tam jest. Weź kontrakt Loży i przynieś właściwy olej. Potem wróć, pogadamy."), opts: [end("Soon.", "Wkrótce.")] },
    a: { say: t("In her lair there's a jar. No gold, no bones. Just a clay jar with three little paw prints pressed into the lid. Her cubs. She wasn't eating people for fun. She was guarding what was left of them.", "W jej legowisku stoi dzban. Bez złota, bez kości. Tylko gliniany dzban z trzema małymi odciskami łap na pokrywie. Jej młode. Nie jadła ludzi dla zabawy. Pilnowała tego, co z nich zostało."), opts: [
      { text: t("What do you want to do with it?", "Co chcesz z nim zrobić?"), go: "b" } ] },
    b: { say: t("Brokk would've laughed at me. Then he'd have buried it properly. ...I'm burying it. Don't tell the Lodge. They'll want it for the shelf.", "Brokk by się ze mnie śmiał. A potem by go porządnie pochował. ...Zakopuję go. Nie mów Loży. Będą go chcieli na półkę."), opts: [
      end("Your secret's safe.", "Twój sekret jest bezpieczny.", { do: [{ saga: ["nc_grima", 3] }, { loyal: ["nc_grima", 10] }] }) ] },
  } });
  COMPANIONS.def("nc_grima", {
    name: GRIMA, short: t("Grima", "Grima"), race: "orc", sex: "f", arch: "twohand", cap: 60, hp: 210, dmg: 15, kit: ["steel_battleaxe", "hide_armor"],
    personality: t("An Orc monster hunter missing two fingers, wearing her trophies. Blunt, cheerful, loves big monsters, hates small talk.", "Orkowa łowczyni potworów bez dwóch palców, nosi swoje trofea. Bezpośrednia, wesoła, kocha wielkie potwory, nie znosi pogaduszek."),
    humour: [t("Small talk is for small people. I'm medium. I'll allow one sentence.", "Pogaduszki są dla małych ludzi. Ja jestem średnia. Pozwalam na jedno zdanie."), t("I named my axe 'Conversation'. Because it ends them.", "Nazwałam topór »Rozmowa«. Bo je kończy.")],
    likes: { brave: 2, beast: 1 }, hates: { careful: 1, greed: 1 },
    yes: [t("Ha! Good.", "Ha! Dobrze.")], no: [t("Coward's choice. I'm still coming.", "Wybór tchórza. I tak idę.")],
    recruit: { how: "quest", place: "Kynesgrove", need: { flag: "nc_grima_ok" }, dlg: "nc_grima_meet", hint: t("Grima Thrice-Bitten is arm-wrestling the Lodge's new recruits in Kynesgrove. She's winning.", "Grima Trzykroć Pogryziona siłuje się na ręce z nowymi rekrutami Loży w Kynesgrove. Wygrywa.") },
    banter: {
      road: [t("Tracks. Big. Fresh. Lovely.", "Ślady. Duże. Świeże. Cudo."), t("Brokk used to say: the monster's not the scary part. The walk home is.", "Brokk mawiał: potwór to nie jest najstraszniejsza część. Najstraszniejszy jest powrót do domu."),
        t("I don't like roads. Too many people asking how I am.", "Nie lubię dróg. Za dużo ludzi pyta, jak się czuję."), t("That hill looks like a sleeping giant. Probably isn't. Probably.", "To wzgórze wygląda jak śpiący olbrzym. Pewnie nim nie jest. Pewnie."),
        t("Count your fingers. I always do. Eight. Still eight.", "Policz palce. Ja zawsze liczę. Osiem. Wciąż osiem."), t("You walk like prey. Don't worry. I walk like a bigger predator.", "Chodzisz jak zwierzyna. Spokojnie. Ja chodzę jak większy drapieżnik."),
        t("If we see a mammoth, I'm saying hello. Don't stop me.", "Jak zobaczymy mamuta, przywitam się. Nie zatrzymuj mnie."), t("Quiet road. I hate quiet roads.", "Cicha droga. Nienawidzę cichych dróg.")],
      town: [t("Too many walls. Nothing to hunt but bargains.", "Za dużo murów. Nie ma na co polować, tylko na okazje.")], inn: [t("Bring me the biggest thing on the menu. Alive, if possible.", "Przynieś mi największą rzecz z karty. Żywą, jeśli się da.")],
      win: [t("Too small. Next!", "Za mały. Następny!")], lose: [t("Bite four. I'm counting it.", "Ugryzienie cztery. Liczę to.")],
      loot: [t("Keep the gold. I want the tooth.", "Zatrzymaj złoto. Ja chcę ząb.")], kill: { troll: [t("For Brokk. Well, a bit for Brokk.", "Za Brokka. No, trochę za Brokka.")], beast: [t("Clean kill. Mostly.", "Czyste zabicie. Prawie.")], dragon: [t("Oh, I'm in love.", "Och, zakochałam się.")] },
      weather: { snow: [t("Snow shows tracks. Snow's my friend.", "Śnieg pokazuje ślady. Śnieg to mój kumpel.")], rain: [t("Rain washes tracks. Rain owes me.", "Deszcz zmywa ślady. Deszcz mi wisi.")] },
      place: { Kynesgrove: [t("The Lodge. Smells like oil and bragging.", "Loża. Pachnie olejem i przechwałkami.")], Dawnstar: [t("The Pale. Home of everything that ever bit me.", "Biel. Dom wszystkiego, co mnie kiedyś ugryzło.")] },
      choice: { brave: [t("Now you're talking.", "No, teraz gadasz.")], careful: [t("Careful is how you die old and bored.", "Ostrożnie to sposób, żeby umrzeć starym i znudzonym.")] },
    },
    interject: [{ tags: ["beast"], line: t("Ask where it sleeps. Everything has to sleep.", "Zapytaj, gdzie śpi. Wszystko musi spać.") }, { tags: ["bribe"], line: t("Pay him in teeth. Wait, no, that's just me.", "Zapłać mu zębami. Czekaj, nie, to tylko ja tak mam.") }],
    pairs: {
      nc_kaskar: [[t("You're the biggest troll I never killed.", "Jesteś największym trollem, którego nie zabiłam."), t("Kaskar grateful.", "Kaskar wdzięczny.")]],
      nc_odalys: [[t("Write this down: tusks, not horns. People get it wrong.", "Zapisz: kły, nie rogi. Ludzie się mylą."), t("I'm not your scribe. ...Tusks. Fine.", "Nie jestem twoją skrybą. ...Kły. Niech będzie.")]],
      nc_hrolf: [[t("You're the first draugr I've wanted to have a drink with.", "Jesteś pierwszym draugrem, z którym chciałabym się napić."), t("And you, madam, are the first Orc who has asked. I accept.", "A pani jest pierwszą Orczycą, która zaproponowała. Przyjmuję.")]],
      nc_mirri: [[t("Can I hold the spider?", "Mogę potrzymać pająka?"), t("Duchess holds YOU. If she likes you. She doesn't.", "To Duchess trzyma CIEBIE. Jeśli cię lubi. Nie lubi.")]],
      nc_gunnhild: [[t("Grandmother, you'd have made a great hunter.", "Babciu, byłaby z ciebie świetna łowczyni."), t("I was, girl. I hunted husbands. Caught three.", "Byłam, dziewczyno. Polowałam na mężów. Złowiłam trzech.")]],
    },
    saga: { title: t("Old Mother Hunger", "Stara Matka Głód"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_grima_s1", obj: t("Ask Grima about the name on the Lodge board.", "Zapytaj Grimę o imię na tablicy Loży."), text: t("She keeps touching a tooth on her necklace.", "Ciągle dotyka zęba na swoim naszyjniku.") },
        { kind: "go", place: "Kynesgrove", obj: t("Go with Grima to the Lodge in Kynesgrove and take the contract.", "Idź z Grimą do Loży w Kynesgrove i weź kontrakt."), text: t("The board has her name in red.", "Na tablicy jej imię jest na czerwono.") },
        { kind: "talk", dlg: "nc_grima_s3", obj: t("Hunt Old Mother Hunger, then talk to Grima.", "Upoluj Starą Matkę Głód, potem porozmawiaj z Grimą."), text: t("Nine winters. One troll.", "Dziewięć zim. Jeden troll.") },
      ],
      ability: { name: t("Hunter's Mark", "Znak łowcy"), type: "strike", val: 0.35, desc: t("marks the biggest thing in the fight and hits it where the Lodge says it hurts most", "znakuje największą rzecz w walce i uderza tam, gdzie według Loży boli najbardziej") },
      gear: { id: "nc_grima_axe", item: { name: "Brokk's Last Word", pl: "Ostatnie słowo Brokka", slot: "weapon", hands: 2, skill: "Two-Handed", damage: 21, weight: 22, value: 1100 } } },
    keepsake: { id: "tk_nc_mentors_tooth", name: t("Keepsake: Mentor's Tooth", "Pamiątka: Ząb mistrza"), desc: t("Brokk's tooth, not the troll's. Grima says it bites harder than either.", "Ząb Brokka, nie trolla. Grima mówi, że gryzie mocniej niż oba."), value: 340,
      pfx: [["out", 0.06, {}]], on: [{ ev: "kill", ch: 0.35, do: { sp: 10 }, say: "Brokk would've laughed" }] },
  });

  // ================================================================ HROLF OF THE BARROW
  R("nc_hrolf_meet", { who: { name: HROLF, comp: "nc_hrolf" }, tags: ["meet", "undead"], start: "a", nodes: {
    a: { say: t("Ah. A living guest. Forgive the dust, I have not tidied in three thousand years. I am Hrolf, son of no one you would know. I am... looking for my wife.", "Ach. Żywy gość. Wybacz kurz, nie sprzątałem od trzech tysięcy lat. Jestem Hrolf, syn nikogo, kogo byś znał. Szukam... mojej żony."), opts: [
      { text: t("Your wife?", "Żony?"), go: "wife" }, join("nc_hrolf"), end("I'll leave you to your dust.", "Zostawiam cię z twoim kurzem.") ] },
    wife: { say: t("Ásdís. We were to be wed the morning the barrow was sealed. I woke this winter, and I remember her. The others here remember nothing. I would rather remember and grieve. Will you walk with an old corpse?", "Ásdís. Mieliśmy się pobrać tego ranka, gdy zapieczętowano kurhan. Obudziłem się tej zimy i ją pamiętam. Inni tutaj nie pamiętają niczego. Wolę pamiętać i opłakiwać. Przejdziesz się ze starym trupem?"), opts: [join("nc_hrolf"), later()] },
  } });
  R("nc_hrolf_s1", { who: { name: HROLF, comp: "nc_hrolf" }, party: true, tags: ["saga", "undead"], start: "a", nodes: {
    a: { say: t("A priest in Windhelm read me an old burial list. 'Ásdís, wife of Ketil the fisher, laid in Shroud Hearth.' Wife of Ketil. ...I should like to see her grave. I should like to see who Ketil was.", "Kapłan w Wichrowym Tronie przeczytał mi starą listę pochówków. »Ásdís, żona Ketila rybaka, złożona w Shroud Hearth.« Żona Ketila. ...Chciałbym zobaczyć jej grób. Chciałbym zobaczyć, kim był Ketil."), opts: [
      end("Let's go to Shroud Hearth.", "Chodźmy do Shroud Hearth.", { do: [{ saga: ["nc_hrolf", 1] }, { loyal: ["nc_hrolf", 5] }] }), later() ] },
  } });
  R("nc_hrolf_s3", { who: { name: t("Ásdís's grave", "Grób Ásdís"), title: t("Shroud Hearth Barrow", "Kurhan Całunnego Paleniska") }, party: true, tags: ["saga", "undead", "kind"], start: "a", nodes: {
    a: { say: t("A small stone. On it, a fisherman's knot, and under the knot, in older runes: 'I waited forty winters, Hrolf. Then I lived. Find me by the torc.' A bronze torc lies on the stone, green with age.", "Mały kamień. Na nim węzeł rybacki, a pod węzłem, starszymi runami: »Czekałam czterdzieści zim, Hrolfie. Potem żyłam. Znajdziesz mnie po naszyjniku.« Na kamieniu leży brązowy torkwes, zielony ze starości."), opts: [
      { text: t("Hrolf?", "Hrolfie?"), go: "b" } ] },
    b: { say: t("She lived. She married a fisherman and she lived, and she left me the torc so I would know where she sleeps. ...I am not sad. I did not know a dead man could be this glad.", "Żyła. Wyszła za rybaka i żyła, i zostawiła mi torkwes, żebym wiedział, gdzie śpi. ...Nie jestem smutny. Nie wiedziałem, że martwy człowiek może być taki rad."), opts: [
      end("She remembered you too.", "Ona też cię pamiętała.", { do: [{ saga: ["nc_hrolf", 3] }, { loyal: ["nc_hrolf", 10] }] }) ] },
  } });
  COMPANIONS.def("nc_hrolf", {
    name: HROLF, short: t("Hrolf", "Hrolf"), race: "nord", sex: "m", arch: "warrior", cap: 60, hp: 220, dmg: 13, kit: ["iron_greatsword", "iron_armor"],
    personality: t("A draugr who remembers. Speaks slowly, wears ancient armour, has glowing blue eyes. Courtly, old-fashioned, horrified by modern food.", "Draugr, który pamięta. Mówi powoli, nosi starożytną zbroję, ma świecące niebieskie oczy. Dworski, staroświecki, przerażony współczesnym jedzeniem."),
    humour: [t("You put cheese ON bread now? Barbarians.", "Teraz kładziecie ser NA chlebie? Barbarzyńcy."), t("In my day a sword lasted a lifetime. Several, in my case.", "Za moich czasów miecz starczał na całe życie. W moim przypadku na kilka.")],
    likes: { kind: 1, brave: 1, pious: 1 }, hates: { theft: 2, cruel: 1 },
    yes: [t("Honourably done.", "Honorowo.")], no: [t("My ancestors frown. Well. I frown. I am my ancestors.", "Moi przodkowie się marszczą. No. Ja się marszczę. Jestem swoimi przodkami.")],
    recruit: { how: "hidden", place: "Yngol Barrow", need: { level: 12 }, dlg: "nc_hrolf_meet", hint: t("Something in Yngol Barrow is sweeping the floor. Politely.", "Coś w Kurhanie Yngola zamiata podłogę. Uprzejmie.") },
    banter: {
      road: [t("These roads are very straight. Who has time to make a straight road? Have none of you wars to attend?", "Te drogi są bardzo proste. Kto ma czas budować prostą drogę? Nie macie żadnych wojen?"), t("The mountains have not moved. Good. Something should be loyal.", "Góry się nie przesunęły. Dobrze. Coś powinno być wierne."),
        t("I keep hearing a song I knew. Then I realise it is the wind.", "Ciągle słyszę pieśń, którą znałem. Potem rozumiem, że to wiatr."), t("I do not sleep. I wait politely until morning.", "Nie śpię. Grzecznie czekam do rana."),
        t("My knees creak. My knees have creaked for three thousand years. I am used to it.", "Kolana mi skrzypią. Skrzypią od trzech tysięcy lat. Przywykłem."), t("Your people laugh more than mine did. I approve.", "Twoi ludzie śmieją się więcej niż moi. Pochwalam."),
        t("If I fall apart, collect the pieces. In order, please.", "Jeśli się rozpadnę, pozbieraj kawałki. W kolejności, proszę."), t("Ásdís would have liked this valley. She liked everything green.", "Ásdís polubiłaby tę dolinę. Lubiła wszystko, co zielone.")],
      town: [t("People stare. I bow. They stare harder.", "Ludzie się gapią. Kłaniam się. Gapią się mocniej.")], inn: [t("What is this 'sweetroll'? It is a cake that has given up.", "Co to jest ta »słodka bułka«? To ciasto, które się poddało.")],
      win: [t("They fought well. For people with no ancestors watching.", "Walczyli dobrze. Jak na ludzi, na których nie patrzą przodkowie.")], lose: [t("I have been dead before. This is milder.", "Już raz byłem martwy. To jest łagodniejsze.")],
      kill: { undead: [t("Rest, cousin. Remember nothing.", "Odpocznij, kuzynie. Nic nie pamiętaj.")], demon: [t("No honour in it. Begone.", "Żadnego honoru w tym. Precz.")] },
      weather: { snow: [t("Snow. Like the morning they sealed the door.", "Śnieg. Jak tego ranka, gdy zamknęli drzwi.")], fog: [t("Fog. I feel at home.", "Mgła. Czuję się jak w domu.")] },
      place: { "Yngol Barrow": [t("My old room. Do not look under the bed.", "Mój stary pokój. Nie zaglądaj pod łóżko.")], Windhelm: [t("They built a city on my hunting grounds. Well done, I suppose.", "Zbudowali miasto na moich terenach łowieckich. Brawo, chyba.")] },
      choice: { kind: [t("A noble heart.", "Szlachetne serce.")], theft: [t("We do not rob graves. I say this with some feeling.", "Nie okradamy grobów. Mówię to z pewnym uczuciem.")] },
    },
    interject: [{ tags: ["undead"], line: t("Speak gently. The dead hear more than you think.", "Mów łagodnie. Martwi słyszą więcej, niż myślisz.") }, { tags: ["pious"], line: t("In my day we left mead for the gods. Try mead.", "Za moich czasów zostawialiśmy bogom miód. Spróbuj miodu.") }],
    pairs: {
      nc_ottar: [[t("You are a priest of Arkay? Then you are my landlord.", "Jesteś kapłanem Arkaya? To znaczy, że jesteś moim właścicielem."), t("I'm... technically defrocked. You can stay.", "Ja jestem... formalnie wyklęty. Możesz zostać.")]],
      nc_brenna: [[t("Madam Warden, your stew. Is it a weapon?", "Pani Strażniczko, ten gulasz. Czy to broń?"), t("It is now.", "Od teraz tak.")]],
      nc_gunnhild: [[t("Madam, you remind me of my grandmother.", "Pani przypomina mi moją babkę."), t("Your grandmother's been dead three thousand years, you cheeky corpse.", "Twoja babka nie żyje od trzech tysięcy lat, ty bezczelny trupie.")]],
      nc_ingrid: [[t("You are from a valley that kept the old ways? Do you still dance the long dance?", "Pochodzisz z doliny, która zachowała stare zwyczaje? Tańczycie jeszcze długi taniec?"), t("Every midsummer! Do you want to learn? You'd be the oldest dancer ever.", "Co przesilenie! Chcesz się nauczyć? Byłbyś najstarszym tancerzem w historii.")]],
    },
    saga: { title: t("Hrolf's Wedding", "Wesele Hrolfa"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_hrolf_s1", obj: t("Ask Hrolf what the priest in Windhelm read him.", "Zapytaj Hrolfa, co przeczytał mu kapłan w Wichrowym Tronie."), text: t("He keeps saying the name Ketil.", "Ciągle powtarza imię Ketil.") },
        { kind: "go", place: "Shroud Hearth Barrow", obj: t("Go with Hrolf to Shroud Hearth Barrow.", "Idź z Hrolfem do Kurhanu Shroud Hearth."), text: t("Somewhere inside is a small stone with a fisherman's knot.", "Gdzieś w środku jest mały kamień z węzłem rybackim.") },
        { kind: "talk", dlg: "nc_hrolf_s3", obj: t("Find Ásdís's grave.", "Znajdź grób Ásdís."), text: t("Three thousand years late, still on time.", "Spóźniony o trzy tysiące lat, a jednak na czas.") },
      ],
      ability: { name: t("Grave-Cold", "Grobowy chłód"), type: "guard", val: 0.3, desc: t("stands in front of you, cold as a barrow, and freezes whoever hits him", "staje przed tobą, zimny jak kurhan, i mrozi każdego, kto go uderzy") },
      gear: { id: "nc_hrolf_blade", item: { name: "The Long-Promised Blade", pl: "Długo obiecane ostrze", slot: "weapon", hands: 2, skill: "Two-Handed", damage: 20, weight: 20, value: 1050 } } },
    keepsake: { id: "tk_nc_wedding_torc", name: t("Keepsake: Wedding Torc", "Pamiątka: Weselny torkwes"), desc: t("Green bronze. Ásdís left it so Hrolf would know where to find her. He'd like you to wear it.", "Zielony brąz. Ásdís zostawiła go, żeby Hrolf wiedział, gdzie ją znaleźć. Chce, żebyś go nosił."), value: 360,
      pfx: [["in", -0.05, {}]], on: [{ ev: "block", do: { stagger: 1 }, say: "the torc goes cold as a barrow" }] },
  });

  // ================================================================ OLD GUNNHILD
  R("nc_gunnhild_meet", { who: { name: GUNN, comp: "nc_gunnhild" }, tags: ["meet", "kind"], start: "a", nodes: {
    a: { say: t("Well, don't stand there like a wet goat. My village forgot me, my knees forgot me, and my last husband forgot to stay alive. You haven't forgotten me yet. That's a start. I'm coming with you.", "No, nie stój jak zmokła koza. Wioska mnie zapomniała, kolana mnie zapomniały, a ostatni mąż zapomniał żyć dalej. Ty jeszcze mnie nie zapomniałeś. To jakiś początek. Idę z tobą."), opts: [
      join("nc_gunnhild"),
      { text: t("Isn't the road dangerous for you?", "Czy droga nie jest dla ciebie niebezpieczna?"), go: "danger" }, later() ] },
    danger: { say: t("For me? Child, I'm the dangerous thing on the road. I once insulted a bandit so hard he became a farmer.", "Dla mnie? Dziecko, to ja jestem niebezpieczną rzeczą na drodze. Raz tak obraziłam bandytę, że został rolnikiem."), opts: [join("nc_gunnhild"), later()] },
  } });
  R("nc_gunnhild_s1", { who: { name: GUNN, comp: "nc_gunnhild" }, party: true, tags: ["saga", "kind"], start: "a", nodes: {
    a: { say: t("I never told you why they forgot me. Ten winters ago my boy Sven drowned. The whole village grieved so hard the fishing stopped. Something whispered: give me the grief. They did. It took Sven, and me with him. I'm the only one who kept him. Take me to his marker at Windward Ruins.", "Nigdy ci nie powiedziałam, czemu mnie zapomnieli. Dziesięć zim temu utonął mój chłopak, Sven. Cała wioska tak go opłakiwała, że przestali łowić ryby. Coś szepnęło: oddajcie mi żal. Oddali. Zabrało Svena, a ze Svenem mnie. Tylko ja go zachowałam. Zaprowadź mnie do jego kamienia przy Ruinach od Wichru."), opts: [
      end("I'll take you.", "Zaprowadzę cię.", { do: [{ saga: ["nc_gunnhild", 1] }, { loyal: ["nc_gunnhild", 5] }] }), later() ] },
  } });
  R("nc_gunnhild_s3", { who: { name: GUNN, comp: "nc_gunnhild" }, party: true, tags: ["saga", "kind"], start: "a", nodes: {
    a: { say: t("Here. He liked this rock. Said it looked like a seal. It doesn't. ...I could go back and make them remember. I know the way. They'd get Sven back, and all that crying with him.", "Tutaj. Lubił tę skałę. Mówił, że wygląda jak foka. Nie wygląda. ...Mogłabym wrócić i sprawić, że sobie przypomną. Znam sposób. Odzyskaliby Svena, a razem z nim cały ten płacz."), opts: [
      { text: t("Let them remember. Grief is part of love.", "Niech pamiętają. Żal to część miłości."), go: "back" },
      { text: t("Let them be. You remember him for all of them.", "Zostaw ich. Ty pamiętasz go za nich wszystkich."), go: "keep" } ] },
    back: { say: t("Hah. You sound like my mother. She was right too, the old witch. I'll write them a letter. A very rude letter. With Sven in it.", "Ha. Gadasz jak moja matka. Ona też miała rację, stara wiedźma. Napiszę im list. Bardzo niegrzeczny list. Ze Svenem w środku."), opts: [end("Make it extra rude.", "Niech będzie wyjątkowo niegrzeczny.", { do: [{ saga: ["nc_gunnhild", 3] }, { loyal: ["nc_gunnhild", 10] }, { flag: "nc_gunnhild_letter" }] })] },
    keep: { say: t("...Yes. I'll carry him. I've carried heavier. I carried my second husband home from the inn every night for twenty years.", "...Tak. Poniosę go. Nosiłam cięższe rzeczy. Dwadzieścia lat co noc nosiłam drugiego męża z karczmy do domu."), opts: [end("He's in good hands.", "Jest w dobrych rękach.", { do: [{ saga: ["nc_gunnhild", 3] }, { loyal: ["nc_gunnhild", 10] }] })] },
  } });
  COMPANIONS.def("nc_gunnhild", {
    name: GUNN, short: t("Gunnhild", "Gunnhild"), race: "nord", sex: "f", arch: "healer", cap: 60, hp: 150, dmg: 9, kit: ["iron_dagger", "leather_armor"],
    personality: t("A Nord grandmother in her seventies with a cane and the sharpest tongue in the Pale. Blunt and hilarious. Insults bandits into retreating.", "Nordycka babcia po siedemdziesiątce, z laską i najostrzejszym językiem w Bieli. Bezpośrednia i przezabawna. Wyzwiskami zmusza bandytów do odwrotu."),
    humour: [t("I'm not old. I'm vintage. Like mead. Mead that hits you with a cane.", "Nie jestem stara. Jestem leżakowana. Jak miód. Miód, który bije laską."), t("Three husbands, child. I know exactly how to win an argument with a troll.", "Trzech mężów, dziecko. Dokładnie wiem, jak wygrać kłótnię z trollem.")],
    likes: { kind: 1, brave: 1 }, hates: { cruel: 2, careful: 1 },
    yes: [t("Finally, some sense.", "Nareszcie trochę rozumu.")], no: [t("I've slapped people for less.", "Za mniejsze rzeczy ludzi już spoliczkowałam.")],
    recruit: { how: "quest", place: "Dawnstar", need: { flag: "nc_gunnhild_ok" }, dlg: "nc_gunnhild_meet", hint: t("Old Gunnhild is in Dawnstar, telling the harbour what she thinks of it.", "Stara Gunnhild jest w Gwieździe Zarannej i mówi portowi, co o nim myśli.") },
    banter: {
      road: [t("Walk faster. I'm seventy-three and I'm overtaking you.", "Idź szybciej. Mam siedemdziesiąt trzy lata i cię wyprzedzam."), t("That cloud looks like my first husband. Useless and full of wind.", "Ta chmura wygląda jak mój pierwszy mąż. Bezużyteczna i pełna wiatru."),
        t("When I was your age I walked to Winterhold and back for a good cheese. Uphill. Both ways.", "W twoim wieku chodziłam do Zimowej Twierdzy i z powrotem po dobry ser. Pod górę. W obie strony."), t("Eat something. You look like a candle that's given up.", "Zjedz coś. Wyglądasz jak świeczka, która się poddała."),
        t("I've knitted you a scarf. It's ugly. You'll wear it.", "Zrobiłam ci szalik na drutach. Jest brzydki. Będziesz go nosić."), t("My knees say rain. My knees are never wrong. My husbands were, often.", "Kolana mówią, że będzie padać. Kolana nigdy się nie mylą. Mężowie często."),
        t("Bandits! ...No, it's a bush. Still, I'd have given it a piece of my mind.", "Bandyci! ...Nie, to krzak. I tak bym mu nagadała."), t("Sven would've loved this. He loved anything with a view and a snack.", "Sven by to pokochał. Kochał wszystko, co miało widok i przekąskę.")],
      town: [t("Look at these people. Not one of them wearing a proper coat.", "Spójrz na tych ludzi. Ani jeden w porządnym płaszczu.")], inn: [t("Mead. Not the cheap one. I'm old, not stupid.", "Miód. Nie ten tani. Jestem stara, nie głupia.")],
      win: [t("And STAY down.", "I LEŻ.")], lose: [t("I'm fine. I'm just checking the floor for crumbs.", "Nic mi nie jest. Sprawdzam tylko, czy na podłodze nie ma okruchów.")],
      gold: [t("Save some. For my funeral. It'll be a big one.", "Odłóż trochę. Na mój pogrzeb. Będzie wielki.")], kill: { bandit: [t("Should've listened to your grandmother.", "Trzeba było słuchać babci.")], demon: [t("Out! Out of my north!", "Precz! Precz z mojej północy!")] },
      weather: { snow: [t("Proper weather. Builds character.", "Porządna pogoda. Hartuje charakter.")], rain: [t("Told you. Knees.", "A nie mówiłam. Kolana.")] },
      place: { Dawnstar: [t("Smells like fish and regret. I love it.", "Pachnie rybą i żalem. Uwielbiam.")], "Windward Ruins": [t("Sven's rock. Doesn't look like a seal.", "Skała Svena. Nie wygląda jak foka.")] },
      choice: { kind: [t("Good. I raised you well. I didn't raise you, but still.", "Dobrze. Dobrze cię wychowałam. Nie wychowałam cię, ale jednak.")], cruel: [t("Don't make me get the cane.", "Nie każ mi sięgać po laskę.")] },
    },
    interject: [{ tags: ["bribe"], line: t("Pay him? I'll pay him a slap.", "Zapłacić mu? Zapłacę mu w twarz.") }, { tags: ["crime"], line: t("I knew his mother. She'd be ashamed.", "Znałam jego matkę. Byłoby jej wstyd.") }, { tags: ["kind"], line: t("Be nice, the poor thing looks hungry.", "Bądź {g:miły|miła}, biedactwo wygląda na głodne.") }],
    pairs: {
      nc_torb: [[t("Twenty years in a gate and you came out in THAT collar?", "Dwadzieścia lat w bramie, a ty wyszedłeś w TYM kołnierzyku?"), t("It was very fashionable in 1-- in my day.", "To było bardzo modne w roku... za moich czasów.")]],
      nc_saska: [[t("Cats shouldn't play cards, dear.", "Koty nie powinny grać w karty, kochana."), t("Saska is a Khajiit, Grandmother. And Saska wins sometimes!", "Saska jest Khajiitką, babciu. I Saska czasem wygrywa!"), t("No you don't.", "Nie, nie wygrywasz.")]],
      nc_kaskar: [[t("Who knitted you that pot?", "Kto ci wydziergał ten garnek?"), t("Pot not knitted. Pot pot.", "Garnek nie dziergany. Garnek garnek."), t("I'll make you a cosy for it.", "Zrobię ci na niego pokrowiec.")]],
      nc_elspeth: [[t("Take that mask off, girl, I want to see if you're eating.", "Zdejmij tę maskę, dziewczyno, chcę zobaczyć, czy jesz."), t("Madam, I would sooner duel a dragon.", "Pani, wolałabym pojedynkować się ze smokiem.")]],
    },
    saga: { title: t("The Last Who Remembers", "Ostatnia, która pamięta"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_gunnhild_s1", obj: t("Ask Gunnhild why her village forgot her.", "Zapytaj Gunnhild, czemu wioska ją zapomniała."), text: t("She's knitting something very small.", "Robi na drutach coś bardzo małego.") },
        { kind: "go", place: "Windward Ruins", obj: t("Go with Gunnhild to Sven's marker at Windward Ruins.", "Idź z Gunnhild do kamienia Svena przy Ruinach od Wichru."), text: t("A rock that doesn't look like a seal.", "Skała, która nie wygląda jak foka.") },
        { kind: "talk", dlg: "nc_gunnhild_s3", obj: t("Talk to Gunnhild at Sven's rock.", "Porozmawiaj z Gunnhild przy skale Svena."), text: t("She could make them remember.", "Mogłaby sprawić, że sobie przypomną.") },
      ],
      ability: { name: t("Scold", "Bura"), type: "guard", val: 0.35, desc: t("tells a foe exactly what she thinks of it; it hits her instead of you, and she barely notices", "mówi wrogowi dokładnie, co o nim myśli; wróg bije ją zamiast ciebie, a ona ledwo to zauważa") },
      gear: { id: "nc_gunnhild_cane", item: { name: "Gunnhild's Cane", pl: "Laska Gunnhild", slot: "weapon", hands: 1, skill: "One-Handed", damage: 10, weight: 6, value: 700 } } },
    keepsake: { id: "tk_nc_knitting_needles", name: t("Keepsake: Gunnhild's Knitting Needles", "Pamiątka: Druty Gunnhild"), desc: t("Two needles and a half-finished scarf. Ugly. Warm. You'll wear it.", "Dwa druty i niedokończony szalik. Brzydki. Ciepły. Będziesz go nosić."), value: 300,
      pfx: [["in", -0.04, {}], ["regensp", 0.1, {}]] },
  });

  // ================================================================ ARNBJORN THE ASHBORN
  R("nc_arnbjorn_meet", { who: { name: ARN, comp: "nc_arnbjorn" }, tags: ["meet", "kind"], start: "a", nodes: {
    a: { say: t("I'm a smith without a forge, from a town without a name. I'm told that's a very poetic sentence. I'd rather have the forge. I can carry your things. And mend them. Mostly mend them.", "Jestem kowalem bez kuźni, z miasta bez nazwy. Podobno to bardzo poetyckie zdanie. Wolałbym kuźnię. Mogę nosić twoje rzeczy. I je naprawiać. Głównie naprawiać."), opts: [
      join("nc_arnbjorn"),
      { text: t("A town without a name?", "Miasta bez nazwy?"), go: "town" }, later() ] },
    town: { say: t("Ashwick. The Ashfold took it, and the name went with it. I say it every morning so it doesn't go far. Ashwick. ...Sorry. That's iron-ic of me to bring up. Get it? Iron.", "Ashwick. Popielisko je zabrało, a nazwa poszła razem z nim. Mówię ją co rano, żeby nie odeszła daleko. Ashwick. ...Przepraszam. Wiem, wykuwam temat. Rozumiesz? Wykuwam."), opts: [join("nc_arnbjorn"), later()] },
  } });
  R("nc_arnbjorn_s1", { who: { name: ARN, comp: "nc_arnbjorn" }, party: true, tags: ["saga", "kind"], start: "a", nodes: {
    a: { say: t("The Wardens have a gate they can't close. No lock holds. Brenna's people asked every smith in the north. Nobody would. Because of my old lock. I want to make them a new one. A true one. At the Skyforge, if they'll let me near it.", "Strażnicy mają bramę, której nie mogą zamknąć. Żaden zamek nie trzyma. Ludzie Brenny pytali każdego kowala na północy. Nikt nie chciał. Przez mój stary zamek. Chcę zrobić im nowy. Prawdziwy. W Niebiańskiej Kuźni, jeśli mnie do niej dopuszczą."), opts: [
      end("Let's go to Whiterun.", "Chodźmy do Białej Grani.", { do: [{ saga: ["nc_arnbjorn", 1] }, { loyal: ["nc_arnbjorn", 5] }] }), later() ] },
  } });
  R("nc_arnbjorn_s3", { who: { name: t("Eorlund Gray-Mane", "Eorlund Szarogrzywy"), title: t("the Skyforge, Whiterun", "Niebiańska Kuźnia, Biała Grań") }, party: true, tags: ["saga", "kind"], start: "a", nodes: {
    a: { say: t("Big lad wants my forge. Says he made the Vigil's lock. Says it never failed, and that's the problem. ...Fine. One night. Don't break my anvil.", "Wielki chłopak chce mojej kuźni. Mówi, że zrobił zamek Czuwania. Mówi, że nigdy nie zawiódł i właśnie w tym problem. ...Niech będzie. Jedna noc. Nie złam mi kowadła."), opts: [{ text: t("Arnbjorn?", "Arnbjornie?"), go: "b" }] },
    b: { say: t("All night the hammer rings. At dawn Arnbjorn holds up a lock with a keyhole in the shape of a hearth. \"This one opens from the inside too. For anyone who wants to come home.\" He's crying a bit. He says it's the smoke.", "Całą noc dzwoni młot. O świcie Arnbjorn unosi zamek z dziurką od klucza w kształcie paleniska. „Ten otwiera się też od środka. Dla każdego, kto chce wrócić do domu.” Trochę płacze. Mówi, że to od dymu."), opts: [
      end("It's beautiful.", "Jest piękny.", { do: [{ saga: ["nc_arnbjorn", 3] }, { loyal: ["nc_arnbjorn", 10] }, { flag: "nc_hearth_lock" }] }) ] },
  } });
  COMPANIONS.def("nc_arnbjorn", {
    name: ARN, short: t("Arnbjorn", "Arnbjorn"), race: "nord", sex: "m", arch: "warrior", cap: 60, hp: 230, dmg: 13, kit: ["steel_mace", "steel_armor", "steel_shield"],
    personality: t("A Nord blacksmith from a town the Ashfold ate, ash still in his beard. A gentle giant, grieving, who can't stop making puns about metal.", "Nordycki kowal z miasta, które pochłonęło Popielisko, z popiołem wciąż w brodzie. Łagodny olbrzym w żałobie, który nie może przestać żartować o metalu."),
    humour: [t("I'd tell you a joke about iron, but it might be too heavy.", "Opowiedziałbym ci dowcip o żelazie, ale mógłby być za ciężki."), t("Steel yourself. That's a smith joke. They're all smith jokes.", "Zahartuj się. To kowalski dowcip. Wszystkie moje są kowalskie.")],
    likes: { kind: 2, careful: 1 }, hates: { cruel: 2, daedra: 1 },
    yes: [t("Good work. Solid.", "Dobra robota. Solidna.")], no: [t("That's... brittle. Like bad steel.", "To jest... kruche. Jak zła stal.")],
    recruit: { how: "quest", place: "Ashfold Rim Camp", need: { flag: "nc_arnbjorn_ok" }, dlg: "nc_arnbjorn_meet", hint: t("Arnbjorn is mending everyone's pots at the Ashfold Rim Camp for free. He'd come with you if you asked.", "Arnbjorn za darmo naprawia wszystkim garnki w obozie na skraju Popieliska. Poszedłby z tobą, gdyby go poprosić.") },
    banter: {
      road: [t("Ashwick. Still remember it. Ashwick.", "Ashwick. Wciąż pamiętam. Ashwick."), t("Your sword needs an edge. I can hear it. It's whining.", "Twój miecz potrzebuje ostrza. Słyszę to. Marudzi."),
        t("I made a lock once that was too good. Imagine being too good at something.", "Kiedyś zrobiłem zamek, który był za dobry. Wyobraź sobie, że jesteś w czymś za dobry."), t("Nice horseshoe on that horse. Not mine. Mine are nicer.", "Ładna podkowa u tego konia. Nie moja. Moje są ładniejsze."),
        t("When this is over I'll build a forge with a big window. To watch people come home.", "Kiedy to się skończy, zbuduję kuźnię z dużym oknem. Żeby patrzeć, jak ludzie wracają do domu."), t("I talk to my hammer. Don't laugh. It's a good listener.", "Rozmawiam z młotem. Nie śmiej się. Dobrze słucha."),
        t("The ash in my beard won't wash out. I've stopped trying. It's home.", "Popiół z brody nie chce się zmyć. Przestałem próbować. To dom."), t("Iron forgives. You heat it, you try again. People should be more like iron.", "Żelazo wybacza. Rozgrzewasz je, próbujesz jeszcze raz. Ludzie powinni być bardziej jak żelazo.")],
      town: [t("Every town has a smith. Every smith has a grudge. I'll say hello anyway.", "Każde miasto ma kowala. Każdy kowal ma urazę. I tak się przywitam.")], inn: [t("A big bowl of anything. I'm a big bowl of man.", "Dużą miskę czegokolwiek. Jestem dużą miską człowieka.")],
      win: [t("Hammered it out.", "Wykute.")], lose: [t("Just... cooling down. Like a good blade.", "Tylko... stygnę. Jak dobre ostrze.")],
      loot: [t("Ooh, good rivets. Can I keep the rivets?", "O, dobre nity. Mogę zatrzymać nity?")], kill: { demon: [t("For Ashwick.", "Za Ashwick.")], dwemer: [t("Beautiful work. Shame it tried to kill us.", "Piękna robota. Szkoda, że próbowała nas zabić.")] },
      weather: { ash: [t("Ash again. It's like the sky is a cold forge.", "Znowu popiół. Jakby niebo było zimną kuźnią.")], snow: [t("Snow's nice. Snow isn't ash.", "Śnieg jest miły. Śnieg to nie popiół.")] },
      place: { "Ashfold Rim Camp": [t("My neighbours. What's left. They wave with whatever hand still works.", "Moi sąsiedzi. To, co zostało. Machają tą ręką, która jeszcze działa.")], Whiterun: [t("The Skyforge. I'd give my left arm to work there. I need my left arm, though.", "Niebiańska Kuźnia. Oddałbym lewą rękę, żeby tam pracować. Choć lewa ręka mi się przydaje.")] },
      choice: { kind: [t("That's tempered right.", "Dobrze zahartowane.")], cruel: [t("That cracks something. In both of us.", "To coś pęka. W nas obu.")] },
    },
    interject: [{ tags: ["daedra"], line: t("Ask what it's made of. Everything's made of something.", "Zapytaj, z czego to jest zrobione. Wszystko z czegoś jest.") }, { tags: ["greed"], line: t("Pay a fair price. Smiths remember.", "Zapłać uczciwą cenę. Kowale pamiętają.") }],
    pairs: {
      nc_brenna: [[t("Warden, about that lock.", "Strażniczko, co do tego zamka."), t("Don't, Arnbjorn. It wasn't the lock that failed. It was us.", "Nie, Arnbjornie. To nie zamek zawiódł. To my.")]],
      nc_nilsa: [[t("You count, I hammer. We'd make a good shop.", "Ty liczysz, ja kuję. Byłby z nas dobry warsztat."), t("Sorry, but your prices would be far too fair.", "Przepraszam, ale twoje ceny byłyby o wiele za uczciwe.")]],
      nc_hrolf: [[t("May I look at your armour? It's three thousand years old and still holding.", "Mogę obejrzeć twoją zbroję? Ma trzy tysiące lat i wciąż trzyma."), t("Gently, smith. It is the only thing about me that is not falling apart.", "Delikatnie, kowalu. To jedyna rzecz we mnie, która się nie rozpada.")]],
      nc_unnamed: [[t("I'll forge you a name tag. Any name you like.", "Wykuję ci plakietkę z imieniem. Jakim zechcesz."), t("The Unnamed scratches in the dirt: NOT YET. THANK YOU.", "Bezimienny drapie w ziemi: JESZCZE NIE. DZIĘKUJĘ.")]],
    },
    saga: { title: t("A New Lock", "Nowy zamek"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_arnbjorn_s1", obj: t("Ask Arnbjorn why he keeps sketching keyholes.", "Zapytaj Arnbjorna, czemu ciągle rysuje dziurki od klucza."), text: t("They're all shaped like hearths.", "Wszystkie mają kształt palenisk.") },
        { kind: "go", place: "Whiterun", obj: t("Go with Arnbjorn to the Skyforge in Whiterun.", "Idź z Arnbjornem do Niebiańskiej Kuźni w Białej Grani."), text: t("He'll need the hottest fire in the north.", "Będzie potrzebował najgorętszego ognia na północy.") },
        { kind: "talk", dlg: "nc_arnbjorn_s3", obj: t("Ask Eorlund to lend the Skyforge.", "Poproś Eorlunda o pożyczenie Niebiańskiej Kuźni."), text: t("One night. Don't break the anvil.", "Jedna noc. Nie złam kowadła.") },
      ],
      ability: { name: t("Field Repairs", "Polowe naprawy"), type: "heal", val: 0.3, desc: t("hammers your dents out mid-fight; your armour holds again and you breathe easier", "w środku walki wyklepuje twoje wgniecenia; zbroja znów trzyma, a ty łapiesz oddech") },
      gear: { id: "nc_arnbjorn_hammer", item: { name: "Ashwick's Anvil", pl: "Kowadło Ashwick", slot: "weapon", hands: 1, skill: "One-Handed", damage: 13, weight: 16, value: 950 } } },
    keepsake: { id: "tk_nc_last_horseshoe", name: t("Keepsake: Last Horseshoe", "Pamiątka: Ostatnia podkowa"), desc: t("The last thing Arnbjorn made in Ashwick. Still a little warm, somehow.", "Ostatnia rzecz, jaką Arnbjorn wykuł w Ashwick. Jakimś cudem wciąż lekko ciepła."), value: 320,
      pfx: [["temper", 1, {}], ["travel", 0.04, {}]] },
  });

  // ================================================================ LADY ELSPETH COLDHARBOUR
  R("nc_elspeth_meet", { who: { name: ELS, comp: "nc_elspeth" }, tags: ["meet", "town"], start: "a", nodes: {
    a: { say: t("You know my secret and you have not run screaming to the Wardens. How refreshingly rude. Very well: I shall accompany you. Someone must make you look elegant.", "Znasz mój sekret i nie pobiegłeś z krzykiem do Strażników. Jakże odświeżająco niegrzeczne. Dobrze więc: będę ci towarzyszyć. Ktoś musi sprawić, żebyś wyglądał elegancko."), opts: [
      join("nc_elspeth"),
      { text: t("Will you ever take the mask off?", "Zdejmiesz kiedyś maskę?"), go: "mask" }, later() ] },
    mask: { say: t("Darling, the mask IS the face. The face underneath belongs to someone else. I'm still deciding whether to give it back.", "Kochanie, maska TO JEST twarz. Twarz pod spodem należy do kogoś innego. Wciąż się zastanawiam, czy ją oddać."), opts: [join("nc_elspeth"), later()] },
  } });
  R("nc_elspeth_s1", { who: { name: ELS, comp: "nc_elspeth" }, party: true, tags: ["saga", "town"], start: "a", nodes: {
    a: { say: t("The woman whose face I wear is alive. Elspeth, the real one. She lives in a cottage near Dragon Bridge and she writes poems nobody reads. I want to meet her. I want to know whether I stole her life or saved it.", "Kobieta, której twarz noszę, żyje. Elspeth, ta prawdziwa. Mieszka w chacie koło Smoczego Mostu i pisze wiersze, których nikt nie czyta. Chcę ją poznać. Chcę wiedzieć, czy ukradłam jej życie, czy je ocaliłam."), opts: [
      end("Let's go to Dragon Bridge.", "Chodźmy do Smoczego Mostu.", { do: [{ saga: ["nc_elspeth", 1] }, { loyal: ["nc_elspeth", 5] }] }), later() ] },
  } });
  R("nc_elspeth_s3", { who: { name: t("Elspeth, the poet", "Elspeth, poetka"), title: t("Dragon Bridge", "Smoczy Most") }, party: true, tags: ["saga", "kind", "town"], start: "a", nodes: {
    a: { say: t("A tired woman with ink on her cheek opens the door, looks at the mask for a long time and says: \"Oh. You're the one who went to all the balls. Thank goodness. I hated balls.\"", "Zmęczona kobieta z atramentem na policzku otwiera drzwi, długo patrzy na maskę i mówi: „Och. To ty chodziłaś na wszystkie bale. Dzięki bogom. Nienawidziłam bali.”"), opts: [
      { text: t("You're not angry?", "Nie jesteś zła?"), go: "b" } ] },
    b: { say: t("\"Angry? You took the duels and the dinners and left me the poems. Keep the name. I'll be 'Els'. ...Do you want tea? You look like you've never been offered tea.\" Behind the mask, Elspeth laughs, and it is not elegant at all.", "„Zła? Wzięłaś pojedynki i kolacje, a mnie zostawiłaś wiersze. Zatrzymaj imię. Ja będę »Els«. ...Napijesz się herbaty? Wyglądasz, jakby nikt ci nigdy nie zaproponował herbaty.” Za maską Elspeth się śmieje, i to wcale nie elegancko."), opts: [
      end("Stay for tea.", "Zostań na herbatę.", { do: [{ saga: ["nc_elspeth", 3] }, { loyal: ["nc_elspeth", 10] }] }) ] },
  } });
  COMPANIONS.def("nc_elspeth", {
    name: ELS, short: t("Elspeth", "Elspeth"), race: "breton", sex: "f", arch: "spellsword", cap: 60, hp: 150, dmg: 13, kit: ["elven_sword", "leather_armor"],
    personality: t("A Breton noble duelist in a mask she never removes. Elegant, vain and secretly kind. Duels for sport. Once a Smiler's copy who chose to stay human.", "Bretońska szlachcianka i pojedynkowiczka w masce, której nigdy nie zdejmuje. Elegancka, próżna i potajemnie dobra. Pojedynkuje się dla sportu. Kiedyś kopia Uśmiechniętego, która wybrała bycie człowiekiem."),
    humour: [t("I don't sweat. I glisten. Strategically.", "Ja się nie pocę. Ja lśnię. Strategicznie."), t("Mud. On my boots. I shall be writing to someone about this.", "Błoto. Na moich butach. Napiszę w tej sprawie do kogoś.")],
    likes: { brave: 1, kind: 1, careful: 1 }, hates: { cruel: 2, greed: 1 },
    yes: [t("Exquisite.", "Wyborne.")], no: [t("How dreadfully common.", "Jakie okropnie pospolite.")],
    recruit: { how: "rival", place: "Solitude", need: { flag: "nc_elspeth_ok" }, dlg: "nc_elspeth_meet", hint: t("Lady Elspeth is in Solitude, pretending she didn't enjoy losing to you. Or winning. She's vague about it.", "Lady Elspeth jest w Samotni i udaje, że nie sprawiła jej przyjemności porażka z tobą. Albo zwycięstwo. Mówi o tym mgliście.") },
    banter: {
      road: [t("Walk with your chin up. The road should feel honoured.", "Idź z podniesioną głową. Droga powinna czuć się zaszczycona."), t("I've counted four Smilers in this hold. Three are tax collectors. One is a very good baker.", "Naliczyłam w tym holdzie czterech Uśmiechniętych. Trzech to poborcy. Jeden to bardzo dobry piekarz."),
        t("A duel is a conversation with better posture.", "Pojedynek to rozmowa z lepszą postawą."), t("Sometimes I forget whose memories I'm having. Then I have tea.", "Czasem zapominam, czyje wspomnienia mam. Wtedy piję herbatę."),
        t("Do try not to bleed on my cloak. It's borrowed. From myself.", "Postaraj się nie krwawić na mój płaszcz. Jest pożyczony. Od samej siebie."), t("I'm told I was 'made'. Darling, everyone is made. I simply had a stranger tailor.", "Mówią, że zostałam »zrobiona«. Kochanie, każdy jest zrobiony. Ja po prostu miałam dziwniejszego krawca."),
        t("When I lunge, look away. It's rude to stare at genius.", "Kiedy robię wypad, odwróć wzrok. Gapienie się na geniusz jest niegrzeczne."), t("You'd look wonderful in a mask. Not mine. Get your own.", "Wyglądałbyś cudownie w masce. Nie w mojej. Zdobądź własną.")],
      town: [t("Finally, civilisation. Or at least, curtains.", "Nareszcie cywilizacja. A przynajmniej zasłony.")], inn: [t("Wine. Not that one. The one they're hiding.", "Wino. Nie to. To, które chowają.")],
      win: [t("Touché.", "Trafiona, zatopiona.")], lose: [t("A dramatic pause. Not a fall.", "Dramatyczna pauza. Nie upadek.")],
      kill: { demon: [t("I know your kind. I declined.", "Znam twój rodzaj. Odmówiłam.")], bandit: [t("Shocking footwork.", "Szokująca praca nóg.")] },
      weather: { rain: [t("The rain is ruining the mask. I shall sulk.", "Deszcz niszczy maskę. Będę się dąsać.")], fog: [t("Fog. How mysterious of the weather. I approve.", "Mgła. Jak tajemniczo ze strony pogody. Pochwalam.")] },
      place: { Solitude: [t("The Bard College. Where I won, and you won, and we both pretend otherwise.", "Kolegium Bardów. Gdzie wygrałam ja, i wygrałeś ty, i oboje udajemy, że było inaczej.")], "Dragon Bridge": [t("She lives here. The other me. I'm told she's lovely.", "Ona tu mieszka. Ta druga ja. Ponoć jest urocza.")] },
      choice: { kind: [t("Kindness. How unfashionable. I adore it.", "Dobroć. Jakie niemodne. Uwielbiam.")], cruel: [t("That was beneath you. Well beneath. Down by the boots.", "To było poniżej twojego poziomu. Daleko poniżej. Przy butach.")] },
    },
    interject: [{ tags: ["town"], line: t("Let me. I speak fluent noble.", "Pozwól mi. Mówię płynnie po szlachecku.") }, { tags: ["daedra"], line: t("It's smiling too much. I'd know.", "Za dużo się uśmiecha. Ja bym wiedziała.") }],
    pairs: {
      nc_odalys: [[t("You keep notes on me, wizard.", "Robisz o mnie notatki, czarodziejko."), t("You're the most interesting Smiler I've ever met. Former Smiler.", "Jesteś najciekawszym Uśmiechniętym, jakiego spotkałam. Byłym Uśmiechniętym."), t("Underline 'former', darling.", "Podkreśl »byłym«, kochanie.")]],
      nc_saska: [[t("Your bracelets clash.", "Twoje bransoletki się gryzą."), t("Saska's bracelets are having a conversation.", "Bransoletki Saski rozmawiają ze sobą.")]],
      nc_hrolf: [[t("Ser Hrolf, may I have this dance?", "Panie Hrolfie, czy mogę prosić o ten taniec?"), t("I have not danced in three thousand years, my lady. I shall step on everything.", "Nie tańczyłem od trzech tysięcy lat, pani. Nadepnę na wszystko.")]],
      nc_mirri: [[t("Little mage, your spider is staring at me.", "Mała magiczko, twój pająk się na mnie gapi."), t("I'm NOT little. And Duchess stares at everyone who wears lace.", "NIE jestem mała. A Duchess gapi się na każdego, kto nosi koronki.")]],
    },
    saga: { title: t("The Spare Face", "Zapasowa twarz"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_elspeth_s1", obj: t("Ask Elspeth whose face is under the mask.", "Zapytaj Elspeth, czyja twarz jest pod maską."), text: t("She's polishing the mask again. It's already shiny.", "Znów poleruje maskę. Już się błyszczy.") },
        { kind: "go", place: "Dragon Bridge", obj: t("Go with Elspeth to Dragon Bridge.", "Idź z Elspeth do Smoczego Mostu."), text: t("A cottage, a poet and a face.", "Chata, poetka i twarz.") },
        { kind: "talk", dlg: "nc_elspeth_s3", obj: t("Knock on the poet's door.", "Zapukaj do drzwi poetki."), text: t("Elspeth is very still.", "Elspeth stoi bardzo nieruchomo.") },
      ],
      ability: { name: t("Riposte", "Riposta"), type: "strike", val: 0.3, desc: t("parries the next blow with a bored sigh and answers it with interest", "paruje następny cios ze znudzonym westchnieniem i odpowiada z nawiązką") },
      gear: { id: "nc_elspeth_blade", item: { name: "Second Thought", pl: "Namysł", slot: "weapon", hands: 1, skill: "One-Handed", damage: 12, weight: 8, value: 1000 } } },
    keepsake: { id: "tk_nc_spare_mask", name: t("Keepsake: Spare Mask", "Pamiątka: Zapasowa maska"), desc: t("Silver and very elegant. Wear it and people tell you the truth. Mostly about your boots.", "Srebrna i bardzo elegancka. Kto ją nosi, temu ludzie mówią prawdę. Głównie o jego butach."), value: 360,
      pfx: [["enctalk", 0.06, {}], ["dodge", 0.03, {}]] },
  });

  // ================================================================ SELA BRIGHTWATER
  R("nc_sela_meet", { who: { name: SELA, comp: "nc_sela" }, tags: ["meet", "sea"], start: "a", nodes: {
    a: { say: t("Captain Sela Brightwater, of the Sólskin. Well, of what's left. Forty men frozen in the ice and one captain who wasn't aboard. Every chart of the Far-North is on my arms. You need a navigator. I need a reason to stop drinking. Shake?", "Kapitan Sela Jasnowoda, z »Sólskina«. No, z tego, co zostało. Czterdziestu ludzi zamarzniętych w lodzie i jedna kapitan, której nie było na pokładzie. Każda mapa Dalekiej Północy jest na moich rękach. Potrzebujesz nawigatora. Ja potrzebuję powodu, żeby przestać pić. Ręka?"), opts: [
      join("nc_sela"),
      { text: t("Why weren't you aboard?", "Czemu nie było cię na pokładzie?"), go: "why" }, later() ] },
    why: { say: t("I was ashore, winning at cards. First time in my life. Worst night of my life. Don't play cards with me.", "Byłam na lądzie, wygrywałam w karty. Pierwszy raz w życiu. Najgorsza noc mojego życia. Nie graj ze mną w karty."), opts: [join("nc_sela"), later()] },
  } });
  R("nc_sela_s1", { who: { name: SELA, comp: "nc_sela" }, party: true, tags: ["saga", "sea"], start: "a", nodes: {
    a: { say: t("The ice around my ship isn't weather. It's Ithrael's. Somewhere at Captain's Vigil there's a frozen lighthouse fire. Light it, and the ice remembers it's water. I want my crew back. Then I want to find whoever froze them and teach them a shanty. A long one.", "Lód wokół mojego statku to nie pogoda. To robota Ithraela. Gdzieś w Strażnicy Kapitana jest zamarznięty ogień latarni. Rozpal go, a lód przypomni sobie, że jest wodą. Chcę odzyskać załogę. A potem chcę znaleźć tego, kto ich zamroził, i nauczyć go szanty. Długiej."), opts: [
      end("To Captain's Vigil.", "Do Strażnicy Kapitana.", { do: [{ saga: ["nc_sela", 1] }, { loyal: ["nc_sela", 5] }] }), later() ] },
  } });
  R("nc_sela_s3", { who: { name: SELA, comp: "nc_sela" }, party: true, tags: ["saga", "sea"], start: "a", nodes: {
    a: { say: t("The lighthouse fire catches. Out on the floes, ice cracks like gunshots. One by one, forty sailors gasp, cough, swear. The first mate's first words: \"Captain. You won at cards, didn't you.\"", "Ogień latarni zajmuje się. Na krze lód pęka jak wystrzały. Jeden po drugim czterdziestu marynarzy łapie oddech, kaszle, klnie. Pierwsze słowa pierwszego oficera: „Kapitanie. Wygrałaś w karty, co?”"), opts: [
      { text: t("Sela?", "Selo?"), go: "b" } ] },
    b: { say: t("I was going to hunt Ithrael to the end of the ice. ...Revenge can wait. My lads need soup. Lots of soup. And a captain who stays aboard.", "Miałam ścigać Ithraela aż na koniec lodu. ...Zemsta może poczekać. Moi chłopcy potrzebują zupy. Dużo zupy. I kapitana, który zostaje na pokładzie."), opts: [
      end("Go get them soup.", "Idź zrobić im zupę.", { do: [{ saga: ["nc_sela", 3] }, { loyal: ["nc_sela", 10] }, { flag: "nc_sela_crew" }] }) ] },
  } });
  COMPANIONS.def("nc_sela", {
    name: SELA, short: t("Sela", "Sela"), race: "redguard", sex: "f", arch: "archer", cap: 60, hp: 165, dmg: 13, kit: ["long_bow", "hide_armor"],
    personality: t("A Redguard sailor and Far-North expert with sea-charts tattooed down her arms. Swaggering, generous, sings shanties badly.", "Redgardzka żeglarka i znawczyni Dalekiej Północy, z mapami morskimi wytatuowanymi na rękach. Zawadiacka, hojna, fatalnie śpiewa szanty."),
    humour: [t("I can't swim. Never needed to. I'm a captain. Captains float on reputation.", "Nie umiem pływać. Nigdy nie musiałam. Jestem kapitanem. Kapitanowie unoszą się na reputacji."), t("Sing with me! No? Wise.", "Śpiewaj ze mną! Nie? Mądrze.")],
    likes: { brave: 2, kind: 1 }, hates: { careful: 1, cruel: 1 },
    yes: [t("Aye! Full sail!", "Tak jest! Pełne żagle!")], no: [t("That's a leak in the hull, that is.", "To jest dziura w kadłubie, ot co.")],
    recruit: { how: "quest", place: "Rime Landing", need: { flag: "nc_sela_ok" }, dlg: "nc_sela_meet", hint: t("Sela Brightwater is at Rime Landing, singing to the ice. The ice isn't enjoying it.", "Sela Jasnowoda jest na Szronowym Nabrzeżu i śpiewa do lodu. Lód nie jest zachwycony.") },
    banter: {
      road: [t("Land's too still. I keep waiting for it to roll.", "Ląd jest za spokojny. Ciągle czekam, aż się zakołysze."), t("Wind's from the north-north-east. I can smell it on my left arm.", "Wiatr z północy, od północnego wschodu. Czuję go na lewej ręce."),
        t("♪ Oh the whale was big and the ale was small… ♪ No? Fine.", "♪ Ach, wieloryb był duży, a piwo małe… ♪ Nie? Dobra."), t("Forty names. I say them every night. Want to hear? It takes a while.", "Czterdzieści imion. Mówię je co noc. Chcesz posłuchać? Trochę to trwa."),
        t("This tattoo is the route to Rimehaven. This one's a mermaid. Long story. Bad decisions.", "Ten tatuaż to droga do Rimehaven. Ten to syrena. Długa historia. Złe decyzje."), t("You walk like a landsman. That's not an insult. Mostly.", "Chodzisz jak szczur lądowy. To nie obelga. Prawie."),
        t("If you see a seal, wave. They're good luck. And they wave back.", "Jak zobaczysz fokę, pomachaj. Przynoszą szczęście. I odmachują."), t("Never won at cards again. Never will. I lose on purpose now.", "Już nigdy nie wygrałam w karty. Nigdy nie wygram. Teraz przegrywam celowo.")],
      town: [t("Where's the harbour? A town without a harbour is just a big tavern with walls.", "Gdzie jest port? Miasto bez portu to po prostu duża karczma z murami.")], inn: [t("Rum. No rum? Then whatever burns.", "Rum. Nie ma rumu? To cokolwiek, co pali.")],
      win: [t("Sunk 'em!", "Zatopione!")], lose: [t("Man overboard. That's me. I'm the man.", "Człowiek za burtą. To ja. Ja jestem tym człowiekiem.")],
      kill: { demon: [t("Tell Ithrael Sela says hello.", "Przekaż Ithraelowi pozdrowienia od Seli.")], beast: [t("Should've stayed in the sea, friend.", "Trzeba było zostać w morzu, przyjacielu.")] },
      weather: { snow: [t("North weather. My weather.", "Północna pogoda. Moja pogoda.")], storm: [t("Ha! Now THIS is sailing weather!", "Ha! O, TO jest pogoda do żeglowania!")] },
      place: { "Rime Landing": [t("My lads are out there. Frozen mid-shout.", "Moi chłopcy są tam. Zamarznięci w pół krzyku.")], Dawnstar: [t("Good harbour. Bad cards.", "Dobry port. Złe karty.")] },
      choice: { brave: [t("That's a captain's call.", "To decyzja godna kapitana.")], careful: [t("Slow and steady drowns too, friend.", "Powoli i ostrożnie też się tonie, przyjacielu.")] },
    },
    interject: [{ tags: ["sea"], line: t("Ask about the tides. Everyone lies about the tides.", "Zapytaj o pływy. Wszyscy kłamią o pływach.") }, { tags: ["bribe"], line: t("I'll throw in a song. That's usually worth more than gold. Or less.", "Dorzucę piosenkę. Zwykle jest warta więcej niż złoto. Albo mniej.") }],
    pairs: {
      nc_saska: [[t("Cards tonight, cat?", "Karty dziś wieczorem, kocico?"), t("Saska thought you never win.", "Saska myślała, że ty nigdy nie wygrywasz."), t("I don't. That's why I'm asking.", "Nie wygrywam. Dlatego pytam.")]],
      nc_hessa: [[t("You'd make a great bosun. Pay's terrible.", "Byłby z ciebie świetny bosman. Płaca fatalna."), t("Finally. A job description I understand.", "Nareszcie. Opis stanowiska, który rozumiem.")]],
      nc_ingrid: [[t("You've never seen the sea, valley girl?", "Nigdy nie widziałaś morza, dziewczyno z doliny?"), t("Is it really bigger than a lake? Is it bigger than TWO lakes?", "Naprawdę jest większe niż jezioro? Większe niż DWA jeziora?")]],
      nc_gunnhild: [[t("Grandmother, sing with me!", "Babciu, śpiewaj ze mną!"), t("I'd rather be eaten by a horker.", "Wolałabym, żeby mnie zjadł mors.")]],
    },
    saga: { title: t("Thaw", "Odwilż"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_sela_s1", obj: t("Ask Sela about the ice around her ship.", "Zapytaj Selę o lód wokół jej statku."), text: t("She keeps looking at the floes.", "Ciągle patrzy na krę.") },
        { kind: "go", place: "Captain's Vigil", obj: t("Go with Sela to Captain's Vigil.", "Idź z Selą do Strażnicy Kapitana."), text: t("A frozen lighthouse fire.", "Zamarznięty ogień latarni.") },
        { kind: "talk", dlg: "nc_sela_s3", obj: t("Light the lighthouse fire with Sela.", "Rozpal z Selą ogień latarni."), text: t("Forty names, waiting.", "Czterdzieści imion, czeka.") },
      ],
      ability: { name: t("Sea Legs", "Morskie nogi"), type: "volley", val: 3, desc: t("shrugs off ice and slowness and looses three arrows like a broadside", "otrząsa się z lodu i spowolnienia i wypuszcza trzy strzały jak salwę burtową") },
      gear: { id: "nc_sela_bow", item: { name: "The Sólskin's Last Rigging", pl: "Ostatni takielunek »Sólskina«", slot: "weapon", hands: 2, skill: "Archery", damage: 14, weight: 10, value: 1000 } } },
    keepsake: { id: "tk_nc_frozen_compass", name: t("Keepsake: Frozen Compass", "Pamiątka: Zamarznięty kompas"), desc: t("Its needle points home, wherever home is today.", "Igła wskazuje dom, gdziekolwiek jest dzisiaj."), value: 340,
      pfx: [["travel", 0.06, {}]], on: [{ ev: "turn", ch: 0.15, do: { sp: 6 }, say: "the needle swings home" }] },
  });

  // ================================================================ MIRRI UNDERHILL (+ Duchess)
  R("nc_mirri_meet", { who: { name: MIRRI, comp: "nc_mirri" }, tags: ["meet", "beast"], start: "a", nodes: {
    a: { say: t("Before you say anything: I'm an adult. Thirty-four. Hedge-mage, graduated, with honours, from a hedge. This is Duchess. She's a spider. She's also an adult. We're coming with you, because my idiot brother is happy here and I need to hit something.", "Zanim cokolwiek powiesz: jestem dorosła. Trzydzieści cztery lata. Magiczka żywopłotowa, absolwentka, z wyróżnieniem, żywopłotu. To jest Duchess. To pająk. Też dorosła. Idziemy z tobą, bo mój durny brat jest tu szczęśliwy, a ja muszę coś uderzyć."), opts: [
      join("nc_mirri"),
      { text: t("Can I pet Duchess?", "Mogę pogłaskać Duchess?"), go: "pet" }, later() ] },
    pet: { say: t("You can TRY. ...She's letting you. She's never let anyone. Fine. FINE. You're coming with us whether you like it or not.", "Możesz SPRÓBOWAĆ. ...Pozwala ci. Nigdy nikomu nie pozwoliła. Dobra. DOBRA. Idziesz z nami, czy ci się to podoba, czy nie."), opts: [join("nc_mirri"), later()] },
  } });
  R("nc_mirri_s1", { who: { name: MIRRI, comp: "nc_mirri" }, party: true, tags: ["saga", "beast"], start: "a", nodes: {
    a: { say: t("Fennick sent a letter. Through a sheep. Don't ask. It says 'come to Hearth Grove, big news'. If he's joined a cult I'm setting the grove on fire. Duchess, stop looking at me like that.", "Fennick przysłał list. Przez owcę. Nie pytaj. Napisał »przyjdź do Gaju Paleniska, wielka nowina«. Jeśli wstąpił do kultu, podpalam gaj. Duchess, przestań tak na mnie patrzeć."), opts: [
      end("To Hearth Grove. No fire.", "Do Gaju Paleniska. Bez ognia.", { do: [{ saga: ["nc_mirri", 1] }, { loyal: ["nc_mirri", 5] }] }), later() ] },
  } });
  R("nc_mirri_s3", { who: { name: t("Fennick Underhill", "Fennick Podgórek"), title: t("Hearth Grove, Vaalheim", "Gaj Paleniska, Vaalheim") }, party: true, tags: ["saga", "kind", "beast"], start: "a", nodes: {
    a: { say: t("A tall, cheerful Bosmer with straw in his hair grabs Mirri and lifts her off the ground. \"We're having a baby! Sigrun and me! You're going to be an aunt!\"", "Wysoki, wesoły Bosmer ze słomą we włosach chwyta Mirri i unosi ją nad ziemię. „Będziemy mieli dziecko! Sigrun i ja! Zostaniesz ciocią!”"), opts: [
      { text: t("What do you say, Mirri?", "Co ty na to, Mirri?"), go: "b" } ] },
    b: { say: t("\"Put me DOWN.\" He does. She stares at him. Then she hugs him so hard Duchess has to hold on with all eight legs. \"...If it's short, I'm teaching it everything. Everything.\"", "„Postaw mnie.” Stawia. Ona się w niego wpatruje. Potem przytula go tak mocno, że Duchess musi trzymać się wszystkimi ośmioma nogami. „...Jeśli będzie niskie, nauczę je wszystkiego. Wszystkiego.”"), opts: [
      end("Aunt Mirri.", "Ciocia Mirri.", { do: [{ saga: ["nc_mirri", 3] }, { loyal: ["nc_mirri", 10] }] }) ] },
  } });
  COMPANIONS.def("nc_mirri", {
    name: MIRRI, short: t("Mirri", "Mirri"), race: "bosmer", sex: "f", arch: "conjurer", cap: 60, hp: 120, dmg: 11, kit: ["mage_robes", "iron_dagger"],
    personality: t("A Bosmer hedge-mage, very short and very angry about it (she's an adult). Sarcastic and fierce, with a pet spider named Duchess.", "Bosmerska magiczka żywopłotowa, bardzo niska i bardzo na to zła (jest dorosła). Sarkastyczna i zadziorna, z pajęczycą o imieniu Duchess."),
    humour: [t("Say 'little' one more time. Duchess is hungry.", "Powiedz »mała« jeszcze raz. Duchess jest głodna."), t("I'm not short. Everything else is just showing off.", "Nie jestem niska. Wszystko inne się po prostu popisuje.")],
    likes: { brave: 1, beast: 2 }, hates: { careful: 1, cruel: 1 },
    yes: [t("Ha! Even Duchess approves.", "Ha! Nawet Duchess to pochwala.")], no: [t("Duchess is disappointed. I'm furious.", "Duchess jest rozczarowana. Ja jestem wściekła.")],
    recruit: { how: "quest", place: "Vaalheim", need: { flag: "nc_mirri_ok" }, dlg: "nc_mirri_meet", hint: t("Mirri Underhill is in Vaalheim, kicking a fence. Her spider is watching.", "Mirri Podgórka jest w Vaalheimie i kopie płot. Jej pajęczyca się przygląda.") },
    banter: {
      road: [t("Duchess wants to walk. Duchess, no. Your legs are tiny. ...Don't look at me like that.", "Duchess chce iść sama. Duchess, nie. Masz malutkie nogi. ...Nie patrz tak na mnie."), t("I can see under every table in every inn. You'd be amazed what's under tables.", "Widzę pod każdym stołem w każdej karczmie. Zdziwiłbyś się, co jest pod stołami."),
        t("Fennick was always taller. Always happier. Always EVERYTHING-ier.", "Fennick zawsze był wyższy. Zawsze szczęśliwszy. Zawsze WSZYSTKO-bardziej."), t("If a giant steps on me, tell my brother I said he's an idiot.", "Jeśli nadepnie na mnie olbrzym, powiedz bratu, że powiedziałam, że jest durniem."),
        t("Duchess bit a bandit last week. He's fine. He's a farmer now.", "Duchess ugryzła w zeszłym tygodniu bandytę. Nic mu nie jest. Jest teraz rolnikiem."), t("Hedge magic is real magic. It's just shorter. Like me. STOP.", "Magia żywopłotowa to prawdziwa magia. Po prostu niższa. Jak ja. PRZESTAŃ."),
        t("I'm going to carry a ladder one day. Just to make a point.", "Pewnego dnia będę nosić drabinę. Tak dla zasady."), t("Spiders are misunderstood. So am I. We have a lot in common.", "Pająki są źle rozumiane. Ja też. Dużo nas łączy.")],
      town: [t("Everyone's looking at Duchess. Good. Look at Duchess. Not at me.", "Wszyscy patrzą na Duchess. Dobrze. Patrzcie na Duchess. Nie na mnie.")], inn: [t("A full-size mug. FULL size.", "Kufel normalnego rozmiaru. NORMALNEGO.")],
      win: [t("Who's little now? You. You're little now. You're on the ground.", "Kto jest teraz mały? Ty. Ty jesteś teraz mały. Leżysz na ziemi.")], lose: [t("I'm not down. I'm just closer to the floor than usual.", "Nie leżę. Jestem tylko bliżej podłogi niż zwykle.")],
      kill: { spider: [t("Sorry, cousin. Duchess says sorry too.", "Przepraszam, kuzynko. Duchess też przeprasza.")], troll: [t("Big ones fall loudest.", "Duzi upadają najgłośniej.")] },
      weather: { rain: [t("Duchess hates rain. I hate rain. We're a team.", "Duchess nienawidzi deszczu. Ja nienawidzę deszczu. Jesteśmy drużyną.")], snow: [t("Snow up to my knees. Which is not very high. Shut up.", "Śnieg po kolana. Co nie jest zbyt wysoko. Cicho.")] },
      place: { Vaalheim: [t("Fennick's sheep. Golden. Show-offs.", "Owce Fennicka. Złote. Popisują się.")], "Hearth Grove": [t("He's here somewhere. Grinning, probably.", "Jest tu gdzieś. Pewnie się szczerzy.")] },
      choice: { brave: [t("Bold. Duchess likes bold.", "Odważnie. Duchess lubi odwagę.")], careful: [t("You're as careful as my brother. That's not a compliment.", "Jesteś {g:ostrożny|ostrożna} jak mój brat. To nie komplement.")] },
    },
    interject: [{ tags: ["beast"], line: t("Let Duchess talk to it. She's very persuasive.", "Niech Duchess z tym pogada. Jest bardzo przekonująca.") }, { tags: ["town"], line: t("He's looking down at me. Literally. I'll handle this.", "Patrzy na mnie z góry. Dosłownie. Ja to załatwię.") }],
    pairs: {
      nc_kaskar: [[t("Kaskar, don't you dare feed Duchess cheese again.", "Kaskar, nie waż się znowu karmić Duchess serem."), t("Duchess like cheese.", "Duchess lubić ser."), t("...She does. Traitor.", "...Lubi. Zdrajczyni.")]],
      nc_torb: [[t("You're scared of doors? I'm scared of shelves. We all have our tall enemies.", "Boisz się drzwi? Ja boję się półek. Każdy ma swoich wysokich wrogów."), t("This is the most understood I've felt in twenty years.", "Pierwszy raz od dwudziestu lat ktoś mnie tak rozumie.")]],
      nc_ingrid: [[t("You grew up with my brother's sheep?", "Wychowałaś się z owcami mojego brata?"), t("They're very nice sheep! Your brother is very nice too!", "To bardzo miłe owce! Twój brat też jest bardzo miły!"), t("Ugh. Everyone says that.", "Uch. Wszyscy tak mówią.")]],
      nc_hessa: [[t("Do short people pay less?", "Niscy płacą mniej?"), t("Nobody pays me anything. You're at the right height for my list.", "Nikt mi nic nie płaci. Jesteś na idealnej wysokości dla mojej listy.")]],
    },
    saga: { title: t("Aunt Mirri", "Ciocia Mirri"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_mirri_s1", obj: t("Ask Mirri about the letter that came by sheep.", "Zapytaj Mirri o list, który przyszedł przez owcę."), text: t("It says 'big news'. She's terrified.", "Napisano w nim »wielka nowina«. Jest przerażona.") },
        { kind: "go", place: "Hearth Grove", obj: t("Go with Mirri to Hearth Grove in Vaalheim.", "Idź z Mirri do Gaju Paleniska w Vaalheimie."), text: t("No fire. Probably.", "Bez ognia. Chyba.") },
        { kind: "talk", dlg: "nc_mirri_s3", obj: t("Find Fennick in Hearth Grove.", "Znajdź Fennicka w Gaju Paleniska."), text: t("He's grinning, as predicted.", "Szczerzy się, zgodnie z przewidywaniami.") },
      ],
      ability: { name: t("Duchess", "Duchess"), type: "bleed", val: 0.35, desc: t("sends Duchess at a foe; her bite keeps burning for three turns", "posyła Duchess na wroga; jej ugryzienie pali jeszcze przez trzy tury") },
      gear: { id: "nc_mirri_staff", item: { name: "The Ladder", pl: "Drabina", slot: "weapon", hands: 2, skill: "Two-Handed", damage: 11, weight: 8, value: 850 } } },
    keepsake: { id: "tk_nc_duchess_silk", name: t("Keepsake: Duchess's Silk", "Pamiątka: Jedwab Duchess"), desc: t("A thread of spider silk, stronger than rope. Duchess spun it for you. That's a great honour, apparently.", "Nić pajęczego jedwabiu, mocniejsza niż lina. Duchess uprzędła ją dla ciebie. Ponoć to wielki zaszczyt."), value: 330,
      pfx: [["summon", 0.1, {}]], on: [{ ev: "hit", ch: 0.15, do: { bleed: 4 }, say: "Duchess approves" }] },
  });

  // ================================================================ INGRID SNOW-IN-SUMMER
  R("nc_ingrid_meet", { who: { name: INGRID, comp: "nc_ingrid" }, tags: ["meet", "kind"], start: "a", nodes: {
    a: { say: t("I did it! I left! Nobody's left the valley in three hundred years and I did it! What's that? Is that a chicken? We don't have chickens! Can I come with you? I want to see everything!", "Udało się! Wyszłam! Nikt nie opuścił doliny od trzystu lat, a ja to zrobiłam! Co to? To kura? U nas nie ma kur! Mogę iść z tobą? Chcę zobaczyć wszystko!"), opts: [
      join("nc_ingrid"),
      { text: t("Won't you miss home?", "Nie będziesz tęsknić za domem?"), go: "home" }, later() ] },
    home: { say: t("Every day. And Eirik. Especially Eirik. But he said: 'Go. Bring me back a story.' So I'm going to bring him the biggest story there is.", "Codziennie. I za Eirikiem. Zwłaszcza za Eirikiem. Ale on powiedział: »Idź. Przynieś mi opowieść.« Więc przyniosę mu największą opowieść, jaka istnieje."), opts: [join("nc_ingrid"), later()] },
  } });
  R("nc_ingrid_s1", { who: { name: INGRID, comp: "nc_ingrid" }, party: true, tags: ["saga", "kind"], start: "a", nodes: {
    a: { say: t("I've written Eirik thirty letters. I didn't know how to send them, so I've been carrying them. A traveller in Riverwood says there's a Vaalheim cheese-seller at the market. If he knows the way, maybe he can take them.", "Napisałam do Eirika trzydzieści listów. Nie wiedziałam, jak je wysłać, więc je noszę. Podróżny w Rzecznej Puszczy mówi, że na targu jest sprzedawca sera z Vaalheimu. Jeśli zna drogę, może je zabierze."), opts: [
      end("Let's go to Riverwood.", "Chodźmy do Rzecznej Puszczy.", { do: [{ saga: ["nc_ingrid", 1] }, { loyal: ["nc_ingrid", 5] }] }), later() ] },
  } });
  R("nc_ingrid_s3", { who: { name: t("the cheese-seller", "sprzedawca sera"), title: t("Riverwood", "Rzeczna Puszcza") }, party: true, tags: ["saga", "kind"], start: "a", nodes: {
    a: { say: t("Behind a stall of valley cheese stands a young man in a borrowed fur, very nervous, holding thirty-one letters. \"Ingrid? I... I left too. I wanted to see what you were seeing. I've been selling cheese for two months. I'm terrible at it.\"", "Za straganem z serami z doliny stoi młody mężczyzna w pożyczonym futrze, bardzo zdenerwowany, z trzydziestoma jeden listami w ręku. „Ingrid? Ja... też wyszedłem. Chciałem zobaczyć to, co ty widzisz. Od dwóch miesięcy sprzedaję ser. Strasznie mi to idzie.”"), opts: [
      { text: t("Ingrid, say something.", "Ingrid, powiedz coś."), go: "b" } ] },
    b: { say: t("Ingrid drops all thirty of her letters. Then she laughs, and kisses him over the cheese, and the whole market claps. \"We'll swap letters,\" she says. \"Then we'll see the sea. Together.\"", "Ingrid upuszcza wszystkie trzydzieści listów. Potem się śmieje i całuje go ponad serami, a cały targ bije brawo. „Zamienimy się listami” — mówi. „A potem zobaczymy morze. Razem.”"), opts: [
      end("Go see the sea.", "Idźcie zobaczyć morze.", { do: [{ saga: ["nc_ingrid", 3] }, { loyal: ["nc_ingrid", 10] }] }) ] },
  } });
  COMPANIONS.def("nc_ingrid", {
    name: INGRID, short: t("Ingrid", "Ingrid"), race: "nord", sex: "f", arch: "healer", cap: 60, hp: 145, dmg: 10, kit: ["iron_dagger", "leather_armor"],
    personality: t("A Nord woman from Vaalheim, the first in centuries to leave it. Wide-eyed and brave; everything surprises her: chickens, bards, money.", "Nordka z Vaalheimu, pierwsza od stuleci, która go opuściła. Ma szeroko otwarte oczy i dużo odwagi; wszystko ją zaskakuje: kury, bardowie, pieniądze."),
    humour: [t("Money is just little metal circles? And people FIGHT for them?", "Pieniądze to tylko małe metalowe kółeczka? I ludzie o nie WALCZĄ?"), t("A bard sang about a dragon and I cried. Then I found out he made it up. I cried more.", "Bard śpiewał o smoku i się popłakałam. Potem okazało się, że to zmyślił. Płakałam jeszcze bardziej.")],
    likes: { kind: 2, brave: 1 }, hates: { cruel: 2, greed: 1 },
    yes: [t("That was lovely!", "To było cudowne!")], no: [t("Oh. Is that... how it's done out here?", "Och. Czy tak... się to tutaj robi?")],
    recruit: { how: "quest", place: "Vaalheim", need: { flag: "nc_ingrid_ok" }, dlg: "nc_ingrid_meet", hint: t("Ingrid is at the edge of Vaalheim with a bag packed for three hundred years of adventures.", "Ingrid stoi na skraju Vaalheimu z torbą spakowaną na trzysta lat przygód.") },
    banter: {
      road: [t("A ROAD! Made by people! For walking ON!", "DROGA! Zrobiona przez ludzi! Do chodzenia PO NIEJ!"), t("Is that a cow? It's a horse. Is a horse a big cow?", "To krowa? To koń. Czy koń to duża krowa?"),
        t("Eirik would love this. Eirik loves everything. That's why I love Eirik.", "Eirik by to pokochał. Eirik kocha wszystko. Dlatego ja kocham Eirika."), t("In the valley we sing to the hearth every night. Can I sing to the campfire? It looks lonely.", "W dolinie co noc śpiewamy palenisku. Mogę zaśpiewać ognisku? Wygląda na samotne."),
        t("I tried to pay for an apple with a song. They said no. Rude apple people.", "Próbowałam zapłacić za jabłko piosenką. Odmówili. Niegrzeczni ludzie od jabłek."), t("The sky is the same out here! I thought it would be different. It's the same, but bigger.", "Niebo jest tu takie samo! Myślałam, że będzie inne. Jest takie samo, tylko większe."),
        t("I'm writing everything down for Eirik. 'Day forty: saw a goat on a roof.'", "Zapisuję wszystko dla Eirika. »Dzień czterdziesty: widziałam kozę na dachu.«"), t("Is everyone out here this brave? Or just you?", "Czy wszyscy tutaj są tacy odważni? Czy tylko ty?")],
      town: [t("So many people! Do they all know each other? They don't? How do they bear it?", "Tylu ludzi! Wszyscy się znają? Nie? Jak oni to wytrzymują?")], inn: [t("What's a 'tab'? Can I have one? Is it tasty?", "Co to jest »rachunek«? Mogę jeden? Jest smaczny?")],
      win: [t("We did it! Is it always this scary? It's fun scary!", "Udało się! Zawsze jest tak strasznie? To fajnie strasznie!")], lose: [t("Ow. Ow. Okay. Getting up. Brave face.", "Au. Au. Dobra. Wstaję. Dzielna mina.")],
      gold: [t("Shiny circles! For us?", "Błyszczące kółeczka! Dla nas?")], kill: { demon: [t("Stay away from my valley.", "Trzymaj się z dala od mojej doliny.")], beast: [t("Sorry, I'm sorry, I'm sorry.", "Przepraszam, przepraszam, przepraszam.")] },
      weather: { snow: [t("Snow! In the valley it only snowed once! Oh. That was the sad snow.", "Śnieg! W dolinie śnieg padał tylko raz! Och. To był ten smutny śnieg.")], rain: [t("Even the rain smells different out here.", "Nawet deszcz pachnie tu inaczej.")] },
      place: { Vaalheim: [t("Home. It looks so small from out here.", "Dom. Z zewnątrz wygląda na taki mały.")], Riverwood: [t("A mill! Like ours! But it squeaks!", "Młyn! Jak nasz! Ale skrzypi!")] },
      choice: { kind: [t("That's what we'd do in the valley!", "Tak byśmy zrobili w dolinie!")], cruel: [t("Is that... allowed?", "Czy to... wolno?")] },
    },
    interject: [{ tags: ["kind"], line: t("We could just ask nicely? It works in the valley.", "Moglibyśmy po prostu ładnie poprosić? W dolinie to działa.") }, { tags: ["greed"], line: t("Why does everything cost circles out here?", "Czemu tutaj wszystko kosztuje kółeczka?") }],
    pairs: {
      nc_ottar: [[t("You bake bread? In the valley, bread is holy.", "Pieczesz chleb? W dolinie chleb jest święty."), t("I've always thought so. Finally, someone agrees.", "Zawsze tak uważałem. Nareszcie ktoś się zgadza.")]],
      nc_saska: [[t("Saska, what are cards?", "Saska, co to są karty?"), t("Oh, little valley girl. Saska will teach you. For a small fee.", "Och, mała dziewczyno z doliny. Saska cię nauczy. Za drobną opłatą.")]],
      nc_elspeth: [[t("Your mask is so pretty! Can I try it?", "Twoja maska jest taka ładna! Mogę przymierzyć?"), t("Absolutely not. ...Perhaps a small one. Later.", "Absolutnie nie. ...Może małą. Później.")]],
      nc_mirri: [[t("Your brother's sheep miss you!", "Owce twojego brata za tobą tęsknią!"), t("Sheep don't miss people.", "Owce nie tęsknią za ludźmi."), t("These ones do! They're golden!", "Te tak! Są złote!")]],
    },
    saga: { title: t("Letters to Eirik", "Listy do Eirika"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_ingrid_s1", obj: t("Ask Ingrid about the bundle of letters in her bag.", "Zapytaj Ingrid o plik listów w jej torbie."), text: t("Thirty of them, tied with grass.", "Trzydzieści, związanych trawą.") },
        { kind: "go", place: "Riverwood", obj: t("Go with Ingrid to the market in Riverwood.", "Idź z Ingrid na targ w Rzecznej Puszczy."), text: t("A cheese-seller from Vaalheim.", "Sprzedawca sera z Vaalheimu.") },
        { kind: "talk", dlg: "nc_ingrid_s3", obj: t("Find the cheese-seller.", "Znajdź sprzedawcę sera."), text: t("He's very bad at selling cheese.", "Bardzo źle mu idzie sprzedawanie sera.") },
      ],
      ability: { name: t("Hearthsong", "Pieśń paleniska"), type: "heal", val: 0.35, desc: t("sings the valley's hearth-song; for a moment everyone remembers home and stands up straighter", "śpiewa pieśń paleniska z doliny; przez chwilę wszyscy pamiętają dom i stają prościej") },
      gear: { id: "nc_ingrid_shawl", item: { name: "Valley Shawl", pl: "Chusta z doliny", slot: "chest", type: "light", armor: 22, weight: 2, value: 800, aenchant: { key: "max:health", mag: 35, name: "Fortify Health" } } } },
    keepsake: { id: "tk_nc_valley_flower", name: t("Keepsake: Valley Flower", "Pamiątka: Kwiat z doliny"), desc: t("It never wilts. Ingrid says it's because it's happy to be out.", "Nigdy nie więdnie. Ingrid mówi, że to dlatego, że cieszy się, że wyszedł."), value: 320,
      on: [{ ev: "turn", ch: 0.2, do: { healPct: 0.03 }, say: "a breath of valley air" }] },
  });

  // ================================================================ THE UNNAMED
  R("nc_unnamed_meet", { who: { name: UNN, comp: "nc_unnamed" }, tags: ["meet", "daedra"], start: "a", nodes: {
    a: { say: t("The faceless figure kneels and writes in the ash with its chalk, in big careful letters, your name. Spelled wrong. Then it points at itself. Then at you. Then it writes: COME?", "Postać bez twarzy klęka i pisze kredą w popiele, wielkimi, starannymi literami, twoje imię. Z błędem. Potem wskazuje na siebie. Potem na ciebie. Potem pisze: IDZIEMY?"), opts: [
      join("nc_unnamed"),
      { text: t("Why my name?", "Czemu moje imię?"), go: "why" }, end("Not now.", "Nie teraz.") ] },
    why: { say: t("It writes slowly: HEARD IT. LIKED IT. HAD NONE. SORRY. Then, after a moment: CAN GIVE BACK.", "Pisze powoli: USŁYSZAŁEM. SPODOBAŁO SIĘ. NIE MIAŁEM ŻADNEGO. PRZEPRASZAM. Po chwili: MOGĘ ODDAĆ."), opts: [
      { text: t("Keep it. Come with me.", "Zatrzymaj je. Chodź ze mną."), do: [{ recruit: "nc_unnamed" }, { loyal: ["nc_unnamed", 5] }], end: true }, end("Not now.", "Nie teraz.") ] },
  } });
  R("nc_unnamed_s1", { who: { name: UNN, comp: "nc_unnamed" }, party: true, tags: ["saga", "daedra"], start: "a", nodes: {
    a: { say: t("The Unnamed scratches: WANT OWN NAME. NOT YOURS. BEFORE THE QUIET COMES. Then it draws a little picture of Whiterun and a question mark.", "Bezimienny drapie: CHCĘ WŁASNE IMIĘ. NIE TWOJE. ZANIM PRZYJDZIE CISZA. Potem rysuje małą Białą Grań i znak zapytania."), opts: [
      end("Whiterun it is. We'll find you a name.", "Niech będzie Biała Grań. Znajdziemy ci imię.", { do: [{ saga: ["nc_unnamed", 1] }, { loyal: ["nc_unnamed", 5] }] }), later() ] },
  } });
  R("nc_unnamed_s3", { who: { name: t("a little girl with chalk", "dziewczynka z kredą"), title: t("Whiterun", "Biała Grań") }, party: true, tags: ["saga", "kind"], start: "a", nodes: {
    a: { say: t("A refugee girl from the Ashfold rim runs up, covered in chalk dust. \"You found him! I drew the marks so he wouldn't get lost! I called him Pebble. Because he's quiet and he's always there.\"", "Dziewczynka uchodźczyni ze skraju Popieliska podbiega, cała w kredowym pyle. „Znaleźliście go! Rysowałam znaki, żeby się nie zgubił! Nazwałam go Kamyczek. Bo jest cichy i zawsze jest obok.”"), opts: [
      { text: t("What do you think?", "Co ty na to?"), go: "b" } ] },
    b: { say: t("The Unnamed stands very still. Then it kneels and writes, in letters bigger than any before: PEBBLE. It doesn't misspell it. Not once.", "Bezimienny stoi bardzo nieruchomo. Potem klęka i pisze, literami większymi niż kiedykolwiek: KAMYCZEK. Bez błędu. Ani jednego."), opts: [
      end("Hello, Pebble.", "Cześć, Kamyczku.", { do: [{ saga: ["nc_unnamed", 3] }, { loyal: ["nc_unnamed", 10] }, { flag: "nc_unnamed_pebble" }] }) ] },
  } });
  COMPANIONS.def("nc_unnamed", {
    name: UNN, short: t("The Unnamed", "Bezimienny"), race: "nord", sex: "m", arch: "thief", cap: 60, hp: 150, dmg: 12, kit: ["iron_dagger", "leather_armor"],
    personality: t("A Blank that found a name (yours, misspelled). Faceless and silent; writes in the dirt. Oddly funny in one-word jokes, and fiercely protective.", "Jeden z Bezimiennych, który znalazł imię (twoje, z błędem). Bez twarzy i milczący; pisze w ziemi. Dziwnie zabawny w jednowyrazowych żartach i zaciekle opiekuńczy."),
    humour: [t("It writes in the dirt: BOO. Then, after a pause: JOKE.", "Pisze w ziemi: BU. Po chwili: ŻART."), t("It writes: NO FACE. NO HELMET NEEDED. RICH.", "Pisze: BEZ TWARZY. HEŁM NIEPOTRZEBNY. OSZCZĘDNOŚĆ.")],
    likes: { kind: 2, careful: 1 }, hates: { cruel: 2, daedra: 1 },
    yes: [t("It writes: GOOD.", "Pisze: DOBRZE.")], no: [t("It writes: NO. Underlined twice.", "Pisze: NIE. Podkreślone dwa razy.")],
    recruit: { how: "hidden", place: "Chalk Fields", need: (S) => (S.level || 1) >= 26 && !!(S.nc2f && S.nc2f.nc_chalk_found), dlg: "nc_unnamed_meet", hint: t("At the end of the chalk marks, something without a face is waiting, very politely.", "Na końcu kredowych znaków coś bez twarzy czeka, bardzo uprzejmie.") },
    banter: {
      road: [t("It draws a little sun in the dirt every morning. Then it waits for the real one.", "Co rano rysuje w ziemi małe słońce. Potem czeka na prawdziwe."), t("It writes: WHY ROADS STRAIGHT? You shrug. It writes: SAME.", "Pisze: CZEMU DROGI PROSTE? Wzruszasz ramionami. Pisze: NO WŁAŚNIE."),
        t("It walks exactly in your footprints. It writes: SAFER.", "Idzie dokładnie po twoich śladach. Pisze: BEZPIECZNIEJ."), t("It stops to watch a bird for a long time. It writes: BIRD. HAS NAME?", "Długo patrzy na ptaka. Pisze: PTAK. MA IMIĘ?"),
        t("It writes: QUIET IS LOUD TODAY. It stands a little closer to you.", "Pisze: CISZA DZIŚ GŁOŚNA. Staje trochę bliżej ciebie."), t("It has collected seventeen interesting stones. It shows you each one.", "Zebrał siedemnaście ciekawych kamieni. Pokazuje ci każdy."),
        t("It writes your name in the dirt. Spelled right this time. It looks proud.", "Pisze w ziemi twoje imię. Tym razem bez błędu. Wygląda na dumnego."), t("It writes: JOKE. You wait. It writes: THAT WAS IT.", "Pisze: ŻART. Czekasz. Pisze: TO BYŁO TO.")],
      town: [t("People step around it. It steps around them. Everyone is very polite.", "Ludzie go omijają. On omija ich. Wszyscy są bardzo uprzejmi.")], inn: [t("It doesn't eat. It writes: SMELLS GOOD THOUGH.", "Nie je. Pisze: ALE PACHNIE.")],
      win: [t("It writes: PROTECTED. Underlined.", "Pisze: OCHRONIONE. Podkreślone.")], lose: [t("It lies in the ash, writes OW, and gets up.", "Leży w popiele, pisze AU i wstaje.")],
      kill: { demon: [t("It writes: NOT FAMILY. NOT ANYMORE.", "Pisze: NIE RODZINA. JUŻ NIE.")] },
      weather: { ash: [t("It writes: HOME WEATHER. It doesn't look happy about it.", "Pisze: DOMOWA POGODA. Nie wygląda na zadowolonego.")], snow: [t("It catches a snowflake and writes: CLEAN.", "Łapie płatek śniegu i pisze: CZYSTE.")] },
      place: { "Chalk Fields": [t("It touches the chalk marks gently. It writes: SOMEONE CARED.", "Delikatnie dotyka kredowych znaków. Pisze: KOMUŚ ZALEŻAŁO.")], Whiterun: [t("It writes: SO MANY NAMES HERE. It looks hungry. Not that kind of hungry.", "Pisze: TYLE IMION TUTAJ. Wygląda na głodnego. Nie w tym sensie.")] },
      choice: { kind: [t("It writes: GOOD. And draws a small heart, badly.", "Pisze: DOBRZE. I rysuje małe serce, krzywo.")], cruel: [t("It writes: THAT IS WHAT THE QUIET DOES.", "Pisze: TO WŁAŚNIE ROBI CISZA.")] },
    },
    interject: [{ tags: ["daedra"], line: t("The Unnamed writes in the dirt: LIES. ASK AGAIN.", "Bezimienny pisze w ziemi: KŁAMIE. ZAPYTAJ JESZCZE RAZ.") }, { tags: ["kind"], line: t("The Unnamed writes: BE KIND. IT IS SCARED.", "Bezimienny pisze: BĄDŹ {g:DOBRY|DOBRA}. ON SIĘ BOI.") }],
    pairs: {
      nc_odalys: [[t("It writes: YOU WRITE ABOUT ME?", "Pisze: PISZESZ O MNIE?"), t("Every day. You're fascinating.", "Codziennie. Jesteś fascynujący."), t("It writes: YOU TOO.", "Pisze: TY TEŻ.")]],
      nc_gunnhild: [[t("It writes: GRANDMOTHER?", "Pisze: BABCIA?"), t("Come here, you faceless lump. I'll knit you a face. A nice one.", "Chodź tu, ty bezlicy kluchu. Wydziergam ci twarz. Ładną.")]],
      nc_kaskar: [[t("It writes: TEN WORDS. YOU. ME: FOUR.", "Pisze: DZIESIĘĆ SŁÓW. TY. JA: CZTERY."), t("Kaskar talk too much then.", "Kaskar za dużo gadać więc.")]],
      nc_elspeth: [[t("It writes: YOU ALSO HAD NO FACE.", "Pisze: TY TEŻ NIE MIAŁAŚ TWARZY."), t("...Yes, darling. And now look at me. Gorgeous. It gets better.", "...Tak, kochanie. A teraz spójrz na mnie. Olśniewająca. Będzie lepiej.")]],
    },
    saga: { title: t("A Real Name", "Prawdziwe imię"), at: 50,
      stages: [
        { kind: "talk", dlg: "nc_unnamed_s1", obj: t("See what the Unnamed is writing in the ash.", "Zobacz, co Bezimienny pisze w popiele."), text: t("It keeps writing your name and rubbing it out.", "Ciągle pisze twoje imię i je zmazuje.") },
        { kind: "go", place: "Whiterun", obj: t("Go with the Unnamed to Whiterun.", "Idź z Bezimiennym do Białej Grani."), text: t("Somebody there drew chalk marks.", "Ktoś tam rysował kredowe znaki.") },
        { kind: "talk", dlg: "nc_unnamed_s3", obj: t("Find who drew the chalk marks.", "Znajdź, kto narysował kredowe znaki."), text: t("Small hands, lots of chalk dust.", "Małe ręce, dużo kredowego pyłu.") },
      ],
      ability: { name: t("Blank Step", "Pusty krok"), type: "guard", val: 0.3, desc: t("steps out of the world for a heartbeat and pulls you with it; nothing can touch either of you", "na jedno uderzenie serca wychodzi ze świata i zabiera cię ze sobą; nic nie może was dotknąć") },
      gear: { id: "nc_unnamed_knife", item: { name: "Chalk-White Knife", pl: "Kredowobiały nóż", slot: "weapon", hands: 1, skill: "One-Handed", damage: 11, weight: 4, value: 900 } } },
    keepsake: { id: "tk_nc_chalk_stub", name: t("Keepsake: A Chalk Stub", "Pamiątka: Ogryzek kredy"), desc: t("Worn down to nothing from writing one word over and over: PEBBLE.", "Starty prawie do zera od pisania w kółko jednego słowa: KAMYCZEK."), value: 320,
      pfx: [["dodge", 0.05, {}], ["hide", 0.05, {}]] },
  });

  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "Brokk's Last Word": "Ostatnie słowo Brokka", "The Long-Promised Blade": "Długo obiecane ostrze", "Gunnhild's Cane": "Laska Gunnhild", "Ashwick's Anvil": "Kowadło Ashwick",
    "Second Thought": "Namysł", "The Sólskin's Last Rigging": "Ostatni takielunek »Sólskina«", "The Ladder": "Drabina", "Valley Shawl": "Chusta z doliny", "Chalk-White Knife": "Kredowobiały nóż",
    "Brokk would've laughed": "Brokk by się śmiał", "the torc goes cold as a barrow": "torkwes robi się zimny jak kurhan", "the needle swings home": "igła obraca się ku domowi",
    "Duchess approves": "Duchess to pochwala", "a breath of valley air": "oddech powietrza z doliny",
  });
  /* for tests and the recruit quests */
  COMPANIONS.MORE = ["nc_grima", "nc_hrolf", "nc_gunnhild", "nc_arnbjorn", "nc_elspeth", "nc_sela", "nc_mirri", "nc_ingrid", "nc_unnamed"];
  COMPANIONS.hungerDown = hungerDown; COMPANIONS.regOpen = regOpen;
})();
