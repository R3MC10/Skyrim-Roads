/* A clearer first hour (onboard.js). [OURS]
   Builds on the opening quest line (first30.js) and the newbie guide (guide.js):
   - ideas(s, ctx): 1-3 "what to do next" ideas picked from the player's real state (road fights near Whiterun while low
     level, a dungeon, the main quest, a horse when rich, a party, rumours, homesteads and world events once they matter).
     They show as rows in the World tab's "What to do next" card; each can be hidden (✕), all can be switched off
     (Settings → Help & tips), and they stop for veterans (level 15+).
   - first-time tips: a small card at the top of the screen the first time something happens (over-encumbered, level-up,
     a dungeon, a party invite, a rumour; no level-up tip while the opening quest walks you through it). One at a time, never blocks a tap elsewhere, with "Don't show tips". A tip
     waits while a window or a result is open (overlays.js ranks them). Seen tips live in the save (s.onb.seen); the two
     switches live in this phone's prefs.
   - the first turn-by-turn fights: no wall of text, but one line at a time pinned to the control it explains, at the
     moment it matters: Attack first, then what the foe does next, then End turn; "guard!" the first time a foe winds
     up a huge blow. Each goes away once you use that control (or tap it), all of them at the result card.
   ui.js calls ONBOARD.mount({...}) once, ONBOARD.rows() inside nextCard(), ONBOARD.settingsHTML()/pref() in Settings. */
