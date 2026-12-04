/* townview.js: the Area tab ("Okolica") as a town you can see. [OURS]
   Owner survey (3 Dec): "all menus confusing, too much scrolling, hard to find things" → Okolica: a town map with
   tappable places, a short list of what's open now, quest givers highlighted.
   locscreen.js still decides what's at a place (signposts, cards, people); this file lays it out:
   - the town's painting on top, with glowing places standing on its buildings (inn, smithy, market, temple, districts,
     your house, the lodge, stables...). They sit on the painted windows and lanterns (DAYLIGHT.LIGHTS), so at night
     the lit windows (daylight.js) and the places glow together; a closed place goes grey. Only as many as fit without
     overlapping: the rest are in the list below (nothing is ever only on the picture).
   - quest givers: a "!" (new or running) or "?" (ready to hand in) marker in the colour of the quest's type (main story
     gold, side quest silver-blue, job brown, faction red) on the place where you talk to them, from the Journal
     (JOURNAL2.entries / NPCTASKS) and the notice board. A quest step here with no shop of its own gets its own marker,
     which opens the Journal on it.
   - under the picture a SHORT list: "Right now" (quests and things ready here), "Popular here" + Sell junk, then
     "Open now" grouped Shops / Services / Work / Your places — 4 per group, the rest fold under "+N more", closed
     places fold under "Closed now". Districts and Fun & events fold away under "More places".
   - the main actions are pinned at the bottom: Inn, Sell junk (or Shops), Journal and Leave.
   - a tap opens the place's own screen (one level: its ‹ button comes back here).
   Wilds and road places get the same pattern with their painting (the place's own card, gathering, camp...).
   PC: the painting on the left (big, with names on the places), the list on the right. Keyboard: arrows walk between
   places (locscreen.js), Enter opens, Esc leaves.
   Only lays things out; nothing here changes game rules. Tested in tests/test_townview.js and tests/townview_ui.py. */
