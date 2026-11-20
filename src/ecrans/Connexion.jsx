import { useEffect, useState } from 'react';
import { Logo } from '../composants/Logo.jsx';
import { ChampsNom } from '../composants/ChampsNom.jsx';
import { PaveNumerique } from '../composants/PaveNumerique.jsx';
import { connecter, dernierNom } from '../compte/compte.js';
import { messageErreur } from '../compte/messages.js';
import { formaterAttente } from '../compte/blocage.js';
import { partieValide } from '../compte/identifiants.js';

/** Écran 9 : nom + code à 4 chiffres sur pavé numérique. */
export function Connexion({ allerVers }) {
  const [personne, setPersonne] = useState(dernierNom);
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState('');
  const [secousse, setSecousse] = useState(0);
  const [enCours, setEnCours] = useState(false);
  const [bloqueJusqua, setBloqueJusqua] = useState(0);
  const [maintenant, setMaintenant] = useState(Date.now);

  // Compte à rebours pendant un blocage.
  useEffect(() => {
    if (!bloqueJusqua) return;
    const minuterie = setInterval(() => {
      const t = Date.now();
      setMaintenant(t);
      if (t >= bloqueJusqua) {
        setBloqueJusqua(0);
        setErreur('');
      }
    }, 1000);
    return () => clearInterval(minuterie);
  }, [bloqueJusqua]);

  const bloque = bloqueJusqua > maintenant;

  const essayer = async (codeComplet) => {
    setEnCours(true);
    setErreur('');
    try {
      await connecter({ ...personne, code: codeComplet });
      // L'appli passe d'elle-même sur l'écran principal.
    } catch (e) {
      setCode('');
      setSecousse((n) => n + 1);
      if (e.code === 'bloque') {
        setMaintenant(Date.now());
        setBloqueJusqua(Date.now() + e.resteMs);
      }
      setErreur(messageErreur(e));
      setEnCours(false);
    }
  };

  const ajouterChiffre = (c) => {
    if (code.length >= 4 || enCours) return;
    const suite = code + c;
    setCode(suite);
    if (suite.length === 4) essayer(suite);
  };

  const texteErreur = bloque ? `Trop d’erreurs. Réessaie dans ${formaterAttente(bloqueJusqua - maintenant)}.` : erreur;

  return (
    <main className="ecran ecran-sombre">
      <Logo />

      <ChampsNom
        {...personne}
        onChange={(p) => {
          setPersonne(p);
          setErreur('');
        }}
      />

      <div className="code-points">
        <span>Ton code à 4 chiffres</span>
        <div key={secousse} className={'points' + (secousse ? ' secoue' : '')} aria-label={`${code.length} chiffres saisis sur 4`}>
          {[0, 1, 2, 3].map((i) => (
            <i key={i} className={i < code.length ? 'plein' : ''} />
          ))}
        </div>
        <p className="erreur" role="alert">
          {texteErreur}
        </p>
      </div>

      <PaveNumerique
        desactive={enCours || bloque || !partieValide(personne.prenom) || !partieValide(personne.nom)}
        onChiffre={ajouterChiffre}
        onEffacer={() => setCode((c) => c.slice(0, -1))}
      />

      <div className="liens">
        <button type="button" className="orange" onClick={() => allerVers('code-oublie', personne)}>
          Code oublié ?
        </button>
        <button type="button" onClick={() => allerVers('inscription')}>
          Nouveau ? Créer mon profil
        </button>
      </div>
    </main>
  );
}
