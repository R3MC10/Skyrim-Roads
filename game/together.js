/* together.js: "More to do with friends" (Remigiusz, survey round 5: "not enough to do with friends"). [OURS]
   The Social → Together tab: one place for everything you do with your party and the other players nearby.
   Each activity is its own module that registers a section here:
     warband.js   group bounties and raids (party of 2+, the company's war table opens the raids)
     hallplus.js  the company longhouse made bigger (war table, vault with a shared stash, hall level, contributions)
     spar.js      friendly duels anywhere and tournaments for 4 to 8 players            (stage 2)
     tavgames.js  party games at the inn: feasts, drinking contests, arm-wrestling, dice and cards (stage 3)
     convoy.js    trade runs together with a role each; rally.js world events for everyone   (stage 4)
   Shared records live in ONE collection, "together" (store.js COLS, server hub.js COLS). Every record has a kind.
   netsync.js merges the per-player maps inside a record (roles, votes, claims, by, seats, moves, res, ready) player by
   player, so two friends tapping at once never undo each other. Rule of thumb for every module: a player only writes
   their own key in those maps; the host (party leader / table host) writes everything else.
   API: TOGETHER.section(def) · panel() · mount(api) · put/change/get/all(kind) · onDocs(fn) · party helpers · T/esc/rng.
   A section: { id, order, name, icon, gate (FEATLOCK id or null), html(S, ctx), click(act, el, S, ctx), badge(S) }. */
