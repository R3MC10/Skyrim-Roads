# CAMPAIGN2 — "The Unremembered"
### The new campaign of *Roads of the North* — design bible

> Owner: Remigiusz. Written by Remi's Claude for every Claude that builds it (and Kacper's Claude, who paints it).
> Source of truth for the answers behind this: `CAMPAIGN_SURVEY.md` (100 + 52 survey questions).
>
> **SURPRISE RULE.** Remigiusz wants the whole campaign as a surprise at release. Don't show him this file, screenshots or story details. Build it behind the hidden switch (§13.2). Ask him only about things that can't be undone (the save wipe at launch).

---

## 0. Contents
1. Pillars (the rules every piece must follow)
2. The world: what changed, what stays
3. Lore: the forgotten god, the Hearthpact, the Hollow
4. The Hollow Princes (our demon princes), their realms, creatures and artifacts
5. The conflict that replaces the Civil War
6. The main story: one path, six acts, ~100 hours
7. Companions (19)
8. Factions (join all)
9. Regions: the old holds and four new lands
10. Side quests: framework + the first 120
11. Jobs, ranks and monster contracts
12. Demon gates, exploration, dungeons, endgame
13. Gear, trinkets, crafting, progression
14. Presentation, dialogue, co-op
15. IMPLEMENTATION PLAN (systems, data shapes, build order, art list)

---

## 1. Pillars

