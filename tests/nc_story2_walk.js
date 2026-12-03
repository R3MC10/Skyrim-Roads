// Story round 2 helpers, run inside a test's vm context (needs OK, at, strong from the test).
// ncTrailStage(s): Act II "The Troll Trail" for real: out in the hills by Dawnstar, the troll tracks turn up (HUNTMOD.tick),
//   Follow points at them, the trail's end is the collared wolf pack (HUNTMOD.found), a won fight (G.rollLoot -> fightCarcass)
//   sets the flag, gives the collar and skins the pack.
// ncHeldStage(s): Act IV "Held Until Payment": Orotheim changes (dyndun), the vault room and the Escrow-Keeper are fixed;
//   walk room by room to the master and beat it.
function ncTrailStage(s) {
  at(s, "Dawnstar"); const d0 = WORLD.places.Dawnstar;
  OK(!NCSTORY2.near(s) || true, "near check runs");
  // stop in the wilds a little way out of town
  let spot = null;
  for (const [dx, dy] of [[0.03, 0.02], [0.04, 0.0], [0.02, 0.04], [0.05, 0.03], [0.06, 0.01], [0.03, -0.01]]) {
    const p = [d0[0] + dx, d0[1] + dy]; s.location = null; s.x = p[0]; s.y = p[1]; s.trip = null; s.dungeon = null;
    if (HUNTMOD.canTrack(s) && NCSTORY2.near(s)) { spot = p; break; }
  }
  OK(spot, "a wild spot near Dawnstar");
  OK(HUNTMOD.storyFor(s) && HUNTMOD.storyFor(s).id === "nc2_trolls", "the troll trail wants to show here");
  const msg = HUNTMOD.tick(s, G.now());
  OK(/troll|trolli/i.test(msg), "the troll prints turn up: " + msg);
  const tr = HUNTMOD.trail(s); OK(tr && tr.sk === "nc2_trolls", "the trail is the story's");
  const p = NCSTORY2.trailProg(s); OK(p && p.en && p.pl && /Follow/.test(p.en), "the Journal says Follow");
  OK(NPCTASKS.list(s).some((e) => e.key === "nc2lodge:trail" && e.cat === "Jobs"), "the lodge contract is in the Journal");
  const html = HUNTMOD.wildHTML(s, (x) => String(x)); OK(/Troll trail/.test(html), "the Area tab's Tracking card shows the troll trail");
  const f = HUNTMOD.follow(s); OK(f.go && f.go.pos, "Follow walks you along it");
  s.x = f.go.pos[0]; s.y = f.go.pos[1];
  const e = HUNTMOD.found(s); OK(e && e.hmStory === "nc2_trolls" && e.name === "Grey wolf pack", "the trail ends at the collared wolves");
  OK(HUNTMOD.carcassOf(e) === "wolf", "the pack can be skinned");
  const loot = G.rollLoot(s, e);
  OK(loot.some((x) => /Wolf Pelt|Leather Strips|Prime Wolf/i.test(x)), "the wolves are skinned: " + loot.join(", "));
  OK(s.nc2f.nc2_trail_won && s.nc2f.nc2_trail_collar, "the trail is won");
  OK((s.inv || []).some((r) => r.item === "nc_vigil_collar"), "the collar is in the pack");
  QUESTS.check(s);
}
function ncHeldStage(s) {
  at(s, "Orotheim"); s.cleared = { ...(s.cleared || {}), Orotheim: G.now() };   // a recent clear doesn't lock the story's door
  const err = DUNGEONS.enter(s); OK(!err, "Orotheim opens: " + err);
  const d = s.dungeon; OK(d && d.ncHeld, "the vault is filed into this visit");
  OK(d.dyn, "Orotheim is a changing dungeon on this visit");
  OK(DYNDUN.completable(d.rows), "the map still leads to the master");
  const key = d.rows[d.rows.length - 2]; OK(key.length === 1 && key[0].ncKey, "the room before the master is the vault");
  OK(d.dyn.note && /re-filed/.test(d.dyn.note), "the banner explains why it changed");
  // a hero kitted like the dungeon tests' (steel, a few potions), trained up to the stage's level
  if (!s._nc2kit) { s._nc2kit = 1; s.hpBonus = Math.max(s.hpBonus || 0, 28 * 6); s.spBonus = Math.max(s.spBonus || 0, 28 * 4);
    for (const it of ["steel_sword", "steel_armor", "steel_helmet", "steel_boots", "steel_gauntlets", "steel_shield"]) { G.give(s, it); G.equip(s, s.inv[s.inv.length - 1].id); } }
  let won = false, sawVault = false, sawBoss = false;
  for (let g = 0; g < 600 && s.dungeon && !won; g++) {
    const dd = s.dungeon;
    if (!dd.room) { const ch = DUNGEONS.nextChoices(s); if (!ch.length) break; const e2 = DUNGEONS.enterRoom(s, ch[0]); OK(!e2, "room entered: " + e2); continue; }
    const r = dd.room;
    if (r.ncKey) { sawVault = true; OK(/Rorikstead/.test(r.text) && r.title === "Filed under R", "the vault room"); }
    if (r.type === "boss") { sawBoss = true; OK(r.enemy && r.enemy.name === "The Escrow-Keeper" && r.enemy.boss, "the Escrow-Keeper is the master"); }
    const ops = DUNGEONS.roomChoices(s).map((x) => x[0]).filter((c) => c !== "potion");
    const pick = r.type !== "boss" && ops.includes("sneak") ? (g % 2 ? "flee" : "sneak") : ops.includes("fight") ? "fight" : ops.includes("skip") ? "skip" : ops.includes("rest") ? "rest" : ops.includes("walk") ? "walk" : ops[0];
    strong(s, 32); s.dead = null;
    const res = DUNGEONS.act(s, pick);
    if (res && res.cleared) won = true;
  }
  OK(sawVault && sawBoss && won, "vault seen, master beaten");
  OK(s.nc2f.nc4_held_won && s.nc2f.nc4_held_key, "the account is closed");
  if (s.dungeon) DUNGEONS.leave(s);
  QUESTS.check(s);
}
