/* =====================================================================
   SAINT-CYPRIEN · LA BOULE DU PRIX — le cadran des offres, à Noël (28/12)

   Le cadran d'acier de l'année laisse sa place à une boule de verre rouge
   suspendue à un fil d'or, soufflée à partir de la boule de l'affiche de
   la campagne. Le prix est peint dessus ; une petite boule d'or porte
   l'économie. Quatre choses à savoir :

     · quand l'offre change, la boule TOURNE sur son fil : l'ancien prix
       disparaît par la gauche du verre, le nouveau arrive par la droite ;
     · les deux boules sont de vrais pendules : le défilement les pousse,
       la souris aussi, puis elles se calment (rien ne tourne au repos) ;
     · la guirlande autour de la grande boule compte pour de vrai : une
       lumière par heure qui reste, et une s'éteint à chaque heure ;
     · la carte flottante, en bas à gauche, montre toujours l'AUTRE offre
       que celle du crochet au-dessus de l'assistant (« noel:talon »).

   Appelé par roulette.js quand la première offre est une offre de Noël ;
   après le 31 à minuit, plus rien ici ne sert : le cadran d'acier revient.
   ===================================================================== */
import { BOUTON_NOEL, INCLUS, NOEL_FIN } from "./noel.js?v=1";

const FIN = Date.parse(NOEL_FIN);
const heures = () => Math.max(0, Math.ceil((FIN - Date.now()) / 36e5));

/* ce que dit chaque offre sur la carte : une phrase à elle, jamais celle de la section des abonnements */
const DIT = {
  "6": { nom: "Six mois de cours", suite: "de janvier à juin, réglés d’un coup." },
  "3": { nom: "Trois mois de cours", suite: "le temps de prendre goût au ring." },
};
const mois = (o) => (/6/.test(o.name) ? "6" : "3");
const chiffre = (s) => parseInt(String(s), 10);

function guirlande(n) {
  /* 82 lumières à trois jours de la fin : chacune à sa place sur le cercle, à partir de midi, dans le sens de la montre */
  const N = Math.min(n, 96);
  let c = "";
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 - Math.PI / 2;
    c += `<circle cx="${(100 + Math.cos(a) * 94).toFixed(2)}" cy="${(100 + Math.sin(a) * 94).toFixed(2)}" r="${N > 60 ? 1.55 : 2}" class="nb-l${i % 3}${i === N - 1 ? " nb-suivante" : ""}"/>`;
  }
  return c;
}

export function batirBoule(list, inline, esc) {
  const el = document.createElement(inline ? "div" : "aside");
  el.className = "rdial nb " + (inline ? "rdial--inline nb--page" : "nb--coin");
  el.setAttribute("data-noel-seul", "");
  if (!inline) el.setAttribute("aria-label", "Les offres de Noël");
  const o = list[0], n = heures();
  el.innerHTML = `
    <a class="nb__carte" href="${esc(o.href)}">
      ${inline ? `<span class="nb__scene" aria-hidden="true"><img src="/assets/noel/ring-sapin-1200.webp" srcset="/assets/noel/ring-sapin-640.webp 640w, /assets/noel/ring-sapin-1200.webp 1200w" sizes="(max-width: 860px) 100vw, 640px" width="1200" height="622" alt="" loading="lazy" decoding="async"></span>` : ""}
      <span class="nb__ciel" aria-hidden="true">
        <span class="nb__pendule nb__pendule--or"><i class="nb__fil"></i><span class="nb__or"><img src="/assets/noel/boule-or.webp" width="300" height="300" alt="" loading="lazy" decoding="async"><b class="nb__eco"></b></span></span>
        <span class="nb__pendule nb__pendule--prix"><i class="nb__fil"></i><i class="nb__calotte"></i>
          <svg class="nb__lumieres" viewBox="0 0 200 200">${guirlande(n)}</svg>
          <span class="nb__boule"><img src="/assets/noel/boule-prix.webp" width="560" height="560" alt="" loading="lazy" decoding="async"><b class="nb__prix"></b><i class="nb__reflet"></i></span>
        </span>
      </span>
      <span class="nb__texte">
        <span class="nb__k">Offre de Noël</span>
        <span class="sr-only nb__lu"></span>
        <b class="nb__nom"></b>
        <span class="nb__suite"></span>
        <span class="nb__avant" aria-hidden="true"></span>
        <span class="nb__go">${inline ? BOUTON_NOEL : "J’en profite"} <i aria-hidden="true">→</i></span>
        ${inline ? `<span class="nb__inclus">${INCLUS}</span><span class="nb__heures"></span>` : ""}
      </span>
    </a>`;
  return el;
}

