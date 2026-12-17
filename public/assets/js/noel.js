/* =====================================================================
   SAINT-CYPRIEN · noel.js — les Offres de Noël 2026, et tout ce qui en dépend

   UNE constante décide de tout : NOEL_FIN. Elle est lue
     · au BUILD par les composants Astro (src/components/Noel*.astro) et la
       page de discipline : un build lancé après cette heure ne publie plus
       rien de Noël ;
     · dans le NAVIGATEUR par le script de tête (NoelTete.astro), qui pose
       html[data-noel] tant que l'heure n'est pas passée, html[data-noel-fini]
       ensuite : le CSS efface alors tout [data-noel-seul], sans nouveau build ;
     · par ce module, pour le cadran, la barre, le menu et le panneau.
   scripts/garde-noel.mjs fait tomber le build si la date est recopiée.

   LES FAITS viennent de la boutique (/offre-noel et /api/products, relus
   le 14/12/2026) : noel-6-mois 149 € (le comptant 6 mois est à 250 €),
   noel-3-mois 99 € (le comptant 3 mois est à 150 €), badge et frais
   d'inscription compris, aucun prélèvement ensuite. Le prix barré est donc
   un vrai prix : celui qu'on paie le reste de l'année.
   ===================================================================== */

export const NOEL_FIN = "2026-12-31T23:59:59+01:00";
const FIN = Date.parse(NOEL_FIN);

/** Vrai tant que l'offre court. `t` permet de tester une autre heure. */
export const noelActif = (t = Date.now()) => t < FIN;

/* Le texte du bouton est imposé, mot pour mot, sur tout le réseau. */
export const BOUTON_NOEL = "JE PROFITE DES OFFRES DE NOËL";
export const INCLUS = "Badge et frais d’inscription inclus";

/* UTM : la source dit le site, le support l'endroit du clic, le contenu
   (quand il y en a un) la page ou le choix « pour moi / cadeau ». */
const PAGE = "https://boutique.boxingcenter.fr/offre-noel";
export function lienNoel(support, contenu = "") {
  const q = new URLSearchParams({ utm_source: "club-boxe-toulouse.com", utm_medium: support, utm_campaign: "noel-2026" });
  if (contenu) q.set("utm_content", contenu);
  return `${PAGE}?${q}`;
}

/* Les deux formules, dans l'ordre imposé : six mois, puis trois. */
export const OFFRES_NOEL = [
  { cle: "noel-6", duree: "6 mois", prix: 149, barre: 250, eco: "101 € économisés, moins de 25 € par mois", mois: "moins de 25 € le mois" },
  { cle: "noel-3", duree: "3 mois", prix: 99, barre: 150, eco: "51 € économisés", mois: "33 € le mois" },
];

/** Le prix tel qu'on le voit (149, « € » collé, 250 barré) et tel qu'on
    l'entend : un lecteur d'écran dit « 149 euros au lieu de 250 euros ». */
/** L'économie qui saute aux yeux (Eddy, 15/12) : un tampon rouge, l'équivalent mensuel en italique. */
export const ecoNoel = (o) => `<span class="noel-eco" aria-hidden="true"><b>−${o.barre - o.prix} €</b><i>${o.mois}</i></span>`;

export function prixNoel(o) {
  return `<span class="noel-prix"><span class="noel-prix__vu" aria-hidden="true"><b>${o.prix}</b><i>€</i><s>${o.barre} €</s></span><span class="sr-only">${o.prix} euros au lieu de ${o.barre} euros</span></span>`;
}

/* Le compte des jours, au calendrier de Paris : « J-17 » le 14 décembre,
   « dernier jour » le 31. */
const JOUR_PARIS = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });
export function joursRestants(t = Date.now()) {
  const [j, m, a] = JOUR_PARIS.format(new Date(t)).split("/").map(Number);
  return Math.round((Date.UTC(2026, 11, 31) - Date.UTC(a, m - 1, j)) / 864e5);
}
export function compte(t = Date.now()) {
  const n = joursRestants(t);
  if (n <= 0) return { court: "dernier jour", long: "Dernier jour : l’offre s’arrête ce soir à minuit" };
  return { court: `J-${n}`, long: n === 1 ? "Un seul jour encore : fin demain à minuit" : `Plus que ${n} jours pour en profiter` };
}

/* Pages où rien ne s'ouvre tout seul : on y vient chercher une adresse, un
   horaire, un formulaire ou un texte légal. */
const PAGES_CALMES = new Set(["contact", "plannings", "mentions-legales", "seance-offerte"]);

