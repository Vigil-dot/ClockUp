// Connexion au projet Firebase ClockUp (configuration dans le fichier .env, voir .env.exemple).
// Formule gratuite (Spark) : Authentication + Firestore, pas de Cloud Functions.
import { initializeApp } from 'firebase/app';
import { getAuth, inMemoryPersistence, initializeAuth } from 'firebase/auth';
import {
  clearIndexedDbPersistence,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  terminate,
} from 'firebase/firestore';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const configure = Boolean(config.apiKey && config.projectId);

const app = configure ? initializeApp(config) : null;

// La session reste ouverte sur ce téléphone jusqu'à une déconnexion volontaire (persistance locale).
export const auth = app ? getAuth(app) : null;

/**
 * Connexion à part (compte et base gardés en mémoire seulement, qui parlent directement au serveur).
 * Sert aux opérations où plusieurs comptes cachés se succèdent : créer mon profil, code oublié,
 * changer ma question secrète. L'appli principale ne se connecte qu'à la fin, une seule fois, avec le
 * compte final : ainsi rien ne reste bloqué quand l'appli est ouverte à deux endroits (navigateur + icône),
 * qui partagent la même copie locale de Firestore.
 */
let aPart = null;
export function connexionAPart() {
  if (!app) return null;
  if (!aPart) {
    const autre = initializeApp(config, 'a-part');
    aPart = { auth: initializeAuth(autre, { persistence: inMemoryPersistence }), db: getFirestore(autre) };
  }
  return aPart;
}

// Persistance hors ligne : la saisie fonctionne sans réseau et se synchronise au retour du réseau.
let base = null;
if (app) {
  try {
    base = initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    base = getFirestore(app);
  }
}
export const db = base;

/**
 * Vide la copie locale de Firestore puis redémarre l'appli.
 * Utilisé quand un autre compte se connecte sur ce téléphone (autre personne, ou nouveau compte après
 * « Code oublié ») : sinon Firestore refuse de relire des données déjà lues avec l'ancien compte.
 */
export async function viderMemoireLocaleEtRedemarrer() {
  try {
    await terminate(db);
    await clearIndexedDbPersistence(db);
  } catch (e) {
    console.warn('Mémoire locale non vidée', e);
  }
  location.reload();
}
