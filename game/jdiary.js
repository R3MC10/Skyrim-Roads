/* jdiary.js: the journey diary. [OURS]
   While you travel, short hand-written notes appear on the map ("Snow on the pass, day 3."), and every note is kept in
   the Journal → Diary as a little book of your journeys, newest first.
   A note is written when you set out, when the weather turns, when the ground changes (forest, marsh, the mountains),
   when you cross into another hold, when night falls or the sun comes up on the road, after trouble on the road, and
   when you arrive. At most one quiet note every 20 seconds (setting out, trouble and arriving always get theirs), and at
   most 7 notes a journey, so the book stays short.
   Notes are kept as a kind + its values (place ids, weather id...), never as finished text: the diary reads in the
   language you play in now, with the places' names as they are shown.
     JDIARY.tick(S, now?)      watch the trip (called every couple of seconds by worldtab.js); returns the new note or null
     JDIARY.text(note)         one note as words (English or Polish)
     JDIARY.journeys(S)        notes grouped by journey, newest first: [{ key, from, to, notes: [...] }]
     JDIARY.panel(S)           the Journal → Diary section (HTML)
     JDIARY.onNote(fn)         fn(note, words) for every new note (worldtab.js pins it on the map for a few seconds)
   Saved in S.jdiary (at most 120 notes). */
