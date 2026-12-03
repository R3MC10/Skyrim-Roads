/* nc_gear_data.js: data for the new campaign's gear (nc_gear.js reads it). [OURS, new campaign, HIDDEN]
   CAMPAIGN2.md §13.2 (named uniques, regional set pieces), §13.4 (smithing), §13.5 (enchanting).
   Everything here only joins the game when CAMPAIGN2 is on (nc_gear.js install()).

   UNIQUE row: [id, slot, stats, {en,pl} name, {en,pl} story, fx, src]
     stats: the item's numbers (weapon: hands/skill/damage/weight/value · armour: type/armor/weight/value · jewel: weight/value)
     fx: { p: [[PFX key, value, cond]], on: [{ ev, ch, if, do, say }] }   (same shape as trinkets: TRINKETS.define)
     src: where it is found:
       { k: "dungeon", at: place }            the end of that dungeon (first clear after the campaign starts, once)
       { k: "secret",  at: place, need? }     a hidden spot: arriving there finds it (need: { skill, lvl } to reach it)
       { k: "view",    at: place }            a viewpoint (nc_regionlife.js VIEWS): the wow moment leaves it behind
       { k: "recipe",  at: place, mats }      a rare recipe page found there (like "secret"), then forged from mats
   Existing uniques that quests, bosses and sagas already hand out are ADOPTED (ADOPT below): same item, the registry
   just adds its unique effect and records where it comes from. */
