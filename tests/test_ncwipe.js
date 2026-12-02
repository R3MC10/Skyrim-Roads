// nc-wipe: the new-campaign release wipe is ACCOUNT-SAFE (ncrelease.js + store.js + account.js + companions.js).
//  - FULL WIPE: an old character arriving from the account (play / use the account's copy) is not loaded; an owner-only copy is
//    kept (not in the player's automatic copies) and nothing is written to the server; only the owner's keep() lets one back in
//  - after the boot wipe the account link is cleared, so the fresh hero never writes over the old account character; the fresh
//    hero is uploaded as a NEW account character on its first save (signed in), and offline it tries again later
//  - Store.wipe({ archive }) never deletes the shared-mode server copy without archiving it first; newIdentity gives a new id
//  - release OFF: account play loads old characters as before
//  - switch OFF: companions never join the followers table; turning the campaign on adds them
//   node test_ncwipe.js  -> "ncwipe ok (N checks)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let n = 0, fails = 0;
const OK = (c, m) => { n++; if (!c) { fails++; console.log("FAIL " + m); } };

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m };
}
/* a fake account server: characters by id with versions; records every PUT */
function fakeServer(chars) {
  const puts = [];
  const fetch = async (url, o) => {
    const p = url.replace(/^https?:\/\/[^/]+/, "");
    const reply = (status, j) => ({ status, ok: status < 300, json: async () => j });
    if (fetch.offline) throw new Error("offline");
    if (o.method === "GET" && p === "/api/characters") return reply(200, { characters: Object.values(chars).map((c) => ({ id: c.id, name: c.name, level: c.level, version: c.version })) });
    const m = p.match(/^\/api\/characters\/(.+)$/);
    if (m && o.method === "GET") { const c = chars[decodeURIComponent(m[1])]; return c ? reply(200, { character: c }) : reply(404, { error: "not_found" }); }
    if (m && o.method === "PUT") {
      const id = decodeURIComponent(m[1]), b = JSON.parse(o.body); puts.push({ id, data: b.data });
      const c = chars[id];
      if (c && b.baseVersion !== c.version && !b.force) return reply(409, { error: "version_conflict", server: c });
      chars[id] = { id, name: b.data.name, level: b.data.level, version: (c ? c.version : 0) + 1, data: b.data };
      return reply(200, { version: chars[id].version });
    }
    return reply(200, {});
  };
  fetch.puts = puts;
  return fetch;
}
function load(ctx, files) { for (const f of files) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), ctx, { filename: f }); }
function world(release, server) {
  const store = fakeStorage();
  const c = { console, Math, Date, JSON, Object, Array, Set, Map, Promise, Number, String, Uint8Array, TextEncoder, TextDecoder, setTimeout, clearTimeout, localStorage: store, fetch: server };
  c.window = c; c.globalThis = c;
  if (release) c.ROTN_RELEASE = { id: "nc2-r1", wipe: true };
  vm.createContext(c);
  load(c, ["backup.js", "ncrelease.js", "account.js"]);
  store.setItem("acct.server", JSON.stringify("https://test.example"));
  store.setItem("acct.token", JSON.stringify("tok"));
  return c;
}
const oldHero = (id = "acc-old") => ({ id, name: "Ragna", level: 23, gold: 900, location: "Whiterun" });

