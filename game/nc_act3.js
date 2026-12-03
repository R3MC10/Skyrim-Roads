/* nc_act3.js: ACT III of the new campaign, "Below" (CAMPAIGN2.md §6.4), and the MIDPOINT. [OURS] Hidden behind CAMPAIGN2.
   One main path, 15 stages: Torvar refuses his order and shows you the Vigil's Stair (the Vigil's knives come for you both),
   the Deepvault (wow: a cavern bigger than a hold), the Falmer who remember "the Warm One", Blanks scraping their murals,
   the Dwemer Ledger (the Dwemer vanished paying a debt to Morrowane), Torvar's father and the Vigil's guard below, the warm
   stones to the Hearth Under the World, Nhal's Blanks parting for you, the last Warden (Haldor the Unsleeping, boss), and
   the MIDPOINT: Haldor speaks the name Hjarta; you are her Ember; the letter was hers; the Quiet heard.
   After the midpoint: relight the first hearth (the Remembering begins, NCREM), and the act end: every Blank in the north
   turns its face toward you.
   Starts when Act II ends (nc_act2's last stage starts "nc_act3").
   Built on nc_story.js (NCQ), talks through dialogue2.js, scenes through scenes.js, bosses through nc_bossphases.js,
   the Deepvault through nc_regions.js (NCREG.unlock "deepvault"), the midpoint through nc_remember.js / nc_ember.js.
   Flags other content reads: nc3_torvar_with (Torvar can join), nc3_veyla (Veyla can join), nc3_ledger (Dwemer Ledger read),
   nc3_father_spared, nc3_haldor_won, midpoint (CAMPAIGN2 midpoint: NCREM opens, Ember wakes), nc3_first_hearth,
   nc_act3_done. */
