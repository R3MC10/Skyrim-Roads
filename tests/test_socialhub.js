// socialhub.js: the Social tab's rows and the party card (pure parts) + settabs.js groups.
const path = require("path");
const W = process.env.W || path.join(__dirname, "..", "game") + "/";
let n = 0, bad = 0;
const ok = (c, what) => { n++; if (!c) { bad++; console.log("FAIL " + what); } };
const SH = require(W + "socialhub.js"), ST = require(W + "settabs.js");
// old screen ids still land somewhere
for (const id of ["party", "friends", "together", "chat", "msgs", "company", "trades", "faction", "realm"]) ok(SH.tabOf(id), "screen id " + id + " has a tab");
ok(SH.tabOf("friends") === "party" && SH.tabOf("msgs") === "chat", "friends → People, msgs → Chat");
const t = SH.tabs({ cur: "msgs", badges: { chat: 2, trades: 1 }, has: {} });
ok(/data-id="party"/.test(t) && /data-id="together"/.test(t) && /data-id="chat"[^>]*>/.test(t), "three big tabs");
ok(/class="on" data-act="soctab" data-id="chat"/.test(t), "msgs lights the Chat tab");
ok(/socmore-n">1</.test(t), "More adds up its badges");
ok(!/data-id="company"/.test(SH.tabs({ cur: "party", has: { company: false } })), "a missing module hides its tab");
// party card
const party = { leader: "a", leaderName: "Ana", members: [{ id: "b", name: "Bo" }, { id: "a", name: "Ana" }, { id: "c", name: "Cy" }], ready: { who: ["a", "b", "c"], ok: { a: 1, b: 1 }, destName: "Riften" } };
const mem = SH.members({ party, me: "b", roles: { c: "Mender" }, info: (id) => ({ line: "With you", near: true, online: true }) });
ok(mem[0].id === "a" && mem[0].leader, "the leader first");
ok(mem.find((m) => m.id === "b").you, "you are marked");
ok(mem.find((m) => m.id === "c").ready === "wait" && mem.find((m) => m.id === "a").ready === "ready", "ready check state per member");
ok(mem.find((m) => m.id === "c").role === "Mender", "role in a bounty or raid");
const card = SH.card({ party, me: "b", max: 8, mem, shared: true, invites: [] });
ok(/data-act="leaveparty"/.test(card) && /data-sohinv/.test(card), "Leave and Invite on the card");
ok(/waiting for 1/.test(card), "the ready check says who's left");
ok(/3\/8/.test(card), "count of heroes");
const solo = SH.card({ party: null, me: "b", shared: true, invites: [{ id: "p1", leaderName: "Ana", n: 2 }] });
ok(/data-act="accept"/.test(solo) && /Invite someone/.test(solo), "alone: invites to accept and Invite someone");
// settings groups
ok(ST.groupOf("Sound") === "sound" && ST.groupOf("Accessibility") === "display" && ST.groupOf("Fights") === "controls" && ST.groupOf("Your character") === "account" && ST.groupOf("Language") === "game", "settings sections land in their groups");
ok(ST.groupOf("Zbieranie") === "controls" && ST.groupOf("Dźwięk") === "sound", "Polish headings too");
ok(ST.groupOf("Something new") === "game", "unknown sections go to Game");
ok(ST.GROUPS.map((g) => g[0]).join() === "game,sound,display,controls,account", "five groups in order");
console.log(bad ? `test_socialhub: ${bad} of ${n} FAILED` : `test_socialhub: ${n} checks passed`);
process.exit(bad ? 1 : 0);
