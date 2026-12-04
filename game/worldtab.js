/* worldtab.js: the World tab as one big living map. [OURS]
   Like opening the world map in the old games, but ours: on a phone the painted map fills the screen between the top bar
   and the tabs, and the rest folds into one slim edge:
   - the compass along the top (hud.js), as before
   - a slim next-step bar along the bottom: the first thing on "What to do next" (the tracked quest, a job to hand in,
     the opening quest's step...) with its Go button. Tap the bar (or ⌃) and the whole World screen slides up over the
     map as a sheet: the guide, Travel / Places / World news, survival, every goal, the place you're in, Where to?
     Nothing from the old screen is gone; it's one tap away. Back, ⌄ or a tap on the map folds it again.
   - survival as 2-4 tiny icons on the left edge (warmth, food, drink, rest; only those unlocked). They sit quietly
     while you're fine and glow amber, then red, when one runs low. A tap opens the survival sheet.
   - one corner button (a dial) that opens a ring of map actions: zoom, centre on me, the map key (once unlocked),
     drop a pin, sneak, hunt, ride, the travel view (on the road), Places and the journey diary. Every one of them just
     presses the old button, so the rules behind them (unlocks, pacing) stay where they were.
   - hand-written diary notes appear on the map as you travel (jdiary.js), and the map lives (livemap.js).
   On a PC (pcmap.js) the map already fills the window: there the dial (R) replaces the button column and the survival
   icons replace the strip; the quest tracker stays the next step.
   Settings → Map → "Full-screen map" (or ?classicmap) brings the old phone screen back.
     WTAB.mount(ctx)   ctx: { S(), tab(), onPanelClick(e), kick(), pinAt(x, y), view(), party(), others() }
     WTAB.back()       Android back / Esc: closes the dial, then the sheet (true when it did)
     WTAB.state()      { full, sheet, dial, items, surv, next } for tests */
