/* rigmip.js — RIGMIP: the painted body parts' smaller copies made off the main thread. [firstuse]
   WHY: the first time the painted hero showed up (on the map, in a fight) rig.js decoded each big part picture
   (~300-1000 px) and halved it again and again on the page's own thread: ~3-5 s of frozen screen on a slow phone.
   NOW: as soon as a set's pictures have arrived, a small worker fetches the same files, decodes them and makes the
   very same halvings rig.js makes (each level half the one above, drawn with high-quality smoothing, the same sizes),
   and hands them back as ready pictures. rig.js keeps showing the ink figure for that moment, then puts the painted one
   in with every level already made. Same pictures, same sizes: nothing is drawn smaller or simpler.
   The levels are also kept on the phone (Cache Storage, one cache per build), so the next start skips even the worker's
   decode. Old builds' caches are deleted.
   No worker or no OffscreenCanvas: createImageBitmap does the decode and the halvings (still off the page's thread).
   Neither: rig.js does it the old way. ?nomip turns it off (for measuring). Node tests: off.

     RIGMIP.on()                 → true when levels can be made here
     RIGMIP.make(key, files, n, pics) → Promise<{ [file]: [lv1, lv2, ... lvN] }> (ImageBitmaps); key names the job (one at a time
                                   per key); pics: { [file]: loaded <img> } (handed over instead of fetching the file again)
     RIGMIP.prefer(key)          → that job goes first (your own figure)
     RIGMIP.stats()              → { jobs, cached, worker, fallback, ms, fails } (tests) */
