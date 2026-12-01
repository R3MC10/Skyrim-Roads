/* i18n_intents.js: Polish for intent badges and damage previews (intentprev.js [intents-sts]) and its patch note.
   Exact lines go in I18N_EXTRA.words (merged into I18N.PL). */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  Object.assign(I18N_EXTRA.words, {
    "{0} can't act this turn ({1}).": "{0} nie może działać w tej turze ({1}).",
    "{0} is afraid and cowers instead of attacking.": "{0} jest przerażony i kuli się zamiast atakować.",
    "{0} heals about {1}.": "{0} leczy się o około {1}.",
    "{0}: {1} ({2}).": "{0}: {1} ({2}).",
    "{0} is charging up: {1}. Stagger, bash or stun it to break it.": "{0} szykuje cios: {1}. Zachwiej go, uderz tarczą albo ogłusz, żeby to przerwać.",
    "{0} attacks for about {1}.": "{0} atakuje za około {1}.",
    "{0}: {1} for {2} damage (dice {3}){4}{5}.": "{0}: {1} za {2} obrażeń (rzut {3}){4}{5}.",
    "and puts {0} {1} on": "i nakłada {1} ×{0}",
    "on the whole row": "na cały szereg",
    "({0} stepped in front)": "({0} zasłonił cel)",
    "({0} is down, so it turns to {1})": "({0} leży, więc celuje w: {1})",
    "its target": "jego cel",
    "defends": "broni się", "gets stronger": "wzmacnia się",
    "Coming this round: about {0} ({1}) from {2} foe moves{3}.": "W tej rundzie nadchodzi: około {0} ({1}) z {2} ruchów wroga{3}.",
    "enough to knock them down": "wystarczy, żeby powalić",
    "Cowers": "Kuli się",
    "Can't find you": "Nie widzi cię",
    // patch note
    "Fights: see what every enemy will do": "Walki: widać, co zrobi każdy wróg",
    "Every enemy in a group now shows its next move right on its plate: a drawn icon (strike, heavy blow, shot, spell, block, buff, heal, charging up, cowering...), how much it will hit for after your armour, who it goes for (\"→ you\", \"→ Lydia\") and when its turn comes. Hold or hover it for the plain words. If something you do changes its plan (a stagger breaks a wind-up, fear makes it cower), the badge flashes.": "Każdy wróg w grupie pokazuje teraz swój następny ruch prosto na swojej plakietce: narysowaną ikonę (cios, mocny cios, strzał, czar, blok, wzmocnienie, leczenie, szykowanie ciosu, kulenie się...), ile zada po uwzględnieniu twojego pancerza, w kogo celuje (\"→ ty\", \"→ Lydia\") i kiedy przyjdzie jego kolej. Przytrzymaj albo najedź, żeby przeczytać to zwykłymi słowami. Jeśli coś, co zrobisz, zmieni jego plan (zachwianie przerywa zamach, strach każe mu się kulić), plakietka mignie.",
    "Every hero's health bar (yours, your teammates', followers', summons' and pets') now shows in red what this round's enemy moves will take off it, with a skull when it would knock them down.": "Pasek zdrowia każdego bohatera (twój, drużyny, towarzyszy, przywołanych istot i zwierząt) pokazuje teraz na czerwono, ile zabiorą ruchy wrogów w tej rundzie, z czaszką, gdy to wystarczy, żeby kogoś powalić.",
    "Hold or hover a move and the enemy you aim at shows what it would lose (and every other enemy an area move reaches), with a skull when it would finish them. It now updates properly when you switch targets, and on a teammate's phone it shows the enemy you really aim at.": "Przytrzymaj albo najedź na ruch, a wróg, w którego celujesz, pokaże, ile straci (tak samo każdy inny wróg, którego dosięgnie atak obszarowy), z czaszką, gdy go to wykończy. Teraz poprawnie się odświeża, gdy zmieniasz cel, a na telefonie członka drużyny pokazuje wroga, w którego naprawdę celujesz.",
    "The damage preview now counts everything your blow really does: perks, powers, a charged enchantment, poison, your left hand, and the enemy's raised shield, ward or chance to sidestep.": "Podgląd obrażeń liczy teraz wszystko, co naprawdę robi twój cios: atuty, moce, naładowane zaklęcie broni, truciznę, lewą rękę oraz uniesioną tarczę, osłonę albo unik wroga.",
    "In a party everyone sees the same enemy plans and the same red marks.": "W drużynie wszyscy widzą te same plany wrogów i te same czerwone znaczniki.",
    "Enemy plans now also say when an enemy is afraid and will cower, or can't find you because you're invisible.": "Plany wrogów mówią teraz też, kiedy wróg jest przerażony i będzie się kulić albo nie widzi cię, bo jesteś niewidzialny.",
  });
})();