const NCGEARDATA = (() => {
  const B = (en, pl) => ({ en, pl });
  const W1 = (skill, damage, weight, value, x = {}) => ({ slot: "weapon", hands: 1, skill, damage, weight, value, ...x });
  const W2 = (skill, damage, weight, value, x = {}) => ({ slot: "weapon", hands: 2, skill, damage, weight, value, ...x });
  const A = (slot, type, armor, weight, value) => ({ slot, type, armor, weight, value });
  const J = (slot, value) => ({ slot, weight: 0.25, value });
  const HOL = { tag: ["hollow"] };

  // ------------------------------------------------------------------ 36 new standalone uniques
  const UNIQUES = [
    ["ncu_ferrymans_oar", "weapon", W2("Two-Handed", 17, 18, 900), B("The Ferryman's Oar", "Wiosło Przewoźnika"),
      B("A drowned ferryman rowed the dead across the White River for a coin each. Nobody paid him for the last trip.", "Utopiony przewoźnik przewoził zmarłych przez Białą Rzekę za monetę od głowy. Za ostatni kurs nikt mu nie zapłacił."),
      { p: [["gold", 0.08, {}]], on: [{ ev: "kill", do: { sp: 15 }, say: "the oar takes its fare" }] }, { k: "secret", at: "Brinewater Grotto" }],
    ["ncu_candlewick_dagger", "weapon", W1("One-Handed", 8, 3, 750), B("Candlewick", "Knot"),
      B("A thief's dagger with a wick for a grip. It was lit once, at a wake, and never quite went out.", "Sztylet złodzieja z knotem zamiast rękojeści. Zapalono go raz, na stypie, i nigdy całkiem nie zgasł."),
      { p: [["crit", 0.05, {}], ["hide", 1, {}]], on: [{ ev: "hit", if: { sneak: 1 }, do: { dmgPct: 0.25 }, say: "the wick flares" }] }, { k: "dungeon", at: "Swindler's Den" }],
    ["ncu_grandmothers_ladle", "weapon", W1("One-Handed", 9, 6, 600, { type: "mace" }), B("Grandmother Hild's Ladle", "Chochla babci Hild"),
      B("She fed eleven children and fought off one troll with it. The troll came back for soup.", "Wykarmiła nią jedenaścioro dzieci i przegoniła jednego trolla. Troll wrócił potem na zupę."),
      { p: [["regensp", 0.1, {}]], on: [{ ev: "kill", do: { healPct: 0.06 }, say: "something smells like home" }] }, { k: "secret", at: "Heartwood Mill" }],
    ["ncu_quiet_bell", "amulet", J("amulet", 1400), B("The Bell That Doesn't Ring", "Dzwonek, który nie dzwoni"),
      B("Taken from a shrine where the Hush first came through. Its clapper is missing. It still tries.", "Zabrany z kapliczki, przez którą pierwszy raz przeszła Cisza. Nie ma serca. Wciąż próbuje dzwonić."),
      { p: [["statusshort", 1, {}]], on: [{ ev: "intent", ch: 0.12, if: HOL, do: { stagger: true }, say: "the bell almost rings" }] }, { k: "secret", at: "Shrine of Talos" }],
    ["ncu_iron_wedding_ring", "ring", J("ring", 900), B("Iron Wedding Ring", "Żelazna obrączka"),
      B("A smith made two. He kept his. She took hers to war and came back. He didn't.", "Kowal wykuł dwie. Swoją zatrzymał. Ona zabrała swoją na wojnę i wróciła. On nie."),
      { p: [["in", -0.06, { hpBelow: 40 }]], on: [{ ev: "block", do: { guard: 0.12 } }] }, { k: "dungeon", at: "Pinewatch" }],
    ["ncu_wolf_mothers_hood", "head", A("head", "light", 16, 2, 800), B("Wolf-Mother's Hood", "Kaptur Wilczej Matki"),
      B("Sewn from a she-wolf who raised an orphan in Falkreath woods. The orphan grew up and wore her.", "Uszyty z wilczycy, która wychowała sierotę w lasach Falkret. Sierota dorosła i ją nosi."),
      { p: [["dodge", 0.04, {}], ["travel", 0.04, {}]], on: [{ ev: "turn", ch: 0.15, if: { hpBelow: 50 }, do: { sp: 15 }, say: "you hear a howl" }] }, { k: "secret", at: "Bleakwind Basin" }],
    ["ncu_sunken_crown_helm", "head", A("head", "heavy", 22, 6, 1300), B("Helm of the Sunken King", "Hełm Zatopionego Króla"),
      B("A king drowned himself rather than give up his crown. The crown rusted. The helm under it didn't.", "Król utopił się, byle nie oddać korony. Korona zardzewiała. Hełm pod nią nie."),
      { p: [["in", -0.08, {}]], on: [{ ev: "turn", ch: 0.2, do: { guard: 0.1 }, say: "salt water steadies you" }] }, { k: "dungeon", at: "Broken Oar Grotto" }],
    ["ncu_ledger_gloves", "hands", A("hands", "light", 9, 1, 850), B("Tallyman's Gloves", "Rękawice Rachmistrza"),
      B("A tax collector who never forgot a debt. The gloves still count every coin that passes through them.", "Poborca, który nigdy nie zapomniał długu. Rękawice wciąż liczą każdą monetę, która przez nie przechodzi."),
      { p: [["price", 0.08, {}], ["gold", 0.1, {}]] }, { k: "secret", at: "The Midden" }],
    ["ncu_bonfire_boots", "feet", A("feet", "light", 9, 2, 700), B("Bonfire Walkers", "Ogniskowe trzewiki"),
      B("Worn by the fire-dancers of Midyear. They've walked over coals for so long they forgot how to be cold.", "Noszone przez tancerzy ognia w Środek Lata. Tak długo chodziły po węglach, że zapomniały, czym jest zimno."),
      { p: [["travel", 0.06, {}], ["in", -0.12, { foeEl: "frost" }]] }, { k: "secret", at: "Secunda's Kiss" }],
    ["ncu_hollowpiercer", "weapon", W2("Archery", 14, 9, 1500), B("Hollowpiercer", "Przebijacz Pustki"),
      B("Strung with a Warden's last bowstring. It hums when something from the Hollow is near.", "Naciągnięty ostatnią cięciwą Strażnika. Brzęczy, gdy w pobliżu jest coś z Pustki."),
      { p: [["out", 0.15, HOL]], on: [{ ev: "hit", ch: 0.2, if: HOL, do: { stagger: true }, say: "the string sings" }] }, { k: "dungeon", at: "Hag Rock Redoubt" }],
    ["ncu_kinslayer_axe", "weapon", W1("One-Handed", 11, 13, 1100, { type: "axe" }), B("Brother's Last Axe", "Ostatni topór brata"),
      B("Two brothers, one axe, one argument. Only the axe came home. It hits harder when you're the last one standing.", "Dwóch braci, jeden topór, jedna kłótnia. Do domu wrócił tylko topór. Bije mocniej, gdy zostajesz sam."),
      { p: [["out", 0.12, { hpBelow: 35 }]], on: [{ ev: "hit", ch: 0.2, do: { bleed: 4 } }] }, { k: "dungeon", at: "Wolfskull Cave" }],
    ["ncu_glass_choir_staff", "weapon", W2("Destruction", 10, 8, 1600, { staff: true }), B("Staff of the Glass Choir", "Kostur Szklanego Chóru"),
      B("Seven mages sang a storm into this staff. Six of them still hum along when it's used.", "Siedmiu magów wśpiewało burzę w ten kostur. Sześciu wciąż nuci do wtóru, gdy się go używa."),
      { p: [["out", 0.08, { school: "Destruction" }]], on: [{ ev: "cast", if: { school: "Destruction" }, ch: 0.3, do: { mp: 10 }, say: "the choir hums" }] }, { k: "dungeon", at: "Saarthal" }],
    ["ncu_thornwife_cloak", "cloak", { slot: "cloak", type: "cloth", armor: 0, weight: 1, value: 650 }, B("The Thornwife's Shawl", "Szal Cierniowej Żony"),
      B("A hagraven's wedding shawl. She married a bandit chief. He didn't last the week, the shawl did.", "Ślubny szal kruczycy. Wyszła za herszta bandytów. On nie przetrwał tygodnia, szal tak."),
      { on: [{ ev: "block", ch: 0.3, do: { bleed: 3 }, say: "thorns bite back" }], p: [["in", -0.05, { venom: 1 }]] }, { k: "secret", at: "Bloodlet Throne" }],
    ["ncu_lantern_shield", "shield", A("shield", "heavy", 26, 13, 1200), B("Lamplighter's Bulwark", "Puklerz Latarnika"),
      B("A town's lamplighter carried it on her rounds the winter the hearths went cold. Every house she passed stayed lit.", "Miejska latarniczka nosiła go podczas obchodów tej zimy, gdy ogniska stygły. Każdy mijany dom zostawał oświetlony."),
      { p: [["block", 0.08, {}]], on: [{ ev: "block", do: { healPct: 0.03 }, say: "warm light" }] }, { k: "dungeon", at: "Shroud Hearth Barrow" }],
    ["ncu_morning_after", "weapon", W1("One-Handed", 10, 12, 700, { type: "mace" }), B("The Morning After", "Poranek po"),
      B("Won in a drinking contest at the Bannered Mare. Nobody remembers who won. The mace remembers everything.", "Wygrana w zawodach w piciu w Gospodzie pod Malowaną Klaczą. Nikt nie pamięta, kto wygrał. Buzdygan pamięta wszystko."),
      { on: [{ ev: "hit", ch: 0.25, do: { stagger: true }, say: "they see two of you" }] }, { k: "secret", at: "Halted Stream Camp" }],
    ["ncu_bard_killer_lute", "weapon", W1("One-Handed", 7, 5, 800), B("The Last Verse", "Ostatnia zwrotka"),
      B("A lute with a blade in its neck. Its owner hated bad singing. He was a very bad singer.", "Lutnia z ostrzem w gryfie. Jej właściciel nienawidził złego śpiewu. Sam śpiewał fatalnie."),
      { p: [["enctalk", 0.1, {}]], on: [{ ev: "hit", ch: 0.15, do: { sp: 10 }, say: "a sour note" }] }, { k: "dungeon", at: "Dead Men's Respite" }],
    ["ncu_salt_eater", "weapon", W2("Two-Handed", 19, 22, 1400), B("Salt-Eater", "Solożerca"),
      B("A whaler's flensing blade from the Far-North. Every whale it cut is a name scratched along the spine.", "Tasak wielorybnika z Dalekiej Północy. Każdy rozcięty wieloryb to imię wydrapane wzdłuż grzbietu."),
      { p: [["out", 0.1, { big: 1 }]], on: [{ ev: "kill", do: { healPct: 0.05 } }] }, { k: "dungeon", at: "The Whale Graveyard" }],
    ["ncu_rime_heart", "amulet", J("amulet", 1500), B("Rime-Heart", "Szronowe Serce"),
      B("A heart of ice carved by the Seal-Folk for a widow who wanted to stop missing someone. It didn't work. It helped.", "Serce z lodu wyrzeźbione przez Ludzi Fok dla wdowy, która chciała przestać tęsknić. Nie zadziałało. Pomogło."),
      { p: [["in", -0.12, { foeEl: "frost" }], ["regenmp", 0.1, {}]] }, { k: "secret", at: "Seal-Folk Village" }],
    ["ncu_glowcap_crown", "head", A("head", "light", 15, 1, 1100), B("Crown of the Mushroom King", "Korona Grzybowego Króla"),
      B("A Falmer king grew his own crown. It still grows, slowly, a little brighter every year.", "Król Falmerów wyhodował sobie koronę. Wciąż rośnie, powoli, co roku trochę jaśniej."),
      { p: [["out", 0.06, { dark: 1 }], ["gyield", 0.2, {}]] }, { k: "dungeon", at: "The Painted Hollow" }],
    ["ncu_underlight_lantern", "weapon", W1("One-Handed", 6, 3, 1000, { type: "mace" }), B("Underlight", "Podświatło"),
      B("A Dwemer lantern on a chain, built to scare off something the Dwemer never named. You swing it. It still scares things.", "Krasnoludzka latarnia na łańcuchu, zbudowana, by odstraszać coś, czego Dwemerowie nigdy nie nazwali. Wymachujesz nią. Wciąż straszy."),
      { on: [{ ev: "hit", ch: 0.2, if: { dark: 1 }, do: { stagger: true }, say: "light floods the dark" }, { ev: "turn", ch: 0.1, do: { mp: 8 } }] }, { k: "view", at: "First Sight" }],
    ["ncu_stillwater_bow", "weapon", W2("Archery", 15, 10, 1600), B("Stillwater", "Stojąca Woda"),
      B("Carved from the mast of the ship caught in the Glass Wave. Arrows fired from it seem to wait before they land.", "Wyrzeźbiony z masztu statku uwięzionego w Szklanej Fali. Strzały z niego jakby czekały, zanim trafią."),
      { p: [["tbinit", 2, {}]], on: [{ ev: "turn", ch: 0.12, do: { ap: 1 }, say: "the moment holds" }] }, { k: "view", at: "The Glass Wave" }],
    ["ncu_valley_scythe", "weapon", W2("Two-Handed", 16, 15, 900), B("The Harvester's Promise", "Obietnica Żniwiarza"),
      B("Vaalheim's oldest scythe. It has reaped forty harvests and never once a person. Today it might.", "Najstarsza kosa Vaalheim. Zebrała czterdzieści żniw i ani razu człowieka. Dziś może się to zmienić."),
      { p: [["gyield", 0.25, {}]], on: [{ ev: "area", do: { dmg: 5 }, say: "a wide swing" }] }, { k: "view", at: "The Hidden Pass" }],
    ["ncu_white_page", "amulet", J("amulet", 1800), B("The Blank Page", "Pusta Karta"),
      B("A page torn from a book that was erased. Read it long enough and you almost remember what it said.", "Kartka wyrwana z wymazanej księgi. Czytaj ją dość długo, a prawie przypomnisz sobie, co na niej było."),
      { p: [["statusshort", 1, {}], ["regenmp", 0.15, {}]], on: [{ ev: "cast", ch: 0.15, do: { mp: 12 } }] }, { k: "view", at: "The White Horizon" }],
    ["ncu_ashwalkers_staff", "weapon", W2("Destruction", 9, 7, 1300, { staff: true }), B("Signpost Staff", "Kostur z drogowskazu"),
      B("Cut from the Last Signpost by someone who wanted to be sure nobody would follow. It still points the way out.", "Wycięty z Ostatniego Drogowskazu przez kogoś, kto chciał mieć pewność, że nikt za nim nie pójdzie. Wciąż wskazuje drogę wyjścia."),
      { p: [["travel", 0.08, {}], ["dodge", 0.03, {}]], on: [{ ev: "cast", ch: 0.2, do: { guard: 0.08 } }] }, { k: "secret", at: "The Last Signpost" }],
    ["ncu_doorknocker", "weapon", W2("Two-Handed", 18, 24, 1100, { type: "hammer" }), B("The Doorknocker", "Kołatka"),
      B("Found in front of the Door Without a House. Whoever owned it kept knocking. Something kept not answering.", "Znaleziony przed Drzwiami bez Domu. Ktokolwiek był właścicielem, pukał bez przerwy. Coś bez przerwy nie otwierało."),
      { on: [{ ev: "hit", if: { power: 1 }, do: { stagger: true }, say: "knock, knock" }] }, { k: "secret", at: "The Door Without a House", need: { skill: "Two-Handed", lvl: 40 } }],
    ["ncu_mournful_mail", "chest", A("chest", "heavy", 36, 30, 1500), B("Mourner's Mail", "Kolczuga Żałobnika"),
      B("Every link was a ring once, given at a funeral in the Hollow's first winter. It is heavy with goodbyes.", "Każde ogniwo było kiedyś pierścieniem, oddanym na pogrzebie pierwszej zimy Pustki. Ciężka od pożegnań."),
      { p: [["in", -0.08, HOL]], on: [{ ev: "turn", ch: 0.15, if: { hpBelow: 40 }, do: { healPct: 0.05 }, say: "the dead hold you up" }] }, { k: "dungeon", at: "Ragnvald" }],
    ["ncu_smilers_knife", "weapon", W1("One-Handed", 7, 2, 1200), B("A Smiler's Butter Knife", "Nóż do masła Uśmiechacza"),
      B("Taken off a Smiler who'd been pretending to be a baker for six years. The bread was very good.", "Zabrany Uśmiechaczowi, który sześć lat udawał piekarza. Chleb był bardzo dobry."),
      { p: [["crit", 0.06, {}]], on: [{ ev: "hit", if: { first: 1 }, do: { dmgPct: 0.4 }, say: "a friendly face, a sharp edge" }] }, { k: "secret", at: "Riverwood", need: { skill: "Sneak", lvl: 35 } }],
    ["ncu_stone_mothers_belt", "ring", J("ring", 1100), B("Stone-Mother's Ring", "Pierścień Kamiennej Matki"),
      B("A giant's toe-ring, polished by four hundred years of walking. It fits a human hand like a bracer.", "Pierścień z palca u stopy olbrzymki, wypolerowany czterystoma latami marszu. Na ludzkiej dłoni leży jak karwasz."),
      { p: [["carry", 40, {}], ["in", -0.04, {}]] }, { k: "secret", at: "Bonestrewn Crest", need: { skill: "Heavy Armor", lvl: 30 } }],
    ["ncu_last_letter", "amulet", J("amulet", 700), B("The Undelivered Letter", "Niedoręczony list"),
      B("A courier died with it in his satchel. It's addressed to you. The handwriting is yours.", "Kurier zginął z tym listem w torbie. Jest zaadresowany do ciebie. Pismo jest twoje."),
      { p: [["travel", 0.05, {}], ["enctalk", 0.06, {}]] }, { k: "dungeon", at: "Lost Echo Cave" }],
    ["ncu_huntmasters_horn", "amulet", J("amulet", 1000), B("Huntmaster's Horn", "Róg Łowczego"),
      B("Blown once, it calls the hunt. Blown twice, it calls the hunter. Nobody has blown it three times.", "Zadęty raz, wzywa łowy. Dwa razy, wzywa łowcę. Nikt nie zadął w niego trzy razy."),
      { p: [["out", 0.08, { tag: ["beast"] }], ["hide", 1, {}]] }, { k: "secret", at: "Sleeping Tree Camp" }],
    ["ncu_drowned_choir_robe", "chest", A("chest", "cloth", 0, 2, 1400), B("Robe of the Drowned Choir", "Szata Utopionego Chóru"),
      B("A choir that kept singing as the boat went down. The robe is still damp. The song isn't finished.", "Chór, który śpiewał, gdy łódź szła na dno. Szata wciąż jest wilgotna. Pieśń wciąż nieskończona."),
      { p: [["regenmp", 0.25, {}]], on: [{ ev: "cast", ch: 0.15, do: { healPct: 0.03 }, say: "a far-off hymn" }] }, { k: "dungeon", at: "Volskygge" }],
    // ---- 6 craftable from rare recipe pages
    ["ncu_hearthforged_blade", "weapon", W1("One-Handed", 13, 11, 1500), B("Hearthforged Blade", "Ostrze z Paleniska"),
      B("Forged in a hearth that was never let go out, not in a hundred winters. It stays warm in your hand.", "Wykute w palenisku, którego nie pozwolono wygasić przez sto zim. W dłoni pozostaje ciepłe."),
      { p: [["out", 0.08, HOL]], on: [{ ev: "hit", ch: 0.15, do: { healPct: 0.03 }, say: "warmth runs up your arm" }] }, { k: "recipe", at: "Sigrún's Hearth", mats: [["mat_valleyoak", 1], ["mat_steel", 3], ["mat_hearthwool", 1]] }],
    ["ncu_glowsteel_aegis", "shield", A("shield", "heavy", 28, 11, 1600), B("Glowsteel Aegis", "Egida z jarzącej stali"),
      B("The deep-smiths' answer to the dark: a shield you can read by.", "Odpowiedź kowali z głębin na ciemność: tarcza, przy której da się czytać."),
      { p: [["block", 0.1, {}], ["in", -0.06, { dark: 1 }]] }, { k: "recipe", at: "Glowsteel Seam", mats: [["mat_glowsteel", 4], ["mat_leather", 2]] }],
    ["ncu_rimeiron_maul", "weapon", W2("Two-Handed", 21, 26, 1700, { type: "hammer" }), B("Rime-Iron Maul", "Młot z szronowego żelaza"),
      B("So cold it cracks what it hits. Rimehaven smiths forge it with mittens on.", "Tak zimny, że pęka to, w co uderzy. Kowale z Szronowej Przystani kują go w rękawicach."),
      { on: [{ ev: "hit", ch: 0.25, do: { stagger: true }, say: "frost cracks" }] }, { k: "recipe", at: "Rimehaven", mats: [["mat_rimeiron", 4], ["mat_whalebone", 1]] }],
    ["ncu_whalebone_longbow", "weapon", W2("Archery", 16, 9, 1500), B("Whalebone Longbow", "Łuk z fiszbinu"),
      B("Bends like a wave, snaps back like the sea. Far-North hunters take a whole winter to make one.", "Gnie się jak fala, odbija jak morze. Myśliwi z Dalekiej Północy robią jeden przez całą zimę."),
      { p: [["crit", 0.06, {}]], on: [{ ev: "kill", do: { sp: 12 } }] }, { k: "recipe", at: "Captain's Vigil", mats: [["mat_whalebone", 3], ["mat_valleyoak", 1], ["mat_leather", 1]] }],
    ["ncu_ashglass_edge", "weapon", W1("One-Handed", 12, 5, 1600), B("Ash-Glass Edge", "Ostrze z popielnego szkła"),
      B("Glass grown in the Ashfold where something forgot to burn. It cuts the light.", "Szkło wyrosłe w Popielisku, tam gdzie coś zapomniało spłonąć. Tnie światło."),
      { p: [["crit", 0.07, {}]], on: [{ ev: "hit", ch: 0.2, do: { bleed: 5 } }] }, { k: "recipe", at: "Ashfold Rim Camp", mats: [["mat_ashglass", 3], ["mat_steel", 1]] }],
    ["ncu_hearthwool_mantle", "cloak", { slot: "cloak", type: "cloth", armor: 0, weight: 1, value: 1200 }, B("Hearthwool Mantle", "Płaszcz z ogniskowej wełny"),
      B("Woven by Vaalheim's grandmothers from wool of sheep that grazed by the valley's hearths. It smells of bread.", "Utkany przez babcie z Vaalheim z wełny owiec pasących się przy ogniskach doliny. Pachnie chlebem."),
      { p: [["regensp", 0.12, {}], ["in", -0.1, { foeEl: "frost" }]] }, { k: "recipe", at: "Vaalheim", mats: [["mat_hearthwool", 4], ["mat_leather", 1]] }],
  ];

  // ------------------------------------------------------------------ regional sets (§13.2): 5 pieces, bonuses at 2/4/5
  const SETS = {
    warden: { name: B("Warden's Watch", "Straż Strażnika"),
      b: { 2: { p: [["out", 0.08, HOL]] }, 4: { p: [["in", -0.08, HOL]], on: [{ ev: "intent", ch: 0.15, if: HOL, do: { guard: 0.1 }, say: "you read the gate" }] }, 5: { p: [["allies", 0.1, {}]], on: [{ ev: "kill", if: HOL, do: { healPct: 0.05 }, say: "a Warden's due" }] } },
      pieces: [
        ["ncs_warden_helm", A("head", "heavy", 19, 5, 700), B("Warden's Hood-Helm", "Kaptur-hełm Strażnika"), { k: "dungeon", at: "Embershard Mine" }],
        ["ncs_warden_coat", A("chest", "heavy", 34, 28, 1000), B("Warden's Watchcoat", "Płaszcz wartowniczy Strażnika"), { k: "dungeon", at: "Broken Fang Cave" }],
        ["ncs_warden_gloves", A("hands", "heavy", 12, 5, 500), B("Warden's Lamp-Gloves", "Latarnicze rękawice Strażnika"), { k: "secret", at: "Fort Greymoor" }],
        ["ncs_warden_boots", A("feet", "heavy", 12, 6, 500), B("Warden's Gate-Boots", "Buty bramowe Strażnika"), { k: "secret", at: "Valtheim Towers" }],
        ["ncs_warden_shield", A("shield", "heavy", 25, 12, 700), B("Warden's Gatebar", "Rygiel Strażnika"), { k: "dungeon", at: "Bleak Falls Barrow" }],
      ],
      story: B("The Gate Wardens wore this when they still stood watch. Every piece has a name scratched inside, then crossed out.", "Strażnicy Wyrw nosili to, gdy jeszcze trzymali wartę. W każdej części wydrapano imię, a potem je skreślono.") },
    glowsteel: { name: B("Deepvault Glowsteel", "Jarząca stal Głębin"),
      b: { 2: { p: [["out", 0.06, { dark: 1 }]] }, 4: { p: [["in", -0.08, { dark: 1 }], ["statusshort", 1, {}]] }, 5: { p: [["out", 0.15, { school: "Destruction" }]], on: [{ ev: "cast", ch: 0.2, do: { mp: 10 }, say: "the glow answers" }] } },
      pieces: [
        ["ncs_glow_helm", A("head", "light", 17, 2, 800), B("Glowsteel Circlet-Helm", "Hełm-diadem z jarzącej stali"), { k: "dungeon", at: "Echo Hall" }],
        ["ncs_glow_cuirass", A("chest", "light", 32, 7, 1200), B("Glowsteel Cuirass", "Napierśnik z jarzącej stali"), { k: "dungeon", at: "Glowsteel Seam" }],
        ["ncs_glow_bracers", A("hands", "light", 10, 1, 600), B("Glowsteel Bracers", "Karwasze z jarzącej stali"), { k: "secret", at: "The Light Rivers" }],
        ["ncs_glow_boots", A("feet", "light", 10, 1, 600), B("Glowsteel Treads", "Trzewiki z jarzącej stali"), { k: "secret", at: "Chaurus Pastures" }],
        ["ncs_glow_ring", J("ring", 900), B("Glowsteel Band", "Obrączka z jarzącej stali"), { k: "secret", at: "The Under-Moon" }],
      ],
      story: B("Forged by deep-smiths who had never seen the sun and didn't miss it. The set glows brighter together.", "Wykute przez kowali z głębin, którzy nigdy nie widzieli słońca i nie tęsknili. Razem komplet świeci jaśniej.") },
    hearthwool: { name: B("Vaalheim Hearthwool", "Ogniskowa wełna Vaalheim"),
      b: { 2: { p: [["in", -0.1, { foeEl: "frost" }]] }, 4: { p: [["regensp", 0.15, {}], ["regenmp", 0.15, {}]] }, 5: { p: [["regenmp", 0.1, {}], ["enctalk", 0.08, {}]], on: [{ ev: "turn", ch: 0.15, do: { healPct: 0.04 }, say: "the valley remembers you" }] } },
      pieces: [
        ["ncs_wool_hood", A("head", "light", 13, 1, 500), B("Hearthwool Hood", "Kaptur z ogniskowej wełny"), { k: "secret", at: "Hearth Grove" }],
        ["ncs_wool_tunic", A("chest", "light", 27, 4, 800), B("Hearthwool Tunic", "Tunika z ogniskowej wełny"), { k: "secret", at: "The Golden Fold" }],
        ["ncs_wool_mitts", A("hands", "light", 8, 1, 400), B("Hearthwool Mittens", "Rękawiczki z ogniskowej wełny"), { k: "secret", at: "Sigrún's Hearth" }],
        ["ncs_wool_boots", A("feet", "light", 8, 1, 400), B("Hearthwool Boots", "Buty z ogniskowej wełny"), { k: "secret", at: "Vaalheim" }],
        ["ncs_wool_scarf", J("amulet", 700), B("Hearthwool Scarf", "Szalik z ogniskowej wełny"), { k: "view", at: "The Hidden Pass" }],
      ],
      story: B("Knitted by people who never had to leave home. Wear it all and you feel like you never did either.", "Wydziergane przez ludzi, którzy nigdy nie musieli opuszczać domu. Załóż wszystko, a poczujesz, że ty też nie musiałeś.") },
    rime: { name: B("Stilled Sea Rime", "Szron Zastygłego Morza"),
      b: { 2: { p: [["in", -0.12, { foeEl: "frost" }]] }, 4: { p: [["tbinit", 3, {}]] }, 5: { on: [{ ev: "turn", ch: 0.12, do: { ap: 1 }, say: "a held breath" }, { ev: "block", do: { guard: 0.08 } }] } },
      pieces: [
        ["ncs_rime_helm", A("head", "heavy", 20, 6, 800), B("Rime-Iron Helm", "Hełm z szronowego żelaza"), { k: "dungeon", at: "Mirror Floes" }],
        ["ncs_rime_plate", A("chest", "heavy", 36, 30, 1300), B("Rime-Iron Plate", "Zbroja z szronowego żelaza"), { k: "dungeon", at: "The Ice Library" }],
        ["ncs_rime_gauntlets", A("hands", "heavy", 13, 6, 600), B("Rime-Iron Gauntlets", "Rękawice z szronowego żelaza"), { k: "secret", at: "The Icebreaker" }],
        ["ncs_rime_greaves", A("feet", "heavy", 13, 7, 600), B("Rime-Iron Greaves", "Nagolenniki z szronowego żelaza"), { k: "secret", at: "Candle Isle" }],
        ["ncs_rime_shield", A("shield", "heavy", 27, 13, 900), B("Floe Shield", "Tarcza z kry"), { k: "secret", at: "Rime Landing" }],
      ],
      story: B("Worn by the crew who tried to sail through the Stilled Sea. The armour came back without them, still cold.", "Nosiła je załoga, która próbowała przepłynąć Zastygłe Morze. Zbroja wróciła bez nich, wciąż zimna.") },
    ashwalker: { name: B("Ashwalker", "Popielny Wędrowiec"),
      b: { 2: { p: [["statusshort", 1, {}]] }, 4: { p: [["hide", 2, {}], ["dodge", 0.05, {}]] }, 5: { p: [["in", -0.1, HOL]], on: [{ ev: "intent", ch: 0.15, if: HOL, do: { stagger: true }, say: "they can't find you in the ash" }] } },
      pieces: [
        ["ncs_ash_hood", A("head", "light", 15, 1, 600), B("Ashwalker's Veil", "Woal Popielnego Wędrowca"), { k: "secret", at: "Chalk Fields" }],
        ["ncs_ash_coat", A("chest", "light", 30, 5, 1000), B("Ashwalker's Duster", "Prochowiec Popielnego Wędrowca"), { k: "secret", at: "The Town With No Name" }],
        ["ncs_ash_wraps", A("hands", "light", 9, 1, 500), B("Ashwalker's Wraps", "Owijki Popielnego Wędrowca"), { k: "secret", at: "Ashfold Rim Camp" }],
        ["ncs_ash_boots", A("feet", "light", 9, 1, 500), B("Ashwalker's Boots", "Buty Popielnego Wędrowca"), { k: "view", at: "The White Horizon" }],
        ["ncs_ash_ring", J("ring", 800), B("Ashwalker's Signet", "Sygnet Popielnego Wędrowca"), { k: "secret", at: "The Door Without a House" }],
      ],
      story: B("Pilgrims who walked into the Ashfold and came out wore this. Fewer came out than went in.", "Nosili to pielgrzymi, którzy weszli do Popieliska i wyszli. Wyszło mniej, niż weszło.") },
  };
  /* the realm sets (one per Hollow Prince): pieces drop from that Prince's gate heralds, 3 pieces, bonuses at 2/3 */
  const REALM_SETS = {
    masquerade: { prince: "vaskareth", name: B("Masquerade", "Maskarada"),
      b: { 2: { p: [["dodge", 0.06, {}]] }, 3: { on: [{ ev: "intent", ch: 0.15, do: { stagger: true }, say: "a mask turns them around" }, { ev: "kill", do: { guard: 0.1 } }] } },
      pieces: [["ncr_masq_mask", A("head", "light", 16, 1, 1200), B("Masquerade Half-Mask", "Półmaska z Maskarady")], ["ncr_masq_doublet", A("chest", "light", 30, 4, 1400), B("Masquerade Doublet", "Kubrak z Maskarady")], ["ncr_masq_gloves", A("hands", "light", 9, 1, 900), B("Masquerade Gloves", "Rękawiczki z Maskarady")]],
      story: B("Lady Never's guests dressed for a party that never ended. The clothes kept dancing after the guests stopped.", "Goście Pani Nigdy ubrali się na bal, który nigdy się nie skończył. Stroje tańczyły dalej, gdy goście przestali.") },
    larder: { prince: "ourgrim", name: B("Larder", "Spiżarnia"),
      b: { 2: { p: [["regensp", 0.15, {}]] }, 3: { on: [{ ev: "hit", ch: 0.2, do: { healPct: 0.04 }, say: "you take a bite of their strength" }] } },
      pieces: [["ncr_larder_apron", A("chest", "heavy", 35, 26, 1400), B("Butcher-Lord's Apron", "Fartuch Pana Rzeźników")], ["ncr_larder_hook", W1("One-Handed", 12, 9, 1300, { type: "axe" }), B("Larder Hook", "Hak ze Spiżarni")], ["ncr_larder_belt", J("ring", 900), B("Ring of Many Knots", "Pierścień wielu węzłów")]],
      story: B("Taken from the Gnawing King's kitchens, where nothing is wasted, least of all you.", "Zabrane z kuchni Gryzącego Króla, gdzie nic się nie marnuje, a już na pewno nie ty.") },
    counting: { prince: "morrowane", name: B("Counting House", "Dom Rachunków"),
      b: { 2: { p: [["gold", 0.15, {}], ["price", 0.06, {}]] }, 3: { on: [{ ev: "kill", do: { sp: 15, mp: 15 }, say: "a debt repaid" }] } },
      pieces: [["ncr_count_coat", A("chest", "light", 29, 5, 1400), B("Clerk's Coat of Ten Thousand Pockets", "Surdut Urzędnika o Dziesięciu Tysiącach Kieszeni")], ["ncr_count_spectacles", A("head", "light", 14, 1, 1100), B("Auditor's Spectacles", "Okulary Rewidenta")], ["ncr_count_abacus", J("amulet", 1200), B("Abacus Pendant", "Wisior-liczydło")]],
      story: B("The Keeper of the Thousand Debts dresses its clerks well. Everything they wear is on loan.", "Strażnik Tysiąca Długów dobrze ubiera swoich urzędników. Wszystko, co noszą, jest pożyczone.") },
    kiln: { prince: "kaelhurn", name: B("Gilded Kiln", "Pozłacany Piec"),
      b: { 2: { p: [["out", 0.1, { el: "fire" }]] }, 3: { on: [{ ev: "block", do: { guard: 0.12 }, say: "a skin of molten gold" }, { ev: "hit", ch: 0.15, do: { dmg: 8 }, say: "kiln burst" }] } },
      pieces: [["ncr_kiln_gauntlets", A("hands", "heavy", 14, 7, 1300), B("Kiln-Gold Gauntlets", "Rękawice ze złota pieca")], ["ncr_kiln_crown", A("head", "heavy", 21, 6, 1500), B("Crown of Wanting", "Korona Pożądania")], ["ncr_kiln_blade", W2("Two-Handed", 20, 20, 1700), B("Gilded Greatblade", "Pozłacany Wielki Miecz")]],
      story: B("Fired in the Burning Want's kiln, where everything turns to gold and nothing is ever enough.", "Wypalone w piecu Płonącego Pożądania, gdzie wszystko zamienia się w złoto i nic nigdy nie wystarcza.") },
    stilled: { prince: "ithrael", name: B("Stilled", "Zastygli"),
      b: { 2: { p: [["out", 0.08, { el: "frost" }], ["in", -0.08, { foeEl: "frost" }]] }, 3: { on: [{ ev: "turn", ch: 0.1, do: { ap: 1 }, say: "time skips a beat" }, { ev: "hit", ch: 0.15, do: { stagger: true } }] } },
      pieces: [["ncr_still_robe", A("chest", "cloth", 0, 2, 1400), B("Robe of the Last Frost", "Szata Ostatniego Mrozu")], ["ncr_still_boots", A("feet", "light", 11, 1, 1000), B("Boots That Never Moved", "Buty, które nigdy się nie ruszyły")], ["ncr_still_staff", W2("Destruction", 11, 7, 1700, { staff: true }), B("Staff of the Held Breath", "Kostur Wstrzymanego Oddechu")]],
      story: B("The Last Frost keeps everything exactly as it was. Even the people. Especially the people.", "Ostatni Mróz zachowuje wszystko dokładnie takie, jakie było. Nawet ludzi. Zwłaszcza ludzi.") },
    unwritten: { prince: "nhal", name: B("Unwritten", "Niezapisani"),
      b: { 2: { p: [["statusshort", 1, {}], ["regenmp", 0.15, {}]] }, 3: { p: [["in", -0.1, HOL]], on: [{ ev: "cast", ch: 0.2, do: { mp: 12, guard: 0.06 }, say: "a page turns blank" }] } },
      pieces: [["ncr_unwr_cowl", A("head", "cloth", 0, 1, 1500), B("Cowl of Blank Vellum", "Kaptur z czystego welinu")], ["ncr_unwr_gloves", A("hands", "cloth", 0, 1, 1200), B("Ink-Eater Gloves", "Rękawice Zjadacza Atramentu")], ["ncr_unwr_ring", J("ring", 1400), B("Ring Without a Name", "Pierścień bez imienia")]],
      story: B("From the white library of the Quiet That Eats. Whoever wore these first is no longer remembered, not even by the clothes.", "Z białej biblioteki Ciszy, Która Pożera. Kto nosił je pierwszy, tego już nikt nie pamięta, nawet same ubrania.") },
  };

  // ------------------------------------------------------------------ masterwork traits (picked by the item's id, so they survive trading)
  const TRAITS = [
    { id: "keen", n: B("Keen", "Bystry"), p: [["crit", 0.04, {}]] },
    { id: "steady", n: B("Steady", "Pewny"), p: [["block", 0.05, {}]] },
    { id: "warm", n: B("Hearth-warm", "Ciepły jak ognisko"), p: [["in", -0.08, { foeEl: "frost" }]] },
    { id: "swift", n: B("Swift", "Chyży"), p: [["tbinit", 2, {}]] },
    { id: "light", n: B("Featherlight", "Lekki jak piórko"), p: [["carry", 15, {}]] },
    { id: "wardens", n: B("Warden-marked", "Ze znakiem Strażnika"), p: [["out", 0.05, HOL]] },
    { id: "lucky", n: B("Lucky", "Szczęśliwy"), p: [["dodge", 0.03, {}]] },
    { id: "hearty", n: B("Hearty", "Krzepki"), p: [["regensp", 0.08, {}]] },
  ];
  /* a masterwork step needs a masterwork page for the kind of thing + one rare material (any of these) */
  const MW_PAGES = {
    ncrec_mw_weapons: { name: B("Masterwork Page: Weapons", "Strona mistrzowska: broń"), kinds: ["weapon"], at: "Kynesgrove", k: "secret" },
    ncrec_mw_armour: { name: B("Masterwork Page: Armour", "Strona mistrzowska: zbroja"), kinds: ["armour"], at: "Markarth Lift", k: "secret" },
    ncrec_mw_snowhammer: { name: B("Masterwork Page: The Star-Iron Hammer", "Strona mistrzowska: Młot z gwiezdnego żelaza"), kinds: ["weapon", "armour"], at: "Labyrinthian", k: "dungeon" },
  };
  const MW_MATS = ["mat_glowsteel", "mat_rimeiron", "mat_whalebone", "mat_ashglass", "mat_hollowsteel", "mat_valleyoak", "mat_hearthwool"];

  // ------------------------------------------------------------------ new-material recipes (§13.4) — group "ncnew"
  const MAT_ITEMS = {
    glowsteel_sword: [W1("One-Handed", 12, 9, 520), B("Glowsteel Sword", "Miecz z jarzącej stali"), [["mat_glowsteel", 2], ["mat_leather", 1]]],
    glowsteel_armor: [A("chest", "light", 33, 7, 900), B("Glowsteel Armor", "Zbroja z jarzącej stali"), [["mat_glowsteel", 4], ["mat_leather", 2]]],
    glowsteel_helmet: [A("head", "light", 16, 2, 420), B("Glowsteel Helmet", "Hełm z jarzącej stali"), [["mat_glowsteel", 2], ["mat_leather", 1]]],
    rimeiron_warhammer: [W2("Two-Handed", 20, 25, 640, { type: "hammer" }), B("Rime-Iron Warhammer", "Młot bojowy z szronowego żelaza"), [["mat_rimeiron", 3], ["mat_valleyoak", 1]]],
    rimeiron_armor: [A("chest", "heavy", 37, 32, 960), B("Rime-Iron Armor", "Zbroja z szronowego żelaza"), [["mat_rimeiron", 5], ["mat_leather", 2]]],
    rimeiron_shield: [A("shield", "heavy", 27, 13, 560), B("Rime-Iron Shield", "Tarcza z szronowego żelaza"), [["mat_rimeiron", 3], ["mat_leather", 1]]],
    whalebone_bow: [W2("Archery", 14, 9, 600), B("Whalebone Bow", "Łuk z fiszbinu"), [["mat_whalebone", 2], ["mat_leather", 1]]],
    valleyoak_bow: [W2("Archery", 12, 8, 380), B("Valley Oak Bow", "Łuk z doliny"), [["mat_valleyoak", 2], ["mat_leather", 1]]],
    hearthwool_robe: [A("chest", "cloth", 0, 2, 450), B("Hearthwool Robe", "Szata z ogniskowej wełny"), [["mat_hearthwool", 3]]],
    hearthwool_hood: [A("head", "cloth", 0, 1, 260), B("Hearthwool Hood", "Kaptur z ogniskowej wełny"), [["mat_hearthwool", 2]]],
    ashglass_dagger: [W1("One-Handed", 10, 4, 620), B("Ash-Glass Dagger", "Sztylet z popielnego szkła"), [["mat_ashglass", 2], ["mat_leather", 1]]],
    ashglass_war_axe: [W1("One-Handed", 13, 11, 700, { type: "axe" }), B("Ash-Glass War Axe", "Topór bojowy z popielnego szkła"), [["mat_ashglass", 3], ["mat_valleyoak", 1]]],
  };
  /* the forge's improvement material for items made of the new materials (and uniques that name one) */
  const INGOT_RULES = [[/glowsteel|ncs_glow|underlight|glowcap/, "mat_glowsteel"], [/rimeiron|ncs_rime|rime_heart|stillwater/, "mat_rimeiron"], [/whalebone|salt_eater/, "mat_whalebone"],
    [/hearthwool|ncs_wool|valley_scythe|valleyoak/, "mat_valleyoak"], [/ashglass|ncs_ash|ashwalker|signpost|doorknocker/, "mat_ashglass"], [/^ncr_|hollowsteel|hollowpiercer|mournful/, "mat_hollowsteel"]];

  // ------------------------------------------------------------------ existing uniques adopted into the registry (their own quest/boss/saga gives them)
  /* id: [where it comes from (plain words for the register), fx when the item has none of its own yet] */
  const ADOPT = {
    nc_sq_briar_cuirass: ["side quest (the Reach)", { on: [{ ev: "block", ch: 0.3, do: { bleed: 3 } }] }],
    nc_sq_steward_seal: ["side quest (Haafingar)", { p: [["price", 0.06, {}]] }],
    nc_sq_brass_tray: ["side quest (the Reach)", { p: [["block", 0.06, {}]] }],
    nc_sq_butler_bell: ["side quest (the Reach)", { p: [["enctalk", 0.06, {}]] }],
    nc_sq_domino_mask: ["side quest (Haafingar)", { p: [["dodge", 0.03, {}]] }],
    nc_sq_lisette_lute: ["side quest (Haafingar)", { p: [["enctalk", 0.08, {}]] }],
    nc_sq_named_banner: ["side quest (Haafingar)", { p: [["allies", 0.06, {}]] }],
    nc_sq_headsman_axe: ["side quest (Haafingar)", { on: [{ ev: "hit", if: { foeBelow: 0.3 }, do: { dmgPct: 0.3 } }] }],
    nc_sq_draugr_cloak: ["side quest", { p: [["in", -0.06, { tag: ["undead"] }]] }],
    nc_sq_veteran_medal: ["side quest (Eastmarch)", { p: [["in", -0.04, {}]] }],
    nc_sq_fishers_knife: ["side quest (Eastmarch)", { p: [["gyield", 0.15, {}]] }],
    nc_sq_chaurus_silk: ["side quest (the Deepvault)", { p: [["in", -0.08, { venom: 1 }]] }],
    nc_sq_golden_wool: ["side quest (Vaalheim)", { p: [["regensp", 0.1, {}]] }],
    nc_sq_whalebone_helm: ["side quest (the Far-North)", { p: [["in", -0.08, { foeEl: "frost" }]] }],
    nc_sq_crayon_dragon: ["side quest", { on: [{ ev: "block", ch: 0.2, do: { sp: 10 } }] }],
    nc_sq_pilgrim_staff: ["side quest (the Ashfold)", { p: [["travel", 0.05, {}]] }],
    nc_arc_debtgear_chest: ["monster-family arc boss", { p: [["gold", 0.08, {}]] }],
    nc_arc_debtgear_helm: ["monster-family arc boss", { p: [["price", 0.05, {}]] }],
    nc_arc_domino_mask: ["monster-family arc boss", { p: [["dodge", 0.04, {}]] }],
    nc_never_mask: ["Act I boss", null], nc_masq_shoes: ["Act I", null], nc_watch_shield: ["Act I", null], nc_funeral_shroud: ["Act I side quest", null],
    nc_brenna_axe: ["companion saga (Brenna)", { on: [{ ev: "hit", ch: 0.15, do: { stagger: true } }] }],
    nc_odalys_gloves: ["companion saga (Odalys)", null], nc_saska_dagger: ["companion saga (Saska)", { p: [["crit", 0.05, {}]] }],
    nc_torb_hat: ["companion saga (Torbjorn)", null], nc_mawl_ladle: ["Act II boss", null], nc_cidhna_apron: ["Act II side quest", null],
    nc_nilsa_quill: ["companion saga (Nilsa)", { p: [["price", 0.05, {}]] }], nc_kaskar_pot: ["companion saga (Kaskar)", null],
    nc_hessa_blade: ["companion saga (Hessa)", { on: [{ ev: "kill", do: { sp: 10 } }] }], nc_ottar_mace: ["companion saga (Ottar)", { on: [{ ev: "heal", do: { heal: 6 } }] }],
    nc_hunger_armor: ["named contract", null], nc_bride_circlet: ["named contract", null], nc_skarr_maul: ["named contract", { on: [{ ev: "hit", if: { power: 1 }, do: { stagger: true } }] }],
    nc_ninefold_staffring: ["named contract", null], nc_wyrm_shield: ["named contract", { p: [["block", 0.08, {}]] }], nc_hrafn_axe: ["named contract", null],
    nc_lamp_cloak: ["named contract", null], nc_frosteye_dagger: ["named contract", null], nc_weaver_boots: ["named contract", null], nc_bellows_helm: ["named contract", null],
    nc_hush_amulet: ["named contract", null], nc_glacier_hammer: ["named contract", null],
  };

  return { B, UNIQUES, SETS, REALM_SETS, TRAITS, MW_PAGES, MW_MATS, MAT_ITEMS, INGOT_RULES, ADOPT };
})();
if (typeof module !== "undefined") module.exports = NCGEARDATA;
