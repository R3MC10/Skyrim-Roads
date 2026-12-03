/* jobsmod_game.js: JMRHYTHM, the bard's rhythm game for a show at an inn (jobsmod.js). [OURS]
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
  let st = null;
  const KEYS = [["KeyD", "ArrowLeft"], ["KeyF", "ArrowDown"], ["KeyJ", "ArrowUp"], ["KeyK", "ArrowRight"]];
  const KEYTXT = ["D", "F", "J", "K"];
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sfx = (n) => { try { if (typeof SOUND !== "undefined" && SOUND.fx) SOUND.fx(n); } catch (e) { /* no sound */ } };
  /* opts: { song, title, tier, bpm, w, pc (force layout), words: {stop, hint, perfect, good, miss, done} }; done(score, res) */
  function open(opts, done) {
    if (!DOM) return false;
    close();
    const pc = opts.pc != null ? !!opts.pc : pcOn(), lanes = pc ? 4 : 3, W = 300, H = 380, LINE = 322;
    const notes = chart(opts.song, opts.tier || 1, opts.bpm || 100, lanes).map((n) => ({ ...n, res: null }));
    const wd = opts.words || {};
    const el = document.createElement("div");
    el.id = "jmrhythm"; el.className = "craftgame jm-rg";
    el.innerHTML = `<div class="cgcard" role="dialog" aria-label="${esc(opts.title || "Song")}">
      <h3>${esc(opts.title || "")}</h3><p class="cgsub">${esc(opts.sub || "")}</p>
      <canvas id="jmcv" width="${W}" height="${H}" aria-hidden="true"></canvas>
      <p class="cghint" id="jmhint">${esc(pc ? wd.hintPC || "Keys D F J K (or the arrows) as each note crosses the gold line." : wd.hint || "Tap the lane as each note crosses the gold line.")}</p>
      <div class="cgrow"><span id="cgprog"></span><button class="btn sm" id="jmstop">${esc(wd.stop || "Stop")}</button></div></div>`;
    document.body.appendChild(el);
    const cv = el.querySelector("#jmcv"), g = cv.getContext("2d");
    st = { el, cv, g, notes, lanes, pc, w: opts.w || 1, t0: performance.now() + 250, raf: 0, flash: [], done, W, H, LINE, words: wd, over: false };
    const hit = (lane) => {
      if (!st || st.over) return;
      const t = performance.now() - st.t0;
      let best = null;
      for (const n of st.notes) if (!n.res && n.lane === lane && Math.abs(n.t - t) <= GOOD * st.w * 1.4 && (!best || Math.abs(n.t - t) < Math.abs(best.t - t))) best = n;
      st.flash.push({ lane, at: performance.now(), res: best ? null : "x" });
      if (!best) return;
      best.res = judge(t - best.t, st.w);
      if (best.res === "miss") best.res = "good";   // inside the wide catch window but late: still counts a little
      st.flash[st.flash.length - 1].res = best.res;
      sfx(best.res === "perfect" ? "coin" : "click");
      try { if (navigator.vibrate && !pc) navigator.vibrate(8); } catch (e) { /* no buzz */ }
    };
    cv.addEventListener("pointerdown", (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); hit(clamp(Math.floor(((e.clientX - r.left) / (r.width || W)) * lanes), 0, lanes - 1)); });
    st.key = (e) => {
      if (!st) return;
      if (e.code === "Escape") { e.preventDefault(); finish(); return; }
      if (e.repeat) return;
      const i = KEYS.findIndex((k) => k.includes(e.code));
      if (i >= 0 && i < lanes) { e.preventDefault(); hit(i); }
    };
    addEventListener("keydown", st.key, true);
    el.querySelector("#jmstop").addEventListener("click", () => finish());
    const loop = () => { if (!st) return; tick(); if (!st) return; draw(); st.raf = requestAnimationFrame(loop); };   // [qa4] tick() can end the song (st gone): every show ended with a page error
    st.raf = requestAnimationFrame(loop);
    return true;
  }
  function tick() {
    const t = performance.now() - st.t0;
    for (const n of st.notes) if (!n.res && t - n.t > GOOD * st.w * 1.4) n.res = "miss";
    const last = st.notes[st.notes.length - 1];
    if (!st.over && t > last.t + TAIL) finish();
  }
  function draw() {
    const { g, W, H, LINE, lanes } = st, t = performance.now() - st.t0, lw = W / lanes;
    g.clearRect(0, 0, W, H);
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#1b130c"); bg.addColorStop(1, "#3a2614"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < lanes; i++) {   // lanes: worn planks of a stage
      g.fillStyle = i % 2 ? "rgba(255,230,180,.04)" : "rgba(0,0,0,.12)"; g.fillRect(i * lw, 0, lw, H);
      g.strokeStyle = "rgba(255,225,170,.12)"; g.beginPath(); g.moveTo(i * lw, 0); g.lineTo(i * lw, H); g.stroke();
    }
    g.strokeStyle = "#e2bb64"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, LINE); g.lineTo(W, LINE); g.stroke(); g.lineWidth = 1;
    for (const n of st.notes) {
      if (n.res && n.res !== "miss") continue;
      const y = LINE - ((n.t - t) / FALL) * LINE;
      if (y < -20 || y > H + 20) continue;
      const x = (n.lane + 0.5) * lw;
      g.fillStyle = n.res === "miss" ? "rgba(150,60,50,.6)" : "#f1e2bd";
      g.beginPath(); g.ellipse(x, y, lw * 0.28, 9, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#6b4a22"; g.beginPath(); g.moveTo(x + lw * 0.24, y); g.lineTo(x + lw * 0.24, y - 26); g.stroke();   // a hand-drawn note stem
    }
    const now = performance.now();
    st.flash = st.flash.filter((f) => now - f.at < 300);
    for (const f of st.flash) {
      const a = 1 - (now - f.at) / 300;
      g.fillStyle = f.res === "perfect" ? `rgba(255,226,154,${a * 0.5})` : f.res === "good" ? `rgba(200,230,255,${a * 0.35})` : `rgba(255,120,100,${a * 0.2})`;
      g.fillRect(f.lane * lw, LINE - 30, lw, 60);
    }
    g.fillStyle = "rgba(233,220,192,.8)"; g.font = "14px sans-serif"; g.textAlign = "center";
    if (st.pc) for (let i = 0; i < lanes; i++) g.fillText(KEYTXT[i], (i + 0.5) * lw, H - 18);
    const res = st.notes.map((n) => n.res).filter(Boolean), p = st.el.querySelector("#cgprog");
    if (p) p.textContent = `${res.filter((x) => x === "perfect").length} ★ · ${res.filter((x) => x === "good").length} ✓ · ${res.filter((x) => x === "miss").length} ✗`;
  }
  function finish() {
    if (!st || st.over) return;
    st.over = true;
    const res = st.notes.map((n) => n.res || "miss"), sc = score(res), cb = st.done;
    close();
    if (cb) try { cb(sc, res); } catch (e) { /* the caller shows its own error */ }
  }
  function close() {
    if (!st) return;
    cancelAnimationFrame(st.raf);
    if (st.key) removeEventListener("keydown", st.key, true);
    if (st.el && st.el.parentNode) st.el.parentNode.removeChild(st.el);
    st = null;
  }
  const isOpen = () => !!st;
  return { PERFECT, GOOD, FALL, LEAD, chart, judge, score, label, open, close, finish, isOpen, pcOn, KEYTXT };
})();
if (typeof module !== "undefined") module.exports = JMRHYTHM;
