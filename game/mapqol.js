/* mapqol.js: the better world map (the QoL mod). [OURS]
   Remigiusz's mod-style ask "Better map + pouches": simple like Skyrim, no menu maze, players shouldn't get lost.
   One round "Map key" button on the map (under the zoom buttons) opens a small card with:
   - Show: four toggles (Quests, Shops, Gathering, Dungeons). Off hides that kind of marker so the rest reads better:
       Quests    the gold quest diamond, rumours, treasure X's, the dragon priest's mask
       Shops     cities and towns (where the traders are)
       Gathering herbs, ore veins and deadwood, mines and farms, fresh animal tracks
       Dungeons  caves, ruins, forts, bandit camps, dragon lairs
     Landmarks, standing stones and shrines always show. What you picked, a pin you route to, and your quest target when
     you route to it always stay. Saved per hero (S.mapq.off).
   - The way: "Show the way" to your quest, a pin or a place lights the road you'd take (Terrain.route, the same roads
     travel prefers) from where you stand, a gold glow with marching dashes and a ring at the end with the time it takes.
     It follows you as you walk (trimmed, recomputed only if you stray), and clears when you get there. S.mapq.route.
   - The key: every marker on the map with its word (painted place markers from mapart.js, the rest drawn the same
     way map.js draws them), main roads vs paths, pins, the way, places you've heard of but not visited.
   Also on the map: cities and towns you know of but haven't been to show as a faint dashed ring with a "?", so you
   can see where they are before you go (map.js asks drawGhosts).
   Pins (ui.js, round 17) get a short note (up to 120 letters), edited from the pin's panel; Share sends the note too.
   Polish: W(en, pl) here; ui.js / placepanel.js strings in i18n_qolmod.js. */
