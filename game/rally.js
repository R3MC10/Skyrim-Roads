/* rally.js: world events for everyone (survey round 5, wish 6). [OURS]
   The great world events (greatevents.js: a dragon assault on a town, a Daedric rift, a siege of a capital, a great
   fair) already let every player fight and fill one shared bar. This adds the town's side of it, for everyone who is
   there, fighter or not, party or not: the RALLY.
   - While an event is announced or on, everyone standing at its place can help: crew the ballistas, put out fires,
     carry the wounded, bring arrows to the walls, shore up the gate, seal the cracks, raise the fair's stalls, cook for
     the crowd, play for them... Each job uses one of your skills (and sometimes something from your pack: arrows,
     firewood, food, a potion, a soul gem: those count double). Every job can be done again after 3 minutes.
   - All of it fills ONE shared rally bar for that event, summed over every player's own record (collection "together",
     kind "rally", one record per player per event, only ever written by its owner). The bar needs more the more people
     help, so it means something with 2 friends and with 20.
   - At 25%, 50%, 75% and 100% everyone who helped (5 points or more) takes a reward: gold and practice, and at 100% a
     town's blessing for an hour (more health, faster healing) and, once, the title Heart of the Town.
   - The Together tab shows the event, its countdown, the fight's own bar (greatevents.js) and the rally bar, with a
     button to the event itself. */
