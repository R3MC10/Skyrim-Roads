/* scenes.js: SCENES, the story-moment runner. [OURS] (new campaign, CAMPAIGN2.md §14.1 / §15 step 3)
   One data-driven player for every cutscene: painted stills that slowly pan (Ken Burns) under letterbox bars with
   captions that come word by word (text only, no voice), rig-puppet scenes (FIGART figures walk, gesture and face each
   other; party members stand in), dialogue close-ups (handed to dialogue2.js when it's there), title cards, and MAP
   CINEMATICS (a camera flying over the painted world map, sky tint, corruption spreading, light spreading, a region
   revealed, a border moving, pins). The intro's cold open (intro.js) plays through it too.

   Data shape (SCENES.define(def)):
     { id: "nc_act1_end",                 // unique; used for party sync and resume
       title: { en, pl },                 // optional (aria label)
       mood: "dungeon",                   // optional SOUND.mood while it plays (restored after)
       resume: true,                      // story scenes: closing the app mid-scene resumes it at that shot (S.scn)
       nc2: true,                         // only plays with the new campaign switch on (CAMPAIGN2.on)
       shots: [ shot, … ] }
     every shot: { kind, lines: [ "text" | { en, pl } ], sfx: "dragon", sfxAt: ms, dur: ms (minimum length) }
       kind "still": { art: "key", what: "art note for ARTTODO", paint: "night|fire|snow|cave|hall|dawn|ash|void",
                       pan: "in" | "out" | "left" | "right" | { from: [x, y, zoom], to: [x, y, zoom] } }
       kind "rig":   { art | paint (backdrop), ground: 0.86,
                       actors: [ { who: "hero" | "party" | "npc", look, name, x: 0..1, h: 0.34, flip, pose: "idle",
                                   moves: [ { at: ms, dur: ms, to: x, pose: "walk" | "cast" | "attack" | …, flip } ] } ] }
       kind "talk":  { who: { name: {en,pl} | "Name", look }, talk: "dialogueId" }   → opens DIALOGUE2 (dialogue2.js) over the
                       scene and goes on when it closes; without talk (or dialogue2), a portrait close-up with the lines as
                       speech. SCENES.hooks.talk = (shot, ctx, done) overrides the handoff.
       kind "card":  { title: {en,pl}, text: {en,pl} }                       → a title card (act ends, the world opens)
       kind "map":   { cam: [ { at: ms, x, y, z } ], land: true,               → camera over map-world (x, y 0..1, z ≥ 1)
                       fx: [ { type: "tint", color, a: [0, .35], at, to }   // whole-sky tint
                             { type: "patches", color, at: [[x, y], …], r: [0, .05], t0, t1 }   // blobs spreading
                             { type: "glow", at: [x, y], color, r: [0, .5], t0, t1 }            // warm light spreading
                             { type: "reveal", at: [x, y], r: [0, .18], t0, t1 }               // darkness lifting
                             { type: "border", from: [[x, y]…], to: [[x, y]…], color, t0, t1 } // an area that moves
                             { type: "pin", at: [x, y], label: {en,pl}, t0 } ] }               // a pulsing marker
   SCENES.play(id | def, { S, onDone, id: "dom id", watch }) → { next(), skip(), get i }   ·   SCENES.demo() plays the test scene
   SCENES.timeline(def, lang) / camAt(cam, t) / fxAt(fx, t) / words(lines, lang) are pure (tests/test_scenes.js).
   Skipping: tap = next shot, hold 0.6 s or Skip = end. Party: the leader drives (card.scn on the leader's player card,
   like dialogue2.js: no extra network), members watch the same shot; a member's Skip only closes it for them. Reduce motion: no pans or camera flights, effects at
   their end state. Battery saver: same pictures, fewer frames. No loop runs when no scene is up. */