const TOGETHER = (() => {
  const COL = "together", DAY = 86400;
  const DOM = typeof document !== "undefined" && typeof document.addEventListener === "function";
  const nowS = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const T = (en, v) => (typeof I18N !== "undefined" && I18N.t ? I18N.t(en, v) : v ? en.replace(/\{(\w+)(:lc)?\}/g, (m, k, lc) => (k in v ? (lc ? String(v[k]).toLowerCase() : String(v[k] ?? "")) : m)) : en);
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function hash(str) { let h = 2166136261; str = String(str); for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = (typeof seed === "number" ? seed : hash(seed)) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const dayOf = (t = Date.now() / 1000) => Math.floor(t / DAY);   // real (UTC) days: every phone agrees

  // ---------------------------------------------------------------- the shared records
  let api = null, docs = {}, tab = null, busy = false, renderT = null;
  const subs = [];
  function setDocs(list) {
    const nx = {};
    for (const d of list || []) if (d && d.id && !d._del) nx[d.id] = d;
    docs = nx;
    for (const f of subs) { try { f(docs); } catch (e) { if (typeof console !== "undefined") console.warn("together", e); } }
    soon();
  }
  const onDocs = (fn) => { subs.push(fn); };
  const get = (id) => docs[id] || null;
  const all = (kind) => Object.values(docs).filter((d) => d && d.kind === kind);
  const hasStore = () => typeof Store !== "undefined" && !!Store.put;
  async function put(id, doc) {
    if (!hasStore()) return false;
    const ok = await Store.put(COL, id, doc);
    if (ok !== false) docs[id] = { ...doc, id };
    return ok !== false;
  }
  /* the stored copy has no id field (store.js drops it): fn gets it back.
     read-modify-write: fn(doc) returns the new doc, a string (an error: nothing written) or null (no change) */
  async function change(id, fn) {
    if (!hasStore()) return T("Nobody answered. Try again.");
    let err = null;
    const r = await Store.change(COL, id, (cur) => { const nx = fn(cur ? { ...cur, id } : cur); if (typeof nx === "string") { err = nx; return cur; } return nx || cur; });
    if (err) return err;
    if (!r) return T("Nobody answered. Try again.");
    if (r.after) docs[id] = { ...r.after, id };
    return null;
  }
  const remove = async (id) => { if (hasStore()) await Store.remove(COL, id); delete docs[id]; };

  // ---------------------------------------------------------------- the party and the people around you
  const party = () => { try { return api && api.party ? api.party() : null; } catch { return null; } };
  const members = (p = party()) => (p && Array.isArray(p.members) ? p.members.filter((m) => m && m.id) : []);
  const inParty = (p = party()) => members(p).length >= 2;
  const isLeader = (S, p = party()) => !p || !p.leader || members(p).length < 2 || p.leader === S.id;
  const cardOf = (id) => { try { return api && api.cardOf ? api.cardOf(id) : null; } catch { return null; } };
  const online = (id) => { try { return api && api.online ? !!api.online(id) : true; } catch { return true; } };
  /* standing in the same place as you, outside (same town or the same spot of the wilds) */
  function near(S, id) {
    if (!S) return false;
    if (id === S.id) return true;
    const c = cardOf(id); if (!c || c.dungeon || S.dungeon) return false;
    return !!S.location && c.loc === S.location;
  }
  /* party members who are here and online (you first) */
  const here = (S, p = party()) => [{ id: S.id, name: S.name, level: S.level }, ...members(p).filter((m) => m.id !== S.id && near(S, m.id) && online(m.id))];
  /* everyone online in the same place, party or not */
  function crowd(S) {
    const out = [{ id: S.id, name: S.name, level: S.level }];
    const list = api && api.others ? api.others() || [] : [];
    for (const c of list) if (c && c.id && c.id !== S.id && near(S, c.id) && online(c.id)) out.push({ id: c.id, name: c.name, level: c.level || 1 });
    return out;
  }
  const open = (S, id) => !id || typeof FEATLOCK === "undefined" || !FEATLOCK.gate || FEATLOCK.gate(S, id) !== false;

  // ---------------------------------------------------------------- sections and the hub
  const SECTIONS = [];
  function section(def) { const i = SECTIONS.findIndex((x) => x.id === def.id); if (i >= 0) SECTIONS[i] = def; else SECTIONS.push(def); SECTIONS.sort((a, b) => (a.order || 0) - (b.order || 0)); }
  const shown = (S) => SECTIONS.filter((s) => open(S, s.gate) && (!s.show || s.show(S)));
  /* what's still to come: the locked sections with the level they open at */
  function teaser(S) {
    const lk = SECTIONS.filter((s) => s.gate && !open(S, s.gate) && s.level).sort((a, b) => a.level - b.level);
    if (!lk.length) return "";
    return `<p class="sub tg-next">${T("More to do together opens as you grow:")} ${lk.slice(0, 3).map((s) => `<b>${esc(T(s.name))}</b> (${T("level {n}", { n: s.level })})`).join(" · ")}</p>`;
  }
  function badge(S) { if (!S) return 0; let n = 0; for (const s of shown(S)) { try { n += s.badge ? +s.badge(S) || 0 : 0; } catch { /* fine */ } } return n; }
  const ctx = () => ({ api, party: party(), T, esc, now: nowS() });
  /* [towntab] a line under each activity's tile */
  const LINES = { warband: "Hunt big bounties and raid as a party", spar: "Friendly duels and tournaments", tavern: "Feasts, drinking, arm-wrestling, dice", convoy: "Guard trade runs together", rally: "Events every player joins" };
  const EXTRA_TILES = [{ name: "Company hall", line: "Your company, its longhouse and vault", icon: "\uE119", attrs: 'data-act="soctab" data-id="company"', ok: () => typeof LONGHOUSE !== "undefined" }];
  const safeN = (f) => { try { return f(); } catch { return 0; } };
  function panel() {
    const S = api && api.S ? api.S() : null; if (!S) return "";
    const list = shown(S);
    if (!list.length) return `<div class="panel tg" id="tg-root"><p class="sub">${T("Play together with your party: more opens as you grow.")}</p>${teaser(S)}</div>`;
    const p = party(), n = members(p).length;
    const head = n >= 2 ? T("Your party: {n} of 8 heroes. Followers don't count.", { n }) : T("You're on your own. Most of this needs a party: invite friends in Social → Party.");
    /* [towntab] the tab opens on big tiles, one per activity (owner: "Together activities as big tiles"); a tile opens it,
       "‹ All activities" comes back. Extra tiles (the company hall) come from ctx-free EXTRA_TILES. */
    if (!tab || !list.some((s) => s.id === tab)) {
      tab = null;
      const tiles = list.map((s) => { const b = s.badge ? +safeN(() => s.badge(S)) || 0 : 0;
        return `<button class="tg-tile" data-tg="tab" data-id="${esc(s.id)}">${s.icon ? `<span class="tg-tic" aria-hidden="true">${s.icon}</span>` : ""}<span class="tg-tt"><b>${esc(T(s.name))}</b><small>${esc(T(LINES[s.id] || ""))}</small></span>${b ? `<i class="tg-tb">${b}</i>` : ""}</button>`; }).join("")
        + EXTRA_TILES.filter((x) => safeN(() => x.ok(S))).map((x) => `<button class="tg-tile" ${x.attrs}><span class="tg-tic" aria-hidden="true">${x.icon}</span><span class="tg-tt"><b>${esc(T(x.name))}</b><small>${esc(T(x.line))}</small></span></button>`).join("");
      return `<div class="panel tg" id="tg-root"><p class="sub tg-head">${esc(head)}</p><div class="tg-tiles">${tiles}</div>${teaser(S)}</div>`;
    }
    const cur = list.find((s) => s.id === tab);
    let body = "";
    try { body = cur.html(S, ctx()); } catch (e) { body = `<p class="sub">${T("This didn't load. Try again.")}</p>`; if (typeof console !== "undefined") console.warn("together", cur.id, e); }
    const tabs = list.map((s) => { const b = s.badge ? +s.badge(S) || 0 : 0; return `<button class="${s.id === tab ? "on" : ""}" data-tg="tab" data-id="${esc(s.id)}" aria-pressed="${s.id === tab}">${s.icon ? `<span class="tg-ic">${s.icon}</span>` : ""}${esc(T(s.name))}${b ? ` <b class="tg-n">${b}</b>` : ""}</button>`; }).join("");
    return `<div class="panel tg" id="tg-root"><div class="tg-back"><button class="btn sm" data-tg="tab" data-id="">‹ ${esc(T("All activities"))}</button><p class="sub tg-head">${esc(head)}</p></div><div class="seg tg-seg" role="group" aria-label="${esc(T("Together"))}">${tabs}</div><div class="tg-body" data-sec="${esc(cur.id)}">${body}</div>${teaser(S)}</div>`;
  }
  function soon() {
    if (!DOM || !api || renderT) return;
    renderT = setTimeout(() => {
      renderT = null;
      const root = document.getElementById("tg-root"); if (!root) return;
      const ae = document.activeElement; if (ae && root.contains(ae) && /INPUT|SELECT|TEXTAREA/.test(ae.tagName)) return;
      if (document.querySelector("#modal")) return;   // a window is open on top: don't redraw under it
      api.render && api.render();
    }, 120);
  }
  async function onClick(ev) {
    const b = ev.target && ev.target.closest ? ev.target.closest("[data-tg]") : null; if (!b || b.disabled) return;
    const S = api && api.S ? api.S() : null; if (!S) return;
    const a = b.dataset.tg;
    if (a === "tab") { tab = b.dataset.id || null; api.render && api.render(); return; }
    const sec = SECTIONS.find((s) => s.id === (b.dataset.sec || (b.closest("[data-sec]") || {}).dataset?.sec)) || SECTIONS.find((s) => s.owns && s.owns(a));
    if (!sec || !sec.click) return;
    if (busy) return;
    busy = true;
    try {
      const out = await sec.click(a, b, S, ctx());
      if (typeof out === "string" && out) api.toast && api.toast(out);
      api.persist && api.persist(true);
    } catch (e) { if (typeof console !== "undefined") console.warn("together", e); }
    finally { busy = false; }
    api.render && api.render();
  }
  /* open the Together tab on a section (from a toast, the Journal or the company hall) */
  function show(id) { tab = id || tab; if (api && api.openSocial) api.openSocial("together"); else if (api && api.render) api.render(); }
  const listeners = [];
  function tick() { const S = api && api.S ? api.S() : null; if (!S) return; for (const s of SECTIONS) if (s.tick) { try { s.tick(S, ctx()); } catch (e) { if (typeof console !== "undefined") console.warn("together tick", s.id, e); } } }
  let tickT = null;
  function mount(a) {
    api = a;
    if (hasStore() && Store.watch) Store.watch(COL, (list) => setDocs(list));
    if (DOM && !mount.bound) { document.addEventListener("click", onClick); mount.bound = true; }
    clearInterval(tickT); tickT = setInterval(tick, 3000);
    for (const f of listeners) { try { f(a); } catch (e) { /* fine */ } }
  }
  const onMount = (fn) => { listeners.push(fn); if (api) fn(api); };
  /* a reward note on the hero's own log and a toast */
  function say(S, text) { if (!text) return; if (typeof G !== "undefined" && G.note) G.note(S, text); if (api && api.toast) api.toast(text); }

  return { COL, DAY, T, esc, hash, rng, clamp, dayOf, nowS, setDocs, onDocs, get, all, put, change, remove, party, members, inParty, isLeader, cardOf, online, near, here, crowd, open,
    section, SECTIONS, shown, panel, badge, show, mount, onMount, tick, say, get api() { return api; }, _api: (a) => { api = a; }, _tab: (t) => { tab = t; } };
})();
if (typeof module !== "undefined") module.exports = TOGETHER;
