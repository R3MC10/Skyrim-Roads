/* ncrelease.js: the RELEASE STEP of the new campaign (CAMPAIGN2.md). [OURS]
   Remigiusz chose to start everyone fresh when the new campaign launches (survey v2-91). He will be asked once more
   right before launch, so this mechanism is READY BUT OFF:
     - config.wipe = false  → nothing happens, old characters keep playing (also safe with the campaign on).
     - config.wipe = true   → on the first start after release, a character made before the release is BACKED UP
       (a full backup code added to the list in localStorage "rotn_prerelease_<id>" plus the normal 3 automatic backups) and the game
       starts at the title screen with no character. The backup can be restored any time: NCRELEASE.undo() or
       pasting the code in Settings → Backups. Nothing is ever deleted without a backup first.
   How it gets turned on later (any one): the server's GET /api/version answering { ncRelease: { id, wipe: true } }
   (read by NCRELEASE.fromServer), window.ROTN_RELEASE = { id, wipe: true } in a build, or NCRELEASE.config(...) in tests.
   Characters made after the release carry S.nc2rel = <id> (stamped on every save while wipe is on), so they are never wiped.
   ACCOUNT-SAFE (nc-wipe): the wipe never deletes anything on the server.
     - ui.js boot: after a wipe, this device gets a NEW character id and its account link is cleared (Store.newIdentity,
       ACCOUNT.release), so the fresh hero becomes a new account character and the old one stays on the account untouched.
     - account.js play()/usecloud: an old character coming from the account is shelved (incoming) instead of loaded:
       it goes into this device's release backups (Settings → Restore → "before the new campaign") and stays on the account.
     - FULL WIPE (Remigiusz, release Fri 4 Dec 2026): players can NOT restore an old hero. The release copies are an
       owner-only emergency copy: never in the player's Restore list (hidesBackup also hides automatic copies taken before
       the release), and ui.js refuses to restore any old hero. Owner path: NCRELEASE.undo() in the console gives the
       save back; NCRELEASE.keep(save) marks it so the wipe leaves it alone (see RELEASE.md). The account copy stays too.
     - Store.wipe({ archive: true }) in shared mode copies the server save to data/users/<uid>/prerelease before deleting,
       and doesn't delete at all if that copy fails. */
