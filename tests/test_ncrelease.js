// ncrelease.js: the new-campaign release wipe is OFF by default, backs up before it ever wipes, and can be undone.
const path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL " + m); } };
function fakeStorage(broken) {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (broken) return; m.set(k, String(v)); }, removeItem: (k) => m.delete(k), _m: m };
}
function fresh(store, extra) {
  global.window = global; global.localStorage = store;
  delete global.ROTN_RELEASE; if (extra) global.ROTN_RELEASE = extra;
  for (const f of ["backup.js", "ncrelease.js"]) delete require.cache[require.resolve(W + f)];
  const src = require("fs").readFileSync(W + "backup.js", "utf8") + "\n;global.BACKUP = BACKUP;";
  (0, eval)(src);
  return require(W + "ncrelease.js");
}
const hero = () => ({ id: "u1", name: "Ragna", race: "Nord", level: 23, skills: { oneHanded: 40 }, gold: 512, location: "Whiterun" });

(async () => {
  // 1) default: off, nothing happens
  let R = fresh(fakeStorage());
  ok(R.config().wipe === false, "release wipe is OFF by default");
  let S = hero(); ok((await R.apply(S)) === S, "off: the old character is kept");
  R.stamp(S); ok(!S.nc2rel, "off: saves are not stamped");
  ok(!R.hidesBackup({ t: 1, name: "x" }), "off: no backup is hidden");
  ok(R.backups().length === 0, "off: no backup made");

  // 2) on (as the server would turn it on): old save → backed up, start fresh, undo gives it back
  let st = fakeStorage(); R = fresh(st);
  R.fromServer({ build: 999, ncRelease: { id: "nc2-r1", wipe: true } });
  ok(JSON.parse(st.getItem("rotn_ncrelease")).wipe === true, "server switch is remembered for the next start");
  R = fresh(st);   // next start reads the remembered switch before the network answers
  ok(R.config().wipe === true, "next start: switch on from storage");
  S = hero(); const before = JSON.stringify(S);
  ok(R.isOld(S), "a save without the release stamp is old");
  ok((await R.apply(S)) === null, "on: old character → start fresh");
  ok(R.backups().length === 1 && R.backup().name === "Ragna", "on: a release backup was kept first");
  ok(BACKUP.autoList().length === 0, "full wipe: the release copy is NOT in the player's automatic copies (owner-only)");
  ok(R.releasedAt() > 0, "the release time is remembered on this device");
  ok(R.hidesBackup({ t: R.releasedAt() - 1000, name: "Ragna" }), "automatic copies from before the release are hidden from the player");
  ok(!R.hidesBackup({ t: Date.now() + 1000, name: "Eir" }), "copies of the new hero after the release stay visible");
  const back = await R.undo();
  ok(back && JSON.stringify(back) === before, "undo gives the exact old character back");
  const nw = { id: "u1", name: "Eir", race: "Imperial", level: 1, skills: {} };
  R.stamp(nw); ok(nw.nc2rel === "nc2-r1", "a new character made after the release is stamped");
  ok((await R.apply(nw)) === nw, "a stamped character is never wiped");
  ok(R.isOld(back), "full wipe: an old hero is still old (ui.js refuses to restore it for players)");
  R.keep(back); ok(!R.isOld(back) && (await R.apply(back)) === back, "owner path: NCRELEASE.keep(save) makes the wipe leave it alone");

  // 3) on, but the old save was loaded before apply: stamping must not happen until apply ran
  st = fakeStorage(); R = fresh(st, { id: "nc2-r2", wipe: true });
  S = hero(); R.stamp(S); ok(!S.nc2rel, "no stamping before apply() ran this start");
  ok((await R.apply(S)) === null, "…so that old character is still released properly");

  // 4) storage broken → never wipe
  R = fresh(fakeStorage(true), { id: "nc2-r3", wipe: true });
  S = hero(); ok((await R.apply(S)) === S, "no backup possible → the character is never wiped");

  // 5) a second release id doesn't touch the first one's backups
  st = fakeStorage(); R = fresh(st, { id: "a", wipe: true }); await R.apply(hero());
  R = fresh(st, { id: "b", wipe: true }); ok(R.backups().length === 0, "backups are kept per release id");

  console.log(fails ? `${fails} FAILED of ${n}` : `ncrelease ok (${n} checks)`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log("FAIL crash", e); process.exit(1); });