const JDIARY = (() => {
  const MAX = 120, GAP = 20, PER_TRIP = 7;
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "pl" : "en"; } catch (e) { return "en"; } };
  const esc = (x) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
  const nowS = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const PN = (n) => safe(() => (typeof NAMES !== "undefined" && NAMES.place ? NAMES.place(n) : n), n);
  const HN = (h) => safe(() => (typeof NAMES !== "undefined" && NAMES.hold ? NAMES.hold(h) : h), h);
  const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

  /* the words: each kind has a few ways of saying it, [English, Polish] */
  const WX = {
    snow: [["Snow on the road", "Śnieg na drodze"], ["Snow coming down, soft and steady", "Pada śnieg, cicho i równo"]],
    snowPass: [["Snow on the pass", "Śnieg na przełęczy"], ["Snow on the high road", "Śnieg na górskim szlaku"]],
    blizzard: [["A blizzard. Can't see my own hand", "Zamieć. Nie widzę własnej ręki"], ["The wind screams and the snow goes sideways", "Wiatr wyje, śnieg leci poziomo"]],
    rain: [["Rain. Cloak soaked through", "Deszcz. Płaszcz przemókł na wylot"], ["Cold rain on the road", "Zimny deszcz na drodze"]],
    storm: [["Thunder over the hills", "Grzmi nad wzgórzami"], ["A storm rolls in", "Nadciąga burza"]],
    fog: [["Fog so thick the road vanishes", "Mgła tak gęsta, że droga znika"], ["Walking blind through the fog", "Idę na ślepo przez mgłę"]],
    cloudy: [["Grey sky, no sun", "Szare niebo, ani śladu słońca"]],
    clear: [["The sky clears", "Niebo się przejaśnia"], ["Sun at last", "Wreszcie słońce"]],
    ashstorm: [["Ash in the air, a scarf over my mouth", "Popiół w powietrzu, chusta na ustach"]],
  };
  const GROUND = {
    7: [["Into the woods", "Wchodzę w las"], ["Under the trees, birds all around", "Pod drzewami, wszędzie ptaki"]],
    8: [["Pine forest. The air smells of resin", "Las sosnowy. Pachnie żywicą"], ["Tall pines and quiet", "Wysokie sosny i cisza"]],
    9: [["Red and gold leaves underfoot", "Czerwone i złote liście pod stopami"]],
    10: [["Boots sinking in the marsh", "Buty grzęzną w bagnie"], ["Marsh and midges", "Bagna i komary"]],
    6: [["Open tundra, only wind", "Otwarta tundra, tylko wiatr"], ["Tundra as far as the eye can see", "Tundra po horyzont"]],
    11: [["Snowfields, white to the sky", "Śnieżne pola, biel aż po niebo"]],
    13: [["Rocky hills, slow going", "Skaliste wzgórza, idzie się powoli"]],
    14: [["The road climbs into the mountains", "Droga wspina się w góry"], ["Up among the peaks", "W górze, między szczytami"]],
    15: [["High peaks. Every breath is cold", "Wysokie szczyty. Każdy oddech mrozi"]],
    16: [["Grey ash wastes", "Szare popielne pustkowia"]],
    12: [["Steam and warm stones", "Para i ciepłe kamienie"]],
    5: [["Grassland, easy walking", "Łąki, idzie się lekko"]],
  };
  const T = {
    depart: [["Set out from {from} for {to}.", "Wyruszam w drogę: {from} → {to}."], ["Left {from}. {to} ahead.", "Za mną {from}. Przede mną {to}."]],
    departWild: [["Off to {to}.", "Ruszam w drogę. Cel: {to}."], ["Packed up and set off for {to}.", "Spakowane rzeczy. Cel: {to}."]],
    hold: [["Crossed into {hold}.", "Nowa kraina: {hold}."], ["{hold} now. Different air.", "Już {hold}. Inne powietrze."]],
    night: [["Night falls on the road.", "Na drodze zapada noc."], ["Dark now. Stars over {hold}.", "Już ciemno. Nad głową gwiazdy."]],
    dawn: [["First light on the road.", "Pierwsze światło na drodze."], ["The sun comes up over {hold}.", "Wschodzi słońce. {hold} budzi się."]],
    trouble: [["Trouble on the road. Still standing.", "Kłopoty na drodze. Wciąż stoję."], ["A fight by the road. Moving on.", "Walka przy drodze. Idę dalej."]],
    beast: [["Tracks by the road, then the beast itself.", "Ślady przy drodze, a potem sama bestia."]],
    arrive: [["Reached {to}.", "Jestem na miejscu: {to}."], ["{to} at last.", "Wreszcie {to}."]],
    arriveLong: [["Reached {to} after {days} days on the road.", "Na miejscu: {to}, po {days} dniach drogi."]],
    company: [["Not alone: {names} with me.", "Idą ze mną: {names}."]],
  };
  const DAY = ["day {n}", "dzień {n}"];

  const pick = (list, seed) => list[hash(seed) % list.length];
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
  /* one note as words, in the language you play in now */
  function text(n) {
    if (!n) return "";
    const L = lang() === "pl" ? 1 : 0, p = n.p || {}, seed = (n.trip || "") + n.k + (n.t || 0);
    const v = { from: p.from ? PN(p.from) : "", to: p.to ? PN(p.to) : "", hold: p.hold ? HN(p.hold) : "", days: p.days || 0, names: (p.names || []).join(", ") };
    const day = p.day > 1 ? `, ${fill(DAY[L], { n: p.day })}` : "";
    if (n.k === "wx") { const set = WX[p.wx === "snow" && p.high ? "snowPass" : p.wx] || WX.cloudy; return pick(set, seed)[L] + day + "."; }
    if (n.k === "ground") { const set = GROUND[p.g]; return set ? pick(set, seed)[L] + day + "." : ""; }
    const set = T[n.k]; if (!set) return "";
    return fill(pick(set, seed)[L], v);
  }
  /* when a note was written: in-game day and hour */
  function when(n) {
    const L = lang() === "pl" ? 1 : 0, h = Math.floor(n.h || 0), m = Math.round(((n.h || 0) % 1) * 60) % 60;
    return `${L ? "Dzień" : "Day"} ${n.d || 1}, ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  // ------------------------------------------------------------ watching the trip
  let watch = null, listeners = [];
  const onNote = (fn) => { if (typeof fn === "function") listeners.push(fn); };
  const tripKey = (tr) => (tr ? `${tr.origin || ""}>${tr.destName || ""}@${(tr.start || []).map((x) => Math.round(x * 1e4)).join(",")}` : null);
  const clockOf = (t) => safe(() => G.clock(t), { day: 1, hour: 12 });
  const nightAt = (t) => safe(() => G.isNight(t), false);
  const posOf = (S) => (S && S.x != null ? [S.x, S.y] : null);
  const holdAt = (pos) => safe(() => (pos ? G.holdAt(pos) : null), null);
  const groundAt = (pos) => safe(() => (pos ? Terrain.typeAtPos(pos) : -1), -1);
  const wxAt = (pos, t) => safe(() => (pos ? WEVENTS.weather(pos, t).id : "clear"), "clear");
  const HIGH = new Set([14, 15]);
  const BAD = new Set(["snow", "blizzard", "rain", "storm", "fog", "ashstorm"]);

  function add(S, k, p, t, trip, force) {
    if (!S) return null;
    if (!Array.isArray(S.jdiary)) S.jdiary = [];
    const c = clockOf(t), n = { k, p: p || {}, t: Math.round(t), d: c.day, h: +c.hour.toFixed(2), trip: trip || "" };
    if (!force) {
      const last = S.jdiary[S.jdiary.length - 1];
      if (last && t - last.t < GAP) return null;
      if (trip && S.jdiary.filter((x) => x.trip === trip).length >= PER_TRIP) return null;
    }
    if (!text(n)) return null;
    S.jdiary.push(n);
    if (S.jdiary.length > MAX) S.jdiary.splice(0, S.jdiary.length - MAX);
    for (const fn of listeners) { try { fn(n, text(n)); } catch (e) { /* a listener never stops the diary */ } }
    return n;
  }
  /* look at the trip; write a note when something worth noting happened. Cheap: a few lookups at your position. */
  function tick(S, t = nowS()) {
    if (!S || S.dungeon) return null;
    const tr = S.trip && !S.trip.boat ? S.trip : null, key = tripKey(tr), pos = posOf(S);
    if (!watch || watch.id !== S.id) watch = { id: S.id, key: null, dest: null };
    let out = null;
    if (key && watch.key !== key) {   // a new journey
      const c = clockOf(t);
      watch = { id: S.id, key, dest: tr.destName, startDay: c.day, hold: holdAt(pos), ground: groundAt(pos), wx: wxAt(pos, t), night: nightAt(t), fight: false, company: false };
      const already = (S.jdiary || []).some((x) => x.trip === key);
      if (!already) {
        const from = tr.origin && typeof WORLD !== "undefined" && WORLD.places[tr.origin] ? tr.origin : null;
        out = add(S, from ? "depart" : "departWild", { from, to: tr.destName }, t, key, true);
      }
      return out;
    }
    if (!key && watch.key) {   // the journey ended: arrived, or turned back / stopped in the wilds
      const dest = watch.dest, k0 = watch.key, startDay = watch.startDay;
      watch = { id: S.id, key: null, dest: null };
      if (S.location && dest && S.location === dest) {
        const days = clockOf(t).day - (startDay || clockOf(t).day) + 1;
        return add(S, days >= 2 ? "arriveLong" : "arrive", { to: dest, days }, t, k0, true);
      }
      return null;
    }
    if (!key || !pos) return null;
    const day = clockOf(t).day - (watch.startDay || clockOf(t).day) + 1;
    if (tr.status === "encounter" && !watch.fight) {
      watch.fight = true;
      return add(S, tr.encounter && tr.encounter.prey ? "beast" : "trouble", {}, t, key, true);
    }
    if (tr.status === "travel") watch.fight = false;
    // the weather turns (into something worth a line, or clears after a bad spell)
    const wx = wxAt(pos, t);
    if (wx !== watch.wx) {
      const was = watch.wx; watch.wx = wx;
      if (BAD.has(wx) || (wx === "clear" && BAD.has(was))) { out = add(S, "wx", { wx, high: HIGH.has(groundAt(pos)), day }, t, key); if (out) return out; }
    }
    // another hold
    const hold = holdAt(pos);
    if (hold && watch.hold && hold !== watch.hold) { watch.hold = hold; out = add(S, "hold", { hold }, t, key); if (out) return out; }
    else if (hold) watch.hold = hold;
    // night falls / the sun comes up
    const night = nightAt(t);
    if (night !== watch.night) { watch.night = night; out = add(S, night ? "night" : "dawn", { hold }, t, key); if (out) return out; }
    // the ground changes (roads, rivers and bridges don't count)
    const g = groundAt(pos);
    if (g !== watch.ground && GROUND[g]) { watch.ground = g; out = add(S, "ground", { g, day }, t, key); if (out) return out; }
    else if (GROUND[g]) watch.ground = g;
    return null;
  }
  /* friends on the road with you: one line per journey (worldtab.js tells us who) */
  function company(S, names, t = nowS()) {
    if (!watch || !watch.key || watch.company || !names || !names.length) return null;
    watch.company = true;
    return add(S, "company", { names: names.slice(0, 4) }, t, watch.key);
  }

  // ------------------------------------------------------------ the book
  function journeys(S) {
    const out = [], by = new Map();
    for (const n of S && Array.isArray(S.jdiary) ? S.jdiary : []) {
      const k = n.trip || "_" + n.t;
      let j = by.get(k);
      if (!j) { j = { key: k, from: null, to: null, notes: [], t: n.t }; by.set(k, j); out.push(j); }
      j.notes.push(n); j.t = n.t;
      if (n.p && n.p.from && !j.from) j.from = n.p.from;
      if (n.p && n.p.to) j.to = n.p.to;
    }
    return out.reverse();
  }
  function card(j, open) {
    const L = lang() === "pl";
    const route = j.from && j.to ? `${esc(PN(j.from))} <i>→</i> ${esc(PN(j.to))}` : j.to ? `${L ? "W drogę do" : "On the way to"} ${esc(PN(j.to))}` : L ? "W drodze" : "On the road";
    return `<details class="jd-trip"${open ? " open" : ""}><summary><span class="jd-route">${route}</span><small>${esc(when(j.notes[0]))} · ${j.notes.length} ${L ? (j.notes.length === 1 ? "wpis" : j.notes.length < 5 ? "wpisy" : "wpisów") : j.notes.length === 1 ? "note" : "notes"}</small></summary>
      <ol class="jd-notes">${j.notes.map((n) => `<li><time>${esc(when(n))}</time><span class="jd-hand">${esc(text(n))}</span></li>`).join("")}</ol></details>`;
  }
  function panel(S) {
    const L = lang() === "pl", js = journeys(S);
    const head = `<h2>${L ? "Dziennik podróży" : "Journey diary"}</h2>`;
    if (!js.length) return `<div class="panel jdiary" id="j-journeys">${head}<p class="sub">${L ? "Wyrusz w drogę: w czasie podróży zapiszesz tu krótkie notatki (pogoda, krajobraz, noc na szlaku)." : "Set off somewhere: as you travel, short notes about the weather, the land and nights on the road are written here."}</p></div>`;
    const first = js.slice(0, 4).map((j, i) => card(j, i === 0)).join("");
    const older = js.slice(4);
    return `<div class="panel jdiary" id="j-journeys">${head}<p class="sub">${L ? "Twoje podróże, od najnowszej. Dotknij, by rozwinąć." : "Your journeys, newest first. Tap one to open it."}</p>${first}${older.length ? `<details class="jd-older"><summary>${L ? `Starsze podróże (${older.length})` : `Older journeys (${older.length})`}</summary>${older.map((j) => card(j, false)).join("")}</details>` : ""}</div>`;
  }
  const reset = () => { watch = null; };

  return { tick, company, text, when, journeys, panel, onNote, reset, add, MAX, GAP, PER_TRIP, WX, GROUND, T };
})();
if (typeof module !== "undefined") module.exports = JDIARY;
