/* nc_echoes.js: NCECHO, the story remembers what you chose. [OURS, new campaign, HIDDEN behind CAMPAIGN2]
   Owner: "choices remembered, NPCs react later; companions comment" (CAMPAIGN_SURVEY.md 19). The big talks that open each act
   (and a few later ones) get one short line, at their first node, that looks back at a choice you made earlier: how you
   dealt with the second Smiler (Act I), the hag matron and Morthal's vote (Act II), the Vigil ring and Torvar (Act II),
   the trial (Act IV). If the companion that choice touched walks with you, they say it instead.
   Each echo plays once per hero (S.nc2f["echo:<id>"]); at most one echo per talk. Lines come in English and natural
   Polish ({g:…|…} and -łeś → -łaś are finished for a woman hero by DIALOGUE2.L).
   Shape: { id, talk: dialogue2 talk id, need: (S) => bool, who?: {en,pl} (default: the talk's speaker), comp?: companion id
            (only when that companion follows you; listed first so they win), line: {en,pl} }. */
const NCECHO = (() => {
  const t = (en, pl) => ({ en, pl });
  const f = (S, k) => !!(S && S.nc2f && S.nc2f[k]);
  const ODALYS = t("Odalys", "Odalys"), TORVAR = t("Torvar", "Torvar"), BRENNA = t("Brenna", "Brenna");
  const LIST = [
    // Act II opens (Odalys, Whiterun): the second Smiler
    { id: "a2_eirik_soft", talk: "nc2_hand", need: (S) => f(S, "nc1_second_soft"),
      line: t("Before we start: Aldis came by the tower. He keeps a chair by the fire for his boy every night now. He says you told him to.", "Zanim zaczniemy: był u mnie Aldis. Co wieczór trzyma przy ogniu krzesło dla syna. Mówi, że to ty mu kazałeś.") },
    { id: "a2_eirik_hard", talk: "nc2_hand", need: (S) => f(S, "nc1_second_hard"),
      line: t("Before we start: Eirik is home. He jumps at loud voices now, but he's home. Whatever you shouted at that thing, it worked.", "Zanim zaczniemy: Eirik jest w domu. Podskakuje na każdy głośniejszy głos, ale jest w domu. Cokolwiek wykrzyczałeś do tego czegoś, zadziałało.") },
    // Act III opens (Torvar, Riften): the ring he wears, and Brenna's door
    { id: "a3_brenna_door", talk: "nc3_torvar", comp: "nc_brenna", who: BRENNA, need: (S) => f(S, "nc2_brenna_green"),
      line: t("Eight years I thought I held that door wrong. Somebody opened it for me. If it was his Vigil, I want to look him in the eye first.", "Osiem lat myślałam, że źle trzymałam te drzwi. Ktoś mi je otworzył. Jeśli to było jego Czuwanie, chcę mu najpierw spojrzeć w oczy.") },
    { id: "a3_torvar_cold", talk: "nc3_torvar", need: (S) => f(S, "nc2_torvar_cold"),
      line: t("Last time you told me to get out before you forgot I'd helped you. I didn't get far. Turns out there's nowhere far enough.", "Ostatnio kazałeś mi się wynosić, zanim zapomnisz, że ci pomogłem. Daleko nie zaszedłem. Okazuje się, że nie ma dość daleko.") },
    { id: "a3_morthal_exposed", talk: "nc3_torvar", need: (S) => f(S, "nc2_morthal_exposed"),
      line: t("You're the one who caught a shadow wearing the wrong hat in Morthal. The Vigil wrote that down. So did I.", "To ty w Morthalu złapałeś cień w nie swoim kapeluszu. Czuwanie to zapisało. Ja też.") },
    { id: "a3_morthal_gold", talk: "nc3_torvar", need: (S) => f(S, "nc2_morthal_gold"),
      line: t("You bought Morthal's vote. Don't look at me like that, everyone knows. The Vigil liked it. That should worry you.", "Kupiłeś głos Morthalu. Nie patrz tak, wszyscy wiedzą. Czuwaniu się to spodobało. To powinno cię martwić.") },
    // Act IV opens (Odalys's tower): Captain Eirik, the hag matron
    { id: "a4_matron_deal", talk: "nc4_odalys", need: (S) => f(S, "nc2_matron_deal"),
      line: t("The hag matron sends her regards. In hagraven, that's a dead crow on my windowsill every morning. You made a deal with her, didn't you? She's keeping count.", "Matrona sabatu przesyła pozdrowienia. Po wiedźmiemu to martwa wrona na moim parapecie co rano. Dobiłeś z nią targu, prawda? Ona liczy.") },
    { id: "a4_matron_no", talk: "nc4_odalys", need: (S) => f(S, "nc2_matron_no"),
      line: t("The hag matron has started leaving dead crows on my windowsill. I think she's still sulking that you turned her down.", "Matrona sabatu zaczęła zostawiać mi na parapecie martwe wrony. Chyba wciąż się dąsa, że jej odmówiłeś.") },
    { id: "a4_father", talk: "nc4_odalys", comp: "nc_torvar", who: TORVAR, need: (S) => f(S, "nc3_father_spared"),
      line: t("My father's alive because you fought with your hands tied. I haven't said thank you. I'm not going to. Just... I sharpened your knives.", "Mój ojciec żyje, bo walczyłeś ze związanymi rękami. Nie podziękowałem. Nie zamierzam. Tylko... naostrzyłem ci noże.") },
    { id: "a4_father_od", talk: "nc4_odalys", need: (S) => f(S, "nc3_father_spared"),
      line: t("Torvar's father is alive because of you. Torvar hasn't thanked you and he won't. He's been sharpening your knives instead. That's Torvar for thank you.", "Ojciec Torvara żyje dzięki tobie. Torvar ci nie podziękował i nie podziękuje. Za to ostrzy ci noże. W języku Torvara to znaczy dziękuję.") },
    // Act V opens (Odalys): the trial
    { id: "a5_vote", talk: "nc5_odalys", need: (S) => f(S, "nc4_eirik_vote"),
      line: t("Captain Eirik voted for Torvar at the trial, against his own order. A man you spared under the Under-Moon. Debts go both ways, it seems.", "Kapitan Eirik głosował na sądzie za Torvarem, wbrew własnemu zakonowi. Człowiek, którego {g:oszczędziłeś|oszczędziłaś} pod Podksiężycem. Długi, jak widać, działają w obie strony.") },
    // Act VI opens (the council): who sent banners, and why
    { id: "a6_morthal_exposed", talk: "nc6_council", need: (S) => f(S, "nc2_morthal_exposed"),
      line: t("Morthal sent every spear it has. Their Jarl says she owes a Thane who checks people's shadows.", "Morthal przysłał każdą włócznię, jaką ma. Ich jarlini mówi, że ma dług u Tana, który sprawdza ludziom cienie.") },
    { id: "a6_morthal_words", talk: "nc6_council", need: (S) => f(S, "nc2_morthal_words"),
      line: t("Morthal sent its spears. Their council says you talked them into something once already, and it turned out fine.", "Morthal przysłał włócznie. Ich rada mówi, że już raz ich do czegoś {g:namówiłeś|namówiłaś} i dobrze na tym wyszli.") },
    { id: "a6_morthal_gold", talk: "nc6_council", need: (S) => f(S, "nc2_morthal_gold"),
      line: t("Morthal sent spears. And a bill. Apparently that's how you do business with them now.", "Morthal przysłał włócznie. I rachunek. Najwyraźniej tak się z nimi teraz robi interesy.") },
    { id: "a6_matron", talk: "nc6_council", need: (S) => f(S, "nc2_matron_deal"),
      line: t("Even the coven is coming. The matron says your deal still stands, and she'd like you alive to pay it.", "Nawet sabat przychodzi. Matrona mówi, że wasza umowa wciąż obowiązuje i woli, żebyś {g:żył|żyła}, kiedy przyjdzie zapłacić.") },
  ];
  const BY = {}; for (const e of LIST) BY[e.id] = e;
  const on = (S) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S);
  const L = (x) => (typeof DIALOGUE2 !== "undefined" && DIALOGUE2.L ? DIALOGUE2.L(x) : x && x.en);
  const compName = (id) => { try { const c = typeof COMPANIONS !== "undefined" && COMPANIONS.comp(id); return c ? L(c.short || c.name) : null; } catch (e) { return null; } };
  /* the echo this talk would play now (or null): a companion's own line first, then the speaker's */
  function pick(S, talkId) {
    if (!S || !on(S)) return null;
    const fid = S.follower && S.follower.id;
    const cand = LIST.filter((e) => e.talk === talkId && !f(S, "echo:" + e.id) && (!e.comp || e.comp === fid) && (() => { try { return e.need(S); } catch (x) { return false; } })());
    return cand.find((e) => e.comp) || cand[0] || null;
  }
  function provider(S, talk, node, sess) {
    if (!talk || !sess || sess.echo || sess.n > 0) return [];
    const start = typeof talk.start === "function" ? null : talk.start;
    if (start && sess.node !== start) return [];
    const e = pick(S, talk.id); if (!e) return [];
    sess.echo = e.id;
    (S.nc2f = S.nc2f || {})["echo:" + e.id] = 1;
    const who = e.comp ? compName(e.comp) || L(e.who) : L(e.who || (talk.who && talk.who.name)) || "";
    return [{ who, line: L(e.line) }];
  }
  if (typeof DIALOGUE2 !== "undefined" && DIALOGUE2.interject) DIALOGUE2.interject(provider);
  return { LIST, BY, pick, provider };
})();
if (typeof module !== "undefined") module.exports = NCECHO;
