// Création de profil, connexion, code oublié et déconnexion (voir identifiants.js pour le principe).
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocFromServer,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, connexionAPart, db, viderMemoireLocaleEtRedemarrer } from '../firebase.js';
import { cheminNom, cheminUtilisateur } from '../donnees/chemins.js';
import {
  codeValide,
  emailPrincipal,
  emailSecours,
  identifiantProfil,
  lireEmail,
  motDePasseCode,
  motDePasseReponse,
  nettoyerNom,
  nomComplet,
  nouveauSuffixe,
  profilValide,
  reponseValide,
} from './identifiants.js';
import { apresEchec, ecrireBlocage, etatBlocage, lireBlocage } from './blocage.js';

export class ErreurCompte extends Error {
  constructor(code, details = {}) {
    super(code);
    this.code = code;
    Object.assign(this, details);
  }
}

// ---------- Suivi de la session ----------
// Pendant une création de profil ou un « Code oublié », plusieurs comptes Firebase se succèdent :
// on attend la fin de l'opération avant de prévenir l'écran.

let operationsEnCours = 0;
let utilisateurActuel; // undefined tant que Firebase n'a pas répondu
const abonnes = new Set();

function etatDepuis(utilisateur) {
  const info = utilisateur && lireEmail(utilisateur.email);
  if (!info || info.secours) return { statut: 'deconnecte' };
  return { statut: 'connecte', id: info.id, uid: utilisateur.uid, nom: utilisateur.displayName || info.id };
}

function prevenir() {
  if (operationsEnCours || utilisateurActuel === undefined) return;
  // Un compte de secours ne doit jamais rester ouvert (opération interrompue).
  if (utilisateurActuel && lireEmail(utilisateurActuel.email)?.secours !== false) {
    signOut(auth).catch(() => {});
    return;
  }
  const etat = etatDepuis(utilisateurActuel);
  if (etat.statut === 'connecte' && compteChange(etat.uid)) {
    viderMemoireLocaleEtRedemarrer(); // l'écran de démarrage reste affiché jusqu'au redémarrage
    return;
  }
  for (const f of abonnes) f(etat);
}

// Dernier compte Firebase connecté sur ce téléphone.
const CLE_UID = 'clockup.dernierUid';
function compteChange(uid) {
  try {
    const avant = localStorage.getItem(CLE_UID);
    if (avant === uid) return false;
    localStorage.setItem(CLE_UID, uid);
    return Boolean(avant);
  } catch {
    return false;
  }
}

if (auth) {
  onAuthStateChanged(auth, (u) => {
    utilisateurActuel = u;
    prevenir();
  });
}

/** Appelle « rappel » avec { statut: 'connecte' | 'deconnecte', id, uid, nom } à chaque changement. */
export function suivreCompte(rappel) {
  abonnes.add(rappel);
  prevenir();
  return () => abonnes.delete(rappel);
}

async function operation(action) {
  operationsEnCours++;
  try {
    return await action();
  } catch (e) {
    throw traduire(e);
  } finally {
    operationsEnCours--;
    prevenir();
  }
}

function traduire(e) {
  if (e instanceof ErreurCompte) return e;
  const code = e?.code ?? '';
  if (code === 'auth/network-request-failed' || code === 'unavailable') return new ErreurCompte('hors-ligne');
  if (code === 'auth/too-many-requests') return new ErreurCompte('trop-essais');
  console.error(e);
  return new ErreurCompte('inconnue');
}

const estMauvaisIdentifiant = (e) =>
  ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-login-credentials'].includes(
    e?.code,
  );

/** Vérifie le prénom et le nom, et renvoie l'identifiant du profil. */
function idProfil(prenom, nom) {
  if (!profilValide(prenom, nom)) throw new ErreurCompte('nom-invalide');
  return identifiantProfil(prenom, nom);
}

/** Fiche de connexion, lue directement sur le serveur (connexion à part, sans copie locale). */
async function lireFiche(id) {
  const fiche = await getDocFromServer(doc(connexionAPart().db, cheminNom(id)));
  return fiche.exists() ? fiche.data() : null;
}

// ---------- Créer mon profil ----------

