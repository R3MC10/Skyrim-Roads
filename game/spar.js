/* spar.js: friendly duels anywhere and tournaments for 4 to 8 friends (survey round 5, wish 4). [OURS]
   - SPAR (from level 4): challenge a party member, a friend or anyone standing in the same place. No stake, nothing
     lost: it's fought on throwaway copies of both heroes (arena.js ARENA.duel: your real gear, perks and tactics), the
     loser is only knocked down, never hurt. Both phones work out the same bout from the same seed, so nobody has to
     wait for anyone's fight screen. You learn from it: weapon practice (5 spars a day count, more with the perk or the
     company's Sparring yard), and a tally of wins and losses against each friend.
   - TOURNAMENT (from level 8): anyone in a town can call one: 4 or 8 places, an entry fee (none, 50, 100 or 250 gold).
     Friends there join from Social → Together. The host starts it with 4 or more (empty places are byes); the bracket
     is drawn from the record's id and every bout is seeded, so every phone shows the same bracket. The host calls each
     round; everyone watches the bouts. Prizes: the pot of entry fees (70% the winner, 30% the runner-up: no gold is
     made out of nothing), a title for the winner, and practice for everyone. A tournament that never starts gives the
     fees back. Records: collection "together", kinds "spar" and "tourney" (each player writes only their own key).
   - Company Sparring yard (hallplus.js room "yard"): spar practice +25/50/75%, and 2/4/6 more spars a day count.
   Perk: Sparring Partner (Blocking: spars teach you twice as much, and 5 more a day count). */
