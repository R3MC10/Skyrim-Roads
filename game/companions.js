/* companions.js: deep companions for the new campaign (hidden behind CAMPAIGN2.on). [OURS]
   Survey (v2-5, 29-31, 73-76): many unique companions with their own personal sagas (family, revenge, love, redemption)
   that unlock a unique ability and unique gear; ONE at a time like Skyrim; found in quests, hidden in the world, rescued,
   or rivals first; they banter, interject in talks, and in co-op every player brings one and the companions talk to
   each other.
   Built ON the follower system, not beside it: each companion becomes a normal follower (TOWNS.FOLLOWERS row, FOL2 kit,
   levels, archetype perks, backpack and errands, knocked down never killed) and a normal bond (followerbonds.js:
   likes/hates, loyalty, road/town lines, signature move). This file adds what's new: recruitment, sagas, richer banter,
   interjections (dialogue2.js), cross-player banter and the Journal entries. Data lives in compdata.js.
   State per save (CAMPAIGN2.md §15.3): S.companions = { met: { id: { approval (before they join; then the follower's
   loyalty), saga: { st, t0, done }, keepsake, rec (joined once), bt (banter time) } }, active: id | null }.
   Content can use COMPANIONS.def(id, spec) with the bible's shape; it is converted to compdata.js's shape. */
