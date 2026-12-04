/* warbeat_pace.js: the Warbeat arrives a piece at a time, and teaches itself. [OURS] (warbeat stage 6)
   PACING (PACING.md, FEATLOCK): with the new combat on, a new hero meets the bar first (with Calm), then:
     roles    from level 4   (your role chip under the bar, its bonus, Auto plays it)
     banners  from level 6   (three banners to raise mid-fight, the banner sheet)
     strain   from level 8   (foes' strain gauges and cracking)
   One "New:" card each (FEATLOCK cards, EN + PL). They only come with the switch on (a player with the old fights never
   sees them). Old saves and Settings → Show all features have everything at once (FEATLOCK rules).
   TUTORIAL: the first fight on the bar shows four short tips, one at a time, pinned to what they talk about (your bar,
   a move, Unleash, the foes' bars). The clock waits while a tip is up (Calm or not); tap the tip to go on, or "Skip".
   Lining up a move or firing the bar moves the tips on by itself. Later, the first fight with roles / banners / strain
   shows one tip about it. Done tips are kept on the hero (S.wbTut), so each shows once.
   Pure parts work in node (tests/test_warbeat_pace.js). */
const WBPACE = (() => {
  const DOM = typeof document !== "undefined";
  const T = (t) => { if (typeof I18N === "undefined" || !I18N.tr || !I18N.lang || I18N.lang() !== "pl") return t; const r = I18N.tr(t); return r == null ? t : r; };
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const lv = (s) => Math.max(1, Math.floor(+(s && s.level) || 1));
  const wbOn = () => typeof WARBEAT !== "undefined" && WARBEAT.on();
  const LV = { roles: 4, banners: 6, strain: 8 };
  const GATES = [
    { id: "wb_roles", name: "Roles", line: "In fights on the bar you now hold a role: Hewer, Emberhand, Bonesetter… It gives a bonus and Auto plays it. Your role sits under your bar.",
      pl: { name: "Role", line: "W walkach na pasku masz teraz rolę: Rębacz, Rozpalacz, Znachor… Daje premię, a Auto ją gra. Twoja rola jest pod paskiem." },
      when: (s) => wbOn() && lv(s) >= LV.roles },
    { id: "wb_banners", name: "Banners", line: "Three banners now sit under your bar: Wolf, Bear and Raven. Raise one mid-fight with one tap to swap everyone's roles. ✎ edits them.",
      pl: { name: "Chorągwie", line: "Pod paskiem są teraz trzy chorągwie: Wilka, Niedźwiedzia i Kruka. Podnieś jedną w walce jednym dotknięciem, by zmienić role wszystkich. ✎ je edytuje." },
      when: (s) => wbOn() && lv(s) >= LV.banners },
    { id: "wb_strain", name: "Strain", line: "Foes now have a strain gauge under their health. Keep hitting: when it's full the foe cracks, reels and takes much more damage.",
      pl: { name: "Napór", line: "Wrogowie mają teraz pasek naporu pod zdrowiem. Bij dalej: gdy się zapełni, wróg pęka, zatacza się i dostaje dużo więcej obrażeń." },
      when: (s) => wbOn() && lv(s) >= LV.strain },
  ];
  const FL = () => (typeof FEATLOCK !== "undefined" ? FEATLOCK : null);
  /* FEATLOCK takes the gates (it may load after this file: then FEATLOCK_ADD, or the first ask adds them) */
  let added = false;
  function ensure() {
    if (added || typeof FEATLOCK === "undefined" || !FEATLOCK.add) return;
    added = true;
    const have = new Set((FEATLOCK.FEATS || []).map((x) => x.id));
    GATES.forEach((g) => { if (!have.has(g.id)) FEATLOCK.add(g); });
  }
  if (typeof FEATLOCK !== "undefined") ensure();
  else if (typeof self !== "undefined") (self.FEATLOCK_ADD = self.FEATLOCK_ADD || []).push(...GATES);
  /* is this piece open for this hero? Old saves / Show all features: yes; a gated hero: by level (and FEATLOCK's card) */
  function open(s, k) {
    if (!s || !LV[k]) return true;
    ensure();
    const F = FL();
    if (!F || !F.gated || !F.gated(s)) return true;
    return F.isOpen(s, "wb_" + k) || lv(s) >= LV[k];   // reached by level: open (FEATLOCK's sync brings its card)
  }

  // ------------------------------------------------------------------ the tutorial
  const STEPS = {
    bar: [
      { at: ".wbme .wbsegs", t: "This is your beat bar. It fills by itself: three beats, like three moves." },
      { at: '[data-tba="attack"]', t: "Tap a move to line it up in a beat. A power attack takes two. Tap it in the bar to take it out.", next: "queue" },
      { at: '[data-tba="end"]', t: "When the bar is full, everything you lined up goes off. Unleash fires it early.", next: "fire" },
      { at: ".wbboard", t: "Foes and friends have bars too. Watch theirs fill and strike first!" },
    ],
    roles: [{ at: ".wbrole", t: "Your role: it gives a bonus and Auto plays it. Followers hold roles too." }],
    banners: [{ at: ".wbbans", t: "Raise another banner with one tap: everyone swaps roles. ✎ edits them." }],
    strain: [{ at: ".tbu.foe .wbstr, .rfp .wbstr, .wbboard .wbstr", t: "The gold line under its health is strain. Fill it and the foe cracks wide open." }],
  };
  let tut = null;   // { d, key, i, el }
  const done = (s, k) => !!(s && s.wbTut && s.wbTut[k]);
  function mark(s, k) { if (!s) return; s.wbTut = s.wbTut && typeof s.wbTut === "object" ? s.wbTut : {}; s.wbTut[k] = 1; }
  /* which tip set this fight shows (one at a time): the bar first, then the first fight with each new piece */
  function pick(d) {
    const s = d.sess.f.s;
    if (d.member || !s) return null;
    if (!done(s, "bar")) return "bar";
    if (d.roles && open(s, "roles") && !done(s, "roles")) return "roles";
    if (d.roles && open(s, "banners") && !done(s, "banners")) return "banners";
    if (d.strain && !done(s, "strain")) return "strain";
    return null;
  }
  /* a fight on the bar started (warbeat_ui.js): its tips, if any */
  function start(d) {
    stop();
    const key = pick(d); if (!key || !DOM) return false;
    if (typeof location !== "undefined" && /[?&]nowbtut\b/.test(location.search)) return false;   // screen tests that aren't about the tips
    tut = { d, key, i: 0 };
    d.on((kind) => {
      if (!tut || tut.d !== d) return;
      const st = STEPS[tut.key][tut.i]; if (!st) return;
      if ((st.next === "queue" && kind === "queue" && d.me && d.me.q.length) || (st.next === "fire" && kind === "act" && d.log.some((l) => l.id === "me"))) next();
      if (kind === "end") finish();
    });
    return true;
  }
  const active = () => !!(tut && STEPS[tut.key][tut.i]);
  /* a tip you only read holds the clock; a "try it" tip (line up, fire) lets it run */
  const blocking = () => { const st = tut && STEPS[tut.key][tut.i]; return !!st && !st.next; };
  function next() { if (!tut) return; tut.i++; if (!STEPS[tut.key][tut.i]) finish(); else show(); }
  function finish() { if (!tut) return; mark(tut.d.sess.f.s, tut.key); hide(); tut = null; }
  function stop() { hide(); tut = null; }
  function hide() { if (DOM) document.getElementById("wbtut")?.remove(); }
  /* draw the tip pinned to its target (after every redraw too: warbeat_ui.js decorate) */
  function show() {
    if (!tut || !DOM) return;
    const st = STEPS[tut.key][tut.i]; if (!st) return;
    const root = document.getElementById("tbf"); if (!root) return;
    let tg = null; for (const sel of st.at.split(", ")) { tg = root.querySelector(sel); if (tg && tg.getClientRects().length) break; }
    let el = document.getElementById("wbtut");
    if (!el) {
      el = document.createElement("div"); el.id = "wbtut"; el.className = "wbtut"; el.setAttribute("role", "dialog");
      el.addEventListener("click", (ev) => { ev.stopPropagation(); if (ev.target.closest("[data-wbt=skip]")) { if (tut) { const s = tut.d.sess.f.s; Object.keys(STEPS).forEach((k) => mark(s, k)); } stop(); return; } const st2 = tut && STEPS[tut.key][tut.i]; if (st2 && !st2.next) next(); });
      document.body.appendChild(el);
    }
    const n = STEPS[tut.key].length;
    el.innerHTML = `<div class="wbtutin"><p>${esc(T(st.t))}</p><div class="wbtutft"><small>${n > 1 ? `${tut.i + 1} / ${n}` : ""}</small>${st.next ? `<em>${esc(T(st.next === "queue" ? "Try it: tap a move" : "Line it up, then wait or Unleash"))}</em>` : `<button class="btn sm pri" data-wbt="ok">${esc(T("Got it"))}</button>`}<button class="btn sm" data-wbt="skip">${esc(T("Skip"))}</button></div></div><i class="wbtutar" aria-hidden="true"></i>`;
    el.setAttribute("aria-label", T("Tip"));
    // place it above (or below) its target, inside the screen
    const r = tg ? tg.getBoundingClientRect() : { left: innerWidth / 2 - 100, right: innerWidth / 2 + 100, top: innerHeight / 2, bottom: innerHeight / 2, width: 200 };
    const w = Math.min(300, innerWidth - 16); el.style.width = w + "px";
    const h = el.offsetHeight || 90, below = r.top - h - 12 < 8;
    const left = Math.max(8, Math.min(innerWidth - w - 8, r.left + (r.right - r.left) / 2 - w / 2));
    el.style.left = left + "px"; el.style.top = (below ? r.bottom + 12 : r.top - h - 12) + "px";
    el.classList.toggle("below", below);
    const ar = el.querySelector(".wbtutar"); if (ar) ar.style.left = Math.max(12, Math.min(w - 24, r.left + (r.right - r.left) / 2 - left - 6)) + "px";
    tg?.classList.add("wbtutt"); root.querySelectorAll(".wbtutt").forEach((x) => { if (x !== tg) x.classList.remove("wbtutt"); });
  }

  return { LV, GATES, STEPS, open, pick, start, show, stop, next, finish, mark, done, get active() { return active(); }, get blocking() { return blocking(); } };
})();
if (typeof module !== "undefined") module.exports = WBPACE;
