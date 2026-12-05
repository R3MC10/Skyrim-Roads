/* journal2.js: the Journal, rebuilt for new players (owner survey, 3 Dec: "All kinds of quests or jobs/work are difficult to
   follow… players find it hard to read if it is a main quest or a side quest or a job… Make the entire journal new-player
   friendly"). [OURS]
   - Tabs: Main · Side · Jobs · Factions · Done (companion quests sit in Side unless they belong to a faction).
   - Every entry says what it is at a glance: a big banner (MAIN STORY / SIDE QUEST / JOB / FACTION), a colour and an icon
     per type, and its own frame: the story in an ornate gold frame, side quests on framed parchment, jobs as a plain
     pinned note, faction quests in the faction's colours.
   - Every entry: ONE next step ("Go to X — talk to Y") with Show the way, the reward up front, how far it is with a small
     piece of the painted map, and (tap Details) a step checklist with done steps ticked, a short "so far" recap, Go, Abandon.
   - Jobs: "Ready to hand in" first, then the nearest. Every job is paid by its giver (towns.js, jobsmod.js, huntmod.js,
     towndistricts.js): "Ready to hand in — go back to <giver> in <town>".
   - "What should I do now?" picks the best next thing: rest/eat when you're worn out, a hand-in close by, the main story
     when it fits your level, else the nearest job or side quest.
   - A short first-time hint, clear empty states, 44 px taps, 13 px+ text, keys 1–5 switch tabs on PC.
   Data: entries(S, ctx) turns story quests (QUESTS) and NPC tasks (NPCTASKS) into one shape; panel() draws a tab;
   whatNow() suggests. ui.js panelLog() calls JOURNAL2.panel and passes the bits it owns (legend, co-op, extras). */