| # | Pillar | What it means in practice |
|---|---|---|
| P1 | **Skyrim feel, our own game** | Skyrim's map, races, monster families and Divines stay as the ground under our feet. Everything we put in front (gods, princes, factions, companions, quests, regions) is original. We never say "Daedra"; ours are the **Hollow** and their **Hollow Princes**. |
| P2 | **Freedom first** | After the intro you can go anywhere. Danger, not walls. The main story can be ignored for 50+ hours and **finds you when you're ready**. |
| P3 | **One main path** | No branching story and no choose-your-ending. Skyrim-style: your choices are *how* you do things (talk, sneak, fight; which faction, which companion), not which plot you get. |
| P4 | **Every quest has a surprise** | No fetch quests, no "kill 10 X". Every hand-written quest has at least one twist, reveal or odd turn. Rewards are things you can't buy: an item with a story, a companion, a place, a trinket, a new skill line. |
| P5 | **Power comes mostly from gear** | Skyrim-style named uniques, deeper smithing and enchanting, and **2 trinket slots** that hold build-defining artifacts. Skills and perks stay and grow; a legend track comes after max level. |
| P6 | **Always a wow** | Huge reveals (places, creatures, views) and twists: a small one every few hours, a big one at every act end, a huge one at the midpoint and the finale. |
| P7 | **Dark, epic, warm** | Grim world, heroic moments, and warm humour in between: companion banter, odd NPCs, item text, books. |
| P8 | **Built for friends** | Solo or co-op (up to 8 players, companions don't count). The leader's story moves the party; everyone on the same step progresses. Bosses scale with party size. |
| P9 | **Never pay to win** | Nothing is locked behind real money. Ever. |
| P10 | **Fake players stay out of the story** | Travellers (`fakeplay.js`) live in the world but never appear in main-story or hand-written quests. |

Tone words for writers: *ash, ember, hush, frost, debt, hearth, memory, mask, hunger, home*.

---

## 2. The world: what changed, what stays

**Stays (background):** Skyrim's nine holds, cities, races, the Nine Divines and their shrines (blessings as now), monster families (draugr, Falmer, Dwemer machines, trolls, giants, hagravens, Forsworn, spriggans, vampires, werewolves, bandits, necromancers…), Skyrim's own Daedric princes **as distant background only** (a book may mention them; they never act on screen), the College, Companions, Thieves Guild, Dark Brotherhood, Bards (rewritten, §8).

**Replaced:** the Dragonborn main quest, the Civil War, the Daedric quests and the dragon-shout system are retired step by step and replaced by this campaign (old quests are rewritten to fit, §15.6). Dragons are gone from the early game; they wake **after** the story as endgame world bosses (§12.6).

**New (in front):** a forgotten god, six Hollow Princes and their realms, demon gates, four new regions, 19 companions, new factions, 300+ side quests over time, named monster contracts, trinkets, a legend track.

**The state of the north when the game starts:** an odd winter. Hearths burn colder: fires need more wood, candles gutter for no reason, old people forget their grandchildren's names, dogs howl at empty doorways. Nobody connects these things yet. Ash sometimes falls with the snow. Travellers tell of "a hole in the sky over the Ashfold" (rumour only; the Ashfold is not reachable until later).

---

## 3. Lore: the forgotten god, the Hearthpact, the Hollow

### 3.1 The truth (players learn it piece by piece; nothing about Hjarta is hinted before the midpoint)

1. **Hjarta, the First Hearth.** Before the Divines were worshipped here, the first people of the north had one goddess: Hjarta, the warmth that holds a home together. She was not fire; she was what makes a fire *home*: shared names, kept promises, remembered dead. Her temples were simply hearths. Her prayer was a name said aloud by a fire.
2. **The Hollow.** Outside the world lies the Hollow, a starving nothing ruled by Princes who feed on what the world *forgets*: abandoned homes, broken promises, unspoken names. A forgotten thing leaves a gap; the Hollow pours in through gaps.
3. **The Hearthpact (about 3,000 years ago).** The Hollow Princes came for the north all at once (the *Long Dark*). Hjarta poured herself into the land, into every hearth, a warmth under the mountains that kept the Hollow out. The pact: *as long as the north remembers her, the warmth holds*.
4. **The Unremembering (about 1,200 years ago).** Nhal, the Quiet That Eats, the Prince who devours forgotten things, learned a god can be eaten if her name is *nearly* forgotten and spoken once by the right mouth. To stop him, a circle of priests, **the Ash Vigil**, chose the opposite cure: make her *completely* forgotten. If no one knew her name, no one could speak it, and Nhal could never find her. They burned temples, chiselled murals, rewrote histories, and folded her feast days into the Divines'. It worked for twelve centuries. But a god lives by being remembered: Hjarta began to fade, and the warmth began to fail.
5. **The Ember.** As she faded, Hjarta did the last thing she could: she put the last spark of herself into a mortal, an **Ember**, born without a past so no Prince could read it out of their memory. **That Ember is the player.** You were found wandering, with no past, and ended up on the prisoners' cart (the intro). You don't know any of this until the midpoint.
6. **Now.** Hjarta is almost gone. Gaps open everywhere: **demon gates**. The Hollow Princes smell the end of the pact and race each other to be first through. The Ash Vigil, still keeping the secret, fights them in silence and sacrifices whatever it must.

### 3.2 Cosmology words (use them consistently)
| Word | Meaning | Polish (native, to be polished by the writer) |
|---|---|---|
| the Hollow | the starving outside; home of the Princes | Pustka |
| Hollow Prince | one of six demon princes | Książę Pustki |
| Hollowborn | any creature of the Hollow | Pustkowiec / pustkowce |
| a gate | a gap where the Hollow pours in | wyrwa |
| the Hearthpact | Hjarta's pact with the north | Pakt Ogniska |
| Hjarta, the First Hearth | the forgotten goddess | Hjarta, Pierwsze Ognisko |
| the Ember | the player's secret nature | Żarzewie |
| the Ash Vigil | the secret order that made the north forget | Popielna Straż |
| Unremembering | the erasing of Hjarta | Zapomnienie |
| the Ashfold | the growing demon wasteland | Popielisko |

### 3.3 How lore reaches the player (survey: ruins + inns)
- **Ruin murals and inscriptions.** Every Nordic ruin, barrow and Dwemer site can hold *chiselled murals*: pictures with a face or name scraped off. Before the midpoint they read as "a scraped-out figure by a fire" (a curiosity, not a hint). After the midpoint the same murals can be **restored** (a short brush/charcoal mini-game) and become part of *the Remembering* (Act IV). Collection: Journal → Lore → Murals (60+).
- **Inn stories.** Every inn has a storyteller rotation: a local legend, told in 4–6 lines, with a choice to buy a round and hear the end. Stories are collectible (Journal → Lore → Tales). After the midpoint, some tales change (the teller "suddenly remembers" a verse).
- **Books** stay (library system), but lore books are short and funny or grim, never textbooks.

---

## 4. The Hollow Princes

Six Princes, each a **true name + title** (survey: mix). Each has a theme, a realm (explorable in the story and as an endgame dungeon), creature types (soldiers/knights, beasts/hounds, tricksters/shapeshifters, a giant siege horror world boss), a gate style, and 1–3 artifacts. Artifacts are worn as **trinkets** (2 slots) and are designed so players can build around them.

Skyrim's own princes exist only as rumours ("the old princes of Oblivion keep away from the north; even they fear the Hollow").

### 4.1 Overview
| # | True name | Title | Theme | Realm | Main act |
|---|---|---|---|---|---|
| 1 | **Vaskareth** | the Hollow Smile | lies, masks, stolen faces | The Masquerade of Ash | Act I |
| 2 | **Ourgrim** | the Gnawing King | hunger, rot, greed of the body | The Larder Below | Act II |
| 3 | **Morrowane** | Keeper of the Thousand Debts | bargains, oaths, what is owed | The Counting House | Act II–IV (hidden hand) |
| 4 | **Kaelhurn** | the Burning Want | fire, envy, gold-lust | The Gilded Kiln | Act IV |
| 5 | **Ithrael** | the Last Frost | endings, stillness, time stopped | The Stilled Sea | Act V |
| 6 | **Nhal** | the Quiet That Eats | silence, forgetting | The Unwritten | Act III reveal → Act VI final |

### 4.2 The Princes in detail

#### 1. Vaskareth, the Hollow Smile
- **Wants:** to *be* someone. It has no face of its own and wears the faces of people the world stopped looking at.
- **In the world:** people replaced by Smilers. A neighbour who laughs a beat too late. Wedding guests with one face.
- **Realm — The Masquerade of Ash:** an endless ballroom under grey chandeliers. Masks on every wall whisper the names of their owners. The floor reshuffles when you aren't looking (rooms move when the player leaves them).
- **Creatures:** *Smilers* (tricksters/shapeshifters that copy a party member's look and attacks), *Masked Knights* (soldiers whose masks swap stances), *Laughing Hounds* (beasts that mimic voices to lure), siege horror **The Grand Façade** (a walking palace front, 40 m tall, doors that open into fights).
- **Gate style:** a door where no door should be (a cliff, a tree, a well), always slightly ajar, warm light, music.
- **Artifacts (trinkets):**
  - **The Borrowed Face** — *First strike in a fight copies the target's role (Archer, Mage, Guardian, Berserker…) for 3 turns; you get its signature move.* Build: role-swapping skirmisher.
  - **Mask of the Second Smile** — *When you would be knocked down, a decoy takes the hit once per fight; foes spend their next turn attacking the decoy.* Build: reckless duelist.
  - **The Applause** — *Every perfect mini-game grade stacks Applause (max 5); at 5, your next action hits all foes in a row.* Build: mini-game master.

#### 2. Ourgrim, the Gnawing King
- **Wants:** to eat the world slowly, and to be thanked for it.
- **In the world:** rot in grain stores, fat flies in winter, people eating and still starving.
- **Realm — The Larder Below:** cellar on cellar on cellar, hooks and jars, a banquet hall where the guests are the food. (Grim, never gory on screen: shadows and sounds do the work.)
- **Creatures:** *Gnawhounds* (beasts that grow stronger each time they hit), *Gluttons* (soldiers that swallow buffs and potions from the field), *Rot-Swarms* (area attackers), siege horror **The Swollen Feast** (a crawling banquet table the size of a longhouse).
- **Gate style:** a split in the ground smelling of bread and fat; fruit nearby rots instantly.
- **Artifacts:**
  - **The Ever-Plate** — *Food and potions heal/buff twice as much, but you can't use them in two turns in a row.* Build: potion-tank.
  - **Gnawing Ring** — *Each hit on the same foe deals +8% more (stacks, resets on switching target).* Build: single-target bruiser.

#### 3. Morrowane, Keeper of the Thousand Debts
- **Wants:** everything owed. Never takes; only collects.
- **In the world:** hidden. Morrowane is the Prince the Ash Vigil made its bargain with 1,200 years ago: the Vigil's knowledge of how to erase a god came from Morrowane, and the price was "a thing to be named later". **Act IV twist.**
- **Realm — The Counting House:** endless ledgers, scales, clerks without eyes. Every soul you ever owed something is written here; you can read your own page (it's blank: the Ember has no past).
- **Creatures:** *Tallymen* (tricksters: they "collect" a random buff/item for the fight), *Oathbound* (knights who get stronger for each promise broken nearby), *Debt-Hounds* (beasts that always go for the lowest-health ally), siege horror **The Collector** (a giant with a sack full of stolen villages).
- **Gate style:** a counting table on an empty road with coins stacked to the exact number of people in the nearest town.
- **Artifacts:**
  - **The Unpaid Coin** — *Borrow power: start each fight with +30% damage; pay it back as 2% max health per turn until the fight ends or you pay with gold.* Build: glass cannon with a gold economy.
  - **Ledger of Small Mercies** — *Every time you spare/let a foe flee, store a Mercy; spend 3 Mercies to fully heal an ally.* Build: support/pacifist.
  - **Oathkeeper's Brand** — *Choose an oath at a shrine (never flee / never use potions / always fight alone…); while kept, big bonuses.* Build: challenge builds.

#### 4. Kaelhurn, the Burning Want
- **Wants:** what you have. Fire that envies.
- **In the world:** fires that spread toward gold; miners who won't leave the mines; a jarl who melts his crown for "more".
- **Realm — The Gilded Kiln:** a furnace-city where streets are molten gold rivers and everything is for sale (including memories).
- **Creatures:** *Cinder Brutes* (soldiers), *Coin-Wyrms* (beasts that grow by eating dropped gold), *Envy Flames* (tricksters that copy your best weapon's damage), siege horror **The Kiln Colossus** (a walking furnace).
- **Gate style:** a ring of fire on snow that doesn't melt it; gold coins rain inside.
- **Artifacts:**
  - **Heart of Want** — *Your fire damage rises with the gold you carry (+1% per 500 gold, max +40%).* Build: rich fire mage.
  - **Kiln-Kissed Gauntlet** — *Smithed and enchanted items you wear get +1 masterwork tier while equipped.* Build: crafter.

#### 5. Ithrael, the Last Frost
- **Wants:** for everything to stop. Not die: stop.
- **In the world:** frozen moments: a hunter mid-step, a snowflake hanging in the air, a bird still in flight.
- **Realm — The Stilled Sea:** a frozen ocean where waves stand like glass mountains and ships hang mid-sinking. Walking on it, you can see last moments frozen inside the ice.
- **Creatures:** *Stillwraiths* (soldiers that skip their turn to take two later), *Rime Hounds*, *Moment Thieves* (tricksters that rewind your last action), siege horror **The Glacier That Walks**.
- **Gate style:** a perfect circle where time stops: snow hangs in the air, sounds freeze.
- **Artifacts:**
  - **The Held Breath** — *Once per fight, freeze the turn order: take one extra full turn.* Build: burst.
  - **Frostbound Hourglass** — *Statuses you inflict last 1 turn longer; statuses on you 1 turn shorter.* Build: control/debuffer.

#### 6. Nhal, the Quiet That Eats (main antagonist)
- **Wants:** to finish eating Hjarta. Nhal eats what is forgotten; a forgotten god is the feast of an age.
- **In the world (before the midpoint):** almost invisible. *Blanks* appear in Acts I–II as rare odd foes (faceless, silent, their names missing from the fight log: "??? attacks you"). Players think they're a curiosity. After the midpoint Nhal becomes the main threat.
- **Realm — The Unwritten:** a white library without end. The books are blank; the shelves hum. Every forgotten thing in history is shelved here as an empty book. Final act and final boss.
- **Creatures:** *Blanks* (soldiers without faces), *Erasers* (tricksters that delete a buff or an action from your bar for the fight), *Hush Hounds* (beasts that silence spells), siege horror **The Unmaking** (a moving hole in the world that erases map labels as it walks — the world map literally loses names).
- **Gate style:** nothing. A gate of Nhal is a place that *looks normal* but has no name on the map and no sound.
- **Artifacts (endgame, from his realm runs):**
  - **The Unspoken Name** — *Foes can't target you for the first 2 turns unless you attack.* Build: stealth/assassin.
  - **Page of the Unwritten** — *Once per fight, erase one enemy intent (that move simply doesn't happen).* Build: tactician.
  - **Hush Lantern** — *Your spells can't be silenced or reflected; enemy spellcasters lose 1 action per 3 turns near you.* Build: anti-mage.

### 4.3 Artifact rules (all trinkets, §13.3)
- Each artifact = one trinket. **2 trinket slots.** Two artifacts of the **same Prince** awaken a *pair bonus* (e.g. Vaskareth pair: "Smilers ignore you once per fight").
- Artifacts come from the story, realm runs and gate bosses (never from shops, never for money).
- Every artifact has a 2-line story in its description and a short "voice" line the first time you equip it (text only).
- Artifacts level up through their own small quest ("Feed the Ledger", "Finish the Applause") to a +1 version.

---

## 5. The conflict that replaces the Civil War

**The Moot Divided.** When the first gates open, the jarls' Moot splits over one question: *what do we do with the people fleeing the Ashfold?*

| Side | Who | Belief | Colours / symbol |
|---|---|---|---|
| **The Stonehold League** | Windhelm, Markarth, Winterhold, Dawnstar (+ swing hold) | Close the gates *and* the roads. Burn the corrupted. Every refugee might be a Smiler. | grey and iron, a closed gate |
| **The Open Road Accord** | Whiterun, Riften, Falkreath, Solitude (+ swing hold) | Let them in, arm them, fight together. Walls didn't stop the Long Dark. | green and gold, an open hand |
| **Swing hold** | Morthal | changes side by events in Act II | — |

- The Imperial Legion and Stormcloaks are **background** (old banners in barracks, veterans in inns); the living politics are the League and the Accord.
- The player **can do jobs for both** (guard, courier, caravan lines). There's no "pick a side forever" (one main path). Reputation with each changes prices, guard barks and a few quests.
- **The demons make them unite and fight:** in Act IV the *Long Truce* forms when the Collector (Morrowane's siege horror) takes a whole village. In Act V the truce cracks (a Smiler-made massacre blamed on the Accord); the player exposes the trick in Act V's side arc *"Two Banners, One Face"*. In the finale both banners ride to the Ashfold.
- Refugee camps (new places by Whiterun, Riften and Solitude) are hubs for side quests and odd NPCs.

---

## 6. The main story: one path, six acts, ~100 hours

### 6.1 Shape
| Part | Name | Hours (main only) | Where | Act-end twist |
|---|---|---|---|---|
| Prologue | *Unbound* (existing intro, kept) | 0.5 | Helgen escape → world map reveal | — |
| — | Free roam | as long as you like | anywhere | — |
| I | **Ash on the Wind** | ~15 | Whiterun, Falkreath, Riverwood, first gates | The gates aren't random: someone *inside* Skyrim is opening them. |
| II | **The Hungry Holds** | ~17 | the Reach, the Rift, the Pale, Morthal | The ones opening small gates are the **Ash Vigil**, sacrificing villages to lure the Princes away from "something buried". Torvar is a Vigil watcher assigned to you. |
| III | **Below** | ~17 | the **Deepvault** (underground world) | **MIDPOINT:** Hjarta is real; you are her Ember. Nhal hears it the moment you remember. |
| IV | **The Remembering** | ~18 | the whole north + the **Lost Valley (Vaalheim)** | The Vigil's founding bargain was with **Morrowane**: the Unremembering was a debt, and the price is due — *you*. |
| V | **The Sea of Ice** | ~17 | the **Far-North** (ice islands, the Stilled Sea) | The Ashfold *is* Nhal's realm leaking into the world, and it's on the move toward Whiterun. |
| VI | **The Unwritten** | ~15 | the **Ashfold** → Nhal's realm | Final multi-phase boss; ending. |
| Epilogue | *A Name Again* | — | everywhere | Dragons wake (endgame). |

Total main ≈ 100 hours with normal play (story steps are long because each step includes exploration, dungeons and companions' moments, not filler).

### 6.2 How the story finds you (survey: all four)
The main story starts with the quest **"A Letter With No Sender"**, triggered by whichever comes first:
- reaching **level 5**, or
- entering **any one of**: Bleak Falls Barrow, Riverwood's Sleeping Giant Inn after dark, the Whiterun refugee camp, or
- **6 hours** of play time, or
- the player opens the sealed letter that appears in their pack after the intro ("For the one with no past. Read it when you want to know.") — the player can follow it anytime.

The letter is written in a hand the player's character recognises without knowing why (the only "hint" before the midpoint is that the game never explains this; at the midpoint you learn Hjarta wrote it).

### 6.3 Twist cadence (survey: all of them)
- **Small twist every 2–4 hours** (marked ✦ below).
- **Act-end twist** at each act (table above).
- **Midpoint** (end of Act III) reveals the hidden past *and* the forgotten god at once.
- **Final twist** in Act VI.

### 6.4 The acts, beat by beat

#### Prologue — *Unbound* (exists: `intro.js`)
Keep as is. One change in Act II: Torvar's role (he's Vigil) recolours his intro lines in hindsight; no intro edits needed.

#### ACT I — Ash on the Wind (~15 h)
1. **A Letter With No Sender.** The letter names a place: the old watch-fire above Riverwood. There, an extinguished fire that won't relight. A stranger warms her hands at it anyway: **Brenna Oakhollow**, a Gate Warden (companion, §7). She shows you your first gate: a door in a cliff, slightly ajar, music inside.
2. **The First Gate.** Short realm dungeon (Masquerade of Ash fragment), first gate boss (a Masked Knight). You learn gates close when their *anchor* (a stolen thing) is returned. ✦ The anchor is a wedding ring stolen from a Riverwood widow — *who doesn't remember being married*.
3. **Faces in Whiterun.** The jarl's court is uneasy; the court wizard (Farengar is replaced by our own wizard **Ysolde Varn**) studies the gates. Investigation quest: find the Smiler in the Drunken Huntsman. ✦ There are **two**: the second is the innkeeper's son, and the real son is found alive in a gate, dancing at a masquerade, not wanting to leave.
4. **The Refugee Road.** Escort refugees from the Ashfold rim to the new Whiterun camp; meet the League and Accord arguing at the gates of Whiterun.
5. **Wardens' Oath.** Join the **Gate Wardens** (optional faction, but the story uses their hall at Fort Greymoor as a base). Learn gate-closing for real: gates now appear on the world map as server-wide events (§12.1).
6. **The Falkreath Funerals.** Graves in Falkreath are being dug *up*: corpses' faces are taken. ✦ Vaskareth's Smilers are building a "guest list" of the forgotten dead.
7. **The Masquerade Opens.** Big gate above Falkreath. You enter the Masquerade of Ash properly (wow: the ballroom reveal). Fight **Vaskareth's Herald, Lady Never**.
8. **Act end twist:** in the Herald's mask you find a Skyrim map with the gates' locations drawn *before* they opened, in a Nordic hand. Someone inside Skyrim is opening them.

#### ACT II — The Hungry Holds (~17 h)
1. **The Rot in Markarth.** Ourgrim's rot spreads in the silver mines; miners won't stop eating. A hagraven coven (monster-family arc tie, §10) serves the Gnawing King. ✦ The coven's matron hates Ourgrim; she's using him to free her sisters from Markarth's prison.
2. **The Swing of Morthal.** Morthal's jarl must choose League or Accord; a vote quest where the player gathers voices (no branching: whatever you do, Morthal joins the Accord, but *how* — bribery, persuasion, exposing a Smiler councillor — gives different rewards and NPC reactions).
3. **The Pale's Hunger.** Trolls are farming people's memories (they're not eating them: they keep them in jars). ✦ The trolls are *protecting* the memories from something they call "the Quiet" — first named mention of Nhal, unexplained.
4. **The Vigil's Fire.** In the Rift you find a burned archive and a living witness: a hooded order burning books at night. You chase them through Riften's sewers (Thieves Guild cameo).
5. **The Counting Table.** A table of coins in an empty road: Morrowane's gate. Inside the Counting House you read your own page: blank. ✦ The clerk says, "Blank pages are only for the ones *not born*." Unexplained.
6. **The Larder Below.** Close the great gate under Markarth; fight **Ourgrim's Steward, Mother Mawl**.
7. **Act end twist:** the hooded order is the **Ash Vigil**; they open *small* gates on purpose, feeding villages to the Princes to keep them away from "the buried one". And Torvar, the prisoner who guided you out of Helgen, wears their ring. He was assigned to watch *you*. He doesn't know why either.

#### ACT III — Below (~17 h)
1. **Torvar's Silence.** Find Torvar; he's been ordered to kill you if you go below. He can't; he leads you to the Vigil's secret way down instead. (Torvar becomes a companion here, §7.)
2. **The Deepvault.** A huge underground world under the whole north (wow reveal: a glowing cavern bigger than a hold, rivers of light, Falmer cities, Dwemer roads, giant mushroom forests). New region, many side quests (§9).
3. **The Falmer Who Remember.** A Falmer tribe keeps a scratched-out mural of a woman by a fire. They call her "the Warm One". ✦ They are the only people who never forgot her — because they were already forgotten by everyone above.
4. **The Dwemer Ledger.** A Dwemer vault holds a contract between the Dwemer and *Morrowane* — the Dwemer vanished paying a debt. (Seeds Act IV.)
5. **The Last Warden.** At the bottom of the Deepvault: the **Hearth Under the World**, a cold stone hearth the size of a city square, and the last living Warden of the old pact, **Ulfgar the Unsleeping**, kept alive by the cold. He's going mad and fights you (boss).
6. **MIDPOINT — The Name.** As Ulfgar dies, he speaks the name *Hjarta*. The hearth answers *you*: your hands catch fire without burning. A vision: Hjarta, a woman made of hearth-light, tells you everything (§3.1). You are her Ember; your "missing past" is that you never had one. ✦ The letter was hers.
   - **The cost of the reveal:** you remembered her name, and the Quiet heard. The Hearth's warmth dims; every Blank in the world turns its blank face toward you. Map cinematic: across the north, white patches appear where place names vanish.
   - **Mechanic unlock:** *Ember powers* (§13.6) and the **Remembering** system.

#### ACT IV — The Remembering (~18 h)
1. **Speak Her Name.** To save Hjarta she must be remembered: restore murals, retell tales in inns, relight village hearths (each act of remembering pushes back Nhal's white patches on the map). Systemic, open-world act: progress = Remembrance score across holds.
2. **Vaalheim, the Lost Valley.** A hidden valley in the Throat of the World's shadow where people *never stopped* lighting Hjarta's fires — so isolated nobody knew. Wow reveal: green summer valley in the middle of winter. Their elder, **Sigrún Emberwife**, teaches the old rites.
3. **The Long Truce.** The Collector (Morrowane's siege horror) takes the whole village of Rorikstead in one night. The League and the Accord sign the Long Truce at High Hrothgar's foot. Big set-piece where every faction you joined sends someone.
4. **The Burning Want.** Kaelhurn tries to buy the north: gold rains in the Pale; people fight each other for it. Gilded Kiln realm; **Kaelhurn's Assayer**.
5. **The Vigil's Trial.** The Ash Vigil captures you to stop the Remembering ("You'll get her eaten!"). Escape with Torvar; Torvar's saga peaks (§7).
6. **Act end twist:** the Vigil's High Vigilant, **Aldis the Unaging**, is 1,200 years old: the original priest who made the bargain. Morrowane gave the Vigil the method to unmake a god's memory; the price, "a thing to be named later", is named now: **the Ember**. Morrowane's Tallymen come to collect you.

#### ACT V — The Sea of Ice (~17 h)
1. **The Debt Hunt.** Tallymen hunt you across the north (random encounters, a debt clock in the Journal). To void the debt you need what the Vigil never had: proof the debt was signed under a lie. It's in the Far-North.
2. **The Far-North.** Ship from Dawnstar or Winterhold to the ice islands (new region). Wow reveal: a frozen ocean with waves standing like glass mountains.
3. **The Stilled Sea.** Ithrael's frozen moments: inside the ice, the last moments of drowned sailors, of a dragon mid-fall (endgame seed), and of the Vigil priest Aldis *at the moment he signed* — the "lie": Morrowane disguised the contract as a Divine's blessing.
4. **Two Banners, One Face.** Back home, the Long Truce cracks: a massacre blamed on the Accord. Expose the Smiler behind it (Vaskareth trying to break the north before Nhal arrives).
5. **The Breaking of the Debt.** Confront Aldis and Morrowane's **Collector** in the Counting House. Void the debt; Aldis ages 1,200 years in a breath. ✦ His last words name the Ashfold "his last debt".
6. **Act end twist:** the Ashfold isn't a wasteland: it's Nhal's realm, the Unwritten, **leaking into the world**, and it moves. It's crawling toward Whiterun. Map cinematic: the Ashfold border moves on the map every day from now on (world-state).

#### ACT VI — The Unwritten (~15 h)
1. **Banners to the Ashfold.** Both banners, the Gate Wardens, the reformed Vigil (what's left), the Falmer Who Remember and Vaalheim's people march. No big battle (Skyrim feel): you fight your own way in with your companion and party, while the armies hold the line in cutscenes.
2. **The Ashfold.** New region: ash dunes, half-erased towns (houses with no doors, signs with no words), sounds that stop mid-word.
3. **The Unwritten.** Nhal's library. Each wing is a forgotten thing: a forgotten war, a forgotten child, a forgotten god. You walk through blank books that fill with words as you pass (the Ember remembers for them).
4. **Final boss — Nhal, the Quiet That Eats** (multi-phase, scales with party size):
   - *Phase 1 — The Hush:* no sound, no log text; intents are shown as blank shapes; you must read his moves from his body (the intents UI greys out). Blanks swarm.
   - *Phase 2 — Unwriting:* Nhal erases one of your actions or a trinket each turn (it comes back after 2 turns). Erasers.
   - *Phase 3 — The Mirror Page:* he takes the shape of *you* (your look, your gear, your trinkets) — the player fights their own build.
   - *Phase 4 — Hearthlight:* Hjarta's warmth floods in; every murals/tales/hearths you restored in Act IV adds a stack of *Remembered* (damage and healing bonus) — **the open-world act pays off in the final fight**.
5. **Final twist:** Nhal is not destroyed by force: when he's beaten he begs not to be forgotten — the Princes are what's left of things the world forgot first. You (with the party) **name him** — and a named thing cannot be Hollow. He becomes a small, sad, ordinary star.

### 6.5 Ending (one ending; bittersweet-to-hopeful)
- Hjarta is rekindled. Every hearth in the north flares at once (map cinematic: warm light spreading over the whole world map; the white patches heal).
- **The cost:** to relight a god you give back her spark. The Ember becomes an ordinary mortal, and — the old pact's balance — the world *forgets your name* for a while. In the epilogue NPCs greet you as a stranger; your house still knows you; your companion remembers (companions never forget you: that's their final loyalty scene).
- **Epilogue quest "A Name Again"** starts the **Legend track** (§13.5): every legend level is "the north remembering you again". NPC greetings slowly return.
- **Dragons wake:** the thaw of Hjarta's warmth melts the old ice tombs; ancient dragons rise (endgame world bosses, §12.6).

### 6.6 Co-op rules for the main story
- The party plays the **leader's** story; members on the same step progress with it (system exists from `campaign.js` #403). Members behind can watch scenes and get progress only when they reach that step solo (no skipping ahead).
- Story scenes show **all party members** (rig scenes place up to 8 heroes; cutscene stills show the leader + up to 3 in front, the rest as silhouettes).
- The **leader talks** in dialogues; others watch, can react with emotes.
- Bosses scale with party size (existing scaling + boss phases gain one extra mechanic at 4+ players).
- **Many Embers.** Hjarta split her last spark more than once: every player character is an Ember. In co-op, when the party reaches the midpoint together, Hjarta speaks to all of them at once ("So many of you found each other. Good."). This is the only line that changes between solo and co-op.
