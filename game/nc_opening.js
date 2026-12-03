/* nc_opening.js: with the new campaign on, the escape and the opening line ("Before the Storm") stop talking about a
   DRAGON over Helgen. The campaign has no dragons until the endgame (CAMPAIGN2.md §1, §12.6): what tore the sky open
   over Helgen was the first demon gate, which Act I ("Ash on the Wind") picks up. Same rooms, same steps, same
   rewards; only the words change, in English and Polish. Switch off: nothing here runs. [firsthour]
   Loaded after intro.js, first30.js, i18n_intro.js and i18n_first30.js. */
(() => {
  const ON = () => { try { return typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(); } catch (e) { return false; } };
  if (!ON()) return;
  const SAY = {
    wake: ["Easy, easy. The roof came down on you when the sky tore open over the keep. I'm Torvar. The guards ran and the bandits are picking the place clean. We're getting out. Together.",
      "Spokojnie, spokojnie. Sufit spadł ci na głowę, kiedy niebo nad twierdzą pękło. Jestem Torvar. Straż uciekła, a bandyci czyszczą to miejsce do zera. Wydostajemy się stąd. Razem."],
    exit: ["Fresh air. Skyrim. Listen: the Jarl of Whiterun has to hear what came out of that sky. Go north. I'll find you on the road.",
      "Świeże powietrze. Skyrim. Słuchaj: jarl Białej Grani musi usłyszeć, co wyszło z tego nieba. Idź na północ. Znajdę cię na drodze."],
  };
  const PL = {};
  try {
    if (typeof INTRO !== "undefined" && Array.isArray(INTRO.BEATS)) for (const b of INTRO.BEATS) if (SAY[b.id]) { b.say = SAY[b.id][0]; PL[SAY[b.id][0]] = SAY[b.id][1]; }
  } catch (e) { /* the escape keeps its old words */ }
  const REVEAL = ["Next: tell the Jarl of Whiterun what tore the sky over Helgen.", "Dalej: powiedz jarlowi Białej Grani, co rozdarło niebo nad Helgen."];
  PL[REVEAL[0]] = REVEAL[1];
  /* the reveal card reads its line through T(): the old English key now gives the new words */
  PL["Next: warn the Jarl of Whiterun about the dragon."] = REVEAL[1];
  const STEPS = {
    "On to Whiterun": ["Torvar's parting words: the Jarl of Whiterun must hear what tore the sky over Helgen. Walk to Whiterun.",
      "Pożegnalne słowa Torvara: jarl Białej Grani musi usłyszeć, co rozdarło niebo nad Helgen. Idź do Białej Grani."],
    "The Jarl's Ear": ["Tell Jarl Balgruuf what came out of the sky over Helgen.", "Powiedz jarlowi Balgruufowi, co wyszło z nieba nad Helgen."],
    /* [qa] the farm's new name has no old Polish form to swap, so the Polish line kept "farmy Chillfurrow" (or the
       renamed English line found no Polish at all: "Jarl wants the bandit chief: Farma Zimnej Bruzdy gone") */
    "The Bandit Chief": ["The Jarl wants the bandit chief at Chillfurrow Farm gone. He winds up huge blows: guard when he does.",
      "Jarl chce się pozbyć herszta bandytów z Farmy Zimnej Bruzdy. Bierze potężne zamachy: kiedy to robi, zasłoń się.",
      "The Jarl wants the bandit chief at Coldfurrow Farm gone. He winds up huge blows: guard when he does."],
  };
  try {
    const L = typeof QUESTS !== "undefined" && QUESTS.L && QUESTS.L.opening;
    if (L && Array.isArray(L.stages)) {
      for (const st of L.stages) if (STEPS[st.title]) { st.text = STEPS[st.title][0]; PL[STEPS[st.title][0]] = STEPS[st.title][1]; if (STEPS[st.title][2]) PL[STEPS[st.title][2]] = STEPS[st.title][1]; }
      /* when the line ends, the old main quest (Bleak Falls) doesn't come next any more: the letter does */
      const then0 = L.then;
      if (typeof then0 === "function") L.then = (s, msgs) => {
        then0(s, msgs);
        for (let i = 0; i < msgs.length; i++) if (typeof msgs[i] === "string" && /Bleak Falls Barrow \(main quest\)/.test(msgs[i])) msgs[i] = msgs[i].replace(/ ?Next: Bleak Falls Barrow \(main quest\)\./, " Next: the sealed letter in your pack.");
      };
      PL["Next: the sealed letter in your pack."] = "Dalej: zapieczętowany list w twoim plecaku.";
    }
  } catch (e) { /* the opening keeps its old words */ }
  try { if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, PL); } catch (e) { /* English only */ }
  /* the reveal line is built from the old English key: make the English read right too */
  try {
    if (typeof INTRO !== "undefined" && typeof document !== "undefined") {
      const fix = () => { const q = document.querySelector("#ixreveal .ixr-q"); if (q && /dragon|smok/i.test(q.textContent)) q.textContent = REVEAL[typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? 1 : 0]; };
      new MutationObserver(() => { if (document.getElementById("ixreveal")) fix(); }).observe(document.body || document.documentElement, { childList: true });
    }
  } catch (e) { /* fine */ }
})();
