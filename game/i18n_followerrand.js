/* i18n_followerrand.js: Polish for the follower's backpack and errands (followerrand.js), its Journal task, the
   Trusted Agent perk and the patch note. Loaded before i18n.js. Item, town and follower names come from the names files. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const N = (n, one, few, many) => (typeof I18N !== "undefined" && I18N.plural ? I18N.plural(n, one, few, many) : n === 1 ? one : many);
  const nm = (x) => (typeof I18N !== "undefined" && I18N.name ? I18N.name("npc", x, x) : x);
  const pl = (x) => (typeof I18N !== "undefined" && I18N.name ? I18N.name("place", x, x) : x);
  const it = (x) => (typeof I18N !== "undefined" && I18N.name ? I18N.name("item", x, x) : x);
  const WORDS = {
    Backpack: "Plecak", Errands: "Sprawunki", "Your pack": "Twój plecak", "Put junk in": "Włóż rupiecie", "Take all": "Wyjmij wszystko",
    Clear: "Wyczyść", Sell: "Sprzedaj", Buy: "Kup", Store: "Do skrzyni", Job: "Robota", Recall: "Odwołaj", OK: "OK", away: "w drodze",
    "Last errands": "Ostatnie sprawunki", "Send on a job": "Wyślij do roboty", "Send to your house": "Wyślij do twojego domu",
    Potions: "Mikstury", Arrows: "Strzały", Food: "Jedzenie", Ingredients: "Składniki", Materials: "Materiały", Scrolls: "Zwoje", "Soul gems": "Klejnoty dusz",
    "One less": "Jedna mniej", "One more": "Jedna więcej", "won't sell": "nie sprzeda się",
    "stolen: needs a fence": "kradzione: potrzebny paser", "bound to you": "związane z tobą", "merchants out of gold": "kupcom skończyło się złoto",
    "Nothing in your pack can go in the backpack.": "Nic z twojego plecaka nie może trafić do plecaka towarzysza.",
    "The backpack is empty. Switch to Your pack to fill it.": "Plecak jest pusty. Przełącz na Twój plecak, żeby go zapełnić.",
    "The backpack is empty. Fill it first.": "Plecak jest pusty. Najpierw go zapełnij.",
    "No junk in your pack.": "W twoim plecaku nie ma rupieci.", "Nothing moved.": "Nic nie przeniesiono.",
    "No one is following you.": "Nikt za tobą nie idzie.", "No one is away.": "Nikogo nie ma w drodze.",
    "Pick an errand.": "Wybierz sprawunek.", "Not in the middle of a fight.": "Nie w środku walki.",
    "Not while you're in a dungeon.": "Nie, kiedy jesteś w lochu.", "Not now: there's trouble on the road.": "Nie teraz: na drodze są kłopoty.",
    "Visit a town with shops first. Your follower runs errands to the last one you were in.": "Najpierw odwiedź miasto ze sklepami. Twój towarzysz chodzi na sprawunki do ostatniego, w którym byłeś.",
    "Pick something to buy first.": "Najpierw wybierz, co kupić.", "That isn't anything.": "To nic takiego.",
    "That's for a quest. You keep it.": "To do zadania. Zostaje u ciebie.", "You don't have that.": "Nie masz tego.",
    "You don't have that many.": "Nie masz tyle.", "You're wearing that. Take it off first.": "Masz to na sobie. Najpierw zdejmij.",
    "It's not in the backpack.": "Tego nie ma w plecaku.",
    "They come back to you by themselves. Recall them from the Follower tab.": "Wraca do ciebie sam. Możesz go odwołać w zakładce Towarzysz.",
    "Your shopping": "Twoje zakupy", "Things in your chest": "Rzeczy w twojej skrzyni", Gold: "Złoto", Follower: "Towarzysz",
    "Stolen things came back: no fence would take them.": "Kradzione rzeczy wróciły: żaden paser ich nie wziął.",
    "The merchants ran out of gold; the rest came back.": "Kupcom skończyło się złoto; reszta wróciła.",
    "Follower back from an errand": "Towarzysz wraca ze sprawunku",
    // perk
    "Trusted Agent": "Zaufany posłaniec",
    "Your follower runs errands 25% quicker and gets 10% better prices when they sell or shop for you. [OURS]": "Twój towarzysz załatwia sprawunki o 25% szybciej i dostaje o 10% lepsze ceny, gdy sprzedaje lub kupuje dla ciebie. [OURS]",
    // patch note
    "Followers' backpacks and errands": "Plecaki i sprawunki towarzyszy",
    "Your follower now has a backpack: an extra bag next to the gear they use. Put single things, whole stacks, a selection or all your junk in it, and take it back out any time. It holds more as they level up.":
      "Twój towarzysz ma teraz plecak: dodatkową torbę obok sprzętu, którego używa. Włóż do niego pojedyncze rzeczy, całe stosy, zaznaczone albo wszystkie rupiecie i wyjmuj je, kiedy chcesz. Mieści więcej, gdy towarzysz awansuje.",
    "New Errands tab: send your follower back to the last town you were in to sell the backpack, buy a shopping list (potions, arrows, food, ingredients, materials), drop things in your house chest there, or look for a job that pays gold.":
      "Nowa zakładka Sprawunki: wyślij towarzysza do ostatniego miasta, w którym byłeś, żeby sprzedał plecak, kupił rzeczy z listy (mikstury, strzały, jedzenie, składniki, materiały), zostawił rzeczy w skrzyni w twoim domu albo poszukał płatnej roboty.",
    "Errands take real time (3 to 25 minutes, quicker if you have a horse). Meanwhile your follower isn't with you and doesn't fight. Recall them early if you need them. You get a note when they're back, even if the game was closed.":
      "Sprawunki trwają naprawdę (od 3 do 25 minut, szybciej, jeśli masz konia). W tym czasie towarzysza nie ma przy tobie i nie walczy. Możesz go wcześniej odwołać. Gdy wróci, dostaniesz wiadomość, nawet jeśli gra była zamknięta.",
    "Merchants only have so much gold, stolen things need a fence (a thief follower helps), and a job gone wrong brings them back knocked down, never dead. New Mercantile perk: Trusted Agent.":
      "Kupcy mają ograniczone złoto, kradzione rzeczy wymagają pasera (pomaga towarzysz-złodziej), a nieudana robota kończy się tym, że wraca powalony, nigdy martwy. Nowy atut Handlu: Zaufany posłaniec.",
  };
  for (const [k, v] of Object.entries(WORDS)) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v;
  const P = I18N_EXTRA.pat;
  P.push(
    [/^Backpack: ([\d.]+)\/(\d+) weight · send it to sell from Errands$/, (m) => `Plecak: ${m[1]}/${m[2]} wagi · sprzedasz go w Sprawunkach`],
    [/^Put in \((\d+)(?: · ([\d.]+) wt)?\)$/, (m) => `Włóż (${m[1]}${m[2] ? ` · ${m[2]} wagi` : ""})`],
    [/^Take out \((\d+)\)$/, (m) => `Wyjmij (${m[1]})`],
    [/^(.+?)( ×\d+)? goes in (.+)'s backpack\.$/, (m) => `${it(m[1])}${m[2] || ""} ląduje w plecaku: ${nm(m[3])}.`],
    [/^You take (.+?)( ×\d+)? out of the backpack\.$/, (m) => `Wyjmujesz z plecaka: ${it(m[1])}${m[2] || ""}.`],
    [/^You take (\d+) things? out of the backpack\.$/, (m) => `Wyjmujesz z plecaka ${m[1]} ${N(+m[1], "rzecz", "rzeczy", "rzeczy")}.`],
    [/^(\d+) things? go(?:es)? in the backpack\.(.*)$/, (m) => `${m[1]} ${N(+m[1], "rzecz trafia", "rzeczy trafiają", "rzeczy trafia")} do plecaka.${m[2]}`],
    [/^(.+)'s backpack is full \(([\d.]+)\/(\d+)\)\.$/, (m) => `Plecak jest pełny: ${nm(m[1])} (${m[2]}/${m[3]}).`],
    [/^(.+) is away on an errand\.$/, (m) => `${nm(m[1])} jest w drodze na sprawunek.`],
    [/^(.+) is away on your errand\.$/, (m) => `${nm(m[1])} załatwia twój sprawunek.`],
    [/^(.+) is on an errand for you and comes back to you\. Recall them or wait\.$/, (m) => `${nm(m[1])} załatwia dla ciebie sprawunek i do ciebie wróci. Odwołaj go albo poczekaj.`],
    [/^(.+) is already away\.$/, (m) => `${nm(m[1])} już jest w drodze.`],
    [/^(.+) is too hurt\. Let them rest first\.$/, (m) => `${nm(m[1])} jest zbyt ranny. Niech najpierw odpocznie.`],
    [/^The (.+) is bound to you\.$/, (m) => `${it(m[1])} jest związany z tobą.`],
    [/^You don't own a house in (.+)\.$/, (m) => `Nie masz domu w: ${pl(m[1])}.`],
    [/^You don't own a house in (.+)\. Buy one there to have things dropped off\.$/, (m) => `Nie masz domu w: ${pl(m[1])}. Kup tam dom, żeby można było zostawiać rzeczy.`],
    [/^The backpack is empty\. Put the things to (sell|store) in it first\.$/, (m) => `Plecak jest pusty. Najpierw włóż do niego rzeczy ${m[1] === "sell" ? "na sprzedaż" : "do schowania"}.`],
    [/^The backpack is empty\. Fill it on the Backpack tab, then send (.+) to sell it\.$/, (m) => `Plecak jest pusty. Zapełnij go w zakładce Plecak, potem wyślij: ${nm(m[1])}, żeby go sprzedać.`],
    [/^No one in (.+) buys stolen things from (.+)\.$/, (m) => `Nikt w: ${pl(m[1])} nie kupi kradzionych rzeczy od: ${nm(m[2])}.`],
    [/^The merchants in (.+) won't buy any of that\.$/, (m) => `Kupcy w: ${pl(m[1])} nic z tego nie kupią.`],
    [/^That costs (\d+) gold\. You have (\d+)\.$/, (m) => `To kosztuje ${m[1]} sztuk złota. Masz ${m[2]}.`],
    [/^That won't fit in the backpack \(([\d.]+)\/(\d+)\)\.$/, (m) => `To się nie zmieści w plecaku (${m[1]}/${m[2]}).`],
    [/^(.+) sets off for (.+?) (to sell the backpack|with your shopping list|to drop things at your house|to look for work)\. Back in about (\d+) min\.$/, (m) => `${nm(m[1])} rusza do: ${pl(m[2])} ${{ "to sell the backpack": "sprzedać plecak", "with your shopping list": "z twoją listą zakupów", "to drop things at your house": "zostawić rzeczy w twoim domu", "to look for work": "poszukać roboty" }[m[3]]}. Wróci za około ${m[4]} min.`],
    [/^(.+) turns back before reaching (.+)\. Back in about (\d+) min\.$/, (m) => `${nm(m[1])} zawraca przed: ${pl(m[2])}. Wróci za około ${m[3]} min.`],
    [/^(.+) drops the job halfway and heads back\.$/, (m) => `${nm(m[1])} rzuca robotę w połowie i wraca.`],
    [/^(.+) is already on the way back\.$/, (m) => `${nm(m[1])} już wraca.`],
    [/^(.+)'s errand$/, (m) => `Sprawunek: ${nm(m[1])}`],
    [/^(.+) sells your backpack in (.+)\.$/, (m) => `${nm(m[1])} sprzedaje twój plecak w: ${pl(m[2])}.`],
    [/^(.+) buys your shopping list in (.+)\.$/, (m) => `${nm(m[1])} robi twoje zakupy w: ${pl(m[2])}.`],
    [/^(.+) takes your things to your house in (.+)\.$/, (m) => `${nm(m[1])} zanosi twoje rzeczy do domu w: ${pl(m[2])}.`],
    [/^(.+) looks for work in (.+)\.$/, (m) => `${nm(m[1])} szuka roboty w: ${pl(m[2])}.`],
    [/^(.+) is on an errand$/, (m) => `${nm(m[1])} jest na sprawunku`],
    [/^Back from (.+?) in about (.+)$/, (m) => `Wraca z: ${pl(m[1])} za około ${m[2]}`],
    [/^Back from (.+)$/, (m) => `Powrót z: ${pl(m[1])}`],
    [/^Send to sell \(≈(\d+) gold\)$/, (m) => `Wyślij sprzedać (≈${m[1]} złota)`],
    [/^Send to buy \((\d+) gold\)$/, (m) => `Wyślij na zakupy (${m[1]} złota)`],
    [/^last town you were in · (.+) is back in about (.+), and can't fight meanwhile$/, (m) => `ostatnie miasto, w którym byłeś · ${nm(m[1])} wróci za około ${m[2]} i w tym czasie nie walczy`],
    [/^Their haggling gets (\d+)% of your prices\. The merchants in (.+?) have about (\d+) gold between them\.( Stolen things need a fence\.)?$/, (m) => `Targując się, dostaje ${m[1]}% twoich cen. Kupcy w: ${pl(m[2])} mają razem około ${m[3]} złota.${m[4] ? " Kradzione rzeczy wymagają pasera." : ""}`],
    [/^(\d+) of (\d+) · ≈(\d+) gold(.*)$/, (m) => `${m[1]} z ${m[2]} · ≈${m[3]} złota${m[4]}`],
    [/^≈(\d+) gold(.*)$/, (m) => `≈${m[1]} złota${m[2]}`],
    [/^List: (.+) · (\d+) gold of your (\d+) · backpack ([\d.]+)\/(\d+)$/, (m) => `Lista: ${m[1] === "nothing yet" ? "na razie nic" : m[1]} · ${m[2]} złota z twoich ${m[3]} · plecak ${m[4]}/${m[5]}`],
    [/^The shops in (.+) have nothing for a shopping list\.$/, (m) => `Sklepy w: ${pl(m[1])} nie mają nic na listę zakupów.`],
    [/^Everything in the backpack \((\d+) things?, ([\d.]+) wt\) goes in your chest in (.+)\.$/, (m) => `Wszystko z plecaka (${m[1]} ${N(+m[1], "rzecz", "rzeczy", "rzeczy")}, ${m[2]} wagi) trafi do twojej skrzyni w: ${pl(m[3])}.`],
    [/^(.+) looks for odd jobs and bounties in (.+?): (\d+)-(\d+) gold and a little experience\. About (\d+)% of jobs go well( \(Leadership helps\))?; a bad one brings them back knocked about with a quarter of the pay\. They never die\.$/,
      (m) => `${nm(m[1])} szuka dorywczych robót i nagród w: ${pl(m[2])}: ${m[3]}-${m[4]} złota i trochę doświadczenia. Około ${m[5]}% robót się udaje${m[6] ? " (Przywództwo pomaga)" : ""}; nieudana kończy się powrotem z guzami i jedną czwartą zapłaty. Nigdy nie ginie.`],
    [/^Visit a town with shops first\. (.+) runs errands to the last one you were in\.$/, (m) => `Najpierw odwiedź miasto ze sklepami. ${nm(m[1])} chodzi na sprawunki do ostatniego, w którym byłeś.`],
    [/^(Sell|Buy|Store|Job) errand · (.+?) · (.+)$/, (m) => `Sprawunek: ${{ Sell: "sprzedaż", Buy: "zakupy", Store: "do skrzyni", Job: "robota" }[m[1]]} · ${m[2]} · ${m[3]}`],
    [/^(Sell|Buy|Store|Job) errand in (.+?) · back in (.+?) · Follower tab ›$/, (m) => `Sprawunek w: ${pl(m[2])} · wraca za ${m[3]} · zakładka Towarzysz ›`],
    [/^Back in about (.+)\. Not with you meanwhile: no fights, no carrying\.$/, (m) => `Wróci za około ${m[1]}. Do tego czasu nie ma go przy tobie: nie walczy i nic nie niesie.`],
    [/^selling (\d+) things?$/, (m) => `sprzedaje ${m[1]} ${N(+m[1], "rzecz", "rzeczy", "rzeczy")}`],
    [/^shopping \((\d+) gold\)$/, (m) => `zakupy (${m[1]} złota)`],
    [/^taking things to your house$/, () => "zanosi rzeczy do twojego domu"], [/^doing a job$/, () => "robota"],
    [/^on the way to (.+)$/, (m) => `w drodze do: ${pl(m[1])}`], [/^working in (.+)$/, (m) => `pracuje w: ${pl(m[1])}`],
    [/^coming back from (.+)$/, (m) => `wraca z: ${pl(m[1])}`], [/^on the way back$/, () => "w drodze powrotnej"],
    [/^(\d+(?:\.\d+)?) wt · (\d+) gold each$/, (m) => `${m[1]} wagi · ${m[2]} złota za sztukę`],
    // the summary when they come back (several sentences in one toast)
    [/^(.+?) is back(?:, but (.+?) walks with you now, so .+? heads home(?: to (.+?))?\. The backpack goes with them)?\. (.+)$/, (m) => {
      const who = nm(m[1]);
      const head = m[2] ? `${who} wraca, ale teraz idzie z tobą ${nm(m[2])}, więc ${who} wraca do domu${m[3] ? ` (${pl(m[3])})` : ""}. Plecak zabiera ze sobą.` : `${who} wraca.`;
      const tail = m[4]
        .replace(/Sold (\d+) things? in (.+?) for (\d+) gold\./, (_, n, t, g) => `Sprzedano ${n} ${N(+n, "rzecz", "rzeczy", "rzeczy")} w: ${pl(t)} za ${g} złota.`)
        .replace(/Sold nothing in (.+?)\./, (_, t) => `Nic nie sprzedano w: ${pl(t)}.`)
        .replace(/Turned back before (.+?)\. Nothing sold\./, (_, t) => `Zawrócił przed: ${pl(t)}. Nic nie sprzedał.`)
        .replace(/Turned back before (.+?)\. Your (\d+) gold comes back\./, (_, t, g) => `Zawrócił przed: ${pl(t)}. Twoje ${g} złota wraca.`)
        .replace(/Turned back before (.+?)\. No work done\./, (_, t) => `Zawrócił przed: ${pl(t)}. Żadnej roboty.`)
        .replace(/Turned back before (.+?)\. Everything is still in the backpack\./, (_, t) => `Zawrócił przed: ${pl(t)}. Wszystko jest dalej w plecaku.`)
        .replace(/Bought (.+?) in (.+?) for (\d+) gold\. It's in the backpack\./, (_, l, t, g) => `Kupiono ${l} w: ${pl(t)} za ${g} złota. Jest w plecaku.`)
        .replace(/Put (\d+) things? in your chest in (.+?)\./, (_, n, t) => `Włożono ${n} ${N(+n, "rzecz", "rzeczy", "rzeczy")} do twojej skrzyni w: ${pl(t)}.`)
        .replace(/Your house in (.+?) is gone\. The things stay in the backpack\./, (_, t) => `Twojego domu w: ${pl(t)} już nie ma. Rzeczy zostają w plecaku.`)
        .replace(/Left the job early: paid (\d+) gold for part of it\./, (_, g) => `Rzucił robotę wcześniej: dostał ${g} złota za część.`)
        .replace(/Did a job in (.+?): (\d+) gold\./, (_, t, g) => `Wykonał robotę w: ${pl(t)}: ${g} złota.`)
        .replace(/The job in (.+?) went wrong\. Paid (\d+) gold, came back knocked about\./, (_, t, g) => `Robota w: ${pl(t)} poszła źle. Dostał ${g} złota i wrócił poobijany.`)
        .replace("Stolen things came back: no fence would take them.", "Kradzione rzeczy wróciły: żaden paser ich nie wziął.")
        .replace("The merchants ran out of gold; the rest came back.", "Kupcom skończyło się złoto; reszta wróciła.");
      return `${head} ${tail}`;
    }],
  );
})();