const TOWNVIEW = (() => {
  const live = typeof document !== "undefined" && typeof document.addEventListener === "function" && typeof window !== "undefined";
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safe = (fn, d) => { try { return fn(); } catch { return d; } };
  const T = (en, v) => { try { return typeof I18N !== "undefined" && I18N.t ? I18N.t(en, v) : v ? en.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)) : en; } catch { return en; } };
  const AU = () => (typeof AREAUI !== "undefined" ? AREAUI : null);

  // ------------------------------------------------------------ what goes on the picture
  /* places worth a glowing spot on the painting, most wanted first (anything with a quest marker jumps the queue) */
  const MAP_PRI = ["inn", "general", "blacksmith", "market", "temple", "hire", "DIST", "wizard", "stables", "home", "alchemy", "train", "forge", "notice", "jobs",
    "hmlodge", "nclodge", "hall", "halls", "carriage", "docks", "enchanter", "homestead", "arena", "festival", "pit", "museum", "mine", "caravans", "fence"];
  const rankOf = (id) => { const i = MAP_PRI.indexOf(/^d_/.test(id) ? "DIST" : id); return i < 0 ? 99 : i + (/^d_/.test(id) ? 0.1 : 0); };
  /* list groups: [id, label, AREAUI group ids] */
  const LIST = [["shops", "Shops", ["market"]], ["services", "Services", ["inn", "services"]], ["work", "Work", ["work"]], ["mine", "Your places", ["home"]]];
  const FOLDED = [["more", "More places", ["districts", "events"]]];
  const SHOW_N = 4;
  const MAP_MAX = 16;   // places on the picture at most (phones fit fewer: the rest are in the list)
  /* short names for the picture (the list keeps the full ones) */
  const PIN = { inn: "Inn", general: "Shop", blacksmith: "Smith", market: "Stalls", stables: "Stables", wizard: "Wizard", home: "Home", alchemy: "Alchemy", train: "Trainers", forge: "Forge",
    notice: "Bounty", jobs: "Jobs", hire: "Hirelings", temple: "Temple", enchanter: "Enchanter", carriage: "Carriage", docks: "Docks", hall: "Hall", halls: "Halls", hmlodge: "Lodge", nclodge: "Lodge",
    caravans: "Caravans", museum: "Museum", arena: "Arena", festival: "Festival", mine: "Mine", fence: "Fence", homestead: "Homestead" };
  const pinName = (x) => { const n = String(x.label || ""); return PIN[x.id] ? T(PIN[x.id]) : n.length > 12 ? n.replace(/^(The|Old) /, "") : n; };   // places shown per group before "+N more"

  // ------------------------------------------------------------ quest givers here (pure: tested)
  /* where you talk to the giver of a task of this source ([section ids], first one this town has wins) */
  const SRC_SEC = { jobs: ["jobs", "notice"], rumours: ["inn"], hunt: ["hunts", "hmlodge"], hmbounty: ["hmlodge", "hunts"], escort: ["caravans"], expedition: ["hall", "halls"],
    jmjobs: ["jmstage", "jmtrade"], homesmod: ["home", "homes"], ncfac: ["ncjobs"], bargain: ["temple"], lessons: ["train"] };
  const KINDS = ["main", "side", "jobs", "fac"];
  function secFor(e, sections) {
    const want = SRC_SEC[e.src] || [];
    for (const s of want) if (sections.includes(s)) return s;
    if (e.src === "districts") return sections.find((s) => /^d_/.test(s)) || null;
    return null;
  }
  /* o: {S, l, sections, entries?, board?} → [{key, kind, ready, title, next, sec, jtab}] for this place:
     Journal entries whose next step is here (or whose giver waits here with your pay), and the notice board's open jobs */
  function quests(o) {
    const { S, l } = o, sections = o.sections || [];
    if (!S || !l) return [];
    const list = o.entries || safe(() => (typeof JOURNAL2 !== "undefined" ? JOURNAL2.entries(S) : []), []);
    const out = [];
    for (const e of list) {
      if (!e || e.info) continue;
      const here = e.place === l || (e.ready && e.giverAt === l);
      if (!here) continue;
      const kind = KINDS.includes(e.kind) ? e.kind : "side";
      out.push({ key: e.key, kind, ready: !!e.ready, title: e.title || "", next: e.next || "", sec: secFor(e, sections), jtab: kind, qid: e.qid || null });
    }
    const board = o.board != null ? o.board : sections.includes("jobs") ? safe(() => TOWNS.jobsAt(S, l).length, 0) : 0;
    if (board > 0) out.push({ key: "board", kind: "jobs", ready: false, offer: true, title: board === 1 ? T("1 job on the board") : T("{n} jobs on the board", { n: board }), next: T("Take one at Jobs"), sec: "jobs", jtab: "jobs" });
    /* ready first, then the story, then side quests, then jobs */
    const ko = (q) => (q.ready ? 0 : 1 + KINDS.indexOf(q.kind));
    return out.sort((a, b) => ko(a) - ko(b));
  }
  /* the strongest marker on each section: { sec: {kind, ready, n} } */
  function marks(qs) {
    const m = {};
    for (const q of qs) {
      if (!q.sec) continue;
      const cur = m[q.sec];
      if (!cur) m[q.sec] = { kind: q.kind, ready: q.ready, n: 1 };
      else { cur.n++; if (q.ready && !cur.ready) { cur.ready = true; cur.kind = q.kind; } else if (!cur.ready && KINDS.indexOf(q.kind) < KINDS.indexOf(cur.kind)) cur.kind = q.kind; }
    }
    return m;
  }

  // ------------------------------------------------------------ the short list (pure: tested)
  /* spots (locscreen.js) → { groups: [{id, label, open: [spot], closed: [spot]}], folded: [...], here: [sheets] } */
  function sortOut(sp, mk = {}) {
    const places = sp.filter((x) => !x.sheet), here = sp.filter((x) => x.sheet);
    const pick = (gs) => places.filter((x) => gs.includes(x.group));
    const order = (a) => a.sort((x, y) => (mk[y.id] ? 1 : 0) - (mk[x.id] ? 1 : 0) || (y.hot ? 1 : 0) - (x.hot ? 1 : 0));
    const mkGroup = ([id, label, gs]) => { const all = pick(gs); return { id, label, open: order(all.filter((x) => !x.dim || mk[x.id] || x.hot)), closed: all.filter((x) => x.dim && !mk[x.id] && !x.hot) }; };
    const known = new Set([...LIST, ...FOLDED].flatMap(([, , gs]) => gs));
    const groups = LIST.map(mkGroup), folded = FOLDED.map(mkGroup);
    const stray = places.filter((x) => !known.has(x.group));   // anything a newer module adds under its own group
    if (stray.length) folded[0].open.push(...stray);
    return { groups: groups.filter((g) => g.open.length || g.closed.length), folded: folded.filter((g) => g.open.length || g.closed.length), here };
  }
  /* which places go on the picture, best first */
  function onMap(sp, mk = {}) {
    /* buildings only (and a wild place's own card), never more than MAP_MAX: the picture stays a picture */
    return sp.filter((x) => (!x.sheet || x.id === "main" || x.id === "hunt") && (mk[x.id] || x.sheet || rankOf(x.id) < 99)).map((x) => x.id)
      .sort((a, b) => (mk[b] ? 1 : 0) - (mk[a] ? 1 : 0) || rankOf(a) - rankOf(b)).slice(0, MAP_MAX);
  }

  // ------------------------------------------------------------ anchors: where on the painting places can stand (% of the picture)
  /* the painted windows and lanterns (daylight.js) are on buildings: places stand there first; then a ground-level grid */
  const GRID = [];
  for (const y of [58, 72, 46, 84, 34]) for (const x of [14, 30, 46, 62, 78, 90]) GRID.push([x, y]);
  const SITE = { main: [50, 58], gather: [26, 74], camp: [74, 74], hunt: [84, 52], news: [50, 76] };
  function anchors(key, kind) {
    const L = (typeof DAYLIGHT !== "undefined" && DAYLIGHT.LIGHTS[key]) || [];
    const out = [];
    for (const [x, y, k] of L) { if (k === "f" && kind !== "town" && kind !== "city") continue; if (y < 18 || y > 90) continue; if (!out.some((a) => Math.abs(a[0] - x) < 7 && Math.abs(a[1] - y) < 7)) out.push([x, Math.min(88, y + 4)]); }
    /* spread the painted ones: farthest from what's taken first */
    const spread = [];
    const rest = out.slice();
    while (rest.length) {
      let bi = 0, bd = -1;
      for (let i = 0; i < rest.length; i++) { const d = spread.length ? Math.min(...spread.map((s) => Math.hypot(s[0] - rest[i][0], (s[1] - rest[i][1]) * 1.6))) : 100 - Math.abs(50 - rest[i][0]); if (d > bd) { bd = d; bi = i; } }
      spread.push(rest.splice(bi, 1)[0]);
    }
    return [...spread, ...GRID];
  }
  /* ids → { id: [x%, y%] } on the painting (wilds' cards keep their own spots) */
  function layout(ids, key, kind) {
    const A = anchors(key, kind), used = new Set(), out = {};
    for (const id of ids) {
      if (SITE[id] && kind !== "town" && kind !== "city") { out[id] = SITE[id]; continue; }
      const i = A.findIndex((a, j) => !used.has(j)); if (i < 0) break;
      used.add(i); out[id] = A[i];
    }
    return out;
  }

  // ------------------------------------------------------------ HTML
  const fold = new Set(["c:more"]);   // folds the player opened (kept across redraws while you play); "c:" = closed by default
  const isOpen = (k) => (k.startsWith("c:") ? !fold.has(k) : fold.has(k));
  const qMark = (m) => m ? `<i class="tv-q k-${esc(m.kind)}${m.ready ? " rdy" : ""}" aria-hidden="true">${m.ready ? "?" : "!"}</i>` : "";
  const KLAB = { main: "Main story", side: "Side quest", jobs: "Job", fac: "Faction" };
  function row(x, mk) {
    const m = mk[x.id], act = x.sheet ? `data-act="locsheet" data-id="${esc(x.id)}" aria-expanded="${!!x.on}"` : `data-act="shop" data-id="${esc(x.id)}"`;
    const what = m ? (m.ready ? T("Ready to hand in") : T(KLAB[m.kind])) : "";
    return `<button class="ls-spot tv-row${x.dim ? " dim" : ""}${x.hot || m ? " hot" : ""}${x.warn ? " warn" : ""}${x.on ? " on" : ""}" ${act} aria-label="${esc(x.label)}: ${esc(what || x.text)}"><span class="ls-ic" aria-hidden="true">${esc(x.icon)}</span><span class="ls-tx"><b>${esc(x.label)}</b><small>${esc(x.text)}</small></span>${qMark(m)}</button>`;
  }
  function group(g, mk, foldedGroup) {
    const k = "g:" + g.id, more = g.open.slice(SHOW_N), first = g.open.slice(0, SHOW_N);
    const moreH = more.length ? `<details class="tv-fold" data-k="${k}"${isOpen(k) ? " open" : ""}><summary>${esc(T("+{n} more", { n: more.length }))}</summary><div class="tv-rows">${more.map((x) => row(x, mk)).join("")}</div></details>` : "";
    const ck = "x:" + g.id, closed = g.closed.length ? `<details class="tv-fold tv-shut" data-k="${ck}"${isOpen(ck) ? " open" : ""}><summary>${esc(T("Closed now"))} <b class="tv-n">${g.closed.length}</b></summary><div class="tv-rows">${g.closed.map((x) => row(x, mk)).join("")}</div></details>` : "";
    const body = `${first.length ? `<div class="tv-rows">${first.map((x) => row(x, mk)).join("")}</div>` : ""}${moreH}${closed}`;
    if (foldedGroup) {
      const fk = "c:" + g.id, all = [...g.open, ...g.closed], peek = all.slice(0, 3).map((x) => x.label).join(" · ") + (all.length > 3 ? " …" : "");
      return `<details class="tv-g tv-gf" data-k="${fk}"${isOpen(fk) ? " open" : ""}><summary><span class="tv-gh">${esc(T(g.label))}</span><b class="tv-n">${all.length}</b><span class="tv-peek">${esc(peek)}</span></summary>${body}</details>`;
    }
    return `<section class="tv-g" data-g="${esc(g.id)}"><h3 class="tv-gh">${esc(T(g.label))}</h3>${body}</section>`;
  }
  /* c: everything locscreen.js knows → the town view's inner HTML (header, stage, list, bar).
     c = {S, l, kind, sp, pics, sk, flav, hold, wanted, people, sheets, sheetOpen, sections, names, KIND_NAME, PN, HN, indoor} */
  function html(c) {
    const { S, l, kind, sp, sk } = c, sections = c.sections || [];
    const qs = quests({ S, l, sections }), mk = marks(qs);
    const town = kind === "town" || kind === "city";
    const spots = sp.map((x) => ({ ...x, on: c.sheetOpen === x.id }));
    const byId = Object.fromEntries(spots.map((x) => [x.id, x]));
    const key = (c.pics || []).find((p) => typeof DAYLIGHT !== "undefined" && DAYLIGHT.LIGHTS[p]) || (c.pics || [])[0] || "";
    const ids = onMap(spots, mk), pos = layout(ids, key, kind);
    const pins = ids.filter((id) => pos[id]).map((id, i) => {
      const x = byId[id], m = mk[id], [px, py] = pos[id];
      const act = x.sheet ? `data-act="locsheet" data-id="${esc(id)}"` : `data-act="shop" data-id="${esc(id)}"`;
      return `<button class="tv-pin${x.dim ? " dim" : ""}${x.hot || m ? " hot" : ""}${x.warn ? " warn" : ""}${m ? " q" : ""}" ${act} data-ax="${px}" data-ay="${py}" data-r="${i}" style="--x:${px}%;--y:${py}%" aria-label="${esc(x.label)}: ${esc(x.text)}" tabindex="-1"><span class="tv-pc" aria-hidden="true">${esc(x.icon)}</span><span class="tv-pl">${esc(pinName(x))}</span>${qMark(m)}</button>`;
    });
    /* quest steps here with no shop of their own: a marker of their own on the picture, opening the Journal */
    const loose = qs.filter((q) => !q.sec).slice(0, 3);
    const qa = layout(loose.map((q) => "q" + q.key), key + "|q", kind);
    const free = anchors(key, kind).filter((a) => !Object.values(pos).some((p) => p[0] === a[0] && p[1] === a[1]));
    loose.forEach((q, i) => { const a = free[i] || qa["q" + q.key]; if (!a) return;
      pins.push(`<button class="tv-pin tv-qpin q" data-tvq="${esc(q.jtab)}" data-ax="${a[0]}" data-ay="${a[1]}" data-r="${-10 + i}" style="--x:${a[0]}%;--y:${a[1]}%" aria-label="${esc(T(KLAB[q.kind]))}: ${esc(q.title)}" tabindex="-1"><span class="tv-pc k-${esc(q.kind)}" aria-hidden="true">${q.ready ? "?" : "!"}</span><span class="tv-pl">${esc(q.title)}</span></button>`); });

    /* Right now: quests here, then reminders that point at a place here */
    const ready = AU() && town ? safe(() => AU().readyHere(S, l, sections), []) : [];
    const qrow = (q) => `<button class="tv-now k-${esc(q.kind)}${q.ready ? " rdy" : ""}" ${q.sec ? `data-act="shop" data-id="${esc(q.sec)}"` : `data-tvq="${esc(q.jtab)}"`}><i class="tv-q k-${esc(q.kind)}${q.ready ? " rdy" : ""}" aria-hidden="true">${q.ready ? "?" : "!"}</i><span class="t"><small>${esc(q.ready ? T("Ready to hand in") : T(KLAB[q.kind]))}${q.sec && byId[q.sec] ? ` · ${esc(byId[q.sec].label)}` : ""}</small><b>${esc(q.title)}</b><span>${esc(q.next)}</span></span></button>`;
    const nowRows = [...qs.slice(0, 4).map(qrow), ...ready.filter((r) => !qs.some((q) => q.sec === r.go.shop)).slice(0, 2).map((r) => `<button class="tv-now${r.state === "ready" ? " rdy" : ""}" data-act="shop" data-id="${esc(r.go.shop)}"><i class="tv-q rdy" aria-hidden="true">${esc(r.icon || "!")}</i><span class="t"><b>${esc(r.title)}</b><span>${esc(r.sub)}</span></span></button>`)];
    const moreQ = qs.length > 4 ? `<button class="tv-nowmore" data-tvq="${esc(qs[4].jtab)}">${esc(T("{n} more in the Journal", { n: qs.length - 4 }))}</button>` : "";
    const nowH = nowRows.length ? `<section class="tv-g tv-nowg"><h3 class="tv-gh">${esc(T("Right now"))}</h3>${nowRows.join("")}${moreQ}</section>` : "";

    /* Popular here + Sell junk (areaui.js counts what you open) */
    let popH = "", junk = null;
    if (town && AU()) {
      const A = AU(), pop = A.popular(sections, A.uses()).filter((id) => byId[id]);
      junk = safe(() => { if (typeof INVQOL === "undefined" || !G.shopsOpen() || !sections.some((x) => x === "general" || x === "blacksmith" || x === "wizard")) return null; const j = INVQOL.junk(S, false); return j.length ? { n: j.length, g: j.reduce((a, x) => a + (x.price || 0), 0) } : null; }, null);
      if (pop.length >= 2 || junk) popH = `<section class="tv-g tv-pop" aria-label="${esc(T("Popular here"))}"><h3 class="tv-gh">${esc(T("Popular here"))}</h3><div class="tv-chips">${junk ? `<button class="tv-chip au-junk" data-act="iqjunk" data-f="0"><span aria-hidden="true"></span><b>${esc(T("Sell junk"))}</b><small>${junk.n} · ${esc(T("{n} gold", { n: junk.g }))}</small></button>` : ""}${pop.slice(0, junk ? 3 : 4).map((id) => `<button class="tv-chip${byId[id].dim ? " dim" : ""}" data-act="shop" data-id="${esc(id)}"><span aria-hidden="true">${esc(byId[id].icon)}</span><b>${esc(byId[id].label)}</b></button>`).join("")}</div></section>`;
    }

    const so = sortOut(spots, mk);
    const hereH = so.here.length ? `<section class="tv-g" data-g="here"><h3 class="tv-gh">${esc(T(town ? "Around town" : "Here"))}</h3><div class="tv-rows">${so.here.map((x) => row(x, mk)).join("")}</div></section>` : "";
    const listH = `${so.groups.length ? `<div class="tv-open"><h2 class="tv-oh">${esc(T("Open now"))}</h2>${so.groups.map((g) => group(g, mk)).join("")}</div>` : ""}${so.folded.map((g) => group(g, mk, true)).join("")}`;
    const ppl = (c.people || []).map((p) => p.shop ? `<button class="ls-who" data-act="shop" data-id="${esc(p.shop)}" title="${esc(p.sub)}"><span class="ls-wp" aria-hidden="true">${p.pic}</span><span class="ls-wn">${esc(p.name)}</span></button>`
      : `<span class="ls-who${p.player ? " pl" : ""}" title="${esc(p.sub)}"><span class="ls-wp" aria-hidden="true">${p.pic}</span><span class="ls-wn">${esc(p.name)}</span></span>`).join("");
    const pplH = ppl ? `<section class="tv-g"><h3 class="tv-gh">${esc(T("People here"))}</h3><div class="tv-people" aria-label="${esc(T("People here"))}">${ppl}</div></section>` : "";

    /* pinned main actions */
    const bar = [];
    if (town) {
      if (byId.inn) bar.push(`<button class="tv-act" data-act="shop" data-id="inn"><span aria-hidden="true"></span>${esc(T("Inn"))}</button>`);
      if (junk) bar.push(`<button class="tv-act au-junk" data-act="iqjunk" data-f="0"><span aria-hidden="true"></span>${esc(T("Sell junk"))}</button>`);
      else if (byId.general) bar.push(`<button class="tv-act${byId.general.dim ? " dim" : ""}" data-act="shop" data-id="general"><span aria-hidden="true"></span>${esc(T("Shop"))}</button>`);
      else if (byId.blacksmith) bar.push(`<button class="tv-act" data-act="shop" data-id="blacksmith"><span aria-hidden="true"></span>${esc(T("Smith"))}</button>`);
    } else {
      const main = spots.find((x) => x.id === "main"), other = spots.find((x) => x.sheet && x.id !== "main");
      if (main) bar.push(`<button class="tv-act${main.on ? " on" : ""}" data-act="locsheet" data-id="main"><span aria-hidden="true">${esc(main.icon || "")}</span>${esc(T(main.label))}</button>`);
      if (other) bar.push(`<button class="tv-act${other.on ? " on" : ""}" data-act="locsheet" data-id="${esc(other.id)}"><span aria-hidden="true">${esc(other.icon || "•")}</span>${esc(T(other.label))}</button>`);
    }
    bar.push(`<button class="tv-act" data-tvq="${esc((qs[0] && qs[0].jtab) || "main")}"><span aria-hidden="true"></span>${esc(T("Journal"))}${qs.length ? `<i class="tv-bn">${qs.length}</i>` : ""}</button>`);
    bar.push(`<button class="tv-act pri ls-leave" data-act="locleave"><span aria-hidden="true"></span>${esc(T("Leave"))}</button>`);

    const bg = (c.pics || []).map((p) => (/^data:|\//.test(p) ? `url("${p}")` : `url("${p}.webp")`)).join(",");
    const head = `<header class="ls-head tv-head"><div class="ls-tt"><small class="ls-hold"><span>${esc(c.KIND_NAME[kind] || "")}</span> · <span>${esc(c.HN(c.hold))}</span></small><div class="ls-nrow"><h1 class="ls-name">${esc(c.PN(l))}</h1>${typeof LOCINTRO !== "undefined" ? LOCINTRO.viewBtn() : ""}</div></div>
      <div class="ls-meta"><span class="ls-clock">${esc(sk.clock)}</span>${sk.wxName ? `<span class="ls-wxn">${esc(sk.wxName)}</span>` : ""}${S ? `<span class="ls-gold"><b class="gold">${S.gold}</b> ${esc(T("gold"))}</span>` : ""}</div>
      <div class="ls-btns"><button class="btn ls-list" data-act="locmode" data-id="list" aria-label="${esc(T("Show as a list"))}"><span>${esc(T("List"))}</span></button></div></header>`;
    const stage = `<div class="ls-stage tv-stage" data-key="${esc(key)}"><div class="ls-bg" style='background-image:${bg}'></div><div class="ls-tint"></div><div class="ls-wx" aria-hidden="true"></div><div class="tv-pins" role="group" aria-label="${esc(T("Places on the picture"))}">${pins.join("")}</div>${c.flav ? `<p class="ls-flav tv-flav">${esc(c.flav)}</p>` : ""}</div>`;
    const sheets = Object.entries(c.sheets || {}).filter(([, h]) => h).map(([id, h]) => `<section class="ls-sheet" data-sheet="${esc(id)}" ${c.sheetOpen === id ? "" : "hidden"} aria-label="${esc(id)}"><button class="ls-x" data-act="locsheet" data-id="" aria-label="${esc(T("Close"))}">✕</button>${h}</section>`).join("");
    return `<div class="ls tv ls-${esc(kind)} tod-${sk.tod} wx-${esc(sk.wx)}${c.indoor ? " indoor" : ""}${c.sheetOpen ? " sheet-on" : ""}" data-place="${esc(l)}" role="region" aria-label="${esc(c.PN(l))}">
      <div class="tv-scroll">${head}${stage}
        <div class="tv-list">${c.wanted ? `<div class="ls-wanted tv-wanted">${c.wanted}</div>` : ""}${nowH}${hereH}${popH}${listH}${pplH}</div></div>
      <nav class="tv-bar" aria-label="${esc(T("Main actions"))}">${bar.join("")}</nav>
      ${sheets}</div>`;
  }

  // ------------------------------------------------------------ browser: put the places on the painting
  /* the painting is drawn with background-size: cover, centred at 55% down (like daylight.js): % of the picture → px */
  const ASPECT = (k) => (typeof DAYLIGHT !== "undefined" && DAYLIGHT.ASPECT && DAYLIGHT.ASPECT[k]) || 16 / 9;
  function place(root) {
    if (!live || !root) return;
    const st = root.querySelector(".tv-stage"); if (!st) return;
    const w = st.clientWidth, h = st.clientHeight; if (!w || !h) return;
    if (st.dataset.placed === w + "x" + h) return;   // same picture, same size: the places are already standing
    st.dataset.placed = w + "x" + h;
    const a = ASPECT(st.dataset.key), bw = w * 1.06, bh = h * 1.06, s = Math.max(bw / a, bh), dw = s * a, dh = s, ox = (w - dw) * 0.5, oy = (h - dh) * 0.55;   // .ls-bg is 6% bigger than the stage
    const pc = w >= 640, pins = [...st.querySelectorAll(".tv-pin")].sort((p, q) => +p.dataset.r - +q.dataset.r);
    const pw = pc ? 124 : 76, ph = pc ? 84 : 62, top = pc ? 120 : 6, taken = [];
    st.classList.toggle("tv-big", pc);
    /* free cells for a place whose own spot is taken: the nearest one to where it wanted to stand */
    const cells = [];
    for (let cy = top + ph / 2 + 2; cy <= h - ph / 2 - 2; cy += ph) for (let cx = pw / 2 + 2; cx <= w - pw / 2 - 2; cx += pw) cells.push([cx, cy]);
    const free = (x, y) => !taken.some((t) => Math.abs(t[0] - x) < pw && Math.abs(t[1] - y) < ph);
    for (const p of pins) {
      let x = ox + (+p.dataset.ax / 100) * dw, y = oy + (+p.dataset.ay / 100) * dh;
      x = Math.max(pw / 2 + 2, Math.min(w - pw / 2 - 2, x)); y = Math.max(top + ph / 2 + 2, Math.min(h - ph / 2 - 2, y));
      if (!free(x, y)) {
        const c = cells.filter((q) => free(q[0], q[1])).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0];
        if (c) [x, y] = c;
      }
      const clash = !free(x, y);
      p.hidden = clash;
      if (clash) continue;
      taken.push([x, y]);
      p.style.left = Math.round(x) + "px"; p.style.top = Math.round(y) + "px";
    }
  }
  let ro = null;
  function mount(root) {
    if (!live || !root) return;
    place(root);
    const st = root.querySelector(".tv-stage");
    if (st && typeof ResizeObserver !== "undefined") { if (!ro) ro = new ResizeObserver(() => place(document.getElementById("locs"))); ro.disconnect(); ro.observe(st); }
  }
  if (live) {
    document.addEventListener("toggle", (e) => {
      const d = e.target; if (!d || !d.classList || !d.classList.contains("tv-fold") && !d.classList.contains("tv-gf")) return;
      const k = d.dataset.k; if (!k) return;
      const want = k.startsWith("c:") ? !d.open : d.open;
      if (want) fold.add(k); else fold.delete(k);
    }, true);
    /* a quest marker, a "Right now" quest or the Journal button: the Journal on that kind of quest */
    document.addEventListener("click", (e) => {
      const b = e.target.closest && e.target.closest("#locs [data-tvq]"); if (!b) return;
      e.preventDefault();
      if (typeof SOUND !== "undefined") safe(() => SOUND.fx("click"), null);
      safe(() => window.__ui.jump({ tab: "log", jtab: b.dataset.tvq || "main" }), null);
    });
    /* "Popular here" learns from what you open here too */
    document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("#locs .tv [data-act=shop][data-id]"); if (b && AU() && AU().used) AU().used(b.dataset.id); }, true);
  }
  return { PIN, MAP_PRI, LIST, FOLDED, SHOW_N, SRC_SEC, rankOf, secFor, quests, marks, sortOut, onMap, anchors, layout, html, place, mount, get fold() { return fold; } };
})();
if (typeof module !== "undefined") module.exports = TOWNVIEW;
