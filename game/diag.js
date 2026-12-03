/* diag.js: the Diagnostics screen. [OURS] [blackmap2]
   We can't read the console on a player's phone, so this screen shows, in plain words, what the game knows about
   itself, ready for a screenshot: the build, the phone's browser engine (WebView), screen size and pixel density,
   memory, the last 20 errors (failed parts of start-up and of the 1 s update, uncaught errors, failed promises),
   every drawing surface (canvas) on screen with its size, its real pixel size, whether the phone took its drawing
   memory away (context lost) and when it last drew, and pictures that failed to load.
   Open: Menu → (Settings) Help → Diagnostics. The same data goes with every Report a problem (bugreport.js).
   It also listens for contextlost / contextrestored on every canvas and tells the owner of a tracked canvas (the map)
   to paint it again. */
const DIAG = (() => {
  const HAS_DOM = typeof document !== "undefined" && typeof document.createElement === "function";
  const W = typeof window !== "undefined" ? window : null;
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const now = () => Date.now();
  const hhmmss = (t) => { const d = new Date(t); return [d.getHours(), d.getMinutes(), d.getSeconds()].map((x) => String(x).padStart(2, "0")).join(":"); };
  const ERR_MAX = 20, IMG_MAX = 20;

  // ---------------------------------------------------------------- errors
  const errs = [];   // { t, kind, text }
  const msgOf = (e) => { if (e instanceof Error) return (e.message || String(e)) + (e.stack ? " @ " + String(e.stack).split("\n").slice(1, 3).map((l) => l.trim()).join(" ") : ""); if (typeof e === "string") return e; try { return JSON.stringify(e); } catch (x) { return String(e); } };
  function err(kind, e) {
    errs.push({ t: now(), kind, text: String(msgOf(e)).replace(/\s+/g, " ").slice(0, 300) });
    while (errs.length > ERR_MAX) errs.shift();
  }
  const failed = {};   // part → first error (start-up steps, update steps, map frame)
  function fail(tag, e) { if (!failed[tag]) { failed[tag] = { t: now(), text: String(msgOf(e)).replace(/\s+/g, " ").slice(0, 200) }; err("part " + tag, e); } }

  // ---------------------------------------------------------------- canvases
  const tracked = {};   // name → { el, lost, lostAt, restoredAt, draws, lastDraw, err, onRestore }
  function track(name, el, onRestore) {
    if (!el) return;
    const t = tracked[name] || (tracked[name] = { lost: false, lostAt: 0, restoredAt: 0, draws: 0, lastDraw: 0, err: "" });
    t.onRestore = onRestore || t.onRestore || null;
    if (t.el === el) return; t.el = el;
  }
  function drew(name) { const t = tracked[name]; if (t) { t.draws++; t.lastDraw = now(); t.err = ""; } }
  function canvasFail(name, e) { const t = tracked[name]; if (t) t.err = String(msgOf(e)).slice(0, 160); }
  const lostAt = new WeakMap();   // any canvas in the page → { lost, at }
  function onLost(e) {
    const c = e.target; if (!c || c.tagName !== "CANVAS") return;
    lostAt.set(c, { lost: true, at: now() });
    err("canvas", `drawing memory lost (${e.type}) on ${label(c)}`);
    for (const t of Object.values(tracked)) if (t.el === c) { t.lost = true; t.lostAt = now(); }
    if (e.type === "webglcontextlost") try { e.preventDefault(); } catch (x) { /* lets it come back */ }
  }
  function onRestored(e) {
    const c = e.target; if (!c || c.tagName !== "CANVAS") return;
    lostAt.set(c, { lost: false, at: now() });
    err("canvas", `drawing memory back (${e.type}) on ${label(c)}`);
    for (const t of Object.values(tracked)) if (t.el === c) { t.lost = false; t.restoredAt = now(); try { t.onRestore?.(); } catch (x) { err("canvas", x); } }
  }
  function label(c) {
    const cls = typeof c.className === "string" && c.className ? "." + c.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
    const par = c.parentElement, pid = par ? (par.id ? "#" + par.id : typeof par.className === "string" && par.className ? "." + par.className.trim().split(/\s+/)[0] : par.tagName.toLowerCase()) : "";
    return (c.id ? "#" + c.id : "canvas" + cls) + (c.id ? "" : pid ? " in " + pid : "");
  }
  function canvases() {
    if (!HAS_DOM) return [];
    const out = [], seen = new Set();
    const row = (c, name) => {
      seen.add(c);
      const r = c.getBoundingClientRect ? c.getBoundingClientRect() : { width: 0, height: 0 };
      const t = Object.values(tracked).find((x) => x.el === c), l = lostAt.get(c);
      let lost = !!(t?.lost || l?.lost);
      try { const ctx = c.__dgCtx; if (ctx && typeof ctx.isContextLost === "function" && ctx.isContextLost()) lost = true; } catch (x) { /* old WebView */ }
      out.push({ name, css: `${Math.round(r.width)}x${Math.round(r.height)}`, px: `${c.width}x${c.height}`, mpx: Math.round((c.width * c.height) / 1e5) / 10, lost,
        shown: r.width > 0 && r.height > 0, draws: t ? t.draws : null, last: t && t.lastDraw ? hhmmss(t.lastDraw) : null, err: t?.err || "" });
    };
    for (const [n, t] of Object.entries(tracked)) if (t.el && t.el.isConnected) row(t.el, n);
    for (const c of document.querySelectorAll("canvas")) if (!seen.has(c)) row(c, label(c));
    return out.sort((a, b) => (a.draws != null ? -1 : 0) - (b.draws != null ? -1 : 0) || b.mpx - a.mpx).slice(0, 14);
  }

  // ---------------------------------------------------------------- pictures that failed to load
  const imgs = [];   // { t, file }
  let imgOk = 0;
  const fileOf = (u) => String(u || "").split("?")[0].split("/").pop().slice(0, 60) || "(no name)";
  function sizeOf(url) {
    try { const e = performance.getEntriesByName(url)[0]; return e && e.encodedBodySize ? Math.round(e.encodedBodySize / 1024) + " KB" : ""; } catch (x) { return ""; }
  }
  function imgFail(src) {
    if (!src || /^data:/.test(src)) return;
    const file = fileOf(src);
    if (imgs.some((x) => x.file === file)) return;
    imgs.push({ t: now(), file, size: sizeOf(src) }); while (imgs.length > IMG_MAX) imgs.shift();
  }
  function hookImages() {
    if (!W || typeof HTMLImageElement === "undefined") return;
    try {
      const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
      if (!d || !d.set || d.set.__dg) return;
      const set = function (v) { if (!this.__dg) { this.__dg = 1; this.addEventListener("error", () => imgFail(this.currentSrc || this.src)); this.addEventListener("load", () => { imgOk++; }); } return d.set.call(this, v); };
      set.__dg = 1;
      Object.defineProperty(HTMLImageElement.prototype, "src", { configurable: true, enumerable: d.enumerable, get: d.get, set });
    } catch (x) { /* can't watch pictures here: the list stays empty */ }
    W.addEventListener("error", (e) => { const t = e.target; if (t && t !== W && t.tagName === "IMG" && !t.__dg) imgFail(t.currentSrc || t.src); }, true);   // <img> in the page
  }
  // remember each canvas's 2D context, so the screen can ask it "lost?" without creating one
  function hookContexts() {
    if (typeof HTMLCanvasElement === "undefined") return;
    try {
      const gc = HTMLCanvasElement.prototype.getContext;
      if (gc.__dg) return;
      const wrapped = function (type, ...a) { const ctx = gc.call(this, type, ...a); if (ctx && type === "2d" && !this.__dgCtx) try { this.__dgCtx = ctx; } catch (x) { /* frozen */ } return ctx; };
      wrapped.__dg = 1; HTMLCanvasElement.prototype.getContext = wrapped;
    } catch (x) { /* fine without */ }
  }

  // ---------------------------------------------------------------- the device
  function build() {   // the newest numbered build in the patch notes (a hidden campaign note on top has build 0), and the app's own if it said
    let b = null;
    try { if (typeof PATCHNOTES !== "undefined") b = Math.max(...PATCHNOTES.LIST.map((n) => +n.build || 0)) || null; } catch (e) { /* no notes */ }
    try { const rv = typeof location !== "undefined" && /[?&]rv=(\d+)/.exec(location.search); if (rv) b = `${b} (app ${rv[1]})`; } catch (e) { /* no url */ }
    return b;
  }
  function engine(ua) {
    const m = /Chrome\/([\d.]+)/.exec(ua), wv = /; wv\)/.test(ua) || /Version\/[\d.]+ Chrome/.test(ua);
    const a = /Android ([\d.]+)/.exec(ua);
    return [a ? "Android " + a[1] : "", m ? (wv ? "WebView " : "Chrome ") + m[1] : /Firefox\/[\d.]+/.test(ua) ? (/Firefox\/[\d.]+/.exec(ua) || [""])[0].replace("/", " ") : "", /Electron\//.test(ua) ? "PC app" : ""].filter(Boolean).join(" · ") || "unknown";
  }
  function device() {
    const n = typeof navigator !== "undefined" ? navigator : {}, ua = n.userAgent || "";
    const scr = W && W.screen ? `${W.screen.width}x${W.screen.height}` : "";
    return {
      build: build(), app: W && W.Capacitor?.isNativePlatform?.() ? "Android app" : /Electron\//.test(ua) ? "PC app" : "browser",
      engine: engine(ua), ua: ua.slice(0, 220),
      window: W ? `${W.innerWidth}x${W.innerHeight}` : "", screen: scr, dpr: W ? Math.round((W.devicePixelRatio || 1) * 100) / 100 : 1,
      memory: n.deviceMemory ? n.deviceMemory + " GB" : "not told", cores: n.hardwareConcurrency || null,
      heap: W && W.performance && performance.memory ? `${Math.round(performance.memory.usedJSHeapSize / 1048576)} / ${Math.round(performance.memory.jsHeapSizeLimit / 1048576)} MB` : null,
      lang: (() => { try { return I18N.lang(); } catch (e) { return n.language || ""; } })(),
      uptime: W && W.performance ? Math.round(performance.now() / 1000) + " s" : null,
    };
  }
  function logLines() { try { return typeof BUGREPORT !== "undefined" ? BUGREPORT.lines().slice(-ERR_MAX) : []; } catch (e) { return []; } }

  /* everything, for a bug report (kept small) */
  function snapshot() {
    return { device: device(), failed: { ...failed }, errors: errs.map((e) => `${hhmmss(e.t)} ${e.kind}: ${e.text}`),
      canvases: canvases().map((c) => `${c.name} ${c.css} css, ${c.px} px${c.lost ? ", LOST" : ""}${c.draws != null ? `, ${c.draws} draws, last ${c.last || "never"}` : ""}${c.err ? ", error: " + c.err : ""}`),
      images: { ok: imgOk, failed: imgs.map((x) => x.file + (x.size ? ` (${x.size})` : "")) } };
  }

  // ---------------------------------------------------------------- the screen
  let box = null;
  const pl = () => { try { return typeof I18N !== "undefined" && I18N.lang() === "pl"; } catch (e) { return false; } };
  const L = (en, p) => (pl() ? p : en);   // the screen is written in both languages here (numbers and file names mixed in)
  function html() {
    const d = device(), cs = canvases(), f = Object.entries(failed), log = logLines();
    const row = (k, v) => `<div class="dgrow"><span>${esc(k)}</span><b>${esc(v ?? "—")}</b></div>`;
    const lostAny = cs.some((c) => c.lost);
    const app = { "Android app": L("Android app", "aplikacja na Androida"), "PC app": L("PC app", "aplikacja na PC"), browser: L("browser", "przeglądarka") }[d.app] || d.app;
    return `<div class="sheet dgsheet" role="dialog" aria-modal="true" aria-labelledby="dgh">
      <h2 id="dgh">${L("Diagnostics", "Diagnostyka")}</h2>
      <p class="mute dgsub">${L("Take a screenshot of this screen and send it to us if something looks wrong.", "Zrób zrzut tego ekranu i wyślij nam, jeśli coś wygląda źle.")}</p>
      <h3>${L("Game and phone", "Gra i telefon")}</h3>
      ${row(L("Build", "Wersja"), d.build)}${row(L("Runs as", "Działa jako"), app)}${row(L("Browser engine", "Silnik przeglądarki"), d.engine)}${row(L("Window", "Okno"), d.window)}${row(L("Screen", "Ekran"), d.screen)}${row(L("Pixel density", "Gęstość pikseli"), d.dpr)}${row(L("Memory", "Pamięć"), d.memory === "not told" ? L("not told", "nie podaje") : d.memory)}${d.heap ? row(L("Game memory", "Pamięć gry"), d.heap) : ""}${row(L("Language", "Język"), d.lang)}${row(L("Running for", "Działa od"), d.uptime)}
      <p class="dgua">${esc(d.ua)}</p>
      <h3>${L("Parts that failed", "Części, które zawiodły")}</h3>
      ${f.length ? f.map(([k, v]) => `<p class="dgerr"><b>${esc(k)}</b> ${esc(hhmmss(v.t))}: ${esc(v.text)}</p>`).join("") : `<p class="mute">${L("None. Everything started.", "Żadne. Wszystko ruszyło.")}</p>`}
      <h3>${L("Drawing surfaces", "Powierzchnie rysowania")}</h3>
      ${lostAny ? `<p class="dgerr">${L("The phone took drawing memory away from a surface.", "Telefon zabrał grze pamięć potrzebną do rysowania jednego z obrazów.")}</p>` : ""}
      <div class="dgcv">${cs.length ? cs.map((c) => `<p><b>${esc(c.name)}</b> ${esc(c.css)} · ${esc(c.px)} px${c.lost ? ` · <em>${L("LOST", "UTRACONA")}</em>` : ""}${!c.shown ? " · " + L("hidden", "ukryta") : ""}${c.draws != null ? ` · ${L("drawn", "rysowana")} ${c.draws}×, ${L("last", "ostatnio")} ${esc(c.last || L("never", "nigdy"))}` : ""}${c.err ? ` · <em>${esc(c.err)}</em>` : ""}</p>`).join("") : `<p class="mute">${L("None on screen.", "Brak na ekranie.")}</p>`}</div>
      <h3>${L("Pictures", "Obrazki")}</h3>
      <p>${L("Loaded", "Wczytane")}: ${imgOk} · ${L("failed", "nieudane")}: ${imgs.length}</p>
      ${imgs.map((x) => `<p class="dgerr">${esc(x.file)}${x.size ? " · " + esc(x.size) : ""} · ${esc(hhmmss(x.t))}</p>`).join("")}
      <h3>${L("Last errors", "Ostatnie błędy")}</h3>
      <div class="dglog" translate="no">${log.length ? log.map((l) => `<p>${esc(l)}</p>`).join("") : errs.length ? errs.map((e) => `<p>${esc(hhmmss(e.t) + " " + e.kind + ": " + e.text)}</p>`).join("") : `<p class="mute">${L("No errors.", "Brak błędów.")}</p>`}</div>
      <div class="grid2"><button type="button" class="btn" data-diag="report">${L("Report a problem", "Zgłoś problem")}</button><button type="button" class="btn pri" data-diag="close">${L("Close", "Zamknij")}</button></div>
    </div>`;
  }
  function open() {
    if (!HAS_DOM) return false;
    close();
    box = document.createElement("div"); box.id = "diag"; box.className = "modal diagm";
    box.innerHTML = html();
    document.body.appendChild(box);
    box.addEventListener("click", (e) => {
      const b = e.target.closest?.("[data-diag]"); if (!b && e.target === box) return close();
      if (!b) return;
      if (b.dataset.diag === "close") close();
      else if (b.dataset.diag === "report") { close(); if (typeof BUGREPORT !== "undefined") BUGREPORT.open(); }
    });
    return true;
  }
  function close() { if (box) { box.remove(); box = null; } }
  const isOpen = () => !!box;
  const settingsHTML = () => `<button class="btn dgbtn" data-diag="open" style="width:100%;margin-top:8px">${L("Diagnostics", "Diagnostyka")}</button><p class="mute" style="font-size:12px;margin-top:4px">${L("Build, phone and error details, for a screenshot.", "Wersja, telefon i błędy, do zrzutu ekranu.")}</p>`;

  // ---------------------------------------------------------------- start
  if (HAS_DOM && W) {
    hookImages(); hookContexts();
    document.addEventListener("contextlost", onLost, true); document.addEventListener("contextrestored", onRestored, true);   // events on canvases: caught on the way down
    document.addEventListener("webglcontextlost", onLost, true); document.addEventListener("webglcontextrestored", onRestored, true);
    W.addEventListener("error", (e) => { if (e.target === W || !e.target || !e.target.tagName) err("uncaught", (e.message || "error") + (e.filename ? ` ${fileOf(e.filename)}:${e.lineno}:${e.colno}` : "")); });
    W.addEventListener("unhandledrejection", (e) => err("promise", e?.reason ?? "rejected"));
    document.addEventListener("click", (e) => { if (e.target?.closest?.("[data-diag=open]")) { e.preventDefault(); open(); } });
  }
  return { err, fail, failed: () => ({ ...failed }), track, drew, canvasFail, canvases, imgFail, device, engine, snapshot, html, open, close, isOpen, settingsHTML,
    _reset() { errs.length = 0; imgs.length = 0; imgOk = 0; for (const k of Object.keys(failed)) delete failed[k]; for (const k of Object.keys(tracked)) delete tracked[k]; close(); } };
})();
if (typeof module !== "undefined") module.exports = DIAG;
