/* warbeat_ui.js: the Warbeat on the fight screen. [OURS] (warbeat)
   warbeat.js runs the bars; this draws them and takes your taps. tbfight.js still draws the fight screen (scene, cards,
   moves, log); with the Warbeat on, a few hooks hand the rest to this module:
   - TB.play → WBUI.start: the fight starts on the bar, and a frame loop moves fight time on.
   - TB.render → WBUI.decorate: your beat bar over the moves (lined-up moves sit in its beats), a slim bar for every
     foe, follower and summon where the turn-order ribbon was, End turn becomes Unleash.
   - TB onClick → WBUI.click: a move button lines the move up (its minigame plays right away, while the bar fills),
     a lined-up move taps out, Auto lets the AI play your next bar.
   Focus: Calm (default) stops the clock while your full bar waits for you, while Magic / Items or a minigame is open
   and while moves play out; Brisk never stops it (menus slow it to a third). Hidden tabs stop it.
   Bars are moved by the frame loop with transforms only (no layout): cheap at 60 fps on phones. Battery saver and
   reduce motion keep it, at 30 updates a second. */
const WBUI = (() => {
  const DOM = typeof document !== "undefined";
  const T = (t) => { if (typeof I18N === "undefined" || !I18N.tr || !I18N.lang || I18N.lang() !== "pl") return t; const r = I18N.tr(t); return r == null ? t : r; };
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const prefs = () => { try { return JSON.parse(localStorage.getItem("rotn_prefs") || "{}"); } catch (e) { return {}; } };
  const brisk = () => prefs().wbBrisk === true;
  const saver = () => typeof PERFMODE !== "undefined" && PERFMODE.saver && PERFMODE.saver();
  let st = null;   // { d (the Drive), sess, raf, last, seq, slow }

  function settingsHTML(seg) {
    if (typeof seg !== "function") return "";
    const p = prefs();
    return `<div class="setrow"><span>${T("New combat (beta)")}</span>${seg("wbOn", [[true, T("On")], [false, T("Off")]], p.wbOn === true)}</div>`
      + `<div class="setrow"><span>${T("Fight pace")}</span>${seg("wbBrisk", [[false, T("Calm")], [true, T("Brisk")]], p.wbBrisk === true)}</div>`
      + `<div class="setrow"><span>${T("In a party, when I'm idle")}</span>${seg("wbIdleGuard", [[false, T("Auto plays")], [true, T("Just guard")]], p.wbIdleGuard === true)}</div>`;
  }

  // ------------------------------------------------------------------ start / stop
  /* called by TB.play: returns the first screen state, or null to play the old way */
  function start(sess) {
    if (typeof WARBEAT === "undefined") return null;
    // a teammate's phone in a party fight on the bar: the leader's clock, shown here (warbeat_party.js MDrive)
    const member = !!(sess && sess.mirror && typeof WBPARTY !== "undefined" && WBPARTY.mirrorWants(sess));
    if (!member && !WARBEAT.wants(sess)) return null;
    stop();
    const d = member ? WBPARTY.mirror(sess) : WARBEAT.attach(sess);
    if (!d) return null;
    st = { d, sess, last: 0, seq: -1, drawn: 0, big: 0, member };
    if (typeof WBFX !== "undefined") { try { WBFX.attach(d); } catch (e) { console.warn("warbeat fx", e); } }   // cut-ins, numbers, camera, the tally (warbeat_fx.js)
    const r = member ? d.state() : d.start();
    if (typeof WBPACE !== "undefined") { try { if (WBPACE.start(d)) setTimeout(() => WBPACE.show(), 350); } catch (e) { console.warn("warbeat tips", e); } }   // the first fight on the bar: its tips
    st.seq = d.seq; st.big = d.big || 0;
    if (DOM && typeof requestAnimationFrame === "function") st.raf = requestAnimationFrame(frame);
    return r;
  }
  function stop() { if (typeof WBPACE !== "undefined") { try { WBPACE.stop(); } catch (e) { /* tips */ } } if (st && st.raf && typeof cancelAnimationFrame === "function") cancelAnimationFrame(st.raf); if (typeof WBFX !== "undefined") { try { WBFX.detach(); } catch (e) { /* no fx */ } } st = null; }
  const tbui = () => (typeof TB !== "undefined" && TB.ui) || null;

  /* how fast fight time runs right now (1 = real time) */
  function rate() {
    const d = st.d, ui = tbui();
    if (typeof document !== "undefined" && document.hidden) return 0;
    if (d.done) return 0;
    if (typeof WBFX !== "undefined" && WBFX.stopped()) return 0;   // hit-stop: a heavy blow holds the clock a moment
    const party = st.sess.players > 0 || st.member;
    const menu = !!((ui && (ui.menu || ui.timing || ui.logOpen || ui.rosterOpen)) || st.sheet || st.cut);
    const tip = typeof WBPACE !== "undefined" && WBPACE.blocking;
    const playing = !!(typeof TB !== "undefined" && TB.busy);
    if (party) return 1;
    if (tip) return 0;   // a tutorial tip is up: the clock waits for you to read it
    if (brisk()) return menu ? 1 / 3 : 1;
    if (d.waiting || menu || playing) return 0;
    return 1;
  }
  const REDRAW_MS = 220;   // a full redraw of the fight screen at most this often (the bars move every frame anyway)
  function frame(now) {
    if (!st) return;
    st.raf = requestAnimationFrame(frame);
    const dt = st.last ? Math.min(100, now - st.last) : 0;
    if (saver() && now - (st.drawn || 0) < 32) return;
    st.last = now; st.drawn = now;
    const d = st.d;
    try { d.run(dt * rate()); } catch (e) { console.warn("warbeat", e); }
    if (d.seq !== st.seq) {   // something happened: the whole screen; only your line-up changed: just your bar (buttons stay put under your finger)
      st.seq = d.seq;
      if ((d.big || 0) !== st.big) { st.big = d.big || 0; st.dirty = true; } else mine();
    }
    // several things at once (a big party, a foe's burst): one redraw for all of them, a few times a second at most;
    // the end and your full bar waiting for you are drawn at once
    if (st.dirty && (now - (st.redrawAt || 0) >= REDRAW_MS || d.done || d.waiting)) { st.dirty = false; st.redrawAt = now; redraw(); }
    if (now - (st.obAt || 0) > 500) { st.obAt = now; const ob = document.getElementById("obtip"); if (ob) ob.remove(); }   // (the old hints come back on their own timer)
    bars();
  }
  function mine() {
    const el = DOM && document.getElementById("tbf"), box = el && el.querySelector(".tbdock .wbme");
    if (!box) return redraw();
    el.querySelector(".tbdock .wbrole")?.remove();
    box.outerHTML = meHTML(st.d); st.gen = (st.gen || 0) + 1;
    const end = el.querySelector('.tbdock [data-tba="end"] small'); if (end) end.textContent = st.d.me && st.d.me.q.length ? T("Fire now") : T("Hold & guard");
    bars();
  }
  function redraw() {
    if (!st || typeof TB === "undefined") return;
    if (TB.ui) TB.ui.bannerFor = st.sess.round;   // no "Your turn" round banner: on the bar it's always your time
    try { TB.redraw(st.sess, st.d.state()); } catch (e) { console.warn("warbeat redraw", e); }
  }

  // ------------------------------------------------------------------ drawing
  const ICON = { attack: "", power_attack: "", block: "", bash: "", flee: "" };
  function iconOf(a) {
    try { if (typeof TB !== "undefined" && TB.iconOf) return TB.iconOf(st.sess.f, a); } catch (e) { /* fall back */ }
    return ICON[a] || "✦";
  }
  /* hand-drawn role sigils (gold ink strokes) */
  const SIG = {
    hewer: '<path d="M4 20 L17 7 M17 7 l2-3 1 1-3 2 M7 13 l4 4 M20 20 L7 7 M7 7 l-2-3-1 1 3 2 M17 13 l-4 4"/>',
    emberhand: '<path d="M12 21c-4 0-6-3-6-6 0-4 4-6 4-10 2 2 3 4 3 6 1-1 2-2 2-4 2 2 3 5 3 8 0 3-2 6-6 6z M12 21c-2 0-3-1.5-3-3 0-2 2-3 2-5 1 1 3 3 3 5 0 1.5-1 3-2 3z"/>',
    bonesetter: '<path d="M12 4v16 M4 12h16 M8 4c0 3 2 4 4 4s4-1 4-4"/>',
    shieldwall: '<path d="M12 3l7 3v6c0 5-3 8-7 9-4-1-7-4-7-9V6z M12 7v10"/>',
    hexweaver: '<path d="M3 12c3-5 15-5 18 0-3 5-15 5-18 0z M12 9.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0-5 M12 3v3 M12 18v3"/>',
    skald: '<path d="M4 15c4 0 9-6 15-10l1 2c-3 3-5 8-5 11l-2 1c0-3-4-4-9-2z M6 17l-2 3"/>',
  };
  const sig = (r, cls = "") => `<svg class="wbsig ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${SIG[r] || ""}</svg>`;
  const R = () => (typeof WBROLES !== "undefined" ? WBROLES : null);
  const BANSIG = { wolf: "hewer", bear: "shieldwall", raven: "bonesetter" };
  function bannersHTML(d) {
    const W = R(); if (!W || !d.roles) return "";
    if (d.member) {   // a teammate: your role within the leader's banner (tap to pick)
      const ban = d.ban, ch = d.choices(ban), bn = ban ? T(W.nameOf(ban)) : T("Banner");
      return `<span class="wbbans member" role="group" aria-label="${esc(bn)}"><em class="wbbanlb">${sig(BANSIG[ban && ban.id] || d.roles.me, "sm")}${esc(bn)}</em>${ch.map((r) => `<button class="wbban${r === d.roles.me ? " on" : ""}" data-wbx="pick" data-r="${r}" aria-pressed="${r === d.roles.me}" aria-label="${esc(T(W.ROLES[r].name))}" data-tip="${esc(T(W.ROLES[r].what))}">${sig(r)}<small>${esc(T(W.ROLES[r].name))}</small></button>`).join("")}</span>`;
    }
    if (d.bannersOpen === false) return `<span class="wbbans" role="group"><span class="wbban on solo" data-tip="${esc(T(W.ROLES[d.roles.me].what))}">${sig(d.roles.me)}<small>${esc(T(W.ROLES[d.roles.me].name))}</small></span></span>`;   // roles before banners (pacing): just your role
    const B = W.banners(d.sess.f.s, d.sess.f), cool = W.coolLeft(d);
    return `<span class="wbbans" role="group" aria-label="${esc(T("Banners"))}">${B.list.map((b, i) => {
      const on = i === d.roles.bi, r = b.roles.me;
      return `<button class="wbban${on ? " on" : ""}${cool && !on ? " cool" : ""}" data-wbx="ban" data-i="${i}" aria-pressed="${on}" aria-label="${esc(T(W.nameOf(b)) + ": " + T(W.ROLES[r].name))}" data-tip="${esc(T(W.nameOf(b)) + " · " + T("you") + ": " + T(W.ROLES[r].name))}">${sig(BANSIG[b.id] || r)}<small>${esc(T(W.ROLES[r].name))}</small></button>`;
    }).join("")}<button class="wbban ed" data-wbx="sheet" aria-label="${esc(T("Edit banners"))}">\u270E</button></span>`;
  }
  function meHTML(d) {
    const me = d.me; if (!me) return "";
    let segs = "", k = 0;
    const q = me.q.slice();
    for (let i = 0; i < me.cap; i++) {
      const x = q.find((y, j) => { let c = 0; for (let n = 0; n < j; n++) c += q[n].c; return c === i; });
      const inQ = q.some((y, j) => { let c = 0; for (let n = 0; n < j; n++) c += q[n].c; return i >= c && i < c + y.c; });
      segs += `<i class="wbseg${inQ ? " q" : ""}" data-i="${i}"><b class="wbfill"></b>${x ? `<button class="wbq${x.c > 1 ? " w" + x.c : ""}${x.grade ? " g-" + esc(x.grade.cls || "") : ""}${x.short ? " short" : ""}" data-wbx="drop" data-k="${x.k}" aria-label="${esc(T("Take out") + " " + T(WARBEAT.label(x.a)))}"${x.short ? ` data-tip="${esc(T("Not enough stamina or magicka for this one yet"))}"` : ""}><span class="ic" aria-hidden="true">${iconOf(x.a)}</span><small>${esc(T(WARBEAT.label(x.a)))}</small></button>` : ""}</i>`;
      k++;
    }
    const auto = me.autoQ ? `<em class="wbautoq">${esc(T("Auto plays your next bar"))}</em>` : "";
    return `<div class="wbme${me.autoQ ? " auto" : ""}" data-wbid="me"><div class="wbsegs" role="group" aria-label="${esc(T("Your beat bar"))}">${segs}${auto}<span class="wbhold" aria-hidden="true"></span></div>`
      + `<button class="wbbtn wbauto${me.autoQ ? " on" : ""}" data-wbx="auto" aria-pressed="${me.autoQ ? "true" : "false"}">${esc(T("Auto"))}</button></div>`
      + `<div class="wbrole">${bannersHTML(d)}</div>`;
  }
  function boardHTML(d) {
    const v = d.view().filter((x) => x.kind !== "me");
    const nm = (x) => { let n = x.name || ""; if (x.side === "foe") { try { if (typeof NAMES !== "undefined" && NAMES.foe) n = NAMES.foe(n); } catch (e) { /* the old name */ } n = T(n); } return n; };
    const W = R(), roleOf = (x) => (W && d.roles && x.side === "hero" ? (x.role || (x.kind === "me" ? d.roles.me : x.al ? d.roles.by.get(x.al) : x.kind === "pl" && d.roleOfPid ? d.roleOfPid(x.pid) : null)) : null);
    const row = (x) => { const r = roleOf(x); return `<span class="wbrow ${x.side}" data-wbid="${esc(x.id)}"><small>${r ? sig(r, "sm") : ""}${esc(String(nm(x)).split(" ").slice(0, 2).join(" "))}</small><span class="wbbar"><b class="wbfill"></b></span>${x.side === "foe" && d.strain ? strainHTML(x.id, true) : ""}</span>`; };
    return `<div class="wbboard" aria-hidden="true">${v.filter((x) => x.side === "hero").map(row).join("")}<span class="wbsep"></span>${v.filter((x) => x.side === "foe").map(row).join("")}</div>`;
  }
  /* a foe's strain gauge (warbeat_strain.js): under its health on its card / plate, and under its bar on the board */
  const strainHTML = (id, slim) => `<span class="wbstr${slim ? " slim" : ""}" data-wbid="${esc(id)}" role="meter" aria-label="${esc(T("Strain"))}" aria-valuemin="0" aria-valuemax="100"><b></b><i class="wbcrk" aria-hidden="true"></i></span>`;
  function strainGauges(el, d) {
    if (!d.strain) return;
    const foes = d.view().filter((x) => x.side === "foe");
    const card = el.querySelector(".tbu.foe .tbbar.big");
    if (card && !card.parentNode.querySelector(":scope > .wbstr")) {   // the foe card: the one being aimed at
      const x = foes.find((y) => y.fi == null || (d.sess.field && y.fi === d.sess.field.cur)) || foes[0];
      if (x) card.insertAdjacentHTML("afterend", strainHTML(x.id));
    }
    for (const p of el.querySelectorAll(".rfp[data-rf]")) {   // every plate on the field
      if (p.querySelector(".wbstr")) continue;
      const x = foes.find((y) => String(y.fi) === p.dataset.rf); if (!x) continue;
      const hb = p.querySelector(".rfb"); if (hb) hb.insertAdjacentHTML("afterend", strainHTML(x.id, true));
    }
  }
  /* damage numbers with flair (fightnums.js places them): bigger with the share of health they took, tilted, element
     colours (fightnums.js's), gold on a cracked foe */
  function flair(el, d) {
    const max = Math.max(1, d.sess.ehpMax || 1), x = typeof WBSTRAIN !== "undefined" && d.F ? WBSTRAIN.cur(d) : null, cracked = !!(x && x.crack > 0);
    for (const p of el.querySelectorAll(".tbpop.fn-dmg:not(.wbt)")) {
      p.classList.add("wbt");
      const n = Math.abs(parseInt(String(p.textContent).replace(/[^0-9-]/g, ""), 10)) || 0, k = n / max;
      p.style.setProperty("--wbr", ((Math.random() - 0.5) * 14).toFixed(1) + "deg");
      if (k >= 0.12) p.classList.add("wbbig"); else if (k >= 0.06) p.classList.add("wbmid");
      if (cracked && !p.classList.contains("up")) p.classList.add("wbgold");
    }
  }
  /* after every redraw of the fight screen */
  function decorate(el, sess) {
    if (!st || st.sess !== sess || !el) return;
    const d = st.d; st.gen = (st.gen || 0) + 1;
    el.classList.add("wb");
    el.classList.toggle("wbdone", !!sess.done);
    const top = el.querySelector(".tbtop");
    if (top && !sess.done) { top.querySelector(".wbboard")?.remove(); top.insertAdjacentHTML("beforeend", boardHTML(d)); }
    const dock = el.querySelector(".tbdock");
    if (dock && !sess.done) {
      dock.querySelector(".wbme")?.remove(); dock.querySelector(".wbrole")?.remove();
      dock.insertAdjacentHTML("afterbegin", meHTML(d));
      const end = dock.querySelector('[data-tba="end"]');
      if (end) {
        end.classList.add("wbgo");
        const b = end.querySelector("b"), sm = end.querySelector("small");
        if (b) b.textContent = T("Unleash");
        if (sm) sm.textContent = d.me && d.me.q.length ? T("Fire now") : T("Hold & guard");
      }
    }
    if (!sess.done) strainGauges(el, d);
    flair(el, d);
    if (sess.done && typeof WBFX !== "undefined") { try { WBFX.onCard(el, d); } catch (e) { console.warn("warbeat tally", e); } }   // the tally on the result card
    if (st.sheet && !el.querySelector(".wbsheet")) sheet();
    if (typeof WBPACE !== "undefined" && WBPACE.active) { try { WBPACE.show(); } catch (e) { /* tips */ } }
    document.getElementById("obtip")?.remove();   // the old first-fight hints talk about AP and turns: on the bar our own tips teach it (warbeat_pace.js)
    if (st.cut && st.cutHTML && !el.querySelector(".wbcut")) el.insertAdjacentHTML("beforeend", st.cutHTML.replace('class="wbcut', 'class="wbcut keep'));   // a redraw mid cut-in: put it back, without starting over
    bars();
  }
  /* move every bar to where it is now (every frame) */
  /* the bar elements of the screen now, found once after each redraw (not every frame) */
  function els(el) {
    if (st.els && st.els.root === el && st.els.gen === st.gen) return st.els;
    const E = { root: el, gen: st.gen, me: el.querySelector(".wbme"), segs: [], rows: new Map(), strs: new Map(), last: new WeakMap() };
    if (E.me) E.segs = [...E.me.querySelectorAll(".wbseg > .wbfill")];
    for (const r of el.querySelectorAll(".wbrow[data-wbid]")) E.rows.set(r.dataset.wbid, { r, fill: r.querySelector(".wbfill") });
    for (const g of el.querySelectorAll(".wbstr[data-wbid]")) { const k = g.dataset.wbid; if (!E.strs.has(k)) E.strs.set(k, []); E.strs.get(k).push(g); }
    st.els = E; return E;
  }
  /* write a style / class / attribute only when it changes (no work for the browser when nothing moved) */
  const setT = (E, n, v) => { if (n && E.last.get(n) !== v) { E.last.set(n, v); n.style.transform = v; } };
  const setC = (n, c, on) => { if (n && n.classList.contains(c) !== on) n.classList.toggle(c, on); };
  /* move every bar to where it is now (every frame) */
  function bars() {
    if (!st || !DOM) return;
    const el = document.getElementById("tbf"); if (!el) return;
    const d = st.d, E = els(el);
    if (E.me && !E.me.isConnected) { st.gen = (st.gen || 0) + 1; return; }   // the dock was redrawn under us: find them again next frame
    const F = d.F;
    for (const x of F.values()) {
      if (x.kind === "me") {
        const box = E.me; if (!box) continue;
        setC(box, "full", x.g >= x.cap - 1e-6); setC(box, "held", x.hold > 0); setC(box, "wait", !!d.waiting);
        E.segs.forEach((s, i) => { const v = Math.max(0, Math.min(1, x.g - i)); setT(E, s, `scaleX(${v.toFixed(3)})`); setC(s.parentNode, "on", v >= 1); });
        continue;
      }
      if (x.side === "foe" && d.strain) for (const g of E.strs.get(x.id) || []) {
        const v = x.crack > 0 ? Math.max(0, x.crack / Math.max(1, x.crackMax)) : x.str || 0;
        setT(E, g.firstChild, `scaleX(${Math.max(0, Math.min(1, v)).toFixed(3)})`);
        setC(g, "hot", !(x.crack > 0) && (x.str || 0) >= 0.75); setC(g, "cracked", x.crack > 0);
        const pc = String(Math.round(100 * Math.min(1, x.str || 0))); if (g.getAttribute("aria-valuenow") !== pc) g.setAttribute("aria-valuenow", pc);
      }
      const R = E.rows.get(x.id); if (!R) continue;
      setT(E, R.fill, `scaleX(${Math.max(0, Math.min(1, x.g / x.cap)).toFixed(3)})`);
      const knock = !!(x.knock && (d.t - x.knock < 600 || x.knock === true));
      setC(R.r, "held", x.hold > 0); setC(R.r, "frz", x.holdK === "freeze"); setC(R.r, "knock", knock); setC(R.r, "cracked", x.crack > 0);
    }
  }

  // ------------------------------------------------------------------ banners: the sheet and the cut-in
  /* the banner sheet: a row for you and each follower, a column for each banner; tap a role to change it */
  function sheet() {
    const el = DOM && document.getElementById("tbf"), W = R(); if (!el || !W || !st) return;
    const d = st.d, f = d.sess.f, s = f.s, B = W.banners(s, f);
    const who = [["me", T("You"), "me"], ...f.allies.filter((al) => !al.summon).map((al) => [W.alKey(al), al.name, al])];
    const head = B.list.map((b, i) => `<th${i === d.roles.bi ? ' class="on"' : ""}>${sig(BANSIG[b.id] || "hewer")}<span>${esc(T(W.nameOf(b)))}</span></th>`).join("");
    const rows = who.map(([key, nm]) => `<tr><th>${esc(nm)}</th>${B.list.map((b, i) => { const r = b.roles[key] || "hewer"; return `<td><button class="wbcell" data-wbx="cyc" data-i="${i}" data-key="${esc(key)}" aria-label="${esc(nm + ", " + T(W.nameOf(b)) + ": " + T(W.ROLES[r].name))}">${sig(r)}<small>${esc(T(W.ROLES[r].name))}</small></button></td>`; }).join("")}</tr>`).join("");
    const key = W.ORDER.map((r) => `<li>${sig(r)}<b>${esc(T(W.ROLES[r].name))}</b> <span>${esc(T(W.ROLES[r].what))}</span></li>`).join("");
    el.querySelector(".wbsheet")?.remove();
    el.insertAdjacentHTML("beforeend", `<div class="wbsheet" role="dialog" aria-label="${esc(T("Banners"))}"><div class="wbsheetin"><h3>${esc(T("Banners"))}</h3><p class="mute">${esc(T("Tap a role to change it. Raise a banner in the fight with one tap."))}</p><table class="wbtab"><thead><tr><th></th>${head}</tr></thead><tbody>${rows}</tbody></table><ul class="wbkey">${key}</ul><button class="btn pri" data-wbx="sheetx">${esc(T("Done"))}</button></div></div>`);
  }
  /* a banner goes up: a short ink cut-in with the new roles (reduce motion: a quick fade) */
  function cutIn(d) {
    const el = DOM && document.getElementById("tbf"), W = R(); if (!el || !W || !d.roles) return;
    redraw();   // the new roles on the bars first (a redraw would wipe the cut-in)
    const b = W.banners(d.sess.f.s, d.sess.f).list[d.roles.bi], f = d.sess.f;
    const parts = [[T("You"), d.roles.me], ...f.allies.filter((al) => d.roles.by.has(al) && !al.summon).slice(0, 5).map((al) => [al.name, d.roles.by.get(al)])];
    el.querySelector(".wbcut")?.remove();
    const still = typeof MOTION !== "undefined" && MOTION.reduced ? MOTION.reduced() : (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
    st.cutHTML = `<div class="wbcut${still ? " still" : ""}" aria-live="polite"><div class="wbcutin"><span class="wbcutsig">${sig(BANSIG[b.id] || d.roles.me)}</span><b>${esc(T(W.nameOf(b)))}</b><span class="wbcutroles">${parts.map(([n, r]) => `<em>${sig(r, "sm")}${esc(n)}: ${esc(T(W.ROLES[r].name))}</em>`).join("")}</span></div></div>`;
    el.insertAdjacentHTML("beforeend", st.cutHTML);
    if (typeof SOUND !== "undefined" && SOUND.fx) { try { SOUND.fx("banner"); } catch (e) { /* no sound */ } }
    st.cut = true;
    setTimeout(() => { if (st) st.cut = false; document.querySelector("#tbf .wbcut")?.remove(); }, still ? 500 : 1100);
  }

  // ------------------------------------------------------------------ taps
  const toast = (t) => { try { if (typeof TB !== "undefined" && TB.toast) TB.toast(t); } catch (e) { /* no toast */ } };
  /* a tap on the fight screen (TB onClick passes every button first); true = handled */
  function click(b, ui) {
    if (!st || !ui || ui.sess !== st.sess) return false;
    const d = st.d, sess = st.sess;
    if (sess.done) return false;
    const x = b.dataset.wbx;
    if (x === "drop") { d.drop(+b.dataset.k); return true; }
    if (x === "auto") { d.autoNext(!(d.me && d.me.autoQ)); return true; }
    if (x === "pick" && d.member) { const w = d.choose(b.dataset.r); if (w) toast(T(w)); else redraw(); return true; }
    if (x === "ban" && R()) { const w = R().raise(d, +b.dataset.i); if (w) toast(T(w)); else cutIn(d); return true; }
    if (x === "sheet" && R()) { st.sheet = true; sheet(); return true; }
    if (x === "sheetx") { st.sheet = false; document.querySelector("#tbf .wbsheet")?.remove(); redraw(); return true; }
    if (x === "cyc" && R()) { R().cycle(sess.f.s, sess.f, +b.dataset.i, b.dataset.key); if (+b.dataset.i === (d.roles && d.roles.bi)) { R().apply(d, d.roles.bi, true); d.plan(); } sheet(); return true; }
    const a = b.dataset.tba; if (!a) return false;
    const hadMenu = !!ui.menu; ui.menu = null;
    if (a === "end") {   // Unleash: what's lined up goes now; nothing lined up on a full bar = hold back and guard
      if (d.member) { if (!d.unleash()) toast(T("Your moves go when your bar fills")); redraw(); return true; }   // a teammate: the leader's clock says when
      if (!d.unleash()) {
        const me = d.me;
        if (me && me.g >= me.cap - 1e-6 && !me.q.length) { d.fireMe(me.cap, []); }
        else toast(T(me && me.q.length ? "Not enough beats yet" : "Line up a move first"));
      }
      redraw(); return true;
    }
    const root = document.getElementById("tbf"), tgt = root && root.dataset.tbt; if (root) delete root.dataset.tbt;
    const add = (g) => { if (!st || st.d !== d) return; const w = d.add({ a, tgt, mult: g ? g.mult : 1, grade: g || null }); if (w) toast(T(w)); else if (typeof SOUND !== "undefined" && SOUND.fx) SOUND.fx("click"); if (hadMenu) redraw(); };
    // a minigame plays now, while the bar fills; its grade rides with the move
    const f = sess.f;
    if (typeof MINIGAME !== "undefined" && MINIGAME.on() && MINIGAME.kindFor(f, a) && d.queued() + d.costOf(a) <= d.me.cap) {
      d.plan();
      if (!sess.canAfford(a) && !/AP/.test(sess.why(a))) { toast(T(sess.why(a) || "You can't do that now")); return true; }
      ui.timing = true; ui.timingAt = Date.now();
      // a party fight never waits: the game is quick and gets the time left in your bar; if the bar fills first, the
      // move goes as a normal (Good) one (warbeat_party.js mgOpts; mgcore.js reads quick / limit / signal)
      const live = st.member || sess.players > 0;
      const mo = live && typeof WBPARTY !== "undefined" ? WBPARTY.mgOpts(d) : null;
      let game = null;
      try { game = MINIGAME.play(root, f, a, Object.assign({ icon: iconOf(a), label: T(WARBEAT.label(a)) }, mo ? { quick: true, limit: mo.limit, limitScore: 0.5, signal: mo.signal } : {})); } catch (e) { game = null; }
      if (!game || typeof game.then !== "function") { ui.timing = false; add(null); return true; }
      let done = false;
      const fin = (g) => { if (done) return; done = true; if (ui) ui.timing = false; add(g); };
      if (mo) setTimeout(() => { if (done) return; try { mo.ac && mo.ac.abort(); } catch (e) { /* no signal */ } document.querySelectorAll("#tbf > .tbtime").forEach((n) => n.remove()); fin(null); }, mo.limit);
      game.then((g) => fin(g), () => fin(null));
      return true;
    }
    add(null);
    return true;
  }

  return { start, stop, decorate, click, settingsHTML, sheet, cutIn, rate: () => (st ? rate() : 0), get drive() { return st ? st.d : null; }, bars };
})();
