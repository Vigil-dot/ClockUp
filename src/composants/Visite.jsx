import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTutoInstallOuvert } from './installation.js';

// Tuto des boutons (décision du 20/11/2026, version A « pas à pas ») : la première fois qu'on arrive
// sur une fenêtre, l'écran s'assombrit sauf le bouton expliqué, une bulle dit à quoi il sert, puis « Suivant ».
// Chaque fenêtre n'est expliquée qu'une fois sur ce téléphone ; « Revoir les tutos » (Paramètres) remet tout à zéro.

const CLE = 'clockup.visites';
let desactivees = false; // aperçu de développement : pas de visite, sauf « &visite »
export const desactiverVisites = () => (desactivees = true);
let delai = 450; // le temps que la fenêtre s'affiche
export const visitesImmediates = () => (delai = 0); // aperçu de développement (captures)

function vues() {
  try {
    return new Set(JSON.parse(localStorage.getItem(CLE) ?? '[]'));
  } catch {
    return new Set();
  }
}
function noterVue(id) {
  try {
    localStorage.setItem(CLE, JSON.stringify([...vues(), id]));
  } catch {
    /* rien */
  }
}
export function revoirVisites() {
  try {
    localStorage.removeItem(CLE);
  } catch {
    /* rien */
  }
}

const MARGE = 6;

/**
 * @param id      nom de la fenêtre (« semaine », « fiche »…)
 * @param etapes  [{ cible: sélecteur CSS, titre, texte }] ; une étape dont la cible n'existe pas est sautée
 * @param pret    false tant que la fenêtre n'est pas prête (ex. une autre fenêtre est ouverte par-dessus)
 */
export function Visite({ id, etapes, pret = true }) {
  const installOuvert = useTutoInstallOuvert();
  const [actif, setActif] = useState(false);
  const [index, setIndex] = useState(0);
  const [cadre, setCadre] = useState(null);

  // Démarrage : une fois, un court instant après l'ouverture (le temps que la fenêtre s'affiche).
  useEffect(() => {
    if (desactivees || !pret || installOuvert || vues().has(id)) return undefined;
    const t = setTimeout(() => setActif(true), delai);
    return () => clearTimeout(t);
  }, [id, pret, installOuvert]);

  // Étapes dont le bouton est à l'écran (recherche seulement pendant la visite).
  const presentes = actif ? etapes.filter((e) => document.querySelector(e.cible)) : [];
  const etape = presentes[index];

  const mesurer = useCallback(() => {
    const el = etape && document.querySelector(etape.cible);
    if (!el) return setCadre(null);
    const r = el.getBoundingClientRect();
    setCadre({ x: r.left - MARGE, y: r.top - MARGE, l: r.width + 2 * MARGE, h: r.height + 2 * MARGE });
  }, [etape]);

  useLayoutEffect(() => {
    if (!actif || !etape) return undefined;
    document.querySelector(etape.cible)?.scrollIntoView({ block: 'nearest' });
    mesurer();
    window.addEventListener('resize', mesurer);
    window.addEventListener('scroll', mesurer, true);
    return () => {
      window.removeEventListener('resize', mesurer);
      window.removeEventListener('scroll', mesurer, true);
    };
  }, [actif, etape, mesurer]);

  const finir = () => {
    noterVue(id);
    setActif(false);
  };
  useEffect(() => {
    if (!actif) return undefined;
    const touche = (e) => e.key === 'Escape' && (e.stopPropagation(), finir());
    window.addEventListener('keydown', touche, true);
    return () => window.removeEventListener('keydown', touche, true);
  });

  if (!actif || !etape || !cadre) return null;
  const derniere = index >= presentes.length - 1;
  const hauteurEcran = window.innerHeight;
  // Bulle sous le bouton s'il reste de la place, sinon au-dessus.
  const enDessous = cadre.y + cadre.h + 170 < hauteurEcran || cadre.y < 190;
  const styleBulle = enDessous ? { top: Math.min(cadre.y + cadre.h + 12, hauteurEcran - 170) } : { bottom: hauteurEcran - cadre.y + 12 };

  return createPortal(
    <div className="visite" role="dialog" aria-modal="true" aria-label={`Tuto : ${etape.titre}`}>
      {/* Voile sombre percé d'un trou arrondi autour du bouton expliqué. */}
      <svg className="visite-voile" width="100%" height="100%" aria-hidden="true">
        <defs>
          <mask id="visite-masque">
            <rect width="100%" height="100%" fill="#fff" />
            <rect x={cadre.x} y={cadre.y} width={cadre.l} height={cadre.h} rx="14" fill="#000" />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(15, 17, 20, 0.62)" mask="url(#visite-masque)" />
      </svg>
      <div className="visite-trou" style={{ left: cadre.x, top: cadre.y, width: cadre.l, height: cadre.h }} />
      <div className="visite-bulle" style={styleBulle}>
        <strong>{etape.titre}</strong>
        <span>{etape.texte}</span>
        <div className="visite-bas">
          <span className="visite-pas">
            {index + 1} / {presentes.length}
          </span>
          <span>
            {!derniere && (
              <button type="button" className="visite-passer" onClick={finir}>
                Passer
              </button>
            )}
            <button type="button" className="visite-suivant" autoFocus onClick={() => (derniere ? finir() : setIndex(index + 1))}>
              {derniere ? 'Terminé' : 'Suivant'}
            </button>
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
