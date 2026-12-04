/* mg_wild.js: hunting and fishing on the shared mini-game core (mgcore.js). [OURS] [mgacts]
   Owner (3 Dec 2026): not timed, mechanical, unique on phone and PC, AAA. Part 4 of the mini-game rework.
     STALK (huntgame.js opens it, then the bow game from part 1 for the shot)
       A hunter's sketch map of the ground between you and the animal: bushes and long grass hide you, rocks and trees
       block its view (and your shot). The wind's arrow shows where your scent goes: keep the animal UPWIND of you.
       Above the animal its next moves are drawn: grazing (head down) or looking up. Every move is one step and the
       animal gets one look per step, so it's a puzzle of positions, not a race: move behind cover while it looks,
       cross the open while it grazes, wait (tap yourself) when you must. Get inside the ring of bow range with a clear
       line and press Draw. Its alarm only grows from what you did; it bolts at full alarm.
       Phone: drag your marker (a step is as long as the dashed ring). PC: click where to step (or W A S D + Q E Z C for
       a short step), Space waits, F draws.
       The shot is the bow game (mg_fight.js) with the real painting of the animal and the clearing: the closer you got,
       the less the arrow drops; the board's wind becomes the shot's wind. A Perfect shot is a clean heart shot, Good
       wounds it (you may track it down), a miss sends it running (HUNTGAME.outcome / settle, as before).
     FISH (fishing.js opens it)
       Read the water: a rising ring, the edge of the weed, the slack behind a rock, the dark of a deep pool (rare fish).
       Cast with aim: in a river land a little UPSTREAM of the spot so the current carries the lure onto it; on a lake
       land just beyond it and draw it back; at sea right on the swell. The wind pushes a long cast sideways.
       Phone: pull back like a slingshot and let go. PC: aim with the mouse, click to cast.
       Then play the line, round by round. The fish shows what it is about to do (run left, right, away, or rest; the
       ripples say how hard). Set the rod against the run and decide how much line to take back (crank turns), then
       pull: the tension needle moves by the rules of the line, not by your reflexes. Over the top snaps the line, too
       slack for long and it throws the hook. Tired fish come in.
       Phone: drag the rod tip along its arc, wind the crank by circling it (each full turn = one turn), tap Pull.
       PC: A / D (or the mouse) for the rod, the wheel or W / S for turns, Space pulls.
   Perks keep their ids with real effects: Stalker (huntstalk) and Sneak slow the alarm; Wind Reader (huntwind) halves
   your scent on the wind and the shot's drift, huntsway steadies the bow; Clean Kill (huntvital) widens the heart shot;
   Angler (fishband / fishtire) widens the safe band and tires fish; Line Sense (fishbite / fishslack) sharpens the
   tension preview and lets a slack line ride a round longer; Deep Waters (fishrare) as before.
   Balance: tests/test_mg_acts.js plays the model hunter / angler (skill 0.5) and keeps kills and catches near today's. */
