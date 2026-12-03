/* feelfx.js: the feel pass — how the big moments look and sound. [OURS]
   - QUEST BANNERS, top-left: "Quest started" / "Quest completed" / "Questline completed" / "Job done" slide in from the
     left with an elegant serif title over a gold ink rule that draws itself, with a low gong for a new quest and a short
     brass fanfare for a finished one. The first objective joins the banner as its last line ("Objective: …").
     They come from the same banners as before (polish.js → notify.js decides when, one at a time); this only draws them
     and waits out fights, story scenes and menus. Pure queue: core(), tested in tests/test_feelfx.js.
   - LEVEL-UP FLOURISH, centre (levelup.js asks flourishHTML()): a big level number in a ring of gold rays and diamonds, a
     choir swell, then "Choose what grows" right there.
   - MENU SOUNDS in the classic style (our own, tools/sfxgen.py): a deep soft "thum" when the menu opens and a lighter
     one when it closes, a gentle tick moving through list rows (uisfx.js), a vellum page turn for the Journal, a chime when a perk
     lights up; equip / take off have their own sounds (sfxhooks.js).
   - MUSIC moments (musicdir.js): victory / defeat / level-up / quest stings when their files exist, and the music closes
     in while your heartbeat is pounding. Voices (barks.js) listen to the same sounds.
   Reduced motion: no slides, no rays, everything still shows. Battery saver: the ray ring is drawn still. */
