/* i18n_books.js: Polish translations (full-translation batch). Owned by one translator batch; see the guide at the top of i18n.js.
   Books and lore: spell tomes and the College's Master rituals (spellbook.js, tomes.js), the bards' verses (bards.js) and the
   library screen. Loaded before i18n.js: adds exact lines to I18N_STORY.ex and sentence patterns to I18N_STORY.pats. */
(() => {
  if (typeof I18N_STORY === "undefined") return;
  const EX = {
    // ---- lore books found while exploring (explore.js): titles (the texts are in i18n_story.js)
    "A Salt-Trader's Ledger": "Księga rachunkowa handlarza solą", "Why Nords Stack Stones": "Czemu Nordowie układają kamienie",
    "The Hunter's Rule": "Prawo myśliwego", "On the Restless Dead": "O niespokojnych zmarłych", "The Mead-Hall Riddle": "Zagadka z miodosytni",
    "Hagraven Feathers": "Pióra wiedźmokruczycy", "Words on Stone": "Słowa na kamieniu", "A Jarl's Lesson": "Lekcja jarla", "The Twin Moons": "Bliźniacze księżyce",
    "Smith's Marginalia": "Notatki kowala na marginesie", "Rules Scratched Under a Cellar Stair": "Zasady wydrapane pod schodami do piwnicy",
    "The Dragon Who Counted": "Smok, który liczył",
    // ---- spell tomes and shops (spellbook.js)
    "Not now: you're in a fight.": "Nie teraz: jesteś w walce.", "You don't know that spell.": "Nie znasz tego zaklęcia.", "No such school.": "Nie ma takiej szkoły.",
    "Sells": "Sprzedaje", "the College of Winterhold": "Akademia w Zimowej Twierdzy",
    "Divine Intervention: nothing answers.": "Boska interwencja: nic nie odpowiada.",
    "Detect Dead (traps)": "Wykrycie umarłych (pułapki)",
    "Detect Dead: the restless dead glow red in your sight. +10% to stay hidden and better odds against traps for 3 in-game hours.":
      "Wykrycie umarłych: niespokojni zmarli świecą ci na czerwono. +10% do pozostania w ukryciu i lepsze szanse z pułapkami na 3 godziny w grze.",
    "Featherweight: your pack feels light. +30 carry weight for 3 in-game hours.": "Piórko: plecak wydaje się lekki. +30 udźwigu na 3 godziny w grze.",
    "Telekinesis: heavy things float along beside you. +40 carry weight for 2 in-game hours.": "Telekineza: ciężkie rzeczy płyną obok ciebie. +40 udźwigu na 2 godziny w grze.",
    "Magelight: a bright orb hangs over you. Much better odds against dungeon traps for 6 in-game hours.": "Magiczne światło: nad tobą wisi jasna kula. Dużo lepsze szanse z pułapkami w lochach na 6 godzin w grze.",
    "Seal's Blood: cold water can't touch you. Rivers and coasts won't chill you for 3 in-game hours.": "Krew foki: zimna woda nie może cię dosięgnąć. Rzeki i wybrzeża nie wychłodzą cię przez 3 godziny w grze.",
    "An ally's health is below": "Zdrowie sojusznika poniżej", "An ally is knocked down": "Sojusznik jest powalony",
    // Master rituals at the College
    "Master rituals": "Rytuały mistrzowskie", "Begin ritual": "Zacznij rytuał", "Under way: win a fight vs level": "W toku: wygraj walkę z poziomem",
    "The rituals are set at the College of Winterhold.": "Rytuały odbywają się w Akademii w Zimowej Twierdzy.",
    "You've already passed that ritual.": "Ten rytuał masz już za sobą.", "Your ritual is already under way.": "Twój rytuał już trwa.",
    // new spell perks: names (the descriptions are below, with and without their [OURS] note)
    "Storm Walls": "Burzowe ściany", "Guardian's Light": "Światło strażnika", "Stone Within": "Kamień we wnętrzu", "Oblivion Binding": "Więzy Otchłani",
    "Voice of Command": "Głos rozkazu", "Kindle Ally": "Rozpal sojusznika", "Searing Aegis": "Palący puklerz", "Selfless Healer": "Bezinteresowny uzdrowiciel",
    "Ward Bearer": "Nosiciel osłon", "Shieldbearer": "Tarczownik", "Inspiring Presence": "Inspirująca obecność", "Summoner's Bond": "Więź przywoływacza",
    "Bound Brothers": "Spętani bracia", "Spirit Link": "Więź duchów", "Soul Tether": "Uwięź duszy", "Magicka Siphon": "Syfon magii",
    // ---- bards (bards.js)
    "Sung in the halls": "Opiewany w halach", "That verse is gone.": "Tej zwrotki już nie ma.", "The bard won't sing that. Try other words.": "Bard tego nie zaśpiewa. Spróbuj innych słów.",
    "Verses are written at an inn, over a mug of mead.": "Zwrotki pisze się w karczmie, przy kuflu miodu.", "Write a few more words.": "Napisz jeszcze kilka słów.",
    "You can't cheer for your own verse.": "Nie możesz wiwatować na cześć własnej zwrotki.", "You've cheered for that one already.": "Już wiwatowałeś na jej cześć.",
  };
  // perk descriptions: i18n_perkdesc.js keys drop the trailing [OURS]/[Skyrim] note, so add both forms
  const PERKS = [
    ["Ramparts, Whiteout and Searing Brand burn 25% harder every turn.", "[OURS: Skyrim's walls grow with Rune Master]", "Wały, Biała zawierucha i Palące piętno parzą co turę o 25% mocniej."],
    ["Turn, Circle and Bane spells work on undead 8 levels higher, and Guardian Circle also heals your allies.", "[OURS]", "Zaklęcia Odpędzenia, Kręgu i Zguby działają na nieumarłych o 8 poziomów wyższych, a Krąg strażnika leczy też twoich sojuszników."],
    ["Alteration wards like Stone Shell are 40% stronger, and with no armor on your flesh spells (Oakflesh to Dragonhide) are another 10% stronger.", "[OURS]", "Osłony Przemiany, jak Kamienna skorupa, są o 40% silniejsze, a bez pancerza twoje zaklęcia skóry (od Dębowej skóry po Smoczą skórę) są o kolejne 10% silniejsze."],
    ["Banish and Command Daedra work on daedra 10 levels higher, and summons stay 3 turns longer.", "[Skyrim]", "Wygnanie i Rozkaz daedrze działają na daedry o 10 poziomów wyższe, a przywołańcy zostają o 3 tury dłużej."],
    ["Steel Heart, Bold Hearts and Call to Arms are 30% stronger.", "[OURS]", "Stalowe serce, Śmiałe serca i Zew rogu wojennego są o 30% silniejsze."],
    ["Flame, Frost and Spark Blade on an ally do 50% more.", "[OURS · Support]", "Ostrza płomienia, mrozu i iskier rzucone na sojusznika zadają o 50% więcej."],
    ["Ward of Sparks hurts attackers 50% more and lasts 2 turns longer.", "[OURS · Support]", "Osłona iskier rani atakujących o 50% mocniej i trwa o 2 tury dłużej."],
    ["Healing spells cast on others heal 50% more.", "[OURS · Support, after Skyrim's Benefactor, for others]", "Zaklęcia leczące rzucone na innych leczą o 50% więcej."],
    ["Wards you put on allies (Shelter, Guardian Spirit, Soul Shield) are 50% stronger.", "[OURS · Support]", "Osłony, które nakładasz na sojuszników (Schronienie, Duch strażnik, Tarcza duszy), są o 50% silniejsze."],
    ["Stoneskin and Ironskin Touch last 3 turns longer and stop another 10% of the damage.", "[OURS · Support]", "Dotyk kamiennej i żelaznej skóry trwa o 3 tury dłużej i zatrzymuje kolejne 10% obrażeń."],
    ["Heroism on an ally gives another 25% damage, and Steel Heart heals allies a little.", "[OURS · Support]", "Bohaterstwo na sojuszniku daje kolejne 25% obrażeń, a Stalowe serce trochę leczy sojuszników."],
    ["While your summon fights, your allies take 15% less damage: it steps in to guard them.", "[OURS · Support]", "Póki twój przywołaniec walczy, sojusznicy obrywają o 15% mniej: zasłania ich."],
    ["Bound Arms on an ally do 50% more.", "[OURS · Support]", "Przyzwana broń na sojuszniku zadaje o 50% więcej."],
    ["A quarter of every blow aimed at an ally is taken by you instead.", "[OURS · Support]", "Ćwierć każdego ciosu wymierzonego w sojusznika przyjmujesz na siebie."],
    ["Rescue brings a downed ally back with twice the health.", "[OURS · Support]", "Ratunek stawia powalonego sojusznika na nogi z dwa razy większym zdrowiem."],
    ["Absorb Magicka and Soul Rend give back 50% more magicka.", "[OURS]", "Pochłonięcie magii i Rozdarcie duszy oddają o 50% więcej magii."],
  ];
  for (const [en, note, pl] of PERKS) { EX[en] = pl; EX[en + " " + note] = pl; }
  // the library screen (explore.js): "18 more books to find" — exact lines, so no number pattern can half-translate them
  const plural = (n, a, b, c) => (n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c);
  for (let n = 1; n <= 200; n++) EX[`${n} more ${n === 1 ? "book" : "books"} to find`] = `Do znalezienia: jeszcze ${n} ${plural(n, "książka", "książki", "książek")}`;
  EX["In dungeon chests, hidden caches and buried treasure"] = "W skrzyniach w lochach, ukrytych schowkach i zakopanych skarbach";

  const PATS = [
    // spellbook.js / tomes.js
    ["Spell Tome: {0}", "Księga zaklęcia: {0}"],
    ["{0} {1} tomes appear in shops once your {2} reaches {3} (you have {4}).", "Księgi {0} ({1}) pojawią się w sklepach, gdy twoja umiejętność {2} dojdzie do {3} (masz {4})."],
    ["Master spells are taught after {0}'s ritual at the College.", "Zaklęć mistrzowskich ({0}) uczą po rytuale w Akademii."],
    ["This shop doesn't deal in {0} tomes.", "Ten sklep nie handluje księgami poziomu {0}."],
    ["No one in {0} has that tome right now.", "Nikt w {0} nie ma teraz tej księgi."],
    ["Stock changes every two in-game days.", "Towar zmienia się co dwa dni w grze."],
    ["{0} fizzles.", "{0} gaśnie."], ["It's beyond your {0} for now.", "Na razie to ponad twoją umiejętność: {0}."],
    ["{0}: the {1} is sent back to Oblivion", "{0}: {1} wraca do Otchłani"],
    ["{0}: {1}, and you drink {2} magicka", "{0}: {1}, a ty wypijasz {2} magii"],
    ["{0}'s shield throws back {1}", "tarcza: {0} odbija {1}"], ["sparks bite the {0} ({1})", "iskry kąsają: {0} ({1})"],
    ["Cast on a teammate: a ward that soaks {0} damage", "Rzuć na towarzysza: osłona, która pochłania {0} obrażeń"],
    ["Cast on a teammate: a ward that soaks {0} damage and throws {1}% back", "Rzuć na towarzysza: osłona, która pochłania {0} obrażeń i odbija {1}%"],
    ["Cast on a teammate: foes that hit them take {0} {1} damage, {2} turns", "Rzuć na towarzysza: wrogowie, którzy go uderzą, dostają {0} obrażeń ({1}), {2} {2:pl:tura|tury|tur}"],
    ["Cast on your strongest teammate: their weapon adds {0} {1} damage a turn for {2} turns", "Rzuć na najsilniejszego towarzysza: jego broń dodaje {0} obrażeń ({1}) na turę przez {2} {2:pl:turę|tury|tur}"],
    ["Divine Intervention: a column of light, and you stand in {0}.", "Boska interwencja: słup światła i stoisz w: {0}."],
    ["{0} Master ritual", "Rytuał mistrzowski: {0}"],
    ["{0}: \"Prove your mastery. Win a real fight (a foe of level {1} or more) using {2} magic at least {3} times, then the Master tomes are yours.\"",
      "{0}: „Udowodnij swoje mistrzostwo. Wygraj prawdziwą walkę (z wrogiem na poziomie {1} lub wyższym), używając magii {2} co najmniej {3} razy, a księgi mistrzowskie będą twoje”."],
    ["Ritual passed: you are a Master of {0}.", "Rytuał zaliczony: jesteś {g:mistrzem|mistrzynią} szkoły {0}."],
    [" Ritual passed: you are a Master of {0}.", " Rytuał zaliczony: jesteś {g:mistrzem|mistrzynią} szkoły {0}."],
    ["{0} sends you {1}'s tome; the other Master tomes are now for sale at the College.", "{0} przysyła ci księgę: {1}; pozostałe księgi mistrzowskie są teraz na sprzedaż w Akademii."],
    ["{0} sells {1} spell tome (up to {2}).", "{0} sprzedaje {1} {1:pl:księgę|księgi|ksiąg} zaklęć (do poziomu {2})."],
    ["{0} sells {1} spell tomes (up to {2}).", "{0} sprzedaje {1} {1:pl:księgę|księgi|ksiąg} zaklęć (do poziomu {2})."],
    ["Sells {0} spell tome (up to {1}).", "Sprzedaje {0} {0:pl:księgę|księgi|ksiąg} zaklęć (do poziomu {1})."],
    ["Sells {0} spell tomes (up to {1}).", "Sprzedaje {0} {0:pl:księgę|księgi|ksiąg} zaklęć (do poziomu {1})."],
    ["New stock in about {0} in-game hour.", "Nowy towar za mniej więcej {0} godzinę w grze."],
    ["New stock in about {0} in-game hours.", "Nowy towar za mniej więcej {0} {0:pl:godzinę|godziny|godzin} w grze."],
    ["{0} more appear as your schools grow (Apprentice at 25, Adept 50, Expert 75).", "Jeszcze {0} pojawi się, gdy twoje szkoły urosną (Uczeń przy 25, Adept 50, Ekspert 75)."],
    // bards.js
    ["{0} faced the dragon and drank its soul, and the sky grew quiet.", "{0} {g:stanął|stanęła} przed smokiem i wypił jego duszę, a niebo ucichło."],
    ["Into {0} went {1}, and out came only {2}.", "Do {0} {g:wszedł|weszła} {1} i {g:wyszedł|wyszła} tylko {2}."],
    ["In Windhelm's ring {0} stood when the dust had settled.", "Na arenie Windhelmu {0} wciąż {g:stał|stała}, gdy opadł kurz."],
    ["{0} guarded the wagons, and not one bale was lost.", "{0} {g:strzegł|strzegła} wozów i nie zginęła ani jedna bela."],
    ["{0} keeps a hearth in {1}, and the door is always open.", "{0} ma ognisko domowe w {1}, a drzwi są zawsze otwarte."],
    ["You write your verse and hand it to the bard: “{0}”", "Piszesz swoją zwrotkę i dajesz ją bardowi: „{0}”"],
    ["The bards sing your verse in every inn this week.", "W tym tygodniu bardowie śpiewają twoją zwrotkę w każdej karczmie."],
    [" The bards sing your verse in every inn this week.", " W tym tygodniu bardowie śpiewają twoją zwrotkę w każdej karczmie."],
    ["The innkeepers send you {0} gold.", "Karczmarze przysyłają ci {0} złota."],
    ["People call you {0}.", "Ludzie nazywają cię: {0}."],
    ["the week of Day {0}", "tydzień od dnia {0}"],
  ];
  Object.assign(I18N_STORY.ex, EX);
  I18N_STORY.pats.push(...PATS);
})();
