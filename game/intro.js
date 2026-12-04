/* intro.js: the playable escape intro, "Unbound". [OURS]
   Remigiusz's survey (1 Dec 2026, "make the game great straight from the start"): new players should feel mystery and
   exploration, start as prisoners and loot their gear, get a guide NPC (Hadvar/Ralof style), make their character
   mid-intro like Skyrim, learn one thing per room (fights + intents + mini-games, looting/gear/inventory, sneak,
   lockpicking, a puzzle, magic, the Journal), and get a "wow" at the end: the big world map opening up.

   Flow
   - Title → New Character → INTRO.coldOpen (short placeholder cinematic: the cart, the dragon over Helgen, darkness)
     → character creation (chargen.js; presets live there) → INTRO.begin(S): you wake in a cell under Helgen keep in
     Prisoner's Rags. Everything the new hero would have carried (the start kit, an origin's or class's gear, spells,
     gold) is put aside in S.intro.stash and FOUND again room by room: weapons on the rack, armour in the chest, the
     rest in a satchel by the exit. Spells come back too; Flames is learnt from a tome in the mage's corner.
   - Torvar, a fellow prisoner, guides you and fights beside you (an ally in both fights; he can't die).
   - 11 beats (BEATS), each one small room: wake → weapon rack (equip) → jailer fight → chest (armour) → sneak →
     locked gate (lockpicking) → pillar puzzle → spell tome → two looters (rows) → the Journal (Track the quest) → exit.
     Progress is saved per beat (S.intro.beat); closing the app resumes the room you were in.
   - The exit: the world map is revealed (zoom-out + title card), the opening quest line goes on from "On to
     Whiterun" (first30.js stage 2: warn the Jarl), and the game is free from there.
   - Skip: "Skip the escape" (two taps) gives everything back as it was and starts the old opening. New Character on a
     phone that already finished the escape once offers "Skip the escape" ticked (CHARGEN start tab line from ui.js).
   API for other modules (campaign-teach helper): INTRO.done(S) → true when the hero is not in the intro (finished,
     skipped or an older hero); INTRO.active(S); window event "intro:done" (detail { s, skipped }) fires once.
   Solo: party invites wait until the escape is over (INTRO.active). ?notut never starts it; automated browsers only
   with ?intro (like the old 3-picture intro). Pictures: introart.js (code-drawn placeholders registered with ARTTODO). */
