/* nc_fac_guilds.js: Skyrim's guilds REWRITTEN for the new campaign (CAMPAIGN2.md §8.1). [OURS, HIDDEN]
   Data for NCFAC.quest (nc_factions.js) on top of NCSIDE (nc_side.js). Four quests per guild here (the doc aims for 8–10;
   the rest come in later batches). The first quest of each line is the joining talk; the last one makes you its leader.
   Every quest has its surprise (`surprise`, never shown), several ways to end, EN + PL side by side.
   Bosses: a stage with `boss` swaps the dungeon's master for a named foe with NCBOSS phases (NCFAC.boss). */
(function () {
  if (typeof NCFAC === "undefined" || typeof NCSIDE === "undefined") return;
  const t = (en, pl) => ({ en, pl });
  const o = (en, pl, x = {}) => ({ text: t(en, pl), ...x });
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_fac_guilds.js (faction quest talk portrait)" }); } catch (e) { /* list only */ } };
  const Q = NCFAC.quest;

  // ================================================================ THE COMPANIONS (Whiterun) — the Hound's debt
  A("npc-fac-kodlak", "Kodlak Whitemane, old and grey, a fresh claw scar across a very old one, sitting by Jorrvaskr's fire");
  const KOD = t("Kodlak Whitemane, the Companions", "Kodlak Białogrzywy, Towarzysze");
  Q("companions", "sq:companions:smell_of_debt", {
    level: 6, place: "Whiterun", art: "npc-fac-kodlak", giver: KOD,
    name: t("The Smell of Debt", "Zapach długu"),
    surprise: "the hounds in the hills aren't hunting the Circle: they're herding it, the way dogs bring sheep home to be shorn",
    stages: [
      { title: t("Howls With Names", "Wycie z imionami"), text: t("Kodlak says the hounds in the hills howl the Circle's names at night.", "Kodlak mówi, że psy na wzgórzach nocami wyją imiona członków Kręgu."),
        talk: "start", nodes: {
          a: { say: t("Every night, a name. Last night mine. I'm too old to be scared of dogs, so I'm scared of what they know.", "Co noc jedno imię. Zeszłej nocy moje. Jestem za stary, żeby bać się psów, więc boję się tego, co wiedzą."),
            opts: [o("I'll find their den.", "Znajdę ich legowisko.", { go: "join" }), o("[Speech] You know more than you're saying.", "[Retoryka] Wiesz więcej, niż mówisz.", { check: { skill: "Speech", dc: 30 }, ok: "more", fail: "join" })] },
          more: { say: t("Our beast-blood came from somewhere. Old stories say a hound gave it, and hounds always come back for what they gave.", "Nasza bestialska krew skądś się wzięła. Stare opowieści mówią, że dał ją pies, a psy zawsze wracają po to, co dały."),
            opts: [o("Then let's see what it wants.", "To zobaczmy, czego chce.", { go: "join" })] },
          join: { say: t("Take a shield from the wall. You're one of us now, whelp. Wolfskull Cave, west of here. Bring me the truth.", "Weź tarczę ze ściany. Jesteś teraz jednym z nas, szczeniaku. Jaskinia Wilczej Czaszki, na zachód stąd. Przynieś mi prawdę."),
            opts: [o("On my way.", "Już idę.", { adv: true })] },
        } },
      { title: t("The Den", "Legowisko"), text: t("Clear Wolfskull Cave and see what the hounds are doing there.", "Oczyść Jaskinię Wilczej Czaszki i zobacz, co tam robią psy."), clear: "Wolfskull Cave" },
      { title: t("A Kennel Like a Hall", "Psiarnia jak sala"), text: t("Tell Kodlak what you found.", "Powiedz Kodlakowi, co znalazłeś."),
        talk: "end", nodes: {
          a: { say: t("Well? Your face says you found something worse than dogs.", "No i? Twoja twarz mówi, że znalazłeś coś gorszego niż psy."),
            opts: [
              o("They built a kennel shaped like Jorrvaskr. They're herding you home.", "Zbudowały psiarnię w kształcie Jorrvaskr. Zaganiają was do domu.", { go: "truth" }),
              o("Just wolves. I killed them all.", "Zwykłe wilki. Już nie żyją.", { go: "lie" }) ] },
          truth: { say: t("Home. Ha. Then we're the flock. Fine. Flocks have horns too.", "Do domu. Ha. Czyli to my jesteśmy stadem. Dobrze. Stada też mają rogi."),
            opts: [o("Then we sharpen them.", "To je naostrzmy.", { fin: "talk" })] },
          lie: { say: t("Kodlak sniffs once, the way the Circle does, and smiles sadly. \"You smell of a kennel, not a cave. Don't lie to wolves.\"", "Kodlak wącha raz, tak jak to robi Krąg, i smutno się uśmiecha. „Pachniesz psiarnią, nie jaskinią. Nie okłamuj wilków.”"),
            opts: [o("…Sorry. It was a kennel.", "…Przepraszam. To była psiarnia.", { fin: "fight" })] },
        } },
    ],
    reward: { gold: 120, xp: ["One-Handed", 40] }, ways: { talk: { gold: 60 }, fight: { xp: ["Blocking", 30] } },
  });

  Q("companions", "sq:companions:kennel_of_bones", {
    level: 10, place: "Whiterun", art: "npc-fac-kodlak", giver: KOD,
    name: t("Kennel of Bones", "Psiarnia z kości"),
    surprise: "the collar in the cairn isn't a leash: it's a contract, and the Circle's founders signed it with their teeth",
    stages: [
      { title: t("What the Hounds Gave", "Co dały psy"), text: t("Kodlak wants the oldest proof of the Circle's beast-blood, buried in Dustman's Cairn.", "Kodlak chce najstarszego dowodu na bestialską krew Kręgu, zakopanego w Kopcu Prochów."),
        talk: "start", nodes: {
          a: { say: t("The first Circle buried something in Dustman's Cairn and swore never to speak of it. I'm breaking the oath. Quietly.", "Pierwszy Krąg zakopał coś w Kopcu Prochów i przysiągł nigdy o tym nie mówić. Łamię tę przysięgę. Po cichu."),
            opts: [o("I'll dig it up.", "Wykopię to.", { adv: true }), o("[Lockpicking] Old oaths are just old locks.", "[Otwieranie zamków] Stare przysięgi to tylko stare zamki.", { check: { skill: "Lockpicking", dc: 25 }, okAdv: true, failAdv: true })] },
        } },
      { title: t("The Cairn", "Kopiec"), text: t("Clear Dustman's Cairn.", "Oczyść Kopiec Prochów."), clear: "Dustman's Cairn" },
      { title: t("A Collar With Teeth Marks", "Obroża ze śladami zębów"), text: t("Bring the collar back to Jorrvaskr.", "Zanieś obrożę do Jorrvaskr."),
        talk: "end", nodes: {
          a: { say: t("A collar. Old iron, and… are those bite marks? Five sets. Five founders. They signed with their teeth.", "Obroża. Stare żelazo i… to ślady zębów? Pięć kompletów. Pięciu założycieli. Podpisali się zębami."),
            opts: [
              o("[Speech] A contract can be renegotiated.", "[Retoryka] Umowę można renegocjować.", { check: { skill: "Speech", dc: 40 }, okFin: "talk", failFin: "fight" }),
              o("Then we pay what we owe. In steel.", "To spłaćmy dług. Stalą.", { fin: "fight" }),
              o("Burn it.", "Spal ją.", { go: "burn" }) ] },
          burn: { say: t("The iron won't burn. It just gets warm, like something alive. Kodlak takes it back very gently.", "Żelazo nie chce płonąć. Tylko się nagrzewa, jak coś żywego. Kodlak bardzo delikatnie je odbiera."),
            opts: [o("Keep it close, then.", "To trzymaj ją blisko.", { fin: "burn" })] },
        } },
    ],
    reward: { gold: 160 }, ways: { talk: { items: ["nc_fac_collar_shard"] }, fight: { gold: 120 }, burn: { xp: ["Smithing", 40] } },
    items: { nc_fac_collar_shard: { name: t("Shard of the First Collar", "Odłamek Pierwszej Obroży"), slot: "misc", weight: 0.3, value: 350,
      desc: t("A sliver of the iron collar the first Circle signed with their teeth. Hounds won't come near it.", "Drzazga żelaznej obroży, którą pierwszy Krąg podpisał zębami. Psy nie podchodzą do niej blisko.") } },
  });

  A("npc-fac-aela", "Aela the Huntress asleep against a wall, smiling in her sleep, claws half-out, bow across her knees");
  Q("companions", "sq:companions:sibling_test", {
    level: 14, place: "Whiterun", art: "npc-fac-aela", giver: t("Aela the Huntress, the Companions", "Aela Łowczyni, Towarzysze"),
    name: t("Sibling Test", "Próba rodzeństwa"),
    surprise: "Aela isn't turning into a hound: she's been holding the pack off everyone alone, and it's eating her one laugh at a time",
    stages: [
      { title: t("She Laughs in Her Sleep", "Śmieje się przez sen"), text: t("The Circle thinks Aela is turning. Kodlak asks you to find out.", "Krąg myśli, że Aela się przemienia. Kodlak prosi, żebyś to sprawdził."),
        talk: "start", nodes: {
          a: { say: t("Don't look at me like that. I know what they think. I'm not turning. I'm keeping them out.", "Nie patrz tak na mnie. Wiem, co myślą. Nie przemieniam się. Trzymam ich z dala."),
            opts: [o("Keeping who out?", "Kogo trzymasz z dala?", { go: "who" }), o("[Alchemy] Let me see your eyes.", "[Alchemia] Pokaż mi oczy.", { check: { skill: "Alchemy", dc: 35 }, ok: "eyes", fail: "who" })] },
          eyes: { say: t("Her pupils are tiny, like someone fighting sleep for weeks. She hasn't slept a real night since the hounds came.", "Ma maleńkie źrenice, jak ktoś, kto od tygodni walczy ze snem. Nie przespała porządnie żadnej nocy, odkąd przyszły psy."),
            opts: [o("You've been on watch alone.", "Trzymałaś wartę sama.", { go: "who" })] },
          who: { say: t("The pack. They come through my dreams to reach the rest. Every night I laugh them off. I'm running out of laughs.", "Sforę. Przychodzą przez moje sny, żeby dotrzeć do reszty. Co noc odganiam je śmiechem. Kończą mi się śmiechy."),
            opts: [o("Then tonight I'll watch with you.", "To dziś będę czuwać z tobą.", { adv: true }), o("Let them through. We'll fight them awake.", "Przepuść je. Będziemy z nimi walczyć na jawie.", { to: 2 })] },
        } },
      { title: t("A Night Watch", "Nocna warta"), text: t("Stay the night in Jorrvaskr with Aela.", "Zostań na noc w Jorrvaskr z Aelą."), wait: 1800 },
      { title: t("Awake", "Na jawie"), text: t("Something came through. Face it at Halted Stream Camp, where the dream led.", "Coś się przedostało. Zmierz się z tym w Obozie przy Zatrzymanym Strumieniu, dokąd zaprowadził sen."), clear: "Halted Stream Camp" },
      { title: t("Morning", "Poranek"), text: t("Talk to Aela.", "Porozmawiaj z Aelą."),
        talk: "end", nodes: {
          a: { say: t("I slept. Can you believe it? I slept, and nobody died. I owe you a laugh, sibling.", "Spałam. Wyobrażasz sobie? Spałam i nikt nie zginął. Jestem ci winna śmiech, rodzeństwo."),
            opts: [o("Keep it. You'll need it.", "Zatrzymaj go. Przyda ci się.", { fin: "talk" }), o("Next time, wake someone.", "Następnym razem kogoś obudź.", { fin: "watch" })] },
        } },
    ],
    reward: { gold: 200, xp: ["Archery", 40] }, ways: { talk: { items: ["tk_fac_aela_arrowhead"] }, watch: { gold: 100 } },
    trinkets: [{ id: "tk_fac_aela_arrowhead", name: t("Aela's Dream-Arrowhead", "Grot ze snu Aeli"), cat: "keepsake", value: 500, weight: 0.1,
      desc: t("She found it in her bedroll after the long night. It hits things that come out of the dark.", "Znalazła go w posłaniu po długiej nocy. Trafia w to, co wychodzi z ciemności."),
      pfx: [["out", 0.06, { tag: ["beast"] }]], on: [{ ev: "hit", ch: 0.15, do: { stagger: 1 }, say: "the dream bites" }] }],
  });

  A("boss-fac-packmother", "The Pack-Mother: a hound the size of a horse with a fixed porcelain grin, its fur full of laughing mouths");
  NCFAC.boss("ncfb_packmother", { base: "deathlord", name: "The Pack-Mother", namePl: "Matka Sfory", health: 420, damage: 30, tags: ["beast", "hollow", "elite", "big"],
    text: "A hound the size of a horse turns its grinning face to you. Every mouth in its fur laughs at once." },
    { ep: ["Mother of the Laughing Hounds"], th: [0.66, 0.33], tele: [["pounce"], ["pounce", "slam"], ["doom", "pounce"]],
      ph: [null, { fx: ["adds"], say: "{0} howls, and the pack answers", add: "Laughing hounds", adds: 2, party: ["enrageTimer"] }, { fx: ["enrage"], say: "{0} stops laughing" }] });
  Q("companions", "sq:companions:laughing_pack", {
    level: 20, place: "Whiterun", art: "npc-fac-kodlak", giver: KOD,
    name: t("The Laughing Pack", "Roześmiana sfora"),
    surprise: "the Pack-Mother only ever wanted the collar back: it was her pup's, and the 'gift' of beast-blood was her pup, given to keep the Circle alive",
    stages: [
      { title: t("Collect the Debt", "Spłata długu"), text: t("The Pack-Mother has come for the Circle. Kodlak wants it ended at Ysgramor's Tomb.", "Matka Sfory przyszła po Krąg. Kodlak chce to zakończyć w Grobowcu Ysgramora."),
        talk: "start", nodes: {
          a: { say: t("She's in the Tomb. Ysgramor's own bones, and a dog laughing on them. I'd go myself, but my knees are older than the Tomb.", "Jest w Grobowcu. Kości samego Ysgramora i pies, który się na nich śmieje. Poszedłbym sam, ale moje kolana są starsze niż ten Grobowiec."),
            opts: [o("Then I go for both of us.", "To pójdę za nas obu.", { adv: true }), o("[Speech] Give her the collar back first.", "[Retoryka] Najpierw oddajmy jej obrożę.", { check: { skill: "Speech", dc: 50 }, okTo: 2, failAdv: true })] },
        } },
      { title: t("Ysgramor's Tomb", "Grobowiec Ysgramora"), text: t("Face the Pack-Mother in Ysgramor's Tomb.", "Zmierz się z Matką Sfory w Grobowcu Ysgramora."), clear: "Ysgramor's Tomb", boss: "ncfb_packmother" },
      { title: t("The Last Howl", "Ostatnie wycie"), text: t("Go back to Jorrvaskr.", "Wróć do Jorrvaskr."),
        talk: "end", nodes: {
          a: { say: t("The hills are quiet. The Circle sat up all night and decided something. You won't like it. We want you as Harbinger.", "Na wzgórzach cisza. Krąg siedział całą noc i coś postanowił. Nie spodoba ci się. Chcemy cię na Zwiastuna."),
            opts: [o("I'll take it.", "Przyjmuję.", { fin: "fight" }), o("Only if the collar goes back where it belongs.", "Tylko jeśli obroża wróci tam, gdzie jej miejsce.", { fin: "talk" })] },
        } },
    ],
    reward: { gold: 400, items: ["nc_fac_harbinger_axe"] }, ways: { talk: { xp: ["Speechcraft", 60] }, fight: { gold: 150 } },
    items: { nc_fac_harbinger_axe: { name: t("Pack-Breaker", "Łamacz Sfory"), slot: "weapon", hands: 1, skill: "One-Handed", damage: 15, weight: 14, value: 1600,
      desc: t("The Harbinger's axe, reforged from the Pack-Mother's chain. Hounds go quiet when they see it.", "Topór Zwiastuna, przekuty z łańcucha Matki Sfory. Psy milkną na jego widok.") } },
  });

  // ================================================================ THE COLLEGE OF WINTERHOLD — the refilling shelf
  A("npc-fac-edda", "Master Edda Whitequill, College librarian, ink to the elbows, holding a book that writes itself");
  const EDDA = t("Master Edda Whitequill, the College", "Mistrzyni Edda Białopióra, Akademia");
  Q("college", "sq:college:books_write_back", {
    level: 6, place: "Winterhold", art: "npc-fac-edda", giver: EDDA,
    name: t("Books That Write Back", "Książki, które odpisują"),
    surprise: "tonight's new page describes you joining the College, word for word, before you've said yes",
    stages: [
      { title: t("The Refilling Shelf", "Półka, która się zapełnia"), text: t("A shelf in the College library fills its blank books at night. Edda wants an outsider's eyes.", "Półka w bibliotece Akademii nocą zapełnia puste księgi. Edda potrzebuje oczu kogoś z zewnątrz."),
        talk: "start", nodes: {
          a: { say: t("Every night, new pages. Every morning, they're about things that haven't happened yet. Stay a night. Read with me.", "Co noc nowe strony. Co rano opisują rzeczy, które się jeszcze nie wydarzyły. Zostań na noc. Poczytaj ze mną."),
            opts: [o("I'll stay.", "Zostanę.", { adv: true }), o("[Illusion] Could it be a trick?", "[Iluzja] Może to sztuczka?", { check: { skill: "Illusion", dc: 30 }, okAdv: true, failAdv: true })] },
        } },
      { title: t("A Night in the Library", "Noc w bibliotece"), text: t("Wait for the shelf to write.", "Poczekaj, aż półka zacznie pisać."), wait: 1800 },
      { title: t("Tonight's Page", "Dzisiejsza strona"), text: t("Read the new page with Edda.", "Przeczytaj nową stronę z Eddą."),
        talk: "end", nodes: {
          a: { say: t("It's about you. \"The stranger joins the College at dawn and regrets nothing.\" It's dawn. Well?", "To o tobie. „Nieznajomy dołącza do Akademii o świcie i niczego nie żałuje.” Jest świt. No i?"),
            opts: [o("I join. And I regret nothing.", "Dołączam. I niczego nie żałuję.", { fin: "talk" }), o("I join, but I tear out the page first.", "Dołączam, ale najpierw wyrywam tę stronę.", { go: "tear" })] },
          tear: { say: t("The page tears clean. By the time it hits the floor, the book has written it again, with a small addition: \"…and tears a page.\"", "Strona wyrywa się gładko. Zanim spadnie na podłogę, księga pisze ją od nowa, z małym dopiskiem: „…i wyrywa stronę”."),
            opts: [o("…Fine. I'm in.", "…Dobra. Wchodzę w to.", { fin: "tear" })] },
        } },
    ],
    reward: { gold: 100, xp: ["Alteration", 40] }, ways: { talk: { items: ["nc_fac_tomorrow_page"] }, tear: { xp: ["Illusion", 40] } },
    items: { nc_fac_tomorrow_page: { name: t("Tomorrow's Page", "Strona z jutra"), slot: "misc", weight: 0.1, value: 250,
      desc: t("A page from the refilling shelf. The words on it change while you sleep. Lately they've been about you.", "Strona z samozapełniającej się półki. Słowa zmieniają się, gdy śpisz. Ostatnio są o tobie.") } },
  });

  Q("college", "sq:college:saarthal_room", {
    level: 10, place: "Winterhold", art: "npc-fac-edda", giver: EDDA,
    name: t("The Room Saarthal Forgot", "Pokój, o którym zapomniał Saarthal"),
    surprise: "the empty shelves hold the College's real founding charter, and one of the founders' names has been erased so hard the parchment is thin there",
    stages: [
      { title: t("Where the Ink Comes From", "Skąd bierze się atrament"), text: t("Edda traced the shelf's ink to a sealed room under Saarthal.", "Edda wyśledziła, że atrament półki pochodzi z zapieczętowanego pokoju pod Saarthalem."),
        talk: "start", nodes: {
          a: { say: t("The ink smells of Saarthal: snow, old stone, and something underneath, like a held breath. Go find the room.", "Atrament pachnie Saarthalem: śniegiem, starym kamieniem i czymś pod spodem, jak wstrzymanym oddechem. Znajdź ten pokój."),
            opts: [o("On my way.", "Już idę.", { adv: true })] },
        } },
      { title: t("Saarthal", "Saarthal"), text: t("Clear Saarthal and find the sealed room.", "Oczyść Saarthal i znajdź zapieczętowany pokój."), clear: "Saarthal" },
      { title: t("A Name Rubbed Thin", "Imię wytarte do cna"), text: t("Bring Edda what you found.", "Zanieś Eddzie to, co znalazłeś."),
        talk: "end", nodes: {
          a: { say: t("The founding charter. Six signatures… no, seven. Someone rubbed one out so hard the parchment's almost through. Can you read it?", "Akt założycielski. Sześć podpisów… nie, siedem. Ktoś wytarł jeden tak mocno, że pergamin prawie się przetarł. Dasz radę to odczytać?"),
            opts: [
              o("[Restoration] Let me try to bring it back.", "[Przywracanie] Spróbuję to przywrócić.", { check: { skill: "Restoration", dc: 40 }, ok: "read", fail: "blank" }),
              o("Some names are erased for a reason.", "Niektóre imiona wymazuje się z jakiegoś powodu.", { fin: "leave" }) ] },
          read: { say: t("For a heartbeat the ink returns: a single letter, H, and a warmth in your hands like a hearth. Then it's gone.", "Na jedno uderzenie serca atrament wraca: jedna litera, H, i ciepło w dłoniach, jak od ogniska. Potem znika."),
            opts: [o("H. Remember that.", "H. Zapamiętaj to.", { fin: "talk" })] },
          blank: { say: t("Nothing comes back. But Edda swears the room got colder when you tried.", "Nic nie wraca. Ale Edda przysięga, że w pokoju zrobiło się zimniej, gdy próbowałeś."),
            opts: [o("We'll try again someday.", "Kiedyś spróbujemy znowu.", { fin: "leave" })] },
        } },
    ],
    reward: { gold: 160, xp: ["Restoration", 40] }, ways: { talk: { flag: "nc_college_h" }, leave: { gold: 80 } },
  });

  Q("college", "sq:college:lost_school", {
    level: 14, place: "Winterhold", art: "npc-fac-edda", giver: EDDA,
    name: t("The Lost School", "Zaginiona szkoła"),
    surprise: "the tutor who teaches Hearth-weaving in your dreams is the erased seventh founder, and she doesn't remember her own name either",
    stages: [
      { title: t("A Teacher Nobody Hired", "Nauczyciel, którego nikt nie zatrudnił"), text: t("Students dream of a teacher who shows them a school of magic nobody knows.", "Uczniowie śnią o nauczycielce, która pokazuje im nieznaną nikomu szkołę magii."),
        talk: "start", nodes: {
          a: { say: t("Three students, same dream. A woman by a fire teaching them to weave warmth into a shield. They wake up warm. Find her.", "Trzech uczniów, ten sam sen. Kobieta przy ogniu uczy ich wplatać ciepło w tarczę. Budzą się rozgrzani. Znajdź ją."),
            opts: [o("Where do I even look for a dream?", "Gdzie w ogóle szukać snu?", { go: "where" })] },
          where: { say: t("At the oldest hearth in the hold. Riverwood's inn claims theirs has never gone out. Sleep there.", "Przy najstarszym palenisku. Gospoda w Rzecznej Puszczy twierdzi, że ich ogień nigdy nie zgasł. Prześpij się tam."),
            opts: [o("A bed by a fire. I can do that.", "Łóżko przy ogniu. Dam radę.", { adv: true })] },
        } },
      { title: t("The Oldest Hearth", "Najstarsze palenisko"), text: t("Go to Riverwood and sleep by the inn's hearth.", "Idź do Rzecznej Puszczy i prześpij się przy palenisku w gospodzie."), go: "Riverwood" },
      { title: t("The Dream", "Sen"), text: t("Speak with the woman by the fire.", "Porozmawiaj z kobietą przy ogniu."),
        talk: "dream", at: "Riverwood", who: { name: t("A woman by the fire", "Kobieta przy ogniu") }, nodes: {
          a: { say: t("You came. Sit. I'll teach you what I can before I forget it too. Warmth is a kind of memory, did you know?", "Jesteś. Siadaj. Nauczę cię, ile zdołam, zanim i ja to zapomnę. Ciepło to rodzaj pamięci, wiedziałeś?"),
            opts: [
              o("[Restoration] Teach me.", "[Przywracanie] Naucz mnie.", { check: { skill: "Restoration", dc: 35 }, ok: "learn", fail: "learn" }),
              o("What's your name?", "Jak masz na imię?", { go: "name" }) ] },
          name: { say: t("She opens her mouth, and the fire goes very small. \"I… had one. Ask me later. Teach first.\"", "Otwiera usta, a ogień robi się bardzo mały. „Miałam… jakieś. Zapytaj mnie później. Najpierw nauka.”"),
            opts: [o("Teach first.", "Najpierw nauka.", { go: "learn" })] },
          learn: { say: t("She shows you how to fold warmth into a ward. When you wake, your hands are still glowing faintly.", "Pokazuje ci, jak wplatać ciepło w osłonę. Kiedy się budzisz, dłonie nadal lekko świecą."),
            opts: [o("Wake up.", "Obudź się.", { adv: true })] },
        } },
      { title: t("Report", "Raport"), text: t("Tell Edda about the dream.", "Opowiedz Eddzie o śnie."),
        talk: "end", nodes: {
          a: { say: t("Hearth-weaving. A whole school, lost. And she couldn't say her name… like the charter. Like the letter H.", "Tkanie ognia z paleniska. Cała szkoła magii, zaginiona. A ona nie umiała wymówić własnego imienia… zupełnie jak w akcie założycielskim. Jak ta litera H."),
            opts: [o("We teach it, then. Out loud.", "To uczmy jej. Na głos.", { fin: "talk" }), o("We keep it quiet until we know who erased her.", "Zachowajmy to w tajemnicy, póki nie wiemy, kto ją wymazał.", { fin: "quiet" })] },
        } },
    ],
    reward: { gold: 200, xp: ["Restoration", 60] }, ways: { talk: { items: ["tk_fac_weaver_thread"] }, quiet: { gold: 150 } },
    trinkets: [{ id: "tk_fac_weaver_thread", name: t("Hearth-Weaver's Thread", "Nić Tkacza Ogniska"), cat: "keepsake", value: 650, weight: 0.1,
      desc: t("A warm thread you woke up holding. Wards and blocks come up warmer and hold longer.", "Ciepła nić, którą trzymałeś po przebudzeniu. Osłony i bloki są cieplejsze i dłużej trzymają."),
      pfx: [["block", 0.05, {}], ["in", -0.03, { magic: 1 }]], on: [{ ev: "block", ch: 0.3, do: { heal: 6 }, say: "warmth holds" }] }],
  });

  A("boss-fac-blanklibrarian", "The Blank Librarian: a tall figure of empty pages folded into a robe, with a quill for a hand and no face");
  NCFAC.boss("ncfb_blanklibrarian", { base: "necroMaster", name: "The Blank Librarian", namePl: "Pusty Bibliotekarz", health: 360, damage: 25, tags: ["humanoid", "hollow", "elite"],
    text: "A figure of folded blank pages turns towards you. Where it looks, words fall off the walls." },
    { ep: ["Keeper of the Unwritten Shelf"], th: [0.6, 0.3], tele: [["storm"], ["storm", "hex"], ["hex", "doom"]],
      ph: [null, { fx: ["hush"], say: "{0} erases your spells from the page", turns: 2, party: ["enrageTimer"] }, { fx: ["enrage", "arena"], say: "{0} tears the room out of the book", hz: "Falling shelves", el: "frost", arena: "library" }] });
  Q("college", "sq:college:seal_the_shelf", {
    level: 20, place: "Winterhold", art: "npc-fac-edda", giver: EDDA,
    name: t("Seal the Shelf", "Zapieczętuj półkę"),
    surprise: "the leak isn't writing the future: it's copying what the Unwritten plan to erase, and the College's next page was blank",
    stages: [
      { title: t("A Blank Page", "Pusta strona"), text: t("This morning the shelf wrote nothing about the College. Edda is terrified.", "Dziś rano półka nic nie napisała o Akademii. Edda jest przerażona."),
        talk: "start", nodes: {
          a: { say: t("Every book this morning, a page about the College, and every page blank. Not missing. Blank. Like there won't be a College to write about.", "W każdej księdze tego ranka strona o Akademii i każda pusta. Nie brakuje jej. Jest pusta. Jakby nie miało być Akademii, o której można pisać."),
            opts: [o("Where does the ink come from now?", "Skąd teraz bierze się atrament?", { go: "where" })] },
          where: { say: t("Labyrinthian. The old mage-city. Something there is reading our future and eating it.", "Labiryntian. Stare miasto magów. Coś tam czyta naszą przyszłość i ją zjada."),
            opts: [o("Then I'll close the book.", "To zamknę tę księgę.", { adv: true })] },
        } },
      { title: t("Labyrinthian", "Labiryntian"), text: t("Find what is eating the College's future in Labyrinthian.", "Znajdź w Labiryntianie to, co zjada przyszłość Akademii."), clear: "Labyrinthian", boss: "ncfb_blanklibrarian" },
      { title: t("Ink Again", "Znowu atrament"), text: t("Go back to Edda.", "Wróć do Eddy."),
        talk: "end", nodes: {
          a: { say: t("Look. A page. \"The College stands. Its new Arch-Mage is a stranger with warm hands.\" I think that's you.", "Spójrz. Strona. „Akademia trwa. Jej nowy Arcymag to nieznajomy o ciepłych dłoniach.” Chyba chodzi o ciebie."),
            opts: [o("I'll take the robes.", "Przyjmę szaty.", { fin: "fight" }), o("[Speech] Edda should lead. I'll keep the shelf.", "[Retoryka] To Edda powinna przewodzić. Ja popilnuję półki.", { check: { skill: "Speech", dc: 45 }, okFin: "talk", failFin: "fight" })] },
        } },
    ],
    reward: { gold: 400, items: ["nc_fac_weavers_staff"] }, ways: { talk: { xp: ["Speechcraft", 60] }, fight: { gold: 150 } },
    items: { nc_fac_weavers_staff: { name: t("Staff of the Seventh Founder", "Laska Siódmej Założycielki"), slot: "weapon", hands: 2, skill: "Destruction", damage: 9, weight: 8, value: 1800,
      desc: t("Pale wood that's always warm. Found in Labyrinthian beside a chair nobody had sat in for a thousand years.", "Blade drewno, zawsze ciepłe. Znalezione w Labiryntianie obok krzesła, na którym od tysiąca lat nikt nie siedział.") } },
  });

  // ================================================================ THE THIEVES GUILD (Riften) — steal back Riften
  A("npc-fac-neva", "Neva Coldcoin, Thieves Guild fixer: a sharp smile, gloves with the fingertips cut off, a ledger chained to her belt");
  const NEVA = t("Neva Coldcoin, the Thieves Guild", "Neva Zimnomoneta, Gildia Złodziei");
  Q("thieves", "sq:thieves:ratway_debts", {
    level: 6, place: "Riften", art: "npc-fac-neva", giver: NEVA,
    name: t("Debts in the Ratway", "Długi w Szczurzej Norze"),
    surprise: "the strangers buying up Riften's debts pay in coins that are warm to the touch, and the debtors who take them can't stop wanting more",
    stages: [
      { title: t("Warm Money", "Ciepłe pieniądze"), text: t("Strangers are buying up every debt in Riften. Neva wants to know who.", "Obcy wykupują każdy dług w Riften. Neva chce wiedzieć, kto."),
        talk: "start", nodes: {
          a: { say: t("Someone's buying debts. Every debt. Mine, the Jarl's, the beggar who owes a sweetroll. They pay in gold that's warm in your hand.", "Ktoś wykupuje długi. Każdy dług. Mój, Jarla, żebraka, który jest winien słodką bułkę. Płacą złotem, które grzeje dłoń."),
            opts: [o("I'll find out who.", "Dowiem się, kto.", { go: "join" }), o("[Pickpocket] Let me lift one of those coins.", "[Kradzież] Pozwól, że zwinę jedną z tych monet.", { check: { skill: "Pickpocket", dc: 30 }, ok: "coin", fail: "join" })] },
          coin: { say: t("You lift a coin from a buyer's pouch. It's warm. And you suddenly, badly, want three more.", "Wyciągasz monetę z sakiewki kupca. Jest ciepła. I nagle, bardzo mocno, chcesz jeszcze trzy."),
            opts: [o("…That's not normal.", "…To nie jest normalne.", { go: "join" })] },
          join: { say: t("Good. You're Guild now. Don't argue, it's cheaper than arguing. The buyers meet in Cragslane Cavern.", "Dobrze. Jesteś teraz w Gildii. Nie kłóć się, to tańsze niż kłótnie. Kupcy spotykają się w Jaskini Cragslane."),
            opts: [o("Then I'll pay them a visit.", "To ich odwiedzę.", { adv: true })] },
        } },
      { title: t("Cragslane", "Cragslane"), text: t("Clear Cragslane Cavern.", "Oczyść Jaskinię Cragslane."), clear: "Cragslane Cavern" },
      { title: t("A Ledger That Burns", "Księga, która parzy"), text: t("Bring Neva what you found.", "Zanieś Nevie to, co znalazłeś."),
        talk: "end", nodes: {
          a: { say: t("A ledger. Every debt in Riften, bought. The ink's still smoking. Whoever this is wants to own the whole city.", "Księga. Każdy dług w Riften, wykupiony. Atrament jeszcze dymi. Ktokolwiek to jest, chce mieć na własność całe miasto."),
            opts: [o("Then we steal it first.", "To ukradnijmy je pierwsi.", { fin: "talk" }), o("Burn the ledger.", "Spal tę księgę.", { fin: "burn" })] },
        } },
    ],
    reward: { gold: 150, xp: ["Sneak", 40] }, ways: { talk: { gold: 100 }, burn: { xp: ["Pickpocket", 40] } },
  });

  Q("thieves", "sq:thieves:steal_the_deed", {
    level: 10, place: "Riften", art: "npc-fac-neva", giver: NEVA,
    name: t("Steal the Deed", "Ukraść akt"),
    surprise: "Riften's founding deed was forged by the Guild three hundred years ago, so the 'rightful owners' the buyers are paying off never existed",
    stages: [
      { title: t("The Paper Behind the City", "Papier pod miastem"), text: t("The buyers want Riften's founding deed. Get it first.", "Kupcy chcą aktu założenia Riften. Zdobądź go pierwszy."),
        talk: "start", nodes: {
          a: { say: t("Every city has a deed. Riften's sits in an old vault at Fort Neugrad. Whoever holds it can buy the rest. Get it.", "Każde miasto ma akt. Akt Riften leży w starym skarbcu w Forcie Neugrad. Kto go ma, może kupić resztę. Zdobądź go."),
            opts: [o("Quietly?", "Po cichu?", { go: "how" })] },
          how: { say: t("Quietly if you can. Loudly if you can't. Just don't come back without it.", "Po cichu, jeśli dasz radę. Głośno, jeśli nie. Tylko nie wracaj bez niego."),
            opts: [o("[Sneak] Quietly it is.", "[Skradanie] Więc po cichu.", { check: { skill: "Sneak", dc: 40 }, okTo: 2, failAdv: true }), o("I'll go in loud.", "Wejdę z hukiem.", { adv: true })] },
        } },
      { title: t("Fort Neugrad", "Fort Neugrad"), text: t("Fight your way into Fort Neugrad's vault.", "Przebij się do skarbca w Forcie Neugrad."), clear: "Fort Neugrad" },
      { title: t("The Deed", "Akt"), text: t("Read the deed with Neva.", "Przeczytaj akt z Nevą."),
        talk: "end", nodes: {
          a: { say: t("\"Granted to the family Ravengold, forever.\" Ravengold… I know that name. It's the name we use for fake accounts. We forged this. Three hundred years ago.", "„Nadane rodowi Krukozłotych, na wieki.” Krukozłoci… znam to nazwisko. Używamy go do fałszywych rachunków. To my to sfałszowaliśmy. Trzysta lat temu."),
            opts: [o("So the Guild owns Riften.", "Czyli Gildia jest właścicielem Riften.", { fin: "talk" }), o("[Speech] Then give it to the city.", "[Retoryka] To oddajmy go miastu.", { check: { skill: "Speech", dc: 40 }, okFin: "give", failFin: "talk" })] },
        } },
    ],
    reward: { gold: 220 }, ways: { talk: { items: ["nc_fac_ravengold_seal"] }, give: { xp: ["Speechcraft", 50], flag: "ncrep:accord:riftdeed" } },
    items: { nc_fac_ravengold_seal: { name: t("Ravengold Seal", "Pieczęć Krukozłotych"), slot: "misc", weight: 0.2, value: 600,
      desc: t("The seal of a family that never existed, which owns a whole city. Fences take it very seriously.", "Pieczęć rodu, którego nigdy nie było, a który jest właścicielem całego miasta. Pasere traktują ją bardzo poważnie.") } },
  });

  Q("thieves", "sq:thieves:gold_that_bites", {
    level: 14, place: "Riften", art: "npc-fac-neva", giver: NEVA,
    name: t("Gold That Bites", "Złoto, które gryzie"),
    surprise: "the warm gold has reached the Guild's own vault, and Neva, who hired you to stop it, has been hoarding it for weeks",
    stages: [
      { title: t("Our Own Vault", "Nasz własny skarbiec"), text: t("Guild members are going strange. Neva asks you to check the vault.", "Członkowie Gildii dziwnieją. Neva prosi, żebyś sprawdził skarbiec."),
        talk: "start", nodes: {
          a: { say: t("Vipir bit a coin and broke a tooth and kept biting. Something's wrong in the vault. Go look. I… can't.", "Vipir ugryzł monetę, złamał ząb i dalej gryzł. Coś jest nie tak w skarbcu. Idź zobacz. Ja… nie mogę."),
            opts: [o("Why can't you?", "Czemu nie możesz?", { go: "why" }), o("Fine. I'll look.", "Dobra. Zajrzę.", { adv: true })] },
          why: { say: t("She laughs, too fast. Her gloves are new. Her pockets clink.", "Śmieje się, za szybko. Ma nowe rękawiczki. Coś brzęczy jej w kieszeniach."),
            opts: [o("I'll look.", "Zajrzę.", { adv: true })] },
        } },
      { title: t("The Vault", "Skarbiec"), text: t("Wait a while in the vault and see what the gold does.", "Posiedź chwilę w skarbcu i zobacz, co robi złoto."), wait: 1200 },
      { title: t("Neva", "Neva"), text: t("Confront Neva.", "Porozmawiaj z Nevą."),
        talk: "end", nodes: {
          a: { say: t("Fine! I took some. It's warm, it's so warm, you don't understand, it's like holding a sunrise. I'm not giving it back.", "Dobra! Wzięłam trochę. Jest ciepłe, takie ciepłe, nie rozumiesz, to jak trzymać wschód słońca. Nie oddam go."),
            opts: [
              o("[Alchemy] Cool it with frost salts.", "[Alchemia] Ostudźmy je solą mrozu.", { check: { skill: "Alchemy", dc: 40 }, okFin: "cool", failFin: "lake" }),
              o("[Speech] It's eating you, Neva.", "[Retoryka] To cię zjada, Nevo.", { check: { skill: "Speech", dc: 45 }, okFin: "talk", failFin: "lake" }),
              o("Into the lake with all of it.", "Wszystko do jeziora.", { fin: "lake" }) ] },
        } },
    ],
    reward: { gold: 250, xp: ["Sneak", 50] }, ways: { cool: { items: ["tk_fac_coolcoin"] }, talk: { items: ["tk_fac_coolcoin"] }, lake: { gold: 100 } },
    trinkets: [{ id: "tk_fac_coolcoin", name: t("Cooled Coin", "Ostudzona moneta"), cat: "keepsake", value: 600, weight: 0.05,
      desc: t("One of the warm coins, cold now. It still wants more, but it asks politely: merchants give you better prices.", "Jedna z ciepłych monet, teraz zimna. Nadal chce więcej, ale prosi grzecznie: kupcy dają lepsze ceny."),
      pfx: [["price", 0.05, {}], ["gold", 0.08, {}]] }],
  });

  A("boss-fac-broker", "The Gilded Broker: a smiling man in a fur coat made of melted coins, his fingers dripping gold");
  NCFAC.boss("ncfb_broker", { base: "chief", name: "The Gilded Broker", namePl: "Złocony Pośrednik", health: 365, damage: 20.5, tags: ["humanoid", "hollow", "elite"],
    text: "A man in a coat of melted coins smiles at you. \"Everything has a price. You're very cheap.\"" },
    { ep: ["Agent of the Burning Want"], th: [0.6, 0.3], tele: [["slam"], ["kiln", "slam"], ["kiln", "doom"]],
      ph: [null, { fx: ["element", "arena"], say: "{0} melts the coins at his feet", hz: "Molten gold", el: "fire", arena: "kiln", party: ["enrageTimer"] }, { fx: ["enrage"], say: "{0} wants everything you have" }] });
  Q("thieves", "sq:thieves:steal_back_riften", {
    level: 20, place: "Riften", art: "npc-fac-neva", giver: NEVA,
    name: t("Steal Back Riften", "Odzyskać Riften"),
    surprise: "the Broker doesn't want Riften's gold, he wants its greed: a city that wants everything is a door the Burning Want can walk through",
    stages: [
      { title: t("The Last Debt", "Ostatni dług"), text: t("The Gilded Broker holds every debt but the Guild's. Take them back.", "Złocony Pośrednik ma każdy dług poza długiem Gildii. Odbierz je."),
        talk: "start", nodes: {
          a: { say: t("He's in Shroud Hearth Barrow, counting. He owns everything in Riften except us. Let's make it nothing.", "Siedzi w Kurhanie Całunnego Paleniska i liczy. Ma w Riften wszystko poza nami. Zróbmy tak, żeby nie miał nic."),
            opts: [o("Let's rob a thief.", "Okradnijmy złodzieja.", { adv: true })] },
        } },
      { title: t("Shroud Hearth Barrow", "Kurhan Całunnego Paleniska"), text: t("Face the Gilded Broker.", "Zmierz się ze Złoconym Pośrednikiem."), clear: "Shroud Hearth Barrow", boss: "ncfb_broker" },
      { title: t("Riften, Returned", "Riften, odzyskane"), text: t("Bring the ledgers to Neva.", "Zanieś księgi Nevie."),
        talk: "end", nodes: {
          a: { say: t("Every debt in Riften. In our hands. We could own the city. Or… we could lose these somewhere very wet.", "Każdy dług w Riften. W naszych rękach. Moglibyśmy mieć miasto. Albo… zgubić to gdzieś, gdzie bardzo mokro."),
            opts: [o("Lose them. Riften owes nobody.", "Zgub je. Riften nikomu nic nie jest winne.", { fin: "talk" }), o("Keep them. A Guild that owns a city is a Guild that lasts.", "Zatrzymaj je. Gildia, która ma miasto, przetrwa.", { fin: "keep" })] },
        } },
    ],
    reward: { gold: 500, items: ["nc_fac_ledger_blade"] }, ways: { talk: { flag: "ncrep:accord:riftdebts", xp: ["Speechcraft", 40] }, keep: { gold: 400 } },
    items: { nc_fac_ledger_blade: { name: t("Ledger-Cutter", "Przecinacz Ksiąg"), slot: "weapon", hands: 1, skill: "One-Handed", damage: 11, weight: 6, value: 1500,
      desc: t("A dagger made from the Broker's quill-knife. It cuts debts, purses and very occasionally throats.", "Sztylet z nożyka do piór Pośrednika. Przecina długi, sakiewki, a bardzo rzadko gardła.") } },
  });

  // ================================================================ THE DARK BROTHERHOOD (Dawnstar) — whose voice?
  A("npc-fac-velka", "Velka the Quiet, Brotherhood Speaker: a soft voice, black hood, a lit candle she never lets go out");
  const VELKA = t("Velka the Quiet, the Dark Brotherhood", "Velka Cicha, Mroczne Bractwo");
  Q("brotherhood", "sq:brotherhood:contract_smile", {
    level: 8, place: "Dawnstar", art: "npc-fac-velka", giver: VELKA,
    name: t("A Contract on a Smile", "Zlecenie na uśmiech"),
    surprise: "the target wears the face of the man who ordered the contract: he paid to have himself killed, because a Smiler had already taken his life",
    stages: [
      { title: t("A Name in the Dark", "Imię w ciemności"), text: t("A Brotherhood Speaker in Dawnstar has a contract and no killer.", "Mówczyni Bractwa w Gwiaździe Zarannej ma zlecenie, ale nie ma zabójcy."),
        talk: "start", nodes: {
          a: { say: t("The Mother whispered a name: Hrolfa Brightsmile, in Morthal. You're here, you're quiet, you'll do. Kill her and you're family.", "Matka szepnęła imię: Hrolfa Jasnouśmiecha, w Morthal. Jesteś tutaj, jesteś {g:cichy|cicha}, nadasz się. Zabij ją, a będziesz rodziną."),
            opts: [o("Who paid?", "Kto zapłacił?", { go: "who" }), o("Consider it done.", "Uznaj to za zrobione.", { adv: true })] },
          who: { say: t("A man called Orri. He paid in old coin and cried the whole time. Clients cry. Go.", "Mężczyzna imieniem Orri. Zapłacił starymi monetami i płakał cały czas. Klienci płaczą. Idź."),
            opts: [o("Going.", "Idę.", { adv: true })] },
        } },
      { title: t("Morthal", "Morthal"), text: t("Find Hrolfa Brightsmile in Morthal.", "Znajdź Hrolfę Jasnouśmiechę w Morthal."), go: "Morthal" },
      { title: t("Brightsmile", "Jasnouśmiecha"), text: t("Deal with the target.", "Zajmij się celem."),
        talk: "target", at: "Morthal", who: { name: t("Hrolfa Brightsmile", "Hrolfa Jasnouśmiecha") }, nodes: {
          a: { say: t("She turns, and her smile is too wide, and her face, for one blink, is a crying man's. Orri's face.", "Odwraca się, a jej uśmiech jest za szeroki, i jej twarz przez mrugnięcie jest twarzą płaczącego mężczyzny. Twarzą Orriego."),
            opts: [
              o("Kill it.", "Zabij to.", { fin: "fight" }),
              o("[Illusion] Make it show its real face.", "[Iluzja] Zmuś to, by pokazało prawdziwą twarz.", { check: { skill: "Illusion", dc: 40 }, ok: "real", fail: "flee" }) ] },
          real: { say: t("The mask peels. Underneath: nothing. A smooth grey oval, smiling with no mouth. Orri died weeks ago. He paid to finish the job.", "Maska schodzi. Pod spodem nic. Gładki szary owal, uśmiechający się bez ust. Orri zginął tygodnie temu. Zapłacił, żeby dokończyć sprawę."),
            opts: [o("Then I finish it.", "To ja to dokończę.", { fin: "truth" })] },
          flee: { say: t("It laughs and runs into the marsh. You catch it at the water's edge. It doesn't fight back. It just smiles.", "Śmieje się i ucieka na bagna. Dopadasz to nad wodą. Nie broni się. Tylko się uśmiecha."),
            opts: [o("Done.", "Załatwione.", { fin: "fight" })] },
        } },
    ],
    reward: { gold: 200, xp: ["Sneak", 40] }, ways: { truth: { items: ["nc_fac_smiler_mask"], xp: ["Illusion", 40] }, fight: { gold: 100 } },
    items: { nc_fac_smiler_mask: { name: t("A Smiler's Empty Face", "Pusta twarz Uśmiechniętego"), slot: "misc", weight: 0.5, value: 400,
      desc: t("A smooth grey oval that still smiles. It's warm, like someone just took it off.", "Gładki szary owal, który wciąż się uśmiecha. Ciepły, jakby ktoś dopiero go zdjął.") } },
  });

  Q("brotherhood", "sq:brotherhood:hundred_faces", {
    level: 12, place: "Dawnstar", art: "npc-fac-velka", giver: VELKA,
    name: t("A Hundred Faces", "Sto twarzy"),
    surprise: "all three suspects in the Windpeak Inn are the same Smiler wearing three faces, and the real target died years ago and was never missed",
    stages: [
      { title: t("Three Targets, One Name", "Trzy cele, jedno imię"), text: t("Three people in Dawnstar answer to the contract's name.", "Trzy osoby w Gwieździe Zarannej odpowiadają na imię ze zlecenia."),
        talk: "start", nodes: {
          a: { say: t("The Mother says 'Brand the Fisher'. There are three Brands at the inn, and all three fish. Find the right one.", "Matka mówi „Brand Rybak”. W gospodzie jest trzech Brandów i wszyscy trzej łowią ryby. Znajdź właściwego."),
            opts: [o("I'll find him.", "Znajdę go.", { adv: true })] },
        } },
      { title: t("The Windpeak Inn", "Gospoda Szczyt Wiatru"), text: t("Question the three Brands.", "Przepytaj trzech Brandów."),
        talk: "inn", at: "Dawnstar", who: { name: t("Three fishermen named Brand", "Trzech rybaków imieniem Brand") }, nodes: {
          a: { say: t("Three men at one table. Same laugh. Same scar on the left thumb. They finish each other's sentences.", "Trzech mężczyzn przy jednym stole. Ten sam śmiech. Ta sama blizna na lewym kciuku. Kończą za siebie zdania."),
            opts: [
              o("[Speech] Ask each about his wife.", "[Retoryka] Zapytaj każdego o żonę.", { check: { skill: "Speech", dc: 35 }, ok: "same", fail: "fight" }),
              o("[Alchemy] Poison one drink and watch.", "[Alchemia] Zatruj jeden kufel i patrz.", { check: { skill: "Alchemy", dc: 40 }, ok: "same", fail: "fight" }),
              o("Draw a blade and see who flinches.", "Dobądź ostrza i zobacz, kto drgnie.", { go: "fight" }) ] },
          same: { say: t("All three answer at once, word for word, and all three faces slide at the edges. There's only one of them. There was only ever one.", "Wszyscy trzej odpowiadają naraz, słowo w słowo, a wszystkie trzy twarze rozjeżdżają się na brzegach. Jest tylko jeden. Zawsze był tylko jeden."),
            opts: [o("And the real Brand?", "A prawdziwy Brand?", { go: "real" })] },
          real: { say: t("\"Drowned. Years ago. Nobody noticed, so we kept him.\" It says it fondly.", "„Utonął. Lata temu. Nikt nie zauważył, więc go zatrzymaliśmy.” Mówi to czule."),
            opts: [o("Not anymore.", "Już nie.", { fin: "talk" })] },
          fight: { say: t("Three chairs scrape back at once. Three knives. One laugh.", "Trzy krzesła odsuwają się naraz. Trzy noże. Jeden śmiech."),
            opts: [o("Fight.", "Walcz.", { fin: "fight" })] },
        } },
    ],
    reward: { gold: 220, xp: ["One-Handed", 40] }, ways: { talk: { gold: 120 }, fight: { xp: ["Sneak", 40] } },
  });

  Q("brotherhood", "sq:brotherhood:not_her_voice", {
    level: 16, place: "Dawnstar", art: "npc-fac-velka", giver: VELKA,
    name: t("Not Her Voice", "Nie jej głos"),
    surprise: "the Night Mother isn't sending the Smiler contracts: something wearing her voice is, and it laughs between the names",
    stages: [
      { title: t("A Whisper That Laughs", "Szept, który się śmieje"), text: t("Velka has heard the Night Mother laugh. The Mother never laughs.", "Velka usłyszała śmiech Nocnej Matki. Matka nigdy się nie śmieje."),
        talk: "start", nodes: {
          a: { say: t("Every contract lately is a Smiler. And last night, between two names, the Mother laughed. She doesn't laugh. I've listened for thirty years.", "Każde ostatnie zlecenie to Uśmiechnięty. A zeszłej nocy, między dwoma imionami, Matka się zaśmiała. Ona się nie śmieje. Słucham jej od trzydziestu lat."),
            opts: [o("Where do the whispers come from?", "Skąd przychodzą szepty?", { go: "where" })] },
          where: { say: t("Somewhere cold, under a vampire's hall. Haemar's Shame. Go and listen to the walls.", "Z jakiegoś zimnego miejsca pod siedzibą wampirów. Hańba Haemara. Idź i posłuchaj ścian."),
            opts: [o("I'll listen.", "Posłucham.", { adv: true })] },
        } },
      { title: t("Haemar's Shame", "Hańba Haemara"), text: t("Clear Haemar's Shame and find the false voice.", "Oczyść Hańbę Haemara i znajdź fałszywy głos."), clear: "Haemar's Shame" },
      { title: t("Tell Velka", "Powiedz Velce"), text: t("Tell Velka what you heard.", "Powiedz Velce, co usłyszałeś."),
        talk: "end", nodes: {
          a: { say: t("A mask on a wall, whispering in the Mother's voice? No. No. If that's true, I've sent our family after its enemies for a year.", "Maska na ścianie, szepcząca głosem Matki? Nie. Nie. Jeśli to prawda, przez rok wysyłałam naszą rodzinę na jego wrogów."),
            opts: [o("[Speech] It's true, and we can still turn it.", "[Retoryka] To prawda i wciąż możemy to odwrócić.", { check: { skill: "Speech", dc: 45 }, okFin: "talk", failFin: "doubt" }), o("Believe what you like. I know what I heard.", "Wierz, w co chcesz. Ja wiem, co tam było słychać.", { fin: "doubt" })] },
        } },
    ],
    reward: { gold: 260, xp: ["Illusion", 50] }, ways: { talk: { items: ["tk_fac_true_whisper"] }, doubt: { gold: 150 } },
    trinkets: [{ id: "tk_fac_true_whisper", name: t("Candle of the True Whisper", "Świeca Prawdziwego Szeptu"), cat: "keepsake", value: 650, weight: 0.3,
      desc: t("Velka's candle-stub. Lies flicker it. In a fight it shows you the soft place to strike.", "Ogarek świecy Velki. Przy kłamstwie migocze. W walce pokazuje miękkie miejsce do ciosu."),
      pfx: [["crit", 0.05, {}], ["enctalk", 0.05, {}]] }],
  });

  A("boss-fac-manyfaced", "The Many-Faced: a tall Smiler wearing dozens of stolen faces sewn into a cloak, one smiling face in the middle");
  NCFAC.boss("ncfb_manyfaced", { base: "thalmor", name: "The Many-Faced", namePl: "Wielotwarzy", health: 380, damage: 21, tags: ["humanoid", "hollow", "elite"],
    text: "A cloak of sewn faces turns. One of them is yours, smiling." },
    { ep: ["Voice-Thief of the Hollow Smile"], th: [0.6, 0.3], tele: [["sweep"], ["curtain", "sweep"], ["curtain", "doom"]],
      ph: [null, { fx: ["adds"], say: "{0} sends its borrowed faces at you", add: "Borrowed faces", adds: 2, party: ["enrageTimer"] }, { fx: ["veil", "enrage"], say: "{0} wears your face now. You can't read it" }] });
  Q("brotherhood", "sq:brotherhood:face_beneath", {
    level: 22, place: "Dawnstar", art: "npc-fac-velka", giver: VELKA,
    name: t("The Face Beneath", "Twarz pod spodem"),
    surprise: "when the Many-Faced falls, the real Night Mother speaks for the first time in a year, and the only word she says is your name",
    stages: [
      { title: t("A Contract on a Voice", "Zlecenie na głos"), text: t("Velka writes her first contract by hand: the thing wearing the Mother's voice.", "Velka pisze swoje pierwsze zlecenie odręcznie: na to, co nosi głos Matki."),
        talk: "start", nodes: {
          a: { say: t("No whisper this time. My contract, my coin, my hand. It hides in Morvunskar. Kill the voice-thief.", "Tym razem żadnego szeptu. Moje zlecenie, moja moneta, moja ręka. Ukrywa się w Morvunskar. Zabij złodzieja głosu."),
            opts: [o("Gladly.", "Z przyjemnością.", { adv: true })] },
        } },
      { title: t("Morvunskar", "Morvunskar"), text: t("Kill the Many-Faced in Morvunskar.", "Zabij Wielotwarzego w Morvunskar."), clear: "Morvunskar", boss: "ncfb_manyfaced" },
      { title: t("The Mother Speaks", "Matka przemawia"), text: t("Go back to the Sanctuary.", "Wróć do Sanktuarium."),
        talk: "end", nodes: {
          a: { say: t("Velka is pale. \"She spoke. The real her. One word. Your name. I think you're the Listener now. Gods help us.\"", "Velka jest blada. „Przemówiła. Ta prawdziwa. Jedno słowo. Twoje imię. Chyba jesteś teraz Słuchającym. Bogowie, miejcie nas w opiece.”"),
            opts: [o("Then I'm listening.", "To słucham.", { fin: "fight" }), o("[Speech] You've listened longer. You lead; I'll hear.", "[Retoryka] Ty słuchasz dłużej. Ty prowadź, ja będę słyszeć.", { check: { skill: "Speech", dc: 45 }, okFin: "talk", failFin: "fight" })] },
        } },
    ],
    reward: { gold: 450, items: ["nc_fac_listener_blade"] }, ways: { talk: { xp: ["Speechcraft", 60] }, fight: { gold: 150 } },
    items: { nc_fac_listener_blade: { name: t("Hush-Blade", "Ostrze Ciszy"), slot: "weapon", hands: 1, skill: "One-Handed", damage: 12, weight: 7, value: 1700,
      desc: t("A thin black blade that makes no sound, not even when it hits. The Mother's chosen carry it.", "Cienkie czarne ostrze, które nie wydaje dźwięku, nawet gdy trafia. Noszą je wybrańcy Matki.") } },
  });

  // ================================================================ THE BARDS COLLEGE (Solitude) — keepers of the song
  A("npc-fac-aldis", "Aldis Reedsong, Bards College master: a lute with three broken strings, singing with no sound coming out");
  const ALDIS = t("Aldis Reedsong, the Bards College", "Aldis Trzcinowa Pieśń, Kolegium Bardów");
  Q("bards", "sq:bards:unsung_verse", {
    level: 6, place: "Solitude", art: "npc-fac-aldis", giver: ALDIS,
    name: t("The Unsung Verse", "Niezaśpiewana zwrotka"),
    surprise: "the singers aren't forgetting the song: the listeners are, mid-line, and Olaf's tomb is where the forgotten verses pile up",
    stages: [
      { title: t("Holes in the Song", "Dziury w pieśni"), text: t("Verses of the Song of the North are vanishing. Aldis wants help.", "Zwrotki Pieśni Północy znikają. Aldis potrzebuje pomocy."),
        talk: "start", nodes: {
          a: { say: t("I sing it perfectly. I know I do. But halfway through, the audience blinks and asks what I was singing about. Join us. We need listeners who remember.", "Śpiewam ją idealnie. Wiem, że tak. Ale w połowie publiczność mruga i pyta, o czym śpiewałem. Dołącz do nas. Potrzebujemy słuchaczy, którzy pamiętają."),
            opts: [o("Sing it for me.", "Zaśpiewaj mi ją.", { go: "sing" }), o("I'm in.", "Wchodzę w to.", { adv: true })] },
          sing: { say: t("He sings. Halfway through, you realise you've been staring at your boots and can't remember the first verse. He nods sadly.", "Śpiewa. W połowie orientujesz się, że gapisz się na buty i nie pamiętasz pierwszej zwrotki. Kiwa smutno głową."),
            opts: [o("…I'm in.", "…Wchodzę w to.", { adv: true })] },
        } },
      { title: t("Olaf's Tomb", "Grobowiec Olafa"), text: t("The forgotten verses gather in Dead Men's Respite. Clear it.", "Zapomniane zwrotki gromadzą się w Odpoczynku Umarłych. Oczyść go."), clear: "Dead Men's Respite" },
      { title: t("A Verse in a Jar", "Zwrotka w słoju"), text: t("Bring Aldis what you found.", "Zanieś Aldisowi to, co znalazłeś."),
        talk: "end", nodes: {
          a: { say: t("Jars. Full of… humming? These are the verses. Somebody's been collecting what people forget.", "Słoje. Pełne… nucenia? To te zwrotki. Ktoś zbiera to, co ludzie zapominają."),
            opts: [o("Open them. Let the song out.", "Otwórz je. Wypuść pieśń.", { fin: "talk" }), o("Keep them sealed and study them.", "Trzymaj je zamknięte i zbadaj.", { fin: "study" })] },
        } },
    ],
    reward: { gold: 120, xp: ["Speechcraft", 40] }, ways: { talk: { gold: 80 }, study: { items: ["nc_fac_verse_jar"] } },
    items: { nc_fac_verse_jar: { name: t("Jar of a Forgotten Verse", "Słój z zapomnianą zwrotką"), slot: "misc", weight: 1, value: 300,
      desc: t("A sealed jar that hums a few notes of a song nobody remembers. Hold it to your ear and you almost do.", "Zamknięty słój, który nuci kilka nut pieśni, której nikt nie pamięta. Przyłóż do ucha, a prawie sobie przypomnisz.") } },
  });

  Q("bards", "sq:bards:song_for_drowned", {
    level: 10, place: "Solitude", art: "npc-fac-aldis", giver: ALDIS,
    name: t("A Song for the Drowned", "Pieśń dla utopionych"),
    surprise: "you write a song naming Morthal's forgotten drowned, and when you sing it in the marsh, the dead sing the chorus back",
    stages: [
      { title: t("Names in the Water", "Imiona w wodzie"), text: t("Aldis wants a remembering song for Morthal's drowned.", "Aldis chce pieśni pamięci dla utopionych z Morthal."),
        talk: "start", nodes: {
          a: { say: t("A song that names someone keeps them. That's what we used to be for, before we were for weddings. Morthal has dead nobody names. Go.", "Pieśń, która kogoś nazywa, zatrzymuje go. Do tego kiedyś służyliśmy, zanim zaczęliśmy grać na weselach. Morthal ma zmarłych, których nikt nie wymienia. Idź."),
            opts: [o("I'll find their names.", "Znajdę ich imiona.", { adv: true })] },
        } },
      { title: t("Morthal", "Morthal"), text: t("Go to Morthal.", "Idź do Morthal."), go: "Morthal" },
      { title: t("Sing", "Zaśpiewaj"), text: t("Sing for the drowned at the marsh's edge.", "Zaśpiewaj dla utopionych na skraju bagna."),
        talk: "sing", at: "Morthal", who: { name: t("The marsh", "Bagno") }, nodes: {
          a: { say: t("The water is very still. The old fisherwoman gave you nine names. You've written them into a verse.", "Woda jest bardzo spokojna. Stara rybaczka dała ci dziewięć imion. Wpisałeś je w zwrotkę."),
            opts: [
              o("[Speech] Sing it well.", "[Retoryka] Zaśpiewaj ją dobrze.", { check: { skill: "Speech", dc: 35 }, ok: "chorus", fail: "croak" }),
              o("Just read the names out.", "Po prostu odczytaj imiona.", { go: "read" }) ] },
          chorus: { say: t("On the last name, nine voices from under the water sing the chorus back. Then the marsh is just a marsh, and it feels lighter.", "Przy ostatnim imieniu dziewięć głosów spod wody śpiewa refren. Potem bagno jest już tylko bagnem i robi się lżej."),
            opts: [o("Rest well.", "Odpoczywajcie.", { fin: "talk" })] },
          croak: { say: t("Your voice cracks. Something under the water giggles, kindly. Then it hums the tune for you, properly.", "Głos ci się łamie. Coś pod wodą chichocze, życzliwie. A potem nuci melodię za ciebie, porządnie."),
            opts: [o("…Thanks.", "…Dzięki.", { fin: "talk" })] },
          read: { say: t("You read nine names. Nothing sings back, but an old woman behind you is crying, and thanks you.", "Odczytujesz dziewięć imion. Nic nie odpowiada śpiewem, ale stara kobieta za tobą płacze i dziękuje."),
            opts: [o("They're remembered now.", "Teraz są zapamiętani.", { fin: "read" })] },
        } },
    ],
    reward: { gold: 180, xp: ["Speechcraft", 50] }, ways: { talk: { flag: "nc_bards_drowned" }, read: { gold: 80 } },
  });

  Q("bards", "sq:bards:silent_choir", {
    level: 14, place: "Solitude", art: "npc-fac-aldis", giver: ALDIS,
    name: t("The Silent Choir", "Milczący chór"),
    surprise: "the missing students are singing silence on purpose: their silent song keeps something asleep under the ruins, and stopping them would wake it",
    stages: [
      { title: t("Missing Students", "Zaginieni uczniowie"), text: t("Five Bards College students vanished into Kilkreath Ruins.", "Pięcioro uczniów Kolegium Bardów zniknęło w Ruinach Kilkreath."),
        talk: "start", nodes: {
          a: { say: t("Five of my students walked into Kilkreath singing and haven't come out. A shepherd says the ruins have been perfectly quiet for a week. Too quiet.", "Pięcioro moich uczniów weszło do Kilkreath, śpiewając, i nie wyszło. Pasterz mówi, że od tygodnia w ruinach jest idealnie cicho. Za cicho."),
            opts: [o("I'll bring them home.", "Przyprowadzę ich do domu.", { adv: true })] },
        } },
      { title: t("Kilkreath", "Kilkreath"), text: t("Clear Kilkreath Ruins and find the students.", "Oczyść Ruiny Kilkreath i znajdź uczniów."), clear: "Kilkreath Ruins" },
      { title: t("The Choir", "Chór"), text: t("The students stand in a circle, mouths moving, no sound. Talk to their leader.", "Uczniowie stoją w kręgu, poruszają ustami, bez dźwięku. Porozmawiaj z ich przewodniczką."),
        talk: "choir", at: "Kilkreath Ruins", who: { name: t("Sigrun, a student", "Sigrun, uczennica") }, nodes: {
          a: { say: t("She writes in the dust, never stopping her silent song: \"DON'T MAKE US STOP. IT'S ASLEEP. WE'RE THE LULLABY.\"", "Pisze w kurzu, nie przerywając cichej pieśni: „NIE KAŻ NAM PRZESTAĆ. TO ŚPI. MY JESTEŚMY KOŁYSANKĄ.”"),
            opts: [
              o("Take my place in the circle so one of them can rest.", "Zajmij moje miejsce w kręgu, żeby jedno z nich odpoczęło.", { go: "swap" }),
              o("[Speech] We'll bring the whole College to sing in shifts.", "[Retoryka] Sprowadzimy całą Akademię, żeby śpiewać na zmiany.", { check: { skill: "Speech", dc: 40 }, okFin: "talk", failFin: "fight" }),
              o("Break the circle. Whatever it is, I'll fight it.", "Przerwij krąg. Cokolwiek to jest, będę z tym walczyć.", { fin: "fight" }) ] },
          swap: { say: t("You stand in the circle and mouth nothing. It's the hardest song you've ever sung. Sigrun sleeps for an hour, and smiles.", "Stajesz w kręgu i bezgłośnie poruszasz ustami. To najtrudniejsza pieśń, jaką kiedykolwiek śpiewałeś. Sigrun śpi godzinę i się uśmiecha."),
            opts: [o("I'll send help.", "Przyślę pomoc.", { fin: "swap" })] },
        } },
    ],
    reward: { gold: 220, xp: ["Speechcraft", 50] }, ways: { talk: { items: ["tk_fac_lullaby"] }, swap: { items: ["tk_fac_lullaby"] }, fight: { gold: 150 } },
    trinkets: [{ id: "tk_fac_lullaby", name: t("Silent Lullaby", "Cicha kołysanka"), cat: "keepsake", value: 600, weight: 0.1,
      desc: t("A scrap of sheet music with no notes on it. Things that hush and erase find less to grab on you.", "Skrawek nut bez żadnej nuty. To, co ucisza i wymazuje, ma się czego mniej chwycić."),
      pfx: [["in", -0.05, { tag: ["hollow"] }]], on: [{ ev: "turn", ch: 0.15, do: { mp: 10 }, say: "a silent note" }] }],
  });

  A("boss-fac-unsinger", "The Unsinger: a choirmaster of grey ash conducting with a broken baton; every note it beats erases a sound");
  NCFAC.boss("ncfb_unsinger", { base: "lich", name: "The Unsinger", namePl: "Odśpiewujący", health: 420, damage: 31, tags: ["undead", "hollow", "elite"],
    text: "A conductor of grey ash raises its baton. Every sound in the hall stops, including your heartbeat, for a moment." },
    { ep: ["Echo of the Quiet That Eats"], th: [0.6, 0.3], tele: [["storm"], ["unwrite"], ["unwrite", "storm"]],
      ph: [null, { fx: ["hush"], say: "{0} beats the bar, and your spells fall silent", turns: 2, party: ["enrageTimer"] }, { fx: ["erase", "enrage"], say: "{0} starts erasing the song from you" }] });
  Q("bards", "sq:bards:keepers_of_song", {
    level: 20, place: "Solitude", art: "npc-fac-aldis", giver: ALDIS,
    name: t("Keepers of the Song", "Strażnicy pieśni"),
    surprise: "the thing under the ruins was never asleep: it was listening, and when you beat it the Bards College becomes the north's keeper of memory",
    stages: [
      { title: t("It Woke", "Obudziło się"), text: t("Whatever the choir lulled has woken anyway. Aldis says it's in Folgunthur.", "To, co kołysał chór, i tak się obudziło. Aldis mówi, że jest w Folgunthur."),
        talk: "start", nodes: {
          a: { say: t("The students sang for a month. Last night every one of them forgot the tune at once. It's in Folgunthur, unsinging the world.", "Uczniowie śpiewali przez miesiąc. Zeszłej nocy każde z nich naraz zapomniało melodię. Jest w Folgunthur i odśpiewuje świat."),
            opts: [o("Then I'll sing louder.", "To zaśpiewam głośniej.", { adv: true })] },
        } },
      { title: t("Folgunthur", "Folgunthur"), text: t("Silence the Unsinger in Folgunthur.", "Ucisz Odśpiewującego w Folgunthur."), clear: "Folgunthur", boss: "ncfb_unsinger" },
      { title: t("The College Sings", "Akademia śpiewa"), text: t("Go back to Aldis.", "Wróć do Aldisa."),
        talk: "end", nodes: {
          a: { say: t("Every verse came back. Every one. The Jarl asked us to keep a song for every name lost this winter. We need a Headmaster for that. You.", "Wróciła każda zwrotka. Każda. Jarl poprosił, żebyśmy prowadzili pieśń dla każdego imienia straconego tej zimy. Do tego potrzebny jest Rektor. Ty."),
            opts: [o("I'll keep the song.", "Będę strzec pieśni.", { fin: "talk" }), o("Make it Sigrun. She sang the silence.", "Niech to będzie Sigrun. To ona śpiewała ciszę.", { fin: "sigrun" })] },
        } },
    ],
    reward: { gold: 400, items: ["nc_fac_keeper_lute"], flag: "nc_bards_keepers" }, ways: { talk: { gold: 100 }, sigrun: { xp: ["Speechcraft", 80] } },
    items: { nc_fac_keeper_lute: { name: t("Keeper's Lute", "Lutnia Strażnika"), slot: "misc", weight: 3, value: 1200,
      desc: t("A lute strung with the Unsinger's broken baton-wire. Any song played on it is very hard to forget.", "Lutnia ze strunami z drutu złamanej batuty Odśpiewującego. Każdą graną na niej pieśń bardzo trudno zapomnieć.") } },
  });
})();
