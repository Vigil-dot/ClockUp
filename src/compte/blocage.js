// Blocage après 5 codes erronés pendant 5 minutes (par nom, sur ce téléphone).
// Firebase applique en plus sa propre protection contre les essais en rafale (« too-many-requests »).

export const MAX_ECHECS = 5;
export const DUREE_BLOCAGE = 5 * 60 * 1000;

const VIDE = { echecs: 0, bloqueJusqua: 0 };

/** État à l'instant donné : bloqué ou non, temps restant, essais restants. */
export function etatBlocage(entree = VIDE, maintenant = Date.now()) {
  const e = entree ?? VIDE;
  if (e.bloqueJusqua > maintenant) {
    return { bloque: true, resteMs: e.bloqueJusqua - maintenant, essaisRestants: 0 };
  }
  const echecs = e.bloqueJusqua ? 0 : e.echecs; // un blocage terminé remet le compteur à zéro
  return { bloque: false, resteMs: 0, essaisRestants: MAX_ECHECS - echecs };
}

/** Nouvelle entrée après un code erroné. */
export function apresEchec(entree = VIDE, maintenant = Date.now()) {
  const e = entree ?? VIDE;
  const echecs = (e.bloqueJusqua && e.bloqueJusqua <= maintenant ? 0 : e.echecs) + 1;
  return echecs >= MAX_ECHECS
    ? { echecs, bloqueJusqua: maintenant + DUREE_BLOCAGE }
    : { echecs, bloqueJusqua: 0 };
}

/** « 4 min 05 s » */
export function formaterAttente(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(s / 60);
  const sec = String(s % 60).padStart(2, '0');
  return min ? `${min} min ${sec} s` : `${s % 60} s`;
}

// Mémoire du téléphone (peut être indisponible : navigation privée, données effacées…).
const cle = (type, id) => `clockup.blocage.${type}.${id}`;

export function lireBlocage(type, id) {
  try {
    return JSON.parse(localStorage.getItem(cle(type, id))) ?? VIDE;
  } catch {
    return VIDE;
  }
}

export function ecrireBlocage(type, id, entree) {
  try {
    if (entree) localStorage.setItem(cle(type, id), JSON.stringify(entree));
    else localStorage.removeItem(cle(type, id));
  } catch {
    /* rien */
  }
}
