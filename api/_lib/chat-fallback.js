/* =====================================================================
   RÉPONSE LOCALE DU CHAT — aucun fournisseur, aucune clé, aucun réseau.

   Ce n'est pas un faux modèle : c'est un routeur déterministe qui répond
   uniquement avec les faits validés de api/_lib/salle.js. Il garantit que
   POST /api/chat reste utile même si une clé expire, qu'un quota tombe à
   zéro ou qu'un fournisseur est momentanément indisponible.
   ===================================================================== */
import { liveFacts } from "./salle.js";
/* Noël 2026 : la base locale passe Noël en premier, jusqu’au 31/12 23 h 59. */
import { noelActif } from "../../public/assets/js/noel.js";
const NOEL_RE = /noel|cadeau|offrir|sapin|fetes|promo|reduc|6 mois|six mois|3 mois|trois mois|\b149\b|\b99\b/;
const NOEL = "Jusqu’au 31 décembre, Noël passe devant : 6 mois à 149 € au lieu de 250 €, ou 3 mois à 99 € au lieu de 150 €, badge et frais d’inscription compris, plus rien à payer ensuite. Carte en une fois ou en 3x sans frais, ou PayPal ; et ça s’offre, au nom de la personne. [boutons: noel, etudiant, adulte]";
const NOEL_PRIX = "En ce moment, le meilleur prix, c’est Noël : 149 € les 6 mois (250 € d’habitude) ou 99 € les 3 mois (150 €), badge et inscription compris, jusqu’au 31 décembre. Sans engagement ensuite : 36,99€ les 4 semaines en étudiant, carte requise, 44,99€ en adulte. [boutons: noel, etudiant, adulte]";

const normalise = (value) =>
  String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/* Les champs `offres` et `coachs` de salle.js sont écrits POUR LE MODÈLE
   (« Dans l’ordre où on les propose… », « RÈGLE : ne jamais… ») : recopiés
   tels quels, ils montraient des consignes internes aux visiteurs (vu en
   production le 09/10/2026). Le repli parle donc avec ses propres phrases. */
const OFFRES = "Ici l’abonnement tourne par périodes de 4 semaines, sans engagement : l’étudiant paie 36,99€ (carte étudiante requise), l’adulte 44,99€, cours illimités et 5 clubs dans les deux cas. Envie de tout régler d’un coup ? 150€ pour 3 mois, 250€ pour 6, 400€ pour un an. La séance d’essai, elle, reste à 10€.";
const COACHS = "Trois coachs encadrent Saint-Cyprien : Dadi pour la boxe anglaise, le Lady Punch et l’école enfants, Tawee pour la boxe thaï et le K1, Brice pour l’Hyrox, le cross-training et le Boxing Camp.";
const EN = /\b(the|you|your|do|does|have|is|are|how|what|when|where|much|price|classes?|beginners?|hello|hi|open)\b/;

function englishReply(q, f) {
  if (/price|cost|much|membership|offer|pay/.test(q)) return "No-commitment membership, billed every 4 weeks: €36.99 for students (student card required) or €44.99 for adults, with unlimited classes and access to all 5 clubs. Prefer to pay upfront? €150 for 3 months, €250 for 6, €400 for 12. A trial session costs €10. [boutons: etudiant:Student — €36.99, adulte:Adult — €44.99]";
  if (/open|hour|time|when|sunday|saturday/.test(q)) return "We are open Monday to Saturday, 10:00 – 21:30, closed on Sunday. [boutons: planning:See the schedule]";
  if (/where|address|tram|metro|parking|get there/.test(q)) return `${f.adresse} — tram T1, Fer à Cheval stop, 200 m away; metro line A, Saint-Cyprien – République, 600 m away. [boutons: contact:Find us]`;
  if (/beginner|first|trial|start|never/.test(q)) return "Yes — most classes are open to all levels. Come 10 minutes early in sportswear and tell the coach it is your first time: gloves and gear are lent on site, and the trial session costs €10. [boutons: essai:Book a trial, planning:See the schedule]";
  return `I can help with classes, schedule, prices and how to get to ${f.nom}. For anything else, call ${f.telephone}. [boutons: disciplines:See the classes, contact:Contact]`;
}

export function localChatReply(message) {
  const q = normalise(message);
  const f = liveFacts();
  if (EN.test(q) && !/\b(le|la|les|des|est|vous|tu|je|pour|combien|quel|cours|bonjour|salut)\b/.test(q)) return englishReply(q, f);

  if (noelActif() && NOEL_RE.test(q)) return NOEL;
  if (/horaire|ouvert|ferme|heure|dimanche|samedi|soir|midi/.test(q)) {
    return `${f.horaires} [boutons: planning, contact]`;
  }
  if (/enfant|fils|fille|baby|educative|ado|jeune/.test(q)) {
    return "L’école accueille les enfants dès 3 ans : Baby Boxe 3/6 ans, éducative 7/11 ans, ados 12/16 ans et compétiteurs. Dis-moi l’âge de ton enfant, je te donne son créneau. [boutons: enfants, planning]";
  }
  if (/adresse|ou se trouve|c.?est ou|\bou est\b|\bou etes\b|acces|tram|metro|parking|venir|itineraire|rue/.test(q)) {
    return `${f.adresse}. ${f.acces} [boutons: contact, salle]`;
  }
  if (/tarif|prix|combien|abonn|offre|promo|etudiant|comptant|paiement|payer/.test(q)) {
    if (noelActif()) return NOEL_PRIX;
    return `${OFFRES} [boutons: etudiant, adulte, tarifs]`;
  }
  if (/essai|tester|essayer|premiere seance|debuter|debutant|commencer/.test(q)) {
    return `${f.premiere} [boutons: essai, planning, contact]`;
  }
  if (/coach|entraineur|prof|dadi|tawee|brice|encadr|qui (?:donne|fait|enseigne|anime|tient)/.test(q)) {
    return `${COACHS} [boutons: coachs, contact]`;
  }
  if (/discipline|cours|anglaise|thai|k1|kick|grappling|hyrox|cross|lady|camp/.test(q)) {
    return `${f.disciplines} Dis-moi ton objectif, je te dis par quel cours commencer. [boutons: disciplines, planning]`;
  }

  return `Je peux te renseigner sur les cours, les coachs, le planning, les tarifs et l’accès à ${f.nom}. Pour une information non publiée, appelle le ${f.telephone} : je préfère te le dire plutôt que d’inventer. [boutons: disciplines, planning, contact]`;
}

