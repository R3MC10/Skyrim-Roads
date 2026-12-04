/* mg_bard.js: the bard's performance on the shared mini-game core (mgcore.js). [OURS] [mgacts]
   Owner (3 Dec 2026): "The rhythm game is TIMED by nature: redesign it as a mechanical performance: compose phrases by
   placing notes/chords that fit the song's mood and the crowd's requests, then a gentle performance where you shape
   dynamics; no hit-the-beat reflex." jobsmod.js still opens it through JMRHYTHM.open and pays by the score (0..1).
     1. COMPOSE. The song's tune runs over 4-7 bars (more for harder songs); each bar's melody note sits on the staff.
        Under each bar you place a chord from six: Hearth, Road and Storm (bright), Shadow, Frost and Ember (dark; their
        tiles are hatched). A chord fits a bar when its three dots include the bar's note. The song has a mood (a slow
        sad song wants dark chords, a sailors' song bright ones); the last bar comes home to Hearth (Storm before it
        makes the cadence ring); the same chord twice in a row drags. Someone in the crowd shouts a request ("Put a
        Storm in it!", "Start us at home!", "Something sad!", "End it loud!"): grant it for a big cheer.
        Phone: tap a bar, tap a chord (or drag a chord onto a bar). PC: ← → pick the bar, 1-6 place a chord,
        Backspace clears, Enter plays.
     2. PERFORM. Shape the loudness: draw one line across the bars, high = loud, low = soft. The markings over the bars
        (pp p mf f ff) say how loud each line wants to be; between two markings, phrase smoothly. Then you play it and
        the room answers bar by bar. PC: draw with the mouse, or ↑ ↓ per bar with ← →, Enter plays.
   Score = 55% the harmony (what you placed, against the best the song allows) + 45% the dynamics (how close your line
   ran). Crowd Pleaser (jmwin) and Speechcraft (w) widen the dynamics tolerance and, from w 1.15, mark every bar.
   Calibrated so the model average bard scores what the old rhythm game gave on average (~0.58), test_mg_acts.js. */
