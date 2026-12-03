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
  const T = (t) => (typeof I18N !== "undefined" && I18N.t ? I18N.t(t) : t);
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const prefs = () => { try { return JSON.parse(localStorage.getItem("rotn_prefs") || "{}"); } catch (e) { return {}; } };
  const brisk = () => prefs().wbBrisk === true;
  const saver = () => typeof PERFMODE !== "undefined" && PERFMODE.saver && PERFMODE.saver();
  let st = null;   // { d (the Drive), sess, raf, last, seq, slow }

  function settingsHTML(seg) {
    if (typeof seg !== "function") return "";
    const p = prefs();
    return `<div class="setrow"><span>${T("New combat (beta)")}</span>${seg("wbOn", [[true, T("On")], [false, T("Off")]], p.wbOn === true)}</div>`
      + `<div class="setrow"><span>${T("Fight pace")}</span>${seg("wbBrisk", [[false, T("Calm")], [true, T("Brisk")]], p.wbBrisk === true)}</div>`;
  }

  // ------------------------------------------------------------------ start / stop
  /* called by TB.play: returns the first screen state, or null to play the old way */
  function start(sess) {
    if (typeof WARBEAT === "undefined" || !WARBEAT.wants(sess)) return null;
    stop();
    const d = WARBEAT.attach(sess);
    if (!d) return null;
    st = { d, sess, last: 0, seq: -1, drawn: 0, big: 0 };
    const r = d.start();
    st.seq = d.seq; st.big = d.big || 0;
    if (DOM && typeof requestAnimationFrame === "function") st.raf = requestAnimationFrame(frame);
    return r;
  }
  function stop() { if (st && st.raf && typeof cancelAnimationFrame === "function") cancelAnimationFrame(st.raf); st = null; }
  const tbui = () => (typeof TB !== "undefined" && TB.ui) || null;

  /* how fast fight time runs right now (1 = real time) */
  function rate() {
    const d = st.d, ui = tbui();
    if (typeof document !== "undefined" && document.hidden) return 0;
    if (d.done) return 0;
    const party = st.sess.players > 0;
    const menu = !!(ui && (ui.menu || ui.timing || ui.logOpen || ui.rosterOpen));
    const playing = !!(typeof TB !== "undefined" && TB.busy);
    if (party) return 1;
    if (brisk()) return menu ? 1 / 3 : 1;
    if (d.waiting || menu || playing) return 0;
    return 1;
  }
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
      if ((d.big || 0) !== st.big) { st.big = d.big || 0; redraw(); } else mine();
    }
    bars();
  }
  function mine() {
    const el = DOM && document.getElementById("tbf"), box = el && el.querySelector(".tbdock .wbme");
    if (!box) return redraw();
    box.outerHTML = meHTML(st.d);
    const end = el.querySelector('.tbdock [data-tba="end"] small'); if (end) end.textContent = st.d.me && st.d.me.q.length ? T("Fire now") : T("Hold & guard");
    bars();
  }
  function redraw() {
    if (!st || typeof TB === "undefined") return;
    try { TB.redraw(st.sess, st.d.state()); } catch (e) { console.warn("warbeat redraw", e); }
  }

  // ------------------------------------------------------------------ drawing
  const ICON = { attack: "", power_attack: "", block: "", bash: "", flee: "" };
  function iconOf(a) {
    try { if (typeof TB !== "undefined" && TB.iconOf) return TB.iconOf(st.sess.f, a); } catch (e) { /* fall back */ }
    return ICON[a] || "✦";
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
      + `<button class="wbbtn wbauto${me.autoQ ? " on" : ""}" data-wbx="auto" aria-pressed="${me.autoQ ? "true" : "false"}">${esc(T("Auto"))}</button></div>`;
  }
  function boardHTML(d) {
    const v = d.view().filter((x) => x.kind !== "me");
    const row = (x) => `<span class="wbrow ${x.side}" data-wbid="${esc(x.id)}"><small>${esc(String(x.name || "").split(" ").slice(0, 2).join(" "))}</small><span class="wbbar"><b class="wbfill"></b></span></span>`;
    return `<div class="wbboard" aria-hidden="true">${v.filter((x) => x.side === "hero").map(row).join("")}<span class="wbsep"></span>${v.filter((x) => x.side === "foe").map(row).join("")}</div>`;
  }
  /* after every redraw of the fight screen */
  function decorate(el, sess) {
    if (!st || st.sess !== sess || !el) return;
    const d = st.d;
    el.classList.add("wb");
    el.classList.toggle("wbdone", !!sess.done);
    const top = el.querySelector(".tbtop");
    if (top && !sess.done) { top.querySelector(".wbboard")?.remove(); top.insertAdjacentHTML("beforeend", boardHTML(d)); }
    const dock = el.querySelector(".tbdock");
    if (dock && !sess.done) {
      dock.querySelector(".wbme")?.remove();
      dock.insertAdjacentHTML("afterbegin", meHTML(d));
      const end = dock.querySelector('[data-tba="end"]');
      if (end) {
        end.classList.add("wbgo");
        const b = end.querySelector("b"), sm = end.querySelector("small");
        if (b) b.textContent = T("Unleash");
        if (sm) sm.textContent = d.me && d.me.q.length ? T("Fire now") : T("Hold & guard");
      }
    }
    bars();
  }
  /* move every bar to where it is now (every frame) */
  function bars() {
    if (!st || !DOM) return;
    const el = document.getElementById("tbf"); if (!el) return;
    const d = st.d;
    for (const x of d.view()) {
      if (x.kind === "me") {
        const box = el.querySelector(".wbme"); if (!box) continue;
        box.classList.toggle("full", x.g >= x.cap - 1e-6);
        box.classList.toggle("held", x.hold > 0);
        box.classList.toggle("wait", d.waiting);
        const segs = box.querySelectorAll(".wbseg > .wbfill");
        segs.forEach((s, i) => { const v = Math.max(0, Math.min(1, x.g - i)); s.style.transform = `scaleX(${v.toFixed(3)})`; s.parentNode.classList.toggle("on", v >= 1); });
        continue;
      }
      const r = el.querySelector(`.wbrow[data-wbid="${CSS && CSS.escape ? CSS.escape(x.id) : x.id}"]`); if (!r) continue;
      const fill = r.querySelector(".wbfill");
      if (fill) fill.style.transform = `scaleX(${Math.max(0, Math.min(1, x.g / x.cap)).toFixed(3)})`;
      r.classList.toggle("held", x.hold > 0); r.classList.toggle("frz", x.holdK === "freeze"); r.classList.toggle("knock", !!x.knock);
    }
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
    const a = b.dataset.tba; if (!a) return false;
    const hadMenu = !!ui.menu; ui.menu = null;
    if (a === "end") {   // Unleash: what's lined up goes now; nothing lined up on a full bar = hold back and guard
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
      let game = null;
      try { game = MINIGAME.play(root, f, a, { icon: iconOf(a), label: T(WARBEAT.label(a)) }); } catch (e) { game = null; }
      if (!game || typeof game.then !== "function") { ui.timing = false; add(null); return true; }
      game.then((g) => { if (ui) ui.timing = false; add(g); }, () => { if (ui) ui.timing = false; add(null); });
      return true;
    }
    add(null);
    return true;
  }

  return { start, stop, decorate, click, settingsHTML, rate: () => (st ? rate() : 0), get drive() { return st ? st.d : null; }, bars };
})();