const INTRO = (() => {
  const DOM = typeof document !== "undefined";
  const QID = "escape";
  const GUIDE = "Torvar";
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* [editor4] in the new campaign there are no dragons before the endgame: what broke Helgen was a gate tearing open
     (the Hollow), and the story starts with the letter, not the Jarl. Same beats, other words (EN here, PL in i18n_intro.js). */
  /* classic lines, written once (the new-campaign swaps below are keyed on them) */
  const SAY_EXIT = "Fresh air. Skyrim. Listen: the Jarl of Whiterun has to hear about that dragon. Go north. I'll find you on the road.";
  const NEXT_Q = "Next: warn the Jarl of Whiterun about the dragon.";
  const NCX = {
    "Easy, easy. The roof came down on you when the dragon hit the keep. I'm Torvar. The guards ran and the bandits are picking the place clean. We're getting out. Together.":
      "Easy, easy. The roof came down on you when the sky tore open over the keep. I'm Torvar. The guards ran and the bandits are picking the place clean. We're getting out. Together.",
    [SAY_EXIT]:
      "Fresh air. Skyrim. Listen: whatever tore that keep open, it wasn't weather. Keep your head down, find your feet. I'll find you on the road.",
    [NEXT_Q]: "Next: the road is yours. Find your feet, and keep an eye on your pack.",
  };
  const ncOn = () => { try { return typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(); } catch { return false; } };
  const T = (s0, o) => { const s = ncOn() && NCX[s0] ? NCX[s0] : s0; if (typeof I18N !== "undefined" && I18N.t) try { return I18N.t(s, o); } catch { /* fall through */ } return o ? String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] ?? m)) : s; };
  const RNL = (x) => { try { return typeof WORLDNAMES !== "undefined" && WORLDNAMES.on && WORLDNAMES.on() ? WORLDNAMES.rn(String(x)) : x; } catch (e) { return x; } };
  const sfx = (n, d) => { try { if (typeof SOUND !== "undefined") SOUND.fx(n, d); } catch { /* sound is optional */ } };
  const now = () => (typeof G !== "undefined" && G.now ? G.now() : Math.floor(Date.now() / 1000));
  const reduce = () => DOM && matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ------------------------------------------------------------------ data
  /* Prisoner's Rags: the clothes every hero wakes up in */
  try { if (typeof D !== "undefined" && D.ITEMS && !D.ITEMS.prisoner_rags) D.ITEMS.prisoner_rags = { name: "Prisoner's Rags", slot: "chest", type: "cloth", armor: 0, weight: 1, value: 1 }; } catch { /* data not loaded (tests load it first) */ }
  const WEAPON_SLOTS = new Set(["weapon", "shield", "ammo", "arrows", "bolts", "staff"]);
  const ARMOR_SLOTS = new Set(["chest", "head", "hands", "feet", "ring", "neck", "amulet", "circlet", "cloak"]);
  const FOE = (name, health, damage, extra = {}) => ({ name, health, damage, tags: ["humanoid"], level: 1, danger: "medium", gold: [2, 8], text: "", ...extra });
  const JAILER = FOE("Bandit jailer", 70, 5, { noGroup: true, teach: "windup", text: "A bandit with the jail keys on his belt blocks the corridor." });
  const SENTRY = FOE("Bandit sentry", 50, 4, { noGroup: true, text: "The sentry jerks awake and grabs his axe." });
  const LOOTERS = FOE("Bandit looter", 120, 6, { forceGroup: 2, text: "Two looters turn from a smashed crate, blades out." });
  const PILLARS = ["wolf", "eagle", "snake", "whale"];
  const PNAME = { wolf: "Wolf", eagle: "Eagle", snake: "Snake", whale: "Whale" };

  /* [scene, title, Torvar's line, goal, kind] — kind decides the buttons and when the room is done */
  const BEATS = [
    { id: "wake", scene: "intro-cell", title: "Under Helgen", kind: "talk",
      say: "Easy, easy. The roof came down on you when the dragon hit the keep. I'm Torvar. The guards ran and the bandits are picking the place clean. We're getting out. Together.",
      goal: "Get up and follow Torvar." },
    { id: "rack", scene: "intro-rack", title: "The Weapon Rack", kind: "loot", loot: "weapons",
      say: "The bandits dumped the prisoners' things on this rack. That's yours, isn't it? Take it, then hold it properly: open your pack and equip it.",
      goal: "Take your weapon and equip it (Pack → Items)." },
    { id: "jailer", scene: "intro-jailer", title: "The Jailer", kind: "fight", foe: JAILER,
      say: "A jailer. Hit him. See the sign over his head? That's what he'll do next. If he winds up a big swing, guard!",
      goal: "Beat the jailer. Watch the sign over his head.", win: "The jailer drops. Torvar takes his keys.", lose: "The jailer knocks you down. Torvar drags you back up: \"Again. You've got this.\"" },
    { id: "chest", scene: "intro-chest", title: "The Store Room", kind: "loot", loot: "armor",
      say: "Your armour's in that chest. Put it on. Rags won't stop a blade.",
      goal: "Take your armour and wear it (Pack → Items)." },
    { id: "sneak", scene: "intro-sneak", title: "The Sleeping Guard", kind: "sneak",
      say: "Shh. That one dozed off by the fire. Stay low, keep to the shadows and slip past. If he wakes, we fight.",
      goal: "Sneak past the guard (Sneak).", win: "The sentry is down. Next time, softer steps.", lose: "The sentry gets a lucky blow in. Torvar pulls you up." },
    { id: "gate", scene: "intro-gate", title: "The Locked Gate", kind: "lock",
      say: "Locked, and the jailer's keys don't fit. Here, picks. Turn gently: if it shakes, ease off or the pick snaps.",
      goal: "Pick the lock on the gate (Lockpicking)." },
    { id: "puzzle", scene: "intro-puzzle", title: "The Old Nord Door", kind: "puzzle",
      say: "Old Nord door. The carving above shows the order. Turn the pillars to match, then pull the lever. Wrong order, and it bites.",
      goal: "Turn the three pillars to match the carving, then pull the lever." },
    { id: "magic", scene: "intro-magic", title: "The Mage's Corner", kind: "tome",
      say: "Some court mage hid here. That tome on the desk: read it and you'll know Emberstream. Fire is good against looters.",
      goal: "Read the spell tome to learn Emberstream." },
    { id: "hall", scene: "intro-hall", title: "The Broken Hall", kind: "fight", foe: LOOTERS,
      say: "Two of them. The one in front protects the one behind. Hit the front one first with your blade, or burn the back one with Flames.",
      goal: "Beat both looters. Front row first, or Emberstream for the back.", win: "Both looters are down. Daylight ahead.", lose: "The looters knock you flat. Torvar holds them off while you get up." },
    { id: "journal", scene: "intro-journal", title: "A Journal", kind: "journal",
      say: "Here. A journal. I keep one; you should too. Everything you're working on goes in there. Open it and Track \"Unbound\", so you always know what's next.",
      goal: "Open the Journal and Track the quest \"Unbound\"." },
    { id: "exit", scene: "intro-exit", title: "Daylight", kind: "exit",
      say: SAY_EXIT,
      goal: "Step outside." },
  ];

  // ------------------------------------------------------------------ quest in the Journal
  const QLINE = { name: "Unbound", giver: "Torvar, Helgen", icon: "main", story: "dragonAttack", stages: BEATS.slice(0, -1).map((b, i) => ({ title: b.title, text: b.goal, obj: { test: (s) => !!s.intro && (s.intro.done || s.intro.beat > i) } })) };
  QLINE.stages.push({ title: "Daylight", text: "Step out of Helgen keep.", obj: { test: (s) => !!(s.intro && s.intro.done) } });
  try { if (typeof QUESTS !== "undefined") { QUESTS.L[QID] = QLINE; QUESTS.REC[QID] = QLINE.stages.map(() => 1); } } catch { /* ok */ }

  // ------------------------------------------------------------------ state (pure: node tests use these)
  const st = (s) => (s && s.intro) || null;
  const active = (s) => !!(st(s) && !st(s).done);
  const done = (s) => !active(s);
  const beatOf = (s) => (active(s) ? BEATS[Math.min(st(s).beat, BEATS.length - 1)] : null);
  const lo = (s) => s.loadouts[s.loadout];
  const slotOf = (row) => (typeof D !== "undefined" && D.ITEMS[row.item] ? D.ITEMS[row.item].slot : "");
  const quests = (s) => (s.quests = s.quests || {});

  /* the hero wakes in a cell: everything goes into the stash, rags on */
  function begin(s, t = now()) {
    if (!s || s.intro) return false;
    /* chargen_origins.js already put the hero in rags (CGORIGIN.prison: s.startKit = { items, worn, gold }): the kit
       becomes the stash, so the rooms hand it back instead of CGORIGIN.giveKit at the first town */
    let rows = s.inv.filter((r) => r.item !== "prisoner_rags"), eq = {}, gold = s.gold || 0;
    for (const [slot, id] of Object.entries(lo(s).equipment || {})) if (rows.some((r) => r.id === id)) eq[slot] = id;
    if (s.startKit) {
      const k = s.startKit; delete s.startKit;
      for (const [item, qty] of k.items || []) {
        if (!D.ITEMS[item]) continue;
        const r = { id: s.nextInv++, item, qty: qty || 1, charge: D.ITEMS[item].enchant ? D.ITEMS[item].enchant.capacity : null };
        rows.push(r);
        for (const [slot, it] of Object.entries(k.worn || {})) if (it === item && !eq[slot]) eq[slot] = r.id;
      }
      gold += k.gold || 0;
    }
    s.intro = { beat: 0, t, done: false, stash: { rows, eq, spells: (s.spells || []).slice(), gold } };
    s.inv = s.inv.filter((r) => r.item === "prisoner_rags"); lo(s).equipment = {}; s.spells = []; s.gold = 0;
    const rag = s.inv.find((r) => r.item === "prisoner_rags");
    const id = rag ? rag.id : G.give(s, "prisoner_rags"); lo(s).equipment.chest = id;
    if (typeof WORLD !== "undefined" && WORLD.places && WORLD.places.Helgen) {
      s.location = "Helgen"; [s.x, s.y] = WORLD.places.Helgen;
      if (Array.isArray(s.discovered) && !s.discovered.includes("Helgen")) s.discovered.push("Helgen");
    }
    if (quests(s).main && !quests(s).main.stage) delete quests(s).main;
    quests(s)[QID] = { stage: 0, t };
    s.trackQ = "";   // the Journal beat asks you to Track it yourself
    return true;
  }
  /* rows of the stash that match: back into the pack (keeping their ids, so origin gear stays itself) */
  function takeBack(s, pick) {
    const o = st(s); if (!o) return [];
    const got = [], keep = [];
    for (const r of o.stash.rows) (pick(r) ? got : keep).push(r);
    o.stash.rows = keep;
    for (const r of got) {
      const it = D.ITEMS[r.item]; if (!it) continue;
      const same = G.STACKABLE && G.STACKABLE.has(it.slot) && s.inv.find((x) => x.item === r.item);
      if (same) same.qty += r.qty || 1; else { s.inv.push(r); s.nextInv = Math.max(s.nextInv || 1, (r.id || 0) + 1); }
    }
    return got.map((r) => (D.ITEMS[r.item]?.name || r.item) + ((r.qty || 1) > 1 ? ` ×${r.qty}` : ""));
  }
  /* the loot of a room: weapons on the rack, armour in the chest; a hero who had no weapon finds an iron dagger */
  function loot(s, kind) {
    const o = st(s); if (!o || (o.looted || {})[kind]) return [];
    o.looted = o.looted || {}; o.looted[kind] = true;
    const want = kind === "weapons" ? WEAPON_SLOTS : ARMOR_SLOTS;
    const names = takeBack(s, (r) => want.has(slotOf(r)));
    if (kind === "weapons" && !s.inv.some((r) => slotOf(r) === "weapon") && D.ITEMS.iron_dagger) { G.give(s, "iron_dagger"); names.push(D.ITEMS.iron_dagger.name); }
    return names;
  }
  /* "Wear it for me": the slots the hero had on before the cell, for the rows that are back */
  function wearOld(s, kind) {
    const o = st(s); if (!o) return 0;
    let n = 0;
    const want = kind === "weapons" ? WEAPON_SLOTS : ARMOR_SLOTS;
    for (const [slot, id] of Object.entries(o.stash.eq || {})) {
      const r = s.inv.find((x) => x.id === id); if (!r || !want.has(slotOf(r))) continue;
      if (lo(s).equipment[slot] === id) continue;
      if (typeof G.equip(s, id, slot) === "string" && lo(s).equipment[slot] !== id) lo(s).equipment[slot] = id;
      n++;
    }
    if (kind === "weapons" && !lo(s).equipment.weapon) { const w = s.inv.find((r) => slotOf(r) === "weapon"); if (w) { G.equip(s, w.id); n++; } }
    return n;
  }
  const hasWeapon = (s) => !!lo(s).equipment.weapon;
  const armorOn = (s) => { const c = G.equipment(s).chest; return !!c && c.item !== "prisoner_rags"; };
  const hadArmor = (s) => Object.keys(st(s)?.stash.eq || {}).some((k) => ARMOR_SLOTS.has(k)) || s.inv.some((r) => ARMOR_SLOTS.has(slotOf(r)) && r.item !== "prisoner_rags");
  /* is the room's task done? (loot rooms wait for the gear to be worn; the Journal waits for Track) */
  function ready(s) {
    const b = beatOf(s); if (!b) return false;
    const o = st(s);
    if (b.kind === "loot") return !!(o.looted || {})[b.loot] && (b.loot === "weapons" ? hasWeapon(s) : armorOn(s) || !hadArmor(s));
    if (b.kind === "journal") return s.trackQ === QID;
    return !!(o.ok || {})[b.id];
  }
  function mark(s, id) { const o = st(s); if (o) { o.ok = o.ok || {}; o.ok[id] = true; } }
  /* next room (only once this one is done) */
  function advance(s) {
    if (!active(s) || !ready(s)) return false;
    st(s).beat++;
    try { if (typeof QUESTS !== "undefined") QUESTS.check(s); } catch { /* ok */ }
    return true;
  }
  /* the puzzle's answer for this hero: three different animals, the same every time */
  function solution(s) {
    let h = 2166136261; const str = String(s.id || s.name || "x");
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    const pool = PILLARS.slice(), out = [];
    for (let i = 0; i < 3; i++) { const k = (h >>> (i * 5)) % pool.length; out.push(pool.splice(k, 1)[0]); }
    return out;
  }
  function pull(s) {
    const o = st(s); o.pil = o.pil || [0, 0, 0];
    const sol = solution(s);
    const okNow = o.pil.every((v, i) => PILLARS[v] === sol[i]);
    if (okNow) { mark(s, "puzzle"); return { ok: true }; }
    const t = now(); G.setHealth(s, Math.max(1, G.curHealth(s, t) - Math.round(G.maxHealth(s) * 0.08)), t);
    return { ok: false };
  }
  function turnPillar(s, i) { const o = st(s); o.pil = o.pil || [0, 0, 0]; o.pil[i] = (o.pil[i] + 1) % PILLARS.length; return PILLARS[o.pil[i]]; }
  function readTome(s) {
    if ((st(s).ok || {}).magic) return "";
    let msg;
    if (D.ITEMS.tome_flames) { const id = G.give(s, "tome_flames"); msg = G.readTome(s, id); }
    if (!s.spells.includes("flames") && D.SPELLS && D.SPELLS.flames) s.spells.push("flames");
    try { if (typeof FEATLOCK !== "undefined" && FEATLOCK.unlock) FEATLOCK.unlock(s, "magic"); } catch { /* campaign menus not here */ }   // the Magic menu opens with your first spell
    mark(s, "magic");
    return msg || "You learned Emberstream.";
  }
  /* out of the keep: the rest of your things, your spells, the opening quest from "On to Whiterun" */
  let revealing = false;   // [firsthour] from "Step outside" until the map reveal closes: unlock cards wait (featlock asks)
  function finish(s, opts = {}) {
    const o = st(s); if (!o || o.done) return false;
    const t = now();
    const rest = takeBack(s, () => true);
    if (opts.skipped) { for (const [slot, id] of Object.entries(o.stash.eq || {})) if (s.inv.some((r) => r.id === id)) lo(s).equipment[slot] = id; }
    if (!lo(s).equipment.chest || G.equipment(s).chest?.item === "prisoner_rags") {
      const old = Object.entries(o.stash.eq || {}).find(([k]) => k === "chest");
      if (old && s.inv.some((r) => r.id === old[1])) lo(s).equipment.chest = old[1];
    }
    for (const sp of o.stash.spells || []) if (!s.spells.includes(sp)) s.spells.push(sp);
    s.gold = (s.gold || 0) + (o.stash.gold || 0);
    o.restGot = rest; o.done = true; o.skipped = !!opts.skipped; o.doneAt = t; delete o.stash;
    // [qa] Torvar binds your wounds at the gate: health doesn't come back by itself, and the escape's two fights used
    // to send a brand-new hero onto the first road (and into the bandit chief) at a quarter of their health
    try { if (G.setHealth && G.maxHealth) G.setHealth(s, G.maxHealth(s), t); } catch { /* ok */ }
    const q = quests(s); if (q[QID]) { q[QID].done = true; q[QID].stage = QLINE.stages.length; }
    if (typeof FIRST30 !== "undefined") {
      if (FIRST30.start(s)) { const v = q.opening; if (v && !opts.skipped) v.stage = 2; }   // the cell taught the mill and the armour: on to Whiterun
      if (typeof UNLOCKS !== "undefined" && UNLOCKS.skipFirstTrip && UNLOCKS.skipFirstTrip(s)) FIRST30.skip(s);   // an account already past the opening: the main quest
      s.trackQ = FIRST30.active(s) ? "opening" : "main";
    }
    try { if (DOM) window.dispatchEvent(new CustomEvent("intro:done", { detail: { s, skipped: !!opts.skipped } })); } catch { /* ok */ }
    return true;
  }
  const skip = (s) => finish(s, { skipped: true });

  // ------------------------------------------------------------------ screen
  let api = null, el = null, chip = null, watch = 0, busy = false, armedSkip = 0, awayFor = "";
  const S = () => (api ? api.S() : null);
  const blocking = () => DOM && !!document.querySelector("#modal, #sky, .lockpick, #lockpick, .tbf, #tbf, #tbwatch, #lvlpick, .cg-over, #title, .mgame, .xgame");
  /* [artkeep] Torvar's painted portrait when it lands; until then the game's own NPC face (npcart.js), not a stand-in */
  function portrait() {
    try { if (typeof ARTTODO !== "undefined" && ARTTODO.has("intro-guide") && typeof NPCART !== "undefined") return `<span class="ix-face">${NPCART.portrait({ name: "Torvar", race: "nord", sex: "m", role: "follower" }, 160)}</span>`; } catch (e) { /* drawn below */ }
    return typeof INTROART !== "undefined" ? INTROART.html("intro-guide", "ix-face", 160, 160) : "";
  }
  function glyph(k) {
    const P = { wolf: "M4 20 L8 6 L12 12 L16 12 L20 6 L24 20 L14 26 Z", eagle: "M2 10 Q14 22 26 10 Q20 16 14 14 Q8 16 2 10 Z M12 14 L14 24 L16 14", snake: "M6 22 Q2 16 8 14 Q16 12 12 8 Q8 4 16 4 Q24 6 20 10", whale: "M2 16 Q8 6 18 12 Q22 14 24 10 L26 16 L24 20 Q14 24 2 16 Z" };
    return `<svg class="ix-gl" viewBox="0 0 28 28" aria-hidden="true"><path d="${P[k]}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }
  function extraHTML(s, b) {
    const o = st(s);
    if (b.kind === "puzzle") {
      const sol = solution(s), pil = o.pil || [0, 0, 0];
      return `<div class="ix-clue" aria-label="${esc(T("The carving"))}">${sol.map((k) => `<span title="${esc(PNAME[k])}">${glyph(k)}</span>`).join("")}</div>
        <div class="ix-pillars">${pil.map((v, i) => `<button class="ix-pillar" data-ix="pillar" data-i="${i}" aria-label="${esc(T("Pillar {n}: {a}", { n: i + 1, a: PNAME[PILLARS[v]] }))}">${glyph(PILLARS[v])}<small>${esc(PNAME[PILLARS[v]])}</small></button>`).join("")}</div>`;
    }
    if (b.kind === "loot" && (o.looted || {})[b.loot]) {
      const names = o.lastLoot || [];
      return names.length ? `<p class="ix-got">${esc(T("You got:"))} <b>${names.map(esc).join(", ")}</b></p>` : "";
    }
    return "";
  }
  function buttons(s, b) {
    const o = st(s), B = (act, label, pri = false) => `<button class="btn${pri ? " pri" : ""}" data-ix="${act}">${esc(T(label))}</button>`;
    if (ready(s) && b.kind !== "exit") return B("next", b.kind === "talk" ? "Get up" : "Go on", true);
    switch (b.kind) {
      case "talk": return B("next", "Get up", true);
      case "loot": return (o.looted || {})[b.loot] ? B("pack", "Open your pack", true) + B("wear", "Wear it for me") : B("loot", b.loot === "weapons" ? "Take your weapon" : "Open the chest", true);
      case "fight": return B("fight", "Fight", true);
      case "sneak": return B("sneak", "Sneak past", true);
      case "lock": return B("lock", "Pick the lock", true);
      case "puzzle": return B("lever", "Pull the lever", true);
      case "tome": return B("tome", "Read the tome", true);
      case "journal": return B("journal", "Open the Journal", true);
      case "exit": return B("exit", "Step outside", true);
    }
    return "";
  }
  function render() {
    const s = S(); if (!DOM || !s || !active(s)) return close();
    const b = beatOf(s), i = st(s).beat;
    if (!el) { el = document.createElement("div"); el.id = "introx"; el.className = "ix"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", T("The escape")); el.addEventListener("click", onClick); document.body.appendChild(el); }
    el.classList.remove("away");
    el.innerHTML = `<div class="ix-top"><span class="ix-steps" aria-label="${esc(T("Room {a} of {b}", { a: i + 1, b: BEATS.length }))}">${BEATS.map((_, k) => `<i class="${k < i ? "d" : k === i ? "c" : ""}"></i>`).join("")}</span>
        <button class="ix-skip" data-ix="skip">${esc(T(armedSkip ? "Tap again to skip" : "Skip the escape"))}</button></div>
      <div class="ix-scene">${typeof INTROART !== "undefined" ? INTROART.html(b.scene) : ""}<div class="ix-flick"></div><div class="ix-name">${esc(T(b.title))}</div></div>
      <div class="ix-card">
        <div class="ix-guide">${portrait()}<div><b>${esc(GUIDE)}</b><p class="ix-say">${esc(T(b.say))}</p></div></div>
        <p class="ix-goal"><span>${esc(T("Goal"))}</span> ${esc(T(b.goal))}</p>
        ${extraHTML(s, b)}
        <div class="ix-btns">${buttons(s, b)}</div>
      </div>`;
    if (typeof INTROART !== "undefined") INTROART.paint(el);
    hideChip();
  }
  function away(goalText, why = "") {
    awayFor = why;
    if (el) el.classList.add("away");
    showChip(goalText);
    if (!watch) watch = setInterval(tick, 600);
  }
  function showChip(text) {
    if (!DOM) return;
    if (!chip) { chip = document.createElement("button"); chip.id = "ixchip"; chip.className = "ix-chip"; chip.addEventListener("click", () => { const s = S(); if (s && advance(s)) persist(); render(); }); document.body.appendChild(chip); }
    chip.innerHTML = `<b>${esc(GUIDE)}:</b> ${esc(T(text || ""))} <span>${esc(T("Back to the escape"))} ›</span>`;
    chip.hidden = false;
  }
  function hideChip() { if (chip) chip.hidden = true; }
  /* while away (a fight, a menu, the Journal): come back when it's done */
  function tick() {
    const s = S();
    if (!s || !active(s)) { clearInterval(watch); watch = 0; hideChip(); return; }
    if (busy || (el && !el.classList.contains("away"))) return;   // no screen yet (something was open when the game came up) counts as away
    const b = beatOf(s);
    if (b.kind === "journal" && awayFor === "journal") { if (ready(s) && !blocking()) { advance(s); persist(); render(); sfx("quest"); } return; }
    if (blocking()) return;
    if (ready(s) && (b.kind === "loot")) { advance(s); persist(); }
    render();
  }
  function persist() { try { if (api) api.persist(); } catch { /* ok */ } }
  function toast(t) { try { if (api && t) api.toast(T(t)); } catch { /* ok */ } }
  function close() { if (el) { el.remove(); el = null; } hideChip(); if (watch) { clearInterval(watch); watch = 0; } }

  function fight(s, b) {
    const ui = api && api.ui(); if (!ui || !ui.tbCall) return;
    busy = true; away(b.goal);
    const t = now();
    ui.tbCall(() => {
      const e = { ...b.foe };
      const f = new G.Fight(s, e, null, t);
      f.allies.push({ name: GUIDE, dmg: 4 });
      f.run({ t }); const skills = f.apply(t);
      if (!f.won) { G.setHealth(s, G.maxHealth(s), t); return { text: T(b.lose), fight: f, skills }; }
      mark(s, b.id);
      return { text: T(b.win), fight: f, skills };
    }, (r) => {
      busy = false;
      if (r && r.fight && r.fight.won) { advance(s); sfx("quest", 0.4); }
      persist();
      try { ui.fight(r); } catch (e) { console.warn("intro fight", e); }
      if (!blocking()) render();
    });
  }
  function sneak(s, b) {
    const ch = Math.max(0.6, typeof QUESTS !== "undefined" ? QUESTS.checkChance(s, { skill: "Sneak", need: 5 }) : 0.7);
    if (Math.random() < ch) {
      try { G.useSkill(s, "Sneak", 20); } catch { /* ok */ }
      mark(s, "sneak"); advance(s); persist(); toast("You slip past without a sound. Sneak improves.");
      return render();
    }
    toast("A loose stone clatters. He's awake!");
    fight(s, { ...b, foe: SENTRY });
  }
  function lock(s) {
    const t = now(), chance = G.lockChance ? G.lockChance(s, 0) : 0.8;
    const opened = () => { try { G.useSkill(s, "Lockpicking", 15); } catch { /* ok */ } mark(s, "gate"); advance(s); persist(); sfx("click"); toast("Click. The gate swings open."); };
    if (typeof LOCKGAME !== "undefined" && LOCKGAME.wants && LOCKGAME.wants()) {
      away("Pick the lock on the gate.");
      busy = true;
      LOCKGAME.open({ tier: 0, picks: 6, chance, unbreakable: false, skill: G.skill(s, "Lockpicking"), title: T("Cell block gate"), plate: "door", s }, (res) => {
        busy = false;
        if (res && res.opened) opened();
        else if (res && res.auto && (G.lockRoll ? G.lockRoll(s, chance) : Math.random() < chance)) opened();   // [mgthief] Auto: the old roll
        else if (res && res.left) toast("You leave the gate for now.");
        else toast("The picks are blunt. Torvar hands you more: try again.");
        render();
      });
      return;
    }
    if (G.lockRoll ? G.lockRoll(s, chance) : Math.random() < chance) opened(); else toast("Snap! The pick breaks. Torvar hands you another.");
    render();
  }
  function onClick(e) {
    const b = e.target.closest("[data-ix]"); if (!b) return;
    const s = S(); if (!s || !active(s) || busy) return;
    const beat = beatOf(s), act = b.dataset.ix;
    sfx("click");
    if (act !== "skip") armedSkip = 0;
    switch (act) {
      case "skip":
        if (!armedSkip) { armedSkip = 1; render(); return; }
        armedSkip = 0; skip(s); persist(); close(); toast("Escape skipped. Your gear is back on you."); return void afterDone(s, true);
      case "next": if (beat.kind === "talk") mark(s, beat.id); advance(s); persist(); return render();
      case "loot": st(s).lastLoot = loot(s, beat.loot); persist(); sfx("coin"); return render();
      case "wear": wearOld(s, beat.loot); persist(); if (ready(s)) { advance(s); persist(); toast(beat.loot === "weapons" ? "Weapon in hand." : "Armour on."); } return render();
      case "pack": away(beat.goal); try { api.ui().openMenu("items"); } catch { /* ok */ } return;
      case "fight": return fight(s, beat);
      case "sneak": return sneak(s, beat);
      case "lock": return lock(s);
      case "pillar": turnPillar(s, +b.dataset.i); persist(); sfx("ui-grind"); return render();
      case "lever": { const r = pull(s); if (r.ok) { advance(s); persist(); toast("The door grinds open."); } else { persist(); toast("Darts hiss out of the wall! Wrong order. Look at the carving again."); } return render(); }
      case "tome": { const m = readTome(s); advance(s); persist(); toast(m); sfx("spell"); return render(); }
      case "journal": away(beat.goal, "journal"); try { api.ui().jump({ tab: "log" }); } catch { /* ok */ } return;
      case "exit": revealing = true; mark(s, "exit"); finish(s); persist(); close(); return void afterDone(s, false);
    }
  }
  /* the world opens: map, zoom-out, title card, and what's next */
  function afterDone(s, skipped) {
    try { api.ui().jump({ tab: "map" }); } catch { /* ok */ }
    try { localStorage.setItem("rotn_introdone", "1"); } catch { /* ok */ }
    if (skipped || !DOM) { revealing = false; return; }
    reveal(s);
  }
  function reveal(s) {
    const o = document.createElement("div"); o.id = "ixreveal"; o.className = "ix-reveal";
    const rest = (st(s).restGot || []).slice(0, 6);
    let mu = ""; try { mu = typeof ASSETS !== "undefined" && ASSETS.url ? ASSETS.url("map-world") : ""; } catch { /* below */ }
    if (!mu) mu = "map-world.webp";   // the painted world map ships with the game
    const hp = (typeof WORLD !== "undefined" && WORLD.norm && WORLD.norm.Helgen) || [0.532, 0.7952];
    o.innerHTML = `${mu ? `<div class="ixr-map" style="--hx:${(hp[0] * 100).toFixed(1)}%;--hy:${(hp[1] * 100).toFixed(1)}%"><img src="${esc(mu)}" alt="" draggable="false"><i class="ixr-pin"></i></div>` : ""}<div class="ixr-card"><h1>${esc(T("Skyrim"))}</h1><p>${esc(T("The world is open. Your road starts here, at Helgen."))}</p>
      <p class="ixr-q">${esc(T(NEXT_Q))}</p>${rest.length ? `<p class="ixr-got">${esc(T("Torvar found a satchel with the rest of your things:"))} ${rest.map(esc).join(", ")}</p>` : ""}
      <button class="btn pri" data-ixr="go">${esc(T("Begin"))}</button></div>`;
    document.body.appendChild(o);
    const mw = document.getElementById("mapwrap"); if (mw && !reduce()) { mw.classList.remove("ix-zoom"); void mw.offsetWidth; mw.classList.add("ix-zoom"); setTimeout(() => mw.classList.remove("ix-zoom"), 4200); }
    sfx("dragon", 0.6); sfx("arrive", 1.4);
    const end = () => {
      revealing = false; o.classList.add("out"); setTimeout(() => o.remove(), 400);
      try { window.scrollTo(0, 0); for (const e of document.querySelectorAll("#app, main, .tabbody, .scroll")) e.scrollTop = 0; } catch { /* fine */ }   // [firsthour] land on the map itself, not halfway down the page
    };
    o.addEventListener("click", (e) => { if (e.target.closest("[data-ixr]") || e.target === o) end(); });
    setTimeout(() => { if (o.isConnected) o.classList.add("show"); }, 50);
  }

  /* ------------------------------------------------------------------ cold open (before character creation)
     placeholder cinematic: still paintings that slowly pan, letterbox bars, captions word by word, sound stingers */
  const SHOTS = [
    ["intro-cart", ["Fourth Era, year 201. The roads of Skyrim are not safe.", "You were taken on one of them. You don't remember how."], "page"],
    ["intro-dragon", ["Then the sky over Helgen split open.", "Something old came back."], "dragon"],
    ["intro-dark", ["Stone. Fire. Darkness.", "And then, a voice."], "shout"],
  ];
  function coldOpen(onDone) {
    if (!DOM) return onDone && onDone();
    if (typeof SCENES !== "undefined") {   // [nc-scenes] the shared story player (scenes.js): pans, letterbox, word-by-word captions, skip
      const c = SCENES.play({ id: "intro_cold", title: { en: "Story. Tap to go on." }, shots: SHOTS.map(([art, lines, snd], i) => ({ kind: "still", art, lines, sfx: snd, sfxAt: 200, pan: i % 2 ? "out" : "in" })) },
        { id: "ixcold", onDone: () => onDone && onDone() });
      if (c) return () => c.skip();
    }
    let i = 0, timers = [], over = false;
    const c = document.createElement("div"); c.id = "ixcold"; c.className = "ix-cold"; c.setAttribute("role", "dialog"); c.setAttribute("aria-label", T("Story. Tap to go on."));
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const finish = () => { if (over) return; over = true; clear(); c.classList.add("out"); setTimeout(() => c.remove(), 450); onDone && onDone(); };
    const show = () => {
      clear();
      if (i >= SHOTS.length) return finish();
      const [key, lines, snd] = SHOTS[i];
      c.innerHTML = `<div class="ixc-bar t"></div><div class="ixc-pic${reduce() ? "" : " pan" + (i % 2)}">${typeof INTROART !== "undefined" ? INTROART.html(key, "ixc-img", 1280, 720) : ""}</div><div class="ixc-bar b"></div>
        <p class="ixc-cap sc-cap" aria-live="polite"></p><button class="ixc-skip sc-skip" data-ixc="skip">${esc(T("Skip"))}</button><span class="ixc-n">${i + 1}/${SHOTS.length}</span>`;
      if (typeof INTROART !== "undefined") INTROART.paint(c);
      sfx(snd, 0.2);
      const cap = c.querySelector(".ixc-cap");
      const words = lines.map((l) => RNL(T(l))).join(" ¶ ").split(" ");   // our own names on the whole line: the caption shows a word at a time
      let at = 400;
      for (const w of words) { timers.push(setTimeout(() => { if (w === "¶") cap.insertAdjacentHTML("beforeend", "<br>"); else cap.insertAdjacentText("beforeend", (cap.textContent && !cap.innerHTML.endsWith("<br>") ? " " : "") + w); }, at)); at += w === "¶" ? 500 : 140 + w.length * 22; }
      timers.push(setTimeout(() => { i++; show(); }, at + 1800));
    };
    c.addEventListener("click", (e) => { if (e.target.closest("[data-ixc=skip]")) return finish(); i++; show(); });
    document.body.appendChild(c); show();
    return finish;
  }
  /* New Character: the cold open first? (not for automated tests, not when this phone already escaped once) */
  function wantCold() {
    if (!DOM) return false;
    if (/[?&]notut/.test(location.search)) return false;
    if (navigator.webdriver && !/[?&]intro/.test(location.search)) return false;
    try { if (localStorage.getItem("rotn_introdone")) return false; } catch { /* ok */ }
    return true;
  }
  const wantPlay = () => DOM && !/[?&]notut/.test(location.search) && (!navigator.webdriver || /[?&]intro/.test(location.search));
  const veteran = () => { try { return !!localStorage.getItem("rotn_introdone"); } catch { return false; } };
  /* the line on character creation's Start tab */
  const optionHTML = () => (wantPlay() ? `<label class="ix-opt"><input type="checkbox" id="ixskip"${veteran() ? " checked" : ""}> ${esc(T("Skip the escape (for players who know the game)"))}</label>` : "");
  const skipPicked = () => DOM && !!document.getElementById("ixskip")?.checked;

  /* ui.js: once the game screen is up */
  function mount(o) {
    api = o;
    const s = S();
    if (s && active(s)) setTimeout(() => { if (active(S())) { if (blocking()) away(beatOf(S()).goal); else render(); } }, 400);
  }
  /* party invites etc. ask: is this hero still in the cell? */
  return { revealing: () => revealing, QID, GUIDE, BEATS, QLINE, PILLARS, begin, active, done, beatOf, ready, advance, loot, wearOld, takeBack, solution, turnPillar, pull, readTome, finish, skip, mark,
    mount, render, close, coldOpen, wantCold, wantPlay, optionHTML, skipPicked, reveal };
})();
if (typeof module !== "undefined") module.exports = INTRO;
