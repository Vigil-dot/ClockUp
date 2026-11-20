// Rappels sans serveur (décision du 20/11/2026) : bandeau à l'ouverture de l'appli
// (jours oubliés, feuille à rendre) + rappels répétés ajoutés à l'agenda du téléphone (agenda.js).
import { ajouterJours, jourDeSemaine, lundiDe, semaineDe, cleSemaine } from './dates.js';
import { nomFerie } from './feries.js';
import { creneauxHabituels, estVide } from './semaine.js';

const NB_JOURS = 7; // on regarde la semaine écoulée
export const DELAI_RAPPELS = 7; // pas de rappel pendant la 1re semaine du profil (20/11/2026)

/**
 * Les rappels commencent une semaine après la création du profil.
 * @param creeLe date de création « AAAA-MM-JJ », '' si inconnue (rappels permis), null tant qu'elle n'est pas lue (aucun rappel)
 */
export function rappelsPermis(aujourdhui, creeLe) {
  if (creeLe == null) return false;
  return !creeLe || aujourdhui >= ajouterJours(creeLe, DELAI_RAPPELS);
}

/**
 * Jours de travail habituels restés vides, sur les 7 derniers jours (aujourd'hui compris
 * seulement après l'heure du rappel). Les fériés et les jours de repos habituels ne comptent pas.
 * @param heure heure actuelle « HH:MM »
 */
export function joursOublies({ aujourdhui, heure, jours, reglages }) {
  const r = reglages.rappelSaisie ?? {};
  if (!r.actif) return [];
  const liste = [];
  for (let i = NB_JOURS; i >= 0; i--) {
    const cle = ajouterJours(aujourdhui, -i);
    if (i === 0 && heure < (r.heure ?? '18:30')) continue;
    if (!creneauxHabituels(reglages, jourDeSemaine(cle)).length) continue;
    if (nomFerie(cle, reglages.feries)) continue;
    if (estVide(jours[cle])) liste.push(cle);
  }
  return liste;
}

/**
 * Feuille à rendre : dans les 3 jours avant le jour choisi (et ce jour-là), si la dernière
 * semaine terminée n'est pas encore marquée rendue.
 * @param rendues Set des semaines rendues (« 2026-46 »)
 */
export function feuilleARendre({ aujourdhui, reglages, rendues }) {
  const r = reglages.rappelFeuille ?? {};
  if (!r.actif) return false;
  const jourDuMois = Number(aujourdhui.slice(8, 10));
  const cible = r.jour ?? 20;
  if (jourDuMois < cible - 3 || jourDuMois > cible) return false;
  const derniereFinie = semaineDe(ajouterJours(lundiDe(semaineDe(aujourdhui)), -1));
  return !rendues.has(cleSemaine(derniereFinie));
}
