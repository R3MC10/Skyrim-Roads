# Pacing: new systems arrive gradually

Remigiusz (3 Dec 2026): "content should arrive gradually as the player progresses in the game."
Players already found the menus overwhelming, and the mod-style systems merged in early December (survival, 171 spells,
the perk overhaul, the gear mod, hunting, the combat mod, the map key and pouches) were all on from minute one.
Now a brand-new hero starts small and every system opens when the hero gets there: by **level**, by a **story step**
(act 1 of the new campaign), or by **discovery** (the first time you'd really use it). Whichever comes first.

Rough clock (median, from `tests/sim_unlocktimes.js`): level 2 ≈ 20 min, 3 ≈ 35 min, 4 ≈ 1 h, 5 ≈ 1.5 h, 6 ≈ 2 h,
8 ≈ 3.5 h, 10 ≈ 5.5 h, 12 ≈ 8 h, 15 ≈ 13 h.

## What a new hero starts with
- Items, the Journal and the Map (the older first-hour locks in `featlock.js` open the Area tab, Skills, Magic and Social).
- Survival: **warmth and food** meters only.
- Magic: the starting spells. Shops sell Novice tomes only; higher tomes appear as your skill grows (25 / 50 / 75, already in `spellbook.js`).
- Perks: the plain perk trees (they open at level 2).
- Fights: normal turn-based fights. Foes still think (circling, flanking, honest intent chips): that isn't a menu, so it stays on.
- Gear: shops sell tier 1-2 only; drops follow your level (new tiers at levels 8 / 16 / 26 / 36) and the forge follows your Smithing (already in `gearmod.js`).

## When the rest opens

| Gate id | What opens | When it opens (first of these) | What the "New:" card says |
|---|---|---|---|
| `surv_camp` | Camping: the Camp card (fire, tent, cook, sleep) and its buttons | The first time you stop in the wilds after the escape, from level 2 · or level 5 | Out in the wilds you can light a fire, pitch a tent, cook and sleep. |
| `surv_drink` | The Drink meter, thirst, drinking and filling waterskins | Level 3 · or act 1 reaches "The First Gate" | Drink joins your meters. Carry a waterskin. |
| `surv_rest` | The Rest meter and tiredness | Level 4 · or act 1 reaches "Faces in Whiterun" | Rest joins your meters. Sleep now and then. |
| `cm_dodge` | The Dodge roll on the fight bar | After the escape: level 2 · or your first two fights won | Tap Dodge when a big blow is coming. |
| `cm_injury` | Injuries from big hits | The first big hit that would injure you, from level 3 · or level 6 | Big hits can leave an injury; a bed, a potion or a healer fixes it. |
| `spl_combo` | Spell combos | The first time you cast two different spells in a row at the same foe (after the escape) · or level 10 | Two fitting spells one after the other make a combo. |
| `spl_rite` | (explanation only) Rituals | When you learn your first ritual (Expert tomes at the College, rare elite loot) | A ritual is a big, slow spell... |
| `spl_research` | Spell research at the College (Spell crafting) | Joining the College · or level 15 | The scholars research spells of your own design. |
| `p2x_styles` | Perk styles and the overhaul's deeper perks | From level 3, when one of your skills gets within 5 of a style perk (deeper perks keep showing as each skill grows) | Some perks are a Style: one per tree. |
| `hm_lodge` | The hunters' lodge in towns (bounties, pelt buyer, trophy wall) | Once Gathering is open (level 3 or Faendal's lesson) and you skin your first animal · or level 4 | Every town has a hunters' lodge. |
| `hm_tracks` | Fresh tracks near you, on the map and the Tracking card | Your first visit to a hunters' lodge · or 2 animals skinned · or level 6 | Fresh tracks now turn up near you. |
| `museum` | The Hall of Finds in Whiterun | When you carry your first one-of-a-kind find | You found something one of a kind: put it on display. |
| `map_key` | The Map key button (marker list, Show filters, the way to your quest) | Three new places found · or level 3 | The key button lists every marker and shows the way. |
| `pouches` | Belt pouches and bandoliers in shops and at the forge | Your pack first gets 85% full · or level 6 | Need more room? Shops now sell pouches. |
| `co_bounty` | Party bounties: Social → Together → Bounties & raids (only with a party of 2+) | Level 8 | Hard bounties for a party of 2 or more. Split the roles and charge together. |
| `co_tavern` | Tavern games with friends: dice, cards, arm-wrestling, drinking contest, feast | Level 3 | Lay out a table at an inn for your friends. |
| `co_spar` | Friendly duels anywhere (Social → Together → Duels & tournaments) | Level 4 | Spar with friends anywhere. Nobody gets hurt, and you learn from every bout. |
| `co_tourney` | Tournaments for 4 or 8 friends, pot from entry fees, a title | Level 8 | Call a tournament in any town: a bracket, a pot and a title. |
| `co_convoy` | Trade runs together: Driver, Scout, Guard, Trader | Level 7 | Haul goods with your party from town to town. |
| `co_rally` | Rally the town during great world events: one shared bar for everyone there | Level 11 | When a great event hits a town, everyone there can help. |
| `co_raids` | Raids (three fights and a unique boss), opened by the company's War table | Level 14 | Raids: three fights in a row and a unique boss. Build a War table to open them. |

