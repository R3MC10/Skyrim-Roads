// Robust static server for the screen tests.
//
// `python -m http.server` refuses connections when the game asks for its ~500 scripts at once on a busy
// machine (seen on Windows: 854 of 1500 parallel requests refused). Each refused script shows up as a
// fake page error like "CLANS is not defined" or "HOLDRULE is not defined". Node's server takes them all.
//
// Usage:  node serve.js PORT [DIR]        (DIR defaults to ../game next to this file)
const http = require("http"), fs = require("fs"), path = require("path");
const port = +(process.argv[2] || 8765);
const root = path.resolve(process.argv[3] || path.join(__dirname, "..", "game"));
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json",
  ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".webmanifest": "application/manifest+json",
};
const server = http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(req.url.split("?")[0]); } catch (e) { res.writeHead(400); return res.end(); }
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.stat(f, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end(); }
    const type = TYPES[path.extname(f).toLowerCase()] || "application/octet-stream";
    if (path.basename(f) === "release_build.js" && (process.env.PRERELEASE || /[?&]prerelease/.test(req.headers.referer || ""))) {
      // Test-only: play the game as it was BEFORE the release (the previous builds had no release_build.js), e.g. to
      // make an "old" hero for the wipe tests. Page URL ?prerelease (seen here through the Referer) or PRERELEASE=1.
      const out = Buffer.from("/* release_build.js skipped by the test server (?prerelease) */\n", "utf8");
      res.writeHead(200, { "Content-Type": type, "Content-Length": out.length, "Cache-Control": "no-store" });
      return res.end(req.method === "HEAD" ? undefined : out);
    }
    if (path.basename(f) === "index.html") {
      // Screen tests get a few test-only defaults added to the page (real players are unaffected: only this test server does it).
      return fs.readFile(f, "utf8", (e, html) => {
        if (e) { res.writeHead(500); return res.end(); }
        // …and, like a veteran, see every feature (featlock.js "Show all features"), so tests of a screen don't trip over
        // the new-player unlock order. Tests of the unlock order itself use ?flk… (or SHOW_UNLOCKS=1).
        const flk = process.env.SHOW_UNLOCKS ? "" : `if(!/[?&]flk/.test(location.search)&&localStorage.getItem("rotn_showall")==null)localStorage.setItem("rotn_showall","1");`;
        // …and sees a town as the plain list, not the full-screen place scene (locscreen.js), unless the test asks
        // for the scene with ?locscene. Only an unset choice is answered; a test that picks a mode keeps it.
        const loc = `if(!/[?&]locscene/.test(location.search)){const g=Storage.prototype.getItem;Storage.prototype.getItem=function(k){const v=g.call(this,k);return v==null&&/^ux_locmode_/.test(k)?"list":v};}`;
        // …and plays the touch mini-games (the tests press their keys/taps), unless a test asks for Auto/PC with ?mgauto.
        const mg = `if(!/[?&]mgauto/.test(location.search)){const p=JSON.parse(localStorage.getItem("rotn_prefs")||"{}");if(!p.tbGamesCtl){p.tbGamesCtl="phone";localStorage.setItem("rotn_prefs",JSON.stringify(p));}}`;
        // Chargen starts heroes in prisoner rags and hands the kit back by a "Your belongings" card on the first trip
        // (no intro with ?notut). That card covers the screen in every test that makes a hero, so the test server skips
        // the rags start unless the URL asks for it (?kitcard, or ?intro which plays the escape). Players unaffected.
        const kit = `if(!/[?&](kitcard|intro)/.test(location.search))addEventListener("load",()=>{try{if(typeof CGORIGIN!=="undefined")CGORIGIN.prison=function(){}}catch(e){}});`;
        // A test that jumps the hero to a high level gets a big "Level N: … unlocked" card (rewards.js) a moment later, on
        // top of whatever it taps next; the same for the "New: <feature>" cards when a feature opens (rw:fl:) and the milestone cards
        // ("Your first shout", "… joins you", "Your first horse", a legendary find: rw:w:/f:/h:/i:/d:) that tests trip over when they set up a hero. Skipped unless the URL asks for them (?rwcards, or ?flk for the new-player flow).
        const rw = `if(!/[?&](rwcards|flk)/.test(location.search))addEventListener("load",()=>{try{if(typeof NOTICES!=="undefined"&&NOTICES.scene){const s0=NOTICES.scene;NOTICES.scene=function(k,run){return /^rw:/.test(k)?"seen":s0.apply(this,arguments)}}}catch(e){}});`;
        // The new campaign is RELEASED (release_build.js), so a real player has it on. Older screen tests were written for the
        // classic game: they run with the campaign off unless they ask for it (?nc2=1, ?released, or set rotn_nc2 themselves).
        const nc2 = `if(/[?&](nc2=1|released|nc2rel)/.test(location.search)){if(localStorage.getItem("rotn_nc2_t")){localStorage.removeItem("rotn_nc2");localStorage.removeItem("rotn_nc2_t");}}else if(localStorage.getItem("rotn_nc2")==null){localStorage.setItem("rotn_nc2","0");localStorage.setItem("rotn_nc2_t","1");}`;
        const inj = `<script>try{${kit}${rw}${nc2}${loc}${mg}${flk}}catch(e){}</script>`;
        // …and gets the test-only samples (testsamples.js: sample companions, trinkets, the demo scene) that tests use
        // as fixtures; players never load that file. ?nosamples (or NOSAMPLES=1) shows the page exactly as players get it.
        const smp = process.env.NOSAMPLES || /[?&]nosamples/.test(req.url) ? "" : '<script src="testsamples.js"></script>';
        const out = Buffer.from(html.replace(/<head([^>]*)>/i, (m) => m + inj).replace('<script src="compdata.js"></script>', (m) => m + smp), "utf8");
        res.writeHead(200, { "Content-Type": type, "Content-Length": out.length, "Cache-Control": "no-store" });
        res.end(req.method === "HEAD" ? undefined : out);
      });
    }
    res.writeHead(200, { "Content-Type": type, "Content-Length": st.size, "Cache-Control": "no-store" });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(f).pipe(res);
  });
});
server.listen({ port, host: "127.0.0.1", backlog: 2048 }, () => console.log(`serving ${root} on ${port}`));
