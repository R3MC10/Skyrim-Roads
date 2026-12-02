/* i18n_fakeplay.js: Polish for the travellers on the roads (fakeplay.js, fakechat.js, fakebrain.js, fakememory.js):
   their map panel buttons, trading, outlaws on the road, help requests and the "Win back what was taken" Journal task.
   Their chat lines carry their own Polish (fakechat.js). Loaded before i18n.js. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const WORDS = {
    "Add as a friend": "Dodaj do znajomych", "See where they are and send messages": "Zobacz, gdzie są, i wysyłaj wiadomości",
    "Invite to travel with you": "Zaproś do wspólnej drogi", "They'll answer right away": "Odpowiedzą od razu",
    "Say hello": "Przywitaj się", Talk: "Porozmawiaj", Trade: "Handluj", "See what they buy and sell": "Zobacz, co kupują i sprzedają",
    "Part ways": "Rozstańcie się", Fight: "Walcz", Pay: "Zapłać", "Talk your way out": "Wygadaj się",
    "Demand your things back": "Zażądaj zwrotu swoich rzeczy", "They asked for help in chat": "Prosili o pomoc na czacie",
    "Get to the same place first": "Najpierw bądźcie w tym samym miejscu", "Get to the same place first.": "Najpierw bądźcie w tym samym miejscu.",
    "Get to the same place to trade": "Żeby handlować, bądźcie w tym samym miejscu", "Get to the same place to trade.": "Żeby handlować, bądźcie w tym samym miejscu.",
    "Find them first": "Najpierw ich znajdź", "On the road": "Na drodze", Level: "Poziom", gold: "złota", "gold each": "złota za sztukę",
    "gold left today": "złota zostało na dziś", Travellers: "Podróżni", Done: "Gotowe", "Got it": "Mam to", "Caught!": "Złapany!",
    Bought: "Kupiono", Sold: "Sprzedano", "Buy all": "Kup wszystko", "Sell one": "Sprzedaj jedną", "They sell": "Sprzedają", "They'd buy": "Kupią",
    "Nothing for sale today.": "Dziś nic nie sprzedają.", "Nothing they want.": "Nie masz nic, czego chcą.", "Not enough gold.": "Za mało złota.",
    "They can't afford more today.": "Dziś nie stać ich na więcej.", "They don't want to trade with you right now.": "Teraz nie chcą z tobą handlować.",
    "They're busy with their own plans.": "Mają swoje plany.", "They're gone.": "Już ich nie ma.",
    "They go back to their own business": "Wracają do swoich spraw", "travels with you for a while and fights beside you.": "idzie z tobą przez chwilę i walczy u twojego boku.",
    "heads off on their own way.": "rusza w swoją stronę.", "Thanks!": "Dzięki!", "Not this time": "Nie tym razem", Betrayed: "Zdrada",
    "Knocked down": "Powalony", "You win": "Wygrywasz", "You pay": "Płacisz", "You lift": "Podbierasz", "gold from": "złota od",
    "They didn't notice… yet.": "Nie zauważyli… jeszcze.", "The guards saw it.": "Straż to widziała.",
    "They grin and pat the pouch on their belt.": "Szczerzą się i klepią sakiewkę przy pasie.",
    "is knocked down and drops": "pada i upuszcza", "gives up and hands back what they took": "poddaje się i oddaje, co zabrał",
    "knocks you flat": "powala cię", " and takes": " i zabiera", "and takes": "i zabiera",
    "and runs. You can win it back: find them on the map.": "i ucieka. Możesz to odzyskać: znajdź ich na mapie.",
    "You can win it back: find them on the map.": "Możesz to odzyskać: znajdź ich na mapie.",
    "waits until you're catching your breath, then grabs": "czeka, aż złapiesz oddech, i chwyta",
    "You both get knocked about.": "Oboje obrywacie.", "They give you": "Dają ci", "gold and a Potion of Healing.": "złota i Miksturę leczenia.",
    "They won't give them up without a fight": "Nie oddadzą tego bez walki",
    "Nobody dies here. Lose and they take some gold or a thing you carry; you can win it back later.": "Tu nikt nie ginie. Przegrasz, to zabiorą trochę złota albo coś, co niesiesz; możesz to później odzyskać.",
    "Win back what was taken": "Odzyskaj, co ci zabrano", Find: "Znajdź", "and make them give back": "i zmuś do oddania",
    "Your things": "Twoje rzeczy", "You let it go.": "Odpuszczasz.",
    "They're online now. Tap them on the map.": "Są teraz w grze. Stuknij ich na mapie.",
    "They're not around right now. They usually show up in the evening.": "Teraz ich nie ma. Zwykle pojawiają się wieczorem.",
    "Finish your escape first": "Najpierw dokończ ucieczkę",
    // patch note
    "A busier world": "Bardziej żywy świat",
    "More travellers walk the roads now: they head from town to town, rest at the inns, run dungeons, trade at the market and chat in the world channel.": "Po drogach chodzi teraz więcej podróżnych: wędrują od miasta do miasta, odpoczywają w karczmach, schodzą do lochów, handlują na targu i piszą na czacie świata.",
    "Say hello, trade with them, ask them to travel with you, or answer when someone calls for help in chat. They remember how you treated them.": "Przywitaj się, pohandluj, zaproś ich do wspólnej drogi albo odpowiedz, gdy ktoś woła o pomoc na czacie. Pamiętają, jak ich traktowałeś.",
    "Watch out for outlaws on the roads: they don't kill, but they take a cut. Beat them later to win it back (it shows in the Journal).": "Uważaj na wyjętych spod prawa na drogach: nie zabijają, ale biorą swoje. Pokonaj ich później, żeby to odzyskać (widać to w Dzienniku).",
  };
  // the Travellers list (ui.js): distance and small labels
  Object.assign(WORDS, { "Help with the troll": "Pomóż z trollem", "Help find the ring": "Pomóż znaleźć pierścień", "Walk with them": "Odprowadź ich", "Help with the wolves": "Pomóż z wilkami", "Accept the duel": "Przyjmij pojedynek", "Skeever nest": "Gniazdo szczurów", here: "tutaj", nearby: "w pobliżu", "＋ Friend": "＋ Znajomy", offline: "poza grą", "with you": "z tobą" });
  Object.assign(I18N_EXTRA.words, WORDS);
  const dur = (x) => x.replace(/under a minute/, "niecała minuta");
  I18N_EXTRA.pat.push(
    [/^~(under a minute|\d+ min|\d+ h \d+ min) away$/, (m) => `~${dur(m[1])} stąd`],
    [/^about (under a minute|\d+ min|\d+ h \d+ min) away$/, (m) => `około ${dur(m[1])} stąd`]);
})();