const MAPQOL = (() => {
  const DOM = typeof document !== "undefined";
  const PL = () => { try { return typeof I18N !== "undefined" && I18N.lang() === "pl"; } catch { return false; } };
  const W = (en, pl) => (PL() ? pl : en);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const PN = (n) => (typeof NAMES !== "undefined" && NAMES.place ? NAMES.place(n) : n);
  const CATS = ["quests", "shops", "gather", "dungeons"];
  const CAT_WORD = { quests: ["Quests", "Zadania"], shops: ["Shops", "Sklepy"], gather: ["Gathering", "Zbieranie"], dungeons: ["Dungeons", "Lochy"] };
  const NOTE_MAX = 120;
  const st = (S) => { const m = (S.mapq = S.mapq && typeof S.mapq === "object" ? S.mapq : {}); if (!m.off || typeof m.off !== "object") m.off = {}; if (m.route === undefined) m.route = null; return m; };
  const shows = (S, cat) => !(S && S.mapq && S.mapq.off && S.mapq.off[cat]);

  /* which toggle a place belongs to (null: always shown) */
  function catOf(n, kind) {
    if (kind === "city" || kind === "town") return "shops";
    if (kind === "dungeon" || kind === "fort" || kind === "camp" || kind === "lair") return (typeof SMITH !== "undefined" && SMITH.MINES && SMITH.MINES[n]) ? "gather" : "dungeons";
    if (kind === "farm" || (typeof SMITH !== "undefined" && SMITH.MINES && SMITH.MINES[n])) return "gather";
    return null;
  }
  function toggle(S, cat) { if (!CATS.includes(cat)) return false; const m = st(S); if (m.off[cat]) delete m.off[cat]; else m.off[cat] = 1; return !m.off[cat]; }

  // ====================================================================== the way (route to a pin, the quest or a place)
  let cache = null;   // { key, to: [x,y], path: [[x,y]...], idx, at, mins }
  const dist = (a, b) => Math.hypot((a[0] - b[0]) * 1000, (a[1] - b[1]) * 700);   // map px
  /* where a route target is now: { pos, label } or null (a removed pin, a finished quest) */
  function targetOf(S, r, questPos) {
    if (!r) return null;
    if (r.k === "pin") { const p = (S.pins || []).find((q) => q.id === r.id); return p ? { pos: [p.x, p.y], label: `${p.icon || ""} ${p.label}`.trim() } : null; }
    if (r.k === "quest") { const q = typeof questPos === "function" ? questPos() : questPos; return q ? { pos: [q[0], q[1]], label: W("Your quest", "Twoje zadanie") } : null; }
    if (r.k === "place") { const p = typeof WORLD !== "undefined" && WORLD.places[r.id]; return p ? { pos: [p[0], p[1]], label: PN(r.id) } : null; }
    return null;
  }
  const keyOf = (r) => (r ? `${r.k}:${r.id || ""}` : "");
  function setRoute(S, k, id) {
    const m = st(S);
    if (!k || (m.route && m.route.k === k && (m.route.id || "") === (id || ""))) { m.route = null; cache = null; return false; }
    m.route = { k, id: id || "" }; cache = null; return true;
  }
  const routeOn = (S, k, id) => !!(S && S.mapq && S.mapq.route && S.mapq.route.k === k && (S.mapq.route.id || "") === (id || ""));
  /* the road from pos to the target, kept and trimmed as you walk: [[x,y]...] from you to it */
  function routePath(S, pos, questPos, now = Date.now()) {
    const m = st(S), r = m.route; if (!r || typeof Terrain === "undefined") return null;
    const t = targetOf(S, r, questPos);
    if (!t) { m.route = null; cache = null; return null; }
    if (typeof WORLD !== "undefined" && WORLD.same && !WORLD.same(t.pos, pos)) return null;   // another map (an island): no way drawn
    if (dist(pos, t.pos) < 7) { m.route = null; cache = null; return { arrived: true, label: t.label }; }
    const key = keyOf(r);
    let fresh = !cache || cache.key !== key || dist(cache.to, t.pos) > 1;
    if (!fresh) {   // walk along it: the nearest point a little ahead becomes the start
      const P = cache.path; let best = cache.idx, bd = Infinity;
      for (let i = cache.idx; i < Math.min(P.length, cache.idx + 12); i++) { const d = dist(P[i], pos); if (d < bd) { bd = d; best = i; } }
      cache.idx = best;
      if (bd > 28 && now - cache.at > 1500) fresh = true;   // strayed off it: find the way again (not more than every 1.5 s)
    }
    if (fresh) {
      const path = Terrain.route(pos, t.pos);
      let mins = 0; try { mins = typeof G !== "undefined" && Terrain.secondsLeft ? Terrain.secondsLeft(path, 0, pos, G.speed(S) / 60) / 60 : 0; } catch { mins = 0; }
      cache = { key, to: t.pos.slice(), path, idx: 0, at: now, mins };
    }
    const pts = [pos, ...cache.path.slice(cache.idx + 1)];
    return { pts, label: t.label, kind: r.k, to: t.pos, mins: cache.mins * Math.max(0.05, 1 - cache.idx / Math.max(1, cache.path.length)) };
  }
  const fmtMins = (m) => { m = Math.max(1, Math.round(m)); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`; };

  // ====================================================================== the map's view (ui.js mapFrame → map.js)
  /* places you know of but haven't been to (cities and towns), on this map layer */
  let ghostKey = "", ghostList = [];
  function ghosts(S, known) {
    const k = (S.discovered || []).length + "|" + (S.mapq && S.mapq.off && S.mapq.off.shops ? 1 : 0);
    if (k === ghostKey) return ghostList;
    ghostKey = k; ghostList = [];
    if (typeof WORLD === "undefined" || !shows(S, "shops")) return ghostList;
    const disc = new Set(S.discovered || []);
    for (const [n, p] of Object.entries(WORLD.places)) {
      if (disc.has(n) || !(p[2] === "city" || p[2] === "town")) continue;
      if (typeof known === "function" ? !known(n) : WORLD.hidden && WORLD.hidden.has(n)) continue;
      ghostList.push({ n, pos: [p[0], p[1]], kind: p[2] });
    }
    return ghostList;
  }
  /* trims the view's markers by the toggles and adds view.qol = { off, keep, route, ghosts } */
  function decorate(view, S, ctx = {}) {
    const m = st(S), off = m.off;
    if (DOM && document.documentElement.classList.contains("mq-on") && !document.getElementById("mqKey")) document.documentElement.classList.remove("mq-on");   // the map was rebuilt under an open key
    if (off.gather) { view.herbs = []; view.gnodes = []; view.herbRange = null; }
    if (off.quests) { view.rumours = []; view.tmaps = []; view.mask = null; if (!(m.route && m.route.k === "quest")) view.quest = null; }
    let route = null;
    try { route = routePath(S, view.player, ctx.questPos); } catch (e) { route = null; }
    if (route && route.arrived) { if (ctx.toast) ctx.toast(W(`You're there: ${route.label}.`, `Jesteś na miejscu: ${route.label}.`)); route = null; }
    const keepIds = new Set(); if (m.route && m.route.k === "place") keepIds.add(m.route.id);
    view.qol = {
      off: { ...off }, route, ghosts: ghosts(S, ctx.known).filter((g) => WORLD.regionOf(g.pos) === WORLD.regionOf(view.player)),
      keep: (n, kind) => { const c = catOf(n, kind); return !c || !off[c] || keepIds.has(n); },
    };
    return view;
  }
  /* for the still-map check (ui.js frozen signature) */
  const sig = (S) => (S && S.mapq ? JSON.stringify(S.mapq) : "");

  // ====================================================================== drawing (called by map.js with its own helpers)
  /* the way: a soft gold glow under a bright dashed line, a ring at its end with the time to get there */
  function drawRoute(g, R, P, s, t, reduce) {
    if (!R || !R.pts || R.pts.length < 2) return;
    const pts = R.pts.map(P);
    const line = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; g.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2); } g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); };
    g.save(); g.lineJoin = "round"; g.lineCap = "round";
    g.strokeStyle = "rgba(255,206,96,.22)"; g.lineWidth = 11 * s; line(); g.stroke();
    g.strokeStyle = "rgba(40,24,6,.78)"; g.lineWidth = 5.2 * s; line(); g.stroke();
    g.strokeStyle = "rgba(255,214,120,.98)"; g.lineWidth = 2.8 * s; g.setLineDash([8 * s, 6 * s]); g.lineDashOffset = reduce ? 0 : -((t * 16 * s) % (14 * s)); line(); g.stroke(); g.setLineDash([]);
    const [ex, ey] = pts[pts.length - 1], pulse = reduce ? 0.5 : (Math.sin(t * 3) + 1) / 2;
    g.strokeStyle = `rgba(255,220,130,${0.55 + 0.4 * pulse})`; g.lineWidth = 2.6 * s; g.beginPath(); g.arc(ex, ey, (12 + 3 * pulse) * s, 0, 7); g.stroke();
    g.restore();
  }
  /* its words: where to and how long, beside the ring (label: map.js smartLabel, so it never sits on another name) */
  function routeLabel(R, P, s, label) {
    if (!R || !R.pts || R.pts.length < 2 || !label) return;
    const [ex, ey] = P(R.pts[R.pts.length - 1]);
    // the pin or the place already has its name on the map: the way adds how long; the quest's diamond has no name, so say it
    const t = R.mins ? fmtMins(R.mins) : "";
    label(R.kind === "quest" ? (t ? `${R.label} · ${t}` : R.label) : t || R.label, ex, ey + 2 * s, 12, "#ffe2a0", true);
  }
  /* cities and towns you know of but haven't been to: a faint dashed ring with a "?", the name when zoomed in a bit */
  function drawGhosts(g, list, P, s, zoom, label) {
    if (!list || !list.length) return;
    g.save();
    for (const gh of list) {
      const [x, y] = P(gh.pos), r = (gh.kind === "city" ? 9 : 7.5) * s;
      g.fillStyle = "rgba(24,18,10,.42)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.setLineDash([3 * s, 2.6 * s]); g.strokeStyle = "rgba(246,232,196,.82)"; g.lineWidth = 1.6 * s; g.stroke(); g.setLineDash([]);
      g.fillStyle = "rgba(255,240,206,.95)"; g.font = `700 ${Math.round(r * 1.3 * 100) / 100}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("?", x, y + 0.4 * s);
      if (label && (gh.kind === "city" || zoom >= 1.5)) label(PN(gh.n), x, y + r + 9 * s, 12, "rgba(236,226,200,.92)", false);
    }
    g.restore();
  }

  // ====================================================================== the key card
  const ico = {   // small drawn icons, in the map's own style
    quest: `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 3l6.5 9-6.5 9-6.5-9z" fill="#e2bb64" stroke="#2a1d08" stroke-width="1.8"/></svg>`,
    rumour: `<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="8" fill="#3a1d0c" stroke="#e8913a" stroke-width="2"/><text x="12" y="16.5" font-size="12" font-weight="700" text-anchor="middle" fill="#ffd27a" font-family="sans-serif">?</text></svg>`,
    treasure: `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 6l12 12M18 6L6 18" stroke="#1b1408" stroke-width="5" stroke-linecap="round"/><path d="M6 6l12 12M18 6L6 18" stroke="#c9392b" stroke-width="3" stroke-linecap="round"/></svg>`,
    herb: `<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="9.5" fill="rgba(20,16,8,.6)" stroke="#6fb04a" stroke-width="1.6"/><path d="M12 5.5q6 5.5 0 12q-6-6.5 0-12z" fill="#6fb04a" stroke="#16210c" stroke-width="1"/></svg>`,
    ore: `<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="9.5" fill="rgba(20,16,8,.6)" stroke="#c9b48a" stroke-width="1.6"/><path d="M6.5 15.5l1.4-5 3.6-3 4.4 1.2 2 4.5-1.5 3.6z" fill="#7b7b78" stroke="#1c1a16" stroke-width="1"/><circle cx="10.5" cy="11.5" r="1.1" fill="#c98a3a"/><circle cx="14.5" cy="13.5" r="1.1" fill="#c98a3a"/></svg>`,
    tracks: `<svg viewBox="0 0 24 24" width="22" height="22"><g fill="#d9c29a" stroke="#2a1d10" stroke-width=".8"><ellipse cx="8" cy="16" rx="2.2" ry="2.8"/><circle cx="6" cy="12" r="1"/><circle cx="8" cy="11.2" r="1"/><circle cx="10" cy="12" r="1"/><ellipse cx="16" cy="10" rx="2.2" ry="2.8"/><circle cx="14" cy="6" r="1"/><circle cx="16" cy="5.2" r="1"/><circle cx="18" cy="6" r="1"/></g></svg>`,
    pin: `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 21l-5-8a6 6 0 1 1 10 0z" fill="#d65a4a" stroke="#1b1408" stroke-width="1.8"/><circle cx="12" cy="9.5" r="2.2" fill="#fff6df"/></svg>`,
    ghost: `<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="8" fill="rgba(24,18,10,.5)" stroke="rgba(246,232,196,.9)" stroke-width="1.6" stroke-dasharray="3 2.6"/><text x="12" y="16" font-size="11" font-weight="700" text-anchor="middle" fill="#fff0ce" font-family="Georgia,serif">?</text></svg>`,
    road: `<svg viewBox="0 0 34 14" width="34" height="14"><path d="M2 9q8-6 15-2t15-2" fill="none" stroke="rgba(238,224,190,.5)" stroke-width="5" stroke-linecap="round"/><path d="M2 9q8-6 15-2t15-2" fill="none" stroke="#22160c" stroke-width="2" stroke-linecap="round"/></svg>`,
    path: `<svg viewBox="0 0 34 14" width="34" height="14"><path d="M2 9q8-6 15-2t15-2" fill="none" stroke="#2a1d10" stroke-width="2" stroke-linecap="round" stroke-dasharray="2.2 3.4"/></svg>`,
    way: `<svg viewBox="0 0 34 14" width="34" height="14"><path d="M2 9q8-6 15-2t15-2" fill="none" stroke="rgba(255,206,96,.35)" stroke-width="7" stroke-linecap="round"/><path d="M2 9q8-6 15-2t15-2" fill="none" stroke="rgba(40,24,6,.8)" stroke-width="4" stroke-linecap="round"/><path d="M2 9q8-6 15-2t15-2" fill="none" stroke="#ffd678" stroke-width="2.2" stroke-dasharray="5 4" stroke-linecap="round"/></svg>`,
  };
  const picCache = {};
  /* the painted marker of a place kind (mapart.js), as a picture for the key; the plain drawn icon without it */
  function kindPic(kind) {
    if (picCache[kind] !== undefined) return picCache[kind];
    let u = "";
    try {
      if (typeof MAPART !== "undefined" && MAPART.marker) { const m = MAPART.marker("__mapkey_" + kind, kind); u = m && m.c && m.c.toDataURL ? m.c.toDataURL() : ""; }
      if (!u && typeof WorldMap !== "undefined" && WorldMap.kindIcon) u = WorldMap.kindIcon(kind);
    } catch (e) { u = ""; }
    return (picCache[kind] = u);
  }
  const KEY_PLACES = [["city", "City", "Miasto", "shops"], ["town", "Town or village", "Miasteczko lub wioska", "shops"], ["dungeon", "Cave or ruin", "Jaskinia lub ruiny", "dungeons"],
    ["fort", "Fort", "Fort", "dungeons"], ["camp", "Camp", "Obóz", "dungeons"], ["lair", "Dragon lair", "Smocze leże", "dungeons"], ["farm", "Farm or mine", "Farma lub kopalnia", "gather"],
    ["stone", "Standing stone", "Kamień", null], ["shrine", "Shrine", "Kapliczka", null], ["landmark", "Landmark", "Ciekawe miejsce", null]];
  const KEY_MARKS = [["quest", "Quest target", "Cel zadania", "quests"], ["rumour", "Rumour", "Plotka", "quests"], ["treasure", "Treasure map X", "Krzyżyk z mapy skarbów", "quests"],
    ["herb", "Herb", "Zioło", "gather"], ["ore", "Ore or deadwood", "Ruda lub chrust", "gather"], ["tracks", "Animal tracks", "Tropy zwierząt", "gather"],
    ["pin", "Your pin", "Twoja pinezka", null], ["ghost", "Heard of, not visited", "Znane, nieodwiedzone", "shops"]];
  const KEY_LINES = [["road", "Main road", "Główna droga"], ["path", "Path", "Ścieżka"], ["way", "The way you asked for", "Wskazana droga"]];
  /* the card's inside (also used by tests) */
  function keyHTML(S, ctx = {}) {
    const m = st(S), q = ctx.questPos ? ctx.questPos() : null;
    const chip = (c) => `<button class="mq-chip${m.off[c] ? "" : " on"}" data-act="mqf" data-id="${c}" aria-pressed="${!m.off[c]}">${W(...CAT_WORD[c])}</button>`;
    const t = m.route ? targetOf(S, m.route, ctx.questPos) : null;
    const way = t ? `<div class="mq-way">${ico.way}<span>${W("Showing the way to", "Droga do")}: <b>${esc(t.label)}</b></span><button class="btn sm" data-act="mqroute" data-k="">${W("Stop", "Ukryj")}</button></div>`
      : q ? `<div class="mq-way"><button class="btn sm pri" data-act="mqroute" data-k="quest">${W("Show the way to your quest", "Pokaż drogę do zadania")}</button></div>` : "";
    const row = (pic, word, cat) => `<li class="${cat && m.off[cat] ? "mq-off" : ""}">${pic}<span>${esc(word)}</span></li>`;
    const placeRows = KEY_PLACES.map(([k, en, pl, cat]) => { const u = kindPic(k); return row(u ? `<img src="${u}" width="24" height="24" alt="">` : ico.ghost, W(en, pl), cat); }).join("");
    const markRows = KEY_MARKS.map(([k, en, pl, cat]) => row(ico[k], W(en, pl), cat)).join("");
    const lineRows = KEY_LINES.map(([k, en, pl]) => row(ico[k], W(en, pl), null)).join("");
    return `<div class="mq-head"><b>${W("Map key", "Legenda mapy")}</b><button class="mq-x" data-act="mqkey" aria-label="${W("Close", "Zamknij")}">✕</button></div>
      <div class="mq-show" role="group" aria-label="${W("Show on the map", "Pokaż na mapie")}"><span class="mq-lbl">${W("Show", "Pokaż")}</span>${CATS.map(chip).join("")}</div>${way}
      <ul class="mq-list">${placeRows}${markRows}${lineRows}</ul>
      <p class="mq-tip">${W("Hold a finger on the map to drop a pin with a note. Tap a pin or a place for “Show the way”.", "Przytrzymaj palec na mapie, żeby wbić pinezkę z notatką. Stuknij pinezkę lub miejsce, żeby wybrać „Pokaż drogę”.")}</p>`;
  }
  const button = () => `<button class="iconbtn mqbtn" id="mqBtn" data-act="mqkey" aria-label="${W("Map key and filters", "Legenda i filtry mapy")}" title="${W("Map key and filters", "Legenda i filtry mapy")}"><svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="1.2" opacity=".7"/></svg></button>`;

  // ====================================================================== clicks (the key card, the pin / place panels, the note window)
  let CTX = null;
  function mount(ctx) {
    CTX = ctx;
    if (!DOM || mount.done) return; mount.done = true;
    document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("#mqBtn, #mqKey [data-act]"); if (b) { e.preventDefault(); act(b); } });
  }
  const isOpen = () => DOM && !!document.getElementById("mqKey");
  function renderKey() {
    if (!DOM || !CTX) return;
    const S = CTX.S(); const wrap = document.getElementById("mapwrap"); if (!S || !wrap) return;
    let el = document.getElementById("mqKey");
    if (!el) { el = document.createElement("div"); el.id = "mqKey"; el.className = "mq-key"; el.setAttribute("role", "dialog"); wrap.appendChild(el); }
    el.innerHTML = keyHTML(S, CTX);
    const b = document.getElementById("mqBtn"); if (b) b.classList.add("on");
    document.documentElement.classList.add("mq-on");   // floating prompts step aside while the key is open (index.html)
  }
  function closeKey() { if (!DOM) return false; const el = document.getElementById("mqKey"); if (el) el.remove(); const b = document.getElementById("mqBtn"); if (b) b.classList.remove("on"); document.documentElement.classList.remove("mq-on"); return !!el; }
  function act(b) {
    if (!CTX) return;
    const S = CTX.S(); if (!S) return;
    const a = b.dataset.act, sound = () => { try { if (typeof SOUND !== "undefined") SOUND.fx("click"); } catch { /* quiet */ } };
    if (a === "mqkey") { sound(); if (!closeKey()) renderKey(); return; }
    if (a === "mqf") { sound(); toggle(S, b.dataset.id); CTX.persist(); renderKey(); if (CTX.kick) CTX.kick(); return; }
    if (a === "mqroute") {
      sound(); const on = setRoute(S, b.dataset.k, b.dataset.id);
      if (on && !targetOf(S, st(S).route, CTX.questPos)) { st(S).route = null; CTX.toast(W("There's nothing to show the way to.", "Nie ma dokąd wskazać drogi.")); }
      else if (on) CTX.toast(W("The way is lit on your map in gold.", "Droga świeci na mapie na złoto."));
      CTX.persist(); if (isOpen()) renderKey(); if (CTX.refresh) CTX.refresh(); if (CTX.kick) CTX.kick(); return;
    }
    if (a === "mqnote") {
      const p = (S.pins || []).find((q) => q.id === b.dataset.id); if (!p) return;
      CTX.openModal(`<h2>${W("Pin note", "Notatka pinezki")}</h2><p class="sub" style="margin-top:0">${esc(`${p.icon || ""} ${p.label}`)}</p>
        <textarea id="mqnotetext" maxlength="${NOTE_MAX}" rows="3" placeholder="${W("A short note (e.g. bears nearby, come back at level 10)", "Krótka notatka (np. niedźwiedzie w pobliżu, wróć na 10. poziomie)")}" style="width:100%;box-sizing:border-box">${esc(p.note || "")}</textarea>
        <div class="grid2" style="margin-top:10px"><button class="btn pri" data-act="mqnotesave" data-id="${esc(p.id)}">${W("Save", "Zapisz")}</button><button class="btn" data-act="close">${W("Cancel", "Anuluj")}</button></div>`);
      return;
    }
    if (a === "mqnotesave") {
      const p = (S.pins || []).find((q) => q.id === b.dataset.id); const ta = DOM && document.getElementById("mqnotetext");
      if (p && ta) { setNote(p, ta.value); CTX.persist(); }
      CTX.closeModal(); if (CTX.refresh) CTX.refresh(); return;
    }
  }
  const cleanNote = (t) => String(t || "").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, NOTE_MAX);
  function setNote(p, t) { const n = cleanNote(t); if (n) p.note = n; else delete p.note; return n; }

  /* a "Show the way" / "Hide the way" row for the map panels (placepanel.js) */
  function routeAction(S, k, id) {
    const on = routeOn(S, k, id);
    return { label: on ? W("Hide the way", "Ukryj drogę") : W("Show the way", "Pokaż drogę"), sub: on ? W("Take the gold line off the map", "Zdejmij złotą linię z mapy") : W("Light up the road there on the map", "Podświetl drogę tam na mapie"), data: { act: "mqroute", k, id } };
  }
  return { CATS, NOTE_MAX, st, shows, catOf, toggle, setRoute, routeOn, routePath, targetOf, decorate, sig, drawRoute, routeLabel, drawGhosts, keyHTML, button, mount, act, renderKey, closeKey, isOpen, setNote, cleanNote, routeAction, fmtMins, ghosts, _reset: () => { cache = null; ghostKey = ""; } };
})();
if (typeof module !== "undefined") module.exports = MAPQOL;
