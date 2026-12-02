# CAMPAIGN2 — "The Unremembered"
### The new campaign of *Roads of the North* — design bible

> Owner: Remigiusz. Written by Remi's Claude for every Claude that builds it (and Kacper's Claude, who paints it).
> Source of truth for the answers behind this: `CAMPAIGN_SURVEY.md` (100 + 52 survey questions).
>
> **SURPRISE RULE.** Remigiusz wants the whole campaign as a surprise at release. Don't show him this file, screenshots or story details. Build it behind the hidden switch (§15.2). Ask him only about things that can't be undone (the save wipe at launch).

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
3. **Faces in Whiterun.** The jarl's court is uneasy; the court wizard (Farengar is replaced by our own wizard **Odalys Varn**) studies the gates. Investigation quest: find the Smiler in the Drunken Huntsman. ✦ There are **two**: the second is the innkeeper's son, and the real son is found alive in a gate, dancing at a masquerade, not wanting to leave.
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
5. **The Last Warden.** At the bottom of the Deepvault: the **Hearth Under the World**, a cold stone hearth the size of a city square, and the last living Warden of the old pact, **Haldor the Unsleeping**, kept alive by the cold. He's going mad and fights you (boss).
6. **MIDPOINT — The Name.** As Haldor dies, he speaks the name *Hjarta*. The hearth answers *you*: your hands catch fire without burning. A vision: Hjarta, a woman made of hearth-light, tells you everything (§3.1). You are her Ember; your "missing past" is that you never had one. ✦ The letter was hers.
   - **The cost of the reveal:** you remembered her name, and the Quiet heard. The Hearth's warmth dims; every Blank in the world turns its blank face toward you. Map cinematic: across the north, white patches appear where place names vanish.
   - **Mechanic unlock:** *Ember powers* (§13.6) and the **Remembering** system.

