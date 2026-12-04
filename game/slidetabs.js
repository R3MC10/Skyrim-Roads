/* Slidable tab bars, like SkyUI's category strip. Owner: "some menus should have slidable tabs: they are squeezed
   together and there is no side scrolling". Every tab / filter / category row in the menus (list below) stays on ONE
   line and slides sideways instead of squeezing or wrapping:
   - phones: swipe with momentum (the page itself doesn't move), tabs snap softly;
   - PC: mouse wheel or shift+wheel, drag with the mouse, the arrows at the edges, and the keyboard when a tab has focus
     (← → move between tabs, Q / E pick the previous / next tab, like SkyUI; Q / E also flip the Items/Magic categories);
   - a soft fade and a small arrow show at an edge when more tabs are hidden there; tap the arrow to slide;
   - the chosen tab is always slid into view, and a redrawn bar keeps where you slid it.
   Rows of 3 tabs or fewer may break onto two lines instead (a short row looks better that way); labels are never
   squeezed. A row laid out as a column (the wide PC layout's side lists) is left alone, and so is the fight screen.
   Only looks and scrolling: nothing here changes what a tab does. [OURS] */
const SLIDETABS = (() => {
  const live = typeof document !== "undefined" && typeof document.addEventListener === "function";
  /* [selector, mode]: "auto" = slides when there are 4+ tabs, a short row (≤ FEW) may wrap; "slide" = always one line */
  const ROWS = [
    [".mn-sub", "auto"],                         // sub-tabs of World / Hero / Journal
    [".twbar-tabs", "slide"],                    // the compass's Skills page header
    [".cgtabs", "auto"],                         // character creation steps
    [".sky-cats", "auto"],                       // Items / Magic categories, shop, follower and stash categories
    [".sky-pages", "slide"],                     // Items · Magic · Skills in the menu header
    [".sb-tiers", "auto"],                       // spell tiers (Novice … Master)
    [".au-sibs", "auto"], [".mp-f", "auto"],     // shops next door, map place filters
    [".seg.jseg", "auto"], [".seg.socseg", "auto"], [".seg.settabs", "slide"],   // [towntab] Settings groups (settabs.js)
    [".seg.fol2tabs", "auto"], [".seg.ft-side", "auto"], [".seg.hs-side", "auto"],
    [".seg.fe-side", "auto"], [".seg.exp-seg", "auto"], [".seg.mkb-seg", "auto"], [".seg.charnav", "auto"],
    [".rct-tabs", "auto"], [".nf-f", "auto"],    // rituals (runecraft), notification filters
    [".chips.hstabs", "auto"], [".chips.hmo-tabs", "auto"], [".chips.hallnav", "auto"], [".chips.mus-wings", "auto"],
    [".chips.quick", "slide"], [".chips.mkb-chips", "auto"], [".chips.fe-kinds", "auto"], [".chips.fe-cats", "auto"],
    [".chips.m2-row", "auto"], [".chips.iq-sort", "auto"],
    [".chips:has(>[data-act=pskill])", "slide"], // perk trees: which skill's tree
    [".chips:has(>[data-act=ftab])", "auto"], [".chips:has(>[data-act=fgroup])", "auto"],   // forge: make / smelt / improve, and its groups
    [".chips:has(>[data-act=chatch])", "auto"], [".chips:has(>[data-tw=cat])", "auto"],      // chat channels, trade window kinds
  ];
  const SEL = ROWS.map(([s]) => s).join(",");
  const FEW = 3;
  const SKIP = "#tbf,#tbwatch";                  // the fight screen keeps its own layout
  const ACTIVE = ":scope>.on,:scope>[aria-selected=true],:scope>[aria-pressed=true],:scope>.pri,:scope>.active";

  // ------------------------------------------------------------ pure helpers (tested in node)
  /* "slide", "few" (may wrap, ≤ FEW tabs) for a row of n tabs */
  const modeFor = (mode, n) => mode === "slide" || n > FEW ? "slide" : "few";
  /* which edges hide more tabs */
  function edges(left, width, view) {
    const max = Math.max(0, width - view);
    return { l: max > 2 && left > 2, r: max > 2 && left < max - 2, over: max > 2 };
  }
  /* the scrollLeft that shows a tab [x, x+w] inside a view of `view` px with `pad` px kept clear at both edges
     (the fades); unchanged when it's already in view */
  function reveal(left, view, x, w, pad, max) {
    let to = left;
    if (x < left + pad) to = x - pad;
    else if (x + w > left + view - pad) to = x + w - view + pad;
    return Math.max(0, Math.min(max, Math.round(to)));
  }
  /* how far one wheel notch slides the row: the bigger axis wins (shift+wheel or a sideways trackpad swipe) */
  function wheelStep(dx, dy, shift, mode) {
    const k = mode === 1 ? 16 : mode === 2 ? 240 : 1;
    const d = shift && !dx ? dy : Math.abs(dx) > Math.abs(dy) ? dx : dy;
    return d * k;
  }
  /* next / previous index for the arrow keys and Q / E */
  const stepIdx = (i, n, st) => Math.max(0, Math.min(n - 1, i + st));

  if (!live) return { ROWS, SEL, FEW, modeFor, edges, reveal, wheelStep, stepIdx };

  // ------------------------------------------------------------ browser
  const still = () => { try { if (typeof ACCESS !== "undefined" && ACCESS.reduceMotion) return ACCESS.reduceMotion(); } catch { /* fall through */ } return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches; };
  const behave = () => still() ? "auto" : "smooth";
  const PAD = 30;                                  // the fade + arrow width
  const kept = new Map();                          // row signature → where the player slid it
  const tabsOf = (row) => [...row.children].filter((k) => k.matches("button,a,[role=tab],.chip,label") && !k.hidden && !k.disabled);
  const sig = (row) => row.className.replace(/\bst-\S+/g, "").trim() + "|" + [...row.children].map((k) => k.dataset.id || k.dataset.k || k.dataset.tab || k.dataset.c || k.dataset.twb || k.dataset.rt || k.dataset.brcat || "").join(",") + "|" + row.childElementCount;
  const modeOf = (row) => { for (const [s, m] of ROWS) if (row.matches(s)) return m; return "auto"; };
  const isCol = (cs) => /column/.test(cs.flexDirection) || !/flex/.test(cs.display);

  /* a row was drawn: give it its class (before the first paint, so it never shows squeezed or wrapped) */
  function enhance(row) {
    if (row.closest(SKIP)) return;
    const cs = getComputedStyle(row);
    if (isCol(cs)) { row.dataset.st = "col"; return; }
    const n = row.childElementCount, m = modeFor(modeOf(row), n);
    row.dataset.st = m;
    row.classList.toggle("st-row", m === "slide"); row.classList.toggle("st-few", m === "few");
    if (m !== "slide") return;
    row.style.setProperty("--st-g", cs.columnGap && cs.columnGap !== "normal" ? cs.columnGap : "0px");
    row.addEventListener("scroll", () => { kept.set(sig(row), row.scrollLeft); later(row); }, { passive: true });
    row.addEventListener("wheel", onWheel, { passive: false });
    const was = kept.get(sig(row));
    if (was) row.scrollLeft = was;
    later(row, true);
  }
  /* measure in the next frame (all rows at once: one layout) */
  const due = new Map(); let raf = 0;
  function later(row, first) {
    due.set(row, due.get(row) || !!first);
    if (!raf) raf = requestAnimationFrame(flush);
  }
  function flush() {
    raf = 0; const list = [...due]; due.clear();
    const st = list.map(([row, first]) => ({ row, first, live: row.isConnected, e: row.isConnected ? edges(row.scrollLeft, row.scrollWidth, row.clientWidth) : null }));
    for (const s of st) {
      if (!s.live) continue;
      paint(s.row, s.e);
      if (s.first && s.e.over) show(s.row, active(s.row), "auto");
    }
  }
  function paint(row, e) {
    row.classList.toggle("st-ov", e.over); row.classList.toggle("st-l", e.l); row.classList.toggle("st-r", e.r);
  }
  const update = (row) => { if (row.isConnected && row.classList.contains("st-row")) paint(row, edges(row.scrollLeft, row.scrollWidth, row.clientWidth)); };
  const active = (row) => row.querySelector(ACTIVE);
  /* slide a tab into view (inside the faded edges) */
  function show(row, tab, how) {
    if (!row || !tab || tab.parentElement !== row) return;
    const max = row.scrollWidth - row.clientWidth; if (max <= 2) return;
    const to = reveal(row.scrollLeft, row.clientWidth, tabX(row, tab), tab.offsetWidth, PAD, max);
    if (Math.abs(to - row.scrollLeft) > 1) row.scrollTo({ left: to, behavior: how || behave() });
  }
  /* a tab's left edge in the row's scroll coordinates */
  function tabX(row, tab) { const r = row.getBoundingClientRect(), t = tab.getBoundingClientRect(); return t.left - r.left + row.scrollLeft - row.clientLeft; }

  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.matches(SEL)) look(root);
    for (const row of root.querySelectorAll(SEL)) look(row);
  }
  /* a new row, or one moved into place (some screens are built aside and then moved in: its layout may differ now) */
  function look(row) {
    if (!row.dataset.st) return enhance(row);
    const col = isCol(getComputedStyle(row));
    if (col === (row.dataset.st === "col")) return;
    if (col) { row.classList.remove("st-row", "st-few", "st-ov", "st-l", "st-r"); row.dataset.st = "col"; }
    else { delete row.dataset.st; enhance(row); }
  }
  /* the window changed size (phone turned, PC layout switched): rows may turn into columns or back */
  function recheck() {
    for (const row of document.querySelectorAll("[data-st]")) {
      if (!row.matches(SEL)) continue;
      look(row);
      if (row.classList.contains("st-row")) later(row);
    }
  }

  // ---- mouse wheel / shift+wheel
  function onWheel(e) {
    const row = e.currentTarget; if (e.ctrlKey) return;
    const max = row.scrollWidth - row.clientWidth; if (max <= 2) return;
    const d = wheelStep(e.deltaX, e.deltaY, e.shiftKey, e.deltaMode);
    if (!d || (d < 0 && row.scrollLeft <= 0) || (d > 0 && row.scrollLeft >= max - 1)) return;   // at the end: the page scrolls on
    e.preventDefault();
    row.scrollLeft += d;
  }
  // ---- drag with the mouse (fingers scroll natively)
  let drag = null, eatClick = 0;
  function onDown(e) {
    eatClick = 0;   // a new press: an old drag (whose release fired no click) doesn't eat this tap
    if (e.pointerType === "touch" || e.button !== 0) return;
    const row = e.target.closest?.(".st-row.st-ov"); if (!row) return;
    drag = { row, x: e.clientX, left: row.scrollLeft, moved: false, id: e.pointerId };
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) { drag.moved = true; drag.row.classList.add("st-drag"); }
    drag.row.scrollLeft = drag.left - dx;
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moved) { eatClick = Date.now(); drag.row.classList.remove("st-drag"); }
    drag = null;
  }
  // ---- taps: the edge arrows slide; a picked tab slides into view
  function onClick(e) {
    if (eatClick && Date.now() - eatClick < 400) { eatClick = 0; e.preventDefault(); e.stopPropagation(); return; }   // that was a drag, not a tap
    const row = e.target.closest?.(".st-row"); if (!row) return;
    if (e.target === row && row.classList.contains("st-ov")) {   // the arrows are the row's own ::before / ::after
      const r = row.getBoundingClientRect(), x = e.clientX - r.left;
      const dir = x < PAD + 6 && row.classList.contains("st-l") ? -1 : x > r.width - PAD - 6 && row.classList.contains("st-r") ? 1 : 0;
      if (dir) { e.preventDefault(); e.stopPropagation(); slide(row, dir); }
      return;
    }
    const tab = e.target.closest?.(".st-row>*");
    if (tab && tab.parentElement === row) requestAnimationFrame(() => { if (row.isConnected) show(row, active(row) || tab); });
  }
  function slide(row, dir) { row.scrollBy({ left: dir * Math.max(80, row.clientWidth * 0.7), behavior: behave() }); }

  // ---- keyboard
  function onFocus(e) {
    const row = e.target.parentElement;
    if (row && row.classList?.contains("st-row")) show(row, e.target);
  }
  function pick(row, st) {
    const tabs = tabsOf(row); if (!tabs.length) return false;
    const cur = active(row), i = Math.max(0, tabs.indexOf(cur)), j = stepIdx(i, tabs.length, st);
    if (j === i && cur) return true;
    const sg = sig(row), idx = j;
    tabs[j].click();
    requestAnimationFrame(() => {   // the screen may have been drawn again: keep the focus on the new tab
      const again = row.isConnected ? row : [...document.querySelectorAll(".st-row")].find((r) => sig(r) === sg);
      const t = again && (active(again) || tabsOf(again)[idx]);
      if (t && document.activeElement && (document.activeElement === document.body || !document.activeElement.isConnected || document.activeElement.closest(".st-row"))) { try { t.focus({ preventScroll: true }); } catch { /* old browser */ } }
      if (again) show(again, t);
    });
    return true;
  }
  function onKey(e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target, tag = (t && t.tagName) || "";
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || t?.isContentEditable) return;
    const k = String(e.key || "").toLowerCase();
    const row = t?.parentElement?.classList?.contains("st-row") ? t.parentElement : null;
    if (row) {
      const tabs = tabsOf(row), i = tabs.indexOf(t);
      if ((k === "arrowleft" || k === "arrowright") && i >= 0) {
        const j = stepIdx(i, tabs.length, k === "arrowleft" ? -1 : 1);
        e.preventDefault(); if (j !== i) { tabs[j].focus({ preventScroll: true }); show(row, tabs[j]); }
        return;
      }
      if (k === "home" || k === "end") { e.preventDefault(); const x = tabs[k === "home" ? 0 : tabs.length - 1]; x?.focus({ preventScroll: true }); show(row, x); return; }
      if ((k === "q" || k === "e") && !e.repeat) { e.preventDefault(); pick(row, k === "q" ? -1 : 1); return; }
      return;
    }
    // Q / E in the Items / Magic menu flip its categories, like SkyUI
    if ((k === "q" || k === "e") && !e.repeat && document.getElementById("sky") && !document.getElementById("modal")) {
      const cats = document.querySelector("#sky .sky-cats"); if (!cats) return;
      e.preventDefault(); pick(cats, k === "q" ? -1 : 1);
    }
  }

  function start() {
    scan(document.body);
    new MutationObserver((ms) => {
      for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) scan(n);
    }).observe(document.body, { childList: true, subtree: true });
    let rt = 0;
    const soon = () => { clearTimeout(rt); rt = setTimeout(recheck, 120); };
    addEventListener("resize", soon);
    // the PC layout switches (side panel <-> full screen) by classes / data on <html>: rows may turn into side columns or back
    const mo = new MutationObserver(() => { for (const row of document.querySelectorAll("[data-st]")) if (row.matches(SEL)) look(row); soon(); });
    mo.observe(document.documentElement, { attributes: true }); mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    try { document.fonts?.ready?.then(recheck); } catch { /* no font API */ }
    document.addEventListener("pointerdown", onDown, true);
    addEventListener("pointermove", onMove, true);
    addEventListener("pointerup", onUp, true);
    addEventListener("pointercancel", () => { if (drag) drag.row.classList.remove("st-drag"); drag = null; }, true);
    document.addEventListener("click", onClick, true);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("keydown", onKey);
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
  return { ROWS, SEL, FEW, modeFor, edges, reveal, wheelStep, stepIdx, scan, update, show, recheck };
})();
if (typeof module !== "undefined") module.exports = SLIDETABS;
