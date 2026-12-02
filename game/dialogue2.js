/* dialogue2.js: conversations for the new campaign (hidden behind CAMPAIGN2.on). [OURS]
   Survey: "Skyrim-style list of topics + BG3-style portraits and close-up + companions interject; skill checks with Speech
   and any skill (Alchemy spots poison, Smithing judges a blade); in a party the leader talks, the others watch; text only."

   ---- DATA FORMAT (for content authors; every text is either "English" or { en: "…", pl: "…" }) ----
   DIALOGUE2.register("id", {
     who: { name: {en,pl}, title?: {en,pl}, comp?: "companionId", art?: "npcKey" },   // who you talk to (left portrait)
     party?: true,                     // a story talk: in a party only the leader speaks, the others watch
     tags?: ["town", "crime"],         // what the talk is about; companions' interjections match these
     start: "hello",                   // first node (or a function S => nodeId)
     nodes: {
       hello: {
         say: {en,pl},                 // what they say (the {hero} and {name} placeholders are filled in)
         do?: [effects],               // effects run when the node is reached
         tags?: ["bribe"],             // extra tags for interjections at this node
         opts: [{
           text: {en,pl},              // the topic / reply in the list
           if?: cond,                  // hidden unless true
           check?: { skill: "Speech", dc: 40, kind: "persuade" | "intimidate" | "bribe" | any },   // a roll
           go?: "node", ok?: "node", fail?: "node",   // where it leads (ok/fail for checks)
           do?: [effects], okDo?: [effects], failDo?: [effects],
           end?: true                  // closes the talk after this option
         }]
       }
     }
   });
   cond: { flag, notFlag, skill: ["Smithing", 30], level, gold, item: "id", comp: "id" (that companion is with you),
           loyal: ["id", 60], race: "nord", any: [cond…], all: [cond…], not: cond }
   effects: { flag }, { unflag }, { gold: ±n }, { item: "id", qty }, { loyal: ["id"|"*", ±n] }, { recruit: "id" },
            { saga: ["id", "next"|stageIndex] }, { xp: ["Speech", n] }, { note: {en,pl} }, { fn: (S) => … }
   Checks roll d100 against your skill: chance = 50 + skill - dc (+10 for a matching perk-ish bonus), 5–95%. The roll is
   seeded by the hero, the talk and the step, so every phone that watches sees the same dice.

   DIALOGUE2.hooks({ save, state, party, cards }) is called once by ui.js. DIALOGUE2.open(S, id) shows it. */