export function creerProfil({ prenom, nom, code, question, reponse }) {
  return operation(async () => {
    const id = idProfil(prenom, nom);
    const affiche = nomComplet(prenom, nom);
    if (!codeValide(code)) throw new ErreurCompte('code-invalide');
    if (!question || !reponseValide(reponse)) throw new ErreurCompte('reponse-invalide');
    if (await lireFiche(id)) throw new ErreurCompte('nom-pris');

    const suffixe = nouveauSuffixe();
    const { auth: aPart, db: basePart } = connexionAPart();
    // 1. Compte de secours (réponse secrète), puis 2. compte principal (code), dans la connexion à part.
    const secours = await createUserWithEmailAndPassword(aPart, emailSecours(id, suffixe), motDePasseReponse(id, reponse));
    const principal = await createUserWithEmailAndPassword(aPart, emailPrincipal(id, suffixe), motDePasseCode(id, code));
    await updateProfile(principal.user, { displayName: affiche });

    // 3. Fiche de connexion, puis profil (les règles vérifient la fiche pour autoriser le profil).
    try {
      await setDoc(doc(basePart, cheminNom(id)), {
        nom: affiche,
        prenom: nettoyerNom(prenom),
        nomFamille: nettoyerNom(nom),
        uid: principal.user.uid,
        email: principal.user.email,
        secoursUid: secours.user.uid,
        secoursEmail: secours.user.email,
        question,
        creeLe: serverTimestamp(),
      });
    } catch (e) {
      await signOut(aPart);
      throw e?.code === 'permission-denied' ? new ErreurCompte('nom-pris') : e;
    }
    await setDoc(doc(basePart, cheminUtilisateur(id)), {
      nom: affiche,
      prenom: nettoyerNom(prenom),
      nomFamille: nettoyerNom(nom),
      creeLe: serverTimestamp(),
    });
    await signOut(aPart);
    // 4. L'appli se connecte une seule fois, avec le compte principal.
    await signInWithEmailAndPassword(auth, emailPrincipal(id, suffixe), motDePasseCode(id, code));
    memoriserNom(prenom, nom);
  });
}

// ---------- Connexion ----------

export function connecter({ prenom, nom, code }) {
  return operation(async () => {
    const id = idProfil(prenom, nom);
    verifierBlocage('code', id);
    const fiche = await lireFiche(id);
    if (!fiche) throw new ErreurCompte('nom-inconnu');
    try {
      await signInWithEmailAndPassword(auth, fiche.email, motDePasseCode(id, code));
    } catch (e) {
      if (estMauvaisIdentifiant(e)) throw noterEchec('code', id, 'code-faux');
      throw e;
    }
    ecrireBlocage('code', id, null);
    memoriserNom(fiche.prenom ?? prenom, fiche.nomFamille ?? nom);
  });
}

// ---------- Code oublié ----------

/** Question secrète du profil (pour l'afficher avant la réponse). */
export function lireQuestion({ prenom, nom }) {
  return operation(async () => {
    const fiche = await lireFiche(idProfil(prenom, nom));
    if (!fiche) throw new ErreurCompte('nom-inconnu');
    return fiche.question;
  });
}

/**
 * Bonne réponse → nouveau code. Comme l'appli n'a pas de serveur, on ne peut pas changer le code
 * du compte principal sans le connaître : on crée un nouveau compte principal et on met à jour la fiche.
 * Les feuilles restent au même endroit (rangées par nom), elles ne bougent pas.
 */
export function changerCodeAvecReponse({ prenom, nom, reponse, nouveauCode }) {
  return operation(async () => {
    const id = idProfil(prenom, nom);
    if (!codeValide(nouveauCode)) throw new ErreurCompte('code-invalide');
    verifierBlocage('secours', id);
    const fiche = await lireFiche(id);
    if (!fiche) throw new ErreurCompte('nom-inconnu');
    const { auth: aPart, db: basePart } = connexionAPart();
    const refFiche = doc(basePart, cheminNom(id));

    try {
      await signInWithEmailAndPassword(aPart, fiche.secoursEmail, motDePasseReponse(id, reponse));
    } catch (e) {
      if (estMauvaisIdentifiant(e)) throw noterEchec('secours', id, 'reponse-fausse');
      throw e;
    }
    ecrireBlocage('secours', id, null);

    // Connecté (à part) avec le compte de secours : on annonce le nouveau compte principal…
    const nouvelEmail = emailPrincipal(id, nouveauSuffixe());
    await updateDoc(refFiche, { emailEnAttente: nouvelEmail });
    // … on le crée (il devient le compte connecté à part) et il prend la place de l'ancien.
    const principal = await createUserWithEmailAndPassword(aPart, nouvelEmail, motDePasseCode(id, nouveauCode));
    await updateProfile(principal.user, { displayName: fiche.nom });
    await updateDoc(refFiche, { uid: principal.user.uid, email: nouvelEmail, emailEnAttente: deleteField() });
    await signOut(aPart);
    // L'appli se connecte une seule fois, avec le nouveau compte principal.
    await signInWithEmailAndPassword(auth, nouvelEmail, motDePasseCode(id, nouveauCode));
    ecrireBlocage('code', id, null);
    memoriserNom(fiche.prenom ?? prenom, fiche.nomFamille ?? nom);
  });
}

// ---------- Mon compte : changer le code ou la question secrète ----------

