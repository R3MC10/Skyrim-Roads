# Music list (for making the soundtrack in Suno)

The game picks music by **situation** (`game/musicdir.js`). Every situation is a **slot**. A slot plays the files named
`mus-<slot>-1.mp3`, `mus-<slot>-2.mp3` … (any number; they take turns, never one of the last two again). A slot with no
file yet falls back to the nearest slot that has one, so you can add pieces one at a time and the game picks them up.

**How to add a piece:** export from Suno → trim (see "Loop") → save as `game/mus-<slot>-<n>.mp3` → run
`python3 tools/sfxgen.py --list` (updates `game/audio.json`) → commit. Nothing else to change.

**Format for every file:** MP3, 44.1 kHz, stereo, 160–192 kbps (the Android build shrinks them by itself; the PC app keeps
full size). Loudness about **-16 LUFS** (fights and bosses about -15, stings -14), peaks under -1 dB. Start and end with a
20 ms fade so there is no click.

**Loop:** the game plays a whole file from start to end. Slots marked *loops* repeat the file (or the next piece) with no
pause, so cut those at a bar line and end on the home chord so the start follows on naturally. *Gap* slots are wandering
music: after each piece there are 25–90 seconds of quiet (only the world's own sounds) before the next one, so they can
have a real ending: let them breathe out to silence.

**Style for the whole game:** an original, cold northern sound: modal (Dorian, Aeolian, Phrygian), low string drones,
frame drums, low male choir humming open vowels (no words, no lyrics), solo instruments over them (wooden flute, bowed lyre,
hurdy-gurdy, nyckelharpa-like fiddle, low horn, harp, hand bells). Big and wide in the open, close and bare in caves.
Every Suno prompt below is instrumental-only. Keep "no vocals with lyrics" in mind: choir = wordless humming or "ah".

Existing files today: `title` (2), `town` (2), `explore` (4), `snow` (2), `dungeon` (2), `combat` (2), `boss` (2).

## Slots at a glance

| Slot (file) | When it plays | Falls back to | Kind | Length |
|---|---|---|---|---|
| `mus-title` | title screen | — | loops | 2:30–3:30 |
| `mus-explore` | the wilds by day, any region | — | gap | 2:30–4:00 |
| `mus-night` | the wilds after dark | region → explore | gap | 2:30–3:30 |
| `mus-snow` | while it snows; cold regions | explore | gap | 2:30–3:30 |
| `mus-ride` | on horseback by day | region → explore | gap | 2:00–3:00 |
| `mus-camp` | resting by your campfire | night → region → explore | gap | 2:00–3:00 |
| `mus-<region>` | the wilds of one region (12 below) | (snow) → explore | gap | 2:30–4:00 |
| `mus-town` | any town by day | — | gap | 2:00–3:00 |
| `mus-town-night` | any town after dark | town-<region> → town | gap | 2:00–3:00 |
| `mus-town-<region>` | towns of one region (12 below) | town | gap | 2:00–3:00 |
| `mus-inn` | inside an inn | town-<region> → town | loops | 2:30–3:30 |
| `mus-festival` | a town during a festival | town | loops | 2:00–3:00 |
| `mus-dungeon` | caves, crypts, ruins | — | gap | 3:00–4:00 |
| `mus-dungeon-deep` | old deep ruins, the Deepvault | dungeon | gap | 3:00–4:00 |
| `mus-dungeon-realm` | inside a demon gate's realm | dungeon | gap | 3:00–4:00 |
| `mus-combat` | an ordinary fight | — | loops | 1:30–2:30 |
| `mus-combat-raid` | a town under attack | combat | loops | 1:30–2:30 |
| `mus-boss` | a dungeon master or other boss | combat | loops | 2:00–3:00 |
| `mus-boss-dragon` | fighting a dragon | boss → combat | loops | 2:00–3:00 |
| `mus-story` | story scenes | the scene's mood | loops | 1:30–2:30 |
| `mus-story-dark` | grim story scenes | story | loops | 1:30–2:30 |
| `mus-story-hope` | hopeful story scenes | story | loops | 1:30–2:30 |
| `mus-sting-victory` | a fight is won | the victory sound | sting | 3–5 s |
| `mus-sting-defeat` | you're knocked down | the knock-down sound | sting | 4–6 s |
| `mus-sting-levelup` | level up | the level-up swell | sting | 4–6 s |
| `mus-sting-quest` | a quest completed | the fanfare sound | sting | 3–5 s |
| `mus-sting-discover` | a new place found | (none) | sting | 3–5 s |

Stings play over the music (which dips under them) and must **not** loop: a short phrase that rings out.

## The open world

### `mus-explore` (have 4)
Mood: wide, lonely, a little hopeful; the road ahead. Tempo 60–72 BPM, free and flowing. Instruments: low string drone,
warm cello line, wooden flute melody, soft frame drum every few bars, distant low choir hum. Gap.
Suno prompt: *instrumental, cinematic northern folk ambient, D dorian, slow 66 bpm, low cello drone, wooden flute melody, soft frame drum, distant wordless male choir humming, wide open landscape, cold wind, hopeful and lonely, gentle swells, no vocals*

### `mus-night` (new)
Mood: quiet, starry, a touch uneasy. 56–64 BPM. Instruments: harp or plucked lyre arpeggios, a single bowed fiddle note,
soft bells, very low drone. Sparse: lots of air. Gap.
Suno prompt: *instrumental, nocturnal northern ambient, A aeolian, 58 bpm, slow harp arpeggios, lone bowed fiddle, soft hand bells, deep string drone, starry cold night, calm but watchful, sparse and spacious, no vocals*

### `mus-snow` (have 2)
Mood: hush of falling snow, white and still. 54–62 BPM. Instruments: glassy celesta or bells, high soft strings, airy
flute, a drone like wind. Gap.
Suno prompt: *instrumental, wintry ambient score, E aeolian, 58 bpm, glassy bells, high sustained strings, breathy flute, soft wind-like drone, falling snow, white silence, delicate and cold, no drums, no vocals*

### `mus-ride` (new)
Mood: moving on, steady and proud. 84–96 BPM. Instruments: galloping low strings (spiccato), frame drums, hurdy-gurdy
melody, horn answer. Gap.
Suno prompt: *instrumental, northern folk travel theme, D dorian, 90 bpm, galloping spiccato low strings, frame drums, hurdy-gurdy melody answered by a low horn, riding across open plains, steady and proud, no vocals*

### `mus-camp` (new)
Mood: warm, tired, safe for one night. 60 BPM. Instruments: solo plucked lyre or nyckelharpa-like fiddle, soft hum,
crackle-friendly low end left empty. Gap.
Suno prompt: *instrumental, intimate campfire folk, G mixolydian, 60 bpm, solo plucked lyre, soft bowed fiddle, quiet wordless humming, warm and tired, resting under the stars, simple and gentle, no drums, no vocals*

### Regions (wilds): `mus-<region>`
All gap, 2:30–4:00, same palette as explore with a colour of their own. Until a region has a file it plays `explore`
(cold regions play `snow` first).

| Slot | The land | Colour | Suno prompt |
|---|---|---|---|
| `mus-tundra` | open grass plains, big sky | broad, golden, horn calls | *instrumental, northern plains theme, D dorian, 70 bpm, broad strings, distant horn calls, frame drum, wooden flute, golden grass under a big sky, hopeful, no vocals* |
| `mus-pineforest` | dark pine woods, lakes | mossy, mysterious, close | *instrumental, misty pine forest score, A aeolian, 62 bpm, low clarinet, plucked harp, soft frame drum, rustling textures, mossy and mysterious, no vocals* |
| `mus-snowfield` | high snowy wastes | stark, icy, thin | *instrumental, frozen highland ambient, E phrygian, 54 bpm, thin high strings, icy bells, deep drone, stark and empty, no vocals* |
| `mus-marsh` | fog, bogs, still water | murky, slow, uneasy | *instrumental, foggy marsh ambient, C aeolian, 56 bpm, low bowed bass, muted bells, breathy flute, murky and uneasy, still water, no vocals* |
| `mus-reach` | red rock canyons, cliffs | tense, tribal, rugged | *instrumental, rugged canyon theme, D phrygian, 76 bpm, deep tom drums, bowed lyre, low horn, rocky cliffs and red stone, tense and wild, no vocals* |
| `mus-rift` | autumn birch forests | golden, gentle, wistful | *instrumental, autumn forest folk, G dorian, 68 bpm, harp, nyckelharpa-like fiddle, soft flute, falling golden leaves, wistful and warm, no vocals* |
| `mus-hotsprings` | volcanic springs, steam | warm haze, strange | *instrumental, volcanic hot springs ambient, B dorian, 60 bpm, warm drone, bowed metal, soft hand drums, steam and sulphur haze, strange and calm, no vocals* |
| `mus-coast` | cliffs over a cold sea | salt, wind, longing | *instrumental, cold sea coast theme, A dorian, 64 bpm, swelling strings like waves, low whistle, harp, wind, longing, no vocals* |
| `mus-ashlands` | ash-covered island | dusty, alien, sorrowful | *instrumental, ash-covered island ambient, F# phrygian, 56 bpm, dusty low strings, gritty drone, sparse bells, sorrowful and alien, no vocals* |
| `mus-farnorth` | the frozen far north | vast, brutal, glacial | *instrumental, glacial far-north theme, D aeolian, 52 bpm, huge low drones, deep wordless male choir hum, ice bells, vast and brutal cold, no vocals* |
| `mus-ashfold` | burnt land, embers | smouldering, grim | *instrumental, burnt wasteland score, C phrygian, 58 bpm, smouldering low brass, crackling textures, slow war drum, grim and smoky, no vocals* |
| `mus-deepvault` | the deep valleys and vaults | hollow, ancient, echoing | *instrumental, ancient underground valley ambient, E phrygian, 54 bpm, hollow echoing drones, metallic chimes, distant slow drum, ancient and vast, no vocals* |

## Towns and inns

### `mus-town` (have 2)
Mood: busy but homely, stone and timber. 80–92 BPM. Instruments: lute or lyre, fiddle, light frame drum, flute. Gap.
Suno prompt: *instrumental, medieval northern town theme, G mixolydian, 86 bpm, lute, fiddle, light frame drum, wooden flute, stone streets and timber halls, busy and homely, no vocals*

### `mus-town-night` (new)
Mood: shutters closed, lamplight, quiet streets. 66 BPM. Instruments: solo lute, soft fiddle drone, low hum. Gap.
Suno prompt: *instrumental, quiet medieval town at night, A dorian, 66 bpm, solo lute, soft fiddle drone, faint wordless hum, lamplight and empty streets, calm, no vocals*

### Towns by region: `mus-town-<region>`
Gap, 2:00–3:00. Same instruments as `mus-town`, coloured like the region. Prompt pattern:
*instrumental, medieval northern town theme, &lt;region colour from the table above&gt;, 84 bpm, lute, fiddle, frame drum, flute, no vocals*

| Slot | Colour |
|---|---|
| `mus-town-tundra` | the big market town on the plains: bright, proud |
| `mus-town-pineforest` | a woodland town by a lake: quiet, a little sad |
| `mus-town-snowfield` | a hard mining / college town in the snow: cold, stubborn |
| `mus-town-marsh` | a fog-bound fishing town: damp, slow |
| `mus-town-reach` | a city carved into rock: tense, stern |
| `mus-town-rift` | a rich lakeside town in autumn: sly, golden |
| `mus-town-hotsprings` | an old grey fortress town: heavy, proud |
| `mus-town-coast` | the royal port on the cliffs: stately, salty |
| `mus-town-ashlands` | a dusty island harbour: weary, foreign |
| `mus-town-farnorth` | a last outpost in the ice: few people, hard wind |
| `mus-town-ashfold` | a town rebuilding from ash: grim but stubborn hope |
| `mus-town-deepvault` | a settlement under stone: echoing, lantern-lit |

### `mus-inn` (new, loops)
Mood: warm, merry, a bit rowdy. 100–112 BPM. Instruments: hand drum, fiddle and lyre jig, tin whistle, stomping, clapping
(no singing). Loops.
Suno prompt: *instrumental, lively tavern folk jig, D mixolydian, 108 bpm, fiddle and lyre, tin whistle, hand drum, foot stomps and claps, warm hearth, merry and rowdy, no vocals*

### `mus-festival` (new, loops)
Mood: celebration in the square, banners, dancing. 116–124 BPM. Instruments: bagpipe-like drone, hurdy-gurdy, big frame
drums, fiddles. Loops.
Suno prompt: *instrumental, northern festival dance, G mixolydian, 120 bpm, droning pipes, hurdy-gurdy, big frame drums, fiddles, crowd energy, dancing in the town square, joyful, no vocals*

## Underground

### `mus-dungeon` (have 2)
Mood: dark, dripping, something waiting. 50–60 BPM. Instruments: low bowed bass, scraped metal, distant deep drum, very
quiet choir breath. Gap.
Suno prompt: *instrumental, dark dungeon ambient, D phrygian, 52 bpm, low bowed bass, scraped metal, distant deep drum, faint wordless choir breath, dripping cave, dread, sparse, no vocals*

### `mus-dungeon-deep` (new)
Mood: ancient machine halls, brass and steam, vast. 56 BPM. Instruments: low brass drones, metallic pulses, ticking,
echoing chimes. Gap.
Suno prompt: *instrumental, ancient underground machine halls, E phrygian, 56 bpm, low brass drones, slow metallic pulses, ticking clockwork, echoing chimes, vast and cold, no vocals*

### `mus-dungeon-realm` (new)
Mood: another world, wrong and burning. 60 BPM, uneven. Instruments: reversed swells, dissonant strings, deep throat-like
drones, scattered war drums. Gap.
Suno prompt: *instrumental, otherworldly demon realm ambient, C locrian, 60 bpm, reversed swells, dissonant clustered strings, deep growling drones, scattered war drums, burning and unreal, no vocals*

## Fights

### `mus-combat` (have 2, loops)
Mood: urgent, driving, not frantic. 120–132 BPM. Instruments: war drums, ostinato low strings, horn stabs, choir "ah"
on the peaks. Loops.
Suno prompt: *instrumental, epic northern battle music, D aeolian, 126 bpm, pounding war drums, driving low string ostinato, horn stabs, wordless male choir on the peaks, urgent and fierce, no vocals with lyrics*

### `mus-combat-raid` (new, loops)
Mood: the town is burning, alarm bells. 132 BPM. Instruments: as combat plus alarm bells and brass. Loops.
Suno prompt: *instrumental, battle for a burning town, D phrygian, 132 bpm, alarm bells, war drums, frantic strings, brass calls, chaos and courage, no vocals*

### `mus-boss` (have 2, loops)
Mood: a champion's duel, heavy and grand. 110–120 BPM. Instruments: full choir (wordless), taiko-like drums, low brass,
pipe-organ-like pads. Loops.
Suno prompt: *instrumental, epic boss battle, C phrygian, 116 bpm, massive taiko-style drums, wordless full choir, low brass, organ-like pads, heavy and grand duel, no vocals with lyrics*

### `mus-boss-dragon` (new, loops)
Mood: a dragon overhead: awe and terror. 120 BPM. Instruments: huge drums, soaring brass, roaring low choir, timpani rolls.
Loops.
Suno prompt: *instrumental, dragon battle theme, D aeolian, 120 bpm, huge war drums, timpani rolls, soaring brass, roaring deep wordless choir, awe and terror, sky full of fire, no vocals with lyrics*

## Story scenes

### `mus-story` (new, loops)
Mood: storytelling, a page turning, gentle weight. 64 BPM. Instruments: harp, strings, low flute, soft choir. Loops.
Suno prompt: *instrumental, storytelling theme, A dorian, 64 bpm, harp, warm strings, low flute, soft wordless choir, an old tale being told, gentle and solemn, no vocals*

### `mus-story-dark` (new, loops)
Mood: loss, threat, cold truth. 58 BPM. Instruments: low strings, tolling bell, breathing choir. Loops.
Suno prompt: *instrumental, dark story theme, D phrygian, 58 bpm, low strings, tolling bell, breathing wordless choir, cold dread and loss, no vocals*

### `mus-story-hope` (new, loops)
Mood: dawn after a long night. 70 BPM. Instruments: rising strings, horn, bells, choir swell. Loops.
Suno prompt: *instrumental, hopeful dawn theme, G mixolydian, 70 bpm, rising strings, warm horn, bells, swelling wordless choir, light after a long night, no vocals*

## Title

### `mus-title` (have 2, loops)
Mood: the main theme: the cold north, a long road, a legend starting. 72–84 BPM. Instruments: low male choir hum, war
drums building, horn melody, strings. Loops.
Suno prompt: *instrumental, epic main title theme, D aeolian, 78 bpm, deep wordless male choir humming, building war drums, noble horn melody, sweeping strings, cold north and a legend beginning, no vocals with lyrics*

## Stings (short, no loop)

| File | Length | Suno prompt |
|---|---|---|
| `mus-sting-victory` | 3–5 s | *instrumental short victory sting, D major, brass fanfare and drum hit, rings out, 4 seconds, no vocals* |
| `mus-sting-defeat` | 4–6 s | *instrumental short defeat sting, D minor, low strings falling, soft drum, fading breath, 5 seconds, no vocals* |
| `mus-sting-levelup` | 4–6 s | *instrumental short triumphant swell, D major, wordless choir and strings swelling into bells, 5 seconds, no vocals* |
| `mus-sting-quest` | 3–5 s | *instrumental short quest complete fanfare, G major, horns and frame drum, proud, 4 seconds, no vocals* |
| `mus-sting-discover` | 3–5 s | *instrumental short discovery motif, A dorian, harp run and soft horn, wonder, 4 seconds, no vocals* |

Suno often makes 2-minute songs even for stings: generate, then cut the first strong phrase with its ring-out.