const ONBOARD = (() => {
  const T0 = (x) => { try { return typeof I18N !== "undefined" && I18N.t ? I18N.t(String(x || "")) : String(x || ""); } catch (e) { return String(x || ""); } };   // translate quest lines before gluing them
  const VETERAN = 15;            // from this level on: no ideas, no tips (the fight hints still show: turn-by-turn is new for everyone)
  const PREFS_KEY = "rotn_prefs";
  const DOM = typeof document !== "undefined";
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const prefs = () => { try { return JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"); } catch { return {}; } };
  const setPrefRaw = (k, v) => { try { const p = prefs(); p[k] = v; localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch { /* storage blocked */ } };
  const ideasOn = () => prefs().obNext !== false;
  const tipsOn = () => prefs().obTips !== false;
  const st = (s) => { s.onb = s.onb || {}; s.onb.seen = s.onb.seen || {}; s.onb.hid = s.onb.hid || {}; return s.onb; };
  const veteran = (s) => (s.level || 1) >= VETERAN;
  const cleared = (s) => Object.keys(s.cleared || {}).length;
  const foesBeaten = (s) => (s.lt && s.lt.foes) || 0;
  const UL = (s, id) => typeof UNLOCKS === "undefined" || UNLOCKS.open(s, id);   // unlocks.js: no ideas for features that open later
  /* a new hero on an account that already played past a tip skips it (S.acctLv, unlocks.js): the level each tip belongs to */
  const TIP_LV = { level: 2, heavy: 3, dungeon: 3, invite: 3, rumour: 4 };
  const inTutorial = (s) => typeof FIRST30 !== "undefined" && FIRST30.active(s);   // the opening quest line has its own goal card

  // ------------------------------------------------------------------ ideas: what to do next
  /* nearest known place matching test(name), not where you are */
  function nearest(s, ctx, test) {
    const here = ctx.here || [s.x, s.y];
    return Object.keys(WORLD.places).filter((n) => n !== s.location && (!ctx.known || ctx.known(n)) && test(n) && (!WORLD.same || WORLD.same(here, WORLD.places[n])))
      .map((n) => [n, G.pxDist(here, WORLD.places[n])]).sort((a, b) => a[1] - b[1])[0]?.[0] || null;
  }
  const go = (n) => ({ label: "Go", act: "go", attrs: `data-place="${esc(n)}"` });
  const tabBtn = (id, label) => ({ label, act: "uxtab", attrs: `data-id="${id}"` });
  /* every idea that fits right now, best first: {id, ico, title, sub, btn?, pri} */
  function candidates(s, ctx = {}) {
    const out = [], add = (o) => out.push(o);
    const lv = s.level || 1, gold = s.gold || 0, eta = ctx.eta || (() => "");
    const hurt = typeof G.curHealth === "function" && G.curHealth(s) < G.maxHealth(s) * 0.4;
    const moving = !!(s.trip && s.trip.status === "travel");
    if (hurt && !s.dungeon) add({ id: "heal", pri: 100, ico: "", title: "Patch yourself up", sub: "You're badly hurt. Rest at an inn (Area tab) or your own bed, drink a potion, eat cooked food, or cast a healing spell. Health doesn't come back by itself." + (s.location && TOWNS.isTown(s.location) ? "" : " Fights on the road go badly when you start them hurt."), btn: s.location && TOWNS.isTown(s.location) ? tabBtn("town", "Area") : null });
    if (typeof G.overweight === "function" && G.overweight(s)) add({ id: "heavy", pri: 95, ico: "", title: "Lighten your pack", sub: "You're carrying too much, so you walk slowly. Sell loot in a town (Area → General goods) or drop what you don't need.", btn: s.location && TOWNS.isTown(s.location) ? tabBtn("town", "Area") : null });
    // the main quest, when you're tracking something else (the card's first row already shows the tracked quest)
    if ((typeof QUESTS !== "undefined")) {
      const act = QUESTS.active(s), main = act.find((a) => a.id === "main");
      if (main && ctx.quest && ctx.quest !== "main") add({ id: "mainq", pri: 60, ico: "", title: "Follow the main quest", sub: `“${esc(T0(main.st.title))}”: ${esc(T0(main.st.text))}`, btn: { label: "Track", act: "qtrack", attrs: `data-id="main"` } });
    }
    // low level: easy fights on the roads around Whiterun
    if (lv < 5 && foesBeaten(s) < 6 && !moving && !s.dungeon) {
      const hold = (n) => G.holdAt(WORLD.places[n]) === "Whiterun" && /^(city|town|farm|landmark|stone)$/.test(WORLD.places[n][2]);
      const n = nearest(s, ctx, hold);
      if (n) add({ id: "road", pri: 70, ico: "", title: "Win a few road fights near Whiterun", sub: `Walk the roads around Whiterun: wolves, skeevers and bandits there are about your level and give good practice. Try ${esc(n)} (~${eta(n)}).`, btn: go(n) });
    }
    // a dungeon, once you've a level or two
    if (lv >= 3 && !cleared(s) && !s.dungeon && !moving && (typeof DUNGEONS !== "undefined")) {
      const n = nearest(s, ctx, (x) => DUNGEONS.enterable(x) && !(DUNGEONS.refillLeft && DUNGEONS.refillLeft(s, x)) && (typeof UNLOCKS === "undefined" || UNLOCKS.dungeon(s, x).ok));   // unlocks.js: only dungeons open at this level
      if (n) add({ id: "dungeon", pri: 65, ico: "", title: "Try a dungeon", sub: `Dungeons hold the best loot. ${esc(n)} is ~${eta(n)} away. Go room by room; you can leave between rooms.`, btn: go(n) });
    }
    // a horse once you can afford one with change to spare
    const hp = D.HORSE_PRICE || 1000;
    if (!s.horse && gold >= hp + 150 && lv < VETERAN && (typeof HORSES !== "undefined") && UL(s, "horses")) {
      const n = HORSES.nearestStables([s.x, s.y]);
      add({ id: "horse", pri: 55, ico: "", title: "Buy a horse", sub: `You have the ${hp} gold. Riding is much faster and the horse carries things for you. Stables are outside the big cities; ${esc(n)} is closest.`, btn: s.location === n ? tabBtn("town", "Area") : go(n) });
    }
    // play with others
    if (ctx.online && !ctx.party && lv >= 3) add({ id: "party", pri: 45, ico: "⚑", title: "Team up with other players", sub: "Fights are easier together: in a party you travel as one, each plays their own turns, gold is split evenly and loot is voted on. Open  Friends.", btn: tabBtn("social", "Friends") });
    // rumours: once you can handle a detour and you're in a town with an inn
    if (lv >= 4 && (typeof RUMOURS !== "undefined") && !(s.rw && s.rw.seen) && !RUMOURS.leads(s).length && s.location && TOWNS.INNS && TOWNS.INNS[s.location] && !moving)
      add({ id: "rumour", pri: 40, ico: "", title: "Listen for rumours", sub: "Buy a round at the inn (Area tab) and the locals point you at treasure, trouble or a hidden place. Some of it is just gossip.", btn: tabBtn("town", "Area") });
    // world events, once you can survive them
    if (lv >= 8 && (typeof WORLDEV !== "undefined") && UL(s, "worldevents")) {
      const ev = WORLDEV.active()[0];
      if (ev) add({ id: "wev-" + ev.kind, pri: 35, ico: ev.icon || "✶", title: `Join in: ${esc(ev.name)}`, sub: "Everyone in the world works on this together for a while. See the Journal → Misc for what to do.", btn: tabBtn("log", "Journal") });
    }
    // a homestead when you're rich and settled
    if ((typeof HOMESTEAD !== "undefined") && !HOMESTEAD.owned(s).length && (gold >= 4000 || lv >= 12) && UL(s, "housing"))
      add({ id: "homestead", pri: 30, ico: "", title: "Build your own house", sub: "Buy land near Falkreath, Morthal or Dawnstar from the Jarl's steward and build a home stage by stage. A deed costs about 5000 gold.", btn: s.location !== "Falkreath" ? go("Falkreath") : tabBtn("town", "Area") });
    // the next guide step as a fallback
    if ((typeof GUIDE !== "undefined")) { const g = (GUIDE.avail ? GUIDE.avail(s) : GUIDE.STEPS).find((x) => !x[3](s)); if (g) add({ id: "guide-" + g[0], pri: 20, ico: "", title: `Next step: ${esc(g[1])}`, sub: esc(g[2]), btn: { label: "Show me", act: "guidego", attrs: `data-id="${g[0]}"` } }); }
    return out.sort((a, b) => b.pri - a.pri);
  }
  /* 1-3 ideas, or [] when switched off / for veterans / during the opening quest line */
  function ideas(s, ctx = {}) {
    if (!s || !ideasOn() || veteran(s) || inTutorial(s) || s.dungeon) return [];
    const hid = st(s).hid;
    return candidates(s, ctx).filter((c) => !hid[c.id]).slice(0, Math.max(1, Math.min(3, ctx.max ?? 3)));
  }
  /* the rows for ui.js's "What to do next" card (same look as its own rows), plus a footer to switch them off */
  function rows(s, ctx = {}) {
    return ideas(s, ctx).map((c) => `<div class="item nx obrow"><span class="nx-i" aria-hidden="true">${c.ico}</span><div class="t">${c.title}<span>${c.sub}</span></div>${c.btn ? `<button class="btn sm" data-act="${c.btn.act}" ${c.btn.attrs}>${esc(c.btn.label)}</button>` : ""}<button class="obx" data-ob="hide" data-id="${esc(c.id)}" aria-label="Hide this idea">✕</button></div>`);
  }
  const foot = () => `<p class="obfoot sub"><button class="linkbtn" data-ob="off">Turn these ideas off</button> · they come back in  Settings → Help &amp; tips</p>`;

  // ------------------------------------------------------------------ first-time tips
  /* id, applies(s, ctx), title, text (may depend on ctx) */
  const TIPS = [
    ["level", (s) => s.pendingLevels > 0 && (s.level || 1) <= 4 && !inTutorial(s), "Level up!", () => "Open <b>Hero</b>: pick Health, Magicka or Stamina, then spend your perk point on a skill you use. Skills rise by using them.", { btn: ["hero", "Open Hero"] }],
    ["heavy", (s) => typeof G.overweight === "function" && G.overweight(s), "Too heavy", () => "You're carrying more than you can, so you walk slowly. Sell loot in a town, keep things in a house chest, or let a horse or follower carry them."],
    ["dungeon", (s) => !!s.dungeon && !cleared(s), "Your first dungeon", () => "Go room by room. Each room may hold foes, a trap or loot; you can leave between rooms and come back later. The boss and the best chest wait at the end."],
    ["invite", (s, c) => c.invites > 0, "A party invite", () => (typeof INVITES !== "undefined" ? "Someone wants you in their party. Tap Accept on the card at the top to join, or Decline. The leader picks where to go and you travel together; gold is split evenly." : "Someone wants you in their party. Open \uE106 <b>Friends → Party</b> to join. The leader picks where to go and you travel together; gold is split evenly."), { btn: ["social", "Friends"] }],
    ["rumour", (s) => (typeof RUMOURS !== "undefined") && RUMOURS.leads(s).length > 0, "You've got a lead", () => "Rumours are marked on your map and listed in the Journal → Misc. Go there to see if it's true: some are just gossip."],
  ];
  let bound = null, shown = null, timer = null, hTimer = null;
  function ctxNow() {
    const b = bound || {};
    return { fightOpen: (typeof TB !== "undefined") && TB.open, party: !!(b.party && b.party()), invites: (b.invites && b.invites().length) || 0 };
  }
  /* which tip to show now (or null) */
  function pickTip(s, c = ctxNow()) {
    if (!s || !tipsOn()) return null;
    const seen = st(s).seen;
    for (const [id, ok, title, text, o = {}] of TIPS) {
      if (seen[id] || (veteran(s) && !o.any) || ((s.acctLv || 0) > (TIP_LV[id] || 99) && !o.any)) continue;
      if (c.fightOpen) continue;                                 // nothing over a fight (its hints are pinned to the controls)
      try { if (ok(s, c)) return { id, title, text: text(s, c), btn: o.btn || null }; } catch { /* a module isn't loaded */ }
    }
    return null;
  }
  function markSeen(s, id) { st(s).seen[id] = 1; }
  const zoom = () => (typeof FITCANVAS !== "undefined" ? FITCANVAS.zoom() : 1);   // zoomed page (PC, bigger text): screen px → page px
  const OV = () => (typeof OVERLAYS !== "undefined" ? OVERLAYS : null);
  /* a window or a result is on screen: tips wait (overlays.js) */
  const held = () => { const o = OV(); return !!o && o.level() >= o.LEVEL.decision; };
  function render(tip) {
    let el = document.getElementById("obtip");
    if (!tip) { if (el) el.remove(); shown = null; return; }
    if (!el) { el = document.createElement("div"); el.id = "obtip"; el.setAttribute("role", "status"); el.addEventListener("click", onTipClick); document.body.appendChild(el); }
    el.className = "obtip";
    el.innerHTML = `<div class="obtip-h"><b> ${esc(tip.title)}</b><button class="obx" data-obt="ok" aria-label="Close tip">✕</button></div><p>${typeof I18N !== "undefined" && I18N.t ? I18N.t(tip.text) : tip.text}</p>
      <div class="obtip-b">${tip.btn ? `<button class="btn sm pri" data-obt="go" data-id="${tip.btn[0]}">${esc(tip.btn[1])}</button>` : ""}<button class="btn sm" data-obt="ok">Got it</button><button class="linkbtn" data-obt="off">Don't show tips</button></div>`;
    shown = tip.id;
    place();
  }
  /* just under the top bar, so Menu and Friends stay tappable */
  function place() {
    const el = document.getElementById("obtip"); if (!el) return;
    if (shown === "invite" && typeof INVITES !== "undefined") { el.style.top = "auto"; el.style.bottom = "calc(84px + env(safe-area-inset-bottom))"; return; }   // the invite card sits on top: keep clear of it
    const bar = document.querySelector("#dun .hd") || document.querySelector("#app .top"), b = bar ? bar.getBoundingClientRect().bottom / zoom() : 0;
    const y0 = Math.max(10, Math.min(b + 6, innerHeight * 0.3));
    el.style.top = y0 + "px"; el.style.bottom = "auto";
    /* [notify-2] never on top of the dungeon's route buttons: slide below the strip, or wait (hidden) until it's clear */
    const z = zoom(), r = el.getBoundingClientRect(), bl = [...document.querySelectorAll("#dun .dstrip")]
      .map((e) => e.getBoundingClientRect()).filter((q) => q.height > 0).map((q) => ({ left: q.left / z, right: q.right / z, top: q.top / z, bottom: q.bottom / z }));
    const y = clearTop(y0, r.height / z, r.left / z, r.right / z, bl, innerHeight / z * 0.8);
    el.classList.toggle("obwait", y < 0);
    if (y >= 0) el.style.top = y + "px";
  }
  /* the first top at or below y0 where a box h tall (x0..x1) touches none of the blockers and ends above maxY; -1 if none. Pure. */
  function clearTop(y0, h, x0, x1, blockers, maxY) {
    const hit = (y) => blockers.some((b) => x0 < b.right && b.left < x1 && y < b.bottom && b.top < y + h);
    for (const y of [y0, ...blockers.map((b) => b.bottom + 6).filter((v) => v > y0).sort((a, b) => a - b)])
      if (!hit(y) && y + h <= maxY) return y;
    return -1;
  }
  function onTipClick(e) {
    const b = e.target.closest("[data-obt]"); if (!b || !bound) return;
    const s = bound.S(); if (!s) return;
    const k = b.dataset.obt;
    if (shown) markSeen(s, shown);
    if (k === "off") { setPrefRaw("obTips", false); bound.toast?.("Tips are off. Switch them back on in  Settings → Help & tips."); }
    if (k === "go" && bound.click) { const x = document.createElement("button"); x.dataset.act = "uxtab"; x.dataset.id = b.dataset.id; try { bound.click({ target: x }); } catch { /* ignore */ } }
    bound.persist?.();
    render(null);
  }
  function tick() {
    if (!bound) return;
    const s = bound.S(); if (!s) return;
    if (shown) {                                                   // keep the shown one until it's dismissed, unless it no longer makes sense
      const def = TIPS.find((x) => x[0] === shown);
      const cx = ctxNow();
      let still = true; try { still = !def || def[1](s, cx); } catch { /* keep it */ }
      if (cx.fightOpen) render(null);                              // a fight started: put it away, it comes back later
      else if (!still) { if (!held()) markSeen(s, shown); render(null); bound.persist?.(); }   // the moment has passed (you set off...); one held under a window was never read
      else if (!tipsOn()) render(null);
      else place();
      return;
    }
    if (held()) return;                                            // a window or a result is open: the next tip waits for it
    const tip = pickTip(s);
    if (tip) render(tip);
  }

  // ------------------------------------------------------------------ fight hints: one line pinned to the control it explains
  /* id, the control (first one on screen), the side of it, the line. One at a time, in the first turn-by-turn fights,
     until each is learnt: Attack, what the foe does next, End turn, and guard when a foe first winds up a big blow. */
  const HINTS = [
    ["attack", '#tbf [data-tba="attack"]|#tbf [data-tba="end"]', "above", "Tap Attack to hit. You get 3 AP each turn."],
    ["intent", "#tbf .tbints|#tbf .tbu.foe", "below", "This is what your foe does next. Plan around it."],
    ["guard", '#tbf [data-tba="bash"]|#tbf [data-tba="block"]|#tbf [data-tba="end"]', "above", "A huge blow is coming! Bash or guard now, or end your turn: unused AP guard."],
    ["end", '#tbf [data-tba="end"]', "above", "Done? End turn. AP you don't spend become guard."],
  ];
  const HKEY = (id) => "tbf-" + id;
  let hmem = { turns: 0, wasMine: false, endShown: false, intShown: false, guardShown: false };
  /* pure: which hint shows now (one at most). seen = s.onb.seen; f = {open, done, mine, acts, result, windup, ints} */
  function hintsFor(seen, f) {
    if (!f || !f.open || f.done || f.result || seen.tbfight) return [];   // seen.tbfight: the old big fight tip, or every hint, was read already
    if (!f.mine) return [];
    const need = (id) => !seen[HKEY(id)];
    if (f.windup && need("guard") && (f.acts > 0 || !need("attack"))) return ["guard"];   // the moment it matters most (after the very first Attack)
    if (f.acts === 0 && need("attack")) return ["attack"];
    if (f.acts > 0 && f.ints !== false && need("intent")) return ["intent"];
    if (f.acts > 0 && !need("attack") && !need("intent") && need("end")) return ["end"];
    return [];
  }
  /* mark one hint used; all of them used = the fight lesson is learnt */
  function useHint(s, id) {
    const seen = st(s).seen; if (seen[HKEY(id)]) return false;
    seen[HKEY(id)] = 1;
    if (HINTS.every(([h]) => seen[HKEY(h)])) seen.tbfight = 1;
    return true;
  }
  function hintState() {
    const B = typeof TB !== "undefined" ? TB : null, sess = B && B.open ? B.session : null, o = OV();
    const k = sess && sess.f && sess.f.kit;
    // your turn: End turn is on screen, or one of your move groups (Magic, Items) is open in its place
    const open = !!sess, done = !!(sess && sess.done), mine = !!document.querySelector('#tbf [data-tba="end"], #tbf .tbmenu');
    return { open, done, mine, acts: sess ? sess.myActs || 0 : 0,
      // [perf] the overlay check reads styles: only asked when a hint could show at all
      result: open && !done && mine ? !!document.querySelector("#tbf .tbdone") || !!(o && o.level() >= o.LEVEL.result) : false,
      windup: !!(k && (k.windup || (k.plan || []).some((p) => p.id === "land"))), ints: !!document.querySelector("#tbf .tbints") };
  }
  function hintTick(s) {
    if (!DOM) return;
    if (st(s).seen.tbfight || !tipsOn()) { drawHints([]); return; }   // [perf] every hint learnt (or tips off): nothing to watch
    if (document.querySelector(".tbtime")) { drawHints([]); return; }   // a timing ring is up (minigame.js): no tip on top of it, it would eat the tap
    const f = hintState();
    let ch = false;
    if (f.open && f.mine && f.acts > 0 && document.querySelector('#fhints [data-h="attack"]')) ch = useHint(s, "attack") || ch;   // a move made: Attack is learnt
    if (hmem.guardShown && !f.windup) { hmem.guardShown = false; ch = useHint(s, "guard") || ch; }   // the big blow came (or was broken)
    if (f.open && f.mine !== hmem.wasMine) {                       // a turn of yours ended with a line up
      if (!f.mine && hmem.intShown) { hmem.intShown = false; ch = useHint(s, "intent") || ch; }
      if (!f.mine && hmem.endShown) { hmem.turns++; hmem.endShown = false; if (hmem.turns >= 2) ch = useHint(s, "end") || ch; }
      hmem.wasMine = f.mine;
    }
    if (!f.open) hmem = { turns: 0, wasMine: false, endShown: false, intShown: false, guardShown: false };
    if (ch) bound.persist?.();
    drawHints(tipsOn() ? hintsFor(st(s).seen, f) : []);
  }
  const FZ = () => (typeof FIGHTZONES !== "undefined" ? FIGHTZONES : null);
  function drawHints(ids) {
    let box = document.getElementById("fhints");
    if (ids.length > 1 && FZ() && FZ().short()) ids = ids.slice(0, 1);   // [fightscreen] a short phone: one tip at a time, so the battlefield keeps its room
    if (!ids.length) { if (box) { box.remove(); FZ()?.relayout(); } return; }
    if (!box) { box = document.createElement("div"); box.id = "fhints"; box.setAttribute("role", "status"); box.addEventListener("click", onHintClick); document.body.appendChild(box); }
    const key = ids.join(","), changed = box.dataset.k !== key;
    if (changed) {
      box.dataset.k = key;
      box.innerHTML = ids.map((id) => { const h = HINTS.find((x) => x[0] === id); return `<div class="fhint ${h[2]}" data-h="${id}"><span>${esc(h[3])}</span><i class="fh-ar" aria-hidden="true"></i></div>`; }).join("");
    }
    /* [perf] the lines are placed again only when the set of lines changes, the window does, or the control a line
       points at is a new button (the fight screen was drawn again), moved or changed size, or something the lines keep
       clear of moved: a few box reads a tick, done just after a frame is painted (when they cost next to nothing) */
    if (changed && FZ()) FZ().relayout();   // [fightscreen] the fight screen keeps a band for them (fightzones.js)
    const sig = () => `${innerWidth}x${innerHeight}|${key}|${ids.map(targetSig).join(";")}|${blockSig()}`;
    if (changed || sig() !== hmem.pSig) { placeHints(); hmem.pSig = sig(); }   // (taken after placing: the lines' band may have moved things)
    if (ids.includes("end")) hmem.endShown = true;
    if (ids.includes("intent")) hmem.intShown = true;
    if (ids.includes("guard")) hmem.guardShown = true;
  }
  /* the control a hint points at (the first of its choices on screen), or null */
  const target = (h) => (h ? h[1].split("|").map((q) => document.querySelector(q)).find((x) => x && x.getClientRects().length) || null : null);
  const tIds = new WeakMap(); let tN = 0;
  /* which button a hint points at and where it is, as text: a change means the line moves */
  function targetSig(id) {
    const a = target(HINTS.find((x) => x[0] === id)); if (!a) return "-";
    if (!tIds.has(a)) tIds.set(a, ++tN);
    const r = a.getBoundingClientRect();
    return `${tIds.get(a)}@${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}`;
  }
  /* what a line keeps clear of (bars, foe cards, the log, the dock) and where those are: a change moves the lines too */
  const BLOCK = "#tbf .tbtop, #tbf .tblog:not([hidden]), #tbf .tbu, #tbf .tbdock, #tbf .tballies, #tbf .bfwrap, #tbf .rowfield";   // .rowfield: the foes' front/back rows (foefield.js; on a PC under the foe's card)
  const blockSig = () => [...document.querySelectorAll(BLOCK)].map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}`; }).join(" ");
  /* pure: slide a w×h box from y (up for "above", down for "below") until it touches none of the blockers */
  function freeY(x, y, w, h, dir, blockers, minY = 4, maxY = 1e5) {
    const hit = (b) => x < b.right + 4 && b.left < x + w + 4 && y < b.bottom + 4 && b.top < y + h + 4;
    for (let i = 0; i < 12; i++) {
      const b = blockers.find(hit); if (!b) break;
      y = dir === "above" ? b.top - 8 - h : b.bottom + 8;
    }
    return Math.max(minY, Math.min(maxY - h, y));
  }
  /* pin each line next to its control, over the picture: never on top of a button, the bars, the foe card or the log.
     A line whose control isn't on screen hides. */
  function placeHints() {
    const box = document.getElementById("fhints"); if (!box) return;
    const z = zoom(), W = innerWidth / z, H = innerHeight / z;
    const sc = (r) => ({ left: r.left / z, top: r.top / z, right: r.right / z, bottom: r.bottom / z });
    const blockers = [...document.querySelectorAll(BLOCK)]
      .filter((e) => e.getClientRects().length).map((e) => sc(e.getBoundingClientRect())).filter((r) => r.right > r.left);
    const dock = document.querySelector("#tbf .tbdock"), dockTop = dock && dock.getClientRects().length ? dock.getBoundingClientRect().top / z : H;
    // [fightscreen] on the zoned fight screen each tip has its own band: under the turn order, or just above the dock, never on the battlefield
    const ZB = FZ() ? FZ().bands() : null;
    let zTop = ZB ? ZB.top[0] / z : 0, zBot = ZB ? ZB.bot[1] / z : 0;
    for (const el of box.querySelectorAll(".fhint")) {
      const h = HINTS.find((x) => x[0] === el.dataset.h), a = target(h);
      const r = a ? sc(a.getBoundingClientRect()) : null;
      if (!r || r.right <= r.left) { el.hidden = true; continue; }
      el.hidden = false;
      el.style.maxWidth = Math.min(320, W - 16) + "px";
      const ew = el.offsetWidth || 240, eh = el.offsetHeight || 40, cx = (r.left + r.right) / 2;
      const left = Math.max(8, Math.min(W - ew - 8, cx - ew / 2));
      let y;
      if (ZB && h[2] === "below") { y = zTop + 4; zTop += eh + 8; }
      else if (ZB) { zBot -= eh + 8; y = zBot; }
      // [first30] a band spot that lands on a card (the PC foe card top-right, your health ring bottom-left) slides clear of it
      if (ZB && blockers.some((b) => left < b.right && b.left < left + ew && y < b.bottom && b.top < y + eh))
        y = freeY(left, y, ew, eh, h[2], blockers, 4, h[2] === "below" ? dockTop - 4 : H);
      if (!ZB) y = h[2] === "below" ? freeY(left, r.bottom + 8, ew, eh, "below", blockers, 4, dockTop - 4)
        : freeY(left, Math.min(r.top, dockTop) - 8 - eh, ew, eh, "above", blockers, 4, H);
      el.style.left = Math.round(left) + "px"; el.style.top = Math.round(y) + "px"; el.style.bottom = "auto";
      el.style.setProperty("--ax", Math.round(Math.max(14, Math.min(ew - 14, cx - left))) + "px");
      blockers.push({ left, top: y, right: left + ew, bottom: y + eh });   // the next line keeps clear of this one
    }
  }
  function onHintClick(e) {
    const h = e.target.closest(".fhint"); if (!h || !bound) return;
    const s = bound.S(); if (!s) return;
    useHint(s, h.dataset.h); bound.persist?.();
    h.remove(); FZ()?.relayout();
  }
  /* pressing End turn is using it */
  function onFightClick(e) {
    if (!bound || !e.target.closest?.('#tbf [data-tba="end"]') || !document.querySelector('#fhints [data-h="end"]')) return;
    const s = bound.S(); if (s && useHint(s, "end")) bound.persist?.();
  }
  /* ui.js: once, at the start of the game */
  function mount(b) {
    bound = b;
    if (!DOM) return;
    const side = document.getElementById("side");
    if (side) side.addEventListener("click", onPanelClick);
    clearInterval(timer); timer = setInterval(tick, 1000);
    const hint = () => { try { const s = bound.S(); if (s && typeof TB !== "undefined" && TB.open) hintTick(s); else drawHints([]); } catch { /* layout only */ } };
    // fight hints follow their controls closely; [perf] checked just after a frame is painted, when the boxes are ready
    clearInterval(hTimer); hTimer = setInterval(() => { if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => setTimeout(hint, 0)); else hint(); }, 250);
    document.addEventListener("click", onFightClick, true);
  }
  function onPanelClick(e) {
    const b = e.target.closest("[data-ob]"); if (!b || !bound) return;
    const s = bound.S(); if (!s) return;
    if (b.dataset.ob === "hide") { st(s).hid[b.dataset.id] = 1; bound.toast?.("Hidden. More ideas show up as you play."); }
    if (b.dataset.ob === "off") { setPrefRaw("obNext", false); bound.toast?.("Ideas are off. Switch them back on in  Settings → Help & tips."); }
    bound.persist?.(); bound.renderPanel?.(true);
  }

  // ------------------------------------------------------------------ settings
  function settingsHTML(seg) {
    return `<h3>Help &amp; tips</h3><div class="setrow"><span>Ideas on Travel</span>${seg("obNext", [[true, "On"], [false, "Off"]], ideasOn())}</div>
      <div class="setrow"><span>First-time tips</span>${seg("obTips", [[true, "On"], [false, "Off"]], tipsOn())}</div>`;
  }
  /* returns true when it handled the setting */
  function pref(k, v) {
    if (k !== "obNext" && k !== "obTips") return false;
    setPrefRaw(k, v === true || v === "true");
    if (k === "obTips" && !tipsOn() && DOM) render(null);
    return true;
  }

  return { VETERAN, TIPS, HINTS, hintsFor, freeY, clearTop, candidates, ideas, rows, foot, pickTip, markSeen, mount, tick, settingsHTML, pref, ideasOn, tipsOn, veteran };
})();
