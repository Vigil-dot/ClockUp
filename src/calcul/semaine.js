// Règles de calcul d'une semaine (cahier des charges, section 6).
import { MINUTES_JOUR, dureeCreneaux, enMinutes, minutesDeNuit, plagesNuit } from './temps.js';
import { ajouterJours, cleAujourdhui, jourDeSemaine, joursDe } from './dates.js';
import { nomFerie } from './feries.js';

export const TYPES = { travail: 'Travaillé', conge: 'Congé payé', maladie: 'Maladie' };

const DUREE_LEGALE = 35 * 60; // au-delà : heures supplémentaires (Code du travail)
const LIMITE_HS25 = 43 * 60; // HS majorées à 25 % jusqu'à la 43e heure, 50 % au-delà

/** Créneaux habituels d'un jour (1 = lundi … 7 = dimanche). */
export const creneauxHabituels = (reglages, jour) => reglages.horaires?.[jour] ?? reglages.horaires?.[String(jour)] ?? [];

export const minutesHabituelles = (reglages, jour) => dureeCreneaux(creneauxHabituels(reglages, jour));

/** Un jour sans rien de saisi n'affiche rien et n'est pas enregistré. */
export function estVide(entree) {
  if (!entree) return true;
  if (entree.type && entree.type !== 'travail') return false;
  return !entree.creneaux?.length && !entree.repas && !entree.primes && !entree.note?.trim();
}

/**
 * Heures au-delà du contrat, selon le Code du travail :
 * - de la base du contrat à 35 h : heures complémentaires (contrats de moins de 35 h), sans majoration ici ;
 * - de 35 h à 43 h : HS 25 % ; au-delà de 43 h : HS 50 %.
 * Les heures structurelles d'un contrat de plus de 35 h (ex. 35 → 39 h) sont déjà payées : pas comptées.
 */
export function heuresSup(total, base) {
  return {
    complementaires: Math.max(0, Math.min(total, DUREE_LEGALE) - base),
    hs25: Math.max(0, Math.min(total, LIMITE_HS25) - Math.max(base, DUREE_LEGALE)),
    hs50: Math.max(0, total - Math.max(base, LIMITE_HS25)),
  };
}

/** Le compteur « Heures complémentaires » n'apparaît que pour un contrat de moins de 35 h. */
export const tempsPartiel = (base) => base < DUREE_LEGALE;

/**
 * Calcule une semaine.
 * @param semaine  { annee, numero }
 * @param jours    { 'AAAA-MM-JJ': { type, creneaux:[{debut,fin}], repas, primes, note } } — doit contenir
 *                 aussi le dimanche précédent (un créneau qui passe minuit déborde sur le lundi).
 * @param reglages réglages fusionnés
 * @param aujourdhui « AAAA-MM-JJ » (pour savoir si la semaine est terminée)
 */
