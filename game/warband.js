/* warband.js: group bounties and raids, only for a party (survey round 5, wish 1). [OURS]
   - BOUNTIES (from level 8): every day the party's board (Social → Together → Bounties & raids) holds three hard
     contracts on one named foe each: an outlaw warlord, a broodmother, a grave-witch... They can't be taken alone:
     the party leader takes one with 2 or more heroes in the party. Go to the place, hold a war council, then charge.
   - RAIDS (from level 14, opened by the company's War table, hallplus.js): a site with three fights in a row, the last
     one a unique raid boss. The War table's level opens the harder raids.
   - The war council: before every fight the foe shows what it will do (its "habits"): a charge that breaks the line,
     poison rain, a ritual, a swarm of helpers... Each habit needs ROLES: Shield (Blocking, Heavy Armor), Mender
     (Restoration, Alchemy), Striker (weapons, Destruction), Breaker (Illusion, Archery, Destruction, Sneak) or Scout
     (Sneak, Archery, Lockpicking). Every hero here picks a role; how much it counts comes from that hero's own skills
     (worked out on their own phone). A habit nobody covers makes the foe tougher or hit harder; when every habit is
     covered the foe comes in a little weaker. So a party has to talk and split the jobs: that's the point.
   - It works on today's fights (combat-system-agnostic): the council only changes the foe's numbers before the fight;
     the leader's phone runs the fight, members nearby fight beside them (sharedfight.js gives them their own screen).
   - Scaling: the foe grows with every hero who fights (up to 8; followers don't count): +60% health each, +4% damage.
   - Losing a fight is not death: the party is driven back (10% health), may try again after a minute, three tries.
   - Rewards: everyone who fought takes their own share (the same on every phone, seeded): gold by level and tier, gems,
     potions; raids also a trophy for the company hall and a title the first time. Caps so it can't print money:
     3 bounty rewards a day, each raid's reward once a week (later clears give a fifth: "helping a friend").
   Records: collection "together", kind "wb" (TOGETHER). Members only write their own roles[uid] and claims[uid]; the
   leader writes the rest. Perk: Raid Captain (Etiquette: your role counts 25% more). */