(async () => {
  // 1) release ON: NCRELEASE.incoming is what account play()/usecloud call before putting a character in the slot
  {
    const chars = { "acc-old": { id: "acc-old", name: "Ragna", level: 23, version: 4, data: oldHero() } };
    const srv = fakeServer(chars), c = world(true, srv);
    const R = c.NCRELEASE;
    OK((await R.incoming(oldHero())) === true, "release on: an old account character is shelved, not loaded");
    OK(R.backups().length === 1 && R.backups()[0].from === "account" && R.backups()[0].name === "Ragna", "an owner-only copy is kept, marked as from the account");
    OK(c.BACKUP.autoList().length === 0, "full wipe: it is not in the player's automatic copies");
    OK((await R.incoming(oldHero())) === true && R.backups().length === 1, "the same character twice: one backup, not two");
    OK(srv.puts.length === 0, "shelving writes nothing to the server");
    OK(chars["acc-old"].version === 4 && chars["acc-old"].data.name === "Ragna", "the account copy is untouched");
    const kept = R.keep(oldHero());
    OK((await R.incoming(kept)) === false && !R.isOld(kept), "owner path: a character the owner kept (NCRELEASE.keep) loads normally");
    OK((await R.incoming({ ...oldHero(), nc2rel: "nc2-r1" })) === false, "a character made after the release loads normally");
    const back = await R.undo();
    OK(back && back.name === "Ragna" && back.gold === 900, "owner path: NCRELEASE.undo() gives the shelved character back exactly");
  }
  // 2) release OFF: nothing is shelved
  {
    const c = world(false, fakeServer({}));
    OK((await c.NCRELEASE.incoming(oldHero())) === false && c.NCRELEASE.backups().length === 0, "release off: account characters load as before");
  }
  // 3) after the boot wipe: the link is cleared; the fresh hero becomes a NEW account character; the old one is never overwritten
  {
    const chars = { "acc-old": { id: "acc-old", name: "Ragna", level: 23, version: 4, data: oldHero() } };
    const srv = fakeServer(chars), c = world(true, srv), st = c.localStorage;
    st.setItem("acct.char", JSON.stringify({ id: "acc-old", version: 4, name: "Ragna" }));   // this device played Ragna from the account
    let S = null;
    c.ACCOUNT.init({ getSave: () => S, rerender() {}, onTitle: () => true });
    c.ACCOUNT.release(oldHero());
    OK(c.ACCOUNT.linked() === null, "boot wipe: this device no longer links to the old account character");
    S = { id: "local-fresh9", name: "Brynja", level: 1, nc2rel: "nc2-r1" };
    c.ACCOUNT.onSave(S, JSON.stringify(S));
    await new Promise((r) => setTimeout(r, 20));
    OK(srv.puts.length === 1 && srv.puts[0].id === "local-fresh9", "the fresh hero is uploaded as a new account character");
    OK(chars["acc-old"].version === 4 && chars["acc-old"].data.name === "Ragna", "the old account character is never overwritten");
    OK(c.ACCOUNT.linked() && c.ACCOUNT.linked().id === "local-fresh9", "this device now plays the fresh hero from the account");
    c.ACCOUNT.onSave({ ...S, level: 2 }, null);
    OK(srv.puts.every((p) => p.id !== "acc-old"), "later saves go to the fresh hero only");
  }
  // 4) offline at the first save after the wipe: it tries again on a later save
  {
    const srv = fakeServer({}), c = world(true, srv), st = c.localStorage;
    st.setItem("acct.char", JSON.stringify({ id: "acc-old", version: 4, name: "Ragna" }));
    const S = { id: "local-fresh7", name: "Brynja", level: 1 };
    c.ACCOUNT.init({ getSave: () => S, rerender() {}, onTitle: () => true });
    c.ACCOUNT.release(oldHero());
    srv.offline = true; c.ACCOUNT.onSave(S, null); await new Promise((r) => setTimeout(r, 20));
    OK(srv.puts.length === 0 && st.getItem("acct.relnew") !== null, "offline: nothing uploaded, it will try again");
    srv.offline = false; c.ACCOUNT.onSave({ ...S, level: 2 }, null); await new Promise((r) => setTimeout(r, 20));
    OK(srv.puts.length === 1 && srv.puts[0].id === "local-fresh7", "back online: the fresh hero is uploaded on the next save");
  }
  // 5) signed out: the fresh hero stays local; signing in later uploads it as new (never onto the old character)
  {
    const srv = fakeServer({ "acc-old": { id: "acc-old", name: "Ragna", level: 23, version: 4, data: oldHero() } }), c = world(true, srv), st = c.localStorage;
    st.removeItem("acct.token");
    const S = { id: "local-fresh5", name: "Brynja", level: 1 };
    c.ACCOUNT.init({ getSave: () => S, rerender() {}, onTitle: () => true });
    c.ACCOUNT.release(oldHero());
    c.ACCOUNT.onSave(S, null); await new Promise((r) => setTimeout(r, 20));
    OK(srv.puts.length === 0, "signed out: nothing uploaded");
    st.setItem("acct.token", JSON.stringify("tok"));
    c.ACCOUNT.onSave({ ...S, level: 2 }, null); await new Promise((r) => setTimeout(r, 20));
    OK(srv.puts.length === 1 && srv.puts[0].id === "local-fresh5", "signed in later: uploaded as a new character, the old one untouched");
  }
  // 6) store.js: archive before delete in shared mode; new id in local mode
  {
    const docs = {}, failSet = { on: false };
    const doc = (p) => ({ get: async () => ({ exists: !!docs[p], data: () => docs[p] }), set: async (v) => { if (failSet.on) throw new Error("no"); docs[p] = v; }, delete: async () => { delete docs[p]; } });
    const store = fakeStorage();
    const c = { console, Math, Date, JSON, Object, Array, Set, Map, Promise, Number, String, setTimeout, clearTimeout, localStorage: store, location: { search: "" } };
    c.window = c; c.globalThis = c;
    c.window.claude = { use: async (k) => (k === "db" ? { doc, collection: () => ({}) } : { id: async () => "user42", can: () => true }) };
    vm.createContext(c);
    load(c, ["store.js"]);
    await c.Store.init();
    OK(c.Store.mode === "shared", "store: shared mode for the archive check");
    docs["data/users/user42/save"] = { state: oldHero("user42") };
    failSet.on = true;
    OK((await c.Store.wipe({ archive: true })) === false && docs["data/users/user42/save"], "shared: archive failed → nothing deleted");
    failSet.on = false;
    OK((await c.Store.wipe({ archive: true })) === true, "shared: archived, then wiped");
    OK(docs["data/users/user42/prerelease"] && docs["data/users/user42/prerelease"].state.name === "Ragna" && !docs["data/users/user42/save"], "shared: the old save lives on in data/users/<uid>/prerelease");
  }
  {
    const store = fakeStorage();
    const c = { console, Math, Date, JSON, Object, Array, Set, Map, Promise, Number, String, setTimeout, clearTimeout, localStorage: store, location: { search: "" } };
    c.window = c; c.globalThis = c;
    vm.createContext(c);
    load(c, ["store.js"]);
    await c.Store.init();
    const before = c.Store.uid;
    store.setItem("sk.save", JSON.stringify(oldHero(before)));
    OK((await c.Store.wipe({ newId: true })) === true && store.getItem("sk.save") === null, "local: the slot is wiped");
    OK(c.Store.uid !== before && JSON.parse(store.getItem("sk.uid")) === c.Store.uid, "local: a new character id, remembered for the next start");
  }
  // 7) companions: switch off → no follower rows; on → rows appear
  {
    const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, process };
    c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
    c.NC2_FORCE = false;
    vm.createContext(c);
    for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
      if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only bits */ } }
    const ids = vm.runInContext("COMPDATA.LIST.map((x) => x.id)", c);
    OK(ids.length > 0, "companions exist");
    OK(ids.every((id) => !vm.runInContext(`TOWNS.FOLLOWERS[${JSON.stringify(id)}]`, c)), "switch off: no companion is in the followers table");
    vm.runInContext(`COMPANIONS.rowsOn({ dev: { nc2: true } })`, c);
    OK(ids.every((id) => vm.runInContext(`TOWNS.FOLLOWERS[${JSON.stringify(id)}] && TOWNS.FOLLOWERS[${JSON.stringify(id)}][7] === "nc2"`, c)), "campaign on: every companion gets its follower row");
  }
  // 8) the title notice (live before the release): shows until Friday evening, daily dismiss, gone after release / when the flag is on
  {
    const store = fakeStorage();
    const c = { console, Math, Date, JSON, Object, Array, Set, Map, Promise, Number, String, Uint8Array, TextEncoder, TextDecoder, setTimeout, clearTimeout, localStorage: store };
    c.window = c; c.globalThis = c; vm.createContext(c);
    load(c, ["backup.js", "ncrelease.js", "wipenotice.js"]);
    const WN = c.WIPENOTICE, D = (s) => Date.parse(s);
    OK(WN.RELEASE_AT === D("2026-12-04T17:00:00Z"), "release time: Fri 4 Dec 2026, 18:00 Amsterdam");
    const wed = D("2026-12-02T20:00:00Z"), fri = D("2026-12-04T09:00:00Z"), friLate = D("2026-12-04T19:00:00Z"), sat = D("2026-12-05T12:00:00Z");
    OK(WN.show(wed) && /Friday 4 December/.test(WN.html(wed)) && /start fresh/.test(WN.html(wed)), "Wednesday: the notice shows, Friday 4 December, everyone starts fresh");
    OK(/Tonight/.test(WN.html(fri)), "Friday morning: 'Tonight'");
    OK(/any moment/.test(WN.html(friLate)), "Friday after 18:00 without the flag yet: 'any moment now'");
    OK(!WN.show(sat) && WN.html(sat) === "", "after the release window it's gone");
    WN.dismiss(wed); OK(!WN.show(wed + 3600e3), "'Got it' hides it for the rest of that day");
    OK(WN.show(D("2026-12-03T08:00:00Z")), "…and it comes back the next day");
    OK(!/\b(Act [IV]+|Hollow|letter|Nhal|goddess|demon)\b/i.test(WN.html(fri)), "no campaign spoilers in the notice");
    c.I18N = { lang: () => "pl" };
    OK(/piątek 4 grudnia/.test(WN.html(D("2026-12-03T08:00:00Z"))) && /od nowa/.test(WN.html(D("2026-12-03T08:00:00Z"))) && /Jasne/.test(WN.html(D("2026-12-03T08:00:00Z"))), "Polish: piątek 4 grudnia, wszyscy od nowa, 'Jasne'");
    c.NCRELEASE.config({ wipe: true });
    OK(!WN.show(D("2026-12-03T08:00:00Z")), "gone as soon as the server switches the release on");
  }
  console.log(fails ? `${fails} FAILED of ${n}` : `ncwipe ok (${n} checks)`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log("FAIL", e); process.exit(1); });
