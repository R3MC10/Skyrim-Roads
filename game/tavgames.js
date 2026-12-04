/* tavgames.js: party games at the inn (survey round 5, wish 3). [OURS]
   Anyone standing in a town can lay out a table (Social → Together → Tavern games); friends there sit down, the host
   starts it. Five games, all with rules of our own, all played by taps or keys (no clocks, nothing timed):
     Hearthbones   dice: five dice, three throws; tap dice to keep them between throws. Best hand wins the pot.
                   Hands: five alike 40, four alike 30, house 25, run of five 30, run of four 15, three alike 10,
                   two pairs 5, each added to the sum of the dice.
     Ravens' Bid   cards: everyone holds the cards 1 to 7. Seven crowns (worth 1 to 7) are turned one by one; everyone
                   bids a card in secret. The highest bid nobody else made takes the crown; if every bid is matched, the
                   crown rolls over to the next. Most crowns wins.
     Iron Grip     arm-wrestling for two: each round both pick Push, Brace or Twist in secret. Push beats Twist, Twist
                   beats Brace, Brace beats Push; the winner moves the arms one notch. Push costs 2 breath, Twist 1,
                   Brace gets 1 back (6 to start). The same pick: the stronger arm (Two-Handed, Heavy Armor, Athletics)
                   gains a notch. Three notches wins.
     Horn and Hearth  a drinking contest: Sip (one horn) or Gulp (two) or Stop. Every horn makes the room sway more;
                   sway past your head for drink and you're under the table (half your horns count). Most horns wins.
     The Feast     not a contest: everyone brings food from their pack (up to 3 dishes each). When the host serves it,
                   everyone at the table is well fed for an hour: more health and stamina, faster healing, bigger with
                   every dish.
   [mgacts] Each move is played with your hands first (mg_tavern.js on the shared mini-game core): flick the cup, slide
   your card down, the grip gesture IS the stance (swipe up Push, down Brace, curl Twist), tip the horn (a little = Sip,
   far = Gulp), carry your dish to the table. The rules below are unchanged.
   Small stakes: a stake of 0, 10, 25 or 50 gold; the pot goes to the winner (split on a tie). No gold is made out of
   nothing. Every game is worked out the same on every phone: dice and draws are seeded by the table and the player,
   moves are written by each player under their own key (netsync merges them).
   Perk: Tavern Regular (Streetwise: one more dice throw, a harder head for drink, one more breath at Iron Grip). */
