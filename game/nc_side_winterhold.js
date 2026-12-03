/* nc_side_winterhold.js: hand-written side quests in Winterhold. Theme: knowledge and what it costs. [OURS, new campaign, HIDDEN]
   Data for NCSIDE (nc_side.js). CAMPAIGN2.md §10.3 #53, #55 (+ sequel), #58. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_winterhold.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };

  // ---------------------------------------------------------------- #53 Blank Books
  A("npc-sq-librarian", "Hrefna, the College's anxious under-librarian, clutching a stack of books with empty pages");
  NCSIDE.add("sq:winterhold:blank_books", {
    region: "winterhold", level: 12, place: "Winterhold", art: "npc-sq-librarian",
    giver: { en: "Hrefna, an under-librarian", pl: "Hrefna, podbibliotekarka" },
    name: { en: "Blank Books", pl: "Puste księgi" },
    surprise: "the words aren't vanishing: something is reading them so hungrily it eats them, and readers who finish a blank page forget their own names",
    stages: [
      { title: { en: "Empty Pages", pl: "Puste strony" }, text: { en: "The College's books are going blank.", pl: "Księgi w Akademii robią się puste." },
        talk: "start", nodes: {
          a: { say: { en: "Whole shelves, white. And Tolfdir read one blank page to the end. Now he calls himself 'that old man'.", pl: "Całe półki, białe. A Tolfdir przeczytał jedną pustą stronę do końca. Teraz mówi o sobie „ten stary”." },
            opts: [
              { text: { en: "[Enchanting] Something's drinking the ink. I can feel it.", pl: "[Zaklinanie] Coś pije atrament. Czuję to." }, check: { skill: "Enchanting", dc: 40 }, ok: "b", fail: "b" },
              { text: { en: "Show me where it started.", pl: "Pokaż, gdzie to się zaczęło." }, go: "b" },
            ] },
          b: { say: { en: "In the old vaults at Saarthal. A student brought one book back from there. Just one.", pl: "W starych podziemiach Saarthal. Jeden student przyniósł stamtąd jedną księgę. Tylko jedną." },
            opts: [{ text: { en: "I'll find what's eating the words.", pl: "Znajdę to, co zjada słowa." }, adv: true }] },
        } },
      { title: { en: "The Hungry Reader", pl: "Głodny czytelnik" }, text: { en: "Clear the vaults of Saarthal.", pl: "Oczyść podziemia Saarthal." }, clear: "Saarthal" },
      { title: { en: "Names Back", pl: "Imiona z powrotem" }, text: { en: "Return to the College.", pl: "Wróć do Akademii." },
        talk: "end", nodes: {
          a: { say: { en: "The ink came back, all at once, in the wrong books. A cookbook now has a chapter on lightning. But Tolfdir knows his name.", pl: "Atrament wrócił, cały naraz, tylko do złych ksiąg. Książka kucharska ma teraz rozdział o błyskawicach. Ale Tolfdir zna swoje imię." },
            opts: [{ text: { en: "Close enough.", pl: "Wystarczy." }, fin: "fight" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_bookmark_recall", name: { en: "Bookmark of Recall", pl: "Zakładka przypomnienia" }, cat: "keepsake", value: 650, weight: 0.1,
      desc: { en: "It marks the page you forgot. Spells come back to you a little faster.", pl: "Zaznacza stronę, o której zapomniałeś. Zaklęcia wracają do ciebie trochę szybciej." },
      pfx: [["ench", 0.05, {}]], on: [{ ev: "cast", ch: 0.2, do: { mp: 10 } }] }],
    reward: { gold: 150, items: ["tk_sq_bookmark_recall"], xp: ["Enchanting", 30] },
  });

  // ---------------------------------------------------------------- #55 The Apprentice Who Wasn't (+ ↺ The Apprentice Who Was)
  A("npc-sq-apprentice", "'Borvi', an over-eager apprentice mage whose smile is half a second too slow, ink on his nose");
  NCSIDE.add("sq:winterhold:apprentice_who_wasnt", {
    region: "winterhold", level: 9, place: "Winterhold", art: "npc-sq-apprentice",
    giver: { en: "Faralda, a College mage", pl: "Faralda, mag Akademii" },
    name: { en: "The Apprentice Who Wasn't", pl: "Uczeń, którego nie było" },
    surprise: "the apprentice nobody hired is a Smiler wearing a borrowed face, and all he wants is to learn magic for real",
    stages: [
      { title: { en: "An Extra Student", pl: "Dodatkowy uczeń" }, text: { en: "The College has one apprentice too many.", pl: "Akademia ma o jednego ucznia za dużo." },
        talk: "start", nodes: {
          a: { say: { en: "Nobody hired him. No letter, no fee. He's top of the class. Find out who he is, quietly.", pl: "Nikt go nie przyjął. Żadnego listu, żadnej opłaty. Jest najlepszy na roku. Dowiedz się, kim jest. Po cichu." },
            opts: [{ text: { en: "Where is he?", pl: "Gdzie go znajdę?" }, adv: true }] },
        } },
      { title: { en: "Meet Borvi", pl: "Poznaj Borviego" }, text: { en: "Talk to the apprentice.", pl: "Porozmawiaj z uczniem." },
        talk: "borvi", who: { name: { en: "Borvi, an apprentice", pl: "Borvi, uczeń" } }, nodes: {
          a: { say: { en: "Oh! Hello. Did you know fire is just very fast heat? I love it here. I love *everything* here.", pl: "O! Cześć. Wiedziałeś, że ogień to po prostu bardzo szybkie ciepło? Uwielbiam tu być. Uwielbiam tu wszystko." },
            opts: [
              { text: { en: "[Speech] Whose face is that, Borvi?", pl: "[Retoryka] Czyja to twarz, Borvi?" }, check: { skill: "Speech", dc: 40 }, ok: "truth", fail: "slip" },
              { text: { en: "[Illusion] Dispel whatever you're wearing.", pl: "[Iluzja] Rozprosz to, co masz na sobie." }, check: { skill: "Illusion", dc: 45 }, ok: "truth", fail: "slip" },
            ] },
          slip: { say: { en: "His smile freezes. For a heartbeat there's nothing behind it. Then it's back, warmer than before.", pl: "Jego uśmiech zamiera. Przez jedno uderzenie serca nic za nim nie ma. Potem wraca, cieplejszy niż wcześniej." },
            opts: [{ text: { en: "I saw that. Talk.", pl: "{g:Widziałem|Widziałam} to. Gadaj." }, go: "truth" }] },
          truth: { say: { en: "I'm… not anyone. I borrowed this face from a sleeping man. But the spells are mine. I learned them. Please.", pl: "Ja… nie jestem nikim. Pożyczyłem tę twarz od śpiącego człowieka. Ale zaklęcia są moje. Nauczyłem się ich. Proszę." },
            opts: [
              { text: { en: "Give the face back. Then study as yourself.", pl: "Oddaj twarz. Potem ucz się jako ty." }, fin: "teach" },
              { text: { en: "Out. The College isn't for Smilers.", pl: "Wynocha. Akademia nie jest dla Uśmiechniętych." }, fin: "expel" },
            ] },
        } },
    ],
    reward: { gold: 100, xp: ["Illusion", 25] },
    ways: { teach: { flag: "ncsq_borvi_taught", items: ["nc_sq_borvi_notes"] }, expel: { gold: 150 } },
    items: { nc_sq_borvi_notes: { name: { en: "Borvi's Lecture Notes", pl: "Notatki Borviego" }, slot: "misc", value: 250, weight: 0.5,
      desc: { en: "Beautiful handwriting, borrowed. Every margin says 'I love this'.", pl: "Piękne pismo, pożyczone. Na każdym marginesie: „uwielbiam to”." } } },
  });
  NCSIDE.add("sq:winterhold:apprentice_who_was", {
    region: "winterhold", level: 9, place: "Winterhold", after: { q: "sq:winterhold:apprentice_who_wasnt", wait: 14400 }, art: "npc-sq-apprentice",
    need: (S) => !!(S.nc2f && S.nc2f.ncsq_borvi_taught),
    giver: { en: "Borvi, a mage", pl: "Borvi, mag" },
    name: { en: "The Apprentice Who Was", pl: "Uczeń, który był" },
    surprise: "Borvi, with no face of his own, now wears a mask he made himself, and passes his exams as nobody but himself",
    stages: [
      { title: { en: "A Face of His Own", pl: "Własna twarz" }, text: { en: "Borvi has news from the College.", pl: "Borvi ma wieści z Akademii." },
        talk: "start", nodes: {
          a: { say: { en: "I made my own face! Well, a mask. Wood and wax. It's terrible. Faralda passed me anyway.", pl: "Zrobiłem sobie własną twarz! No, maskę. Drewno i wosk. Jest okropna. Faralda i tak mnie zaliczyła." },
            opts: [{ text: { en: "It suits you.", pl: "Pasuje ci." }, go: "b" }] },
          b: { say: { en: "This is for you. My first spell that wasn't borrowed. It's small. It's mine.", pl: "To dla ciebie. Moje pierwsze zaklęcie, które nie było pożyczone. Małe. Moje." },
            opts: [{ text: { en: "Thank you, Borvi.", pl: "Dzięki, Borvi." }, fin: "talk" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_wax_mask", name: { en: "Borvi's Wax Mask", pl: "Woskowa maska Borviego" }, cat: "keepsake", value: 500, weight: 0.3,
      desc: { en: "Badly carved, lovingly made. Spells cost a little less when you mean them.", pl: "Źle wyrzeźbiona, z miłością zrobiona. Zaklęcia kosztują trochę mniej, gdy naprawdę ich chcesz." },
      on: [{ ev: "cast", ch: 0.25, do: { mp: 8 } }, { ev: "turn", ch: 0.1, do: { guard: 0.15 } }] }],
    reward: { gold: 60, items: ["tk_sq_wax_mask"], xp: ["Illusion", 20] },
  });

  // ---------------------------------------------------------------- #58 The Arch-Mage's Snoring
  A("npc-sq-archmage-sleep", "The Arch-Mage asleep in an armchair, nightcap askew, tiny lightning bolts escaping with every snore");
  NCSIDE.add("sq:winterhold:archmage_snoring", {
    region: "winterhold", level: 6, place: "Winterhold", art: "npc-sq-archmage-sleep",
    giver: { en: "Onmund, a tired student", pl: "Onmund, zmęczony student" },
    name: { en: "The Arch-Mage's Snoring", pl: "Chrapanie arcymaga" },
    surprise: "the Arch-Mage snores spells, literally; last night he froze the courtyard fountain and summoned a confused goat",
    stages: [
      { title: { en: "Sleepless in Winterhold", pl: "Bezsenność w Zimowej Twierdzy" }, text: { en: "The Arch-Mage snores, and every snore is a spell.", pl: "Arcymag chrapie, a każde chrapnięcie to zaklęcie." },
        talk: "start", nodes: {
          a: { say: { en: "Last night: frost, sparks, and a goat. Nobody knows where the goat came from. The goat doesn't either.", pl: "Zeszłej nocy: mróz, iskry i koza. Nikt nie wie, skąd się wzięła koza. Koza też nie." },
            opts: [{ text: { en: "I'll handle it.", pl: "Zajmę się tym." }, adv: true }] },
        } },
      { title: { en: "The Snore", pl: "Chrapnięcie" }, text: { en: "Stop the Arch-Mage's dangerous snoring.", pl: "Powstrzymaj niebezpieczne chrapanie arcymaga." },
        talk: "snore", who: { name: { en: "The sleeping Arch-Mage", pl: "Śpiący arcymag" } }, nodes: {
          a: { say: { en: "\"Zzzz… FIREBALL… zzz.\" A small fireball drifts across the room and singes a curtain.", pl: "„Chrrr… KULA OGNIA… chrrr”. Mała kula ognia przelatuje przez pokój i przypala zasłonę." },
            opts: [
              { text: { en: "[Alchemy] Brew him a sleeping draught that quiets magic.", pl: "[Alchemia] Uwarz mu napar nasenny, który wycisza magię." }, check: { skill: "Alchemy", dc: 30 }, okFin: "talk", fail: "goat" },
              { text: { en: "[Alteration] Ward his pillow against spells.", pl: "[Przemiana] Osłoń mu poduszkę przed zaklęciami." }, check: { skill: "Alteration", dc: 35 }, okFin: "talk", fail: "goat" },
              { text: { en: "Roll him onto his side.", pl: "Przewróć go na bok." }, go: "goat" },
            ] },
          goat: { say: { en: "\"Zzz… CONJURE… zzz.\" A second goat appears. It looks at the first goat. They seem relieved to have each other.", pl: "„Chrrr… PRZYWOŁAJ… chrrr”. Pojawia się druga koza. Patrzy na pierwszą. Wyglądają na ulżone, że mają siebie nawzajem." },
            opts: [{ text: { en: "Fine. Earplugs for everyone, and the goats go to the farm.", pl: "Dobra. Zatyczki do uszu dla wszystkich, a kozy na farmę." }, fin: "goats" }] },
        } },
    ],
    items: { nc_sq_peaceful_pillow: { name: { en: "Pillow of Peaceful Sleep", pl: "Poduszka spokojnego snu" }, slot: "misc", value: 200, weight: 1,
      desc: { en: "Stuffed with goat wool and wards. Whoever sleeps on it wakes up properly rested.", pl: "Wypchana kozią wełną i osłonami. Kto na niej śpi, budzi się porządnie wypoczęty." } } },
    reward: { gold: 80, items: ["nc_sq_peaceful_pillow"], xp: ["Alteration", 15] },
    ways: { goats: { gold: 40 } },
  });
})();
