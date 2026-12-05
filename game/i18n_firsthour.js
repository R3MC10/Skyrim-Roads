/* i18n_firsthour.js: Polish for lines a new player meets in the first hour that were still half English (found by
   playing it through, branch claude/firsthour): the encounter card's danger line, weather notes in fights, the fight
   log header. Loaded before i18n.js (I18N_EXTRA.words / .pat). */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const W = {
    "Rain: fire spells 15% weaker, shock 15% stronger, arrows a little less sure.": "Deszcz: zaklęcia ognia słabsze o 15%, porażenia silniejsze o 15%, strzały trochę mniej pewne.",
    "Thunderstorm: shock spells 25% stronger and may call down lightning, fire 20% weaker, arrows less sure.": "Burza: zaklęcia porażenia silniejsze o 25% i mogą ściągnąć piorun, ogień słabszy o 20%, strzały mniej pewne.",
    "Fog: easier to stay hidden, but arrows miss more often.": "Mgła: łatwiej się ukryć, ale strzały częściej chybiają.",
    "Snow: frost spells 10% stronger. Cold without warm clothes.": "Śnieg: zaklęcia mrozu silniejsze o 10%. Bez ciepłych ubrań jest zimno.",
    "Blizzard: frost 20% stronger, fire weaker, arrows fly wild. Without warm clothes you start with less stamina and travel slower.": "Zamieć: mróz silniejszy o 20%, ogień słabszy, strzały latają na oślep. Bez ciepłych ubrań zaczynasz z mniejszą wytrzymałością i podróżujesz wolniej.",
    "Ash storm: fire burns 10% hotter, arrows miss more, and the ash saps stamina unless you're covered up.": "Burza popiołu: ogień pali o 10% mocniej, strzały częściej chybiają, a popiół wysysa wytrzymałość, jeśli nie masz czym się okryć.",
    "Jarl's Ear": "Ucho jarla", "You reached level 2.": "Masz poziom 2.",
    "Choose what grows, then spend your perk point on a skill you use.": "Wybierz, co rośnie, a potem wydaj punkt atutu na umiejętność, której używasz.",
    Fog: "Mgła", Rain: "Deszcz", Thunderstorm: "Burza", Snow: "Śnieg", Blizzard: "Zamieć", "Ash storm": "Burza popiołu", Clear: "Pogodnie", Cloudy: "Pochmurno",
  };
  W["[AI]"] = "[SI]";   // [prqa] the badge under the turn number in the fight log (the legend already says [SI])
  for (const [k, v] of Object.entries(W)) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v;
  /* the translator doesn't call itself from inside a pattern: look the pieces up here */
  const LEG = { "[AI] = Smart AI's move": "[SI] = ruch Sprytnej SI", "[n] = your rule fired · [AI] = Smart AI": "[n] = twoja reguła · [SI] = Sprytna SI", "[n] is the tactic rule that fired": "[n] to reguła taktyki, która zadziałała" };
  const T = (x) => { if (!x) return x; if (W[x]) return W[x]; if (LEG[x]) return LEG[x]; try { const n = typeof I18N !== "undefined" && I18N.name ? I18N.name("place", x, x) : x; return n || x; } catch (e) { return x; } };
  const DANGER = { Minor: "Drobne spotkanie", Dangerous: "Groźne spotkanie", Deadly: "Śmiertelne spotkanie" };
  I18N_EXTRA.pat.unshift(
    // the encounter card: "Minor encounter · Whiterun · night"
    [/^(Minor|Dangerous|Deadly) encounter · (.+?)( · night)?$/, (m) => `${DANGER[m[1]]} · ${T(m[2])}${m[3] ? " · noc" : ""}`],
    // the fight log header: "Fight log (2 turns) · [weather icon] Fog — [AI] = Smart AI's move"
    [/^Fight log \((\d+) turns?\)(?: · (\S+) (.+?))? — (.+)$/, (m) => `Przebieg walki (tury: ${m[1]})${m[3] ? ` · ${m[2]} ${T(m[3])}` : ""} — ${T(m[4])}`],
  );
})();
