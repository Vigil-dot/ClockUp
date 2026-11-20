import { Effacer } from './icones.jsx';

const CHIFFRES = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

/** Pavé numérique à gros boutons (connexion). */
export function PaveNumerique({ onChiffre, onEffacer, desactive }) {
  return (
    <div className="pave">
      {CHIFFRES.map((c) => (
        <button key={c} type="button" disabled={desactive} onClick={() => onChiffre(c)}>
          {c}
        </button>
      ))}
      <span className="vide" />
      <button type="button" disabled={desactive} onClick={() => onChiffre('0')}>
        0
      </button>
      <button type="button" className="transparent" aria-label="Effacer" disabled={desactive} onClick={onEffacer}>
        <Effacer />
      </button>
    </div>
  );
}
