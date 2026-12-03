/* hud2.js: the always-on-screen layer, tidied the Skyrim way: little on screen, nothing on top of anything else.
   - One message lane, top-left under the compass: the message log, then one speech bubble at a time
     (guards, followers). Bubbles that arrive while another is showing wait their turn.
   - The tracked quest's objective is a thin line under the compass; a new objective flashes there
     instead of a big banner over the middle of the map.
   - Big banners (skill up, level up, quest started) sit centred on the map, below the lane.
   - The ★ favourites button docks in the top bar next to Search and Menu. No other button floats over the map
     (the compass button went with the five tabs: the back button or Tab opens the compass).
   - Bottom-bar names shrink to fit, so long Polish names never spill.
   The rect maths are plain functions so node tests can check them (tests/test_hud2.js). [OURS] */
const HUD2 = (() => {
  const live = typeof document !== "undefined" && typeof window !== "undefined" && typeof MutationObserver !== "undefined";
  const $ = (q) => (live ? document.querySelector(q) : null);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ------------------------------------------------------------ rect maths (pure)
  /* do two boxes ({left, top, right, bottom}) touch, with pad pixels to spare? */
  const hit = (a, b, pad = 0) => !!a && !!b && a.left < b.right + pad && b.left < a.right + pad && a.top < b.bottom + pad && b.top < a.bottom + pad;
  /* the objective line from the tracked quest: {title, where} or null */
  function objLine(q) {
    if (!q || !q.title) return null;
    const title = String(q.title).trim(), where = q.where ? String(q.where).trim() : "";
    return { title, where: where && where !== title ? where : "" };
  }
  /* the font size (px, in half steps) at which a label fits its room; measure(px) gives its width */
  function fitSize(measure, room, px = 10.5, min = 8) { let s = px; while (s > min && measure(s) > room + 0.5) s -= 0.5; return s; }
  /* a short line for the objective flash */
  const short = (t, n = 72) => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };

  // ------------------------------------------------------------ Polish for the few new words
  const PL = { Favourites: "Ulubione", "New objective": "Nowy cel", "Your favourites": "Twoje ulubione", "Current objective": "Obecny cel",
    // the patch note
    "A cleaner screen": "Czystszy ekran",
    "Messages, guard chatter and follower lines now share one spot at the top left, under the compass. Only one person talks at a time; the next one waits their turn instead of piling on top.":
      "Wiadomości, gadanie strażników i słowa towarzyszy mają teraz jedno miejsce: lewy górny róg, pod kompasem. Naraz mówi tylko jedna osoba, następna czeka na swoją kolej, zamiast nakładać się na poprzednią.",
    "Your quest goal is a thin line under the compass. A new goal flashes there instead of a big banner in the middle of the map.":
      "Cel zadania to cienka linia pod kompasem. Nowy cel błyska właśnie tam, a nie jako wielki baner na środku mapy.",
    "Big banners (skill up, level up, new quest) sit in the middle of the map, under the messages, never on top of them.":
      "Duże banery (wzrost umiejętności, nowy poziom, nowe zadanie) są na środku mapy, pod wiadomościami, nigdy na nich.",
    "Health, magicka and stamina fade away when they're full, like in Skyrim. Carry weight only shows when you're getting heavy. Tap the bars to see everything for a moment.":
      "Zdrowie, magia i wytrzymałość znikają, gdy są pełne, jak w Skyrim. Udźwig widać dopiero, gdy robi się ciężko. Dotknij pasków, żeby na chwilę zobaczyć wszystko.",
    "The ★ favourites button moved to the top bar, next to Search and Menu. The round compass button is the only floating button left: it moves up when there's a button under it, and on big screens it sits in the empty corner of the bottom bar.":
      "Przycisk ★ ulubionych jest teraz na górnym pasku, obok Szukaj i Menu. Okrągły przycisk kompasu to jedyny pływający przycisk: przesuwa się w górę, gdy pod nim jest inny przycisk, a na dużych ekranach siedzi w pustym rogu dolnego paska.",
    "The map buttons (zoom, centre, hunt, sneak) are one slim strip now, so the compass has more room.":
      "Przyciski mapy (przybliżenie, środek, polowanie, skradanie) to teraz jeden wąski pasek, więc kompas ma więcej miejsca.",
    'Bottom bar names fit on small phones (no more cut-off "Społeczność").': "Nazwy na dolnym pasku mieszczą się na małych telefonach (koniec z uciętą „Społecznością”)." };
  if (typeof I18N !== "undefined" && I18N.PL) for (const [k, v] of Object.entries(PL)) if (!(k in I18N.PL)) I18N.PL[k] = v;

  // ------------------------------------------------------------ the message lane
  let laneEl = null;
  const held = [];   // speech bubbles waiting their turn
  function lane() {
    if (!live || !document.body) return null;
    if (laneEl && laneEl.isConnected) return laneEl;
    laneEl = document.getElementById("hudlane");
    if (!laneEl) {
      laneEl = document.createElement("div"); laneEl.id = "hudlane";
      laneEl.innerHTML = '<div class="hl-log"></div><div class="hl-say"></div>';
      document.body.appendChild(laneEl);
      new MutationObserver(onSay).observe(laneEl.querySelector(".hl-say"), { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    }
    return laneEl;
  }
  const logHost = () => lane()?.querySelector(".hl-log") || null;
  const sayHost = () => lane()?.querySelector(".hl-say") || null;
  const SAY = (el) => el && el.nodeType === 1 && (el.id === "bark" || el.id === "folbark" || el.classList?.contains("bark") || el.classList?.contains("folbark"));
  const now = () => Date.now();
  /* a bubble was added to the page: show it in the lane, or keep it until the current one is done */
  function adopt(el) {
    const slot = sayHost(); if (!slot) return;
    el.remove = function () { if (now() < +(this.dataset.until || 0)) return; Element.prototype.remove.call(this); };   // the lane owns its lifetime now
    const busy = [...slot.children].some((c) => !c.classList.contains("gone"));
    if (!busy) { el.dataset.until = "0"; slot.appendChild(el); return; }
    el.dataset.until = String(Infinity); Element.prototype.remove.call(el);
    held.push(el); while (held.length > 3) held.shift();
  }
  function release() {
    const slot = sayHost(); if (!slot || !held.length) return;
    if ([...slot.children].some((c) => !c.classList.contains("gone"))) return;
    const el = held.shift(), life = 4600;
    el.classList.remove("gone"); el.dataset.until = String(now() + life);
    slot.appendChild(el);
    setTimeout(() => { el.dataset.until = "0"; el.classList.add("gone"); setTimeout(() => el.remove(), 650); }, life);
  }
  function onSay(ms) {
    for (const m of ms) {
      // a bubble's own timer may try to fade it while the lane still shows it
      if (m.type === "attributes" && m.target.classList?.contains("gone") && now() < +(m.target.dataset.until || 0)) m.target.classList.remove("gone");
    }
    if (ms.some((m) => m.type === "childList" || (m.type === "attributes" && m.target.classList?.contains("gone")))) setTimeout(release, 0);
  }

  // ------------------------------------------------------------ the objective line under the compass
  let objKey = "", flashUntil = 0, flashT = 0, lastObj = null;
  function objEl() {
    const wrap = $("#mapwrap"); if (!wrap) return null;
    let el = document.getElementById("hudobj");
    if (!el || el.parentNode !== wrap) {
      el?.remove();
      el = document.createElement("div"); el.id = "hudobj"; el.className = "hudobj hide"; el.setAttribute("role", "status");
      el.innerHTML = '<i class="ho-d" aria-hidden="true"></i><span class="ho-t"></span>';
      wrap.appendChild(el); objKey = "";
    }
    return el;
  }
  /* called with the tracked quest each time the compass redraws; cheap when nothing changed */
  function objective(q) {
    if (!live) return;
    lastObj = objLine(q);
    if (now() < flashUntil) return;
    const el = objEl(); if (!el) return;
    const key = lastObj ? lastObj.title + "|" + lastObj.where : "";
    if (key === objKey && !el.classList.contains("flash")) return;
    objKey = key; el.classList.remove("flash");
    el.classList.toggle("hide", !lastObj);
    el.title = "Current objective";
    el.querySelector(".ho-t").innerHTML = lastObj ? `<b>${esc(lastObj.title)}</b>${lastObj.where ? `<span class="ho-w">${esc(lastObj.where)}</span>` : ""}` : "";
  }
  /* a new objective: flash it on the line. False when the map isn't on screen (the big banner shows instead). */
  function objFlash(text) {
    if (!live || !text) return false;
    const el = objEl(); if (!el || document.querySelector("#sky, #modal .sheet, .tw") || document.body.classList.contains("tw-char")) return false;
    const r = el.parentNode.getBoundingClientRect();
    if (r.bottom < 60 || r.top > innerHeight - 60) return false;
    el.classList.remove("hide"); el.classList.add("flash");
    // [qa-text] translate the whole line BEFORE it is cut short: a cut line ("…has gone…") no longer matches any Polish
    try { if (typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" && I18N.tr) text = I18N.tr(String(text)) ?? text; } catch (e) { /* English then */ }
    el.querySelector(".ho-t").innerHTML = `<small>New objective</small><b>${esc(short(text))}</b>`;
    flashUntil = now() + 5200; objKey = "";
    clearTimeout(flashT); flashT = setTimeout(() => { flashUntil = 0; objective(lastObj); }, 5300);
    return true;
  }

  // ------------------------------------------------------------ placing the lane, the banners and the compass button
  /* the notch's height (tooltip.js keeps a probe): [perf] read once per window size, not on every placing */
  let safeKey = "", safeVal = 0;
  const safeTop = () => {
    const p = document.querySelector(".tt-probe"), k = p ? innerWidth + "x" + innerHeight : "";
    if (!p || k !== safeKey) { safeVal = p ? parseFloat(getComputedStyle(p).paddingTop) || 0 : 0; safeKey = k; }
    return safeVal;
  };
  const shown = (el) => !!el && el.getClientRects().length > 0 && !el.classList.contains("hide") && getComputedStyle(el).visibility !== "hidden";
  /* [perf] write a style only when it changes: an unchanged lane is not a page change (nocover.js measures again on changes) */
  const put = (el, k, v) => { if (el.style[k] !== v) el.style[k] = v; };
  const flag = (el, c, on) => { if (el.classList.contains(c) !== !!on) el.classList.toggle(c, !!on); };
  function place() {
    const L = lane(); if (!L) return;
    const body = document.body, mw = $("#mapwrap"), st = safeTop();
    let left = 8, top = st + 8, width = Math.min(440, innerWidth * 0.82), onMap = false, m = null;
    const tw = body.classList.contains("tw-on") || body.classList.contains("tw-char");
    if (tw) { const tb = $("#twbar") || $(".tw-top") || null; top = (tb ? tb.getBoundingClientRect().bottom : st + 52) + 6; }
    else if (shown(mw)) {
      m = mw.getBoundingClientRect();
      const ob = $("#hudobj"), comp = $("#compass"), fpt = $("#fpt"), anchor = (shown(ob) ? ob : shown(fpt) ? fpt : comp)?.getBoundingClientRect();   // fptravel.js: under the travel band
      if (anchor && anchor.bottom > st + 4 && m.bottom > anchor.bottom + 120) { left = m.left + 8; top = anchor.bottom + 6; width = Math.max(180, Math.min(440, m.width - 64)); onMap = true;
        if (typeof MAPDOCK !== "undefined") { const dr = MAPDOCK.right(top); if (dr) left = Math.max(left, dr + 12); }   // PC: messages start right of the cards docked at the left (mapdock.js)
        { const mb = mw.querySelector(".mapbtns"), br = shown(mb) ? mb.getBoundingClientRect() : null;   // [fightread] the round buttons can take two columns on the road: stop left of them
          if (br && br.left > left + 180 && br.top < top + 120 && br.bottom > top) width = Math.min(width, br.left - 8 - left); }
      }
      else if (m.right > 0) { left = Math.max(8, m.left + 8); width = Math.max(180, Math.min(440, m.width - 16)); }
    }
    { const lh = $(".ls-head"); if (!tw && shown(lh)) { const r = lh.getBoundingClientRect(); if (r.bottom > top && r.bottom < innerHeight * 0.5) top = r.bottom + 6; } }   // [qa1] a place's scene: messages under its name and line, not over them
    if (typeof SKILLUP !== "undefined") top += SKILLUP.dock({ top, m: onMap || (m && m.right > 0) ? m : null, st, tw }) || 0;   // skillup.js: the skill-up toast takes the top of the lane
    // a window is open (Hold status, a shop...): only the newest message, in the free room above the window (or below it), never over its title
    const sh = tw ? null : typeof OVERLAYS !== "undefined" ? OVERLAYS.sheet() : document.querySelector("#modal .sheet"), inModal = shown(sh);   // overlays.js: a window or a result card
    flag(L, "inmodal", inModal);
    if (inModal) {
      const r = sh.getBoundingClientRect(), up = r.top - st - 8, down = innerHeight - r.bottom - 8;
      left = 8; width = Math.min(440, innerWidth - 16);
      if (up >= 26 || up >= down) { top = st + 4; put(L, "maxHeight", Math.max(26, Math.round(up)) + "px"); }
      else { top = r.bottom + 4; put(L, "maxHeight", Math.round(down) + "px"); }
    } else put(L, "maxHeight", "");
    put(L, "left", Math.round(left) + "px"); put(L, "top", Math.round(top) + "px"); put(L, "width", Math.round(width) + "px");
    flag(L, "onmap", onMap);
    // big banners: centred on the map, below the lane, above the bars
    const pb = typeof NOCOVER === "undefined" ? document.getElementById("pbanners") : null;   // nocover.js places them (and the history button, the Gather prompt)
    if (typeof NOCOVER !== "undefined") NOCOVER.run({ lane: L, m, st, tw, onMap });
    if (pb) {
      if (m && m.bottom > 160 && m.top < innerHeight - 160 && !tw) {
        const lb = L.getBoundingClientRect(), lowest = lb.height > 4 ? lb.bottom + 10 : top;
        const t = Math.min(Math.max(lowest, m.top + m.height * 0.5), m.bottom - 76);
        pb.style.left = Math.round(m.left) + "px"; pb.style.right = "auto"; pb.style.width = Math.round(m.width) + "px"; pb.style.top = Math.round(Math.max(st + 8, t)) + "px";
      } else { pb.style.left = "0px"; pb.style.right = "0px"; pb.style.width = "auto"; pb.style.top = ""; }
    }
  }
  // ------------------------------------------------------------ ★ favourites docks in the top bar
  const STAR = '<svg class="hico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.5 5.4 5.9.7-4.4 4 1.2 5.8L12 16.6l-5.2 2.9 1.2-5.8-4.4-4 5.9-.7z"/></svg>';
  function dockFav() {
    const fb = document.getElementById("favBtn"), top = $(".app .top"), body = document.body;
    const docked = !!fb && !!top && !body.classList.contains("tw-on") && !body.classList.contains("tw-char") && !document.documentElement.classList.contains("a11y-1h");
    flag(body, "fav-docked", docked);
    if (!fb || !top || document.getElementById("favTop")) return;
    // a twin in the top bar that presses the real button (which stays where favwheel.js keeps it, hidden while docked)
    const t = document.createElement("button"); t.id = "favTop"; t.className = "iconbtn tbfav"; t.type = "button";
    t.setAttribute("aria-label", "Favourites wheel"); t.title = "Your favourites";
    t.innerHTML = `${STAR}<small class="ibl" aria-hidden="true">Favourites</small>`;
    t.onclick = (e) => { e.stopPropagation(); document.getElementById("favBtn")?.click(); };
    top.insertBefore(t, top.querySelector("#sndBtn"));
  }

  // ------------------------------------------------------------ bottom-bar names fit their buttons
  function fitTabs() {
    for (const l of document.querySelectorAll("#tabs .tab .mn-l")) {
      l.style.fontSize = "";
      const room = l.clientWidth; if (!room || l.scrollWidth <= room + 0.5) continue;
      const base = parseFloat(getComputedStyle(l).fontSize) || 10;
      l.style.fontSize = fitSize((px) => { l.style.fontSize = px + "px"; return l.scrollWidth; }, room, base, 7.5) + "px";
    }
  }

  // ------------------------------------------------------------ bars: a tap shows the full (faded) ones for a moment
  function peek() {
    const v = document.getElementById("vitals"); if (!v) return;
    v.classList.add("peek"); clearTimeout(peek.t); peek.t = setTimeout(() => v.classList.remove("peek"), 3000);
  }

  // ------------------------------------------------------------ wiring
  let raf = 0, tabsKey = "";
  const soon = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; try { place(); } catch { /* layout only */ } }); };
  function tick() {
    try {
      dockFav();
      const t = document.getElementById("tabs"), k = t ? innerWidth + "|" + t.textContent : "";
      if (k !== tabsKey) { tabsKey = k; fitTabs(); }
      place();
    } catch { /* layout only */ }
  }
  function start() {
    lane();
    new MutationObserver((ms) => {
      for (const m of ms) for (const n of m.addedNodes) if (SAY(n) && n.parentNode === document.body) adopt(n);
      if (ms.some((m) => m.type === "attributes")) { dockFav(); soon(); }
      else if (ms.some((m) => [...m.addedNodes, ...m.removedNodes].some((n) => n.id === "modal"))) soon();   // a window opened or closed: move the messages out of its way
    }).observe(document.body, { childList: true, attributes: true, attributeFilter: ["class"] });
    new MutationObserver(() => dockFav()).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    addEventListener("scroll", soon, { passive: true, capture: true });
    addEventListener("resize", () => { tabsKey = ""; soon(); });
    document.addEventListener("click", (e) => { if (e.target.closest?.("#vitals")) peek(); }, true);
    // [perf] the regular check runs just after a frame is painted, when the page is already laid out (reading boxes
    // right after the fight screen was redrawn made the phone lay it all out an extra time)
    const later = typeof requestAnimationFrame === "function" ? () => requestAnimationFrame(() => setTimeout(tick, 0)) : tick;
    setInterval(later, 700); tick();
  }
  if (live) { if (document.body) start(); else addEventListener("DOMContentLoaded", start); }

  return { hit, objLine, fitSize, short, lane, logHost, objective, objFlash, place, dockFav, fitTabs, PL, get held() { return held.length; } };
})();
