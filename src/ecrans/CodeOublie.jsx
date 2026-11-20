import { useState } from 'react';
import { EnTete } from '../composants/EnTete.jsx';
import { NouveauCode } from '../composants/CasesCode.jsx';
import { ChampsNom } from '../composants/ChampsNom.jsx';
import { changerCodeAvecReponse, lireQuestion } from '../compte/compte.js';
import { useBalayageRetour } from '../composants/balayage.js';
import { messageErreur } from '../compte/messages.js';
import { profilValide, reponseValide } from '../compte/identifiants.js';

/** Code oublié : bonne réponse à la question secrète → nouveau code. */
export function CodeOublie({ allerVers, personneDepart }) {
  const [personne, setPersonne] = useState(personneDepart ?? { prenom: '', nom: '' });
  const [question, setQuestion] = useState('');
  const [reponse, setReponse] = useState('');
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const balayage = useBalayageRetour(() => allerVers('connexion'));

  const agir = async (action) => {
    setEnCours(true);
    setErreur('');
    try {
      await action();
    } catch (e) {
      setErreur(messageErreur(e));
    }
    setEnCours(false);
  };

  const continuer = (e) => {
    e.preventDefault();
    if (!question) agir(async () => setQuestion(await lireQuestion(personne)));
    else agir(() => changerCodeAvecReponse({ ...personne, reponse, nouveauCode: code }));
  };

  const pret = question ? reponseValide(reponse) && code.length === 4 : profilValide(personne.prenom, personne.nom);

  return (
    <form className="ecran ecran-clair" onSubmit={continuer} {...balayage}>
      <EnTete titre="Code oublié" sousTitre="Réponds à ta question secrète" onRetour={() => allerVers('connexion')} />

      <div className="contenu">
        {!question ? (
          <ChampsNom {...personne} onChange={setPersonne} />
        ) : (
          <>
            <div className="champ">
              <span className="champ-titre">Ta question secrète</span>
              <div className="question">{question}</div>
              <label htmlFor="rep" style={{ marginTop: 6 }}>
                Ta réponse
              </label>
              <input
                id="rep"
                type="text"
                autoComplete="off"
                autoFocus
                value={reponse}
                onChange={(e) => setReponse(e.target.value)}
              />
            </div>
            <NouveauCode titre="Choisis ton nouveau code" onChange={setCode} />
          </>
        )}

        {erreur && (
          <p className="erreur" role="alert">
            {erreur}
          </p>
        )}
        <p className="aide">
          En dernier recours, l’administrateur peut remplacer ton code (il ne peut pas le lire).
        </p>
      </div>

      <div className="pied">
        <button type="submit" className="bouton-principal" disabled={!pret || enCours}>
          {enCours ? 'Patiente…' : question ? 'Changer mon code' : 'Continuer'}
        </button>
      </div>
    </form>
  );
}