const DIALOGUE2 = (() => {
  const TALKS = {};
  const INTER = [];   // interjection providers: (S, talk, node, sess) => [{ who, line, opt? }]
  let H = { save: null, state: null, party: null, cards: null };
  let cur = null;     // the open session
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "pl" : "en"; } catch (e) { return "en"; } };
  const L = (x) => (x == null ? "" : typeof x === "string" ? x : lang() === "pl" ? FINPL(x.pl ?? x.en ?? "") : x.en ?? "");   // [nc-pl] Polish gets the heroine forms (-łaś, {g:…|…})
  const FINPL = ((s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } });
  const T = (x) => { try { if (lang() === "pl" && typeof I18N !== "undefined" && I18N.tr) { const r = I18N.tr(String(x)); if (r != null) return r; } } catch (e) { /* English */ } return x; };
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const fill = (S, t) => String(t).replace(/\{hero\}/g, S?.name || "you").replace(/\{name\}/g, S?.name || "you");

  function register(id, def) { TALKS[id] = { id, ...def }; return TALKS[id]; }
  const get = (id) => TALKS[id] || null;
  function interject(fn) { if (typeof fn === "function") INTER.push(fn); }
  function hooks(h) { H = { ...H, ...(h || {}) }; }

  // ---- conditions and effects
  const ALIAS = { Speech: "Speechcraft", Persuasion: "Speechcraft", Intimidation: "Speechcraft" };
  const skName = (n) => ALIAS[n] || n || "Speechcraft";
  const skill = (S, n) => {
    n = skName(n);
    try { if (typeof G !== "undefined" && G.skill && S.skills?.[n]) return G.skill(S, n); } catch (e) { /* plain number below */ }
    const v = S?.skills?.[n]; return typeof v === "number" ? v : v?.lvl ?? 15;
  };
  const hasItem = (S, id) => (S.inv || []).some((r) => (r.item || r.id) === id && (r.qty ?? 1) > 0);
  function cond(S, c) {
    if (!c) return true;
    if (typeof c === "function") { try { return !!c(S); } catch (e) { return false; } }
    const fl = S.nc2f || {};
    if (c.flag && !fl[c.flag]) return false;
    if (c.notFlag && fl[c.notFlag]) return false;
    if (c.skill && skill(S, c.skill[0]) < c.skill[1]) return false;
    if (c.level && (S.level || 1) < c.level) return false;
    if (c.gold && (S.gold || 0) < c.gold) return false;
    if (c.item && !hasItem(S, c.item)) return false;
    if (c.comp && S.follower?.id !== c.comp) return false;
    if (c.loyal && (typeof COMPANIONS !== "undefined" ? COMPANIONS.loyalty(S, c.loyal[0]) : 0) < c.loyal[1]) return false;
    if (c.race && S.race !== c.race) return false;
    if (c.any && !c.any.some((x) => cond(S, x))) return false;
    if (c.all && !c.all.every((x) => cond(S, x))) return false;
    if (c.not && cond(S, c.not)) return false;
    return true;
  }
  function effects(S, list, out = []) {
    for (const e of list || []) {
      try {
        if (e.flag) (S.nc2f = S.nc2f || {})[e.flag] = 1;
        if (e.unflag && S.nc2f) delete S.nc2f[e.unflag];
        if (e.gold) S.gold = Math.max(0, (S.gold || 0) + e.gold);
        if (e.item) { if (typeof G !== "undefined" && G.give && typeof D !== "undefined" && D.ITEMS[e.item]) G.give(S, e.item, e.qty || 1); else (S.inv = S.inv || []).push({ item: e.item, qty: e.qty || 1 }); }
        if (e.loyal && typeof COMPANIONS !== "undefined") COMPANIONS.addLoyalty(S, e.loyal[0] === "*" ? S.follower?.id : e.loyal[0], e.loyal[1]);
        if (e.recruit && typeof COMPANIONS !== "undefined") { const m = COMPANIONS.recruit(S, e.recruit); if (m) out.push(m); }
        if (e.saga && typeof COMPANIONS !== "undefined") { const m = COMPANIONS.sagaStep(S, e.saga[0], e.saga[1]); if (m) out.push(m); }
        if (e.xp && typeof G !== "undefined" && G.useSkill) G.useSkill(S, skName(e.xp[0]), e.xp[1]);
        if (e.note) out.push(L(e.note));
        if (e.fn) { const r = e.fn(S); if (typeof r === "string") out.push(r); }
      } catch (err) { /* one bad effect never breaks the talk */ }
    }
    return out;
  }

  // ---- checks: a seeded d100
  function chance(S, ch) {
    const sk = skill(S, ch.skill || "Speech");
    let bonus = 0;
    if (ch.kind === "bribe") bonus += Math.min(15, Math.floor((S.gold || 0) / 200));
    if (ch.kind === "intimidate" && (S.level || 1) >= 20) bonus += 5;
    return Math.max(5, Math.min(95, Math.round(50 + sk - (ch.dc || 40) + bonus)));
  }
  function roll(S, sess, key) { return (hash(`${S?.id || S?.name || "hero"}|${sess.id}|${key}|${sess.n}`) % 100) + 1; }

  // ---- sessions (pure: tests drive these without a page)
  function start(S, id) {
    const t = get(id); if (!t) return null;
    const node = typeof t.start === "function" ? t.start(S) : t.start;
    const sess = { id, node, n: 0, hist: [], last: null, ended: false };
    enter(S, sess, node);
    return sess;
  }
  function enter(S, sess, nodeId) {
    const t = get(sess.id), n = t?.nodes?.[nodeId];
    if (!n) { sess.ended = true; return; }
    sess.node = nodeId;
    const said = effects(S, n.do);
    sess.hist.push({ who: "npc", text: fill(S, L(n.say)) });
    for (const x of said) sess.hist.push({ who: "note", text: x });
    sess.inter = interjections(S, t, n, sess);
    for (const i of sess.inter) if (i.line) sess.hist.push({ who: "comp", name: i.who, text: i.line });
  }
  function interjections(S, t, n, sess) {
    const out = [];
    const fid = S?.follower?.id;
    if (fid && t.interject && t.interject[fid] && !sess.ij) { sess.ij = 1; const nm = typeof COMPANIONS !== "undefined" && COMPANIONS.comp(fid) ? L(COMPANIONS.comp(fid).short || COMPANIONS.comp(fid).name) : fid; out.push({ who: nm, line: L(t.interject[fid]) }); }
    for (const fn of INTER) { try { for (const x of fn(S, t, n, sess) || []) if (x) out.push(x); } catch (e) { /* skip */ } }
    return out.slice(0, 2);
  }
  function options(S, sess) {
    const t = get(sess.id), n = t?.nodes?.[sess.node]; if (!n || sess.ended) return [];
    const list = (n.opts || []).map((o, i) => ({ o, i })).filter(({ o }) => cond(S, o.if));
    const extra = (sess.inter || []).filter((x) => x.opt).map((x, j) => ({ o: x.opt, i: 1000 + j, comp: x.who }));
    return [...list, ...extra].map(({ o, i, comp }) => ({ i, text: fill(S, L(o.text)), check: o.check ? { ...o.check, pct: chance(S, o.check) } : null, end: !!o.end, comp: comp || null }));
  }
  function choose(S, sess, i) {
    const t = get(sess.id), n = t?.nodes?.[sess.node]; if (!n || sess.ended) return null;
    const o = i >= 1000 ? (sess.inter || []).filter((x) => x.opt)[i - 1000]?.opt : (n.opts || [])[i];
    if (!o || !cond(S, o.if)) return null;
    sess.n++;
    sess.hist.push({ who: "hero", text: fill(S, L(o.text)) });
    const res = { ok: true, roll: null };
    const notes = effects(S, o.do);
    let next = o.go;
    if (o.check) {
      const pct = chance(S, o.check), r = roll(S, sess, `${sess.node}#${i}`);
      res.roll = { r, pct, ok: r <= pct, skill: o.check.skill || "Speech" };
      res.ok = res.roll.ok;
      notes.push(...effects(S, res.ok ? o.okDo : o.failDo));
      next = (res.ok ? o.ok : o.fail) || o.go;
      if (res.ok && typeof G !== "undefined" && G.useSkill) { try { G.useSkill(S, skName(o.check.skill), 2); } catch (e) { /* xp is a bonus */ } }
      sess.hist.push({ who: "roll", text: `${T(o.check.skill || "Speech")} ${res.roll.r} / ${pct} — ${res.ok ? T("Success") : T("Failed")}`, ok: res.ok });
    }
    for (const x of notes) sess.hist.push({ who: "note", text: x });
    sess.last = res;
    if (o.end || !next) sess.ended = true; else enter(S, sess, next);
    return res;
  }

  // ---- party: the leader speaks, the others watch (shared through the player card, no extra network)
  function partyInfo() { try { const p = H.party && H.party(); const S = H.state && H.state(); return p && S ? { party: p, leader: p.leader === S.id } : null; } catch (e) { return null; } }
  function shareState() {
    if (!cur || cur.watch) return null;
    const h = cur.sess.hist.slice(-4);
    return { id: cur.sess.id, node: cur.sess.node, h: h.map((x) => [x.who, String(x.text).slice(0, 160)]), end: !!cur.sess.ended };
  }
  /* teammates' cards: if the leader is talking, show it read-only */
  let watchHidden = null;
  function watchCards(S, cards) {
    if (typeof document === "undefined") return;
    const pi = partyInfo(); if (!pi || pi.leader) return;
    // [nc-final] the teammates' cards straight from ui.js: the list companions.js passes is only filled while travelling
    let all = []; try { all = (H.cards && H.cards()) || []; } catch (e) { all = []; }
    const lc = [...all, ...(cards || [])].find((c) => c.id === pi.party.leader && c.dlg);
    const el = document.getElementById("dlg2watch");
    // [stuck3] a leader who closed the app mid-talk leaves an old card behind: don't keep "Your leader is talking" up for ever
    const gone = (c) => { try { if (typeof SOCIAL !== "undefined" && SOCIAL.status) return !SOCIAL.status(c).online; } catch (e) { /* below */ } return c.updated && Date.now() - c.updated > 90000; };
    if (!lc || lc.dlg.end || gone(lc) || watchHidden === lc.dlg.id + "|" + (lc.dlg.h || []).length) { if (el) el.remove(); return; }
    const t = get(lc.dlg.id);
    const html = `<button class="dw-x" data-dwx="${esc(lc.dlg.id + "|" + (lc.dlg.h || []).length)}" aria-label="${esc(T("Hide"))}">×</button><div class="dw-h">${esc(T("Your leader is talking"))}${t ? " · " + esc(L(t.who?.name)) : ""}</div>` +
      lc.dlg.h.map(([w, x]) => `<div class="dw-l dw-${esc(w)}">${esc(x)}</div>`).join("");
    if (el) el.innerHTML = html; else { const d = document.createElement("div"); d.id = "dlg2watch"; d.className = "dlg2watch"; d.innerHTML = html; document.body.appendChild(d);
      d.addEventListener("click", (e) => { const x = e.target.closest && e.target.closest("[data-dwx]"); if (x) { watchHidden = x.dataset.dwx; d.remove(); } }); }   // [stuck3] the strip can be closed; it comes back with the leader's next line
  }

  // ---- the screen (BG3 close-up + Skyrim topic list)
  /* [artkeep] real faces first: your own portrait (painted bust / drawn face), the companion's or NPC's face in the
     game's NPC style (npcart.js; a painted portrait when one lands), and only for things with no face (a coin, a
     voice, a creature) a plain drawn silhouette, never a letter */
  const SIL = `<svg class="dlg2-sil" viewBox="0 0 40 40" aria-hidden="true"><defs><radialGradient id="dlg2silg" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="#5a4a36"/><stop offset="1" stop-color="#1c150e"/></radialGradient></defs><rect width="40" height="40" rx="5" fill="url(#dlg2silg)"/><circle cx="20" cy="15" r="7" fill="#0f0b07" opacity=".85"/><path d="M6 38c1.5-9 7-13 14-13s12.5 4 14 13z" fill="#0f0b07" opacity=".85"/></svg>`;
  function portrait(kind, who) {
    if (kind === "hero") {
      try {
        const S = H.state && H.state();
        if (S && typeof AVATAR !== "undefined") return AVATAR.portrait(S, 96, typeof HEROART !== "undefined" ? HEROART.portrait(S, 96) : undefined);
        if (S && typeof HEROART !== "undefined") return HEROART.portrait(S, 96);
      } catch (e) { /* silhouette */ }
      return SIL;
    }
    try { if (who?.comp && typeof COMPANIONS !== "undefined") { const p = COMPANIONS.portrait(who.comp, 96); if (p) return p; } } catch (e) { /* next */ }
    try {
      if (typeof NPCART !== "undefined") {
        if (who?.art && typeof who.art === "object") return NPCART.portrait(who.art, 96);
        const name = L(who?.name) || "";
        const enName = (who?.name && (who.name.en || who.name)) || "";
        const thing = /^(a|an)\s/i.test(String(enName)) && !/\b(man|woman|girl|boy|stranger|guard|traveller|hunter|smith|priest|bard|soldier|old)\b/i.test(String(enName));
        const p = typeof ARTFALL !== "undefined" && !thing ? ARTFALL.npc(who?.art || "", name, { race: who?.race, sex: who?.sex, role: who?.role }) : null;
        if (p) return NPCART.portrait(p, 96);
      }
    } catch (e) { /* silhouette */ }
    return SIL;
  }
  function render() {
    if (typeof document === "undefined" || !cur) return;
    const S = cur.S, t = get(cur.sess.id), who = t.who || {};
    let el = document.getElementById("dlg2");
    if (!el) { el = document.createElement("div"); el.id = "dlg2"; el.className = "dlg2"; document.body.appendChild(el); el.addEventListener("click", onClick); }
    const opts = cur.watch ? [] : options(S, cur.sess);
    const hist = cur.sess.hist.slice(-6).map((x) => {
      const nm = x.who === "npc" ? L(who.name) : x.who === "hero" ? S.name : x.who === "comp" ? x.name : "";
      return `<div class="dl dl-${x.who}${x.ok === false ? " bad" : x.ok ? " good" : ""}">${nm ? `<b>${esc(nm)}</b> ` : ""}${esc(x.text)}</div>`;
    }).join("");
    const comp = S.follower && typeof COMPANIONS !== "undefined" && COMPANIONS.isComp(S.follower.id) ? `<div class="dlg2-comp">${COMPANIONS.portrait(S.follower.id, 56)}</div>` : "";
    el.innerHTML = `<div class="dlg2-veil"></div>
      <div class="dlg2-stage"><div class="dlg2-npc">${portrait("npc", who)}<div class="dlg2-nm">${esc(L(who.name))}${who.title ? `<small>${esc(L(who.title))}</small>` : ""}</div></div>
        <div class="dlg2-hero">${portrait("hero")}${comp}</div></div>
      <div class="dlg2-box"><div class="dlg2-hist">${hist}</div>
        ${cur.rolling ? `<div class="dlg2-dice"><span>${cur.rolling}</span></div>` : ""}
        <div class="dlg2-opts">${cur.watch ? `<div class="dl dl-note">${esc(T("Your leader does the talking."))}</div>` : opts.map((o) => `<button class="dlg2-o${o.comp ? " c" : ""}" data-o="${o.i}">${o.check ? `<span class="chk">[${esc(T(o.check.skill))} ${o.check.pct}%]</span> ` : ""}${esc(o.check ? String(o.text).replace(/^\s*\[[^\]]*\]\s*/, "") : o.text)}</button>`).join("")}
          ${cur.sess.ended || cur.watch || !opts.length ? `<button class="dlg2-o end" data-x="1">${esc(T("Leave"))}</button>` : ""}</div></div>`;
  }
  function onClick(ev) {
    const b = ev.target.closest("button"); if (!b || !cur || cur.rolling) return;
    if (b.dataset.x) { close(); return; }
    const i = +b.dataset.o; const S = cur.S;
    const o = options(S, cur.sess).find((x) => x.i === i); if (!o) return;
    const finish = () => { cur.rolling = null; choose(S, cur.sess, i); try { H.save && H.save(); } catch (e) { /* saved later */ } render(); };
    if (o.check && !reduced()) {   // a short dice roll so the check feels like one
      let k = 0; cur.rolling = "…"; render();
      const spin = () => { if (!cur) return; k++; cur.rolling = String(1 + ((k * 37) % 100)); render(); if (k < 8) setTimeout(spin, 55); else finish(); };
      setTimeout(spin, 55);
    } else finish();
  }
  const reduced = () => { try { return document.body.classList.contains("reduce-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  function open(S, id, o = {}) {
    if (typeof CAMPAIGN2 !== "undefined" && !CAMPAIGN2.on(S) && !o.force) return "";
    const t = get(id); if (!t || !S) return "";
    const pi = partyInfo();
    const watch = !!(t.party && pi && !pi.leader);
    cur = { S, sess: watch ? { id, node: t.start, n: 0, hist: [{ who: "note", text: T("Your leader does the talking.") }], ended: false } : start(S, id), watch, onClose: o.onClose };
    render();
    return "open";
  }
  function close() {
    if (!cur) return false;
    const c = cur; cur = null;
    if (typeof document !== "undefined") document.getElementById("dlg2")?.remove();
    try { c.onClose && c.onClose(c.sess); } catch (e) { /* closed anyway */ }
    try { H.save && H.save(); } catch (e) { /* later */ }
    return true;
  }
  const isOpen = () => !!cur;
  /* CAMPAIGN2.md §15.4 shape: { who, portrait, closeup, lines: [{ say, topics: [{ id, en, pl, check?, go?, do?, end? }] }],
     interject: { companionId: { en, pl } } } -> a normal talk (line i = node "l<i>", a topic goes to the next line unless
     it names one with go: "l3" or a topic id of a later line's "id") */
  function fromDoc(id, d) {
    const nodes = {}, lines = d.lines || [];
    lines.forEach((ln, i) => {
      nodes[ln.id || "l" + i] = { say: ln.say, do: ln.do, tags: ln.tags, opts: (ln.topics || []).map((tp) => {
        const nxt = tp.go || (lines[i + 1] ? (lines[i + 1].id || "l" + (i + 1)) : null);
        return { text: { en: tp.en, pl: tp.pl }, if: tp.if, check: tp.check, do: tp.do, okDo: tp.okDo, failDo: tp.failDo,
          go: nxt, ok: tp.ok || nxt, fail: tp.fail || nxt, end: tp.end || !nxt };
      }) };
      if (!nodes[ln.id || "l" + i].opts.length) nodes[ln.id || "l" + i].opts = [{ text: { en: "Goodbye.", pl: "Do widzenia." }, end: true }];
    });
    const who = typeof d.who === "string" ? { name: d.name || d.who, art: d.portrait || d.who } : { ...(d.who || {}), art: d.portrait || d.who?.art };
    return register(id, { who, party: d.party, closeup: d.closeup !== false, tags: d.tags, interject: d.interject, start: lines[0]?.id || "l0", nodes });
  }
  return { register, fromDoc, get, interject, hooks, cond, effects, chance, start, options, choose, open, close, isOpen, render, shareState, watchCards, L, TALKS };
})();
const NCD = { add: (id, d) => DIALOGUE2.fromDoc(id, d), get: (id) => DIALOGUE2.get(id) };   // the bible's name for it
if (typeof module !== "undefined") module.exports = DIALOGUE2;
