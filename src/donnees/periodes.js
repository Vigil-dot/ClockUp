// Semaines rendues (décision du 20/11/2026) : une fiche par semaine,
//   societes/perso/utilisateurs/{id}/rendues/{2026-43} = { mois: 'AAAA-MM', rendueLe }
// « mois » = mois de paie choisi en marquant la semaine : les semaines d'un même mois forment une même feuille
// (une ligne dans la partie « Année » du récapitulatif).
// Les anciennes « périodes rendues » (…/periodes) sont reprises automatiquement une fois, puis effacées.
import { useEffect, useMemo, useState } from 'react';
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase.js';
import { cheminUtilisateur } from './chemins.js';
import { AVANT_CLOCKUP, cleSemaine as cleDeSemaine, moisDePaieParDefaut, semaineDeCle, semainesAvant } from '../calcul/dates.js';

export { cleSemaine } from '../calcul/dates.js';

const collectionRendues = (id) => collection(db, `${cheminUtilisateur(id)}/rendues`);
const collectionPeriodes = (id) => collection(db, `${cheminUtilisateur(id)}/periodes`);

/** Semaines rendues : { set: Set('2026-43', …), lots: [{ semaines: [...] }, …] } mis à jour en direct. */
export function useRendues(id) {
  const [fiches, setFiches] = useState([]);
  useEffect(
    () =>
      onSnapshot(
        collectionRendues(id),
        (snap) => setFiches(snap.docs.map((d) => ({ cle: d.id, mois: d.data().mois }))),
        (e) => console.warn('Lecture des semaines rendues impossible', e),
      ),
    [id],
  );

  // Reprise des anciennes périodes rendues (une seule fois).
  useEffect(
    () =>
      onSnapshot(
        collectionPeriodes(id),
        (snap) => {
          if (snap.empty) return;
          const lot = writeBatch(db);
          snap.docs.forEach((p) => {
            const semaines = p.data().semaines ?? [];
            const derniere = semaines.at(-1);
            const mois = derniere ? moisDePaieParDefaut(semaineDeCle(derniere)) : null;
            for (const cle of semaines) lot.set(doc(collectionRendues(id), cle), { mois, rendueLe: serverTimestamp() });
            lot.delete(p.ref);
          });
          lot.commit().catch((e) => console.warn('Reprise des périodes impossible', e));
        },
        () => {},
      ),
    [id],
  );

  return useMemo(() => regrouper(fiches), [fiches]);
}


/**
 * { set, mois, lots } à partir des fiches { cle, mois } :
 * set = semaines rendues, mois = Map(semaine → « AAAA-MM »), lots = [{ mois, semaines }] (une feuille par mois de paie).
 */
export function regrouper(fiches) {
  const moisDe = new Map(fiches.map((f) => [f.cle, f.mois ?? moisDePaieParDefaut(semaineDeCle(f.cle))]));
  const parMois = new Map();
  for (const [cle, mois] of moisDe) parMois.set(mois, [...(parMois.get(mois) ?? []), cle]);
  return {
    set: new Set(moisDe.keys()),
    mois: moisDe,
    lots: [...parMois].map(([mois, semaines]) => ({ mois, semaines: semaines.sort() })),
  };
}

/** Nouveau profil : toutes les semaines d'avant sont marquées rendues (repère « Avant ClockUp »). */
export function marquerSemainesAvant(id, enCours) {
  const lot = writeBatch(db);
  for (const s of semainesAvant(enCours)) lot.set(doc(collectionRendues(id), cleDeSemaine(s)), { mois: AVANT_CLOCKUP, rendueLe: serverTimestamp() });
  lot.commit().catch((e) => console.warn('Semaines d’avant non marquées', e));
}

/** Marque une semaine comme rendue, pour le mois de paie choisi (« AAAA-MM »). */
export function marquerRendue(id, cle, mois) {
  setDoc(doc(collectionRendues(id), cle), { mois, rendueLe: serverTimestamp() }).catch((e) =>
    console.warn('Semaine non marquée', e),
  );
}

/** Annule le rendu d'une semaine. */
export function annulerRendue(id, cle) {
  deleteDoc(doc(collectionRendues(id), cle)).catch((e) => console.warn('Annulation impossible', e));
}

// Mois de paie vérifiés sur la fiche de paie (Mon compte > Périodes rendues) :
//   …/verifications/{AAAA-MM} = { verifieeLe }
const collectionVerifications = (id) => collection(db, `${cheminUtilisateur(id)}/verifications`);

/** Mois vérifiés : Set('2026-11', …), mis à jour en direct. */
export function useVerifications(id) {
  const [mois, setMois] = useState(() => new Set());
  useEffect(
    () =>
      onSnapshot(
        collectionVerifications(id),
        (snap) => setMois(new Set(snap.docs.map((d) => d.id))),
        (e) => console.warn('Lecture des vérifications impossible', e),
      ),
    [id],
  );
  return mois;
}

/** Coche ou décoche « Vérifié sur fiche de paie » pour un mois de paie. */
export function marquerVerifiee(id, mois, verifiee) {
  const ref = doc(collectionVerifications(id), mois);
  (verifiee ? setDoc(ref, { verifieeLe: serverTimestamp() }) : deleteDoc(ref)).catch((e) => console.warn('Vérification non enregistrée', e));
}
