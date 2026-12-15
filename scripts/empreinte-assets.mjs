/* =====================================================================
   L'EMPREINTE DES ASSETS — pour que ce qui est poussé ARRIVE chez le
   visiteur déjà venu.

   LE DÉFAUT, mesuré le 15/12/2026.
   Les pages appellent leurs feuilles et leurs scripts avec un numéro écrit
   à la main (« ?v=b59 », « ?v=33 »…). Ce numéro est la CLÉ DE CACHE du
   navigateur ; le serveur sert ces fichiers en « immutable » (un an) ou
   pour sept jours. Tant que le numéro ne bouge pas, un visiteur déjà venu
   ne retélécharge rien : les correctifs poussés depuis sa première visite
   restent invisibles pour lui. Le 15/12, la cloche, le 3x du panneau et
   la saison de Noël étaient en ligne… et absents chez tous ceux qui
   étaient passés depuis le 14.

   LA RÉPONSE : le numéro devient l'empreinte du contenu réel des fichiers
   servis. Il change exactement quand un CSS, un JS ou une police change,
   et pas autrement — le cache reste utile, il ne ment plus. (Même
   logique que Ramonville depuis le 25/08 ; ici, on ne touche qu'aux
   appels LOCAUX : une adresse absolue — vignette de partage, vidéo — ne
   bouge jamais.)

   Il tourne en dernier, sur dist/ : il empreinte ce qui part vraiment.
   ===================================================================== */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DIST = "dist";
const SERVI = /\.(css|m?js|woff2?)$/i;         // ce dont le contenu change le rendu
const PORTEUR = /\.(html|m?js|css)$/i;          // là où des appels peuvent se trouver
/* un appel local : juste après un guillemet ou une parenthèse, un chemin sans
   « : » (donc jamais https://…), vers un CSS, un JS ou une police */
const APPEL = /(["'`(])((?:\.{0,2}\/)?[\w./-]+\.(?:css|m?js|woff2?))\?v=[A-Za-z0-9._-]+/g;

function parcourir(dir, sur) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) parcourir(p, sur);
    else sur(p);
  }
}

/* 1. L'empreinte : chaque asset servi, chemin et contenu, dans un ordre stable. */
const assets = [];
parcourir(DIST, (p) => { if (SERVI.test(p)) assets.push(p); });
assets.sort();
const h = createHash("sha256");
for (const p of assets) {
  h.update(path.relative(DIST, p).replace(/\\/g, "/"));
  h.update(fs.readFileSync(p));
}
const empreinte = h.digest("hex").slice(0, 8);

/* 2. Elle remplace chaque numéro écrit à la main, dans le HTML, le JS et le CSS. */
let fichiers = 0, appels = 0;
parcourir(DIST, (p) => {
  if (!PORTEUR.test(p)) return;
  const avant = fs.readFileSync(p, "utf8");
  let n = 0;
  const apres = avant.replace(APPEL, (_, q, chemin) => { n++; return `${q}${chemin}?v=${empreinte}`; });
  if (apres !== avant) { fs.writeFileSync(p, apres); fichiers++; appels += n; }
});

console.log(`[empreinte] v=${empreinte} — ${appels} appel(s) dans ${fichiers} fichier(s), calculée sur ${assets.length} asset(s)`);
