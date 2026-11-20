import { useEffect, useRef, useState } from 'react';

/** Code à 4 chiffres en 4 cases ; le clavier numérique du téléphone s'ouvre au toucher. */
export function CasesCode({ valeur, onChange, etiquette, autoFocus }) {
  const champ = useRef(null);
  useEffect(() => {
    if (autoFocus) champ.current?.focus();
  }, [autoFocus]);

  return (
    <div className="cases">
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          aria-hidden="true"
          className={(i < valeur.length ? 'remplie ' : '') + (i === Math.min(valeur.length, 3) ? 'active' : '')}
        >
          {i < valeur.length ? '•' : ''}
        </span>
      ))}
      <input
        ref={champ}
        // Champ invisible (les cases affichent des points) : type « text » + inputMode « numeric »
        // pour que le téléphone ouvre le clavier numérique (Android l'ignore sur un champ mot de passe).
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        enterKeyHint="next"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        maxLength={4}
        aria-label={etiquette}
        value={valeur}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 4))}
      />
    </div>
  );
}

/**
 * Choix d'un code demandé 2 fois. Appelle onChange(code) quand les deux saisies sont identiques,
 * onChange('') sinon.
 */
export function NouveauCode({ titre = 'Choisis ton code à 4 chiffres', onChange }) {
  const [premier, setPremier] = useState('');
  const [second, setSecond] = useState('');
  const confirmation = premier.length === 4;
  const different = second.length === 4 && second !== premier;

  const changer = (p, s) => {
    setPremier(p);
    setSecond(s);
    onChange(p.length === 4 && s === p ? p : '');
  };

  return (
    <div className="champ">
      <span className="champ-titre">{confirmation ? 'Confirme ton code' : titre}</span>
      {confirmation ? (
        <CasesCode key="second" valeur={second} etiquette="Confirme ton code" autoFocus onChange={(s) => changer(premier, s)} />
      ) : (
        <CasesCode key="premier" valeur={premier} etiquette={titre} onChange={(p) => changer(p, '')} />
      )}
      {different ? (
        <p className="erreur">Les deux codes ne sont pas pareils.</p>
      ) : (
        <span className="aide">
          {confirmation ? 'Tape le même code une 2e fois.' : 'On te le redemande une 2e fois pour confirmer.'}
        </span>
      )}
      {confirmation && (
        <button type="button" className="lien-discret" onClick={() => changer('', '')}>
          Recommencer le code
        </button>
      )}
    </div>
  );
}
