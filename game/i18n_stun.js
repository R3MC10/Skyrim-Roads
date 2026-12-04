/* i18n_stun.js: Polish for the real stun (stun.js, initiative.js, initroster.js, fightread.js, fxicons.js, foekit.js,
   combatmod.js, bossfight.js). Loaded before i18n.js; exact lines go in I18N_EXTRA.words, lines with names and numbers
   in I18N_EXTRA.pat. "Ogłuszenie" — skips N turns. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const tury = (k) => (+k === 1 ? "turę" : +k >= 2 && +k <= 4 ? "tury" : "tur");
  const tr = (s) => (typeof I18N !== "undefined" && I18N.tr ? I18N.tr(s) ?? s : s);
  Object.assign(I18N_EXTRA.words, {
    "Stunned": "Ogłuszony",
    "Frozen": "Zamrożony",
    "skips this turn": "traci tę turę",
    "You're stunned — you skip this turn": "Jesteś {g:ogłuszony|ogłuszona} — tracisz tę turę",
    "Stunned: you skip your next turn": "{g:Ogłuszony|Ogłuszona}: tracisz następną turę",
    "Stunned: skips the next turn": "Ogłuszony: traci następną turę",
    "Braced: shrugs off the next stun until it has had a turn": "Czujny: otrząsa się z następnego ogłuszenia, dopóki nie wykona tury",
    "it breaks free of the stun": "otrząsa się z ogłuszenia",
    "you keep your footing": "utrzymujesz się na nogach",
    "It goes for the stunned one: {0}": "Bije w ogłuszonego: {0}",
    "Stunned: you skip your next turn.": "{g:Ogłuszony|Ogłuszona}: tracisz następną turę.",
    "Stunned: skips its next turn, then is braced against stuns for a turn.": "Ogłuszony: traci następną turę, potem przez turę jest odporny na ogłuszenie.",
    "Paralyzed: skips its next turn, then thaws.": "Sparaliżowany: traci następną turę, potem taje.",
    "Slam your shield into the foe: small damage and they're stunned and skip their next turn (bosses often shake it off). Costs a lot of stamina.":
      "Uderz wroga tarczą: małe obrażenia, a wróg jest ogłuszony i traci następną turę (bossowie często się otrząsają). Kosztuje dużo wytrzymałości.",
    "Stuns the foe (it skips 1/2/3 turns) and hits for 10/20/35.": "Ogłusza wroga (traci 1/2/3 tury) i zadaje 10/20/35.",
    "Freezes the foe solid: it skips 1/2/3 turns.": "Zamraża wroga na kość: traci 1/2/3 tury.",
    "Once a day: paralyze your foe for 3 turns and poison it for 25 damage.": "Raz dziennie: sparaliżuj wroga na 3 tury i zatruj go za 25 obrażeń.",
    "Stunned: skips its next turns": "Ogłuszony: traci następne tury",
    "Frozen: skips its next turns": "Zamrożony: traci następne tury",
  });
  I18N_EXTRA.pat.push(
    [/^(.+) is stunned — skips this turn$/, (m) => `${tr(m[1])} jest ogłuszony — traci tę turę`],
    [/^(.+) is frozen solid — skips this turn$/, (m) => `${tr(m[1])} zamarza — traci tę turę`],
    [/^The (.+) is still braced from the last stun and shrugs it off$/, (m) => `${tr(m[1])} wciąż jest czujny po ostatnim ogłuszeniu i otrząsa się`],
    [/^The (.+) shakes off the stun$/, (m) => `${tr(m[1])} otrząsa się z ogłuszenia`],
    [/^you're stunned \(you skip (\d+) turns?\)$/, (m) => `jesteś ogłuszony (tracisz ${m[1]} ${tury(m[1])})`],
    [/^(.+) is stunned \(skips (\d+) turns?\)$/, (m) => `${tr(m[1])} jest ogłuszony (traci ${m[2]} ${tury(m[2])})`],
    [/^(.+) keeps their footing$/, (m) => `${tr(m[1])} utrzymuje się na nogach`],
    [/^Stunned: skips this turn and (\d+) more$/, (m) => `Ogłuszony: traci tę turę i jeszcze ${m[1]}`],
    [/^Frozen: skips this turn and (\d+) more$/, (m) => `Zamrożony: traci tę turę i jeszcze ${m[1]}`],
    [/^Stunned: you skip your next (\d+) turns$/, (m) => `Ogłuszony: tracisz następne ${m[1]} ${tury(m[1])}`],
    [/^Stunned: skips the next (\d+) turns$/, (m) => `Ogłuszony: traci następne ${m[1]} ${tury(m[1])}`],
    [/^skips (\d+) turns$/, (m) => `traci ${m[1]} ${tury(m[1])}`],
    [/^Stunned: you skip your next (\d+) turns\.$/, (m) => `Ogłuszony: tracisz następne ${m[1]} ${tury(m[1])}.`],
    [/^Stunned: (.+) skips the next turn\.$/, (m) => `Ogłuszony: ${tr(m[1])} traci następną turę.`],
    [/^Stunned: (.+) skips the next (\d+) turns\.$/, (m) => `Ogłuszony: ${tr(m[1])} traci następne ${m[2]} ${tury(m[2])}.`],
    [/^Stunned: skips its next (\d+) turns, then is braced against stuns for a turn\.$/, (m) => `Ogłuszony: traci następne ${m[1]} ${tury(m[1])}, potem przez turę jest odporny na ogłuszenie.`],
    [/^Paralyzed: skips its next (\d+) turns, then thaws\.$/, (m) => `Sparaliżowany: traci następne ${m[1]} ${tury(m[1])}, potem taje.`],
    [/^It goes for the stunned one: (.+)$/, (m) => `Bije w ogłuszonego: ${m[1]}`],
  );
})();
