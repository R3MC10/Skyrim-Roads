/* nc_side_roaming.js: hand-written side quests that find you in any town. [OURS, new campaign, HIDDEN]
   Data for NCSIDE (nc_side.js). CAMPAIGN2.md §10.3 #112, #115 (+ sequel), #116. place "*town": the giver turns up in
   whatever city or town you're in, and the quest remembers that town. */
(function () {
  if (typeof NCSIDE === "undefined") return;
  const A = (k, what) => { try { if (typeof ARTTODO !== "undefined") ARTTODO.add(k, { size: "512×512", file: k + ".webp", what, where: "nc_side_roaming.js (side quest talk portrait)" }); } catch (e) { /* list only */ } };

  // ---------------------------------------------------------------- #115 The Coin That Comes Back (+ ↺ The Last Payment)
  A("npc-sq-tallyman-coin", "A single grey coin with a tiny closed eye stamped on it, glinting on a tavern table");
  NCSIDE.add("sq:roaming:coin_comes_back", {
    region: "roaming", level: 12, place: "*town", art: "npc-sq-tallyman-coin",
    giver: { en: "A coin in your purse", pl: "Moneta w twojej sakiewce" },
    name: { en: "The Coin That Comes Back", pl: "Moneta, która wraca" },
    surprise: "the coin keeps returning because it's a Tallyman's tracker; whoever holds it gets visited by a debt collector",
    stages: [
      { title: { en: "A Coin with an Eye", pl: "Moneta z okiem" }, text: { en: "A grey coin keeps turning up in your purse.", pl: "W twojej sakiewce ciągle pojawia się szara moneta." },
        talk: "start", who: { name: { en: "A grey coin", pl: "Szara moneta" } }, nodes: {
          a: { say: { en: "You spent it yesterday. You threw it in a river this morning. Now it's back, and the eye on it is open.", pl: "Wydałeś ją wczoraj. Rano wrzuciłeś ją do rzeki. A teraz znowu jest, i oko na niej jest otwarte." },
            opts: [
              { text: { en: "[Enchanting] Read what's bound to it.", pl: "[Zaklinanie] Odczytaj, co jest w nią wplecione." }, check: { skill: "Enchanting", dc: 35 }, ok: "b", fail: "c" },
              { text: { en: "Put it on the table and wait.", pl: "Połóż ją na stole i czekaj." }, go: "c" },
            ] },
          b: { say: { en: "A tracking charm. Someone is following the coin. Someone who keeps books.", pl: "Urok tropiący. Ktoś idzie za monetą. Ktoś, kto prowadzi księgi." },
            opts: [{ text: { en: "Then let them come.", pl: "To niech przyjdzie." }, go: "c" }] },
          c: { say: { en: "At midnight a hooded clerk sits down across from you, ledger open. \"You've been holding a debt. Not yours. I'll take it now.\"", pl: "O północy naprzeciwko siada zakapturzony pisarz, z otwartą księgą. „Trzymasz dług. Nie twój. Teraz go odbiorę”." },
            opts: [
              { text: { en: "[Speech] Whose debt?", pl: "[Retoryka] Czyj to dług?" }, check: { skill: "Speech", dc: 45 }, ok: "whose", fail: "take" },
              { text: { en: "Take it. Gladly.", pl: "Bierz. Z przyjemnością." }, go: "take" },
              { text: { en: "[Pickpocket] Keep the coin, give him a copper painted grey.", pl: "[Kieszonkowstwo] Zatrzymaj monetę, daj mu pomalowanego na szaro miedziaka." }, check: { skill: "Pickpocket", dc: 50 }, okFin: "sneak", fail: "take" },
            ] },
          whose: { say: { en: "\"A man who drowned owing a song. The coin was his last payment, and it wanted a pocket that would carry it home.\"", pl: "„Człowieka, który utonął, będąc winnym piosenkę. Moneta była jego ostatnią ratą i szukała kieszeni, która zaniesie ją do domu”." },
            opts: [{ text: { en: "Then it's home now. Take it.", pl: "To już jest w domu. Bierz." }, fin: "talk" }] },
          take: { say: { en: "The clerk takes the coin and leaves a smooth stone in its place. \"For your trouble. It brings luck. Mostly.\"", pl: "Pisarz bierze monetę i zostawia w jej miejscu gładki kamyk. „Za fatygę. Przynosi szczęście. Zazwyczaj”." },
            opts: [{ text: { en: "Mostly?", pl: "Zazwyczaj?" }, fin: "paid" }] },
        } },
    ],
    trinkets: [{ id: "tk_sq_lucky_coin", name: { en: "Lucky Coin", pl: "Szczęśliwa moneta" }, cat: "trophy", value: 500, weight: 0,
      desc: { en: "The coin that comes back. It still does. Luck tends to follow it.", pl: "Moneta, która wraca. Nadal wraca. Szczęście lubi za nią chodzić." },
      pfx: [["gold", 0.06, {}], ["dodge", 0.02, {}]] }],
    items: { nc_sq_smooth_stone: { name: { en: "Clerk's Smooth Stone", pl: "Gładki kamyk pisarza" }, slot: "valuable", value: 250, weight: 0.2,
      desc: { en: "Polished by a thousand nervous thumbs. It brings luck. Mostly.", pl: "Wygładzony przez tysiąc nerwowych kciuków. Przynosi szczęście. Zazwyczaj." } } },
    reward: { gold: 80, xp: ["Speech", 20] },
    ways: { sneak: { items: ["tk_sq_lucky_coin"] }, talk: { items: ["nc_sq_smooth_stone"], flag: "ncsq_coin_home" }, paid: { items: ["nc_sq_smooth_stone"] } },
  });
  NCSIDE.add("sq:roaming:last_payment", {
    region: "roaming", level: 12, place: "*town", after: { q: "sq:roaming:coin_comes_back", wait: 10800 }, art: "npc-sq-tallyman-coin",
    need: (S) => !!(S.nc2f && S.nc2f.ncsq_coin_home),
    giver: { en: "A widow with a song", pl: "Wdowa z piosenką" },
    name: { en: "The Last Payment", pl: "Ostatnia rata" },
    surprise: "the drowned man's widow received the coin and finally heard the song he owed her, sung by the clerk, badly",
    stages: [
      { title: { en: "A Song, Paid", pl: "Spłacona piosenka" }, text: { en: "A woman is looking for whoever carried a grey coin.", pl: "Jakaś kobieta szuka tego, kto nosił szarą monetę." },
        talk: "start", nodes: {
          a: { say: { en: "A clerk knocked at my door and sang. Terribly. My husband's song, the one he never finished. Was it you who carried it?", pl: "Do moich drzwi zapukał pisarz i zaśpiewał. Okropnie. Piosenkę mojego męża, tę, której nigdy nie skończył. To ty ją niosłeś?" },
            opts: [{ text: { en: "Part of the way.", pl: "Kawałek drogi." }, go: "b" }] },
          b: { say: { en: "Then take his knife. He'd have wanted the one who brought the song home to have it.", pl: "To weź jego nóż. Chciałby, żeby miał go ten, kto przyniósł piosenkę do domu." },
            opts: [{ text: { en: "I'll keep it well.", pl: "Będę o niego dbać." }, fin: "talk" }] },
        } },
    ],
    items: { nc_sq_fishers_knife: { name: { en: "The Drowned Man's Knife", pl: "Nóż utopionego" }, slot: "weapon", hands: 1, skill: "One-Handed", damage: 11, weight: 2, value: 650,
      desc: { en: "A fisherman's knife with a verse scratched on the blade. It never rusts.", pl: "Rybacki nóż z wersem wydrapanym na ostrzu. Nigdy nie rdzewieje." } } },
    reward: { gold: 40, items: ["nc_sq_fishers_knife"] },
  });

  // ---------------------------------------------------------------- #116 Horse Thief
  A("npc-sq-horse-girl", "Sigga, a ten-year-old girl in a too-big cloak riding a stolen horse bareback, chin up, terrified");
  NCSIDE.add("sq:roaming:horse_thief", {
    region: "roaming", level: 3, place: "*town", art: "npc-sq-horse-girl",
    giver: { en: "A stable hand", pl: "Stajenny" },
    name: { en: "Horse Thief", pl: "Złodziejka koni" },
    surprise: "the horse thief is a little girl riding to her sick mother in the next hold; your horse came back with a foal weeks later",
    stages: [
      { title: { en: "Stolen!", pl: "Ukradziony!" }, text: { en: "Someone rode off on a horse from the stables. It looked like yours.", pl: "Ktoś odjechał ze stajni na koniu. Wyglądał jak twój." },
        talk: "start", nodes: {
          a: { say: { en: "Small thief. Very small. Went out the gate at a gallop. Toward the next town over.", pl: "Mały złodziej. Bardzo mały. Wyjechał przez bramę galopem. W stronę następnego miasta." },
            opts: [{ text: { en: "I'll catch up.", pl: "Dogonię." }, adv: true }] },
        } },
      { title: { en: "On the Road", pl: "W drodze" }, text: { en: "Go after the thief on foot. A small rider can't keep a big horse at a gallop for long: give it a couple of minutes.", pl: "Ruszaj pieszo za złodziejem. Mały jeździec nie utrzyma dużego konia w galopie długo: daj temu parę minut." }, wait: 120 },
      { title: { en: "Caught", pl: "Złapana" }, text: { en: "You've caught up with the thief.", pl: "Dogoniłeś złodzieja." },
        talk: "girl", who: { name: { en: "Sigga, a girl", pl: "Sigga, dziewczynka" } }, nodes: {
          a: { say: { en: "Don't hang me! My mam's sick in the next hold and the carriage costs more than we have. I'll bring it back. I swear.", pl: "Nie wieszaj mnie! Mama choruje w sąsiednim władztwie, a dyliżans kosztuje więcej, niż mamy. Oddam go. Przysięgam." },
            opts: [
              { text: { en: "Keep the horse until you're home. Then send it back.", pl: "Zatrzymaj konia, aż dojedziesz. Potem go odeślij." }, fin: "kind" },
              { text: { en: "[Restoration] Let's go together. I can help your mother.", pl: "[Przywracanie] Jedźmy razem. Mogę pomóc twojej mamie." }, check: { skill: "Restoration", dc: 30 }, okFin: "healed", fail: "b" },
              { text: { en: "The horse comes back with me. Here's carriage money.", pl: "Koń wraca ze mną. Masz pieniądze na dyliżans." }, if: { gold: 50 }, do: [{ gold: -50 }], fin: "paid" },
            ] },
          b: { say: { en: "Your spell fizzles on the cold road. Sigga wipes her nose. \"You tried. Can I still borrow him?\"", pl: "Zaklęcie gaśnie na zimnej drodze. Sigga wyciera nos. „Starałeś się. Mogę go jeszcze pożyczyć?”" },
            opts: [{ text: { en: "Go. Ride safe.", pl: "Jedź. Bezpiecznej drogi." }, fin: "kind" }] },
        } },
    ],
    items: { nc_sq_sigga_ribbon: { name: { en: "Sigga's Ribbon", pl: "Wstążka Siggi" }, slot: "misc", value: 50, weight: 0,
      desc: { en: "Tied to your horse's mane when it came home, with a foal at its side.", pl: "Przywiązana do grzywy twojego konia, gdy wrócił do domu ze źrebakiem u boku." } } },
    reward: { gold: 30, items: ["nc_sq_sigga_ribbon"], xp: ["Speech", 10] },
    ways: { healed: { gold: 100, xp: ["Restoration", 30] } },
  });

  // ---------------------------------------------------------------- #112 Dinner with a Smiler
  A("npc-sq-smiler-you", "A Smiler wearing YOUR face, sitting at a candlelit inn table with two plates, waving you over");
  NCSIDE.add("sq:roaming:dinner_with_a_smiler", {
    region: "roaming", level: 16, place: "*town", art: "npc-sq-smiler-you",
    giver: { en: "Someone with your face", pl: "Ktoś z twoją twarzą" },
    name: { en: "Dinner with a Smiler", pl: "Kolacja z Uśmiechaczem" },
    surprise: "a Smiler wearing your own face invites you to dinner, as you, because it wants to know who you are; it doesn't know either",
    stages: [
      { title: { en: "A Table for Two", pl: "Stolik dla dwojga" }, text: { en: "Someone at the inn has your face and has ordered dinner for two.", pl: "Ktoś w karczmie ma twoją twarz i zamówił kolację dla dwojga." },
        talk: "start", nodes: {
          a: { say: { en: "Sit, sit. I took your face last week. It's lovely, but empty inside. No childhood, no memories. Tell me who you are.", pl: "Siadaj, siadaj. Wziąłem twoją twarz w zeszłym tygodniu. Ładna, ale w środku pusta. Żadnego dzieciństwa, żadnych wspomnień. Powiedz mi, kim jesteś." },
            opts: [
              { text: { en: "I don't know either.", pl: "Też nie wiem." }, go: "b" },
              { text: { en: "[Speech] Give my face back and I'll pay for dinner.", pl: "[Retoryka] Oddaj mi twarz, a zapłacę za kolację." }, check: { skill: "Speech", dc: 50 }, okFin: "talk", fail: "b" },
              { text: { en: "Draw your weapon.", pl: "Dobądź broni." }, go: "fight" },
            ] },
          b: { say: { en: "It laughs, your laugh. \"Then we're the same. Nobody wearing nobody.\" It stands. \"Keep the face. It suits you better.\"", pl: "Śmieje się twoim śmiechem. „To jesteśmy tacy sami. Nikt w twarzy nikogo”. Wstaje. „Zatrzymaj twarz. Bardziej ci pasuje”." },
            opts: [{ text: { en: "Wait. What did you leave on the plate?", pl: "Czekaj. Co zostawiłeś na talerzu?" }, fin: "mirror" }] },
          fight: { say: { en: "You both reach for your swords the same way, at the same moment. It smiles, steps back, and melts out of your face.", pl: "Oboje sięgacie po miecz w ten sam sposób, w tej samej chwili. Uśmiecha się, cofa i wytapia się z twojej twarzy." },
            opts: [
              { text: { en: "[One-Handed] Strike first.", pl: "[Broń jednoręczna] Uderz pierwszy." }, check: { skill: "One-Handed", dc: 45 }, okFin: "fight", fail: "b" },
              { text: { en: "Let it go.", pl: "Odpuść." }, go: "b" },
            ] },
        } },
    ],
    trinkets: [{ id: "tk_sq_your_own_face", name: { en: "Your Own Face", pl: "Twoja własna twarz" }, cat: "trophy", value: 900, weight: 0.2,
      desc: { en: "A mask of your face, left on a dinner plate. Wear it and foes take a moment to recognise you.", pl: "Maska z twoją twarzą, zostawiona na talerzu. Załóż ją, a wrogowie przez chwilę nie wiedzą, kim jesteś." },
      pfx: [["hide", 0.06, {}]], on: [{ ev: "intent", ch: 0.15, do: { stagger: 1 } }] }],
    reward: { gold: 100, items: ["tk_sq_your_own_face"], xp: ["Speech", 30] },
  });
})();
