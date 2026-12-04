/* mg_tavern.js: the tavern games' moves, played with your hands on the shared mini-game core. [OURS] [mgacts]
   Owner (3 Dec 2026): the tavern games (tavgames.js) keep their rules; their moves get the core's input and feel.
   Nothing is timed and nothing here changes an outcome the rules decide (dice and draws stay seeded per table):
     Hearthbones  THROW: flick the cup (any way, a real flick) and the dice tumble out onto the table.
     Ravens' Bid  BID: slide your card face down onto the table (back down to take it back).
     Iron Grip    GRIP: the move IS the stance: shove forward (swipe up) = Push, dig in (swipe down) = Brace,
                  wrench round (a curl) = Twist. PC: W Push, S Brace, Q / E Twist (or the mouse gestures).
     Horn and Hearth  DRINK: tip the horn: a small tip is a Sip, tip it right back for a Gulp.
     The Feast    BRING: carry your dish from your pack onto the table.
   Every overlay has Auto (it just does the move) and a ghost-hand lesson the first time. tavgames.js asks here first
   (MGTAVERN.gesture) and writes the move only when the gesture is done. */
const MGTAVERN = (() => {
  if (typeof MGCORE === "undefined") return {};
  const C = MGCORE, R1 = (v) => (+v).toFixed(1), tr = C.tr, esc = C.esc;
  const done1 = { score: () => ({ score: 1, parts: {} }), sim: () => ({}) };
  const T = (id, ...strokes) => ({ id, strokes });
  /* Iron Grip: the three stance gestures */
  const STANCE = [T("push", [[50, 80], [50, 20]]), T("brace", [[50, 20], [50, 80]]), T("twist", Array.from({ length: 19 }, (_, i) => { const a = (-90 + i * 15) * Math.PI / 180; return [50 + Math.cos(a) * 26, 52 + Math.sin(a) * 26]; }))];
  function stanceOf(sk) {
    const sw = C.swipe(sk), L = C.pathLen(sk);
    if (L < 12) return null;
    if (sw.straight < 0.75) return "twist";
    return sw.ang > 180 ? "push" : "brace";
  }
  const pip = (v, x, y, s = 1) => { const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v] || []; return P.map(([a, b]) => `<circle cx="${R1(x + a * 2.4 * s)}" cy="${R1(y + b * 2.4 * s)}" r="${R1(0.9 * s)}"/>`).join(""); };

  const dice = C.define(Object.assign({
    id: "tav-dice", tip: "Flick the cup to throw. Tap dice on the table between throws to keep them",
    setup: (ctx) => ({ vals: ctx.g.vals || [1, 2, 3, 4, 5], held: ctx.g.held || [], vb: [0, 0, 100, 100] }),
    demo: () => ({ strokes: [[[50, 78], [50, 30]]], line: "Flick the cup" }),
    view(api, pz) {
      api.draw(`<rect class="mgt-table" x="0" y="0" width="100" height="100"/><g class="mgt-cup" transform="translate(50 76)"><path d="M-11 -12L11 -12L8 10L-8 10Z"/><ellipse cy="-12" rx="11" ry="3"/></g><g class="mgt-dice"></g>`);
      api.setHint(esc(tr(api.pc ? "Drag the cup and let go (or press Space)" : "Flick the cup to throw")));
      const cup = api.svg.querySelector(".mgt-cup"), dg = api.svg.querySelector(".mgt-dice");
      let thrown = false;
      const go = (ang, pow) => {
        if (thrown) return; thrown = true; api.sfx("mg-dice"); api.haptic("impact");
        const land = pz.vals.map((v, i) => [24 + i * 13 + Math.cos(ang) * 4, 34 + ((i * 37) % 3) * 6 + Math.sin(ang) * 3]);
        let t0 = null; const T0 = api.reduced ? 1 : 520 + 200 * pow;
        api.frame((t) => {
          if (t0 == null) t0 = t; const u = Math.min(1, (t - t0) / T0), e = C.EASE.out(u);
          cup.setAttribute("transform", `translate(50 76) rotate(${R1(-120 * Math.sin(Math.min(1, u * 2) * Math.PI))})`);
          dg.innerHTML = pz.vals.map((v, i) => { const x = 50 + (land[i][0] - 50) * e, y = 70 + (land[i][1] - 70) * e - Math.sin(u * Math.PI) * 16, face = u < 1 ? 1 + ((i + Math.floor(t / 70)) % 6) : v; return `<g class="mgt-die${pz.held[i] ? " held" : ""}" transform="translate(${R1(x)} ${R1(y)}) rotate(${R1((1 - e) * (i * 90 + 200))})"><rect x="-5" y="-5" width="10" height="10" rx="2"/>${pip(face, 0, 0, 1)}</g>`; }).join("");
          if (u >= 1 && !api._end) { api._end = 1; api.fx.burst(50, 40, { n: 10, kind: "mote", speed: 30 }); setTimeout(() => api.done({ ok: 1 }), api.reduced ? 60 : 380); }
        });
      };
      let st = null;
      api.pointer({ down(p) { st = p; }, move(p) { if (st) cup.setAttribute("transform", `translate(${R1(50 + (p[0] - st[0]) * 0.6)} ${R1(76 + (p[1] - st[1]) * 0.6)})`); }, up(sk) { const sw = C.swipe(sk); if (sw.len < 14) { cup.setAttribute("transform", "translate(50 76)"); return; } go((sw.ang * Math.PI) / 180, Math.min(1, sw.len / 60)); } });
      if (api.pc) api.keys((k, ev, d) => { if (d) { api.press(k); go(-Math.PI / 2, 0.7); } }, (k) => k === "Space" || k === "Enter");
    },
  }, done1));
  const card = C.define(Object.assign({
    id: "tav-card", tip: "Slide your card face down onto the table to bid it",
    setup: (ctx) => ({ c: ctx.g.c, vb: [0, 0, 100, 100] }),
    demo: () => ({ strokes: [[[50, 80], [50, 30]]], line: "Slide the card up onto the table" }),
    view(api, pz) {
      api.draw(`<rect class="mgt-table" x="0" y="0" width="100" height="100"/><rect class="mgt-spot" x="36" y="16" width="28" height="36" rx="3"/><g class="mgt-card" transform="translate(50 76)"><rect x="-13" y="-18" width="26" height="36" rx="3"/><text y="6">${esc(pz.c)}</text></g>`);
      api.setHint(esc(tr("Slide it up onto the table to bid · down to take it back")));
      const cd = api.svg.querySelector(".mgt-card"); let s0 = null;
      const bid = () => { cd.classList.add("down"); api.sfx("mg-card"); api.haptic("good"); cd.setAttribute("transform", "translate(50 34)"); setTimeout(() => api.done({ ok: 1 }), api.reduced ? 40 : 260); };
      api.pointer({ down(p) { s0 = p; }, move(p) { if (s0) cd.setAttribute("transform", `translate(50 ${R1(Math.max(30, Math.min(90, 76 + p[1] - s0[1])))})`); }, up(sk) { const dy = sk[sk.length - 1][1] - sk[0][1]; s0 = null; if (dy < -22) bid(); else if (dy > 12) api.done({ back: 1 }); else cd.setAttribute("transform", "translate(50 76)"); } });
      if (api.pc) api.keys((k, ev, d) => { if (!d) return; api.press(k); if (k === "Enter" || k === "Space" || k === "Up" || k === "W") bid(); }, (k) => /^(Enter|Space|Up|W)$/.test(k));
    },
  }, done1));
  const grip = C.define(Object.assign({
    id: "tav-grip", tip: "Shove forward to Push, dig in (down) to Brace, curl round to Twist",
    tipPC: "W Push · S Brace · Q / E Twist (or draw the move with the mouse)",
    setup: (ctx) => ({ can: ctx.g.can || { push: 1, brace: 1, twist: 1 }, br: ctx.g.br ?? 6, vb: [0, 0, 100, 100] }),
    demo: (pz, pc) => (pc ? { taps: [[50, 50]], keys: ["W", "S", "Q"], line: "W Push · S Brace · Q / E Twist" } : { strokes: [STANCE[0].strokes[0]], line: "Swipe up to Push, down to Brace, curl to Twist" }),
    view(api, pz) {
      const lab = { push: "Push", brace: "Brace", twist: "Twist" }, cost = { push: 2, twist: 1, brace: -1 };
      api.draw(`<rect class="mgt-table" x="0" y="0" width="100" height="100"/><g class="mgt-arms"><path class="arm a" d="M14 92Q30 60 46 52"/><path class="arm b" d="M86 12Q70 40 54 48"/><circle class="fist" cx="50" cy="50" r="6"/></g>`
        + STANCE.map((t) => `<path class="mgt-guide ${t.id}${pz.can[t.id] ? "" : " off"}" d="${C.pathD(t)}"/>`).join("")
        + `<text class="mgt-lbl" x="58" y="22">${esc(tr("Push"))} (${cost.push})</text><text class="mgt-lbl" x="58" y="84">${esc(tr("Brace"))} (+1)</text><text class="mgt-lbl" x="80" y="56">${esc(tr("Twist"))} (${cost.twist})</text><text class="mgt-br" x="4" y="8">${esc(tr("Breath"))} ${pz.br}</text>`);
      api.setHint(esc(tr(api.pc ? "W Push · S Brace · Q / E Twist" : "Swipe up to Push, down to Brace, curl round to Twist")));
      const fist = api.svg.querySelector(".fist");
      const pick = (m) => {
        if (!m) return;
        if (!pz.can[m]) { api.haptic("poor"); api.setHint(esc(tr("Not enough breath for that"))); return; }
        const to = m === "push" ? [50, 36] : m === "brace" ? [50, 62] : [60, 50];
        fist.setAttribute("cx", to[0]); fist.setAttribute("cy", to[1]);
        api.impact(to[0], to[1], { power: m === "push" ? 1.1 : 0.8, kind: m === "twist" ? "spark" : "fleck", sound: m === "brace" ? "block" : "mg-slash", haptic: "clang" });
        setTimeout(() => api.done({ m }), api.reduced ? 60 : 300);
      };
      let tl = null;
      api.pointer({ down(p) { tl = api.fx.trail(); tl.add(p); }, move(p) { tl && tl.add(p); }, up(sk) { if (tl) tl.end(); pick(stanceOf(sk)); } });
      if (api.pc) api.keys((k, ev, d) => { if (!d) return; api.press(k); pick({ W: "push", Up: "push", S: "brace", Down: "brace", Q: "twist", E: "twist" }[k]); }, (k) => /^(W|S|Q|E|Up|Down)$/.test(k));
    },
  }, done1));
  const horn = C.define(Object.assign({
    id: "tav-horn", tip: "Tip the horn: a little for a Sip, right back for a Gulp",
    setup: (ctx) => ({ vb: [0, 0, 100, 100], sway: ctx.g.sway || 0 }),
    demo: () => ({ strokes: [[[70, 70], [52, 44]]], line: "Tip the horn back: a little = Sip, far = Gulp" }),
    view(api, pz) {
      api.draw(`<rect class="mgt-table" x="0" y="0" width="100" height="100"/><path class="mgt-mark" d="M50 50L${R1(50 + Math.cos(-2.4) * 40)} ${R1(50 + Math.sin(-2.4) * 40)}"/><g class="mgt-horn" transform="translate(70 70)"><path d="M0 0Q-14 -6 -24 -20L-18 -24Q-8 -10 6 -4Z"/><path class="mead" d="M-22 -21L-18 -24"/></g><text class="mgt-lbl" x="18" y="40">${esc(tr("Sip"))}</text><text class="mgt-lbl" x="18" y="16">${esc(tr("Gulp"))}</text>`);
      api.setHint(esc(tr(api.pc ? "S Sip · G Gulp (or tip it with the mouse)" : "Tip the horn: a little for a Sip, right back for a Gulp")));
      const h = api.svg.querySelector(".mgt-horn"); let s0 = null;
      const drink = (k) => { api.sfx("drink"); api.haptic(k === "gulp" ? "impact" : "tick"); h.setAttribute("transform", `translate(70 70) rotate(${k === "gulp" ? -70 : -30})`); api.fx.burst(56, 52, { n: k === "gulp" ? 14 : 6, kind: "mote", c: [230, 190, 110], speed: 26 }); setTimeout(() => api.done({ k }), api.reduced ? 60 : 340); };
      api.pointer({ down(p) { s0 = p; }, move(p) { if (s0) h.setAttribute("transform", `translate(70 70) rotate(${R1(Math.max(-80, Math.min(0, (p[1] - s0[1]) * 1.5)))})`); }, up(sk) { const dy = sk[sk.length - 1][1] - sk[0][1]; s0 = null; if (dy < -34) drink("gulp"); else if (dy < -8) drink("sip"); else h.setAttribute("transform", "translate(70 70)"); } });
      if (api.pc) api.keys((k, ev, d) => { if (!d) return; api.press(k); drink(k === "G" ? "gulp" : "sip"); }, (k) => k === "S" || k === "G");
    },
  }, done1));
  const dish = C.define(Object.assign({
    id: "tav-dish", tip: "Carry your dish onto the table",
    setup: (ctx) => ({ name: ctx.g.name || "", vb: [0, 0, 100, 100] }),
    demo: () => ({ strokes: [[[50, 84], [50, 34]]], line: "Carry the dish up onto the table" }),
    view(api, pz) {
      api.draw(`<rect class="mgt-table" x="0" y="0" width="100" height="100"/><ellipse class="mgt-spot" cx="50" cy="32" rx="22" ry="9"/><g class="mgt-dish" transform="translate(50 84)"><ellipse rx="12" ry="4.5"/><path d="M-8 -2Q0 -10 8 -2"/></g>`);
      api.setHint(esc(tr("Carry your dish onto the table")));
      const dd = api.svg.querySelector(".mgt-dish"); let s0 = null;
      const put = () => { dd.setAttribute("transform", "translate(50 32)"); api.sfx("eat"); api.haptic("good"); api.fx.burst(50, 28, { n: 10, kind: "mote", speed: 22, c: [255, 220, 160] }); setTimeout(() => api.done({ ok: 1 }), api.reduced ? 60 : 300); };
      api.pointer({ down(p) { s0 = p; }, move(p) { if (s0) dd.setAttribute("transform", `translate(${R1(p[0])} ${R1(p[1])})`); }, up(sk) { s0 = null; const p = sk[sk.length - 1]; if (p[1] < 46) put(); else dd.setAttribute("transform", "translate(50 84)"); } });
      if (api.pc) api.keys((k, ev, d) => { if (d) { api.press(k); put(); } }, (k) => k === "Enter" || k === "Space");
    },
  }, done1));

  /* tavgames.js asks before it writes a move: resolves { act, arg } (maybe changed: Iron Grip's stance comes from the
     gesture) or null (backed out). Without a screen (tests) the move goes straight through. */
  const SEEN = "rotn_mgacts_seen";
  function first(id) { let s = {}; try { s = JSON.parse(localStorage.getItem(SEEN) || "{}"); } catch (e) { s = {}; } const f = !s[id]; if (f) { s[id] = 1; try { localStorage.setItem(SEEN, JSON.stringify(s)); } catch (e) { /* blocked */ } } return f; }
  async function gesture(a, act, arg, d, S, extra = {}) {
    if (typeof document === "undefined" || !document.body || (typeof navigator !== "undefined" && navigator.webdriver && !/[?&]mgtav\b/.test(location.search))) return { act, arg };
    const def = { tvroll: dice, tvcard: card, tvarm: grip, tvdrink: horn, tvdish: dish }[a]; if (!def) return { act, arg };
    const label = { tvroll: "Hearthbones", tvcard: "Ravens' Bid", tvarm: "Iron Grip", tvdrink: "Horn and Hearth", tvdish: "The Feast" }[a];
    const r = await C.play(def, document.body, Object.assign({ c: arg }, extra), { label, hold: false, leave: true, cls: "mcg-ov mga-ov mgt-ov", lesson: first(def.id), labelOf: () => "" });
    if (!r || r.cancelled || (r.answer && r.answer.back)) return null;
    if (r.auto) return { act, arg };
    if (a === "tvarm" && r.answer && r.answer.m) return { act: r.answer.m, arg };
    if (a === "tvdrink" && r.answer && r.answer.k) return { act: r.answer.k, arg };
    return { act, arg };
  }
  return { dice, card, grip, horn, dish, STANCE, stanceOf, gesture };
})();
if (typeof module !== "undefined") module.exports = MGTAVERN;
