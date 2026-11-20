import { useRef } from 'react';

/**
 * Balayage vers la droite = retour à la page précédente (partout sauf l'écran Semaine,
 * où le balayage change de semaine). Seul un geste nettement horizontal d'au moins 70 px compte.
 * À étaler sur l'élément racine de la page : <div {...useBalayageRetour(onRetour)}>
 */
export function useBalayageRetour(onRetour) {
  const depart = useRef(null);
  return {
    onTouchStart: (e) => {
      // Gestes faits dans une fenêtre ouverte par-dessus (cadran, roulettes…) : ignorés.
      if (!e.currentTarget.contains(e.target)) {
        depart.current = null;
        return;
      }
      const t = e.touches[0];
      depart.current = { x: t.clientX, y: t.clientY };
    },
    onTouchEnd: (e) => {
      if (!depart.current) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - depart.current.x;
      const dy = t.clientY - depart.current.y;
      depart.current = null;
      if (dx > 70 && Math.abs(dx) > 1.5 * Math.abs(dy)) onRetour?.();
    },
  };
}