Not gated: the sound pack, the gear mod's items (they already scale by level and region), smarter foes, the 40 new spells
(they come through tomes that already follow your skill), "Show the way" from a pin or a place panel (helps new players).

The older gates stay as they were: `featlock.js` (Area tab, Skills, Magic, Social in the first hour) and `unlocks.js`
(perks 2, gathering and cooking 3, smithing 4, followers and alchemy 5, horses 6, dungeons 7, clans and houses 8,
enchanting 9, deadly dungeons and shouts 10, world events 11, world bosses 12, elite encounters 15, legendary hunts 20).
The story can open those early (`FEATLOCK.grant`, e.g. meeting the smith opens the forge).

## Rules
- **Every new system is gated by progress**, never all at once for a new hero. Pick a level, a story step or a first use.
- Locked things are **hidden**, not greyed out. When one opens: **one short "New: …" card**, in English and Polish.
- Cards **queue**: one at a time, only when nothing else is on screen (no window, no fight, no intro, no map reveal), at least 8 s apart.
- **Existing heroes lose nothing**: a hero from before a gate existed gets everything they already reached (its `when` or `used`), quietly, with no pile of cards. Old saves (from before the first-hour locks) see everything.
- **Settings → Guidance → Show all features** opens everything for veterans (and can be turned back off).

## How to gate a new system (for every branch: mod_world, mod_jobs, mod_homes, mod_dungeons, ...)
The full note is at the top of `game/featlock.js`. In short:

```js
// 1) once, at load (your file, or a row in pacing.js). A file that loads before featlock.js pushes the same
//    object to (self.FEATLOCK_ADD = self.FEATLOCK_ADD || []) instead.
if (typeof FEATLOCK !== "undefined") FEATLOCK.add({
  id: "jobs_bard", name: "Bard gigs", line: "Play at an inn for tips. Area tab → Inn.",
  pl: { name: "Występy barda", line: "Graj w gospodzie za napiwki. Zakładka Okolica → Gospoda." },
  when: (s) => s.level >= 5 || FEATLOCK.act1(s) >= 4,   // opens by itself (level / act 1 step)
  ready: (s) => !FEATLOCK.inIntro(s),                  // optional: may it open by discovery
  used: (s) => !!s.bard,                               // an existing hero already had it: stays open
  sections: ["bardstage"], acts: ["bardplay"], subs: [], sel: ["#bardBtn"],   // hidden/refused while locked
});
// 2) at run time, where it shows itself:
if (typeof FEATLOCK !== "undefined" && !FEATLOCK.gate(S, "jobs_bard")) return "";
// or let the first real use open it (when ready) and show its card:
FEATLOCK.gate(S, "jobs_bard", { discover: true });
```

Area sections, button acts and sub-tabs listed in `add` are refused automatically through `UNLOCKS.section/sections/act/tab`.
A plain **level** unlock with the big "Level N: … unlocked" scene uses `UNLOCKS.add({ id, level, name, teaser, sections, acts, subs, hide, used })`.
Add a row to the table above, and a check to `tests/test_pacing.js`.
