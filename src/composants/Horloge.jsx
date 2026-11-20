import { useRef, useState } from 'react';
import { Feuille } from './Feuille.jsx';

// Cadran façon Android, en 24 h : anneau extérieur 1 à 12, anneau intérieur 13 à 23 et 00.
// Minutes par pas de 5.
const TAILLE = 260;
const CENTRE = TAILLE / 2;
const R_EXT = 104;
const R_INT = 68;
const R_PASTILLE = 18;

const position = (indice, rayon) => {
  const angle = (indice / 12) * 2 * Math.PI;
  return { x: CENTRE + rayon * Math.sin(angle), y: CENTRE - rayon * Math.cos(angle) };
};

const HEURES_EXT = Array.from({ length: 12 }, (_, i) => (i === 0 ? 12 : i));
const HEURES_INT = Array.from({ length: 12 }, (_, i) => (i === 0 ? 0 : i + 12));
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

const deux = (n) => String(n).padStart(2, '0');

/** Valeur montrée par un point du cadran (coordonnées dans le dessin). */
function valeurAuPoint(x, y, mode) {
  const dx = x - CENTRE;
  const dy = y - CENTRE;
  const angle = (Math.atan2(dx, -dy) + 2 * Math.PI) % (2 * Math.PI);
  const indice = Math.round(angle / ((2 * Math.PI) / 12)) % 12;
  if (mode === 'minutes') return MINUTES[indice];
  const interieur = Math.hypot(dx, dy) < (R_EXT + R_INT) / 2;
  return interieur ? HEURES_INT[indice] : HEURES_EXT[indice];
}

function Cadran({ mode, heure, minute, onChoix, onFin }) {
  const dessin = useRef(null);
  const appui = useRef(false);

  const lire = (e) => {
    const r = dessin.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * TAILLE;
    const y = ((e.clientY - r.top) / r.height) * TAILLE;
    onChoix(valeurAuPoint(x, y, mode));
  };

  const selection = mode === 'heures' ? heure : minute;
  const nombres =
    mode === 'heures'
      ? [...HEURES_EXT.map((v, i) => ({ v, ...position(i, R_EXT), petit: false })), ...HEURES_INT.map((v, i) => ({ v, ...position(i, R_INT), petit: true }))]
      : MINUTES.map((v, i) => ({ v, ...position(i, R_EXT), petit: false }));
  const choisi = nombres.find((n) => n.v === selection) ?? nombres[0];

  const touche = (e) => {
    const pas = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (pas) {
      e.preventDefault();
      if (mode === 'heures') onChoix((heure + pas + 24) % 24);
      else onChoix((minute + pas * 5 + 60) % 60);
    } else if (e.key === 'Enter') onFin();
  };

  return (
    <svg
      ref={dessin}
      className="cadran"
      viewBox={`0 0 ${TAILLE} ${TAILLE}`}
      role="slider"
      tabIndex={0}
      aria-label={mode === 'heures' ? 'Heures' : 'Minutes'}
      aria-valuemin={0}
      aria-valuemax={mode === 'heures' ? 23 : 55}
      aria-valuenow={selection}
      onKeyDown={touche}
      onPointerDown={(e) => {
        appui.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        lire(e);
      }}
      onPointerMove={(e) => appui.current && lire(e)}
      onPointerUp={() => {
        if (!appui.current) return;
        appui.current = false;
        onFin();
      }}
    >
      <circle cx={CENTRE} cy={CENTRE} r={CENTRE - 2} className="cadran-fond" />
      <line x1={CENTRE} y1={CENTRE} x2={choisi.x} y2={choisi.y} className="cadran-aiguille" />
      <circle cx={CENTRE} cy={CENTRE} r={4} className="cadran-centre" />
      <circle cx={choisi.x} cy={choisi.y} r={R_PASTILLE} className="cadran-choix" />
      {nombres.map((n) => (
        <text
          key={`${n.petit}-${n.v}`}
          x={n.x}
          y={n.y}
          className={`cadran-nombre${n.petit ? ' petit' : ''}${n.v === selection ? ' choisi' : ''}`}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {deux(n.v)}
        </text>
      ))}
    </svg>
  );
}

/**
 * Sélecteur d'heure au cadran (sans fenêtre) : HH:MM en haut, cadran dessous.
 * onTermine est appelé quand les minutes ont été choisies.
 */
export function SelecteurHorloge({ valeur, onChange, onTermine }) {
  const [h, m] = valeur.split(':').map(Number);
  const heure = h;
  const minute = (Math.round(m / 5) * 5) % 60;
  const [mode, setMode] = useState('heures');
  const changer = (hh, mm) => onChange(`${deux(hh)}:${deux(mm)}`);

  return (
    <>
      <div className="horloge-affichage" aria-live="polite">
        <button type="button" className={mode === 'heures' ? 'actif' : ''} onClick={() => setMode('heures')} aria-label={`Heures : ${deux(heure)}`}>
          {deux(heure)}
        </button>
        <span>:</span>
        <button type="button" className={mode === 'minutes' ? 'actif' : ''} onClick={() => setMode('minutes')} aria-label={`Minutes : ${deux(minute)}`}>
          {deux(minute)}
        </button>
      </div>
      <Cadran
        mode={mode}
        heure={heure}
        minute={minute}
        onChoix={(v) => (mode === 'heures' ? changer(v, minute) : changer(heure, v))}
        onFin={() => (mode === 'heures' ? setMode('minutes') : onTermine?.())}
      />
      <p className="aide centre">{mode === 'heures' ? 'Touche l’heure, puis les minutes' : 'Minutes par pas de 5'}</p>
    </>
  );
}

/** Choix d'une heure avec un cadran façon Android : d'abord l'heure, puis les minutes. */
export function ChoixHeureHorloge({ titre, sousTitre, valeur, onValider, onFermer }) {
  const [choix, setChoix] = useState(valeur);
  return (
    <Feuille onFermer={onFermer} etiquette={titre} className="feuille-horloge" auDessus centree>
      <div className="roulettes-titre">
        <span>{sousTitre}</span>
        <strong>{titre}</strong>
      </div>
      <SelecteurHorloge valeur={choix} onChange={setChoix} />
      <div className="deux-boutons">
        <button type="button" className="bouton-gris" onClick={onFermer}>
          Annuler
        </button>
        <button type="button" className="bouton-principal" onClick={() => onValider(choix)}>
          Valider {choix}
        </button>
      </div>
    </Feuille>
  );
}
