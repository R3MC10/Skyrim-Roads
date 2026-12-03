/* Nothing covers a button (nocover.js). [OURS]
   Floating things used to land on whatever sat under them: the round message-history button on LEAVE in a dungeon,
   on the Area info button and on Sneak in a fight; "Quest completed" over the dungeon route; the Gather prompt over
   the bottom tabs. hud2.js places the message lane, then asks this module to finish the job:
     hist(lane)        the history button (notify.js) starts the lane at its left edge, or on a PC sits right of the
                       "World news" chip; it steps down or right when a control is under it; hidden while a full-screen
                       menu, character creation, the perk sky or a mini-game is open.
     banners(o)        big banners (polish.js) use a slim band at the top, below the header, at most 64 px tall, and
                       pick the first spot in that band with no button under it (narrowing to fit between buttons).
                       On the map and in a dungeon they never go lower than the top 20% of the screen.
     gnear()           phones: the Gather prompt is a full-width strip right on top of the bottom bar, and the page gets
                       that much more room at its end so nothing hides under it.
   The geometry (area, pick, gap) is plain functions so node tests can check it (tests/test_nocover.js). */
const NOCOVER = (() => {
  const DOM = typeof document !== "undefined" && typeof window !== "undefined";
  const FLOAT = "#hudlane, #pbanners, #gnear, #nfhist";
  const CTRL = "button, [role=button], [role=tab], .tab, .dnode, a[href], input, select, textarea";
  // full-screen things the history button stays away from
  const AWAY = "#sky, .cg, #lockpick, #craftgame, #dgame, #dwgame, #fishgame, #hgame, #huntgame, #minegame, #pickgame, #smithgame, #xgame";
  const HB = 44, BAN_H = 64;   // [fightread] 44 px: a thumb-sized tap target (was 36)

  // ------------------------------------------------------------ pure geometry
  const rect = (left, top, w, h) => ({ left, top, right: left + w, bottom: top + h, width: w, height: h });
  /* how much two boxes overlap (px²) */
  function area(a, b) {
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return w > 0 && h > 0 ? w * h : 0;
  }
  /* the first spot that touches no blocker, else the one that touches least */
  function pick(cands, blockers) {
    let best = null, least = Infinity;
    for (const c of cands) {
      let s = 0; for (const b of blockers) s += area(c, b);
      if (!s) return c;
      if (s < least) { least = s; best = c; }
    }
    return best;
  }
  /* the widest free stretch [x0, x1] of [l, r] along a row, given the blockers that cross the row */
  function gap(l, r, row, blockers) {
    const xs = blockers.filter((b) => b.bottom > row.top && b.top < row.bottom && b.right > l && b.left < r).map((b) => [b.left, b.right]).sort((a, b) => a[0] - b[0]);
    let best = [l, l], x = l;
    for (const [a, b] of xs) {
      if (Math.min(a, r) - x > best[1] - best[0]) best = [x, Math.min(a, r)];
      x = Math.max(x, b); if (x >= r) break;
    }
    if (r - x > best[1] - best[0]) best = [x, r];
    return best;
  }

  // ------------------------------------------------------------ the page
  const shown = (e) => {
    if (!e || !e.isConnected || !e.getClientRects().length) return false;
    const c = getComputedStyle(e); return c.display !== "none" && c.visibility !== "hidden" && !e.classList.contains("hide");
  };
  /* boxes of the controls really painted inside `zone` (not under a window, not scrolled out of their box) */
  let scan = null, inRun = false;   // [perf] during one run() the controls are measured once, for the button and the banners both
  function controls(zone) {
    const out = [], all = scan || [...document.querySelectorAll(CTRL)].map((t) => [t, t.getBoundingClientRect()]);
    if (inRun) scan = all;
    for (const [t, r] of all) {
      if (r.width < 2 || r.height < 2 || !area(r, zone) || t.closest(FLOAT)) continue;
      const px = Math.min(innerWidth - 1, Math.max(0, (Math.max(r.left, zone.left) + Math.min(r.right, zone.right)) / 2));
      const py = Math.min(innerHeight - 1, Math.max(0, (Math.max(r.top, zone.top) + Math.min(r.bottom, zone.bottom)) / 2));
      const top = document.elementsFromPoint(px, py).find((e) => !e.closest(FLOAT));
      if (top && (top === t || t.contains(top))) out.push(r);
    }
    return out;
  }
  const hull = (rs) => rs.reduce((a, r) => rect(Math.min(a.left, r.left), Math.min(a.top, r.top), Math.max(a.right, r.right) - Math.min(a.left, r.left), Math.max(a.bottom, r.bottom) - Math.min(a.top, r.top)), rs[0]);

  /* screen titles: the button never sits on their text (layout-3) */
  const HEADS = ".uxh-t, #dun .hd > h2";
  function textBoxes(el) {
    const r = document.createRange(); r.selectNodeContents(el);
    return [...r.getClientRects()].filter((q) => q.width > 1 && q.height > 1);
  }
  function headText(zone) {
    const out = [];
    for (const h of document.querySelectorAll(HEADS)) {
      if (!shown(h) || h.closest(FLOAT)) continue;
      for (const q of textBoxes(h)) if (area(q, zone)) out.push(q);
    }
    return out;
  }
  /* [qa2] any words under a spot (a card's title, a hint line, the level badge): the button used to land on them once the
     page scrolled, because only screen titles counted. Looked up with elementsFromPoint at 5 points of each spot. */
  function wordsUnder(cands) {
    const out = [], seen = new Set();
    for (const c of cands) {
      const m = 4, pts = [[(c.left + c.right) / 2, (c.top + c.bottom) / 2], [c.left + m, c.top + m], [c.right - m, c.top + m], [c.left + m, c.bottom - m], [c.right - m, c.bottom - m]];
      for (const [px, py] of pts) {
        if (px < 0 || py < 0 || px >= innerWidth || py >= innerHeight) continue;
        /* [perfpass] the top element alone (elementFromPoint) is several times cheaper than the whole stack; the stack is
           only read when the top one is skipped (the page, a floating button), so the answer is the same as before */
        const top = document.elementFromPoint(px, py), skip = (e) => !e || e === document.body || e === document.documentElement || e.closest(FLOAT) || e.closest("#nfhbtn, #bugbtn");
        for (const e of skip(top) ? document.elementsFromPoint(px, py) : [top]) {
          if (skip(e)) continue;
          if (seen.has(e)) break;
          seen.add(e);
          for (const n of e.childNodes) {
            if (n.nodeType !== 3 || !n.nodeValue.trim()) continue;
            const r = document.createRange(); r.selectNodeContents(n);
            for (const q of r.getClientRects()) if (q.width > 1 && q.height > 1) out.push(q);
          }
          break;   // only the top thing at this point: words under a picture or a card's background don't show
        }
      }
    }
    return out;
  }
  /* a left-aligned title under the button's home spot starts its text after the button (kept while the title lives) */
  function roomForHome(home) {
    for (const h of document.querySelectorAll(HEADS)) {
      if (!shown(h) || h.closest(FLOAT)) continue;
      const r = h.getBoundingClientRect();
      if (!h.dataset.ncpad && (r.left > home.right || !textBoxes(h).some((q) => area(q, home)))) continue;
      if (h.dataset.ncbase == null) h.dataset.ncbase = parseFloat(getComputedStyle(h).paddingLeft) || 0;
      const pad = Math.max(+h.dataset.ncbase, Math.ceil(home.right + 8 - r.left));
      h.dataset.ncpad = "1";
      if (h.style.paddingLeft !== pad + "px") h.style.paddingLeft = pad + "px";
    }
  }

  /* the round message-history button */
  function hist(lane) {
    const b = DOM && document.getElementById("nfhbtn"); if (!b || !lane) return;
    const body = document.body;
    const off = body.classList.contains("tw-on") || body.classList.contains("tw-char") || lane.classList.contains("inmodal") || !!document.querySelector(AWAY);
    b.classList.toggle("nc-off", off);
    if (off) { lane.classList.remove("nc-hb"); return; }
    const lr = lane.getBoundingClientRect(), cands = [];
    if (innerWidth >= 900) {   // PC: right of the "World news" chip (gevstack.js)
      const wn = document.querySelector(".gevs-news");
      if (shown(wn)) { const r = wn.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) cands.push(rect(r.right + 8, r.top + (r.height - HB) / 2, HB, HB)); }
    }
    const home = rect(lr.left, lr.top, HB, HB);
    cands.push(home);
    for (let i = 1; i <= 6; i++) cands.push(rect(lr.left, lr.top + i * (HB + 8), HB, HB));   // step down the left edge
    for (let i = 1; i <= 4; i++) cands.push(rect(lr.left + i * (HB + 8), lr.top, HB, HB));   // or along the top
    // a screen title under the home spot makes room: its row starts after the button (layout-3)
    if (innerWidth < 900) roomForHome(home);
    zones.push(hull(cands));
    const c = pick(cands, controls(hull(cands)).concat(headText(hull(cands)), wordsUnder(cands)));
    b.style.left = Math.round(c.left) + "px"; b.style.top = Math.round(c.top) + "px";
    lane.classList.toggle("nc-hb", c === home);   // the messages flow to its right
  }

  /* big banners: the first free spot in a slim band at the top */
  function banners(o = {}) {
    const pb = DOM && document.getElementById("pbanners"); if (!pb) return;
    const reset = () => { pb.classList.remove("nc-fit"); for (const k of ["left", "right", "width", "top", "bottom"]) pb.style[k] = ""; };
    if (o.tw || document.querySelector("#modal .sheet")) { reset(); return; }   // a window: the old rule drops them to the bottom edge
    const kids = [...pb.children].filter(shown);
    if (!kids.length) return;
    const st = o.st || 0, m = o.m && o.m.right > 0 && o.m.bottom > 0 ? o.m : null, dun = shown(document.getElementById("dun"));
    const hdr = document.querySelector(".app .top"), hr = shown(hdr) ? hdr.getBoundingClientRect() : null;
    const fpt = document.getElementById("fpt"), fr = shown(fpt) ? fpt.getBoundingClientRect() : null;   // fptravel.js: never over the travel band
    const y0 = Math.max(hr && hr.bottom > 0 && hr.bottom < innerHeight * 0.3 ? hr.bottom + 4 : st + 6, fr && fr.bottom < innerHeight * 0.6 ? fr.bottom + 6 : 0);
    const y1 = Math.max(y0, innerHeight * (m || dun ? 0.2 : 0.3));
    const L = m ? Math.max(0, m.left) : 0, R = m ? Math.min(innerWidth, m.right) : innerWidth;
    pb.classList.add("nc-fit");
    pb.style.right = "auto"; pb.style.bottom = "auto"; pb.style.left = L + "px"; pb.style.width = R - L + "px";
    const H = Math.min(BAN_H * kids.length + 8 * (kids.length - 1), pb.getBoundingClientRect().height || BAN_H);
    const nat = Math.max(...kids.map((k) => k.offsetWidth)), want = Math.min(nat, R - L), minW = Math.min(want, 240);
    const zone = rect(L, y0, R - L, y1 - y0 + H); zones.push(zone);
    const blockers = controls(zone);
    const hb = document.getElementById("nfhbtn"); if (shown(hb)) blockers.push(hb.getBoundingClientRect());
    let full = null, part = null, wide = null;
    for (let y = y0; y <= y1; y += 4) {
      const [a, b] = gap(L, R, rect(L, y, R - L, H), blockers), s = { y, a, b };
      if (!wide || b - a > wide.b - wide.a) wide = s;
      if (b - a >= want - 1) { full = s; break; }
      if (!part && b - a >= minW) part = s;
    }
    // a spot where the whole banner fits wins; else the first where a narrowed one fits; else the widest gap
    const s = full || part || wide, w = Math.min(want, s.b - s.a), mid = Math.min(Math.max((L + R) / 2, s.a + w / 2), s.b - w / 2);
    pb.style.left = Math.round(mid - w / 2) + "px"; pb.style.width = Math.round(w) + "px"; pb.style.top = Math.round(s.y) + "px";
  }

  /* phones: the Gather prompt sits right on the bottom bar, full width; the page gets room for it */
  function gnear() {
    const g = DOM && document.getElementById("gnear"); if (!g) return;
    const de = document.documentElement, on = !!g.firstElementChild && innerWidth < 900;
    if (!on) { if (document.body.classList.contains("nc-gdock")) { document.body.classList.remove("nc-gdock"); g.style.bottom = ""; de.style.removeProperty("--nc-gnear"); } return; }
    const tabs = document.getElementById("tabs"), tr = shown(tabs) ? tabs.getBoundingClientRect() : null;
    g.style.bottom = Math.max(0, Math.round(tr && tr.height ? innerHeight - tr.top : 0)) + "px";
    document.body.classList.add("nc-gdock");
    de.style.setProperty("--nc-gnear", Math.round(g.offsetHeight) + "px");
  }

  /* [perf] the page is measured again only when something could have moved: the page changed (a button came or went,
     a class or style changed), the window was resized or turned, fonts loaded, something under our spots scrolled, or
     hud2.js moved the lane / the map. Otherwise the boxes from last time still hold. A slow full check every few seconds
     catches anything that slid by on its own (a CSS animation). Our own moves don't count as a change. */
  const FULL_MS = 3000;
  let dirty = true, mo = null, lastKey = "", lastAt = 0, zones = [];
  const mark = () => { dirty = true; };
  const touches = (ms) => { for (const m of ms) if (m.type !== "attributes" || m.target.nodeName !== "CANVAS") return true; return false; };   // a picture's class (fading in) moves no button
  function watchPage() {
    if (mo || !DOM || typeof MutationObserver === "undefined" || !document.documentElement) return;
    mo = new MutationObserver((ms) => { if (touches(ms)) dirty = true; });
    mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "style", "hidden", "disabled", "open"] });
    addEventListener("resize", mark); addEventListener("orientationchange", mark);
    if (document.fonts) { document.fonts.ready?.then(mark); document.fonts.addEventListener?.("loadingdone", mark); }
    // a scroll only matters when the scrolled box reaches one of our spots (the fight log scrolling to its end doesn't)
    addEventListener("scroll", (e) => {
      const t = e.target;
      if (!t || !t.getBoundingClientRect || t === document.documentElement || t === document.body) { dirty = true; return; }
      if (dirty) return;
      const r = t.getBoundingClientRect();
      if (!zones.length || zones.some((z) => area(r, z))) dirty = true;
    }, { passive: true, capture: true });
  }
  const box = (r) => (r ? `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}` : "");
  /* hud2.js calls this after placing the lane */
  function run(o = {}) {
    if (!DOM || !document.body) return;
    watchPage();
    if (mo && touches(mo.takeRecords())) dirty = true;
    const lane = o.lane || document.getElementById("hudlane"), now = Date.now();
    const keyOf = () => `${innerWidth}x${innerHeight}|${box(lane && lane.getBoundingClientRect())}|${box(o.m)}|${o.st || 0}|${!!o.tw}`;
    if (!dirty && keyOf() === lastKey && now - lastAt < FULL_MS) return;
    zones = []; scan = null; inRun = true;
    try { gnear(); } catch { /* layout only */ }
    try { hist(lane); } catch { /* layout only */ }
    try { banners(o); } catch { /* layout only */ }
    inRun = false; scan = null;
    lastKey = keyOf(); lastAt = now; dirty = false;   // (taken after: the lane may make room for the button)
    if (mo) mo.takeRecords();   // our own moves (the button, the banners, the Gather strip)
  }
  // a banner that just arrived is placed before it's painted (hud2.js remembers the map box for us)
  let last = {};
  if (DOM) {
    const watch = () => {
      const pb = document.getElementById("pbanners");
      if (!pb || pb.dataset.nc) return;
      pb.dataset.nc = "1";
      new MutationObserver(() => { try { banners(last); } catch { /* layout only */ } }).observe(pb, { childList: true });
    };
    setInterval(watch, 1000);
  }
  return { area, pick, gap, rect, run: (o) => { last = o || {}; run(last); }, hist, banners, gnear, AWAY };
})();
if (typeof module !== "undefined") module.exports = NOCOVER;
