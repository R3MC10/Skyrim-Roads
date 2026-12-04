/* hallplus.js: the company longhouse made bigger (survey round 5: "a shared base / guild hall"). [OURS]
   Builds on longhouse.js (one record per company, everything in a ledger that netsync.js merges entry by entry):
   - Two new rooms, built together from the treasury like the others:
       War table  level 1 opens the company's raids (warband.js), level 2 the harder ones, level 3 the hardest, and from
                  level 2 the raid council sees the boss's habits better (every role counts 10% / 20% more)
       Vault      a shared stash for gear and goods: 12 / 24 / 40 places (+2 for every hall level). Every item put in
                  or taken out is a line in the ledger, with who and when (the Vault tab's log). Members take up to
                  6 things a day (the founder and officers as many as they like); the founder can close it to members.
   - Hall level: every room level built raises the hall (level 1 + one for every 3 room levels, up to 10), with a name
     (Longhouse → Great Longhouse → Mead Hall → Warlord's Hall → Hall of Legends). Each level above 1 adds 2% to raid
     rewards and 2 places in the vault.
   - Contributions: what each member brought (gold, materials, things for the vault, trophies, raids won), as points,
     on the Hall tab. Nothing is lost by taking: it's a tally, not a debt.
   Perks (perkfx.js): Quartermaster (Mercantile: the vault holds 6 more for your company, you take 4 more a day). */
