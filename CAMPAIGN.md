# The campaign: which step teaches what

Remigiusz (Dec 2026): *"The game should guide new players with all the features. I want the campaign designed around all
the mechanics so players will learn everything over time as they level up and progress with the story."*

How it works in code:
- `game/featlock.js` (FEATLOCK): what a **new** hero sees. Starts with **Items, Journal, Map** only. Old saves see everything.
- `game/unlocks.js` (UNLOCKS): big systems still open **by level** as a fallback (forge 4, followers 5, horses 6 ...).
- `game/campaign.js` (CAMPAIGN): the **story opens them earlier** (`FEATLOCK.grant`), one system per main-quest step,
  plus optional **trainer lessons** (Journal → Lessons → Start lesson) and the Journal teaching.
- `game/first30.js`: the opening quest line (Riverwood → Whiterun → the Jarl → first level-up → the bandit chief).
- The escape-dungeon intro (`claude/intro`, being built) runs before all of this. When it ends, Social opens.
- In a party, story quests everyone has active move on together (the leader's stages, one step at a time).

Legend: **Opens** = becomes visible/usable. **Teaches** = the step's job is to make the player use it once.
"Lv" = the level-unlock fallback (unlocks.js) for players who skip the story.

## Chapter 0 — The escape (intro, ~10–15 min, solo)
| System | How it's taught | Opens |
|---|---|---|
| Fights, enemy intents, fight mini-games | Guide NPC (Hadvar/Ralof style) walks you through the first fights | — |
| Looting, gear, inventory | You start in prisoner clothes and loot your gear in the dungeon | Items |
| Sneak, lockpicking, a simple puzzle | Guide shows you a sleeping guard, a locked gate, a lever puzzle | — |
| Magic | A spell tome on a dead mage; cast it once | Magic (`FEATLOCK.unlock(S,"magic")`) |
| Character creation | Mid-intro, like Skyrim (presets for the impatient) | — |
| The Journal | The guide hands it to you; first quest must be Tracked (+25 gold) | Journal |
| The world map ("wow") | Leaving the dungeon reveals the big map; goal: warn the Jarl | Map, Social |

## Chapter 1 — Riverwood to Whiterun (first30.js "Before the Storm", Lv 1–2)
| Step | Teaches | Opens |
|---|---|---|
| Trouble at the Mill | Attack, reading the foe's next move, guarding a big blow | — |
| A Better Fit | Putting on armour, the paper doll | — |
| On to Whiterun | Travel on the map, the compass, the tracked goal | Area tab (first town) |
| The Jarl's Ear | Sparring; skills rise by use | — |
| Growing Stronger | Level-up, the first perk point | Skills & stats, Perks (Lv 2) |
| The Bandit Chief | Elite foes, wind-ups, boss fights | — |
| Word Spreads | Rewards; what comes next | Trainer lessons offered in Whiterun |

## Chapter 2 — The main quest (quests.js `main`, stage → lesson in campaign.js LESSONS)
| Stage | Step | Teaches / opens early | Lv fallback |
|---|---|---|---|
| 1 | Bleak Falls Barrow | Dungeons (rooms, rest, puzzle, a loot vote in parties), **gathering** on the way | gathering 3 |
| 1 | (inside the barrow) | First Word Wall → your first Word of Power | — |
| 2 | The Dragonstone (Farengar) | **Magic** (Sparks tome from Farengar) | — |
| 3 | Dragon Rising | **Shouts** and dragon souls, a big fight with allies | shouts 10 |
| 4 | The Way of the Voice | You're Thane: **followers** (Lydia) and **horses** (High Hrothgar is far) | 5 / 6 |
| 5 | The Horn of Jurgen Windcaller | **Proper dungeons** (elite rooms, better loot) | dungeons 7 |
| 6 | A Blade in the Dark | **Enchanting** (Delphine), the second dragon | enchanting 9 |

## Trainer lessons (optional, Journal → Lessons, campaign.js TRAINERS)
Each one opens its system the moment you start it and gives a small reward when done.
| Lesson | Trainer | Offered after | Teaches / opens | Reward |
|---|---|---|---|---|
| Hot Iron | Adrianne, Warmaiden's (Whiterun) | reaching Whiterun | Forge: make or improve one thing → **smithing** | 40 gold, iron, leather |
| A Pinch of This | Arcadia (Whiterun) | reaching Whiterun | Brew one potion → **alchemy** | 40 gold, 2 minor healing |
| What the Land Gives | Faendal (Riverwood) | reaching Whiterun | Pick 3 plants/parts → **gathering** | 30 gold, stamina potion |
| Quiet Hands | off-duty guard (Whiterun) | reaching Whiterun | Pick a lock or sneak | 40 gold, 3 lockpicks |
| Sparks and Spells | Farengar (Whiterun) | the Dragonstone step | Cast a spell in a fight → **Magic** | 50 gold, Sparks tome |
| Saddle Up | Skulvar, Whiterun Stables | the Way of the Voice (or Lv 5) | Get a horse → **horses** | 60 gold, stamina potion |
| Stronger Together | Hulda, the Bannered Mare | after the intro, Lv 2 | Travel in a party; shared story steps | 50 gold, healing potion |

## Later systems → where they're taught (planned, by level and story)
| System | Taught by | Lv fallback |
|---|---|---|
| Cooking & recipes | first inn stay / a cooking lesson at the Bannered Mare (to add) | 3 |
| Houses & homesteads | Thane of Whiterun → Breezehome (Proventus) | 8 |
| Clans, clan wars | first clan invite / Social | 8 / 9 |
| Guilds (Companions, College, Thieves, Brotherhood) | their own quest lines, offered in their towns | — |
| Civil War, Daedric quests | their givers on the map | — |
| Treasure maps | first treasure map found in a dungeon (tap the X) | — |
| Trading with players, market board | Social → Trade; Market stalls in towns | — |
| Arena | Windhelm | — |
| World events & world bosses | the world news when they open | 11 / 12 |
| Legendary hunts | a Jarl's steward | 20 |
| Standing stones | the Guardian Stones near Riverwood (first trip) | — |
| NPC tasks (jobs, rumours, contracts) | notice boards and innkeepers; they show in the Journal | — |

## Rules for new systems
Every new system must say here **which step or lesson teaches it**, and either open by story (`FEATLOCK.grant`/`unlock`)
or by level (unlocks.js). Keep old quest ids and stage numbers: add lessons beside the stages, never renumber them.