const SCENES = (() => {
  const DOM = typeof document !== "undefined";
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const T = (s) => { if (typeof I18N !== "undefined" && I18N.t) try { return I18N.t(s); } catch { /* fall through */ } return s; };
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang ? I18N.lang() : "en"; } catch { return "en"; } };
  const sfx = (n, d) => { try { if (n && typeof SOUND !== "undefined") SOUND.fx(n, d || 0); } catch { /* sound is optional */ } };
  const reduce = () => { try { return DOM && matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
  const saver = () => { try { return typeof PERFMODE !== "undefined" && PERFMODE.saver && PERFMODE.saver(); } catch { return false; } };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

  /* ------------------------------------------------------------ registry */
  const DEFS = new Map();
  function define(def) {
    if (!def || !def.id || !Array.isArray(def.shots)) throw new Error("SCENES.define: id and shots needed");
    DEFS.set(def.id, def);
    try {   // stills and backdrops without a painting yet: "to replace"
      if (typeof ARTTODO !== "undefined") for (const sh of def.shots) if (sh.art && sh.what && !(typeof INTROART !== "undefined" && INTROART.keys().includes(sh.art)))
        ARTTODO.add(sh.art, { size: "1600×900", file: sh.art + ".webp", what: sh.what, where: "scenes.js scene " + def.id });
    } catch { /* fine */ }
    return def;
  }
  const get = (id) => DEFS.get(id) || null;

  /* ------------------------------------------------------------ pure timing (same on every phone) */
  const pick = (x, lg) => (x == null ? "" : typeof x === "string" ? x : lg === "pl" ? FINPL(x.pl || x.en || "") : x[lg] || x.en || "");   // [nc-pl] heroine forms
  const FINPL = ((s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } });
  /* our own names on the whole line first: the captions appear a word at a time, and the screen's renamer can't see
     a two-word name ("Rzeczną Puszczą") split over two steps */
  const RN = (s, lg) => { try { return typeof WORLDNAMES !== "undefined" && WORLDNAMES.on && WORLDNAMES.on() ? WORLDNAMES.rn(String(s), lg) : s; } catch (e) { return s; } };
  /* captions: words with the time each one appears (ms from the shot start), "¶" = a new line */
  function words(lines, lg = "en") {
    const out = []; let at = 400;
    const L = (lines || []).map((l) => RN(typeof l === "string" ? (lg === "en" ? l : T(l)) : pick(l, lg), lg));
    L.forEach((line, li) => {
      if (li) { out.push({ w: "¶", at }); at += 500; }
      for (const w of String(line).split(/\s+/).filter(Boolean)) { out.push({ w, at }); at += 140 + w.length * 22; }
    });
    return { words: out, end: at };
  }
  const camEnd = (sh) => (sh.cam && sh.cam.length ? Math.max(...sh.cam.map((c) => c.at || 0)) : 0);
  const fxEnd = (sh) => Math.max(0, ...(sh.fx || []).map((f) => f.t1 || f.to || 0), ...(sh.actors || []).flatMap((a) => (a.moves || []).map((m) => (m.at || 0) + (m.dur || 0))));
  /* how long each shot lasts: its captions + a pause to read, or longer if its camera/effects/moves need it */
  function timeline(def, lg = "en") {
    let t = 0;
    return (def.shots || []).map((sh, i) => {
      const w = words(sh.lines, lg), dur = Math.max(sh.dur || 0, w.end + (sh.lines && sh.lines.length ? 1800 : 1200), camEnd(sh) + 600, fxEnd(sh) + 600, sh.kind === "card" ? 4200 : 0);
      const o = { i, kind: sh.kind || "still", start: t, dur, words: w.words };
      t += dur; return o;
    });
  }
  /* the map camera at t (ms): eased between keys; before the first / after the last key it holds */
  function camAt(cam, t) {
    const K = (cam || []).slice().sort((a, b) => (a.at || 0) - (b.at || 0));
    if (!K.length) return { x: 0.5, y: 0.5, z: 1 };
    if (t <= (K[0].at || 0)) return { x: K[0].x, y: K[0].y, z: Math.max(1, K[0].z || 1) };
    for (let i = 1; i < K.length; i++) {
      const a = K[i - 1], b = K[i];
      if (t <= b.at) { const k = ease((t - (a.at || 0)) / Math.max(1, b.at - (a.at || 0))); return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: Math.max(1, lerp(a.z || 1, b.z || 1, k)) }; }
    }
    const L = K[K.length - 1]; return { x: L.x, y: L.y, z: Math.max(1, L.z || 1) };
  }
  /* an effect's progress 0..1 at t (ms) */
  const fxK = (f, t, shotDur) => { const t0 = f.t0 ?? f.at0 ?? 0, t1 = f.t1 ?? f.to ?? shotDur; return t1 <= t0 ? (t >= t0 ? 1 : 0) : ease((t - t0) / (t1 - t0)); };
  function fxAt(f, t, shotDur = 4000) {
    const k = fxK(f, t, shotDur), r = Array.isArray(f.r) ? f.r : typeof f.r === "number" ? [f.r, f.r] : [0, 0.1];   // [qa3] a single number is a fixed size (it gave NaN and a page error)
    switch (f.type) {
      case "tint": { const a = f.a || [0, 0.35]; return { k, alpha: lerp(a[0], a[1], k) }; }
      case "patches": case "glow": case "reveal": return { k, r: lerp(r[0], r[1], k) };
      case "border": { const A = f.from || [], B = f.to || A; return { k, pts: A.map((p, i) => [lerp(p[0], (B[i] || p)[0], k), lerp(p[1], (B[i] || p)[1], k)]) }; }
      case "pin": return { k, on: t >= (f.t0 || 0) };
      default: return { k };
    }
  }
  /* an actor's x and pose at t (ms) */
  function actorAt(a, t) {
    let x = a.x ?? 0.5, pose = a.pose || "idle", flip = !!a.flip;
    for (const m of (a.moves || []).slice().sort((p, q) => (p.at || 0) - (q.at || 0))) {
      const t0 = m.at || 0, t1 = t0 + (m.dur || 0);
      if (t < t0) break;
      const k = m.dur ? clamp((t - t0) / m.dur, 0, 1) : 1;
      if (m.to != null) { const x0 = x; x = lerp(x0, m.to, k); if (k < 1 && m.flip == null) flip = m.to < x0; }
      if (m.flip != null) flip = !!m.flip;
      pose = t < t1 || !m.dur ? (m.pose || pose) : (m.then || (m.pose === "walk" ? "idle" : m.pose || pose));
    }
    return { x, pose, flip };
  }

  /* ------------------------------------------------------------ party sync (pure reducer + wiring) */
  /* the party record carries p.scn = { id, i, seq, end }; members apply it to what they're watching */
  function follow(watch, scn) {
    if (!scn || !scn.id) return { act: "none" };
    if (watch && watch.seq >= scn.seq) return { act: "none" };
    if (scn.end) return watch && watch.id === scn.id ? { act: "end" } : { act: "none", seq: scn.seq };
    if (!watch || watch.id !== scn.id) return { act: "start", id: scn.id, i: scn.i || 0, seq: scn.seq };
    return { act: "goto", i: scn.i || 0, seq: scn.seq };
  }

  /* ------------------------------------------------------------ painting (placeholders for missing art) */
  const PAINT = {
    night: ["#141a2b", "#3a3654", "#151413"], fire: ["#1e1418", "#a3452a", "#140c08"], snow: ["#8db6d8", "#e8eef2", "#cfd9e0"],
    cave: ["#0b0a09", "#2b241e", "#0e0b09"], hall: ["#2a211b", "#5a4532", "#18120d"], dawn: ["#3b3a55", "#d79a6a", "#2a2219"],
    ash: ["#2a2626", "#7d6f69", "#3a3431"], void: ["#e9e6df", "#f6f4ef", "#d9d5cc"],
  };
  /* [artkeep] a real painting from the game that fits the still (its own when painted, ARTFALL's match, else one that
     fits the mood: snow, cave, hall, ash, dawn), drawn before the plain gradient stand-in */
  const MOODART = { snow: ["biome-snowfield"], cave: ["biome-cave"], hall: ["room-rest-barrow"], ash: ["biome-ashlands"], dawn: ["biome-tundra"] };
  function realPic(key, hint) {
    try {
      if (typeof ARTFALL !== "undefined" && key) { const p = ARTFALL.img(key); if (p) return p; }
      if (typeof ASSETS !== "undefined") for (const k of MOODART[hint] || []) { const p = ASSETS.img(k); if (p) return p; }
    } catch (e) { /* stand-in */ }
    return null;
  }
  function paintBackdrop(cv, key, hint) {
    const g = cv.getContext && cv.getContext("2d"); if (!g) return;
    const w = cv.width, h = cv.height;
    if (typeof INTROART !== "undefined" && INTROART.keys().includes(key)) { INTROART.drawTo(cv, key); return; }
    const pic = realPic(key, hint);
    if (pic) { try { if (ASSETS.cover) ASSETS.cover(g, pic, w, h); else g.drawImage(pic, 0, 0, w, h); cv.dataset.screal = "1"; return; } catch (e) { /* stand-in */ } }
    if (typeof P1ART !== "undefined") { try { if (P1ART.has(key)) P1ART.draw(g, w, h, key); else P1ART.mood(g, w, h, hint, key); return; } catch (e) { /* plain stand-in below */ } }   // [p1art]
    const [a, b, c] = PAINT[hint] || PAINT.dawn;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(0.62, b); gr.addColorStop(1, c);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    let s = 0; for (const ch of String(key || hint || "x")) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
    const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    g.fillStyle = "rgba(20,16,14,.55)"; g.beginPath(); g.moveTo(0, h * 0.7); let x = 0;
    while (x < w) { x += w * (0.05 + r() * 0.08); g.lineTo(x, h * (0.42 + r() * 0.22)); }
    g.lineTo(w, h * 0.7); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    const v = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.6)");
    g.fillStyle = v; g.fillRect(0, 0, w, h);
  }
  function artHTML(sh, cls) {
    let u = ""; try { u = sh.art && typeof ASSETS !== "undefined" && ASSETS.url ? ASSETS.url(sh.art) : ""; } catch { /* below */ }
    if (!u) try { u = (sh.art && typeof ARTFALL !== "undefined" ? ARTFALL.url(sh.art) : "") || ""; } catch { /* below */ }
    if (u) return `<img class="${cls}" src="${esc(u)}" alt="" draggable="false">`;
    return `<canvas class="${cls}" data-scart="${esc(sh.art || "")}" data-scpaint="${esc(sh.paint || "")}" width="1280" height="720" aria-hidden="true"></canvas>`;
  }
  const PANS = { in: { from: [0.5, 0.5, 1], to: [0.5, 0.48, 1.12] }, out: { from: [0.5, 0.48, 1.14], to: [0.5, 0.5, 1] }, left: { from: [0.56, 0.5, 1.1], to: [0.44, 0.5, 1.1] }, right: { from: [0.44, 0.5, 1.1], to: [0.56, 0.5, 1.1] } };
  const panOf = (sh, i) => (typeof sh.pan === "object" && sh.pan ? sh.pan : PANS[sh.pan] || PANS[i % 2 ? "out" : "in"]);
  const panCSS = ([x, y, z]) => `translate(${((0.5 - x) * 100).toFixed(2)}%,${((0.5 - y) * 100).toFixed(2)}%) scale(${z})`;

  /* ------------------------------------------------------------ cinematic subtitles [subs]
     Remigiusz (3 Dec 2026, "make subtitles cinematic"): the captions are laid out whole from the start (no jumping
     lines), each word fades and rises in at its reading-speed time (words() above), the lines hold, then dissolve before
     the next shot. A soft dark band (not a box) sits under them in the lower third; speaker names in small caps above
     spoken lines; act cards get a gold-ink title and a thin hand-drawn rule. Polish line breaks: a one-letter word
     (w, z, i, a, o, u…) or a dash never ends a line, it stays glued to the next word. Reduce motion: the words are just
     there; Battery saver: plain fades, no blur or glow. */
  const GLUE = /^(?:[\p{L}]|[—–-])$/u;   // one-letter words and dashes stay with the word after them
  /* text for cards and names: non-breaking space after one-letter words and dashes */
  const nbsp = (t) => String(t ?? "").replace(/(?<=^|[\s„"“( ])([\p{L}—–]) +(?=\S)/gu, "$1 ");
  const QUOTED = /^\s*[„"“«].*[”"»]\s*[.!?…]?\s*$/u;
  /* who speaks a line: { who } on the line, sh.speaker for the shot's quoted lines, or the one named stranger in a
     rig shot when the whole line is in quotes; "" for narration */
  function whoOf(sh, li, text, lg) {
    const l = (sh.lines || [])[li];
    if (l && typeof l === "object" && l.who) return pick(l.who, lg);
    if (!QUOTED.test(text)) return "";
    if (sh.speaker) return pick(sh.speaker, lg);
    if (sh.kind === "rig") { const n = (sh.actors || []).filter((a) => a.who === "npc" && a.name); if (n.length === 1) return pick(n[0].name, lg); }
    return "";
  }
  /* the caption markup for a shot: lines of word spans, each with its own start time (--d) */
  function capHTML(sh, tl, lg, o = {}) {
    const L = [[]];
    for (const w of tl.words) { if (w.w === "¶") L.push([]); else L[L.length - 1].push(w); }
    let prevWho = "", first = -1;
    const out = L.map((ws, li) => {
      if (!ws.length) return "";
      if (first < 0) first = ws[0].at;
      const who = o.noWho ? "" : whoOf(sh, li, ws.map((w) => w.w).join(" "), lg);
      const head = who && who !== prevWho ? `<span class="sc-who" data-d="${Math.max(0, ws[0].at - 250)}">${esc(who)}</span>` : "";
      prevWho = who;
      const parts = []; let glue = [];
      for (const w of ws) {
        const span = `<span class="sc-w" data-d="${w.at}">${esc(w.w)}</span>`;
        if (GLUE.test(w.w)) { glue.push(span); continue; }
        if (glue.length) { parts.push(`<span class="sc-nb">${glue.join(" ")} ${span}</span>`); glue = []; } else parts.push(span);
      }
      if (glue.length) parts.push(glue.join(" "));
      return `${head}<span class="sc-ln${who ? " said" : ""}" data-d="${ws[0].at}">${parts.join(" ")}</span>`;
    }).join("");
    return { html: out, first: Math.max(0, first) };
  }
  /* act cards: "Act II: The Hungry Holds" / "Koniec aktu I: Popiół na wietrze" → a small gold eyebrow over the title */
  const ACT = /^((?:end of )?act [ivx]+|(?:koniec )?akt(?:u)? [ivx]+)\s*[:—–-]\s*(.+)$/i;
  const ORN = `<svg class="sc-orn" viewBox="0 0 360 20" aria-hidden="true"><path pathLength="1" d="M10 10.4 Q60 9.2 108 10 T162 9.6"/><path pathLength="1" d="M350 10.4 Q300 9.2 252 10 T198 9.6"/><path pathLength="1" class="f" d="M180 2.5 L184.2 10 L180 17.5 L175.8 10 Z"/><circle cx="168" cy="10" r="1.7"/><circle cx="192" cy="10" r="1.7"/><path pathLength="1" d="M10 10.4 q-5 -4.6 -8 -.6 q2.6 3.6 6 .4"/><path pathLength="1" d="M350 10.4 q5 -4.6 8 -.6 q-2.6 3.6 -6 .4"/></svg>`;
  function cardHTML(sh, lg) {
    const t = pick(sh.title, lg), m = ACT.exec(t), act = sh.act ? pick(sh.act, lg) : m ? m[1] : "", head = m && !sh.act ? m[2] : t;
    return `<div class="sc-card">${act ? `<span class="sc-act">${esc(nbsp(act))}</span>` : ""}<h1>${esc(nbsp(head))}</h1>${ORN}${sh.text ? `<p>${esc(nbsp(pick(sh.text, lg)))}</p>` : ""}</div>`;
  }

  /* ------------------------------------------------------------ hooks + mount */
  const hooks = { talk: null };   // dialogue2.js: SCENES.hooks.talk = (shot, ctx, done) => { open the close-up; call done() when the talk ends }
  /* the default close-up handoff: a talk shot with talk: "dialogueId" opens DIALOGUE2 over the scene; the scene goes on when it closes */
  function talkD2(sh, c, done) {
    const el = cur && cur.el; if (el) el.classList.add("sc-under");
    DIALOGUE2.open(c.S, sh.talk, { onClose: () => { if (el) el.classList.remove("sc-under"); done(); } });
  }
  let ctx = null;   // { S, party, Store, persist, setView } from PARTYPLAY.ui / ui.js
  function mount(o) { ctx = { ...(ctx || {}), ...o }; installCard(); startFollow(); }
  const S0 = () => { try { return ctx && ctx.S ? ctx.S() : null; } catch { return null; } };
  const party = () => { try { return ctx && ctx.party ? ctx.party() : null; } catch { return null; } };
  const isLeader = (s, p) => !!(p && s && Array.isArray(p.members) && p.members.length > 1 && p.leader === s.id);
  const inParty = (p) => !!(p && Array.isArray(p.members) && p.members.length > 1);
  /* party sync rides on the leader's player card (PARTY.cardBits, like dialogue2.js): no extra network writes.
     card.scn = { id, i, seq, end }; members read it from their teammates' cards (ctx.others()). */
  let seq = 0, sent = null, sentAt = 0;
  function broadcast(o) {
    const s = S0(), p = party(); if (!isLeader(s, p)) return;
    seq += 1; sent = { ...o, seq, by: s.id }; sentAt = Date.now();
  }
  function installCard() {
    if (installCard.done || typeof PARTY === "undefined" || !PARTY.cardBits) return; installCard.done = true;
    const cb0 = PARTY.cardBits;
    PARTY.cardBits = function (s, p, ...rest) {
      const r = cb0.call(this, s, p, ...rest) || {};
      try { if (sent && (cur || Date.now() - sentAt < 20000) && isLeader(s, p)) r.scn = sent; } catch { /* card as before */ }
      return r;
    };
  }
  const leaderScn = (s, p) => {
    try { const c = (ctx && ctx.others ? ctx.others() : []).find((x) => x && x.id === p.leader); if (c && c.scn) return c.scn; } catch { /* below */ }
    return p.scn || null;   // a party record carrying one also works
  };

  /* ------------------------------------------------------------ the player */
  let cur = null;   // { def, i, el, ... } the scene on screen
  function play(src, o = {}) {
    const def = typeof src === "string" ? get(src) : src;
    if (!def) return null;
    if (def.nc2 && !(typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(o.S || S0()))) return null;
    if (!DOM) { o.onDone && o.onDone(); return null; }
    if (cur) stop(true);
    const lg = lang(), TL = timeline(def, lg), s = o.S || S0(), p = party();
    const watch = !!o.watch, lead = !watch && isLeader(s, p) && !!get(def.id);
    const el = document.createElement("div");
    el.id = o.id || "scene"; el.className = "sc sc-cine" + (reduce() ? " sc-still" : "") + (saver() ? " sc-lite" : "");
    el.setAttribute("role", "dialog"); el.setAttribute("aria-label", pick(def.title, lg) || T("Story. Tap to go on."));
    const me = cur = { def, TL, lg, el, i: -1, timers: [], raf: 0, over: false, onDone: o.onDone, lead, watch, hold: 0, waiting: false };
    if (def.mood) { try { me.mood0 = SOUND.curMood || null; SOUND.mood(def.mood); } catch { /* fine */ } }
    el.addEventListener("pointerdown", (e) => { if (e.target.closest("[data-sc]")) return; me.downAt = e.timeStamp; me.hold = setTimeout(() => { me.hold = -1; finish(me, true); }, 600); });
    /* [subs] a busy slow phone can run the 0.6 s timer after the finger is up: the press length decides, not the timer */
    el.addEventListener("pointerup", (e) => { if (me.hold > 0) { clearTimeout(me.hold); if (me.downAt && e.timeStamp - me.downAt >= 600) { me.hold = -1; finish(me, true); } else me.hold = 0; } });
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-sc]");
      if (b) { if (b.dataset.sc === "skip") finish(me, true); return; }
      if (me.hold === -1) { me.hold = 0; return; }
      if (me.watch) return;   // the leader drives; members watch (Skip still closes it for them)
      if (!me.waiting) show(me, me.i + 1);
    });
    document.body.appendChild(el);
    show(me, clamp(o.at | 0, 0, def.shots.length - 1));
    return { next: () => show(me, me.i + 1), skip: () => finish(me, true), get i() { return me.i; }, get el() { return el; } };
  }
  function clear(me) { me.timers.forEach(clearTimeout); me.timers = []; if (me.raf) cancelAnimationFrame(me.raf); me.raf = 0; }
  function show(me, i) {
    if (me.over || cur !== me) return;
    clear(me);
    if (i >= me.def.shots.length) return finish(me, false);
    me.i = i; me.waiting = false;
    const sh = me.def.shots[i], tl = me.TL[i], kind = tl.kind, n = me.def.shots.length;
    if (me.lead) broadcast({ id: me.def.id, i });
    const s = S0(); if (me.def.resume && s && !me.watch) { s.scn = { id: me.def.id, i }; try { ctx && ctx.persist && ctx.persist(); } catch { /* fine */ } }
    const lb = kind !== "card" && kind !== "talk", slide = lb && !me.bars ? " in" : "";   // letterbox bars slide in when a story moment starts
    const bars = lb ? `<div class="sc-bar t${slide}"></div><div class="sc-bar b${slide}"></div>` : "";
    me.bars = lb;
    let body = "";
    if (kind === "still") body = `<div class="sc-pic">${artHTML(sh, "sc-img")}</div>`;
    else if (kind === "rig") body = `<div class="sc-pic">${artHTML(sh, "sc-img")}</div><canvas class="sc-rig" aria-hidden="true"></canvas>`;
    else if (kind === "map") body = `<div class="sc-map"><div class="sc-world"><img class="sc-mapimg" src="${esc(mapURL())}" alt="" draggable="false"><canvas class="sc-fx" aria-hidden="true"></canvas></div><div class="sc-tint"></div></div>`;
    else if (kind === "card") body = cardHTML(sh, me.lg);
    else if (kind === "talk") { const w = sh.who || {}; body = `<div class="sc-talk"><canvas class="sc-face" width="320" height="320" aria-hidden="true"></canvas><div class="sc-say"><b class="sc-who">${esc(pick(w.name, me.lg))}</b><p class="sc-cap sc-sayline" aria-live="polite"></p></div></div>`; }
    const cp = kind === "talk" || kind === "card" ? null : capHTML(sh, tl, me.lg);
    me.el.innerHTML = `${body}${bars}${kind === "talk" ? "" : `<p class="sc-cap"${cp ? ` style="--d0:${Math.max(0, cp.first - 200)}ms"` : ""} aria-live="polite">${cp ? cp.html : ""}</p>`}
      <button class="sc-skip" data-sc="skip">${esc(T(me.watch ? "Leave scene" : "Skip"))}</button><span class="sc-n">${i + 1}/${n}</span>${me.watch ? `<span class="sc-watch">${esc(T("Your party leader is watching this"))}</span>` : ""}`;
    me.el.dataset.kind = kind; me.el.dataset.shot = String(i);
    for (const cv of me.el.querySelectorAll("canvas[data-scart]")) paintBackdrop(cv, cv.dataset.scart, cv.dataset.scpaint);
    if (!paintBackdrop.hooked && typeof ASSETS !== "undefined" && ASSETS.on) { paintBackdrop.hooked = 1; ASSETS.on(() => { try { for (const cv of document.querySelectorAll("canvas[data-scart]:not([data-screal])")) if (realPic(cv.dataset.scart, cv.dataset.scpaint)) paintBackdrop(cv, cv.dataset.scart, cv.dataset.scpaint); } catch (e) { /* fine */ } }); }
    if (sh.sfx) me.timers.push(setTimeout(() => sfx(sh.sfx), sh.sfxAt || 200));
    const cap = kind === "talk" ? null : me.el.querySelector(".sc-cap");
    if (cap && tl.words.length) { reveal(me, cap); dissolve(me, cap, tl); }
    const still = reduce();
    if (kind === "still" || kind === "rig") {
      const img = me.el.querySelector(".sc-img"), pn = panOf(sh, i);
      if (img && kind === "still") {
        if (still || !img.animate) img.style.transform = panCSS(pn.to);
        else img.animate([{ transform: panCSS(pn.from) }, { transform: panCSS(pn.to) }], { duration: tl.dur, easing: "ease-out", fill: "both" });
      }
    }
    if (kind === "talk") talk(me, sh, tl);
    if (kind === "rig" || kind === "map") loop(me, sh, tl);
    if (kind !== "talk") me.timers.push(setTimeout(() => { if (!me.watch) show(me, i + 1); }, tl.dur));
  }
  /* each word (and name, and line for Battery saver) starts its short fade when its time comes: only a few
     animations run at once (a page full of waiting CSS animations cost a slow phone style work every frame) */
  function reveal(me, root) {
    const now = reduce();
    for (const e of root.querySelectorAll("[data-d]")) { const d = +e.dataset.d || 0; if (now || d <= 0) e.classList.add("on"); else me.timers.push(setTimeout(() => e.classList.add("on"), d)); }
  }
  /* the lines hold after the last word, then dissolve just before the next shot comes in */
  function dissolve(me, cap, tl) {
    const last = tl.words.length ? tl.words[tl.words.length - 1].at : 0, at = tl.dur - 700;
    if (at > last + 900) me.timers.push(setTimeout(() => cap.classList.add("out"), at));
  }
  function talk(me, sh, tl) {
    const face = me.el.querySelector(".sc-face");
    try { if (face && typeof FIGART !== "undefined") { const g = face.getContext("2d"); g.save(); g.translate(160, 0); g.scale(2.6, 2.6); FIGART.draw(g, sh.who && sh.who.look ? { look: sh.who.look } : S0() || {}, 0, 118, { h: 110, pose: "idle", t: 0 }); g.restore(); } } catch { /* a blank face is fine */ }
    const line = me.el.querySelector(".sc-sayline");
    const h = hooks.talk || (sh.talk && typeof DIALOGUE2 !== "undefined" && DIALOGUE2.get(sh.talk) ? talkD2 : null);
    if (h && me.watch) { line.textContent = T("Your leader is talking"); return; }   // dialogue2.js shows the leader's lines read-only; the leader's next shot moves us on
    if (h) { me.waiting = true; try { h(sh, { S: S0(), lang: me.lg }, () => { me.waiting = false; show(me, me.i + 1); }); return; } catch (e) { console.warn("scenes talk", e); me.waiting = false; } }
    line.innerHTML = capHTML(sh, tl, me.lg, { noWho: true }).html;   // the name is already above the line
    reveal(me, line);
    me.timers.push(setTimeout(() => { if (!me.watch) show(me, me.i + 1); }, tl.dur));
  }
  function mapURL() { let u = ""; try { u = typeof ASSETS !== "undefined" && ASSETS.url ? ASSETS.url("map-world") : ""; } catch { /* below */ } return u || "map-world.webp"; }

  /* the frame loop: only while a rig or map shot is on screen */
  function loop(me, sh, tl) {
    const kind = tl.kind, t0 = performance.now(), still = reduce(), step = saver() ? 33 : 0;
    let last = 0;
    const rig = me.el.querySelector(".sc-rig"), world = me.el.querySelector(".sc-world"), fxc = me.el.querySelector(".sc-fx"), tint = me.el.querySelector(".sc-tint");
    const actors = kind === "rig" ? castOf(sh) : null;
    const frame = (now) => {
      if (me.over || cur !== me || me.el.dataset.shot !== String(tl.i)) return;
      me.raf = requestAnimationFrame(frame);
      if (step && now - last < step) return; last = now;
      const t = still ? tl.dur : now - t0;
      if (kind === "rig") drawRig(rig, sh, actors, t);
      else drawMap(world, fxc, tint, sh, t, tl.dur);
      if (t >= tl.dur && still) { cancelAnimationFrame(me.raf); me.raf = 0; }
    };
    me.raf = requestAnimationFrame(frame);
    if (kind === "map" && sh.land !== false) me.timers.push(setTimeout(() => { try { const c = camAt(sh.cam, tl.dur); ctx && ctx.setView && ctx.setView(Math.max(1, c.z), [c.x, c.y]); } catch { /* the live map stays where it was */ } }, Math.max(0, tl.dur - 50)));
  }
  /* who stands in a rig shot: "party" grows into everyone in the party (up to 8, the leader in front) */
  function castOf(sh) {
    const s = S0(), p = party(), out = [];
    for (const a of sh.actors || []) {
      if (a.who === "party") {
        const ids = inParty(p) ? p.members.map((m) => m.id) : s ? [s.id] : [];
        const others = (() => { try { return ctx && ctx.others ? ctx.others() : []; } catch { return []; } })();
        ids.slice(0, 8).forEach((id, k) => {
          const src = s && id === s.id ? s : others.find((c) => c && (c.id === id || c.uid === id)) || { id, race: "nord" };
          out.push({ ...a, who: "hero", src, x: (a.x ?? 0.3) - k * 0.055 * (a.flip ? -1 : 1), back: k > 0, h: (a.h || 0.34) * (k ? 0.94 : 1) });
        });
      } else out.push({ ...a, src: a.who === "hero" ? s || {} : { look: a.look, id: a.name || "npc" } });
    }
    return out.sort((x, y) => (x.back ? 0 : 1) - (y.back ? 0 : 1));
  }
  function fit(cv) {
    const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return { w, h, d };
  }
  function drawRig(cv, sh, actors, t) {
    if (!cv || typeof FIGART === "undefined") return;
    const { w, h } = fit(cv), g = cv.getContext("2d"); g.clearRect(0, 0, w, h);
    const gy = h * (sh.ground || 0.86);
    for (const a of actors) {
      const st = actorAt(a, t), hh = h * (a.h || 0.34);
      try {
        g.save(); g.translate(st.x * w, gy); g.scale(hh / 64, hh / 64);
        if (a.back) g.globalAlpha = 0.92;
        FIGART.draw(g, a.src, 0, 0, { h: 64, pose: st.pose, t: t / 1000, flip: st.flip, steps: 24 });
        g.restore();
      } catch (e) { g.restore(); }
      if (a.name && st.pose !== "walk") {   // [subs] the speaker style: small gold capitals, a soft shadow
        const fs = Math.max(12 * (devicePixelRatio || 1), Math.round(h * 0.022));
        g.save(); g.font = `600 ${fs}px Cinzel, Georgia, serif`; try { g.letterSpacing = Math.round(fs * 0.2) + "px"; } catch (e) { /* older browsers */ }
        g.textAlign = "center"; g.shadowColor = "rgba(0,0,0,.85)"; g.shadowBlur = fs * 0.5; g.fillStyle = "#e2c07a";
        g.fillText(String(pick(a.name, lang())).toUpperCase(), st.x * w, gy - hh - h * 0.02); g.restore();
      }
    }
  }
  function drawMap(world, fxc, tint, sh, t, dur) {
    if (!world) return;
    const vw = innerWidth, vh = innerHeight, W = Math.max(vw, vh * 10 / 7), H = W * 0.7, c = camAt(sh.cam, t);
    const x = vw / 2 - c.x * W * c.z, y = vh / 2 - c.y * H * c.z;
    world.style.width = W + "px"; world.style.height = H + "px";
    world.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${c.z.toFixed(4)})`;
    if (!fxc) return;
    const k = Math.min(1.5, 2048 / W), cw = Math.round(W * k), ch = Math.round(H * k);
    if (fxc.width !== cw || fxc.height !== ch) { fxc.width = cw; fxc.height = ch; }
    const g = fxc.getContext("2d"); g.clearRect(0, 0, cw, ch);
    let ta = 0, tc = "#000";
    for (const f of sh.fx || []) {
      const st = fxAt(f, t, dur);
      if (f.type === "tint") { ta = Math.max(ta, st.alpha); tc = f.color || tc; continue; }
      if (f.type === "patches") for (const [px, py] of f.at || []) blob(g, px * cw, py * ch, st.r * cw, f.color || "#f4f1ea", 0.85);
      if (f.type === "glow") { g.save(); g.globalCompositeOperation = "lighter"; blob(g, f.at[0] * cw, f.at[1] * ch, st.r * cw, f.color || "#ffb35a", 0.55); g.restore(); }
      if (f.type === "reveal") { g.save(); g.fillStyle = "rgba(8,7,6,.82)"; g.fillRect(0, 0, cw, ch); g.globalCompositeOperation = "destination-out"; blob(g, f.at[0] * cw, f.at[1] * ch, st.r * cw, "#000", 1); g.restore(); }
      if (f.type === "border" && st.pts.length > 2) { g.save(); g.beginPath(); st.pts.forEach(([px, py], i) => (i ? g.lineTo(px * cw, py * ch) : g.moveTo(px * cw, py * ch))); g.closePath(); g.fillStyle = (f.color || "#3a2f2a") + "aa"; g.fill(); g.strokeStyle = f.edge || "#c0392b"; g.lineWidth = 3 * k; g.stroke(); g.restore(); }
      if (f.type === "pin" && st.on) {
        const px = f.at[0] * cw, py = f.at[1] * ch, pr = (6 + 4 * Math.sin(t / 260)) * k / Math.max(1, c.z) * 2;
        g.fillStyle = f.color || "#e9c87a"; g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill();
        if (f.label) { g.font = `${Math.round(18 * k / Math.max(1, c.z) * 1.6)}px Georgia`; g.textAlign = "center"; g.fillStyle = "#1a130d"; g.fillText(pick(f.label, lang()), px, py - pr * 2.2); }
      }
    }
    if (tint) { tint.style.background = /^\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*$/.test(tc) ? `rgb(${tc})` : tc; tint.style.opacity = String(ta); }
  }
  function blob(g, x, y, r, col, a) {
    if (!(r > 0.5) || !isFinite(x) || !isFinite(y)) return;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, hexA(col, a)); gr.addColorStop(0.7, hexA(col, a * 0.75)); gr.addColorStop(1, hexA(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  function hexA(c, a) { const rgb = /^\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*$/.exec(c || ""); if (rgb) return `rgba(${rgb[1]},${rgb[2]},${rgb[3]},${a})`; const m = /^#?([0-9a-f]{6})$/i.exec(c || ""); if (!m) return `rgba(0,0,0,${a})`; const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

  function finish(me, skipped) {
    if (me.over) return; me.over = true; clear(me);
    if (me.lead) broadcast({ id: me.def.id, i: me.i, end: true });
    const s = S0(); if (me.def.resume && s && !me.watch && s.scn && s.scn.id === me.def.id) { delete s.scn; (s.scnSeen = s.scnSeen || []).includes(me.def.id) || s.scnSeen.push(me.def.id); try { ctx && ctx.persist && ctx.persist(); } catch { /* fine */ } }
    if (me.def.mood) { try { SOUND.mood(me.mood0 || "day"); } catch { /* fine */ } }
    me.el.classList.add("out"); setTimeout(() => me.el.remove(), 450);
    if (cur === me) cur = null;
    try { me.onDone && me.onDone({ skipped }); } catch (e) { console.warn("scenes onDone", e); }
  }
  function stop(quiet) { if (cur) { const me = cur; if (quiet) me.onDone = null; finish(me, true); } }

  /* ------------------------------------------------------------ members follow the leader; resume after a restart */
  let followT = 0, watching = null;
  function startFollow() {
    if (!DOM || followT) return;
    followT = setInterval(() => {
      const s = S0(), p = party();
      if (!inParty(p) || isLeader(s, p)) return;
      const scn = leaderScn(s, p); if (!scn) return;
      const r = follow(watching, scn);
      if (r.act === "start" && get(r.id)) { watching = { id: r.id, seq: r.seq }; play(r.id, { watch: true, at: r.i, onDone: () => { watching = { ...(watching || {}), id: null }; } }); }
      else if (r.act === "goto" && cur && cur.watch) { watching.seq = r.seq; show(cur, r.i); }
      else if (r.act === "end") { watching.seq = scn.seq; if (cur && cur.watch) finish(cur, false); }
      else if (r.seq) watching = { id: null, seq: r.seq };
    }, 1200);
  }
  /* ui.js calls this once the game is up: a story scene cut off by closing the app plays again from its shot */
  function resume(s) { if (s && s.scn && get(s.scn.id) && !cur) play(s.scn.id, { S: s, at: s.scn.i }); }

  /* the test/demo scene (nc_demo) lives in testsamples.js, which only the tests load */
  const demo = (o) => play("nc_demo", o || {});

  /* ui.js mounts it with the page's S, party, others, Store, persist and the live map's setView (scenes.js loads before them) */

  return { define, get, play, stop, demo, resume, mount, hooks, timeline, words, capHTML, nbsp, camAt, fxAt, actorAt, follow, PANS, _send: (o) => broadcast(o), _leaderScn: (s, p) => leaderScn(s, p), get playing() { return cur ? { id: cur.def.id, i: cur.i, watch: cur.watch } : null; } };
})();
if (typeof module !== "undefined") module.exports = SCENES;
