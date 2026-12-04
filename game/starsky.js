/* The skill sky: every skill is a star sign in one night sky (the painted night sky + a slow aurora). [OURS]
   - The sky: the signs sit side by side; swipe (phone), drag, the wheel or ← → (PC) to move between them. The sign in
     the middle tells its level, how many stars are lit and the next goal. Tap it (or Enter) to fly into it.
   - A sign: its perk tree as stars (skyui.js lays it out: every perk placed, no label on another). Lit stars are perks
     you have, bright rings you can take now, NEXT GOALS glow brighter and say what they still need. Taking a perk
     lights its star with a flash and a chime. ‹ › (or swipe on the sign's name, ← →) move to the next sign.
   - Plan: switch it on and tap stars to plan a build before spending points. Planned stars are ghost stars (dashed);
     a missing star on the way is planned with them. The bar at the bottom says what the plan costs (points, skill
     levels) and "Take next" spends a point on the next planned perk you can take.
   The plan is kept in the save (S.perkPlan = { perkId: rank wanted }); nothing else here changes the rules: taking a
   perk goes through ui.js's own "perk" action (PERKS.take). Beast trees (werewolf, Vampire Lord) keep their own page.
   Pure parts (signs, states, goals, plan*) are tested in node: tests/test_starsky.js. */
