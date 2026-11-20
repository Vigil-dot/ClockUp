// Données du récapitulatif (page 2) : lignes de l'année, une par feuille rendue (décision du 20/11/2026).
import { calculerSemaine } from '../calcul/semaine.js';
import { AVANT_CLOCKUP, MOIS_PAIE, ajouterJours, cleSemaine, lundiDe, moisDePaieParDefaut } from '../calcul/dates.js';

export const COMPTEURS_RECAP = ['hs25', 'hs50', 'nuit', 'dimFerie', 'recup', 'repas', 'primes'];

/** Somme des 7 compteurs sur une liste de résultats de semaine (récup « en cours » = 0). */
export function sommeCompteurs(calculs) {
  const t = Object.fromEntries(COMPTEURS_RECAP.map((k) => [k, 0]));
  for (const c of calculs) for (const k of COMPTEURS_RECAP) t[k] += c.totaux[k] ?? 0;
  return t;
}

/**
 * Lignes de la partie « Année » du récapitulatif.
 * @param annee     année ISO de la dernière semaine exportée
 * @param derniere  numéro de la dernière semaine exportée
 * @param calculs   résultats de calculerSemaine des semaines 1 à `derniere` de l'année
 * @param periodes  feuilles rendues ({ mois: 'AAAA-MM', semaines: ['2026-43', …] })
 * @param choisies  résultats de calculerSemaine des semaines en cours d'export (= dernière ligne)
 * @returns { lignes: [{ libelle, semaines, du, au, numeros, totaux }], total }
 */
export function lignesAnnee({ annee, derniere, calculs, periodes, choisies }) {
  const parNumero = new Map(calculs.map((c) => [c.semaine.numero, c]));
  const dansAnnee = (cle) => cle.startsWith(`${annee}-`) && Number(cle.slice(5)) <= derniere;
  const numeros = (cles) => cles.filter(dansAnnee).map((cle) => Number(cle.slice(5))).sort((a, b) => a - b);

  // La période en cours d'export compte comme une période rendue ; on écarte les anciennes qui la recoupent.
  const enCours = numeros(choisies.map((c) => cleSemaine(c.semaine)));
  const groupes = periodes
    .map((p) => ({ mois: p.mois, nums: numeros(p.semaines ?? []) }))
    .filter((g) => g.nums.length && !g.nums.some((x) => enCours.includes(x)));
  if (enCours.length) {
    // Mois de la période affichée : celui choisi pour ses semaines rendues, sinon le mois proposé par défaut.
    const choisi = periodes.find((p) => (p.semaines ?? []).some((cle) => enCours.includes(Number(cle.slice(5))) && dansAnnee(cle)));
    groupes.push({ mois: choisi?.mois ?? moisDePaieParDefaut({ annee, numero: enCours.at(-1) }), nums: enCours });
  }

  // Semaines de l'année qui n'appartiennent à aucune période : regroupées en « Non rendues » (par suites).
  const couvertes = new Set(groupes.flatMap((g) => g.nums));
  let suite = [];
  const nonRendues = [];
  for (let n = 1; n <= derniere; n++) {
    if (couvertes.has(n)) {
      if (suite.length) nonRendues.push(suite);
      suite = [];
    } else suite.push(n);
  }
  if (suite.length) nonRendues.push(suite);

  const ligne = (nums, mois) => {
    const du = lundiDe({ annee, numero: nums[0] });
    const au = ajouterJours(lundiDe({ annee, numero: nums.at(-1) }), 6);
    const dm = (cle) => `${cle.slice(8, 10)}/${cle.slice(5, 7)}`;
    return {
      libelle: mois === AVANT_CLOCKUP ? 'Avant ClockUp' : mois ? MOIS_PAIE[Number(mois.slice(5, 7)) - 1] : 'Non rendues',
      semaines: nums.length > 1 ? `S${nums[0]} à S${nums.at(-1)}` : `S${nums[0]}`,
      du: dm(du),
      au: dm(au),
      numeros: nums,
      totaux: sommeCompteurs(nums.map((n) => parNumero.get(n)).filter(Boolean)),
    };
  };
  const lignes = [...groupes.map((g) => ligne(g.nums, g.mois ?? moisDePaieParDefaut({ annee, numero: g.nums.at(-1) }))), ...nonRendues.map((g) => ligne(g, null))].sort(
    (a, b) => a.numeros[0] - b.numeros[0],
  );
  return { lignes, total: sommeCompteurs(calculs.filter((c) => c.semaine.numero <= derniere)) };
}

/** Jours de congés payés et de maladie entre deux dates (« AAAA-MM-JJ », incluses). */
export function compterAbsences(jours, debut, fin) {
  const r = { conges: 0, maladie: 0 };
  for (const [cle, e] of Object.entries(jours)) {
    if (cle < debut || cle > fin) continue;
    if (e?.type === 'conge') r.conges++;
    else if (e?.type === 'maladie') r.maladie++;
  }
  return r;
}

/**
 * Partie « Année » du récapitulatif pour les semaines affichées : calcule les semaines 1 à la dernière
 * semaine affichée (jours de l'année déjà lus), puis les lignes par feuille rendue.
 */
export function anneeDuRecap({ semaines, jours, reglages, aujourdhui, periodes }) {
  const der = semaines.at(-1).semaine;
  const calculs = Array.from({ length: der.numero }, (_, i) =>
    calculerSemaine({ semaine: { annee: der.annee, numero: i + 1 }, jours, reglages, aujourdhui }),
  );
  return lignesAnnee({ annee: der.annee, derniere: der.numero, calculs, periodes, choisies: semaines });
}
