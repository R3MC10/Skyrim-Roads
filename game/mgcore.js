/* mgcore.js: the shared mini-game core. [OURS] [mgcore]
   Owner (3 Dec 2026): "The minigames should be more unique, they shouldn't be timed, they should be mechanical to
   perform ... uniqueness on mobile and PC", then "AAA quality". Every mini-game in the game is rebuilt on this core, in
   four parts: 1 fight (mg_fight.js, the first user), 2 thief (locks, pockets), 3 craft (forge, enchanting, alchemy),
   4 activities (gathering, hunting, fishing, bard). It knows nothing about turns, fights or saves: input → score →
   result. Pure parts run in node (tests/test_mgcore.js); the screen parts need a page.

   ======================================================================================================== THE API
   1. Define a game once:   MGCORE.define(def)   (returns def)
        def = {
          id: "lockpick",                       // unique; also the key of its tips and first-time lesson
          tip: "One line of rules",             // shown on plays 2-3 (and on "?"); tipPC: the PC wording
          setup(ctx) -> puzzle                  // PURE. ctx = { g, w, rnd, pc, quick, o }: g = what is being done (the
                                                //   caller's object), w = tolerance (1 normal; skill / perks / Easy timing
                                                //   widen it), rnd = random 0..1, pc = mouse+keys, quick = the short version
                                                //   (see 4). puzzle.vb = [x, y, w, h] picture box (default 0 0 100 100).
          score(puzzle, answer, ctx) -> { score 0..1, parts }   // PURE. Use fromError(err, tol × ctx.w) (see 6).
          sim(puzzle, skill 0..1, rnd, ctx) -> answer           // PURE. A model player; 0.5 = average (balance).
          view(api, puzzle)                     // SCREEN. Draw, wire input, call api.done(answer) exactly once.
          viewPC(api, puzzle)                   // optional: a different PC game (mouse + keys) on the same puzzle.
          demo(puzzle, pc) -> { strokes, taps, keys, line }     // optional: the first-time ghost-hand lesson.
          reveal(api, puzzle, answer, r)        // optional: a last flourish when it ends.
        }
   2. Play it:   const run = MGCORE.play(def, host, g, o)  → a Promise of the result, plus run.cancel(why)
        o = { label, icon, hint, cls (extra classes on the overlay), w (tolerance), pc (force mouse+keys / touch),
              quick, rnd, onProgress(p 0..1) (how far the player got: for teammates' bars), labelOf(result) (the word
              stamped at the end), hold (false: don't freeze the scene underneath via FIGHTHOLD),
              signal (an AbortSignal: aborting cancels), limit (ms, OPT-IN, see 4), limitScore }
        result = { score 0..1, tier "perfect" | "good" | "poor", parts, answer, id }
               | { ..., auto: true }        the player pressed Auto (an average result: score 0.5, Good)
               | { cancelled: true, score: null, tier: null }   run.cancel() / signal aborted: the overlay is gone at once
               | { ..., timedOut: true }    only when the caller set o.limit
        Nothing in the core counts down. A game ends when the player finishes the gesture, presses Auto, or the caller
        cancels it. Callers map score to their own effect (fights: MINIGAME.grade → Perfect / Good / Miss).
   3. Without a screen:   MGCORE.auto(def) (the Auto result) · MGCORE.scoreOf(def, g, answer, o) (score a known answer:
        replays, a result a teammate sent) · MGCORE.simulate(def, g, skill, o) (a model player: AI allies, sims) ·
        MGCORE.calibrate(def, g, n, skill, seed, w, quick) (tier shares over n plays, for tuning against TARGET).
   4. Quick and real-time use (e.g. a game that has to fit inside a running time bar): pass o.quick = true and each game
        gives its short version (one blow, the school's simplest rune, no feints...), same scoring scale. If the mode is
        truly real-time the CALLER may add o.limit (ms): the overlay then closes by itself with o.limitScore (default
        0.35). Keep the limit generous; the turn-by-turn fight never sets one. Cancel with run.cancel() or o.signal.
   5. Party play: everything is decided on the player's own device; send only the result (score / tier). The puzzle's
        randomness is local and never needs to match.
   6. [mgthief] Walking away (part 2, thief games; optional, nothing changes without it): o.leave = "Leave it" puts a
        button with that word next to Auto (o.leaveId gives it an id, e.g. the back button's "#lockpick #lpleave"), and
        Escape does the same. It resolves { left: true, score: null, tier: null, answer } at once, where answer is what
        the view's api.leaveAnswer() returns (e.g. how many picks broke before you gave up). o.id sets the overlay's id
        (old screen code and tests look for #lockpick / #pickgame).

   ======================================================================================================== WHAT YOU GET
   - Scoring: fromError(err, tol, goodAt = 2.6): 1..0.75 inside tol (Perfect), 0.75..0.35 out to goodAt × tol (Good),
     then down to 0. TIERS (0.75 / 0.35), tierOf(score), blend(parts). TARGET = the old games' average spread (25%
     Perfect, 55% Good, 20% Miss): calibrate each game so the model player at skill 0.5 lands near it.
   - Geometry: dist, angOf (deg, 0 = right, 90 = down), angDiff, dir8 / DIRS / DIR_ANG (8 compass names U UR R ...),
     resample, pathLen, bbox, centroid, normalize.
   - Shapes (runes, sigils, any traced figure): compare(strokes, template) → { err, chamfer, path, coverage } (point to
     line distance, size-free; one-stroke shapes also check direction), recognize(strokes, list), glyphOf(template)
     (the shape as an 8-way key path, "|" = pen up: PC typing), seqErr(typed, wanted), pathD(template) (SVG path).
     Templates: { id, strokes: [[[x, y], ...], ...] } in the picture's units.
   - Gestures and aim: swipe(points) → { ang, len, dir, straight, from, to }, ballistic(), steady() / steadyStep() /
     swayAt() (aim that settles when you hold still: steadiness as a mechanic, not a clock).
   - Keys: keyName(ev) (by code: any layout), DIR_KEYS (WASD + Q E Z C, arrows, number pad → 8 directions), KEY_OF_DIR,
     ARROW, parseSeq("W D Shift+S"), matchSeq(). Keys pressed during the opening flourish are buffered and replayed.
   - Feel (api inside view): api.impact(x, y, {power, kind: fleck|spark|mote, col, ang, spread, sound, haptic}) = hit-stop
     + bloom + gold-ink particles + a shake of the picture + sound + buzz in one call; api.fx.trail(keep) a glowing ink
     trail (set .q 0..1: it brightens as the player gets it right); api.fx.bloom / burst / hitstop; api.press(key) lights
     its key cap with a tock; api.ghost(demo) the lesson; api.sfx(name) (sfx-mg-* from tools/sfxgen.py: mg-ink, mg-rune,
     mg-spark, mg-parry, mg-creak, mg-loose, mg-slash, mg-perfect, mg-tick); api.haptic(tap|tick|step|good|perfect|
     poor|impact|clang|draw) (Settings → Fights → Vibration in mini-games); api.frame(fn(t, dt)) for animation (frozen
     during hit-stop); api.pointer({down, move, up, hover, wheel}) multi-touch strokes in picture units (coalesced
     events: exact lines); api.keys(fn, take); api.progress(p); api.setHint(html); api.cap(key) a key cap.
   - Accessibility: reduced() (Settings → Accessibility → Reduce motion: no shake, no flying particles, still sway),
     Easy timing (ACCESS.zoneEase) widens every tolerance, PAL (Okabe-Ito colours) and every cue also has a shape
     (solid vs dashed, ring vs plate, hatched danger), never colour alone; the Auto button is always there.
   - Tips: the first play shows the ghost-hand lesson (def.demo), plays 2-3 the one-line tip, then only the hint.
   - Sims: rng(seed), gauss(rnd), noisy(template, sigma, rnd) (a human-ish trace), calibrate().
   - Screen tests (navigator.webdriver only): an untouched game gives Auto after 6 s so old tests never hang (?mgwait
     turns that off); the overlay element carries el._mg = { def, puzzle, ctx } for tests. */