const RALLY = (() => {
  const TG = () => TOGETHER;
  const DAY = 86400, CD = 180, CAP = 60, MILES = [0.25, 0.5, 0.75, 1], MIN_P = 5;
  const nowS = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const T = (en, v) => (typeof I18N !== "undefined" && I18N.t ? I18N.t(en, v) : v ? en.replace(/\{(\w+)(:lc)?\}/g, (m, k, lc) => (k in v ? (lc ? String(v[k]).toLowerCase() : String(v[k] ?? "")) : m)) : en);
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ic = (n) => (typeof GI !== "undefined" && GI.ch ? GI.ch(n) : "");
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ITEMS = () => (typeof D !== "undefined" && D.ITEMS ? D.ITEMS : {});
  const isAmmo = (id) => (ITEMS()[id] || {}).slot === "ammo";
  const isFood = (id) => (ITEMS()[id] || {}).slot === "food";
  const isHeal = (id) => { const r = (ITEMS()[id] || {}).restore; return !!r && r[0] === "health"; };
  const isGem = (id) => /^soul_gem/.test(id);
  const isWood = (id) => id === "mat_firewood";
  const isIron = (id) => id === "mat_iron";
  /* jobs per kind: skill, what it may use from your pack (n of it), icon */
  const JOBS = {
    dragon: [
      { id: "ballista", name: "Crew a ballista", text: "Wind, aim, loose. Arrows from your quiver help.", skill: "Archery", use: [isAmmo, 10], icon: "bow" },
      { id: "fires", name: "Put out the fires", text: "Buckets and frost spells, house by house.", skill: "Alteration", alt: "Destruction", icon: "flame" },
      { id: "wounded", name: "Carry the wounded", text: "Drag them to the temple; a healing potion saves one.", skill: "Restoration", use: [isHeal, 1], icon: "heart" } ],
    siege: [
      { id: "arrows", name: "Arrows to the walls", text: "Bring arrows (or iron for the fletchers) to the archers.", skill: "Archery", use: [(id) => isAmmo(id) || isIron(id), 10], icon: "bow" },
      { id: "gate", name: "Shore up the gate", text: "Beams and nails against the ram. Firewood helps.", skill: "Smithing", alt: "Athletics", use: [isWood, 3], icon: "door" },
      { id: "wounded", name: "Tend the wounded", text: "Bandages and prayers; a healing potion saves one.", skill: "Restoration", use: [isHeal, 1], icon: "heart" } ],
    rift: [
      { id: "seal", name: "Seal the cracks", text: "Bind the rift's edges. A soul gem holds them shut.", skill: "Conjuration", alt: "Enchanting", use: [isGem, 1], icon: "rift" },
      { id: "lead", name: "Lead the villagers out", text: "Calm voices and a clear road.", skill: "Speechcraft", alt: "Etiquette", icon: "people" },
      { id: "ward", name: "Hold a ward over the road", text: "Keep the imps off the refugees.", skill: "Restoration", alt: "Alteration", icon: "shield" } ],
    fair: [
      { id: "stalls", name: "Raise the stalls", text: "Poles, canvas and a lot of shouting. Firewood helps.", skill: "Athletics", use: [isWood, 3], icon: "pavilion" },
      { id: "cook", name: "Cook for the crowd", text: "A pot the size of a cart. Bring food.", skill: "Alchemy", use: [isFood, 2], icon: "stew" },
      { id: "play", name: "Play for the crowd", text: "A song, a story, a juggling act.", skill: "Speechcraft", alt: "Pickpocket", icon: "music" } ],
  };
  const KIND = { dragon: "Dragon assault", rift: "Otherworld rift", siege: "Siege", fair: "Town fair" };

  // ---------------------------------------------------------------- the event and the shared bar
  function event(t = nowS()) { try { if (typeof GREATEV === "undefined") return null; const ev = GREATEV.current(t); return ev && t < ev.end ? ev : null; } catch { return null; } }
  const recId = (ev, uid) => `rl-${ev.id}-${String(uid).slice(-10)}`;
  const recs = (ev) => TG().all("rally").filter((d) => d.ev === ev.id);
  /* the bar: needs more the more people help (each counts up to CAP) */
  function bar(ev, list = recs(ev)) {
    const ppl = list.filter((d) => (+d.p || 0) > 0), n = ppl.length;
    const total = ppl.reduce((a, d) => a + clamp(+d.p || 0, 0, CAP), 0), need = 40 + 25 * Math.max(1, n);
    return { total, need, frac: clamp(total / need, 0, 1), n, list: ppl.sort((a, b) => (b.p || 0) - (a.p || 0)) };
  }
  const skillOf = (s, k) => (s && s.skills && s.skills[k] ? s.skills[k].lvl : 15);
  /* points for one job: your skill (or its stand-in) and what you bring */
  function points(s, job, brought) { const sk = Math.max(skillOf(s, job.skill), job.alt ? skillOf(s, job.alt) : 0); return Math.round(3 + sk / 15 + (brought ? 4 : 0)); }
  const here = (S, ev) => !!ev && S.location === ev.place && !(S.trip && S.trip.status) && !S.dungeon;
  function mineRec(S, ev) { const d = TG().get(recId(ev, S.id)); return d && d.ev === ev.id ? d : null; }
  /* do a job: { pts, text } or { err } (the record write is done by the caller) */
  function work(S, ev, jobId, t = nowS()) {
    if (!ev) return { err: T("There's no great event right now.") };
    if (!here(S, ev)) return { err: T("The rally is in {place}. Get there first.", { place: ev.place }) };
    if (t < ev.warn) return { err: T("Nothing to do yet.") };
    const job = (JOBS[ev.kind] || []).find((j) => j.id === jobId); if (!job) return { err: T("No such job.") };
    const cur = mineRec(S, ev) || { p: 0, cd: {} };
    if ((cur.p || 0) >= CAP) return { err: T("You've done all you can here. Others can still help.") };
    const last = (cur.cd || {})[jobId] || 0; if (t - last < CD) return { err: T("Catch your breath: again in {n} s.", { n: Math.ceil(CD - (t - last)) }) };
    let brought = null;
    if (job.use) {
      const [test, n] = job.use, row = (S.inv || []).filter((r) => test(r.item) && r.qty > 0 && !(G.wornCount && G.wornCount(S, r.id))).sort((a, b) => ((ITEMS()[a.item] || {}).value || 0) - ((ITEMS()[b.item] || {}).value || 0))[0];
      if (row) { const k = Math.min(n, row.qty); G.take(S, row.id, k); brought = `${k} ${(ITEMS()[row.item] || {}).name || row.item}`; }
    }
    const pts = Math.min(CAP - (cur.p || 0), points(S, job, brought));
    const ups = G.useSkill ? G.useSkill(S, Math.max(skillOf(S, job.skill), 0) >= (job.alt ? skillOf(S, job.alt) : 0) ? job.skill : job.alt, 12) || [] : [];
    const doc = { kind: "rally", ev: ev.id, uid: S.id, name: S.name, place: ev.place, p: (cur.p || 0) + pts, cd: { ...(cur.cd || {}), [jobId]: Math.floor(t) }, t: Math.floor(t) };
    return { pts, doc, ups, text: T("{job}: +{n} to the rally.", { job: T(job.name), n: pts }) + (brought ? " " + T("(You brought {what}.)", { what: brought }) : "") };
  }
  /* milestones I can take now (each once per event) */
  function milestones(S, ev, list = recs(ev)) {
    const me = list.find((d) => d.uid === S.id), b = bar(ev, list), got = ((S.rally || {})[ev.id] || []);
    if (!me || (me.p || 0) < MIN_P) return [];
    return MILES.filter((m) => b.frac >= m && !got.includes(m));
  }
  function give(S, ev, m, t = nowS()) {
    S.rally = S.rally || {}; const got = S.rally[ev.id] = S.rally[ev.id] || [];
    if (got.includes(m)) return null; got.push(m);
    for (const k of Object.keys(S.rally)) { const e2 = typeof GREATEV !== "undefined" ? GREATEV.byId(k) : null; if (e2 && t - e2.end > 3 * DAY) delete S.rally[k]; }
    const L = S.level || 1, gold = Math.round((12 + 3 * L) * (m === 1 ? 2 : 1));
    S.gold = (S.gold || 0) + gold;
    const ups = G.useSkill ? G.useSkill(S, "Speechcraft", 20) || [] : [];
    let extra = "";
    if (m === 1) {
      S.fx = (S.fx || []).filter((f) => f.until > t && f.src !== "rally");
      S.fx.push({ key: "max:health", mag: 15, until: t + 3600, name: T("Blessing of {place}", { place: ev.place }), src: "rally" }, { key: "regen:health", mag: 25, until: t + 3600, name: T("Blessing of {place}", { place: ev.place }), src: "rally" });
      extra = " " + T("{place} blesses you: +15 health and faster healing for an hour.", { place: ev.place });
      if (!(S.titles || []).includes("Heart of the Town")) { S.titles = [...(S.titles || []), "Heart of the Town"]; extra += " " + T("New title: {t}.", { t: T("Heart of the Town") }); }
    }
    S.stats = { ...(S.stats || {}), rallies: ((S.stats || {}).rallies || 0) + (m === 1 ? 1 : 0) };
    return { gold, ups, text: T("The rally reached {n}%: {g} gold for your help.", { n: Math.round(m * 100), g: gold }) + extra };
  }

  // ---------------------------------------------------------------- screens
  const barHTML = (frac, cls = "") => `<div class="rl-bar ${cls}"><i style="width:${Math.round(frac * 100)}%"></i>${MILES.map((m) => `<em style="left:${m * 100}%"></em>`).join("")}</div>`;
  function html(S) {
    const t = nowS(), ev = event(t);
    let h = `<h3>${ic("castle")} ${T("World events")}</h3>`;
    if (!ev) {
      const up = typeof GREATEV !== "undefined" ? GREATEV.upcoming(t, 3) : [];
      return h + `<p class="sub">${T("Nothing is happening right now. When a dragon attacks a town, a rift opens, a capital is besieged or a fair comes, everyone there can help.")}</p>` +
        up.map((e) => `<div class="item"><div class="t">${esc(e.name)}<span>${esc(T(KIND[e.kind]))} · ${T("in {n}", { n: GREATEV.clock(e.warn - t) })}</span></div></div>`).join("");
    }
    const b = bar(ev), me = mineRec(S, ev), there = here(S, ev), cd = GREATEV.countdown(ev, t);
    let fight = "";
    try { if (ev.kind !== "fair") { const tl = GREATEV.tally(ev, S); fight = `<p class="sub">${T("The fight: {n}%", { n: Math.round((tl.frac || 0) * 100) })}</p>${barHTML(clamp(tl.frac || 0, 0, 1), "rl-fight")}`; } } catch { /* fine */ }
    h += `<div class="wb-card"><div class="wb-pic"><img src="${{ dragon: "gev-dragon", rift: "gev-rift", siege: "gev-siege", fair: "gev-fair" }[ev.kind]}.webp" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><div class="wb-cap"><b>${esc(ev.name)}</b><span>${esc(T(KIND[ev.kind]))} · ${esc(cd.label)} ${esc(cd.txt)}</span></div></div><div class="tv-in">
      ${fight}<p class="sub">${T("The rally: {n}% · {p} helping", { n: Math.round(b.frac * 100), p: b.n })}</p>${barHTML(b.frac)}
      <button class="btn sm" data-gev="open" data-id="${esc(ev.id)}">${ev.kind === "fair" ? T("Go to the fair") : T("Join the fight")}</button>`;
    if (!there) h += `<p class="sub">${T("Get to {place} to help.", { place: esc(ev.place) })}</p>`;
    else h += `<h4>${T("Help the town")}</h4>` + (JOBS[ev.kind] || []).map((j) => { const left = me && me.cd && me.cd[j.id] ? Math.max(0, Math.ceil(CD - (t - me.cd[j.id]))) : 0;
      return `<div class="item"><div class="t">${ic(j.icon)} ${esc(T(j.name))}<span>${esc(T(j.text))}</span></div><button class="btn sm${left ? "" : " pri"}" data-tg="rlwork" data-id="${j.id}"${left || (me && me.p >= CAP) || t < ev.warn ? " disabled" : ""}>${left ? T("{n} s", { n: left }) : T("Help")}</button></div>`; }).join("");
    h += `<p class="sub">${T("Your part: {n} points.", { n: (me && me.p) || 0 })}</p>`;
    const ms = milestones(S, ev, recs(ev));
    if (ms.length) h += `<button class="btn pri" data-tg="rlclaim">${ic("gold")} ${T("Take my reward ({n})", { n: ms.length })}</button>`;
    if (b.list.length) h += `<h4>${T("Helping now")}</h4><div class="wb-here">${b.list.slice(0, 16).map((d) => `<span class="wb-who${d.uid === S.id ? " me" : ""}">${esc(d.name)} ${clamp(d.p || 0, 0, CAP)}</span>`).join("")}</div>`;
    return h + `</div></div>`;
  }
  async function click(a, el, S) {
    const t = nowS(), ev = event(t);
    if (a === "rlwork") { const r = work(S, ev, el.dataset.id, t); if (r.err) return r.err; await TG().put(recId(ev, S.id), r.doc); return r.text; }
    if (a === "rlclaim") { if (!ev) return ""; const ms = milestones(S, ev); const lines = []; for (const m of ms) { const g = give(S, ev, m, t); if (g) lines.push(g.text); } return lines.join(" "); }
    return "";
  }
  const heard = {};
  function tick(S) {
    const ev = event(); if (!ev) return;
    const b = bar(ev), k = MILES.filter((m) => b.frac >= m).length;
    if (heard[ev.id] == null) { heard[ev.id] = k; return; }
    if (k > heard[ev.id]) { heard[ev.id] = k; const api = TG().api; if (api && api.toast && mineRec(S, ev)) api.toast(T("The rally in {place} reached {n}%! Take your reward in Social → Together.", { place: ev.place, n: Math.round(MILES[k - 1] * 100) })); }
  }
  const badge = (S) => { const ev = event(); return ev ? milestones(S, ev).length ? 1 : 0 : 0; };
  if (typeof TOGETHER !== "undefined") TOGETHER.section({ id: "rally", order: 50, name: "World events", icon: ic("castle"), gate: "co_rally", level: 11, html, click, tick, badge, owns: (a) => /^rl/.test(a) });

  return { JOBS, CD, CAP, MILES, MIN_P, event, recId, bar, points, work, milestones, give, html, click, tick, badge };
})();
if (typeof module !== "undefined") module.exports = RALLY;