const HALLPLUS = (() => {
  const L = () => (typeof LONGHOUSE !== "undefined" ? LONGHOUSE : null);
  const DAY = 86400, TAKE_DAY = 6, VAULT = [0, 12, 24, 40];
  const nowS = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const T = (en, v) => (typeof I18N !== "undefined" && I18N.t ? I18N.t(en, v) : v ? en.replace(/\{(\w+)(:lc)?\}/g, (m, k, lc) => (k in v ? (lc ? String(v[k]).toLowerCase() : String(v[k] ?? "")) : m)) : en);
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ic = (n) => (typeof GI !== "undefined" && GI.ch ? GI.ch(n) : "");
  const pfx = (s, k) => { try { return typeof PFX !== "undefined" && s && s.perks ? PFX.num(s, k) || 0 : 0; } catch { return 0; } };
  const ITEMS = () => (typeof D !== "undefined" && D.ITEMS ? D.ITEMS : {});

  // ---------------------------------------------------------------- the new rooms
  const ROOMS = {
    war: { name: "War table", icon: "", lv: [[1500, { mat_iron: 10, mat_firewood: 10, mat_leather: 4 }], [3500, { mat_steel: 12, mat_leather: 8 }], [8000, { mat_steel: 16, mat_dwarven: 6, mat_moonstone: 4 }]],
      fx: ["Opens the company's raids (Social → Together → Raids).", "Opens the harder raids. The raid council reads the boss better: every role counts 10% more.", "Opens the hardest raids. Every role counts 20% more at the raid council."] },
    vault: { name: "Vault", icon: "", lv: [[1000, { mat_iron: 8, mat_firewood: 8 }], [2500, { mat_iron: 12, mat_steel: 6 }], [6000, { mat_steel: 14, mat_dwarven: 4 }]],
      fx: ["A shared stash with 12 places for gear and goods. Every item in and out is logged.", "The stash holds 24 things.", "The stash holds 40 things."] },
    yard: { name: "Sparring yard", icon: "", lv: [[800, { mat_firewood: 12, mat_leather: 4 }], [2000, { mat_iron: 10, mat_leather: 6 }], [4500, { mat_steel: 10, mat_leather: 8 }]],
      fx: ["Friendly spars teach 25% more, and 2 more spars a day count.", "Spars teach 50% more, and 4 more a day count.", "Spars teach 75% more, and 6 more a day count."] },
  };
  function addRooms() {
    const LH = L(); if (!LH || !LH.ROOMS) return false;
    for (const [k, r] of Object.entries(ROOMS)) { if (!LH.ROOMS[k]) LH.ROOMS[k] = r; if (!LH.ROOM_IDS.includes(k)) LH.ROOM_IDS.push(k); }
    return true;
  }
  addRooms();

  // ---------------------------------------------------------------- hall level
  const NAMES = ["Longhouse", "Longhouse", "Great Longhouse", "Great Longhouse", "Mead Hall", "Mead Hall", "Warlord's Hall", "Warlord's Hall", "Hall of Legends", "Hall of Legends"];
  const roomSum = (x) => Object.values((x && x.rooms) || {}).reduce((a, v) => a + (+v || 0), 0);
  const hallLevel = (x) => Math.min(10, 1 + Math.floor(roomSum(x) / 3));
  const hallName = (lv) => NAMES[Math.max(0, Math.min(9, lv - 1))];
  /* how many room levels to the next hall level */
  const toNext = (x) => { const lv = hallLevel(x); return lv >= 10 ? 0 : lv * 3 - roomSum(x); };
  const raidBonus = (x) => 0.02 * (hallLevel(x) - 1);
  const warLevel = (x) => (x && x.rooms && x.rooms.war) || 0;

  // ---------------------------------------------------------------- the vault (a stash in the ledger)
  /* every "sin" line without a matching "sout" line is in the stash */
  function stash(x) {
    const out = new Set(), rows = [];
    for (const e of x.tx || []) if (e.k === "sout" && e.of) out.add(e.of);
    for (const e of x.tx || []) if (e.k === "sin" && e.row && !out.has(e.id)) rows.push({ id: e.id, row: e.row, by: e.by, who: e.who, t: e.t });
    return rows;
  }
  /* a company holds more with a Quartermaster among its members (their own phone counts it when they look) */
  const capOf = (S, x) => (VAULT[(x.rooms && x.rooms.vault) || 0] ? VAULT[x.rooms.vault] + 2 * (hallLevel(x) - 1) + (pfx(S, "hpvault") ? 6 : 0) : 0);
  const takeCap = (S) => TAKE_DAY + (pfx(S, "hpvault") ? 4 : 0);
  const takenToday = (x, uid, t) => (x.tx || []).filter((e) => e.k === "sout" && e.by === uid && t - (e.t || 0) < DAY).length;
  const mayStash = (d, uid) => { const LH = L(), r = LH.roleOf(d, uid); if (!r) return false; if (r !== "member") return true; return ((d.perms || {}).stash || "all") === "all"; };
  /* what you may put in: things you carry and don't wear, no quest things */
  function putable(S) {
    if (typeof G === "undefined" || !G.handable) return [];
    return G.handable(S).filter((r) => { const it = ITEMS()[r.item]; return it && !it.quest && !r.quest && it.slot !== "key"; });
  }
  const cleanRow = (r, qty) => { const o = {}; for (const [k, v] of Object.entries(r)) if (k !== "id" && k !== "worn" && k !== "eq") o[k] = v; o.qty = qty; return JSON.parse(JSON.stringify(o)); };
  async function put(S, invId, qty) {
    const LH = L(), d = LH && LH.mine(S); if (!d) return T("You're not in a company.");
    const r = (S.inv || []).find((x) => x.id === invId); if (!r) return T("You don't have that.");
    const free = G.freeQty ? G.freeQty(S, invId) : r.qty; qty = Math.max(1, Math.min(free, Math.floor(+qty || 1)));
    if (!free) return T("Take it off first.");
    const it = ITEMS()[r.item]; if (!it || it.quest || r.quest) return T("That can't go in the vault.");
    const t = nowS(), row = cleanRow(r, qty), id = LH.rid("sin", S.id, t);
    const err = await LH.edit(S, (cur) => {
      const x = LH.derive(cur);
      if (!x.rooms.vault) return T("Build the vault first.");
      if (!mayStash(cur, S.id)) return T("The founder keeps the vault for officers.");
      if (stash(x).length >= capOf(S, x)) return T("The vault is full.");
      return LH.addTx(cur, id, { k: "sin", by: S.id, who: S.name, t: Math.floor(t), row, v: (it.value || 0) * qty });
    });
    if (!err) G.take(S, invId, qty);
    return err;
  }
  async function takeOut(S, sinId) {
    const LH = L(), d = LH && LH.mine(S); if (!d) return T("You're not in a company.");
    const t = nowS(), outId = `so-${sinId}`;
    let got = null;
    const err = await LH.edit(S, (cur) => {
      const x = LH.derive(cur), e = stash(x).find((s) => s.id === sinId);
      if (!e || (cur.tx || {})[outId]) return T("Someone took that already.");
      if (!mayStash(cur, S.id)) return T("The founder keeps the vault for officers.");
      if (LH.roleOf(cur, S.id) === "member" && takenToday(x, S.id, t) >= takeCap(S)) return T("You've taken {n} things today. More tomorrow.", { n: takeCap(S) });
      got = e.row;
      return LH.addTx(cur, outId, { k: "sout", by: S.id, who: S.name, t: Math.floor(t), of: sinId, item: e.row.item, q: e.row.qty || 1 });
    });
    if (err) return err;
    /* the vault line is ours only if the record still says so (two members tapping the same thing at once) */
    const now = L().mine(S), mineLine = now && (now.tx || {})[outId];
    if (!got || !mineLine || mineLine.by !== S.id) return T("Someone took that already.");
    const it = ITEMS()[got.item]; if (!it) return T("That thing is gone from the world.");
    if (typeof G !== "undefined" && G.STACKABLE && G.STACKABLE.has(it.slot)) G.give(S, got.item, got.qty || 1);
    else { const row = { ...got, id: S.nextInv++, qty: 1 }; S.inv.push(row); for (let i = 1; i < (got.qty || 1); i++) S.inv.push({ ...got, id: S.nextInv++, qty: 1 }); }
    return null;
  }

  // ---------------------------------------------------------------- contributions
  const MAT_V = { mat_iron: 7, mat_steel: 20, mat_leather: 10, mat_firewood: 5, mat_moonstone: 30, mat_dwarven: 40 };
  function contributions(d, x) {
    const LH = L(), out = {};
    for (const m of LH.membersOf(d)) out[m.id] = { id: m.id, name: m.name, gold: 0, mats: 0, vault: 0, trophies: 0, raids: 0, builds: 0, pts: 0 };
    for (const e of x.tx || []) {
      const o = out[e.by]; if (!o) continue;
      if (e.k === "dep") o.gold += e.g || 0;
      else if (e.k === "mat" && e.m) for (const [k, q] of Object.entries(e.m)) o.mats += (MAT_V[k] || 8) * q;
      else if (e.k === "sin") o.vault += e.v || 0;
      else if (e.k === "trophy") o.trophies++;
      else if (e.k === "raid") o.raids++;
      else if (e.k === "build") o.builds++;
    }
    for (const o of Object.values(out)) o.pts = Math.round(o.gold / 10 + o.mats / 10 + o.vault / 20 + o.trophies * 50 + o.raids * 100 + o.builds * 10);
    return Object.values(out).sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name));
  }
  /* warband.js: a raid won by company members goes in the ledger once (renown counts toward the company level) */
  async function noteRaid(S, recId, raidName, renown) {
    const LH = L(), d = LH && LH.mine(S); if (!d) return false;
    const t = nowS(), id = `raid-${recId}`;
    if ((d.tx || {})[id]) return false;
    const err = await LH.edit(S, (cur) => ((cur.tx || {})[id] ? cur : LH.addTx(cur, id, { k: "raid", by: S.id, who: S.name, t: Math.floor(t), raid: raidName, r: renown || 0 })));
    return !err;
  }

  // ---------------------------------------------------------------- screens (hooks called by longhouse.js)
  function tabs(S, d) { return [["hall", T("Hall")], ["vault", T("Vault")]]; }
  function bannerLine(d, x) { const lv = hallLevel(x); return `<div class="lng-sub hp-lv">${ic("castle")} ${T("Hall level {n}: {name}", { n: lv, name: T(hallName(lv)) })}</div>`; }
  function logLine(e, who) {
    if (e.k === "sin") return T("{who} put {what} in the vault", { who, what: esc(rowName(e.row)) });
    if (e.k === "sout") return T("{who} took {what} from the vault", { who, what: esc(rowName({ item: e.item, qty: e.q })) });
    if (e.k === "raid") return T("{who} and the party won the raid: {name}", { who, name: esc(T(e.raid || "")) });
    return "";
  }
  const rowName = (r) => { if (!r) return "?"; const it = ITEMS()[r.item]; const n = (r.name || (it && it.name) || r.item || "?"); return (r.qty || 1) > 1 ? `${n} ×${r.qty}` : n; };
  const when = (t) => { const a = Math.max(0, nowS() - (t || 0)); return a < 3600 ? T("{n} min ago", { n: Math.max(1, Math.round(a / 60)) }) : a < DAY ? T("{n} h ago", { n: Math.round(a / 3600) }) : T("{n} days ago", { n: Math.round(a / DAY) }); };
  function hallHTML(S, d, x) {
    const lv = hallLevel(x), nx = toNext(x), list = contributions(d, x), top = list[0] ? list[0].pts || 1 : 1;
    const steps = [1, 3, 5, 7, 9].map((l) => `<span class="hp-step${lv >= l ? " on" : ""}"><b>${l}</b>${esc(T(hallName(l)))}</span>`).join("");
    return `<div class="hp-hall"><div class="hp-big">${ic("castle")} <b>${T("Hall level {n}", { n: lv })}</b> · ${esc(T(hallName(lv)))}</div>
      <div class="hp-steps">${steps}</div>
      <p class="sub">${lv >= 10 ? T("The hall is as great as it gets.") : (nx === 1 ? T("1 more room level to hall level {m}.", { m: lv + 1 }) : T("{n} more room levels to hall level {m}.", { n: nx, m: lv + 1 }))} ${T("Every hall level above 1: raid rewards +2% and 2 more places in the vault.")}</p>
      <p class="sub">${T("Raid rewards now: +{n}%.", { n: Math.round(raidBonus(x) * 100) })} ${warLevel(x) ? T("War table level {n}: raids open.", { n: warLevel(x) }) : T("Build the war table (Rooms) to open the company's raids.")}</p>
      <h3>${T("Who brought what")}</h3>
      <div class="hp-contrib">${list.map((o) => `<div class="hp-crow${o.id === S.id ? " me" : ""}"><span class="hp-cn">${esc(o.name)}</span><span class="hp-cbar"><i style="width:${Math.round(100 * o.pts / Math.max(1, top))}%"></i></span><b class="num">${o.pts}</b>
        <span class="hp-cd">${[o.gold ? T("{n} gold", { n: o.gold }) : "", o.mats ? T("materials worth {n}", { n: o.mats }) : "", o.vault ? T("vault things worth {n}", { n: o.vault }) : "", o.trophies ? T("{n} trophies", { n: o.trophies }) : "", o.raids ? T("{n} raids", { n: o.raids }) : ""].filter(Boolean).join(" · ") || T("nothing yet")}</span></div>`).join("")}</div>
      <p class="sub">${T("Points: 1 for every 10 gold or 10 worth of materials, 1 for every 20 worth put in the vault, 50 a trophy, 100 a raid won.")}</p></div>`;
  }
  function vaultHTML(S, d, x) {
    if (!x.rooms.vault) return `<p class="sub">${T("Build the vault (Rooms) to share gear and goods with the company.")}</p>`;
    const rows = stash(x), cap = capOf(S, x), may = mayStash(d, S.id), role = L().roleOf(d, S.id), left = role === "member" ? Math.max(0, takeCap(S) - takenToday(x, S.id, nowS())) : null;
    const mine = putable(S).sort((a, b) => ((ITEMS()[b.item] || {}).value || 0) - ((ITEMS()[a.item] || {}).value || 0)).slice(0, 40);
    const log = (x.tx || []).filter((e) => e.k === "sin" || e.k === "sout").slice(-30).reverse();
    return `<p class="sub">${T("{n} of {m} places used.", { n: rows.length, m: cap })} ${may ? (left == null ? T("You can take out as much as you like.") : T("You can take {n} more things today.", { n: left })) : T("The founder keeps the vault for officers.")}</p>
      <div class="hp-stash">${rows.length ? rows.map((e) => `<div class="item hp-srow"><div class="t">${esc(rowName(e.row))}<span>${T("from {who}", { who: esc(e.who || "?") })} · ${when(e.t)}</span></div><button class="btn sm" data-lng-x="take" data-id="${esc(e.id)}"${may && left !== 0 ? "" : " disabled"}>${T("Take")}</button></div>`).join("") : `<p class="sub">${T("The vault is empty.")}</p>`}</div>
      <h3>${T("Put something in")}</h3>
      ${mine.length ? `<div class="hp-mine">${mine.map((r) => `<div class="item"><div class="t">${esc(rowName(r))}</div><button class="btn sm" data-lng-x="put" data-id="${r.id}" data-n="1"${may && rows.length < cap ? "" : " disabled"}>${T("Put in")}</button>${r.qty > 1 ? `<button class="btn sm" data-lng-x="put" data-id="${r.id}" data-n="${r.qty}"${may && rows.length < cap ? "" : " disabled"}>${T("All")}</button>` : ""}</div>`).join("")}</div>` : `<p class="sub">${T("You carry nothing you could put in.")}</p>`}
      <h3>${T("Vault log")}</h3><div class="lng-log">${log.length ? log.map((e) => `<div class="lng-le"><span>${logLine(e, esc(e.who || "?"))}</span><i>${when(e.t)}</i></div>`).join("") : `<p class="sub">${T("Nothing yet.")}</p>`}</div>
      ${L().roleOf(d, S.id) === "founder" ? `<label class="lng-perm"><span>${T("Who may use the vault")}</span><select data-hpsel="stash"><option value="all"${((d.perms || {}).stash || "all") === "all" ? " selected" : ""}>${T("Everyone")}</option><option value="officers"${(d.perms || {}).stash === "officers" ? " selected" : ""}>${T("Founder and officers")}</option></select></label>` : ""}`;
  }
  function body(tab, S, d, x) { addRooms(); if (tab === "hall") return hallHTML(S, d, x); if (tab === "vault") return vaultHTML(S, d, x); return null; }
  let api = null, bound = false, busy = false;
  async function onClick(ev) {
    const b = ev.target && ev.target.closest ? ev.target.closest("[data-lng-x]") : null; if (!b || b.disabled || busy) return;
    const LH = L(), S = typeof TOGETHER !== "undefined" && TOGETHER.api ? TOGETHER.api.S() : null; if (!S || !LH) return;
    busy = true;
    try {
      const a = b.dataset.lngX; let err = null, ok = "";
      if (a === "put") { err = await put(S, +b.dataset.id, +b.dataset.n); ok = T("Put in the vault."); }
      else if (a === "take") { err = await takeOut(S, b.dataset.id); ok = T("Taken from the vault."); }
      const A = TOGETHER.api; if (err) A.toast && A.toast(err); else { A.toast && A.toast(ok); A.persist && A.persist(true); }
      A.render && A.render();
    } finally { busy = false; }
  }
  async function onChange(ev) {
    const el = ev.target && ev.target.closest ? ev.target.closest("[data-hpsel]") : null; if (!el) return;
    const LH = L(), S = TOGETHER.api && TOGETHER.api.S(); if (!S || !LH) return;
    const val = el.value === "officers" ? "officers" : "all";
    const err = await LH.edit(S, (d) => (LH.roleOf(d, S.id) === "founder" ? { ...d, perms: { ...(d.perms || {}), stash: val } } : T("Only the founder can do that.")));
    if (err && TOGETHER.api.toast) TOGETHER.api.toast(err);
    TOGETHER.api.render && TOGETHER.api.render();
  }
  if (typeof document !== "undefined" && typeof document.addEventListener === "function" && !bound) { document.addEventListener("click", onClick); document.addEventListener("change", onChange); bound = true; }

  return { ROOMS, VAULT, TAKE_DAY, addRooms, hallLevel, hallName, toNext, raidBonus, warLevel, roomSum, stash, capOf, takeCap, putable, put, takeOut, contributions, noteRaid, tabs, bannerLine, logLine, body };
})();
if (typeof module !== "undefined") module.exports = HALLPLUS;