/* ---------------- les pendules : une seule boucle pour toutes les boules de la page ---------------- */
const pendules = [];
let boucle = 0, avant = 0, y0 = 0;
function pas(t) {
  const dt = Math.min(0.034, (t - avant) / 1000 || 0.016); avant = t;
  let vivant = false;
  for (const p of pendules) {
    if (!p.vu) continue;
    p.w += (-p.k * p.a - p.f * p.w) * dt;
    p.a += p.w * dt;
    if (Math.abs(p.a) > 0.02 || Math.abs(p.w) > 0.05) vivant = true; else { p.a = 0; p.w = 0; }
    p.el.style.transform = p.a ? `rotate(${p.a.toFixed(3)}deg)` : "";
  }
  boucle = vivant ? requestAnimationFrame(pas) : 0;
}
const pousser = (f) => {
  let un = false;
  for (const p of pendules) if (p.vu) { p.w = Math.max(-46, Math.min(46, p.w + f * p.g)); un = true; }
  if (un && !boucle) { avant = performance.now(); boucle = requestAnimationFrame(pas); }
};
let ecoute = false;
function ecouter() {
  if (ecoute) return; ecoute = true;
  y0 = scrollY;
  addEventListener("scroll", () => { const d = scrollY - y0; y0 = scrollY; if (d) pousser(Math.max(-40, Math.min(40, d)) * 0.32); }, { passive: true });
}

export function armerBoule(el, list, reduce) {
  const q = (s) => el.querySelector(s);
  const lien = q(".nb__carte"), prix = q(".nb__prix"), eco = q(".nb__eco"), lu = q(".nb__lu"), nom = q(".nb__nom"),
    suite = q(".nb__suite"), avantPrix = q(".nb__avant"), boule = q(".nb__boule"), hs = q(".nb__heures");
  const coin = el.tagName === "ASIDE";
  let i = -1, minuterie = 0, visible = !("IntersectionObserver" in window), dernierTalon = 0;

  const poser = (n) => {
    const o = list[n], p = chiffre(o.price), b = chiffre(o.barre), d = DIT[mois(o)];
    prix.innerHTML = `${p}<i>€</i>`;
    eco.textContent = `−${b - p} €`;
    lu.textContent = `${mois(o)} mois à ${p} € au lieu de ${b} €. `;
    nom.textContent = coin ? `${mois(o)} mois de cours` : d.nom;
    suite.textContent = coin ? "" : d.suite;
    avantPrix.innerHTML = `<s>${b} €</s><em>−${b - p} €</em>`;
    lien.setAttribute("href", o.href);
    el.dataset.offer = String(n);
  };
  const aller = (n) => {
    if (n === i) return;
    if (i < 0 || reduce) { i = n; poser(n); return; }
    i = n;
    boule.classList.remove("nb--arrive"); boule.classList.add("nb--part");
    setTimeout(() => { poser(n); boule.classList.remove("nb--part"); void boule.offsetWidth; boule.classList.add("nb--arrive"); }, 420);
    pousser(coin ? 14 : 9);
  };
  const tour = () => aller((i + 1) % list.length);
  const partir = () => { if (!minuterie && visible && !document.hidden && list.length > 1) minuterie = setInterval(() => { if (coin && Date.now() - dernierTalon < 9000) return; tour(); }, 5200); };
  const cesser = () => { clearInterval(minuterie); minuterie = 0; };

  aller(coin ? 1 : 0);
  /* l'autre coin du ring : le crochet vient de montrer une offre, cette carte montre l'autre */
  if (coin) document.addEventListener("noel:talon", (e) => { dernierTalon = Date.now(); aller(e.detail && e.detail.k ? 0 : 1); });

  const miens = [...el.querySelectorAll(".nb__pendule")].map((e, k) => {
    const p = { el: e, a: 0, w: 0, k: k ? 7.4 : 10.8, f: 0.62, g: k ? 0.72 : 1, vu: false };
    if (!reduce) pendules.push(p);
    return p;
  });
  if (!reduce) {
    ecouter();
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) el.addEventListener("pointermove", (e) => { if (e.movementX) pousser(Math.max(-24, Math.min(24, e.movementX)) * 0.16); }, { passive: true });
  }

  /* la guirlande perd une lumière à chaque heure, page ouverte ou non */
  const svg = q(".nb__lumieres");
  let nh = -1;
  const compter = () => {
    const n = heures();
    if (n === nh) return;
    const avantN = nh; nh = n;
    if (hs) hs.innerHTML = n > 1 ? `<b>${n}</b> lumières autour de la boule : une par heure qui reste. À chaque heure, une s’éteint.` : "La dernière lumière : tout s’éteint à minuit.";
    if (avantN > 0) { const x = svg.querySelector(".nb-suivante"); if (x) x.classList.add("nb-eteinte"); setTimeout(() => { svg.innerHTML = guirlande(n); }, 1400); }
  };
  compter(); setInterval(compter, 20000);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      miens.forEach((p) => { p.vu = visible; });
      el.classList.toggle("nb--vue", visible);
      if (visible) { partir(); if (!reduce) pousser(18); } else cesser();
    }, { threshold: 0.2 }).observe(el);
  } else { miens.forEach((p) => { p.vu = true; }); partir(); }
  document.addEventListener("visibilitychange", () => (document.hidden ? cesser() : partir()));
}
