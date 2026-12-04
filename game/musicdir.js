/* musicdir.js: the music director. [OURS] (feel pass)
   Decides WHICH piece of music fits the moment; sound.js plays it (streams mus-<slot>.mp3, crossfades, volume, mute,
   background fade). Every situation has a SLOT, and every slot falls back to the nearest one we already have a file
   for, so a new piece (made later, see MUSIC_LIST.md) only needs its file dropped into game/ and listed in audio.json.

   The moment → slots, best first (pick(), pure, tested in tests/test_musicdir.js):
     title screen        title
     story scene         story-<tone> → story → (the scene's own mood chain)
     fight               boss-dragon / boss / combat-raid → combat
     dungeon             dungeon-realm (demon gates) / dungeon-deep (old deep ruins, the Deepvault) → dungeon
     inn                 inn → town
     town                festival (a festival is on) → town-night (after dark) → town-<region> → town
     on the road         snow (snowfall) → camp (by your fire) → ride (on horseback, by day) → night (after dark)
                         → <region> → snow (cold lands) → explore
   Regions: tundra, pineforest, snowfield, marsh, reach, rift, hotsprings, coast, ashlands (the old holds) and the new
   campaign's farnorth, ashfold, deepvault.

   Like the classic game, wandering music is not wall-to-wall: when a road / town / night / dungeon piece ends there is
   a quiet gap (25–90 s, only the world's own sounds) before the next one, and the next one is never one of the last two
   played. Fights, the title, inns and festivals keep playing without gaps.
   Stingers (short pieces over the music, which ducks under them): victory, defeat, level up, quest completed, a new
   place found. Without a sting file the game's own sound effect is the sting, as before.
   Fades: into a fight fast (~1 s), out of a fight slow (~4 s), everything else ~3 s.
   Tension: when your heartbeat starts (low health in a fight) the music closes in (a low-pass) and opens again after.
   Settings → Sound: music on/off per situation (fights, towns and inns, the road, dungeons), quiet gaps on/off. */