export function calculerSemaine({ semaine, jours = {}, reglages, aujourdhui = cleAujourdhui() }) {
  const dates = joursDe(semaine);
  const nuit = plagesNuit(reglages.nuit);

  // 1. Heures réellement travaillées, coupées à minuit et rangées sur leur vrai jour calendaire.
  const fait = Object.fromEntries(dates.map((c) => [c, { travail: 0, nuit: 0 }]));
  const ajouter = (cle, debut, fin) => {
    if (!fait[cle] || fin <= debut) return;
    fait[cle].travail += fin - debut;
    fait[cle].nuit += minutesDeNuit(debut, fin, nuit);
  };
  for (const cle of [ajouterJours(dates[0], -1), ...dates]) {
    const e = jours[cle];
    if (!e || (e.type ?? 'travail') !== 'travail') continue;
    for (const c of e.creneaux ?? []) {
      const d = enMinutes(c.debut);
      const f = enMinutes(c.fin);
      if (f >= d) ajouter(cle, d, f);
      else {
        ajouter(cle, d, MINUTES_JOUR);
        ajouter(ajouterJours(cle, 1), 0, f);
      }
    }
  }

  // 2. Règles des jours particuliers.
  const t = { total: 0, dimFerie: 0, nuit: 0, repas: 0, primes: 0 };
  const detail = dates.map((cle) => {
    const jour = jourDeSemaine(cle);
    const entree = jours[cle] ?? null;
    const type = entree ? entree.type ?? 'travail' : null;
    const ferie = nomFerie(cle, reglages.feries);
    const habituel = minutesHabituelles(reglages, jour);
    const { travail, nuit: n } = fait[cle];
    let compte; // ce qui entre dans le total de la semaine
    let dimFerie = 0;
    if (ferie && jour <= 5) {
      compte = habituel; // férié en semaine, travaillé ou non : heures habituelles
      dimFerie = travail; // + heures réellement faites au compteur Dim. & Férié
    } else if (type === 'conge' || type === 'maladie') {
      compte = habituel + travail;
    } else {
      compte = travail;
      if (jour === 7 || ferie) dimFerie = travail; // dimanche ou férié du week-end (une seule fois)
    }
    t.total += compte;
    t.dimFerie += dimFerie;
    t.nuit += n;
    t.repas += Number(entree?.repas) || 0;
    t.primes += Number(entree?.primes) || 0;
    return { cle, jour, entree, type, ferie, habituel, travail, nuit: n, dimFerie, compte };
  });

  // 3. Heures sup et récup.
  const base = reglages.baseHebdo;
  const dimanche = dates[6];
  const statut = aujourdhui > dimanche ? 'terminee' : aujourdhui >= dates[0] ? 'en-cours' : 'a-venir';
  // Semaine entièrement vide (aucun jour saisi) : pas de récup (décision du 20/11/2026).
  const vide = dates.every((cle) => estVide(jours[cle]));
  const recup = statut !== 'terminee' ? null : vide ? 0 : Math.max(0, base - t.total);
  return { semaine, dates, base, jours: detail, statut, totaux: { ...t, ...heuresSup(t.total, base), recup } };
}

/** Additionne les découpages de plusieurs semaines (on ne recalcule pas sur le cumul). */
export function totalPeriode(semaines) {
  const p = { complementaires: 0, hs25: 0, hs50: 0, dimFerie: 0, nuit: 0, recup: 0, repas: 0, primes: 0 };
  for (const { totaux } of semaines) for (const k of Object.keys(p)) p[k] += totaux[k] ?? 0;
  return p;
}

/** « Semaine normale » : jours vides (hors fériés) remplis avec les horaires habituels, repas et primes à 0. */
export function remplissageSemaineNormale({ semaine, jours = {}, reglages }) {
  return joursDe(semaine)
    .filter((cle) => estVide(jours[cle]) && !nomFerie(cle, reglages.feries))
    .map((cle) => ({ cle, creneaux: creneauxHabituels(reglages, jourDeSemaine(cle)) }))
    .filter(({ creneaux }) => creneaux.length)
    .map(({ cle, creneaux }) => ({
      cle,
      entree: { type: 'travail', creneaux: creneaux.map((c) => ({ ...c })), repas: 0, primes: 0, note: '' },
    }));
}

/**
 * Créneau qui dépasse minuit (ex. 22:00 → 02:00) : il est coupé à minuit pour être lisible.
 * Le jour garde 22:00 → 00:00 et le lendemain reçoit 00:00 → 02:00 (ajouté à ses horaires).
 * Le calcul ne change pas (chaque heure compte déjà sur son vrai jour).
 * @returns { jour, lendemain } à enregistrer, ou null s'il n'y a rien à couper
 *          (ou si le lendemain est en congé / maladie, ou a déjà 3 créneaux : on ne coupe pas).
 */
export function couperAMinuit(entree, entreeLendemain) {
  if (!entree || (entree.type ?? 'travail') !== 'travail') return null;
  const suites = [];
  const creneaux = (entree.creneaux ?? []).map((c) => {
    const d = enMinutes(c.debut);
    const f = enMinutes(c.fin);
    if (f < d && f !== 0) {
      suites.push({ debut: '00:00', fin: c.fin });
      return { debut: c.debut, fin: '00:00' };
    }
    return { ...c };
  });
  if (!suites.length) return null;
  const base = entreeLendemain ?? { type: 'travail', creneaux: [], repas: 0, primes: 0, note: '' };
  if ((base.type ?? 'travail') !== 'travail') return null;
  const tous = [...suites, ...(base.creneaux ?? [])];
  if (tous.length > 3) return null;
  tous.sort((a, b) => enMinutes(a.debut) - enMinutes(b.debut));
  return { jour: { ...entree, creneaux }, lendemain: { ...base, type: 'travail', creneaux: tous } };
}
