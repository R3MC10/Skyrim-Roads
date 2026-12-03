/* bugbtn.js: the floating "Report a bug" button. [OURS]
   A small round button with a drawn beetle sits on the edge of every screen (map, town, fights, dungeons, menus,
   mini-games, the road view, character creation, the title). Tap it → the Report a problem window (bugreport.js)
   opens, already knowing which screen you were on, the build and the game's recent errors.
   Drag it anywhere; let go and it snaps to the nearest side. Where it sits is kept on this device (side + height
   as a share of the screen, so it stays on screen after turning the phone).
   Hold it → a small menu: Report a bug / Move to corner / Hide button. Hidden → Settings → Help → Bug report
   button: Show brings it back; the pause menu's Report a problem always works.
   Costs nothing while idle: no animation loop; one MutationObserver on the body's direct children hides it while a
   popup (.modal, aria-modal) is open, and a resize listener keeps it on screen. */
const BUGBTN = (() => {
  const KEY = "rotn_bugbtn", SIZE = 44, EDGE = 6, HOLD_MS = 550, DRAG_PX = 7;   // [fightread] 44 px tap target (was 40)
  const HAS_DOM = typeof document !== "undefined" && typeof document.createElement === "function";
  const tr = (s) => { try { return typeof I18N !== "undefined" && I18N.t ? I18N.t(s) : s; } catch (e) { return s; } };

  // ---------------------------------------------------------------- saved place: { hidden, side: "l"|"r", y: 0..1 }
  function hand() { try { return typeof ACCESS !== "undefined" ? ACCESS.settings().a11yHand : "off"; } catch (e) { return "off"; } }
  /* the starting place: on the left a little above the middle (low down it sat on the map's place cards and their
     icons), on the right in left-hand one-hand mode so it's away from the thumb's buttons */
  const DEF = () => ({ hidden: false, side: hand() === "left" ? "r" : "l", y: 0.42, moved: false });
  function read() {
    try {
      const v = JSON.parse((typeof localStorage !== "undefined" && localStorage.getItem(KEY)) || "null");
      if (!v || typeof v !== "object") return DEF();
      const d = DEF();
      return { hidden: !!v.hidden, side: v.side === "r" || v.side === "l" ? (v.moved ? v.side : d.side) : d.side,
        y: v.moved && Number.isFinite(v.y) ? Math.min(1, Math.max(0, v.y)) : d.y, moved: !!v.moved };   // never dragged: the (new) default spot
    } catch (e) { return DEF(); }
  }
  function write(o) { try { if (typeof localStorage !== "undefined") localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* storage blocked */ } }
  let cur = read();

  // ---------------------------------------------------------------- the button
  const ICON = `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12.2 9.4c.3-2.3 1.8-3.6 3.8-3.6s3.5 1.3 3.8 3.6"/><path d="M13 6.6l-1.8-2.2M19 6.6l1.8-2.2"/>
    <path d="M16 10.2c-4.2 0-6.6 3.2-6.6 8.2 0 4.8 2.8 8 6.6 8s6.6-3.2 6.6-8c0-5-2.4-8.2-6.6-8.2z"/>
    <path d="M16 10.4v15.8"/><path d="M9.6 15.2l-3.6-1.6M9.4 19.4H5.4M10.2 23.4l-3.4 2.2M22.4 15.2l3.6-1.6M22.6 19.4h4M21.8 23.4l3.4 2.2"/></g>
    <g fill="currentColor" opacity=".55"><circle cx="13.2" cy="15.4" r="1.1"/><circle cx="18.8" cy="18.2" r="1"/><circle cx="13.6" cy="21.6" r=".9"/></g></svg>`;
  /* [p1-paint] the painted button (ui-bugbtn.webp: a gold beetle on smoked glass, its own rim) replaces the drawn one once
     it has loaded; the SVG above shows until then and wherever pictures are off */
  function paint() {
    if (!el || el.classList.contains("bbpaint") || typeof ASSETS === "undefined") return;
    if (!paint.hooked && ASSETS.on) { paint.hooked = 1; ASSETS.on(paint); }   // assets.js may load after this file
    let u = ""; try { u = ASSETS.url("ui-bugbtn"); } catch (e) { /* drawn one stays */ }
    if (!u) return;
    el.innerHTML = `<img src="${u}" alt="" draggable="false">`;
    el.classList.add("bbpaint");
  }
  let el = null, menu = null, mo = null, raf = 0;
  const vw = () => (typeof window !== "undefined" ? window.innerWidth || 360 : 360);
  const vh = () => (typeof window !== "undefined" ? window.innerHeight || 800 : 800);
  /* the free band: below the notch and the top bar's first row, above the tab bar (when it shows) */
  function band() {
    const top = 64;
    let bottom = vh() - 12;
    try { const t = document.getElementById("tabs"); if (t && !t.classList.contains("hide")) { const r = t.getBoundingClientRect(); if (r.height && r.top > vh() / 2) bottom = Math.min(bottom, r.top - 10); } } catch (e) { /* no tab bar */ }
    return { top, bottom: Math.max(top + SIZE, bottom - SIZE) };
  }
  /* [fixes1] keep clear of what's on the screen: the button sat over headings ("Market" on the Area screen) and the map's
     place cards. What a spot covers: buttons/links/inputs/headings cost a lot, list rows and cards a little. Checked with
     elementsFromPoint at 5 points of the button's box (no layout reads of the page itself). */
  const HARD = "button,a[href],input,select,textarea,[data-act],[role=button],[role=tab],h1,h2,h3,h4,h5,[role=heading],legend,summary,.uxh-t,.ls-gh,.cgsexl,.ix-guide,.ix-goal,.ix-scene,.chip,.tab,.ncg-strip,.nce-strip,#ncrem>*,[data-ncg],[data-nce],[data-ncr],.ncside,.wipenote";   // [nc-screens] new-campaign strips are tappable cards
  const SOFT = ".item,.card,.pcard,.placecard,.panel>p,.sub,.num,.t";
  function covers(x, y) {
    if (typeof document.elementsFromPoint !== "function") return 0;
    let cost = 0;
    const m = 3, pts = [[x + SIZE / 2, y + SIZE / 2], [x + m, y + m], [x + SIZE - m, y + m], [x + m, y + SIZE - m], [x + SIZE - m, y + SIZE - m]];
    for (const [px, py] of pts) {
      let hit = 0;
      /* [perfpass] judged by the top thing at the point and what it sits in (elementFromPoint, several times cheaper
         than the whole stack on a long list); the stack is read only when the top one is the page or this button */
      const skip = (n) => !n || n === el || (el && el.contains(n)) || n === menu || n === document.body || n === document.documentElement || n.closest?.("#bugbtn,#bugbtnmenu");
      const top = document.elementFromPoint(px, py);
      for (const n of skip(top) ? document.elementsFromPoint(px, py) : [top]) {
        if (skip(n)) continue;
        if (n.closest?.(HARD)) { hit = 10; break; }
        if (!hit && n.closest?.(SOFT)) hit = 1;
      }
      cost += hit;
    }
    return cost;
  }
  let shownY = null;
  function spot(side, want, b, hardOnly) {
    const x = side === "l" ? EDGE : vw() - EDGE - SIZE;
    let best = null;
    for (let k = 0; k < 48; k++) {
      const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 12;
      const y = want + off;
      if (y < b.top || y > b.bottom) { if (Math.abs(off) > b.bottom - b.top) break; continue; }
      let c = covers(x, y); if (hardOnly && c < 10) c = 0;
      const score = c * 100 + Math.abs(off);
      if (!best || score < best.score) best = { y, c, score };
      if (c === 0) break;   // nearest free spot to where it should be
    }
    return best;
  }
  function place() {
    if (!el) return;
    const b = band(), want = Math.round(b.top + cur.y * (b.bottom - b.top));
    let side = cur.side, y = want;
    if (HAS_DOM && !drag && !el.classList.contains("bbhide")) {
      const prevPE = el.style.pointerEvents; el.style.pointerEvents = "none";
      try {
        const xOf = (sd) => (sd === "r" ? vw() - EDGE - SIZE : EDGE);
        const cost = (sd, yy) => { const c = covers(xOf(sd), yy); return cur.moved && c < 10 ? 0 : c; };
        const nowSide = el.classList.contains("bbr") ? "r" : "l";
        if (popupOpen()) { if (shownY != null) { side = nowSide; y = shownY; } throw 0; }   // a popup covers the page: nothing to judge
        if (cost(side, want) === 0) throw 0;                                                  // where it belongs is clear
        if (shownY != null && Math.abs(shownY - want) <= 120 && (!cur.moved || nowSide === side) && cost(nowSide, shownY) === 0) { side = nowSide; y = shownY; throw 0; }   // still clear where it is
        /* a spot the player chose only moves off a button; the default one keeps clear of headings and cards too */
        const s1 = spot(side, want, b, cur.moved);
        if (s1) y = s1.y;
        if (!cur.moved && s1 && s1.c >= 10) { const s2 = spot(side === "l" ? "r" : "l", want, b, false); if (s2 && s2.c < s1.c) { side = side === "l" ? "r" : "l"; y = s2.y; } }
      } catch (e) { /* keep the saved spot (or the still-clear one) */ }
      el.style.pointerEvents = prevPE;
    }
    shownY = y;
    el.style.top = y + "px";
    el.style.left = side === "l" ? EDGE + "px" : "";
    el.style.right = side === "r" ? EDGE + "px" : "";
    el.classList.toggle("bbr", side === "r");
  }
  /* screens change without a resize: look again a moment after the page settles (debounced, no loop) */
  let relookT = 0, relookFirst = 0;
  function relook() {
    const now = Date.now();
    if (!relookFirst) relookFirst = now;
    clearTimeout(relookT);
    const wait = now - relookFirst > 3000 ? 0 : 350;   // a page that keeps changing still gets looked at every ~3 s ([perf] was 1.5 s: the map redraws its cards every second)
    relookT = setTimeout(() => { relookFirst = 0; if (el && !drag && !menu) place(); }, wait);
  }
  function build() {
    if (!HAS_DOM || el || !document.body) return;
    el = document.createElement("button");
    el.type = "button"; el.id = "bugbtn"; el.className = "bugbtn";
    el.setAttribute("aria-label", tr("Report a bug"));
    el.title = tr("Report a bug");
    el.innerHTML = ICON;
    paint();
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); if (!suppressClick && !e.detail) openReport(); });   // keyboard Enter/Space (pointer taps are handled in onUp)
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    document.body.appendChild(el);
    place();
  }
  function show() {
    if (!HAS_DOM) return;
    if (cur.hidden) { if (el) el.classList.add("bbhide"); closeMenu(); return; }
    build(); if (!el) return;
    if (el.parentNode !== document.body || el !== document.body.lastElementChild) { /* stays where it is: z-index does the work */ }
    el.classList.remove("bbhide");
    syncCover();
  }

  // ---------------------------------------------------------------- hide while a popup is open
  function popupOpen() {
    if (!HAS_DOM || !document.body) return false;
    for (const c of document.body.children) {
      if (c === el || c === menu) continue;
      if (c.id === "bugrep" || c.classList?.contains("modal") || c.getAttribute?.("aria-modal") === "true") return true;
      /* story scenes and the world-map reveal are cinematics: no buttons floating on top of them */
      if (c.classList?.contains("sc") || c.id === "ixcold" || c.id === "ixreveal") return true;
    }
    return false;
  }
  function syncCover() { if (el) el.classList.toggle("bbcover", popupOpen()); }
  function watch() {
    if (mo || typeof MutationObserver === "undefined" || !document.body) return;
    mo = new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; syncCover(); }); });
    mo.observe(document.body, { childList: true });
    /* [fixes1] a new screen (any part of the page swapped) → find a clear spot again */
    const mo2 = new MutationObserver((recs) => { for (const r of recs) if (r.target !== el && !(el && el.contains(r.target)) && r.target !== menu) { relook(); return; } });
    mo2.observe(document.body, { childList: true, subtree: true });
    /* [uitrap] content scrolled under the button (a menu's category tabs, a list): look again once the scroll stops */
    document.addEventListener("scroll", (e) => { if (!el || drag || menu || (e.target && e.target.closest && e.target.closest("#bugbtnmenu"))) return; relook(); }, { capture: true, passive: true });
  }

  // ---------------------------------------------------------------- tap, drag, hold
  let drag = null, suppressClick = false, holdT = 0;
  function onDown(e) {
    if (e.button != null && e.button !== 0) return;
    closeMenu();
    const r = el.getBoundingClientRect();
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moving: false, held: false, t0: Date.now() };
    try { el.setPointerCapture(e.pointerId); } catch (er) { /* old webview */ }
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onCancel);
    clearTimeout(holdT);
    holdT = setTimeout(() => { if (drag && !drag.moving) { drag.held = true; openMenu(); } }, HOLD_MS);
    el.classList.add("bbdown");
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moving && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < DRAG_PX) return;
    if (!drag.moving) { drag.moving = true; clearTimeout(holdT); closeMenu(); el.classList.add("bbdrag"); }
    const x = Math.min(vw() - SIZE, Math.max(0, e.clientX - drag.dx)), y = Math.min(vh() - SIZE, Math.max(0, e.clientY - drag.dy));
    el.style.left = x + "px"; el.style.right = ""; el.style.top = y + "px";
    e.preventDefault?.();
  }
  function end() {
    clearTimeout(holdT);
    if (el) { el.removeEventListener("pointermove", onMove); el.removeEventListener("pointerup", onUp); el.removeEventListener("pointercancel", onCancel); el.classList.remove("bbdown", "bbdrag"); }
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; end();
    suppressClick = true; setTimeout(() => { suppressClick = false; }, 0);
    if (d.moving) {
      const r = el.getBoundingClientRect(), b = band();
      cur.side = r.left + r.width / 2 < vw() / 2 ? "l" : "r";
      cur.y = Math.min(1, Math.max(0, (r.top - b.top) / Math.max(1, b.bottom - b.top)));
      cur.moved = true; write(cur); place();
    } else if (!d.held && Date.now() - d.t0 >= HOLD_MS) openMenu();   // a busy phone can run the hold timer late: a long press still counts
    else if (!d.held) openReport();
  }
  function onCancel() { drag = null; end(); place(); }

  // ---------------------------------------------------------------- the hold menu
  function openMenu() {
    if (!el) return;
    closeMenu();
    menu = document.createElement("div");
    menu.className = "bugbtnmenu"; menu.id = "bugbtnmenu"; menu.setAttribute("role", "menu");
    menu.innerHTML = [["report", "Report a bug"], ["corner", "Move to corner"], ["hide", "Hide button"]]
      .map(([k, l]) => `<button type="button" role="menuitem" data-bbm="${k}">${tr(l)}</button>`).join("");
    document.body.appendChild(menu);
    const r = el.getBoundingClientRect(), mw = menu.offsetWidth || 180, mh = menu.offsetHeight || 120;
    menu.style.left = Math.round(cur.side === "l" ? Math.min(vw() - mw - 4, r.right + 6) : Math.max(4, r.left - mw - 6)) + "px";
    menu.style.top = Math.round(Math.min(vh() - mh - 4, Math.max(4, r.top + r.height / 2 - mh / 2))) + "px";
    menu.addEventListener("click", (e) => {
      const k = e.target?.closest?.("[data-bbm]")?.dataset?.bbm; if (!k) return;
      e.stopPropagation(); closeMenu();
      if (k === "report") openReport();
      else if (k === "corner") reset();
      else if (k === "hide") setHidden(true, true);
    });
    setTimeout(() => document.addEventListener("pointerdown", outside, true), 0);
    try { menu.querySelector("button")?.focus?.({ preventScroll: true }); } catch (e) { /* no focus */ }
  }
  function outside(e) { if (menu && !menu.contains(e.target) && e.target !== el) closeMenu(); }
  function closeMenu() { if (menu) { menu.remove(); menu = null; } if (HAS_DOM) document.removeEventListener("pointerdown", outside, true); }

  // ---------------------------------------------------------------- actions
  function openReport() {
    if (typeof BUGREPORT === "undefined") return false;
    const view = (() => { try { return BUGREPORT.screenId(); } catch (e) { return ""; } })();
    if (BUGREPORT.isOpen()) return true;
    BUGREPORT.open({ from: "button", view });
    const b = document.getElementById("bugrep"); if (b) b.classList.add("bbtop");   // over fights, mini-games and the title too
    syncCover();
    return true;
  }
  function reset() { const h = cur.hidden; cur = DEF(); cur.hidden = h; write(cur); place(); }
  function toast(t) { try { if (window.__ui?.toast) return window.__ui.toast(t); } catch (e) { /* no toast */ } }
  function setHidden(h, say) {
    cur.hidden = !!h; write(cur); show();
    if (say && h) toast(tr("Bug button hidden. Settings → Help brings it back."));
  }
  const hidden = () => cur.hidden;

  // ---------------------------------------------------------------- Settings → Help
  const settingsHTML = (seg) => `<div class="setrow"><span>${tr("Bug report button")}</span>${seg("bugBtn", [[true, "Show"], [false, "Hide"]], !cur.hidden)}</div>`;
  function pref(k, v) { if (k !== "bugBtn") return false; setHidden(String(v) !== "true", false); return true; }

  // ---------------------------------------------------------------- start
  if (HAS_DOM && typeof addEventListener === "function") {
    const go = () => { show(); watch(); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else setTimeout(go, 0);
    addEventListener("resize", () => { if (el && !drag) place(); });
    addEventListener("orientationchange", () => setTimeout(() => { if (el && !drag) place(); }, 120));
    addEventListener("storage", (e) => { if (e.key === KEY) { cur = read(); show(); place(); } });
  }
  return { KEY, read, settingsHTML, pref, setHidden, hidden, openReport, reset, place, popupOpen,
    _state: () => ({ ...cur, shownY }), _covers: covers, _reload() { cur = read(); show(); place(); } };
})();
if (typeof module !== "undefined") module.exports = BUGBTN;