const NCRELEASE = (() => {
  let cfg = { id: "nc2-r1", wipe: false, live: false };   // live = the server says the new campaign is released (also turns CAMPAIGN2 on)
  try { if (typeof window !== "undefined" && window.ROTN_RELEASE && typeof window.ROTN_RELEASE === "object") cfg = Object.assign({}, cfg, window.ROTN_RELEASE); } catch (e) { /* no window */ }
  const ls = () => (typeof localStorage !== "undefined" ? localStorage : null);
  const CFG_KEY = "rotn_ncrelease";   // the server's last answer, so the next start can act before the network answers
  try { const v = ls() && ls().getItem(CFG_KEY); if (v) cfg = Object.assign({}, cfg, JSON.parse(v)); } catch (e) { /* ignore */ }
  try { if (typeof window !== "undefined" && window.ROTN_RELEASE && window.ROTN_RELEASE.build) cfg = Object.assign({}, cfg, window.ROTN_RELEASE); } catch (e) { /* no window */ }
  const keyOf = () => "rotn_prerelease_" + cfg.id;
  function config(o) { if (o && typeof o === "object") cfg = Object.assign({}, cfg, o); return Object.assign({}, cfg); }
  /* the server can switch it on without an app update; call with the /api/version reply */
  /* rehearsal fix: a reply WITHOUT ncRelease means the flag is off on the server (never released, or rolled back), so the
     cached flag is cleared too; otherwise a rollback would never reach phones that already saw the flag. */
  function fromServer(reply) {
    try {
      if (!reply || typeof reply !== "object") return config();
      const r = reply.ncRelease;
      const B = (typeof window !== "undefined" && window.ROTN_RELEASE && window.ROTN_RELEASE.build) ? window.ROTN_RELEASE : null;
      if (r && r.id) config({ id: String(r.id), wipe: !!r.wipe, live: true });
      else if (B) config({ id: B.id, wipe: !!B.wipe, live: !!B.live });   // released in the build: a server without the flag can't switch it off
      else config({ wipe: false, live: false });
      if (ls()) ls().setItem(CFG_KEY, JSON.stringify({ id: cfg.id, wipe: cfg.wipe, live: cfg.live }));
      markAt();
    } catch (e) { /* ignore */ }
    return config();
  }
  /* ask our server directly (every platform: the phone app and PC app update through their own updater and never
     reached samever's web path, so before this they never heard about the release). ?nc=2 tells the server this build
     understands the release flag (campaign on + wipe); older builds don't send it and never get the flag. */
  let polling = null;
  async function poll(fetchFn) {
    if (polling) return polling;
    polling = (async () => {
      try {
        const srv = typeof ACCOUNT !== "undefined" && ACCOUNT.server ? ACCOUNT.server() : "";
        const f = fetchFn || (typeof fetch !== "undefined" ? fetch : null);
        if (!srv || !f) return null;
        const was = !!cfg.live;
        const r = await f(`${srv}/api/version?nc=2`, { cache: "no-store" });
        if (!r || !r.ok) return null;
        const j = await r.json();
        fromServer(j);
        return { was, now: !!cfg.live };
      } catch (e) { return null; } finally { polling = null; }
    })();
    return polling;
  }
  const live = () => !!cfg.live;
  const isOld = (S) => !!(S && typeof S === "object" && S.nc2rel !== cfg.id && S.nc2keep !== cfg.id);
  /* the player chose this old character on purpose (restored a backup): never wipe it */
  function keep(S) { if (S && typeof S === "object") S.nc2keep = cfg.id; return S; }
  /* every save written while the release is on belongs to the new campaign */
  let armed = false;   // only saves written after apply() ran this start count as new (the old one may still be loaded)
  function stamp(S) { if (cfg.wipe && armed && S && typeof S === "object" && !S.nc2rel) S.nc2rel = cfg.id; return S; }
  /* run once at start, after the save is loaded and migrated: returns the save to play (or null = start fresh) */
  /* put a copy of S into this device's release backups; true only when it really stuck */
  async function shelve(S, from) {
    const store = ls(); if (!store || !S) return false;
    let code = null;
    try { if (typeof BACKUP !== "undefined") code = await BACKUP.make(S); } catch (e) { code = null; }   // not in the automatic copies: players can't restore it (full wipe)
    if (!code) code = "RAW." + JSON.stringify(S);   // no compression available: keep the plain save
    try {
      const list = backups();
      if (!list.some((b) => b.code === code)) list.push({ t: Date.now(), name: S.name, level: S.level, code, from: from || "device" });
      store.setItem(keyOf(), JSON.stringify(list));
      return backups().some((b) => b.code === code);
    } catch (e) { return false; }
  }
  /* when this device first learned the release was on: automatic copies older than that are from before it */
  const AT_KEY = "rotn_nc2rel_at";
  function markAt() { try { const st = ls(); if (cfg.wipe && st && !st.getItem(AT_KEY)) st.setItem(AT_KEY, String(Date.now())); } catch (e) { /* ignore */ } }
  function releasedAt() { try { const v = ls() && ls().getItem(AT_KEY); return v ? +v : 0; } catch (e) { return 0; } }
  /* an automatic backup the player must not see: taken before the release, while the release is on */
  function hidesBackup(a) { if (!cfg.wipe) return false; const at = releasedAt(); return !at || !a || !(a.t >= at); }
  async function apply(S) {
    if (!cfg.wipe) return S;
    try { if (typeof CAMPAIGN2 !== "undefined" && !CAMPAIGN2.on()) return S; } catch (e) { /* fine */ }   // never wipe into the old campaign (e.g. emergency rotn_nc2=0 on one phone)
    markAt();
    if (!S || !isOld(S)) { armed = true; return S; }
    if (!(await shelve(S, "device"))) return S;   // the backup didn't stick → never wipe
    armed = true;
    return null;
  }
  /* a character arriving from the account/cloud while the release is on: true = it was old and is shelved, don't load it */
  async function incoming(data) {
    if (!cfg.wipe || !isOld(data)) return false;
    return await shelve(data, "account");
  }
  /* the backup taken at release on this device: { t, name, level, code } or null */
  function backups() { try { const v = ls() && ls().getItem(keyOf()); const a = v ? JSON.parse(v) : []; return Array.isArray(a) ? a : [a]; } catch (e) { return []; } }
  const backup = () => backups().slice(-1)[0] || null;
  /* gives the old character back (the caller puts it into the save slot); the release stays on for everyone else */
  async function undo() {
    const b = backup(); if (!b) return null;
    if (b.code.startsWith("RAW.")) return JSON.parse(b.code.slice(4));
    if (typeof BACKUP !== "undefined") return BACKUP.read(b.code);
    return null;
  }
  return { config, fromServer, poll, live, stamp, apply, incoming, shelve, keep, backup, backups, undo, isOld, hidesBackup, releasedAt };
})();
if (typeof module !== "undefined") module.exports = NCRELEASE;
