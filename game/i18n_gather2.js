/* i18n_gather2.js: Polish for one-tap gathering and the gathering markers on the map (gather2.js) and its patch note.
   Loaded before i18n.js; gather2.js hands TPL to I18N.add for its T() lines. [OURS] */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
var I18N_GATHER2 = (() => {
  const TPL = {
    "Nothing to gather there.": "Nie ma tu czego zebrać.",
    "That's too far away. Walk closer.": "To za daleko. Podejdź bliżej.",
    "Already taken. It comes back in about {h} in-game hours.": "Już zabrane. Wróci za około {h} h w grze.",
    "You need a pickaxe for ore. Any blacksmith or general store sells one.": "Do rudy potrzebujesz kilofa. Sprzeda ci go każdy kowal i sklep wielobranżowy.",
    "The ore needs a pickaxe.": "Do rudy trzeba kilofa.",
    "Nothing ripe within reach.": "W zasięgu nie ma nic dojrzałego.",
    "Deadwood": "Suche drewno", "a glowing one!": "jeden świecący!", "a perfect one!": "jeden idealny!",
    "Plant": "Roślina", "Ore vein": "Żyła rudy",
    "Gather": "Zbierz", "Mine": "Wydobądź", "Gather wood": "Zbierz drewno",
    "Where": "Gdzie", "Right here": "Tuż obok", "You're on the road": "Jesteś w drodze", "{n} away": "{n} stąd",
    "State": "Stan", "Ready to take": "Gotowe do zebrania", "Grows back in ~{h} in-game h": "Odrośnie za ~{h} h w grze",
    "Needs": "Potrzeba", "A pickaxe (you have one)": "Kilofa (masz go)", "A pickaxe (blacksmiths sell them)": "Kilofa (kowale je sprzedają)",
    "One tap, right now": "Jedno stuknięcie, od razu",
    "Walk here": "Idź tutaj", "Walk to it, then gather": "Podejdź, potem zbierz",
    "That's gone.": "Już tego nie ma.", "You're already there. Tap Gather.": "Już tu jesteś. Stuknij Zbierz.", "You can't walk there.": "Nie da się tam dojść.",
    "in reach as you pass": "w zasięgu, gdy mijasz", "in reach": "w zasięgu",
    "Gather all ({n})": "Zbierz wszystko ({n})",
    "Ore veins, ready to mine": "Żyły rudy, gotowe do wydobycia", "Mine ore": "Wydobądź rudę",
    "Fishing spot": "Łowisko", "Water close by": "Woda tuż obok", "Fish": "Łów",
    "Picked on the way: {list}": "Zebrane po drodze: {list}",
    "Gathering": "Zbieranie", "Gathering mini-games": "Minigry przy zbieraniu", "Skip": "Pomiń", "Play": "Graj",
    "Pick plants as you pass": "Zbieraj rośliny po drodze", "On": "Wł.", "Off": "Wył.",
  };
  for (const [k, v] of Object.entries(TPL)) if (!/\{/.test(k) && /\s/.test(k) && !(k in I18N_EXTRA.words))   // single words stay out of the screen swap ("Mine", "Play" mean other things elsewhere)
    I18N_EXTRA.words[k] = v;
  I18N_EXTRA.pat.push([/^Gather all \((\d+)\)$/, (m) => `Zbierz wszystko (${m[1]})`]);
  const PERKS = {
    "Hand harvesting is easier and quicker: wider sweet spots, less work, a second more on the clock, and Quick Gather opens after two harvests instead of three. With gathering mini-games skipped, one pick in four comes out perfect.":
      "Ręczne zbieranie jest łatwiejsze i szybsze: szersze dobre pola, mniej pracy, sekunda więcej na zegarze, a Szybkie zbieranie otwiera się po dwóch zbiorach zamiast trzech. Gdy pomijasz minigry przy zbieraniu, co czwarty zbiór wychodzi idealny.",
    "Mining: you spot every vein in the rock, gems turn up more often, and you get 2 more swings. Ore veins out in the wild give one more ore.":
      "Górnictwo: widzisz każdą żyłę w skale, klejnoty trafiają się częściej i masz 2 dodatkowe zamachy. Żyły rudy na dzikich terenach dają o jedną rudę więcej.",
  };
  for (const [k, v] of Object.entries(PERKS)) { for (const [kk, vv] of [[k, v], [k.replace(/\.$/, ". [OURS, gathering]"), v], [k.replace(/\.$/, ". [OURS]"), v]]) if (!(kk in I18N_EXTRA.words)) I18N_EXTRA.words[kk] = vv; }
  return { TPL };
})();
