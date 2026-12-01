/* fakememory.js: what each AI traveller remembers about YOU. [OURS] [fakeplay]
   Kept in your own save (S.fpm), so it's private to you like the rest of your game: one small record per traveller.
   rel: -100 (hates you) .. 100 (best mates). Events push it up or down and leave a short note.
   FAKEMEM.get(S, id) · note(S, id, kind, extra) · rel(S, id) · label(S, id) → "friend"|"rival"|"grudge"|"stranger"|"known"
   Robbery is never murder: rob(S, id, what) remembers what they took so you can win it back (owed(S, id)). */
var FAKEMEM = (() => {
  const DELTA = { met: 2, chat: 1, helped: 12, partied: 6, traded: 4, gift: 8, robbedYou: -10, youRobbed: -25, youBeat: -12, beatYou: 4, spared: 15, betrayed: -20, pickpocket: -15, caught: -8, recovered: -6, friend: 10 };
  const st = (S) => (S.fpm = S.fpm && typeof S.fpm === "object" ? S.fpm : {});
  function get(S, id) {
    const m = st(S);
    if (!m[id]) m[id] = { r: 0, n: [], c: {} };
    return m[id];
  }
  const rel = (S, id) => (S && S.fpm && S.fpm[id] ? S.fpm[id].r : 0);
  function note(S, id, kind, extra = {}) {
    const m = get(S, id), t = extra.t || (typeof G !== "undefined" ? G.now() : Date.now() / 1000);
    m.r = Math.max(-100, Math.min(100, m.r + (DELTA[kind] || 0)));
    m.c[kind] = (m.c[kind] || 0) + 1;
    m.last = t;
    if (kind !== "chat" && kind !== "met") { m.n.unshift({ k: kind, t, ...(extra.what ? { w: String(extra.what).slice(0, 60) } : {}) }); m.n.length = Math.min(m.n.length, 8); }
    trim(S);
    return m;
  }
  function trim(S) {   // keep the save small: forget strangers you barely met
    const m = st(S), ids = Object.keys(m);
    if (ids.length <= 30) return;
    ids.sort((a, b) => (Math.abs(m[a].r) + (m[a].owe ? 1000 : 0)) - (Math.abs(m[b].r) + (m[b].owe ? 1000 : 0)));
    for (const id of ids.slice(0, ids.length - 30)) delete m[id];
  }
  function label(S, id) {
    const r = rel(S, id), m = S && S.fpm && S.fpm[id];
    if (!m) return "stranger";
    if (m.owe) return "grudge";
    return r >= 30 ? "friend" : r <= -30 ? "rival" : "known";
  }
  /* they took something from you: gold and/or an item row (kept whole so you get the same thing back) */
  function rob(S, id, what) {
    const m = note(S, id, "robbedYou", { what: what.text });
    m.owe = { gold: (m.owe?.gold || 0) + (what.gold || 0), items: [...(m.owe?.items || []), ...(what.items || [])].slice(0, 4), t: what.t || 0 };
    return m;
  }
  const owed = (S, id) => (S && S.fpm && S.fpm[id] && S.fpm[id].owe) || null;
  function settle(S, id) { const m = get(S, id), o = m.owe; delete m.owe; note(S, id, "recovered"); return o; }
  const all = (S) => Object.entries(st(S));
  return { get, note, rel, label, rob, owed, settle, all, DELTA };
})();
if (typeof module !== "undefined") module.exports = FAKEMEM;
