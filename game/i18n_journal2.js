/* i18n_journal2.js: Polish for the Journal rework and the job rules (journal2.js draws its own Polish; this file covers the
   English lines towns.js, placestuff.js, npctasks.js and ui.js write about jobs handed in to their giver).
   Loaded before i18n.js: exact lines go to I18N_EXTRA.words, sentences with values to I18N_STORY.pats. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  Object.assign(I18N_EXTRA.words, {
    "New jobs every in-game day (2 real hours). Take as many as you like. When the work is done, come back to whoever gave you the job: they pay you.":
      "Nowe zlecenia co dzień w grze (2 prawdziwe godziny). Bierz, ile chcesz. Gdy skończysz robotę, wróć do tego, kto dał ci zlecenie: to on ci zapłaci.",
    "Ready to hand in": "Gotowe do oddania",
    "Hand in": "Oddaj",
    "the Jarl's steward": "zarządca jarla", "a worried local": "zmartwiony mieszkaniec", "the alchemist": "alchemik", "The alchemist": "Alchemik",
    "the farmer": "rolnik", "the owner": "właściciel", "a Vigilant of Stendarr": "Strażnik Stendarra", "The farmer": "Rolnik", "The owner": "Właściciel",
    "Hand it in": "Oddaj",
    "Co-op run": "Wspólna wyprawa",
  });
  const P = [
    ["Job done: {place} is cleared.", "Zlecenie wykonane: {place} oczyszczone."],
    ["Job done: the bag reached {place}.", "Zlecenie wykonane: torba dotarła do celu ({place})."],
    ["Go back to {who} in {place} for your {n} gold.", "Wróć po swoje {n} złota: {who} ({place})."],
    ["Go back to {who} in {place} for your pay.", "Wróć po zapłatę: {who} ({place})."],
    ["Hand it in to {who} in {place}.", "Oddaj to: {who} ({place})."],
    ["Hand it in to {who}.", "Oddaj to: {who}."],
    ["{who} pays you {n} gold.", "{who} płaci ci {n} złota."],
    ["Good work.", "Dobra robota."],
    ["Not done yet: clear {place} first.", "Jeszcze nie: najpierw oczyść {place}."],
    ["Not done yet: take the parcel to {place} first.", "Jeszcze nie: najpierw zanieś paczkę ({place})."],
    ["Clear {place} to its end, then go back to {who} in {town}.", "Oczyść {place} do końca, potem wróć: {who} ({town})."],
    ["Take the parcel to {place}, then go back to {who} in {town}.", "Zanieś paczkę ({place}), potem wróć: {who} ({town})."],
    ["Bring {n} {item} to {who} in {place}.", "Przynieś {item} ×{n}: {who} ({place})."],
    ["Job done: {n} {item} delivered.", "Zlecenie wykonane: dostarczono {item} ×{n}."],
    ["Job done: {place} cleared.", "Zlecenie wykonane: {place} oczyszczone."],
    ["Job done: parcel delivered to {place}.", "Zlecenie wykonane: paczka dostarczona ({place})."],
    ["Done! {n} gold waiting for you.", "Gotowe! Czeka na ciebie {n} złota."],
    ["{n} gold when it's done and you're back here. It's in your Journal.", "{n} złota, gdy skończysz i tu wrócisz. Masz to w Dzienniku."],
    ["Job taken: clear {place}. Come back here for your {n} gold when it's done.", "Przyjęto zlecenie: oczyść {place}. Wróć tu po {n} złota, gdy skończysz."],
    ["Job taken: take the parcel to {place}. Come back here for your {n} gold when it's done.", "Przyjęto zlecenie: zanieś paczkę ({place}). Wróć tu po {n} złota, gdy skończysz."],
    ["Ready: go back to {place}", "Gotowe: wróć do: {place}"],
    ["The way to {place} is lit in gold on your map.", "Droga do: {place} świeci na mapie na złoto."],
    ["Co-op run: {place}", "Wspólna wyprawa: {place}"],
  ];
  if (typeof I18N_STORY !== "undefined") I18N_STORY.pats.push(...P);
})();
