import { useState } from 'react';
import { ChoixCreneau } from './ChoixCreneau.jsx';
import { Poubelle } from './icones.jsx';
import { JOURS } from '../calcul/dates.js';
import { REGLAGES_PAR_DEFAUT } from '../donnees/reglages.js';

/**
 * Horaires habituels, une ligne par jour : un appui ouvre la fenêtre des horaires (3 créneaux au plus),
 * la poubelle en fait un jour de repos. Utilisé dans les Paramètres et l'assistant de démarrage.
 */
export function HorairesHabituels({ reglages, enregistrer, auDessus = false }) {
  const [jourEdite, setJourEdite] = useState(null); // 1 … 7
  const horaires = { ...REGLAGES_PAR_DEFAUT.horaires, ...reglages.horaires };
  const changerJour = (jour, creneaux) => enregistrer({ horaires: { ...horaires, [jour]: creneaux } });
  return (
    <>
      <div className="liste-horaires">
        {JOURS.map((nom, i) => {
          const jour = i + 1;
          const liste = horaires[jour] ?? [];
          return (
            <div key={jour} className="ligne-horaire">
              <button type="button" className="ligne-horaire-bouton" onClick={() => setJourEdite(jour)}>
                <strong>{nom}</strong>
                <span className="creneaux-habituels">
                  {liste.length ? liste.map((c, k) => <em key={k}>{`${c.debut}–${c.fin}`}</em>) : <i>Repos</i>}
                </span>
              </button>
              {liste.length > 0 && (
                <button type="button" className="ligne-horaire-effacer" aria-label={`${nom} : jour de repos`} onClick={() => changerJour(jour, [])}>
                  <Poubelle taille={16} />
                </button>
              )}
            </div>
          );
        })}
      </div>
      {jourEdite && (
        <ChoixCreneau
          sousTitre={`${JOURS[jourEdite - 1]} · horaires habituels`}
          depart={horaires[jourEdite] ?? []}
          max={3}
          mode={reglages.choixHeure}
          auDessus={auDessus}
          onFermer={() => setJourEdite(null)}
          onValider={(creneaux) => {
            changerJour(jourEdite, creneaux);
            setJourEdite(null);
          }}
        />
      )}
    </>
  );
}