/* ===================== LE CADRAN S'OUVRE EN GRAND =====================
   Le cadran flottant reste le rappel discret de toujours. À Noël, une fois
   par 24 h, quand le visiteur a montré qu'il lit (45 % de la page, ou 12 s)
   ou qu'il s'apprête à partir (souris vers les onglets, sur ordinateur), il
   s'ouvre en grand : un panneau en bas d'écran sur téléphone (40 % au
   plus), une carte au centre sur ordinateur. Jamais au premier affichage,
   jamais sur contact, planning, séance offerte ou mentions.
   <dialog> + showModal() : la page devient inerte, Échap ferme, le focus
   revient où il était. */
const CLE_PANNEAU = "bcs-noel-panneau";

function dejaVu() {
  try { return Date.now() - Number(localStorage.getItem(CLE_PANNEAU) || 0) < 864e5; }
  catch (e) { return true; /* sans mémoire, on ne promet pas « une fois par jour » : on s'abstient */ }
}
function marquerVu() {
  try { localStorage.setItem(CLE_PANNEAU, String(Date.now())); } catch (e) { /* rien */ }
}

/* l'échéancier 3x aux vraies dates (noel-saison.js) ; sans lui, la règle écrite */
const troisFois = () => (window.NoelEcheancier ? window.NoelEcheancier(149).join(", ") : "49,68 € aujourd’hui, puis 49,66 € à 30 et 60 jours");

function panneauHTML() {
  const c = compte();
  const lignes = OFFRES_NOEL.map((o) => `
      <li class="noel-pop__offre">
        <span class="noel-pop__duree">${o.duree}</span>
        ${prixNoel(o)}
        ${ecoNoel(o)}
      </li>`).join("");
  return `
    <button class="noel-pop__x" type="button" data-noel-fermer aria-label="Fermer les offres de Noël"><span aria-hidden="true">✕</span></button>
    <div class="noel-pop__visuel"><img src="/assets/noel/ring-sapin-640.webp" srcset="/assets/noel/ring-sapin-640.webp 640w, /assets/noel/ring-sapin-1200.webp 1200w" sizes="(max-width: 760px) 100vw, 640px" width="1200" height="622" alt="" decoding="async" /></div>
    <div class="noel-pop__boite">
      <p class="noel-pop__kicker">Offres de Noël · ${c.court}</p>
      <h2 class="noel-pop__titre" id="noel-pop-titre" data-pour-moi="Ton hiver sur le ring, rive gauche." data-cadeau="Offre-lui son hiver sur le ring.">Ton hiver sur le ring, rive gauche.</h2>
      <div class="noel-pop__pour" role="radiogroup" aria-label="Pour qui ?">
        <button type="button" role="radio" aria-checked="true" data-pour="pour-moi">C’est pour moi</button>
        <button type="button" role="radio" aria-checked="false" data-pour="cadeau">C’est un cadeau</button>
      </div>
      <ul class="noel-pop__offres">${lignes}</ul>
      <p class="noel-pop__inclus">${INCLUS} · <span data-pour-moi="rien ne se prélève ensuite" data-cadeau="on l’inscrit à son nom, le badge l’attend au comptoir">rien ne se prélève ensuite</span></p>
      <p class="noel-pop__3x">En 3x par carte, les 6 mois : ${troisFois()}</p>
      <a class="btn btn--noel noel-pop__go" href="${lienNoel("popup", "pour-moi")}"><span>${BOUTON_NOEL}</span></a>
      <p class="noel-pop__pied">Carte en une fois ou en 3x sans frais · PayPal en une fois, ou en 3x si ton compte y a droit.</p>
    </div>`;
}

function ouvrirPanneau(cadran) {
  if (document.querySelector("dialog.noel-pop")) return;
  const d = document.createElement("dialog");
  d.className = "noel-pop";
  /* la molette appartient au pop-up (17/12) : Lenis la laissait à la page, qui défilait derrière */
  d.setAttribute("data-lenis-prevent", "");
  d.setAttribute("aria-labelledby", "noel-pop-titre");
  d.setAttribute("aria-modal", "true");
  d.innerHTML = panneauHTML();
  document.body.appendChild(d);

  const go = d.querySelector(".noel-pop__go");
  const choisir = (pour) => {
    d.querySelectorAll("[data-pour]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.pour === pour)));
    const attr = pour === "cadeau" ? "data-cadeau" : "data-pour-moi";
    d.querySelectorAll("[data-cadeau]").forEach((el) => { el.textContent = el.getAttribute(attr); });
    go.setAttribute("href", lienNoel("popup", pour));
  };
  d.querySelectorAll("[data-pour]").forEach((b) => b.addEventListener("click", () => choisir(b.dataset.pour)));
  d.querySelector(".noel-pop__pour").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const autre = d.querySelector('[data-pour][aria-checked="false"]');
    choisir(autre.dataset.pour); autre.focus(); e.preventDefault();
  });

  const fermer = () => { if (d.open) d.close(); };
  d.querySelector("[data-noel-fermer]").addEventListener("click", fermer);
  d.addEventListener("click", (e) => { if (e.target === d) fermer(); });   /* clic sur le voile */
  d.addEventListener("close", () => {
    window.BC?.lenis?.start();
    document.documentElement.classList.remove("noel-pop-ouvert");
    cadran?.classList.remove("is-hidden-noel");
    setTimeout(() => d.remove(), 400);
  });

  cadran?.classList.add("is-hidden-noel");
  /* noel-pop-vu : l'assistant ne se présente plus pendant cette visite */
  document.documentElement.classList.add("noel-pop-ouvert", "noel-pop-vu");
  window.BC?.lenis?.stop();
  d.showModal();
  d.querySelector('[data-pour="pour-moi"]')?.focus();
  marquerVu();
}