const STARSKY = (() => {
  const live = typeof document !== "undefined" && typeof document.addEventListener === "function";
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pl = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch { return false; } };
  const L = (en, p) => (pl() ? p : en);
  /* a skill / perk name as the rest of the game shows it (Polish, renamed lore words) */
  const skName = (k) => { try { let t = k; if (pl() && typeof I18N !== "undefined") t = (I18N.name ? I18N.name("skill", k, k) : I18N.tr?.(k)) || k; return typeof WORLDNAMES !== "undefined" && WORLDNAMES.on?.() ? WORLDNAMES.rn(t) : t; } catch { return k; } };
  const pkName = (id) => { const p = PERKS.BY_ID[id]; if (!p) return id; try { let t = p.name; if (pl() && typeof I18N !== "undefined") t = (I18N.name ? I18N.name("perk", id, t) : I18N.tr?.(t)) || t; return typeof WORLDNAMES !== "undefined" && WORLDNAMES.on?.() ? WORLDNAMES.rn(t) : t; } catch { return p.name; } };
  const lvlOf = (S, k) => S?.skills?.[k]?.lvl ?? 0;
  const shown = (S, id) => typeof PACING === "undefined" || !PACING.perkShown || PACING.perkShown(S, id);

  // ------------------------------------------------------------ pure helpers (tested in node)
  /* the signs in the sky, in the game's skill order: { skill, lvl, lit, total, tree } */
  function signs(S) {
    const all = (typeof D !== "undefined" && D.ALL_SKILLS) || Object.keys(PERKS.TREES);
    return all.filter((k) => S?.skills?.[k]).map((k) => {
      const tree = (PERKS.TREES[k] || []).filter((p) => shown(S, p[0]));
      return { skill: k, lvl: lvlOf(S, k), lit: tree.filter((p) => PERKS.rank(S, p[0]) > 0).length, total: tree.length, tree: !!tree.length };
    });
  }
  /* the next skill level a perk needs (at its next rank) */
  const reqNext = (S, id) => { const p = PERKS.BY_ID[id], r = PERKS.rank(S, id); return p ? +(p.req?.[Math.min(r, p.ranks - 1)] ?? 0) : 0; };
  /* every star's state in one skill's sign:
     rk/ranks, can (take it now), met (a perk it needs is lit), low (only the skill level is missing), pts (only a point
     is missing), lock (needs another perk first), goal (a next goal: met but not yet takeable), need (what it still
     needs, in words), plan (rank planned), shown (pacing: deeper perks show as the skill nears them) */
  function states(S, skill) {
    const tree = PERKS.TREES[skill] || [], sl = lvlOf(S, skill), left = PERKS.pointsLeft(S), plan = planOf(S), out = {};
    for (const p of tree) {
      const id = p[0], d = PERKS.BY_ID[id], rk = PERKS.rank(S, id), ranks = p[2];
      const needs = (d?.needs || []).filter((n) => PERKS.BY_ID[n] && n !== id);
      const full = rk >= ranks, err = full ? "max" : PERKS.canTake(S, id);
      const met = !needs.length || needs.some((n) => PERKS.rank(S, n) > 0), req = reqNext(S, id);
      const low = !full && met && sl < req, pts = !full && met && !low && left <= 0;
      const shut = !full && met && !low && !pts && !!err;   // a style already taken in this tree (perks2x.js) and the like
      const need = full ? "" : !met ? needs.map(pkName).join(L(" or ", " lub "))
        : low ? `${skName(skill)} ${req}` : pts ? L("a perk point", "punkt atutu") : shut ? String(err || "") : "";
      out[id] = { rk, ranks, can: !full && !err, met, low, pts, lock: !full && !met, shut, goal: !full && met && !shut && !!err && (low || pts), need, req, plan: Math.max(0, (plan[id] || 0)), shown: shown(S, id) };
    }
    return out;
  }
  /* the next goals of a sign: stars you could reach next, nearest first (only a point short, then the lowest skill level) */
  function goals(S, skill, n = 3) {
    const st = states(S, skill);
    return Object.keys(st).filter((id) => st[id].goal && st[id].shown).sort((a, b) => (st[b].pts - st[a].pts) || st[a].req - st[b].req).slice(0, n);
  }
  /* the plan: { perkId: rank wanted }, without perks you already reached (or that no longer exist) */
  function planOf(S) {
    if (!S) return {};
    const p = S.perkPlan && typeof S.perkPlan === "object" ? S.perkPlan : {};
    for (const id of Object.keys(p)) { const d = PERKS.BY_ID[id]; if (!d || !(p[id] > 0)) { delete p[id]; continue; } p[id] = Math.min(d.ranks, Math.round(p[id])); if (PERKS.rank(S, id) >= p[id]) delete p[id]; }
    if (Object.keys(p).length) S.perkPlan = p; else delete S.perkPlan;
    return p;
  }
  /* what planning one more rank of id adds: [[id, rank wanted]], the perks it needs first (cheapest way) before it */
  function planPath(S, id) {
    const plan = planOf(S), want = (x) => Math.max(PERKS.rank(S, x), plan[x] || 0), add = [];
    const d = PERKS.BY_ID[id]; if (!d) return [];
    const to = want(id) + 1; if (to > d.ranks) return [];
    const chain = (x, seen) => {   // the cheapest list of perks to get x's first rank, prerequisites first
      const p = PERKS.BY_ID[x]; if (!p) return null;
      if (want(x) > 0) return [];
      if (seen.has(x)) return null; seen.add(x);
      const needs = (p.needs || []).filter((n) => PERKS.BY_ID[n] && n !== x);
      if (!needs.length || needs.some((n) => want(n) > 0)) return [x];
      let best = null;
      for (const n of needs) { const c = chain(n, new Set(seen)); if (c && (!best || c.length < best.length)) best = c; }
      return best ? [...best, x] : null;
    };
    if (to === 1) { const c = chain(id, new Set()); if (!c) return []; for (const x of c) add.push([x, 1]); }
    else add.push([id, to]);
    return add;
  }
  /* tap a star while planning: plan it (with what it needs), one more rank, or (at its top rank) take it out */
  function planTap(S, id) {
    const d = PERKS.BY_ID[id]; if (!d || !S) return "";
    const plan = planOf(S), rk = PERKS.rank(S, id), cur = Math.max(rk, plan[id] || 0);
    if (rk >= d.ranks) return L(`${pkName(id)}: you already have it all.`, `${pkName(id)}: masz już wszystko.`);
    if (plan[id] && cur >= d.ranks) { planDrop(S, id); return L(`${pkName(id)} taken out of the plan.`, `${pkName(id)} usunięty z planu.`); }
    const path = planPath(S, id); if (!path.length) return "";
    S.perkPlan = plan;
    for (const [x, r] of path) plan[x] = Math.max(plan[x] || 0, r);
    const more = path.length - 1;
    return L(`Planned: ${pkName(id)}${d.ranks > 1 ? ` (rank ${plan[id]})` : ""}${more > 0 ? ` and ${more} star${more > 1 ? "s" : ""} on the way` : ""}.`,
      `W planie: ${pkName(id)}${d.ranks > 1 ? ` (ranga ${plan[id]})` : ""}${more > 0 ? ` i gwiazdy po drodze: ${more}` : ""}.`);
  }
  /* take id out of the plan, with planned perks that only it opened */
  function planDrop(S, id) {
    const plan = planOf(S); if (!(id in plan)) return;
    delete plan[id];
    const want = (x) => Math.max(PERKS.rank(S, x), plan[x] || 0);
    let changed = true;
    while (changed) {
      changed = false;
      for (const x of Object.keys(plan)) {
        if (PERKS.rank(S, x) > 0) continue;
        const needs = (PERKS.BY_ID[x]?.needs || []).filter((n) => PERKS.BY_ID[n] && n !== x);
        if (needs.length && !needs.some((n) => want(n) > 0)) { delete plan[x]; changed = true; }
      }
    }
    planOf(S);
  }
  function planClear(S) { if (S) delete S.perkPlan; }
  /* what the plan costs: points (all of it), have (points to spend now), short, skills { skill: level needed above
     yours }, level (the hero level you'd need for the points), n (planned stars) */
  function planSum(S) {
    const plan = planOf(S), skills = {};
    let points = 0, n = 0;
    for (const [id, r] of Object.entries(plan)) {
      const d = PERKS.BY_ID[id], rk = PERKS.rank(S, id); if (!d || r <= rk) continue;
      points += r - rk; n++;
      const need = +(d.req?.[r - 1] ?? 0);
      if (need > lvlOf(S, d.skill)) skills[d.skill] = Math.max(skills[d.skill] || 0, need);
    }
    const have = Math.max(0, PERKS.pointsLeft(S)), short = Math.max(0, points - have);
    return { points, have, short, skills, level: S.level + short, n };
  }
  /* the next planned perk you can take right now (lowest first), or null */
  function planNext(S) {
    const plan = planOf(S);
    const ids = Object.keys(plan).filter((id) => PERKS.rank(S, id) < plan[id] && !PERKS.canTake(S, id));
    ids.sort((a, b) => reqNext(S, a) - reqNext(S, b) || a.localeCompare(b));
    return ids[0] || null;
  }
  /* a sign's small drawing: the same tree shape as its full sky (skyui.js layout), scaled into w×h */
  const geoCache = {};
  function signGeo(skill, w = 180, h = 150) {
    const k = skill + "|" + w + "|" + h; if (geoCache[k]) return geoCache[k];
    const tree = PERKS.TREES[skill] || [];
    let pts = {};
    if (tree.length && typeof SKYUI !== "undefined") {
      const Lo = SKYUI.layout(tree, { mode: "phone" });
      const xs = tree.map((p) => Lo.pos[p[0]][0]), ys = tree.map((p) => Lo.pos[p[0]][1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      // stretched to fill the box (a sign reads better wide than as a tall comb), each star nudged a little so it looks
      // like stars and not a grid; the nudge is seeded by the perk id, so a sign never changes shape
      const pad = 14, kx = (w - 2 * pad) / Math.max(1, x1 - x0), ky = (h - 2 * pad) / Math.max(1, y1 - y0);
      const sx = x1 > x0 ? kx : 0, ox = x1 > x0 ? pad : w / 2;
      const jit = (id, n) => { let a = n; for (const ch of id) a = (a * 33 + ch.charCodeAt(0)) | 0; return (((a >>> 4) & 1023) / 1023 - 0.5); };
      tree.forEach((p) => (pts[p[0]] = [+(ox + (Lo.pos[p[0]][0] - x0) * sx + jit(p[0], 3) * 14).toFixed(1), +(pad + (Lo.pos[p[0]][1] - y0) * ky + jit(p[0], 11) * 9).toFixed(1)]));
    } else {   // no perk tree: a few faint stars so the sign is still there
      let a = 7; for (const ch of skill) a = (a * 31 + ch.charCodeAt(0)) | 0;
      const r = () => { a = (a * 1103515245 + 12345) | 0; return ((a >>> 8) & 0xffff) / 65536; };
      for (let i = 0; i < 5; i++) pts["_" + i] = [+(20 + r() * (w - 40)).toFixed(1), +(h - 20 - i * (h - 40) / 4 + (r() - 0.5) * 16).toFixed(1)];
    }
    const lines = [];
    for (const p of tree) for (const n of p[4] || []) if (pts[n] && n !== p[0]) lines.push([n, p[0]]);
    if (!tree.length) { const ks = Object.keys(pts); for (let i = 1; i < ks.length; i++) lines.push([ks[i - 1], ks[i]]); }
    return (geoCache[k] = { pts, lines, w, h });
  }

  // ------------------------------------------------------------ drawing
  let view = "sky", pick = null, planning = false, fly = "", took = null, carKey = "", carPos = null, carT = 0;
  const cur = () => (typeof TABMENU !== "undefined" ? TABMENU.starSkill : null);
  const setCur = (k) => { if (typeof TABMENU !== "undefined") TABMENU.starSkill = k; };
  const ui = () => (live && window.__ui) || {};
  const save = () => (live && window.__dbg?.save?.()) || null;

  function signSVG(S, skill, st) {
    const g = signGeo(skill), tree = PERKS.TREES[skill] || [];
    let lines = "", stars = "";
    for (const [a, b] of g.lines) {
      if (st && (!st[a]?.shown || !st[b]?.shown)) continue;
      const on = st && st[a]?.rk > 0 && st[b]?.rk > 0, pn = st && !on && (st[a]?.rk > 0 || st[a]?.plan) && st[b]?.plan;
      lines += `<line x1="${g.pts[a][0]}" y1="${g.pts[a][1]}" x2="${g.pts[b][0]}" y2="${g.pts[b][1]}" class="${on ? "on" : pn ? "pl" : ""}"/>`;
    }
    for (const id of Object.keys(g.pts)) {
      const s = st?.[id]; if (st && tree.length && !s?.shown) continue;
      const [x, y] = g.pts[id], cls = !s ? "" : s.rk ? "on" : s.can ? "can" : s.goal ? "goal" : s.plan ? "pl" : "";
      stars += `${s?.rk ? `<circle class="gl" cx="${x}" cy="${y}" r="9"/>` : ""}<circle class="${cls}" cx="${x}" cy="${y}" r="${s?.rk ? 3.4 : s?.can || s?.goal ? 2.8 : 2}"/>`;
    }
    return `<svg class="ss-sg" viewBox="0 0 ${g.w} ${g.h}" aria-hidden="true">${lines}${stars}</svg>`;
  }
  function skyDust() {
    let a = 99, s = ""; const r = () => { a = (a * 1103515245 + 12345) | 0; return ((a >>> 8) & 0xffff) / 65536; };
    for (let i = 0; i < 46; i++) s += `<circle cx="${(r() * 100).toFixed(1)}%" cy="${(r() * 100).toFixed(1)}%" r="${(0.5 + r() * 1.1).toFixed(2)}" opacity="${(0.25 + r() * 0.6).toFixed(2)}"${r() < 0.35 ? ` class="tw" style="animation-delay:${(r() * 5).toFixed(1)}s"` : ""}/>`;
    return `<svg class="ss-dust" width="100%" height="100%" aria-hidden="true">${s}</svg>`;
  }
  const bar = (v, n) => Math.round(Math.max(0, Math.min(1, n ? v / n : 0)) * 100);
  function infoHTML(S, k) {
    const s = S.skills[k], need = F.skillXpNeeded(k, s.lvl), sg = signs(S).find((x) => x.skill === k) || { lit: 0, total: 0 };
    const gl = (PERKS.TREES[k] || []).length ? goals(S, k, 1)[0] : null, st = gl ? states(S, k)[gl] : null;
    const can = (PERKS.TREES[k] || []).some((p) => shown(S, p[0]) && PERKS.rank(S, p[0]) < p[2] && !PERKS.canTake(S, p[0]));
    const info = typeof SKILLINFO !== "undefined" ? SKILLINFO.summary?.(k) : "";
    return `<div class="ss-ih">${typeof UIART !== "undefined" ? UIART.skill(k, 30) : ""}<b>${esc(skName(k))}</b><span class="num ss-lvn">${s.lvl}</span><span class="sub num">${Math.round(s.xp)}/${Math.round(need)}</span></div>
      <div class="bar ss-xpb"><i style="width:${bar(s.xp, need)}%"></i></div>
      ${info ? `<p class="sub ss-sum">${esc(info)}</p>` : ""}
      <p class="ss-nx">${sg.total ? `<span class="ss-lit">★ <b class="num">${sg.lit}</b>/${sg.total} ${L("lit", "zapalonych")}</span>` : `<span class="sub">${L("No perk stars: it still grows as you use it.", "Brak gwiazd atutów: i tak rośnie, gdy jej używasz.")}</span>`}${can ? ` <span class="ss-cantag">${L("A star to light!", "Gwiazda do zapalenia!")}</span>` : gl ? ` <span class="ss-goaltag">${L("Next", "Dalej")}: <b>${esc(pkName(gl))}</b> · ${esc(st.need)}</span>` : ""}</p>
      ${sg.total ? `<button class="btn pri ss-enter" data-ssa="in" data-id="${esc(k)}">${L("Enter the stars", "Wejdź między gwiazdy")}</button>` : ""}`;
  }
  function planBar(S) {
    const sm = planSum(S); if (!planning && !sm.n) return "";
    const nx = planNext(S), sk = Object.entries(sm.skills);
    const what = !sm.n ? L("Tap stars to plan your build. Nothing is spent until you take it.", "Dotykaj gwiazd, by zaplanować postać. Nic nie wydajesz, dopóki nie weźmiesz.")
      : L(`Plan: ${sm.n} star${sm.n > 1 ? "s" : ""} · ${sm.points} point${sm.points > 1 ? "s" : ""}${sm.short ? ` (${sm.short} more: level ${sm.level})` : " · enough points"}`,
        `Plan: gwiazdy ${sm.n} · punkty ${sm.points}${sm.short ? ` (brakuje ${sm.short}: poziom ${sm.level})` : " · punktów wystarczy"}`)
        + (sk.length ? ` · ${sk.map(([k, v]) => `${skName(k)} ${v}`).join(", ")}` : "");
    return `<div class="ss-plan${planning ? " on" : ""}" role="status"><span class="ss-plt">${esc(what)}</span><span class="ss-plb">${nx ? `<button class="btn sm pri" data-act="perk" data-id="${esc(nx)}" data-ss-take="1">${L("Take next", "Weź następny")}: ${esc(pkName(nx))}</button>` : ""}${sm.n ? `<button class="btn sm ghost" data-ssa="planclear">${L("Clear", "Wyczyść")}</button>` : ""}</span></div>`;
  }
  function detHTML(S, k, st) {
    const tree = PERKS.TREES[k] || [];
    if (!pick || !st[pick]) {
      const gl = goals(S, k, 3);
      return `<p class="sub ss-hint">${planning ? L("Planning: tap a star to add it (tap again for more ranks).", "Planowanie: dotknij gwiazdy, by ją dodać (jeszcze raz: kolejna ranga).") : L("Tap a star to read its perk. Bright rings: take now. Glowing: your next goals.", "Dotknij gwiazdy, by przeczytać atut. Jasne kręgi: do wzięcia. Świecące: twoje następne cele.")}</p>
        ${gl.length ? `<div class="ss-goals" role="list"><span class="ss-gh">${L("Next goals", "Następne cele")}</span>${gl.map((id) => `<button class="ss-goal" role="listitem" data-ssa="pick" data-id="${esc(id)}"><b>${esc(pkName(id))}</b><small>${esc(st[id].need)}</small></button>`).join("")}</div>` : ""}`;
    }
    const p = PERKS.BY_ID[pick], s = st[pick], i = tree.findIndex((x) => x[0] === pick);
    const err = s.rk < s.ranks ? PERKS.canTake(S, pick) : "";
    const desc = PERKS.nowText ? PERKS.nowText(S, pick) : p.desc;
    return `<div class="ss-perk" data-i="${i}"><div class="ss-ph"><b>${esc(pkName(pick))}</b>${s.ranks > 1 ? ` <span class="num">${s.rk}/${s.ranks}</span>` : s.rk ? " ✓" : ""}${s.plan > s.rk ? ` <span class="ss-pltag">${L("planned", "w planie")}${s.ranks > 1 ? ` ${s.plan}` : ""}</span>` : ""}<button class="ss-x" data-ssa="unpick" aria-label="${L("Close", "Zamknij")}">✕</button></div>
      <p class="ss-pd">${esc(desc)}</p>${s.rk < s.ranks && s.need ? `<p class="sub ss-pn">${L("Needs", "Wymaga")}: ${esc(s.need)}</p>` : ""}
      <div class="ss-pb">${s.rk < s.ranks ? `<button class="btn ${err ? "" : "pri"}" data-act="perk" data-id="${esc(pick)}" ${err ? "disabled" : ""}>${err ? esc(err) : L("Light this star", "Zapal tę gwiazdę")}</button>` : ""}
        ${s.rk < s.ranks ? `<button class="btn ghost" data-ssa="plan1" data-id="${esc(pick)}" aria-pressed="${s.plan > s.rk}">${s.plan > s.rk ? (s.plan < s.ranks ? L("Plan one more rank", "Zaplanuj kolejną rangę") : L("Take out of the plan", "Usuń z planu")) : L("Plan it", "Zaplanuj")}</button>` : ""}</div></div>`;
  }

  /* the whole Skills page (tabmenu.js stars() calls this; lvlHTML = the level-up prompt when one is waiting) */
  function html(S, lvlHTML = "", extraCards = "") {
    const list = signs(S); let k = cur();
    if (!list.some((x) => x.skill === k)) k = list.filter((x) => x.tree).sort((a, b) => b.lvl - a.lvl)[0]?.skill || list[0]?.skill;
    if (!k) return "";
    if (!(PERKS.TREES[k] || []).length && view === "sign") view = "sky";
    const pts = PERKS.pointsLeft(S), need = (S.level + 3) * 25, xp = Math.max(0, Math.round(S.charXp || 0));
    const top = `<div class="ss-top"><span class="ss-lv"><b>${L("Level", "Poziom")} ${S.level}</b><i class="ss-lxp" title="${xp}/${need}"><i style="width:${bar(xp, need)}%"></i></i></span>
      <span class="${pts > 0 ? "gold ss-pts" : "sub ss-pts"}">${pts > 0 ? `✦ ${L(`${pts} perk point${pts === 1 ? "" : "s"}`, `punkty atutów: ${pts}`)}` : L("No perk points", "Brak punktów atutów")}</span>
      <button class="btn sm ss-planbtn ${planning ? "on" : ""}" data-ssa="plan" aria-pressed="${planning}" title="${L("Plan a build (P)", "Planuj postać (P)")}">${L("Plan", "Plan")}</button></div>`;
    let body;
    if (view === "sign") {
      const st = states(S, k), tree = PERKS.TREES[k], i = list.findIndex((x) => x.skill === k);
      const sel = pick ? tree.findIndex((p) => p[0] === pick) : -1;
      const prev = list[(i - 1 + list.length) % list.length].skill, next = list[(i + 1) % list.length].skill;
      const gl = new Set(goals(S, k, 3)), plan = {}; for (const id of Object.keys(st)) if (st[id].plan > st[id].rk) plan[id] = st[id].plan;
      body = `<div class="ss-head tw-noswipe" data-ss-swipe="1"><button class="ss-nav" data-ssa="go" data-id="${esc(prev)}" aria-label="${esc(skName(prev))}">‹</button>
          <button class="ss-name" data-ssa="out" title="${L("Back to the sky (Esc)", "Wróć do nieba (Esc)")}"><small>${L("‹ The sky", "‹ Niebo")}</small><b>${esc(skName(k))}</b><span class="num">${S.skills[k].lvl}</span></button>
          <button class="ss-nav" data-ssa="go" data-id="${esc(next)}" aria-label="${esc(skName(next))}">›</button></div>
        <div class="ss-signw"><div class="ss-bigw"><div class="skc ss-big${planning ? " planning" : ""}${pick ? " pkd" : ""}">${typeof SKYUI !== "undefined" ? SKYUI.svg(k, S, { sel: sel >= 0 ? sel : null, plan, goals: gl }) : ""}</div></div>
        <div class="ss-det${pick && st[pick] ? " pk" : ""}">${detHTML(S, k, st)}</div></div>`;
    } else {
      const cards = list.map((x) => `<button class="ss-card ${x.skill === k ? "on" : ""}" data-ssa="card" data-id="${esc(x.skill)}" aria-pressed="${x.skill === k}" aria-label="${esc(skName(x.skill))} ${x.lvl}">${signSVG(S, x.skill, x.tree ? states(S, x.skill) : null)}<b>${esc(skName(x.skill))}</b><span class="num">${x.lvl}${x.lit ? ` · ★${x.lit}` : ""}</span></button>`).join("");
      body = `<div class="ss-car tw-noswipe" role="list">${cards}${extraCards}</div><div class="ss-info" aria-live="polite">${infoHTML(S, k)}</div>`;
    }
    return `<div class="panel ss ss-${view}" data-ss="${esc(k)}">${skyDust()}<div class="ss-aur" aria-hidden="true"><i></i><i></i></div>${lvlHTML ? `<div class="ss-lvl">${lvlHTML}</div>` : ""}${top}${body}${planBar(S)}</div>`;
  }

  // ------------------------------------------------------------ behaviour (browser)
  const reduce = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
  const sound = (k) => { try { if (typeof SOUND !== "undefined") SOUND.fx(k); } catch { /* sound never breaks the game */ } };
  let host = {};
  function mount(h) { host = h || {}; }
  const say = (m) => { if (m) try { host.toast?.(m); } catch { /* no toast */ } };
  const keep = () => { try { host.persist?.(); } catch { /* saved on the next tick */ } };
  const refresh = () => { try { ui().refresh?.(); } catch { /* ignore */ } };
  /* after the panel is drawn: fill the screen, put the chosen sign in the middle, play a fly-in / star lighting */
  function after(root) {
    const el = (root || document).querySelector(".ss"); if (!el) return;
    fitHeight(el);
    const car = el.querySelector(".ss-car");
    if (car) {
      const on = car.querySelector(".ss-card.on");
      // a redraw while the sky is being swiped keeps it where the finger left it (else: the chosen sign in the middle)
      if (Date.now() - carT < 900 && carPos != null) { car.scrollLeft = carPos; setTimeout(() => settle(car), 120); }
      else if (on) { car.scrollLeft = on.offsetLeft - (car.clientWidth - on.offsetWidth) / 2; carKey = on.dataset.id; }
      wireCar(car);
    }
    const big = el.querySelector(".ss-big"); if (big) { wireBig(big); readable(big); clearOfCard(el, big); if (keyFocus) { keyFocus = false; const g = big.querySelector("g.st.sel circle.core"); if (g) { const r = g.getBoundingClientRect(), b = big.getBoundingClientRect(); if (r.left < b.left + 30 || r.right > b.right - 30 || r.top < b.top + 30 || r.bottom > b.bottom - 30) { big.scrollLeft += r.left - (b.left + b.width / 2); big.scrollTop += r.top - (b.top + b.height / 2); } } } }
    if (fly) { const t = el.querySelector(fly === "in" ? ".ss-bigw" : ".ss-car"); if (t && !reduce()) { t.classList.add(fly === "in" ? "ss-flyin" : "ss-flyout"); setTimeout(() => t.classList.remove("ss-flyin", "ss-flyout"), 700); } fly = ""; }
    if (took) {
      const S = save(), t0 = took; took = null;
      if (S && PERKS.rank(S, t0.id) > t0.rk) {
        const i = (PERKS.TREES[t0.skill] || []).findIndex((p) => p[0] === t0.id), g = el.querySelector(`.ss-big g[data-sk-perk="${i}"]`);
        if (g) { g.classList.add("lit-now"); setTimeout(() => g.classList.remove("lit-now"), 1400); }
        sound("spell"); try { navigator.vibrate?.(18); } catch { /* no buzz */ }
      }
    }
  }
  /* a sign opens close enough to read its names (13 px and up); pinch / wheel / − can still pull back */
  const opened = new Set();
  function readable(big) {
    const sv = big.querySelector("svg[data-w]"); if (!sv || typeof SKYUI === "undefined") return;
    const key = sv.dataset.sky + "|" + sv.dataset.mode; if (opened.has(key)) return;
    const go = () => {
      if (!big.isConnected || !big.clientWidth) return;
      opened.add(key);
      const W = +sv.dataset.w, z = (parseFloat(sv.style.width) || W) / W, fs = parseFloat(sv.style.getPropertyValue("--skfs")) || 12, want = 13.2 / fs;
      if (z >= want) return;
      const fx = (+sv.dataset.fx || W / 2) * z - big.scrollLeft, fy = (+sv.dataset.fy || 0) * z - big.scrollTop;
      SKYUI.setZoom(big, want, fx, fy);
    };
    if (sv.dataset.fit) go(); else setTimeout(go, 160);
  }
  /* a phone's perk card covers the lower sky: slide the sky so the picked star sits above it */
  function clearOfCard(el, big) {
    const det = el.querySelector(".ss-det.pk"), g = big.querySelector("g.st.sel circle.core"); if (!det || !g) return;
    if (getComputedStyle(det).position !== "absolute") return;
    const go = () => { const top = det.getBoundingClientRect().top, r = g.getBoundingClientRect(), b = big.getBoundingClientRect(); if (r.bottom > top - 24) big.scrollTop += r.bottom - (top - 24) + Math.min(40, (top - b.top) / 4); else if (r.top < b.top + 8) big.scrollTop -= b.top + 40 - r.top; };
    go(); setTimeout(go, 200);   // again once the sky's zoom and scroll are settled (skyui.js fit)
  }
  function fitHeight(el) {
    try {
      // fill down to whatever is pinned at the bottom (the phone's tab bar, the PC's bar); taller content may still scroll
      const r = el.getBoundingClientRect(); let bottom = innerHeight;
      for (const b of document.querySelectorAll("#tabs,#pcbar")) { const tb = b.getBoundingClientRect(); if (tb.height && tb.top > innerHeight / 2) bottom = Math.min(bottom, tb.top); }
      const h = Math.round(bottom - Math.max(0, r.top + scrollY) - 6);
      el.style.minHeight = Math.max(400, h) + "px";
      el.classList.toggle("ss-short", h < 470);
    } catch { /* keep the CSS height */ }
  }
  /* the sky: the card nearest the middle is the chosen sign (updates the text below, no full redraw) */
  function wireCar(car) {
    if (car.dataset.ssw) return; car.dataset.ssw = "1";
    let t = 0;
    car.addEventListener("scroll", () => { carPos = car.scrollLeft; carT = Date.now(); clearTimeout(t); t = setTimeout(() => settle(car), 90); }, { passive: true });
    // PC: drag the sky with the mouse, the wheel slides it
    let drag = null;
    car.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button === 0) drag = { x: e.clientX, l: car.scrollLeft, moved: 0 }; });
    addEventListener("pointermove", (e) => { if (!drag) return; const dx = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(dx)); if (drag.moved > 4) { car.scrollLeft = drag.l - dx; car.classList.add("drag"); } });
    addEventListener("pointerup", () => { if (!drag) return; const m = drag.moved; drag = null; car.classList.remove("drag"); if (m > 6) { const kill = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener("click", kill, true); setTimeout(() => document.removeEventListener("click", kill, true), 60); settle(car); } });
    car.addEventListener("wheel", (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && !e.shiftKey) { e.preventDefault(); car.scrollLeft += e.deltaY; } }, { passive: false });
  }
  function settle(car) {
    if (!car.isConnected) return;
    const mid = car.scrollLeft + car.clientWidth / 2; let best = null, bd = 1e9;
    for (const c of car.querySelectorAll(".ss-card")) { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = c; } }
    if (!best || best.dataset.id === carKey) return;
    choose(best.dataset.id, false);
  }
  /* make k the chosen sign in the sky without a full redraw */
  function choose(k, scroll = true) {
    const S = save(); if (!S || !S.skills[k]) return;
    carKey = k; setCur(k); pick = null;
    const el = document.querySelector(".ss"); if (!el) return;
    el.dataset.ss = k;
    el.querySelectorAll(".ss-card").forEach((c) => { const on = c.dataset.id === k; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); if (on && scroll) { const car = c.parentElement; car.scrollTo({ left: c.offsetLeft - (car.clientWidth - c.offsetWidth) / 2, behavior: reduce() ? "auto" : "smooth" }); } });
    const inf = el.querySelector(".ss-info"); if (inf) inf.innerHTML = infoHTML(S, k);
    sound("click");
  }
  /* the sign's sky: the wheel zooms (no Ctrl needed on a PC), the mouse drags it around; a swipe on the name moves on */
  function wireBig(big) {
    if (big.dataset.ssw) return; big.dataset.ssw = "1";
    big.addEventListener("wheel", (e) => {
      if (e.ctrlKey || typeof SKYUI === "undefined") return;   // Ctrl + wheel / pinch: skyui.js already zooms
      e.preventDefault(); const r = big.getBoundingClientRect(), sv = big.querySelector("svg[data-w]"); if (!sv) return;
      const z = (parseFloat(sv.style.width) || +sv.dataset.w) / +sv.dataset.w;
      SKYUI.setZoom(big, z * Math.exp(-e.deltaY * 0.0018), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    let drag = null;
    big.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button === 0) drag = { x: e.clientX, y: e.clientY, l: big.scrollLeft, t: big.scrollTop, m: 0 }; });
    big.addEventListener("pointermove", (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m = Math.max(drag.m, Math.abs(dx) + Math.abs(dy)); if (drag.m > 5) { big.scrollLeft = drag.l - dx; big.scrollTop = drag.t - dy; big.classList.add("drag"); } });
    const up = () => { if (!drag) return; const m = drag.m; drag = null; big.classList.remove("drag"); if (m > 6) { const kill = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener("click", kill, true); setTimeout(() => document.removeEventListener("click", kill, true), 60); } };
    big.addEventListener("pointerup", up); big.addEventListener("pointerleave", up);
  }
  function step(d) {
    const S = save(); if (!S) return;
    const list = signs(S).map((x) => x.skill), i = Math.max(0, list.indexOf(cur()));
    const k = list[(i + d + list.length) % list.length];
    if (view === "sign") { if (!(PERKS.TREES[k] || []).length) { setCur(k); pick = null; view = "sky"; refresh(); return; } setCur(k); pick = null; fly = "in"; sound("page"); refresh(); }
    else choose(k);
  }
  /* the nearest star in a direction from the picked one (or the sky's focus star); straight lines win ties */
  function moveStar(el, [dx, dy]) {
    const S = save(), k = cur(), tree = PERKS.TREES[k] || []; if (!S || !tree.length) return;
    const gs = [...el.querySelectorAll(".ss-big g.st[data-sk-perk]")].map((g) => { const c = g.querySelector("circle.core"); return { i: +g.dataset.skPerk, x: +c.getAttribute("cx"), y: +c.getAttribute("cy") }; });
    if (!gs.length) return;
    const sv = el.querySelector(".ss-big svg[data-w]"), from = pick ? gs.find((g) => tree[g.i]?.[0] === pick) : null;
    const o = from || { x: +(sv?.dataset.fx || 0), y: +(sv?.dataset.fy || 0), i: -1 };
    let best = null, bs = Infinity;
    for (const g of gs) {
      if (g.i === o.i) continue;
      const vx = g.x - o.x, vy = g.y - o.y, along = vx * dx + vy * dy; if (along <= 2) continue;
      const side = Math.abs(vx * dy - vy * dx), sc = along + side * 2.2;
      if (sc < bs) { bs = sc; best = g; }
    }
    if (!best && !from) best = gs.reduce((a, g) => (Math.hypot(g.x - o.x, g.y - o.y) < Math.hypot(a.x - o.x, a.y - o.y) ? g : a), gs[0]);
    if (!best) return;
    pick = tree[best.i][0]; keyFocus = true; sound("click"); refresh();
  }
  /* Enter on a picked star: plan it while planning, else take it if you can */
  function lightPick(el) {
    const S = save(); if (!S || !pick) return;
    if (planning) { say(planTap(S, pick)); keep(); refresh(); return; }
    const b = el.querySelector(".ss-perk [data-act=perk]:not([disabled])");
    if (b) b.click(); else sound("ui");
  }
  let keyFocus = false;
  function zoomIn(k) { const S = save(); if (k && S?.skills[k]) setCur(k); if (!(PERKS.TREES[cur()] || []).length) return; view = "sign"; pick = null; fly = "in"; opened.clear(); if (typeof SKYUI !== "undefined") SKYUI.refocus?.(); sound("page"); refresh(); }
  function zoomOut() { view = "sky"; pick = null; fly = "out"; sound("page"); refresh(); }
  if (live) {
    document.addEventListener("click", (e) => {
      const tk = e.target.closest?.(".ss [data-act=perk]");
      if (tk) { const S = save(), id = tk.dataset.id, p = PERKS.BY_ID[id]; if (S && p) took = { id, rk: PERKS.rank(S, id), skill: p.skill }; return; }   // ui.js takes it; after() lights it
      const st = e.target.closest?.(".ss-big [data-sk-perk]");
      if (st) {
        e.stopImmediatePropagation();   // skyui.js's "scroll to the perk row" has no list here
        const S = save(), k = cur(), p = (PERKS.TREES[k] || [])[+st.dataset.skPerk]; if (!S || !p) return;
        if (planning) { const m = planTap(S, p[0]); pick = p[0]; if (m) { say(m); } sound("click"); keep(); }
        else { pick = pick === p[0] ? null : p[0]; sound("click"); }
        refresh(); return;
      }
      const a = e.target.closest?.("[data-ssa]"); if (!a || !a.closest(".ss")) return;
      const S = save(); if (!S) return;
      switch (a.dataset.ssa) {
        case "card": if (a.dataset.id === cur() && a.classList.contains("on")) zoomIn(a.dataset.id); else choose(a.dataset.id); break;
        case "in": zoomIn(a.dataset.id); break;
        case "out": zoomOut(); break;
        case "go": setCur(a.dataset.id); pick = null; fly = "in"; sound("page"); refresh(); break;
        case "pick": pick = a.dataset.id; sound("click"); refresh(); break;
        case "unpick": pick = null; refresh(); break;
        case "plan": planning = !planning; sound("click"); refresh(); break;
        case "plan1": { const m = planTap(S, a.dataset.id); if (m) say(m); refresh(); break; }
        case "planclear": planClear(S); keep(); refresh(); break;
      }
    }, true);
    // a swipe on the sign's name bar moves to the next / previous sign
    let sw = null;
    document.addEventListener("touchstart", (e) => { const h = e.target.closest?.("[data-ss-swipe]"); sw = h && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null; }, { passive: true });
    document.addEventListener("touchend", (e) => {
      if (!sw) return; const t = e.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y, ms = Date.now() - sw.t; sw = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5 && ms < 900) step(dx < 0 ? 1 : -1);
    }, { passive: true });
    // PC keys while the sky is on screen. The sky: ← → signs, Enter in. A sign: arrows / W A S D walk the stars, Enter / E /
    // Space light (or plan) the picked one, [ ] or PageUp / PageDown the next sign, Esc / Backspace out, + − zoom. P plan.
    // On the window, capturing: before the map's W A S D (pcmap.js) and the tab letters (desktop.js), like perkkeys.js
    addEventListener("keydown", (e) => {
      const el = document.querySelector(".ss"); if (!el || !el.isConnected || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (document.getElementById("modal") || document.querySelector("#sky,#tw.on,.lu-over")) return;
      const t = e.target, tag = (t && t.tagName) || "";
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || t?.isContentEditable) return;
      if (t && t.closest?.(".mn-sub,.twbar-tabs,[role=tablist]")) return;   // a focused tab row keeps its own arrows (slidetabs)
      const k = e.key;
      const stop = () => { e.preventDefault(); e.stopPropagation(); };
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1], A: [-1, 0], D: [1, 0], W: [0, -1], S: [0, 1] }[k];
      if (view === "sign" && dir) { stop(); moveStar(el, dir); return; }   // inside a sign: walk the stars, like Skyrim
      if (view === "sign" && (k === "Enter" || k === " " || k === "e" || k === "E") && pick && !(t && t.closest?.("button"))) { stop(); lightPick(el); return; }
      if (view === "sign" && (k === "PageDown" || k === "PageUp" || k === "]" || k === "[")) { stop(); step(k === "PageDown" || k === "]" ? 1 : -1); return; }
      if (k === "ArrowLeft" || k === "ArrowRight") { stop(); step(k === "ArrowRight" ? 1 : -1); return; }
      if (k === "Enter" && view === "sky" && !(t && t.closest?.("button") && !t.closest(".ss-card"))) { stop(); zoomIn(cur()); return; }
      if ((k === "Escape" || k === "Backspace") && view === "sign") { stop(); if (pick) { pick = null; refresh(); } else zoomOut(); return; }
      if ((k === "+" || k === "=" || k === "-") && view === "sign" && typeof SKYUI !== "undefined") { const big = el.querySelector(".ss-big"), sv = big?.querySelector("svg[data-w]"); if (sv) { stop(); const z = (parseFloat(sv.style.width) || +sv.dataset.w) / +sv.dataset.w; SKYUI.setZoom(big, k === "-" ? z / 1.25 : z * 1.25); } return; }
      if ((k === "p" || k === "P") && !e.repeat) { stop(); planning = !planning; refresh(); }
    }, true);
    addEventListener("resize", () => { const el = document.querySelector(".ss"); if (el) fitHeight(el); });
  }
  /* the sky opens on the sky (not inside a sign) each time you come to the Skills page from elsewhere */
  function reset() { view = "sky"; pick = null; opened.clear(); }
  return { mount, signs, states, goals, planOf, planPath, planTap, planDrop, planClear, planSum, planNext, signGeo, html, after, reset, step, zoomIn, zoomOut,
    get view() { return view; }, set view(v) { view = v === "sign" ? "sign" : "sky"; }, get planning() { return planning; }, set planning(v) { planning = !!v; }, get pick() { return pick; }, set pick(v) { pick = v; } };
})();
