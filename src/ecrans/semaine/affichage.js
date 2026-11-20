// Ce qu'affiche la carte d'un jour (vertical, horizontal et, plus tard, feuille imprimée).
import { TYPES, tempsPartiel } from '../../calcul/semaine.js';
import { dureeCreneaux, afficherDuree } from '../../calcul/temps.js';

/**
 * genre : 'travail' | 'ferie' | 'absence' (congé, maladie) | 'vide'
 */
export function affichageJour(d) {
  const e = d.entree;
  const absence = d.type === 'conge' || d.type === 'maladie';
  const creneaux = d.type === 'travail' ? e?.creneaux ?? [] : [];
  // compteSeul : heures affichées mais pas travaillées (férié, congé, maladie) → « Noté pour comptage ».
  const r = { genre: 'vide', etiquette: '', sousTitre: '', creneaux: [], infos: [], note: e?.note?.trim() ?? '', total: 0, compteSeul: false };

  if (d.ferie) {
    r.genre = 'ferie';
    r.etiquette = `FÉRIÉ · ${d.ferie}`;
  }
  if (absence) {
    if (!d.ferie) r.genre = 'absence';
    r.etiquette = d.ferie ? `${r.etiquette} · ${TYPES[d.type]}` : TYPES[d.type].toUpperCase();
    r.total = d.habituel;
    r.compteSeul = d.habituel > 0;
  } else if (creneaux.length) {
    if (!d.ferie) r.genre = 'travail';
    r.creneaux = creneaux.map((c) => `${c.debut}–${c.fin}`);
    r.total = dureeCreneaux(creneaux);
  } else if (d.ferie) {
    r.sousTitre = 'Non travaillé';
    if (d.jour <= 5) r.total = d.habituel;
    r.compteSeul = r.total > 0;
  } else if (e && (e.repas || e.primes || r.note)) {
    r.genre = 'travail';
  }

  if (e?.repas) r.infos.push({ cle: 'repas', texte: `Repas ${e.repas}` });
  if (e?.primes) r.infos.push({ cle: 'prime', texte: 'Prime dép.' });
  if (d.nuit) r.infos.push({ cle: 'nuit', texte: `Nuit ${afficherDuree(d.nuit)}` });
  if (d.dimFerie) r.infos.push({ cle: 'dim', texte: `${d.jour === 7 ? 'Dim.' : 'Férié'} ${afficherDuree(d.dimFerie)}` });

  r.total = r.total ? afficherDuree(r.total) : '';
  return r;
}

/** Compteurs de la semaine dans l'ordre d'affichage. */
export function compteurs(calcul) {
  const t = calcul.totaux;
  const duree = (m) => ({ texte: afficherDuree(m), acquis: m > 0 });
  const recup =
    t.recup === null
      ? { texte: calcul.statut === 'en-cours' ? 'en cours' : '—', acquis: false, enCours: calcul.statut === 'en-cours' }
      : duree(t.recup);
  const liste = [
    { cle: 'hs25', libelle: 'HS 25 %', court: 'HS 25 %', ...duree(t.hs25) },
    { cle: 'hs50', libelle: 'HS 50 %', court: 'HS 50 %', ...duree(t.hs50) },
    { cle: 'dim', libelle: 'Dim/Férié', court: 'Dim/Fér.', ...duree(t.dimFerie) },
    { cle: 'nuit', libelle: 'Nuit', court: 'Nuit', ...duree(t.nuit) },
    { cle: 'recup', libelle: 'Récup', court: 'Récup', ...recup },
    { cle: 'repas', libelle: 'Repas', court: 'Repas', texte: String(t.repas), acquis: t.repas > 0 },
    { cle: 'primes', libelle: 'Primes dép.', court: 'Primes', texte: String(t.primes), acquis: t.primes > 0 },
  ];
  if (tempsPartiel(calcul.base)) liste.unshift({ cle: 'compl', libelle: 'H. complém.', court: 'Compl.', ...duree(t.complementaires) });
  return liste;
}
