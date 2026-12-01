/* i18n_foesatonce.js: Polish for group fights with every foe on the field at once (foefield.js [foes-at-once]): the
   Incoming chip, reinforcements, each foe's own status chips, area previews, the new perk and its patch note.
   Exact lines go in I18N_EXTRA.words (merged into I18N.PL). */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  Object.assign(I18N_EXTRA.words, {
    "Incoming: {0}": "Nadchodzą: {0}",
    "More foes are coming: one steps in when a foe falls": "Nadchodzą kolejni wrogowie: jeden wchodzi, gdy któryś padnie",
    "Another {0} runs in to join the fight!": "Kolejny {0} wbiega do walki!",
    "The {0} falls! Only the {1} is left.": "{0} pada! Został już tylko {1}.",
    "Hits {0} foes": "Trafia {0} wrogów",
    "(the blast catches {0})": "(wybuch dosięga: {0})",
    "Stunned: loses its next turn": "Ogłuszony: traci następną turę",
    "Frozen: loses its next turn": "Zamrożony: traci następną turę",
    "Afraid: cowers instead of attacking": "Przerażony: kuli się zamiast atakować",
    "Calmed: isn't fighting": "Uspokojony: nie walczy",
    "Frenzied: hurts itself": "W szale: rani sam siebie",
    "Burning": "Płonie", "Bleeding": "Krwawi",
    "Staggered: acts later": "Zachwiany: działa później",
    "Covering an ally": "Osłania sojusznika",
    "cloak": "płaszcz",
    // patch note b403
    "Group fights: every enemy on the field at once": "Walki z grupą: wszyscy wrogowie naraz na polu",
    "When you fight a group, every enemy now stands on the field from the start and takes its own turn in the turn order. No more fighting them one by one with a \"1/2 warrior\" counter: the archer shoots, the mage casts and the brute swings, each when its turn comes.": "Gdy walczysz z grupą, każdy wróg stoi na polu od początku i ma własną turę w kolejce. Koniec walki z nimi po kolei z licznikiem \"1/2 wojownik\": łucznik strzela, mag rzuca czary, a osiłek wymachuje toporem, każdy w swojej turze.",
    "Each enemy has its own health bar, its own plan for its next move and its own status icons (stunned, frozen, burning, bleeding, afraid...). Stun one and only that one loses its turn. Tap any enemy to aim at it.": "Każdy wróg ma własny pasek zdrowia, własny plan na następny ruch i własne ikony stanów (ogłuszony, zamrożony, płonie, krwawi, przerażony...). Ogłusz jednego, a tylko on straci turę. Stuknij dowolnego wroga, żeby w niego celować.",
    "Up to 6 enemies stand on the field. A big party of 7-8 can meet more: the rest wait off to the side (\"Incoming: 2\") and run in when one falls.": "Na polu stoi do 6 wrogów. Duża drużyna 7-8 osób może spotkać więcej: reszta czeka z boku (\"Nadchodzą: 2\") i wbiega, gdy któryś padnie.",
    "Each enemy in a group is weaker on its own, so fighting two bandits alone is still fair. Thinning out a group really helps now: every one you drop is one less attack each round.": "Każdy wróg w grupie jest sam w sobie słabszy, więc walka z dwoma bandytami w pojedynkę dalej jest uczciwa. Przerzedzanie grupy naprawdę pomaga: każdy powalony to jeden atak mniej co rundę.",
    "Hitting many at once matters more: area spells, shouts, runes and cloaks hit the other enemies too. Moves that hit more than one enemy show how many on their button (×3), and the enemies they'd hit light up while you hold or hover the button.": "Trafianie wielu naraz bardziej się liczy: czary obszarowe, okrzyki, runy i płaszcze trafiają też pozostałych wrogów. Ruchy trafiające więcej niż jednego wroga pokazują na przycisku ilu (×3), a wrogowie, których trafią, podświetlają się, gdy przytrzymasz lub najedziesz na przycisk.",
    "Perks: Sweep (Two-Handed) now also hits every other enemy in their front row for half. New Destruction perk Blast Radius: the other enemies your area attacks catch take 20/40% more.": "Atuty: Zamach (Broń dwuręczna) trafia teraz też za połowę każdego innego wroga w ich pierwszym szeregu. Nowy atut Zniszczenia, Zasięg wybuchu: pozostali wrogowie trafieni twoimi atakami obszarowymi obrywają o 20/40% mocniej.",

    "Blast Radius": "Zasięg wybuchu",
    "In a group fight, the other foes your area spells, shouts, runes and cloaks catch take 20/40% more. [OURS]": "W walce z grupą pozostali wrogowie trafieni twoimi czarami obszarowymi, okrzykami, runami i płaszczami obrywają o 20/40% mocniej.",
    "Two-handed power attacks swing wide: +15% damage and a 20% chance to stagger, and in a group fight the blow also hits every other foe in their front row for half. [Skyrim: sideways power attacks hit everyone in front]": "Potężne ataki bronią dwuręczną zataczają szeroki łuk: +15% obrażeń i 20% szans na zachwianie, a w walce z grupą cios trafia też za połowę każdego innego wroga w ich pierwszym szeregu.",
  });
})();
