import { useState } from 'react';
import { Feuille } from '../../composants/Feuille.jsx';
import { ChoixHeure } from '../../composants/Roulettes.jsx';
import { ChoixHeureHorloge } from '../../composants/Horloge.jsx';
import { ChoixCreneau } from '../../composants/ChoixCreneau.jsx';
import { Coche, Couverts, Poubelle, Voiture } from '../../composants/icones.jsx';
import { TYPES, minutesHabituelles } from '../../calcul/semaine.js';
import { afficherDuree, controlerCreneaux, passeMinuit } from '../../calcul/temps.js';
import { JOURS, jourDeSemaine, libelleJour } from '../../calcul/dates.js';
import { nomFerie } from '../../calcul/feries.js';

import { Visite } from '../../composants/Visite.jsx';

const NOTE_MAX = 50;

const VISITE_FICHE = [
  { cible: '.fiche-simple .segments-types', titre: 'Type de jour', texte: 'Travaillé, Congé payé ou Maladie. Un congé ou un arrêt compte tes heures habituelles.' },
  { cible: '.fiche-simple .deux-horaires', titre: 'Horaires', texte: 'Touche Départ ou Fin pour régler l’heure. Un horaire qui passe minuit est coupé tout seul et la suite va au lendemain.' },
  { cible: '.fiche-simple .retirer', titre: 'Poubelle', texte: 'Efface ce créneau.' },
  { cible: '.fiche-simple .ajout-creneau', titre: 'Ajouter un horaire', texte: 'Jusqu’à 3 créneaux dans la journée.' },
  { cible: '.fiche-simple .tuile-repas', titre: 'Repas', texte: 'Nombre de paniers repas de la journée, avec − et +.' },
  { cible: '.fiche-simple .tuile-prime', titre: 'Prime de déplacement', texte: 'Coche si tu as droit à la prime ce jour-là.' },
  { cible: '.fiche-simple .bloc-info', titre: 'Info', texte: 'Une petite note (50 caractères), affichée sur la carte du jour et sur la feuille.' },
  { cible: '.fiche-simple .barre-actions', titre: 'Valider', texte: 'Enregistre la journée. « Annuler » ferme sans rien changer.' },
];

/** Valeurs de départ : le jour déjà saisi, sinon un jour vide (cases 00:00). */
function depart(cle, entree, reglages) {
  if (entree) {
    return {
      type: entree.type ?? 'travail',
      creneaux: (entree.creneaux ?? []).map((c) => ({ ...c })),
      repas: entree.repas ?? 0,
      primes: entree.primes ? 1 : 0,
      note: entree.note ?? '',
    };
  }
  return { type: 'travail', creneaux: [], repas: 0, primes: 0, note: '' };
}

function texteAlerte(a) {
  if (a.type === 'minuit') return `Le créneau ${a.creneaux[0]} finit le lendemain : il sera coupé à minuit et la suite sera ajoutée au lendemain. C’est bien ça ?`;
  if (a.type === 'vide') return `Le créneau ${a.creneaux[0]} commence et finit à la même heure.`;
  return `Les créneaux ${a.creneaux[0]} et ${a.creneaux[1]} se chevauchent.`;
}

/** Horloge façon Android ou roulettes, selon le réglage « Choix de l'heure ». */
export function ChoixDeLHeure({ mode, ...props }) {
  return mode === 'roulettes' ? <ChoixHeure {...props} /> : <ChoixHeureHorloge {...props} />;
}