(() => {
  const t = NCQ.t;
  const F = NCQ.foe;
  const TORVAR = t("Torvar Ashring", "Torvar Popielny Pierścień"), VEYLA = t("Veyla of the Deep", "Veyla z Głębin");
  const R = (id, def) => { if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.register(id, def); };
  const who = (name, title, comp) => ({ name, title, comp });
  const end = (en, pl, extra = {}) => ({ text: t(en, pl), end: true, ...extra });
  const pl = () => typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl";

  // ---------------------------------------------------------------- the last Warden: a boss with the cold of the hearth
  if (typeof NCBOSS !== "undefined" && NCBOSS.def) {
    try {
      NCBOSS.def("ncb_haldor", { ep: ["Last Warden of the Hearthpact"], th: [0.66, 0.33], tele: [["slam"], ["slam", "stillfall"], ["stillfall", "sweep"]],
        ph: [null,
          { fx: ["adds"], say: "{0} calls the frozen Wardens up out of the floor", add: "Frozen Wardens", adds: 2, party: ["enrageTimer"] },
          { fx: ["stillness", "arena"], say: "{0} pulls the cold of the hearth around him like a cloak", hz: "The cold of the dead hearth", el: "frost", arena: "stilledsea", party: ["hush"] }] });
    } catch (e) { /* the fight still works as a plain elite */ }
  }

  // ---------------------------------------------------------------- foes
  const FOES = {
    knives: F(t("The Vigil's Knives", "Noże Czuwania"), 320, 21, ["humanoid"], {
      text: t("Three grey hoods step out of the stairwell. They nod to Torvar like old friends, and draw.", "Z klatki schodowej wychodzą trzy szare kaptury. Kiwają Torvarowi głowami jak starzy znajomi i dobywają broni.") }),
    blanks: F(t("Blanks at the Painted Hollow", "Bezimienni w Malowanej Grocie"), 380, 23, ["demon", "humanoid"], { hollow: "blank",
      text: t("Figures with no faces scrape at the cave walls with their fingernails. Where they scrape, the paintings go white.", "Postacie bez twarzy drapią ściany jaskini paznokciami. Tam, gdzie drapią, malunki bieleją.") }),
    warden: F(t("The Debt-Warden", "Strażnik Długu"), 270, 19, ["construct", "machine", "elite"], {
      text: t("A Dwemer guardian the size of a cart, a ledger chained to its chest. Its one eye reads you like a sum.", "Dwemerski strażnik wielkości wozu, z księgą przykutą do piersi. Jego jedno oko czyta cię jak rachunek.") }),
    vigil: F(t("Captain Eirik's Guard", "Straż kapitana Eirika"), 320, 21, ["humanoid", "mage"], {
      text: t("Grey hoods in a ring under the false moon. In the middle, an old man with Torvar's ears, notch and all.", "Szare kaptury w kręgu pod fałszywym księżycem. Pośrodku stary człowiek z uszami Torvara, z nacięciem i wszystkim.") }),
    silence: F(t("The Silence at the Hearth", "Cisza przy palenisku"), 420, 24, ["demon", "humanoid"], { hollow: "eraser",
      text: t("Blanks stand in rows around the great hearth like mourners. They part to let you through. Then they close behind you.", "Bezimienni stoją rzędami wokół wielkiego paleniska jak żałobnicy. Rozstępują się, żeby cię przepuścić. Potem zamykają się za tobą.") }),
    haldor: F(t("Haldor the Unsleeping", "Haldor Bezsenny"), 520, 27, ["humanoid", "elite"], { hollow: "stillwraith", boss: true, bossProf: "ncb_haldor", epithet: "Last Warden of the Hearthpact",
      text: t("An old man in frost-bound mail sits on the edge of a cold hearth the size of a square. He hasn't slept in twelve hundred years. \"No,\" he says. \"Not you. Not yet.\"", "Stary człowiek w kolczudze skutej szronem siedzi na skraju zimnego paleniska wielkości placu. Nie spał od tysiąca dwustu lat. „Nie” — mówi. — „Nie ty. Jeszcze nie.”") }),
  };

  // ---------------------------------------------------------------- rewards
  if (typeof D !== "undefined") Object.assign(D.ITEMS, {
    nc_haldor_key: { name: "Haldor's Hearth-Key", slot: "weapon", hands: 2, skill: "Two-Handed", damage: 26, weight: 20, value: 2600, unique: true,
      desc: "A Warden's poker the length of a spear. It held the hearth's last embers in place for twelve centuries. It's still warm at the tip.",
      enchant: { effect: "fire", magnitude: 14, max_magnitude: 30, base_cost: 14, capacity: 1800 } },
    nc_dwemer_ledger: { name: "The Dwemer Ledger", slot: "misc", weight: 4, value: 0, noTrade: true, quest: true, desc: "Bronze pages. A contract with Morrowane, Keeper of the Thousand Debts. The last line: Paid in full. Tell the Warm One we are sorry." },
    nc_hearth_ember: { name: "An Ember That Doesn't Burn", slot: "misc", weight: 0, value: 0, noTrade: true, quest: true, desc: "From the Hearth Under the World. It sits in your palm like a held breath. It knows your name." },
  });
  if (typeof TRINKETS !== "undefined") {
    TRINKETS.define({ id: "tk_nc_wardens_coal", name: "Artifact: The Warden's Last Coal", cat: "artifact", owner: "hjarta", value: 3200,
      desc: "Haldor kept it alive under his tongue for twelve hundred years. Now it keeps you. When you are cold, it is warm.",
      pfx: [["ember", 0.1, {}]], on: [{ ev: "turn", if: { hpBelow: 40 }, ch: 0.5, do: { healPct: 0.06 }, say: "the coal glows in your hand" }, { ev: "kill", do: { sp: 6 }, say: "the coal brightens" }] });
  }
  if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, {
    "Haldor's Hearth-Key": "Klucz Paleniska Haldora", "A Warden's poker the length of a spear. It held the hearth's last embers in place for twelve centuries. It's still warm at the tip.": "Pogrzebacz Strażnika długi jak włócznia. Przez dwanaście wieków trzymał na miejscu ostatnie żarzące się węgle paleniska. Na końcu wciąż jest ciepły.",
    "The Dwemer Ledger": "Dwemerska księga", "Bronze pages. A contract with Morrowane, Keeper of the Thousand Debts. The last line: Paid in full. Tell the Warm One we are sorry.": "Brązowe karty. Umowa z Morrowane, Strażnikiem Tysiąca Długów. Ostatnia linijka: Spłacone w całości. Powiedzcie Ciepłej, że nam przykro.",
    "An Ember That Doesn't Burn": "Żar, który nie parzy", "From the Hearth Under the World. It sits in your palm like a held breath. It knows your name.": "Z Paleniska pod Światem. Leży na dłoni jak wstrzymany oddech. Zna twoje imię.",
    "Artifact: The Warden's Last Coal": "Artefakt: Ostatni węgielek Strażnika", "Haldor kept it alive under his tongue for twelve hundred years. Now it keeps you. When you are cold, it is warm.": "Haldor przez tysiąc dwieście lat trzymał go żywego pod językiem. Teraz to on trzyma ciebie. Kiedy ci zimno, on jest ciepły.",
    "the coal glows in your hand": "węgielek żarzy się w dłoni", "the coal brightens": "węgielek się rozjaśnia",
    "Frozen Wardens": "Zamarznięci Strażnicy", "Last Warden of the Hearthpact": "Ostatni Strażnik Paktu Ogniska", "The cold of the dead hearth": "Chłód martwego paleniska",
    "{0} calls the frozen Wardens up out of the floor": "{0} wywołuje zamarzniętych Strażników spod posadzki", "{0} pulls the cold of the hearth around him like a cloak": "{0} owija się chłodem paleniska jak płaszczem",
  });

  // ---------------------------------------------------------------- scenes (scenes.js shape)
  const SC = (def) => SCENEHOOK.define({ nc2: true, resume: true, ...def });
  SC({ id: "nc3_open", title: t("Below", "W głębi"), mood: "night", shots: [
    { kind: "still", art: "nc3-riften-night", paint: "night", pan: "in", what: "Riften at night from the canal, a broad Nord with a notched ear sitting alone on the dock steps, an iron ring on the step beside him",
      lines: [t("Torvar has taken his ring off. It sits on the step beside him like something that bit him.", "Torvar zdjął pierścień. Leży na stopniu obok niego jak coś, co go ugryzło."),
        t("\"They've given me an order,\" he says, without looking up. \"I'm not going to follow it. I'd like you to know that first.\"", "„Dostałem rozkaz” — mówi, nie podnosząc wzroku. — „Nie wykonam go. Chcę, żeby to było jasne od razu.”")] },
    { kind: "card", title: t("Act III: Below", "Akt III: W głębi"), text: t("Under the north there is another north. Something in it is still warm.", "Pod północą jest druga północ. Coś w niej wciąż jest ciepłe.") },
  ] });
  SC({ id: "nc3_first_sight", title: t("First Sight", "Pierwszy widok"), mood: "dungeon", shots: [
    { kind: "still", art: "nc3-first-sight", paint: "cave", pan: "out", sfx: "page", what: "The Deepvault seen from the bottom of the Vigil's Stair: a cavern bigger than a hold, rivers of light, pillars like mountains, a Falmer city on a giant glowing mushroom far away",
      lines: [t("The stair ends. The roof goes up and up and doesn't stop. Somewhere far off, a river made of light is running uphill.", "Schody się kończą. Sklepienie wznosi się coraz wyżej i nie ma końca. Gdzieś daleko rzeka ze światła płynie pod górę."),
        t("Torvar takes his helmet off, the way people do in temples.", "Torvar zdejmuje hełm, jak ludzie w świątyniach.")] },
    { kind: "card", title: t("The Deepvault", "Głębiny"), text: t("The forgotten below", "Zapomniane w dole") },
  ] });
  SC({ id: "nc3_mural", title: t("The Warm One", "Ciepła"), mood: "dungeon", shots: [
    { kind: "still", art: "nc3-falmer-mural", paint: "cave", pan: "left", what: "A Falmer cave wall covered in finger-paintings in glowing pigment; in the centre a woman by a fire, her face scraped away long ago and repainted again and again in warm colours by blind hands",
      lines: [t("A woman by a fire. Someone scraped her face away, long ago. Someone else painted it back. Then again. Then again.", "Kobieta przy ogniu. Ktoś dawno temu zeskrobał jej twarz. Ktoś inny namalował ją z powrotem. I znowu. I znowu."),
        t("The paint under your fingers is still warm.", "Farba pod palcami jest wciąż ciepła.")] },
  ] });
  SC({ id: "nc3_hearth", title: t("The Hearth Under the World", "Palenisko pod Światem"), mood: "dungeon", shots: [
    { kind: "still", art: "nc3-hearth", paint: "cave", pan: "in", what: "A cold stone hearth the size of a city square at the very bottom of the Deepvault, ash knee-deep, rows of faceless Blanks standing around it like mourners, one old man in frost-bound mail sitting on its edge",
      lines: [t("At the bottom of everything: a hearth the size of a market square. The ash in it is knee-deep and cold.", "Na dnie wszystkiego: palenisko wielkości rynku. Popiół sięga kolan i jest zimny."),
        t("An old man sits on its edge with a poker across his knees, the way a guard sits at a door nobody has knocked on for a long time.", "Na jego skraju siedzi stary człowiek z pogrzebaczem na kolanach, jak strażnik przy drzwiach, do których od dawna nikt nie pukał.")] },
  ] });
  SC({ id: "nc3_name", title: t("The Name", "Imię"), mood: "night", shots: [
    { kind: "rig", paint: "fire", ground: 0.86, actors: [{ who: "party", x: 0.3 }, { who: "npc", name: t("Haldor", "Haldor"), x: 0.66, flip: true, pose: "down" }],
      lines: [t("Haldor is dying, and it's a relief to him. He reaches up and puts one cold finger on your chest.", "Haldor umiera i przynosi mu to ulgę. Unosi rękę i kładzie ci zimny palec na piersi."),
        t("\"Hjarta,\" he says. Just that. A name, said out loud by a fire, for the first time in twelve hundred years.", "„Hjarta” — mówi. Tylko tyle. Imię wypowiedziane na głos przy ogniu, pierwszy raz od tysiąca dwustu lat.")] },
    { kind: "still", art: "nc3-hjarta", paint: "dawn", pan: "in", sfx: "page", what: "A vision: a woman made of hearth-light standing in the cold hearth, not fire but warmth, every face in the north reflected in her, reaching out to the hero",
      lines: [t("The hearth answers. Not with fire: with warmth. Your hands catch it and don't burn.", "Palenisko odpowiada. Nie ogniem: ciepłem. Twoje dłonie je łapią i się nie parzą."),
        t("A woman made of hearth-light stands in the ash. \"Hello, little spark,\" she says. \"I wrote you a letter.\"", "W popiele stoi kobieta zrobiona z blasku paleniska. „Witaj, mała iskro” — mówi. — „Napisałam do ciebie list.”"),
        t("She is Hjarta, the First Hearth, the warmth that holds a home together. The north forgot her on purpose. To hide her, the Ash Vigil burned her name out of every book.", "To Hjarta, Pierwsze Ognisko, ciepło, które trzyma dom w całości. Północ zapomniała o niej celowo. Żeby ją ukryć, Popielne Czuwanie wypaliło jej imię z każdej księgi."),
        t("As she faded, she put the last spark of herself into someone born with no past, so no Prince could read it out of their memory.", "Gasnąc, włożyła ostatnią iskrę siebie w kogoś, kto urodził się bez przeszłości, żeby żaden Książę nie mógł jej wyczytać z pamięci."),
        t("Your missing past isn't missing. You never had one. You are her Ember.", "Twoja przeszłość nie zaginęła. Nigdy jej nie było. Jesteś jej Żarzewiem.")] },
    { kind: "card", title: t("The Ember", "Żarzewie"), text: t("You remembered her name. Something else heard it too.", "Jej imię wróciło. Usłyszało je też coś innego.") },
  ] });
  SC({ id: "nc3_white", title: t("The Quiet Heard", "Cisza usłyszała"), mood: "night", shots: [
    { kind: "map", cam: [{ at: 0, x: 0.5, y: 0.5, z: 1.4 }, { at: 3600, x: 0.5, y: 0.5, z: 1.0 }], land: true,
      fx: [{ type: "tint", color: "220,224,232", a: [0, 0.22], t0: 0, t1: 3600 },
        { type: "patches", color: "245,246,250", at: [[0.24, 0.36], [0.44, 0.62], [0.62, 0.3], [0.78, 0.7], [0.36, 0.8], [0.12, 0.52]], r: [0.01, 0.045], t0: 500, t1: 3400 }],
      lines: [t("Far above, across the whole north, white patches open on the map, like frost on a window. Places lose their names.", "Wysoko w górze, na całej północy, na mapie otwierają się białe plamy, jak szron na szybie. Miejsca tracą nazwy."),
        t("Every Blank in Skyrim stops what it's doing and turns its blank face toward the ground. Toward you.", "Każdy Bezimienny w Skyrim przestaje robić to, co robi, i odwraca pustą twarz ku ziemi. Ku tobie.")] },
  ] });
  SC({ id: "nc3_end", title: t("End of Act III", "Koniec aktu III"), mood: "night", shots: [
    { kind: "rig", paint: "fire", ground: 0.86, actors: [{ who: "party", x: 0.26 }, { who: "npc", name: t("Torvar", "Torvar"), x: 0.58 }, { who: "npc", name: t("Veyla", "Veyla"), x: 0.78, flip: true }],
      lines: [t("A village hearth catches. Somebody in a doorway says a name out loud and doesn't know why. The white patch over the next hill shrinks, a little.", "Wiejskie palenisko łapie ogień. Ktoś w drzwiach wypowiada na głos imię i sam nie wie czemu. Biała plama nad następnym wzgórzem trochę się kurczy."),
        t("\"Then that's the work,\" Veyla says. \"Make them remember her. Every mural, every song, every fire. Faster than he can eat.\"", "„To jest robota” — mówi Veyla. — „Sprawić, żeby o niej pamiętali. Każdy malunek, każda pieśń, każdy ogień. Szybciej, niż on zdąży zjeść.”")] },
    { kind: "card", title: t("End of Act III: Below", "Koniec aktu III: W głębi"), text: t("You are the Ember. Nhal, the Quiet That Eats, knows where you are.", "Jesteś Żarzewiem. Nhal, Cisza, Która Pożera, wie, gdzie jesteś.") },
  ] });

  // ---------------------------------------------------------------- talks
  // 0 · Torvar's silence
  R("nc3_torvar", { who: who(TORVAR, t("Ash Vigil watcher", "obserwator Popielnego Czuwania")), party: true, tags: ["story", "kind"], start: "a", nodes: {
    a: { say: t("The order is simple. If you go below, I kill you. I've had it for three years. I've been watching you since Helgen, and I've decided I'd rather not.", "Rozkaz jest prosty. Jeśli zejdziesz na dół, mam cię zabić. Mam go od trzech lat. Pilnuję cię od Helgen i postanowiłem, że wolę nie."), opts: [
      { text: t("Below where?", "Na dół, czyli gdzie?"), go: "below" },
      { text: t("[Speech] Why did they want me watched?", "[Retoryka] Czemu kazali mnie pilnować?"), check: { skill: "Speech", dc: 40 }, ok: "why", fail: "below" } ] },
    why: { say: t("They never told me. Only that you were \"the one with no page\", and that if you ever found the stair, everything the Vigil did for a thousand years would be for nothing.", "Nigdy mi nie powiedzieli. Tylko tyle, że jesteś „tym bez strony” i że jeśli kiedyś znajdziesz schody, wszystko, co Czuwanie robiło przez tysiąc lat, pójdzie na marne."), do: [{ flag: "nc3_no_page" }], opts: [{ text: t("Which stair?", "Jakie schody?"), go: "below" }] },
    below: { say: t("Under Riften there's a stair that goes down further than the Ratway, further than anything. The Vigil guards the top. I have a key.", "Pod Pękniną są schody, które schodzą niżej niż Rynsztokowe Przejścia, niżej niż cokolwiek. Czuwanie pilnuje góry. Mam klucz."), opts: [
      end("Show me.", "Pokaż.", { do: [{ flag: "nc3_torvar" }, { flag: "nc3_torvar_with" }] }),
      end("And when they find out you lied?", "A kiedy się dowiedzą, że {m:kłamałeś}?", { do: [{ flag: "nc3_torvar" }, { flag: "nc3_torvar_with" }, { flag: "nc3_torvar_worry" }] }) ] },
  } });
  // 2 · Vigil's Landing: the empty outpost
  R("nc3_landing", { who: who(t("Asgerd Lamp-Keeper", "Asgerd Strażniczka Lamp"), t("last keeper at Vigil's Landing", "ostatnia strażniczka Przystani Czuwania")), party: true, tags: ["story", "careful"], start: "a", nodes: {
    a: { say: t("Torvar? You're supposed to be up top. And who's this? ...Oh. Oh, no. It's the one with no page.", "Torvar? {m:Miałeś} być na górze. A to kto? ...O. O nie. To ten bez strony."), opts: [
      { text: t("Where is everyone?", "Gdzie są wszyscy?"), go: "where" },
      { text: t("[Intimidate] Step aside, lamp-keeper.", "[Zastraszanie] Zejdź z drogi, strażniczko lamp."), check: { skill: "Speech", dc: 35, kind: "intimidate" }, ok: "aside", fail: "where" } ] },
    aside: { say: t("She steps aside so fast she knocks over a lamp. \"I wasn't going to stop you. Nobody could stop anything down here anymore.\"", "Usuwa się tak szybko, że przewraca lampę. „Nie zamierzałam cię zatrzymywać. Tu na dole nikt już niczego nie zatrzyma.”"), opts: [{ text: t("Where is everyone?", "Gdzie są wszyscy?"), go: "where" }] },
    where: { say: t("Gone down to the hearth, months ago. Captain Eirik took them. They said the cold was getting into the Warden, and he'd started talking. Nobody came back up.", "Zeszli do paleniska, kilka miesięcy temu. Zabrał ich kapitan Eirik. Mówili, że chłód wchodzi w Strażnika i że zaczął mówić. Nikt nie wrócił."), opts: [
      { text: t("Captain Eirik?", "Kapitan Eirik?"), go: "eirik" } ] },
    eirik: { say: t("She glances at Torvar. Torvar looks at his boots. \"My father,\" he says. \"Of course it's my father.\"", "Zerka na Torvara. Torvar patrzy na swoje buty. „Mój ojciec” — mówi. — „Oczywiście, że mój ojciec.”"), opts: [
      end("Then we go down.", "To schodzimy.", { do: [{ flag: "nc3_landing" }] }) ] },
  } });
  // 3 · the Falmer who remember
  R("nc3_veyla", { who: who(VEYLA, t("Falmer seer of the Painted Hollow", "wieszczka Mroczniaków z Malowanej Groty")), party: true, tags: ["story", "pious"], start: "a", nodes: {
    a: { say: t("You smell of snow and of being looked at. Surface people. You've come about the Warm One. Everyone who comes this far comes about her, in the end.", "Pachniesz śniegiem i tym, że ktoś na ciebie patrzy. Ludzie z powierzchni. Przyszliście w sprawie Ciepłej. Każdy, kto zachodzi tak daleko, w końcu przychodzi w jej sprawie."), opts: [
      { text: t("Who is the Warm One?", "Kim jest Ciepła?"), go: "who" },
      { text: t("[Restoration] Let me touch the mural.", "[Przywracanie] Pozwól mi dotknąć malunku."), check: { skill: "Restoration", dc: 35 }, ok: "touch", fail: "who" } ] },
    touch: { say: t("The paint is warm under your fingers, like skin. Veyla tilts her head. \"She likes you. She doesn't like everyone. She didn't like the Dwemer.\"", "Farba jest ciepła pod palcami, jak skóra. Veyla przekrzywia głowę. „Lubi cię. Nie każdego lubi. Dwemerów nie lubiła.”"), do: [{ flag: "nc3_touched_mural" }, { loyal: ["nc_veyla", 5] }], opts: [{ text: t("Who is she?", "Kim ona jest?"), go: "who" }] },
    who: { say: t("We don't know her name. Nobody does. Somebody took it. But we never forgot her, because nobody up there ever thought about us at all. You can't make a people forget something if you've already forgotten the people.", "Nie znamy jej imienia. Nikt nie zna. Ktoś je zabrał. Ale my nigdy o niej nie zapomnieliśmy, bo nikt tam na górze w ogóle o nas nie myślał. Nie da się sprawić, żeby lud o czymś zapomniał, jeśli wcześniej zapomniało się o tym ludzie."), opts: [
      { text: t("Something is scraping your murals.", "Coś zdrapuje wasze malunki."), go: "blanks" } ] },
    blanks: { say: t("The faceless ones. They came last month. Every night another wall goes white. We paint, they scrape. We are blind; we paint by heart. They are blank; they scrape by hunger.", "Ci bez twarzy. Przyszli w zeszłym miesiącu. Co noc kolejna ściana bieleje. My malujemy, oni zdrapują. Jesteśmy ślepi; malujemy na pamięć. Oni są puści; zdrapują z głodu."), opts: [
      end("We'll stop them.", "Powstrzymamy ich.", { do: [{ flag: "nc3_veyla" }] }) ] },
  } });
  // 6 · the Dwemer Ledger
  R("nc3_ledger", { who: who(t("The Dwemer Ledger", "Dwemerska księga"), t("Glowsteel Seam", "Żyła Jaśniostali")), party: true, tags: ["story", "daedra"], start: "a", nodes: {
    a: { say: t("Bronze pages, chained to the broken guardian. Dwemer script, and under it, in ink that moves when you aren't looking, a second hand you've seen before: the Counting House's.", "Brązowe karty, przykute do rozbitego strażnika. Pismo dwemerskie, a pod nim, atramentem, który się porusza, kiedy nie patrzysz, i drugie, które już znasz: pismo Domu Rachunków."), opts: [
      { text: t("Read the top.", "Przeczytaj górę."), go: "top" },
      { text: t("[Enchanting] Read the moving ink.", "[Zaklinanie] Przeczytaj ruchomy atrament."), check: { skill: "Enchanting", dc: 40 }, ok: "ink", fail: "top" } ] },
    ink: { say: t("The moving ink is a clause: \"Collateral: the warmth beneath. To be collected later, from whoever carries it.\" The ink stops moving while you read it, as if embarrassed.", "Ruchomy atrament to klauzula: „Zabezpieczenie: ciepło pod spodem. Do pobrania później, od tego, kto je nosi.” Atrament przestaje się ruszać, gdy go czytasz, jakby się zawstydził."), do: [{ flag: "nc3_collateral" }], opts: [{ text: t("Read the top.", "Przeczytaj górę."), go: "top" }] },
    top: { say: t("A contract between the Dwemer and Morrowane, Keeper of the Thousand Debts. They asked for the secret of making things that never stop. The price was themselves.", "Umowa między Dwemerami a Morrowane, Strażnikiem Tysiąca Długów. Prosili o tajemnicę tworzenia rzeczy, które nigdy się nie zatrzymują. Ceną byli oni sami."), opts: [
      { text: t("And the last line?", "A ostatnia linijka?"), go: "last" } ] },
    last: { say: t("In a small Dwemer hand, cramped at the bottom of the page: \"Paid in full. Tell the Warm One we are sorry.\"", "Drobnym dwemerskim pismem, ściśniętym na dole strony: „Spłacone w całości. Powiedzcie Ciepłej, że nam przykro.”"), opts: [
      end("Take the ledger.", "Weź księgę.", { do: [{ flag: "nc3_ledger" }, { item: "nc_dwemer_ledger" }] }) ] },
  } });
  // 7 · Torvar's father
  R("nc3_father", { who: who(t("Captain Eirik Ashring", "kapitan Eirik Popielny Pierścień"), t("Ash Vigil, the Under-Moon", "Popielne Czuwanie, Podksiężyc")), party: true, tags: ["story", "war"], start: "a", nodes: {
    a: { say: t("Torvar. You had one order. And you've brought it all the way down here, to the one place it must never be.", "Torvar. {m:Miałeś} jeden rozkaz. A {m:przyprowadziłeś} to aż tutaj, w jedyne miejsce, gdzie nigdy nie może się znaleźć."), opts: [
      { text: t("I'm standing right here.", "Stoję tutaj."), go: "it" },
      { text: t("[Speech] What happens if I reach the hearth?", "[Retoryka] Co się stanie, jeśli dojdę do paleniska?"), check: { skill: "Speech", dc: 45 }, ok: "truth", fail: "it" } ] },
    truth: { say: t("\"Then you'll learn a name, and something that has been looking for that name for twelve hundred years will hear you learn it.\" He says it quietly, like a prayer he doesn't like.", "„Wtedy poznasz imię, a coś, co szuka tego imienia od tysiąca dwustu lat, usłyszy, jak je poznajesz.” Mówi to cicho, jak modlitwę, której nie lubi."), do: [{ flag: "nc3_father_warned" }], opts: [{ text: t("And you'd kill me to stop it.", "I {m:zabiłbyś} mnie, żeby to powstrzymać."), go: "it" }] },
    it: { say: t("The hearth must stay cold. That is the whole of the Vigil. Torvar, step away from it.", "Palenisko musi zostać zimne. Na tym polega całe Czuwanie. Torvarze, odsuń się od tego."), opts: [
      { text: t("[Torvar] Let him answer.", "[Torvar] Niech on odpowie."), if: { comp: "nc_torvar" }, go: "son" },
      end("Torvar stays with me.", "Torvar zostaje ze mną.", { do: [{ flag: "nc3_father" }] }) ] },
    son: { say: t("Torvar puts his ring in his father's hand. \"You taught me to keep watch, Da. I watched. I liked what I saw.\" The old man closes his fist around the ring and nods to his guards.", "Torvar wkłada pierścień w dłoń ojca. „{m:Uczyłeś} mnie pilnować, tato. Pilnowałem. Spodobało mi się, co zobaczyłem.” Stary zaciska pięść na pierścieniu i kiwa na swoją straż."), do: [{ loyal: ["nc_torvar", 10] }, { flag: "nc3_torvar_ring_given" }], opts: [end("Here they come.", "Idą.", { do: [{ flag: "nc3_father" }] })] },
  } });
  // 12 · MIDPOINT: the name
  R("nc3_name", { who: who(t("Haldor the Unsleeping", "Haldor Bezsenny"), t("last Warden of the Hearthpact", "ostatni Strażnik Paktu Ogniska")), party: true, tags: ["story", "pious"], start: "a", nodes: {
    a: { say: t("Twelve hundred years I kept her coal under my tongue so I'd never say it. The Vigil said one word in the wrong mouth would feed the Quiet for an age. I'm tired, child. I'm so tired of being quiet.", "Tysiąc dwieście lat trzymałem jej węgielek pod językiem, żeby nigdy go nie wypowiedzieć. Czuwanie mówiło, że jedno słowo w niewłaściwych ustach nakarmi Ciszę na całą epokę. Jestem zmęczony, dziecko. Tak zmęczony milczeniem."), opts: [
      { text: t("Then say it.", "To powiedz."), go: "say" },
      { text: t("[Restoration] Let me ease the cold first.", "[Przywracanie] Pozwól, że najpierw złagodzę chłód."), check: { skill: "Restoration", dc: 40 }, ok: "ease", fail: "say" } ] },
    ease: { say: t("Your hands warm his. He laughs, startled, like a man who's just remembered he had a body. \"Oh,\" he says. \"Oh, I'd forgotten that.\"", "Twoje dłonie ogrzewają jego dłonie. Śmieje się, zaskoczony, jak ktoś, kto właśnie przypomniał sobie, że ma ciało. „Och” — mówi. — „Och, zapomniałem o tym.”"), do: [{ flag: "nc3_haldor_warm" }], opts: [{ text: t("Say it.", "Powiedz to."), go: "say" }] },
    say: { say: t("He puts a cold finger on your chest, over your heart, and says it: \"Hjarta.\" And the hearth answers, not him. You.", "Kładzie ci zimny palec na piersi, nad sercem, i to mówi: „Hjarta”. A palenisko odpowiada nie jemu. Tobie."), opts: [
      end("Say her name back.", "Wypowiedz jej imię.", { do: [{ flag: "nc3_name" }, { flag: "midpoint" }, { item: "nc_hearth_ember" }] }),
      end("Say nothing. Hold his hand.", "Nic nie mów. Trzymaj go za rękę.", { do: [{ flag: "nc3_name" }, { flag: "midpoint" }, { flag: "nc3_held_hand" }, { item: "nc_hearth_ember" }] }) ] },
  } });
  // 14 · act end
  R("nc3_turn", { who: who(VEYLA, t("Falmer seer", "wieszczka Mroczniaków")), party: true, tags: ["story", "kind"], start: "a", nodes: {
    a: { say: t("Do you feel it? Up there, things are going white. The faceless ones have stopped scraping our walls. They're all looking at the same place now. At you.", "Czujesz? Tam na górze rzeczy bieleją. Ci bez twarzy przestali zdrapywać nasze ściany. Wszyscy patrzą teraz w jedno miejsce. Na ciebie."), opts: [
      { text: t("Then let them look.", "To niech patrzą."), go: "look" },
      { text: t("[Torvar] What does the Vigil do now?", "[Torvar] Co teraz zrobi Czuwanie?"), if: { comp: "nc_torvar" }, go: "vigil" } ] },
    vigil: { say: t("Torvar rubs the pale band where his ring was. \"Whatever it takes to make the north forget her again. And you with her.\"", "Torvar pociera jasny ślad po pierścieniu. „Wszystko, co trzeba, żeby północ znów o niej zapomniała. I o tobie razem z nią.”"), opts: [{ text: t("Then we're faster.", "To będziemy szybsi."), go: "look" }] },
    look: { say: t("Every fire you light, every song you finish, every face you paint back: that's a name he can't eat. Remember her louder than he can swallow.", "Każdy rozpalony ogień, każda dokończona pieśń, każda przywrócona twarz: to imię, którego on nie zje. Pamiętaj o niej głośniej, niż on potrafi przełknąć."), opts: [
      end("Then that's the work.", "To jest robota.", { do: [{ flag: "nc3_turned" }] }) ] },
  } });

  // ---------------------------------------------------------------- the act
  const TV = [TORVAR, 10], VY = [VEYLA, 9];
  const reg = (S, id) => { try { if (typeof NCREG !== "undefined" && NCREG.unlock) NCREG.unlock(S, id); } catch (e) { /* the map catches up */ } };
  const act = (S, n) => { try { if (typeof NCREG !== "undefined" && NCREG.setAct) NCREG.setAct(S, n); } catch (e) { /* fine */ } };
  const remembered = (S) => { try { return typeof NCREM !== "undefined" && NCREM.remembered ? NCREM.remembered(S) : 0; } catch (e) { return 0; } };
  NCQ.add("nc_act3", {
    main: true, story: "claw",
    name: t("Below", "W głębi"), giver: t("Torvar Ashring", "Torvar Popielny Pierścień"),
    rec: [19, 19, 20, 20, 21, 21, 22, 22, 23, 23, 24, 25, 25, 25, 26],
    stages: [
      { title: t("Torvar's Silence", "Milczenie Torvara"), scene: "nc3_open",
        text: t("Torvar, the Vigil's watcher, has gone to ground in Riften. He has an order about you. Find him before someone else does.", "Torvar, obserwator Czuwania, zaszył się w Pękninie. Ma rozkaz w twojej sprawie. Znajdź go, zanim zrobi to ktoś inny."),
        obj: { talk: "Riften", label: t("Find Torvar on the docks", "Znajdź Torvara na przystani"), dlg: "nc3_torvar", done: "nc3_torvar" },
        reward: { gold: 80, run: (S) => { act(S, 3); return ""; } } },
      { title: t("The Order's Knife", "Nóż Zakonu"), night: true,
        text: t("Torvar's key opens the Vigil's Stair under the Rift. The Vigil knows he's late reporting. Go at night, and expect company.", "Klucz Torvara otwiera Schody Czuwania pod Bursztynową Doliną. Czuwanie wie, że Torvar spóźnia się z raportem. Idź nocą i spodziewaj się towarzystwa."),
        obj: { talk: "The Vigil's Stair", label: t("Open the stair", "Otwórz schody"), fight: FOES.knives, allies: [TV],
          win: t("The last knife drops. \"They sent Hakon,\" Torvar says, looking at one of the faces. \"We learned to swim together.\" He turns the key without looking back.", "Ostatni nóż upada. „Przysłali Hakona” — mówi Torvar, patrząc na jedną z twarzy. — „Razem uczyliśmy się pływać.” Przekręca klucz, nie oglądając się za siebie.") },
        reward: { gold: 200, flags: ["nc3_stair_open"], run: (S) => { reg(S, "deepvault"); NCSTORY.queueScene(S, "nc3_first_sight"); return pl() ? "Odkryto Głębiny." : "The Deepvault is open."; } } },
      { title: t("The Deepvault", "Głębiny"),
        text: t("At the bottom of the stair is a Vigil outpost that should be full of grey hoods. Go down to Vigil's Landing.", "Na dole schodów jest placówka Czuwania, która powinna być pełna szarych kapturów. Zejdź do Przystani Czuwania."),
        obj: { talk: "Vigil's Landing", label: t("Talk to the lamp-keeper", "Porozmawiaj ze strażniczką lamp"), dlg: "nc3_landing", done: "nc3_landing" }, reward: { gold: 100 } },
      { title: t("The Falmer Who Remember", "Falmerowie, którzy pamiętają"), scene: "nc3_mural",
        text: t("Asgerd says the blind people of the Painted Hollow paint the same woman over and over. Go and see.", "Asgerd mówi, że ślepcy z Malowanej Groty malują w kółko tę samą kobietę. Idź i zobacz."),
        obj: { talk: "The Painted Hollow", label: t("Meet the Falmer seer", "Poznaj wieszczkę Mroczniaków"), dlg: "nc3_veyla", done: "nc3_veyla" }, reward: { gold: 120 } },
      { title: t("The Scrapers", "Zdrapywacze"), night: true,
        text: t("The faceless ones come at night to scrape the murals white. Wait for them in the Painted Hollow.", "Ci bez twarzy przychodzą nocą zdrapywać malunki do bieli. Zaczekaj na nich w Malowanej Grocie."),
        obj: { talk: "The Painted Hollow", label: t("Guard the murals", "Pilnuj malunków"), fight: FOES.blanks, allies: [TV, VY],
          win: t("The Blanks fall without a sound. One last one stops scraping, puts its blank face to the painted woman, and stays there, as if listening. Then it's gone.", "Bezimienni padają bez dźwięku. Ostatni przestaje drapać, przykłada pustą twarz do namalowanej kobiety i tak zostaje, jakby nasłuchiwał. Potem znika.") },
        reward: { gold: 220, flags: ["nc3_murals_saved"] } },
      { title: t("The Debt-Warden", "Strażnik Długu"),
        text: t("Veyla says the Dwemer owed the Warm One something, and kept the receipt. It's chained to a guardian in the Glowsteel Seam.", "Veyla mówi, że Dwemerzy byli coś winni Ciepłej i zachowali pokwitowanie. Jest przykute do strażnika w Żyle Jaśniostali."),
        obj: { talk: "Glowsteel Seam", label: t("Face the guardian", "Zmierz się ze strażnikiem"), fight: FOES.warden, allies: [VY],
          win: t("The guardian kneels, slowly, the way old machines do. The bronze ledger on its chest falls open on its own.", "Strażnik klęka, powoli, jak stare maszyny. Brązowa księga na jego piersi sama się otwiera.") },
        reward: { gold: 240 } },
      { title: t("The Dwemer Ledger", "Dwemerska księga"),
        text: t("Read what the Dwemer signed.", "Przeczytaj, co podpisali Dwemerzy."),
        obj: { talk: "Glowsteel Seam", label: t("Read the ledger", "Przeczytaj księgę"), dlg: "nc3_ledger", done: "nc3_ledger" }, reward: { gold: 120 } },
      { title: t("A Father's Order", "Rozkaz ojca"),
        text: t("The missing Vigil are camped under the Under-Moon, the false moon in the cavern roof. Captain Eirik leads them. He's Torvar's father. Go and talk to him.", "Zaginione Czuwanie obozuje pod Podksiężycem, fałszywym księżycem w sklepieniu jaskini. Prowadzi ich kapitan Eirik. To ojciec Torvara. Idź z nim porozmawiać."),
        obj: { talk: "The Under-Moon", label: t("Speak with Captain Eirik", "Porozmawiaj z kapitanem Eirikiem"), dlg: "nc3_father", done: "nc3_father" }, reward: { gold: 100 } },
      { title: t("The Grey Ring", "Szary Krąg"),
        text: t("Eirik's guard won't let you pass. Torvar asks you to spare his father. Fight your way through without killing him.", "Straż Eirika cię nie przepuści. Torvar prosi, żeby oszczędzić jego ojca. Przebij się, nie zabijając go."),
        obj: { talk: "The Under-Moon", label: t("Break the grey ring", "Rozbij szary krąg"), fight: FOES.vigil, allies: [TV], nonlethal: true,
          win: t("Eirik's guard lies groaning, alive. The old man sits down on a rock and doesn't get up. \"Go on, then,\" he says to his son. \"Take them to the hearth. I hope I'm wrong. I've hoped that for forty years.\"", "Straż Eirika leży i jęczy, żywa. Stary siada na kamieniu i już nie wstaje. „No to idź” — mówi do syna. — „Zaprowadź wędrowca do paleniska. Mam nadzieję, że się mylę. Mam tę nadzieję od czterdziestu lat.”") },
        reward: { gold: 260, flags: ["nc3_father_spared"] } },
      { title: t("The Path of Warm Stones", "Ścieżka ciepłych kamieni"),
        text: t("Veyla's people mark the way down with stones that stay warm. Follow them along the Light Rivers.", "Lud Veyli znaczy drogę w dół kamieniami, które pozostają ciepłe. Idź za nimi wzdłuż Świetlistych Rzek."),
        obj: { go: "The Light Rivers" }, reward: { gold: 120 } },
      { title: t("The Silence at the Hearth", "Cisza przy palenisku"), scene: "nc3_hearth",
        text: t("At the bottom of the Deepvault, the Blanks stand around the Hearth Under the World like mourners. Get through them.", "Na dnie Głębin Bezimienni stoją wokół Paleniska pod Światem jak żałobnicy. Przedrzyj się przez nich."),
        obj: { talk: "The Hearth Under the World", label: t("Walk into the silence", "Wejdź w ciszę"), fight: FOES.silence, allies: [TV, VY],
          win: t("They don't fight like soldiers. They fight like a held breath. When the last one falls, the silence stays.", "Nie walczą jak żołnierze. Walczą jak wstrzymany oddech. Kiedy pada ostatni, cisza zostaje.") },
        reward: { gold: 280 } },
      { title: t("The Last Warden", "Ostatni Strażnik"),
        text: t("Haldor the Unsleeping, last Warden of an old pact, sits on the edge of the cold hearth. The cold has got into him. He won't let you near it: you'll have to get past him.", "Haldor Bezsenny, ostatni Strażnik dawnego paktu, siedzi na skraju zimnego paleniska. Chłód wszedł mu w kości. Nikogo nie dopuszcza do paleniska: musisz przejść przez niego."),
        obj: { talk: "The Hearth Under the World", label: t("Approach the Warden", "Podejdź do Strażnika"), fight: FOES.haldor, allies: [TV, VY],
          win: t("Haldor's poker rings on the stone. He sits down in the ash, smiling for the first time in a very long time. \"Good,\" he says. \"Good. Come closer. I have something to say before I go.\"", "Pogrzebacz Haldora dźwięczy o kamień. Siada w popiele i uśmiecha się pierwszy raz od bardzo dawna. „Dobrze” — mówi. — „Dobrze. Podejdź bliżej. Muszę coś powiedzieć, zanim odejdę.”") },
        reward: { gold: 500, items: ["nc_haldor_key"], flags: ["nc3_haldor_won"] } },
      { title: t("The Name", "Imię"),
        text: t("The last Warden is dying. He's been keeping a word under his tongue for twelve hundred years. Sit with him and listen.", "Ostatni Strażnik umiera. Przez tysiąc dwieście lat trzymał pod językiem jedno słowo. Usiądź przy nim i słuchaj."),
        obj: { talk: "The Hearth Under the World", label: t("Listen to Haldor", "Wysłuchaj Haldora"), dlg: "nc3_name", done: "nc3_name" },
        reward: { gold: 300, items: ["tk_nc_wardens_coal"], flags: ["midpoint"], run: (S) => {
          NCSTORY.queueScene(S, "nc3_name"); NCSTORY.queueScene(S, "nc3_white");
          try { if (typeof NCEMBER !== "undefined" && NCEMBER.unlock) NCEMBER.unlock(S, "hearthlight"); } catch (e) { /* wakes at the midpoint anyway */ }
          return pl() ? "Żarzewie budzi się. Nowa moc walki: Blask Ogniska. Odtąd możesz przywracać malunki, opowiadać na nowo opowieści i rozpalać stare paleniska." : "The Ember wakes. New fight power: Hearthlight. From now on you can restore murals, retell tales and relight old hearths."; } } },
      { title: t("Speak Her Name", "Wypowiedz jej imię"),
        text: t("Up on the surface, places are going white. Remember her once, any one way: relight Riverwood's old hearth (bring Firewood), restore a scraped mural in a ruin, or retell an unfinished tale in any inn.", "Na powierzchni miejsca bieleją. Przywróć ją pamięci jeden raz, jak chcesz: rozpal stare palenisko w Rzecznej Puszczy (przynieś drewno na opał), odnów zdrapany malunek w ruinach albo opowiedz na nowo urwaną opowieść w dowolnej karczmie."),
        obj: { test: (S) => remembered(S) >= 1, at: "Riverwood" }, reward: { gold: 200, flags: ["nc3_first_hearth"] } },
      { title: t("The Quiet Turns", "Cisza się odwraca"),
        text: t("Veyla has come up into daylight for the first time in her life, to find you at Vigil's Landing. She has something to tell you about the Blanks.", "Veyla wyszła na światło dnia pierwszy raz w życiu, żeby znaleźć cię w Przystani Czuwania. Ma ci coś do powiedzenia o Bezimiennych."),
        obj: { talk: "Vigil's Landing", label: t("Talk to Veyla", "Porozmawiaj z Veylą"), dlg: "nc3_turn", done: "nc3_turned" },
        reward: { gold: 600, flags: ["nc_act3_done"], run: (S) => { act(S, 4); NCSTORY.queueScene(S, "nc3_end"); return NCQ.DEFS.nc_act4 ? NCQ.start(S, "nc_act4") : ""; } } },   // Act IV (when written) starts here
    ],
    done: (S) => (pl() ? "Koniec aktu III. Jesteś Żarzewiem Hjarty, a Cisza wie, gdzie cię szukać." : "End of Act III. You are Hjarta's Ember, and the Quiet knows where to look."),
  });
  if (typeof ARTTODO !== "undefined") {
    ARTTODO.add("nc3-riften-night", { size: "1600×900", file: "nc3-riften-night.webp", what: "Riften at night from the canal; a broad Nord with a notched ear sits alone on the dock steps, an iron ring on the step beside him", where: "nc_act3.js scene nc3_open" });
    ARTTODO.add("nc3-first-sight", { size: "1600×900", file: "nc3-first-sight.webp", what: "The Deepvault from the foot of the Vigil's Stair: a cavern bigger than a hold, rivers of light, mountain-sized pillars, a far Falmer city on a giant glowing mushroom (WOW reveal)", where: "nc_act3.js scene nc3_first_sight" });
    ARTTODO.add("nc3-falmer-mural", { size: "1600×900", file: "nc3-falmer-mural.webp", what: "A Falmer cave wall of glowing finger-paintings; in the centre a woman by a fire whose scraped face has been repainted again and again in warm colours", where: "nc_act3.js scene nc3_mural" });
    ARTTODO.add("nc3-hearth", { size: "1600×900", file: "nc3-hearth.webp", what: "The Hearth Under the World: a cold stone hearth the size of a square, knee-deep ash, rows of faceless Blanks like mourners, an old man in frost-bound mail on its edge", where: "nc_act3.js scene nc3_hearth" });
    ARTTODO.add("nc3-hjarta", { size: "1600×900", file: "nc3-hjarta.webp", what: "MIDPOINT vision: Hjarta, a woman made of hearth-light (warmth, not fire) standing in the cold hearth, faces of the north reflected in her, reaching to the hero", where: "nc_act3.js scene nc3_name" });
    ARTTODO.add("npc-haldor", { size: "512×512", file: "npc-haldor.webp", what: "Haldor the Unsleeping, last Warden: ancient Nord in frost-bound mail, white beard stiff with ice, a long iron poker, tired kind eyes", where: "nc_act3.js boss" });
    ARTTODO.add("npc-eirik", { size: "512×512", file: "npc-eirik.webp", what: "Captain Eirik Ashring of the Ash Vigil: grey hood, iron ring, an old Nord with Torvar's notched ear", where: "nc_act3.js talk nc3_father" });
  }
})();
