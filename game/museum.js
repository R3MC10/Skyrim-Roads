/* museum.js: MUSEUM, the Hall of Finds in Whiterun's city (shown with the north's own name). [OURS, gear mod]
   Owner's request: "a museum where players display uniques/artifacts they've found: slots per wing, a collection
   progress list, small rewards for completing wings, shows who in the party donated."
   - Six wings (gearmod_data.js WINGS): Weapons of Renown, Armour of Renown, Jewels & Keepsakes, Trophies of the Hunt,
     Relics of the Abyss, Regalia of the Holds. Each slot is one named unique; slots for items this build doesn't have
     are left out. A piece you put on display leaves your pack; you can take it back, but the slot empties (rewards you
     already got stay yours).
   - A full wing pays once: gold, a title, and for the big wings a perk point (S.perkGift, the same extra-point counter
     the origin perk uses, so a perk reset gives it back). All six: Curator of the North, a perk point and the Curator's
     Lantern.
   - Saved per hero: S.museum = { d: { itemId: time }, w: { wingId: time }, all: time }.
   - Party: your hero card carries a short bit string of your displayed slots (cardBits), so every slot shows which of
     your party has one on display in their own hall.
   - UI: a town section "museum" (Area → Services; Menu hub), SkyUI-style list, wing chips with x/y, a progress bar, and
     a Donate / Take back button per row. Built for a 360x640 phone (no tables, one column). */