const WARBAND = (() => {
  const TG = () => TOGETHER;
  const DAY = 86400, WEEK = 7 * DAY, TRY_CD = 60, MAX_WIPES = 3, LIVE = 6 * 3600, BOUNTY_DAY = 3, MIN_HERE = 2, MAX = 8;
  const GROW_HP = 0.6, GROW_DMG = 0.08, DOWN_HP = 0.1, HAND = 0.6, BASE_DMG = 1.25;
  const nowS = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const T = (en, v) => (typeof I18N !== "undefined" && I18N.t ? I18N.t(en, v) : v ? en.replace(/\{(\w+)(:lc)?\}/g, (m, k, lc) => (k in v ? (lc ? String(v[k]).toLowerCase() : String(v[k] ?? "")) : m)) : en);
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ic = (n) => (typeof GI !== "undefined" && GI.ch ? GI.ch(n) : "");
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const pfx = (s, k) => { try { return typeof PFX !== "undefined" && s && s.perks ? PFX.num(s, k) || 0 : 0; } catch { return 0; } };
  function hash(str) { let h = 2166136261; str = String(str); for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = (typeof seed === "number" ? seed : hash(seed)) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const dayOf = (t) => Math.floor(t / DAY), weekOf = (t) => Math.floor(t / WEEK);

  // ---------------------------------------------------------------- roles
  const ROLES = {
    guard: { name: "Shield", icon: "shield", skills: ["Blocking", "Heavy Armor"], text: "Holds the line and takes the big blows." },
    mender: { name: "Mender", icon: "heart", skills: ["Restoration", "Alchemy"], text: "Keeps everyone standing." },
    striker: { name: "Striker", icon: "swords", skills: ["One-Handed", "Two-Handed", "Destruction", "Archery", "Spear"], text: "Hits hard and fast." },
    breaker: { name: "Breaker", icon: "burst", skills: ["Illusion", "Archery", "Destruction", "Sneak"], text: "Breaks spells and rituals before they land." },
    scout: { name: "Scout", icon: "eye", skills: ["Sneak", "Archery", "Lockpicking"], text: "Finds the traps and picks off helpers." },
  };
  const ROLE_IDS = Object.keys(ROLES);
  /* how well this hero fills a role: 0.35 (untrained) .. 1 (a master), Raid Captain +25% (worked out on their own phone) */
  function fitness(s, role) {
    const R = ROLES[role]; if (!R || !s || !s.skills) return 0.35;
    const best = Math.max(0, ...R.skills.map((k) => (s.skills[k] ? s.skills[k].lvl : 0)));
    return Math.round(clamp(0.35 + 0.65 * (best - 15) / 85, 0.35, 1) * (1 + Math.min(0.5, pfx(s, "wbrole"))) * 100) / 100;
  }
  const bestRole = (s) => ROLE_IDS.slice().sort((a, b) => fitness(s, b) - fitness(s, a))[0];

  // ---------------------------------------------------------------- habits (raid mechanics)
  /* need: share of the heroes here who must cover it (at least 1). pen: what an uncovered habit does to the foe. */
  const MECHS = {
    charge: { name: "Line-breaker charge", text: "It lowers its head and charges the line. Shields must hold it.", roles: ["guard"], need: 0.25, pen: { dmg: 0.5 } },
    venom: { name: "Poison rain", text: "Poison falls on everyone. Menders must keep you standing.", roles: ["mender"], need: 0.25, pen: { dmg: 0.35, hp: 0.15 } },
    ritual: { name: "Dark ritual", text: "It starts a long chant that heals it. Breakers must cut it short.", roles: ["breaker"], need: 0.25, pen: { hp: 0.45 } },
    swarm: { name: "Swarm of helpers", text: "Small fry pour in from the sides. Scouts and Strikers must thin them.", roles: ["scout", "striker"], need: 0.34, pen: { hp: 0.4, dmg: 0.15 } },
    quake: { name: "Ground-shaker", text: "It pounds the ground and the cave shakes. You need a Shield and a Mender.", roles: ["guard", "mender"], need: 0.34, pen: { dmg: 0.4 } },
    breath: { name: "Storm breath", text: "It breathes a storm. Shields raise a wall, Menders mend the burns.", roles: ["guard", "mender"], need: 0.4, pen: { dmg: 0.55 } },
    regrow: { name: "Flesh that grows back", text: "Its wounds close fast. Strikers must hit hard all at once.", roles: ["striker"], need: 0.4, pen: { hp: 0.5 } },
    traps: { name: "Trapped ground", text: "The floor is full of snares. Scouts must find them first.", roles: ["scout"], need: 0.2, pen: { dmg: 0.3, hp: 0.15 } },
    mirror: { name: "Mirror images", text: "It splits into false copies. Breakers and Scouts must find the real one.", roles: ["breaker", "scout"], need: 0.3, pen: { hp: 0.45 } },
  };

  // ---------------------------------------------------------------- bounties and raids
  /* kinds: which places it hides at (WORLD place kinds and dungeon themes). pic: a painting we already have. */
  const BOUNTIES = {
    skarn: { name: "Skarn Ironjaw", what: "an outlaw warlord", tags: ["humanoid", "bandit", "elite"], hp: 300, dmg: 15, mech: ["charge", "swarm"], at: ["banditcamp", "camp", "fort"], pic: "foe-banditchief" },
    widow: { name: "The Grey Widow", what: "a broodmother spider", tags: ["beast", "elite"], hp: 290, dmg: 15, mech: ["venom", "traps"], at: ["cave"], pic: "foe-spider" },
    hollowhorn: { name: "Old Hollowhorn", what: "a frost troll", tags: ["beast", "elite"], hp: 330, dmg: 14, mech: ["regrow", "charge"], at: ["cave", "landmark"], pic: "foe-frosttroll" },
    vessa: { name: "Vessa Grimveil", what: "a grave-witch", tags: ["humanoid", "undead", "elite"], hp: 270, dmg: 16, mech: ["ritual", "swarm"], at: ["barrow", "temple"], pic: "foe-necromancer" },
    brakka: { name: "Brakka Stonefist", what: "a hill giant", tags: ["giant", "elite"], hp: 360, dmg: 16, mech: ["quake", "charge"], at: ["giantcamp"], pic: "foe-giant" },
    twins: { name: "The Ashen Twins", what: "two fire-witches", tags: ["humanoid", "elite"], hp: 280, dmg: 16, mech: ["mirror", "ritual"], at: ["forsworn", "temple"], pic: "foe-hagraven" },
    murkfang: { name: "Murkfang", what: "a marsh drake", tags: ["beast", "elite"], hp: 320, dmg: 16, mech: ["breath", "venom"], at: ["lair", "landmark"], pic: "foe-dragon" },
    rhosk: { name: "Captain Rhosk", what: "a reaver captain and his crew", tags: ["humanoid", "bandit", "elite"], hp: 300, dmg: 15, mech: ["swarm", "traps"], at: ["fort", "banditcamp"], pic: "foe-bandit" },
  };
  const RAIDS = {
    barrow: { name: "The Drowned Barrow", tier: 1, at: ["barrow"], pic: "room-boss-barrow", fam: "undead", title: "Barrow-Breaker",
      text: "Under the black water lies a king who will not stay dead.",
      phases: [
        { name: "The Bone Tide", tags: ["undead", "elite"], hp: 250, dmg: 13, mech: ["swarm"], pic: "foe-draugr" },
        { name: "The Flooded Crypt", tags: ["undead", "elite"], hp: 270, dmg: 14, mech: ["traps", "venom"], pic: "room-trap-barrow" },
        { name: "Hrolfgar, the Drowned King", tags: ["undead", "boss", "elite"], hp: 330, dmg: 15, mech: ["ritual", "charge"], pic: "foe-deathlord", boss: true } ] },
    forge: { name: "Emberfall Forge", tier: 2, at: ["dwemer"], pic: "room-boss-dwemer", fam: "dwemer", title: "Forge-Quencher",
      text: "Deep forges still burn, and something made of brass still tends them.",
      phases: [
        { name: "Brass Sentries", tags: ["construct", "elite"], hp: 270, dmg: 14, mech: ["traps"], pic: "foe-dwarvenspider" },
        { name: "The Steam Halls", tags: ["construct", "elite"], hp: 255, dmg: 14, mech: ["quake", "swarm"], pic: "room-fight-dwemer" },
        { name: "The Cinder Colossus", tags: ["construct", "boss", "elite"], hp: 335, dmg: 15, mech: ["charge", "breath"], pic: "foe-centurion", boss: true } ] },
    spire: { name: "The Hollow Crown Spire", tier: 3, at: ["temple", "vampire"], pic: "bs-temple", fam: "daedra", title: "Crown-Breaker",
      text: "A queen without a kingdom calls the dead and the damned to her tower.",
      phases: [
        { name: "Thralls at the Gate", tags: ["humanoid", "elite"], hp: 280, dmg: 15, mech: ["swarm", "charge"], pic: "foe-vampire" },
        { name: "The Hall of Mirrors", tags: ["daedra", "elite"], hp: 300, dmg: 15, mech: ["mirror"], pic: "foe-dremora" },
        { name: "Queen Veyra of the Hollow Crown", tags: ["daedra", "boss", "elite"], hp: 345, dmg: 15.5, mech: ["ritual", "venom", "mirror"], pic: "art-boethiah", boss: true } ] },
    peak: { name: "Stormwatch Peak", tier: 3, at: ["lair"], pic: "raid-dragon", fam: "dragon", title: "Storm-Rider",
      text: "On the highest peak an old wyrm sleeps inside its own thunder.",
      phases: [
        { name: "The Wind-Torn Path", tags: ["beast", "elite"], hp: 280, dmg: 15, mech: ["traps", "quake"], pic: "foe-frostatronach" },
        { name: "The Wyrm's Brood", tags: ["dragon", "elite"], hp: 300, dmg: 16, mech: ["swarm", "breath"], pic: "foe-dragon" },
        { name: "Skaldrith the Storm-Wyrm", tags: ["dragon", "boss", "elite"], hp: 320, dmg: 15, mech: ["breath", "regrow", "charge"], pic: "raid-dragon", boss: true } ] },
  };
  const TIER_HP = [1, 1, 1.1, 1.2], TIER_DMG = [1, 1, 1.05, 1.1], TIER_GOLD = [1, 1, 1.35, 1.75];
  const RAID_LV = [0, 14, 20, 26];   // the hero level a raid tier is meant for (shown; the War table opens it)

  // ---------------------------------------------------------------- places
  const placeKind = (n) => { try { const p = WORLD.places[n]; return p ? p[2] : null; } catch { return null; } };
  const themeOf = (n) => { try { const i = typeof DUNGEONS !== "undefined" ? DUNGEONS.info(n) : null; return i ? i.theme : null; } catch { return null; } };
  let PLACES = null;
  function placesFor(at) {
    if (!PLACES) { PLACES = []; try { for (const n of Object.keys(WORLD.places)) PLACES.push([n, placeKind(n), themeOf(n)]); } catch { /* no world in this test */ } }
    return PLACES.filter(([, k, th]) => at.includes(th) || (!th && at.includes(k)) || (k === "landmark" && at.includes("landmark"))).map(([n]) => n);
  }
  const pick = (list, r) => (list.length ? list[Math.floor(r() * list.length)] : null);

  /* the party's three bounties today: the same on every phone (seeded by the leader and the real day) */
  function board(leaderId, t = nowS()) {
    const d = dayOf(t), r = rng(`wb|${leaderId}|${d}`), ids = Object.keys(BOUNTIES), out = [];
    const sh = ids.slice(); for (let i = sh.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sh[i], sh[j]] = [sh[j], sh[i]]; }
    const order = sh.slice(0, 3);
    for (const id of order) { const site = pick(placesFor(BOUNTIES[id].at), r) || "Whiterun"; out.push({ key: id, site, day: d }); }
    return out;
  }
  function phasesOf(rec) {
    if (rec.type === "raid") return RAIDS[rec.key].phases;
    const b = BOUNTIES[rec.key]; return [{ name: b.name, tags: b.tags, hp: b.hp, dmg: b.dmg, mech: b.mech, pic: b.pic, boss: true }];
  }
  const nameOf = (rec) => (rec.type === "raid" ? RAIDS[rec.key].name : BOUNTIES[rec.key].name);
  const picOf = (rec, i) => { const ph = phasesOf(rec)[i == null ? Math.min(rec.phase || 0, phasesOf(rec).length - 1) : i]; return (ph && ph.pic) || (rec.type === "raid" ? RAIDS[rec.key].pic : "foe-bandit"); };
  const raidSite = (key) => { const R = RAIDS[key]; const list = placesFor(R.at); return list.length ? list[hash("raid|" + key) % list.length] : "Whiterun"; };

  // ---------------------------------------------------------------- the war council (pure)
  const roleOfRec = (rec, uid) => { const v = rec && rec.roles && rec.roles[uid]; return v && ROLES[v.r] ? v : null; };
  /* present: ids of the heroes who will fight. warLv: the war table level (2: +10%, 3: +20%). */
  function council(rec, present, phaseIdx = rec.phase || 0, warLv = 0) {
    const ph = phasesOf(rec)[phaseIdx]; if (!ph) return null;
    const n = Math.max(1, present.length), k = warLv >= 3 ? 1.2 : warLv >= 2 ? 1.1 : 1;
    let hp = 1, dmg = 1, all = true;
    const habits = ph.mech.map((id) => {
      const M = MECHS[id], need = Math.max(1, Math.ceil(n * M.need - 0.001));
      let have = 0; const who = [];   // in "hands": a hero at 60% in a role is one full hand
      for (const uid of present) { const v = roleOfRec(rec, uid); if (v && M.roles.includes(v.r)) { have += clamp(+v.f || 0.35, 0.35, 1.5) * k / HAND; who.push(uid); } }
      const cov = clamp(have / need, 0, 1);
      if (cov < 1) all = false;
      hp *= 1 + (M.pen.hp || 0) * (1 - cov); dmg *= 1 + (M.pen.dmg || 0) * (1 - cov);
      return { id, name: M.name, text: M.text, roles: M.roles, need: Math.ceil(need), have: Math.round(have * 10) / 10, cov, who };
    });
    if (all) { hp *= 0.92; dmg *= 0.95; }
    return { phase: ph, habits, hp: Math.round(hp * 1000) / 1000, dmg: Math.round(dmg * 1000) / 1000, all, n };
  }
  /* the foe for one fight: its base at your level and tier, the party size, then the council */
  function makeFoe(lvl, rec, phaseIdx, n, cn) {
    const ph = phasesOf(rec)[phaseIdx], tier = rec.type === "raid" ? RAIDS[rec.key].tier : 1;
    const base = { name: T(ph.name), level: lvl, health: Math.round(ph.hp * TIER_HP[tier]), damage: Math.round(ph.dmg * BASE_DMG * (lvl < 15 ? 0.82 : 1) * TIER_DMG[tier] * 10) / 10, tags: [...ph.tags], danger: "high", gold: [0, 0], text: "" };
    const e = typeof G !== "undefined" && G.scaleEnemy ? G.scaleEnemy(base, lvl) : { ...base, hp: base.health };
    const grow = 1 + GROW_HP * Math.max(0, Math.min(MAX, n) - 1), gd = 1 + GROW_DMG * Math.max(0, Math.min(MAX, n) - 1);
    e.health = e.hp = Math.round(e.health * grow * (cn ? cn.hp : 1));
    e.damage = Math.round(e.damage * gd * (cn ? cn.dmg : 1) * 10) / 10;
    e.wb = rec.id; e.noGroup = true; e.boss = !!ph.boss; if (ph.boss) e.qboss = true;
    return e;
  }

  // ---------------------------------------------------------------- records
  const live = (rec, t = nowS()) => !!rec && rec.kind === "wb" && (rec.state === "open" ? t - (rec.t || 0) < LIVE : t - (rec.end || rec.t || 0) < DAY);
  const isMember = (rec, uid) => !!rec && (rec.members || []).some((m) => m.id === uid);
  const docs = () => (typeof TOGETHER !== "undefined" ? TG().all("wb") : []);
  /* my live record (newest first): open ones first, then won ones still waiting for me to take my share */
  function mine(S, list = docs(), t = nowS()) {
    const xs = list.filter((r) => isMember(r, S.id) && live(r, t)).sort((a, b) => (b.t || 0) - (a.t || 0));
    return xs.find((r) => r.state === "open") || xs.find((r) => r.state === "won" && r.by && r.by[S.id] && !(r.claims || {})[S.id]) || null;
  }
  const lvlOf = (S, members) => { const L = (S && typeof G !== "undefined" && G.fightLevel ? G.fightLevel(S) : S.level || 1); return Math.max(1, Math.round(L)); };
  /* the leader starts one. party: the party record. Returns { id, doc } or { err } */
  function start(S, party, type, key, site, t = nowS(), list = docs()) {
    const mem = (party && party.members) || [];
    if (mem.length < MIN_HERE) return { err: T("Bounties and raids need a party of 2 or more.") };
    if (party.leader && party.leader !== S.id) return { err: T("{name} leads your party: they pick the bounty or raid.", { name: party.leaderName || T("Your leader") }) };
    if (mem.some((m) => list.some((r) => r.state === "open" && isMember(r, m.id) && live(r, t)))) return { err: T("Your party already has a bounty or raid going. Finish it or give it up first.") };
    if (type === "raid" && !RAIDS[key]) return { err: T("No such raid.") };
    if (type === "bounty" && !BOUNTIES[key]) return { err: T("No such bounty.") };
    const id = `wb-${String(S.id).slice(-8)}-${Math.floor(t)}`;
    const doc = { kind: "wb", type, key, site, tier: type === "raid" ? RAIDS[key].tier : 1, lvl: lvlOf(S), leader: S.id, leaderName: S.name, members: mem.slice(0, MAX).map((m) => ({ id: m.id, name: m.name })),
      state: "open", phase: 0, wipes: 0, roles: { [S.id]: { r: bestRole(S), f: fitness(S, bestRole(S)) } }, by: {}, claims: {}, res: {}, t: Math.floor(t), cd: 0, day: dayOf(t) };
    return { id, doc };
  }
  /* a member picks a role (their own key only) */
  const roleEntry = (S, role) => ({ r: role, f: fitness(S, role) });
  /* who fights now: the leader and the members standing here (online) */
  function present(S, rec) { const here = typeof TOGETHER !== "undefined" ? TG().here(S).map((m) => m.id) : [S.id]; return [...new Set([S.id, ...here])].filter((id) => id === S.id || isMember(rec, id) || (TG().party() && TG().members().some((m) => m.id === id))).slice(0, MAX); }
  function chargeBlock(S, rec, t = nowS(), pres = present(S, rec)) {
    if (!rec || rec.state !== "open") return T("That's over.");
    if (rec.leader !== S.id) return T("Only {name} can lead the charge.", { name: rec.leaderName });
    if (S.location !== rec.site || (S.trip && S.trip.status) || S.dungeon) return T("The fight is at {place}. Get there first.", { place: rec.site });
    if (pres.length < MIN_HERE) return T("At least 2 heroes of your party must stand here with you.");
    if (t < (rec.cd || 0)) return T("Catch your breath: you can try again in {n} s.", { n: Math.ceil(rec.cd - t) });
    try { if (G.curHealth(S, t) < G.maxHealth(S) * 0.25) return T("You're too badly hurt to lead the charge. Heal up first."); } catch { /* fine */ }
    return "";
  }
  /* the leader's fight (inside tbCall). Returns the fight result for showFightResult, plus .wb = what to write */
  function fight(S, rec, opts = {}) {
    const t = opts.t || nowS(), pres = opts.present || present(S, rec), err = chargeBlock(S, rec, t, pres);
    if (err) return { text: err };
    const lv = opts.warLv != null ? opts.warLv : warLevelFor(rec, pres), cn = council(rec, pres, rec.phase, lv);
    const idx = rec.phase || 0, e = makeFoe(rec.lvl || lvlOf(S), rec, idx, pres.length, cn);
    const f = new G.Fight(S, e, null, t);
    const mates = [...new Set((f.allies || []).filter((a) => a && a.party && typeof a.uid === "string").map((a) => a.uid))];
    const fought = [...new Set([S.id, ...mates, ...pres])].slice(0, MAX);
    f.canFlee = true;
    f.run({ t, trySneak: false });
    const skills = f.apply(t);
    const ph = phasesOf(rec)[idx], last = idx >= phasesOf(rec).length - 1, out = { fight: f, skills, gold: 0, loot: [], title: T(ph.name) };
    const won = !!(f.won && f.hp > 0);
    if (won) out.text = last ? T("{name} falls! The whole party has earned its share: open Together to take yours.", { name: T(ph.name) }) : T("{name}: done. Regroup at the war council for the next fight.", { name: T(ph.name) });
    else {
      if (f.hp <= 0 && typeof G !== "undefined" && G.setHealth) G.setHealth(S, Math.max(1, G.maxHealth(S) * DOWN_HP), t);   // driven back, not dead
      out.text = f.fled ? T("You break off and pull the party back.") : T("The party is driven back. Heal up, rethink the roles and try again.");
      out.fled = !!f.fled;
    }
    out.wb = { won, idx, fought, wipe: !won };
    return out;
  }
  /* the record after a fight (pure; the leader writes it) */
  function afterFight(rec, res, t = nowS()) {
    const nx = { ...rec, by: { ...(rec.by || {}) }, res: { ...(rec.res || {}) } };
    for (const uid of res.fought || []) nx.by[uid] = (nx.by[uid] || 0) + (res.won ? 1 : 0);
    if (!nx.members.some((m) => (res.fought || []).includes(m.id))) { /* fine */ }
    if (res.won) {
      nx.res[res.idx] = { won: 1, t: Math.floor(t), n: (res.fought || []).length };
      nx.phase = res.idx + 1; nx.cd = 0;
      if (nx.phase >= phasesOf(rec).length) { nx.state = "won"; nx.end = Math.floor(t); }
    } else {
      nx.wipes = (nx.wipes || 0) + 1; nx.cd = Math.floor(t + TRY_CD);
      if (nx.wipes >= MAX_WIPES) { nx.state = "lost"; nx.end = Math.floor(t); }
    }
    return nx;
  }
  /* new members join the record when they're in the party (the leader adds them at the council) */
  function addMembers(rec, party) {
    const add = ((party && party.members) || []).filter((m) => !isMember(rec, m.id)).slice(0, Math.max(0, MAX - rec.members.length));
    return add.length ? { ...rec, members: [...rec.members, ...add.map((m) => ({ id: m.id, name: m.name }))] } : rec;
  }
  /* the war table level that counts: the best among the heroes here (their company's War table) */
  function warLevelFor(rec, pres) {
    if (typeof LONGHOUSE === "undefined" || !LONGHOUSE.companyOf || typeof HALLPLUS === "undefined") return 0;
    let best = 0;
    for (const uid of pres || []) { const d = LONGHOUSE.companyOf(uid); if (d) best = Math.max(best, HALLPLUS.warLevel(LONGHOUSE.derive(d))); }
    return best;
  }
  function raidOpen(S, key, pres) { const R = RAIDS[key]; return !!R && warLevelFor(null, pres || [S.id]) >= R.tier; }

  // ---------------------------------------------------------------- rewards
  const ITEMS = () => (typeof D !== "undefined" && D.ITEMS ? D.ITEMS : {});
  const GEMS = ["gem_garnet", "gem_amethyst", "gem_sapphire", "gem_ruby", "gem_emerald", "gem_diamond", "gem_flawless_ruby", "gem_flawless_sapphire", "gem_flawless_diamond"];
  const POTS = ["potion_health", "potion_stamina", "potion_magicka", "soul_gem_common", "soul_gem_greater"];
  function wbSave(S, t) { const w = S.wb = S.wb || {}; w.got = w.got || {}; w.rw = w.rw || {}; if (w.bd !== dayOf(t)) { w.bd = dayOf(t); w.bn = 0; } return w; }
  /* what one hero gets (the same wherever it is worked out). share: 1 full, 0.5 joined late, 0.2 over the cap */
  function reward(rec, uid, share = 1, bonus = 0) {
    const r = rng(`${rec.id}|${uid}|loot`), L = rec.lvl || 10, raid = rec.type === "raid", tier = rec.tier || 1;
    const g0 = raid ? (120 + 16 * L) * TIER_GOLD[tier] : 45 + 7 * L;
    const gold = Math.round(g0 * (0.9 + r() * 0.2) * share * (1 + bonus));
    const items = [], gems = GEMS.filter((g) => ITEMS()[g]), pots = POTS.filter((p) => ITEMS()[p]);
    if (share >= 0.5) {
      const gi = clamp(Math.floor((raid ? 2 + tier : 1) + r() * 3 + L / 15), 0, gems.length - 1);
      if (gems.length && r() < (raid ? 1 : 0.6)) items.push(gems[gi]);
      if (raid && gems.length && r() < 0.5) items.push(gems[clamp(gi - 2, 0, gems.length - 1)]);
      if (pots.length) items.push(pots[Math.floor(r() * pots.length)]);
    }
    return { gold, items, xp: Math.round((raid ? 60 : 30) * share) };
  }
  /* inside Store.change: mark my claim (pure). */
  function claimDoc(rec, uid, t = nowS()) {
    if (!rec || rec.state !== "won" || !(rec.by || {})[uid] || (rec.claims || {})[uid]) return null;
    return { ...rec, claims: { ...(rec.claims || {}), [uid]: Math.floor(t) } };
  }
  /* put my share in my save once (S.wb.got guards it), with the daily/weekly caps */
  function give(S, rec, t = nowS()) {
    const w = wbSave(S, t);
    if (w.got[rec.id]) return null;
    w.got[rec.id] = Math.floor(t);
    for (const k of Object.keys(w.got)) if (t - w.got[k] > 3 * DAY) delete w.got[k];
    const phases = phasesOf(rec).length, fought = (rec.by || {})[S.id] || 0;
    let share = fought >= Math.ceil(phases / 2) ? 1 : 0.5, capped = false;
    if (rec.type === "bounty") { if (w.bn >= BOUNTY_DAY) { share = 0.2; capped = true; } else w.bn++; }
    else { if (w.rw[rec.key] === weekOf(t)) { share = 0.2; capped = true; } else w.rw[rec.key] = weekOf(t); }
    let bonus = 0;
    if (rec.type === "raid" && typeof LONGHOUSE !== "undefined" && typeof HALLPLUS !== "undefined") { const d = LONGHOUSE.mine(S); if (d) bonus = HALLPLUS.raidBonus(LONGHOUSE.derive(d)); }
    const got = reward(rec, S.id, share, bonus);
    S.gold = (S.gold || 0) + got.gold;
    for (const it of got.items) if (ITEMS()[it]) G.give(S, it, 1);
    const ups = typeof G !== "undefined" && G.useSkill ? G.useSkill(S, "Etiquette", got.xp) || [] : [];
    let title = null;
    if (rec.type === "raid" && share >= 0.5) {
      const ti = RAIDS[rec.key].title;
      if (!(S.titles || []).includes(ti)) { S.titles = [...(S.titles || []), ti]; title = ti; }
      if (typeof LONGHOUSE !== "undefined") { try { LONGHOUSE.addTrophy(S, `boss-${RAIDS[rec.key].fam}`); } catch { /* fine */ } }
      if (typeof HALLPLUS !== "undefined") { try { HALLPLUS.noteRaid(S, rec.id, RAIDS[rec.key].name, 30 + 15 * rec.tier); } catch { /* fine */ } }
    }
    S.stats = { ...(S.stats || {}), [rec.type === "raid" ? "raids" : "wbounties"]: ((S.stats || {})[rec.type === "raid" ? "raids" : "wbounties"] || 0) + 1 };
    const names = got.items.map((x) => (ITEMS()[x] ? ITEMS()[x].name : x));
    const text = (capped ? T("You've had your reward for this already, so you take a helper's share: ") : "") + T("{name}: your share is {g} gold{items}.", { name: T(nameOf(rec)), g: got.gold, items: names.length ? ", " + names.join(", ") : "" }) + (title ? " " + T("New title: {t}.", { t: T(title) }) : "");
    return { ...got, text, title, ups, capped };
  }

  // ---------------------------------------------------------------- journal
  function tasks(S) {
    const rec = mine(S); if (!rec) return [];
    const ph = phasesOf(rec), i = Math.min(rec.phase || 0, ph.length - 1), raid = rec.type === "raid";
    const objective = rec.state === "won" ? T("Won! Open Social → Together to take your share.")
      : S.location !== rec.site ? T("Go to {place} with your party.", { place: rec.site })
      : T("Hold the war council and pick your role, then {name} leads the charge: {fight}.", { name: rec.leaderName, fight: T(ph[i].name) });
    return [{ key: `wb:${rec.id}`, title: T(nameOf(rec)), giver: raid ? T("Your company's war table") : T("The party's bounty board"), from: rec.site,
      objective, text: raid ? T(RAIDS[rec.key].text) : T("{name}, {what}. Too much for one hero.", { name: T(BOUNTIES[rec.key].name), what: T(BOUNTIES[rec.key].what) }),
      prog: { have: Math.min(rec.phase || 0, ph.length), need: ph.length }, reward: raid ? T("A big share of gold, gems, a trophy and a title") : T("A share of gold and a gem"),
      place: rec.state === "won" ? null : rec.site, tab: "active", cat: raid ? "Company" : "Jobs", kind: raid ? "fac" : "jobs",
      act: rec.state === "won" ? { label: T("Take my share"), run: () => { TG().show("warband"); return null; } } : null }];
  }
  if (typeof NPCTASKS !== "undefined") NPCTASKS.register("warband", tasks);

  // ---------------------------------------------------------------- gates (pacing.js lists them, PACING.md)
  const LV_BOUNTY = 8, LV_RAID = 14;

  // ---------------------------------------------------------------- screens
  const img = (k) => `<img src="${esc(k)}.webp" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`;
  const pct = (v) => `${v >= 1 ? "+" : ""}${Math.round((v - 1) * 100)}%`;
  function councilHTML(S, rec, ctx) {
    const pres = present(S, rec), lv = warLevelFor(rec, pres), ph = phasesOf(rec), i = Math.min(rec.phase || 0, ph.length - 1);
    const cn = council(rec, pres, i, lv), me = roleOfRec(rec, S.id), lead = rec.leader === S.id, t = nowS();
    const pips = ph.map((p, k) => `<span class="wb-pip${k < (rec.phase || 0) ? " done" : k === i ? " now" : ""}" title="${esc(T(p.name))}">${k < (rec.phase || 0) ? ic("check") : k + 1}</span>`).join("");
    const nameOfId = (uid) => (rec.members.find((m) => m.id === uid) || { name: uid === S.id ? S.name : "?" }).name;
    const habits = cn.habits.map((h) => `<div class="wb-habit${h.cov >= 1 ? " ok" : ""}"><div class="wb-hh"><b>${esc(T(h.name))}</b><span>${h.roles.map((r) => `${ic(ROLES[r].icon)} ${esc(T(ROLES[r].name))}`).join(" / ")}</span></div>
      <p>${esc(T(h.text))}</p><div class="wb-bar"><i style="width:${Math.round(h.cov * 100)}%"></i></div><span class="wb-cov">${h.cov >= 1 ? T("Covered") : T("{have} of {need} needed", { have: h.have, need: h.need })}${h.who.length ? " · " + h.who.map((u) => esc(nameOfId(u))).join(", ") : ""}</span></div>`).join("");
    const roleBtns = ROLE_IDS.map((r) => `<button class="wb-role${me && me.r === r ? " on" : ""}" data-tg="wbrole" data-id="${r}" aria-pressed="${!!(me && me.r === r)}">${ic(ROLES[r].icon)}<b>${esc(T(ROLES[r].name))}</b><span>${Math.round(fitness(S, r) * 100)}%</span></button>`).join("");
    const who = pres.map((uid) => { const v = roleOfRec(rec, uid); return `<span class="wb-who${uid === S.id ? " me" : ""}">${esc(nameOfId(uid))}${v ? ` · ${ic(ROLES[v.r].icon)} ${esc(T(ROLES[v.r].name))}` : ` · <i>${T("no role yet")}</i>`}</span>`; }).join("");
    const block = chargeBlock(S, rec, t, pres);
    const foe = makeFoe(rec.lvl || 10, rec, i, pres.length, cn);
    return `<div class="wb-card"><div class="wb-pic">${img(picOf(rec))}<div class="wb-cap"><b>${esc(T(nameOf(rec)))}</b><span>${esc(rec.site)} · ${rec.type === "raid" ? T("Raid, tier {n}", { n: rec.tier }) : T("Bounty")}</span></div></div>
      <div class="wb-pips">${pips}</div><h3>${T("War council")}: ${esc(T(ph[i].name))}</h3>
      <p class="sub">${T("It will fight with these habits. Split the roles so every habit is covered.")}</p>${habits}
      <div class="wb-foe">${T("Foe health {hp}, damage {dmg}", { hp: foe.health, dmg: foe.damage })} · <b class="${cn.all ? "good" : "bad"}">${cn.all ? T("Every habit covered: it comes in weaker.") : T("Uncovered: health {hp}, damage {dmg}.", { hp: pct(cn.hp), dmg: pct(cn.dmg) })}</b></div>
      <h3>${T("Your role")}</h3><div class="wb-roles">${roleBtns}</div>
      <div class="wb-here">${T("Here now ({n} of {m})", { n: pres.length, m: MAX })}: ${who}</div>
      ${rec.wipes ? `<p class="sub">${T("Tries left: {n}", { n: MAX_WIPES - rec.wipes })}</p>` : ""}
      ${lead ? `<button class="btn pri wb-go" data-tg="wbgo"${block ? " disabled" : ""}>${ic("swords")} ${T("Charge!")}</button>${block ? `<p class="sub">${esc(block)}</p>` : ""}<button class="btn sm danger" data-tg="wbquit">${T("Give it up")}</button>`
        : `<p class="sub">${S.location !== rec.site ? T("The fight is at {place}. Get there first.", { place: esc(rec.site) }) : T("Waiting for {name} to lead the charge. You fight beside them.", { name: esc(rec.leaderName) })}</p>`}</div>`;
  }
  function wonHTML(S, rec) {
    const mineShare = (rec.by || {})[S.id], took = (rec.claims || {})[S.id] || (S.wb && S.wb.got && S.wb.got[rec.id]);
    return `<div class="wb-card wb-won"><div class="wb-pic">${img(picOf(rec, phasesOf(rec).length - 1))}<div class="wb-cap"><b>${esc(T(nameOf(rec)))}</b><span>${T("Won!")}</span></div></div>
      <p>${T("{n} heroes fought.", { n: Object.keys(rec.by || {}).length })}</p>
      ${mineShare && !took ? `<button class="btn pri" data-tg="wbclaim">${ic("gold")} ${T("Take my share")}</button>` : took ? `<p class="sub">${T("You took your share.")}</p>` : `<p class="sub">${T("You weren't in a fight, so there's no share for you this time.")}</p>`}</div>`;
  }
  function boardHTML(S, ctx) {
    const p = TG().party(), lead = TG().isLeader(S, p), inP = TG().inParty(p), t = nowS();
    const w = wbSave(S, t), left = Math.max(0, BOUNTY_DAY - (w.bn || 0));
    const offers = board(p && p.leader ? p.leader : S.id, t);
    let h = `<h3>${ic("scroll")} ${T("Today's bounties")}</h3><p class="sub">${T("Hard foes, only for a party (2 to 8 heroes). The foe grows with every hero who fights. Rewards left today: {n} of {m}.", { n: left, m: BOUNTY_DAY })}</p>`;
    h += offers.map((o) => { const B = BOUNTIES[o.key]; return `<div class="wb-offer">${img(B.pic)}<div class="t"><b>${esc(T(B.name))}</b><span>${esc(T(B.what))} · ${esc(o.site)}</span><span class="wb-hab">${B.mech.map((m) => esc(T(MECHS[m].name))).join(" · ")}</span></div>
      ${inP && lead ? `<button class="btn sm pri" data-tg="wbtake" data-id="${o.key}" data-site="${esc(o.site)}">${T("Take it")}</button>` : ""}</div>`; }).join("");
    if (!inP) h += `<p class="sub">${T("Form a party in Social → Party to take one.")}</p>`;
    else if (!lead) h += `<p class="sub">${T("Your party leader takes the bounty. Tell them which one!")}</p>`;
    if (TG().open(S, "co_raids")) {
      const pres = TG().here(S).map((m) => m.id), lv = warLevelFor(null, pres);
      h += `<h3 style="margin-top:12px">${ic("skull")} ${T("Raids")}</h3><p class="sub">${lv ? T("Your company's war table is level {n}.", { n: lv }) : T("Raids open with a War table in your company's longhouse (Social → Company → Rooms).")}</p>`;
      h += Object.entries(RAIDS).map(([k, R]) => { const ok = lv >= R.tier, done = (w.rw || {})[k] === weekOf(t); return `<div class="wb-offer${ok ? "" : " locked"}">${img(R.pic)}<div class="t"><b>${esc(T(R.name))}</b><span>${T("Tier {n}", { n: R.tier })} · ${T("for level {n}+", { n: RAID_LV[R.tier] })} · ${esc(raidSite(k))}</span><span>${esc(T(R.text))}</span>${done ? `<span class="sub">${T("Reward taken this week: you'd come as a helper.")}</span>` : ""}</div>
        ${ok && inP && lead ? `<button class="btn sm pri" data-tg="wbraid" data-id="${k}">${T("Lead it")}</button>` : !ok ? `<span class="sub">${T("War table {n}", { n: R.tier })}</span>` : ""}</div>`; }).join("");
    }
    return h;
  }
  function html(S, ctx) {
    const rec = mine(S);
    if (rec && rec.state === "open") return councilHTML(S, rec, ctx);
    if (rec && rec.state === "won") return wonHTML(S, rec) + boardHTML(S, ctx);
    return boardHTML(S, ctx);
  }
  async function click(a, el, S, ctx) {
    const p = TG().party(), t = nowS();
    if (a === "wbtake" || a === "wbraid") {
      const type = a === "wbraid" ? "raid" : "bounty", key = el.dataset.id;
      if (type === "raid" && !raidOpen(S, key, TG().here(S).map((m) => m.id))) return T("Your company's war table isn't big enough for that raid yet.");
      const r = start(S, p, type, key, type === "raid" ? raidSite(key) : el.dataset.site, t);
      if (r.err) return r.err;
      const ok = await TG().put(r.id, r.doc);
      return ok ? T("{name}: the party is on it. Go to {place}.", { name: T(nameOf(r.doc)), place: r.doc.site }) : T("Nobody answered. Try again.");
    }
    const rec = mine(S); if (!rec) return "";
    if (a === "wbrole") {
      const role = el.dataset.id; if (!ROLES[role]) return "";
      return TG().change(rec.id, (d) => (d.state === "open" ? { ...d, roles: { ...(d.roles || {}), [S.id]: roleEntry(S, role) } } : d));
    }
    if (a === "wbquit") {
      if (rec.leader !== S.id) return "";
      return TG().change(rec.id, (d) => ({ ...d, state: "lost", end: Math.floor(t), quit: 1 }));
    }
    if (a === "wbclaim") {
      let can = false;
      const err = await TG().change(rec.id, (d) => { const nx = claimDoc(d, S.id, t); if (!nx) return d; can = true; return nx; });
      if (err) return err;
      if (!can && !((rec.claims || {})[S.id])) return T("There's no share for you this time.");
      const got = give(S, rec, t); if (!got) return T("You took your share already.");
      if (TG().api && TG().api.showMessage) TG().api.showMessage(T("Your share"), got.text, false, !!got.title);
      return got.text;
    }
    if (a === "wbgo") {
      const api = TG().api, pres = present(S, rec);
      const err = chargeBlock(S, rec, t, pres); if (err) return err;
      if (p) await TG().change(rec.id, (d) => addMembers(d, p));
      const cur = TG().get(rec.id) || rec;
      const run = () => fight(S, cur, { present: pres });
      const done = async (r) => {
        if (r && r.wb) await TG().change(cur.id, (d) => (d.state === "open" && (d.phase || 0) === r.wb.idx ? afterFight(d, r.wb) : d));
        else if (r && r.retreated) await TG().change(cur.id, (d) => (d.state === "open" ? afterFight(d, { won: false, idx: d.phase || 0, fought: [] }) : d));   // fell back from the defeat screen: a try used up
        if (api && api.showFightResult && r && (r.fight || r.text)) api.showFightResult(r);
        api && api.persist && api.persist(true); api && api.render && api.render();
      };
      if (api && api.tbCall) api.tbCall(run, done); else await done(run());
      return "";
    }
    return "";
  }
  /* toasts: a member hears when the party takes a bounty, wins a fight, or wins it all */
  const heard = {};
  function tick(S) {
    const rec = mine(S); if (!rec) return;
    const k = `${rec.id}|${rec.state}|${rec.phase || 0}|${rec.wipes || 0}`;
    if (heard[rec.id] === k) return;
    const first = !heard[rec.id]; heard[rec.id] = k;
    if (rec.leader === S.id && !first) return;
    let msg = "";
    if (first && rec.state === "open" && rec.leader !== S.id) msg = T("{who} took {name} for the party. Social → Together.", { who: rec.leaderName, name: T(nameOf(rec)) });
    else if (rec.state === "won") msg = T("{name} is beaten! Take your share in Social → Together.", { name: T(nameOf(rec)) });
    else if (!first && rec.state === "open" && rec.wipes) msg = T("The party was driven back. Pick roles again at the war council.");
    else if (!first && rec.state === "open") msg = T("On to the next fight: {name}.", { name: T(phasesOf(rec)[rec.phase].name) });
    if (msg && TG().api && TG().api.toast) TG().api.toast(msg);
  }
  const badge = (S) => { const rec = mine(S); return rec && rec.state === "won" && (rec.by || {})[S.id] && !(rec.claims || {})[S.id] ? 1 : 0; };
  if (typeof TOGETHER !== "undefined") TOGETHER.section({ id: "warband", order: 10, name: "Bounties & raids", icon: ic("skull"), gate: "co_bounty", level: LV_BOUNTY, html, click, tick, badge, owns: (a) => /^wb/.test(a) });

  return { ROLES, ROLE_IDS, MECHS, BOUNTIES, RAIDS, TIER_HP, TIER_DMG, TIER_GOLD, RAID_LV, GROW_HP, GROW_DMG, MAX_WIPES, BOUNTY_DAY, LV_BOUNTY, LV_RAID,
    fitness, bestRole, board, phasesOf, nameOf, raidSite, placesFor, council, makeFoe, start, roleEntry, chargeBlock, fight, afterFight, addMembers, warLevelFor, raidOpen,
    reward, claimDoc, give, live, mine, tasks, html, click, tick, badge, present };
})();
if (typeof module !== "undefined") module.exports = WARBAND;
