// Installation de la PWA : détection du téléphone, bouton « Installer » direct (Android/Chrome),
// et affichage du tuto au premier lancement (décision du cahier des charges, écran 8).
import { useEffect, useState } from 'react';

let invite = null; // évènement « beforeinstallprompt » gardé pour le bouton « Installer »
const abonnes = new Set();
const prevenir = () => abonnes.forEach((f) => f());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // on garde l'invitation pour notre propre bouton
    invite = e;
    prevenir();
  });
  window.addEventListener('appinstalled', () => {
    invite = null;
    prevenir();
  });
}

/** L'appli est-elle ouverte depuis l'icône installée ? */
export function estInstallee() {
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

/** 'iphone' ou 'android' (par défaut android si on ne sait pas). */
export function systemeDetecte() {
  const ua = navigator.userAgent || '';
  const ipad = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return /iPhone|iPad|iPod/.test(ua) || ipad ? 'iphone' : 'android';
}

/** true quand Chrome propose l'installation directe. */
export function useInstallationDirecte() {
  const [dispo, setDispo] = useState(Boolean(invite));
  useEffect(() => {
    const f = () => setDispo(Boolean(invite));
    abonnes.add(f);
    return () => abonnes.delete(f);
  }, []);
  return dispo;
}

/** Ouvre la fenêtre d'installation du navigateur. Renvoie true si l'utilisateur a accepté. */
export async function installerDirect() {
  if (!invite) return false;
  const e = invite;
  invite = null;
  prevenir();
  e.prompt();
  const { outcome } = await e.userChoice;
  return outcome === 'accepted';
}

const CLE_MASQUE = 'clockup.tutoMasque';
const CLE_VU = 'clockup.tutoVu';

/** Le tuto doit-il s'afficher au lancement ? (pas installée, pas « Ne plus afficher », pas déjà vu cette fois-ci) */
export function tutoAuLancement() {
  if (estInstallee()) return false;
  try {
    return localStorage.getItem(CLE_MASQUE) !== '1' && sessionStorage.getItem(CLE_VU) !== '1';
  } catch {
    return true;
  }
}

// Tuto d'installation ouvert : les tutos des boutons attendent qu'il soit fermé.
let installOuvert = false;
const abonnesInstall = new Set();
export function noterTutoInstallOuvert(ouvert) {
  installOuvert = ouvert;
  abonnesInstall.forEach((f) => f(ouvert));
}
export function useTutoInstallOuvert() {
  const [o, setO] = useState(installOuvert);
  useEffect(() => {
    abonnesInstall.add(setO);
    setO(installOuvert);
    return () => abonnesInstall.delete(setO);
  }, []);
  return o;
}

export function tutoVu({ neplusAfficher = false } = {}) {
  try {
    sessionStorage.setItem(CLE_VU, '1');
    if (neplusAfficher) localStorage.setItem(CLE_MASQUE, '1');
  } catch {
    /* rien */
  }
}

// « Revoir le tuto » depuis les Paramètres : l'appli écoute cet évènement.
const OUVRIR = 'clockup-tuto';
export const ouvrirTuto = () => window.dispatchEvent(new Event(OUVRIR));
export function useDemandeTuto(rappel) {
  useEffect(() => {
    window.addEventListener(OUVRIR, rappel);
    return () => window.removeEventListener(OUVRIR, rappel);
  }, [rappel]);
}
