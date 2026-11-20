// Jours fériés français, calculés automatiquement (régime national ou Alsace-Moselle).
import { ajouterJours } from './dates.js';

/** Dimanche de Pâques (algorithme de Meeus / Jones / Butcher). */
export function paques(annee) {
  const a = annee % 19;
  const b = Math.floor(annee / 100);
  const c = annee % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31);
  const jour = ((h + l - 7 * m + 114) % 31) + 1;
  return `${annee}-${String(mois).padStart(2, '0')}-${String(jour).padStart(2, '0')}`;
}

const cache = new Map();

/** Map « AAAA-MM-JJ » → nom du jour férié. */
export function joursFeries(annee, regime = 'national') {
  const cle = `${annee}|${regime}`;
  if (cache.has(cle)) return cache.get(cle);
  const p = paques(annee);
  const d = (mmjj) => `${annee}-${mmjj}`;
  const liste = [
    [d('01-01'), 'Jour de l’an'],
    [ajouterJours(p, 1), 'Lundi de Pâques'],
    [d('05-01'), 'Fête du Travail'],
    [d('05-08'), 'Victoire 1945'],
    [ajouterJours(p, 39), 'Ascension'],
    [ajouterJours(p, 50), 'Lundi de Pentecôte'],
    [d('07-14'), 'Fête nationale'],
    [d('08-15'), 'Assomption'],
    [d('11-01'), 'Toussaint'],
    [d('11-11'), 'Armistice'],
    [d('12-25'), 'Noël'],
  ];
  if (regime === 'alsace-moselle') liste.push([ajouterJours(p, -2), 'Vendredi saint'], [d('12-26'), 'Saint-Étienne']);
  const resultat = new Map(liste);
  cache.set(cle, resultat);
  return resultat;
}

/** Nom du jour férié, ou null. */
export const nomFerie = (cleDate, regime) => joursFeries(Number(cleDate.slice(0, 4)), regime).get(cleDate) ?? null;