/** Petite fenêtre de saisie de l'info du jour, le reste flouté. */
function FenetreNote({ valeur, onValider, onFermer, titre = 'Info', max = NOTE_MAX }) {
  const [texte, setTexte] = useState(valeur);
  // Première lettre en majuscule, quoi qu'il arrive.
  const valider = (brut = texte) => {
    const t = brut.trim().slice(0, max);
    onValider(t.charAt(0).toLocaleUpperCase('fr') + t.slice(1));
  };
  return (
    <Feuille onFermer={onFermer} etiquette={titre} className="feuille-note" centree auDessus>
      <div className="ligne-note">
        <label htmlFor="note">{titre}</label>
        <span>
          {texte.length} / {max}
        </span>
      </div>
      <form
        className="saisie-note"
        onSubmit={(e) => {
          e.preventDefault();
          valider();
        }}
      >
        <input
          id="note"
          type="text"
          className="champ-note"
          maxLength={max}
          autoFocus
          autoCapitalize="sentences"
          enterKeyHint="done"
          value={texte}
          onChange={(e) => setTexte(e.target.value.slice(0, max))}
        />
        <button type="button" className="bouton-principal" onClick={() => valider()}>
          Valider
        </button>
      </form>
    </Feuille>
  );
}

/** Écran 2 : saisie d'un jour (fenêtre pré-remplie). */
export function SaisieJour({ cle, entree, reglages, onValider, onFermer, rouletteDepart = null, noteDepart = false }) {
  const [jour, setJour] = useState(() => depart(cle, entree, reglages));
  // Fenêtre des horaires (même fenêtre que « Ajouter un horaire ») : { index, champ, ajout }
  const [fenetreHoraires, setFenetreHoraires] = useState(rouletteDepart);
  const [alertes, setAlertes] = useState(null);
  const [editionNote, setEditionNote] = useState(noteDepart);
  const ferie = nomFerie(cle, reglages.feries);
  const travail = jour.type === 'travail';
  const numero = jourDeSemaine(cle);

  const modifier = (champs) => {
    setJour((j) => ({ ...j, ...champs }));
    setAlertes(null);
  };
  const changerCreneau = (index, champ, valeur) =>
    modifier({ creneaux: jour.creneaux.map((c, i) => (i === index ? { ...c, [champ]: valeur } : c)) });



  const valider = (confirme = false) => {
    if (travail && !confirme) {
      const a = controlerCreneaux(jour.creneaux);
      if (a.length) return setAlertes(a);
    }
    onValider(travail ? jour : { type: jour.type, note: jour.note });
  };

  const habituel = minutesHabituelles(reglages, numero);
  // Lignes de créneaux affichées : un jour sans horaire montre une ligne 00:00 – 00:00 à toucher.
  const lignes = jour.creneaux.length ? jour.creneaux : [{ debut: '00:00', fin: '00:00' }];

  return (
    <Feuille onFermer={onFermer} etiquette={libelleJour(cle)} className="feuille-saisie fiche-simple" centree>
      <div className="roulettes-titre">
        <span>
          {libelleJour(cle)}
          {ferie && ` · Férié ${ferie}`}
        </span>
      </div>

      <div className="segments segments-types" role="radiogroup" aria-label="Type de jour">
        {Object.entries(TYPES).map(([valeur, libelle]) => (
          <button
            key={valeur}
            type="button"
            role="radio"
            aria-checked={jour.type === valeur}
            className={jour.type === valeur ? 'actif' : ''}
            onClick={() => modifier({ type: valeur })}
          >
            <i className={`point point-${valeur}`} aria-hidden="true" />
            {libelle}
          </button>
        ))}
      </div>

      {travail ? (
        <>
          <div className="creneaux-fenetre">
            {lignes.map((c, i) => (
              <div key={i} className="ligne-creneau-fenetre">
                <div className="deux-horaires">
                  {[
                    ['debut', 'Départ'],
                    ['fin', passeMinuit(c) ? 'Fin (lendemain)' : 'Fin'],
                  ].map(([champ, libelle]) => (
                    <button
                      key={champ}
                      type="button"
                      onClick={() =>
                        setFenetreHoraires(jour.creneaux.length ? { index: i, champ } : { index: 0, champ, ajout: true })
                      }
                    >
                      <small>{libelle}</small>
                      <b>{c[champ]}</b>
                    </button>
                  ))}
                </div>
                {jour.creneaux.length > 0 && (
                  <button
                    type="button"
                    className="retirer"
                    aria-label={`Retirer le créneau ${i + 1}`}
                    onClick={() => modifier({ creneaux: jour.creneaux.filter((_, k) => k !== i) })}
                  >
                    <Poubelle />
                  </button>
                )}
              </div>
            ))}
            {jour.creneaux.length < 3 && (
              <button
                type="button"
                className="ajout-creneau"
                onClick={() => setFenetreHoraires({ index: jour.creneaux.length, champ: 'debut', ajout: true })}
              >
                + Ajouter un horaire
              </button>
            )}
          </div>

          <div className="tuiles-extras">
            <div className={`tuile-extra tuile-repas${jour.repas ? ' active' : ''}`}>
              <span className="tuile-extra-titre">
                <Couverts /> Repas (panier)
              </span>
              <div className="mini-compteur">
                <button type="button" aria-label="Moins un repas" disabled={jour.repas <= 0} onClick={() => modifier({ repas: jour.repas - 1 })}>
                  −
                </button>
                <output aria-live="polite">{jour.repas}</output>
                <button type="button" aria-label="Plus un repas" onClick={() => modifier({ repas: Math.min(9, jour.repas + 1) })}>
                  +
                </button>
              </div>
            </div>
            <label className={`tuile-extra tuile-prime${jour.primes ? ' active' : ''}`}>
              <span className="tuile-extra-titre">
                <Voiture /> Prime de déplacement
              </span>
              <input type="checkbox" checked={jour.primes > 0} onChange={(e) => modifier({ primes: e.target.checked ? 1 : 0 })} />
              <span className="grosse-case" aria-hidden="true">
                <Coche taille={22} />
              </span>
            </label>
          </div>
        </>
      ) : (
        <p className="info-absence">
          {TYPES[jour.type]} : compte {afficherDuree(habituel)}, tes heures habituelles du {JOURS[numero - 1].toLowerCase()}.
        </p>
      )}

      <div className="bloc-info">
        <div className="ligne-note">
          <span className="titre-note">Info</span>
          <span>
            {jour.note.length} / {NOTE_MAX}
          </span>
        </div>
        <button type="button" className={`champ-note bouton-note${jour.note ? '' : ' vide'}`} onClick={() => setEditionNote(true)}>
          {jour.note || 'Ajouter une info'}
        </button>
      </div>

      <div className="barre-actions">
        {alertes ? (
          <div className="alerte" role="alert">
            {alertes.map((a, i) => (
              <p key={i}>{texteAlerte(a)}</p>
            ))}
            <div className="deux-boutons">
              <button type="button" className="bouton-gris" onClick={() => setAlertes(null)}>
                Corriger
              </button>
              <button type="button" className="bouton-principal" onClick={() => valider(true)}>
                C’est bon, valider
              </button>
            </div>
          </div>
        ) : (
          <div className="deux-boutons">
            <button type="button" className="bouton-gris" onClick={onFermer}>
              Annuler
            </button>
            <button type="button" className="bouton-principal" onClick={() => valider()}>
              Valider
            </button>
          </div>
        )}
      </div>

      <Visite id="fiche" etapes={VISITE_FICHE} pret={!fenetreHoraires && !editionNote} />

      {editionNote && (
        <FenetreNote
          valeur={jour.note}
          onFermer={() => setEditionNote(false)}
          onValider={(note) => {
            modifier({ note });
            setEditionNote(false);
          }}
        />
      )}

      {fenetreHoraires && (
        <ChoixCreneau
          sousTitre={libelleJour(cle)}
          depart={fenetreHoraires.ajout ? [...jour.creneaux, { debut: '00:00', fin: '00:00' }] : jour.creneaux}
          actifDepart={{ index: fenetreHoraires.index, champ: fenetreHoraires.champ }}
          max={3}
          mode={reglages.choixHeure}
          auDessus
          onFermer={() => setFenetreHoraires(null)}
          onValider={(creneaux) => {
            modifier({ creneaux });
            setFenetreHoraires(null);
          }}
        />
      )}
    </Feuille>
  );
}