const MGBARD = (() => {
  if (typeof MGCORE === "undefined") return {};
  const C = MGCORE, { fromError, clamp, gauss } = C;
  const R1 = (v) => (+v).toFixed(1);
  const tr = C.tr, esc = C.esc;
  const CHORDS = [
    { id: "hearth", name: "Hearth", n: [1, 3, 5], dark: false, glyph: "M-3 2L0 -3L3 2Z" },
    { id: "road", name: "Road", n: [4, 6, 1], dark: false, glyph: "M-3.5 2.5L3.5 -2.5M-3.5 -2.5H3.5" },
    { id: "storm", name: "Storm", n: [5, 7, 2], dark: false, glyph: "M-2 -3L1 -0.5L-1 0.5L2 3" },
    { id: "shadow", name: "Shadow", n: [6, 1, 3], dark: true, glyph: "M2 -3A3 3 0 1 0 2 3A2.2 2.2 0 1 1 2 -3Z" },
    { id: "frost", name: "Frost", n: [2, 4, 6], dark: true, glyph: "M0 -3.4V3.4M-3 -1.7L3 1.7M-3 1.7L3 -1.7" },
    { id: "ember", name: "Ember", n: [3, 5, 7], dark: true, glyph: "M0 3C-3 1 -2 -1 0 -3C2 -1 3 1 0 3Z" },
  ];
  const MOOD = {
    warm: { like: ["hearth", "road"], arc: [2, 3, 4, 3, 4, 3, 2], word: "warm" },
    merry: { like: ["hearth", "storm", "road"], arc: [3, 4, 3, 5, 4, 5, 4], word: "merry" },
    rowdy: { like: ["storm", "road"], arc: [3, 4, 5, 4, 5, 5, 5], word: "rowdy" },
    sad: { like: ["shadow", "frost"], arc: [2, 1, 2, 3, 2, 1, 1], word: "sad" },
    eerie: { like: ["frost", "ember"], arc: [1, 2, 1, 3, 2, 1, 2], word: "eerie" },
    proud: { like: ["storm", "hearth"], arc: [3, 4, 4, 5, 4, 5, 5], word: "proud" },
  };
  const SONG_MOOD = { ford: "sad", ashmare: "warm", salt: "rowdy", kettle: "merry", lantern: "eerie", lostshield: "sad", shepherd: "rowdy", coldboots: "warm",
    frostbride: "sad", ironhill: "proud", lastlight: "eerie", moonless: "eerie", hearthking: "merry", ninebells: "eerie" };
  const REQ = [
    { id: "storm", say: "Put a Storm in it!" }, { id: "home", say: "Start us at home!" }, { id: "dark", say: "Something sad!" },
    { id: "loud", say: "End it loud!" }, { id: "soft", say: "Start it soft!" },
  ];
  const DYN = ["", "pp", "p", "mf", "f", "ff"];
  const TOL = { dyn: 0.17, good: 2.6, floor: 0.62 };
  const hash = (str) => [...String(str)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const chordOf = (id) => CHORDS.find((c) => c.id === id);

  /* the song for this performance: pure (ctx.rnd) */
  function setup(ctx) {
    const { g, rnd, w } = ctx, tier = clamp(g.tier || 1, 1, 4), mood = SONG_MOOD[g.song] || Object.keys(MOOD)[hash(g.song || "x") % 6];
    const n = 3 + tier;
    const notes = Array.from({ length: n }, (_, i) => (i === n - 1 ? [1, 3, 5][Math.floor(rnd() * 3)] : 1 + Math.floor(rnd() * 7)));
    const req = REQ[Math.floor(rnd() * REQ.length)];
    const arc = MOOD[mood].arc, dyn = Array.from({ length: n }, (_, i) => arc[Math.round((i * (arc.length - 1)) / Math.max(1, n - 1))]);
    if (req.id === "loud") dyn[n - 1] = 5;
    if (req.id === "soft") dyn[0] = 1;
    // markings: every bar on easy songs or with a sharp ear (w), else every other one (and always the first and last)
    const marks = dyn.map((v, i) => (tier <= 1 || w >= 1.15 || i % 2 === 0 || i === n - 1 ? v : 0));
    const want = dyn.map((v, i) => (marks[i] ? v : null));
    for (let i = 0; i < n; i++) if (want[i] == null) { let a = i - 1, b = i + 1; while (want[a] == null && a > 0) a--; while (want[b] == null && b < n - 1) b++; want[i] = (want[a] + want[b]) / 2; }
    return { song: g.song, tier, mood, notes, req, dyn: want, marks, n, best: best({ notes, mood, req, n }), vb: [0, 0, 160, 100] };
  }
  /* harmony points of a chord list */
  function points(pz, chords) {
    const like = MOOD[pz.mood].like; let p = 0;
    for (let i = 0; i < pz.n; i++) {
      const c = chordOf(chords[i]); if (!c) continue;
      if (c.n.includes(pz.notes[i])) p += 2;
      if (like.includes(c.id)) p += 1;
      if (i && chords[i - 1] === c.id) p -= 1;
    }
    const last = chords[pz.n - 1];
    if (last === "hearth") p += 2;
    if (last === "hearth" && chords[pz.n - 2] === "storm") p += 1;
    if (granted(pz, chords)) p += 2;
    return p;
  }
  function granted(pz, chords) {
    const r = pz.req.id;
    if (r === "storm") return chords.includes("storm");
    if (r === "home") return chords[0] === "hearth";
    if (r === "dark") return chords.filter((c) => chordOf(c)?.dark).length >= 2;
    return true;   // loud / soft are asked of the dynamics
  }
  /* the best the song allows: a small DP over (bar, last chord, has a Storm, dark chords so far) */
  function best(pz) {
    const like = MOOD[pz.mood].like, n = pz.n, memo = new Map();
    const go = (i, prev, storm, dark, first) => {
      if (i === n) { const r = pz.req.id; return (r === "storm" ? storm : r === "dark" ? dark >= 2 : r === "home" ? first === "hearth" : true) ? 2 : 0; }   // the request granted
      const key = i + "|" + prev + "|" + storm + "|" + dark + "|" + (first === "hearth" ? 1 : 0);
      if (memo.has(key)) return memo.get(key);
      let top = -99;
      for (const c of CHORDS) {
        let p = (c.n.includes(pz.notes[i]) ? 2 : 0) + (like.includes(c.id) ? 1 : 0) - (prev === c.id ? 1 : 0);
        if (i === n - 1 && c.id === "hearth") p += 2 + (prev === "storm" ? 1 : 0);
        p += go(i + 1, c.id, storm || c.id === "storm", Math.min(2, dark + (c.dark ? 1 : 0)), i === 0 ? c.id : first);
        if (p > top) top = p;
      }
      memo.set(key, top); return top;
    };
    return Math.max(1, go(0, "", false, 0, ""));
  }
  /* the line's level (1..5) over each bar, from the drawn curve (bar centres) */
  const barX = (pz, i) => 14 + ((i + 0.5) * 140) / pz.n;
  const levelY = (lv) => 56 - (lv - 1) * 8.5;   // lane 22..56
  const yLevel = (y) => clamp(1 + (56 - y) / 8.5, 0.5, 5.5);
  function levels(pz, curve) {
    if (!curve || curve.length < 2) return null;
    return Array.from({ length: pz.n }, (_, i) => {
      const x = barX(pz, i); let best = null;
      for (let k = 1; k < curve.length; k++) { const a = curve[k - 1], b = curve[k]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) { const t = (x - a[0]) / (b[0] - a[0]); best = a[1] + t * (b[1] - a[1]); break; } }
      if (best == null) best = curve.reduce((m, p) => (Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m), curve[0])[1];
      return yLevel(best);
    });
  }
  const bard = C.define({
    id: "bard",
    tip: "Place a chord under every bar that holds its note and suits the mood, come home to Hearth, then draw the loudness",
    tipPC: "← → pick a bar, 1-6 place a chord, Enter plays; then draw the loudness (or ↑ ↓ per bar)",
    setup,
    /* answer: { chords: [id...], lv: [1..5 per bar] } */
    score(pz, ans, ctx) {
      if (!ans || !ans.chords) return { score: 0, parts: {} };
      const h = clamp((points(pz, ans.chords) - TOL.floor * pz.best) / ((1 - TOL.floor) * pz.best));   // above what any chords would give
      const lv = ans.lv || levels(pz, ans.curve) || [];
      let e = 0; for (let i = 0; i < pz.n; i++) e += Math.abs((lv[i] ?? 3) - pz.dyn[i]); e /= pz.n;
      const d = fromError(e, TOL.dyn * ctx.w, TOL.good);
      return { score: clamp(0.55 * h + 0.45 * d), parts: { harmony: h, dyn: d, err: e, granted: granted(pz, ans.chords) } };
    },
    sim(pz, skill, rnd) {
      const k = 1.2 - skill, ids = CHORDS.map((c) => c.id), like = MOOD[pz.mood].like;
      const chords = [];
      for (let i = 0; i < pz.n; i++) {
        const fits = ids.filter((id) => chordOf(id).n.includes(pz.notes[i]));
        let pick;
        if (i === pz.n - 1 && rnd() < 0.5 + 0.5 * skill) pick = "hearth";
        else if (i === 0 && pz.req.id === "home" && rnd() < 0.45 + 0.5 * skill) pick = "hearth";
        else if (rnd() < 0.42 + 0.55 * skill) { const nice = fits.filter((id) => like.includes(id) && id !== chords[i - 1]); pick = nice.length ? nice[Math.floor(rnd() * nice.length)] : fits[Math.floor(rnd() * fits.length)]; }
        else if (rnd() < 0.7) pick = fits[Math.floor(rnd() * fits.length)];
        else pick = ids[Math.floor(rnd() * ids.length)];
        chords.push(pick);
      }
      if (pz.req.id === "storm" && !chords.includes("storm") && rnd() < 0.35 + 0.5 * skill) { const i = pz.notes.findIndex((n, j) => j < pz.n - 1 && chordOf("storm").n.includes(n)); if (i >= 0) chords[i] = "storm"; }
      const lv = pz.dyn.map((v) => clamp(v + gauss(rnd) * 0.85 * k, 0.5, 5.5));
      return { chords, lv };
    },
    demo(pz, pc) { const fit = CHORDS.findIndex((c) => c.n.includes(pz.notes[0])); return pc ? { taps: [[barX(pz, 0), 64]], keys: [String(fit + 1), "Right", "Enter"], line: "Pick a chord that holds the bar's note (keys 1-6)" } : { taps: [[barX(pz, 0), 64], [tileX(fit), 87]], line: "Tap a bar, then a chord that holds its note" }; },
    view: (api, pz) => bardView(api, pz, false),
    viewPC: (api, pz) => bardView(api, pz, true),
  });
  const tileX = (i) => 17 + i * 25.2;

  /* the lute: one plucked string (sfx-mg-pluck, tools/sfxgen.py) played at the chord's three pitches */
  const SEMI = [0, 0, 2, 4, 5, 7, 9, 11];
  function strum(api, c, vol = 0.7, delay = 0) {
    if (!c) return;
    try { if (typeof SOUND !== "undefined" && SOUND.fx) c.n.slice().sort((a, b) => a - b).forEach((d, i) => SOUND.fx("mg-pluck", delay + i * 0.035, { rate: 2 ** (SEMI[d] / 12) * (c.dark ? 0.94 : 1), vol })); } catch (e) { /* no sound */ }
  }
  function bardView(api, pz, pc) {
    const chords = new Array(pz.n).fill(null);
    let sel = 0, phase = "compose", curve = null, lv = pz.dyn.map(() => 3);
    const noteY = (d) => 52 - (d - 1) * 3.3;
    api.draw(`<rect class="mgd-bg" x="0" y="0" width="160" height="100"/>`
      + `<g class="mgd-crowd"><circle cx="146" cy="10" r="4"/><path d="M140 18q6 -5 12 0"/><g class="mgd-req" transform="translate(82 2)"><rect width="56" height="10" rx="3"/><text x="28" y="6.8">${esc(tr(pz.req.say))}</text></g></g>`
      + `<text class="mgd-mood" x="4" y="8">${esc(tr("Mood"))}: ${esc(tr(MOOD[pz.mood].word))}</text>`
      + `<g class="mgd-staff">${[0, 1, 2, 3, 4].map((i) => `<path d="M10 ${R1(32 + i * 5)}H150"/>`).join("")}</g>`
      + Array.from({ length: pz.n }, (_, i) => { const x0 = 14 + (i * 140) / pz.n, w = 140 / pz.n; return `<g class="mgd-bar" data-i="${i}"><rect class="hit" x="${R1(x0)}" y="24" width="${R1(w)}" height="50"/><path class="bl" d="M${R1(x0 + w)} 32V52"/><circle class="note" cx="${R1(x0 + w / 2)}" cy="${R1(noteY(pz.notes[i]))}" r="2.7"/><text class="nn" x="${R1(x0 + w / 2)}" y="${R1(noteY(pz.notes[i]) + 1.2)}">${pz.notes[i]}</text><g class="slot" transform="translate(${R1(x0 + w / 2)} 64)"><rect x="-${R1(w / 2 - 1.5)}" y="-6" width="${R1(w - 3)}" height="12" rx="2"/><text y="1.4"></text></g><text class="mark" x="${R1(x0 + w / 2)}" y="21">${pz.marks[i] ? DYN[pz.marks[i]] : "·"}</text></g>`; }).join("")
      + `<g class="mgd-lane" style="display:none">${[1, 2, 3, 4, 5].map((l) => `<path d="M12 ${levelY(l)}H152"/><text x="2" y="${levelY(l) + 1.2}">${DYN[l]}</text>`).join("")}<path class="mgd-curve" d=""/><g class="mgd-pts"></g><path class="mgd-cursor" d=""/></g>`
      + `<g class="mgd-tiles">${CHORDS.map((c, i) => `<g class="mgd-tile${c.dark ? " dark" : ""}" data-c="${c.id}" transform="translate(${tileX(i)} 87)"><rect x="-12" y="-10" width="24" height="20" rx="3"/>${c.dark ? `<rect class="hatch" x="-12" y="-10" width="24" height="20" rx="3"/>` : ""}<path class="gl" d="${c.glyph}" transform="translate(-8 -5.5) scale(.8)"/><text class="nm" x="2.5" y="-4">${esc(tr(c.name))}</text><text class="dn" y="6">${c.n.slice().sort((a, b) => a - b).join(" ")}</text><text class="key" x="-9.5" y="8.5">${i + 1}</text></g>`).join("")}</g>`);
    const $ = (s) => api.svg.querySelector(s), $$ = (s) => [...api.svg.querySelectorAll(s)];
    const paint = () => {
      $$(".mgd-bar").forEach((b, i) => {
        b.classList.toggle("sel", phase === "compose" && i === sel);
        const c = chordOf(chords[i]); b.querySelector(".slot text").textContent = c ? tr(c.name) : ""; b.classList.toggle("dark", !!c?.dark);
        b.classList.toggle("fits", !!c && c.n.includes(pz.notes[i])); b.classList.toggle("clash", !!c && !c.n.includes(pz.notes[i]));
      });
      $(".mgd-req").classList.toggle("done", granted(pz, chords.map((c) => c || "")));
      const full = chords.every(Boolean); if (playBtn) playBtn.style.display = full || phase === "perform" ? "" : "none";
      api.setHint(phase === "compose" ? (pc ? `← → ${esc(tr("bar"))} · ${api.cap("1")}–${api.cap("6")} ${esc(tr("chord"))} · ${api.cap("Enter")} ${esc(tr("play"))}` : esc(tr("Tap a bar, then a chord that holds its note"))) + ` · ${chords.filter(Boolean).length}/${pz.n}`
        : pc ? `${esc(tr("Draw the loudness"))} · ↑ ↓ ← → · ${api.cap("Enter")} ${esc(tr("play"))}` : esc(tr("Draw one line across the bars: high is loud, low is soft")));
      api.progress((chords.filter(Boolean).length / pz.n) * (phase === "compose" ? 0.5 : 1));
    };
    const place = (i, id) => {
      if (phase !== "compose" || i < 0 || i >= pz.n) return;
      chords[i] = id; const c = chordOf(id);
      strum(api, c, 0.6); api.haptic(c.n.includes(pz.notes[i]) ? "good" : "tick");
      const x = barX(pz, i); api.fx.bloom(x, 64, { r: 8, c: c.n.includes(pz.notes[i]) ? C.INK.gold : [200, 130, 110], a: 0.5, ring: false });
      if (c.n.includes(pz.notes[i])) api.fx.burst(x, 64, { n: 6, kind: "mote", speed: 30 });
      sel = Math.min(pz.n - 1, i + 1); paint();
    };
    const toPerform = () => {
      if (!chords.every(Boolean)) return;
      phase = "perform"; api.el.classList.add("mgd-perf"); $(".mgd-lane").style.display = ""; $(".mgd-tiles").style.opacity = ".25";
      if (pc) drawLv();
      api.sfx("page"); paint();
    };
    const drawLv = () => { $(".mgd-pts").innerHTML = lv.map((v, i) => `<circle class="${i === sel ? "sel" : ""}" cx="${R1(barX(pz, i))}" cy="${R1(levelY(v))}" r="1.8"/>`).join(""); $(".mgd-curve").setAttribute("d", "M" + lv.map((v, i) => R1(barX(pz, i)) + " " + R1(levelY(v))).join(" L")); };
    const play = (useLv) => {
      if (phase !== "perform") return; phase = "playing";
      const L = useLv ? lv.slice() : levels(pz, curve) || lv.slice();
      const ans = { chords: chords.slice(), lv: L.map((v) => +R1(v)) };
      // the show: a cursor runs over the bars, each chord rings at its loudness, the room answers (looks only: nothing to hit)
      const per = api.reduced ? 0 : 340;
      L.forEach((v, i) => setTimeout(() => {
        const x = barX(pz, i), ok = Math.abs(v - pz.dyn[i]) < 0.9 * api.ctx.w, fit = chordOf(chords[i]).n.includes(pz.notes[i]);
        $(".mgd-cursor").setAttribute("d", `M${R1(x)} 20V80`); strum(api, chordOf(chords[i]), 0.25 + 0.15 * v);
        api.fx.bloom(x, levelY(v), { r: 6 + v * 2, c: ok && fit ? C.INK.gold : [170, 150, 130], a: 0.55, ring: ok && fit });
        if (ok && fit) api.fx.burst(146, 12, { n: 4 + v, kind: "mote", speed: 26, c: [255, 225, 150] });
        api.haptic(ok && fit ? "tick" : "draw");
      }, i * per));
      setTimeout(() => api.done(ans), pz.n * per + (api.reduced ? 60 : 200));
    };
    let playBtn = null;
    // input
    api.pointer({
      down(p) {
        if (phase === "compose") {
          const t = CHORDS.findIndex((c, i) => Math.abs(p[0] - tileX(i)) < 12.5 && Math.abs(p[1] - 87) < 11); if (t >= 0) { api._drag = CHORDS[t].id; return; }
          const b = Math.floor((p[0] - 14) / (140 / pz.n)); if (p[1] > 22 && p[1] < 74 && b >= 0 && b < pz.n) { sel = b; api.sfx("mg-tick"); paint(); }
        } else if (phase === "perform") { curve = [p]; }
      },
      move(p) { if (phase === "perform" && curve) { curve.push(p); $(".mgd-curve").setAttribute("d", "M" + curve.map((q) => R1(q[0]) + " " + R1(q[1])).join(" L")); const lvl = yLevel(p[1]); if (Math.abs(lvl - (api._lvl || 0)) >= 1) { api._lvl = Math.round(lvl); api.sfx("mg-ink"); } } },
      up(sk) {
        const p = sk[sk.length - 1];
        if (phase === "compose") {
          const id = api._drag; api._drag = null; if (!id) return;
          const b = Math.floor((p[0] - 14) / (140 / pz.n));
          if (p[1] < 76 && b >= 0 && b < pz.n && C.dist(sk[0], p) > 6) place(b, id); else place(sel, id);
        } else if (phase === "perform" && curve) {
          const xs = curve.map((q) => q[0]), span = Math.max(...xs) - Math.min(...xs);
          if (span < 100) { curve = null; $(".mgd-curve").setAttribute("d", ""); api.el.querySelector(".mcg-hint")?.classList.add("nudge"); setTimeout(() => api.el.querySelector(".mcg-hint")?.classList.remove("nudge"), 450); return; }
          lv = levels(pz, curve); play(false);
        }
      },
    });
    if (pc) api.keys((k, ev, d) => {
      if (!d) return; api.press(k);
      if (phase === "compose") {
        if (k === "Left" || k === "A") sel = Math.max(0, sel - 1); else if (k === "Right" || k === "D") sel = Math.min(pz.n - 1, sel + 1);
        else if (/^[1-6]$/.test(k)) return place(sel, CHORDS[+k - 1].id);
        else if (k === "Backspace") chords[sel] = null; else if (k === "Enter") return toPerform();
        paint();
      } else if (phase === "perform") {
        if (k === "Left" || k === "A") sel = Math.max(0, sel - 1); else if (k === "Right" || k === "D") sel = Math.min(pz.n - 1, sel + 1);
        else if (k === "Up" || k === "W") lv[sel] = Math.min(5, Math.round(lv[sel]) + 1); else if (k === "Down" || k === "S") lv[sel] = Math.max(1, Math.round(lv[sel]) - 1);
        else if (k === "Enter") return play(true);
        drawLv();
      }
    }, (k) => /^(Left|Right|Up|Down|A|D|W|S|[1-6]|Backspace|Enter)$/.test(k));
    playBtn = (typeof MGGATHER !== "undefined" && MGGATHER.addBtn) ? MGGATHER.addBtn(api, tr("Play"), () => (phase === "compose" ? toPerform() : play(pc && !curve)), "pri") : null;
    paint();
  }

  return { CHORDS, MOOD, SONG_MOOD, REQ, DYN, TOL, setup, points, granted, best, levels, bard, barX, levelY };
})();
if (typeof module !== "undefined") module.exports = MGBARD;