function armerPanneau(cadran) {
  if (PAGES_CALMES.has(document.body.dataset.page || "") || document.querySelector("main form")) return;
  if (dejaVu() || typeof HTMLDialogElement !== "function") return;

  let fait = false, minuterie = 0;
  /* un seul appel à la fois : ni sur le menu, ni sur l'assistant ou sa
     bulle, ni pendant qu'on tape */
  const occupe = () =>
    document.documentElement.classList.contains("is-menu-open") ||
    /* l'assistant de Saint-Cyprien est ouvert quand #scchat porte .is-open
       (le conteneur existe toujours, sans attribut hidden) */
    document.querySelector("#scchat.is-open, .bc-amorce") ||
    (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
  const declencher = () => {
    if (fait || !noelActif() || occupe()) return;
    fait = true;
    clearTimeout(minuterie);
    removeEventListener("scroll", auDefilement);
    document.removeEventListener("mouseout", alaSortie);
    ouvrirPanneau(cadran);
  };
  const auDefilement = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    if (h > 0 && scrollY / h >= 0.45) declencher();
  };
  const alaSortie = (e) => { if (!e.relatedTarget && e.clientY <= 0) declencher(); };

  minuterie = setTimeout(declencher, 12000);
  addEventListener("scroll", auDefilement, { passive: true });
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) document.addEventListener("mouseout", alaSortie);
}

/* ===================== LE CADRAN EN TENUE DE NOËL =====================
   Appelée par roulette.js : les offres du cadran, Noël d'abord ; l'étudiant
   et l'adulte suivent, dans leur ordre. */
export function offresCadran(quotidiennes) {
  if (!noelActif()) return quotidiennes;
  return OFFRES_NOEL.map((o) => ({
    price: `${o.prix}€`,
    name: `Noël · ${o.duree}`,
    detail: `badge inclus · réglé une fois`,
    barre: `${o.barre} €`,
    href: lienNoel("piege", "cadran-" + o.cle),
    cta: "J’en profite",
    noel: true,
  })); /* Noël seul (Eddy, 15/12) : étudiant et adulte reviennent sur le cadran à minuit le 31 */
}

/** L'entrée de Noël dans la barre (un lien de plus, doré) et dans le menu
    (le bouton du site, en or) : rien après l'heure. */
export function boutonNav(ou) {
  if (!noelActif()) return "";
  /* à Noël, la pilule remplace « Je m’abonne » (Eddy, 15/12) */
  if (ou === "cta") return `<a class="btn nav__cta noel-pilule" href="${lienNoel("nav", "pilule")}" aria-label="Offre de Noël : 6 mois à 149 € au lieu de 250 €, 101 € de moins"><span class="noel-pilule__k" aria-hidden="true">★ Noël · 6 mois</span><b>149 €</b><em>−101 €</em></a>`;
  return ou === "menu"
    ? `<a class="btn btn--noel" href="${lienNoel("nav", "menu")}"><span>Offres de Noël</span></a>`
    : `<a class="nav__noel" href="${lienNoel("nav", "barre")}" aria-label="Offres de Noël"><span class="noel-nav__etoile" aria-hidden="true">★</span>Noël</a>`;
}

/* Les grilles de prix (/tarifs/, /activites/) prennent ces deux cartes en
   tête, devant l'étudiant et l'adulte. */
export const CARTES_NOEL = [
  { ...OFFRES_NOEL[0], nom: "Noël · 6 mois", accroche: "Six mois de cours, réglés une fois, rien derrière", items: ["Cours illimités, accès libre de 10h à 21h30", "Les 5 salles du réseau Boxing Center", "Badge et frais d’inscription inclus"] },
  { ...OFFRES_NOEL[1], nom: "Noël · 3 mois", accroche: "Trois mois pour te faire la main, sans prélèvement", items: ["Cours illimités, accès libre de 10h à 21h30", "Les 5 salles du réseau Boxing Center", "Badge et frais d’inscription inclus"] },
];
export const cartesNoel = () => (noelActif() ? CARTES_NOEL : []);