/** Vérifie le code actuel du compte connecté (nouvelle connexion) et renvoie { utilisateur, id }. */
async function verifierCodeActuel(code) {
  const utilisateur = auth.currentUser;
  const info = utilisateur && lireEmail(utilisateur.email);
  if (!info || info.secours) throw new ErreurCompte('inconnue');
  const id = info.id;
  if (!codeValide(code)) throw new ErreurCompte('code-invalide');
  verifierBlocage('code', id);
  try {
    await signInWithEmailAndPassword(auth, utilisateur.email, motDePasseCode(id, code));
  } catch (e) {
    if (estMauvaisIdentifiant(e)) throw noterEchec('code', id, 'code-faux');
    throw e;
  }
  ecrireBlocage('code', id, null);
  return { utilisateur: auth.currentUser, id };
}

/** Changer mon code : l'ancien code est demandé, puis le mot de passe caché du compte est remplacé. */
export function changerCode({ code, nouveauCode }) {
  return operation(async () => {
    if (!codeValide(nouveauCode)) throw new ErreurCompte('code-invalide');
    const { utilisateur, id } = await verifierCodeActuel(code);
    await updatePassword(utilisateur, motDePasseCode(id, nouveauCode));
  });
}

/**
 * Changer ma question secrète : le code est demandé ; un nouveau compte de secours est créé avec la
 * nouvelle réponse (dans une connexion à part, le compte principal reste connecté), puis la fiche
 * pointe vers ce nouveau compte.
 * (L'ancien compte de secours reste orphelin, sans accès aux données.)
 */
export function changerQuestion({ code, question, reponse }) {
  return operation(async () => {
    if (!question || !reponseValide(reponse)) throw new ErreurCompte('reponse-invalide');
    const { id } = await verifierCodeActuel(code);
    const aPart = connexionAPart().auth;
    const secours = await createUserWithEmailAndPassword(aPart, emailSecours(id, nouveauSuffixe()), motDePasseReponse(id, reponse));
    await signOut(aPart);
    await updateDoc(doc(db, cheminNom(id)), { question, secoursUid: secours.user.uid, secoursEmail: secours.user.email });
  });
}

// ---------- Suppression du compte ----------

/**
 * Supprime définitivement le compte : vérifie le code, efface toutes les données
 * (jours, semaines rendues, réglages, profil, fiche de connexion), puis le compte Firebase.
 */
export function supprimerCompte({ code }) {
  return operation(async () => {
    const utilisateur = auth.currentUser;
    const info = utilisateur && lireEmail(utilisateur.email);
    if (!info || info.secours) throw new ErreurCompte('inconnue');
    const id = info.id;
    if (!codeValide(code)) throw new ErreurCompte('code-invalide');
    verifierBlocage('code', id);
    // Vérification du code (Firebase demande une connexion récente pour supprimer un compte).
    try {
      await signInWithEmailAndPassword(auth, utilisateur.email, motDePasseCode(id, code));
    } catch (e) {
      if (estMauvaisIdentifiant(e)) throw noterEchec('code', id, 'code-faux');
      throw e;
    }
    ecrireBlocage('code', id, null);

    // Données de l'utilisateur
    for (const nom of ['jours', 'rendues', 'periodes', 'verifications', 'reglages']) {
      const docs = (await getDocs(collection(db, `${cheminUtilisateur(id)}/${nom}`))).docs;
      for (let i = 0; i < docs.length; i += 400) {
        const lot = writeBatch(db);
        docs.slice(i, i + 400).forEach((d) => lot.delete(d.ref));
        await lot.commit();
      }
    }
    await deleteDoc(doc(db, cheminUtilisateur(id)));
    await deleteDoc(doc(db, cheminNom(id)));
    await deleteUser(auth.currentUser);
    try {
      localStorage.removeItem('clockup.dernierNom');
      localStorage.removeItem('clockup.dernierUid');
    } catch {
      /* rien */
    }
  });
}

// ---------- Déconnexion ----------

export function deconnecter() {
  return signOut(auth);
}

// ---------- Outils ----------

function verifierBlocage(type, id) {
  const etat = etatBlocage(lireBlocage(type, id));
  if (etat.bloque) throw new ErreurCompte('bloque', { resteMs: etat.resteMs });
}

function noterEchec(type, id, code) {
  const entree = apresEchec(lireBlocage(type, id));
  ecrireBlocage(type, id, entree);
  const etat = etatBlocage(entree);
  return etat.bloque
    ? new ErreurCompte('bloque', { resteMs: etat.resteMs })
    : new ErreurCompte(code, { essaisRestants: etat.essaisRestants });
}

const CLE_NOM = 'clockup.dernierNom';
function memoriserNom(prenom, nom) {
  try {
    localStorage.setItem(CLE_NOM, JSON.stringify({ prenom: nettoyerNom(prenom), nom: nettoyerNom(nom) }));
  } catch {
    /* rien */
  }
}

/** Prénom et nom de la dernière connexion sur ce téléphone, pour pré-remplir l'écran. */
export function dernierNom() {
  try {
    const n = JSON.parse(localStorage.getItem(CLE_NOM));
    return { prenom: n?.prenom ?? '', nom: n?.nom ?? '' };
  } catch {
    return { prenom: '', nom: '' };
  }
}
