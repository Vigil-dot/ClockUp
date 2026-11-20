import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Feuille } from '../../composants/Feuille.jsx';
import { Coche, Couverts, Croix, Lune, Oeil, Voiture } from '../../composants/icones.jsx';
import { FenetreTotal } from './Vues.jsx';
import { Visite } from '../../composants/Visite.jsx';

const VISITE_SEMAINES = [
  { cible: '.feuille-semaines .bulles', titre: 'Année', texte: 'Change d’année.' },
  { cible: '.ligne-semaine.affichee', titre: 'Une semaine', texte: 'Touche la ligne pour aller sur cette semaine. Coche verte : semaine rendue.' },
  { cible: '.ligne-semaine.affichee .resume-semaine', titre: 'Résumé', texte: 'Repas, primes, nuit et dimanche/férié de la semaine, chacun toujours à la même place.' },
  { cible: '.ligne-semaine.affichee .place-total', titre: 'Heures', texte: 'Le total d’heures de la semaine.' },
  { cible: '.ligne-semaine.affichee .bouton-oeil', titre: 'Détail', texte: 'Ouvre le total de la semaine : heures sup, nuit, repas, primes, récup.' },
];
import { ajouterJours, cleSemaine, libelleDates, lundiDe, memeSemaine, nombreSemaines } from '../../calcul/dates.js';
import { calculerSemaine } from '../../calcul/semaine.js';
import { afficherDuree, afficherTotal } from '../../calcul/temps.js';

/**
 * Petites pastilles de résumé, chacune à une place fixe (4 colonnes alignées d'une ligne à l'autre) :
 * repas, primes, nuit, dimanche/férié. Une place reste vide si la valeur est nulle.
 */
function Resume({ totaux }) {
  const places = [
    ['repas', <Couverts key="i" taille={11} />, totaux.repas, totaux.repas],
    ['prime', <Voiture key="i" taille={11} />, totaux.primes, totaux.primes],
    ['nuit', <Lune key="i" taille={10} />, totaux.nuit, afficherDuree(totaux.nuit)],
    ['dim', <span key="i" className="tuile-lettre">D/F</span>, totaux.dimFerie, afficherDuree(totaux.dimFerie)],
  ];
  return (
    <span className="resume-semaine">
      {places.map(([cle, icone, brut, valeur]) => (
        <span key={cle} className="place-puce">
          {brut > 0 && (
            <span className={`puce-semaine pastille-${cle}`}>
              {icone}
              <b>{valeur}</b>
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

/** Écran 16 : choisir une semaine (bulles d'année + une ligne par semaine avec son résumé). */
export function ChoixSemaine({ compte, donnees, reglages, aujourdhui, affichee, enCours, rendues = new Set(), onChoisir, onFermer }) {
  const [annee, setAnnee] = useState(affichee.annee);
  const [detail, setDetail] = useState(null); // calcul de la semaine dont on regarde le total
  const liste = useRef(null);
  const annees = [...new Set([enCours.annee - 1, enCours.annee, enCours.annee + 1, affichee.annee])].sort();

  // À l'ouverture (et au changement d'année), la liste défile jusqu'à la semaine affichée ou en cours.
  useLayoutEffect(() => {
    const cible = liste.current?.querySelector('[data-affichee="oui"]') ?? liste.current?.querySelector('[data-en-cours="oui"]');
    cible?.scrollIntoView({ block: 'center' });
  }, [annee]);

  const nb = nombreSemaines(annee);
  const semaines = useMemo(() => Array.from({ length: nb }, (_, i) => ({ annee, numero: i + 1 })), [annee, nb]);
  const jours = donnees.useJours(
    compte.id,
    ajouterJours(lundiDe(semaines[0]), -1),
    ajouterJours(lundiDe(semaines.at(-1)), 6),
  );
  const calculs = useMemo(
    () => semaines.map((semaine) => calculerSemaine({ semaine, jours, reglages, aujourdhui })),
    [semaines, jours, reglages, aujourdhui],
  );

  return (
    <Feuille onFermer={onFermer} etiquette="Choisir une semaine" className="feuille-semaines">
      <div className="semaines-haut">
        <div className="saisie-entete">
          <div>
            <strong>Choisir une semaine</strong>
          </div>
          <button type="button" className="bouton-rond" aria-label="Fermer" onClick={onFermer}>
            <Croix />
          </button>
        </div>
        <div className="bulles" role="radiogroup" aria-label="Année">
          {annees.map((a) => (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={a === annee}
              className={a === annee ? 'actif' : ''}
              onClick={() => setAnnee(a)}
            >
              {a}
            </button>
          ))}
        </div>
      </div>
      <div className="semaines-liste" ref={liste}>
        {calculs.map((calcul) => {
          const { semaine: s, totaux } = calcul;
          const estAffichee = memeSemaine(s, affichee);
          const estEnCours = memeSemaine(s, enCours);
          const rendue = rendues.has(cleSemaine(s));
          return (
            <div
              key={s.numero}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget && onChoisir(s)}
              data-affichee={estAffichee ? 'oui' : undefined}
              data-en-cours={estEnCours ? 'oui' : undefined}
              className={`ligne-semaine${estAffichee ? ' affichee' : ''}${estEnCours ? ' en-cours' : ''}`}
              onClick={() => onChoisir(s)}
            >
              <span className="ligne-semaine-titre">
                <strong>
                  Semaine {s.numero}
                  {rendue && (
                    <span className="rendue-titre" aria-label="Rendue">
                      <Coche taille={11} />
                    </span>
                  )}
                </strong>
                <span>{estEnCours ? <em>EN COURS</em> : libelleDates(s, { court: true })}</span>
              </span>
              <Resume totaux={totaux} />
              <span className="place-total">
                {totaux.total > 0 && <span className="pastille-total puce-total">{afficherTotal(totaux.total)}</span>}
              </span>
              <button
                type="button"
                className="bouton-oeil"
                aria-label={`Total de la semaine ${s.numero}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setDetail(calcul);
                }}
              >
                <Oeil taille={17} />
              </button>
            </div>
          );
        })}
      </div>
      <Visite id="semaines" etapes={VISITE_SEMAINES} pret={!detail} />
      {detail && <FenetreTotal calcul={detail} onFermer={() => setDetail(null)} auDessus />}
    </Feuille>
  );
}
