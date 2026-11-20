// Dates (clés « AAAA-MM-JJ ») et semaines ISO : la semaine 1 contient le premier jeudi de l'année,
// et une semaine appartient à l'année de son jeudi (semaines à cheval sur deux années).

const JOUR_MS = 86400000;

export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
export const JOURS_COURTS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

const versCle = (date) => date.toISOString().slice(0, 10);
const depuisCle = (cle) => new Date(`${cle}T00:00:00Z`);

/** Date du jour sur le téléphone (heure locale). */
export function cleAujourdhui(maintenant = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${maintenant.getFullYear()}-${p(maintenant.getMonth() + 1)}-${p(maintenant.getDate())}`;
}

export const ajouterJours = (cle, n) => versCle(new Date(depuisCle(cle).getTime() + n * JOUR_MS));

/** 1 = lundi … 7 = dimanche */
export const jourDeSemaine = (cle) => ((depuisCle(cle).getUTCDay() + 6) % 7) + 1;

export const numeroJour = (cle) => Number(cle.slice(8, 10));

function lundiSemaine1(annee) {
  const quatreJanvier = versCle(new Date(Date.UTC(annee, 0, 4)));
  return ajouterJours(quatreJanvier, 1 - jourDeSemaine(quatreJanvier));
}

/** 52 ou 53 */
export function nombreSemaines(annee) {
  return Math.round((depuisCle(lundiSemaine1(annee + 1)) - depuisCle(lundiSemaine1(annee))) / (7 * JOUR_MS));
}

/** Semaine { annee, numero } contenant cette date. */
export function semaineDe(cle) {
  const jeudi = ajouterJours(cle, 4 - jourDeSemaine(cle));
  const annee = Number(jeudi.slice(0, 4));
  const numero = Math.floor((depuisCle(jeudi) - depuisCle(lundiSemaine1(annee))) / (7 * JOUR_MS)) + 1;
  return { annee, numero };
}

export const lundiDe = ({ annee, numero }) => ajouterJours(lundiSemaine1(annee), (numero - 1) * 7);

/** Les 7 dates de la semaine, du lundi au dimanche. */
export const joursDe = (semaine) => Array.from({ length: 7 }, (_, i) => ajouterJours(lundiDe(semaine), i));

export const semaineVoisine = (semaine, decalage) => semaineDe(ajouterJours(lundiDe(semaine), 7 * decalage));

export const memeSemaine = (a, b) => a.annee === b.annee && a.numero === b.numero;

/** Mois en 3 lettres (bouton « rendue ») et mois complets (récapitulatif). */
export const MOIS_3 = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
export const MOIS_PAIE = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

/** Décale un mois « AAAA-MM » de n mois. */
export function moisVoisin(mois, n) {
  const total = Number(mois.slice(0, 4)) * 12 + Number(mois.slice(5, 7)) - 1 + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

/**
 * Mois de paie proposé pour une semaine (« AAAA-MM ») : les feuilles sont rendues vers le 22,
 * donc une semaine qui finit au plus tard le 22 va dans ce mois, sinon dans le mois suivant.
 */
export function moisDePaieParDefaut(semaine) {
  const dimanche = ajouterJours(lundiDe(semaine), 6);
  const mois = dimanche.slice(0, 7);
  return Number(dimanche.slice(8, 10)) <= 22 ? mois : moisVoisin(mois, 1);
}

/** Repère des semaines d'avant la création du profil, marquées rendues d'office (décision du 20/11/2026). */
export const AVANT_CLOCKUP = 'avant';

/**
 * Semaines d'avant la création du profil : de la semaine 1 de l'année en cours (ou de 8 semaines avant,
 * si c'est plus tôt, pour la liste de « Ma feuille ») jusqu'à la semaine précédente.
 */
export function semainesAvant(enCours) {
  const liste = [];
  let s = semaineVoisine(enCours, -8);
  if (s.annee === enCours.annee) s = { annee: enCours.annee, numero: 1 };
  while (!(s.annee === enCours.annee && s.numero === enCours.numero)) {
    liste.push(s);
    s = semaineVoisine(s, 1);
  }
  return liste;
}

/** Clé d'une semaine : « 2026-07 » (utilisée pour les semaines rendues). */
export const cleSemaine = ({ annee, numero }) => `${annee}-${String(numero).padStart(2, '0')}`;

/** Semaine { annee, numero } à partir de sa clé « 2026-07 ». */
export const semaineDeCle = (cle) => ({ annee: Number(cle.slice(0, 4)), numero: Number(cle.slice(5)) });

const jourTexte = (cle) => (numeroJour(cle) === 1 ? '1er' : String(numeroJour(cle)));
const mois = (cle, noms) => noms[Number(cle.slice(5, 7)) - 1];
const an = (cle) => cle.slice(0, 4);

/** « 9 – 15 novembre 2026 », « 28 décembre 2026 – 3 janvier 2027 » ; court : « 9 – 15 nov. » */
export function libelleDates(semaine, { court = false } = {}) {
  const noms = court ? MOIS_COURTS : MOIS;
  const [a, b] = [lundiDe(semaine), ajouterJours(lundiDe(semaine), 6)];
  const fin = `${jourTexte(b)} ${mois(b, noms)}`;
  if (court) return a.slice(5, 7) === b.slice(5, 7) ? `${jourTexte(a)} – ${fin}` : `${jourTexte(a)} ${mois(a, noms)} – ${fin}`;
  if (an(a) !== an(b)) return `${jourTexte(a)} ${mois(a, noms)} ${an(a)} – ${fin} ${an(b)}`;
  if (a.slice(5, 7) !== b.slice(5, 7)) return `${jourTexte(a)} ${mois(a, noms)} – ${fin} ${an(b)}`;
  return `${jourTexte(a)} – ${fin} ${an(b)}`;
}

/** « Jeudi 12 novembre » */
export const libelleJour = (cle) => `${JOURS[jourDeSemaine(cle) - 1]} ${jourTexte(cle)} ${mois(cle, MOIS)}`;
