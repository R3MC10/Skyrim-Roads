/* nc_retire.js: what the NEW CAMPAIGN retires while its switch is on (CAMPAIGN2.md §15.6). [OURS] Hidden behind CAMPAIGN2.
   With CAMPAIGN2.on(S) false nothing here changes a thing: every wrapper hands straight through to the old code.
   With it on:
     - the Dragonborn main quest ("main"), the Civil War (CIVILWAR.LINES) and the Daedric quests (DAEDRIC.LINES) never start,
       can't be joined, and stay out of the Journal (QUESTS.ensure / active / canJoin / join / visible in quests.js ask here);
     - dragons are gone from the early game: no dragon town raids (WEVENTS.activeRaid/nextRaid), no dragon migrations or
       Daedric invasions (WORLDEV.active/upcoming), no dragons on the road (engine.js rollEncounter, ENC "dragonfly"),
       until the endgame flag: S.nc2f.ending / .epilogue / .dragons (§12.6, the thaw);
     - dragon-shout progression stops: Word Walls teach nothing (SHOUTS2.readWall, POWERS.nextWord), POWERS.learnWord
       is a no-op, the Word Wall rumour and the Civil War prisoner escort never show on the road. Shouts can't be used
       (nc_ember.js). Old shout perks stay as hold-overs (perk ids never change; the launch wipe refunds them anyway).
     - mainStage(S): the old "main quest stage" the teaching code (campaign.js lessons, featlock.js) used, worked out from
       the new story (Act I, nc_act1) so features still open as the player moves through the new campaign.
   Server-wide events have no hero: they read the last hero seen by QUESTS.ensure (note()). */
