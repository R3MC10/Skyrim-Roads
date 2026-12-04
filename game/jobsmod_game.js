/* jobsmod_game.js: JMRHYTHM, the bard's show at an inn (jobsmod.js). [OURS] Since the mini-game rework (part 4) the show
   is MGBARD (mg_bard.js): compose, then shape the loudness; nothing is timed. Below: the OLD rhythm game's pure rules.
   Notes fall down the lanes toward a gold line; hit each one as it crosses the line.
     PHONE: 3 wide lanes, tap the lane with your thumb (anywhere in it).
     PC:    4 lanes, keys D F J K (or the arrow keys ← ↓ ↑ →); the lanes and keys are shown under the line.
   Both read the SAME timing windows (fair on both): Perfect within 70 ms, Good within 150 ms, widened by Speechcraft
   and the Crowd Pleaser perk (w). Harder songs (higher tier) are faster and have more notes and some quick pairs.
   Score 0..1 = (Perfect + 0.6 × Good) / notes. Pure parts (chart, judge, score) are tested in Node; the rest only runs
   on a page. Timing uses performance.now(), never frame counts, so slow phones are fair. Escape / "Stop" ends early
   (notes not played count as misses). Settings → Fights → Mini-game controls (Auto / Phone / PC) picks the layout. */
const JMRHYTHM = (() => {
  const DOM = typeof document !== "undefined";
  const PERFECT = 70, GOOD = 150, FALL = 1500, LEAD = 1400, TAIL = 700;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rng = (seed) => { let a = (seed >>> 0) || 1; return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; };
  const hash = (str) => [...String(str)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

  /* the notes of a song: [{t (ms from start), lane}], always the same for the same song, tier and lane count */
  function chart(songId, tier = 1, bpm = 100, lanes = 3) {
    const r = rng(hash(songId + "|" + lanes)), beat = 60000 / bpm, n = 14 + tier * 4, out = [];
    let t = LEAD, lane = Math.floor(r() * lanes);
    while (out.length < n) {
      out.push({ t: Math.round(t), lane });
      const step = r();
      lane = (lane + 1 + Math.floor(r() * (lanes - 1))) % lanes;   // never the same lane twice in a row
      if (tier >= 3 && step < 0.22) t += beat / 2;                   // a quick pair
      else if (step > 0.85) t += beat * 2;                           // a rest
      else t += beat;
    }
    return out;
  }
  /* timing error (ms) → "perfect" | "good" | "miss"; w widens the windows (1 = normal) */
  function judge(err, w = 1) {
    const e = Math.abs(err);
    if (e <= PERFECT * w) return "perfect";
    if (e <= GOOD * w) return "good";
    return "miss";
  }
  function score(res) {
    const n = res.length || 1, p = res.filter((x) => x === "perfect").length, g = res.filter((x) => x === "good").length;
    return clamp((p + 0.6 * g) / n, 0, 1);
  }
  const label = (sc) => (sc >= 0.8 ? "great" : sc >= 0.5 ? "good" : sc >= 0.25 ? "shaky" : "flop");
  const pcOn = () => { try { return typeof MINIGAME !== "undefined" && MINIGAME.pcOn ? MINIGAME.pcOn() : false; } catch (e) { return false; } };

  // ====================================================================== the screen (page only)
  const KEYS = [["KeyD", "ArrowLeft"], ["KeyF", "ArrowDown"], ["KeyJ", "ArrowUp"], ["KeyK", "ArrowRight"]];
  const KEYTXT = ["D", "F", "J", "K"];
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sfx = (n) => { try { if (typeof SOUND !== "undefined" && SOUND.fx) SOUND.fx(n); } catch (e) { /* no sound */ } };
  /* opts: { song, title, tier, bpm, w, pc (force layout), words: {stop, hint, perfect, good, miss, done} }; done(score, res) */
  /* [mgacts] the show itself is now MGBARD (mg_bard.js on the shared core): compose the chords, then shape the loudness.
     Nothing is timed. chart / judge / score above stay for old saves and tests (the old rhythm game's rules). Auto = an
     average show (0.5); backing out (Escape / closing) means no show at all. */
  let st = null;
  function open(opts, done) {
    if (!DOM) return false;
    close();
    if (typeof MGCORE === "undefined" || typeof MGBARD === "undefined" || !MGBARD.bard) { done(0.45); return true; }
    const S = st = { opts, done };
    S.run = MGCORE.play(MGBARD.bard, document.body, { song: opts.song, tier: opts.tier || 1 }, {
      w: opts.w || 1, pc: opts.pc, hold: false, leave: true, label: opts.title || "Song", cls: "mcg-ov mga-ov mgd-ov",
      labelOf: (r) => (r.auto ? "" : { great: "The room roars!", good: "Heads nod", shaky: "Polite claps", flop: "A cabbage flies" }[label(r.score)]),
    });
    S.run.then((r) => { if (st !== S) return; st = null; if (!r || r.cancelled) return; done(r.score); });
    return true;
  }
  function finish() { close(); }
  function close() { const S = st; st = null; if (S && S.run) try { S.run.cancel("close"); } catch (e) { /* gone */ } }
  const isOpen = () => !!st;
  return { PERFECT, GOOD, FALL, LEAD, chart, judge, score, label, open, close, finish, isOpen, pcOn, KEYTXT };
})();
if (typeof module !== "undefined") module.exports = JMRHYTHM;
