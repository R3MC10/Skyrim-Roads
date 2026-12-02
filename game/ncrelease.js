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
   Characters made after the release carry S.nc2rel = <id> (stamped on every save while wipe is on), so they are never wiped. */
const NCRELEASE = (() => {
  let cfg = { id: "nc2-r1", wipe: false };
  try { if (typeof window !== "undefined" && window.ROTN_RELEASE && typeof window.ROTN_RELEASE === "object") cfg = Object.assign({}, cfg, window.ROTN_RELEASE); } catch (e) { /* no window */ }
  const ls = () => (typeof localStorage !== "undefined" ? localStorage : null);
  const CFG_KEY = "rotn_ncrelease";   // the server's last answer, so the next start can act before the network answers
  try { const v = ls() && ls().getItem(CFG_KEY); if (v) cfg = Object.assign({}, cfg, JSON.parse(v)); } catch (e) { /* ignore */ }
  const keyOf = () => "rotn_prerelease_" + cfg.id;
  function config(o) { if (o && typeof o === "object") cfg = Object.assign({}, cfg, o); return Object.assign({}, cfg); }
  /* the server can switch it on without an app update; call with the /api/version reply */
  function fromServer(reply) { try { const r = reply && reply.ncRelease; if (r && r.id) { config({ id: String(r.id), wipe: !!r.wipe }); if (ls()) ls().setItem(CFG_KEY, JSON.stringify({ id: cfg.id, wipe: cfg.wipe })); } } catch (e) { /* ignore */ } return config(); }
  const isOld = (S) => !!(S && typeof S === "object" && S.nc2rel !== cfg.id);
  /* every save written while the release is on belongs to the new campaign */
  let armed = false;   // only saves written after apply() ran this start count as new (the old one may still be loaded)
  function stamp(S) { if (cfg.wipe && armed && S && typeof S === "object" && !S.nc2rel) S.nc2rel = cfg.id; return S; }
  /* run once at start, after the save is loaded and migrated: returns the save to play (or null = start fresh) */
  async function apply(S) {
    if (!cfg.wipe) return S;
    if (!isOld(S)) { armed = true; return S; }
    const store = ls();
    let code = null;
    try { if (typeof BACKUP !== "undefined") { code = await BACKUP.make(S); await BACKUP.autoSave(S, true); } } catch (e) { code = null; }
    if (!code) code = "RAW." + JSON.stringify(S);   // no compression available: keep the plain save
    const entry = { t: Date.now(), name: S.name, level: S.level, code };
    try {
      if (!store) return S;
      const list = backups(); list.push(entry);
      store.setItem(keyOf(), JSON.stringify(list));
      if (!backups().some((b) => b.code === code)) return S;   // the backup didn't stick → never wipe
    } catch (e) { return S; }
    armed = true;
    return null;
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
  return { config, fromServer, stamp, apply, backup, backups, undo, isOld };
})();
if (typeof module !== "undefined") module.exports = NCRELEASE;
