// Heures et durées. Tout est compté en minutes entières (pas d'arrondi flottant).

export const MINUTES_JOUR = 24 * 60;

/** « 08:30 » → 510 */
export function enMinutes(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + m;
}

/** 525 → « 8h45 », 0 → « 0h00 » */
export function formaterDuree(minutes) {
  const m = Math.max(0, Math.round(minutes));
  return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
}

/** 525 → « 8,75 » ; 240 → « 4 » ; 90 → « 1,5 » (heures décimales, sans zéros inutiles). */
export function heuresDecimales(minutes) {
  return (Math.round((Math.max(0, minutes) / 60) * 100) / 100).toString().replace('.', ',');
}

// Affichage des durées dans l'appli : 'decimal' (8,75 — par défaut) ou 'heures' (8h45), réglable dans Paramètres.
let formatAffichage = 'decimal';
export function reglerFormatDurees(format) {
  formatAffichage = format === 'heures' ? 'heures' : 'decimal';
}
/** Durée telle qu'affichée dans l'appli, selon le réglage « Affichage des heures ». */
export const afficherDuree = (minutes) => (formatAffichage === 'heures' ? formaterDuree(minutes) : heuresDecimales(minutes));

/** Durée d'un créneau ; s'il finit avant de commencer, il passe minuit. Début = fin → 0. */
export function dureeCreneau({ debut, fin }) {
  const d = enMinutes(debut);
  const f = enMinutes(fin);
  return f >= d ? f - d : f + MINUTES_JOUR - d;
}

export const passeMinuit = ({ debut, fin }) => enMinutes(fin) < enMinutes(debut);

export const dureeCreneaux = (creneaux = []) => creneaux.reduce((t, c) => t + dureeCreneau(c), 0);

/** Plage de nuit (« 21:00 » → « 06:00 ») découpée en intervalles d'une même journée. */
export function plagesNuit({ debut, fin }) {
  const d = enMinutes(debut);
  const f = enMinutes(fin);
  if (d === f) return [];
  return d < f ? [[d, f]] : [[0, f], [d, MINUTES_JOUR]];
}

const recouvrement = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));

/** Minutes de nuit dans l'intervalle [debut, fin] d'une même journée (en minutes). */
export function minutesDeNuit(debut, fin, plages) {
  return plages.reduce((t, [a, b]) => t + recouvrement(debut, fin, a, b), 0);
}

/**
 * Alertes de saisie (pas des blocages) :
 * - « minuit » : le créneau finit le lendemain (à confirmer) ;
 * - « vide » : début = fin ;
 * - « chevauchement » : deux créneaux se recouvrent.
 */
export function controlerCreneaux(creneaux = []) {
  const alertes = [];
  const intervalles = creneaux.map((c, i) => {
    const d = enMinutes(c.debut);
    const f = enMinutes(c.fin);
    if (f === d) alertes.push({ type: 'vide', creneaux: [i + 1] });
    else if (f < d && f !== 0) alertes.push({ type: 'minuit', creneaux: [i + 1] }); // fin à 00:00 = fin de journée
    return [d, f < d ? f + MINUTES_JOUR : f];
  });
  for (let i = 0; i < intervalles.length; i++) {
    for (let j = i + 1; j < intervalles.length; j++) {
      if (recouvrement(...intervalles[i], ...intervalles[j]) > 0) alertes.push({ type: 'chevauchement', creneaux: [i + 1, j + 1] });
    }
  }
  return alertes;
}

/** Total d'heures avec son unité : « 47 h » en décimal, « 47h30 » en heures. */
export function afficherTotal(minutes) {
  const t = afficherDuree(minutes);
  return t.includes('h') ? t : `${t} h`;
}

/** Durée d'un contrat : « 39 h », « 37h30 ». */
export const afficherBase = (minutes) => (minutes % 60 ? formaterDuree(minutes) : `${heuresDecimales(minutes)} h`);