const MUSICDIR = (() => {
  const COLD = ["snowfield", "farnorth"];
  /* every slot: cat = which "music in …" switch covers it; gap = quiet gap after each piece; doc = for MUSIC_LIST.md */
  const SLOTS = {
    title: { cat: "always", gap: false },
    story: { cat: "always", gap: false }, "story-dark": { cat: "always", gap: false }, "story-hope": { cat: "always", gap: false },
    combat: { cat: "fight", gap: false }, "combat-raid": { cat: "fight", gap: false }, boss: { cat: "fight", gap: false }, "boss-dragon": { cat: "fight", gap: false },
    dungeon: { cat: "dungeon", gap: true }, "dungeon-deep": { cat: "dungeon", gap: true }, "dungeon-realm": { cat: "dungeon", gap: true },
    inn: { cat: "town", gap: false }, festival: { cat: "town", gap: false }, town: { cat: "town", gap: true }, "town-night": { cat: "town", gap: true },
    explore: { cat: "road", gap: true }, night: { cat: "road", gap: true }, snow: { cat: "road", gap: true }, ride: { cat: "road", gap: true }, camp: { cat: "road", gap: true },
  };
  const REGIONS = ["tundra", "pineforest", "snowfield", "marsh", "reach", "rift", "hotsprings", "coast", "ashlands", "farnorth", "ashfold", "deepvault"];
  for (const r of REGIONS) { SLOTS[r] = { cat: "road", gap: true }; SLOTS["town-" + r] = { cat: "town", gap: true }; }
  const STINGS = ["victory", "defeat", "levelup", "quest", "discover"];
  /* hold / zone name (game data) → region slot */
  const HOLD = { Whiterun: "tundra", Falkreath: "pineforest", "The Pale": "snowfield", Winterhold: "snowfield", Hjaalmarch: "marsh",
    "The Reach": "reach", "The Rift": "rift", Eastmarch: "hotsprings", Haafingar: "coast", Solstheim: "ashlands",
    "Far-North": "farnorth", Ashfold: "ashfold", Deepvault: "deepvault" };

  // ------------------------------------------------------------ the pure part
  /* sit: { mood: title|day|night|dungeon|combat, scene: wild|town|inn|forge|dungeon|title, region, weather, boss, dragon,
            raid, festival, story: { tone? } | null, realm, deep, riding, camp } → slot keys, best first (no duplicates) */
  function pick(sit) {
    const s = sit || {}, out = [], add = (...k) => { for (const x of k) if (x && !out.includes(x)) out.push(x); };
    const m = s.mood, sc = s.scene, r = REGIONS.includes(s.region) ? s.region : null;
    if (m === "title" || sc === "title") { add("title"); return out; }
    if (s.story) add(s.story.tone ? "story-" + s.story.tone : null, "story");
    if (m === "combat") {
      if (s.boss) add(s.dragon ? "boss-dragon" : null, "boss");
      if (s.raid) add("combat-raid");
      add("combat");
      return out;
    }
    if (m === "dungeon" || sc === "dungeon") { add(s.realm ? "dungeon-realm" : null, s.deep || r === "deepvault" ? "dungeon-deep" : null, "dungeon"); return out; }
    if (sc === "inn") { add("inn", r ? "town-" + r : null, "town"); return out; }
    if (sc === "town" || sc === "forge") { add(s.festival ? "festival" : null, m === "night" ? "town-night" : null, r ? "town-" + r : null, "town"); return out; }
    const snow = /^(snow|blizzard)$/.test(s.weather || "");
    add(snow ? "snow" : null, s.camp ? "camp" : null, s.riding && m !== "night" ? "ride" : null, m === "night" ? "night" : null, r,
      r && COLD.includes(r) ? "snow" : null, "explore");
    return out;
  }
  /* the first slot that has music (have(slot) → true) and isn't switched off; null = silence (the world's sounds only) */
  function choose(list, have, off = {}) {
    for (const k of list) {
      if (!have(k)) continue;
      const c = (SLOTS[k] || {}).cat || "road";
      return c !== "always" && off[c] ? null : k;   // the best piece we have is in a muted situation: quiet, don't play a worse fit
    }
    return null;
  }
  /* crossfade time constants (seconds; a fade is done after ~4 of these) from one slot to the next */
  function fade(from, to) {
    const cat = (k) => (k ? (SLOTS[k] || {}).cat || "road" : null);
    if (cat(to) === "fight") return { in: 0.25, out: 0.3 };            // a fight bursts in
    if (cat(from) === "fight") return { in: 1.4, out: 1.0 };           // and lets go slowly
    if (from === "title") return { in: 1.0, out: 0.9 };
    return { in: 0.8, out: 0.7 };
  }
  /* the quiet after a piece ends (ms); rnd 0..1 */
  function gap(slot, rnd, gapsOn = true) {
    const S0 = SLOTS[slot];
    if (!gapsOn || !S0 || !S0.gap) return 0;
    return Math.round(25000 + 65000 * Math.max(0, Math.min(1, rnd)));
  }
  /* rotation: a random file of this slot, never one of the last two played (when there are enough) */
  function nextFile(files, hist, rnd) {
    if (!files.length) return null;
    const recent = hist.slice(-Math.min(2, files.length - 1));
    const pool = files.filter((f) => !recent.includes(f));
    return (pool.length ? pool : files)[Math.floor(Math.max(0, Math.min(0.999, rnd)) * (pool.length || files.length))];
  }
  const holdSlot = (h) => HOLD[h] || null;

  // ------------------------------------------------------------ settings (kept with the other sound settings)
  const OFFKEY = { fight: "musOffFight", town: "musOffTown", road: "musOffRoad", dungeon: "musOffDungeon" };
  function settings() { try { return (typeof SOUND !== "undefined" && SOUND.settings) || {}; } catch (e) { return {}; } }
  function off() { const c = settings(), o = {}; for (const [k, v] of Object.entries(OFFKEY)) o[k] = !!c[v]; return o; }
  const gapsOn = () => settings().musGaps !== false;

  // ------------------------------------------------------------ the browser part: read the moment from the game
  function region(save) {
    if (!save) return null;
    try {
      const p = [save.x, save.y];
      const z = typeof NCREGIONS !== "undefined" && NCREGIONS.ON && NCREGIONS.zoneAt ? NCREGIONS.zoneAt(p, save) : null;
      if (z && HOLD[z]) return HOLD[z];
      const h = typeof G !== "undefined" && G.holdAt ? G.holdAt(p) : null;
      return HOLD[h] || null;
    } catch (e) { return null; }
  }
  /* sound.js asks: { mood, amb (the ambience state), save } → slot keys, best first */
  function want(o) {
    const save = o.save || null, amb = o.amb || {}, d = save && save.dungeon, foe = d && d.room && d.room.enemy;
    let story = null;
    try {
      const p = typeof SCENES !== "undefined" ? SCENES.playing : null;
      if (p) { const def = SCENES.get && SCENES.get(p.id); story = { tone: (def && def.music) || null }; }
    } catch (e) { /* no scene */ }
    let festival = false;
    try { festival = typeof FEST !== "undefined" && !!FEST.active(); } catch (e) { /* none */ }
    const tags = (foe && foe.tags) || [];
    return pick({
      mood: o.mood, scene: amb.scene, weather: amb.weather, region: region(save),
      boss: !!(foe && foe.boss), dragon: tags.includes("dragon") || /dragon/i.test((foe && foe.name) || ""), raid: !!amb.raid,
      festival, story, realm: !!amb.realm || !!(d && d.realm), deep: !!amb.dwemer, riding: !!amb.riding, camp: !!amb.camp,
    });
  }

  // ------------------------------------------------------------ Settings → Sound rows (ui.js settingsHTML / settingsAction)
  const ROWS = [["musOffFight", "Music in fights"], ["musOffTown", "Music in towns and inns"], ["musOffRoad", "Music on the road"], ["musOffDungeon", "Music in dungeons"]];
  function settingsHTML(seg) {
    const c = settings();
    return ROWS.map(([k, l]) => `<div class="setrow"><span>${l}</span>${seg(k, [[false, "On"], [true, "Off"]], !!c[k])}</div>`).join("")
      + `<div class="setrow"><span>Quiet between songs</span>${seg("musGaps", [[true, "On"], [false, "Off"]], c.musGaps !== false)}</div>`
      + `<div class="setrow"><span>Voices (hums and grunts)</span>${seg("barks", [[true, "On"], [false, "Off"]], c.barks !== false)}</div>`;
  }
  function pref(k, v) {
    if (!/^(musOff(Fight|Town|Road|Dungeon)|musGaps|barks)$/.test(k) || typeof SOUND === "undefined") return false;
    SOUND.set(k, v === "true" || v === true);
    return true;
  }
  return { SLOTS, REGIONS, STINGS, HOLD, pick, choose, fade, gap, nextFile, holdSlot, want, off, gapsOn, settingsHTML, pref };
})();
if (typeof module !== "undefined") module.exports = MUSICDIR;
