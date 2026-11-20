import { useState } from 'react';
import { Feuille } from './Feuille.jsx';
import { SelecteurHorloge } from './Horloge.jsx';
import { SelecteurRoulettes } from './Roulettes.jsx';
import { Croix } from './icones.jsx';
import { passeMinuit } from '../calcul/temps.js';

const NOMS = ['1er créneau', '2e créneau', '3e créneau'];
const VIDE = { debut: '00:00', fin: '00:00' };

/**
 * Fenêtre « Ajouter un horaire » : jusqu'à 2 créneaux (départ et fin) dans la même fenêtre,
 * réglés au cadran ou aux roulettes selon le réglage. Au cadran, une fois les minutes choisies,
 * on passe tout seul à l'horaire suivant (départ → fin → départ du 2e → fin du 2e).
 */
export function ChoixCreneau({
  titre = 'Ajouter un horaire',
  sousTitre,
  depart = [VIDE],
  max = 2,
  actifDepart = { index: 0, champ: 'debut' },
  mode,
  auDessus = false,
  libelles = ['Départ', 'Fin'],
  onValider,
  onFermer,
}) {
  const [creneaux, setCreneaux] = useState(() => (depart.length ? depart : [VIDE]).map((c) => ({ ...c })));
  const [actif, setActif] = useState(actifDepart);

  const champs = creneaux.flatMap((_, index) => [
    { index, champ: 'debut' },
    { index, champ: 'fin' },
  ]);
  const position = champs.findIndex((c) => c.index === actif.index && c.champ === actif.champ);
  const suivant = () => position < champs.length - 1 && setActif(champs[position + 1]);
  const changer = (valeur) =>
    setCreneaux((liste) => liste.map((c, i) => (i === actif.index ? { ...c, [actif.champ]: valeur } : c)));

  const retirer = (index) => {
    setCreneaux((liste) => liste.filter((_, i) => i !== index));
    setActif({ index: 0, champ: 'debut' });
  };
  const ajouter = () => {
    setCreneaux((liste) => [...liste, { ...VIDE }]);
    setActif({ index: creneaux.length, champ: 'debut' });
  };
  // Un créneau dont la fin est égale au départ (ex. 00:00 – 00:00) n'est pas encore réglé.
  const complet = creneaux.every((c) => c.debut !== c.fin);

  const valeur = creneaux[actif.index][actif.champ];

  return (
    <Feuille onFermer={onFermer} etiquette={titre} className="feuille-creneau" centree auDessus={auDessus}>
      <div className="roulettes-titre">
        <span>{sousTitre}</span>
      </div>

      <div className="creneaux-fenetre">
        {creneaux.map((c, index) => (
          <div key={index} className="ligne-creneau-fenetre">
            <div className="deux-horaires" role="tablist" aria-label={NOMS[index]}>
              {[
                ['debut', libelles[0]],
                ['fin', passeMinuit(c) && libelles[1] === 'Fin' ? 'Fin (lendemain)' : libelles[1]],
              ].map(([champ, libelle]) => {
                const estActif = actif.index === index && actif.champ === champ;
                return (
                  <button
                    key={champ}
                    type="button"
                    role="tab"
                    aria-selected={estActif}
                    className={estActif ? 'actif' : ''}
                    onClick={() => setActif({ index, champ })}
                  >
                    <small>{libelle}</small>
                    <b>{c[champ]}</b>
                  </button>
                );
              })}
            </div>
            {creneaux.length > 1 && (
              <button type="button" className="retirer" aria-label={`Retirer le ${NOMS[index]}`} onClick={() => retirer(index)}>
                <Croix taille={16} />
              </button>
            )}
          </div>
        ))}
        {creneaux.length < max && (
          <button type="button" className="ajout-creneau" onClick={ajouter}>
            + Ajouter un {creneaux.length + 1}e créneau
          </button>
        )}
      </div>

      {mode === 'roulettes' ? (
        <SelecteurRoulettes key={`${actif.index}-${actif.champ}`} valeur={valeur} onChange={changer} />
      ) : (
        <SelecteurHorloge key={`${actif.index}-${actif.champ}`} valeur={valeur} onChange={changer} onTermine={suivant} />
      )}

      <div className="deux-boutons">
        <button type="button" className="bouton-gris" onClick={onFermer}>
          Annuler
        </button>
        <button type="button" className="bouton-principal" disabled={!complet} onClick={() => onValider(creneaux)}>
          Valider
        </button>
      </div>
    </Feuille>
  );
}
