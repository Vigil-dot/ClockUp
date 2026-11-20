import { useEffect } from 'react';

/** Petit message temporaire en bas de l'écran. */
export function Avis({ texte, onFin }) {
  useEffect(() => {
    if (!texte) return;
    const t = setTimeout(onFin, 2800);
    return () => clearTimeout(t);
  }, [texte, onFin]);
  if (!texte) return null;
  return (
    <div className="avis" role="status">
      {texte}
    </div>
  );
}
