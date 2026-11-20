// Développement seulement : données d'exemple en mémoire pour « ?apercu=semaine » (sans Firebase).
import { useMemo, useSyncExternalStore } from 'react';
import { REGLAGES_PAR_DEFAUT, fusionnerReglages } from './reglages.js';
import { estVide } from '../calcul/semaine.js';
import { nettoyerEntree } from './jours.js';
import { regrouper } from './periodes.js';
import { AVANT_CLOCKUP, cleSemaine, semainesAvant } from '../calcul/dates.js';

const C = (debut, fin) => ({ debut, fin });
const N = [C('08:30', '12:30'), C('13:15', '18:00')];
let jours = {
  '2026-11-08': { type: 'travail', creneaux: [C('22:00', '01:00')], repas: 0, primes: 0, note: '' },
  '2026-11-09': { type: 'travail', creneaux: N, repas: 1, primes: 0, note: '' },
  '2026-11-10': { type: 'travail', creneaux: [...N, C('20:00', '22:30')], repas: 1, primes: 1, note: '' },
  '2026-11-11': { type: 'travail', creneaux: [C('08:00', '12:00')], repas: 1, primes: 0, note: '' }, // férié travaillé
  '2026-11-12': { type: 'travail', creneaux: [C('08:30', '12:30'), C('13:15', '19:00')], repas: 1, primes: 1, note: 'Livraison en retard, client absent le matin' },
  '2026-11-13': { type: 'travail', creneaux: [C('08:30', '12:30')], repas: 0, primes: 0, note: '' },
  '2026-11-15': { type: 'travail', creneaux: [C('20:00', '23:30')], repas: 1, primes: 1, note: '' },
  '2026-11-16': { type: 'conge', note: '' },
  '2026-11-18': { type: 'travail', creneaux: [...N, C('21:00', '23:00')], repas: 1, primes: 1, note: 'Dépannage client le soir' },
};
let reglagesDemo = {};
let renduesDemo = [
  { cle: '2026-39', mois: '2026-10' },
  { cle: '2026-40', mois: '2026-10' },
  { cle: '2026-41', mois: '2026-10' },
  { cle: '2026-42', mois: '2026-10' },
  { cle: '2026-43', mois: '2026-11' },
  { cle: '2026-44', mois: '2026-11' },
  { cle: '2026-45', mois: '2026-11' },
];
let renduesCache = null;
let verifieesDemo = new Set(['2026-10']);
const lireVerifiees = () => verifieesDemo;
const lireRendues = () => renduesCache ?? (renduesCache = regrouper(renduesDemo));
const abonnes = new Set();
const lire = () => jours;
const lireReglages = () => reglagesDemo;
const suivre = (f) => (abonnes.add(f), () => abonnes.delete(f));

export const donneesDemo = {
  useJours: () => useSyncExternalStore(suivre, lire),
  useReglages: (_, surcharge) => {
    const choisis = useSyncExternalStore(suivre, lireReglages);
    return useMemo(() => fusionnerReglages(REGLAGES_PAR_DEFAUT, surcharge, choisis), [surcharge, choisis]);
  },
  lireJour: async (_, cle) => jours[cle] ?? null,
  useRendues: () => useSyncExternalStore(suivre, lireRendues),
  useDateProfil: () => '',
  marquerRendue: (_, cle, mois) => {
    renduesDemo = [...renduesDemo.filter((r) => r.cle !== cle), { cle, mois }];
    renduesCache = null;
    abonnes.forEach((f) => f());
  },
  useVerifications: () => useSyncExternalStore(suivre, lireVerifiees),
  marquerVerifiee: (_, mois, oui) => {
    verifieesDemo = new Set(verifieesDemo);
    if (oui) verifieesDemo.add(mois);
    else verifieesDemo.delete(mois);
    abonnes.forEach((f) => f());
  },
  marquerSemainesAvant: (_, enCours) => {
    const deja = new Set(renduesDemo.map((r) => r.cle));
    renduesDemo = [...renduesDemo, ...semainesAvant(enCours).map(cleSemaine).filter((c) => !deja.has(c)).map((cle) => ({ cle, mois: AVANT_CLOCKUP }))];
    renduesCache = null;
    abonnes.forEach((f) => f());
  },
  annulerRendue: (_, cle) => {
    renduesDemo = renduesDemo.filter((r) => r.cle !== cle);
    renduesCache = null;
    abonnes.forEach((f) => f());
  },
  enregistrerReglages: (_, champs) => {
    reglagesDemo = { ...reglagesDemo, ...champs };
    abonnes.forEach((f) => f());
  },
  enregistrerJour: (_, cle, entree) => {
    const propre = entree && nettoyerEntree(entree);
    jours = { ...jours };
    if (!propre || estVide(propre)) delete jours[cle];
    else jours[cle] = propre;
    abonnes.forEach((f) => f());
  },
};