const MGWILD = (() => {
  if (typeof MGCORE === "undefined") return {};
  const C = MGCORE, { fromError, clamp, angDiff, angOf, dist, gauss } = C;
  const R1 = (v) => (+v).toFixed(1);
  const tr = C.tr, esc = C.esc;
  const polar = (cx, cy, r, a) => [cx + Math.cos((a * Math.PI) / 180) * r, cy + Math.sin((a * Math.PI) / 180) * r];
  const segDist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let t = L ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  const addBtn = (api, label, fn, cls) => (typeof MGGATHER !== "undefined" && MGGATHER.addBtn ? MGGATHER.addBtn(api, label, fn, cls) : null);
  const url = (k) => { try { return typeof ASSETS !== "undefined" && ASSETS.url ? ASSETS.url(k) || "" : ""; } catch (e) { return ""; } };

  // ================================================================== STALK
  const TUNE = { look: 0.5, graze: 0.075, scent: 0.16, rest: 0.07, step: 15, range: { arrow: 36, bolt: 40 }, near: 9 };
  const COVER = { bush: { r: 6.5, hide: 1, block: 1 }, grass: { r: 8, hide: 0.55, block: 0 }, rock: { r: 5, hide: 0, block: 1 }, tree: { r: 3.6, hide: 0, block: 1, crown: 9 } };
  /* the ground: pure, from ctx.rnd (the hunt's shared seed) */
  function board(ctx) {
    const { g, rnd } = ctx;
    const A = [120 + rnd() * 26, 20 + rnd() * 22], Y = [12 + rnd() * 16, 80 + rnd() * 10];
    const wind = { ang: rnd() * 360, str: clamp(g.windStr ?? Math.floor(rnd() * 4), 0, 3) };
    const covers = [], kinds = ["bush", "bush", "grass", "grass", "rock", "tree", "bush", "rock", "grass", "tree"];
    for (let i = 0, tries = 0; covers.length < 9 && tries < 200; tries++) {
      const t = rnd(), p = [Y[0] + (A[0] - Y[0]) * t + (rnd() - 0.5) * 70, Y[1] + (A[1] - Y[1]) * t + (rnd() - 0.5) * 50];
      if (p[0] < 6 || p[0] > 154 || p[1] < 8 || p[1] > 94) continue;
      const k = kinds[i % kinds.length], r = COVER[k].r;
      if (dist(p, A) < 15 + r || dist(p, Y) < 8 + r || covers.some((c) => dist(c.p, p) < c.r + r + 3)) continue;
      covers.push({ k, p, r }); i++;
    }
    // what the animal does each step: graze 2-4, then look once (the pattern is shown, three steps ahead)
    const sched = []; while (sched.length < 60) { const n = 2 + Math.floor(rnd() * 3); for (let i = 0; i < n; i++) sched.push(0); sched.push(1); }
    const range = TUNE.range[g.kind === "bolt" ? "bolt" : "arrow"];
    return { A, Y, wind, covers, sched, range, sk: (g.skittish || 1) * Math.max(0.45, 1 - (g.sneak || 15) / 220) / (1 + (g.stalk || 0)), windK: 1 - (g.windK || 0), vb: [0, 0, 160, 100], ahead: g.ahead || 3 };
  }
  /* is p hidden from the animal? 1 = fully, 0 = in the open */
  function hidden(pz, p) {
    let h = 0;
    for (const c of pz.covers) {
      const K = COVER[c.k];
      if (dist(p, c.p) <= c.r) h = Math.max(h, K.hide || (K.block ? 0.8 : 0));
      if (K.block && segDist(c.p, p, pz.A) < c.r * 0.9 && dist(p, c.p) < c.r + 14) h = Math.max(h, 1);   // tucked in behind it
    }
    return h;
  }
  /* can you shoot from p? (in range, nothing solid in the way, not right on top of it) */
  function canShoot(pz, p) {
    const d = dist(p, pz.A); if (d > pz.range || d < TUNE.near) return false;
    return !pz.covers.some((c) => (c.k === "rock" || c.k === "tree") && segDist(c.p, p, pz.A) < c.r * 0.8 && dist(c.p, p) > c.r);
  }
  /* is the wind carrying your scent to it? 0..1 */
  function scentOn(pz, p) {
    if (!pz.wind.str) return 0;
    const off = angDiff(pz.wind.ang, angOf(pz.A[0] - p[0], pz.A[1] - p[1]));
    return off >= 70 ? 0 : (1 - off / 70) * (pz.wind.str / 3) * pz.windK;
  }
  /* one step from a to b (or a wait when b is null) at step n: how much alarm it adds */
  function stepAlarm(pz, a, b, n) {
    const look = pz.sched[n % pz.sched.length] === 1;
    const to = b || a, k = 1 + Math.max(0, 50 - dist(to, pz.A)) / 40;
    let add = 0;
    if (b) {
      let open = 0; for (let i = 1; i <= 6; i++) open += 1 - hidden(pz, [a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6]);
      open /= 6; add += pz.sk * k * (look ? TUNE.look : TUNE.graze) * open;
    } else if (look) add += pz.sk * k * 0.04 * (1 - hidden(pz, a));
    add += pz.sk * k * TUNE.scent * scentOn(pz, to);
    if (!b && !scentOn(pz, a)) add -= TUNE.rest;
    return add;
  }
  /* play the moves through: { alarm, bolted, at, n, walked } */
  function replay(pz, ans) {
    let at = pz.Y.slice(), alarm = 0, n = 0, walked = 0, bolted = false;
    for (const m of (ans && ans.moves) || []) {
      let b = m === "w" ? null : m;
      if (b) { const d = dist(at, b); if (d > TUNE.step) b = polar(at[0], at[1], TUNE.step, angOf(b[0] - at[0], b[1] - at[1])); b = [clamp(b[0], 2, 158), clamp(b[1], 2, 98)]; walked += dist(at, b); }
      alarm = Math.max(0, alarm + stepAlarm(pz, at, b, n)); if (b) at = b; n++;
      if (dist(at, pz.A) < TUNE.near) alarm = 1;
      if (alarm >= 1) { bolted = true; break; }
    }
    return { alarm: Math.min(1, alarm), bolted, at, n, walked, ready: !bolted && canShoot(pz, at) };
  }
  const stalk = C.define({
    id: "stalk",
    tip: "Keep it upwind, move while it grazes, hide while it looks. Get in range with a clear shot",
    tipPC: "Click where to step (or a direction key), Space waits, F draws the bow",
    setup: (ctx) => board(ctx),
    /* answer: { moves: [[x, y] | "w", ...], shot: true } */
    score(pz, ans) { const r = replay(pz, ans); const s = r.bolted || !ans.shot || !r.ready ? 0.1 : clamp(1 - r.alarm * 0.75); return { score: s, parts: r }; },
    /* a model hunter: plans a route through cover (cheapest by exposure and scent), then walks it, waiting while the
       animal looks when the next step is in the open. Lower skill misreads the looks and the wind more often. */
    sim(pz, skill, rnd) {
      const k = 1.1 - skill, noseless = rnd() < 0.5 * k, sloppy = 0.35 + 0.65 * (1 - k);
      const nodes = []; for (let x = 4; x <= 156; x += 8) for (let y = 4; y <= 96; y += 8) nodes.push([x, y]);
      nodes.push(pz.Y.slice());
      const start = nodes.length - 1, D = new Array(nodes.length).fill(Infinity), P = new Array(nodes.length).fill(-1), done = new Array(nodes.length).fill(false);
      const open = (a, b) => { let o = 0; for (let i = 1; i <= 3; i++) o += 1 - hidden(pz, [a[0] + (b[0] - a[0]) * i / 3, a[1] + (b[1] - a[1]) * i / 3]); return o / 3; };
      D[start] = 0; let goal = -1;
      for (;;) {
        let u = -1, m = Infinity; for (let i = 0; i < nodes.length; i++) if (!done[i] && D[i] < m) { m = D[i]; u = i; }
        if (u < 0) break; done[u] = true;
        if (canShoot(pz, nodes[u]) && dist(nodes[u], pz.A) < pz.range - 2) { goal = u; break; }
        for (let v = 0; v < nodes.length; v++) {
          if (done[v]) continue; const d = dist(nodes[u], nodes[v]); if (d > TUNE.step || d < 1) continue;
          if (dist(nodes[v], pz.A) < TUNE.near + 3) continue;
          const c = 1 + 7 * sloppy * open(nodes[u], nodes[v]) + (noseless ? 0 : 10 * scentOn(pz, nodes[v])) + gauss(rnd) * 0.6 * k;
          if (D[u] + Math.max(0.2, c) < D[v]) { D[v] = D[u] + Math.max(0.2, c); P[v] = u; }
        }
      }
      const route = []; for (let v = goal; v >= 0 && v !== start; v = P[v]) route.unshift(nodes[v]);
      const moves = []; let at = pz.Y.slice(), alarm = 0, n = 0;
      for (let i = 0; i < route.length && n < 40; n++) {
        const b = route[i], look = pz.sched[n % pz.sched.length] === 1, blind = rnd() < 0.55 * k;
        const wait = look && !blind && open(at, b) > 0.25;
        const mv = wait ? null : b;
        moves.push(mv ? [+R1(mv[0]), +R1(mv[1])] : "w");
        alarm = Math.max(0, alarm + stepAlarm(pz, at, mv, n)); if (mv) { at = mv; i++; }
        if (alarm >= 1) break;
      }
      return { moves, shot: true };
    },
    demo(pz, pc) { const c = pz.covers.slice().sort((a, b) => dist(a.p, pz.Y) - dist(b.p, pz.Y))[0], to = c ? polar(pz.Y[0], pz.Y[1], Math.min(TUNE.step, dist(pz.Y, c.p)), angOf(c.p[0] - pz.Y[0], c.p[1] - pz.Y[1])) : [pz.Y[0] + 12, pz.Y[1] - 6]; return pc ? { taps: [to], keys: ["LMB", "Space", "F"], line: "Click to step into cover; Space waits while it looks" } : { strokes: [[pz.Y, to]], line: "Drag yourself into cover while it grazes" }; },
    view: (api, pz) => stalkView(api, pz, false),
    viewPC: (api, pz) => stalkView(api, pz, true),
  });
  const COVER_ART = {
    bush: (c) => `<g class="mgw-bush">${[0, 72, 144, 216, 288].map((a) => { const p = polar(c.p[0], c.p[1], c.r * 0.45, a); return `<circle cx="${R1(p[0])}" cy="${R1(p[1])}" r="${R1(c.r * 0.62)}"/>`; }).join("")}</g>`,
    grass: (c) => `<g class="mgw-grass">${Array.from({ length: 9 }, (_, i) => { const x = c.p[0] - c.r + (i * c.r * 2) / 8, y = c.p[1] + Math.sin(i * 1.7) * c.r * 0.35; return `<path d="M${R1(x)} ${R1(y + 3)}l${R1(-1 + (i % 3))} -6"/>`; }).join("")}<ellipse class="mgw-gpatch" cx="${R1(c.p[0])}" cy="${R1(c.p[1])}" rx="${R1(c.r)}" ry="${R1(c.r * 0.7)}"/></g>`,
    rock: (c) => `<path class="mgw-rock" d="M${R1(c.p[0] - c.r)} ${R1(c.p[1] + c.r * 0.5)}L${R1(c.p[0] - c.r * 0.6)} ${R1(c.p[1] - c.r * 0.7)}L${R1(c.p[0] + c.r * 0.3)} ${R1(c.p[1] - c.r)}L${R1(c.p[0] + c.r)} ${R1(c.p[1] - c.r * 0.1)}L${R1(c.p[0] + c.r * 0.8)} ${R1(c.p[1] + c.r * 0.7)}Z"/>`,
    tree: (c) => `<g class="mgw-tree"><circle class="crown" cx="${R1(c.p[0])}" cy="${R1(c.p[1])}" r="${COVER.tree.crown}"/><circle class="trunk" cx="${R1(c.p[0])}" cy="${R1(c.p[1])}" r="${R1(c.r * 0.6)}"/></g>`,
  };
  function stalkView(api, pz, pc) {
    const moves = []; let at = pz.Y.slice(), n = 0, alarm = 0, over = false;
    const wa = pz.wind.ang, wl = 6 + pz.wind.str * 4;
    const pic = url("animal-" + (api.ctx.g.art || "deer"));
    api.draw(`<rect class="mgw-map" x="0" y="0" width="160" height="100" rx="3"/>`
      + `<g class="mgw-wind" transform="translate(16 14)">${pz.wind.str ? `<circle r="9"/><path d="M${R1(polar(0, 0, -wl / 2, wa)[0])} ${R1(polar(0, 0, -wl / 2, wa)[1])}L${R1(polar(0, 0, wl / 2, wa)[0])} ${R1(polar(0, 0, wl / 2, wa)[1])}"/><path class="hd" d="M${R1(polar(0, 0, wl / 2, wa)[0])} ${R1(polar(0, 0, wl / 2, wa)[1])}L${R1(polar(0, 0, wl / 2 - 3, wa + 28)[0])} ${R1(polar(0, 0, wl / 2 - 3, wa + 28)[1])}M${R1(polar(0, 0, wl / 2, wa)[0])} ${R1(polar(0, 0, wl / 2, wa)[1])}L${R1(polar(0, 0, wl / 2 - 3, wa - 28)[0])} ${R1(polar(0, 0, wl / 2 - 3, wa - 28)[1])}"/>` : `<circle r="9"/><text y="2">0</text>`}</g>`
      + `<g class="mgw-scent"></g>`
      + pz.covers.map((c) => COVER_ART[c.k](c)).join("")
      + `<circle class="mgw-range" cx="${R1(pz.A[0])}" cy="${R1(pz.A[1])}" r="${pz.range}"/>`
      + `<g class="mgw-animal" transform="translate(${R1(pz.A[0])} ${R1(pz.A[1])})">${pic ? `<image href="${pic}" x="-9" y="-7" width="18" height="12"/>` : `<ellipse rx="6" ry="3.4"/><circle cx="6" cy="-2.6" r="2"/>`}<g class="mgw-sched" transform="translate(-8 -12)"></g><g class="mgw-alarm" transform="translate(-10 8)"><rect width="20" height="2.4" rx="1.2"/><rect class="fill" width="0" height="2.4" rx="1.2"/></g></g>`
      + `<path class="mgw-trail" d=""/><path class="mgw-ghost" d=""/><circle class="mgw-reach" r="${TUNE.step}"/><g class="mgw-me"><circle r="3.2"/><path d="M-2 0h4M0 -2v4"/></g><path class="mgw-los" d=""/>`);
    const $ = (s) => api.svg.querySelector(s);
    const me = $(".mgw-me"), reach = $(".mgw-reach"), trail = $(".mgw-trail"), ghost = $(".mgw-ghost"), los = $(".mgw-los"), sched = $(".mgw-sched"), fill = $(".mgw-alarm .fill"), scent = $(".mgw-scent"), animal = $(".mgw-animal");
    const path = [at.slice()];
    const hintTxt = () => (pc ? `${api.cap("LMB")} ${esc(tr("step"))} · ${api.cap("Space")} ${esc(tr("wait"))} · ${api.cap("F")} ${esc(tr("draw"))}` : esc(tr("Drag to step · tap yourself to wait"))) + ` · <span class="mgw-st">${canShoot(pz, at) ? esc(tr("In range: Draw!")) : esc(tr("Get in range with a clear line"))}</span>`;
    const place = () => {
      me.setAttribute("transform", `translate(${R1(at[0])} ${R1(at[1])})`); reach.setAttribute("cx", R1(at[0])); reach.setAttribute("cy", R1(at[1]));
      trail.setAttribute("d", path.length > 1 ? "M" + path.map((p) => R1(p[0]) + " " + R1(p[1])).join(" L") : "");
      me.classList.toggle("hid", hidden(pz, at) >= 0.8);
      const ok = canShoot(pz, at); los.setAttribute("d", ok ? `M${R1(at[0])} ${R1(at[1])}L${R1(pz.A[0])} ${R1(pz.A[1])}` : ""); api.el.classList.toggle("mgw-ready", ok);
      // the animal's next steps: ● grazing, ◉ looking up (shape, not only colour)
      sched.innerHTML = Array.from({ length: pz.ahead }, (_, i) => { const lk = pz.sched[(n + i) % pz.sched.length] === 1; return `<g transform="translate(${i * 6} 0)" class="${lk ? "look" : "graze"}${i ? "" : " now"}">${lk ? `<circle r="2.2"/><circle class="pupil" r="1"/>` : `<path d="M-2 0Q0 2 2 0"/>`}</g>`; }).join("");
      animal.classList.toggle("looking", pz.sched[n % pz.sched.length] === 1);
      fill.setAttribute("width", R1(20 * alarm)); fill.classList.toggle("hot", alarm > 0.6);
      const sc = scentOn(pz, at); scent.innerHTML = sc > 0 ? `<path d="M${R1(at[0])} ${R1(at[1])}L${R1(pz.A[0])} ${R1(pz.A[1])}" style="opacity:${R1(0.25 + sc)}"/>` : "";
      api.setHint(hintTxt()); api.progress(clamp(1 - (dist(at, pz.A) - pz.range) / Math.max(1, dist(pz.Y, pz.A) - pz.range)));
    };
    place();
    const step = (b) => {
      if (over) return;
      if (b) { const d = dist(at, b); if (d < 1.5) b = null; else if (d > TUNE.step) b = polar(at[0], at[1], TUNE.step, angOf(b[0] - at[0], b[1] - at[1])); }
      if (b) b = [+R1(clamp(b[0], 2, 158)), +R1(clamp(b[1], 2, 98))];
      const look = pz.sched[n % pz.sched.length] === 1, add = stepAlarm(pz, at, b, n);
      alarm = Math.max(0, alarm + add); moves.push(b || "w");
      if (b) { at = b; path.push(b); api.sfx(hidden(pz, b) > 0.5 ? "mg-card" : "mg-tick"); api.haptic("step"); } else api.sfx("mg-tick");
      if (add > 0.18) { api.haptic("poor"); api.fx.bloom(pz.A[0], pz.A[1], { r: 10, c: [230, 140, 90], a: 0.5 }); animal.classList.add("start"); setTimeout(() => animal.classList.remove("start"), 400); }
      else if (look && b) api.fx.bloom(at[0], at[1], { r: 7, c: [140, 200, 150], a: 0.35, ring: false });
      n++;
      if (dist(at, pz.A) < TUNE.near) alarm = 1;
      place();
      if (alarm >= 1) { over = true; animal.classList.add("bolt"); api.sfx("miss"); setTimeout(() => api.done({ moves: moves.slice(), shot: false }), api.reduced ? 80 : 650); }
    };
    const draw = () => { if (over || !canShoot(pz, at)) { api.el.querySelector(".mcg-hint")?.classList.add("nudge"); setTimeout(() => api.el.querySelector(".mcg-hint")?.classList.remove("nudge"), 450); return; } over = true; api.sfx("mg-creak"); api.haptic("draw"); const ans = { moves: moves.slice(), shot: true }; ans.sh = shotOf(pz, ans); api.done(ans); };
    let drag = null;
    api.pointer({
      down(p) { drag = dist(p, at) < 7 || pc ? p : null; },
      move(p) { if (!drag || pc) return; const b = dist(at, p) > TUNE.step ? polar(at[0], at[1], TUNE.step, angOf(p[0] - at[0], p[1] - at[1])) : p; ghost.setAttribute("d", `M${R1(at[0])} ${R1(at[1])}L${R1(b[0])} ${R1(b[1])}`); ghost.classList.toggle("open", hidden(pz, b) < 0.5); },
      hover(p) { if (!pc) return; const b = dist(at, p) > TUNE.step ? polar(at[0], at[1], TUNE.step, angOf(p[0] - at[0], p[1] - at[1])) : p; ghost.setAttribute("d", `M${R1(at[0])} ${R1(at[1])}L${R1(b[0])} ${R1(b[1])}`); ghost.classList.toggle("open", hidden(pz, b) < 0.5); },
      up(sk) { ghost.setAttribute("d", ""); const p = sk[sk.length - 1]; if (!pc && !drag) return; drag = null; if (dist(p, at) < 3) return step(null); step(p); },
    });
    if (pc) api.keys((k, ev, d) => { if (!d) return; api.press(k); if (k === "Space") step(null); else if (k === "F" || k === "Enter") draw(); else if (C.DIR_KEYS[k]) step(polar(at[0], at[1], TUNE.step * 0.66, C.DIR_ANG[C.DIR_KEYS[k]])); }, (k) => k === "Space" || k === "F" || k === "Enter" || !!C.DIR_KEYS[k]);
    addBtn(api, tr("Draw"), draw, "mgw-draw pri");
  }
  /* the shot after a stalk: what the bow game is given */
  function shotOf(pz, ans) {
    const r = replay(pz, ans), d = dist(r.at, pz.A);
    const shotAng = angOf(pz.A[0] - r.at[0], pz.A[1] - r.at[1]);
    const lateral = Math.sin(((pz.wind.ang - shotAng) * Math.PI) / 180) * pz.wind.str * pz.windK;   // the wind across the shot
    return { d: clamp(0.2 + 0.5 * (d / pz.range), 0.2, 0.75), wind: Math.round(lateral), dist: d, walked: r.walked, alarm: r.alarm, faceL: pz.A[0] > r.at[0] ? 0 : 1 };
  }

  // ================================================================== FISH
  const FT = { cast: 4.2, lead: 8, round: 12, pull: [0.6, 1, 1.45], pk: [0.13, 0.06], keep: 0.35, fit: [2.4, 1.75], reel: 0.11, see: 0.3 };
  function water(ctx) {
    const { g, rnd } = ctx, kind = g.water || "lake";
    const cur = kind === "river" ? (rnd() < 0.5 ? 0 : 180) : null;
    const lies = [], types = kind === "sea" ? ["swell", "swell", "deep"] : kind === "river" ? ["rise", "rock", "weed", "deep"] : ["rise", "weed", "weed", "deep"];
    for (const t of types) {
      for (let k = 0; k < 40; k++) {
        const p = t === "deep" ? [40 + rnd() * 80, 14 + rnd() * 12] : [18 + rnd() * 124, 22 + rnd() * 36];
        if (lies.some((l) => dist(l.p, p) < 22)) continue;
        lies.push({ t, p, deep: t === "deep" ? 1 : t === "rise" ? 0.72 : 0.6 }); break;
      }
    }
    const wind = clamp(Math.round(((g.windStr ?? rnd() * 3) * (rnd() < 0.5 ? -1 : 1))), -3, 3);
    // the fish's plan for the fight (shown a round ahead): run left / right / away, or rest; and how hard
    const runs = Array.from({ length: FT.round }, (_, i) => { const r = rnd(); return { dir: i === 0 ? "away" : r < 0.3 ? "L" : r < 0.6 ? "R" : r < 0.8 ? "away" : "rest", pow: rnd() < 0.3 ? 2 : rnd() < 0.55 ? 1 : 0 }; });
    return { kind, cur, lies, wind, runs, tip: [80, 98], vb: [0, 0, 160, 100] };
  }
  /* where you want the lure to land for this lie */
  const targetOf = (pz, lie) => (pz.kind === "river" ? [lie.p[0] - (pz.cur === 0 ? FT.lead : -FT.lead), lie.p[1]] : pz.kind === "lake" ? [lie.p[0], lie.p[1] - 5] : lie.p.slice());
  /* where a cast aimed at a lands (the wind pushes it sideways, more the further it goes) */
  const landOf = (pz, a) => { const d = dist(pz.tip, a); return [clamp(a[0] + pz.wind * d * 0.045, 2, 158), clamp(a[1], 4, 70)]; };
  /* how good a cast is: the nearest lie and the error (tolerances) */
  function castErr(pz, aim, w = 1) {
    const at = landOf(pz, aim); let best = null;
    for (const l of pz.lies) { const e = dist(at, targetOf(pz, l)) / (FT.cast * w); if (!best || e < best.e) best = { lie: l, e }; }
    return { ...best, at };
  }
  /* the fight: one round. f = the hooked fish's numbers (FISHGAME.hook: str, line, band, tire, slackMax), s = state */
  const IDEAL = { L: 55, R: -55, away: 0, rest: 0 };
  function round(f, s, run, ang, reel) {
    const str = f.str || 2, rest = run.dir === "rest";
    const pull = rest ? 0.05 : (FT.pk[0] + FT.pk[1] * str) * FT.pull[run.pow] * (0.4 + 0.6 * s.stam);
    const fit = rest ? 1 : Math.max(0, Math.cos(((ang - IDEAL[run.dir]) * Math.PI) / 180)) ** 2;
    const T = s.T * FT.keep + pull * (FT.fit[0] - FT.fit[1] * fit) + (reel * FT.reel * (1 + pull * 2)) / (f.line || 1);
    const d = s.dist - reel * 0.085 * (rest ? 1.25 : 0.8) + pull * 0.07 * (1 - fit);
    const stam = Math.max(0, s.stam - (0.1 + 0.08 * fit) * (f.tire || 1));
    const lo = f.band[0];
    const slack = T < lo ? s.slack + 1 : 0;
    const over = T >= 1 ? "snap" : slack > (f.slackR || 1) ? "slip" : d <= 0 ? "landed" : null;
    return { T, dist: Math.min(1.2, d), stam, slack, over, fit };
  }
  function fight(f, runs, rounds) {
    let s = { T: 0.35, dist: 1, stam: 1, slack: 0, over: null }, inBand = 0, n = 0;
    for (const [ang, reel] of rounds || []) {
      if (n >= runs.length) { s.over = "slip"; break; }
      s = round(f, s, runs[n], ang, reel); n++;
      if (s.T >= f.band[0] && s.T <= f.band[1]) inBand++;
      if (s.over) break;
    }
    if (!s.over && n >= runs.length) s.over = "slip";
    return { ...s, n, inBand };
  }
  const fish = C.define({
    id: "fish",
    tip: "Read the water, land the lure where the fish lies, then play the line against its runs",
    tipPC: "Aim the cast with the mouse; then A / D for the rod, the wheel for crank turns, Space pulls",
    setup: (ctx) => water(ctx),
    /* answer: { aim: [x, y], f: { str, line, band, tire, slackR } (the fish that bit), rounds: [[ang, turns], ...] } */
    score(pz, ans, ctx) {
      if (!ans || !ans.aim) return { score: 0, parts: {} };
      const c = castErr(pz, ans.aim, ctx.w);
      if (!ans.f) return { score: clamp(fromError(c.e, 1) * 0.5), parts: { cast: c.e, over: "none" } };
      const r = fight(ans.f, pz.runs, ans.rounds);
      const s = r.over === "landed" ? clamp(0.45 + 0.35 * (r.inBand / Math.max(1, r.n)) + 0.2 * fromError(c.e, 1)) : 0.15 * r.n / FT.round;
      return { score: s, parts: { cast: c.e, over: r.over, n: r.n } };
    },
    sim(pz, skill, rnd, ctx) {
      const k = 1.15 - skill, lie = pz.lies[Math.floor(rnd() * pz.lies.length)], t = targetOf(pz, lie);
      const windRead = rnd() < 0.3 * k ? 0 : 1, d = dist(pz.tip, t);
      const aim = [t[0] - pz.wind * d * 0.045 * windRead + gauss(rnd) * 4.6 * k, t[1] + gauss(rnd) * 4 * k];
      const f = (ctx && ctx.g && ctx.g.f) || { str: 2 + Math.floor(rnd() * 3), line: 1, band: [0.4, 0.72], tire: 1, slackR: 1 };
      const rounds = []; let s = { T: 0.35, dist: 1, stam: 1, slack: 0 };
      const mid = (f.band[0] + f.band[1]) / 2;
      for (let n = 0; n < FT.round; n++) {
        const run = pz.runs[n], misread = rnd() < 0.22 * k;
        const ang = Math.round(clamp((misread ? -IDEAL[run.dir] : IDEAL[run.dir]) + gauss(rnd) * 22 * k, -90, 90));
        let best = 0, bv = Infinity;
        for (let reel = 0; reel <= 3; reel++) { const nx = round(f, s, run, ang, reel), v = Math.abs(nx.T + gauss(rnd) * FT.see * k - mid) - (nx.T < 0.95 ? reel * 0.04 : 0); if (v < bv) { bv = v; best = reel; } }
        rounds.push([ang, best]); s = round(f, s, run, ang, best);
        if (s.over) break;
      }
      return { aim, f, rounds };
    },
    demo(pz, pc) { const t = targetOf(pz, pz.lies[0]), back = [pz.tip[0] - (t[0] - pz.tip[0]) * 0.3, pz.tip[1] - (t[1] - pz.tip[1]) * 0.3 - 2]; return pc ? { taps: [t], keys: ["LMB"], line: "Aim a little upstream of the rings, click to cast" } : { strokes: [[[80, 86], back]], line: "Pull back like a slingshot, let go to cast" }; },
    view: (api, pz) => fishView(api, pz, false),
    viewPC: (api, pz) => fishView(api, pz, true),
  });
  const LIE_ART = {
    rise: (l) => `<g class="mgw-lie rise">${[3, 6, 9].map((r) => `<ellipse cx="${R1(l.p[0])}" cy="${R1(l.p[1])}" rx="${r}" ry="${R1(r * 0.45)}"/>`).join("")}</g>`,
    weed: (l) => `<g class="mgw-lie weed">${Array.from({ length: 7 }, (_, i) => `<path d="M${R1(l.p[0] - 9 + i * 3)} ${R1(l.p[1] + 3)}q1.5 -4 0 -7"/>`).join("")}</g>`,
    rock: (l) => `<g class="mgw-lie rock"><path d="M${R1(l.p[0] + 4)} ${R1(l.p[1] - 3)}l5 1 2 4 -6 2 -4 -3z"/><path class="slack" d="M${R1(l.p[0] - 6)} ${R1(l.p[1])}q4 -2 8 0"/></g>`,
    deep: (l) => `<ellipse class="mgw-lie deep" cx="${R1(l.p[0])}" cy="${R1(l.p[1])}" rx="16" ry="6"/>`,
    swell: (l) => `<g class="mgw-lie swell"><path d="M${R1(l.p[0] - 12)} ${R1(l.p[1])}q6 -4 12 0t12 0"/><path d="M${R1(l.p[0] - 9)} ${R1(l.p[1] + 3)}q4.5 -3 9 0t9 0"/></g>`,
  };
  function fishView(api, pz, pc) {
    const g = api.ctx.g, bg = url("mg-fishing-bg");
    const runIcon = { L: "←", R: "→", away: "↑", rest: "·" };
    api.draw((bg ? `<image class="mgw-bg" href="${bg}" x="-2" y="-34" width="164" height="134" preserveAspectRatio="xMidYMid slice"/>` : `<rect class="mgw-sky" x="0" y="0" width="160" height="100"/>`)
      + `<rect class="mgw-water" x="0" y="8" width="160" height="66"/>`
      + (pz.cur != null ? `<g class="mgw-cur">${[20, 44].map((y) => `<path d="M${pz.cur === 0 ? 8 : 152} ${y}h${pz.cur === 0 ? 14 : -14}" marker-end="url(#mgwArr)"/>`).join("")}</g>` : "")
      + `<defs><marker id="mgwArr" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#cfe6f0"/></marker></defs>`
      + pz.lies.map((l) => LIE_ART[l.t](l)).join("")
      + `<g class="mgw-pennant" transform="translate(140 80)"><path class="pole" d="M0 0V-12"/>${pz.wind ? `<path class="flag" d="M0 -12 L${pz.wind * 4 + Math.sign(pz.wind) * 3} -10 L0 -8Z"/>` : ""}</g>`
      + `<path class="mgw-aim" d=""/><circle class="mgw-ret" r="2.2" style="display:none"/><path class="mgw-line" d=""/><g class="mgw-float" style="display:none"><circle r="1.6"/><path d="M0 -1.6v-2.2"/></g>`
      + `<g class="mgw-rod"><path class="rod" d="M80 104L80 82"/></g>`
      + `<g class="mgw-fight" style="display:none">`
      + `<g class="mgw-gauge" transform="translate(12 82)"><rect class="tr" width="56" height="5" rx="2.5"/><rect class="band" height="5"/><rect class="danger" x="50" width="6" height="5"/><rect class="prev" height="5" y="-1.5"/><path class="needle" d="M0 -3v11"/><text class="lbl" y="-3.5">${esc(tr("Tension"))}</text></g>`
      + `<g class="mgw-dist" transform="translate(12 94)"><rect width="56" height="2.4" rx="1.2"/><rect class="fill" width="56" height="2.4" rx="1.2"/></g>`
      + `<g class="mgw-run" transform="translate(80 18)"><circle r="7"/><text class="ic" y="2.6"></text><text class="pw" y="12"></text></g>`
      + `<g class="mgw-crank" transform="translate(140 84)"><circle class="wheel" r="11"/><circle class="hub" r="2"/><path class="arm" d="M0 0L0 -9"/><g class="pips"></g></g>`
      + `<g class="mgw-pull" transform="translate(112 90)"><rect x="-11" y="-5" width="22" height="10" rx="5"/><text y="2">${esc(tr("Pull"))}</text></g>`
      + `<path class="mgw-arc" d="M50 92A40 40 0 0 1 110 92"/>`
      + `</g>`);
    const $ = (s) => api.svg.querySelector(s);
    const aimP = $(".mgw-aim"), ret = $(".mgw-ret"), line = $(".mgw-line"), flt = $(".mgw-float"), rod = $(".mgw-rod .rod");
    let phase = "cast", aim = null, cast = null, f = null, rounds = [], s = null, ang = 0, turns = 0, n = 0;
    api.el._fish = () => ({ phase, f, s, n, run: pz.runs[n] });   // screen tests read the live fight
    api.setHint(pc ? `${api.cap("LMB")} ${esc(tr("aim and cast"))} · ${esc(tr("mind the current and the wind"))}` : esc(tr("Pull back like a slingshot, let go to cast")));
    const rodTo = (a) => { const e = polar(80, 104, 24, -90 + a); rod.setAttribute("d", `M80 104Q${R1(80 + a * 0.05)} 94 ${R1(e[0])} ${R1(e[1])}`); return e; };
    rodTo(0);
    const showFloat = (p) => { flt.style.display = ""; flt.setAttribute("transform", `translate(${R1(p[0])} ${R1(p[1])})`); };
    const doCast = (a) => {
      if (phase !== "cast") return;
      phase = "fly"; aim = [+R1(a[0]), +R1(a[1])]; cast = castErr(pz, aim, api.ctx.w);
      aimP.setAttribute("d", ""); ret.style.display = "none";
      api.sfx("mg-loose"); api.haptic("tap");
      const p0 = rodTo(0), p1 = cast.at; let t0 = null; const T = api.reduced ? 1 : 420;
      api.frame((t) => {
        if (phase !== "fly") return; if (t0 == null) t0 = t; const u = Math.min(1, (t - t0) / T), e = C.EASE.out(u);
        const x = p0[0] + (p1[0] - p0[0]) * e, y = p0[1] + (p1[1] - p0[1]) * e - Math.sin(u * Math.PI) * 14;
        showFloat([x, y]); line.setAttribute("d", `M${R1(p0[0])} ${R1(p0[1])}Q${R1((p0[0] + x) / 2)} ${R1(Math.min(p0[1], y) - 8)} ${R1(x)} ${R1(y)}`);
        if (u >= 1) { phase = "wait"; api.impact(p1[0], p1[1], { power: 0.5, kind: "mote", col: [190, 225, 240], sound: "mg-splash", haptic: "tick", shake: 0, n: 8 }); setTimeout(bite, api.reduced ? 100 : 700); }
      });
    };
    const bite = () => {
      // the fish that bites: on the lie (Good cast or better) it's the lie's fish (deep lies bring rare ones); off it, open water
      const onLie = cast.e <= 2.6;
      const r = g.roll ? g.roll(onLie ? cast.lie.deep : 0.4, onLie ? cast.lie.t : "open") : { id: "fish", str: 2, line: 1, band: [0.42, 0.7], tire: 1, slackR: 1 };
      f = { str: r.str, line: r.line, band: r.band, tire: r.tire, slackR: r.slackR, id: r.id };
      api.impact(cast.at[0], cast.at[1], { power: 0.9, kind: "mote", col: [220, 240, 250], sound: "mg-splash", haptic: "impact", n: 14 });
      flt.classList.add("under");
      s = { T: 0.35, dist: 1, stam: 1, slack: 0 }; phase = "fight"; $(".mgw-fight").style.display = "";
      api.svg.querySelector(".mgw-gauge .band").setAttribute("x", R1(f.band[0] * 56)); api.svg.querySelector(".mgw-gauge .band").setAttribute("width", R1((f.band[1] - f.band[0]) * 56));
      api.setHint(pc ? `${api.cap("A")}${api.cap("D")} ${esc(tr("rod"))} · ${api.cap("Wheel")} ${api.cap("W")}${api.cap("S")} ${esc(tr("crank"))} · ${api.cap("Space")} ${esc(tr("pull"))}` : esc(tr("Set the rod against the run, wind the crank, tap Pull")));
      paint();
    };
    const fuzz = () => 0.16 * (1 - 0.5 * (g.bite || 0));
    const paint = () => {
      if (phase !== "fight") return;
      const run = pz.runs[n] || pz.runs[pz.runs.length - 1], nx = round(f, s, run, ang, turns);
      const G = (sel) => api.svg.querySelector(".mgw-gauge " + sel);
      G(".needle").setAttribute("transform", `translate(${R1(clamp(s.T) * 56)} 0)`);
      const pv = clamp(nx.T), fz = fuzz(); G(".prev").setAttribute("x", R1(clamp(pv - fz) * 56)); G(".prev").setAttribute("width", R1((clamp(pv + fz) - clamp(pv - fz)) * 56));
      G(".prev").classList.toggle("hot", pv + fz > 0.95);
      $(".mgw-dist .fill").setAttribute("width", R1(clamp(s.dist) * 56));
      $(".mgw-run .ic").textContent = runIcon[run.dir]; $(".mgw-run .pw").textContent = run.dir === "rest" ? "" : "≈".repeat(run.pow + 1);
      $(".mgw-run").setAttribute("class", "mgw-run " + run.dir);
      $(".mgw-crank .pips").innerHTML = [0, 1, 2].map((i) => `<circle cx="${-6 + i * 6}" cy="16" r="1.6" class="${i < turns ? "on" : ""}"/>`).join("");
      $(".mgw-crank .arm").setAttribute("transform", `rotate(${turns * 120 + crankA})`);
      const e = rodTo(ang); line.setAttribute("d", `M${R1(e[0])} ${R1(e[1])}Q${R1((e[0] + cast.at[0]) / 2)} ${R1((e[1] + cast.at[1]) / 2 + 6 - s.T * 8)} ${R1(cast.at[0] + (run.dir === "L" ? -4 : run.dir === "R" ? 4 : 0))} ${R1(cast.at[1] + (1 - s.dist) * 20)}`);
      line.classList.toggle("taut", s.T > f.band[1]);
      api.progress(1 - clamp(s.dist));
    };
    let crankA = 0;
    const pull = () => {
      if (phase !== "fight") return;
      const run = pz.runs[n];
      rounds.push([Math.round(ang), turns]); s = round(f, s, run, ang, turns); n++;
      api.sfx(turns ? "mg-reel" : "mg-creak"); api.haptic(s.T > f.band[1] ? "clang" : "step");
      if (s.T >= f.band[0] && s.T <= f.band[1]) api.fx.bloom(cast.at[0], cast.at[1] + (1 - s.dist) * 20, { r: 8, c: [190, 230, 200], a: 0.4, ring: false });
      turns = 0;
      if (!s.over && n >= pz.runs.length) s.over = "slip";
      if (s.over) {
        phase = "end";
        if (s.over === "landed") api.impact(80, 80, { power: 1.3, kind: "mote", col: [210, 240, 255], sound: "mg-splash", n: 22 });
        else { api.sfx(s.over === "snap" ? "lockpick-break" : "miss"); api.haptic("poor"); }
        setTimeout(() => api.done({ aim, f, rounds: rounds.slice(), over: s.over, id: f.id }), api.reduced ? 80 : 500);
        return;
      }
      paint();
    };
    // ---- input
    let sling = null, crank = null;
    const inCrank = (p) => dist(p, [140, 84]) < 15, onRod = (p) => p[1] > 70 && p[0] > 36 && p[0] < 124 && !inCrank(p);
    api.pointer({
      down(p) {
        if (phase === "cast" && !pc) { sling = p; return; }
        if (phase !== "fight") return;
        if (dist(p, [112, 90]) < 12 && !inCrank(p)) return pull();
        if (inCrank(p)) crank = { a: angOf(p[0] - 140, p[1] - 84), sweep: 0 };
      },
      move(p) {
        if (phase === "cast" && sling) { const v = [sling[0] - p[0], sling[1] - p[1]], a = [80 + v[0] * 2.4, 98 + v[1] * 2.4 - 6]; aimP.setAttribute("d", `M80 96L${R1(clamp(a[0], 2, 158))} ${R1(clamp(a[1], 4, 70))}`); return; }
        if (phase !== "fight") return;
        if (crank) { const a = angOf(p[0] - 140, p[1] - 84); let d = a - crank.a; d = ((d + 540) % 360) - 180; crank.a = a; crank.sweep += d; crankA = crank.sweep % 120; const t = clamp(Math.floor(Math.abs(crank.sweep) / 330) * Math.sign(crank.sweep), -3, 3); const nt = clamp(t, 0, 3); if (nt !== turns) { turns = nt; api.sfx("mg-reel"); api.haptic("tick"); } paint(); return; }
        if (onRod(p)) { ang = clamp(angOf(p[0] - 80, p[1] - 104) + 90, -90, 90); paint(); }
      },
      hover(p) { if (pc && phase === "cast") { ret.style.display = ""; ret.setAttribute("cx", R1(p[0])); ret.setAttribute("cy", R1(clamp(p[1], 4, 70))); aimP.setAttribute("d", `M80 96L${R1(p[0])} ${R1(clamp(p[1], 4, 70))}`); } else if (pc && phase === "fight") { ang = clamp((p[0] - 80) * 1.6, -90, 90); paint(); } },
      wheel(d) { if (phase === "fight") { turns = clamp(turns + (d < 0 ? 1 : -1), 0, 3); crankA += 40; api.sfx("mg-reel"); paint(); } },
      up(sk) {
        const p = sk[sk.length - 1];
        if (phase === "cast") {
          if (pc) return doCast([p[0], clamp(p[1], 4, 70)]);
          if (!sling) return; const v = [sling[0] - p[0], sling[1] - p[1]]; sling = null;
          if (Math.hypot(v[0], v[1]) < 5) { aimP.setAttribute("d", ""); return; }
          return doCast([clamp(80 + v[0] * 2.4, 2, 158), clamp(98 + v[1] * 2.4 - 6, 4, 70)]);
        }
        crank = null;
      },
    });
    if (pc) api.keys((k, ev, d) => { if (!d || phase !== "fight") return; api.press(k); if (k === "A" || k === "Left") ang = clamp(ang - 10, -90, 90); if (k === "D" || k === "Right") ang = clamp(ang + 10, -90, 90); if (k === "W" || k === "Up") turns = clamp(turns + 1, 0, 3); if (k === "S" || k === "Down") turns = clamp(turns - 1, 0, 3); if (k === "Space" || k === "Enter") return pull(); paint(); }, (k) => /^(A|D|W|S|Left|Right|Up|Down|Space|Enter)$/.test(k));
  }

  return { TUNE, COVER, FT, board, hidden, canShoot, scentOn, stepAlarm, replay, stalk, shotOf, water, targetOf, landOf, castErr, round, fight, fish, IDEAL };
})();
if (typeof module !== "undefined") module.exports = MGWILD;
