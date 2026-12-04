// townview.js: the Area tab as a town you can see. Pure parts: quest givers here, the short list, what goes on the picture.
// usage: node test_townview.js   (W=/path/to/game/ to test another copy)
const path = require("path");
const W = process.env.W || path.join(__dirname, "..", "game") + "/";
let n = 0, bad = 0;
const ok = (c, what) => { n++; if (!c) { bad++; console.log("FAIL " + what); } };
global.TOWNS = { jobsAt: () => [{ id: 1 }, { id: 2 }] };
const TV = require(W + "townview.js");

// quest givers here
const S = { id: "p1" };
const entries = [
  { key: "q:main1", kind: "main", place: "Whiterun", title: "Story", next: "Talk" },
  { key: "t:job:1", kind: "jobs", src: "jobs", place: "Whiterun", ready: true, giverAt: "Whiterun", title: "Wolves" },
  { key: "t:x", kind: "side", src: "rumours", place: "Riften", title: "Far away" },
  { key: "t:back", kind: "side", src: "rumours", place: "Riften", ready: true, giverAt: "Whiterun", title: "Pay waits here" },
  { key: "t:info", kind: "side", place: "Whiterun", info: true, title: "info only" },
];
const sections = ["inn", "general", "jobs", "d_whiterun_market"];
const qs = TV.quests({ S, l: "Whiterun", sections, entries });
ok(qs.length === 4, "quests here: step here, hand-in here, the board (" + qs.length + ")");
ok(qs[0].ready, "ready to hand in comes first");
ok(!qs.some((q) => q.title === "Far away"), "a quest somewhere else is left out");
ok(!qs.some((q) => q.title === "info only"), "info entries are left out");
ok(qs.find((q) => q.key === "t:job:1").sec === "jobs", "a job's giver is at Jobs");
ok(qs.find((q) => q.key === "t:back").sec === "inn", "a rumour's giver is at the inn");
ok(qs.find((q) => q.key === "q:main1").sec === null, "a story step without a shop gets its own marker");
ok(qs.find((q) => q.key === "board").title.includes("2"), "the board's open jobs are counted");
ok(TV.quests({ S, l: "Whiterun", sections: ["inn"], entries: [], board: 0 }).length === 0, "nothing here: no markers");
const mk = TV.marks(qs);
ok(mk.jobs && mk.jobs.ready && mk.jobs.n === 2, "Jobs: strongest marker is the hand-in, two things there");
ok(mk.inn && mk.inn.ready, "inn marker ready");

// the short list
const sp = [
  { id: "general", group: "market", label: "General goods" }, { id: "blacksmith", group: "market", label: "Smith", dim: true },
  { id: "wizard", group: "market" }, { id: "fence", group: "market" }, { id: "stables", group: "market" }, { id: "market", group: "market" },
  { id: "inn", group: "inn" }, { id: "train", group: "services" }, { id: "jobs", group: "work" }, { id: "home", group: "home" },
  { id: "d_whiterun_market", group: "districts" }, { id: "arena", group: "events" }, { id: "odd", group: "newthing" },
  { id: "gather", sheet: true, group: "here" },
];
const so = TV.sortOut(sp, { jobs: { kind: "jobs" } });
ok(so.groups.map((g) => g.id).join() === "shops,services,work,mine", "groups: Shops / Services / Work / Your places (" + so.groups.map((g) => g.id) + ")");
const shops = so.groups[0];
ok(shops.open.length === 5 && shops.closed.length === 1 && shops.closed[0].id === "blacksmith", "a closed shop folds under Closed now");
ok(so.folded.length === 1 && so.folded[0].open.some((x) => x.id === "odd") && so.folded[0].open.some((x) => /^d_/.test(x.id)), "districts, events and unknown places fold under More places");
ok(so.here.length === 1 && so.here[0].id === "gather", "cards (gathering, news) listed apart");
ok(TV.SHOW_N <= 4, "at most 4 places per group before +N more");
const every = new Set([...so.groups, ...so.folded].flatMap((g) => [...g.open, ...g.closed]).map((x) => x.id).concat(so.here.map((x) => x.id)));
ok(sp.every((x) => every.has(x.id)), "every place is somewhere in the list");

// on the picture
const ids = TV.onMap(sp, { jobs: 1 });
ok(ids[0] === "jobs", "a place with a quest marker goes on the picture first");
ok(ids.indexOf("inn") < ids.indexOf("arena"), "the inn before the arena");
ok(!ids.includes("gather"), "cards stay in the list");
const lay = TV.layout(ids, "place-whiterun", "city");
ok(Object.keys(lay).length === ids.length, "every place gets a spot to try");
ok(Object.values(lay).every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100), "spots inside the picture");
const site = TV.layout(["main", "gather"], "bs-banditcamp", "camp");
ok(site.main[0] === 50, "a camp's own card stands in the middle");

// html (no browser): it draws without throwing and has pins, list and the pinned bar
global.G = { shopsOpen: () => true };
const h = TV.html({ S: { gold: 5 }, l: "Whiterun", kind: "city", sp: sp.map((x) => ({ icon: "•", text: "", label: x.label || x.id, ...x })), pics: ["place-whiterun"], sk: { tod: "night", wx: "clear", clock: "1 Sun, 22:00", wxName: "" },
  flav: "", hold: "Whiterun", people: [], sheets: {}, sheetOpen: "", sections: sp.map((x) => x.id), names: {}, KIND_NAME: { city: "City" }, PN: (x) => x, HN: (x) => x });
ok(/class="tv-pin/.test(h) && /class="tv-bar"/.test(h) && /data-act="locleave"/.test(h), "the view has places on the picture and the pinned bar with Leave");
ok((h.match(/class="ls-spot tv-row/g) || []).length === sp.length, "every place and card has a row in the list");
ok(/tod-night/.test(h), "night look class");
console.log(bad ? `test_townview: ${bad} of ${n} FAILED` : `test_townview: ${n} checks passed`);
process.exit(bad ? 1 : 0);
