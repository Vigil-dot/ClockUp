import { Retour } from './icones.jsx';

/** En-tête sombre des écrans secondaires, avec bouton retour. */
export function EnTete({ titre, sousTitre, onRetour }) {
  return (
    <header className="entete">
      {onRetour && (
        <button type="button" className="bouton-carre" aria-label="Retour" onClick={onRetour}>
          <Retour />
        </button>
      )}
      <div className="entete-titre">
        <strong>{titre}</strong>
        {sousTitre && <span>{sousTitre}</span>}
      </div>
    </header>
  );
}