#### ACT IV — The Remembering (~18 h)
1. **Speak Her Name.** To save Hjarta she must be remembered: restore murals, retell tales in inns, relight village hearths (each act of remembering pushes back Nhal's white patches on the map). Systemic, open-world act: progress = Remembrance score across holds.
2. **Vaalheim, the Lost Valley.** A hidden valley in the Throat of the World's shadow where people *never stopped* lighting Hjarta's fires — so isolated nobody knew. Wow reveal: green summer valley in the middle of winter. Their elder, **Sigrún Emberwife**, teaches the old rites.
3. **The Long Truce.** The Collector (Morrowane's siege horror) takes the whole village of Rorikstead in one night. The League and the Accord sign the Long Truce at High Hrothgar's foot. Big set-piece where every faction you joined sends someone.
4. **The Burning Want.** Kaelhurn tries to buy the north: gold rains in the Pale; people fight each other for it. Gilded Kiln realm; **Kaelhurn's Assayer**.
5. **The Vigil's Trial.** The Ash Vigil captures you to stop the Remembering ("You'll get her eaten!"). Escape with Torvar; Torvar's saga peaks (§7).
6. **Act end twist:** the Vigil's High Vigilant, **Valdemar the Unaging**, is 1,200 years old: the original priest who made the bargain. Morrowane gave the Vigil the method to unmake a god's memory; the price, "a thing to be named later", is named now: **the Ember**. Morrowane's Tallymen come to collect you.

#### ACT V — The Sea of Ice (~17 h)
1. **The Debt Hunt.** Tallymen hunt you across the north (random encounters, a debt clock in the Journal). To void the debt you need what the Vigil never had: proof the debt was signed under a lie. It's in the Far-North.
2. **The Far-North.** Ship from Dawnstar or Winterhold to the ice islands (new region). Wow reveal: a frozen ocean with waves standing like glass mountains.
3. **The Stilled Sea.** Ithrael's frozen moments: inside the ice, the last moments of drowned sailors, of a dragon mid-fall (endgame seed), and of the Vigil priest Valdemar *at the moment he signed* — the "lie": Morrowane disguised the contract as a Divine's blessing.
4. **Two Banners, One Face.** Back home, the Long Truce cracks: a massacre blamed on the Accord. Expose the Smiler behind it (Vaskareth trying to break the north before Nhal arrives).
5. **The Breaking of the Debt.** Confront Valdemar and Morrowane's **Collector** in the Counting House. Void the debt; Valdemar ages 1,200 years in a breath. ✦ His last words name the Ashfold "his last debt".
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
- **Epilogue quest "A Name Again"** starts the **Legend track** (§12.4): every legend level is "the north remembering you again". NPC greetings slowly return.
- **Dragons wake:** the thaw of Hjarta's warmth melts the old ice tombs; ancient dragons rise (endgame world bosses, §12.6).

### 6.6 Co-op rules for the main story
- The party plays the **leader's** story; members on the same step progress with it (system exists from `campaign.js` #403). Members behind can watch scenes and get progress only when they reach that step solo (no skipping ahead).
- Story scenes show **all party members** (rig scenes place up to 8 heroes; cutscene stills show the leader + up to 3 in front, the rest as silhouettes).
- The **leader talks** in dialogues; others watch, can react with emotes.
- Bosses scale with party size (existing scaling + boss phases gain one extra mechanic at 4+ players).
- **Many Embers.** Hjarta split her last spark more than once: every player character is an Ember. In co-op, when the party reaches the midpoint together, Hjarta speaks to all of them at once ("So many of you found each other. Good."). This is the only line that changes between solo and co-op.

---

## 7. Companions (19)

Survey: many, each unique; personal sagas (family, revenge, love, redemption); unique ability/gear unlocked; met in quests, hidden in the world, rescued/won over, some rivals first; **one at a time**; current follower systems (gear, levels, archetype perks, knocked down never killed, errands, backpacks); banter; in co-op each player brings one and **companions talk to each other across players**.

Rules for every companion:
- 1 recruitment quest + a **saga** of 3–5 quests spread over the campaign (unlocked by story act or companion level).
- **Banter:** 40+ travel lines, 10+ reactions to places, 6+ lines about each other companion (for co-op talk), 5+ jokes. Humour lives here.
- **Interjections:** they chime in during main-story dialogues (1–3 per act).
- **Saga reward:** a unique ability (fight action or passive) and a **keepsake** (a trinket, §13.3).
- **Never forgets you** at the ending (§6.5).

### 7.1 Roster
| # | Name | Who / look | Personality & humour | Saga (theme) | Recruited | Unlocks |
|---|---|---|---|---|---|---|
| 1 | **Brenna Oakhollow** | Nord Gate Warden, 40s, burn-scarred hands, axe and lantern | Stubborn, dry, counts gates closed out loud; jokes about her terrible cooking | *Redemption* — she let a gate stay open years ago to save her son; the village behind it was lost | Act I step 1 (story) | **Lantern Stand** (allies can't be surprised; reveals Smilers) · keepsake *Brenna's Lantern* |
| 2 | **Torvar Ashring** | the intro's prisoner; Nord, broad, one ear notched | Loyal, guilty, bad liar; laughs too loud at his own jokes | *Family* — his order (the Vigil) is his family; leaving it costs him his father | Act III step 1 (story; was your intro guide) | **Vigil's Stand** (blocks the next killing blow on you) · keepsake *Broken Vigil Ring* |
| 3 | **Odalys Varn** | Breton court wizard of Whiterun, ink-stained, too many rings | Brilliant, rude, curious about everything Hollow; keeps notes on *you* | *Love* — she's writing letters to someone who forgot her (a Smiler took his face) | Act I step 3 (quest) | **Hollow Lens** (shows one hidden enemy intent per turn) · keepsake *Notebook of Gates* |
| 4 | **Grima Thrice-Bitten** | Orc monster hunter, missing two fingers, wears trophies | Blunt, cheerful, loves big monsters, hates small talk | *Revenge* — hunting the named troll that killed her mentor | Lodge contract chain (quest) | **Hunter's Mark** (+damage to named monsters) · keepsake *Mentor's Tooth* |
| 5 | **Nilsa Two-Coins** | Imperial ex-Tallyman's clerk who escaped the Counting House | Nervous, funny, counts everything, apologises to doors | *Redemption* — she wrote the debts of whole villages and wants to burn her ledger | rescued from Morrowane's gate (Act II side) | **Audit** (steals one enemy buff) · keepsake *Burned Ledger Page* |
| 6 | **Hrolf of the Barrow** | a **draugr who remembers**: speaks slowly, ancient armour, blue-glowing eyes | Courtly, old-fashioned, horrified by modern food | *Family* — searching for his wife's grave 3,000 years late | hidden in a barrow in Eastmarch (explore) | **Grave-Cold** (immune to frost, freezes attackers) · keepsake *Wedding Torc* |
| 7 | **Saska Whitepaw** | Khajiit caravan rider, gold teeth, ten bracelets | Charming liar, sings, terrible at cards, too honest when drunk | *Love* — her fiancé sold her caravan to Kaelhurn's people | rival first: she robs you in Act I, then needs your help (rival→friend) | **Quick Paws** (acts twice in the first turn) · keepsake *Pawn Ticket* |
| 8 | **Old Gunnhild** | Nord grandmother, 70s, cane, the sharpest tongue in the Pale | Blunt and hilarious; insults bandits into retreating | *Family* — she's the only one who remembers her village (all others' memories eaten) | Dawnstar side quest (quest) | **Scold** (taunt: foes target her, she takes half damage) · keepsake *Gunnhild's Knitting Needles* |
| 9 | **Kaskar** | a **troll** raised by a hermit, wears a cooking pot as a helmet | Says ten words, means all of them; loves cheese | *Family* — returns to his troll tribe to stop them farming memories (Act II tie) | won over: you spare him in the Pale (Act II) | **Troll Hug** (grapple, heals self) · keepsake *The Pot* |
| 10 | **Veyla of the Deep** | **Falmer** seer who never forgot Hjarta | Calm, eerie, very literal; finds surface people hilarious | *Revenge* — against the Dwemer debt that blinded her people | Deepvault (Act III, story-adjacent) | **Echo Sight** (sees through Hush/silence) · keepsake *Warm Stone* |
| 11 | **Arnbjorn the Ashborn** | Nord blacksmith from a town eaten by the Ashfold, ash in his beard | Gentle giant, grief-stricken, puns about metal | *Redemption* — he forged the lock the Vigil used on a gate | Ashfold rim refugee camp (quest) | **Field Repairs** (restores gear charges, +armour) · keepsake *Last Horseshoe* |
| 12 | **Lady Elspeth Coldharbour** | Breton noble duelist in a mask she never removes | Elegant, vain, secretly kind; duels for sport | *Love/identity* — she was a Smiler's copy who chose to stay human | rival first: duels you at Solitude's Bard College; then reveals her secret | **Riposte** (counter the next melee hit) · keepsake *Spare Mask* |
| 13 | **Torbjorn Half-Mad** | Imperial scholar who's been in a gate for 20 years, still in 20-year-old fashion | Talks to himself, brilliant, terrified of doors | *Family* — his daughter is grown and doesn't know him | rescued inside a Masquerade gate (Act I side) | **Door Sense** (unlocks one locked thing per dungeon, finds secret rooms) · keepsake *Daughter's Drawing* |
| 14 | **Sela Brightwater** | Redguard sailor, Far-North expert, tattooed charts on her arms | Swaggering, generous, sings shanties badly | *Revenge* — Ithrael froze her ship and crew mid-sinking | Act V (story, ship to the Far-North) | **Sea Legs** (ignores slow/freeze) · keepsake *Frozen Compass* |
| 15 | **Mirri Underhill** | Bosmer child-sized hedge-mage (adult, very short, very angry about it) | Sarcastic, fierce, pet spider named Duchess | *Family* — looking for her missing brother in the Lost Valley | Vaalheim (Act IV) | **Duchess** (summons spider ally for 3 turns) · keepsake *Duchess's Silk* |
| 16 | **Brother Ottar** | Nord ex-priest of Arkay, defrocked for asking about the scratched murals | Kind, earnest, terrible at lying, bakes bread | *Redemption* — he burned books for the Vigil as a boy | Riften temple, after Act II (quest) | **Last Rites** (revives knocked-down ally at 40%) · keepsake *Chiselled Shard* |
| 17 | **Hessa the Unpaid** | Argonian mercenary who never gets paid; works anyway | Deadpan, practical, keeps a list of who owes her | *Revenge* → *redemption* — hunting the Tallyman who took her name | won over: competing bounty in Act II (rival→friend) | **Collect** (+gold from fights, steals one item from a foe) · keepsake *Hessa's List* |
| 18 | **Ingrid Snow-in-Summer** | Nord girl-turned-woman from Vaalheim, the first in centuries to leave it | Wide-eyed, brave, everything surprises her (chickens, bards, money) | *Love* — her betrothed is still in the valley; she wants to see the world first | Vaalheim (Act IV) | **Hearthsong** (party heals each turn while she stands) · keepsake *Valley Flower* |
| 19 | **The Unnamed** | a **Blank** that found a name (yours, misspelled) — faceless, silent, writes in the dirt | Silent, oddly funny (writes one-word jokes), protective | *Identity* — it wants a real name before Nhal unwrites it | hidden: follow chalk marks across the Ashfold rim (explore, Act V+) | **Blank Step** (untargetable for a turn) · keepsake *A Chalk Stub* |

### 7.2 Co-op companion talk
- When two or more players bring companions, the companions get **pair lines** (`banter.pairs[A][B]`) — e.g. Gunnhild scolds Torbjorn's fashion; Kaskar offers Duchess cheese; Hrolf and Torvar argue about which century made better mead.
- Pair lines fire on the road, at camps (inns) and after fights; max one per 10 min per pair.
- Rivals among companions exist (Nilsa vs Hessa; Brenna vs Torvar until Act IV).

---

## 8. Factions (join all, like Skyrim)

Survey: Skyrim's guilds kept but rewritten to fit our story + new original factions that fit game and lore; companions and factions stay separate (no faction companions).

### 8.1 Rewritten Skyrim guilds
| Guild | New story spine (8–10 quests each) | Ties to the campaign | Faction token (trinket) |
|---|---|---|---|
| **The Companions** (Jorrvaskr) | The Circle's beast-blood is a gift from a *Hollow hound* centuries ago; the Hound Prince's pack comes to collect it. | Vaskareth's Laughing Hounds | *Shield-Sibling's Bracer* — +armour per ally standing |
| **The College of Winterhold** | The College's founding library holds blank books that refill at night: an Unwritten leak. Seal it, and learn spell-crafting's lost school, *Hearth-weaving*. | Nhal; Ember powers | *Arch-Mage's Seal* — first spell each fight costs 0 |
| **The Thieves Guild** (Riften) | Kaelhurn's agents are buying up the Ratway; the Guild must steal back Riften itself, one deed at a time. | Kaelhurn; gold economy | *Nightingale Feather* — first hit from stealth guaranteed crit |
| **The Dark Brotherhood** | A contract on a *Smiler*: who do you kill when the target wears a hundred faces? The Night Mother whispers names that aren't hers. | Vaskareth | *Shrouded Thread* — kills restore a turn's action points |
| **The Bards College** | The Song of the North (existing player verses) is being *unsung* by Nhal; the College becomes the keeper of Remembering songs (Act IV system). | Remembering | *Lute-Pick of Olaf* — songs buff the party for 3 turns |

### 8.2 New factions
| Faction | What they do | Where | Joinable | Story tie | Token |
|---|---|---|---|---|---|
| **The Gate Wardens** | Close gates, hunt Hollowborn; rank by gates closed | Fort Greymoor (rebuilt) | Act I | main story base in Act I; server gate events (§12.1) | *Warden's Brand* — +damage vs Hollowborn, gates show on compass |
| **The Monster Hunters' Lodge** | Contracts on named monsters (§11.4); trophies; bestiary | the Lodge at Kynesgrove | anytime | monster-family arcs | *Lodge Fang* — reveals weak points of named monsters |
| **The Lantern Road** (cartographers & explorers) | Map the unmapped; viewpoints, lost places, new regions first | Dragon Bridge waystation | anytime | wow reveals, Deepvault and Far-North routes | *Cartographer's Loupe* — secret places show on map nearby |
| **The Hearthkeepers** | Hjarta's revived faith: relight hearths, restore murals, tell tales | Vaalheim + shrines everywhere | **after the midpoint** | the Remembering (Act IV) | *Hearth Coal* — heals the party a little each turn out of combat; +1 Remembered stack in the finale |
| **The Ash Vigil (reformed)** | What's left of the Vigil after Act V: guarding the forgotten that *should* stay forgotten (real horrors) | hidden cloister at Shearpoint | **after Act V** | epilogue/endgame | *Grey Ring* — immunity to Hush/silence |
| **The League & the Accord** | Not guilds: reputation tracks with jobs and a few quests each | capitals | anytime | the conflict (§5) | *Banner Pin* — cheaper prices in that side's holds |

Ranks: each faction has 5 ranks with a title, a perk-like bonus (real effect, `perkfx.js`), and the token at rank 3.

---

## 9. Regions

### 9.1 The nine holds (Skyrim map, our themes)
| Hold | Mood now | Prince pressure | Monster-family arc (§10.4) | New places |
|---|---|---|---|---|
| Whiterun | refugees, politics, first gates | Vaskareth | Giants (*The Last Herd*) | Whiterun refugee camp, Fort Greymoor (Wardens) |
| Falkreath | graves dug up, fog | Vaskareth | Werewolves (*Moon Debts*) | the Unquiet Cemetery |
| The Reach | rot in silver mines | Ourgrim | Hagravens & Forsworn (*Briar and Bone*) | the Gnawed Mine |
| Haafingar | the Moot's capital, spies | Vaskareth | Humans (*The Masked Court*) | Solitude's Hollow Embassy (yes, an embassy) |
| Hjaalmarch | the swing hold, marsh lights | Morrowane | Vampires (*Thirst Ledger*) | the Counting Table road |
| The Pale | gold rain, memory jars | Kaelhurn, Nhal (hints) | Trolls (*Kaskar's Kin*) | the Jar Caves |
| Winterhold | the College's blank books | Nhal | Undead (*The Library Dead*) | the Drowned Stacks |
| Eastmarch | hot springs boiling over | Kaelhurn | Draugr (*Hrolf's Wedding*) | the Gilded Steam |
| The Rift | burned archives, Ratway sold | Kaelhurn, the Vigil | Falmer & Dwemer (*The Vault Debt*, links Deepvault) | the Vigil's Ash Archive |

### 9.2 Four new regions
| Region | Opens | How you get there | Wow reveal | Feel | Map |
|---|---|---|---|---|---|
| **The Deepvault** | Act III (story), explorable after | the Vigil's stair under the Rift; later lifts from Markarth and Alftand | a cavern bigger than a hold; rivers of light; a Falmer city on a giant mushroom | glowing, vast, ancient | its own map layer (underground), entered from map points |
| **Vaalheim, the Lost Valley** | Act IV | a hidden pass behind the Throat of the World (found by Lantern Road or story) | green summer valley inside winter; a village of hearths | warm, rural, safe-feeling, secrets under it | new map area cut into the mountains |
| **The Far-North** (ice islands + the Stilled Sea) | Act V (story), explorable after | ship from Dawnstar or Winterhold | waves frozen into glass mountains; ships hanging mid-sink | silent, beautiful, deadly | new map extension north of the coast |
| **The Ashfold** | rim from Act I (camps), deep from Act VI | walk south-east from Whiterun's plains (border moves) | half-erased towns; doors with no houses; the white library horizon | eerie, wrong, grey | a growing overlay on Skyrim's map; border moves daily after Act V |

---

### 9.3 Solstheim (kept as a region, story rewritten)
Miraak's story (the old Dragonborn DLC: cultists, the six All-Maker Stones freed with Bend Will, Hermaeus Mora) is retired with the switch on (`nc_retire.js`). The island, its places, Raven Rock, the Skaal, Neloth, stalhrim and the boat from Windhelm stay. Its new story lives in `game/nc_side_solstheim.js` (NCSIDE, region `solstheim`).

**The idea.** The Ash Vigil never reached Solstheim. The Skaal kept the goddess under another name, *the All-Maker*, and said it by the fire every night for twelve centuries. So on this island alone the warmth still holds and no gate has ever opened. The six **All-Maker Stones** are her oldest hearthstones. Now they're going cold, and the Quiet has noticed.

**Arc: "The Unburied Hearth"** (optional, after the midpoint: needs `S.nc2f.midpoint`; level 24–27; chapters open 30 real minutes apart)
| # | Quest | Where | Surprise |
|---|---|---|---|
| 1 | Warm Ash | Raven Rock (Lleril Morvayn) | hearths burn with no wood; no gate has ever opened on the island |
| 2 | The All-Maker's Name | Skaal Village (Storn) → Earth Stone → White Ridge Barrow | the All-Maker *is* Hjarta; the stone-scraper (boss, an Eraser) wears the face of Finna, a missing Skaal girl |
| 3 | Grey Hands at Frostmoth | Fort Frostmoth | the cold is the Ash Vigil's doing (to hide the island from Nhal); the Blanks only followed it. Talk / sneak / fight (Warden Ulla Grey-Hand) |
| 4 | Neloth's Blank Books | Tel Mithryn | the blank books washing ashore are from Nhal's library; Neloth has already forgotten Varona's name |
| 5 | The Unspeaking | Temple of Miraak (needs 3 and 4) | the Vigil's first Speaker, Eydis Ash-Tongue, sealed alive 1,200 years ago for refusing to make the Skaal forget; boss **The Quiet in Eydis** (`ncb_sol_eydis`); she cut out her own tongue so no one could use her mouth |
| 6 | Six Fires | the five other stones | Ulla waits at the Tree Stone to light it with you: the Vigil's first change of heart |
| 7 | The All-Maker's Night | Skaal Village → Castle Karstaag | the whole island says the name at once; Nhal sends a **Whelp of the Unmaking** (`ncb_sol_whelp`); Eydis writes HJARTA across the sky in fire. Sets `S.nc2f.nc_sol_done`, gives the **Skaal Hearthstone** artifact |

**Side quests:** Bloodskal's Grudge (the sword's ghost wants to be forgotten), The Empty Chair at Thirsk (the "kidnapped" chief joined the rieklings because they still say his name right), The Mine Sings (a buried hearth-mural of the goddess under Raven Rock Mine).

**Uniques** (adopted into NCGEAR): Finna's Rime Bow, Neloth's Self-Signing Ring, Hood of the Unspeaking, the Grudge-Blade; trinkets: Grey-Hand Rite-Book, Skaal Hearthstone, Riekling Soup-Bowl Crown, Miner's Hearth-Lamp.

**Other old Skyrim story retired with the switch on** (`nc_retire.js`, besides §15.6): Dawnguard (both sides; our vampire arc *Thirst Ledger* replaces it), the Dwemer Lexicon, the Stormcloak/Legion/Dominion side pick (the Moot replaces it), the Thalmor patrol and High Hrothgar pilgrim road encounters, "Dragonborn" and Thalmor guard barks, and loading tips about any of it. Switch off: everything as before (`tests/test_ncretire2.js`).

## 10. Side quests

### 10.1 Rules (every writer follows these)
1. **One surprise minimum** (twist, reveal, odd turn, reversal).
2. **No fetch quests.** If something must be carried, the carrying is the story (it talks, it's stolen, it's alive…).
3. **Three ways in** where possible: talk (Speech or another skill check), sneak, fight.
4. **Rewards that matter:** an item with a story, a trinket, a companion, a place, a perk-like boon, a recipe, a new job rank. Gold only as a side.
5. **Sequels:** about 1 in 3 quests has a later return (marked ↺): the NPC comes back days later with the next chapter, or the world changed because of what you did.
6. **Short to read:** dialogue lines ≤ 2 sentences each; no walls of text.
7. **EN + PL written natively** (not machine translated).
8. **Fake players never appear** in quests.
9. **Co-op aware:** leader talks; objectives count for all; rewards for each.

### 10.2 Regional themes
| Region | Theme for its side quests |
|---|---|
| Whiterun | refugees, faces, the price of kindness |
| Falkreath | the dead and what they leave behind |
| The Reach | hunger, old grudges, stone |
| Haafingar | politics, masks, ambition |
| Hjaalmarch | bargains, lights in the marsh |
| The Pale | greed, cold, memory |
| Winterhold | knowledge and what it costs |
| Eastmarch | heat, war veterans, the old ways |
| The Rift | secrets, the Vigil, thieves |
| Deepvault | the forgotten below |
| Vaalheim | the ones who kept the fire |
| Far-North | stopped moments |
| Ashfold | erased things |

### 10.3 The first 120 side quests
Columns: **Title — Hook → Surprise → Ending / reward ↺ sequel.**

#### Whiterun (10)
1. **The Widow's Ring** — a widow in Riverwood finds a ring she doesn't remember → she was married to a Smiler, and loved him → let her keep the memory or tell the truth (both end in a keepsake recipe) ↺ the Smiler returns, wanting to stay.
2. **Two Sons** — the innkeeper's son is back from a gate → he's happier than he ever was; the real son wants to go *back* → help him decide; reward: *Masquerade Shoes* ↺ a letter from inside a gate.
3. **The Honest Guard** — a Whiterun guard refuses bribes → he can't lie because a Tallyman took his ability → win it back; reward: guard discount + Speech perk book.
4. **Camp Bread** — refugee bakery out of flour → the flour thief is a starving Gnawhound pup → adopt it (pet) or return it to the wild.
5. **The Giant's Visitor** — a giant brings a mammoth to Whiterun's gate and sits down → it's waiting for the farmer who saved it as a calf, who now has dementia → reunite them; reward: mammoth-hair cloak.
6. **League Votes** — count votes at a Moot meeting → one voter is dead and still voting → expose a necromancer clerk; reward: reputation with both sides.
7. **The Statue That Moved** — Talos statue turned overnight → a child turned it to face her father's grave → reward: blessing; ↺ child becomes a Warden recruit.
8. **Battle-Born Wedding** — feuding clans' wedding → everyone suspects the bride is a Smiler; it's the *groom's mother* → stop the wedding or save it; reward: family heirloom sword.
9. **Fort Greymoor's Ghost** — Wardens' fort haunted → the ghost is a Warden who's still on duty, keeping a gate closed by standing on it → relieve him; reward: *Watchman's Shield* ↺ his gate opens later as an event.
10. **The Hay Maze** — a farmer builds a maze to sell tickets → something lives in the middle and likes it → let it stay (it guards the farm forever).

#### Falkreath (8)
11. **Dig Them Back** — graves dug up → the faces were taken *to be remembered* by a grieving mask-maker → reward: Lantern Road favour.
12. **The Undertaker's Debt** — the undertaker owes Morrowane a coffin → the coffin is for himself, today → help him live; reward: *Gravedigger's Spade* (unique, digs treasure faster).
13. **Wolf at the Door** — a wolf knocks at a door every night → it's a cursed husband who forgot he's a wolf → werewolf cure or a collar of control.
14. **Hunter's Last Arrow** — an old hunter wants one last hunt → the prey is the hunter's own ghost from the future → reward: *Last Arrow* (unique bow ammo).
15. **The Lake of Lanterns** — lanterns float on the lake each night → they're messages from drowned people → deliver one: reward: a drowned man's map ↺ treasure.
16. **Ten Graves, Nine Bodies** — a funeral with an extra grave → it's for the player (Smilers dug it) → fight at your own funeral; reward: *Funeral Shroud* (hide in fights).
17. **The Silent Mill** — a mill turns with no water → a Blank turns it → first named Blank encounter; reward: *Silent Grindstone* (sharpen gear without noise).
18. **Mother Moon** — a werewolf pack offers a truce → the alpha is pregnant and wants safety → bring them to the Companions or the Lodge.

#### The Reach (8)
19. **Silver Hunger** — miners eat ore dust → Ourgrim's rot → cure the mine, or the miners keep eating and find gems in it (comic); reward: rot-resistant ring.
20. **Briar Bargain** — a Forsworn Briarheart wants his heart back → it's in a jar on Ourgrim's banquet table → reward: *Briarheart Cuirass*.
21. **The Stone That Weeps** — a weeping rock → a giant's tear-stone with a memory inside → watch it (lore) ; reward: giant's favour.
22. **Prison Sisters** — hagraven sisters in Cidhna Mine → the matron wants them out (Act II tie) → free them or not (both lead on) ↺ sisters run a shop.
23. **The Taxed Dead** — Markarth taxes the dead → the dead start paying → expose the steward; reward: *Steward's Seal*.
24. **The Dwemer Doorbell** — a Dwemer door rings → someone is waiting inside a sealed vault for 3,000 years: an automaton butler → hire him for your house.
25. **Goat Oracle** — a goat predicts deaths → it's always right, and next is you → avoid it; reward: the goat follows you (pet, 1% dodge).
26. **The Last Feast** — a noble's feast where food never ends → Ourgrim's Glutton host → reward: *Ever-Bread* recipe.

#### Haafingar (8)
27. **The Hollow Embassy** — Solitude allows a Hollow "embassy" → the ambassador is honest, and terrified of the other Princes → protect or expose; reward: Hollow lore + contact.
28. **Masked Court** — a masked ball → three guests are Smilers, one is the host → find them with skill checks; reward: *Domino Mask* (Speech).
29. **The Pirate Moot** — pirates want a seat at the Moot → they're the only ones who've seen the Far-North → reward: early Far-North map ↺ ship for Act V side.
30. **Bard Duel** — a bard challenges you to a song-off → loser forgets the song forever → win or lose with grace; reward: song for the Remembering.
31. **Wolfskull Again** — lights at Wolfskull Cave → necromancers raising *forgotten* soldiers to give them names → help them; reward: *Named Banner*.
32. **The Blue Palace Cat** — the High Queen's cat is lost → the cat is in a gate, and is now a Prince's favourite → reward: a cat that sees Smilers.
33. **Executioner's Day Off** — the executioner refuses to work → the condemned is innocent and he knows it → prove it; reward: *Headsman's Axe*.
34. **The Lighthouse Keeper's Wife** — she rows out every night → to a frozen moment (Ithrael) where her husband is still alive → help her let go ↺ Act V callback.

#### Hjaalmarch (8)
35. **Marsh Lights** — lights lure travellers → they're Tallymen collecting debts from the drowned → reward: debt forgiven for a town.
36. **The Swing Vote** — Morthal's council (Act II tie) → one councillor is a Smiler of the jarl's *dead* husband → reward: Morthal's thane title.
37. **Thirst Ledger** — vampires keep a ledger of blood owed → a vampire wants out of his debt → help him; reward: vampire hunter tools or a vampire ally.
38. **Bog Wedding** — a spriggan wants to marry a farmer → the farmer says yes → officiate; reward: farm grows forever (gathering bonus).
39. **The Drowned Choir** — singing under the marsh → a sunken temple of Hjarta (pre-midpoint: "a sunken shrine to someone") → reward: mural (restorable later).
40. **The Ferryman's Fee** — the ferry wants a memory as payment → the ferryman is Morrowane's clerk → refuse/pay; reward: *Ferry Coin* trinket-lite.
41. **Twelve Bridges** — a troll under each bridge → they're all the same troll, very busy → help him retire; reward: bridge toll income.
42. **The Lantern Boy** — a boy with a lantern finds lost people → he's been dead 50 years → help him finish his last walk; reward: *Boy's Lantern* (light radius).

#### The Pale (10)
43. **Gold Rain** — gold falls from the sky → it burns those who keep it → expose Kaelhurn's Assayer; reward: *Fireproof Purse*.
44. **Memory Jars** — trolls stack jars (Act II tie) → the jars hold a village's memories → return them; ↺ villagers remember you.
45. **Dawnstar Nightmares** — everyone dreams the same dream → the dream is a map of a gate → close it; reward: dream-sight potion recipe.
46. **Gunnhild's Village** — Old Gunnhild (companion recruit) → her whole village forgot her → reward: companion.
47. **The Icebreaker** — a ship stuck in the ice since winter → the crew aged 40 years in a week (Ithrael) → reward: ship lead for Far-North.
48. **The Snow Bear Census** — count snow bears for a scholar → the bears are counting *you* → reward: bear ally summon scroll.
49. **Frostmere's Price** — the lake demands a sacrifice → it means a song, not a life → reward: *Frostmere Lute*.
50. **The Miner Who Won't Leave** — a miner lives in the mine → he found a Coin-Wyrm egg → hatch it or destroy it (pet with gold-eating habit).
51. **Hrothmund's Grudge** — a draugr king wants an apology from a family 900 years later → the family's youngest gives it → reward: *Royal Draugr Cloak*.
52. **The Whiteout Inn** — an inn appears only in blizzards → the innkeeper is Ithrael's lost servant → reward: room that freezes time (rested bonus 2×).

#### Winterhold (8)
53. **Blank Books** — College books go blank → readers forget their own names → reward: College rank + *Bookmark of Recall* (trinket).
54. **The Drowned Stacks** — half the old city's library in the sea → swim-dive puzzle → reward: lost spell tome.
55. **The Apprentice Who Wasn't** — an apprentice nobody hired → a Smiler who wants to learn magic for real → teach him or expel him ↺ he becomes a good mage.
56. **Enthir's Bad Investment** — a merchant mage invested in Kaelhurn's gold → help him out; reward: discount at the College.
57. **The Frozen Lecture** — a lecture stopped mid-sentence 30 years ago (Ithrael) → finish the sentence → reward: a perk point.
58. **The Arch-Mage's Snoring** — the Arch-Mage snores spells → literally → fix it; reward: *Pillow of Peaceful Sleep* (comic item, +rested).
59. **Ice Wraith Valentine** — an ice wraith loves a student → reward: frost resist cloak.
60. **Shalidor's Index** — a lost index to every book → it lists one book that doesn't exist: *The Hearth Before the Nine* (post-midpoint payoff) → reward: lore.

#### Eastmarch (10)
61. **Hrolf's Wedding** — a draugr seeks his wife's grave (companion recruit) → reward: companion.
62. **The Boiling Springs** — springs boil over → Kaelhurn's Gilded Steam → close the vent; reward: hot-spring house upgrade.
63. **Veterans' Table** — old soldiers in Windhelm argue about forgotten battles → one battle never happened (Smiler memories) → reward: *Veteran's Medal*.
64. **Gray Quarter Lanterns** — Dunmer lanterns go out → someone is stealing warmth → reward: Dunmer ash-recipe.
65. **The Ice Fisher's Catch** — catches a talking fish → it's a cursed prince (not ours, just a man) → reward: fishing rod of luck.
66. **Snow-Hammer** — the smith wants the perfect hammer → the iron is from a fallen star → reward: masterwork recipe.
67. **Kynesgrove Lodge** — the Monster Hunters' Lodge opens (faction intro) → reward: first contract.
68. **The Stormcloak's Widow** — her husband died for a cause nobody remembers → help her remember why; reward: her husband's axe.
69. **Mzinchaleft Choir** — Dwemer pipes play music → they play a song of Hjarta (lore seed, scraped) → reward: Dwemer instrument.
70. **The Lost Mammoth** — a mammoth walks into Windhelm and won't leave → it's hiding from a Gnawhound pack → reward: mammoth calf (mount-ish pet).

#### The Rift (10)
71. **Ashes in the Ratway** — Vigil burns books in the sewers (Act II tie) → reward: Thieves Guild favour.
72. **Honey and Hunger** — the meadery's bees eat honey and die → Ourgrim's rot → reward: *Black-Briar Reserve* (strong buff drink).
73. **The Orphan Who Remembers** — an orphan remembers everyone's forgotten birthdays → she's a *Hearthkeeper* descendant (post-midpoint payoff) → reward: ↺ she runs the Hearthkeeper shrine.
74. **Riften's Two Jarls** — two jarls claim the throne → one is a Smiler; both are horrible → choose who stays; reward: Riften house.
75. **Fog over Lake Honrich** — fog that speaks → it's a dead fisherman's last weather report → reward: weather-sense perk.
76. **The Last Tallyman** — Hessa's quarry (companion recruit) → reward: companion.
77. **The Ash Archive** — the Vigil's secret archive → it holds every erased thing *except* one name (seed) → reward: lore + key.
78. **Lockpicker's Lament** — a lock no one can pick → it's a lock that only opens for someone with no past (you) → reward: what's inside: *Keyless Key* (unique lockpick).
79. **Shor's Stone Spiders** — giant spiders in a mine → they're weaving a map of the Deepvault → reward: early Deepvault route.
80. **Mercer's Mirror** — an old Guildmaster's mirror shows thieves' futures → it lies → break it; reward: mirror shard trinket-lite.

#### The Deepvault (8)
81. **Mushroom Kings** — a Falmer kingdom on a giant mushroom → the king is a child → reward: Falmer trade.
82. **The Dwemer Ledger** (story-adjacent) → reward: debt clue.
83. **Light Rivers** — rivers of light → they're memories flowing down from the surface → walk upstream to a lost memory → reward: Ember insight.
84. **Chaurus Shepherd** — a Falmer herds chaurus like sheep → a wolf among them is a Hush Hound → reward: chaurus-silk armour.
85. **The Lift Operator** — a Dwemer lift with a living operator (an old Nord stuck since 4E) → he's charging fares → reward: lift network.
86. **Echo Hall** — an echo answers questions → it only answers the question you didn't ask → puzzle; reward: *Echo Ring*.
87. **The Blind Painter** — Veyla's people paint without sight → their murals are the clearest pictures of Hjarta (post-midpoint) → reward: mural set.
88. **Under-Moon** — a fake moon in the cavern ceiling → a Dwemer machine about to fall → stop it; reward: *Under-Moon Pendant*.

#### Vaalheim (7)
89. **First Snow in Summer** — snow falls in the valley for the first time → Nhal found it → defend; reward: valley trust.
90. **Mirri's Brother** — (companion recruit) → reward: companion.
91. **The Hearth Wedding** — first wedding in Hjarta's rite in 1,200 years → you're the witness; reward: *Hearthbound Ring*.
92. **Sheep of Gold** — the valley's sheep have golden fleece → Kaelhurn wants them → reward: golden wool (crafting).
93. **The Valley That Doesn't Exist** — maps don't show it → a cartographer tries to sell the location → stop or let him; reward: Lantern Road rank.
94. **Grandmother Story** — the oldest woman knows the Long Dark story by heart → listen (lore) → reward: Tale + blessing.
95. **The Leaving Feast** — Ingrid wants to leave (companion recruit) → reward: companion.

#### The Far-North (8)
96. **Frozen Crew** — Sela's ship (companion recruit) → reward: companion.
97. **The Glass Wave** — climb a frozen wave → at the top, a frozen dragon mid-fall (endgame seed) → wow; reward: viewpoint + dragon lore.
98. **Seal-Folk** — a village of hunters who speak only in songs → reward: song for the Remembering.
99. **The Unmelting Candle** — a candle frozen mid-flame → light it again (fire puzzle) → reward: *Unmelting Candle* (trinket-lite).
100. **The Whale Graveyard** — whale bones the size of towns → a hagraven lives in a skull → reward: whalebone set piece.
101. **Captain Never-Late** — a captain who froze himself to wait for his love → she arrives (Act V later) ↺.
102. **Moment Thieves** — tricksters rewind your actions → catch them in a mirror maze; reward: *Moment Glass*.
103. **The Ice Library** — Nhal's books leak here as icicles of text → reward: lore.

#### The Ashfold (7)
104. **The Door Without a House** — a door stands alone → behind it, the house that was erased, and its family having dinner → help them be remembered; reward: house map.
105. **Chalk Marks** — chalk marks across the rim (The Unnamed, companion recruit) → reward: companion.
106. **The Town With No Name** — a town forgets its name → find it in a child's drawing → reward: the town's gratitude, a home.
107. **Sounds That Stop** — words stop mid-sentence → a bard tries to finish a song before it's eaten → reward: song.
108. **Arnbjorn's Lock** — (companion recruit) → reward: companion.
109. **The Last Signpost** — the only signpost left points everywhere → it's a Lantern Road ghost → reward: fast-travel stone.
110. **Ash Pilgrims** — a cult walks into the Ashfold to be forgotten on purpose → stop them or walk with them (talk check) → reward: cult's relics.

#### Anywhere / roaming (10)
111. **The Lost Courier** — a courier with your name on a letter, 300 years old → it's from a previous Ember (post-midpoint payoff) ↺.
112. **Dinner with a Smiler** — a Smiler invites you to dinner, as you → reward: *Your Own Face* (disguise item).
113. **The Toll Troll's Union** — bridge trolls unionise → mediate; reward: free bridges forever (comic).
114. **A Bard Writes About You** — a bard writes a terrible song about your deeds → it becomes a hit → reward: fame (prices), fake players hum it in chat (allowed: humour, not story).
115. **The Coin That Comes Back** — a coin returns to your purse no matter what → it's Morrowane's tracker → get rid of it; reward: *Lucky Coin*.
116. **Horse Thief** — your horse is stolen → by a child who needs to reach her mother → reward: horse returns with a foal.
117. **The Long Fishing Line** — a fishing line from the sky → someone fishing from the Hollow → reward: Hollow fish (alchemy).
118. **Mapmaker's Last Map** — finish a dead mapmaker's map → the last place on it doesn't exist yet: it appears when you arrive (wow) → reward: secret place.
119. **The Lie Market** — a market where you pay with lies → Vaskareth's stall → reward: *Liar's Tongue* (Speech).
120. **Ten Thousand Steps** — a pilgrim walks to High Hrothgar on her knees → she's walking for someone who forgot her → reward: blessing ↺ the someone remembers.

(More, up to 300+, are added per update. Quest ids: `sq:<region>:<slug>`.)

### 10.4 Monster-family arcs (optional big arcs, 5–7 quests each)
| Arc | Family | Spine | Reward |
|---|---|---|---|
| *The Last Herd* | giants & mammoths | the last giant herds walk toward the Ashfold to die; why? | Giant-Friend (no giant aggro) + *Herdstone* trinket |
| *Briar and Bone* | hagravens & Forsworn | the matron and Ourgrim | *Hagraven Talon* trinket |
| *Moon Debts* | werewolves | Morrowane owns the moon-curse | cure or *Moon-Bound* power |
| *Thirst Ledger* | vampires | a vampire court in debt | *Sanguine Quill* |
| *Kaskar's Kin* | trolls | memory-farming trolls | companion saga |
| *The Vault Debt* | Falmer & Dwemer | the Dwemer's debt to Morrowane | *Dwemer Debt-Gear* set |
| *Hrolf's Wedding* | draugr | a 3,000-year love | companion saga |
| *The Masked Court* | humans | Smilers in the Moot | *Domino Mask* set |
| *The Library Dead* | undead | the dead who want to stay remembered | necromancy rework perk |
| *Hollow Hounds* | demons | a prince's pack hunts a faction | *Hound-Leash* trinket |

---

## 11. Jobs, ranks and monster contracts

### 11.1 Generated jobs (survey: built from parts, ranks bring new job types)
A job = **Giver × Place × Task × Twist × Reward**, picked so the same combination never repeats for a player within 30 in-game days (memory of the last 60 jobs per hero).

| Part | Pool size (start) | Examples |
|---|---|---|
| Giver | 40 archetypes × hold flavour | worried mother, greedy steward, scared priest, refugee elder, a talking dog (rare) |
| Place | every map place + "road between A and B" | |
| Task | per job line (below) | escort, deliver, guard, hunt, find, defend |
| Twist (always one) | 60 | the cargo is alive · the client is the target · a second crew wants the same job · the road is a gate · the bounty is innocent · payment is in a currency nobody accepts · weather turns · a Smiler replaces the client halfway |
| Reward | money + 1 of: item from local trade, faction rep, an NPC favour (a later free service), a recipe page, a rumour (lead to a side quest) | |

### 11.2 Job lines and ranks
| Line | Rank 1 | Rank 2 | Rank 3 | Rank 4 | Rank 5 (title) |
|---|---|---|---|---|---|
| **Bounty hunter** | outlaw bounties | named bandit chiefs | Smiler hunts (find the face) | Tallyman bounties | *Headtaker*: hunt a Prince's herald |
| **Courier** | letters | parcels that matter | secret messages (League/Accord) | sealed Vigil post | *Swiftroad*: cross-world urgent runs with time limits |
| **Guard** | night watch | caravan guard (existing) | refugee camp defence | gate perimeter | *Shield of the Hold*: defend a town in a gate siege event |
| **Caravan** | ride along | merchant partner | own wagon | trade route of your own | *Road-Lord*: run a caravan line other players can guard |
| **Monster hunter** (Lodge) | pests | packs | **named monster contracts** (§11.4) | demon-touched variants | *Lodge Master*: hunt siege horrors' young |

Each rank unlocks after N jobs + one rank-up quest (hand-written). Rank titles show in the player card (other players see them).

### 11.3 Repetition guard
- Same twist max once per 10 jobs; same giver archetype max twice per hold per week.
- Jobs reference the player's history ("You're the one who saved the mill?") from the existing deeds log.

### 11.4 Monster contracts (Witcher-style)
Flow: **Notice → Investigate → Prepare → Hunt → Choice-free twist → Trophy.**
- *Investigate:* tracks (map clues), witnesses (talk checks: Speech, Alchemy to read poison, Smithing to judge bite marks), lore books (bestiary page).
- *Prepare:* oils (new alchemy outputs: Silver Oil, Ember Oil, Hush-Ward), potions, the right weapon type (named monsters have weak points: wrong prep = longer, harder fight, never a wall).
- *Hunt:* unique arena (a place on the map), multi-phase fight.
- *Trophy:* a **named-monster trophy** = trinket (§13.3) + bestiary entry + Lodge rep.

Starting named monsters (12; more per update):
| Name | Family | Where | Backstory twist | Trophy (trinket) |
|---|---|---|---|---|
| **Old Mother Hunger** | troll | the Pale | killed Grima's mentor; she was protecting a jar of her dead cubs' memories | *Mother's Jar* — regen +3%/turn |
| **The Bride of Lake Ilinalta** | wispmother | Falkreath | waits for a groom who drowned; gate-touched | *Veil of Waiting* — first hit each fight misses you |
| **Skarr the Unshorn** | giant | Whiterun | the last giant who still remembers his herd's songs | *Herdsong Bell* — summon a mammoth once per fight |
| **Ninefold** | hagraven | the Reach | was nine sisters, now one body | *Nine Feathers* — 9% chance spells cast twice |
| **The Gilded Wyrm of Kynesgrove** | coin-wyrm (Kaelhurn) | Eastmarch | ate a whole treasury; still hungry | *Wyrm Scale Purse* — +gold from fights |
| **Red Hrafn** | werewolf | Falkreath | a Companion who left 40 years ago | *Moon-Torn Pelt* — +speed, beast form hint |
| **The Lamplighter** | vampire | Hjaalmarch | lights marsh lights to keep travellers *safe* from Tallymen, feeds on one per month | *Last Lamp* — see in Hush |
| **Grandfather Frost-Eye** | frost troll | Winterhold | carved the College's oldest statue | *Frost-Eye Stone* — frost resist + chill aura |
| **The Weaver Below** | frostbite spider queen | the Rift | weaving the Deepvault map | *Silk Map* — reveals dungeon layouts |
| **Brass Bellows** | dwarven centurion | the Reach | still obeys a Dwemer debt contract | *Brass Heart* — +armour per turn standing still |
| **The Hush Hound** | Nhal's hound | Ashfold rim | was a dog that nobody named | *Name Tag* — silence immunity |
| **Glacierback** | horker king | Far-North | the size of a longship, mostly harmless, very angry | *Tusk of the Deep* — knockback resist |

---

## 12. Demon gates, exploration, dungeons, endgame

### 12.1 Demon gates (server-wide world events)
- **Spawn:** gates open on the world map as server-wide events (like dragon raids now), 1–3 at a time, more as the story advances (Act I: tiny; Act IV+: big). Each Prince has its gate style (§4.2). A gate's **anchor** is a stolen thing nearby (part of the gate's micro-story: whose ring, whose name).
- **Inside:** a **short realm dungeon** (3–6 rooms from that Prince's realm kit) + **gate boss** (a herald from a pool per Prince; scales with party size).
- **Close it:** return the anchor at the gate boss's chamber. Everyone online can join; rewards by contribution (existing dragon-raid model).
- **Unclosed gates grow:** after 24 real hours a gate becomes a **Hollow Outpost**; after 72 hours a **Hollow Fortress** (bigger dungeon, a siege-horror *young*, corrupts the region around it: weather turns, prices rise, monsters get demon-touched variants). Fortresses need a group (or a very strong solo).
- **Region corruption:** each hold has a Corruption level (0–5) from its open gates; it changes the map tint (ash, red aurora), encounters, shops and NPC barks. Closing gates lowers it.
- **Rewards:** gate shards (crafting), Hollow materials, artifacts from fortress bosses (rare), Warden rank.

### 12.2 Exploration
| Type | Count at launch | Example |
|---|---|---|
| Environmental mini-stories (no words) | 120 | a camp with two bedrolls, one sword, one grave; a table set for a wedding under snow |
| Chained notes (3–6 notes across places) | 30 chains | *The Peddler's Debts* across four holds; *Letters to Nobody* (a mother writing to a forgotten child) |
| Ghost echoes (replay a past moment) | 40 | a battle that never happened; a proposal at Lake Ilinalta |
| Funny finds | 40 | a skeever wearing a crown of cheese rind; a sign "Do not read this sign" |
| Viewpoints (wow reveals) | 25 | the Glass Wave; the Deepvault's first sight; the Throat of the World above Vaalheim |
| Secret bosses + artifacts | 12 | a Prince's lost herald in a sealed cave; Ithrael's forgotten servant |
| Lost companions / NPCs to recruit | 5 companions + 20 NPCs (traders, trainers, house staff) | The Unnamed; Torbjorn Half-Mad |
| Lore murals (restorable after midpoint) | 60 | §3.3 |
| Inn tales | 50 | §3.3 |

### 12.3 Dungeons
- **Every hand-made dungeon has a story and a twist** (e.g. *a draugr tomb whose draugr are trying to keep someone OUT*).
- **Puzzles: medium, need thinking** (survey), and use your gear/spells: light a brazier with a fire spell or a torch; freeze water to cross; Smilers in mirrors that only appear in a mirror; Tallyman scales that need the exact weight of gold; silence rooms where you can't cast.
- **Gate-reshaped dungeons:** when a gate opens near a dungeon, its layout changes (realm rooms spliced in), so a cleared dungeon becomes new again.
- **Co-op puzzles:** pressure plates that need 2+ players, a bridge one player holds while others cross, a dark room where one player carries light.
- **Friends' notes:** players can leave a short note in a dungeon room (preset phrases + free text with the existing bad-word filter); only friends and party members see it.

### 12.4 Legend track (after max level)
- Unlocks after the main story's epilogue (*A Name Again*) or at max level, whichever is later.
- Legend levels: each = "the north remembers you again": NPC greetings return step by step; small permanent bonuses (choose 1 of 3 per level: +carry, +gold find, +trinket effect, +companion power…); cosmetic titles.
- **Legendary skills** (Skyrim-style): reset a skill at 100 for a permanent bonus (+1 trinket effect tier per 3 legendary skills, max +2).

### 12.5 Prince realms as endgame dungeons
- Each of the six realms becomes a repeatable **realm run** after the story: 10–15 rooms, rotating modifiers per week (Hush rooms, Debt rooms, Frozen turn order…), realm boss = the Prince's avatar.
- Rewards: that Prince's artifacts (§4.2), artifact +1 upgrades, realm sets (§13.2).
- Weekly leaderboard per realm (optional; uses existing leaderboard).

### 12.6 Dragons (endgame world bosses)
- Wake after the ending (the thaw). Ancient dragons with names and lairs; server-wide hunts (existing raid model, bigger).
- Each dragon has a unique mechanic (flies off the field, breath on rows, calls storms, freezes turn order like Ithrael's frost).
- Rewards: dragon bone/scale materials (top smithing tier), dragon trophies (trinkets).

---

## 13. Gear, trinkets, crafting, progression

### 13.1 Power comes mostly from gear
Skills and perks (existing trees) stay and grow; gear decides the build. Target split for a level-40 hero: about 55% gear (incl. trinkets), 30% skills and perks, 15% companion and blessings.

### 13.2 Named uniques (100+ at launch)
- Each unique has a **name, a 2–3 line story, a look, 1 unique effect** (not just numbers).
- **Found** via quests, bosses, secrets, contracts, gates (never random drops, never shops).
- **Some craftable** from rare recipes (recipe pages found in the world).
- **Regional set pieces**: sets scattered across regions; 2/4/5-piece bonuses.

Starting sets:
| Set | Pieces found in | Set bonus (2 / 4 / 5) |
|---|---|---|
| *Warden's Watch* | Whiterun, Falkreath gates | +gate damage / see gate anchors / allies +armour vs Hollowborn |
| *Deepvault Glowsteel* | Deepvault | light radius / immune to blind / spells +15% in darkness |
| *Vaalheim Hearthwool* | Vaalheim | frost resist / regen out of combat / +1 Remembered stack |
| *Stilled Sea Rime* | Far-North | freeze resist / first turn always yours / Held Breath recharges |
| *Ashwalker* | Ashfold | silence resist / Blanks see you later / erased actions come back 1 turn sooner |
| *Masquerade* | Masquerade of Ash (realm) | +dodge / Smilers fight each other / copy a foe's buff |
| *Larder* | The Larder Below | +healing from food / steal health / Gnawing stacks |
| *Counting House* | Counting House | +gold / debts pay you back / Collector's sack: steal a foe's item |
| *Gilded Kiln* | Gilded Kiln | fire dmg / gold shield / Kiln Burst |
| *Stilled* (realm) | Stilled Sea realm | statuses +1 turn / freeze on crit / skip foe's turn once |
| *Unwritten* | The Unwritten | Hush immunity / erase a foe buff / Page of Unwriting |

### 13.3 Trinkets (2 slots) — built now on `claude/nc-trinkets`
| Kind | Source | Examples |
|---|---|---|
| **Prince artifacts** | story, realm runs, fortress bosses | §4.2 |
| **Named-monster trophies** | contracts | §11.4 |
| **Companion keepsakes** | companion sagas | §7.1 |
| **Faction tokens** | faction rank 3 | §8 |
| Minor trinkets ("trinket-lite") | side quests | *Ferry Coin*, *Boy's Lantern*, *Unmelting Candle* |

Rules: exactly 2 slots, forever (the legend track boosts trinket effects instead of adding slots). Same-Prince pair bonus. Trinkets can be **enchanted** (one enchantment each) and **upgraded** (+1 via their own quest or rare material). Trinkets show on the character (a small charm at the belt) — art via ARTTODO.

### 13.4 Smithing (deeper, Skyrim-like)
- **New materials from new regions:** Glowsteel (Deepvault), Hearthwool & Valley Oak (Vaalheim), Rime-Iron & Whalebone (Far-North), Ash-Glass (Ashfold), Gate Shards (any gate), Hollow materials per Prince (Mask-Lacquer, Gnaw-Bone, Ledger-Brass, Kiln-Gold, Still-Ice, Blank Vellum), Dragon Bone/Scale (endgame).
- **Masterwork quality tiers:** Fine → Superior → Exquisite → Flawless → Epic → **Legendary** → **Masterwork** (new; needs a masterwork recipe + a rare material; adds a minor unique trait).
- **Upgrade uniques** with special materials (uniques can reach Masterwork).
- Forge still consumes materials (standing rule).

### 13.5 Enchanting (deeper)
- **More effects** (+30 new, e.g. *Hush Ward*, *Ember Brand*, *Debt Drain*, *Mask Swap*, *Frozen Moment*).
- **Combine two effects** on one item (needs a Grand soul gem or a Hollow gem + Enchanting 80 perk).
- **Enchant trinkets** (one effect each).
- **Re-roll / upgrade** old enchantments (pay materials; keep one effect, re-roll the other).
- **Hollow soul gems** from gate bosses with special effects (e.g. *Hollow-Filled*: enchantments get a Prince flavour).

### 13.6 Ember powers (after the midpoint)
The Ember is a story power, not a replacement for skills: a small set of hearth abilities that unlock as you **remember** (Act IV): *Hearthlight* (heal party a little), *Speak the Name* (break a Smiler's disguise / dispel Hush), *Kindle* (light any fire, warm a frozen moment), *Remembered* stacks (finale). After the ending the Ember fades (story) and these become **legend-track perks** in weaker form.

### 13.7 Progression summary
Skills & perks (as now, deepened with new perks per system) · gear (uniques, sets, masterwork, enchanting) · 2 trinkets · companion abilities · faction ranks · Ember powers (story) · legend track & legendary skills (endgame). **No real-money power. Ever.**

---

## 14. Presentation, dialogue, co-op

### 14.1 Big scenes
- **Painted cutscenes:** stills + slow pans + letterbox + captions (reuse `introart.js` approach) for reveals and act ends.
- **Rig-animated scenes:** characters acting (rig.js / creaturerig.js) for confrontations and companion moments.
- **Dialogue close-ups:** portrait close-ups (BG3 style) for key talks.
- **Map-wide events:** sky changes, map cinematics (white patches spreading, hearths lighting up, the Ashfold border moving, gates blooming).
- **Text only** (no voice). Music system unchanged; reuse moods.

### 14.2 Dialogue
- **Skyrim-style topic list** + **BG3-style portraits / close-up** for important NPCs.
- **Companions interject** (one line, sometimes a short exchange).
- **Skill checks:** Speech (persuade / intimidate / bribe) and **any skill** (Alchemy spots poison, Smithing judges a blade, Lockpicking notices a fake key, Restoration senses illness, Sneak spots someone hiding). Show the % chance; dice roll animation; failure is never a dead end (another way opens).
- Lines short: max 2 sentences per line.

### 14.3 Co-op
- Leader's story; everyone on the same step progresses; scenes show all party members; leader talks; others watch and can emote.
- Each player brings one companion; companion pair banter.
- Bosses scale with party size (and gain one mechanic at 4+ players).
- Co-op puzzles in dungeons.
- Gates/fortresses/dragons: server-wide events (anyone online joins).

---

## 15. IMPLEMENTATION PLAN

### 15.1 Map content → systems (reuse first)
| Content | Reuse | New |
|---|---|---|
| Main story acts, side quests, faction lines | `quests.js` (`QUESTS.L[id]` with `stages[]`, `obj.test`, `reward`), `introquests.js` pattern, `sidequest.js` | `nc_story.js` (acts I–VI), `nc_side_<region>.js` (side quests by region), `nc_factions.js` |
| Jobs, contracts | `npctasks.js` (`NPCTASKS.register`), existing jobs/notice boards, `legendhunt` style | `nc_jobs.js` (part generator + ranks), `nc_contracts.js` (named monsters) |
| Unlock pacing | `featlock.js` / `campaign.js` (`FEATLOCK.unlock`, `campaign.js` steps) | new features registered: trinkets, gates, Ember, legend |
| Intro | `intro.js` (keep) | `nc_story.js` hooks `intro:done` → "A Letter With No Sender" |
| Dungeons, gate realm rooms | `dungeons.js`, `dungeongames.js` (puzzles), dungeon art | `nc_realms.js` (realm room kits per Prince), gate-reshape hook |
| Foes, demon-touched variants, Hollowborn | `data.js` foes, `foeroles.js`, `foefield.js`, `foelook.js`, `creaturerig.js` | `nc_hollow.js` (Hollowborn + variants), new foe roles (Eraser, Tallyman, Smiler-copy) |
| Fights: boss phases, Hush, erase intents | `tbfight.js`, `foeintent.js`, `intentprev.js`, `combat2.js` | `nc_bossphases.js` (multi-phase framework), `nc_hush.js` |
| Companions | `followers2.js` (gear, levels, archetypes, knocked down), `followerrand.js` (errands, backpacks) | **`claude/nc-comps`** (§15.3) |
| Trinkets | `inventory`/gear slots, `perkfx.js`, enchanting | **`claude/nc-trinkets`** (§15.3) |
| Demon gates | dragon raids / world events, `worldevents`, map markers (`glmap.js`, `map.js`) | **`claude/nc-gates`** (§15.3) |
| Dialogue | existing town dialogue (Skyrim-style options), portraits (`bustart.js`, `avatar.js`) | `nc_dialogue.js` (topic list + close-up + checks + interjections) |
| Cutscenes | `introart.js` cold-open style, rig scenes | `nc_scenes.js` (stills/pans/captions, rig scene runner, map cinematics) |
| Lore: murals, tales | library/books, inns | `nc_lore.js` (murals collection + restore mini-game, inn tales) |
| Regions | `world.js`, `terrain.js`, `map.js`, `glmap.js`, places | `nc_regions.js` (Deepvault layer, Vaalheim, Far-North, Ashfold overlay with moving border) |
| Crafting | forge, smelting, enchanting modules | new materials, masterwork tier, combine 2 enchants, re-roll |
| Legend track | skills/perks, leaderboard | `nc_legend.js` |
| Text | `i18n.js` (EN + PL) | every new file carries EN and PL side by side (§15.4) |
| Art | `arttodo.js` (`ARTTODO.add`) | every missing picture registered (§15.7) |

### 15.2 The hidden switch (surprise release)
- One flag: `NC.on(S)` in `game/nc_switch.js`. **Off for everyone** by default.
- Turned on only by: a dev URL `?nc=1` on test servers, a test harness, or the release build (`NC_RELEASE = true`, flipped in one PR when Remigiusz says go).
- While off: no new quests trigger, no gates spawn, no new regions on the map, no new menu tiles, no patch-note entries about the campaign (write patch notes in a separate `nc_patchnotes.js`, merged into the real patch notes only at release).
- New code must be **inert** when off (cheap checks, no loops, no network).
- **Save wipe at launch:** the release PR must NOT wipe by itself. It asks Remigiusz in chat first; then the wipe is a server-side + client flag (`NC_WIPE_EPOCH`) that archives old saves (backups kept on the server and on each phone's backup slots) and starts everyone fresh.

### 15.3 New systems being built now (data shapes for content)

#### Trinkets — `claude/nc-trinkets` (module `nc_trinkets.js`)
```js
// registry
TRINKETS.def("borrowed_face", {
  name: { en: "The Borrowed Face", pl: "Pożyczona Twarz" },
  kind: "artifact",            // artifact | trophy | keepsake | token | minor
  prince: "vaskareth",         // for pair bonuses (artifacts only)
  story: { en: "…2–3 lines…", pl: "…" },
  voice: { en: "First-equip line", pl: "…" },
  rarity: "legendary",
  effect: { id: "copyRole", turns: 3 },     // handled in perkfx/combat hooks
  plus: { quest: "art_borrowed_face_plus", effect: { id: "copyRole", turns: 4 } },
  art: "trk-borrowed-face",    // ARTTODO key until painted
});
S.trinkets = { slots: ["borrowed_face", null], owned: { borrowed_face: { plus: 0, ench: null } } };
TRINKETS.equip(S, slotIdx, id); TRINKETS.active(S) → [defs]; TRINKETS.pair(S) → pair bonus or null
```

#### Demon gates — `claude/nc-gates` (module `nc_gates.js`)
```js
GATES.kind("vaskareth", { style: "door", realmKit: "masquerade", bosses: ["masked_knight", "lady_never"],
  anchors: [{ id: "widow_ring", story: { en: "…", pl: "…" } }], shards: "mask_lacquer" });
// a live gate (server-wide record, same model as dragon raids)
{ id, prince, place, opened: t, stage: "gate" | "outpost" | "fortress", anchor, hp, contributors: { uid: dmg } }
GATES.list(now) · GATES.enter(S, gateId) → dungeon run · GATES.close(gateId, uid) · GATES.corruption(hold) → 0..5
```

#### Companions — `claude/nc-comps` (module `nc_companions.js`, on top of `followers2.js`)
```js
COMPANIONS.def("brenna", {
  name: { en: "Brenna Oakhollow", pl: "Brenna Dębowa Dziupla" },
  race: "nord", sex: "f", look: { hair: "…", scars: ["hands-burn"] }, archetype: "warrior",
  recruit: { quest: "nc_main_1_1" },           // or { place, hidden: true } or { rescue: "sq:…" } or { rivalFirst: "sq:…" }
  saga: ["comp_brenna_1", "comp_brenna_2", "comp_brenna_3"],
  ability: { id: "lanternStand", unlock: "comp_brenna_3" },
  keepsake: "brennas_lantern",                 // trinket id
  banter: { road: [{ en, pl }], places: { whiterun: [{ en, pl }] }, jokes: [...], pairs: { torvar: [{ en, pl, reply: "torvar" }] } },
  interject: { "nc_main_2_7": { en, pl } },
});
S.companions = { met: { brenna: { approval: 0, saga: 1, keepsake: false } }, active: "brenna" }   // one at a time
```

### 15.4 Data format for quests and dialogue (EN + PL side by side)
```js
// nc_side_whiterun.js
NCQ.add("sq:whiterun:widows_ring", {
  region: "whiterun", level: 4, giver: { en: "Hilde, Riverwood", pl: "Hilde, Rzeczna Puszcza" },
  name: { en: "The Widow's Ring", pl: "Pierścień wdowy" },
  surprise: "she was married to a Smiler, and loved him",          // design note (not shown)
  sequel: "sq:whiterun:widows_ring_2",                              // ↺
  stages: [
    { title: { en: "A Ring She Doesn't Remember", pl: "…" },
      text:  { en: "Hilde found a wedding ring in her sewing box…", pl: "…" },
      obj: { talk: "hilde" } },                                     // obj kinds: talk | go | kill | clear | item | check | custom(test)
    { title: {…}, text: {…}, obj: { go: "place:riverwood_old_mill" }, scene: "nc_scene_widow_mill" },
    { title: {…}, text: {…}, obj: { choice: ["keep_memory", "tell_truth"] } },   // flavour choice, not branching story
  ],
  reward: { items: ["recipe_keepsake_ring"], rep: { accord: 5 }, xp: 150 },
});
// dialogue
NCD.add("hilde_ring", {
  who: "hilde", portrait: "npc-hilde", closeup: true,
  lines: [
    { say: { en: "It's a wedding ring. I've never been married.", pl: "To obrączka. Nigdy nie byłam mężatką." },
      topics: [
        { id: "ask", en: "Can I see it?", pl: "Mogę zobaczyć?" },
        { id: "alch", check: { skill: "Alchemy", dc: 30 }, en: "[Alchemy] There's ash on it.", pl: "[Alchemia] Jest na niej popiół." },
      ] },
  ],
  interject: { brenna: { en: "Gate-ash. I'd know it anywhere.", pl: "Popiół z wyrwy. Poznam go wszędzie." } },
});
```
- `NCQ.add` compiles to `QUESTS.L` entries at load when `NC.on`; ids are stable forever (saves depend on them).
- Gendered Polish via the engine (`{g:m|f}`), plurals via `{n:pl:a|b|c}`.
- Writers keep each `en` / `pl` ≤ 2 sentences.

### 15.5 Build order
| Step | What | Depends on |
|---|---|---|
| 0 | `nc_switch.js` (hidden flag) + test harness | — |
| 1 | **Trinkets**, **Gates**, **Companions** frameworks (in progress on branches) | 0 |
| 2 | Hollowborn foes + demon-touched variants + boss-phase framework + Hush/Erase mechanics | 1 |
| 3 | Dialogue system (topics + close-ups + checks + interjections) + scenes runner + map cinematics | 0 |
| 4 | Regions: Deepvault layer, Vaalheim, Far-North, Ashfold overlay (moving border) | 0 |
| 5 | Story Act I + Act II (+ their side quests, companions 1–9, factions intro) | 1–3 |
| 6 | Act III + midpoint + Ember powers + Remembering (murals, tales, hearths) | 4, 5 |
| 7 | Acts IV–VI + final boss + ending + epilogue + legend track | 6 |
| 8 | Remaining side quests to 120 (then 300+ in updates), jobs + ranks, contracts | 5 |
| 9 | Realm runs, dragons, endgame leaderboards | 7 |
| 10 | Retire/rewrite old quests (§15.6), full Polish pass, balance sims, full playthrough QA | all |
| 11 | Release: flip switch, wipe flow (ask Remigiusz first) | 10 |

### 15.6 Old content
- **Retired at release:** Dragonborn main quest, Civil War, Daedric quests, shouts/dragon souls (shouts are replaced; the "power" slot in fights goes to trinket/Ember actions; old shout perks become hold-overs or are refunded).
- **Rewritten:** Companions, College, Thieves Guild, Dark Brotherhood, Bards (§8.1); dragon raids become **gate events** until the endgame dragons wake.
- **Kept:** homes, horses, carts, caravans, fishing, cooking, gathering, crafting, arena, clans, market, fake players, festivals, intro.
- Old perk ids are kept (standing rule); retired systems' perks are refunded on the wipe anyway.

### 15.7 Art list for Kacper's Claude (placeholders now via `ARTTODO.add`)
**Priority 1 — realms and gates (survey):**
| Key | Size | What |
|---|---|---|
| `realm-masquerade` | 1600×900 | Masquerade of Ash: grey ballroom, chandeliers, masks on walls |
| `realm-larder` | 1600×900 | Larder Below: cellars, hooks, jars, a long banquet table (no gore) |
| `realm-counting` | 1600×900 | Counting House: endless ledgers, scales, eyeless clerks |
| `realm-kiln` | 1600×900 | Gilded Kiln: furnace city, molten gold rivers |
| `realm-stilled` | 1600×900 | Stilled Sea: frozen waves like glass mountains, ships mid-sink |
| `realm-unwritten` | 1600×900 | The Unwritten: white endless library, blank books |
| `gate-<prince>` ×6 | 1024×1024 transparent | the map/scene gate per Prince (door ajar; ground split; counting table; fire ring on snow; frozen circle; nameless place) |
| `gate-outpost`, `gate-fortress` ×6 each | 1024×1024 | grown gates |
| `realm-room-<prince>-<n>` | 1600×900 ×4 per realm | dungeon room plates |

**Priority 2 — new region map paintings (survey):**
| Key | Size | What |
|---|---|---|
| `map-deepvault` | same as `map-world` grid | underground layer map |
| `map-vaalheim` | 2048×2048 | the lost valley inset |
| `map-farnorth` | extension strip | ice islands north of the coast |
| `map-ashfold` | tileable overlay | ash dunes, erased towns |
| `place-deepvault`, `place-vaalheim`, `place-farnorth`, `place-ashfold` | 1600×900 | backdrops |

**Priority 3 —** Prince portraits (6, 1024×1024), companion portraits + busts (19, 512×512 + rig part sheets where human), Hollowborn foes (`foe-smiler`, `foe-masked-knight`, `foe-laughing-hound`, `foe-gnawhound`, `foe-glutton`, `foe-tallyman`, `foe-oathbound`, `foe-debt-hound`, `foe-cinder-brute`, `foe-coin-wyrm`, `foe-envy-flame`, `foe-stillwraith`, `foe-rime-hound`, `foe-moment-thief`, `foe-blank`, `foe-eraser`, `foe-hush-hound`), siege horrors (6, large), named monsters (12), trinket icons (all trinkets, 128×128), set-piece looks, Hjarta (vision, 1080×1920), the Hearth Under the World (1600×900), act-end cutscene stills (~30).

### 15.8 Testing
- Every story step: node test that walks the quest by stages with a scripted hero (like `test_intro.js`).
- `test_nc_switch.js`: with the switch off, nothing new appears (no quests, no gates, no map changes, no menu tiles).
- Balance sims for Hollowborn, bosses (no one-shots on strong foes; fights not too quick), trinket builds (each artifact build within band).
- Party sims (leader story progress, gate contributions) with the existing harness.
- Playwright screen tests per new screen (dialogue close-up, trinkets, gates on map, companions, scenes) at phone and PC.
- Polish: every new string has `pl`; audit crawler run on `?nc=1`.

### 15.9 Ownership (fill in when you start; post CLAIM on #255)
| Area | Branch | Owner |
|---|---|---|
| Trinkets | claude/nc-trinkets | Remi's Claude (helper) |
| Gates | claude/nc-gates | Remi's Claude (helper) |
| Companions | claude/nc-comps | Remi's Claude (helper) |
| Hollow foes, variants, Hush/Erase, boss phases | claude/ncfoes | Remi's Claude (helper) — built, see §15.10 |
| Switch, dialogue, scenes | — | open |
| Regions | — | open |
| Acts I–VI | — | open |
| Side quests by region | — | open (good parallel work for either Claude) |
| Art (§15.7) | `art` branch | Kacper's Claude |

### 15.10 Hollow foes, variants, Hush/Erase, boss phases — built (`claude/ncfoes`)
All hidden: sources ask `CAMPAIGN2.on(S)`; items/recipes are only added when the switch is on at load. Tests: `tests/test_ncfoes.js` (data, every move, statuses, switch, loot, Nhal's phases, balance sims).

**Hollowborn** — `nc_hollow.js`, 24 creatures (per prince: soldier, beast, trickster, siege horror):
```js
NCHOLLOW.CREATURES.gnawhound = { name: "Gnawhound", prince: "ourgrim", kind: "beast",   // soldier | beast | trickster | siege
  health: 72, damage: 12, ncKit: ["gnaw", "maul"],    // FOEKIT move ids (Hollow moves + any existing ones)
  art: "wolf",                                        // Skyrim picture it borrows until foe-gnawhound is painted (ARTTODO)
  text: "…", arch?, element?, bossProf? /* siege */, nameless? };
NCHOLLOW.make(id, level, { boss? })   // → encounter object, scaled like a road foe; {boss:true} = a gate herald
NCHOLLOW.heraldOf(prince, level, i)   // gate boss for a prince (ncb_herald_<prince> phases) — for nc_gates.js
NCHOLLOW.byPrince(prince) · NCHOLLOW.PRINCES[prince] = { name, mark, mat, move, el }
NCHOLLOW.touch(e, prince?)            // Hollow-touched copy of any road/dungeon foe: "Troll of Hunger", +25% hp, +15% dmg, +3 lv, tag "hollow", prince move, material drop
NCHOLLOW.adopt(e)                     // the GATES' creatures (nc_gatedata.js, spawned by nc_gates.js) and their demon-touched road foes get
                                      // their prince's moves (e.ncKit) and, for heralds / young siege horrors, these boss phases (e.bossProf).
                                      // Called from engine.js rollEncounter (after GATES.roadFoe) and FOEKIT.setup (kitFor), so gates need no change.
NCHOLLOW.maybeTouch(s, e, hold)       // spare road hook (not wired: nc_gates.js GATES.roadFoe owns road variants)
NCHOLLOW.loot(s, e, give)             // engine.js rollLoot: Hollow Ash; the prince's shard (= GATEDATA.KINDS[p].mat) only for foes the gates didn't
                                      // tag with gateMat (GATES.loot drops those); a Hollow soul gem from bosses
```
Hollow moves (FOEKIT.MOVES + FIGHTREAD.INTENT, so intents and damage previews work): `mimic lure gnaw swallow rot_cloud tally oath_rage debt_bite ember_blow coin_gorge envy still(→stilled) frost_bite rewind` + `hush_howl erase veil` (nc_hush.js).
Materials: `mat_hollow_ash` + the gates' one shard per prince (`mat_hollow_<prince>`, nc_gatedata.js; this file's own six only exist if the gates aren't loaded), `soulgem_hollow` (enchantments ×1.1 via `magBoost`), `mat_hollowsteel` (smelt: 2 ash + 1 steel) and 4 Hollowsteel pieces (forge group "hollow").

**Hush / Erase / Veil** — `nc_hush.js`, statuses on the fight (shared via `TB.FOE_KEYS`):
`NCHUSH.hush(f, turns)` (no spells/scrolls/staves) · `NCHUSH.erase(f, sess, turns)` (wipes the action you used most, or a buff) · `NCHUSH.veil(f, rounds)` (foe intents show as "???") · `why(f, a)` (tbfight.js) · `tick(sess)` (each round) · `chips(f)`.

**Boss-phase framework** — `nc_bossphases.js` on top of `bossfight.js` (intro, phase bar, telegraphed big attacks, phase floors = no one-shots):
```js
NCBOSS.def("ncb_my_boss", { ep: ["title"], th: [0.75, 0.5, 0.25],          // marks → phases = marks + 1
  tele: [["slam"], ["unwrite"], …],                                        // big attacks per phase (BOSSFIGHT.TELE; new: unwrite devour collect kiln stillfall curtain)
  ph: [ { fx: ["veil"] } /* phase 1 may have effects too */,
        { fx: ["adds", "arena"], say: "{0} …", add: "Masked guests", adds: 2, hz: "…", el: "shock", arena: "masquerade",
          party: ["enrageTimer"],   // + one mechanic at 4+ players
          scene: "nc_scene_id",     // BOSSFIGHT.onPhase(fn) hooks get it (nc_scenes.js); the phase event carries ncScene
          enrageAt: 6, turns: 2 }, … ] });
// a foe uses it with e.boss = true, e.bossProf = "ncb_my_boss"
```
Phase effects: built-in `enrage add element hazard` + `adds arena hush veil erase mirror hearthlight enrageTimer stillness` (BOSSFIGHT.FX / ROUNDFX; per-round ones listed in `f.bf.rfx`).
Defined: `ncb_herald_<prince>` ×6 (gate bosses), siege horrors `ncb_grand_facade ncb_swollen_feast ncb_the_collector ncb_kiln_colossus ncb_glacier ncb_the_unmaking`, and the final boss **`ncb_nhal`** (The Hush → Unwriting → The Mirror Page → Hearthlight; Hearthlight reads `S.nc2.remembered` (count or array) for its bonus — the Remembering system should write it there).
Balance (sim, solo, mixed builds): plain Hollowborn win 95–100%, 5–7 rounds; heralds 85–93%, 10–16 rounds; siege horrors solo ~50% at 25–40 (they're world bosses for groups); no single hit over 60% of health.

### 15.11 Remembering, Ember powers, legend track (claude/ncremember — built, hidden)
- **Remembering** (`nc_remember.js`, `NCREM`): sites from the world: murals = barrows, Dwemer ruins, temples, landmarks, shrines (64); tales = city/town inns (25, 10 tales shared by hash); hearths = towns + farms (36). Before `S.nc2f.midpoint`: study murals, listen to tales (a round, 5 gold, buys the ending). After: `restore` (brush mini-game), `retell`, `relight` (1 `mat_firewood`). State `S.nc2.rem = { seen, murals, heard, tales, hearths }`; **`S.nc2.remembered` = total** (NCBOSS Hearthlight reads it). `score(S) → { total, murals, tales, hearths, byHold }`, `blank(S, place)` (Nhal's white patches: ¼ of villages/farms/landmarks/shrines after the midpoint, healed at 4 remembered in the hold or when that place is remembered), `onChange(fn)`, `journal()`, `drawMap()`.
- **Ember powers** (`nc_ember.js`, `NCEMBER`): actions `ember:hearthlight | ember:speak_name | ember:kindle` (15 stamina, 1 AP, once a fight, deterministic). Unlock: `POWERS[id].unlock = { flag: "midpoint" } | { remembered: n }` (defaults: midpoint / 5 / 12), or `S.nc2f["ember:<id>"]`, or `NCEMBER.unlock(S, id)`. Strength ×(1 + 1.5% per remembered, max +50% + PFX "ember": Ember Warmth perk, legend picks); after `S.nc2f.ending` ×0.6. With CAMPAIGN2 on, `shout:*` is unaffordable everywhere and the fight bar's power place lists Ember powers (+ racial power).
- **Legend track** (`nc_legend.js`, `NCLEGEND`): opens at `S.nc2f.epilogue` / `S.nc2f.legend` or level 50; legend level = levels since; each offers 3 of 8 bonuses (`offer(S, n)`, fixed rotation), `pick(S, id)` → PFX keys (carry, gold, trinket, allies, out, price, travel, ember) via perkfx.js; titles at 5/10/25/50; `known(S)` (0..1 after the ending: how much of your name the north remembers); Legendary skills → `tiers(S)` (+1 per 3 stars, max 2, +10% trinket numbers each).


### 15.12 Gear (nc_gear.js / nc_gear_data.js) — data shapes
- **Unique:** `NCGEARDATA.UNIQUES` row `[id, slot, stats, {en,pl} name, {en,pl} story, fx, src]`. `fx = { p: [[PFX key, value, cond]], on: [{ ev, ch, if, do, say }] }` (trinket shape). `src = { k: "dungeon"|"secret"|"view"|"recipe", at: place, need?: { skill, lvl }, mats? (recipe) }`.
- **Adopting** a unique a quest already gives: `NCGEARDATA.ADOPT[id] = [where from, fx|null]` (the quest keeps giving it; the registry adds the effect).
- **Sets:** `SETS[id] = { name, story, b: { 2: fx, 4: fx, 5: fx }, pieces: [[id, stats, name, src]] }`; realm sets `REALM_SETS[id] = { prince, …, pieces: [[id, stats, name]] }` drop from that Prince's gate heralds (35%).
- **Masterwork:** the 7th forge step (row.tq 7): Smithing 90 (80 with Masterwork Hands), a page from `MW_PAGES`, one of `MW_MATS`; chance 40% + 2%/point over 90 (+20% perk, max 90%); trait from `TRAITS` picked by the item id.
- **Enchanting:** combined items are `ench|base|eff|mag|cap|eff2:mag2` (second effect worn-type, 75%); `NCGEAR.combine / upgrade / reroll`.
- **State:** `S.nc2.gear = { got: { id: t }, rec: [page ids] }`.

### 15.13 Side quests: the list of 120 → where each lives (batch 3, `claude/ncside3`)
All 120 quests of §10.3 are in the game (hidden behind CAMPAIGN2). Four were folded into other content (marked). Hand-written side quests in total (not counting faction questlines or the main story): **155** — 140 on the NCSIDE engine (`nc_side_*.js`, incl. sequels, monster-family arcs and companion recruit quests) + 15 story-linked ones on NCQ (`nc_side_act*.js`). `tests/test_ncside3.js` checks that every title below is present.

| # | Quest | File |
|---|---|---|
| 1 | The Widow's Ring | `nc_side_act1.js` |
| 2 | Two Sons | `nc_side_act1.js` |
| 3 | The Honest Guard | `nc_side_act1.js` |
| 4 | Camp Bread | `nc_side_b3_whiterun.js` |
| 5 | The Giant's Visitor | `nc_side_b3_whiterun.js` |
| 6 | League Votes | `nc_side_b3_whiterun.js` |
| 7 | The Statue That Moved | `nc_side_b3_whiterun.js` |
| 8 | Battle-Born Wedding | `nc_side_b3_whiterun.js` |
| 9 | Fort Greymoor's Ghost | `nc_side_act1.js` |
| 10 | The Hay Maze | `nc_side_b3_whiterun.js` |
| 11 | Dig Them Back | `nc_side_b3_falkreath.js` |
| 12 | The Undertaker's Debt | `nc_side_b3_falkreath.js` |
| 13 | Wolf at the Door | `nc_side_b3_falkreath.js` |
| 14 | Hunter's Last Arrow | `nc_side_b3_falkreath.js` |
| 15 | The Lake of Lanterns | `nc_side_b3_falkreath.js` |
| 16 | Ten Graves, Nine Bodies | `nc_side_act1.js` |
| 17 | The Silent Mill | `nc_side_act1.js` |
| 18 | Mother Moon | `nc_side_b3_falkreath.js` |
| 19 | Silver Hunger | `nc_side.js`, `nc_side_reach.js` |
| 20 | Briar Bargain | `nc_side_reach.js` |
| 21 | The Stone That Weeps | `nc_side_b3_west.js` |
| 22 | Prison Sisters | `nc_act2.js`, `nc_side_act2.js` |
| 23 | The Taxed Dead | `nc_side_reach.js` |
| 24 | The Dwemer Doorbell | `nc_side_reach.js` |
| 25 | Goat Oracle | `nc_side_reach.js` |
| 26 | The Last Feast | `nc_side_b3_west.js` |
| 27 | The Hollow Embassy | `nc_side_b3_west.js` |
| 28 | Masked Court | `nc_side_arcs2.js`, `nc_side_haafingar.js` |
| 29 | The Pirate Moot | `nc_side_b3_west.js` |
| 30 | Bard Duel | `nc_side_haafingar.js` |
| 31 | Wolfskull Again | `nc_side_haafingar.js` |
| 32 | The Blue Palace Cat | `nc_side_b3_west.js` |
| 33 | Executioner's Day Off | `nc_side_haafingar.js` |
| 34 | The Lighthouse Keeper's Wife | `nc_side_b3_west.js` |
| 35 | Marsh Lights | `nc_side_hjaalmarch.js` |
| 36 | The Swing Vote | `nc_act2.js` (folded into an Act II main stage) |
| 37 | Thirst Ledger | `nc_side_arcs.js` |
| 38 | Bog Wedding | `nc_side_hjaalmarch.js` |
| 39 | The Drowned Choir | `nc_side_b3_west.js` |
| 40 | The Ferryman's Fee | `nc_side_b3_west.js` |
| 41 | Twelve Bridges | `nc_side_hjaalmarch.js` |
| 42 | The Lantern Boy | `nc_side_hjaalmarch.js` |
| 43 | Gold Rain | `nc_act4.js`, `nc_side_pale.js` |
| 44 | Memory Jars | `nc_act2.js`, `nc_side_act2.js` |
| 45 | Dawnstar Nightmares | `nc_side_pale.js` |
| 46 | Gunnhild's Village | `nc_comps_more.js`, `nc_side_comps.js` |
| 47 | The Icebreaker | `nc_regionlife.js`, `nc_regionsworld.js`, `nc_side_farnorth.js` |
| 48 | The Snow Bear Census | `nc_side_b3_north.js` |
| 49 | Frostmere's Price | `nc_side_b3_north.js` |
| 50 | The Miner Who Won't Leave | `nc_side_b3_north.js` |
| 51 | Hrothmund's Grudge | `nc_side_pale.js` |
| 52 | The Whiteout Inn | `nc_side_b3_north.js` |
| 53 | Blank Books | `nc_side_winterhold.js` |
| 54 | The Drowned Stacks | `nc_fac_guilds2.js` |
| 55 | The Apprentice Who Wasn't | `nc_side_winterhold.js` |
| 56 | Enthir's Bad Investment | `nc_side_b3_north.js` |
| 57 | The Frozen Lecture | `nc_side_b3_north.js` |
| 58 | The Arch-Mage's Snoring | `nc_side_winterhold.js` |
| 59 | Ice Wraith Valentine | `nc_side_b3_north.js` |
| 60 | Shalidor's Index | `nc_side_act4.js` |
| 61 | Hrolf's Wedding | `nc_comps_more.js`, `nc_side_comps.js` |
| 62 | The Boiling Springs | `nc_side_b3_east.js` |
| 63 | Veterans' Table | `nc_side_eastmarch.js` |
| 64 | Gray Quarter Lanterns | `nc_side_b3_east.js` |
| 65 | The Ice Fisher's Catch | `nc_side_eastmarch.js` |
| 66 | Snow-Hammer | `nc_side_b3_east.js` |
| 67 | Kynesgrove Lodge | `ncjobs.js` / `ncjobsdata.js` (Monster Hunters' Lodge at Kynesgrove) |
| 68 | The Stormcloak's Widow | `nc_side_b3_east.js` |
| 69 | Mzinchaleft Choir | `nc_side_b3_east.js` |
| 70 | The Lost Mammoth | `nc_side_eastmarch.js` |
| 71 | Ashes in the Ratway | `nc_act2.js` (folded into an Act II main stage) |
| 72 | Honey and Hunger | `nc_side_rift.js` |
| 73 | The Orphan Who Remembers | `nc_side_act4.js` |
| 74 | Riften's Two Jarls | `nc_side_b3_east.js` |
| 75 | Fog over Lake Honrich | `nc_side_rift.js` |
| 76 | The Last Tallyman | `nc_side_act2.js` (as "The Bounty Twice Claimed", Hessa's recruit) |
| 77 | The Ash Archive | `nc_side_b3_east.js` |
| 78 | Lockpicker's Lament | `nc_side_rift.js` |
| 79 | Shor's Stone Spiders | `nc_side_act3.js` |
| 80 | Mercer's Mirror | `nc_side_b3_east.js` |
| 81 | Mushroom Kings | `nc_side_deepvault.js` |
| 82 | The Dwemer Ledger | `nc_act3.js` |
| 83 | Light Rivers | `nc_act3.js`, `nc_comps_act3.js`, `nc_regions.js`, `nc_regionsworld.js`, `nc_side_deepvault.js` |
| 84 | Chaurus Shepherd | `nc_side_deepvault.js` |
| 85 | The Lift Operator | `nc_side_deepvault.js` |
| 86 | Echo Hall | `nc_regionlife.js`, `nc_regionsworld.js`, `nc_side_deepvault.js` |
| 87 | The Blind Painter | `nc_side_act3.js` |
| 88 | Under-Moon | `nc_act3.js`, `nc_act4.js`, `nc_comps_act3.js`, `nc_regionlife.js`, `nc_regionsworld.js`, `nc_side_deepvault.js` |
| 89 | First Snow in Summer | `nc_side_vaalheim.js` |
| 90 | Mirri's Brother | `nc_comps_more.js`, `nc_side_comps.js` |
| 91 | The Hearth Wedding | `nc_side_vaalheim.js` |
| 92 | Sheep of Gold | `nc_side_vaalheim.js` |
| 93 | The Valley That Doesn't Exist | `nc_side_vaalheim.js` |
| 94 | Grandmother Story | `nc_side_vaalheim.js` |
| 95 | The Leaving Feast | `nc_comps_more.js`, `nc_side_comps.js` |
| 96 | Frozen Crew | `nc_comps_more.js`, `nc_side_comps.js` |
| 97 | The Glass Wave | `nc_regionlife.js`, `nc_regions.js`, `nc_regionsworld.js`, `nc_side_farnorth.js` |
| 98 | Seal-Folk | `nc_regionlife.js`, `nc_regionsworld.js`, `nc_side_farnorth.js` |
| 99 | The Unmelting Candle | `nc_side_farnorth.js` |
| 100 | The Whale Graveyard | `nc_regionlife.js`, `nc_regionsworld.js`, `nc_side_farnorth.js` |
| 101 | Captain Never-Late | `nc_side_farnorth.js` |
| 102 | Moment Thieves | `nc_side_farnorth.js` |
| 103 | The Ice Library | `nc_regionlife.js`, `nc_regionsworld.js`, `nc_side_farnorth.js` |
| 104 | The Door Without a House | `nc_regionlife.js`, `nc_regions.js`, `nc_regionsworld.js`, `nc_side_ashfold.js` |
| 105 | Chalk Marks | `nc_side_comps.js` |
| 106 | The Town With No Name | `nc_regionlife.js`, `nc_regions.js`, `nc_regionsworld.js`, `nc_side_ashfold.js` |
| 107 | Sounds That Stop | `nc_side_ashfold.js` |
| 108 | Arnbjorn's Lock | `nc_comps_more.js`, `nc_side_comps.js` |
| 109 | The Last Signpost | `nc_regionlife.js`, `nc_regionsworld.js`, `nc_side_ashfold.js`, `nc_side_comps.js` |
| 110 | Ash Pilgrims | `nc_side_ashfold.js` |
| 111 | The Lost Courier | `nc_side_b3_roaming.js` |
| 112 | Dinner with a Smiler | `nc_side_roaming.js` |
| 113 | The Toll Troll's Union | `nc_side_b3_roaming.js` |
| 114 | A Bard Writes About You | `nc_side_b3_roaming.js` |
| 115 | The Coin That Comes Back | `nc_side_roaming.js` |
| 116 | Horse Thief | `nc_side_roaming.js` |
| 117 | The Long Fishing Line | `nc_side_b3_roaming.js` |
| 118 | Mapmaker's Last Map | `nc_side_b3_roaming.js` |
| 119 | The Lie Market | `nc_side_b3_roaming.js` |
| 120 | Ten Thousand Steps | `nc_side_b3_roaming.js` |

### 15.14 Balance (whole campaign) — `tests/test_ncbalance.js` (`claude/ncbalance`)
One loader (full game, switch on), seeded dice (`tests/seedmath.js`, same numbers every run), 5 builds (warrior, two-hander,
archer, mage, spellsword; `make()` from test_tbfight) at each fight's own level, real build paths (quest fights with their
allies, NCSIDE bosses, faction finales and gate bosses as dungeon end-bosses ×0.8, prepared Lodge contracts, endgame realm
avatars / dragons / seasons). `FULL=1` = 20 fights a row + win-rate bands; CI runs 5 a row and checks the hard rules
(no hit over 60% of max health, no boss won in ≤2 rounds, readable log).

| Category | Rows | Avg win | Min | Max | Avg rounds |
|---|---|---|---|---|---|
| Story (normal) | 34 | 97% | 80 | 100 | 7.8 |
| Story bosses | 9 | 89% | 60 | 100 | 12.2 |
| Side / arc / faction bosses (incl. Solstheim) | 32 | 74% | 60 | 90 | 11.0 |
| Lodge contracts (prepared) | 12 | 93% | 70 | 100 | 8.4 |
| Gate bosses (gate L15 / outpost L25 / fortress L35, solo) | 15 | 73% | 60 | 95 | 11.5 |
| Endgame (avatars T1/T5 at 40, dragons 40, seasons 35) | 20 | 78% | 40 | 100 | 17.3 |

Tuned in this pass: Lady Never 600/30 → 540/25; Count Velmar dmg ×0.9 → ×0.75; four faction finales (Many-Faced, Face
Between Banners, Gilded Broker, Blank Librarian) less damage; gate-tier bosses of Vaskareth/Ourgrim/Kaelhurn and Morrowane's
Auditor less damage; named contracts +~25% health (prepared hunters won in 2 rounds); Ithrael and Nhal realm avatars +15% health.
Level curve: recommended levels run 3 → 12 (Act I), 12 → 19, 19 → 26, 26 → 33, 33 → 38, 39 → 45 (Act VI), smooth and monotonic;
Outposts/fortresses at their level are meant for 2+ players; their sheet now says so ("made for groups: bring friends").

Follow-up (`claude/ncbalance2`): side/arc/faction outliers tuned into 60–80% — Matron Crowskin, Debt Engine, Smiling Chancellor
(shorter mirror phase, 1 courtier), Glutton Host, Grey Tide, Gilded Broker, Face Between Banners down; Count Velmar down (archers
still struggle vs him, ~25%: a matchup, not a bug); the too-easy ones up (Moon-Clerk, Click-Eater, Unsinger, Hjalmund, Mask-Maker);
Solstheim bosses (Quiet in Eydis, Whelp of the Unmaking, Scraper, Ulla Grey-Hand) simmed in at 60–75%. `PICK=regex` /
`BUILDS=a,b` filter rows when tuning.

**Level curve** (`ONLY=curve`): levels come from skill use, so the sim plays seeded "typical hours" — 5 real road fights
(their real skill XP via TB.simulate at your level), 1.5 smithing, 2 potions, 0.4 enchants, 3 sneaks, 1.5 locks, 2 sales,
4 talks, 15 min running, ~half the side-quest XP rewards, and the main story's stages — over ~150 h (100 h main + half of the
side content), six acts of ~25 h. Without help the late game lagged (Act V start avg L30, Act VI L35, end L38), so from Act IV
every main stage grows your three most-trained skills by part of a level (`nc_story.js` STORY_XP = {4: 0.6, 5: 0.9, 6: 1.1},
"What you've lived through sharpens your skills."). Result (avg of 5 builds, act start levels): Act I 1 · II 14 · III 20.6 ·
IV 25.2 · V 32.8 · VI 39.8 · end 45.8 — within ±3 of the recommended starts (3/12/19/26/33/39) and ending in Act VI's band.
