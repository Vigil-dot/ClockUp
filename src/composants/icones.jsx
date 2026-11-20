const trait = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' };

export const Retour = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth="2.5">
    <path d="M15 6l-6 6 6 6" />
  </svg>
);

export const Effacer = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth="2">
    <path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z" />
    <path d="M17 9.5l-5 5M12 9.5l5 5" />
  </svg>
);

export const Cadenas = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth="2">
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);

export const Suivant = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth="2.5">
    <path d="M9 6l6 6-6 6" />
  </svg>
);

export const Deroule = ({ taille = 16 }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth="3">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export const Croix = ({ taille = 20 }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth="2.5">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const Personne = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth="2">
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
  </svg>
);

export const Reglages = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth="2">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </svg>
);

export const Imprimante = ({ taille = 20 }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth="2">
    <path d="M6 9V3h12v6" />
    <rect x="3" y="9" width="18" height="8" rx="2" />
    <path d="M7 14h10v7H7z" />
  </svg>
);

export const Precedent = Retour;

export const Poubelle = ({ taille = 18 }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth="2">
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </svg>
);

export const Coche = ({ taille = 18 }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth="3">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export const Couverts = ({ taille = 20 }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth="2">
    <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1.5-3 4-3 7v3h3" />
  </svg>
);

export const Voiture = ({ taille = 20 }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth="2">
    <path d="M5 17H3v-5l2-5h14l2 5v5h-2M5 12h16" />
    <circle cx="7.5" cy="17" r="2" />
    <circle cx="16.5" cy="17" r="2" />
  </svg>
);

export const Lune = ({ taille = 14 }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth="2.2">
    <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
  </svg>
);

/** Œil (« Afficher », « Voir le total »). */
export const Oeil = ({ taille = 22 }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
