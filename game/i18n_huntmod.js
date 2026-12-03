/* i18n_huntmod.js: Polish for the hunting mod (huntmod.js): item names (pelts, prime pelts, bones, fat, sinew, trophies, fur
   clothes, bone arrows, dishes), the four perks, item and dish descriptions, the trail encounters and the forge group.
   Dynamic lines in huntmod.js carry their own Polish (W(en, pl)). Loaded right after i18n.js (calls I18N.add / I18N.pats). */
(() => {
  if (typeof I18N === "undefined" || !I18N.add) return;
  const NAMES = {
    "Animal Bones": "Zwierzęce kości", "Animal Fat": "Zwierzęcy tłuszcz", Sinew: "Ścięgna", "White Pelt": "Biała skóra",
    "Prime Wolf Pelt": "Wyborna wilcza skóra", "Prime Bear Pelt": "Wyborna niedźwiedzia skóra", "Prime Sabre Cat Pelt": "Wyborna skóra tygrysa szablozębnego",
    "Prime Deer Hide": "Wyborna skóra jelenia", "Prime Elk Hide": "Wyborna skóra łosia", "Prime Goat Hide": "Wyborna kozia skóra", "Prime Fox Pelt": "Wyborne lisie futro",
    "Prime Snow Fox Pelt": "Wyborne futro lisa polarnego", "Prime Boar Hide": "Wyborna skóra szczeciniaka",
    "Wolf Head": "Wilczy łeb", "Bear Head": "Niedźwiedzi łeb", "Sabre Cat Head": "Łeb tygrysa szablozębnego", "Stag Antlers": "Poroże jelenia",
    "Elk Antler Rack": "Poroże łosia", "Horker Skull": "Czaszka horkera", "White Beast Head": "Łeb białej bestii",
    "Fur Hood": "Futrzany kaptur", "Fur Coat": "Futrzany kożuch", "Fur Mittens": "Futrzane rękawice", "Fur Boots": "Futrzane buty", "Bone Arrow": "Kościana strzała",
    "Hunter's Pemmican": "Pemikan myśliwego", "Goat Crackling": "Skwarki z koziny", "Bone Broth": "Rosół na kościach",
    "Deer Hide": "Skóra jelenia", "Elk Hide": "Skóra łosia", "Goat Hide": "Kozia skóra", "Hare Pelt": "Zajęcze futro", "Fox Pelt": "Lisie futro",
    "Snow Fox Pelt": "Futro lisa polarnego", "Boar Hide": "Skóra szczeciniaka", "Bear Pelt": "Niedźwiedzia skóra", "Sabre Cat Pelt": "Skóra tygrysa szablozębnego",
    "Goat Horns": "Kozie rogi", "Fox Tail": "Lisi ogon", "Lucky Rabbit's Foot": "Szczęśliwa zajęcza łapka", "Bristleback Tusk": "Kieł szczeciniaka",
  };
  if (typeof I18N_NAMES_PUT !== "undefined") I18N_NAMES_PUT("item", NAMES, { src: typeof D !== "undefined" ? D.ITEMS : null });
  else I18N.add(null, NAMES);
  const PERKS = {
    "Field Dresser": "Patroszenie w polu", "Trail Reader": "Czytacz tropów", Furrier: "Kuśnierz", Taxidermist: "Wypychacz trofeów",
    "Skinning: your skinning counts 15/30 points higher (more prime pelts, fewer torn ones), and at rank 2 every carcass gives one more bone, bit of fat and sinew. [OURS]":
      "Skórowanie: twoje skórowanie liczy się o 15/30 punktów wyżej (więcej wybornych skór, mniej podartych), a na 2. poziomie każda tusza daje o jedną kość, kawałek tłuszczu i ścięgno więcej. [NASZE]",
    "Out in the wilds, tracks turn up twice as often and stay fresh twice as long, and pale tracks of a white beast are twice as likely. [OURS]":
      "W dziczy tropy pojawiają się dwa razy częściej i dwa razy dłużej są świeże, a blade tropy białej bestii trafiają się dwa razy częściej. [NASZE]",
    "The hunters' lodge pays you 20% more for pelts, bones, fat and sinew, and its bounties pay 15% more. [OURS]":
      "Chata myśliwych płaci ci o 20% więcej za futra, kości, tłuszcz i ścięgna, a jej zlecenia płacą o 15% więcej. [NASZE]",
    "Your trophy wall holds 2 more trophies, and each trophy's bonus is half again as strong. [OURS]":
      "Na twojej ścianie zmieszczą się 2 trofea więcej, a bonus każdego jest o połowę silniejszy. [NASZE]",
  };
  const LINES = {
    "Furs & bone": "Futra i kości", "Fresh tracks": "Świeże tropy", "White wolf": "Biały wilk", "White stag": "Biały jeleń",
    "Grind them into bone meal or make bone arrows at the forge, or boil a broth.": "Zmiel je na mączkę kostną albo zrób w kuźni kościane strzały, albo ugotuj rosół.",
    "Goes into pemmican and crackling at the cooking pot.": "Przyda się do pemikanu i skwarek przy kociołku.",
    "Strong thread: you need it to sew fur clothes at the forge.": "Mocna nić: potrzebujesz jej, żeby uszyć w kuźni futrzane ubrania.",
    "The pelt of a white beast. Hunters' lodges pay a lot for one, and some bounties ask for it.": "Skóra białej bestii. Chaty myśliwych dużo za nią płacą, a niektóre zlecenia jej wymagają.",
    "A flawless pelt: no holes, no tears. Worth much more, and it tans into twice the leather.": "Skóra bez skazy: bez dziur i rozdarć. Jest warta dużo więcej i daje dwa razy więcej wyprawionej skóry.",
    "A trophy.": "Trofeum.",
    "+20 stamina for an hour, stamina comes back faster": "+20 wytrzymałości na godzinę, wytrzymałość szybciej wraca",
    "+20 health": "+20 zdrowia",
    "Warms you; snow slows you half as much and health comes back faster": "Rozgrzewa: śnieg spowalnia cię o połowę mniej, a zdrowie szybciej wraca",
    "You follow the tracks into a hollow.": "Idziesz tropem do kotliny.",
    "At the end of the trail a white wolf lifts its head from a kill.": "Na końcu tropu biały wilk unosi łeb znad ofiary.",
    "It's bigger than any wolf you've seen, and it doesn't run.": "Jest większy niż każdy wilk, jakiego widziałeś, i nie ucieka.",
    "The tracks end at a frozen stream.": "Trop kończy się przy zamarzniętym strumieniu.",
    "A white stag stands there drinking, pale as the snow around it.": "Stoi tam i pije biały jeleń, blady jak śnieg dookoła.",
  };
  // the trophy descriptions, whole and sentence by sentence
  if (typeof HUNTMOD !== "undefined") for (const [id, t] of Object.entries(HUNTMOD.TROPHY)) {
    LINES[`A trophy. Hang it on your wall at a hunters' lodge: ${t[4]}`] = `Trofeum. Powieś je na swojej ścianie w chacie myśliwych: ${t[5]}`;
    LINES[`Hang it on your wall at a hunters' lodge: ${t[4]}`] = `Powieś je na swojej ścianie w chacie myśliwych: ${t[5]}`;
    LINES[t[4]] = t[5];
  }
  I18N.add(null, { ...PERKS, ...LINES });
  if (I18N.pats) I18N.pats([
    ["The tracks lead you to it: a {animal}, not far off, and it hasn't seen you yet.", "Trop prowadzi cię prosto do celu ({animal}): zwierzę jest niedaleko i jeszcze cię nie zauważyło."],
    ["Tracked down: {animal}", "Wytropione: {animal}"],
  ]);
})();
