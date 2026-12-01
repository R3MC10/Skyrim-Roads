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
    "Blast Radius": "Zasięg wybuchu",
    "In a group fight, the other foes your area spells, shouts, runes and cloaks catch take 20/40% more. [OURS]": "W walce z grupą pozostali wrogowie trafieni twoimi czarami obszarowymi, okrzykami, runami i płaszczami obrywają o 20/40% mocniej.",
    "Two-handed power attacks swing wide: +15% damage and a 20% chance to stagger, and in a group fight the blow also hits every other foe in their front row for half. [Skyrim: sideways power attacks hit everyone in front]": "Potężne ataki bronią dwuręczną zataczają szeroki łuk: +15% obrażeń i 20% szans na zachwianie, a w walce z grupą cios trafia też za połowę każdego innego wroga w ich pierwszym szeregu.",
  });
})();