const MGCORE = (() => {
  const DOM = typeof document !== "undefined";
  const prefs = () => { try { return JSON.parse(localStorage.getItem("rotn_prefs") || "{}"); } catch (e) { return {}; } };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const R1 = (v) => (+v).toFixed(1);

  // ================================================================== 1. scoring
  /* the old games' grade lines: 0.75+ Perfect, 0.35+ Good (minigame.js grade) */
  const TIERS = { perfect: 0.75, good: 0.35 };
  /* the average player of the old timing games: a quarter Perfect, a fifth Miss (minigame.js simGrade) */
  const TARGET = { perfect: 0.25, good: 0.55, poor: 0.2 };
  const tierOf = (score) => (score >= TIERS.perfect ? "perfect" : score >= TIERS.good ? "good" : "poor");
  const GOOD_AT = 2.6;   // an error this many tolerances out is the last Good
  /* an error and its tolerance → score. err <= tol: Perfect (1..0.75); out to goodAt × tol (default 2.6): Good
     (0.75..0.35); then down to 0 at twice that. Angle games use a longer Good stretch (a near miss of a parry is still
     a guard), shape games the default. */
  function fromError(err, tol, goodAt = GOOD_AT) {
    tol = Math.max(1e-9, tol); const x = Math.max(0, err) / tol;
    if (x <= 1) return 1 - 0.25 * x;
    if (x <= goodAt) return 0.75 - 0.4 * (x - 1) / (goodAt - 1);
    return Math.max(0, 0.35 - 0.35 * (x - goodAt) / goodAt);
  }
  /* several part scores → one: weighted mean, but one very bad part pulls it down (no carrying a miss on looks) */
  function blend(parts) {
    let s = 0, wt = 0, lo = 1;
    for (const [v, w] of parts) { s += clamp(v) * w; wt += w; lo = Math.min(lo, clamp(v)); }
    const m = wt ? s / wt : 0;
    return clamp(0.8 * m + 0.2 * Math.min(m, lo + 0.35));
  }

  // ================================================================== 2. geometry
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const angOf = (dx, dy) => { const a = (Math.atan2(dy, dx) * 180) / Math.PI; return a < 0 ? a + 360 : a; };   // 0 right, 90 down
  const angDiff = (a, b) => { const d = Math.abs((((a - b) % 360) + 540) % 360 - 180); return d; };
  const DIRS = ["R", "DR", "D", "DL", "L", "UL", "U", "UR"];   // index × 45° (screen: y down)
  const DIR_ANG = { R: 0, DR: 45, D: 90, DL: 135, L: 180, UL: 225, U: 270, UR: 315 };
  const dir8 = (ang) => DIRS[Math.round((((ang % 360) + 360) % 360) / 45) % 8];
  const pathLen = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += dist(pts[i - 1], pts[i]); return L; };
  function resample(pts, n) {
    if (!pts || !pts.length) return [];
    if (pts.length === 1) return Array.from({ length: n }, () => [pts[0][0], pts[0][1]]);
    const I = pathLen(pts) / (n - 1); if (!(I > 0)) return Array.from({ length: n }, () => [pts[0][0], pts[0][1]]);
    const out = [[pts[0][0], pts[0][1]]], src = pts.map((p) => [p[0], p[1]]);
    let D = 0;
    for (let i = 1; i < src.length; i++) {
      const d = dist(src[i - 1], src[i]);
      if (D + d >= I && d > 0) {
        const t = (I - D) / d, q = [src[i - 1][0] + t * (src[i][0] - src[i - 1][0]), src[i - 1][1] + t * (src[i][1] - src[i - 1][1])];
        out.push(q); src.splice(i, 0, q); D = 0;
      } else D += d;
    }
    while (out.length < n) out.push([src[src.length - 1][0], src[src.length - 1][1]]);
    return out.slice(0, n);
  }
  function bbox(pts) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; }
  const centroid = (pts) => { let x = 0, y = 0; for (const p of pts) { x += p[0]; y += p[1]; } return [x / pts.length, y / pts.length]; };
  /* scale to a unit box (keeping the shape's proportions) and centre on 0 */
  function normalize(pts) {
    if (!pts.length) return [];
    const b = bbox(pts), s = Math.max(b.w, b.h) || 1, c = centroid(pts);
    return pts.map(([x, y]) => [(x - c[0]) / s, (y - c[1]) / s]);
  }

  // ================================================================== 3. shapes (runes, sigils)
  const N_CLOUD = 48, N_PATH = 40;
  /* spread n points over several strokes, by their lengths */
  function cloud(strokes, n = N_CLOUD) {
    const live = strokes.filter((s) => s && s.length);
    const L = live.map(pathLen), tot = L.reduce((a, b) => a + b, 0) || 1;
    const out = [];
    live.forEach((s, i) => { const k = Math.max(2, Math.round((n * L[i]) / tot)); out.push(...resample(s, k)); });
    return out;
  }
  /* distance from point p to segment a-b */
  function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let t = L ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
  /* mean distance from each point of A to the nearest LINE of the strokes B (point to segment: no sampling error) */
  function toLines(A, Bs) { let t = 0; for (const a of A) { let m = Infinity; for (const s of Bs) for (let i = 1; i < s.length; i++) { const d = segDist(a, s[i - 1], s[i]); if (d < m) m = d; } t += m; } return t / A.length; }
  const COVER_R = 0.06;
  /* centre a drawing on its middle and scale it by its RMS radius (robust: one wobbly corner doesn't rescale it all),
     then to a box about 1 wide, so errors read in "share of the rune's size" */
  function frame(strokes) {
    const pts = cloud(strokes, 64), c = centroid(pts);
    let r = 0; for (const p of pts) r += (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2; r = Math.sqrt(r / pts.length) * 2.6 || 1;
    return strokes.map((st) => st.map(([x, y]) => [(x - c[0]) / r, (y - c[1]) / r]));
  }
  /* how close strokes are to a template. Returns { err, chamfer, path, coverage, strokes } where err is the one to score
     (unit-box units; a careful trace ≈ 0.02-0.03, a sloppy one ≈ 0.06, scribbles 0.15+). Order-free for multi-stroke
     sigils; for one-stroke shapes the direction counts too (a rune traced backwards is a worse rune). */
  function compare(strokes, tpl) {
    const drawn = (strokes || []).filter((s) => s && s.length > 1);
    if (!drawn.length) return { err: 1, chamfer: 1, path: 1, coverage: 0, strokes: 0 };
    const T = tpl.strokes;
    const Dn = frame(drawn), Tn = frame(T);
    // a drawing at a different size than the guide counts a little (a rune is a rune at any size, but not twice as big)
    const bd = bbox([].concat(...drawn)), bt = bbox([].concat(...T)), size = Math.abs(Math.log((Math.max(bd.w, bd.h) || 1) / (Math.max(bt.w, bt.h) || 1)));
    const A = cloud(Dn, N_CLOUD), B = cloud(Tn, N_CLOUD);
    const ch = (toLines(A, Tn) + toLines(B, Dn)) / 2;
    let cov = 0; for (const b of B) { let m = Infinity; for (const s of Dn) for (let i = 1; i < s.length; i++) m = Math.min(m, segDist(b, s[i - 1], s[i])); if (m < COVER_R) cov++; }
    const coverage = cov / B.length;
    let path = ch;
    if (T.length === 1) {
      const a = resample([].concat(...Dn), N_PATH), b = resample(Tn[0], N_PATH);
      let t = 0; for (let i = 0; i < N_PATH; i++) t += dist(a[i], b[i]); path = t / N_PATH;
    }
    let err = T.length === 1 ? 0.65 * ch + 0.35 * path : ch * 1.45;   // (order-free sigils read smaller: same scale as one-stroke runes)
    err += Math.max(0, 0.9 - coverage) * 0.3;                         // traced only part of it
    err += Math.min(3, Math.abs(drawn.length - T.length)) * 0.012;    // a sigil drawn with the wrong number of strokes
    err += Math.max(0, size - 0.15) * 0.08;                           // much bigger or smaller than its guide
    return { err, chamfer: ch, path, coverage, strokes: drawn.length };
  }
  /* which of these templates were drawn? best first: [{ id, err }] */
  function recognize(strokes, list) { return list.map((t) => ({ id: t.id, err: compare(strokes, t).err })).sort((a, b) => a.err - b.err); }
  /* a shape as an 8-way key path: one direction per straight segment, "|" where the pen lifts (PC typed glyphs) */
  function glyphOf(tpl) {
    const out = [];
    tpl.strokes.forEach((s, si) => {
      if (si) out.push("|");
      let last = null;
      for (let i = 1; i < s.length; i++) {
        const d = dir8(angOf(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
        if (dist(s[i], s[i - 1]) < 4) continue;
        if (d !== last) out.push(d); last = d;
      }
    });
    return out;
  }
  /* edit distance between two token lists, as a share of the wanted length (0 = exact) */
  function seqErr(typed, want) {
    const a = typed || [], b = want || [], m = a.length, n = b.length;
    const D = Array.from({ length: m + 1 }, (_, i) => [i].concat(new Array(n).fill(0)));
    for (let j = 1; j <= n; j++) D[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return D[m][n] / Math.max(1, n);
  }
  /* a template's SVG path data (for drawing the faint guide) */
  const pathD = (tpl) => tpl.strokes.map((s) => "M" + s.map((p) => R1(p[0]) + " " + R1(p[1])).join(" L")).join(" ");

  // ================================================================== 4. gestures and aim
  /* a swipe: direction, length (in the units of the points), straightness 0..1 */
  function swipe(pts) {
    if (!pts || pts.length < 2) return { ang: 0, len: 0, dir: null, straight: 0, from: pts && pts[0], to: pts && pts[0] };
    const a = pts[0], b = pts[pts.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), L = pathLen(pts);
    const ang = angOf(dx, dy);
    return { ang, len, dir: dir8(ang), straight: L > 0 ? len / L : 0, from: a, to: b };
  }
  /* an arc: from (x0, y0) at angle (deg, screen) and speed v, gravity g, wind (sideways push per step) → points */
  function ballistic(o) {
    const pts = []; let x = o.x0, y = o.y0, vx = Math.cos((o.ang * Math.PI) / 180) * o.v, vy = Math.sin((o.ang * Math.PI) / 180) * o.v;
    const steps = o.steps || 40, dt = o.dt || 0.05;
    for (let i = 0; i < steps; i++) { pts.push([x, y]); x += vx * dt + (o.wind || 0) * dt; y += vy * dt; vy += (o.g || 0) * dt; }
    return pts;
  }
  /* steadiness: how far your aim sways (0..1 of its full amplitude). Holding still settles it; moving stirs it up;
     low stamina keeps a floor. Pure: call step(state, moved, dtMs) each frame. Reduce motion: no sway, a fixed offset. */
  function steady(o = {}) { return { amp: o.start ?? 1, floor: o.floor ?? 0.15, settle: o.settle ?? 900, t: 0 }; }
  function steadyStep(st, moved, dt) {
    st.t += dt;
    const k = Math.exp(-dt / st.settle);
    st.amp = clamp(st.floor + (st.amp - st.floor) * k + Math.min(0.6, moved * 0.02), 0, 1.2);
    return st.amp;
  }
  /* where the sway puts the aim at time t (ms): a slow figure-of-eight, never random noise (readable, not a reflex test) */
  const swayAt = (t, amp, r = 10) => [Math.sin(t / 700) * r * amp, Math.sin(t / 350 + 1.3) * r * 0.55 * amp];

  // ================================================================== 5. keys
  /* key names from a KeyboardEvent: "Q", "1", "Space", "Shift", "Left" ... (by code first: other layouts work) */
  function keyName(ev) {
    const c = (ev && ev.code) || "";
    if (/^Key[A-Z]$/.test(c)) return c.slice(3);
    if (/^Digit\d$/.test(c)) return c.slice(5);
    if (/^Numpad\d$/.test(c)) return "Num" + c.slice(6);
    if (c === "Space") return "Space";
    if (c === "ShiftLeft" || c === "ShiftRight") return "Shift";
    if (c === "ControlLeft" || c === "ControlRight") return "Ctrl";
    if (c === "ArrowLeft") return "Left"; if (c === "ArrowRight") return "Right"; if (c === "ArrowUp") return "Up"; if (c === "ArrowDown") return "Down";
    if (c === "Enter" || c === "NumpadEnter") return "Enter";
    if (c === "Backspace") return "Backspace"; if (c === "Escape") return "Escape";
    const k = (ev && ev.key) || "";
    if (k === " ") return "Space"; if (k === "Shift") return "Shift"; if (k === "Control") return "Ctrl";
    if (k.startsWith("Arrow")) return k.slice(5);
    return k.length === 1 ? k.toUpperCase() : k;
  }
  /* 8 directions on the keyboard: WASD + Q E Z C, the arrows, the number pad */
  const DIR_KEYS = { W: "U", Up: "U", Num8: "U", S: "D", Down: "D", Num2: "D", A: "L", Left: "L", Num4: "L", D: "R", Right: "R", Num6: "R",
    Q: "UL", Num7: "UL", E: "UR", Num9: "UR", Z: "DL", Num1: "DL", C: "DR", Num3: "DR" };
  const KEY_OF_DIR = { U: "W", D: "S", L: "A", R: "D", UL: "Q", UR: "E", DL: "Z", DR: "C" };
  const ARROW = { U: "↑", D: "↓", L: "←", R: "→", UL: "↖", UR: "↗", DL: "↙", DR: "↘", "|": "·" };
  /* "W D Shift+S" → [{ k: "W", mods: [] }, { k: "D", mods: [] }, { k: "S", mods: ["Shift"] }] */
  function parseSeq(spec) {
    return String(spec || "").trim().split(/\s+/).filter(Boolean).map((t) => { const p = t.split("+"); const k = p.pop(); return { k: k.length === 1 ? k.toUpperCase() : k, mods: p.map((m) => (m.toLowerCase() === "ctrl" ? "Ctrl" : m[0].toUpperCase() + m.slice(1).toLowerCase())).sort() }; });
  }
  /* typed [{k, mods}] against wanted: { ok (all exact), n (how many in order were right), err (edit share) } */
  function matchSeq(typed, want) {
    const s = (x) => x.mods.join("+") + (x.mods.length ? "+" : "") + x.k;
    const a = typed.map(s), b = want.map(s);
    let n = 0; while (n < a.length && n < b.length && a[n] === b[n]) n++;
    return { ok: a.length === b.length && n === b.length, n, err: seqErr(a, b) };
  }

  // ================================================================== 6. accessibility, tips, prefs
  const reduced = () => { try { return !!(DOM && typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) || prefs().reduceMotion === true; } catch (e) { return false; } };
  const big = () => prefs().mgBig === true;   // Settings → Fights → Bigger targets
  /* Okabe-Ito: readable for every kind of colour blindness. Cues always pair a colour with a shape (solid/dashed, ring/cross). */
  const PAL = { good: "#009E73", warn: "#E69F00", bad: "#D55E00", info: "#56B4E9", gold: "#F0E442", cool: "#0072B2", pink: "#CC79A7", ink: "#f1e6c8" };
  const TIP_KEY = "rotn_mgtips", TIP_SHOWS = 3;
  /* the one-line rules of a game: shown the first 3 times, then only on request (tap the ? in the corner) */
  function tip(id, force) {
    let seen = {}; try { seen = JSON.parse(localStorage.getItem(TIP_KEY) || "{}"); } catch (e) { seen = {}; }
    const n = seen[id] || 0, show = force || n < TIP_SHOWS;
    if (show && !force) { seen[id] = n + 1; try { localStorage.setItem(TIP_KEY, JSON.stringify(seen)); } catch (e) { /* storage blocked */ } }
    return show;
  }
  const tr = (t) => (typeof I18N !== "undefined" && I18N.tr && I18N.lang?.() === "pl" ? I18N.tr(t) ?? t : t);
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  /* PC controls? (Settings → Fights → Mini-game controls: Auto picks by the pointer; fights ask MINIGAME.pcOn) */
  function pcOn() {
    if (typeof MINIGAME !== "undefined" && MINIGAME.pcOn) { try { return MINIGAME.pcOn(); } catch (e) { return false; } }
    try { return !!(DOM && typeof matchMedia === "function" && matchMedia("(hover: hover) and (pointer: fine)").matches); } catch (e) { return false; }
  }

  // ================================================================== 7. sims (node tests, balance)
  /* a small seeded random (mulberry32) */
  function rng(seed = 1) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const gauss = (rnd) => { let u = 0, v = 0; while (u === 0) u = rnd(); while (v === 0) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  /* a human-ish trace of a template: smooth wobble of size sigma (template units), a little scale, tilt and drift */
  function noisy(tpl, sigma, rnd = Math.random, o = {}) {
    const sc = 1 + gauss(rnd) * sigma * 0.012, rot = gauss(rnd) * sigma * 0.9 * (Math.PI / 180), c = centroid([].concat(...tpl.strokes));
    return tpl.strokes.map((s) => {
      const pts = resample(s, Math.max(12, Math.round(pathLen(s) / 3)));
      let wx = 0, wy = 0;
      const out = pts.map(([x, y]) => {
        wx = wx * 0.82 + gauss(rnd) * sigma * 0.45; wy = wy * 0.82 + gauss(rnd) * sigma * 0.45;
        const dx = (x - c[0]) * sc, dy = (y - c[1]) * sc;
        return [c[0] + dx * Math.cos(rot) - dy * Math.sin(rot) + wx, c[1] + dx * Math.sin(rot) + dy * Math.cos(rot) + wy];
      });
      if (o.cut) return out.slice(0, Math.max(2, Math.round(out.length * (1 - o.cut))));
      return out;
    });
  }
  /* play a def n times with the model player → share of each tier (and the mean score) */
  function calibrate(def, g, n = 400, skill = 0.5, seed = 7, w = 1, quick = false) {
    const rnd = rng(seed), t = { perfect: 0, good: 0, poor: 0, mean: 0 };
    for (let i = 0; i < n; i++) {
      const ctx = { g, w, rnd, pc: false, quick };
      const pz = def.setup(ctx), ans = def.sim(pz, skill, rnd, ctx), r = def.score(pz, ans, ctx);
      t[tierOf(r.score)]++; t.mean += r.score;
    }
    t.perfect /= n; t.good /= n; t.poor /= n; t.mean /= n;
    return t;
  }

  // ================================================================== 8. the DOM side: overlay, feel, input, run
  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  const DEFS = {};
  let live = 0;   // games on screen (html.mcg-on while any)
  const off1 = () => { live = Math.max(0, live - 1); if (!live && DOM) document.documentElement.classList.remove("mcg-on"); };
  function define(def) { if (!def || !def.id) throw new Error("mgcore: a game needs an id"); DEFS[def.id] = def; return def; }
  /* the Auto result: an average result, no game (Settings, the Auto button in every game) */
  function auto(def) { return { score: 0.5, tier: "good", parts: { auto: 1 }, auto: true, id: def && def.id }; }

  /* ---- haptics: one vocabulary for every mini-game (Settings → Fights → Vibration in mini-games) */
  const HAPTIC = { tap: 5, tick: 4, step: [8], good: [14], perfect: [10, 40, 26], poor: [30, 50, 30], impact: [18], clang: [22, 30, 8], draw: 3 };
  const hapticsOn = () => prefs().mgHaptics !== false;
  function haptic(kind) { if (!hapticsOn()) return; try { if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(HAPTIC[kind] ?? kind); } catch (e) { /* not allowed */ } }
  const buzz = (n = 6) => haptic(n);
  const sfx = (n, d) => { try { if (typeof SOUND !== "undefined" && SOUND.fx) SOUND.fx(n, d || 0); } catch (e) { /* ignore */ } };
  /* key caps for prompts (drawn in CSS: placeholder art "mg-keycaps", see ARTTODO) */
  const KEYLABEL = { Space: "Space", Shift: "Shift", Ctrl: "Ctrl", Enter: "Enter", Left: "←", Right: "→", Up: "↑", Down: "↓", LMB: "Click", RMB: "Right click", Wheel: "Wheel" };
  const cap = (k, cls = "") => `<kbd class="mgk${String(KEYLABEL[k] || k).length > 1 ? " wide" : ""}${cls ? " " + cls : ""}" data-k="${esc(k)}">${esc(tr(KEYLABEL[k] || k))}</kbd>`;

  /* ---- easing (for every tween in the games) */
  const EASE = {
    out: (t) => 1 - (1 - t) ** 3, inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
    back: (t) => { const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; },
    elastic: (t) => (t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  };

  /* ---- the FX layer: one canvas over the game picture, in the same 0..vb units. Gold-ink look: brush flecks, sparks,
     a glowing ink trail, blooms. Draws only while something is alive (no idle cost). Reduce motion: nothing flies,
     no shake; flashes stay but are short and soft. */
  const INK = { dim: [184, 154, 90], gold: [240, 200, 110], hot: [255, 246, 214] };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  function fxLayer(stage, svg, vb, still) {
    const cv = document.createElement("canvas"); cv.className = "mcg-fx"; cv.setAttribute("aria-hidden", "true"); stage.appendChild(cv);
    const c2 = cv.getContext("2d");
    let W = 1, H = 1, dpr = 1, k = 1;
    const fit = () => { const r = stage.getBoundingClientRect(); dpr = Math.min(2, (typeof devicePixelRatio !== "undefined" && devicePixelRatio) || 1); W = Math.max(1, r.width); H = Math.max(1, r.height); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); k = W / vb[2]; };
    fit();
    const P = [], trails = [], blooms = [];
    let quality = 0, stopUntil = 0;
    const X = (x) => (x - vb[0]) * k, Y = (y) => (y - vb[1]) * k;
    const alive = () => P.length || blooms.length || trails.some((t) => t.live || t.fade < 1);
    function draw(t, dt) {
      if (t < stopUntil) return;
      c2.setTransform(dpr, 0, 0, dpr, 0, 0); c2.clearRect(0, 0, W, H);
      // the ink trails: a wide soft wash, a body, a hot core; brighter as the trace gets better (quality)
      for (const tr of trails) {
        if (!tr.live) tr.fade = Math.min(1, tr.fade + dt / (tr.keep ? 1e9 : 600));
        const a0 = tr.keep ? 1 : 1 - tr.fade; if (a0 <= 0 || tr.pts.length < 2) continue;
        const q = tr.q ?? quality, col = mix(INK.dim, INK.gold, Math.min(1, q * 1.3)), hot = mix(INK.gold, INK.hot, q);
        c2.lineCap = "round"; c2.lineJoin = "round";
        for (const [wd, al, cc] of [[11, 0.12 + 0.18 * q, col], [5, 0.55, col], [1.8, 0.9, hot]]) {
          c2.strokeStyle = rgba(cc, al * a0); c2.lineWidth = wd * (k / 3.2);
          c2.beginPath(); c2.moveTo(X(tr.pts[0][0]), Y(tr.pts[0][1]));
          for (let i = 1; i < tr.pts.length - 1; i++) { const p = tr.pts[i], n = tr.pts[i + 1]; c2.quadraticCurveTo(X(p[0]), Y(p[1]), X((p[0] + n[0]) / 2), Y((p[1] + n[1]) / 2)); }
          const L = tr.pts[tr.pts.length - 1]; c2.lineTo(X(L[0]), Y(L[1])); c2.stroke();
        }
        if (tr.live) { const L = tr.pts[tr.pts.length - 1]; const g = c2.createRadialGradient(X(L[0]), Y(L[1]), 0, X(L[0]), Y(L[1]), 9 * k / 3); g.addColorStop(0, rgba(INK.hot, 0.9)); g.addColorStop(1, rgba(INK.gold, 0)); c2.fillStyle = g; c2.beginPath(); c2.arc(X(L[0]), Y(L[1]), 9 * k / 3, 0, 7); c2.fill(); }
      }
      for (let i = trails.length - 1; i >= 0; i--) if (!trails[i].live && !trails[i].keep && trails[i].fade >= 1) trails.splice(i, 1);
      // blooms: a radial flash
      for (let i = blooms.length - 1; i >= 0; i--) {
        const b = blooms[i]; b.t += dt; const u = b.t / b.d; if (u >= 1) { blooms.splice(i, 1); continue; }
        const r = b.r * k * (still ? 1 : 0.6 + 0.4 * EASE.out(u)), a = b.a * (1 - u) ** 2;
        const g = c2.createRadialGradient(X(b.x), Y(b.y), 0, X(b.x), Y(b.y), r); g.addColorStop(0, rgba(b.c, a)); g.addColorStop(0.35, rgba(b.c, a * 0.5)); g.addColorStop(1, rgba(b.c, 0));
        c2.fillStyle = g; c2.beginPath(); c2.arc(X(b.x), Y(b.y), r, 0, 7); c2.fill();
        if (b.ring && !still) { c2.strokeStyle = rgba(b.c, a); c2.lineWidth = 2 * (1 - u) * k / 2; c2.beginPath(); c2.arc(X(b.x), Y(b.y), b.r * k * 0.5 * EASE.out(u) + 2, 0, 7); c2.stroke(); }
      }
      // particles: ink flecks (rotated ellipses), sparks (streaks), motes (soft dots)
      const s = dt / 1000;
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; p.life += dt; if (p.life >= p.max) { P.splice(i, 1); continue; }
        p.vy += p.g * s; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx * s; p.y += p.vy * s;
        const u = p.life / p.max, a = (1 - u) ** 1.5;
        if (p.kind === "spark") { c2.strokeStyle = rgba(mix(INK.hot, p.c, u), a); c2.lineWidth = p.size * k * 0.35; c2.beginPath(); c2.moveTo(X(p.x), Y(p.y)); c2.lineTo(X(p.x - p.vx * 0.03), Y(p.y - p.vy * 0.03)); c2.stroke(); }
        else if (p.kind === "fleck") { c2.save(); c2.translate(X(p.x), Y(p.y)); c2.rotate(Math.atan2(p.vy, p.vx)); c2.fillStyle = rgba(p.c, a * 0.95); c2.beginPath(); c2.ellipse(0, 0, p.size * k * 0.9, p.size * k * 0.35, 0, 0, 7); c2.fill(); c2.restore(); }
        else { c2.fillStyle = rgba(p.c, a * 0.8); c2.beginPath(); c2.arc(X(p.x), Y(p.y), p.size * k * (0.5 + 0.5 * (1 - u)), 0, 7); c2.fill(); }
      }
    }
    const R = Math.random;
    return {
      cv, fit, draw, alive,
      quality: (q) => { quality = clamp(q); },
      hitstop: (ms) => { stopUntil = now() + (still ? Math.min(ms, 40) : ms); },
      stopped: () => now() < stopUntil,
      trail: (keep) => { const t = { pts: [], live: true, fade: 0, keep: !!keep }; trails.push(t); return { add: (p) => { t.pts.push([p[0], p[1]]); }, end: () => { t.live = false; }, set q(v) { t.q = v; }, t }; },
      clearTrails: () => { trails.length = 0; },
      bloom: (x, y, o = {}) => { blooms.push({ x, y, r: o.r || 22, d: o.d || (still ? 160 : 320), a: o.a ?? 0.75, c: o.c || INK.gold, t: 0, ring: o.ring !== false }); },
      burst: (x, y, o = {}) => {
        if (still) return;   // reduce motion: no flying bits (the bloom still marks the spot)
        const n = Math.min(60, o.n || 16), sp = o.speed || 60, kind = o.kind || "fleck", c = o.c || INK.gold, ang0 = o.ang, spread = o.spread ?? 360;
        for (let i = 0; i < n && P.length < 160; i++) {
          const a = ((ang0 != null ? ang0 - spread / 2 + R() * spread : R() * 360) * Math.PI) / 180, v = sp * (0.35 + R() * 0.9);
          P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g ?? (kind === "spark" ? 160 : kind === "mote" ? -20 : 40), drag: kind === "mote" ? 0.97 : 0.93, life: 0, max: (o.life || 520) * (0.6 + R() * 0.6), size: (o.size || 1.6) * (0.6 + R() * 0.8), kind, c });
        }
      },
    };
  }

  /* ---- pointer strokes in svg units on el (multi-touch: one stroke per finger). h = { down(p, id, ev), move(p, id,
     stroke, ev), up(stroke, id, ev), hover(p, ev) (mouse with no button), wheel(dir, ev) }. Returns off(). Coalesced
     events are read, so a fast finger still draws a smooth, exact line. */
  function pointer(el, svg, h) {
    const live = new Map();
    const at = (ev) => { const r = svg.getBoundingClientRect(), vb = svg.viewBox && svg.viewBox.baseVal; const W = vb && vb.width ? vb.width : 100, H = vb && vb.height ? vb.height : 100, X0 = vb ? vb.x : 0, Y0 = vb ? vb.y : 0; return [X0 + ((ev.clientX - r.left) / Math.max(1, r.width)) * W, Y0 + ((ev.clientY - r.top) / Math.max(1, r.height)) * H]; };
    const dn = (ev) => {
      if (ev.target && ev.target.closest && ev.target.closest(".mcg-btn")) return;
      if (ev.button > 0 && ev.pointerType === "mouse" && !h.right) return;
      ev.preventDefault(); ev.stopPropagation();
      try { el.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      const p = at(ev), s = [p]; s.button = ev.button; live.set(ev.pointerId, s);
      if (h.down) h.down(p, ev.pointerId, ev);
    };
    const mv = (ev) => {
      const s = live.get(ev.pointerId);
      if (!s) { if (h.hover) h.hover(at(ev), ev); return; }
      ev.preventDefault();
      const list = typeof ev.getCoalescedEvents === "function" ? ev.getCoalescedEvents() : null;
      for (const e of list && list.length ? list : [ev]) { const p = at(e); const q = s[s.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 0.35) { s.push(p); if (h.move) h.move(p, ev.pointerId, s, ev); } }
    };
    const up = (ev) => { const s = live.get(ev.pointerId); if (!s) return; ev.preventDefault(); ev.stopPropagation(); live.delete(ev.pointerId); const p = at(ev); const q = s[s.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 0.35) s.push(p); if (h.up) h.up(s, ev.pointerId, ev); };
    const cancel = (ev) => { const s = live.get(ev.pointerId); live.delete(ev.pointerId); if (s && h.up) h.up(s, ev.pointerId, ev); };
    const wheel = (ev) => { if (h.wheel) { ev.preventDefault(); h.wheel(ev.deltaY > 0 ? 1 : -1, ev); } };
    const ctx = (ev) => ev.preventDefault();
    el.addEventListener("pointerdown", dn); el.addEventListener("pointermove", mv); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", cancel);
    el.addEventListener("wheel", wheel, { passive: false }); el.addEventListener("contextmenu", ctx);
    return () => { el.removeEventListener("pointerdown", dn); el.removeEventListener("pointermove", mv); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", cancel); el.removeEventListener("wheel", wheel); el.removeEventListener("contextmenu", ctx); };
  }
  /* ---- keys while a game is up: fn(name, ev, down). Every key the game takes is kept from the fight's own shortcuts.
     Keys pressed before the game is ready (its opening flourish) are buffered and replayed in order, so a fast player
     never loses a press. */
  function keys(fn, take = () => true, gate) {
    const buf = [];
    const run = (k, ev, d) => { if (gate && !gate.ready) { buf.push([k, ev, d]); return; } while (buf.length) { const b = buf.shift(); fn(b[0], b[1], b[2]); } fn(k, ev, d); };
    if (gate) gate.flush = () => { while (buf.length) { const b = buf.shift(); fn(b[0], b[1], b[2]); } };
    const d = (ev) => { const k = keyName(ev); if (!take(k, ev)) return; ev.preventDefault(); ev.stopPropagation(); if (!ev.repeat) run(k, ev, true); };
    const u = (ev) => { const k = keyName(ev); if (!take(k, ev)) return; ev.preventDefault(); ev.stopPropagation(); run(k, ev, false); };
    addEventListener("keydown", d, true); addEventListener("keyup", u, true);
    return () => { removeEventListener("keydown", d, true); removeEventListener("keyup", u, true); };
  }

  /* ---- the first-time lesson: a ghost finger (or mouse + key caps on PC) shows the move once, on a loop, with one
     line. It goes the moment you touch anything. demo = { strokes: [[[x, y], ...], ...], taps: [[x, y]], keys: [..],
     line }. Reduce motion: the path is shown as a still dotted arrow instead of a moving finger. */
  function ghost(api, demo) {
    if (!demo) return () => {};
    const ns = "http://www.w3.org/2000/svg", g = document.createElementNS(ns, "g");
    g.setAttribute("class", "mcg-ghost"); g.setAttribute("aria-hidden", "true");
    const strokes = demo.strokes || [], taps = demo.taps || [];
    const d = strokes.map((s) => "M" + s.map((p) => R1(p[0]) + " " + R1(p[1])).join(" L")).join(" ");
    g.innerHTML = (d ? `<path class="mcg-gpath" d="${d}"/>` : "") + taps.map(([x, y]) => `<circle class="mcg-gtap" cx="${R1(x)}" cy="${R1(y)}" r="5"/>`).join("")
      + `<g class="mcg-gfinger"><circle r="4.2"/><circle class="mcg-gcore" r="1.6"/></g>`;
    api.svg.appendChild(g);
    const finger = g.querySelector(".mcg-gfinger");
    const line = api.html(".mcg-lesson"); if (line) { line.innerHTML = esc(tr(demo.line || "")) + (demo.keys && demo.keys.length ? `<span class="mgk-row">${demo.keys.map((k) => cap(k)).join("")}</span>` : ""); line.classList.add("on"); }
    const caps = line ? [...line.querySelectorAll(".mgk")] : [];
    const seq = []; strokes.forEach((s) => seq.push({ s: resample(s, 40) })); taps.forEach((p) => seq.push({ tap: p }));
    let off = false;
    if (api.reduced || !seq.length) { finger.style.display = "none"; }
    else api.frame((t) => {
      if (off) return;
      const per = 1500, i = Math.floor(t / per) % Math.max(1, seq.length), u = (t % per) / per, it = seq[i];
      let p, op = 1;
      if (it.tap) { p = it.tap; op = u < 0.5 ? 1 : 1 - (u - 0.5) * 2; finger.setAttribute("transform", `translate(${R1(p[0])} ${R1(p[1])}) scale(${(1 - 0.25 * Math.sin(Math.min(1, u * 2) * Math.PI)).toFixed(2)})`); }
      else { const v = EASE.inOut(Math.min(1, u / 0.8)); const j = Math.min(39, Math.floor(v * 39)); p = it.s[j]; op = u < 0.85 ? 1 : 1 - (u - 0.85) / 0.15; finger.setAttribute("transform", `translate(${R1(p[0])} ${R1(p[1])})`); }
      finger.style.opacity = op.toFixed(2);
      caps.forEach((c, ci) => c.classList.toggle("on", ci === Math.floor(u * caps.length)));
    });
    return () => { if (off) return; off = true; g.remove(); if (line) line.classList.remove("on"); };
  }

  /* play one game. host: where the overlay goes; g: what is being done (passed to setup); o: { label, icon, cls (extra
     classes: fights add "tbtime mg"), w (tolerance), onProgress(p), pc (force PC / phone), hint, labelOf(result) (the
     word stamped at the end), hold (false: don't freeze a fight underneath), rnd }. Resolves { score, tier, parts,
     answer, id, auto? }. */
  function play(def, host, g, o = {}) {
    const ease = typeof ACCESS !== "undefined" && ACCESS.zoneEase ? ACCESS.zoneEase() : 1;   // Accessibility → Easy timing: wider targets
    const w = (o.w || 1) * ease;
    const pc = o.pc != null ? !!o.pc : pcOn();
    const rnd = o.rnd || (typeof VRAND === "function" ? VRAND : Math.random);
    const ctx = { g, w, rnd, pc, o, quick: !!o.quick };
    let pz;
    try { pz = def.setup(ctx); } catch (e) { console.error("mgcore setup", def.id, e); return Promise.resolve(auto(def)); }
    if (!DOM || !host) return Promise.resolve(auto(def));
    const still = reduced();
    let cancelFn = null;
    const pr = new Promise((resolve) => {
      const vb = pz.vb || [0, 0, 100, 100];
      const el = document.createElement("div");
      if (o.id) el.id = o.id;   // [mgthief] old ids (#lockpick, #pickgame) for the back button, the bug reporter and tests
      el.className = `${o.cls || "mcg-ov"} mcg mcg-${def.id}${pc ? " mcg-pc" : " mcg-touch"}${still ? " mcg-still" : ""}${vb[2] / vb[3] > 1.4 ? " mcg-wide" : ""}`;
      el.setAttribute("role", "dialog"); el.setAttribute("aria-label", tr(o.label || def.id)); el.tabIndex = 0;
      const tipKey = def.id + (pc ? ":pc" : "");
      let seen = 0; try { seen = (JSON.parse(localStorage.getItem(TIP_KEY) || "{}")[tipKey]) || 0; } catch (e) { seen = 0; }
      const tipTxt = (pc && def.tipPC) || def.tip || "";
      const showTip = !!tipTxt && seen > 0 && seen < TIP_SHOWS;   // the very first time the ghost lesson shows instead; then the one-line rule twice more
      try { const all = JSON.parse(localStorage.getItem(TIP_KEY) || "{}"); all[tipKey] = Math.min(9, seen + 1); localStorage.setItem(TIP_KEY, JSON.stringify(all)); } catch (e) { /* storage blocked */ }
      el.innerHTML = `<div class="mcg-in">`
        + `<div class="mcg-top"><b class="tl">${o.icon || ""} ${esc(tr(o.label || ""))}</b></div>`
        + `<div class="mcg-stage" style="aspect-ratio:${vb[2]}/${vb[3]}"><svg class="mcg-svg" viewBox="${vb.join(" ")}" aria-hidden="true"></svg><div class="mcg-stamp" aria-live="polite"></div></div>`
        + `<div class="mcg-lesson" role="note"></div>`
        + `<small class="mcg-hint mg-hint">${esc(tr(o.hint || ""))}</small>`
        + `<div class="mcg-tip${showTip ? " on" : ""}" role="note">${esc(tr(tipTxt))}</div>`
        + `<div class="mcg-btns"><button type="button" class="mcg-btn mcg-help" aria-label="${esc(tr("How to play"))}" title="${esc(tr("How to play"))}">?</button><button type="button" class="mcg-btn mcg-auto" title="${esc(tr("Auto: an average result"))}">${esc(tr("Auto"))}</button>${o.leave ? `<button type="button" class="mcg-btn mcg-leave"${o.leaveId ? ` id="${esc(o.leaveId)}"` : ""}>${esc(tr(o.leave))}</button>` : ""}</div>`
        + `</div>`;
      host.appendChild(el);
      el._mg = { def, puzzle: pz, ctx };   // screen tests and the bug reporter read the puzzle from here
      // while a game is up, hover tooltips stay hidden (a cursor left over a button must not cover the picture)
      const H = document.documentElement; H.classList.add("mcg-on"); live++;
      if (typeof FIGHTHOLD !== "undefined" && o.hold !== false) try { FIGHTHOLD.hold(el); } catch (e) { /* ignore */ }
      const svg = el.querySelector("svg"), stage = el.querySelector(".mcg-stage"), offs = [], frames = [];
      const FX = fxLayer(stage, svg, vb, still);
      const gate = { ready: false };
      let fin = false, raf = 0, last = now(), t0 = now(), dropGhost = () => {};
      const loop = () => {
        if (fin) return;
        const t = now(), dt = Math.min(250, t - last); last = t;   // real time even when frames come slowly (a busy phone)
        if (!FX.stopped()) for (const f of frames) { try { f(t - t0, dt); } catch (e) { console.error("mgcore frame", def.id, e); } }
        if (FX.alive()) FX.draw(t, dt); else if (FX._was) { FX.draw(t, dt); }
        FX._was = FX.alive();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      const onResize = () => FX.fit(); addEventListener("resize", onResize); offs.push(() => removeEventListener("resize", onResize));
      setTimeout(() => { gate.ready = true; FX.fit(); if (gate.flush) gate.flush(); }, still ? 0 : 200);   // the opening flourish; keys pressed in it are kept
      /* test browsers only (navigator.webdriver): an untouched game gives the Auto result after 6 s, so older screen tests
         that never answer it don't hang. Real players never get this: no game ever ends by itself for them. */
      if (typeof navigator !== "undefined" && navigator.webdriver && !(typeof location !== "undefined" && /[?&]mgwait\b/.test(location.search))) {
        let idle = setTimeout(() => close(auto(def)), 6000);
        const poke = () => { clearTimeout(idle); idle = setTimeout(() => close(auto(def)), 6000); };
        el.addEventListener("pointerdown", poke, true); addEventListener("keydown", poke, true);
        offs.push(() => { clearTimeout(idle); el.removeEventListener("pointerdown", poke, true); removeEventListener("keydown", poke, true); });
      }
      const close = (res) => {
        if (fin) return; fin = true;
        dropGhost();
        cancelAnimationFrame(raf);
        if (res.left) {   // [mgthief] walked away: no stamp, no sound, gone at once
          for (const f of offs) try { f(); } catch (e) { /* ignore */ }
          el._fin = true;
          if (typeof FIGHTHOLD !== "undefined" && o.hold !== false) try { FIGHTHOLD.drop(el); } catch (e) { /* ignore */ }
          el.remove(); off1(); resolve(res); return;
        }
        for (const f of offs) try { f(); } catch (e) { /* ignore */ }
        el._fin = true;
        const lbl = o.labelOf ? o.labelOf(res) : { perfect: "Perfect!", good: "Good", poor: "Miss" }[res.tier];
        el.classList.add("hit", res.tier === "poor" ? "poor" : res.tier);
        const tl = el.querySelector(".tl"); if (tl && lbl) tl.textContent = tr(lbl);
        const st = el.querySelector(".mcg-stamp"); if (st && lbl && !res.auto) { st.textContent = tr(lbl); st.className = "mcg-stamp on " + res.tier; }
        haptic(res.tier);
        if (!res.auto) { if (res.tier === "perfect") sfx("mg-perfect", 0.05); else if (res.tier === "poor") sfx("miss"); }
        // the result lingers a beat with its flourish (the canvas keeps drawing the last particles)
        let r2 = 0; const tail = () => { const t = now(); FX.draw(t, Math.min(50, t - last)); last = t; r2 = requestAnimationFrame(tail); };
        if (!res.auto && !still) r2 = requestAnimationFrame(tail);
        setTimeout(() => {
          cancelAnimationFrame(r2);
          if (typeof FIGHTHOLD !== "undefined" && o.hold !== false) try { FIGHTHOLD.drop(el); } catch (e) { /* ignore */ }
          el.remove(); off1(); resolve(res);
        }, res.auto ? 60 : res.tier === "perfect" ? 760 : 560);
      };
      const api = {
        el, svg, stage, puzzle: pz, ctx, pc, reduced: still, pal: PAL, tr, esc, cap, EASE, fx: FX, vb,
        html: (sel) => el.querySelector(sel),
        draw: (s) => { svg.innerHTML = s; },
        setHint: (t) => { const h = el.querySelector(".mcg-hint"); if (h) h.innerHTML = t; },
        progress: (p) => { if (o.onProgress) try { o.onProgress(clamp(p)); } catch (e) { /* ignore */ } },
        pointer: (h) => { const wrap = Object.assign({}, h, { down: (...a) => { dropGhost(); if (h.down) h.down(...a); } }); const off = pointer(el, svg, wrap); offs.push(off); return off; },
        keys: (fn, take) => { const off = keys((k, ev, d) => { if (d) dropGhost(); fn(k, ev, d); }, take, gate); offs.push(off); return off; },
        /* light the key cap for k in the hint row (PC prompts); tick sound */
        press: (k, on = true) => { for (const c of el.querySelectorAll(`.mgk[data-k="${k}"]`)) c.classList.toggle("on", on); if (on) sfx("mg-tick"); },
        frame: (fn) => { frames.push(fn); },
        sfx, haptic, buzz,
        /* juice: impact at (x, y): hit-stop, a bloom, ink flecks / sparks, a shake of the picture, a sound, a buzz */
        impact: (x, y, k = {}) => {
          const big = k.power ?? 1;
          FX.hitstop(k.stop ?? 70 * big);
          FX.bloom(x, y, { r: 18 + 10 * big, c: k.col, a: k.a });
          FX.burst(x, y, { n: Math.round((k.n || 14) * big), kind: k.kind || "fleck", ang: k.ang, spread: k.spread, speed: (k.speed || 70) * (0.8 + 0.3 * big), c: k.col });
          if (!still && k.shake !== 0) { try { stage.animate([{ transform: "translate(0,0)" }, { transform: `translate(${R1(3 * big)}px,${R1(-2 * big)}px)` }, { transform: `translate(${R1(-2.5 * big)}px,${R1(1.5 * big)}px)` }, { transform: `translate(${R1(1.2 * big)}px,0)` }, { transform: "translate(0,0)" }], { duration: 220, easing: "cubic-bezier(.2,.7,.3,1)" }); } catch (e) { /* no WAAPI */ } }
          if (k.sound) sfx(k.sound);
          haptic(k.haptic || "impact");
        },
        ghost: (demo) => { dropGhost(); dropGhost = ghost(api, demo); },
        done: (answer) => {
          if (fin) return;
          let r; try { r = def.score(pz, answer, ctx); } catch (e) { console.error("mgcore score", def.id, e); r = { score: 0.5, parts: {} }; }
          const score = clamp(+r.score || 0);
          api.progress(1);
          const res = { score, tier: tierOf(score), parts: r.parts || {}, answer, id: def.id };
          if (def.reveal) try { def.reveal(api, pz, answer, r, res); } catch (e) { console.error("mgcore reveal", def.id, e); }
          close(res);
        },
      };
      el.querySelector(".mcg-auto").addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); close(auto(def)); });
      /* [mgthief] o.leave: walk away (the button or Escape) → { left: true, answer: api.leaveAnswer() } */
      const leave = () => { if (fin) return; let ans = null; try { ans = api.leaveAnswer ? api.leaveAnswer() : null; } catch (e) { ans = null; } close({ left: true, score: null, tier: null, parts: {}, answer: ans, id: def.id }); };
      if (o.leave) {
        el.querySelector(".mcg-leave").addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); leave(); });
        const esc1 = (ev) => { if (ev.key === "Escape" || ev.code === "Escape") { ev.preventDefault(); ev.stopPropagation(); leave(); } };
        addEventListener("keydown", esc1, true); offs.push(() => removeEventListener("keydown", esc1, true));
      }
      el.querySelector(".mcg-help").addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); el.querySelector(".mcg-tip").classList.toggle("on"); if (def.demo) api.ghost(def.demo(pz, pc)); });
      for (const b of el.querySelectorAll(".mcg-btn")) b.addEventListener("pointerdown", (ev) => ev.stopPropagation());
      el.addEventListener("click", (ev) => { if (!(ev.target && ev.target.closest && ev.target.closest(".mcg-btn"))) { ev.preventDefault(); ev.stopPropagation(); } });
      try { ((pc && def.viewPC) || def.view)(api, pz); }
      catch (e) { console.error("mgcore view", def.id, e); close(auto(def)); return; }
      if (def.demo && (seen === 0 || o.lesson)) try { api.ghost(def.demo(pz, pc)); } catch (e) { /* no lesson */ }   // the first time: the ghost hand shows the move
      try { el.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      /* cancel from outside (the fight moved on, the player was knocked down, a real-time turn ended): closes at once,
         resolves { cancelled: true, score: null, tier: null } */
      cancelFn = (why) => { if (fin) return; fin = true; dropGhost(); cancelAnimationFrame(raf); for (const f of offs) try { f(); } catch (e) { /* ignore */ } if (typeof FIGHTHOLD !== "undefined" && o.hold !== false) try { FIGHTHOLD.drop(el); } catch (e) { /* ignore */ } el._fin = true; el.remove(); off1(); resolve({ cancelled: true, why: why || "cancel", score: null, tier: null, id: def.id }); };
      if (o.signal) { if (o.signal.aborted) cancelFn("abort"); else o.signal.addEventListener("abort", () => cancelFn("abort"), { once: true }); }
      /* opt-in time cap for real-time modes ONLY (o.limit ms; the turn-by-turn fight never sets it): when it runs out
         the game closes with o.limitScore (default 0.35, the lowest Good) and timedOut: true */
      if (o.limit > 0) { const lt = setTimeout(() => close({ score: o.limitScore ?? 0.35, tier: tierOf(o.limitScore ?? 0.35), parts: { timedOut: 1 }, timedOut: true, id: def.id }), o.limit); offs.push(() => clearTimeout(lt)); }
    });
    pr.cancel = (why) => { if (cancelFn) cancelFn(why); };
    return pr;
  }
  /* headless: score an answer without any screen (replays, a result sent by a teammate, tests) */
  function scoreOf(def, g, answer, o = {}) {
    const ctx = { g, w: o.w || 1, rnd: o.rnd || Math.random, pc: !!o.pc, o, quick: !!o.quick };
    const pz = o.puzzle || def.setup(ctx), r = def.score(pz, answer, ctx), score = clamp(+r.score || 0);
    return { score, tier: tierOf(score), parts: r.parts || {}, id: def.id };
  }
  /* headless: what a model player of skill 0..1 gets (AI allies, auto-resolve with skill, balance sims) */
  function simulate(def, g, skill = 0.5, o = {}) {
    const rnd = o.rnd || Math.random, ctx = { g, w: o.w || 1, rnd, pc: false, o, quick: !!o.quick };
    const pz = def.setup(ctx), r = def.score(pz, def.sim(pz, skill, rnd, ctx), ctx), score = clamp(+r.score || 0);
    return { score, tier: tierOf(score), parts: r.parts || {}, id: def.id };
  }

  return {
    TIERS, TARGET, tierOf, fromError, blend, GOOD_AT,
    dist, angOf, angDiff, DIRS, DIR_ANG, dir8, pathLen, resample, bbox, centroid, normalize,
    compare, recognize, glyphOf, seqErr, pathD, cloud,
    swipe, ballistic, steady, steadyStep, swayAt,
    keyName, DIR_KEYS, KEY_OF_DIR, ARROW, parseSeq, matchSeq,
    reduced, PAL, tip, tr, esc, cap, pcOn, EASE, INK, HAPTIC, haptic, hapticsOn,
    rng, gauss, noisy, calibrate,
    define, DEFS, auto, play, scoreOf, simulate, pointer, keys, buzz, sfx, clamp,
  };
})();
if (typeof module !== "undefined") module.exports = MGCORE;
