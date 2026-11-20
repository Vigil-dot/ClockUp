import { useState } from 'react';
import { EnTete } from '../composants/EnTete.jsx';
import { NouveauCode } from '../composants/CasesCode.jsx';
import { ChampsNom } from '../composants/ChampsNom.jsx';
import { Cadenas } from '../composants/icones.jsx';
import { creerProfil } from '../compte/compte.js';
import { assistantFini, demanderAssistant } from '../composants/Assistant.jsx';
import { useBalayageRetour } from '../composants/balayage.js';
import { messageErreur } from '../compte/messages.js';
import { QUESTIONS_SECRETES, profilValide, reponseValide } from '../compte/identifiants.js';

/** Écran 10 : créer mon profil. */
export function Inscription({ allerVers }) {
  const [personne, setPersonne] = useState({ prenom: '', nom: '' });
  const [code, setCode] = useState('');
  const [question, setQuestion] = useState(QUESTIONS_SECRETES[0]);
  const [reponse, setReponse] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const balayage = useBalayageRetour(() => allerVers('connexion'));

  const complet = profilValide(personne.prenom, personne.nom) && code.length === 4 && reponseValide(reponse);

  const valider = async (e) => {
    e.preventDefault();
    if (!complet || enCours) return;
    setEnCours(true);
    setErreur('');
    try {
      demanderAssistant(); // l'assistant de démarrage s'ouvrira sur l'écran Semaine
      await creerProfil({ ...personne, code, question, reponse });
    } catch (err) {
      assistantFini(); // profil non créé : pas d'assistant
      setErreur(messageErreur(err));
      setEnCours(false);
    }
  };

  return (
    <form className="ecran ecran-clair" onSubmit={valider} {...balayage}>
      <EnTete titre="Créer mon profil" sousTitre="Pas d’e-mail, pas de mot de passe" onRetour={() => allerVers('connexion')} />

      <div className="contenu">
        <div className="champ">
          <ChampsNom {...personne} onChange={setPersonne} />
          <span className="aide">Ton nom complet apparaîtra sur tes feuilles d’heures.</span>
        </div>

        <NouveauCode onChange={setCode} />

        <div className="champ">
          <label htmlFor="q">Question secrète (si tu oublies ton code)</label>
          <select id="q" value={question} onChange={(e) => setQuestion(e.target.value)}>
            {QUESTIONS_SECRETES.map((q) => (
              <option key={q}>{q}</option>
            ))}
          </select>
          <label htmlFor="rep" style={{ marginTop: 6 }}>
            Ta réponse
          </label>
          <input
            id="rep"
            type="text"
            autoComplete="off"
            maxLength={60}
            value={reponse}
            onChange={(e) => setReponse(e.target.value)}
          />
        </div>

        <div className="info">
          <Cadenas />
          <span>
            Ton code et ta réponse sont chiffrés : personne ne peut les lire, même pas l’administrateur. Tes feuilles ne
            sont visibles que par toi.
          </span>
        </div>

        {erreur && (
          <p className="erreur" role="alert">
            {erreur}
          </p>
        )}
      </div>

      <div className="pied">
        <button type="submit" className="bouton-principal" disabled={!complet || enCours}>
          {enCours ? 'Création…' : 'Créer mon profil'}
        </button>
      </div>
    </form>
  );
}