const MUSEUM = (() => {
  const DATA = typeof GEARMOD_DATA !== "undefined" ? GEARMOD_DATA : null;
  const TOWN = "Whiterun";
  const PL = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch (e) { return false; } };
  /* [qa_top] I18N.t only fills templates: a plain line (the hall's note) stayed English, and the screen cuts the note at
     "MORE" before the page translator sees it whole. Plain lines go through I18N.tr in Polish. */
  const T = (t, v) => { if (!v && PL()) { try { const r = I18N.tr(t); if (r != null) return r; } catch (e) { /* English */ } }
    return typeof I18N !== "undefined" && I18N.t ? I18N.t(t, v) : String(t).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)); };
  const L = (b) => (b && typeof b === "object" ? (PL() && b.pl ? b.pl : b.en) : b || "");
  const esc0 = (x) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const now = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const itemName = (id) => {
    const it = typeof D !== "undefined" && D.ITEMS[id]; if (!it) return id;
    if (PL()) { try { const p = I18N.tr(it.name); if (p && p !== it.name) return p; } catch (e) { /* English */ } }
    try { return typeof NM !== "undefined" && NM.item ? NM.item(id) : it.name; } catch (e) { return it.name; }
  };

  /* the wings with the slots this build has (built once the items exist) */
  let WINGS = null, ALL = null;
  function wings() {
    if (WINGS) return WINGS;
    if (!DATA || typeof D === "undefined") return [];
    const has = (id) => !!D.ITEMS[id];
    WINGS = DATA.WINGS.map(([id, name, slots, reward]) => ({ id, name, slots: slots.filter(has), reward })).filter((w) => w.slots.length >= 3);
    ALL = WINGS.flatMap((w) => w.slots);
    return WINGS;
  }
  const allSlots = () => { wings(); return ALL || []; };
  const wingOf = (itemId) => wings().find((w) => w.slots.includes(itemId)) || null;

  function st(S) { const m = (S.museum = S.museum || {}); m.d = m.d || {}; m.w = m.w || {}; return m; }
  const shown = (S, id) => !!(S && S.museum && S.museum.d && S.museum.d[id]);
  const progress = (S, w) => ({ have: w.slots.filter((id) => shown(S, id)).length, total: w.slots.length });
  function total(S) { const all = allSlots(); return { have: all.filter((id) => shown(S, id)).length, total: all.length }; }

  const equippedIds = (S) => { try { return Object.values(G.loadout(S).equipment || {}); } catch (e) { return []; } };
  /* the pack row you could put on display for this slot (not worn, not a quest item), or null */
  function rowFor(S, id) {
    const eq = equippedIds(S);
    return (S.inv || []).find((r) => r.item === id && !eq.includes(r.id) && !r.quest && !r.locked) || null;
  }
  function canDonate(S, id) {
    if (!S) return "No hero.";
    if (!wingOf(id)) return T("That doesn't belong in the Hall of Finds.");
    if (shown(S, id)) return T("It's already on display.");
    if (S.location !== TOWN) return T("The Hall of Finds is in the city.");
    if (!(S.inv || []).some((r) => r.item === id)) return T("You haven't found it yet.");
    if (!rowFor(S, id)) return T("Take it off first.");
    return "";
  }
  /* rewards for wings that just filled up (and for all six) */
  function payOut(S) {
    const m = st(S), got = [];
    const give = (r, name) => {
      if (r.gold) S.gold = (S.gold || 0) + r.gold;
      if (r.title && !(S.titles || []).includes(r.title.en)) S.titles = [...(S.titles || []), r.title.en];
      if (r.perk) S.perkGift = (S.perkGift || 0) + r.perk;
      if (r.item && D.ITEMS[r.item]) G.give(S, r.item, 1);
      got.push(T("{w} is complete: {gold} gold, the title {t}{p}{i}.", { w: name, gold: r.gold || 0, t: L(r.title), p: r.perk ? T(", a perk point") : "", i: r.item && D.ITEMS[r.item] ? T(" and {n}", { n: itemName(r.item) }) : "" }));
    };
    for (const w of wings()) { const p = progress(S, w); if (p.have >= p.total && !m.w[w.id]) { m.w[w.id] = now(); give(w.reward, L(w.name)); } }
    if (!m.all && wings().length && wings().every((w) => m.w[w.id])) { m.all = now(); give(DATA.ALL_DONE, T("The whole Hall of Finds")); }
    return got;
  }
  function donate(S, id) {
    const why = canDonate(S, id); if (why) return { ok: false, msg: why };
    const r = rowFor(S, id);
    G.take(S, r.id, 1);
    st(S).d[id] = now();
    const w = wingOf(id), p = progress(S, w);
    const lines = [T("{n} now has a place in {w} ({h}/{t}).", { n: itemName(id), w: L(w.name), h: p.have, t: p.total }), ...payOut(S)];
    return { ok: true, msg: lines.join(" ") };
  }
  function takeBack(S, id) {
    if (!shown(S, id)) return { ok: false, msg: T("It isn't on display.") };
    if (S.location !== TOWN) return { ok: false, msg: T("The Hall of Finds is in the city.") };
    delete st(S).d[id];
    G.give(S, id, 1);
    return { ok: true, msg: T("You take {n} back. Its place in the hall stands empty, but what the wing gave you is yours to keep.", { n: itemName(id) }) };
  }

  // ------------------------------------------------------------------ party: who has which piece on display
  /* card bits: one character per 4 slots (hex), in the order of allSlots() */
  function cardBits(S) {
    const all = allSlots(); if (!S || !all.length) return {};
    let out = "";
    for (let i = 0; i < all.length; i += 4) { let n = 0; for (let k = 0; k < 4; k++) if (shown(S, all[i + k])) n |= 1 << k; out += n.toString(16); }
    return /[^0]/.test(out) ? { mus: out } : {};
  }
  function bitsHave(bits, idx) { const ch = String(bits || "")[Math.floor(idx / 4)]; return !!ch && ((parseInt(ch, 16) >> (idx % 4)) & 1) === 1; }
  /* party members (their cards) who have this slot on display */
  function donors(id, mates) {
    const idx = allSlots().indexOf(id); if (idx < 0) return [];
    return (mates || []).filter((c) => c && c.mus && bitsHave(c.mus, idx)).map((c) => c.name);
  }
  const partyCards = (ctx) => { const p = ctx && ctx.party, others = (ctx && ctx.others) || []; return p && p.members ? others.filter((o) => o && p.members.some((m) => m.id === o.id)) : []; };

  // ------------------------------------------------------------------ the screen
  let cur = null;
  function where(S, id) {
    if (typeof GEARMOD !== "undefined" && GEARMOD.UNIQ[id]) { const s = GEARMOD.UNIQ[id].src; return T(s.reward ? "a reward from the Hall of Finds" : s.craft ? "forged at a forge" : "on tough foes and bosses"); }
    if (typeof NCGEAR !== "undefined" && NCGEAR.REG && NCGEAR.REG[id] && NCGEAR.sourceText) { try { return NCGEAR.sourceText(id); } catch (e) { /* fine */ } }
    if (/^lh_/.test(id)) return T("a legendary beast hunt");
    if (/^ncr_/.test(id)) return T("a gate herald of the Abyss");
    return T("somewhere in the north");
  }
  function art() {
    const url = typeof ARTFALL !== "undefined" ? ARTFALL.url("museum-hall") : "";
    if (url) return `<div class="mus-art" style="background-image:url('${url}')"></div>`;
    return `<div class="mus-art mus-art-ph" aria-hidden="true"><i></i><i></i><i></i></div>`;   // code-drawn stand-in: three lit display cases (to replace)
  }
  function townHTML(S, ctx = {}, esc = esc0) {
    const W = wings(); if (!W.length) return { note: "", body: `<p class="sub">${esc(T("The hall is still being built."))}</p>` };
    if (!cur || !W.some((w) => w.id === cur)) cur = W[0].id;
    const w = W.find((x) => x.id === cur), p = progress(S, w), tt = total(S), mates = partyCards(ctx), m = st(S);
    const chips = W.map((x) => { const q = progress(S, x); return `<button class="chip ${x.id === cur ? "on" : ""}${q.have >= q.total ? " mus-full" : ""}" data-act="museum" data-op="wing" data-id="${esc(x.id)}">${esc(L(x.name))} <b class="num">${q.have}/${q.total}</b></button>`; }).join("");
    const r = w.reward;
    const rewardTxt = T("Fill it: {gold} gold, the title {t}{p}.", { gold: r.gold, t: L(r.title), p: r.perk ? T(", a perk point") : "" });
    const rows = w.slots.map((id) => {
      const on = shown(S, id), have = !on && (S.inv || []).some((x) => x.item === id), canRow = have && rowFor(S, id);
      const who = donors(id, mates);
      const icon = typeof ICONART !== "undefined" && (on || have) ? ICONART.item(id, 34) : `<span class="mus-q" aria-hidden="true">?</span>`;
      const label = on || have ? esc(itemName(id)) : esc(T("Not found yet"));
      const sub = on ? esc(T("On display")) : have ? esc(canRow ? T("In your pack") : T("You're wearing it")) : esc(T("Where: {w}.", { w: where(S, id) }));
      const party = who.length ? `<span class="mus-who">${esc(T("Also shown by: {n}", { n: who.join(", ") }))}</span>` : "";
      const btn = on ? `<button class="btn sm" data-act="museum" data-op="back" data-id="${esc(id)}">${esc(T("Take back"))}</button>`
        : have ? `<button class="btn sm pri" data-act="museum" data-op="give" data-id="${esc(id)}"${canRow ? "" : " disabled"}>${esc(T("Donate"))}</button>` : "";
      return `<div class="item mus-row${on ? " mus-on" : ""}">${icon}<div class="t">${label}<span>${sub}</span>${party}</div>${btn}</div>`;
    }).join("");
    const pct = tt.total ? Math.round(100 * tt.have / tt.total) : 0;
    const done = m.w[w.id] ? `<p class="sub mus-done">${esc(T("Wing complete. Reward taken."))}</p>` : `<p class="sub">${esc(rewardTxt)}</p>`;
    const body = `${art()}
      <div class="mus-total"><small><span>${esc(T("Collection"))}</span><span class="num">${tt.have}/${tt.total}</span></small><div class="bar"><i style="width:${pct}%;background:var(--gold, #d6b25e)"></i></div></div>
      <div class="chips mus-wings">${chips}</div>
      <h3 class="mus-h">${esc(L(w.name))} <span class="num">${p.have}/${p.total}</span></h3>${done}
      <div class="list mus-list">${rows}</div>
      ${m.all ? `<p class="sub mus-done">${esc(T("Every wing is full. You are the Curator of the North."))}</p>` : `<p class="sub">${esc(T("Fill all six wings to become the Curator of the North."))}</p>`}`;
    return { note: T("Put the one-of-a-kind things you've found on display. Each full wing pays a reward once. You can take a piece back, but its place stands empty."), body };
  }
  /* ui: { toast, persist, renderPanel, showMessage } */
  function onClick(b, S, ui = {}) {
    const op = b.dataset.op, id = b.dataset.id;
    if (op === "wing") { cur = id; if (ui.renderPanel) ui.renderPanel(true); return; }
    const r = op === "give" ? donate(S, id) : op === "back" ? takeBack(S, id) : null; if (!r) return;
    if (r.ok && typeof SOUND !== "undefined" && SOUND.fx) { try { SOUND.fx(op === "give" ? "coin" : "click"); } catch (e) { /* no sound */ } }
    if (ui.persist) ui.persist(true);
    if (ui.renderPanel) ui.renderPanel(true);
    if (ui.toast) ui.toast(r.msg);
    if (ui.publishCard) try { ui.publishCard(); } catch (e) { /* later */ }
  }
  const sections = (l) => (l === TOWN && wings().length ? ["museum"] : []);
  const names = () => ({ museum: " " + T("Hall of Finds") });
  function status(S) { const t = total(S); return t.total ? { text: T("{h}/{t} on display", { h: t.have, t: t.total }) } : null; }

  // ------------------------------------------------------------------ Polish (exact lines and templates)
  if (typeof I18N !== "undefined" && I18N.add) {
    I18N.add({
      "{w} is complete: {gold} gold, the title {t}{p}{i}.": "Skrzydło {w} jest pełne: {gold} sztuk złota, tytuł {t}{p}{i}.",
      ", a perk point": ", punkt atutu", " and {n}": " i {n}",
      "{n} now has a place in {w} ({h}/{t}).": "{n} ma teraz swoje miejsce w skrzydle „{w}” ({h}/{t}).",
      "You take {n} back. Its place in the hall stands empty, but what the wing gave you is yours to keep.": "Zabierasz {n} z powrotem. Miejsce w sali stoi puste, ale to, co dało ci skrzydło, zostaje twoje.",
      "Fill it: {gold} gold, the title {t}{p}.": "Zapełnij je: {gold} sztuk złota, tytuł {t}{p}.",
      "Where: {w}.": "Gdzie: {w}.", "Also shown by: {n}": "Pokazują też: {n}", "{h}/{t} on display": "{h}/{t} na wystawie",
    }, {
      "That doesn't belong in the Hall of Finds.": "To nie pasuje do Sali Znalezisk.", "It's already on display.": "To już jest na wystawie.",
      "The Hall of Finds is in the city.": "Sala Znalezisk jest w mieście.", "You haven't found it yet.": "Jeszcze tego nie znalazłeś.", "Take it off first.": "Najpierw to zdejmij.",
      "It isn't on display.": "Tego nie ma na wystawie.", "The whole Hall of Finds": "Cała Sala Znalezisk", "Hall of Finds": "Sala Znalezisk",
      "a reward from the Hall of Finds": "nagroda z Sali Znalezisk", "forged at a forge": "wykuwane w kuźni", "on tough foes and bosses": "u twardych wrogów i bossów",
      "a legendary beast hunt": "łowy na legendarną bestię", "a gate herald of the Abyss": "herold wyrwy Otchłani", "somewhere in the north": "gdzieś na północy",
      "The hall is still being built.": "Sala wciąż jest budowana.", "Show what you found": "Pokaż, co znalazłeś", "Not found yet": "Jeszcze nieznalezione", "On display": "Na wystawie", "In your pack": "W twoim plecaku",
      "You're wearing it": "Masz to na sobie", "Take back": "Zabierz", Donate: "Podaruj", Collection: "Kolekcja",
      "Wing complete. Reward taken.": "Skrzydło pełne. Nagroda odebrana.",
      "Every wing is full. You are the Curator of the North.": "Każde skrzydło jest pełne. Jesteś Kustoszem Północy.",
      "Fill all six wings to become the Curator of the North.": "Zapełnij wszystkie sześć skrzydeł, by zostać Kustoszem Północy.",
      "Put the one-of-a-kind things you've found on display. Each full wing pays a reward once. You can take a piece back, but its place stands empty.":
        "Wystaw jedyne w swoim rodzaju rzeczy, które znalazłeś. Każde pełne skrzydło raz daje nagrodę. Możesz zabrać rzecz z powrotem, ale jej miejsce stanie puste.",
      ...(DATA ? Object.fromEntries([...DATA.WINGS.flatMap(([, n, , r]) => [[n.en, n.pl], [r.title.en, r.title.pl]]), [DATA.ALL_DONE.title.en, DATA.ALL_DONE.title.pl]]) : {}),
    });
  }
  if (typeof ARTTODO !== "undefined") ARTTODO.add("museum-hall", { size: "1280x480", file: "museum-hall.webp", what: "The Hall of Finds: a long stone gallery with lit glass display cases, weapon racks, a mounted beast trophy and banners of the holds. Warm torchlight, hand-drawn.", where: "museum.js (Town → Hall of Finds)" });

  return { TOWN, wings, allSlots, wingOf, st, shown, progress, total, canDonate, donate, takeBack, payOut, cardBits, donors, bitsHave, townHTML, onClick, sections, names, status, where };
})();
if (typeof module !== "undefined") module.exports = MUSEUM;