/** Point d'entrée, appelé par site.js une fois le cadran posé. */
const PHRASE_FAQ = `Jusqu’au 31\u00a0décembre, Noël passe devant\u00a0: <a class="noel-lien" href="${lienNoel("faq")}" target="_blank" rel="noopener"><strong>6\u00a0mois à 149\u00a0€</strong></a> au lieu de 250\u00a0€, <a class="noel-lien" href="${lienNoel("faq")}" target="_blank" rel="noopener"><strong>3\u00a0mois à 99\u00a0€</strong></a> au lieu de 150\u00a0€, badge et frais d’inscription inclus, payés une fois.`;
/* FAQ (Eddy, 17/12 : « 2. yes ») — dans une réponse qui donne un prix courant (abonnement ou badge), l'offre de Noël passe
   devant : sa phrase se pose juste avant la phrase du prix (un « Oui. » reste en tête), la réponse reste
   entière, et la phrase s'efface d'elle-même à minuit le 31 ([data-noel-seul]). Les FAQ que la page
   écrit après coup (tarifs, contact) sont suivies. */
function faqNoel() {
  const PRIX = /(36|44|34)[,.]99/;
  const poser = () => document.querySelectorAll(".faq details, .dp-faq details, details.faq, .faq > section, .faq__item").forEach((d) => {
    if (d.querySelector(".noel-faq")) return;
    const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement && n.parentElement.closest("summary, h3, .faq__q") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const m = PRIX.exec(n.data);
      if (!m) continue;
      /* le début de la phrase du prix ; si elle renvoie à la précédente (« Elle ouvre le tarif… »), on remonte
         d'une phrase : la phrase de Noël ne coupe jamais un pronom de ce qu'il désigne */
      const bord = (x) => Math.max(x.lastIndexOf(". "), x.lastIndexOf("? "), x.lastIndexOf("! "));
      let k = bord(n.data.slice(0, m.index));
      while (k >= 0 && /^(?:(?:Elles?|Ils?|Celle|Celui|Ceux|Cela|Ce)\b|C[’'])/.test(n.data.slice(k + 2))) k = bord(n.data.slice(0, k));
      const suite = k < 0 ? n : n.splitText(k + 2);
      const s = document.createElement("span");
      s.className = "noel-phrase noel-faq";
      s.setAttribute("data-noel-seul", "");
      s.innerHTML = PHRASE_FAQ + " ";
      suite.parentNode.insertBefore(s, suite);
      break;
    }
  });
  poser();
  addEventListener("load", poser);
  document.querySelectorAll(".faq, .dp-faq").forEach((z) => new MutationObserver(poser).observe(z, { childList: true, subtree: true }));
}
export function monterNoel({ cadran } = {}) {
  if (!noelActif()) {
    document.documentElement.removeAttribute("data-noel");
    return;
  }
  armerPanneau(cadran);
  faqNoel();
  /* la nuit du 31 tombe pendant que la page est ouverte : on éteint */
  const reste = FIN - Date.now();
  if (reste < 2 ** 31 - 1) setTimeout(() => {
    document.documentElement.removeAttribute("data-noel");
    document.documentElement.setAttribute("data-noel-fini", "");
  }, reste + 1000);
}
/* LA VITRINE DES DEUX AFFICHES (Eddy, 17/12 au soir : « now applicable to all the websites ») — au-dessus du
   bouton de l'assistant, le bloc du prix de l'affiche (le talon) grandit en affiche entière, six mois puis trois,
   et redevient talon ; jamais pendant que l'assistant est ouvert (public/assets/js/noel-vitrine.js). */
if (typeof document !== "undefined" && noelActif()) {
  window.NOEL_VITRINE = { fin: NOEL_FIN, source: "club-boxe-toulouse.com", images: "/assets/img/noel/vitrine/", ancre: "#scchat-launcher, a.chatbot, button.chatbot", chat: "#scchat.is-open, .bc-amorce",
    muet: () => !!(window.NOEL_SAISON && window.NOEL_SAISON.muet && window.NOEL_SAISON.muet()) };
  if (!document.querySelector('link[href*="noel-vitrine.css"]')) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/assets/css/noel-vitrine.css?v=3"; document.head.appendChild(l); }
  if (!document.querySelector('script[src*="noel-vitrine.js"]')) { const s = document.createElement("script"); s.src = "/assets/js/noel-vitrine.js?v=3"; s.defer = true; document.head.appendChild(s); }
}
