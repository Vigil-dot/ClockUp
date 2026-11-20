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
 * Connexion à part, gardée en mémoire seulement : sert à créer un nouveau compte de secours
 * (Mon compte > Changer ma question secrète) sans déconnecter le compte principal.
 */
let authAPart = null;
export function authSecondaire() {
  if (!app) return null;
  if (!authAPart) authAPart = initializeAuth(initializeApp(config, 'secours'), { persistence: inMemoryPersistence });
  return authAPart;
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
