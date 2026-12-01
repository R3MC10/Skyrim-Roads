/* i18n_fightrng.js: Polish for the "Fights don't depend on the pictures" patch note (vrand.js). Loaded before i18n.js. */
var I18N_EXTRA = typeof I18N_EXTRA !== "undefined" ? I18N_EXTRA : { words: {}, pat: [] };
(() => {
  const WORDS = {
    "Fights don't depend on the pictures": "Walki nie zależą od obrazków",
    "Sparks, blood, arrows, snow, screen shake and music used to borrow the same dice the fight rolls with. So how much your phone drew (screen size, quality, frame rate) could quietly change what an enemy did next, and party members' phones or a Retry could drift apart.":
      "Iskry, krew, strzały, śnieg, trzęsienie ekranu i muzyka pożyczały te same kości, którymi rzuca walka. Przez to to, ile rysował twój telefon (rozmiar ekranu, jakość, liczba klatek), mogło po cichu zmienić kolejny ruch wroga, a telefony drużyny albo Ponowna próba mogły się rozjechać.",
    "Now the pictures and sounds roll their own dice. A fight plays out the same whatever is on screen, and each fight's sparks and blood look the same every time you watch it.":
      "Teraz obrazki i dźwięki rzucają własnymi kośćmi. Walka toczy się tak samo bez względu na to, co jest na ekranie, a iskry i krew w danej walce wyglądają tak samo za każdym razem.",
  };
  for (const [k, v] of Object.entries(WORDS)) if (!(k in I18N_EXTRA.words)) I18N_EXTRA.words[k] = v;
})();
