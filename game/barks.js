/* barks.js: voice-like barks. [OURS] (feel pass)
   No words, no recorded actors: short hums, grunts, breaths and laughs made by tools/sfxgen.py (sfx-bark-<kind>-<m|f>-N.mp3).
     greet    a friendly "mm-hm!"            hm      a merchant's / guard's "hm?"      grumble  an unfriendly "hmph"
     laugh    the innkeeper's warm laugh     effort  a short "hup!" as you swing      hurt     the breath knocked out of you
     knock    a groan and a tired breath when someone is knocked down (followers are knocked down, never killed)
   Voices differ by sex (two sets) and by race (the same voice a little deeper or higher), and each townsperson keeps
   their own pitch. They are SPARSE on purpose: a minimum gap between any two, a gap per kind, a chance per moment and at
   most 6 a minute (core(), pure, tested in tests/test_barks.js). Settings → Sound → Voices turns them off.
   Where they come from (no fight or screen code changed):
     - a townsperson's greeting card (NPCART.talk) the first time you open their place: greet / hm / grumble by mood,
       the innkeeper laughs now and then;
     - fight sounds the game already plays: your swing after "your turn" → effort (1 in 4), a blow during the foe's
       turn → hurt (1 in 3), a knockdown → knock. */
const BARKS = (() => {
  const RULES = {   // kind: [own gap s, chance]
    greet: [10, 0.7], hm: [8, 0.6], grumble: [10, 0.7], laugh: [40, 0.45], effort: [5, 0.25], hurt: [4, 0.34], knock: [2.5, 1],
  };
  const MIN_GAP = 3.5, PER_MIN = 6;
  /* the voice of a race: playback rate (1 = as made) */
  const RACE = { orc: 0.86, nord: 0.94, redguard: 0.96, imperial: 1, breton: 1.02, dunmer: 1.01, bosmer: 1.07, altmer: 1.04, khajiit: 0.92, argonian: 0.9 };
  const hash = (s) => { let h = 2166136261; for (const c of String(s || "")) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };

  // ------------------------------------------------------------ pure: may this bark play now?
  function core() {
    const last = {}, recent = [];
    let lastAny = -1e9;
    /* t in seconds, r = a random 0..1; → true (play it, recorded) / false */
    function may(kind, t, r) {
      const R = RULES[kind]; if (!R) return false;
      while (recent.length && t - recent[0] > 60) recent.shift();
      if (t - lastAny < MIN_GAP || t - (last[kind] ?? -1e9) < R[0] || recent.length >= PER_MIN) return false;
      if (r >= R[1]) { last[kind] = t - R[0] * 0.5; return false; }   // skipped by chance: try again a little later, not at once
      last[kind] = lastAny = t; recent.push(t);
      return true;
    }
    return { may, recent };
  }
  /* who is speaking → { sex: "m"|"f", rate } (a stable little pitch per person) */
  function voice(who) {
    const w = who || {}, h = hash(w.name || w.id || "");
    const sex = w.sex === "f" || w.sex === "m" ? w.sex : h % 2 ? "f" : "m";
    const race = String(w.race || "").toLowerCase().replace(/[^a-z]/g, "");
    const rate = (RACE[race] || 1) * (0.96 + (h % 9) * 0.01);
    return { sex, rate: Math.round(rate * 1000) / 1000 };
  }
  /* a townsperson's greeting line → which bark */
  function moodOf(role, line, r) {
    const l = String(line || "");
    if (/wanted|hands where I can see|make it quick|come quietly|no rooms|get out|go away|what do you want|leave/i.test(l)) return "grumble";
    if (role === "innkeeper" && r < 0.35) return "laugh";
    if (role === "guard") return r < 0.5 ? "hm" : "grumble";
    if (["merchant", "smith", "wizard", "alchemist", "fence", "steward"].includes(role)) return r < 0.5 ? "hm" : "greet";
    return "greet";
  }

  // ------------------------------------------------------------ the browser part
  const C = core();
  const DOM = typeof document !== "undefined" && typeof window !== "undefined";
  const rnd = () => (typeof VRAND === "function" ? VRAND() : Math.random());
  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
  const on = () => { try { return typeof SOUND !== "undefined" && SOUND.settings.barks !== false && !(DOM && document.hidden); } catch (e) { return false; } };
  /* play one; who = { sex, race, name } */
  function say(kind, who, force) {
    if (!on() || !RULES[kind]) return false;
    const v = voice(who), name = `bark-${kind}-${v.sex}`;
    if (typeof SOUND === "undefined" || (SOUND.has && !SOUND.has(name))) return false;
    if (!force && !C.may(kind, now(), rnd())) return false;
    try { SOUND.fx(name, 0.05, { rate: v.rate }); } catch (e) { return false; }
    return true;
  }
  let lastShop = "", tapAt = -1e9;
  if (DOM) document.addEventListener("pointerdown", () => { tapAt = now(); }, { capture: true, passive: true });
  /* a place's greeting card: bark once when you open it (not on every redraw) */
  if (typeof NPCART !== "undefined" && NPCART.talk && !NPCART.talk.__bark) {
    const talk0 = NPCART.talk;
    NPCART.talk = function (town, section, s) {
      const html = talk0.apply(this, arguments);
      try {
        const key = town + "|" + section;
        if (html && key !== lastShop && now() - tapAt < 1.5) {
          const n = NPCART.who(town, section);
          if (n) setTimeout(() => say(moodOf(n.role, NPCART.greeting(n, s), rnd()), n), 250);
        }
        lastShop = html ? key : "";
      } catch (e) { /* voices never break the game */ }
      return html;
    };
    NPCART.talk.__bark = true;
  }
  /* the hero's own voice from fight sounds the game already plays */
  let turn = null, turnAt = -1e9;
  function hero() { try { const s = window.__dbg?.save?.(); return s ? { sex: s.sex, race: s.race, name: s.name } : null; } catch (e) { return null; } }
  function onFx(name) {
    const t = now();
    if (name === "turn-me" || name === "turn-foe") { turn = name; turnAt = t; return; }
    if (t - turnAt > 6) turn = null;
    if (name === "knockdown") { say("knock", hero() || {}); return; }
    if (turn === "turn-me" && /^swing|^hit-axe|^hit-mace|^hit-crit/.test(name)) say("effort", hero() || {});
    else if (turn === "turn-foe" && /^hit(-2)?$|^hit-crit/.test(name)) say("hurt", hero() || {});
  }
  return { RULES, MIN_GAP, PER_MIN, RACE, core, voice, moodOf, say, onFx };
})();
if (typeof module !== "undefined") module.exports = BARKS;
