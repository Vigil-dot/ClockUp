// Lecture et enregistrement des jours : societes/perso/utilisateurs/{id}/jours/{AAAA-MM-JJ}.
// Firestore garde une copie sur le téléphone : la saisie marche hors ligne et part dès le retour du réseau.
import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase.js';
import { cheminReglagesSociete, cheminReglagesUtilisateur, cheminUtilisateur } from './chemins.js';
import { REGLAGES_PAR_DEFAUT, fusionnerReglages } from './reglages.js';
import { estVide } from '../calcul/semaine.js';
import { cleAujourdhui } from '../calcul/dates.js';

const collectionJours = (id) => collection(db, `${cheminUtilisateur(id)}/jours`);

/** Jours enregistrés entre deux dates incluses, mis à jour en direct. */
/** Objet vide marqué « pas encore lu » (jours.enAttente === true, propriété invisible dans les boucles). */
const EN_ATTENTE = Object.freeze(Object.defineProperty({}, 'enAttente', { value: true }));

export function useJours(id, debut, fin) {
  const [jours, setJours] = useState(EN_ATTENTE);
  useEffect(() => {
    const q = query(collectionJours(id), where(documentId(), '>=', debut), where(documentId(), '<=', fin));
    return onSnapshot(
      q,
      (snap) => {
        const lus = {};
        snap.forEach((d) => (lus[d.id] = d.data()));
        setJours(lus);
      },
      (e) => console.warn('Lecture des jours impossible', e),
    );
  }, [id, debut, fin]);
  return jours;
}

/** Lit un seul jour (copie du téléphone ou serveur), ou null s'il est vide. */
export async function lireJour(id, cle) {
  try {
    const d = await getDoc(doc(collectionJours(id), cle));
    return d.exists() ? d.data() : null;
  } catch {
    return null;
  }
}

/** Ne garde que les champs prévus, avec des valeurs propres. */
export function nettoyerEntree(entree) {
  const type = ['conge', 'maladie'].includes(entree.type) ? entree.type : 'travail';
  const propre = { type, note: String(entree.note ?? '').trim().slice(0, 50) };
  if (type === 'travail') {
    propre.creneaux = (entree.creneaux ?? []).slice(0, 3).map(({ debut, fin }) => ({ debut, fin }));
    propre.repas = Math.max(0, Math.round(Number(entree.repas) || 0));
    propre.primes = Number(entree.primes) > 0 ? 1 : 0; // une prime de déplacement par jour au plus (case à cocher)
  }
  return propre;
}

/** Enregistre un jour (ou l'efface s'il est vide). N'attend pas le réseau. */
export function enregistrerJour(id, cle, entree) {
  const ref = doc(collectionJours(id), cle);
  const propre = entree && nettoyerEntree(entree);
  const action = !propre || estVide(propre) ? deleteDoc(ref) : setDoc(ref, { ...propre, majLe: serverTimestamp() });
  action.catch((e) => console.warn('Enregistrement refusé', e));
}

/** Enregistre des réglages de l'utilisateur (seulement les champs donnés). */
export function enregistrerReglages(id, champs) {
  setDoc(doc(db, cheminReglagesUtilisateur(id)), champs, { merge: true }).catch((e) =>
    console.warn('Réglages non enregistrés', e),
  );
}

/** Date de création du profil « AAAA-MM-JJ » ('' si inconnue, null tant qu'elle n'est pas lue). */
export function useDateProfil(id) {
  const [date, setDate] = useState(null);
  useEffect(
    () =>
      onSnapshot(
        doc(db, cheminUtilisateur(id)),
        (s) => {
          const d = s.data()?.creeLe?.toDate?.();
          setDate(d ? cleAujourdhui(d) : '');
        },
        () => setDate(''),
      ),
    [id],
  );
  return date;
}

/** Réglages fusionnés : appli < société (futur) < utilisateur. */
export function useReglages(id) {
  const [utilisateur, setUtilisateur] = useState(null);
  const [societe, setSociete] = useState(null);
  useEffect(
    () => onSnapshot(doc(db, cheminReglagesUtilisateur(id)), (s) => setUtilisateur(s.data() ?? null), () => {}),
    [id],
  );
  useEffect(() => onSnapshot(doc(db, cheminReglagesSociete()), (s) => setSociete(s.data() ?? null), () => {}), []);
  return useMemo(() => fusionnerReglages(REGLAGES_PAR_DEFAUT, societe, utilisateur), [societe, utilisateur]);
}