const SPAR = (() => {
  const TG = () => TOGETHER;
  const DAY = 86400, SPAR_DAY = 5, ASK_S = 600, TOUR_S = 3 * 3600, FEES = [0, 50, 100, 250], SIZES = [4, 8];
  const nowS = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const T = (en, v) => (typeof I18N !== "undefined" && I18N.t ? I18N.t(en, v) : v ? en.replace(/\{(\w+)(:lc)?\}/g, (m, k, lc) => (k in v ? (lc ? String(v[k]).toLowerCase() : String(v[k] ?? "")) : m)) : en);
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ic = (n) => (typeof GI !== "undefined" && GI.ch ? GI.ch(n) : "");
  const pfx = (s, k) => { try { return typeof PFX !== "undefined" && s && s.perks ? PFX.num(s, k) || 0 : 0; } catch { return 0; } };
  function hash(str) { let h = 2166136261; str = String(str); for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = (typeof seed === "number" ? seed : hash(seed)) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const dayOf = (t) => Math.floor(t / DAY);
  const snapOf = (s) => (typeof ARENA !== "undefined" && ARENA.snapshot ? ARENA.snapshot(s) : { id: s.id, name: s.name, level: s.level });
  /* the bout, the same on every phone: a is the challenger (or the upper seat), b the other. Returns the winner's id. */
  const cache = new Map();
  function bout(key, a, b, t) {
    if (cache.has(key)) return cache.get(key);
    let r;
    try { r = ARENA.duel(a.snap, b.snap, key, t); } catch (e) { r = { won: hash(key) % 2 === 1, turn: 1, log: [] }; }
    const out = { win: r.won ? b.id : a.id, lose: r.won ? a.id : b.id, turns: r.turn, log: (r.log || []).map((l) => ({ a: l.them || "", b: l.me || "", ha: l.ehp, hb: l.hp })), a: a.id, b: b.id, an: a.name, bn: b.name };
    if (cache.size > 200) cache.clear();
    cache.set(key, out);
    return out;
  }

  // ---------------------------------------------------------------- practice (what you learn)
  const yardLv = (s) => { try { if (typeof LONGHOUSE === "undefined") return 0; const d = LONGHOUSE.mine(s); return d ? LONGHOUSE.derive(d).rooms.yard || 0 : 0; } catch { return 0; } };
  const sparCap = (s) => SPAR_DAY + 2 * yardLv(s) + (pfx(s, "sparx") ? 5 : 0);
  const xpMult = (s) => (1 + 0.25 * yardLv(s)) * (pfx(s, "sparx") ? 2 : 1);
  function bestSkill(s) {
    try { const id = G.loadout(s).equipment?.weapon, r = id && G.invRow(s, id), it = r && D.ITEMS[r.item]; if (it?.skill) return it.skill; } catch { /* no weapon */ }
    return "One-Handed";
  }
  function sv(s, t) { const w = s.spar = s.spar || {}; if (w.d !== dayOf(t)) { w.d = dayOf(t); w.n = 0; } w.vs = w.vs || {}; w.seen = w.seen || {}; return w; }
  /* learn from one bout (once per bout id): practice in your weapon skill and Blocking, a tally against that friend */
  function learn(s, id, won, foeId, foeName, t = nowS(), mult = 1) {
    const w = sv(s, t); if (w.seen[id]) return null;
    w.seen[id] = Math.floor(t); for (const k of Object.keys(w.seen)) if (t - w.seen[k] > 3 * DAY) delete w.seen[k];
    const v = w.vs[foeId] = w.vs[foeId] || { n: foeName, w: 0, l: 0 }; v.n = foeName; if (won) v.w++; else v.l++;
    s.stats = { ...(s.stats || {}), spars: ((s.stats || {}).spars || 0) + 1 };
    if (w.n >= sparCap(s)) return { ups: [], xp: 0, capped: true };
    w.n++;
    const xp = Math.round((won ? 30 : 22) * xpMult(s) * mult), sk = bestSkill(s);
    const ups = [...(G.useSkill(s, sk, xp) || []), ...(G.useSkill(s, "Blocking", Math.round(xp / 2)) || [])];
    return { ups, xp, skill: sk };
  }

  // ---------------------------------------------------------------- spars
  const live = (d, t = nowS()) => !!d && t - (d.t || 0) < (d.kind === "tourney" ? TOUR_S + DAY : DAY);
  /* ask someone. Returns { id, doc } or { err } */
  function ask(S, to, t = nowS(), list = TG().all("spar")) {
    if (!to || to.id === S.id) return { err: T("Pick someone else to spar with.") };
    if (list.some((d) => d.state === "asked" && d.from === S.id && d.to === to.id && t - d.t < ASK_S)) return { err: T("You already asked {name}.", { name: to.name }) };
    const id = `sp-${String(S.id).slice(-6)}-${Math.floor(t)}`;
    return { id, doc: { kind: "spar", from: S.id, fromName: S.name, to: to.id, toName: to.name, place: S.location || null, state: "asked", t: Math.floor(t), seats: { [S.id]: { snap: snapOf(S), name: S.name } }, res: {} } };
  }
  /* the other one says yes: their own seat */
  const acceptDoc = (d, S) => (d && d.state === "asked" && d.to === S.id ? { ...d, state: "done", seats: { ...(d.seats || {}), [S.id]: { snap: snapOf(S), name: S.name } } } : null);
  function sparResult(d, t) {
    const a = d.seats && d.seats[d.from], b = d.seats && d.seats[d.to];
    if (!a || !b) return null;
    return bout(`${d.id}|spar`, { id: d.from, name: a.name, snap: a.snap }, { id: d.to, name: b.name, snap: b.snap }, d.t);
  }

  // ---------------------------------------------------------------- tournaments
  function host(S, size, fee, t = nowS(), list = TG().all("tourney")) {
    size = SIZES.includes(+size) ? +size : 4; fee = FEES.includes(+fee) ? +fee : 0;
    if (!S.location || (typeof TOWNS !== "undefined" && TOWNS.isTown && !TOWNS.isTown(S.location))) return { err: T("Call a tournament in a town.") };
    if (S.trip && S.trip.status) return { err: T("Finish your trip first.") };
    if (list.some((d) => live(d, t) && d.place === S.location && d.state !== "done" && d.state !== "off")) return { err: T("There's a tournament here already: join that one.") };
    if ((S.gold || 0) < fee) return { err: T("The entry fee is {n} gold.", { n: fee }) };
    const id = `tn-${String(S.id).slice(-6)}-${Math.floor(t)}`;
    S.gold -= fee;
    return { id, doc: { kind: "tourney", host: S.id, hostName: S.name, place: S.location, size, fee, state: "open", round: 0, t: Math.floor(t), seats: { [S.id]: { name: S.name, snap: snapOf(S), t: Math.floor(t) } }, claims: {} } };
  }
  const entrants = (d) => Object.entries(d.seats || {}).filter(([, v]) => v && v.snap).map(([id, v]) => ({ id, name: v.name, snap: v.snap, t: v.t || 0 })).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
  function joinDoc(d, S, t = nowS()) {
    if (!d || d.state !== "open") return T("That tournament has started or ended.");
    if ((d.seats || {})[S.id]) return T("You're in already.");
    if (entrants(d).length >= d.size) return T("It's full.");
    if (S.location !== d.place) return T("The tournament is in {place}. Get there first.", { place: d.place });
    return { ...d, seats: { ...(d.seats || {}), [S.id]: { name: S.name, snap: snapOf(S), t: Math.floor(t) } } };
  }
  /* the bracket: seats drawn by the record id, padded with byes; every bout seeded. rounds[r] = [{ a, b, win, bout }] */
  function bracket(d) {
    const es = entrants(d).slice(0, d.size), r = rng(`${d.id}|draw`);
    for (let i = es.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [es[i], es[j]] = [es[j], es[i]]; }
    const size = es.length <= 4 ? 4 : 8, seats = [];
    /* byes go to the first seats' opponents, spread out so no bye meets a bye */
    const byes = size - es.length, order = [];
    for (let i = 0; i < size / 2; i++) order.push(i < byes ? [es[i], null] : null);
    let k = byes; for (let i = 0; i < size / 2; i++) if (!order[i]) { order[i] = [es[k], es[k + 1] || null]; k += 2; }
    for (const p of order) seats.push(p[0], p[1]);
    const rounds = []; let cur = seats;
    for (let ri = 0; cur.length > 1; ri++) {
      const ms = [], nx = [];
      for (let i = 0; i < cur.length; i += 2) {
        const a = cur[i], b = cur[i + 1];
        let win = null, bt = null;
        if (a && b) { bt = bout(`${d.id}|r${ri}|m${i / 2}`, a, b, d.t); win = bt.win === a.id ? a : b; }
        else win = a || b;
        ms.push({ a, b, win, bout: bt }); nx.push(win);
      }
      rounds.push(ms); cur = nx;
    }
    return { rounds, champ: cur[0] || null, runner: (() => { const f = rounds[rounds.length - 1]?.[0]; return f && f.win ? (f.win === f.a ? f.b : f.a) : null; })(), size };
  }
  /* the pot: only the entry fees (70% / 30%) */
  const pot = (d) => (d.fee || 0) * entrants(d).length;
  function prizes(d, br = bracket(d)) {
    const P = pot(d), out = {};
    for (const e of entrants(d)) out[e.id] = { gold: 0, title: null, place: null };
    if (br.champ) out[br.champ.id] = { gold: br.runner ? Math.round(P * 0.7) : P, title: "Tourney Victor", place: 1 };
    if (br.runner) out[br.runner.id] = { gold: P - (out[br.champ.id] ? out[br.champ.id].gold : 0), title: null, place: 2 };
    return out;
  }
  const startDoc = (d, S) => (d && d.state === "open" && d.host === S.id && entrants(d).length >= 4 ? { ...d, state: "on", round: 0, started: Math.floor(nowS()) } : null);
  const nextDoc = (d, S) => { if (!d || d.state !== "on" || d.host !== S.id) return null; const br = bracket(d), r = (d.round || 0) + 1; return r >= br.rounds.length ? { ...d, round: br.rounds.length, state: "done", end: Math.floor(nowS()) } : { ...d, round: r }; };
  const offDoc = (d, S) => (d && d.state === "open" && d.host === S.id ? { ...d, state: "off", end: Math.floor(nowS()) } : null);
  /* my claim: prize at the end, fees back if it never started (or expired) */
  function claimable(d, uid, t = nowS()) {
    if (!d || !(d.seats || {})[uid] || (d.claims || {})[uid]) return null;
    if (d.state === "done") return "prize";
    if (d.state === "off" || (d.state === "open" && t - d.t > TOUR_S)) return "refund";
    return null;
  }
  function give(S, d, kind, t = nowS()) {
    const w = sv(S, t); w.tc = w.tc || {};
    if (w.tc[d.id]) return null;
    w.tc[d.id] = Math.floor(t);
    if (kind === "refund") { S.gold = (S.gold || 0) + (d.fee || 0); return { text: T("The tournament in {place} never started: your {n} gold fee is back.", { place: d.place, n: d.fee || 0 }) }; }
    const br = bracket(d), pr = prizes(d, br)[S.id] || { gold: 0 };
    S.gold = (S.gold || 0) + (pr.gold || 0);
    const ups = [];
    let wins = 0;
    for (const ms of br.rounds) for (const m of ms) if (m.bout && (m.a.id === S.id || m.b.id === S.id)) { const won = m.win.id === S.id; if (won) wins++; const foe = m.a.id === S.id ? m.b : m.a; const l = learn(S, `${d.id}|${m.a.id}|${m.b.id}`, won, foe.id, foe.name, t, 1.5); if (l) ups.push(...l.ups); }
    let title = null;
    if (pr.title && !(S.titles || []).includes(pr.title)) { S.titles = [...(S.titles || []), pr.title]; title = pr.title; }
    S.stats = { ...(S.stats || {}), tourneys: ((S.stats || {}).tourneys || 0) + 1, ...(pr.place === 1 ? { tourneyWins: ((S.stats || {}).tourneyWins || 0) + 1 } : {}) };
    const text = pr.place === 1 ? T("You won the tournament in {place}! {g} gold from the pot.", { place: d.place, g: pr.gold || 0 }) + (title ? " " + T("New title: {t}.", { t: T(title) }) : "")
      : pr.place === 2 ? T("Runner-up in {place}: {g} gold from the pot.", { place: d.place, g: pr.gold || 0 })
      : T("The tournament in {place} is over. You won {n} bouts and learned from every one.", { place: d.place, n: wins });
    return { text, ups, title, gold: pr.gold || 0 };
  }

  // ---------------------------------------------------------------- journal
  if (typeof NPCTASKS !== "undefined") NPCTASKS.register("tourney", (S) => {
    const d = TG().all("tourney").find((x) => live(x) && (x.seats || {})[S.id] && (x.state === "open" || x.state === "on"));
    if (!d) return [];
    return [{ key: `tn:${d.id}`, title: T("Tournament in {place}", { place: d.place }), giver: d.hostName, from: d.place, objective: d.state === "open" ? T("Wait in {place} until {name} starts it ({n} of {m} in).", { place: d.place, name: d.hostName, n: entrants(d).length, m: d.size }) : T("Round {n}: watch your bouts in Social → Together.", { n: (d.round || 0) + 1 }),
      text: T("A friendly tournament. Nobody gets hurt; the fees make the pot."), prog: { have: d.state === "on" ? d.round || 0 : 0, need: Math.log2(d.size) }, reward: d.fee ? T("{n} gold pot and a title", { n: pot(d) }) : T("A title and practice"), place: d.place, tab: "active", cat: "Jobs", kind: "side" }];
  });

  // ---------------------------------------------------------------- screens
  let watch = null, hostSize = 4, hostFee = 0;
  function boutHTML(b) {
    if (!b) return "";
    const lines = b.log.slice(0, 14).map((l) => `<div class="sp-l">${l.a ? `<span>${esc(l.a)}</span>` : ""}${l.b ? `<span class="me">${String(l.b).startsWith(b.bn) ? "" : esc(b.bn) + ": "}${esc(l.b)}</span>` : ""}<i>${l.ha ?? ""} / ${l.hb ?? ""}</i></div>`).join("");
    return `<div class="sp-bout"><div class="sp-vs"><b class="${b.win === b.a ? "win" : ""}">${esc(b.an)}</b> ${ic("swords")} <b class="${b.win === b.b ? "win" : ""}">${esc(b.bn)}</b></div><div class="sp-log">${lines}</div><p class="sub">${T("{name} wins after {n} rounds. The loser is only knocked down.", { name: esc(b.win === b.a ? b.an : b.bn), n: b.turns })}</p></div>`;
  }
  function bracketHTML(S, d) {
    const br = bracket(d), shown = d.state === "done" ? br.rounds.length : d.state === "on" ? (d.round || 0) + 1 : 0;
    return `<div class="sp-br">${br.rounds.map((ms, ri) => `<div class="sp-rnd"><h4>${ri === br.rounds.length - 1 ? T("Final") : ri === br.rounds.length - 2 && br.rounds.length > 2 ? T("Semi-finals") : T("Round {n}", { n: ri + 1 })}</h4>${ms.map((m, mi) => {
      const done = ri < shown - (d.state === "done" ? 0 : 0) && ri < shown, nm = (e) => (e ? esc(e.name) : `<i>${T("bye")}</i>`);
      const cls = (e) => (done && m.win && e && m.win.id === e.id ? "win" : done && e ? "out" : "");
      return `<div class="sp-m${m.a && (m.a.id === S.id) || m.b && (m.b.id === S.id) ? " me" : ""}"><span class="${cls(m.a)}">${nm(m.a)}</span><span class="${cls(m.b)}">${nm(m.b)}</span>${done && m.bout ? `<button class="btn sm" data-tg="spwatch" data-id="${esc(d.id)}" data-r="${ri}" data-m="${mi}">${T("Watch")}</button>` : ""}</div>`; }).join("")}</div>`).join("")}</div>
      ${d.state === "done" && br.champ ? `<p class="sp-champ">${ic("trophy")} ${T("{name} wins the tournament!", { name: esc(br.champ.name) })}</p>` : ""}`;
  }
  function tourneyHTML(S) {
    const t = nowS(), here = TG().all("tourney").filter((d) => live(d, t) && (d.place === S.location || (d.seats || {})[S.id]) && d.state !== "off").sort((a, b) => b.t - a.t);
    const d = here[0];
    let h = `<h3>${ic("trophy")} ${T("Tournament")}</h3>`;
    if (!TG().open(S, "co_tourney")) return "";
    if (!d || (d.state === "done" && !(d.seats || {})[S.id] && t - (d.end || d.t) > 600)) {
      const can = S.location && !(S.trip && S.trip.status);
      return h + `<p class="sub">${T("Call a tournament here: friends in this place join, every bout is a friendly one, the entry fees make the pot (70% to the winner, 30% to the runner-up).")}</p>
        <div class="sp-host"><label>${T("Places")} <select data-spsel="size">${SIZES.map((n) => `<option value="${n}"${hostSize === n ? " selected" : ""}>${n}</option>`).join("")}</select></label>
        <label>${T("Entry fee")} <select data-spsel="fee">${FEES.map((n) => `<option value="${n}"${hostFee === n ? " selected" : ""}>${n ? T("{n} gold", { n }) : T("none")}</option>`).join("")}</select></label>
        <button class="btn pri" data-tg="sphost"${can ? "" : " disabled"}>${T("Call a tournament")}</button></div>`;
    }
    const es = entrants(d), mine = !!(d.seats || {})[S.id], hostMe = d.host === S.id, cl = claimable(d, S.id, t);
    h += `<p class="sub">${T("Called by {name} in {place} · {n} of {m} in · entry {fee}", { name: esc(d.hostName), place: esc(d.place), n: es.length, m: d.size, fee: d.fee ? T("{n} gold", { n: d.fee }) : T("free") })} · ${T("pot {n} gold", { n: pot(d) })}</p>`;
    if (d.state === "open") {
      h += `<div class="sp-ents">${es.map((e) => `<span class="wb-who${e.id === S.id ? " me" : ""}">${esc(e.name)}</span>`).join("")}</div>`;
      if (!mine) h += `<button class="btn pri" data-tg="spjoin" data-id="${esc(d.id)}"${S.location === d.place && es.length < d.size ? "" : " disabled"}>${d.fee ? T("Join ({n} gold)", { n: d.fee }) : T("Join")}</button>`;
      if (hostMe) h += `<button class="btn pri" data-tg="spstart" data-id="${esc(d.id)}"${es.length >= 4 ? "" : " disabled"}>${T("Start ({n} in)", { n: es.length })}</button><button class="btn sm danger" data-tg="spoff" data-id="${esc(d.id)}">${T("Call it off")}</button>${es.length < 4 ? `<p class="sub">${T("It needs at least 4.")}</p>` : ""}`;
    } else {
      h += bracketHTML(S, d);
      if (d.state === "on" && hostMe) h += `<button class="btn pri" data-tg="spnext" data-id="${esc(d.id)}">${(d.round || 0) + 1 >= bracket(d).rounds.length ? T("Crown the winner") : T("Next round")}</button>`;
      else if (d.state === "on") h += `<p class="sub">${T("{name} calls the next round.", { name: esc(d.hostName) })}</p>`;
    }
    if (cl) h += `<button class="btn pri" data-tg="spclaim" data-id="${esc(d.id)}">${cl === "refund" ? T("Take my fee back") : T("Take my prize")}</button>`;
    return h;
  }
  function sparHTML(S) {
    const t = nowS(), all = TG().all("spar").filter((d) => live(d, t)), w = sv(S, t);
    const inc = all.filter((d) => d.state === "asked" && d.to === S.id && t - d.t < ASK_S);
    const out = all.filter((d) => d.state === "asked" && d.from === S.id && t - d.t < ASK_S);
    const done = all.filter((d) => d.state === "done" && (d.from === S.id || d.to === S.id)).sort((a, b) => b.t - a.t).slice(0, 5);
    const people = TG().crowd(S).filter((p) => p.id !== S.id);
    let h = `<h3>${ic("swords")} ${T("Friendly duels")}</h3><p class="sub">${T("Spar with anyone here. Nothing to lose: the loser is only knocked down. Practice from today's spars: {n} of {m}.", { n: Math.min(w.n || 0, sparCap(S)), m: sparCap(S) })}</p>`;
    h += inc.map((d) => `<div class="item on"><div class="t">${T("{name} wants to spar", { name: esc(d.fromName) })}</div><button class="btn sm pri" data-tg="spyes" data-id="${esc(d.id)}">${T("Accept")}</button><button class="btn sm" data-tg="spno" data-id="${esc(d.id)}">${T("Not now")}</button></div>`).join("");
    h += out.map((d) => `<div class="item"><div class="t">${T("Waiting for {name}…", { name: esc(d.toName) })}</div></div>`).join("");
    h += people.length ? people.map((p) => `<div class="item"><div class="t">${esc(p.name)}<span>${T("level {n}", { n: p.level || "?" })}${w.vs[p.id] ? " · " + T("you {w}, them {l}", { w: w.vs[p.id].w, l: w.vs[p.id].l }) : ""}</span></div><button class="btn sm" data-tg="spask" data-id="${esc(p.id)}" data-name="${esc(p.name)}"${out.some((d) => d.to === p.id) ? " disabled" : ""}>${T("Spar")}</button></div>`).join("") : `<p class="sub">${T("Nobody else is here right now. Meet your friends in a town.")}</p>`;
    if (done.length) h += `<h4>${T("Recent bouts")}</h4>` + done.map((d) => { const b = sparResult(d); return b ? `<div class="item"><div class="t">${esc(b.an)} ${ic("swords")} ${esc(b.bn)}<span>${T("{name} won", { name: esc(b.win === b.a ? b.an : b.bn) })}</span></div><button class="btn sm" data-tg="spwatch" data-id="${esc(d.id)}">${T("Watch")}</button></div>` : ""; }).join("");
    return h;
  }
  function html(S) {
    let h = "";
    if (watch) { const b = watchBout(); if (b) h += `<div class="wb-card sp-watch">${boutHTML(b)}<button class="btn sm" data-tg="spclose">${T("Close")}</button></div>`; }
    return h + sparHTML(S) + tourneyHTML(S);
  }
  function watchBout() {
    const d = TG().get(watch && watch.id); if (!d) return null;
    if (d.kind === "spar") return sparResult(d);
    const br = bracket(d), m = br.rounds[watch.r] && br.rounds[watch.r][watch.m];
    return m ? m.bout : null;
  }
  async function click(a, el, S) {
    const t = nowS(), id = el.dataset.id;
    if (a === "spclose") { watch = null; return ""; }
    if (a === "spwatch") { watch = { id, r: +el.dataset.r || 0, m: +el.dataset.m || 0 }; return ""; }
    if (a === "spask") { const r = ask(S, { id, name: el.dataset.name }, t); if (r.err) return r.err; await TG().put(r.id, r.doc); return T("You challenge {name} to a friendly spar.", { name: el.dataset.name }); }
    if (a === "spno") return TG().change(id, (d) => (d.to === S.id && d.state === "asked" ? { ...d, state: "no" } : d));
    if (a === "spyes") {
      const err = await TG().change(id, (d) => acceptDoc(d, S) || T("That challenge is gone."));
      if (err) return err;
      return settleSpar(S, TG().get(id), t);
    }
    if (a === "sphost") { const r = host(S, hostSize, hostFee, t); if (r.err) return r.err; const ok = await TG().put(r.id, r.doc); if (!ok) { S.gold += r.doc.fee; return T("Nobody answered. Try again."); } return T("You call a tournament in {place}. Friends here can join from Social → Together.", { place: S.location }); }
    if (a === "spjoin") {
      const d0 = TG().get(id); if (!d0) return "";
      if ((S.gold || 0) < (d0.fee || 0)) return T("The entry fee is {n} gold.", { n: d0.fee });
      const err = await TG().change(id, (d) => joinDoc(d, S, t)); if (err) return err;
      S.gold -= d0.fee || 0; return T("You're in!");
    }
    if (a === "spstart") return TG().change(id, (d) => startDoc(d, S) || T("It needs at least 4."));
    if (a === "spnext") return TG().change(id, (d) => nextDoc(d, S) || d);
    if (a === "spoff") return TG().change(id, (d) => offDoc(d, S) || d);
    if (a === "spclaim") {
      const d = TG().get(id), kind = claimable(d, S.id, t); if (!kind) return "";
      const err = await TG().change(id, (x) => ({ ...x, claims: { ...(x.claims || {}), [S.id]: Math.floor(t) } })); if (err) return err;
      const got = give(S, d, kind, t); if (!got) return "";
      if (got.title && TG().api && TG().api.showMessage) TG().api.showMessage(T("Tournament"), got.text, false, true);
      return got.text;
    }
    return "";
  }
  /* a finished spar: practice for me, the bout to watch */
  function settleSpar(S, d, t = nowS()) {
    const b = d && sparResult(d); if (!b) return "";
    const me = b.a === S.id ? "a" : "b", won = b.win === S.id, foe = me === "a" ? { id: b.b, name: b.bn } : { id: b.a, name: b.an };
    const l = learn(S, d.id, won, foe.id, foe.name, t);
    watch = { id: d.id };
    return (won ? T("You win the spar against {name}.", { name: foe.name }) : T("{name} knocks you down. Good practice!", { name: foe.name })) + (l && l.xp ? " " + T("+{n} {skill} practice.", { n: l.xp, skill: T(l.skill) }) : l && l.capped ? " " + T("(No more practice from spars today.)") : "");
  }
  function onChange(ev) { const el = ev.target && ev.target.closest ? ev.target.closest("[data-spsel]") : null; if (!el) return; if (el.dataset.spsel === "size") hostSize = +el.value; else hostFee = +el.value; }
  if (typeof document !== "undefined" && typeof document.addEventListener === "function") document.addEventListener("change", onChange);
  /* the challenger hears the answer; tournament players hear the rounds */
  const heard = {};
  function tick(S) {
    const t = nowS(), api = TG().api;
    for (const d of TG().all("spar")) {
      if (!live(d, t)) continue;
      if (d.state === "asked" && d.to === S.id && !heard[d.id]) { heard[d.id] = 1; api && api.toast && api.toast(T("{name} challenges you to a friendly spar. Social → Together.", { name: d.fromName })); }
      if (d.state === "done" && d.from === S.id && heard[d.id] !== 2) { heard[d.id] = 2; const msg = settleSpar(S, d, t); if (msg && api && api.toast) api.toast(msg); }
    }
    for (const d of TG().all("tourney")) {
      if (!live(d, t) || !(d.seats || {})[S.id] || d.host === S.id) continue;
      const k = `${d.state}|${d.round}`; if (heard[d.id] === k) continue; const first = !heard[d.id]; heard[d.id] = k;
      if (!first && d.state === "on") api && api.toast && api.toast(T("The tournament in {place}: round {n} is on.", { place: d.place, n: (d.round || 0) + 1 }));
      if (!first && d.state === "done") api && api.toast && api.toast(T("The tournament in {place} is over. Take your prize in Social → Together.", { place: d.place }));
    }
  }
  const badge = (S) => { const t = nowS(); return TG().all("spar").filter((d) => d.state === "asked" && d.to === S.id && t - d.t < ASK_S).length + TG().all("tourney").filter((d) => live(d, t) && claimable(d, S.id, t)).length; };
  if (typeof TOGETHER !== "undefined") TOGETHER.section({ id: "spar", order: 20, name: "Duels & tournaments", icon: ic("swords"), gate: "co_spar", level: 4, html, click, tick, badge, owns: (a) => /^sp/.test(a) });

  return { SPAR_DAY, FEES, SIZES, bout, ask, acceptDoc, sparResult, learn, sparCap, xpMult, host, joinDoc, entrants, bracket, pot, prizes, startDoc, nextDoc, offDoc, claimable, give, settleSpar, html, click, tick, badge, live, _watch: (w) => { watch = w; } };
})();
if (typeof module !== "undefined") module.exports = SPAR;
