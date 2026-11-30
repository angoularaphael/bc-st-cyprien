/* =====================================================================
   SAINT-CYPRIEN · partenaires.js — « Partenaires du club »

   La page est écrite en clair dans le HTML (les six fiches, l’affiche,
   les coordonnées) : elle se lit même si le JS tombe. Ce module ne fait
   que brancher les moteurs partagés de site.js, comme les autres pages.
   ===================================================================== */
function boot() {
  window.BC.reveal(document);
  window.BC.magnetic(document);
  window.BC.spotlight(".phero", ".phero__spot");

  const start = () => window.BC.refresh();
  window.addEventListener("load", start);
  setTimeout(start, 500);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
