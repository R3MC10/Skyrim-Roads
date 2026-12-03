/* i18n_jobsmod.js: Polish for the jobs mod (jobsmod.js): instrument and song-sheet names and descriptions, the four
   perks, the caravan robbers. Dynamic lines in jobsmod.js carry their own Polish (W(en, pl), data {en, pl} in
   jobsmod_data.js). Loaded right after i18n.js (calls I18N.add / I18N.pats). */
(() => {
  if (typeof I18N === "undefined" || !I18N.add || typeof JOBSDATA === "undefined") return;
  const DT = JOBSDATA, NAMES = {}, LINES = {};
  for (const x of Object.values(DT.INSTR)) { NAMES[x.name.en] = x.name.pl; LINES[x.desc.en + " Play it on the Bard's stage at any inn."] = x.desc.pl + " Zagrasz na nim na scenie barda w każdej karczmie."; LINES[x.desc.en] = x.desc.pl; }
  for (const x of Object.values(DT.SONGS)) {
    NAMES["Song Sheet: " + x.title.en] = "Karta z pieśnią: " + x.title.pl;
    LINES[`The words and tune of "${x.title.en}". Learn it on the Bard's stage at any inn.`] = `Słowa i melodia pieśni „${x.title.pl}”. Naucz się jej na scenie barda w każdej karczmie.`;
  }
  if (typeof I18N_NAMES_PUT !== "undefined") I18N_NAMES_PUT("item", NAMES, { src: typeof D !== "undefined" ? D.ITEMS : null });
  else I18N.add(null, NAMES);
  const PERKS = {
    "Crowd Pleaser": "Ulubieniec tłumu", "Wagon Master": "Mistrz wozu", "Market Sense": "Wyczucie rynku", "Lodge Veteran": "Weteran chaty",
    "Shows at inns: the rhythm game's timing windows are 15/30% wider, and tips are 10/20% bigger. [OURS]":
      "Występy w karczmach: okna trafień w grze rytmicznej są o 15/30% szersze, a napiwki o 10/20% większe. [NASZE]",
    "Your trade cart holds 3 more crates, and robbers find your caravan contracts 40% less often. [OURS]":
      "Twój wóz handlowy mieści 3 skrzynie więcej, a rabusie trafiają na twoje kontrakty karawanowe o 40% rzadziej. [NASZE]",
    "Crates of trade goods cost you 4% less and sell for 4% more, and caravan contracts pay 15% more. [OURS]":
      "Skrzynie towarów kosztują cię o 4% mniej i sprzedajesz je o 4% drożej, a kontrakty karawanowe płacą o 15% więcej. [NASZE]",
    "Your renown at the hunters' lodge grows a quarter faster, and lodge jobs pay 15% more. [OURS]":
      "Twoja renoma w chacie myśliwych rośnie o jedną czwartą szybciej, a roboty dla chaty płacą o 15% więcej. [NASZE]",
  };
  Object.assign(LINES, { "Wagon robbers": "Rabusie wozów", "Bard's stage": "Scena barda", "Trading post": "Faktoria",
    "Master Skald": "Mistrz skaldów", "Merchant Prince": "Książę kupców", "Lodge Elder": "Starszy chaty" });
  I18N.add(null, { ...PERKS, ...LINES });
})();
