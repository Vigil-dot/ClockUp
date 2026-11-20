import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

// Fenêtres ouvertes, de la plus ancienne à la plus récente : Échap ne ferme que celle du dessus.
const pile = [];

/**
 * Fenêtre qui monte du bas de l'écran, sur fond assombri.
 * auDessus : fenêtre ouverte depuis une autre fenêtre (ex. roulettes depuis la saisie).
 * centree : fenêtre au milieu de l'écran, appli floutée derrière (fiche du jour).
 */
export function Feuille({ onFermer, children, etiquette, className = '', auDessus = false, centree = false }) {
  const fermer = useRef(onFermer);
  fermer.current = onFermer;

  useEffect(() => {
    const moi = { auDessus };
    pile.push(moi);
    const touche = (e) => {
      const dessus = pile.findLast((f) => f.auDessus) ?? pile.at(-1);
      if (e.key === 'Escape' && dessus === moi) fermer.current?.();
    };
    document.addEventListener('keydown', touche);
    return () => {
      document.removeEventListener('keydown', touche);
      pile.splice(pile.indexOf(moi), 1);
    };
  }, [auDessus]);

  return createPortal(
    <div className={`voile${auDessus ? ' voile-dessus' : ''}${centree ? ' voile-centre' : ''}`} onClick={(e) => e.target === e.currentTarget && onFermer?.()}>
      <div role="dialog" aria-modal="true" aria-label={etiquette} className={`feuille ${className}`}>
        {!centree && <div className="poignee" aria-hidden="true" />}
        {children}
      </div>
    </div>,
    document.body,
  );
}
