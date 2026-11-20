import { useEffect, useState } from 'react';

const REQUETE = '(orientation: landscape)'; // fenêtre plus large que haute
const couche = () => globalThis.matchMedia?.(REQUETE).matches ?? false;

/** 'vertical' ou 'horizontal' selon le réglage (« auto » suit le sens du téléphone). */
export function useAffichage(reglage = 'auto') {
  const [horizontal, setHorizontal] = useState(couche);
  useEffect(() => {
    const mq = globalThis.matchMedia?.(REQUETE);
    const maj = () => setHorizontal(couche());
    mq?.addEventListener?.('change', maj);
    return () => mq?.removeEventListener?.('change', maj);
  }, []);
  if (reglage === 'vertical' || reglage === 'horizontal') return reglage;
  return horizontal ? 'horizontal' : 'vertical';
}