const TAVGAMES = (() => {
  const TG = () => TOGETHER;
  const DAY = 86400, LIVE = 3 * 3600, STAKES = [0, 10, 25, 50], PLAY_DAY = 6;
  const nowS = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const T = (en, v) => (typeof I18N !== "undefined" && I18N.t ? I18N.t(en, v) : v ? en.replace(/\{(\w+)(:lc)?\}/g, (m, k, lc) => (k in v ? (lc ? String(v[k]).toLowerCase() : String(v[k] ?? "")) : m)) : en);
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ic = (n) => (typeof GI !== "undefined" && GI.ch ? GI.ch(n) : "");
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const pfx = (s, k) => { try { return typeof PFX !== "undefined" && s && s.perks ? PFX.num(s, k) || 0 : 0; } catch { return 0; } };
  function hash(str) { let h = 2166136261; str = String(str); for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = (typeof seed === "number" ? seed : hash(seed)) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const sk = (s, k) => (s && s.skills && s.skills[k] ? s.skills[k].lvl : 15);

  // ---------------------------------------------------------------- the games (pure rules)
  const GAMES = {
    dice: { name: "Hearthbones", icon: "dice", min: 2, max: 8, stake: true, pic: "cg-scene-tavern", text: "Five dice, three throws. Keep the ones you like." },
    cards: { name: "Ravens' Bid", icon: "crown", min: 2, max: 6, stake: true, pic: "shop-inn", text: "Bid your cards in secret for seven crowns." },
    arm: { name: "Iron Grip", icon: "fist", min: 2, max: 2, stake: true, pic: "shop-inn", text: "Arm-wrestling: Push, Brace or Twist." },
    drink: { name: "Horn and Hearth", icon: "mug", min: 2, max: 8, stake: true, pic: "cg-scene-tavern", text: "Drink horn for horn. Don't end up under the table." },
    feast: { name: "The Feast", icon: "stew", min: 2, max: 8, stake: false, pic: "shop-inn", text: "Everyone brings a dish. Everyone eats well." },
  };
  // ---- Hearthbones
  const throwsOf = (s) => 3 + (pfx(s, "tavx") ? 1 : 0);
  function diceRoll(tid, uid, n, held, prev) {
    const r = rng(`${tid}|${uid}|dice|${n}`);
    return [0, 1, 2, 3, 4].map((i) => { const v = 1 + Math.floor(r() * 6); return held && held[i] && prev ? prev[i] : v; });
  }
  function diceScore(d) {
    if (!Array.isArray(d) || d.length !== 5) return { score: 0, hand: "" };
    const c = {}; for (const v of d) c[v] = (c[v] || 0) + 1;
    const n = Object.values(c).sort((a, b) => b - a), sum = d.reduce((a, v) => a + v, 0), u = [...new Set(d)].sort((a, b) => a - b).join("");
    let hand = "Nothing", b = 0;
    if (n[0] === 5) { hand = "Five alike"; b = 40; }
    else if (/12345|23456/.test(u)) { hand = "Run of five"; b = 30; }
    else if (n[0] === 4) { hand = "Four alike"; b = 30; }
    else if (n[0] === 3 && n[1] === 2) { hand = "House"; b = 25; }
    else if (/1234|2345|3456/.test(u)) { hand = "Run of four"; b = 15; }
    else if (n[0] === 3) { hand = "Three alike"; b = 10; }
    else if (n[0] === 2 && n[1] === 2) { hand = "Two pairs"; b = 5; }
    return { score: sum + b, hand };
  }
  // ---- Ravens' Bid
  const CARDS = 7;
  function crowns(tid) { const r = rng(`${tid}|crowns`), a = Array.from({ length: CARDS }, (_, i) => i + 1); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  /* rounds played so far and the score: a round counts once everyone has bid */
  function cardsState(d) {
    const ids = seatIds(d), cr = crowns(d.id), mv = d.moves || {}, pts = {}, log = [];
    for (const id of ids) pts[id] = 0;
    let carry = 0, r = 0;
    for (; r < CARDS; r++) {
      if (!ids.every((id) => Array.isArray(mv[id]) && mv[id].length > r)) break;
      const bids = ids.map((id) => [id, mv[id][r]]), cnt = {};
      for (const [, b] of bids) cnt[b] = (cnt[b] || 0) + 1;
      const uniq = bids.filter(([, b]) => cnt[b] === 1).sort((a, b) => b[1] - a[1]), prize = cr[r] + carry;
      if (uniq.length) { pts[uniq[0][0]] += prize; carry = 0; log.push({ r, prize, by: uniq[0][0], bids }); }
      else { carry = prize; log.push({ r, prize, by: null, bids }); }
    }
    return { round: r, pts, log, crown: r < CARDS ? cr[r] + carry : 0, carry, done: r >= CARDS };
  }
  // ---- Iron Grip
  const BEATS = { push: "twist", twist: "brace", brace: "push" }, COST = { push: 2, twist: 1, brace: -1 }, WIN_AT = 3, MAX_ROUNDS = 15;
  const strengthOf = (s) => Math.round((sk(s, "Two-Handed") + sk(s, "Heavy Armor") + sk(s, "Athletics")) / 3 + (s.race === "orc" || s.race === "nord" ? 5 : 0));
  function armState(d) {
    const ids = seatIds(d).slice(0, 2), mv = d.moves || {};
    const br = {}; for (const id of ids) br[id] = 6 + (((d.seats || {})[id] || {}).x ? 1 : 0);
    let pos = 0, r = 0; const log = [];   // pos > 0: the first seat is winning
    if (ids.length < 2) return { pos, round: 0, br, log, done: false, ids };
    const [a, b] = ids, pa = (d.seats[a] || {}).pw || 30, pb = (d.seats[b] || {}).pw || 30;
    for (; r < MAX_ROUNDS && Math.abs(pos) < WIN_AT; r++) {
      const ma = (mv[a] || [])[r], mb = (mv[b] || [])[r];
      if (!ma || !mb) break;
      let step = 0;
      if (ma === mb) step = pa - pb > 8 ? 1 : pb - pa > 8 ? -1 : 0;
      else step = BEATS[ma] === mb ? 1 : -1;
      pos += step; br[a] = clamp(br[a] - COST[ma], 0, 8); br[b] = clamp(br[b] - COST[mb], 0, 8);
      log.push({ r, ma, mb, step });
    }
    const done = Math.abs(pos) >= WIN_AT || r >= MAX_ROUNDS;
    return { pos, round: r, br, log, done, ids };
  }
  const canPick = (st, uid, m) => (st.br[uid] ?? 6) >= Math.max(0, COST[m]);
  // ---- Horn and Hearth
  const headOf = (s) => Math.round(100 + 1.5 * (s.level || 1) + (s.race === "nord" || s.race === "orc" ? 20 : 0) + sk(s, "Alchemy") / 4 + (pfx(s, "tavx") ? 30 : 0));
  function drinkStep(tid, uid, st, kind) {
    const n = (st.n || 0) + 1, r = rng(`${tid}|${uid}|horn|${n}`);
    const sway = (st.sway || 0) + (kind === "gulp" ? 18 + r() * 16 : 8 + r() * 10) + (st.horns || 0) * 1.5;
    const horns = (st.horns || 0) + (kind === "gulp" ? 2 : 1);
    return { ...st, n, horns, sway: Math.round(sway), down: sway > (st.head || 100) };
  }
  const drinkScore = (st) => (!st ? 0 : st.down ? Math.floor((st.horns || 0) / 2) : st.horns || 0);
  // ---- The Feast
  const foodRows = (s) => (s.inv || []).filter((r) => typeof D !== "undefined" && D.ITEMS[r.item] && (D.ITEMS[r.item].slot === "food" || D.ITEMS[r.item].food) && !r.stolen && r.qty > 0);
  const dishesOf = (d) => Object.values(d.moves || {}).reduce((a, m) => a + Math.min(3, (m && m.dishes) || 0), 0);
  function feastBuff(dishes) { const k = clamp(dishes, 0, 24); return { hp: Math.min(60, 4 * k), sp: Math.min(60, 4 * k), regen: Math.min(60, 3 * k), min: 60 }; }

  // ---------------------------------------------------------------- tables
  const seatIds = (d) => Object.entries(d.seats || {}).filter(([, v]) => v && !v.gone).sort((a, b) => (a[1].t || 0) - (b[1].t || 0) || (a[0] < b[0] ? -1 : 1)).map(([id]) => id);
  const live = (d, t = nowS()) => !!d && d.kind === "table" && t - (d.t || 0) < LIVE + DAY;
  function lay(S, game, stake, t = nowS(), list = TG().all("table")) {
    const g = GAMES[game]; if (!g) return { err: T("No such game.") };
    stake = g.stake && STAKES.includes(+stake) ? +stake : 0;
    if (!S.location || (typeof TOWNS !== "undefined" && TOWNS.isTown && !TOWNS.isTown(S.location))) return { err: T("Lay out a table at an inn: you need to be in a town.") };
    if (S.trip && S.trip.status) return { err: T("Finish your trip first.") };
    if (list.some((d) => live(d, t) && d.host === S.id && (d.state === "open" || d.state === "on"))) return { err: T("You already have a table going.") };
    if ((S.gold || 0) < stake) return { err: T("The stake is {n} gold.", { n: stake }) };
    S.gold -= stake;
    const id = `tv-${String(S.id).slice(-6)}-${Math.floor(t)}`;
    return { id, doc: { kind: "table", game, stake, host: S.id, hostName: S.name, place: S.location, state: "open", t: Math.floor(t), seats: { [S.id]: seatOf(S, t) }, moves: {}, claims: {} } };
  }
  const seatOf = (S, t) => ({ name: S.name, t: Math.floor(t), pw: strengthOf(S), x: pfx(S, "tavx") ? 1 : 0 });
  function sitDoc(d, S, t = nowS()) {
    if (!d || d.state !== "open") return T("That table has started or closed.");
    if ((d.seats || {})[S.id]) return T("You're sitting there already.");
    if (seatIds(d).length >= GAMES[d.game].max) return T("The table is full.");
    if (S.location !== d.place) return T("The table is in {place}. Get there first.", { place: d.place });
    return { ...d, seats: { ...(d.seats || {}), [S.id]: seatOf(S, t) } };
  }
  const startDoc = (d, S) => (d && d.state === "open" && d.host === S.id && seatIds(d).length >= GAMES[d.game].min ? { ...d, state: "on", started: Math.floor(nowS()) } : null);
  const offDoc = (d, S) => (d && d.state === "open" && d.host === S.id ? { ...d, state: "off" } : null);
  /* is the game over? scores per seat (the pot goes to the best) */
  function result(d) {
    const ids = seatIds(d), mv = d.moves || {}, sc = {};
    let done = false;
    if (d.game === "dice") { done = ids.every((id) => mv[id] && mv[id].done); for (const id of ids) sc[id] = mv[id] && mv[id].done ? diceScore(mv[id].dice).score : 0; }
    else if (d.game === "cards") { const st = cardsState(d); done = st.done; Object.assign(sc, st.pts); }
    else if (d.game === "arm") { const st = armState(d); done = st.done; if (st.ids.length === 2) { sc[st.ids[0]] = st.pos > 0 ? 1 : 0; sc[st.ids[1]] = st.pos < 0 ? 1 : 0; } }
    else if (d.game === "drink") { done = ids.every((id) => mv[id] && (mv[id].down || mv[id].stop)); for (const id of ids) sc[id] = drinkScore(mv[id]); }
    else if (d.game === "feast") { done = d.state === "served"; for (const id of ids) sc[id] = 0; }
    if (d.state !== "on" && d.state !== "served") done = false;
    const best = Math.max(0, ...Object.values(sc)), win = GAMES[d.game].stake ? ids.filter((id) => sc[id] === best && best > 0) : [];
    return { done, sc, win, best };
  }
  const pot = (d) => (d.stake || 0) * seatIds(d).length;
  /* what I take from the pot: the winners split it; nobody won (a draw at nothing): everyone gets their stake back */
  function payout(d, uid) {
    const r = result(d); if (!r.done) return 0;
    if (!r.win.length) return d.stake || 0;
    if (!r.win.includes(uid)) return 0;
    const P = pot(d), share = Math.floor(P / r.win.length);
    return share + (r.win[0] === uid ? P - share * r.win.length : 0);
  }
  function claimable(d, uid, t = nowS()) {
    if (!d || !(d.seats || {})[uid] || (d.claims || {})[uid]) return null;
    if (result(d).done) return "end";
    if (d.state === "off" || (d.state === "open" && t - d.t > LIVE)) return "refund";
    return null;
  }
  function sv(s, t) { const w = s.tav = s.tav || {}; if (w.d !== Math.floor(t / DAY)) { w.d = Math.floor(t / DAY); w.n = 0; } w.got = w.got || {}; w.wins = w.wins || 0; return w; }
  function give(S, d, kind, t = nowS()) {
    const w = sv(S, t); if (w.got[d.id]) return null;
    w.got[d.id] = Math.floor(t); for (const k of Object.keys(w.got)) if (t - w.got[k] > 2 * DAY) delete w.got[k];
    if (kind === "refund") { S.gold = (S.gold || 0) + (d.stake || 0); return { text: T("The table was cleared: your {n} gold stake is back.", { n: d.stake || 0 }) }; }
    const g = GAMES[d.game], r = result(d), got = payout(d, S.id);
    S.gold = (S.gold || 0) + got;
    let ups = [];
    if (w.n < PLAY_DAY && typeof G !== "undefined" && G.useSkill) { w.n++; ups = G.useSkill(S, d.game === "arm" ? "Athletics" : "Speechcraft", 18) || []; }
    S.stats = { ...(S.stats || {}), tavgames: ((S.stats || {}).tavgames || 0) + 1 };
    if (d.game === "feast") {
      const b = feastBuff(dishesOf(d));
      S.fx = (S.fx || []).filter((f) => f.until > t && f.src !== "feast");
      if (b.hp) S.fx.push({ key: "max:health", mag: b.hp, until: t + b.min * 60, name: T("The Feast"), src: "feast" }, { key: "max:stamina", mag: b.sp, until: t + b.min * 60, name: T("The Feast"), src: "feast" }, { key: "regen:health", mag: b.regen, until: t + b.min * 60, name: T("The Feast"), src: "feast" });
      return { text: b.hp ? T("A feast of {n} dishes! For an hour: +{hp} health, +{sp} stamina, you heal {r}% faster.", { n: dishesOf(d), hp: b.hp, sp: b.sp, r: b.regen }) : T("An empty table: nobody brought food."), ups };
    }
    const won = r.win.includes(S.id);
    if (won) { w.wins++; S.stats.tavwins = (S.stats.tavwins || 0) + 1; }
    return { text: won ? T("You win {game}! {g} gold from the pot.", { game: T(g.name), g: got }) : got ? T("{game}: nobody won, your stake is back.", { game: T(g.name) }) : T("{game}: better luck next time.", { game: T(g.name) }), ups, gold: got, won };
  }

  // ---------------------------------------------------------------- my moves (each writes only my own key)
  function moveDoc(d, S, act, arg) {
    if (!d || d.state !== "on" || !(d.seats || {})[S.id]) return null;
    const mv = d.moves || {}, mine = mv[S.id];
    let nx;
    if (d.game === "dice") {
      const m = mine || { n: 0, dice: null, held: [0, 0, 0, 0, 0], done: false };
      if (m.done) return null;
      if (act === "hold") { if (!m.dice) return null; const h = m.held.slice(); h[arg] = h[arg] ? 0 : 1; nx = { ...m, held: h }; }
      else if (act === "roll") { if (m.n >= throwsOf(S)) return null; const dice = diceRoll(d.id, S.id, m.n + 1, m.dice ? m.held : null, m.dice); nx = { ...m, n: m.n + 1, dice, done: m.n + 1 >= throwsOf(S) }; }
      else if (act === "keep") { if (!m.dice) return null; nx = { ...m, done: true }; }
      else return null;
    } else if (d.game === "cards") {
      const st = cardsState(d), have = mine || [];
      if (st.done || have.length > st.round) return null;
      const c = +arg; if (!(c >= 1 && c <= CARDS) || have.includes(c)) return null;
      nx = [...have, c];
    } else if (d.game === "arm") {
      const st = armState(d), have = mine || [];
      if (st.done || have.length > st.round || !BEATS[act] || !canPick(st, S.id, act)) return null;
      nx = [...have, act];
    } else if (d.game === "drink") {
      const m = mine || { n: 0, horns: 0, sway: 0, head: headOf(S) };
      if (m.down || m.stop) return null;
      nx = act === "stop" ? { ...m, stop: true } : drinkStep(d.id, S.id, m, act === "gulp" ? "gulp" : "sip");
    } else return null;
    return { ...d, moves: { ...mv, [S.id]: nx } };
  }
  /* the feast: bring a dish (it leaves your pack) */
  function bringDish(S, d) {
    if (!d || d.game !== "feast" || (d.state !== "open" && d.state !== "on") || !(d.seats || {})[S.id]) return T("Sit at the table first.");
    const m = (d.moves || {})[S.id] || { dishes: 0 };
    if (m.dishes >= 3) return T("You've brought three dishes already.");
    const rows = foodRows(S).sort((a, b) => ((D.ITEMS[b.item].value || 0) - (D.ITEMS[a.item].value || 0)));
    if (!rows.length) return T("You have no food to bring. Cook something or buy a meal.");
    G.take(S, rows[0].id, 1);
    return { dish: D.ITEMS[rows[0].item].name, nx: { ...d, moves: { ...(d.moves || {}), [S.id]: { dishes: m.dishes + 1, last: rows[0].item } } } };
  }
  const serveDoc = (d, S) => (d && d.game === "feast" && d.host === S.id && (d.state === "on" || d.state === "open") && seatIds(d).length >= GAMES.feast.min ? { ...d, state: "served", end: Math.floor(nowS()) } : null);

  // ---------------------------------------------------------------- screens
  let pickGame = "dice", pickStake = 0;
  const pip = (v) => `<span class="tv-die tv-d${v}">${Array.from({ length: v }, () => "<i></i>").join("")}</span>`;
  const nameOf = (d, id) => esc(((d.seats || {})[id] || {}).name || "?");
  function diceHTML(S, d) {
    const m = (d.moves || {})[S.id] || { n: 0, dice: null, held: [] }, left = throwsOf(S) - m.n;
    const mine = m.dice ? `<div class="tv-dice">${m.dice.map((v, i) => `<button class="tv-dbtn${m.held[i] ? " held" : ""}" data-tg="tvhold" data-i="${i}" aria-pressed="${!!m.held[i]}"${m.done ? " disabled" : ""}>${pip(v)}<small>${m.held[i] ? T("kept") : i + 1}</small></button>`).join("")}</div>
      <p class="tv-hand">${esc(T(diceScore(m.dice).hand))} · ${T("{n} points", { n: diceScore(m.dice).score })}</p>` : `<p class="sub">${T("Throw the dice to start.")}</p>`;
    const btns = m.done ? `<p class="sub">${T("Your hand is set. Waiting for the others.")}</p>` : `<div class="tv-btns"><button class="btn pri" data-tg="tvroll"${left > 0 ? "" : " disabled"}>${ic("dice")} ${m.dice ? T("Throw again ({n} left)", { n: left }) : T("Throw")}</button>${m.dice ? `<button class="btn" data-tg="tvkeep">${T("Keep this hand")}</button>` : ""}</div><p class="sub tv-keys">${T("Tap a die to keep it. Keys: 1-5 keep, R throw, K keep the hand.")}</p>`;
    const others = seatIds(d).filter((id) => id !== S.id).map((id) => { const o = (d.moves || {})[id]; return `<div class="tv-row"><b>${nameOf(d, id)}</b>${o && o.dice ? `<span class="tv-mini">${o.dice.map(pip).join("")}</span><span>${o.done ? T("{n} points", { n: diceScore(o.dice).score }) : T("throwing…")}</span>` : `<span>${T("hasn't thrown yet")}</span>`}</div>`; }).join("");
    return mine + btns + `<div class="tv-others">${others}</div>`;
  }
  function cardsHTML(S, d) {
    const st = cardsState(d), have = (d.moves || {})[S.id] || [], waiting = have.length > st.round;
    const hand = Array.from({ length: CARDS }, (_, i) => i + 1).map((c) => `<button class="tv-card${have.includes(c) ? " used" : ""}" data-tg="tvcard" data-c="${c}"${have.includes(c) || waiting || st.done ? " disabled" : ""}>${c}</button>`).join("");
    const log = st.log.slice().reverse().map((l) => `<div class="tv-row"><span>${T("Crown {n}", { n: l.prize })}</span><span>${l.bids.map(([id, b]) => `${nameOf(d, id)} ${b}`).join(" · ")}</span><b>${l.by ? nameOf(d, l.by) : T("rolls over")}</b></div>`).join("");
    const pts = seatIds(d).map((id) => `<span class="wb-who${id === S.id ? " me" : ""}">${nameOf(d, id)} ${st.pts[id] || 0}</span>`).join("");
    return `${st.done ? "" : `<div class="tv-crown">${ic("crown")}<b>${st.crown}</b><span>${T("Crown {n} of {m}", { n: st.round + 1, m: CARDS })}${st.carry ? " · " + T("with {n} rolled over", { n: st.carry }) : ""}</span></div>`}
      <div class="tv-hand2">${hand}</div><p class="sub">${st.done ? T("All crowns are taken.") : waiting ? T("Your bid is down. Waiting for the others.") : T("Pick a card to bid in secret. Keys: 1-7.")}</p>
      <div class="sp-ents">${pts}</div><div class="tv-others">${log}</div>`;
  }
  const ARM = { push: "Push", brace: "Brace", twist: "Twist" };
  function armHTML(S, d) {
    const st = armState(d), have = (d.moves || {})[S.id] || [], waiting = have.length > st.round, [a, b] = st.ids;
    const pos = clamp(st.pos, -WIN_AT, WIN_AT), pc = 50 + (pos / WIN_AT) * 45;
    return `<div class="tv-arm"><span class="${pos > 0 ? "win" : ""}">${a ? nameOf(d, a) : "?"}</span><div class="tv-track"><i style="left:${pc}%"></i>${[-3, -2, -1, 0, 1, 2, 3].map((k) => `<em style="left:${50 + k * 15}%"></em>`).join("")}</div><span class="${pos < 0 ? "win" : ""}">${b ? nameOf(d, b) : "?"}</span></div>
      <p class="sub">${T("Breath: {n}", { n: st.br[S.id] ?? 6 })} · ${T("Round {n}", { n: st.round + 1 })}</p>
      ${st.done ? "" : `<div class="tv-btns">${Object.keys(ARM).map((m, i) => `<button class="btn${waiting ? "" : " pri"}" data-tg="tvarm" data-m="${m}"${waiting || !canPick(st, S.id, m) ? " disabled" : ""}>${esc(T(ARM[m]))} <small>(${i + 1})</small></button>`).join("")}</div>
      <p class="sub">${waiting ? T("Your pick is down. Waiting…") : T("Push beats Twist, Twist beats Brace, Brace beats Push. Push costs 2 breath, Twist 1, Brace gets 1 back.")}</p>`}
      <div class="tv-others">${st.log.slice(-6).reverse().map((l) => `<div class="tv-row"><span>${esc(T(ARM[l.ma]))} / ${esc(T(ARM[l.mb]))}</span><b>${l.step > 0 ? nameOf(d, a) : l.step < 0 ? nameOf(d, b) : T("nobody moves")}</b></div>`).join("")}</div>`;
  }
  function drinkHTML(S, d) {
    const m = (d.moves || {})[S.id] || { horns: 0, sway: 0, head: headOf(S) }, head = m.head || headOf(S), pct = clamp(Math.round(100 * (m.sway || 0) / head), 0, 100);
    const feel = pct < 35 ? T("The room is steady.") : pct < 70 ? T("The room sways a little.") : T("The room spins.");
    return `<div class="tv-drink"><div class="tv-horns">${ic("mug")} <b>${m.horns || 0}</b> ${T("horns")}</div><div class="tv-sway"><i style="width:${pct}%"></i></div><p class="sub">${m.down ? T("You're under the table. Half your horns count.") : m.stop ? T("You put your horn down.") : feel}</p></div>
      ${m.down || m.stop ? "" : `<div class="tv-btns"><button class="btn pri" data-tg="tvdrink" data-k="sip">${T("Sip (1 horn)")}</button><button class="btn" data-tg="tvdrink" data-k="gulp">${T("Gulp (2 horns)")}</button><button class="btn sm" data-tg="tvdrink" data-k="stop">${T("Stop")}</button></div><p class="sub tv-keys">${T("Keys: S sip, G gulp, X stop.")}</p>`}
      <div class="tv-others">${seatIds(d).filter((id) => id !== S.id).map((id) => { const o = (d.moves || {})[id]; return `<div class="tv-row"><b>${nameOf(d, id)}</b><span>${o ? T("{n} horns", { n: o.horns || 0 }) : T("hasn't started")}</span><span>${o && o.down ? T("under the table") : o && o.stop ? T("stopped") : ""}</span></div>`; }).join("")}</div>`;
  }
  function feastHTML(S, d) {
    const n = dishesOf(d), b = feastBuff(n), m = (d.moves || {})[S.id] || { dishes: 0 };
    return `<div class="tv-feast">${ic("stew")} <b>${T("{n} dishes on the table", { n })}</b><p class="sub">${T("Served now, everyone gets for an hour: +{hp} health, +{sp} stamina, healing {r}% faster.", { hp: b.hp, sp: b.sp, r: b.regen })}</p></div>
      <div class="tv-others">${seatIds(d).map((id) => `<div class="tv-row"><b>${nameOf(d, id)}</b><span>${T("{n} dishes", { n: ((d.moves || {})[id] || {}).dishes || 0 })}</span></div>`).join("")}</div>
      ${d.state !== "served" ? `<div class="tv-btns"><button class="btn" data-tg="tvdish"${m.dishes >= 3 || !foodRows(S).length ? " disabled" : ""}>${T("Bring a dish ({n} of 3)", { n: m.dishes || 0 })}</button>${d.host === S.id ? `<button class="btn pri" data-tg="tvserve">${T("Serve the feast")}</button>` : ""}</div>${foodRows(S).length ? "" : `<p class="sub">${T("You have no food to bring. Cook something or buy a meal.")}</p>`}` : ""}`;
  }
  function tableHTML(S, d) {
    const g = GAMES[d.game], ids = seatIds(d), sat = !!(d.seats || {})[S.id], r = result(d), cl = claimable(d, S.id);
    let h = `<div class="wb-card tv-card-box"><div class="wb-pic tv-pic"><img src="${g.pic}.webp" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><div class="wb-cap"><b>${ic(g.icon)} ${esc(T(g.name))}</b><span>${esc(d.place)} · ${T("host {name}", { name: esc(d.hostName) })}${g.stake ? " · " + (d.stake ? T("stake {n} gold, pot {p}", { n: d.stake, p: pot(d) }) : T("no stake")) : ""}</span></div></div><div class="tv-in">`;
    if (d.state === "open") {
      h += `<p class="sub">${esc(T(g.text))}</p><div class="sp-ents">${ids.map((id) => `<span class="wb-who${id === S.id ? " me" : ""}">${nameOf(d, id)}</span>`).join("")}</div>`;
      if (!sat) h += `<button class="btn pri" data-tg="tvsit" data-id="${esc(d.id)}"${S.location === d.place && ids.length < g.max ? "" : " disabled"}>${d.stake ? T("Sit down ({n} gold)", { n: d.stake }) : T("Sit down")}</button>`;
      if (d.game === "feast" && sat) h += feastHTML(S, d);
      if (d.host === S.id && d.game !== "feast") h += `<button class="btn pri" data-tg="tvstart" data-id="${esc(d.id)}"${ids.length >= g.min ? "" : " disabled"}>${T("Start ({n} at the table)", { n: ids.length })}</button>`;
      if (d.host === S.id) h += `<button class="btn sm danger" data-tg="tvoff" data-id="${esc(d.id)}">${T("Clear the table")}</button>`;
    } else if (sat || d.state === "served") {
      if (r.done && d.game !== "feast") h += `<p class="sp-champ">${r.win.length ? ic("trophy") + " " + T("{names} wins!", { names: r.win.map((id) => nameOf(d, id)).join(" & ") }) : T("Nobody wins: stakes go back.")}</p>`;
      h += d.game === "dice" ? diceHTML(S, d) : d.game === "cards" ? cardsHTML(S, d) : d.game === "arm" ? armHTML(S, d) : d.game === "drink" ? drinkHTML(S, d) : feastHTML(S, d);
    } else h += `<p class="sub">${T("A game is on at this table.")}</p>`;
    if (cl) h += `<button class="btn pri" data-tg="tvclaim" data-id="${esc(d.id)}">${cl === "refund" ? T("Take my stake back") : d.game === "feast" ? T("Eat!") : T("Collect")}</button>`;
    return h + `</div></div>`;
  }
  const current = (S, t = nowS()) => TG().all("table").filter((d) => live(d, t) && d.state !== "off" && ((d.seats || {})[S.id] ? !(d.claims || {})[S.id] : d.place === S.location && (d.state === "open" || d.state === "on"))).sort((a, b) => ((b.seats || {})[S.id] ? 1 : 0) - ((a.seats || {})[S.id] ? 1 : 0) || b.t - a.t);
  let focus = null;
  function html(S) {
    const list = current(S), d = list.find((x) => x.id === focus) || list[0];
    let h = d ? tableHTML(S, d) : "";
    const others = list.filter((x) => x !== d);
    if (others.length) h += `<h4>${T("Other tables here")}</h4>` + others.map((x) => `<div class="item"><div class="t">${ic(GAMES[x.game].icon)} ${esc(T(GAMES[x.game].name))}<span>${T("host {name}", { name: esc(x.hostName) })} · ${T("{n} seated", { n: seatIds(x).length })}</span></div><button class="btn sm" data-tg="tvlook" data-id="${esc(x.id)}">${T("Look")}</button></div>`).join("");
    if (!list.some((x) => x.host === S.id && (x.state === "open" || x.state === "on"))) {
      h += `<h3>${ic("mug")} ${T("Lay out a table")}</h3><p class="sub">${T("Games for friends at the inn. Small stakes: the pot goes to the winner.")}</p><div class="tv-games">${Object.entries(GAMES).map(([k, g]) => `<button class="tv-g${pickGame === k ? " on" : ""}" data-tg="tvpick" data-id="${k}">${ic(g.icon)}<b>${esc(T(g.name))}</b><span>${esc(T(g.text))}</span></button>`).join("")}</div>
        ${GAMES[pickGame].stake ? `<label class="sp-host">${T("Stake")} <select data-tvsel="stake">${STAKES.map((n) => `<option value="${n}"${pickStake === n ? " selected" : ""}>${n ? T("{n} gold", { n }) : T("none")}</option>`).join("")}</select></label>` : ""}
        <button class="btn pri" data-tg="tvlay"${S.location && !(S.trip && S.trip.status) ? "" : " disabled"}>${T("Lay out the table")}</button>`;
    }
    return h;
  }
  async function click(a, el, S) {
    const t = nowS(), id = el.dataset.id;
    const cur = () => { const list = current(S); return list.find((x) => x.id === focus) || list[0]; };
    if (a === "tvpick") { pickGame = id; return ""; }
    if (a === "tvlook") { focus = id; return ""; }
    if (a === "tvlay") { const r = lay(S, pickGame, pickStake, t); if (r.err) return r.err; const ok = await TG().put(r.id, r.doc); if (!ok) { S.gold += r.doc.stake; return T("Nobody answered. Try again."); } focus = r.id; return T("{game}: the table is laid. Friends here can sit down from Social → Together.", { game: T(GAMES[pickGame].name) }); }
    if (a === "tvsit") { const d0 = TG().get(id); if (!d0) return ""; if ((S.gold || 0) < (d0.stake || 0)) return T("The stake is {n} gold.", { n: d0.stake }); const err = await TG().change(id, (d) => sitDoc(d, S, t)); if (err) return err; S.gold -= d0.stake || 0; focus = id; return T("You sit down."); }
    if (a === "tvstart") return TG().change(id, (d) => startDoc(d, S) || T("Not enough players yet."));
    if (a === "tvoff") return TG().change(id, (d) => offDoc(d, S) || d);
    if (a === "tvclaim") {
      const d = TG().get(id), kind = claimable(d, S.id, t); if (!kind) return "";
      const err = await TG().change(id, (x) => ({ ...x, claims: { ...(x.claims || {}), [S.id]: Math.floor(t) } })); if (err) return err;
      const got = give(S, d, kind, t); return got ? got.text : "";
    }
    const d = cur(); if (!d) return "";
    if (a === "tvdish") { if (typeof MGTAVERN !== "undefined" && MGTAVERN.gesture) { const g = await MGTAVERN.gesture("tvdish", "dish", 0, d, S, {}); if (!g) return ""; } const r = bringDish(S, TG().get(d.id)); if (typeof r === "string") return r; const err = await TG().change(d.id, (x) => ({ ...x, moves: { ...(x.moves || {}), [S.id]: r.nx.moves[S.id] } })); return err || T("You bring {dish} to the table.", { dish: r.dish }); }
    if (a === "tvserve") return TG().change(d.id, (x) => serveDoc(x, S) || T("A feast needs at least 2 at the table."));
    const map = { tvhold: ["hold", +el.dataset.i], tvroll: ["roll"], tvkeep: ["keep"], tvcard: ["card", +el.dataset.c], tvarm: [el.dataset.m], tvdrink: [el.dataset.k] };
    if (!map[a]) return "";
    let [act, arg] = map[a];
    /* [mgacts] the move is played with your hands first (mg_tavern.js: flick the cup, slide the card, the grip IS the stance,
       tip the horn); the rules and the seeded dice stay exactly as they were */
    if (typeof MGTAVERN !== "undefined" && MGTAVERN.gesture && /^(tvroll|tvcard|tvarm|tvdrink)$/.test(a)) {
      const x0 = TG().get(d.id) || d, m = (x0.moves || {})[S.id] || {}, ast = a === "tvarm" ? armState(x0) : null;
      const extra = a === "tvroll" ? { vals: diceRoll(x0.id, S.id, (m.n || 0) + 1, m.dice ? m.held : null, m.dice), held: m.dice ? m.held : [] }
        : ast ? { can: { push: canPick(ast, S.id, "push"), brace: canPick(ast, S.id, "brace"), twist: canPick(ast, S.id, "twist") }, br: ast.br[S.id] ?? 6 } : {};
      const g = await MGTAVERN.gesture(a, act, arg, x0, S, extra); if (!g) return "";
      act = g.act; arg = g.arg;
    }
    return TG().change(d.id, (x) => moveDoc(x, S, act, arg) || x);
  }
  function onChange(ev) { const el = ev.target && ev.target.closest ? ev.target.closest("[data-tvsel]") : null; if (el) pickStake = +el.value; }
  /* PC keys while a table is on screen (never while typing) */
  function onKey(ev) {
    if (typeof document === "undefined") return;
    const root = document.querySelector('#tg-root [data-sec="tavern"]'); if (!root || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const ae = document.activeElement; if (ae && /INPUT|SELECT|TEXTAREA/.test(ae.tagName)) return;
    const k = String(ev.key || "").toLowerCase(), q = (sel) => root.querySelector(sel);
    let b = null;
    if (/^[1-7]$/.test(k)) b = q(`[data-tg=tvhold][data-i="${+k - 1}"]`) || q(`[data-tg=tvcard][data-c="${k}"]`) || q(`[data-tg=tvarm]:nth-of-type(${k})`);
    else if (k === "r") b = q("[data-tg=tvroll]"); else if (k === "k") b = q("[data-tg=tvkeep]");
    else if (k === "s") b = q("[data-tg=tvdrink][data-k=sip]"); else if (k === "g") b = q("[data-tg=tvdrink][data-k=gulp]"); else if (k === "x") b = q("[data-tg=tvdrink][data-k=stop]");
    if (b && !b.disabled) { ev.preventDefault(); b.click(); }
  }
  if (typeof document !== "undefined" && typeof document.addEventListener === "function") { document.addEventListener("change", onChange); document.addEventListener("keydown", onKey); }
  const heard = {};
  function tick(S) {
    const t = nowS(), api = TG().api;
    for (const d of TG().all("table")) {
      if (!live(d, t)) continue;
      const sat = !!(d.seats || {})[S.id], k = `${d.state}|${result(d).done}`;
      if (heard[d.id] === k) continue; const first = !heard[d.id]; heard[d.id] = k;
      if (first && !sat && d.place === S.location && d.state === "open" && d.host !== S.id) api && api.toast && api.toast(T("{name} lays out a table for {game}. Social → Together.", { name: d.hostName, game: T(GAMES[d.game].name) }));
      else if (!first && sat && d.state === "on" && d.host !== S.id && !result(d).done) api && api.toast && api.toast(T("{game} has started. Your move!", { game: T(GAMES[d.game].name) }));
      else if (!first && sat && result(d).done) api && api.toast && api.toast(T("{game} is over. Collect in Social → Together.", { game: T(GAMES[d.game].name) }));
    }
  }
  const badge = (S) => current(S).filter((d) => claimable(d, S.id) || ((d.seats || {})[S.id] && d.state === "on" && !result(d).done)).length;
  if (typeof TOGETHER !== "undefined") TOGETHER.section({ id: "tavern", order: 30, name: "Tavern games", icon: ic("mug"), gate: "co_tavern", level: 3, html, click, tick, badge, owns: (a) => /^tv/.test(a) });

  return { GAMES, STAKES, CARDS, BEATS, WIN_AT, diceRoll, diceScore, throwsOf, crowns, cardsState, armState, strengthOf, headOf, drinkStep, drinkScore, feastBuff, dishesOf, seatIds, lay, sitDoc, startDoc, offDoc, moveDoc, bringDish, serveDoc, result, pot, payout, claimable, give, html, click, tick, badge, live };
})();
if (typeof module !== "undefined") module.exports = TAVGAMES;