const JOURNAL2 = (() => {
  const TABS = ["main", "side", "jobs", "fac", "done"];
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "pl" : "en"; } catch (e) { return "en"; } };
  const W = (en, pl) => (lang() === "pl" ? pl : en);
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const gi = (n) => (typeof GI !== "undefined" && GI.ch ? GI.ch(n) : "");
  const PN = (n) => { try { return typeof NAMES !== "undefined" && NAMES.place ? NAMES.place(n) : typeof NM !== "undefined" ? NM.place(n) : n; } catch (e) { return n; } };
  const placeOf = (n) => (n && typeof WORLD !== "undefined" ? WORLD.places[n] || null : null);
  const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
  const trn = (t) => (lang() === "pl" ? safe(() => I18N.tr(t), null) || t : t);   // old guild names in Polish (glossary)

  // ------------------------------------------------------------ types
  /* label, banner, icon (game icon font), colour */
  const TYPE = {
    main: { tab: ["Main", "Główne"], banner: ["MAIN STORY", "GŁÓWNA HISTORIA"], icon: "crown", col: "#e0b84f" },
    side: { tab: ["Side", "Poboczne"], banner: ["SIDE QUEST", "ZADANIE POBOCZNE"], icon: "scroll", col: "#7fb0d8" },
    jobs: { tab: ["Jobs", "Zlecenia"], banner: ["JOB", "ZLECENIE"], icon: "anvil", col: "#d98a4a" },
    fac: { tab: ["Factions", "Frakcje"], banner: ["FACTION", "FRAKCJA"], icon: "flag", col: "#c0504a" },
    done: { tab: ["Done", "Ukończone"], banner: ["DONE", "UKOŃCZONE"], icon: "check", col: "#9a9486" },
  };
  /* faction colours: [main, light] — the faction's own colours on its quests */
  const FAC_COL = {
    companions: ["#9a3324", "#e7b48a"], college: ["#2f5ea8", "#a9c6f0"], thieves: ["#4b6b45", "#b9d0a4"], brotherhood: ["#6e1424", "#e09aa4"],
    bards: ["#7d4f98", "#d6b8ea"], wardens: ["#3f6f80", "#a8d4e0"], lodge: ["#7a5328", "#e2c08a"], lantern: ["#b07a1c", "#f2d28a"],
    hearth: ["#a8522a", "#f0b48e"], vigil: ["#5d5d66", "#c9c9d2"], league: ["#2b4f78", "#a6c2e2"], accord: ["#7a6a2a", "#e0d28e"],
    war: ["#8c2b22", "#e8b0a0"], dawnguard: ["#5e3a7a", "#cdb2e6"],
  };
  const facName = (id) => safe(() => (typeof NCFAC !== "undefined" && NCFAC.F[id] ? (lang() === "pl" ? NCFAC.F[id].name.pl : NCFAC.F[id].name.en) : null), null)
    || ({ companions: trn("The Companions"), college: W("The College", "Akademia"), thieves: trn("The Thieves Guild"), brotherhood: trn("The Dark Brotherhood"), bards: W("The Bards", "Kolegium Bardów"), war: W("The war", "Wojna"), dawnguard: trn("Dawnguard") }[id] || id);
  /* old (non-campaign) quest lines */
  const OLD_FAC = (id) => (/^cw_/.test(id) ? "war" : /^dg_/.test(id) ? "dawnguard" : ["companions", "thieves", "brotherhood", "college", "bards"].includes(id) ? id : null);
  function questKind(id, def) {
    def = def || safe(() => QUESTS.L[id], null) || {};
    if (def.main || id === "main" || id === "opening" || id === "escape" || /^main/.test(id)) return "main";
    if (def.nc2 && def.story === "claw" && !def.side) return "main";
    if (def.fac || OLD_FAC(id)) return "fac";
    return "side";
  }
  const questFac = (id, def) => (def && def.fac) || OLD_FAC(id) || null;
  /* NPC tasks (npctasks.js providers) */
  const JOB_SRC = new Set(["jobs", "jmjobs", "hmbounty", "districts", "hunt", "escort", "expedition", "nc2lodge", "jobs2"]);
  function taskKind(e) {
    if (e.kind && TYPE[e.kind]) return e.kind;
    if (e.src === "nc2story") return /^nc2letter/.test(e.key) ? "main" : "side";
    if (e.src === "ncfac") return "fac";
    if (e.src === "ncside") { const q = sideDef(e); return q && q.fac ? "fac" : "side"; }
    if (JOB_SRC.has(e.src) || e.cat === "Jobs") return "jobs";
    return "side";
  }
  const sideId = (e) => (e && typeof e.key === "string" && e.key.startsWith("ncsq:") ? e.key.slice(5) : null);
  const sideDef = (e) => safe(() => (typeof NCSIDE !== "undefined" ? NCSIDE.Q[sideId(e)] : null), null);
  const taskFac = (e) => (e.src === "ncfac" ? e.key.slice(6) : e.src === "ncside" ? (sideDef(e) || {}).fac || null : null);

  // ------------------------------------------------------------ distance and the little map
  const pxDist = (a, b) => (typeof G !== "undefined" && G.pxDist ? G.pxDist(a, b) : Math.hypot((a[0] - b[0]) * 1000, (a[1] - b[1]) * 700));
  function far(S, pos, n) {
    const p = placeOf(n); if (!p || !pos) return null;
    if (S && S.location === n) return { d: 0, min: 0, here: true };
    if (typeof WORLD !== "undefined" && WORLD.same && !WORLD.same(pos, p)) return { d: 1e6, min: null, sea: true };
    const d = pxDist(pos, p), sp = safe(() => G.speed(S), 0) || 20;
    return { d, min: (d * 1.1) / sp };
  }
  const fmtMin = (m) => (m == null ? W("by ship", "statkiem") : m < 1 ? W("under a minute", "niecała minuta") : m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h ${Math.round(m % 60)} min`);
  function distLine(S, f, n) {
    if (!f) return "";
    if (f.here) return W("You're here", "Jesteś na miejscu");
    const hold = safe(() => G.holdAt(placeOf(n)), "");
    return `${W("About", "Około")} ${fmtMin(f.min)}${hold ? ` · ${esc(hold)}` : ""}`;
  }
  /* a small piece of the painted map around the place (map-world.webp, 10:7), with the place and you on it */
  const MINI_K = 8;
  function miniMap(S, pos, n) {
    const p = placeOf(n); if (!p) return "";
    const main = placeOf("Whiterun");
    if (typeof WORLD !== "undefined" && WORLD.regionOf && main && WORLD.regionOf(p) !== WORLD.regionOf(main)) return "";   // islands aren't on the painting
    const k = MINI_K, off = (v) => Math.max(0, Math.min(k - 1, v * k - 0.5));
    const ox = off(p[0]), oy = off(p[1]);
    const bx = (ox / (k - 1)) * 100, by = (oy / (k - 1)) * 100;
    const at = (v, o) => (v * k - o) * 100;
    const me = pos && Math.abs(at(pos[0], ox) - 50) < 50 && Math.abs(at(pos[1], oy) - 50) < 50 ? `<i class="jq-me" style="left:${at(pos[0], ox).toFixed(1)}%;top:${at(pos[1], oy).toFixed(1)}%"></i>` : "";
    return `<span class="jq-mini" role="img" aria-label="${esc(W("Where it is on the map", "Gdzie to jest na mapie"))}: ${esc(PN(n))}" style="background-position:${bx.toFixed(1)}% ${by.toFixed(1)}%"><i class="jq-pin" style="left:${at(p[0], ox).toFixed(1)}%;top:${at(p[1], oy).toFixed(1)}%"></i>${me}</span>`;
  }

  // ------------------------------------------------------------ rewards
  function rewardText(r) {
    if (!r) return "";
    if (typeof r === "string") return r;
    const bits = [];
    if (r.gold) bits.push(`${r.gold} ${W("gold", "złota")}`);
    for (const it of r.items || []) bits.push(safe(() => (typeof I18N !== "undefined" && I18N.name ? I18N.name("item", it, D.ITEMS[it].name) : D.ITEMS[it].name), it));
    if (r.title) bits.push(W(`the title “${r.title}”`, `tytuł „${r.title}”`));
    return bits.join(", ");
  }

  // ------------------------------------------------------------ one shape for everything
  /* -> [{ key, kind, fac, title, giver, from, icon(html), next, place, talk, act, ready, steps:[{t,done,cur}], recap, reward,
          far, track: {act,id,on}, abandon, qid, tkey, rec, low, isNew }] */
  function entries(S, ctx = {}) {
    if (!S) return [];
    const out = [], pos = ctx.pos || (S.x != null ? [S.x, S.y] : null);
    // story quests
    for (const a of safe(() => QUESTS.active(S), [])) {
      const def = a.def || QUESTS.L[a.id]; if (!def) continue;
      if (ctx.skipQuest && ctx.skipQuest(a.id)) continue;
      const stages = def.stages || [], cur = Math.min(a.stage || 0, Math.max(0, stages.length - 1)), st = a.st || stages[cur] || {};
      const o = st.obj || {}, n = safe(() => QUESTS.target(st), null), here = !!n && S.location === n;
      const rec = safe(() => (QUESTS.recOf ? QUESTS.recOf(a.id, cur) : 0), 0) || 0;
      const pg = safe(() => (typeof o.prog === "function" ? o.prog(S) : ""), "");
      const cnt = o.count ? ` (${Math.max(0, ((S.stats || {})[o.count] || 0) - ((a.base || {})[o.count] || 0))}/${o.n})` : "";
      const kind = questKind(a.id, def);
      const who = "";
      const tl = st.title || "", inTitle = n && tl.toLowerCase().includes(String(PN(n)).toLowerCase());
      const next = `${tl}${pg ? ` (${pg})` : cnt}${n && !here && !inTitle ? ` — ${W("go to", "idź do:")} ${PN(n)}` : ""}${here && o.talk ? ` — ${W("you're here: tap", "jesteś na miejscu: dotknij")} „${o.label || W("Talk", "Porozmawiaj")}”` : ""}`;
      const prev = stages[cur - 1];
      const recap = [prev && prev.text ? prev.text : "", st.text || ""].filter(Boolean).join(" ");
      const endR = [...stages].reverse().find((x) => x && x.reward && rewardText(x.reward));
      const reward = rewardText(st.reward) || (endR ? `${W("At the end", "Na koniec")}: ${rewardText(endR.reward)}` : "");
      out.push({ key: "q:" + a.id, qid: a.id, kind, fac: kind === "fac" ? questFac(a.id, def) : null, title: def.name, giver: def.giver || "", from: "",
        icon: safe(() => UIART.quest(a.id, 40), ""), next: next || W("Carry on", "Działaj dalej"), place: n, here,
        talk: o.talk && here ? { label: o.label || W("Talk", "Porozmawiaj") } : null, who,
        steps: stages.map((x, i) => ({ t: x.title, done: i < cur, cur: i === cur })).slice(0, Math.max(cur + 2, 1)), more: Math.max(0, stages.length - (cur + 2)),
        recap, reward, rec, low: rec > 1 && (S.level || 1) < rec, far: far(S, pos, n),
        track: { act: "qtrack", id: a.id, on: !!ctx.isTracked && ctx.isTracked(a.id) } });
    }
    // NPC tasks
    const TK = typeof NPCTASKS !== "undefined" ? NPCTASKS : null;
    for (const e of TK ? TK.list(S) : []) {
      if (e.info && e.src !== "ncfac") continue;
      const kind = taskKind(e), fac = kind === "fac" ? taskFac(e) : null;
      const sq = e.src === "ncside" ? sideDef(e) : null, ss = sq ? safe(() => NCSIDE.st(S, sideId(e)), null) : null;
      const isJob = kind === "jobs";
      const ready = !!e.ready, giverAt = e.giverAt || e.from || "";
      let steps;
      if (sq && ss) steps = sq.stages.map((x, i) => ({ t: NCSIDE.L(x.title), done: i < ss.st, cur: i === ss.st })).slice(0, Math.max(ss.st + 2, 1));
      else if (isJob) steps = [{ t: `${W("Take the job from", "Weź zlecenie od:")} ${e.giver}`, done: true }, { t: e.prog ? `${e.objective} (${e.prog.have}/${e.prog.need})` : e.objective, done: ready, cur: !ready },
        { t: `${W("Hand it in to", "Oddaj zlecenie:")} ${e.giver}${giverAt ? ` (${PN(giverAt)})` : ""}`, done: false, cur: ready }];
      else steps = [{ t: e.objective, done: false, cur: true }];
      if (ready && isJob) steps[1].t = steps[1].t.replace(/^(Go back to|Hand it in to).*/, W("Do the work", "Wykonaj robotę"));
      const n = e.place && placeOf(e.place) ? e.place : null;
      const back = ready && giverAt ? `${W("Ready to hand in", "Gotowe do oddania")} — ${S.location === giverAt ? W(`hand it in to ${e.giver}`, `oddaj: ${e.giver}`) : W(`go back to ${e.giver} in ${PN(giverAt)}`, `wróć do: ${e.giver} (${PN(giverAt)})`)}` : "";
      out.push({ key: "t:" + e.key, tkey: e.key, src: e.src, kind, fac, title: e.title, giver: e.giver || "", from: e.from || "",
        icon: safe(() => (sq ? UIART.quest(sideId(e), 40) : ""), "") || (e.giverPic && safe(() => e.giverPic(40), "")) || `<span class="qico jq-gi" aria-hidden="true">${gi({ jobs: "scroll", rumours: "mug", hunt: "paw", hmbounty: "paw", bargain: "skull", escort: "caravan", expedition: "compass", districts: "people", jmjobs: "coin", homesmod: "castle", ncfac: "flag", errand: "person" }[e.src] || TYPE[kind].icon)}</span>`,
        next: back || (e.prog ? `${e.objective} (${e.prog.have}/${e.prog.need})` : e.objective), place: ready && giverAt && placeOf(giverAt) ? giverAt : n, here: !!n && S.location === n,
        act: e.act ? { label: e.act.label } : null, ready, giverAt, prog: e.prog || null, due: e.due || null,
        steps, more: sq && ss ? Math.max(0, sq.stages.length - (ss.st + 2)) : 0, recap: e.text || "", reward: e.reward || "",
        far: far(S, pos, ready && giverAt && placeOf(giverAt) ? giverAt : n), info: !!e.info, offer: !!e.offer,
        track: e.info || e.offer ? null : { act: "tasktrack", id: e.key, on: S.trackQ === (TK.TK || "task:") + e.key }, abandon: !!e.abandon, isNew: TK.isNew ? TK.isNew(S, e.key) : false });
    }
    return out;
  }
  /* sorting inside a tab: tracked first; jobs: ready to hand in first, then nearest; others: nearest */
  const dOf = (x) => (x.far ? (x.far.here ? 0 : x.far.d) : 5e5);
  function sortTab(list, tab) {
    return [...list].sort((a, b) => (a.offer ? 1 : 0) - (b.offer ? 1 : 0) || (b.track && b.track.on ? 1 : 0) - (a.track && a.track.on ? 1 : 0)
      || (tab === "jobs" ? (b.ready ? 1 : 0) - (a.ready ? 1 : 0) : 0)
      || (tab === "main" ? 0 : dOf(a) - dOf(b)));
  }
  const byTab = (list, tab) => sortTab(list.filter((x) => x.kind === tab), tab);
  function norm(t, anchor) {
    if (anchor && ANCHOR_TAB[anchor]) return ANCHOR_TAB[anchor];
    if (TABS.includes(t)) return t;
    return t === "misc" ? "jobs" : t === "completed" ? "done" : t === "fac" || t === "factions" ? "fac" : "main";
  }
  const ANCHOR_TAB = { "j-bounty": "jobs", "j-caravan": "jobs", "j-event": "side", "j-wev": "side", "j-guide": "side", "j-rumours": "side", "j-ncg": "side", "j-nce": "side", "j-ncr": "side", "j-ncl": "main" };

  // ------------------------------------------------------------ "What should I do now?"
  function tired(S) {
    const hpLow = safe(() => (G.curHealth ? G.curHealth(S) : S.health) / Math.max(1, G.maxHealth(S)) < 0.3, false);
    const sv = S && S.sv && typeof S.sv === "object" ? S.sv : null;
    const food = sv && sv.food < 25, drink = sv && sv.drink < 25, rest = sv && sv.rest < 20;
    return hpLow || food || drink || rest ? { hpLow, food, drink, rest } : null;
  }
  /* -> { why, text, key?, place?, tab, act? } */
  function whatNow(S, list, ctx = {}) {
    if (!S) return null;
    list = list || entries(S, ctx);
    const t = tired(S);
    if (t) {
      const what = t.food || t.drink ? W("eat and drink something", "zjedz i napij się czegoś") : t.rest ? W("get some sleep", "prześpij się") : W("heal up", "wylecz się");
      const where = S.location && safe(() => TOWNS.isTown(S.location), false) ? W("The inn here has food and beds.", "Tutejsza karczma ma jedzenie i łóżka.") : W("Make camp, or head to the nearest town's inn.", "Rozbij obóz albo idź do karczmy w najbliższym mieście.");
      return { why: "rest", text: `${W("First, ", "Najpierw ")}${what}. ${where}`, tab: null };
    }
    const NEAR = 18;   // minutes
    const near = (x) => x.far && (x.far.here || (x.far.min != null && x.far.min <= NEAR));
    const hand = sortTab(list.filter((x) => x.ready && near(x)), "jobs")[0];
    if (hand) return { why: "handin", key: hand.key, place: hand.place, tab: hand.kind, text: `${W("Hand in", "Oddaj")} „${hand.title}”: ${hand.next}.` };
    const main = list.filter((x) => x.kind === "main" && !x.low);
    const mt = main.find((x) => x.track && x.track.on) || main[0];
    if (mt) return { why: "main", key: mt.key, place: mt.place, tab: "main", text: `${W("Carry on with the story", "Ciągnij dalej główną historię")}: ${mt.next}.` };
    const anyReady = sortTab(list.filter((x) => x.ready), "jobs")[0];
    if (anyReady) return { why: "handin", key: anyReady.key, place: anyReady.place, tab: anyReady.kind, text: `${W("Hand in", "Oddaj")} „${anyReady.title}”: ${anyReady.next}.` };
    const doable = sortTab(list.filter((x) => (x.kind === "jobs" || x.kind === "side" || x.kind === "fac") && !x.low && !x.info), "side")[0];
    const lowMain = list.find((x) => x.kind === "main" && x.low);
    if (doable) return { why: "near", key: doable.key, place: doable.place, tab: doable.kind, text: `${lowMain ? W(`You can continue the story now (recommended level ${lowMain.rec}), or try a nearby task first. `, `Możesz kontynuować historię już teraz (zalecany poziom: ${lowMain.rec}) albo najpierw wykonać pobliskie zadanie. `) : ""}${W("Closest", "Najbliżej")}: „${doable.title}” — ${doable.next}.` };
    if (lowMain) return { why: "main", key: lowMain.key, place: lowMain.place, tab: "main", text: `${W(`You can continue the story now (recommended level ${lowMain.rec}).`, `Możesz kontynuować historię już teraz (zalecany poziom: ${lowMain.rec}).`)} ${W("If you want to get stronger first, take a few jobs from a town's notice board.", "Jeśli wolisz najpierw nabrać sił, weź kilka zleceń z tablicy ogłoszeń w mieście.")}` };
    return { why: "board", tab: "jobs", text: W("Nothing on your list. Visit a town: the notice board, the inn and people in the districts have work for you.", "Nic nie masz na liście. Odwiedź miasto: tablica ogłoszeń, karczma i ludzie w dzielnicach mają dla ciebie robotę.") };
  }

  // ------------------------------------------------------------ drawing
  function stepList(x) {
    if (!x.steps || !x.steps.length) return "";
    return `<ol class="jq-steps">${x.steps.map((s) => `<li class="${s.done ? "dn" : s.cur ? "cu" : ""}"><span aria-hidden="true">${s.done ? "✓" : s.cur ? "▸" : "○"}</span> ${esc(s.t)}</li>`).join("")}${x.more ? `<li class="mo">${W(`+ ${x.more} more`, `+ jeszcze ${x.more}`)}</li>` : ""}</ol>`;
  }
  function card(S, x, ctx = {}) {
    const T = TYPE[x.kind] || TYPE.side, fc = x.fac ? FAC_COL[x.fac] || ["#7a3a32", "#e0b0a0"] : null;
    const isJob = x.kind === "jobs", tracked = x.track && x.track.on, done = ctx.done;
    const banner = `<div class="jq-ban"><span class="jq-bi" aria-hidden="true">${gi(T.icon)}</span>${esc(W(...T.banner))}${x.fac ? ` · ${esc(facName(x.fac))}` : ""}${x.offer ? ` · ${esc(W("on offer", "do wzięcia"))}` : ""}${x.ready ? `<b class="jq-rdy">${esc(W("Ready to hand in", "Gotowe do oddania"))}</b>` : ""}</div>`;
    const head = `<div class="jq-head">${x.icon || ""}<div class="jq-t"><h3>${esc(x.title)}${tracked ? ` <span class="qstar" title="${esc(W("Tracked", "Śledzone"))}">★</span>` : ""}${x.isNew ? ` <b class="tknewtag">${esc(W("New", "Nowe"))}</b>` : ""}</h3>${x.giver || x.from ? `<small>${esc(x.giver)}${x.from && x.from !== x.giver ? ` · ${esc(PN(x.from))}` : ""}</small>` : ""}</div></div>`;
    if (done) return `<div class="qcard jq jq-${x.kind} jq-done"${x.qid ? ` id="q-${esc(x.qid)}"` : ""}${fc ? ` style="--fc:${fc[0]};--fl:${fc[1]}"` : ""}>${banner}${head}</div>`;
    const placeName = x.place ? PN(x.place) : "";
    const nextLine = `<p class="jq-next"><b>${esc(W("Next", "Dalej"))}:</b> ${esc(x.next)}${x.who ? esc(x.who) : ""}</p>`;
    const meta = `<div class="jq-meta">${x.reward ? `<span class="jq-rew"><b>${esc(W("Reward", "Nagroda"))}:</b> ${esc(x.reward)}</span>` : ""}${x.far ? `<span class="jq-far">${gi("compass")} ${distLine(S, x.far, x.place)}${placeName && !x.far.here ? ` · ${esc(placeName)}` : ""}</span>` : ""}${x.low ? `<span class="jq-low">${esc(W(`Recommended level ${x.rec}`, `Zalecany poziom ${x.rec}`))}</span>` : ""}${x.prog ? `<span class="tkprog"><span class="tkbar"><i style="width:${Math.round(100 * Math.min(1, x.prog.have / Math.max(1, x.prog.need)))}%"></i></span><b>${x.prog.have}/${x.prog.need}</b></span>` : ""}</div>`;
    const main = [];
    if (x.act && x.tkey) main.push(`<button class="btn pri" data-act="taskact" data-id="${esc(x.tkey)}">${esc(x.act.label)}</button>`);
    if (x.talk && x.qid) main.push(`<button class="btn pri" data-act="qtalk" data-id="${esc(x.qid)}">${esc(x.talk.label)}</button>`);
    if (x.place && !x.here && placeOf(x.place)) main.push(`<button class="btn ${main.length ? "" : "pri"}" data-act="jway" data-place="${esc(x.place)}" data-k="${esc(x.qid ? x.qid : (TKP() + x.tkey))}">${gi("map")} ${esc(W("Show the way", "Pokaż drogę"))}</button>`);
    if (x.track) main.push(`<button class="btn jq-trk ${tracked ? "on" : ""}" data-act="${x.track.act}" data-id="${esc(x.track.id)}" aria-pressed="${!!tracked}" title="${esc(W("Track: the compass and the map follow it", "Śledź: kompas i mapa prowadzą do celu"))}">${tracked ? "★" : "☆"} ${esc(tracked ? W("Tracked", "Śledzone") : W("Track", "Śledź"))}</button>`);
    const extra = [
      x.place && !x.here && placeOf(x.place) ? `<button class="btn sm" data-act="go" data-place="${esc(x.place)}">${esc(W("Travel there", "Wyrusz tam"))}</button>` : "",
      x.place && placeOf(x.place) ? `<button class="btn sm" data-act="qmap" data-place="${esc(x.place)}">${esc(W("Show on map", "Pokaż na mapie"))}</button>` : "",
      x.abandon && x.tkey ? `<button class="btn sm tkdrop ${ctx.confirm === x.tkey ? "warn" : ""}" data-act="taskdrop" data-id="${esc(x.tkey)}">${esc(ctx.confirm === x.tkey ? W("Tap again to give it up", "Dotknij znowu, żeby porzucić") : W("Abandon", "Porzuć"))}</button>` : "",
    ].join("");
    const open = ctx.openKeys && ctx.openKeys.has(x.key);
    const details = `<details class="jq-more" data-k="${esc(x.key)}"${open ? " open" : ""}><summary>${esc(W("Details: steps, story so far", "Szczegóły: kroki, dotąd"))}</summary>
      ${x.recap ? `<p class="jq-sofar"><b>${esc(W("So far", "Dotąd"))}:</b> ${esc(x.recap)}</p>` : ""}${stepList(x)}
      ${extra ? `<div class="qbtns">${extra}</div>` : ""}</details>`;
    const id = x.qid ? `q-${x.qid}` : `task-${String(x.tkey).replace(/[^\w-]/g, "_")}`;
    return `<article class="qcard jq jq-${x.kind}${tracked ? " tracked" : ""}${x.ready ? " jq-ready" : ""}${isJob ? " jq-note" : ""}" id="${esc(id)}"${fc ? ` style="--fc:${fc[0]};--fl:${fc[1]}"` : ""}>
      ${banner}<div class="jq-body">${x.place ? miniMap(S, ctx.pos, x.place) : ""}${head}${nextLine}${meta}</div>
      <div class="jq-btns">${main.join("")}</div>${details}</article>`;
  }
  const TKP = () => (typeof NPCTASKS !== "undefined" && NPCTASKS.TK) || "task:";
  const EMPTY = {
    main: ["The main story hasn't found you yet. Explore, and keep an eye on your pack: it starts with a letter or someone who needs you.", "Główna historia jeszcze cię nie znalazła. Zwiedzaj i zaglądaj do plecaka: zaczyna się od listu albo kogoś, kto cię potrzebuje."],
    side: ["No side quests yet. Talk to people in towns (the ✦ button), listen at the inn, and check who has a quest for you below.", "Na razie brak zadań pobocznych. Rozmawiaj z ludźmi w miastach (przycisk ✦), słuchaj w karczmie i sprawdź niżej, kto ma dla ciebie zadanie."],
    jobs: ["No jobs yet. In any town open Area → Notice board, the hunters' lodge or the districts. Take as many as you like: the one who gave you a job pays when you bring it back.", "Na razie brak zleceń. W każdym mieście otwórz Okolica → Tablica ogłoszeń, chatę myśliwych albo dzielnice. Bierz, ile chcesz: kto dał zlecenie, ten płaci, gdy wrócisz."],
    fac: ["You haven't joined a faction yet. Guilds and orders have halls in the big cities; their quests show here in their colours.", "Nie należysz jeszcze do żadnej frakcji. Gildie i zakony mają siedziby w dużych miastach; ich zadania pojawią się tu w ich barwach."],
    done: ["Nothing finished yet. Finished quests and jobs land here.", "Na razie nic nie ukończono. Tu trafiają ukończone zadania i zlecenia."],
  };
  const empty = (tab) => `<div class="jq-empty"><span aria-hidden="true">${gi(TYPE[tab].icon)}</span><p>${esc(W(...EMPTY[tab]))}</p></div>`;
  const HINT_KEY = "jhint";
  const hintShown = (S) => !!(S && S.ux && S.ux[HINT_KEY]);
  function hint(S) {
    if (hintShown(S)) return "";
    const pc = typeof matchMedia === "function" && safe(() => matchMedia("(pointer:fine)").matches, false);
    return `<div class="jq-hint" role="note"><b>${esc(W("How the Journal works", "Jak działa Dziennik"))}</b>
      <p>${esc(W("Gold frame = the main story. Parchment = side quests. Pinned notes = jobs (paid when you go back to whoever gave them). Coloured = your factions.", "Złota rama = główna historia. Pergamin = zadania poboczne. Przypięte kartki = zlecenia (płatne, gdy wrócisz do zleceniodawcy). Kolorowe = twoje frakcje."))}</p>
      <p>${esc(W("Every card says what to do next. Tap Show the way, or ask “What should I do now?” when you're not sure.", "Każda karta mówi, co zrobić dalej. Dotknij Pokaż drogę albo zapytaj „Co mam teraz robić?”, gdy nie wiesz."))}${pc ? ` ${esc(W("Keys 1–5 switch tabs.", "Klawisze 1–5 zmieniają zakładki."))}` : ""}</p>
      <button class="btn sm pri" data-act="jhint">${esc(W("Got it", "Rozumiem"))}</button></div>`;
  }
  function seg(tab, counts, ready) {
    return `<div class="seg jseg jq-tabs" role="tablist" aria-label="${esc(W("Journal", "Dziennik"))}">${TABS.map((k, i) => `<button class="jq-tab jq-t-${k} ${tab === k ? "on" : ""}" data-act="jtab" data-id="${k}" role="tab" aria-selected="${tab === k}" title="${i + 1}"><span class="jq-ti" aria-hidden="true">${gi(TYPE[k].icon)}</span>${esc(W(...TYPE[k].tab))}${counts[k] ? ` <b class="jbadge${k === "jobs" && ready ? " rdy" : ""}">${counts[k]}</b>` : ""}</button>`).join("")}</div>`;
  }
  let lastWhat = null, showWhat = false;
  /* which Details are open survives a redraw */
  const OPEN = new Set();
  if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("toggle", (e) => {
    const d = e.target; if (!d || !d.matches || !d.matches("details.jq-more")) return;
    if (d.open) OPEN.add(d.dataset.k); else OPEN.delete(d.dataset.k);
  }, true);
  /* the whole Journal panel. ctx: { pos, isTracked(id), confirm, openKeys, extras: { main, side, jobs, fac, done } (html), doneQuests: html } */
  function panel(S, tab0, ctx = {}) {
    const tab = norm(tab0);
    const list = entries(S, ctx);
    const counts = {}; for (const k of TABS) counts[k] = list.filter((x) => x.kind === k && !x.info && !x.offer).length;
    const doneN = Object.values(S.quests || {}).filter((v) => v && v.done).length + (S.taskLog || []).filter((x) => x.how === "done").length;
    counts.done = 0;   // no badge on Done (it only grows)
    const ready = list.filter((x) => x.ready).length;
    if (!ctx.openKeys) ctx = { ...ctx, openKeys: OPEN };
    const w = (ctx.showWhat ?? showWhat) ? whatNow(S, list, ctx) : null;
    lastWhat = w;
    const whatBox = w ? `<div class="jq-what" role="status"><p>${esc(w.text)}</p><div class="qbtns">${w.place && placeOf(w.place) && S.location !== w.place ? `<button class="btn sm pri" data-act="jway" data-place="${esc(w.place)}" data-k="${esc(w.key && w.key.startsWith("q:") ? w.key.slice(2) : w.key ? TKP() + w.key.slice(2) : "")}">${gi("map")} ${esc(W("Show the way", "Pokaż drogę"))}</button>` : ""}${w.tab && w.tab !== tab ? `<button class="btn sm" data-act="jtab" data-id="${w.tab}">${esc(W("Open it", "Otwórz"))}</button>` : ""}<button class="btn sm" data-act="jwhat" data-id="0">${esc(W("Close", "Zamknij"))}</button></div></div>` : "";
    const top = `<button class="btn jq-whatb" data-act="jwhat" data-id="1" aria-expanded="${!!w}">${gi("compass")} ${esc(W("What should I do now?", "Co mam teraz robić?"))}</button>${whatBox}`;
    let body = "";
    if (tab === "done") {
      body = (ctx.doneQuests || "") + (ctx.extras && ctx.extras.done || "");
      if (!body.trim()) body = empty("done");
    } else {
      const L = byTab(list, tab);
      if (tab === "fac") {
        const groups = new Map(); for (const x of L) { const g = x.fac || "other"; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(x); }
        body = [...groups].map(([g, xs]) => `<h3 class="qcat jq-fh" style="--fc:${(FAC_COL[g] || ["#7a3a32"])[0]}">${esc(g === "other" ? W("Other", "Inne") : facName(g))}</h3>${xs.filter((x) => !x.info).map((x) => card(S, x, ctx)).join("")}${xs.filter((x) => x.info).map((x) => `<p class="sub jq-rank">${gi("flag")} ${esc(x.title)} · ${esc(x.next)}${x.giver ? ` (${esc(x.giver)})` : ""}</p>`).join("")}`).join("");
      } else body = L.map((x) => card(S, x, ctx)).join("");
      const ex = ctx.extras && ctx.extras[tab] || "";
      if (!L.length && !ex.trim()) body = empty(tab);
      else if (!L.length) body = empty(tab) + ex;
      else body += ex;
      if (tab === "jobs" && L.length) body = `<p class="sub jq-rule">${esc(W("Take as many jobs as you like, they never run out. Whoever gave you a job pays when you bring it back to them.", "Bierz tyle zleceń, ile chcesz — nie przepadają. Kto dał zlecenie, ten płaci, gdy do niego wrócisz."))}</p>` + body;
    }
    void doneN;
    return `<div class="panel journal jq-j" id="j-quests">${seg(tab, counts, ready)}${hint(S)}${top}<div class="jq-list" role="tabpanel">${body}</div></div>`;
  }
  /* finished quests, small cards */
  function doneCard(S, title, sub, kind, icon, fac, qid) {
    return card(S, { key: "d:" + title, qid, kind: kind || "side", fac, title, giver: sub || "", icon: icon || "" }, { done: true });
  }
  /* keys 1–5 switch tabs on PC while the Journal is open */
  let keysOn = false;
  function keys(onTab) {
    if (keysOn || typeof document === "undefined") return; keysOn = true;
    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !/^[1-5]$/.test(e.key)) return;
      const t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      if (!document.querySelector("#side #j-quests.jq-j") || document.querySelector("#modal.show, #tbf")) return;
      e.preventDefault(); onTab(TABS[+e.key - 1]);
    });
  }
  return { TABS, TYPE, FAC_COL, questKind, taskKind, entries, sortTab, byTab, norm, whatNow, tired, card, panel, doneCard, miniMap, far, keys, hint, HINT_KEY, get lastWhat() { return lastWhat; }, get showWhat() { return showWhat; }, set showWhat(v) { showWhat = !!v; } };
})();
if (typeof module !== "undefined") module.exports = JOURNAL2;
