// Effets visuels globaux (choix du 20/11/2026) : 12 « icônes animées » (roue qui tourne, bonhomme qui sautille).
// (L'onde au toucher, n° 19, a été retirée le 20/11/2026.)

const reduit = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

if (typeof window !== 'undefined') {
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (reduit()) return;
      const el = e.target.closest?.('.bouton-carre');
      if (!el) return;
      el.classList.remove('icone-anime');
      void el.offsetWidth;
      el.classList.add('icone-anime');
      setTimeout(() => el.classList.remove('icone-anime'), 700);
    },
    { passive: true },
  );
}