const FEELFX = (() => {
  const DOM = typeof document !== "undefined" && typeof window !== "undefined";
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tr = (s) => { try { return typeof I18N !== "undefined" && I18N.t ? I18N.t(s) : s; } catch (e) { return s; } };
  const play = (n, d = 0) => { try { if (typeof SOUND !== "undefined") SOUND.fx(n, d); } catch (e) { /* sound never breaks the game */ } };

  // ------------------------------------------------------------ which banners are quest banners (pure)
  const KIND = [
    [/^(Quest started|Rozpoczęto zadanie|New quest|Nowe zadanie)$/i, "start"],
    [/^(Quest completed|Zadanie ukończone)$/i, "done"],
    [/^(Questline completed|Wątek ukończony)$/i, "line"],
    [/^(Job done|Zlecenie wykonane)$/i, "job"],
  ];
  function questKind(kind, title) {
    if (kind !== "quest") return null;
    const t = String(title || "").trim();
    for (const [re, k] of KIND) if (re.test(t)) return k;
    return null;
  }

  // ------------------------------------------------------------ the banner queue (pure: the clock and the screen are passed in)
  const LIFE = { start: 4600, done: 4200, line: 4800, job: 3600 };
  function core() {
    const queue = [];
    let cur = null;
    /* a banner: { kind, title, name, icon } → its place in line */
    function push(o, now) {
      const last = queue[queue.length - 1] || null;
      if ((last || cur) && o.kind === "objective") {   // the objective joins the quest banner it belongs to
        const host = last || cur;
        if (host.kind === "start" && !host.objective) { host.objective = o.name; if (host === cur) host.dirty = true; return "joined"; }
        return "dropped";
      }
      if (o.kind === "objective") return "dropped";
      if (queue.some((q) => q.kind === o.kind && q.name === o.name) || (cur && cur.kind === o.kind && cur.name === o.name)) return "merged";
      queue.push({ ...o, t: now });
      if (queue.length > 5) queue.splice(0, queue.length - 5);   // a flood (old save catching up): the newest few
      return "queued";
    }
    /* scr = { fight, scene, menu } → the banner to show now, or null */
    function tick(now, scr = {}) {
      if (cur && now >= cur.end) cur = null;
      if (cur || !queue.length || scr.fight || scr.scene || scr.menu) return null;
      cur = queue.shift();
      cur.start = now; cur.end = now + (LIFE[cur.kind] || 4000);
      return cur;
    }
    return { push, tick, queue, get cur() { return cur; } };
  }

  // ------------------------------------------------------------ drawing the banner
  const C = core();
  const LABEL = { start: "Quest started", done: "Quest completed", line: "Questline completed", job: "Job done" };
  const reduce = () => { try { return typeof MOTION !== "undefined" ? !MOTION.on() : matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  const saver = () => { try { return typeof PERFMODE !== "undefined" && !!PERFMODE.saver(); } catch (e) { return false; } };
  /* the gold ink rule: a long stroke with a small diamond and a curl at the end */
  const RULE = `<svg class="qbn-rule" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M2 6 H262 M262 6 l6 -4 l6 4 l-6 4 z M276 6 c8 0 12 -4 18 -3"/></svg>`;
  function html(b) {
    return `<div class="qbn qbn-${b.kind}" role="status">${b.icon ? `<span class="qbn-ic">${b.icon}</span>` : ""}<div class="qbn-tx"><small>${esc(tr(LABEL[b.kind]))}</small><b>${esc(b.name)}</b>${RULE}${b.objective ? `<p class="qbn-ob"><i>${esc(tr("Objective"))}:</i> ${esc(b.objective)}</p>` : ""}</div></div>`;
  }
  function host() {
    let el = document.getElementById("qbanner");
    if (!el) { el = document.createElement("div"); el.id = "qbanner"; el.setAttribute("aria-live", "polite"); document.body.appendChild(el); }
    return el;
  }
  function screen() {
    if (!DOM || !document.body) return {};
    const fight = (typeof TB !== "undefined" && !!TB.open) || !!document.querySelector("#tbf, #tbwatch, #lockpick, #pickgame");
    let scene = false; try { scene = typeof SCENES !== "undefined" && !!SCENES.playing; } catch (e) { /* none */ }
    const menu = !!document.querySelector("#sky, #lvlpick, .cg-over, .pvote");
    return { fight, scene, menu };
  }
  let lastQuestFx = -1e9, timer = 0;
  const ms = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  function pump() {
    if (!DOM) return;
    clearTimeout(timer); timer = 0;
    const now = ms(), cur0 = C.cur;
    if (cur0 && cur0.dirty) {   // an objective joined the banner on screen
      cur0.dirty = false;
      const n = document.querySelector("#qbanner .qbn:last-child .qbn-tx");
      if (n && !n.querySelector(".qbn-ob")) n.insertAdjacentHTML("beforeend", `<p class="qbn-ob"><i>${esc(tr("Objective"))}:</i> ${esc(cur0.objective)}</p>`);
      cur0.end = Math.max(cur0.end, now + 2600);
    }
    const b = C.tick(now, screen());
    if (b) show(b);
    if (C.cur || C.queue.length) timer = setTimeout(pump, C.cur ? Math.max(120, Math.min(700, C.cur.end - now + 30)) : 600);
  }
  function show(b) {
    const el = host();
    el.querySelectorAll(".qbn").forEach((n) => n.remove());
    el.insertAdjacentHTML("beforeend", html(b));
    const n = el.lastElementChild;
    if (reduce()) n.classList.add("still");
    if (b.kind === "start") play("quest-start");
    else if (ms() - lastQuestFx > 2000) play("quest-done");   // the game already rang its own quest sound: don't stack two
    const life = b.end - b.start;
    setTimeout(() => { n.classList.add("out"); setTimeout(() => n.remove(), reduce() ? 0 : 420); }, life - (reduce() ? 0 : 420));
  }
  function push(o) { const r = C.push(o, ms()); pump(); return r; }

  /* polish.js draws every banner when notify.js says so: quest ones come here instead */
  function hookBanners() {
    if (typeof POLISH === "undefined" || !POLISH.raw || POLISH.raw.__qbn) return;
    const raw0 = POLISH.raw;
    POLISH.raw = function (kind, title, big, icon = "", life = 0) {
      try {
        const k = questKind(kind, title);
        if (k) { push({ kind: k, name: String(big || ""), icon }); return; }
        if (kind === "objective" && (C.cur || C.queue.length)) { const r = push({ kind: "objective", name: String(big || "") }); if (r === "joined") return; }
      } catch (e) { /* fall back to the old banner */ }
      return raw0.apply(this, arguments);
    };
    POLISH.raw.__qbn = true;
    /* the objective that comes right behind its "Quest started" joins it at once, instead of waiting its own turn */
    const ban0 = POLISH.banner;
    POLISH.banner = function (kind, title, big) {
      try {
        const host = C.queue[C.queue.length - 1] || C.cur;
        if (kind === "objective" && host && host.kind === "start" && !host.objective && push({ kind: "objective", name: String(big || "") }) === "joined") return;
      } catch (e) { /* the usual way */ }
      return ban0.apply(this, arguments);
    };
  }

  // ------------------------------------------------------------ the level-up flourish (levelup.js)
  /* the ring behind the big number: 12 rays and 8 diamonds (drawn still on battery saver / reduced motion) */
  function flourishHTML(level, canChoose) {
    const rays = Array.from({ length: 12 }, (_, i) => `<i style="--r:${i * 30}deg"></i>`).join("");
    const gems = Array.from({ length: 8 }, (_, i) => `<b style="--r:${i * 45 + 22.5}deg"></b>`).join("");
    const still = reduce() || saver() ? " still" : "";
    return `<div class="lvf${still}" aria-hidden="true"><div class="lvf-rays">${rays}</div><div class="lvf-gems">${gems}</div><div class="lvf-ring"></div></div>`
      + (canChoose ? `<button class="btn sm pri lvf-go" data-lvf="go">${esc(tr("Choose what grows"))}</button>` : "");
  }
  if (DOM) document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-lvf=go]"); if (!b) return;
    e.stopPropagation();
    try { b.closest(".lvn")?.classList.add("out"); if (typeof LEVELUP !== "undefined") LEVELUP.open(); } catch (x) { /* the Skills screen still asks */ }
  }, true);

  // ------------------------------------------------------------ sounds: menu open/close, list ticks, perks, stings, tension
  function hookSound() {
    if (typeof SOUND === "undefined" || SOUND.fx.__feel) return;
    const fx0 = SOUND.fx.bind(SOUND);
    let tenseT = 0;
    SOUND.fx = function (name, delay, opts) {
      const r = fx0(name, delay, opts);
      try {
        if (name === "quest" || name === "quest-add") lastQuestFx = ms();
        if (name === "victory") SOUND.sting("victory");
        else if (name === "death") SOUND.sting("defeat");
        else if (name === "levelup-swell") SOUND.sting("levelup");
        else if (name === "quest-done") SOUND.sting("quest");
        else if (name === "heartbeat") { SOUND.tension(1); clearTimeout(tenseT); tenseT = setTimeout(() => SOUND.tension(0), 2800); }
        if (typeof BARKS !== "undefined") BARKS.onFx(name);
      } catch (e) { /* never break the game */ }
      return r;
    };
    SOUND.fx.__feel = true;
  }
  /* the menu (#sky), the level-up pillars: a deep "thum" opening, a lighter one closing */
  function hookMenus() {
    if (!DOM || typeof MutationObserver === "undefined" || !document.body) return;
    let open = !!document.getElementById("sky");
    new MutationObserver(() => {
      const now = !!document.getElementById("sky");
      if (now !== open) { open = now; play(now ? "menu-open" : "menu-close"); }
    }).observe(document.body, { childList: true });
  }
  /* a perk lighting up (the player's own, right after a tap) */
  function hookPerks() {
    if (typeof PERKS === "undefined" || !PERKS.take || PERKS.take.__feel) return;
    const t0 = PERKS.take;
    let tapAt = -1e9;
    if (DOM) document.addEventListener("pointerdown", () => { tapAt = ms(); }, { capture: true, passive: true });
    PERKS.take = function (s, id) {
      const before = s && s.perks ? s.perks[id] || 0 : 0, r = t0.apply(this, arguments);
      try {
        const mine = DOM && window.__dbg && window.__dbg.save && window.__dbg.save() === s;
        if (mine && ms() - tapAt < 1500 && s.perks && (s.perks[id] || 0) > before) play("perk", 0.05);
      } catch (e) { /* never break the game */ }
      return r;
    };
    PERKS.take.__feel = true;
  }
  /* Polish players: ask for the accented letters' font parts early, so canvas text and the first screen don't flash a fallback */
  function warmFonts() {
    try {
      if (!DOM || !document.fonts || typeof I18N === "undefined" || I18N.lang() !== "pl") return;
      for (const f of ['600 16px "Cormorant Garamond"', '700 16px "Cinzel"', '500 16px "Barlow Semi Condensed"', '600 16px "Barlow Condensed"']) document.fonts.load(f, "ąęłśż").catch(() => {});
    } catch (e) { /* fonts load on their own */ }
  }
  function mount() { hookBanners(); hookSound(); hookMenus(); hookPerks(); warmFonts(); }
  if (DOM) { if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount); }
  return { questKind, core, LIFE, html, push, pump, flourishHTML, C, mount };
})();
if (typeof module !== "undefined") module.exports = FEELFX;