const WTAB = (() => {
  const live = typeof document !== "undefined" && typeof document.createElement === "function";
  const PREFS = "rotn_prefs";
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "pl" : "en"; } catch (e) { return "en"; } };
  const L = (en, pl) => (lang() === "pl" ? pl : en);
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
  const $ = (s) => (live ? document.querySelector(s) : null);
  const html = () => document.documentElement;
  let ctx = null, timer = 0, sheet = false, dial = false, lastNextSig = "", lastSurvSig = "", noteEl = null, noteT = 0;

  // ------------------------------------------------------------ settings
  const prefs = () => safe(() => JSON.parse(localStorage.getItem(PREFS) || "{}"), {});
  const urlOff = () => safe(() => /[?&]classicmap\b/.test(location.search), false);
  const enabled = () => !urlOff() && prefs().wtFull !== false;
  function settingsHTML(seg) {
    return `<div class="setrow"><span>${L("Full-screen map", "Mapa na cały ekran")}</span>${seg("wtFull", [["on", L("On", "Wł.")], ["off", L("Off", "Wył.")]], enabled() ? "on" : "off")}</div>`;
  }
  function pref(k, v) { if (k !== "wtFull") return false; safe(() => { const p = prefs(); p.wtFull = v !== "off"; localStorage.setItem(PREFS, JSON.stringify(p)); }); update(); return true; }

  // ------------------------------------------------------------ survival icons (pure parts tested in node)
  /* level of need: 0 fine, 1 getting low, 2 low (glows), from the meters 0..100 (100 = full) */
  const need = (val) => (val >= 45 ? 0 : val >= 22 ? 1 : 2);
  function survList(S) {
    if (typeof SURV === "undefined" || !S || S.x == null) return [];
    const st = safe(() => SURV.st(S), null); if (!st) return [];
    const on = (k) => typeof FEATLOCK === "undefined" || !FEATLOCK.gate || safe(() => FEATLOCK.gate(S, "surv_" + k), true);
    const out = [{ k: "warmth", v: 100 - (S.coldV || 0), label: L("Warmth", "Ciepło") }, { k: "food", v: st.food, label: L("Food", "Jedzenie") }];
    if (on("drink")) out.push({ k: "drink", v: st.drink, label: L("Drink", "Picie") });
    if (on("rest")) out.push({ k: "rest", v: st.rest, label: L("Rest", "Sen") });
    return out.map((x) => ({ ...x, v: Math.round(x.v), n: need(x.v) }));
  }
  const SVG = {
    warmth: '<path d="M12 3c1 3 4 4.5 4 8.5a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-7.5z"/>',
    food: '<path d="M5 13c0-4 3-7 7-7s7 3 7 7H5z"/><path d="M4 16h16"/><path d="M9 9.5c.6-.8 1.4-1.2 2.3-1.4"/>',
    drink: '<path d="M7 4h10l-1.5 15a2 2 0 0 1-2 1.8h-3a2 2 0 0 1-2-1.8z"/><path d="M7.6 10h8.8"/>',
    rest: '<path d="M18 15.5A7 7 0 0 1 8.5 6a7 7 0 1 0 9.5 9.5z"/>',
    dial: '<circle cx="12" cy="12" r="8.5"/><path d="M12 5.5l1.6 5 -1.6 1.5 -1.6-1.5z" fill="currentColor"/><path d="M12 18.5l-1.6-5 1.6-1.5 1.6 1.5z"/><circle cx="12" cy="12" r="1"/>',
    zin: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M10.5 8v5M8 10.5h5"/>',
    zout: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M8 10.5h5"/>',
    centre: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    key: '<path d="M4 5h6l2 2h8v12H4z"/><path d="M8 11h8M8 15h5"/>',
    pin: '<path d="M12 21s-6-6.2-6-11a6 6 0 0 1 12 0c0 4.8-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
    sneak: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
    hunt: '<path d="M6 3c5 3 5 15 0 18"/><path d="M6 3v18" opacity=".7"/><path d="M4 12h15m0 0-3-3m3 3-3 3"/>',
    ride: '<path d="M5 18l2-6 4-2 3-4 2 1-1 3 3 2-1 2-3-1-3 2-1 3"/><path d="M7 12l-2-1"/>',
    road: '<path d="M9 21l2-18M15 21l-2-18"/><path d="M12 8v2M12 13v2M12 18v2"/><path d="M3 9c3-2 15-2 18 0" opacity=".6"/>',
    places: '<path d="M4 6h16M4 12h16M4 18h10"/><circle cx="19" cy="18" r="2"/>',
    diary: '<path d="M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6z"/><path d="M6 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${SVG[k] || ""}</svg>`;

  // ------------------------------------------------------------ the dial's actions (each presses an existing button)
  const shown = (el) => !!el && !el.classList.contains("hide") && el.style.display !== "none";
  function items() {
    const S = ctx && ctx.S && ctx.S(); if (!S) return [];
    const out = [], zb = $("#zoomBtn"), zoomedIn = zb && /－|-/.test(zb.textContent);
    if (zb) out.push({ id: "zoom", icon: zoomedIn ? "zout" : "zin", label: zoomedIn ? L("Zoom out", "Oddal") : L("Zoom in", "Przybliż"), btn: "#zoomBtn" });
    if ($("#centerBtn")) out.push({ id: "centre", icon: "centre", label: L("On me", "Do mnie"), btn: "#centerBtn" });
    if ($("#mqBtn")) out.push({ id: "key", icon: "key", label: L("Map key", "Legenda"), btn: "#mqBtn" });   // the map key's own unlock (mapqol.js) decides
    if (ctx.pinAt) out.push({ id: "pin", icon: "pin", label: L("Drop pin", "Pinezka"), fn: () => { const v = ctx.view && ctx.view(); const c = v && v.center ? v.center : [S.x, S.y]; ctx.pinAt(c[0], c[1]); } });
    const sn = $("#sneakBtn"); if (sn) out.push({ id: "sneak", icon: "sneak", label: L("Sneak", "Skradanie"), btn: "#sneakBtn", on: sn.classList.contains("on") });
    const hb = $("#huntBtn"); if (hb && shown(hb)) out.push({ id: "hunt", icon: "hunt", label: L("Hunt", "Polowanie"), btn: "#huntBtn", on: hb.classList.contains("on") });
    const rb = $("#rideBtn"); if (rb && shown(rb)) out.push({ id: "ride", icon: "ride", label: rb.classList.contains("on") ? L("Walk", "Pieszo") : L("Ride", "Konno"), btn: "#rideBtn", on: rb.classList.contains("on") });
    const fb = $("#fpt [data-act=fpttoggle]"); if (fb) out.push({ id: "road", icon: "road", label: L("Road view", "Widok drogi"), btn: "#fpt [data-act=fpttoggle]", on: !$("#fpt.shut") });
    out.push({ id: "places", icon: "places", label: L("Places", "Miejsca"), act: "places" });
    const diaryOpen = typeof MENUS === "undefined" || !MENUS.opened || safe(() => MENUS.opened(S, "diary"), true);
    if (diaryOpen) out.push({ id: "diary", icon: "diary", label: L("Diary", "Pamiętnik"), act: "diary" });
    return out;
  }
  function run(it) {
    if (!it) return;
    if (it.fn) it.fn();
    else if (it.btn) { const b = $(it.btn); if (b) b.click(); }
    else if (it.act) { const b = document.createElement("button"); b.dataset.act = "tabgo"; b.dataset.id = it.act; const side = $("#side"); if (side) { side.appendChild(b); b.click(); b.remove(); } }
    if (typeof SOUND !== "undefined") safe(() => SOUND.fx("click"));
    if (ctx.kick) ctx.kick();
  }

  // ------------------------------------------------------------ the next step (read from the World screen's own goal card)
  function nextFromSide() {
    const side = $("#side"); if (!side) return null;
    const f30 = side.querySelector(".f30card");
    if (f30) { const b = f30.querySelector(".btn.pri, [data-f30]"); return { icon: "◆", title: (f30.querySelector(".tut-h b") || {}).textContent || "", sub: (f30.querySelector(".tut-h .sub") || {}).textContent || "", btn: b, src: "f30" }; }
    const S = ctx && ctx.S && ctx.S();
    const a = typeof QUESTS !== "undefined" && S && !S.dungeon ? safe(() => { QUESTS.ensure(S); return QUESTS.tracked(S); }, null) : null;
    if (a && a.st) {   // the quest you follow, as the Journal shows it
      const tr = (x) => safe(() => (typeof I18N !== "undefined" && I18N.t ? I18N.t(String(x || "")) : String(x || "")), String(x || ""));
      const n = safe(() => QUESTS.target(a.st), null), at = n && S.location === n, P = typeof WORLD !== "undefined" && n ? WORLD.places[n] : null;
      const PN = (x) => safe(() => (typeof NAMES !== "undefined" ? NAMES.place(x) : x), x);
      const going = S.trip && S.trip.destName === n;
      const sub = P && !at ? (going ? L(`On the way to ${PN(n)}`, `W drodze: ${PN(n)}`) : PN(n)) : tr(a.st.text);
      let btn = null;
      if (P && !at && !going) { btn = document.createElement("button"); btn.dataset.act = "go"; btn.dataset.place = n; btn.textContent = L("Go", "Idź"); btn.className = "wt-proxy"; }
      return { icon: "◆", title: tr(a.st.title), quest: tr(a.def && a.def.name), sub, btn, src: "quest" };
    }
    const j = journalNext(S);
    if (j) return j;
    const rows = [...side.querySelectorAll(".nextcard .item")], row = rows.find((r) => /◆/.test((r.querySelector(".nx-i") || {}).textContent || "")) || rows[0];   // the tracked quest first
    if (row) {
      const t = row.querySelector(".t"), sp = t && t.querySelector(":scope > span"), q = t && t.querySelector(".nx-q");
      let title = ""; if (t) for (const n of t.childNodes) if (n.nodeType === 3) title += n.textContent;
      title = title.trim() || (t ? t.textContent.trim() : "");
      return { icon: (row.querySelector(".nx-i") || {}).textContent || "◆", title, quest: q ? q.textContent : "", sub: sp ? sp.textContent : "", btn: row.querySelector(".btn"), src: "next" };
    }
    return { icon: "✦", title: L("Where to?", "Dokąd?"), sub: L("Every place you know", "Każde znane ci miejsce"), btn: null, src: "where" };
  }
  /* the Journal's own answer (journal2.js): the job / task you track, else "What should I do now?" */
  let jCache = { t: 0, v: null };
  function journalNext(S) {
    if (typeof JOURNAL2 === "undefined" || !S || S.dungeon) return null;
    if (Date.now() - jCache.t < 2500) return jCache.v;
    const v = safe(() => {
      const list = JOURNAL2.entries(S, {});
      let e = S.trackQ ? list.find((x) => x.key === S.trackQ || x.tkey === S.trackQ) : null;
      const w = e ? null : JOURNAL2.whatNow(S, list);
      if (!e && w && w.key) e = list.find((x) => x.key === w.key);
      const going = (p) => !!(S.trip && p && S.trip.destName === p);
      const mk = (place) => { if (!place || S.location === place || going(place) || typeof WORLD === "undefined" || !WORLD.places[place]) return null; const b = document.createElement("button"); b.dataset.act = "go"; b.dataset.place = place; b.textContent = L("Go", "Idź"); b.className = "wt-proxy"; return b; };
      const PN = (x) => safe(() => (typeof NAMES !== "undefined" ? NAMES.place(x) : x), x);
      if (e) return { icon: "◆", title: e.title, quest: "", sub: going(e.place) ? L(`On the way to ${PN(e.place)}`, `W drodze: ${PN(e.place)}`) : e.next, btn: mk(e.place), src: "journal" };
      if (w && w.why !== "board") return { icon: "✦", title: L("What now?", "Co teraz?"), quest: "", sub: w.text, btn: mk(w.place), src: "whatnow" };
      return null;
    }, null);
    jCache = { t: Date.now(), v };
    return v;
  }
  let nextBtn = null;
  function paintNext(el) {
    const n = nextFromSide(); nextBtn = n && n.btn;
    const tut = !!$("#side > .tut:not(.f30card)");
    const sig = n ? [n.title, n.quest, n.sub, n.btn ? n.btn.textContent + (n.btn.dataset.place || "") : "", tut, lang(), sheet].join("|") : "-";
    if (sig === lastNextSig) return;
    lastNextSig = sig;
    const sub = n && n.sub ? n.sub.replace(/\s+/g, " ").trim() : "";
    el.innerHTML = `<button class="wtn-main" data-wt="sheet" aria-expanded="${sheet}" aria-label="${esc(L("What to do next: show everything", "Co dalej: pokaż wszystko"))}">
        <span class="wtn-i" aria-hidden="true">${esc(n ? n.icon : "◆")}</span>
        <span class="wtn-t"><b>${esc(n ? n.title : "")}${n && n.quest ? ` <small>${esc(n.quest)}</small>` : ""}</b>${sub ? `<em>${esc(sub)}</em>` : ""}</span>
        ${tut ? '<span class="wtn-dot" aria-hidden="true"></span>' : ""}
      </button>${n && n.btn ? `<button class="wtn-go" data-wt="go">${esc(n.btn.textContent.trim())}</button>` : ""}<button class="wtn-x" data-wt="sheet" aria-label="${esc(sheet ? L("Fold away", "Zwiń") : L("Show more", "Pokaż więcej"))}">${svg(sheet ? "down" : "up")}</button>`;
  }
  function paintSurv(el, S) {
    const list = survList(S);
    const sig = list.map((x) => `${x.k}${x.n}${Math.round(x.v / 5)}`).join(",") + lang();
    if (sig === lastSurvSig) return;
    lastSurvSig = sig;
    el.innerHTML = list.map((x) => `<button class="wts-i n${x.n}" data-wt="surv" aria-label="${esc(`${x.label}: ${x.v}%`)}" title="${esc(`${x.label}: ${x.v}%`)}"><span style="--v:${x.v}%">${svg(x.k)}</span></button>`).join("");
    el.classList.toggle("low", list.some((x) => x.n >= 2));
  }

  // ------------------------------------------------------------ the dial
  function openDial(on) {
    dial = on == null ? !dial : !!on;
    let ring = $("#wtRing");
    if (!dial) { ring?.remove(); $("#wtDial")?.setAttribute("aria-expanded", "false"); return; }
    const wrap = $("#mapwrap"); if (!wrap) { dial = false; return; }
    const list = items(), n = list.length, R = n <= 6 ? 100 : n <= 8 ? 112 : 130;
    ring?.remove(); ring = document.createElement("div"); ring.id = "wtRing"; ring.className = "wt-ring"; ring.setAttribute("role", "menu");
    ring.innerHTML = `<div class="wtr-disc" style="--r:${R}px">${list.map((it, i) => {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2, x = Math.cos(a) * R, y = Math.sin(a) * R;
      return `<button class="wtr-it${it.on ? " on" : ""}" role="menuitem" data-wti="${i}" style="transform:translate(calc(${x.toFixed(1)}px - 50%),calc(${y.toFixed(1)}px - 50%))"${it.on != null ? ` aria-pressed="${!!it.on}"` : ""}>${svg(it.icon)}<span>${esc(it.label)}</span></button>`;
    }).join("")}<button class="wtr-close" data-wt="dial" aria-label="${esc(L("Close", "Zamknij"))}">${svg("x")}</button></div>`;
    ring.onclick = (e) => {
      const b = e.target.closest("[data-wti]");
      if (b) { const it = list[+b.dataset.wti]; openDial(false); run(it); return; }
      if (e.target === ring || e.target.closest("[data-wt=dial]")) openDial(false);
    };
    wrap.appendChild(ring); $("#wtDial")?.setAttribute("aria-expanded", "true");
    ring.querySelector(".wtr-it")?.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------ the sheet
  function setSheet(on) {
    sheet = !!on; html().classList.toggle("wt-sheet", sheet && html().classList.contains("wt-full"));
    lastNextSig = "";
    const side = $("#side"); if (side && sheet) side.scrollTop = 0;
    update();
  }

  // ------------------------------------------------------------ diary notes on the map
  function showNote(words) {
    const wrap = $("#mapwrap"); if (!wrap || !words || !(ctx && ctx.on ? ctx.on() : true)) return;
    if (!noteEl || noteEl.parentNode !== wrap) { noteEl?.remove(); noteEl = document.createElement("div"); noteEl.className = "wt-note"; noteEl.setAttribute("role", "status"); wrap.appendChild(noteEl); }
    noteEl.innerHTML = `<span>${esc(words)}</span>`;
    noteEl.classList.remove("on"); void noteEl.offsetWidth; noteEl.classList.add("on");
    clearTimeout(noteT); noteT = setTimeout(() => noteEl && noteEl.classList.remove("on"), 5200);
  }

  // ------------------------------------------------------------ keeping it all in place
  function isPhoneFull(S, tab) {
    if (!enabled() || !S || S.dungeon) return false;
    if (typeof PCMAP !== "undefined" && safe(() => PCMAP.on(), false)) return false;
    return tab === "map" && innerWidth < 900;   // phones and small tablets; a wide window keeps the map and the panel side by side
  }
  function ensure(wrap, id, cls, tag = "div") {
    let el = document.getElementById(id);
    if (!el || el.parentNode !== wrap) { el?.remove(); el = document.createElement(tag); el.id = id; el.className = cls; wrap.appendChild(el); if (id === "wtNext") lastNextSig = ""; if (id === "wtSurv") lastSurvSig = ""; }
    return el;
  }
  let lastTick = 0, layoutKey = "", layoutAt = 0;
  /* a full-screen menu, a fight or the compass covers the map: nothing to keep up to date */
  const covered = () => !!(document.getElementById("sky") || document.getElementById("tbf") || document.body.classList.contains("tw-on") || document.body.classList.contains("tw-char"));
  function update() {
    if (!live || !ctx) return;
    const S = ctx.S && ctx.S(), tab = ctx.tab && ctx.tab(), wrap = $("#mapwrap");
    const pc = typeof PCMAP !== "undefined" && safe(() => PCMAP.on(), false);
    const full = !!wrap && isPhoneFull(S, tab);
    const pcOn = !!wrap && pc && enabled() && !!S && !S.dungeon;
    const h = html();
    h.classList.toggle("wt-full", full);
    h.classList.toggle("wt-pc", pcOn);
    h.classList.toggle("wt-mp", (full || pcOn) && typeof MAPSHEET !== "undefined" && safe(() => MAPSHEET.isOpen(), false));
    if (!full && sheet) { sheet = false; }
    h.classList.toggle("wt-sheet", full && sheet);
    if (!full && !pcOn) { if (dial) openDial(false); for (const id of ["wtNext", "wtSurv", "wtDial"]) document.getElementById(id)?.remove(); lastNextSig = lastSurvSig = ""; return; }
    // the room between the top bar and the tabs
    if (full && (layoutKey !== `${innerWidth}x${innerHeight}` || Date.now() - layoutAt > 3000)) {   // [perf] measuring forces a page layout: only on a resize, else every 3 s
      layoutKey = `${innerWidth}x${innerHeight}`; layoutAt = Date.now();
      const top = $(".app > .top") || $(".top"), tabs = $("#tabs");
      const tb = top ? Math.max(0, top.getBoundingClientRect().bottom) : 56, bb = tabs && !tabs.classList.contains("hide") ? Math.max(0, innerHeight - tabs.getBoundingClientRect().top) : 0;
      h.style.setProperty("--wt-top", `${Math.round(tb)}px`); h.style.setProperty("--wt-bot", `${Math.round(bb)}px`);
    }
    if (full) paintNext(ensure(wrap, "wtNext", "wt-next"));
    else document.getElementById("wtNext")?.remove();
    paintSurv(ensure(wrap, "wtSurv", "wt-surv"), S);
    const d = ensure(wrap, "wtDial", "wt-dial iconbtn", "button");
    if (!d.dataset.ready) { d.dataset.ready = "1"; d.innerHTML = svg("dial"); d.setAttribute("aria-haspopup", "menu"); d.setAttribute("aria-expanded", "false"); d.dataset.wt = "dial"; }
    d.setAttribute("aria-label", L("Map actions", "Akcje mapy")); d.title = L("Map actions", "Akcje mapy") + (pc ? " (R)" : "");
    // the journey diary listens while you travel
    const now = Date.now();
    if (typeof JDIARY !== "undefined" && now - lastTick > 1800) {
      lastTick = now; safe(() => JDIARY.tick(S));
      const p = ctx.party && ctx.party(), oth = ctx.others ? ctx.others() : [];
      if (p && S.trip && S.trip.status === "travel") { const names = oth.filter((o) => o.moving && p.members.some((m) => m.id === o.id)).map((o) => o.name); if (names.length) safe(() => JDIARY.company(S, names)); }
    }
  }
  function onClick(e) {
    const b = e.target.closest && e.target.closest("[data-wt]"); if (!b) return;
    const k = b.dataset.wt;
    e.preventDefault(); e.stopPropagation();
    if (typeof SOUND !== "undefined") safe(() => SOUND.fx("click"));
    if (k === "dial") return openDial();
    if (k === "sheet") return setSheet(!sheet);
    if (k === "go") {
      if (nextBtn && nextBtn.isConnected) { setSheet(false); nextBtn.click(); return; }
      if (nextBtn && nextBtn.classList.contains("wt-proxy")) { const side = $("#side"); if (side) { side.appendChild(nextBtn); nextBtn.click(); nextBtn.remove(); } lastNextSig = ""; return; }
      return setSheet(true);
    }
    if (k === "surv") { const sv = $("#side .svhud, #pcsurv .svhud"); if (sv) sv.click(); else if (ctx.onPanelClick) { const x = document.createElement("button"); x.dataset.act = "survinfo"; ctx.onPanelClick({ target: x }); } }
  }
  function loop() {
    timer = 0;
    try { if (!document.hidden && !covered()) update(); } catch (e) { if (!loop.failed) { loop.failed = 1; console.warn("[worldtab]", e); } }
    timer = setTimeout(loop, document.hidden || covered() ? 1200 : 400);
  }
  function mount(c) {
    ctx = c;
    if (!live) return;
    if (!mount.bound) {
      mount.bound = true;
      document.addEventListener("click", onClick, true);
      // a tap on the map (or the dark edge above the sheet) folds the sheet
      document.addEventListener("pointerdown", (e) => { if (sheet && e.target && (e.target.id === "map" || e.target.id === "wtScrim")) setSheet(false); }, true);
      // a Go / travel / tab change inside the sheet: fold it so you see the map
      document.addEventListener("click", (e) => { if (!sheet) return; const b = e.target.closest && e.target.closest("#side [data-act=go], #side [data-act=tabgo], #side [data-act=guidego], #side [data-act=qgo], #side [data-act=showway]"); if (b) setTimeout(() => setSheet(false), 0); }, false);
      document.addEventListener("keydown", (e) => {
        if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || /^(input|textarea|select)$/i.test((e.target && e.target.tagName) || "")) return;
        if (String(e.key).toLowerCase() === "r" && !e.repeat && (html().classList.contains("wt-pc") || html().classList.contains("wt-full")) && !$("#modal") && !$("#sky") && !$("#tbf")) { e.preventDefault(); openDial(); }
      });
      if (typeof JDIARY !== "undefined") JDIARY.onNote((n, words) => showNote(words));
      if (!$("#wtScrim")) { const s = document.createElement("div"); s.id = "wtScrim"; s.className = "wt-scrim"; s.setAttribute("aria-hidden", "true"); document.body.appendChild(s); }
    }
    if (!timer) timer = setTimeout(loop, 200);
  }
  function back() {
    if (dial) { openDial(false); return true; }
    if (sheet && html().classList.contains("wt-full")) { setSheet(false); return true; }
    return false;
  }
  /* the closest zoom on the full-screen map: the map is taller than the old phone box, so the same zoom shows it bigger;
     cap it where the sharpest map tiles (maptiles.js, 8000 px across) would be stretched past 1.5 device px per tile
     px (the old box reached exactly that at zoom 6). Elsewhere: 6, as before. */
  function maxZoom(c) {
    if (!live || !c || !html().classList.contains("wt-full")) return 6;
    const cw = c.clientWidth, ch = c.clientHeight; if (!cw || !ch) return 6;
    const dpr = Math.min(typeof PERFMODE !== "undefined" ? safe(() => PERFMODE.dprCap(3), 3) : 3, window.devicePixelRatio || 1);
    const top = typeof MAPTILES !== "undefined" && MAPTILES.LEVELS ? MAPTILES.LEVELS[MAPTILES.TOP][0] : 8000;
    return Math.max(2.4, Math.min(6, (1.5 * top) / (1000 * Math.max(cw / 1000, ch / 700) * dpr)));
  }
  const state = () => ({ full: live && html().classList.contains("wt-full"), pc: live && html().classList.contains("wt-pc"), sheet, dial, items: items().map((i) => i.id), surv: live ? [...document.querySelectorAll("#wtSurv .wts-i")].map((b) => b.className) : [], next: lastNextSig });

  return { mount, back, state, update, maxZoom, items, survList, need, settingsHTML, pref, enabled, openDial, setSheet, showNote, nextFromSide };
})();
if (typeof module !== "undefined") module.exports = WTAB;
