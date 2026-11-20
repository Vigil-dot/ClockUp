import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Feuille } from './Feuille.jsx';

const HAUTEUR = 50; // hauteur d'une ligne
const HEURES = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

/** Une roulette qui défile et se cale sur une valeur. */
function Roulette({ valeurs, valeur, onChange, unite, etiquette }) {
  const boite = useRef(null);
  const [indice, setIndice] = useState(Math.max(0, valeurs.indexOf(valeur)));
  const minuterie = useRef(null);

  useLayoutEffect(() => {
    if (boite.current) boite.current.scrollTop = indice * HAUTEUR;
    // seulement à l'ouverture
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => clearTimeout(minuterie.current), []);

  const defiler = () => {
    const i = Math.min(valeurs.length - 1, Math.max(0, Math.round(boite.current.scrollTop / HAUTEUR)));
    if (i !== indice) {
      setIndice(i);
      onChange(valeurs[i]);
    }
  };

  const choisir = (i) => boite.current.scrollTo({ top: i * HAUTEUR, behavior: 'smooth' });

  const touche = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      choisir(Math.min(valeurs.length - 1, Math.max(0, indice + (e.key === 'ArrowDown' ? 1 : -1))));
    }
  };

  return (
    <div className="roulette">
      <div
        ref={boite}
        className="roulette-liste"
        tabIndex={0}
        role="listbox"
        aria-label={etiquette}
        aria-activedescendant={`${etiquette}-${indice}`}
        onScroll={defiler}
        onKeyDown={touche}
      >
        {valeurs.map((v, i) => (
          <div
            key={v}
            id={`${etiquette}-${i}`}
            role="option"
            aria-selected={i === indice}
            className={`roulette-ligne ecart-${Math.min(Math.abs(i - indice), 2)}`}
            onClick={() => choisir(i)}
          >
            {v}
          </div>
        ))}
      </div>
      <span className="roulette-unite">{unite}</span>
    </div>
  );
}

const auPas = (m) => (MINUTES.includes(m) ? m : String((Math.round(Number(m) / 5) * 5) % 60).padStart(2, '0'));

/** Sélecteur d'heure à roulettes (sans fenêtre). Le remonter (key) pour changer de valeur de départ. */
export function SelecteurRoulettes({ valeur, onChange }) {
  const [h, m] = valeur.split(':');
  const minute = auPas(m);
  return (
    <>
      <div className="roulettes">
        <div className="roulettes-repere" aria-hidden="true" />
        <Roulette valeurs={HEURES} valeur={h} onChange={(v) => onChange(`${v}:${minute}`)} unite="h" etiquette="Heures" />
        <Roulette valeurs={MINUTES} valeur={minute} onChange={(v) => onChange(`${h}:${v}`)} unite="min" etiquette="Minutes" />
      </div>
      <p className="aide centre">Fais défiler · minutes par pas de 5</p>
    </>
  );
}

/** Choix d'une heure avec deux roulettes (heures 00-23, minutes par pas de 5). */
export function ChoixHeure({ titre, sousTitre, valeur, onValider, onFermer }) {
  const [h, m] = valeur.split(':');
  const [choix, setChoix] = useState(`${h}:${auPas(m)}`);
  return (
    <Feuille onFermer={onFermer} etiquette={titre} className="feuille-roulettes" auDessus centree>
      <div className="roulettes-titre">
        <span>{sousTitre}</span>
        <strong>{titre}</strong>
      </div>
      <SelecteurRoulettes valeur={choix} onChange={setChoix} />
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