const RIGMIP = (() => {
  const HAS = typeof window !== "undefined" && typeof document !== "undefined" && typeof createImageBitmap === "function" && typeof fetch === "function";
  let off = !HAS;
  try { if (HAS && /[?&]nomip\b/.test(location.search)) off = true; } catch { /* no location */ }
  const st = { jobs: 0, cached: 0, worker: 0, fallback: 0, ms: 0, fails: 0 };
  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

  /* the same sizes rig.js level() makes: each level Math.round(half) of the one above, at least 1 px */
  const half = (w, h) => [Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2))];

  // ---------------------------------------------------------------- the worker (inline: the game folder stays flat)
  const SRC = `
    const half = (w, h) => [Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2))];
    const Q = [], E = []; let busy = false;
    onmessage = (e) => { Q.push(e.data); pump(); };
    /* one job at a time, the pictures first; saving copies for the next start waits until no pictures are asked for */
    async function pump() {
      if (busy) return; busy = true;
      try { while (Q.length || E.length) { if (Q.length) await job(Q.shift()); else await enc(E.shift()); } } finally { busy = false; }
    }
    async function job({ id, items, n, enc }) {
      try {
        const out = {}, keep = {}, xfer = [];
        for (const it of items) {
          const src = it.bm || await createImageBitmap(it.blob, { premultiplyAlpha: "default" });
          let s = src; const lv = [], cs = [];
          for (let i = 1; i <= n; i++) {
            const [w, h] = half(s.width, s.height), c = new OffscreenCanvas(w, h), x = c.getContext("2d");
            x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(s, 0, 0, w, h);
            if (enc) { const c2 = new OffscreenCanvas(w, h); c2.getContext("2d").drawImage(c, 0, 0); cs.push(c2); }
            const b = c.transferToImageBitmap(); s = b; lv.push(b); xfer.push(b);
          }
          src.close();
          out[it.file] = lv; if (enc) keep[it.file] = cs;
        }
        postMessage({ id, ok: true, out }, xfer);
        if (enc) E.push({ id, keep });
      } catch (err) { postMessage({ id, ok: false, err: String(err && err.message || err) }); }
    }
    async function enc({ id, keep }) {   // the levels as small lossless files for the next start
      const bl = {};
      try { for (const f in keep) bl[f] = await Promise.all(keep[f].map((c) => c.convertToBlob({ type: "image/png" }))); } catch (e) { /* not saved: made again next time */ }
      postMessage({ id, blobs: bl });
    }`;
  let W = null, wBad = false, seq = 0;
  const waiting = new Map();
  function worker() {
    if (W || wBad) return W;
    try {
      if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || typeof Blob === "undefined" || typeof URL === "undefined") { wBad = true; return null; }
      const oc = new OffscreenCanvas(1, 1); if (!oc.getContext("2d") || typeof oc.transferToImageBitmap !== "function") { wBad = true; return null; }
      W = new Worker(URL.createObjectURL(new Blob([SRC], { type: "text/javascript" })));
      W.onmessage = (e) => { const d = e.data, w = waiting.get(d.id); if (!w) return; if (d.blobs) { waiting.delete(d.id); w.blobs && w.blobs(d.blobs); return; } if (!d.ok) { waiting.delete(d.id); w.no(new Error(d.err)); return; } if (!w.enc) waiting.delete(d.id); w.yes(d.out); };
      W.onerror = () => { wBad = true; for (const w of waiting.values()) w.no(new Error("worker")); waiting.clear(); try { W.terminate(); } catch { /* gone */ } W = null; };
    } catch { wBad = true; W = null; }
    return W;
  }

  // ---------------------------------------------------------------- the phone's cache (one per build)
  const build = () => { try { return (typeof PATCHNOTES !== "undefined" && PATCHNOTES.LIST && Math.max(0, ...PATCHNOTES.LIST.map((e) => +e.build || 0))) || 0; } catch { return 0; } };
  const CNAME = () => "rotn-rigmip-" + build();
  let cacheP = null;
  function store() {
    if (cacheP) return cacheP;
    cacheP = (async () => {
      try {
        if (typeof caches === "undefined" || !build()) return null;
        const name = CNAME();
        try { for (const k of await caches.keys()) if (/^rotn-rigmip-/.test(k) && k !== name) caches.delete(k); } catch { /* keep going */ }
        return await caches.open(name);
      } catch { return null; }
    })();
    return cacheP;
  }
  const ckey = (file, i) => new URL(`__rigmip/${encodeURIComponent(file)}/${i}`, location.href).href;
  async function fromCache(file, n) {
    const c = await store(); if (!c) return null;
    const rs = await Promise.all(Array.from({ length: n }, (_, i) => c.match(ckey(file, i + 1))));
    if (rs.some((r) => !r)) return null;
    const bl = await Promise.all(rs.map((r) => r.blob()));
    return Promise.all(bl.map((b) => createImageBitmap(b, { premultiplyAlpha: "default" })));
  }
  async function toCache(file, blobs) {
    const c = await store(); if (!c) return;
    try { await Promise.all(blobs.map((b, i) => c.put(ckey(file, i + 1), new Response(b, { headers: { "Content-Type": "image/png" } })))); } catch { /* full: fine */ }
  }

  // ---------------------------------------------------------------- one job: every file of a set
  const jobs = new Map();
  async function fallback(blob, n) {   // no worker: the browser decodes and resizes off the page's thread
    const src = blob instanceof Blob ? await createImageBitmap(blob) : blob; let s = src; const lv = [];
    for (let i = 1; i <= n; i++) { const [w, h] = half(s.width, s.height); const b = await createImageBitmap(s, { resizeWidth: w, resizeHeight: h, resizeQuality: "high" }); s = b; lv.push(b); }
    src.close(); return lv;
  }
  /* one set at a time, the one you see first: prefer(key) (your own figure) jumps the line */
  const line = [], PREF = new Set(); let running = false, nth = 0;
  function next() {
    if (running || !line.length) return;
    line.sort((a, b) => (PREF.has(b.key) ? 1 : 0) - (PREF.has(a.key) ? 1 : 0) || a.at - b.at);
    running = true; line.shift().go();
  }
  const turn = (key) => new Promise((go) => { line.push({ key, go, at: nth++ }); setTimeout(next, 0); });
  const done = () => { running = false; setTimeout(next, 0); };
  function make(key, files, n = 4, pics = null) {
    if (off) return Promise.reject(new Error("off"));
    if (jobs.has(key)) return jobs.get(key);
    st.jobs++;
    const p = (async () => {
      await turn(key);
      const t0 = now();
      try { return await job(files, n, pics, t0); } finally { done(); }
    })();
    p.then(() => jobs.delete(key), () => { st.fails++; jobs.delete(key); });   // the pictures live in rig.js's cache, not here
    jobs.set(key, p);
    return p;
  }
  async function job(files, n, pics, t0) {
    {
      const out = {}, need = [];
      // all at once: on a busy phone every step waits behind a frame, so steps one after another add up to seconds
      const hit = await Promise.all(files.map((f) => fromCache(f, n).catch(() => null)));
      files.forEach((f, i) => { if (hit[i]) { out[f] = hit[i]; st.cached++; } else need.push(f); });
      if (need.length) {
        /* the pictures already loaded are handed over as they are (createImageBitmap of a loaded <img> is cheap: the
           decode itself happens in the worker when it first draws it); no picture: the file is fetched */
        const items = await Promise.all(need.map(async (f) => {
          const im = pics && pics[f];
          if (im && im.complete && im.naturalWidth) { try { return { file: f, bm: await createImageBitmap(im) }; } catch { /* fetch it */ } }
          const r = await fetch(f); if (!r.ok) throw new Error("fetch " + f); return { file: f, blob: await r.blob() };
        }));
        const w = worker(), enc = !!(await store());
        let got = null;
        if (w) {
          try {
            got = await new Promise((yes, no) => { const id = ++seq; waiting.set(id, { yes, no, enc, blobs: (bl) => { for (const f in bl) toCache(f, bl[f]); } }); w.postMessage({ id, items, n, enc }, items.map((it) => it.bm).filter(Boolean)); });
            st.worker++;
          } catch { got = null; }
        }
        if (!got) { got = {}; for (const it of items) got[it.file] = await fallback(it.bm || it.blob, n); st.fallback++; }
        Object.assign(out, got);
      }
      st.ms += now() - t0;
      return out;
    }
  }
  return { on: () => !off, make, prefer: (key) => { PREF.add(key); if (PREF.size > 8) PREF.delete(PREF.values().next().value); }, half, stats: () => ({ ...st }), set off(v) { off = !!v; } };
})();
if (typeof module !== "undefined") module.exports = RIGMIP;
