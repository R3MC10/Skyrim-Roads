/* nc_side_pale.js: hand-written side quests in the Pale. Theme: greed, cold, memory. [OURS, new campaign, HIDDEN]
   Data for NCSIDE (nc_side.js). CAMPAIGN2.md §10.3 #43, #45, #51. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_pale.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };

  // ---------------------------------------------------------------- #43 Gold Rain
  A("npc-sq-assayer", "Kaelhurn's Assayer: a smiling man in a gilded coat whose fingers are burnt black, weighing coins on a little scale");
  NCSIDE.add("sq:pale:gold_rain", {
    region: "pale", level: 15, place: "Dawnstar", art: "npc-sq-assayer",
    giver: { en: "Frida, the alchemist", pl: "Frida, alchemiczka" },
    name: { en: "Gold Rain", pl: "Złoty deszcz" },
    surprise: "the gold burns whoever keeps it; the 'generous stranger' paying for it is collecting the greedy",
    stages: [
      { title: { en: "Coins from the Sky", pl: "Monety z nieba" }, text: { en: "Gold falls on Dawnstar. The ones who keep it get burns that don't heal.", pl: "Na Gwiazdę Zaranną spada złoto. Kto je zatrzyma, dostaje oparzenia, które się nie goją." },
        talk: "start", nodes: {
          a: { say: { en: "Black burns, right through the palm. And they won't let go of the coins. Not even to let me treat them.", pl: "Czarne oparzenia, na wylot przez dłoń. A monet nie wypuszczą. Nawet żebym mogła ich opatrzyć." },
            opts: [
              { text: { en: "Who's handing out more?", pl: "Kto rozdaje więcej?" }, go: "b" },
              { text: { en: "[Alchemy] Let me see a burn.", pl: "[Alchemia] Pokaż mi takie oparzenie." }, check: { skill: "Alchemy", dc: 35 }, ok: "b", fail: "b" },
            ] },
          b: { say: { en: "A stranger in a golden coat. He buys the coins back for double. Nobody comes back from selling.", pl: "Obcy w złotym płaszczu. Odkupuje monety za podwójną cenę. Nikt nie wraca od niego po sprzedaży." },
            opts: [{ text: { en: "I'll meet this buyer.", pl: "Spotkam się z tym kupcem." }, adv: true }] },
        } },
      { title: { en: "The Buyer", pl: "Kupiec" }, text: { en: "Meet the stranger in the golden coat.", pl: "Spotkaj obcego w złotym płaszczu." },
        talk: "buyer", who: { name: { en: "The Assayer", pl: "Probierz" } }, nodes: {
          a: { say: { en: "Double the weight, in fine gold. Just put your coins on my scale. And your hand. And then your heart.", pl: "Podwójna waga, w czystym złocie. Połóż monety na mojej wadze. A potem rękę. A potem serce." },
            opts: [
              { text: { en: "[Speech] Your scale is rigged. Everyone, look!", pl: "[Retoryka] Twoja waga jest oszukana. Patrzcie wszyscy!" }, check: { skill: "Speech", dc: 55 }, ok: "exposed", fail: "flee" },
              { text: { en: "[Pickpocket] Swap his weights for pebbles.", pl: "[Kieszonkowstwo] Podmień mu odważniki na kamyki." }, check: { skill: "Pickpocket", dc: 50 }, ok: "exposed", fail: "flee" },
              { text: { en: "Smash the scale.", pl: "Rozwal wagę." }, go: "flee" },
            ] },
          exposed: { say: { en: "The scale tips, and the whole town sees it weigh a child's soul heavier than a crown. The coins cool in every hand.", pl: "Waga się przechyla i całe miasto widzi, że dusza dziecka waży więcej niż korona. Monety stygną w każdej dłoni." },
            opts: [{ text: { en: "Get out of Dawnstar.", pl: "Wynoś się z Gwiazdy Zarannej." }, fin: "talk" }] },
          flee: { say: { en: "He laughs, pockets the scale and walks into a gilded mist, toward Fort Dunstad.", pl: "Śmieje się, chowa wagę do kieszeni i wchodzi w pozłacaną mgłę, w stronę Fortu Dunstad." },
            opts: [{ text: { en: "You're not getting away.", pl: "Nie uciekniesz." }, adv: true }] },
        } },
      { title: { en: "The Gilded Fort", pl: "Pozłacany fort" }, text: { en: "Hunt the Assayer at Fort Dunstad.", pl: "Dopadnij Probierza w Forcie Dunstad." }, clear: "Fort Dunstad" },
    ],
    items: { nc_sq_fireproof_purse: { name: { en: "Fireproof Purse", pl: "Ognioodporna sakiewka" }, slot: "misc", value: 300, weight: 0.3,
      desc: { en: "Sewn from the Assayer's coat lining. No coin inside it will ever burn you.", pl: "Uszyta z podszewki płaszcza Probierza. Żadna moneta w środku już cię nie poparzy." } } },
    trinkets: [{ id: "tk_sq_assayer_scale", name: { en: "The Assayer's Scale", pl: "Waga Probierza" }, cat: "trophy", value: 900, weight: 1,
      desc: { en: "It still weighs things it shouldn't. Shopkeepers can't cheat you.", pl: "Dalej waży rzeczy, których nie powinna. Sklepikarze nie mogą cię oszukać." },
      pfx: [["gold", 0.08, {}]], on: [{ ev: "kill", ch: 0.3, do: { heal: 10 } }] }],
    reward: { gold: 200, items: ["nc_sq_fireproof_purse"], xp: ["Speech", 30] },
    ways: { talk: { items: ["tk_sq_assayer_scale"] }, fight: { items: ["tk_sq_assayer_scale"] } },
  });

  // ---------------------------------------------------------------- #45 Dawnstar Nightmares
  A("npc-sq-dreamer", "Brina, a Dawnstar fisherwoman with ink-stained hands, holding a sketch of a door drawn in her sleep");
  NCSIDE.add("sq:pale:dawnstar_nightmares", {
    region: "pale", level: 10, place: "Dawnstar", art: "npc-sq-dreamer",
    giver: { en: "Brina, a fisherwoman", pl: "Brina, rybaczka" },
    name: { en: "Dawnstar Nightmares", pl: "Koszmary Gwiazdy Zarannej" },
    surprise: "everyone dreams the same dream because the dream is a map, drawn by the town's sleeping minds, to a door that shouldn't exist",
    stages: [
      { title: { en: "The Same Dream", pl: "Ten sam sen" }, text: { en: "The whole town dreams the same dream, every night.", pl: "Całe miasto śni co noc ten sam sen." },
        talk: "start", nodes: {
          a: { say: { en: "A corridor, a candle, a door that hums. Everyone sees it. I drew it in my sleep. Look.", pl: "Korytarz, świeczka, drzwi, które brzęczą. Wszyscy to widzą. Narysowałam to przez sen. Patrz." },
            opts: [
              { text: { en: "[Illusion] Let me sleep here and look myself.", pl: "[Iluzja] Pozwól mi tu zasnąć i zobaczyć to samemu." }, check: { skill: "Illusion", dc: 30 }, ok: "map", fail: "nomap" },
              { text: { en: "Put all the drawings together.", pl: "Złóżcie wszystkie rysunki razem." }, go: "map" },
            ] },
          nomap: { say: { en: "You dream of nothing but your own cold feet. Brina hands you a stack of drawings instead.", pl: "Śni ci się tylko, że marzną ci stopy. Brina daje ci za to plik rysunków." },
            opts: [{ text: { en: "Then let's put the pieces together.", pl: "To poskładajmy kawałki." }, go: "map" }] },
          map: { say: { en: "Laid out on the inn floor, a hundred sketches join into one map. The corridor leads under Nightcaller Temple.", pl: "Rozłożone na podłodze karczmy, setki szkiców składają się w jedną mapę. Korytarz prowadzi pod Świątynię Wezwania Nocy." },
            opts: [{ text: { en: "Then that's where I'm going.", pl: "To tam idę." }, adv: true }] },
        } },
      { title: { en: "The Door in the Dream", pl: "Drzwi ze snu" }, text: { en: "Clear the way under Nightcaller Temple.", pl: "Oczyść drogę pod Świątynią Wezwania Nocy." }, clear: "Nightcaller Temple" },
      { title: { en: "Morning", pl: "Poranek" }, text: { en: "Tell Brina the door is shut.", pl: "Powiedz Brinie, że drzwi są zamknięte." },
        talk: "end", nodes: {
          a: { say: { en: "I slept. No corridor. I dreamed of fish. Ordinary, boring fish. It was wonderful.", pl: "Spałam. Żadnego korytarza. Śniły mi się ryby. Zwykłe, nudne ryby. To było cudowne." },
            opts: [{ text: { en: "Sweet dreams, Brina.", pl: "Kolorowych snów, Brino." }, fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_dream_map", name: { en: "The Dreamers' Map", pl: "Mapa śniących" }, cat: "keepsake", value: 450, weight: 0.1,
      desc: { en: "A hundred sleepers drew it. Now and then it shows you a way nobody else sees.", pl: "Narysowało ją stu śpiących. Czasem pokazuje drogę, której nikt inny nie widzi." },
      pfx: [["travel", 0.04, {}], ["prospect", 0.1, {}]], on: [{ ev: "intent", ch: 0.1, do: { guard: 0.2 } }] }],
    reward: { gold: 120, items: ["tk_sq_dream_map"], xp: ["Illusion", 30] },
  });

  // ---------------------------------------------------------------- #51 Hrothmund's Grudge
  A("npc-sq-draugr-king", "King Hrothmund, a crowned draugr on a stone throne with a nine-hundred-year frown and a very old scroll");
  NCSIDE.add("sq:pale:hrothmunds_grudge", {
    region: "pale", level: 18, place: "Dawnstar", art: "npc-sq-draugr-king",
    giver: { en: "Ulla, a grandmother", pl: "Ulla, babcia" },
    name: { en: "Hrothmund's Grudge", pl: "Uraza Hrothmunda" },
    surprise: "a draugr king rises every century demanding an apology from one family; this time the youngest grandchild gives it, and he weeps",
    stages: [
      { title: { en: "A Family Curse", pl: "Rodzinna klątwa" }, text: { en: "Every hundred years a draugr king comes for Ulla's family.", pl: "Co sto lat po rodzinę Ulli przychodzi król draugrów." },
        talk: "start", nodes: {
          a: { say: { en: "Our ancestor insulted him. Nine hundred years ago. He wants an apology, and he takes one of us each time.", pl: "Nasz przodek go obraził. Dziewięćset lat temu. Chce przeprosin i za każdym razem zabiera jednego z nas." },
            opts: [{ text: { en: "What was the insult?", pl: "Jak go obraził?" }, go: "b" }] },
          b: { say: { en: "Nobody remembers. It's in a scroll in Ironbind Barrow. My grandson Tofi wants to go himself. He's nine.", pl: "Nikt nie pamięta. Jest w zwoju w Kurhanie Żelaznych Więzów. Mój wnuk Tofi chce iść sam. Ma dziewięć lat." },
            opts: [{ text: { en: "I'll go. Tofi stays.", pl: "Ja pójdę. Tofi zostaje." }, adv: true }] },
        } },
      { title: { en: "The Throne Room", pl: "Sala tronowa" }, text: { en: "Reach the draugr king in Ironbind Barrow.", pl: "Dotrzyj do króla draugrów w Kurhanie Żelaznych Więzów." }, go: "Ironbind Barrow" },
      { title: { en: "The King's Grudge", pl: "Uraza króla" }, text: { en: "Face King Hrothmund.", pl: "Stań przed królem Hrothmundem." },
        talk: "king", at: "Ironbind Barrow", who: { name: { en: "King Hrothmund", pl: "Król Hrothmund" } }, nodes: {
          a: { say: { en: "You are not of the blood. Where is the family? I want my apology.", pl: "Nie jesteś z tej krwi. Gdzie jest rodzina? Chcę moich przeprosin." },
            opts: [
              { text: { en: "Read the scroll aloud.", pl: "Przeczytaj zwój na głos." }, go: "scroll" },
              { text: { en: "No apology. Only steel.", pl: "Żadnych przeprosin. Tylko stal." }, to: 3 },
            ] },
          scroll: { say: { en: "The insult: \"Your mead tastes of goat.\" The king's jaw trembles. \"It *did*. I knew it did.\"", pl: "Obelga: „Twój miód smakuje kozą”. Szczęka króla drży. „Smakował. Wiedziałem, że smakował”." },
            opts: [
              { text: { en: "[Speech] On behalf of the family: we're sorry about the mead.", pl: "[Retoryka] W imieniu rodziny: przepraszamy za ten miód." }, check: { skill: "Speech", dc: 45 }, ok: "tofi", fail: "tofi2" },
              { text: { en: "[Alchemy] Brew him a mead that doesn't taste of goat.", pl: "[Alchemia] Uwarz mu miód, który nie smakuje kozą." }, check: { skill: "Alchemy", dc: 40 }, okFin: "mead", fail: "tofi2" },
            ] },
          tofi2: { say: { en: "\"Not of the blood. It doesn't count.\" Then small footsteps behind you: Tofi has followed you all the way.", pl: "„Nie z tej krwi. Nie liczy się”. Wtedy słyszysz za sobą małe kroki: Tofi szedł za tobą całą drogę." },
            opts: [{ text: { en: "Tofi, say it.", pl: "Tofi, powiedz to." }, go: "tofi" }] },
          tofi: { say: { en: "Tofi bows: \"Sorry about the mead, king.\" Hrothmund weeps dust. He takes off his cloak and lays it at your feet, then lies down to sleep.", pl: "Tofi się kłania: „Przepraszam za ten miód, królu”. Hrothmund płacze pyłem. Zdejmuje płaszcz, kładzie go u twoich stóp i kładzie się spać." },
            opts: [{ text: { en: "Rest well, king.", pl: "Śpij dobrze, królu." }, fin: "talk" }] },
        } },
      { title: { en: "Steel, Then", pl: "W takim razie stal" }, text: { en: "Fight your way through Ironbind Barrow.", pl: "Przebij się przez Kurhan Żelaznych Więzów." }, clear: "Ironbind Barrow" },
    ],
    items: { nc_sq_draugr_cloak: { name: { en: "Royal Draugr Cloak", pl: "Królewski płaszcz draugra" }, slot: "cloak", type: "cloth", armor: 6, weight: 2, value: 1100,
      desc: { en: "Nine hundred years of grudge, folded neatly. Frost slides off it.", pl: "Dziewięćset lat urazy, starannie złożone. Mróz się po nim ześlizguje." } } },
    reward: { gold: 150, xp: ["Speech", 40] },
    ways: { talk: { items: ["nc_sq_draugr_cloak"] }, mead: { items: ["nc_sq_draugr_cloak"], gold: 100 }, fight: { gold: 300 } },
  });
})();
