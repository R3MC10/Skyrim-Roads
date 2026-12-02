// Release rehearsal regressions (release_rehearsal.py found these):
//  - a phone with NO character when the release is on (wiped earlier, or a brand-new player) must still stamp new heroes,
//    or the next start would wipe them again
//  - the server flag reaches every platform via NCRELEASE.poll (?nc=2), a reply without the flag clears it (rollback),
//    and the cached flag turns CAMPAIGN2 on (emergency rotn_nc2=0 wins) — and never wipes into the old campaign
//   node test_ncrelease2.js -> "ncrelease2 ok (N checks)"
const path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let n = 0, fails = 0; const OK = (c, m) => { n++; if (!c) { fails++; console.log("FAIL " + m); } };
function fresh(store) {
  const m = new Map(Object.entries(store || {}));
  global.localStorage = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  global.window = global; delete global.NC2_FORCE;
  for (const f of ["campaign2.js", "ncrelease.js"]) delete require.cache[require.resolve(W + f)];
  global.CAMPAIGN2 = require(W + "campaign2.js"); global.NCRELEASE = require(W + "ncrelease.js");
  return m;
}
(async () => {
  // 1) boot with no save while wiping: new heroes get stamped
  fresh({ rotn_ncrelease: JSON.stringify({ id: "nc2-r1", wipe: true, live: true }) });
  OK(CAMPAIGN2.on(), "cached live flag turns the campaign on");
  OK(await NCRELEASE.apply(null) === null, "apply(null) is fine");
  const hero = NCRELEASE.stamp({ name: "New" });
  OK(hero.nc2rel === "nc2-r1", "a hero made after a no-save boot is stamped");
  OK(!NCRELEASE.isOld(hero), "…so the next start doesn't wipe it");
  // 2) emergency off on one phone: campaign off and no wipe
  fresh({ rotn_ncrelease: JSON.stringify({ id: "nc2-r1", wipe: true, live: true }), rotn_nc2: "0" });
  OK(!CAMPAIGN2.on(), "rotn_nc2=0 wins over the release flag");
  const old = { name: "Old" };
  OK(await NCRELEASE.apply(old) === old, "never wipes into the old campaign");
  // 3) poll: flag on, then rollback clears it
  const m = fresh({});
  global.ACCOUNT = { server: () => "http://srv" };
  let reply = { build: 433, ncRelease: { id: "nc2-r1", wipe: true } }, asked = "";
  const f = async (url) => { asked = url; return { ok: true, json: async () => reply }; };
  let r = await NCRELEASE.poll(f);
  OK(/\/api\/version\?nc=2$/.test(asked), "poll asks with ?nc=2");
  OK(r && !r.was && r.now && NCRELEASE.live() && NCRELEASE.config().wipe, "poll: the flag is picked up");
  OK(JSON.parse(m.get("rotn_ncrelease")).live === true, "…and cached for the next start");
  reply = { build: 434 };
  r = await NCRELEASE.poll(f);
  OK(r && r.was && !r.now && !NCRELEASE.config().wipe, "rollback: a reply without the flag clears it");
  OK(JSON.parse(m.get("rotn_ncrelease")).live === false, "…cached too");
  const bad = async () => ({ ok: false });
  OK(await NCRELEASE.poll(bad) === null && !NCRELEASE.live(), "a failed reply changes nothing");
  delete global.ACCOUNT;
  console.log(fails ? `${fails} FAILED` : `ncrelease2 ok (${n} checks)`);
  process.exit(fails ? 1 : 0);
})();
