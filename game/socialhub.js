/* socialhub.js: the Social tab made simple. [OURS]
   Owner survey (3 Dec): "party card on top, friends below, chat in its own tab"; "not enough to do with friends"; "all
   menus bug me". The tab now has three big tabs and a small More row:
     People   — your PARTY CARD on top (every member: face, leader flag, role in a bounty or raid, Ready / Waiting during a
                ready check, with you / away; Invite and Leave), then your FRIENDS, then travellers nearby (folded) to
                invite or befriend, and "Add a friend" (folded).
     Together — the co-op activities as big tiles (together.js).
     Chat     — world and party chat, with Private messages as a second switch inside it.
     More     — Company, Trades, Faction and Realm (badges add up on it).
   Old screen ids keep working: "party" and "friends" open People, "msgs" opens Chat → Private.
   ui.js still owns the data and every button (data-act: invite, leaveparty, fmsg, ftrade, accept...); this file only
   draws the card and the tab rows. Pure parts tested in tests/test_socialhub.js. */
const SOCIALHUB = (() => {
  const live = typeof document !== "undefined" && typeof document.addEventListener === "function";
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const T = (en, v) => { try { return typeof I18N !== "undefined" && I18N.t ? I18N.t(en, v) : v ? en.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)) : en; } catch { return en; } };

  /* the big tabs and the More row (ids are ui.js's socTab values) */
  const MAIN = [["party", "People"], ["together", "Together"], ["chat", "Chat"]];
  const MORE = [["company", "Company"], ["trades", "Trades"], ["faction", "Faction"], ["realm", "Realm"]];
  /* old ids → the tab that shows them */
  const HOME = { party: "party", friends: "party", together: "together", chat: "chat", msgs: "chat", company: "company", trades: "trades", faction: "faction", realm: "realm" };
  const tabOf = (id) => HOME[id] || "party";

  /* the tab rows. o = { cur, badges: {id: n}, has: {id: bool} } */
  function tabs(o) {
    const cur = tabOf(o.cur), has = o.has || {}, bd = o.badges || {};
    const n = (k) => (bd[k] ? `<b class="soh-n">${esc(bd[k])}</b>` : "");
    const btn = ([k, l]) => `<button class="${cur === k ? "on" : ""}" data-act="soctab" data-id="${k}" aria-pressed="${cur === k}">${esc(T(l))}${n(k)}</button>`;
    const main = MAIN.filter(([k]) => has[k] !== false), more = MORE.filter(([k]) => has[k] !== false);
    const moreN = more.reduce((a, [k]) => a + (+bd[k] || 0), 0), inMore = more.some(([k]) => k === cur);
    return `<div class="seg socseg soh-tabs" role="group" aria-label="${esc(T("Social"))}">${main.map(btn).join("")}</div>`
      + (more.length ? `<details class="socmore-d soh-more"${inMore || o.moreOpen ? " open" : ""}><summary><span class="socmore-l">${esc(T("More"))}</span><span class="socmore-s">${esc(more.map(([, l]) => T(l)).join(", "))}</span>${moreN ? `<b class="socmore-n">${moreN}</b>` : ""}</summary><div class="socmore" role="group" aria-label="${esc(T("More"))}">${more.map(btn).join("")}</div></details>` : "");
  }
  /* Chat → Everyone / Private */
  function chatSwitch(cur, unread) {
    const b = (k, l, nn) => `<button class="${cur === k ? "on" : ""}" data-act="soctab" data-id="${k}" aria-pressed="${cur === k}">${esc(T(l))}${nn ? ` <b class="soh-n">${nn}</b>` : ""}</button>`;
    return `<div class="seg soh-chat" role="group" aria-label="${esc(T("Chat"))}">${b("chat", "Everyone", unread.chat)}${b("msgs", "Private", unread.dm)}</div>`;
  }

  /* who's in the party, for the card (pure). d = { party, me, ready?, roles?: {id: role name}, info: (id) => {line, near, online} } */
  function members(d) {
    const p = d.party; if (!p) return [];
    const rc = p.ready && Array.isArray(p.ready.who) ? p.ready : null;
    return (p.members || []).map((m) => {
      const you = m.id === d.me, inf = you ? { line: T("You"), near: true, online: true } : (d.info ? d.info(m.id) : null) || { line: T("Offline"), online: false };
      const ready = rc && rc.who.includes(m.id) ? (rc.ok && rc.ok[m.id] ? "ready" : rc.no && rc.no[m.id] ? "no" : "wait") : "";
      return { id: m.id, name: m.name || "?", you, leader: m.id === p.leader, role: (d.roles || {})[m.id] || "", ready, line: inf.line, near: !!inf.near, online: inf.online !== false };
    }).sort((a, b) => (b.leader ? 1 : 0) - (a.leader ? 1 : 0) || (b.you ? 1 : 0) - (a.you ? 1 : 0) || a.name.localeCompare(b.name));
  }
  const READY = { ready: ["Ready", "ok"], wait: ["Waiting…", "wait"], no: ["Not ready", "no"] };
  /* the party card. d = { S, party, me, max, mem (members()), face(id) → html, invites: [{id, leaderName, n}], chests, diff, shared, trade(id) → bool } */
  function card(d) {
    const p = d.party, max = d.max || 8;
    const inv = (d.invites || []).map((x) => `<div class="soh-inv"><span class="t"><b>${esc(T("{name} invites you to their party", { name: x.leaderName }))}</b><small>${esc(T("{n} of {m} heroes", { n: x.n, m: max }))}</small></span><button class="btn sm pri" data-act="accept" data-id="${esc(x.id)}">${esc(T("Accept"))}</button><button class="btn sm" data-act="decline" data-id="${esc(x.id)}">${esc(T("Decline"))}</button></div>`).join("");
    if (!d.shared) return `<section class="panel soh-card solo" id="soh-party"><h2>${esc(T("Party"))}</h2><p class="sub">${esc(T("Play online to travel and fight with friends."))}</p>${d.online || ""}</section>`;
    if (!p) return `<section class="panel soh-card solo" id="soh-party"><h2>${esc(T("Party"))}</h2>${inv}<p class="sub">${esc(T("You travel alone. Up to 8 heroes can travel and fight together."))}</p>
      <div class="soh-acts"><button class="btn pri" data-sohinv="1">${esc(T("Invite someone"))}</button></div>${d.chests || ""}</section>`;
    const mem = d.mem || [];
    const rows = mem.map((m) => {
      const st = m.ready ? READY[m.ready] : null;
      return `<div class="soh-m${m.you ? " you" : ""}" data-tip-k="player:${esc(m.id)}"><span class="soh-f" aria-hidden="true">${d.face ? d.face(m.id) : ""}</span><span class="t"><b>${esc(m.name)}${m.leader ? ` <span class="soh-lead" title="${esc(T("Leader"))}">⚑</span>` : ""}${m.you ? ` <small class="soh-you">(${esc(T("you"))})</small>` : ""}</b><small>${m.role ? `<span class="soh-role">${esc(T(m.role))}</span> · ` : ""}${esc(m.leader ? T("Leader") : T("Member"))} · ${esc(m.line)}</small></span>${st ? `<span class="soh-rd ${st[1]}">${esc(T(st[0]))}</span>` : `<i class="onl${m.online ? " on" : ""}" aria-hidden="true"></i>`}${!m.you && d.trade && d.trade(m.id) ? `<button class="btn sm" data-act="ltrade" data-id="${esc(m.id)}">${esc(T("Trade"))}</button>` : ""}</div>`;
    }).join("");
    const lead = p.leader === d.me;
    const rc = p.ready && Array.isArray(p.ready.who) ? p.ready : null, waiting = rc ? rc.who.filter((id) => !(rc.ok || {})[id]).length : 0;
    return `<section class="panel soh-card" id="soh-party"><h2>${esc(T("Your party"))} <span class="soh-cnt">${mem.length}/${max}</span></h2>${inv}${d.diff || ""}
      ${rc ? `<p class="soh-check">${esc(waiting ? T("Ready check: waiting for {n}", { n: waiting }) : T("Everyone is ready"))}${rc.destName ? ` · ${esc(rc.destName)}` : ""}</p>` : `<p class="sub soh-how">${esc(lead ? T("You lead: you pick where to go, everyone follows.") : T("{name} leads: they pick where to go.", { name: p.leaderName || "" }))}</p>`}
      <div class="soh-list">${rows}</div>
      <div class="soh-acts">${mem.length < max ? `<button class="btn" data-sohinv="1">${esc(T("Invite"))}</button>` : ""}<button class="btn" data-act="leaveparty">${esc(lead ? T("Disband") : T("Leave party"))}</button></div>${d.chests || ""}</section>`;
  }
  /* a folded block (travellers nearby, add a friend) */
  const fold = (id, title, body, open) => body ? `<details class="panel soh-fold" id="${id}"${open ? " open" : ""}><summary><h2>${esc(T(title))}</h2></summary>${body}</details>` : "";

  if (live) document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-sohinv]"); if (!b) return;
    const d = document.getElementById("soh-near"); if (!d) return;
    d.open = true; d.scrollIntoView({ block: "start", behavior: "smooth" });
  });
  return { MAIN, MORE, HOME, tabOf, tabs, chatSwitch, members, card, fold };
})();
if (typeof module !== "undefined") module.exports = SOCIALHUB;
