/* nc_side_haafingar.js: hand-written side quests in Haafingar. Theme: politics, masks, ambition. [OURS, new campaign, HIDDEN]
   Data for NCSIDE (nc_side.js). CAMPAIGN2.md §10.3 #28, #30, #31, #33. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_haafingar.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };

  // ---------------------------------------------------------------- #28 Masked Court
  A("npc-sq-countess", "Countess Elisif's cousin Vittoria, hostess of a masked ball, in a silver fox mask with a crooked smile");
  NCSIDE.add("sq:haafingar:masked_court", {
    region: "haafingar", level: 10, place: "Solitude", art: "npc-sq-countess",
    giver: { en: "Lady Ervine, a hostess", pl: "Lady Ervine, gospodyni balu" },
    name: { en: "Masked Court", pl: "Dwór w maskach" },
    surprise: "three guests wear stolen faces, and the fourth Smiler is the hostess who hired you",
    stages: [
      { title: { en: "An Invitation", pl: "Zaproszenie" }, text: { en: "A noblewoman in Solitude wants you at her masked ball, to find guests who aren't who they seem.", pl: "Szlachcianka z Samotni chce cię na swoim balu maskowym. Masz znaleźć gości, którzy nie są tymi, za kogo się podają." },
        talk: "start", nodes: {
          a: { say: { en: "Someone at my ball has a face that isn't theirs. Three, perhaps. Wear a mask and watch.", pl: "Ktoś na moim balu ma twarz, która nie jest jego. Może troje. Załóż maskę i patrz." },
            opts: [{ text: { en: "I'll come.", pl: "Przyjdę." }, adv: true }, { text: { en: "Masks aren't my thing.", pl: "Maski to nie moja bajka." }, end: true }] },
        } },
      { title: { en: "The Ball", pl: "Bal" }, text: { en: "Find the guests with borrowed faces.", pl: "Znajdź gości z pożyczonymi twarzami." },
        talk: "ball", who: { name: { en: "Guests in masks", pl: "Goście w maskach" } }, nodes: {
          a: { say: { en: "Music, wine, laughter. A duke laughs a beat too late. A bard's shadow points the wrong way.", pl: "Muzyka, wino, śmiech. Książę śmieje się o takt za późno. Cień barda pada w złą stronę." },
            opts: [
              { text: { en: "[Speech] Ask the duke about his childhood.", pl: "[Retoryka] Zapytaj księcia o dzieciństwo." }, check: { skill: "Speech", dc: 40 }, ok: "found", fail: "slip" },
              { text: { en: "[Illusion] Cast a light that shows true faces.", pl: "[Iluzja] Rzuć światło, które pokazuje prawdziwe twarze." }, check: { skill: "Illusion", dc: 45 }, ok: "found", fail: "slip" },
              { text: { en: "[Etiquette] Watch who bows the wrong way.", pl: "[Etykieta] Patrz, kto kłania się nie tak, jak trzeba." }, check: { skill: "Etiquette", dc: 35 }, ok: "found", fail: "slip" },
            ] },
          slip: { say: { en: "They notice you noticing. Three guests slip out to the balcony, smiling the same smile.", pl: "Zauważają, że ich obserwujesz. Troje gości wymyka się na balkon z tym samym uśmiechem." },
            opts: [{ text: { en: "After them.", pl: "Za nimi." }, go: "found" }] },
          found: { say: { en: "Three smilers, cornered. One whispers: \"Look at your hostess. She hired you to find *us*, not *her*.\"", pl: "Trzech uśmiechniętych, przypartych do muru. Jeden szepcze: „Spójrz na gospodynię. Wynajęła cię, żebyś znalazł nas, nie ją”." },
            opts: [{ text: { en: "Lady Ervine. We need to talk.", pl: "Lady Ervine. Musimy porozmawiać." }, adv: true }] },
        } },
      { title: { en: "The Fourth Face", pl: "Czwarta twarz" }, text: { en: "Confront the hostess.", pl: "Rozmów się z gospodynią." },
        talk: "host", nodes: {
          a: { say: { en: "Clever. I wanted rivals gone, not a hero with eyes. The real Ervine? Sleeping. Probably.", pl: "Sprytne. Chciałam pozbyć się konkurencji, a nie bohatera z oczami. Prawdziwa Ervine? Śpi. Chyba." },
            opts: [
              { text: { en: "[Speech] Give her face back and leave Solitude.", pl: "[Retoryka] Oddaj jej twarz i wynoś się z Samotni." }, check: { skill: "Speech", dc: 55, kind: "intimidate" }, okFin: "talk", fail: "fight" },
              { text: { en: "Draw steel.", pl: "Dobądź broni." }, go: "fight" },
            ] },
          fight: { say: { en: "Her mask cracks into a grin far too wide. She flees to Wolfskull Cave, laughing.", pl: "Jej maska pęka w uśmiech o wiele za szeroki. Ucieka do Jaskini Wilczej Czaszki, śmiejąc się." },
            opts: [{ text: { en: "I'll follow.", pl: "Idę za nią." }, adv: true }] },
        } },
      { title: { en: "No More Masks", pl: "Koniec masek" }, text: { en: "Hunt the false hostess in Wolfskull Cave.", pl: "Dopadnij fałszywą gospodynię w Jaskini Wilczej Czaszki." }, clear: "Wolfskull Cave" },
    ],
    items: { nc_sq_domino_mask: { name: { en: "Domino Mask", pl: "Maska domino" }, slot: "head", type: "light", armor: 8, weight: 0.5, value: 800,
      desc: { en: "Taken off a face that wasn't hers. People tell you more than they mean to.", pl: "Zdjęta z twarzy, która nie była jej. Ludzie mówią ci więcej, niż zamierzali." } } },
    reward: { gold: 180, items: ["nc_sq_domino_mask"], xp: ["Speech", 40] },
  });

  // ---------------------------------------------------------------- #30 Bard Duel
  A("npc-sq-bard-rival", "Viarmo's rival Lisette, a sharp-tongued bard with a cracked lute and a laurel crown");
  NCSIDE.add("sq:haafingar:bard_duel", {
    region: "haafingar", level: 5, place: "Solitude", art: "npc-sq-bard-rival",
    giver: { en: "Lisette, a bard", pl: "Lisette, bardka" },
    name: { en: "Bard Duel", pl: "Pojedynek bardów" },
    surprise: "the loser forgets the song forever, and she's already lost three times: she doesn't remember any",
    stages: [
      { title: { en: "A Challenge", pl: "Wyzwanie" }, text: { en: "A bard at the Winking Skeever challenges you to a song-off.", pl: "Bardka w Mrugającym Skeeverze wyzywa cię na pojedynek na piosenki." },
        talk: "start", nodes: {
          a: { say: { en: "You, with the face. Sing against me. Loser forgets the song. Forever. Old College rule.", pl: "Ty, z tą twarzą. Zaśpiewaj ze mną. Kto przegra, zapomina piosenkę. Na zawsze. Stara zasada Kolegium." },
            opts: [{ text: { en: "You're on.", pl: "Wchodzę w to." }, go: "b" }, { text: { en: "I don't sing.", pl: "Nie śpiewam." }, end: true }] },
          b: { say: { en: "She opens her mouth to start, and nothing comes out. She tries again. Silence. Her eyes fill with tears.", pl: "Otwiera usta, żeby zacząć, i nic. Próbuje jeszcze raz. Cisza. Oczy zachodzą jej łzami." },
            opts: [
              { text: { en: "How many duels have you lost?", pl: "Ile pojedynków przegrałaś?" }, go: "c" },
              { text: { en: "Then I win. Pay up.", pl: "To wygrywam. Płać." }, go: "c" },
            ] },
          c: { say: { en: "Three. My mother's lullaby, my wedding song, the one I wrote myself. I keep challenging people hoping someone loses one to me.", pl: "Trzy. Kołysankę mamy, piosenkę z mojego wesela i tę, którą sama napisałam. Wyzywam ludzi w nadziei, że ktoś przegra jedną ze mną." },
            opts: [
              { text: { en: "[Speech] Then let's lose on purpose. Teach me one, and I'll lose it to you.", pl: "[Retoryka] To przegrajmy specjalnie. Naucz mnie jednej, a ja ci ją przegram." }, check: { skill: "Speech", dc: 30 }, okFin: "talk", fail: "d" },
              { text: { en: "Who took the lullaby?", pl: "Kto zabrał kołysankę?" }, go: "d" },
            ] },
          d: { say: { en: "A ghost at Wolfskull Cave. It sings it every night. Badly.", pl: "Duch w Jaskini Wilczej Czaszki. Śpiewa ją co noc. Fatalnie." },
            opts: [{ text: { en: "I'll get it back.", pl: "Odzyskam ją." }, adv: true }] },
        } },
      { title: { en: "A Stolen Lullaby", pl: "Skradziona kołysanka" }, text: { en: "Win the lullaby back at Wolfskull Cave.", pl: "Odzyskaj kołysankę w Jaskini Wilczej Czaszki." }, clear: "Wolfskull Cave" },
      { title: { en: "Sing It Back", pl: "Zaśpiewaj jej" }, text: { en: "Bring the lullaby back to Lisette.", pl: "Zanieś kołysankę Lisette." },
        talk: "end", nodes: {
          a: { say: { en: "You hum it. She joins on the second line, then sings over you, and the whole inn goes quiet.", pl: "Nucisz. Ona dołącza przy drugim wersie, potem cię zagłusza, a cała karczma milknie." },
            opts: [{ text: { en: "It's yours again.", pl: "Znowu jest twoja." }, fin: "fight" }] },
        } },
    ],
    items: { nc_sq_lisette_lute: { name: { en: "Lisette's Cracked Lute", pl: "Pęknięta lutnia Lisette" }, slot: "weapon", hands: 1, skill: "One-Handed", damage: 8, weight: 4, value: 450,
      desc: { en: "It cracked in her first lost duel. Swung hard enough, it still hits the high notes.", pl: "Pękła przy jej pierwszym przegranym pojedynku. Jak się nią mocno zamachnąć, dalej trafia w wysokie tony." } } },
    reward: { gold: 60, items: ["nc_sq_lisette_lute"], xp: ["Speech", 25] },
  });

  NCSIDE.add("sq:haafingar:second_verse", {
    region: "haafingar", level: 5, place: "Solitude", after: { q: "sq:haafingar:bard_duel", wait: 10800 }, art: "npc-sq-bard-rival",
    giver: { en: "Lisette, a bard", pl: "Lisette, bardka" },
    name: { en: "The Second Verse", pl: "Druga zwrotka" },
    surprise: "Lisette has won back her other two songs by challenging the ghost again, and wrote a third about you that rhymes 'hero' with 'zero'",
    stages: [
      { title: { en: "A New Song", pl: "Nowa piosenka" }, text: { en: "Lisette wants you to hear something.", pl: "Lisette chce, żebyś czegoś posłuchał." },
        talk: "start", nodes: {
          a: { say: { en: "I won the other two back! And I wrote a new one. About you. It rhymes 'hero' with 'zero'. Affectionately.", pl: "Odzyskałam pozostałe dwie! I napisałam nową. O tobie. Rymuje się „bohater” z „ciężki kater”. Czule." },
            opts: [
              { text: { en: "[Speech] Change one line and it's a deal.", pl: "[Retoryka] Zmień jeden wers i mamy umowę." }, check: { skill: "Speech", dc: 30 }, okFin: "talk", fail: "b" },
              { text: { en: "Sing it, then.", pl: "No to śpiewaj." }, go: "b" },
            ] },
          b: { say: { en: "She sings. The inn roars. By evening, half of Solitude is humming it at you in the street.", pl: "Śpiewa. Karczma ryczy. Do wieczora pół Samotni nuci ci ją na ulicy." },
            opts: [{ text: { en: "Wonderful. Truly.", pl: "Cudownie. Naprawdę." }, fin: "song" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_lisette_verse", name: { en: "Lisette's Verse", pl: "Zwrotka Lisette" }, cat: "keepsake", value: 300, weight: 0,
      desc: { en: "A verse about you, scribbled on a napkin. People hum it, and shopkeepers want to be in the next one.", pl: "Zwrotka o tobie, nabazgrana na serwetce. Ludzie ją nucą, a sklepikarze chcą trafić do następnej." },
      pfx: [["gold", 0.04, {}], ["enctalk", 0.05, {}]] }],
    reward: { gold: 40, items: ["tk_sq_lisette_verse"], xp: ["Speech", 15] },
  });

  // ---------------------------------------------------------------- #31 Wolfskull Again
  A("npc-sq-necro-kind", "Brother Ulmar, a gentle necromancer in a patched grey robe, holding a list of names");
  NCSIDE.add("sq:haafingar:wolfskull_again", {
    region: "haafingar", level: 14, place: "Dragon Bridge", art: "npc-sq-necro-kind",
    giver: { en: "Horgeir, a lumberjack", pl: "Horgeir, drwal" },
    name: { en: "Wolfskull Again", pl: "Znowu Wilcza Czaszka" },
    surprise: "the necromancers aren't raising an army: they're giving forgotten soldiers their names back so they can rest",
    stages: [
      { title: { en: "Lights on the Cliff", pl: "Światła na urwisku" }, text: { en: "Lights burn at Wolfskull Cave again. Dragon Bridge is scared.", pl: "Na Wilczej Czaszce znów płoną światła. Smoczy Most się boi." },
        talk: "start", nodes: {
          a: { say: { en: "Necromancers again. Every night, chanting. Names. Hundreds of names.", pl: "Znowu nekromanci. Co noc śpiewają. Imiona. Setki imion." },
            opts: [{ text: { en: "I'll go up there.", pl: "Pójdę tam." }, adv: true }] },
        } },
      { title: { en: "The Chanting", pl: "Śpiewy" }, text: { en: "Go to Wolfskull Cave.", pl: "Idź do Jaskini Wilczej Czaszki." }, go: "Wolfskull Cave" },
      { title: { en: "Brother Ulmar", pl: "Brat Ulmar" }, text: { en: "Speak with the robed men before the fighting starts.", pl: "Porozmawiaj z ludźmi w szatach, zanim zacznie się walka." },
        talk: "cave", at: "Wolfskull Cave", who: { name: { en: "Brother Ulmar", pl: "Brat Ulmar" } }, nodes: {
          a: { say: { en: "Please, no swords. These soldiers died here a thousand years ago and nobody remembers them. We read their names. Then they sleep.", pl: "Proszę, bez mieczy. Ci żołnierze zginęli tu tysiąc lat temu i nikt ich nie pamięta. Czytamy ich imiona. Wtedy zasypiają." },
            opts: [
              { text: { en: "Then I'll help you read.", pl: "To pomogę wam czytać." }, go: "read" },
              { text: { en: "[Speech] Dragon Bridge thinks you're raising an army.", pl: "[Retoryka] Smoczy Most myśli, że stawiacie armię." }, check: { skill: "Speech", dc: 30 }, ok: "read", fail: "angry" },
              { text: { en: "Necromancy is necromancy. Fight.", pl: "Nekromancja to nekromancja. Walcz." }, to: 3 },
            ] },
          angry: { say: { en: "One of the younger brothers panics and raises a hand full of green fire.", pl: "Jeden z młodszych braci wpada w panikę i unosi dłoń pełną zielonego ognia." },
            opts: [{ text: { en: "So much for peace.", pl: "Tyle z pokoju." }, to: 3 }, { text: { en: "[Restoration] Calm him with a ward.", pl: "[Przywracanie] Uspokój go osłoną." }, check: { skill: "Restoration", dc: 35 }, ok: "read", fail: "boom" }] },
          boom: { say: { en: "The ward cracks. The fire doesn't.", pl: "Osłona pęka. Ogień nie." },
            opts: [{ text: { en: "Fine.", pl: "Trudno." }, to: 3 }] },
          read: { say: { en: "You read until dawn. With every name a bone settles. The last name on the list is blank.", pl: "Czytasz do świtu. Przy każdym imieniu jakaś kość się uspokaja. Ostatnie imię na liście jest puste." },
            opts: [{ text: { en: "Who was that one?", pl: "A kto to był?" }, fin: "talk" }] },
        } },
      { title: { en: "Fight on the Cliff", pl: "Walka na urwisku" }, text: { en: "Clear Wolfskull Cave.", pl: "Oczyść Jaskinię Wilczej Czaszki." }, clear: "Wolfskull Cave" },
    ],
    items: { nc_sq_named_banner: { name: { en: "The Named Banner", pl: "Sztandar Imion" }, slot: "cloak", type: "cloth", armor: 0, weight: 1, value: 700,
      desc: { en: "A war banner sewn with a thousand names, worn as a cloak. The dead walk past you a little slower.", pl: "Sztandar wojenny wyszyty tysiącem imion, noszony jak płaszcz. Umarli mijają cię odrobinę wolniej." } } },
    reward: { gold: 120, xp: ["Restoration", 30] },
    ways: { talk: { items: ["nc_sq_named_banner"] }, fight: { gold: 200 } },
  });

  // ---------------------------------------------------------------- #33 Executioner's Day Off
  A("npc-sq-headsman", "Solitude's headsman Aldric: huge, hooded, sitting on the steps with his axe across his knees, refusing to work");
  NCSIDE.add("sq:haafingar:executioners_day_off", {
    region: "haafingar", level: 8, place: "Solitude", art: "npc-sq-headsman",
    giver: { en: "Aldric, the headsman", pl: "Aldric, kat" },
    name: { en: "Executioner's Day Off", pl: "Wolne dla kata" },
    surprise: "the headsman refuses because the condemned is innocent, and the real killer is the judge's clerk",
    stages: [
      { title: { en: "No Work Today", pl: "Dziś nie pracuję" }, text: { en: "Solitude's executioner refuses to swing.", pl: "Kat Samotni odmawia ścięcia." },
        talk: "start", nodes: {
          a: { say: { en: "Twenty years. Never missed. Today I won't. That lad didn't kill anyone. I can tell. They shake different.", pl: "Dwadzieścia lat. Nigdy nie chybiłem. Dziś nie zetnę. Ten chłopak nikogo nie zabił. Widzę to. Inaczej się trzęsą." },
            opts: [{ text: { en: "Then who did?", pl: "To kto zabił?" }, go: "b" }] },
          b: { say: { en: "Find out before sundown, or they'll find a headsman who doesn't care.", pl: "Dowiedz się przed zachodem słońca, bo znajdą kata, któremu będzie wszystko jedno." },
            opts: [{ text: { en: "I'll look into it.", pl: "Zajmę się tym." }, adv: true }] },
        } },
      { title: { en: "The Clerk's Ink", pl: "Atrament pisarza" }, text: { en: "Find out who really did it.", pl: "Dowiedz się, kto naprawdę to zrobił." },
        talk: "clue", who: { name: { en: "The judge's clerk", pl: "Pisarz sędziego" } }, nodes: {
          a: { say: { en: "The case is closed. The lad confessed. In writing. Very neat handwriting, for a farm boy.", pl: "Sprawa zamknięta. Chłopak się przyznał. Na piśmie. Bardzo ładny charakter pisma jak na chłopaka ze wsi." },
            opts: [
              { text: { en: "[Speech] Funny. It matches yours.", pl: "[Retoryka] Zabawne. Pasuje do twojego." }, check: { skill: "Speech", dc: 45 }, okFin: "talk", fail: "run" },
              { text: { en: "[Sneak] Search his desk while he talks.", pl: "[Skradanie] Przeszukaj jego biurko, kiedy gada." }, check: { skill: "Sneak", dc: 40 }, okFin: "sneak", fail: "run" },
              { text: { en: "Grab him by the collar.", pl: "Złap go za kołnierz." }, go: "run" },
            ] },
          run: { say: { en: "He bolts out of the Castle, toward the old hideout at Wolfskull Cave.", pl: "Daje nogę z zamku, prosto do starej kryjówki w Jaskini Wilczej Czaszki." },
            opts: [{ text: { en: "After him!", pl: "Za nim!" }, to: 2 }] },
        } },
      { title: { en: "Before Sundown", pl: "Przed zachodem" }, text: { en: "Catch the clerk in Wolfskull Cave.", pl: "Złap pisarza w Jaskini Wilczej Czaszki." }, clear: "Wolfskull Cave" },
    ],
    items: { nc_sq_headsman_axe: { name: { en: "Headsman's Axe", pl: "Topór kata" }, slot: "weapon", hands: 2, skill: "Two-Handed", damage: 22, weight: 20, value: 950,
      desc: { en: "Aldric's own. It has never taken an innocent head, and it can tell.", pl: "Topór samego Aldrica. Nigdy nie ściął niewinnej głowy i potrafi to wyczuć." } } },
    reward: { gold: 150, items: ["nc_sq_headsman_axe"], xp: ["Speech", 30] },
  });
})();