const NCRETIRE = (() => {
  const on = (S) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S);
  let lastS = null;
  const note = (S) => { if (S) lastS = S; };
  const flag = (S, k) => !!(S && S.nc2f && S.nc2f[k]);
  const epiRunning = (S) => !!(S && S.quests && S.quests.nc_epilogue && !S.quests.nc_epilogue.done);   // [nc-act6] the epilogue wakes them at its thaw
  const awake = (S) => flag(S, "epilogue") || flag(S, "dragons") || (flag(S, "ending") && !epiRunning(S));   // the thaw wakes the dragons (§12.6)
  const noDragons = (S) => on(S || lastS) && !awake(S || lastS);
  const RETIRED_MSG = "That old story isn't told in these days. The north has other troubles now.";
  const SIDES_MSG = "The old war of banners is over. The holds argue at the Moot now.";
  function lines() {
    const out = new Set(["main", "masks", "dragonborn", "cw_choice"]);   // [fixes2] + Masks of the Dragon Priests, Miraak's "Dragonborn", the Civil War's "Pick a Side"
    try { if (typeof CIVILWAR !== "undefined") for (const id of CIVILWAR.LINES || Object.keys(CIVILWAR.L || {})) out.add(id); } catch (e) { /* not loaded */ }
    try { if (typeof DAEDRIC !== "undefined") for (const id of DAEDRIC.LINES || Object.keys(DAEDRIC.L || {})) out.add(id); } catch (e) { /* not loaded */ }
    try { if (typeof DAWNGUARD !== "undefined") for (const id of DAWNGUARD.LINES || []) out.add(id); } catch (e) { /* not loaded */ }   // [nc-solstheim] the vampire war: our own vampire arc (Thirst Ledger) replaces it
    for (const id of OLD_LINES) out.add(id);
    return out;
  }
  /* [nc-solstheim] other old-Skyrim story lines: the Dwemer Lexicon (Calcelmo's Elder Scroll errand) */
  const OLD_LINES = ["dw_lexicon"];
  /* is this quest line retired for this hero? */
  const retired = (S, id) => on(S) && lines().has(id);
  /* the new story's progress as the old main stage (0..6, -1 before the story starts): Act I stage thresholds per old stage */
  const MAP = [1, 3, 4, 5, 8, 10];   // old 1 Area · 2 magic · 3 (shouts: skipped) · 4 followers/horses · 5 dungeons · 6 enchanting
  function mainStage(S) {
    const v = S && S.quests && S.quests.nc_act1;
    if (!v) return -1;
    const n = v.done ? 99 : +v.stage || 0;
    let k = 0; for (const t of MAP) if (n >= t) k++;
    return k;
  }
  const RETIRED_ENC = new Set(["dragonfly", "wordrumour", "escort", "thalmor", "pilgrims"]);   // [nc-solstheim] + the Thalmor patrol, the High Hrothgar pilgrims
  let wrapped = false;
  /* [lairfix] who sits in an empty dragon lair while the dragons sleep (story picks first, else one per lair by its name) */
  const LAIR_DESC = "A dragon's perch, cold and empty. Something else has made the nest its own.";
  const LAIR_PICK = { "Bonestrewn Crest": "laughing_hound", "Mount Anthor": "blank" };
  const LAIR_POOL = ["masked_knight", "glutton", "oathbound", "cinder_brute", "stillwraith", "blank"];
  function lairKey(place) {
    let id = LAIR_PICK[place];
    if (!id) { let h = 0; for (const c of String(place)) h = (h * 31 + c.charCodeAt(0)) >>> 0; id = LAIR_POOL[h % LAIR_POOL.length]; }
    const key = "nc_lair_" + id;
    if (typeof DUNGEONS !== "undefined" && DUNGEONS.ENEMY && !DUNGEONS.ENEMY[key] && typeof NCHOLLOW !== "undefined") {
      const t = NCHOLLOW.template(id);
      if (!t) return "dragon";
      DUNGEONS.ENEMY[key] = { ...t, name: t.name + " of the Empty Nest", health: Math.round(t.health * 1.6), damage: Math.round(t.damage * 1.1),
        level: Math.max(t.level || 14, 18), danger: "high", boss: true, bossProf: "ncb_herald_" + t.nc, gold: [100, 260], tags: (t.tags || []).filter((x) => x !== "dragon").concat(["elite"]),
        text: "The dragon is gone from its perch. " + t.name + " has made the nest its own, and the bones are new." };
    }
    return typeof DUNGEONS !== "undefined" && DUNGEONS.ENEMY && DUNGEONS.ENEMY[key] ? key : "dragon";
  }

  function wrap() {
    if (wrapped) return; wrapped = true;
    const W = (o, k, fn) => { try { if (o && typeof o[k] === "function") { const f0 = o[k]; o[k] = fn(f0); } } catch (e) { /* fine */ } };
    if (typeof QUESTS !== "undefined") { const v0 = QUESTS.visible; QUESTS.visible = (s, id) => !retired(s, id) && (v0 ? v0(s, id) : true); }   // the Journal's "can join" list
    if (typeof WEVENTS !== "undefined") {
      W(WEVENTS, "activeRaid", (f0) => (t) => (noDragons() ? null : f0(t)));
      W(WEVENTS, "nextRaid", (f0) => (t) => (noDragons() ? null : f0(t)));
    }
    if (typeof WORLDEV !== "undefined") {
      const keep = (ev) => !(ev && (ev.kind === "mig" || ev.kind === "inv"));
      W(WORLDEV, "active", (f0) => (...a) => { const r = f0(...a); return noDragons() ? r.filter(keep) : r; });
      W(WORLDEV, "upcoming", (f0) => (...a) => { const r = f0(...a); return noDragons() ? r.filter(keep) : r; });
    }
    if (typeof POWERS !== "undefined") {
      W(POWERS, "learnWord", (f0) => (s, w) => (on(s) ? undefined : f0(s, w)));
      W(POWERS, "nextWord", (f0) => (s, ...a) => (on(s) ? null : f0(s, ...a)));
    }
    if (typeof SHOUTS2 !== "undefined") W(SHOUTS2, "readWall", (f0) => (s, p) => (on(s) ? null : f0(s, p)));
    /* [lairfix] the dragons sleep until the thaw: an empty dragon perch has been taken by something of the Hollow instead.
       DUNGEONS.enter puts the "dragon" in a lair's one boss room; with the campaign on and the dragons asleep it becomes a lair squatter. */
    if (typeof DUNGEONS !== "undefined") {
      W(DUNGEONS, "enter", (f0) => (s, ...a) => {
        const r = f0(s, ...a);
        try { if (!r && s && s.dungeon && s.dungeon.boss === "dragon" && on(s) && !awake(s)) s.dungeon.boss = lairKey(s.dungeon.place); } catch (e) { /* the dragon stays */ }
        return r;
      });
      W(DUNGEONS, "describe", (f0) => (name, ...a) => {
        const i = DUNGEONS.info && DUNGEONS.info(name);
        return i && i.theme === "lair" && noDragons() ? LAIR_DESC : f0(name, ...a);
      });
    }
    /* [fixes2] the old dragon-priest masks quest: never offered, no lair markers, no priest bosses waiting in the lairs */
    if (typeof PRIESTS !== "undefined") {
      W(PRIESTS, "shouldStart", (f0) => (s, ...a) => (on(s) ? false : f0(s, ...a)));
      W(PRIESTS, "questOn", (f0) => (s, ...a) => (on(s) ? false : f0(s, ...a)));
      W(PRIESTS, "marker", (f0) => (s, ...a) => (on(s) ? null : f0(s, ...a)));
      W(PRIESTS, "onEnter", (f0) => (s, ...a) => (on(s) ? undefined : f0(s, ...a)));
    }
    /* [fixes2] Skyrim's Daedric princes stay background only: no black-shrine contracts while the new campaign is on */
    if (typeof BARGAIN !== "undefined") {
      W(BARGAIN, "canOffer", (f0) => (s, ...a) => (on(s) ? false : f0(s, ...a)));
      W(BARGAIN, "rollEvent", (f0) => (s, ...a) => (on(s) ? null : f0(s, ...a)));
    }
    /* [fixes2] the Civil War's "Pick a Side" courier never comes */
    if (typeof SIDEQ !== "undefined") W(SIDEQ, "sync", (f0) => (s, ...a) => (on(s) ? null : f0(s, ...a)));
    /* [fixes2] inn whispers about a dragon roosting nearby wait for the endgame */
    if (typeof LIVING !== "undefined" && LIVING.WH && LIVING.WH.dragon) {
      const d = LIVING.WH.dragon, w0 = d.where;
      try { Object.defineProperty(d, "where", { get: () => (noDragons() ? [] : w0), configurable: true }); } catch (e) { /* frozen */ }
    }
    /* [nc-solstheim] retired lines can't be joined by any path (Dawnguard's side lines bypass QUESTS.canJoin's own check) */
    if (typeof QUESTS !== "undefined") {
      W(QUESTS, "canJoin", (f0) => (s, id) => (retired(s, id) ? false : f0(s, id)));
      W(QUESTS, "join", (f0) => (s, id) => (retired(s, id) ? RETIRED_MSG : f0(s, id)));
    }
    if (typeof DAWNGUARD !== "undefined") {
      W(DAWNGUARD, "canChoose", (f0) => (s, ...a) => (on(s) ? false : f0(s, ...a)));
      W(DAWNGUARD, "choose", (f0) => (s, ...a) => (on(s) ? RETIRED_MSG : f0(s, ...a)));
    }
    /* [nc-solstheim] the Stormcloak / Legion / Dominion side pick (the old Civil War's meta) is over: the Moot replaces it */
    if (typeof SIDES !== "undefined") {
      W(SIDES, "shouldPrompt", (f0) => (s, ...a) => (on(s) ? false : f0(s, ...a)));
      W(SIDES, "needsPick", (f0) => (s, ...a) => (on(s) ? false : f0(s, ...a)));
      W(SIDES, "pick", (f0) => (s, ...a) => (on(s) ? { err: SIDES_MSG } : f0(s, ...a)));
    }
    /* [nc-solstheim] guard barks: no "Dragonborn!", no Thalmor talk while the new campaign is on */
    if (typeof IMM !== "undefined" && IMM.BARKS) {
      const B = IMM.BARKS;
      const swap = (k, mine) => { const v0 = B[k]; if (!v0) return; try { Object.defineProperty(B, k, { get: () => (on(lastS) ? mine : v0), configurable: true, enumerable: true }); } catch (e) { /* frozen */ } };
      swap("dragon", ["You're the one who brought down a dragon? I'd buy you a drink if I weren't on duty.", "Dragon-slayer. Never thought I'd say that to anyone.", "The skies are full of wings again. Glad you're on our side."]);
      swap("elf", ["Keep your elven magic to yourself.", "Long way from home, elf. Mind the cold."]);
    }
    if (typeof ENC !== "undefined" && Array.isArray(ENC.L)) for (const d of ENC.L) if (d && RETIRED_ENC.has(d.id)) {
      const w0 = d.when; d.when = (s, c) => (on(s) ? false : w0 ? w0(s, c) : true);
    }
  }
  wrap();
  /* [fixes2] loading-card tips about retired things (dragon souls, Words of Power, shouts) stay off while they're retired */
  const OLD_TIP = /dragon|Words? of Power|shout|Greybeard|Civil War|Stormcloak|Daedric shrine|Dawnguard|Harkon|Volkihar|Miraak|Thalmor|Blades|Paarthurnax|Alduin/i;
  const tipOk = (tip) => !(noDragons() && OLD_TIP.test(String(tip || "")));
  return { lairKey, LAIR_PICK, LAIR_DESC, on, note, awake, noDragons, retired, lines, OLD_LINES, RETIRED_MSG, SIDES_MSG, mainStage, wrap, tipOk, OLD_TIP, MAP, RETIRED_ENC };
})();
if (typeof module !== "undefined") module.exports = NCRETIRE;
