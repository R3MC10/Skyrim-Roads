/* i18n_plitems.js: Polish for what was still English on item, spell, perk and skill cards (tooltips), found by the
   data-driven sweep in tests/test_pl_items.js: spell-tome effect lines, rituals, scrolls, cooking lines on food,
   enchantment effect lines, soul gems, perk texts shown on a perk's card, the "how to raise it" line of the weapon skills.
   Loaded after the other i18n_*.js files and before i18n.js. Exact lines go in I18N_EXTRA.words; lines with numbers or
   names go in I18N_EXTRA.pat through N() below:
     {n} {n2} {n3}  a number (also a rank ladder "10/20"), copied as it is;  {n~tura|tury|tur} the number + the right
     Polish plural word;  {x} {y}  any text, run through the translator;  {t:Name}  a fixed name, translated when shown. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const W = I18N_EXTRA.words;
  const tr = (x) => { try { const v = typeof I18N !== "undefined" && I18N.tr ? I18N.tr(String(x).trim()) : null; return v == null ? x : v; } catch (e) { return x; } };
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const form = (n, f) => { const [one, few, many] = f.split("|"); const v = Math.abs(parseInt(String(n).split("/").pop(), 10)); if (v === 1 && !/\//.test(n)) return one; const t = v % 10, h = v % 100; return t >= 2 && t <= 4 && (h < 12 || h > 14) ? few : many; };
  function N(en, pl) {
    const keys = [], dot = /\.$/.test(en);   // a line that ends with a full stop also matches without it (cards drop it)
    if (dot) en = en.slice(0, -1);
    const src = en.split(/(\{\w+\})/).map((p, i) => {
      if (!(i % 2)) return esc(p);
      const k = p.slice(1, -1); keys.push(k);
      return /^n\d*$/.test(k) ? "([+-]?\\d[\\d.,/]*)" : "(.+?)";
    }).join("") + (dot ? "(\\.?)" : "");
    I18N_EXTRA.pat.unshift([new RegExp("^" + src + "$"), (m) => {
      const v = {}; keys.forEach((k, i) => { v[k] = m[i + 1]; });
      return (dot && !m[keys.length + 1] ? pl.replace(/\.$/, "") : pl).replace(/\{t:([^}]+)\}/g, (_, k) => tr(k))
        .replace(/\{(n\d*)~([^}]+)\}/g, (_, k, f) => `${v[k]} ${form(v[k], f)}`)
        .replace(/\{(\w+)\}/g, (all, k) => (k in v ? (/^n\d*$/.test(k) ? v[k] : tr(v[k])) : all));
    }]);
  }
  const TURNS = "turę|tury|tur", HOURS = "godzinę|godziny|godzin";

  // ---------------------------------------------------------------- enchantment effect lines (item cards, the arcane enchanter)
  Object.assign(W, {
    "stronger potions.": "mocniejsze mikstury.",
    "heavy pieces protect more.": "ciężkie części chronią lepiej.",
    "light pieces protect more.": "lekkie części chronią lepiej.",
    "locks open more often.": "zamki częściej ustępują.",
    "improve gear further at the grindstone.": "przy kamieniu szlifierskim ulepszasz sprzęt jeszcze bardziej.",
    "talk your way through more.": "częściej wygadasz się z kłopotów.",
    "✦ Momentum": "✦ Rozpęd",
    "If the foe dies, its soul fills an empty soul gem.": "Jeśli wróg zginie, jego dusza wypełni pusty kamień dusz.",
    "A gift from a companion's saga.": "Dar z sagi towarzysza.",
    "Black Book: Epistolary Acumen": "Czarna księga: Sztuka listów",
  });
  N("Your weapon blows do {n}% more damage to beasts: wolves, bears, trolls, spiders and the like.", "Twoje ciosy bronią zadają zwierzętom o {n}% więcej obrażeń: wilkom, niedźwiedziom, trollom, pająkom i podobnym.");
  N("{n}% chance a mage's or dragon's blow is thrown back at them.", "{n}% szans, że cios maga lub smoka odbije się w atakującego.");
  N("Holds {n} charge for recharging enchanted weapons", "Mieści {n} ładunku do ładowania zaklętej broni");

  // ---------------------------------------------------------------- spell tomes: what the spell does
  N("{n} damage that you drink back as magicka (more against mages).", "{n} obrażeń, które wypijasz z powrotem jako magię (więcej przeciw magom).");
  N("{n} damage, and you drink back half of it as health.", "{n} obrażeń, a połowę z tego wypijasz jako zdrowie.");
  const BOUND = { sword: "Miecz", dagger: "Sztylet", battleaxe: "Topór bojowy", greatsword: "Wielki miecz", "bow (no arrows needed)": "Łuk (bez strzał)", mace: "Buława", "war axe": "Topór wojenny", warhammer: "Młot bojowy" };
  I18N_EXTRA.pat.unshift([/^A (sword|dagger|battleaxe|greatsword|bow \(no arrows needed\)|mace|war axe|warhammer) of light: (\d+) base damage, using (.+)\.$/,
    (m) => `${BOUND[m[1]]} ze światła: ${m[2]} obrażeń bazowych, umiejętność: ${tr(m[3])}.`]);
  N("A daedra up to level {n} turns and fights for you for {n2} turns.", "Przeciągasz na swoją stronę daedrę do poziomu {n}: walczy dla ciebie przez {n2~" + TURNS + "}.");
  N("Sends a daedra up to level {n} back to Oblivion: the fight ends.", "Odsyła daedrę do poziomu {n} z powrotem do Otchłani: walka się kończy.");
  N("A living foe up to level {n} cowers for {n2} turns.", "Żywy wróg do poziomu {n} kuli się ze strachu przez {n2~" + TURNS + "}.");
  N("A magic shield that soaks {n} damage from spells, breath and enchanted blows.", "Magiczna tarcza, która pochłania {n} obrażeń od zaklęć, zionięć i zaklętych ciosów.");
  W["It stays up turn after turn until it breaks; cast it again to refill it."] = "Trzyma się tura po turze, aż pęknie; rzuć ją ponownie, żeby ją odnowić.";
  N("A slain foe up to level {n} rises to fight beside you for {n2} fights.", "Zabity wróg do poziomu {n} powstaje i walczy u twojego boku przez {n2~walkę|walki|walk}.");
  N("Brings a knocked-down teammate back into the fight with {n}% health.", "Podnosi powalonego towarzysza z powrotem do walki z {n}% zdrowia.");
  N("Cast on a teammate: a ward that soaks {n} damage.", "Rzuć na towarzysza: osłona, która pochłania {n} obrażeń.");
  N("Cast on a teammate: a ward that soaks {n} damage and throws {n2}% back.", "Rzuć na towarzysza: osłona, która pochłania {n} obrażeń i odbija {n2}%.");
  N("Cast on a teammate: blows miss them for {n} turns.", "Rzuć na towarzysza: ciosy chybiają go przez {n~" + TURNS + "}.");
  N("Cast on a teammate: foes that hit them take {n} shock damage, {n2} turns.", "Rzuć na towarzysza: wrogowie, którzy go trafią, dostają {n} obrażeń od porażenia, przez {n2~" + TURNS + "}.");
  N("Cast on a teammate: they take {n}% less damage for {n2} turns.", "Rzuć na towarzysza: przez {n2~" + TURNS + "} dostaje o {n}% mniej obrażeń.");
  N("Cast on the most hurt teammate: heals {n} health (alone, it mends you a little or renews your summon).", "Rzuć na najbardziej rannego towarzysza: leczy {n} zdrowia (gdy jesteś sam, trochę leczy ciebie albo odnawia twojego przywołańca).");
  N("Cast on your strongest teammate: +{n}% damage for {n2} turns.", "Rzuć na najsilniejszego towarzysza: +{n}% obrażeń przez {n2~" + TURNS + "}.");
  const ELEM = { fire: "od ognia", frost: "od mrozu", shock: "od porażenia", bound: "widmowych" };
  I18N_EXTRA.pat.unshift([/^Cast on your strongest teammate: their weapon adds (\d+) (fire|frost|shock|bound) damage a turn for (\d+) turns\.$/,
    (m) => `Rzuć na najsilniejszego towarzysza: jego broń dodaje ${m[1]} obrażeń ${ELEM[m[2]]} na turę przez ${m[3]} ${form(m[3], TURNS)}.`]);
  N("The foe can't act for {n} turns (dragons resist; tough foes sometimes).", "Wróg nie może działać przez {n~" + TURNS + "} (smoki się opierają; twardzi wrogowie czasem też).");
  N("The foe is Vulnerable: it takes more damage from everything (Vulnerable ×{n}).", "Wróg jest podatny: dostaje więcej obrażeń od wszystkiego (Podatność ×{n}).");
  N("The foe is Weak: its blows land softer (Weak ×{n}).", "Wróg jest osłabiony: jego ciosy są słabsze (Osłabienie ×{n}).");
  N("Turns {n} health into {n2} magicka.", "Zamienia {n} zdrowia w {n2} magii.");
  N("Undead up to level {n} flee: the fight ends, but they leave nothing behind.", "Nieumarli do poziomu {n} uciekają: walka się kończy, ale nic po sobie nie zostawiają.");
  N("You and your allies hit harder (Might ×{n}).", "Ty i twoi sojusznicy bijecie mocniej (Siła ×{n}).");
  N("You vanish for {n} turns; your next blow is a sneak attack.", "Znikasz na {n~" + TURNS + "}; twój następny cios to atak z ukrycia.");
  N("Your allies hit {n}% harder, and you get a little health.", "Twoi sojusznicy biją o {n}% mocniej, a ty odzyskujesz trochę zdrowia.");
  // out-of-fight spells
  N("Out of fights: {x}", "Poza walką: {x}");
  const inGame = (n) => `{${n}~${HOURS}} w grze`;
  N("+{n}% to stay hidden for {n2} in-game hours.", "+{n}% do pozostania w ukryciu przez " + inGame("n2") + ".");
  N("+{n} carry weight for {n2} in-game hours.", "+{n} udźwigu przez " + inGame("n2") + ".");
  N("a bright orb, much better odds against dungeon traps for {n} in-game hours.", "jasna kula światła: dużo większe szanse z pułapkami w podziemiach przez " + inGame("n") + ".");
  N("better odds against dungeon traps for {n} in-game hours.", "większe szanse z pułapkami w podziemiach przez " + inGame("n") + ".");
  N("breathe underwater; cold water won't chill you (+warmth for {n} in-game hours).", "oddychasz pod wodą; zimna woda cię nie wychładza (+ciepło przez " + inGame("n") + ").");
  N("pull things to you: +{n} carry weight for {n2} in-game hours.", "przyciągasz rzeczy do siebie: +{n} udźwigu przez " + inGame("n2") + ".");
  N("return to your Waystone from anywhere (every {n} in-game hours).", "wracasz do swojego Kamienia drogi z dowolnego miejsca (co {n~" + HOURS + "} w grze).");
  N("return to your Mark from anywhere (every {n} in-game hours).", "wracasz do swojego Znaku z dowolnego miejsca (co {n~" + HOURS + "} w grze).");
  N("sense the undead around you: +{n}% to stay hidden and better odds against traps for {n2} in-game hours.", "wyczuwasz nieumarłych wokół: +{n}% do pozostania w ukryciu i większe szanse z pułapkami przez " + inGame("n2") + ".");
  N("up to {n} iron ore → silver, or silver ore → gold.", "do {n} sztuk rudy żelaza → srebro albo rudy srebra → złoto.");
  Object.assign(W, {
    "cures diseases and removes harmful effects.": "leczy choroby i usuwa szkodliwe efekty.",
    "remember this spot.": "zapamiętujesz to miejsce.",
    "shows the way to your quest.": "pokazuje drogę do twojego zadania.",
    "the gods carry you to the nearest temple city.": "bogowie przenoszą cię do najbliższego miasta ze świątynią.",
  });
  // rituals
  N("Ritual: {x}", "Obrzęd: {x}");
  Object.assign(W, {
    "Fire rains on the foe and the ground keeps burning.": "Na wroga spada deszcz ognia, a ziemia dalej płonie.",
    "Ice locks the foe in place: frozen, chilled and weakened.": "Lód więzi wroga w miejscu: zamrożony, wychłodzony i osłabiony.",
    "The foe takes much more damage, hits softer, and you regain magicka.": "Wróg dostaje dużo więcej obrażeń, bije słabiej, a ty odzyskujesz magię.",
    "You and your friends heal fully, the fallen stand again, and a ward rises.": "Ty i twoi przyjaciele leczycie się w pełni, polegli wstają, a wokół wznosi się osłona.",
    "You vanish among reflections, and the foe attacks them instead of you.": "Znikasz wśród odbić, a wróg atakuje je zamiast ciebie.",
    "Drowned singers rise and fight for you for the rest of the fight.": "Utopieni śpiewacy powstają i walczą dla ciebie do końca walki.",
  });
  /* sentences go through the story patterns before these rules, and a general "Needs {x}." there would win: these go in front of it */
  if (typeof I18N_STORY !== "undefined" && I18N_STORY.pats) I18N_STORY.pats.unshift(
    ["Needs {n}× {item} (or cast it in a dungeon).", "Wymaga: {n}× {item} (albo rzuć go w podziemiach)."],
    ["Needs {n}× {item} (or cast it in a town).", "Wymaga: {n}× {item} (albo rzuć go w mieście)."],
    ["Needs {n}× {item} (or cast it at night).", "Wymaga: {n}× {item} (albo rzuć go nocą)."],
    ["Needs {n}× {item}.", "Wymaga: {n}× {item}."]);
  N("Takes {n} rounds of chanting, once a fight", "Trwa {n~rundę|rundy|rund} zaklinania, raz na walkę");
  N("✦ Momentum · Each hit in a row adds {n}% to the next one (up to {n2} times). Taking a blow resets it.", "✦ {t:Momentum} · Każde kolejne trafienie z rzędu dodaje {n}% do następnego (do {n2~raza|razy|razy}). Otrzymany cios to zeruje.");
  N("✦ Huntsman · Your weapon blows do {n}% more damage to beasts: wolves, bears, trolls, spiders and the like.", "✦ {t:Huntsman} · Twoje ciosy bronią zadają zwierzętom o {n}% więcej obrażeń: wilkom, niedźwiedziom, trollom, pająkom i podobnym.");
  N("Needs {n}× {x}.", "Wymaga: {n}× {x}.");
  N("Needs {n}× {x} (or cast it in a dungeon).", "Wymaga: {n}× {x} (albo rzuć go w podziemiach).");
  N("Needs {n}× {x} (or cast it in a town).", "Wymaga: {n}× {x} (albo rzuć go w mieście).");
  N("Needs {n}× {x} (or cast it at night).", "Wymaga: {n}× {x} (albo rzuć go nocą).");
  N("Takes {n} rounds of chanting, once a fight.", "Trwa {n~rundę|rundy|rund} zaklinania, raz na walkę.");
  // scrolls ("For you: 40 fire damage · burns 6/turn for 3 turns · …": each piece on its own)
  N("{n} fire damage", "{n} obrażeń od ognia"); N("{n} frost damage", "{n} obrażeń od mrozu"); N("{n} shock damage", "{n} obrażeń od porażenia");
  N("+{n} health", "+{n} zdrowia"); N("+{n} stamina", "+{n} wytrzymałości"); N("+{n} magicka", "+{n} magii");
  N("burns {n}/turn for {n2} turns", "pali {n}/turę przez {n2~" + TURNS + "}");
  N("For you: {x}", "Dla ciebie: {x}");

  // ---------------------------------------------------------------- food: "Cook it into: Venison Stew (+30 stamina, recovers faster), …"
  const FX = (x) => {
    let m;
    if ((m = x.match(/^\+(\d+) health$/))) return `+${m[1]} zdrowia`;
    if ((m = x.match(/^\+(\d+) stamina$/))) return `+${m[1]} wytrzymałości`;
    if ((m = x.match(/^\+(\d+) magicka$/))) return `+${m[1]} magii`;
    if ((m = x.match(/^\+(\d+) stamina for an hour$/))) return `+${m[1]} wytrzymałości na godzinę`;
    return { "heals faster": "szybciej się leczysz", "recovers faster": "szybciej wraca", "stamina recovers faster": "wytrzymałość wraca szybciej", "stamina comes back faster": "wytrzymałość wraca szybciej", "health comes back faster": "zdrowie wraca szybciej" }[x] ?? tr(x);
  };
  I18N_EXTRA.pat.unshift([/^Cook it into: (.+)$/, (m) => "Ugotuj z tego: " + m[1].split(/(?<=\)), /).map((d) => {
    const k = d.match(/^(.+?) \((.+)\)$/); if (!k) return tr(d);
    const fx = tr(k[2]); return `${tr(k[1])} (${fx !== k[2] ? fx : k[2].split(", ").map(FX).join(", ")})`;
  }).join(", ")]);

  // ---------------------------------------------------------------- skills: how to raise them (skill cards)
  Object.assign(W, {
    "Hit enemies with a bow or crossbow in fights.": "Trafiaj wrogów z łuku lub kuszy w walce.",
    "Hit enemies with a one-handed weapon in fights.": "Trafiaj wrogów bronią jednoręczną w walce.",
    "Hit enemies with a two-handed weapon in fights.": "Trafiaj wrogów bronią dwuręczną w walce.",
    "Hit enemies with a spear in fights.": "Trafiaj wrogów włócznią w walce.",
  });

  // ---------------------------------------------------------------- perks: the text on a perk's card (the rank's numbers filled in)
  Object.assign(W, {
    "Any healing spell treats one injury, even cracked ribs, and a night at any camp heals them all.": "Każde zaklęcie leczenia leczy jedną ranę, nawet pęknięte żebra, a noc w dowolnym obozie leczy wszystkie.",
    "Cooked meals fill you up twice as much, and a meal a party mate shares with you at the fire does too.": "Gotowane posiłki sycą dwa razy bardziej, tak samo posiłek, którym ktoś z drużyny podzieli się z tobą przy ognisku.",
    "Finding the trigger: the pressure plate glints more often, sits lower, and you get one more wrong guess.": "Szukanie spustu: płyta naciskowa częściej błyska, leży niżej i masz jedną pomyłkę więcej.",
    "Half as likely to get an injury in a fight.": "W walce o połowę rzadziej odnosisz rany.",
    "Materials and gold you chip in for a friend's home count a quarter more.": "Materiały i złoto, które dokładasz do domu przyjaciela, liczą się o ćwierć więcej.",
    "Out in the wilds, tracks turn up twice as often and stay fresh twice as long, and pale tracks of a white beast are twice as likely.": "W dziczy tropy pojawiają się dwa razy częściej i dwa razy dłużej są świeże, a blade tropy białej bestii trafiają się dwa razy częściej.",
    "Rites land one round sooner, and a third of the time your reagents survive.": "Obrzędy działają rundę wcześniej, a co trzeci raz twoje odczynniki się nie zużywają.",
    "You never need a torch: pitch-dark dungeons are lit for you, so their traps and ambushes lose their edge.": "Nigdy nie potrzebujesz pochodni: ciemne jak smoła podziemia są dla ciebie oświetlone, więc ich pułapki i zasadzki tracą ostrze.",
  });
  N("Crates of trade goods cost you {n}% less and sell for {n2}% more, and caravan contracts pay {n3}% more.", "Skrzynie towarów kosztują cię o {n}% mniej i sprzedają się o {n2}% drożej, a kontrakty karawan płacą o {n3}% więcej.");
  N("Drain spells (Soul Leech, Spirit Tithe, Starless Hunger...) give back {n}% more health.", "Zaklęcia wysysania ({t:Soul Leech}, {t:Spirit Tithe}, {t:Starless Hunger}...) oddają o {n}% więcej zdrowia.");
  N("Empower spells (War Chant, Kindled Vigor, Quickening) add one more stack of Might.", "Zaklęcia wzmocnienia ({t:War Chant}, {t:Kindled Vigor}, {t:Quickening}) dodają jeden ładunek Siły więcej.");
  N("Every effect of the trinkets you wear is {n}% stronger: more damage, more healing, better odds.", "Każdy efekt noszonych talizmanów jest o {n}% silniejszy: więcej obrażeń, więcej leczenia, lepsze szanse.");
  N("Gate Wardens only. Your blows hit Hollowborn {n}% harder and theirs hit you {n2}% softer.", "Tylko dla Strażników Wyrw. Twoje ciosy trafiają Pustkowców o {n}% mocniej, a ich ciosy ciebie o {n2}% słabiej.");
  N("Gear of the North costs one less of its main material at the forge, and with two or more pieces of it on, your armour is {n}% stronger.", "Sprzęt Północy kosztuje w kuźni o jedną sztukę głównego materiału mniej, a gdy nosisz dwie lub więcej jego części, twój pancerz jest o {n}% mocniejszy.");
  N("Hex and Expose spells (Brittle Touch, Leaden Limbs, Void Brand...) add one more stack.", "Zaklęcia klątwy i odsłonięcia ({t:Brittle Touch}, {t:Leaden Limbs}, {t:Void Brand}...) dodają jeden ładunek więcej.");
  N("Hunger, thirst and tiredness creep up {n}% slower.", "Głód, pragnienie i zmęczenie narastają o {n}% wolniej.");
  N("In dungeons that change between visits you find {n}% more gold, notice secret doors more easily, and a secret room is more often a vault.", "W podziemiach, które zmieniają się między wizytami, znajdujesz o {n}% więcej złota, łatwiej dostrzegasz sekretne drzwi, a sekretna komnata częściej okazuje się skarbcem.");
  N("Masterwork needs Smithing {n} instead of {n2}, and every attempt is {n3}% more likely to work.", "Mistrzowska robota wymaga Kowalstwa {n} zamiast {n2}, a każda próba ma o {n3}% większą szansę powodzenia.");
  N("On the road, the checks in chance meetings are {n}% easier, and travellers you helped give {n2}% more when you meet them again.", "W drodze próby w przypadkowych spotkaniach są o {n}% łatwiejsze, a podróżni, którym pomogłeś, dają o {n2}% więcej, gdy znów ich spotkasz.");
  N("Once a fight, when a big blow (a Crushing Blow, an Aimed Shot, a Flank attack) comes at you, you try a free dodge roll.", "Raz na walkę, gdy leci na ciebie potężny cios ({t:Crushing Blow}, {t:Aimed Shot}, {t:Flank attack}), próbujesz darmowego przewrotu.");
  N("Put a second enchantment on armour, jewellery or trinkets you enchanted (the second at {n}% strength).", "Nałóż drugie zaklęcie na pancerz, biżuterię lub talizmany, które zakląłeś (drugie z mocą {n}%).");
  N("Rites are {n}% stronger: more fire, deeper ice, a bigger ward, stronger drowned singers.", "Obrzędy są o {n}% silniejsze: więcej ognia, głębszy lód, większa osłona, silniejsi utopieni śpiewacy.");
  N("School combos (Steam Burst, Brittle Spark, Arc Flash...) hit {n}% harder and can take a bit more of a foe's health.", "Kombinacje szkół ({t:Steam Burst}, {t:Brittle Spark}, {t:Arc Flash}...) biją o {n}% mocniej i mogą zabrać wrogowi nieco więcej zdrowia.");
  N("Set bonuses of the North's gear start at {n} pieces instead of {n2}, and they're {n3}% stronger.", "Premie za komplet sprzętu Północy działają już od {n} części zamiast {n2} i są o {n3}% silniejsze.");
  N("Shows at inns: the rhythm game's timing windows are {n}% wider, and tips are {n2}% bigger.", "Występy w gospodach: okna czasowe w grze rytmicznej są o {n}% szersze, a napiwki o {n2}% większe.");
  N("Skinning: your skinning counts {n} points higher (more prime pelts, fewer torn ones), and at rank 2 every carcass gives one more bone, bit of fat and sinew.", "Skórowanie: twoje skórowanie liczy się o {n} punktów wyżej (więcej najlepszych skór, mniej podartych), a od rangi 2 każda tusza daje o jedną kość, kawałek tłuszczu i ścięgno więcej.");
  N("Spell research at the College takes half the time and {n}% less gold.", "Badania zaklęć w Akademii trwają o połowę krócej i kosztują o {n}% mniej złota.");
  N("The cold creeps in {n}% slower.", "Zimno wkrada się o {n}% wolniej.");
  N("The hunters' lodge pays you {n}% more for pelts, bones, fat and sinew, and its bounties pay {n2}% more.", "Chata myśliwych płaci ci o {n}% więcej za skóry, kości, tłuszcz i ścięgna, a jej zlecenia płacą o {n2}% więcej.");
  N("The north's runes (Ember Brand, Rime Bite, Momentum, Ironhide, Bulwark, Last Breath and the rest of the {n} new enchantments) are {n2}% stronger when you make them.", "Runy Północy ({t:Ember Brand}, {t:Rime Bite}, {t:Momentum}, {t:Ironhide}, {t:Bulwark}, {t:Last Breath} i reszta z {n} nowych zaklęć) są o {n2}% silniejsze, gdy je tworzysz.");
  N("Two-handed power attacks swing wide: +{n}% damage and a {n2}% chance to stagger, and in a group fight the blow also hits every other foe in their front row for half.", "Potężne ataki bronią dwuręczną zataczają szeroki łuk: +{n}% obrażeń i {n2}% szans na ogłuszenie, a w walce grupowej cios trafia też za połowę każdego innego wroga w przednim szeregu.");
  N("Ward of Sparks hurts attackers {n}% more and lasts {n2} turns longer.", "{t:Ward of Sparks} rani atakujących o {n}% mocniej i trwa o {n2~" + TURNS + "} dłużej.");
  N("Weapons with the north's runes hit {n}% harder with their enchantment, and every kill puts {n2}% back into your enchanted weapon.", "Broń z runami Północy bije o {n}% mocniej swoim zaklęciem, a każde zabójstwo oddaje {n2}% ładunku twojej zaklętej broni.");
  N("When your dodge roll works you get {n} stamina back and your next blow is a riposte (+{n2}%).", "Gdy przewrót się uda, odzyskujesz {n} wytrzymałości, a twój następny cios to riposta (+{n2}%).");
  N("Your cabin, rooms, decor and land grants cost {n}% less gold and materials.", "Twoja chata, pokoje, wystrój i nadania ziemi kosztują o {n}% mniej złota i materiałów.");
  N("Your campfires burn {n}% longer and warm you up {n2}% faster.", "Twoje ogniska palą się o {n}% dłużej i rozgrzewają cię o {n2}% szybciej.");
  N("Your clothes and armour keep you {n}% warmer, and wet clothes dry twice as fast.", "Ubrania i pancerz grzeją cię o {n}% lepiej, a mokre ubrania schną dwa razy szybciej.");
  N("Your dodge roll in a fight is {n}% more likely to work and costs {n2}% less stamina.", "Twój przewrót w walce ma o {n}% większą szansę powodzenia i kosztuje o {n2}% mniej wytrzymałości.");
  N("Your homes feel {n}% cosier: every point of Comfort counts a quarter more.", "Twoje domy są o {n}% przytulniejsze: każdy punkt Wygody liczy się o ćwierć więcej.");
  N("Your renown at the hunters' lodge grows a quarter faster, and lodge jobs pay {n}% more.", "Twoja sława w chacie myśliwych rośnie o ćwierć szybciej, a zlecenia chaty płacą o {n}% więcej.");
  N("Your stewards work without a wage, and the rents they collect are {n}% higher.", "Twoi zarządcy pracują bez zapłaty, a czynsze, które zbierają, są o {n}% wyższe.");
  N("Your trade cart holds {n} more crates, and robbers find your caravan contracts {n2}% less often.", "Twój wóz handlowy mieści o {n~skrzynię|skrzynie|skrzyń} więcej, a rabusie o {n2}% rzadziej trafiają na twoje kontrakty karawan.");
  N("Your trophy wall holds {n} more trophies, and each trophy's bonus is half again as strong.", "Twoja ściana trofeów mieści o {n~trofeum|trofea|trofeów} więcej, a premia każdego trofeum jest o połowę silniejsza.");
  // ---------------------------------------------------------------- "New for you" cards (pacing.js unlocks) and an achievement
  Object.assign(W, {
    "Carry 10,000 gold": "Noś przy sobie 10 000 sztuk złota",
    Thirst: "Pragnienie", Camping: "Obozowanie", "Spell combos": "Kombinacje zaklęć", "Perk styles": "Style atutów", "Every perk": "Każdy atut",
    Tracking: "Tropienie", "Belt pouches": "Sakiewki przy pasie",
    "Drink joins your meters. Carry a waterskin and fill it at a river, a lake or any town well.": "Picie dołącza do twoich wskaźników. Noś bukłak i napełniaj go w rzece, jeziorze albo w miejskiej studni.",
    "Rest joins your meters. Sleep now and then at an inn, at home or at a camp.": "Odpoczynek dołącza do twoich wskaźników. Śpij od czasu do czasu w gospodzie, w domu albo w obozie.",
    "Out in the wilds you can light a fire, pitch a tent, cook and sleep. Look for the Camp card in the Area tab.": "W dziczy możesz rozpalić ognisko, rozbić namiot, gotować i spać. Szukaj karty Obóz w zakładce Okolica.",
    "In a fight, tap Dodge (») when a big blow is coming: it may miss you completely. Heavy armour makes it harder.": "W walce stuknij Unik (»), gdy nadchodzi potężny cios: może cię zupełnie ominąć. Ciężki pancerz to utrudnia.",
    "Big hits can leave an injury (cracked ribs, a deep cut…). Each gives a small minus until it's treated: a night in a bed, a potion or a healer fixes it.": "Mocne ciosy mogą zostawić ranę (pęknięte żebra, głębokie cięcie…). Każda daje mały minus, dopóki jej nie wyleczysz: pomaga noc w łóżku, mikstura albo uzdrowiciel.",
    "Cast two fitting spells at the same foe one after the other (fire then frost, frost then shock…) and a combo goes off for extra damage.": "Rzuć na tego samego wroga dwa pasujące zaklęcia jedno po drugim (ogień, potem mróz; mróz, potem porażenie…), a wybuchnie kombinacja z dodatkowymi obrażeniami.",
    "A ritual is a big, slow spell: it needs a reagent or the right place, works once a fight and takes two turns of chanting.": "Obrzęd to wielkie, powolne zaklęcie: wymaga odczynnika albo właściwego miejsca, działa raz na walkę i trwa dwie tury zaklinania.",
    "At the College (Spell crafting) the scholars research spells of your own design: pick a school, an effect and a shape.": "W Akademii (Tworzenie zaklęć) uczeni badają zaklęcia twojego pomysłu: wybierz szkołę, efekt i kształt.",
    "Some perks are a Style (a diamond on the star): pick one style per tree. More perks show up in a tree as that skill grows.": "Niektóre atuty to Style (romb na gwieździe): wybierz jeden styl w każdym drzewku. Kolejne atuty pojawiają się w drzewku, gdy umiejętność rośnie.",
    "Every town has a hunters' lodge (Area tab): bounties, a fair price for pelts and a wall for your trophies.": "W każdym mieście jest chata myśliwych (zakładka Okolica): zlecenia, uczciwa cena za skóry i ściana na twoje trofea.",
    "Out in the wilds, fresh tracks now turn up near you and show on your map. Follow them from the Area tab.": "W dziczy pojawiają się teraz wokół ciebie świeże tropy, widoczne też na mapie. Idź za nimi z zakładki Okolica.",
    "You found something one of a kind. In Whiterun's Hall of Finds (Area tab) you can put it on display: full wings pay a reward.": "Znalazłeś coś jedynego w swoim rodzaju. W Sali Znalezisk w Białej Grani (zakładka Okolica) możesz to wystawić: pełne skrzydła dają nagrodę.",
    "The round key button on the map lists every marker, hides the kinds you don't need and shows the way to your quest.": "Okrągły przycisk legendy na mapie wypisuje każdy znacznik, ukrywa rodzaje, których nie potrzebujesz, i pokazuje drogę do zadania.",
    "Need more room? General stores and smiths now sell belt pouches and bandoliers: carry one and your pack holds more.": "Potrzebujesz więcej miejsca? Sklepy wielobranżowe i kowale sprzedają teraz sakiewki przy pasie i bandoliery: noś jedną, a twój plecak pomieści więcej.",
    // [coop2] the "New" cards for doing things together (pacing.js)
    "Party bounties": "Drużynowe zlecenia",
    "Hard bounties for a party of 2 or more: Social → Together → Bounties & raids. Split the roles and charge together.": "Trudne zlecenia dla drużyny od 2 osób: Społeczność → Razem → Zlecenia i rajdy. Podzielcie się rolami i ruszajcie razem.",
    "Lay out a table at an inn for your friends: dice, cards, arm-wrestling, a drinking contest or a feast. Social → Together.": "Rozłóż stół w gospodzie dla znajomych: kości, karty, siłowanie na rękę, zawody w piciu albo uczta. Społeczność → Razem.",
    "Spar with friends anywhere: Social → Together → Duels & tournaments. Nobody gets hurt, and you learn from every bout.": "Ćwicz walkę ze znajomymi, gdziekolwiek jesteście: Społeczność → Razem → Pojedynki i turnieje. Nikt nie zostaje ranny, a z każdej walki czegoś się uczysz.",
    "Tournaments": "Turnieje",
    "Call a tournament in any town for 4 or 8 friends: a bracket, a pot from the entry fees and a title for the winner.": "Zwołaj turniej w dowolnym mieście dla 4 albo 8 znajomych: drabinka, pula z wpisowego i tytuł dla zwycięzcy.",
    "Haul goods with your party from town to town: Driver, Scout, Guard and Trader each have a job. Social → Together.": "Woźcie towary z drużyną od miasta do miasta: Woźnica, Zwiadowca, Strażnik i Kupiec mają swoje zadania. Społeczność → Razem.",
    "Rally the town": "Pomoc dla miasta",
    "When a great event hits a town, everyone there can help: crew a ballista, carry the wounded, raise the stalls. One shared bar, rewards for all.": "Gdy w mieście dzieje się coś wielkiego, każdy, kto tam jest, może pomóc: obsadzić balistę, nosić rannych, stawiać kramy. Jeden wspólny pasek, nagrody dla wszystkich.",
    "Raids: three fights in a row and a unique boss, for your party. Build a War table in your company's longhouse to open them.": "Rajdy: trzy walki z rzędu i wyjątkowy boss dla twojej drużyny. Zbuduj Stół wojenny w długim domu kompanii, żeby je otworzyć.",
  });
  // ---------------------------------------------------------------- shop rows (engine.js itemStats, economy.js price reasons, court wizards)
  N("{n} armor", "{n} pancerza"); N("{n} dmg", "{n} obr.");
  Object.assign(W, { medium: "średni", cloth: "tkanina", "Eskil the Slayer": "Eskil Pogromca",
    "short supply today": "dziś mało towaru", "a glut today": "dziś zalew towaru", "players are buying it up": "gracze to wykupują", "players have been selling it": "gracze to wyprzedają" });
  N("local {x}", "{x} z tych stron");
  N("{x} are scarce here", "tu brakuje: {x}");
  I18N_EXTRA.pat.unshift([/^([+-−]?\d+%): (.+)$/, (m) => { const p = m[2].split(", ").map((x) => tr(x)); return p.some((x, i) => x !== m[2].split(", ")[i]) ? `${m[1]}: ${p.join(", ")}` : null; }]);   // "+49%: ore are scarce here, short supply today"
  N("sells {n} spell tomes (up to {x}).", "sprzedaje {n~księgę|księgi|ksiąg} zaklęć (do poziomu {x}).");
  Object.assign(W, { "sells well": "dobrze się sprzedaje", arrow: "strzała", "crossbow bolt": "bełt" });
  // an enchantment with more after it: "Fortify Health 30 +2 more", "Poison cloak +1 more"
  I18N_EXTRA.pat.unshift([/^(.+?)(?: (\d+))? \+(\d+) more$/, (m) => { const a = m[2] ? `${m[1]} ${m[2]}` : m[1], v = tr(a); return v !== a ? `${v} +${m[3]} więcej` : null; }]);
  // a weapon's enchantment in short: "+18 wildfire", "+14 rime bite", "+8 absorb"
  const SHORT = { absorb: "wysysanie" };
  I18N_EXTRA.pat.push([/^\+(\d+) ([a-z][a-z' -]{2,30})$/, (m) => {
    const w = m[2]; if (SHORT[w]) return `+${m[1]} ${SHORT[w]}`;
    for (const k of [w[0].toUpperCase() + w.slice(1), w.replace(/\b[a-z]/g, (x) => x.toUpperCase())]) { const v = tr(k); if (v !== k) return `+${m[1]} ${v.toLocaleLowerCase("pl")}`; }
    return null;
  }]);
  // the caravan note at a trader (economy.js): "Akhira's caravan just left: Garnet, Silver Ring are cheaper."
  I18N_EXTRA.pat.unshift([/^([\uE000-\uF8FF]\s*)?(.+?) (is in town|just left): (.+) are cheaper\.$/, (m) => {
    const who = m[2].match(/^(.+)'s caravan$/), list = m[4].split(", ").map((x) => tr(x)).join(", ");
    const head = who ? `Karawana, którą prowadzi ${who[1]},` : tr(m[2]);
    return `${m[1] || ""}${head} ${m[3] === "is in town" ? "jest w mieście" : "właśnie wyjechała"}: ${list} są tańsze.`;
  }]);
  N("Recipe: {x}", "Przepis: {x}");   // forge recipes whose page has no line of its own ("Recipe: Dragon Smithing")
})();