const COMPANIONS = (() => {
  const HOME = "_nc2";                  // their follower row's "town": no hire board ever lists them
  const BANTER_GAP = 90;                // real seconds between two extra lines
  const CROSS_BUCKET = 240;             // co-op: one chance for the companions to talk every 4 minutes
  const D_ = () => (typeof COMPDATA !== "undefined" ? COMPDATA : { LIST: [], BY: {} });
  const on = (S) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S);
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "pl" : "en"; } catch (e) { return "en"; } };
  const L = (x) => (x == null ? "" : typeof x === "string" ? x : lang() === "pl" ? FINPL(x.pl ?? x.en ?? "") : x.en ?? "");   // [nc-pl] Polish gets the heroine forms (-łaś, {g:…|…})
  const FINPL = ((s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } });
  const EN = (x) => (x == null ? "" : typeof x === "string" ? x : x.en ?? "");
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const now = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const real = () => Date.now() / 1000;
  const comp = (id) => D_().BY[id] || null;
  const isComp = (id) => !!comp(id);
  const st = (S, id) => { const c = (S.companions = S.companions || { met: {}, active: null }); c.met = c.met || {}; return (c.met[id] = c.met[id] || { approval: 40, saga: null, keepsake: false, rec: 0, bt: 0 }); };
  const slug = (x) => String(x || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  const T = (x) => { try { if (lang() === "pl" && typeof I18N !== "undefined" && I18N.tr) { const r = I18N.tr(String(x)); if (r != null) return r; } } catch (e) { /* English */ } return x; };
  const F = (tpl, ...a) => T(tpl).replace(/\{(\d)\}/g, (m, i) => (a[+i] ?? ""));
  let curS = null, mates = [];          // last state seen (for the signature getter), teammates' cards (co-op banter)

  // ---- install: turn each companion into a normal follower + bond, register gear, Polish, talks, art
  let done = false;
  function install() {
    if (done) return; done = true;
    const pl = {};
    const pair = (x) => { if (x && typeof x === "object" && x.en && x.pl) pl[x.en] = x.pl; return EN(x); };
    for (const c of D_().LIST) installOne(c, pl, pair);
    Object.assign(pl, { "{0} waits in {1}.": "{0} czeka w: {1}.", "{0} waits in {1}": "{0} czeka w: {1}", "Go to {0} to travel together again.": "Idź do: {0}, żeby znów ruszyć razem.",
      "Travel together": "Ruszajcie razem", "{0} goes back to {1}. Find them there when you want to travel together again.": "{0} wraca do: {1}. Czeka tam, aż zechcesz znów ruszyć razem." });
    try { if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, pl); } catch (e) { /* English only */ }
    hookGame();
    if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.interject(interjections);
    if (typeof NPCTASKS !== "undefined") NPCTASKS.register("nc2comps", tasks);
  }
  /* the companion's row in the followers table: only while the new campaign is on */
  function addRow(c) { if (typeof TOWNS !== "undefined" && !TOWNS.FOLLOWERS[c.id]) TOWNS.FOLLOWERS[c.id] = [EN(c.name), HOME, 0, c.hp || 140, c.dmg || 11, EN(c.personality), undefined, "nc2"]; }
  /* [testleak] the three test samples (testsamples.js) shipped by mistake for a while: a hero who took one along lets them go */
  const GONE = /^nc_(veteran|bard|rival)$/;
  function dropGone(S) {
    if (!S || !S.follower || !GONE.test(S.follower.id || "") || comp(S.follower.id)) return;
    S.follower = null; if (S.companions && GONE.test(S.companions.active || "")) S.companions.active = null;
  }
  function rowsOn(S) { dropGone(S); if (on(S)) for (const c of D_().LIST) addRow(c); }
  function installOne(c, pl, pair) {
    {
      pair(c.name); pair(c.personality);
      if (on()) addRow(c);   // [nc-wipe] with the campaign off, they never join the followers table (rowsOn adds them later if it turns on)
      if (typeof NPCART !== "undefined" && NPCART.FOLLOWER_LOOK && !NPCART.FOLLOWER_LOOK[c.id]) {   // [nc-final] follower portraits: their own race, sex and kit, not the default Nord
        const a = c.arch || "warrior", role = /mage|wizard|caster|scholar/.test(a) ? "wizard" : /ranger|archer|hunter|thief|rogue|scout/.test(a) ? "ranger" : /healer|priest/.test(a) ? "priest" : "warrior";
        NPCART.FOLLOWER_LOOK[c.id] = [c.race || "nord", c.sex === "f" ? "f" : "m", role, role === "warrior" ? "steel" : undefined];
      }
      if (typeof FOL2 !== "undefined" && FOL2.INFO && !FOL2.INFO[c.id]) FOL2.INFO[c.id] = [c.arch || "warrior", c.cap || 50, c.race || "nord", (c.kit || []).filter((k) => typeof D === "undefined" || D.ITEMS[k])];
      if (typeof BONDS !== "undefined" && BONDS.P && !BONDS.P[c.id]) {
        const b = c.banter || {};
        const p = { likes: c.likes || {}, hates: c.hates || {}, yes: (c.yes || []).map(pair), no: (c.no || []).map(pair),
          road: [...(b.road || []), ...(c.humour || [])].map(pair), town: (b.town || []).map(pair) };
        /* the signature move follows the saga: followerbonds reads q[8] once bond.sig is set (only when the saga is done) */
        Object.defineProperty(p, "q", { get: () => (curS && sagaDone(curS, c.id) && c.saga?.ability?.type ? [EN(c.saga.title), "", "", "", "", "", "", [], { ...c.saga.ability, name: EN(c.saga.ability.name), desc: EN(c.saga.ability.desc) }, c.saga.gear?.id || null] : null), enumerable: true });
        BONDS.P[c.id] = p;
      }
      if (c.saga?.gear && typeof D !== "undefined" && !D.ITEMS[c.saga.gear.id]) D.ITEMS[c.saga.gear.id] = { ...c.saga.gear.item, noTrade: true, desc: "A gift from a companion's saga." };
      if (c.saga?.gear?.item?.name) pair({ en: c.saga.gear.item.name, pl: c.saga.gear.item.pl || c.saga.gear.item.name });
      // every line once, so followerbonds' own T() and the screen swap find the Polish
      for (const k of ["short", "humour", "yes", "no"]) [].concat(c[k] || []).forEach(pair);
      for (const v of Object.values(c.banter || {})) {
        if (Array.isArray(v)) v.forEach(pair); else for (const w of Object.values(v || {})) [].concat(w).forEach(pair);
      }
      if (c.saga) { pair(c.saga.title); pair(c.saga.ability?.name); pair(c.saga.ability?.desc); for (const s of c.saga.stages) { pair(s.obj); pair(s.text); } }
      pair(c.recruit?.hint);
      talks(c);
      if (c.keepsake && typeof c.keepsake === "object" && typeof TRINKETS !== "undefined" && !(typeof D !== "undefined" && D.ITEMS[c.keepsake.id])) TRINKETS.define({ ...c.keepsake, name: EN(c.keepsake.name), desc: EN(c.keepsake.desc), cat: "keepsake", owner: c.id });
      if (c.keepsake && typeof c.keepsake === "object") { pair(c.keepsake.name); pair(c.keepsake.desc); }
      if (typeof ARTTODO !== "undefined") ARTTODO.add("comp-" + c.id, { size: "512×512", file: `comp-${c.id}.webp`, what: `Portrait of ${EN(c.name)}: ${EN(c.personality)}`, where: "companions.js (dialogue close-up, journal, chips)" });
    }
  }
  /* the bible's shape (CAMPAIGN2.md §15.3) -> ours. Anything already in our shape passes through. */
  function def(id, d) {
    const r = d.recruit || {};
    const how = r.how || (r.rivalFirst ? "rival" : r.rescue ? "rescue" : r.hidden ? "hidden" : r.quest ? "quest" : "hidden");
    const flag = r.quest || r.rescue || r.rivalFirst;
    const b = { ...(d.banter || {}) };
    if (b.places && !b.place) b.place = b.places;
    const pairs = {};
    for (const [o, list] of Object.entries(d.pairs || b.pairs || {})) pairs[o] = list.map((x) => (Array.isArray(x) ? x : [{ en: x.en, pl: x.pl }, x.reply && typeof x.reply === "object" ? x.reply : null]));
    const inter = Array.isArray(d.interject) ? d.interject : Object.entries(d.interject || {}).map(([talk, line]) => ({ talk, line }));
    let saga = d.saga;
    if (Array.isArray(saga)) saga = { title: d.sagaTitle || d.name, at: d.sagaAt || 0, stages: saga.map((q) => ({ kind: "flag", flag: q, obj: { en: q, pl: q }, text: { en: "", pl: "" } })), ability: d.ability, gear: d.gear || null };
    const c = { ...d, id, arch: d.arch || d.archetype || "warrior", humour: d.humour || b.jokes || [], banter: b, pairs, interject: inter, saga,
      recruit: { ...r, how, place: r.place || null, need: r.need || (flag ? { any: [{ flag }, { flag: "quest:" + flag }] } : null), dlg: r.dlg || `${id}_meet` } };
    D_().add(c);
    const pl = {};
    installOne(c, pl, (x) => { if (x && typeof x === "object" && x.en && x.pl) pl[x.en] = x.pl; return EN(x); });
    try { if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, pl); } catch (e) { /* English */ }
    return c;
  }

  // ---- generated talks (a companion that brings its own talk with the same id keeps it)
  const t = (en, pl) => ({ en, pl });
  function talks(c) {
    if (typeof DIALOGUE2 === "undefined") return;
    const who = { name: c.name, comp: c.id }, r = c.recruit || {}, id = r.dlg || `${c.id}_meet`;
    const humour = (c.humour || [])[0] || t("…", "…");
    const join = { text: t("Come with me.", "Chodź ze mną."), do: [{ recruit: c.id }], end: true };
    const later = { text: t("Not now.", "Nie teraz."), end: true };
    if (!DIALOGUE2.get(id)) {
      const opening = {
        quest: t("So you're the one people keep talking about. I've been waiting.", "Więc to o tobie wszyscy gadają. Czekałem na ciebie."),
        hidden: t("Oh! Someone actually found me out here.", "Och! Ktoś mnie tu naprawdę znalazł."),
        rescue: t("You... you got me out. I owe you my life.", "Ty... wyciągnąłeś mnie stąd. Zawdzięczam ci życie."),
        rival: t("You. Yes, you. Think you're tough? Prove it.", "Ty. Tak, ty. Myślisz, że jesteś twardy? Udowodnij."),
      }[r.how] || t("Hello.", "Witaj.");
      const nodes = { hello: { say: opening, opts: [] }, who: { say: c.personality, opts: [] }, joke: { say: humour, opts: [] } };
      if (r.how === "rival") {
        const sk = { warrior: "One-Handed", twohand: "Two-Handed", archer: "Archery", thief: "One-Handed", spellsword: "One-Handed" }[c.arch] || "One-Handed";
        nodes.hello.opts = [
          { text: t("Fine. Let's fight.", "Dobra. Walczmy."), check: { skill: sk, dc: 40, kind: "duel" }, ok: "won", fail: "lost" },
          { text: t("Who are you?", "Kim jesteś?"), go: "who" }, later];
        nodes.won = { say: t("...You hit hard. Fine. I'll walk with you, just to see how you do it.", "...Mocno bijesz. Dobra. Pójdę z tobą, żeby zobaczyć, jak to robisz."), do: [{ loyal: [c.id, -10] }], opts: [join] };
        nodes.lost = { say: t("Ha! Come back when you can lift a sword.", "Ha! Wróć, jak udźwigniesz miecz."), do: [{ flag: `${c.id}_lost` }], opts: [{ text: t("Again.", "Jeszcze raz."), go: "hello" }, later] };
        nodes.who.opts = [{ text: t("Fine. Let's fight.", "Dobra. Walczmy."), go: "hello" }, later];
      } else {
        nodes.hello.opts = [{ text: t("Who are you?", "Kim jesteś?"), go: "who" }, { text: t("Tell me something funny.", "Powiedz coś zabawnego."), go: "joke" }, join, later];
        nodes.who.opts = [join, { text: t("Tell me something funny.", "Powiedz coś zabawnego."), go: "joke" }, later];
        nodes.joke.opts = [join, later];
      }
      DIALOGUE2.register(id, { who, tags: ["meet", r.how], start: "hello", nodes });
    }
    for (const [i, s] of (c.saga?.stages || []).entries()) {
      if (s.kind !== "talk" || DIALOGUE2.get(s.dlg)) continue;
      DIALOGUE2.register(s.dlg, { who, party: true, tags: ["saga"], start: "a", nodes: {
        a: { say: s.text, opts: [{ text: t("I'm with you.", "Jestem z tobą."), do: [{ saga: [c.id, i + 1] }, { loyal: [c.id, 5] }], end: true }, { text: t("Give me a moment.", "Daj mi chwilę."), end: true }] } } });
    }
  }

  // ---- loyalty (the follower bond's number once they've joined; before that our own)
  function loyalty(S, id) { const f = S.folData?.[id]; return f && typeof f.loyal === "number" && st(S, id).rec ? f.loyal : st(S, id).approval; }
  function addLoyalty(S, id, d) {
    if (!id || !isComp(id)) return;
    const f = S.folData?.[id];
    if (f && st(S, id).rec) f.loyal = Math.max(0, Math.min(100, (f.loyal ?? 50) + d));
    else st(S, id).approval = Math.max(0, Math.min(100, st(S, id).approval + d));
  }

  // ---- recruitment
  function meetOk(S, c) {
    const r = c.recruit || {}, s = st(S, c.id);
    if (s.rec || !r.place || S.location !== r.place || S.trip || S.dungeon) return false;
    if ((r.how === "quest" || r.need) && typeof DIALOGUE2 !== "undefined" && !DIALOGUE2.cond(S, r.need)) return false;
    if (r.how === "rescue" && !(S.cleared && S.cleared[r.place])) return false;
    return true;
  }
  const meetable = (S) => (on(S) ? D_().LIST.filter((c) => meetOk(S, c)) : []);
  function recruit(S, id) {
    rowsOn(S);
    const c = comp(id); if (!c || !on(S)) return "";
    if (S.follower && S.follower.id === id) return F("{0} is already with you.", L(c.short));
    if (S.follower) { const n = typeof TOWNS !== "undefined" && TOWNS.FOLLOWERS[S.follower.id] ? TOWNS.FOLLOWERS[S.follower.id][0] : S.follower.id; return F("{0} is with you. Part ways with them first: only one companion at a time.", T(n)); }
    const s = st(S, id); s.rec = 1;
    const max = typeof TOWNS !== "undefined" ? TOWNS.followerMax(S, id) : c.hp || 140;
    S.follower = { id, hp: max, ts: now() };
    S.companions.active = id;
    try { if (typeof FOL2 !== "undefined") { const f = FOL2.st(S, id); if (f) f.loyal = s.approval; } if (typeof BONDS !== "undefined") { BONDS.bond(S, id); if (!S.bondSnap) S.bondSnap = BONDS.snap(S); } } catch (e) { /* plain follower */ }
    return F("{0} joins you.", L(c.name));
  }

  // ---- parted ways: a recruited companion waits in a town and can always come back (test_softlock.js)
  /* where they wait: their meeting place if it's a town or city, else the nearest town to it (Whiterun as a last resort) */
  function waitPlace(S, c) {
    if (typeof WORLD === "undefined") return null;
    const p = c.wait || c.recruit?.place, P = p && WORLD.places[p];
    const kind = P ? P[2] : null;
    if (P && (kind === "city" || kind === "town")) return p;
    let best = "Whiterun", bd = Infinity;
    if (P) for (const [n, q] of Object.entries(WORLD.places)) {
      if (q[2] !== "city" && q[2] !== "town") continue;
      if (WORLD.layerOf && WORLD.layerOf(q) !== WORLD.layerOf(P)) continue;
      const d = (q[0] - P[0]) ** 2 + (q[1] - P[1]) ** 2; if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  /* a companion you parted with: the town where they wait (null while they're with you or before you met) */
  function findable(S, id) {
    const c = comp(id), s = c && S && S.companions?.met?.[id];
    if (!c || !s || !s.rec || (S.follower && S.follower.id === id)) return null;
    return waitPlace(S, c);
  }
  /* parted companions waiting right where you stand */
  const waiting = (S) => (on(S) && S && !S.trip && !S.dungeon ? D_().LIST.filter((c) => findable(S, c.id) === S.location) : []);
  function rejoin(S, id) {
    const c = comp(id), p = findable(S, id);
    if (!c || !p) return "";
    if (S.location !== p || S.trip || S.dungeon) return F("{0} waits in {1}.", L(c.short), T(p));
    return recruit(S, id);
  }

  // ---- sagas
  const sagaDone = (S, id) => !!st(S, id).saga?.done;
  function sagaState(S, id) {
    const c = comp(id), s = st(S, id); if (!c?.saga) return { k: "none" };
    if (s.saga?.done) return { k: "done" };
    if (s.saga) return { k: "on", i: s.saga.st, stage: c.saga.stages[s.saga.st] };
    return s.rec && loyalty(S, id) >= c.saga.at ? { k: "open" } : { k: "locked", need: c.saga.at };
  }
  function sagaStart(S, id) {
    const c = comp(id), s = st(S, id); if (!c?.saga || s.saga) return "";
    s.saga = { st: 0, t0: now() };
    if (typeof G !== "undefined" && G.note) G.note(S, " " + F("New quest: {0}.", L(c.saga.title)));
    return F("New quest: {0}.", L(c.saga.title));
  }
  function sagaStep(S, id, to) {
    const c = comp(id), s = st(S, id); if (!c?.saga) return "";
    if (!s.saga) sagaStart(S, id);
    if (s.saga.done) return "";
    const cur = c.saga.stages[s.saga.st];   // a talk stage that "sets" its own index means: this talk is done (test_softlock.js)
    s.saga.st = to === "next" || (+to === s.saga.st && cur && cur.kind === "talk") ? s.saga.st + 1 : Math.max(s.saga.st, +to);
    s.saga.t0 = now();
    if (s.saga.st >= c.saga.stages.length) return finish(S, c);
    return "";
  }
  function finish(S, c) {
    const s = st(S, c.id); s.saga.done = 1;
    curS = S;
    try {
      const f = typeof FOL2 !== "undefined" ? FOL2.st(S, c.id) : null;
      if (f) { f.bond = f.bond || { log: [] }; f.bond.sig = true; f.bond.q = { done: true, stage: 3, t: now() }; f.loyal = Math.min(100, (f.loyal ?? 50) + 10); }
    } catch (e) { /* the move waits for the bond */ }
    const kid = typeof c.keepsake === "string" ? c.keepsake : c.keepsake?.id;
    if (c.keepsake && typeof c.keepsake === "object" && typeof TRINKETS !== "undefined" && typeof D !== "undefined" && !D.ITEMS[kid]) TRINKETS.define({ ...c.keepsake, name: EN(c.keepsake.name), desc: EN(c.keepsake.desc), cat: "keepsake", owner: c.id });
    if (kid && typeof G !== "undefined" && G.give && typeof D !== "undefined" && D.ITEMS[kid]) { G.give(S, kid, 1); s.keepsake = true; }
    const gid = c.saga.gear?.id;
    if (gid && typeof G !== "undefined" && G.give && typeof D !== "undefined" && D.ITEMS[gid]) G.give(S, gid, 1);
    const msg = F("{0} complete. {1} learned {2}", L(c.saga.title), L(c.short), L(c.saga.ability?.name)) + (gid || s.keepsake ? " " + F("and gave you {0}.", [gid, s.keepsake && kid].filter(Boolean).map((x) => T(D.ITEMS[x]?.name || x)).join(", ")) : ".");
    if (typeof G !== "undefined" && G.note) G.note(S, " " + msg);
    return msg;
  }
  /* stages that finish by themselves: being there, a cleared dungeon, loyalty */
  function sagaTick(S) {
    const id = S.follower?.id; if (!isComp(id) || !on(S)) return "";
    const c = comp(id), ss = sagaState(S, id);
    if (ss.k === "open") return sagaStart(S, id);
    if (ss.k !== "on") return "";
    const g = ss.stage, s = st(S, id);
    const ok = (g.kind === "go" && S.location === g.place && !S.trip) ||
      (g.kind === "clear" && S.cleared && (S.cleared[g.place] || 0) >= (s.saga.t0 || 0)) ||
      (g.kind === "loyal" && loyalty(S, id) >= (g.n || c.saga.at)) ||
      (g.kind === "flag" && !!(S.nc2f && (S.nc2f[g.flag] || S.nc2f["quest:" + g.flag])));
    return ok ? sagaStep(S, id, "next") || F("{0}: {1}", L(c.short), L(g.text)) : "";
  }

  // ---- banter (on top of followerbonds' road/town lines; every line goes through its say(): log, bubble, note)
  const FAM = [["undead", /draugr|skeleton|ghost|wraith|lich|dead/i], ["troll", /troll/i], ["bandit", /bandit|outlaw|thug/i], ["dragon", /dragon/i],
    ["vampire", /vampire/i], ["spriggan", /spriggan/i], ["falmer", /falmer|chaurus/i], ["dwemer", /dwarven|centurion|sphere|dwemer/i],
    ["forsworn", /forsworn|hagraven|briarheart/i], ["demon", /demon|daedr|dremora|atronach/i], ["beast", /wolf|bear|sabre|cat|spider|skeever|mudcrab|horker|mammoth/i]];
  const family = (name) => (FAM.find(([, re]) => re.test(name || "")) || [null])[0];
  function pick(S, c, pool, key) {
    if (!pool?.length) return null;
    return pool[hash(`${S.name}|${c.id}|${key}|${Math.floor(real() / 60)}`) % pool.length];
  }
  function say(S, line, k = "say", force = false) {
    const id = S.follower?.id, c = comp(id); if (!c || !line || !on(S)) return "";
    const s = st(S, id);
    if (!force && real() - (s.bt || 0) < BANTER_GAP) return "";
    s.bt = real();
    const text = EN(line);   // followerbonds translates through I18N (the Polish was added at install)
    try { if (typeof BONDS !== "undefined" && BONDS.say) return BONDS.say(S, text, { k }); } catch (e) { /* fall back */ }
    const out = `${L(c.short)}: "${L(line)}"`; if (typeof G !== "undefined" && G.note) G.note(S, " " + out); return out;
  }
  function event(S, kind, data = {}) {
    const c = comp(S.follower?.id); if (!c || !on(S)) return "";
    curS = S;
    const b = c.banter || {};
    let pool = null;
    if (kind === "fight") {
      if (!data.won) pool = b.lose;
      else { const fam = family(data.name); pool = (fam && b.kill?.[fam]) || b.win; if (data.loot && b.loot && hash(String(data.name)) % 2) pool = b.loot; }
    } else if (kind === "place") pool = b.place?.[data.place] || Object.entries(b.place || {}).find(([k]) => slug(k) === slug(data.place))?.[1] || null;
    else if (kind === "weather") pool = b.weather?.[data.wx] || null;
    else if (kind === "inn") pool = b.inn; else if (kind === "camp") pool = b.camp; else if (kind === "gold") pool = b.gold;
    else if (kind === "choice") { for (const tg of data.tags || []) if (b.choice?.[tg]) { pool = b.choice[tg]; break; } }
    const line = pick(S, c, pool, kind + (data.place || data.wx || data.name || ""));
    return line ? say(S, line, kind, kind === "choice" || kind === "place") : "";
  }

  // ---- co-op: companions talk to each other. Pure and seeded, so every phone in the party shows the same exchange.
  function crossLine(ids, bucket) {
    const xs = [...new Set(ids.filter(isComp))].sort(); if (xs.length < 2) return null;
    const pairs = [];
    for (const a of xs) for (const bId of xs) if (a !== bId) for (const p of comp(a).pairs?.[bId] || []) pairs.push([a, bId, p]);
    if (!pairs.length) return null;
    const h = hash(xs.join(",") + "|" + bucket);
    if (h % 100 >= 35) return null;   // not every window
    const [a, bId, p] = pairs[(h >>> 8) % pairs.length];
    return { a, b: bId, line: p[0], reply: p[1] };
  }
  function crossTick(S, t = real()) {
    if (!on(S) || !isComp(S.follower?.id)) return "";
    const ids = [S.follower.id, ...mates.map((m) => m.fol).filter(Boolean)];
    const bucket = Math.floor(t / CROSS_BUCKET), s = st(S, S.follower.id);
    if (s.xb === bucket) return ""; s.xb = bucket;
    const x = crossLine(ids, bucket); if (!x) return "";
    const nm = (id) => L(comp(id).short);
    const text = `${nm(x.a)}: "${L(x.line)}"` + (x.reply ? ` — ${nm(x.b)}: "${L(x.reply)}"` : "");
    if (typeof G !== "undefined" && G.note) G.note(S, " " + text);
    return text;
  }

  // ---- interjections in dialogue2 talks
  function interjections(S, talk, node, sess) {
    const c = comp(S.follower?.id); if (!c || !on(S)) return [];
    const tags = new Set([...(talk.tags || []), ...(node.tags || [])]);
    sess.used = sess.used || {};
    for (const [i, x] of (c.interject || []).entries()) {
      if (sess.used[i]) continue;
      if ((x.talk && x.talk === talk.id) || (x.tags || []).some((g) => tags.has(g))) { sess.used[i] = 1; return [{ who: L(c.short), line: L(x.line), opt: x.opt || null }]; }
    }
    return [];
  }

  // ---- Journal: saga stages and leads to companions you haven't met
  function tasks(S) {
    if (!on(S)) return [];
    const out = [];
    for (const c of D_().LIST) {
      const s = st(S, c.id), ss = sagaState(S, c.id);
      if (ss.k === "on") out.push({ key: "nc2saga:" + c.id, title: L(c.saga.title), giver: L(c.name), objective: L(ss.stage.obj), text: L(ss.stage.text),
        place: ss.stage.place || null, prog: { have: ss.i, need: c.saga.stages.length }, reward: L(c.saga.ability?.name),
        act: ss.stage.kind === "talk" ? { label: T("Talk"), run: (S2) => (typeof DIALOGUE2 !== "undefined" ? DIALOGUE2.open(S2, ss.stage.dlg) : "") } : null });
      if (s.rec && findable(S, c.id)) { const p = findable(S, c.id);
        out.push({ key: "nc2wait:" + c.id, tab: "misc", title: F("{0} waits in {1}", L(c.short), T(p)), giver: L(c.name), objective: F("Go to {0} to travel together again.", T(p)), place: p,
          act: S.location === p && !S.trip && !S.dungeon && !S.follower ? { label: T("Travel together"), run: (S2) => rejoin(S2, c.id) } : null }); }
      if (ss.k !== "on" && !s.rec && c.recruit?.hint && (c.recruit.how !== "quest" || (typeof DIALOGUE2 !== "undefined" && DIALOGUE2.cond(S, c.recruit.need))))
        out.push({ key: "nc2lead:" + c.id, tab: "misc", title: F("Someone in {0}", T(c.recruit.place)), giver: "", objective: L(c.recruit.hint), place: c.recruit.place,
          act: meetOk(S, c) ? { label: T("Talk"), run: (S2) => (typeof DIALOGUE2 !== "undefined" ? DIALOGUE2.open(S2, c.recruit.dlg || `${c.id}_meet`) : "") } : null });
    }
    return out;
  }

  // ---- portrait (placeholder until the painted one lands: ARTTODO "comp-<id>")
  function portrait(id, size = 96) {
    const c = comp(id); if (!c) return "";
    /* [artkeep] the painted portrait once it lands (comp-<id>.webp); until then the game's own drawn NPC face in the
       companion's race, sex and fighting style (npcart.js), not a stand-in letter */
    try {
      if (typeof ARTTODO !== "undefined" && !ARTTODO.has("comp-" + id) && typeof ASSETS !== "undefined" && ASSETS.url("comp-" + id)) return `<img class="comp-pt" src="${ASSETS.url("comp-" + id)}" width="${size}" height="${size}" alt="${esc(L(c.name))}">`;
      if (typeof NPCART !== "undefined") {
        const role = { warrior: "warrior", twohand: "warrior", tank: "warrior", archer: "ranger", ranger: "ranger", thief: "thief", mage: "wizard", healer: "priest" }[c.arch] || "warrior";
        return `<span class="comp-pt">${NPCART.portrait({ name: L(c.name), race: c.race || "nord", sex: c.sex === "f" ? "f" : "m", role }, size)}</span>`;
      }
    } catch (e) { /* the drawn shield below */ }
    const h = hash(id), hue = h % 360, n = (L(c.short) || "?").charAt(0);
    return `<svg class="comp-pt" width="${size}" height="${size}" viewBox="0 0 100 100" aria-label="${esc(L(c.name))}"><defs><radialGradient id="cg${h}" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="hsl(${hue},35%,42%)"/><stop offset="1" stop-color="hsl(${hue},30%,14%)"/></radialGradient></defs>`
      + `<path d="M50 4 L92 18 L86 64 Q76 86 50 96 Q24 86 14 64 L8 18 Z" fill="url(#cg${h})" stroke="#c9b07a" stroke-width="3"/>`
      + `<circle cx="50" cy="40" r="15" fill="hsl(${hue},20%,70%)" opacity=".35"/><path d="M26 80 Q50 54 74 80" fill="hsl(${hue},20%,70%)" opacity=".3"/>`
      + `<text x="50" y="66" text-anchor="middle" font-family="serif" font-size="34" fill="#f1e4c0">${esc(n)}</text></svg>`;
  }

  // ---- "someone is here" chip (map/town): tap to talk
  function uiTick(S) {
    rowsOn(S);
    if (typeof document === "undefined") return;
    const m = meetable(S)[0] || waiting(S)[0];
    let el = document.getElementById("nc2meet");
    // [qa2] not over a fight, a mini-game or a window: tapping it mid-fight opened a talk on top of the fight
    const busy = (typeof TB !== "undefined" && TB.open) || !!document.querySelector("#tbf, #tbwatch, #craftgame, #smithgame, #lockpick, #pickgame, #modal .sheet, #sky");
    if (!m || busy || (typeof DIALOGUE2 !== "undefined" && DIALOGUE2.isOpen())) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement("button"); el.id = "nc2meet"; el.className = "nc2meet"; document.body.appendChild(el); el.addEventListener("click", () => { const c = comp(el.dataset.id); if (c && curS) { if (findable(curS, c.id)) { const m = rejoin(curS, c.id); if (m && typeof G !== "undefined" && G.note) G.note(curS, " " + m); } else DIALOGUE2.open(curS, c.recruit.dlg || `${c.id}_meet`); } el.remove(); }); }
    if (el.dataset.id !== m.id) { el.dataset.id = m.id; el.innerHTML = `${portrait(m.id, 34)}<span>${esc(F("Talk to {0}", L(m.name)))}</span>`; }
  }

  // ---- hooks into the game (same pattern as followerbonds.js: wrap, never rewrite)
  function hookGame() {
    /* parting ways: say where they'll wait (the old line said "heads home", and home is nowhere for them) */
    if (typeof TOWNS !== "undefined" && TOWNS.dismiss && !TOWNS.dismiss._nc2) {
      const dis0 = TOWNS.dismiss;
      TOWNS.dismiss = function (s, ...rest) {
        const id = s && s.follower && s.follower.id, c = isComp(id) && on(s) ? comp(id) : null;
        const r = dis0.call(this, s, ...rest);
        if (c) { s.companions = s.companions || { met: {}, active: null }; s.companions.active = null; return F("{0} goes back to {1}. Find them there when you want to travel together again.", L(c.short), T(waitPlace(s, c))); }
        return r;
      };
      TOWNS.dismiss._nc2 = true;
    }
    if (typeof G !== "undefined") {
      if (G.advance) {
        const adv0 = G.advance;
        G.advance = function (s, t, ...rest) {
          const out = adv0.call(this, s, t, ...rest);
          try {
            if (s && on(s)) {
              curS = s;
              if (isComp(s.follower?.id)) {
                if (out?.arrived) { event(s, "place", { place: out.arrived }); sagaTick(s); }
                else if (s.trip && typeof WEVENTS !== "undefined" && WEVENTS.weather) { const wx = WEVENTS.weather([s.x, s.y])?.id; if (wx && wx !== "clear") event(s, "weather", { wx: /snow|bliz/.test(wx) ? "snow" : /storm|thunder/.test(wx) ? "storm" : /fog|mist/.test(wx) ? "fog" : /rain/.test(wx) ? "rain" : wx }); }
              }
            }
          } catch (e) { /* never break travel */ }
          return out;
        };
      }
      if (G.eventChoice) {
        const ec0 = G.eventChoice;
        G.eventChoice = function (s, choice, ...rest) {
          const ev = s?.trip?.event, key = ev ? `${ev.id}:${choice}` : "";
          const r = ec0.call(this, s, choice, ...rest);
          try { const tags = typeof BONDS !== "undefined" ? BONDS.DEEDS?.[key] : null; if (tags && s && isComp(s.follower?.id)) { const l = event(s, "choice", { tags }); if (l && r && typeof r === "object") r.text = [r.text, l].filter(Boolean).join(" "); } } catch (e) { /* never break an event */ }
          return r;
        };
      }
    }
    if (typeof FOL2 !== "undefined" && FOL2.gain) {
      const gain0 = FOL2.gain;
      FOL2.gain = function (s, fight) {
        const msgs = gain0.call(this, s, fight) || [];
        try { if (s && fight && isComp(s.follower?.id)) { const l = event(s, "fight", { won: !!fight.won, name: fight.e?.name || "", loot: !!(fight.loot && fight.loot.length) }); if (l) msgs.push(" " + l); } } catch (e) { /* never break the result */ }
        return msgs;
      };
      if (FOL2.ally) { const ally0 = FOL2.ally; FOL2.ally = function (s, ...rest) { if (s) curS = s; return ally0.call(this, s, ...rest); }; }
    }
    if (typeof IMM !== "undefined" && IMM.tick) {
      const tick0 = IMM.tick;
      IMM.tick = function (s, ...rest) {
        const r = tick0.call(this, s, ...rest);
        try {
          if (s && on(s)) {
            curS = s; uiTick(s);
            if (isComp(s.follower?.id)) {
              sagaTick(s); crossTick(s);
              const kind = typeof WORLD !== "undefined" ? WORLD.places[s.location]?.[2] : null;
              if (!s.trip && !s.dungeon && (kind === "city" || kind === "town") && hash(String(Math.floor(real() / 120))) % 5 === 0) event(s, "inn");
            }
            if (typeof DIALOGUE2 !== "undefined") DIALOGUE2.watchCards(s, mates);
          }
        } catch (e) { /* idle */ }
        return r;
      };
    }
    if (typeof PARTY !== "undefined") {
      if (PARTY.companions) {
        const pc0 = PARTY.companions;
        PARTY.companions = function (s, party, cards, ...rest) {
          try { mates = party ? (cards || []).filter((c) => c.id !== s?.id && PARTY.isMember(party, c.id)) : []; } catch (e) { mates = []; }
          return pc0.call(this, s, party, cards, ...rest);
        };
      }
      if (PARTY.cardBits) {
        const cb0 = PARTY.cardBits;
        PARTY.cardBits = function (s, party, ...rest) {
          const r = cb0.call(this, s, party, ...rest) || {};
          try { if (s && on(s) && typeof DIALOGUE2 !== "undefined") { const d = DIALOGUE2.shareState(); if (d) r.dlg = d; } } catch (e) { /* card as before */ }
          return r;
        };
      }
    }
  }

  install();
  return { HOME, install, rowsOn, def, comp, isComp, st, loyalty, addLoyalty, meetable, meetOk, recruit, waitPlace, findable, waiting, rejoin, sagaState, sagaStart, sagaStep, sagaTick, sagaDone,
    event, say, family, crossLine, crossTick, interjections, tasks, portrait, uiTick, setMates: (m) => { mates = m || []; }, get curS() { return curS; }, set curS(v) { curS = v; } };
})();
if (typeof module !== "undefined") module.exports = COMPANIONS;
