import { useMemo, useState } from 'react';
import { EnTete } from '../composants/EnTete.jsx';
import { Feuille } from '../composants/Feuille.jsx';
import { Coche, Croix, Oeil } from '../composants/icones.jsx';
import { AVANT_CLOCKUP, MOIS_3, MOIS_PAIE, ajouterJours, cleSemaine, lundiDe, libelleDates, moisDePaieParDefaut, moisVoisin, semaineVoisine } from '../calcul/dates.js';
import { calculerSemaine, tempsPartiel, totalPeriode } from '../calcul/semaine.js';
import { afficherDuree } from '../calcul/temps.js';
import { usePdf } from '../export/chargementPdf.js';
import { anneeDuRecap } from '../export/recap.js';
import { ouvrirPourImprimer } from '../export/partage.js';
import { useBalayageRetour } from '../composants/balayage.js';

import { Visite } from '../composants/Visite.jsx';

const NB_SEMAINES = 8; // semaines proposées

const VISITE_EXPORT = [
  { cible: '.ligne-export', titre: 'Choisir les semaines', texte: 'Touche une semaine pour l’ajouter à la feuille : elle se colore. 6 semaines au plus.' },
  { cible: '.bouton-rendue', titre: 'Rendue', texte: 'Gris : pas encore rendue, touche pour choisir le mois de paie. Vert avec le mois : déjà rendue, touche pour annuler.' },
  { cible: '.ecran-export .carte-reglages', titre: 'Total', texte: 'Les compteurs des semaines choisies.' },
  { cible: '.bouton-afficher', titre: 'Afficher', texte: 'Ouvre la feuille d’heures, le récapitulatif ou les deux. De là, tu peux l’imprimer, l’enregistrer ou l’envoyer.' },
];
const MAX_PDF = 6;

const CHOIX_AFFICHAGE = [
  { cle: 'feuille', titre: "Feuille d'heures", detail: 'À donner aux RH', feuille: true, recap: false },
  { cle: 'recap', titre: 'Récapitulatif', detail: 'Période et année, pour vérifier ta fiche de paie', feuille: false, recap: true },
  { cle: 'les-deux', titre: 'Les deux', detail: "Feuille d'heures puis récapitulatif", feuille: true, recap: true },
];

/** Écran 4 : « Ma feuille » — choisir les semaines, les marquer rendues, afficher la feuille et/ou le récapitulatif. */
export function Export({ compte, enCours, aujourdhui, reglages, donnees, rendues, onRetour, onAvis }) {
  const { useJours, marquerRendue, annulerRendue } = donnees;
  const balayage = useBalayageRetour(onRetour);

  // Les 8 dernières semaines, de la plus ancienne à la semaine en cours.
  const semaines = useMemo(
    () => Array.from({ length: NB_SEMAINES }, (_, i) => semaineVoisine(enCours, i - NB_SEMAINES + 1)),
    [enCours],
  );
  const jours = useJours(compte.id, ajouterJours(lundiDe(semaines[0]), -1), ajouterJours(lundiDe(enCours), 6));
  const calculs = useMemo(
    () => semaines.map((semaine) => calculerSemaine({ semaine, jours, reglages, aujourdhui })),
    [semaines, jours, reglages, aujourdhui],
  );

  // Cochées d'office : les semaines après la dernière semaine rendue (6 au plus).
  const [cochees, setCochees] = useState(() => {
    const derniereRendue = semaines.findLastIndex((s) => rendues.set.has(cleSemaine(s)));
    return new Set(semaines.slice(derniereRendue + 1).slice(-MAX_PDF).map(cleSemaine));
  });
  const [choixAffichage, setChoixAffichage] = useState(false);
  const [aAnnuler, setAAnnuler] = useState(null); // semaine dont on veut annuler le rendu
  const [aMarquer, setAMarquer] = useState(null); // { semaine, mois } : choix du mois de paie

  const choisies = calculs.filter((c) => cochees.has(cleSemaine(c.semaine)));
  const p = totalPeriode(choisies);
  const partiel = tempsPartiel(reglages.baseHebdo);

  // Récapitulatif : toute l'année de la dernière semaine cochée (semaine 1 → dernière semaine affichée).
  const derniere = choisies.at(-1)?.semaine ?? enCours;
  const joursAnnee = useJours(
    compte.id,
    ajouterJours(lundiDe({ annee: derniere.annee, numero: 1 }), -1),
    ajouterJours(lundiDe(derniere), 6),
  );

  const basculer = (cle) =>
    setCochees((avant) => {
      const apres = new Set(avant);
      if (apres.has(cle)) apres.delete(cle);
      else if (apres.size >= MAX_PDF) {
        onAvis(`${MAX_PDF} semaines au plus par feuille.`);
        return avant;
      } else apres.add(cle);
      return apres;
    });

  const pdf = usePdf(); // code des PDF, chargé à l'arrivée sur l'écran

  const afficher = ({ feuille, recap, cle }) => {
    const annee = recap ? anneeDuRecap({ semaines: choisies, jours: joursAnnee, reglages, aujourdhui, periodes: rendues.lots }) : undefined;
    const doc = pdf.pdfPeriode({
      nom: compte.nom,
      entreprise: reglages.entreprise,
      semaines: choisies,
      avecFeuille: feuille,
      avecRecap: recap,
      exporteLe: aujourdhui,
      annee,
    });
    ouvrirPourImprimer(doc.output('blob'), pdf.nomFichier(compte.nom, choisies, cle === 'recap' ? '_recap' : ''));
    setChoixAffichage(false);
  };

  const lignes = [
    ...(partiel ? [['H. complém.', p.complementaires, true]] : []),
    ['HS 25 %', p.hs25, true],
    ['HS 50 %', p.hs50, true],
    ['Dim/Férié', p.dimFerie, true],
    ['Nuit', p.nuit, true],
    ['Repas', p.repas, false],
    ['Primes dép.', p.primes, false],
    ['Récup', p.recup, true],
  ];

  return (
    <div className="fond-clair" {...balayage}>
      <main className="ecran ecran-clair ecran-export">
        <EnTete titre="Ma feuille" sousTitre="Touche les semaines à afficher" onRetour={onRetour} />

        <div className="contenu">
          <div className="liste-export">
            {calculs.map((c) => {
              const cle = cleSemaine(c.semaine);
              const cochee = cochees.has(cle);
              const rendue = rendues.set.has(cle);
              return (
                <div
                  key={cle}
                  className={`ligne-export${cochee ? ' cochee' : ''}`}
                  role="checkbox"
                  tabIndex={0}
                  aria-checked={cochee}
                  onClick={() => basculer(cle)}
                  onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && e.target === e.currentTarget && basculer(cle)}
                >
                  <span className="ligne-export-titre">
                    <strong>
                      Semaine {c.semaine.numero}
                      {c.semaine.annee !== enCours.annee && ` · ${c.semaine.annee}`}
                    </strong>
                    <span>{libelleDates(c.semaine)}</span>
                  </span>
                  <button
                    type="button"
                    className={`bouton-rendue${rendue ? ' rendue' : ''}`}
                    aria-label={rendue ? `Semaine ${c.semaine.numero} rendue — annuler` : `Marquer la semaine ${c.semaine.numero} comme rendue`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (rendue) setAAnnuler(c.semaine);
                      else setAMarquer({ semaine: c.semaine, mois: moisDePaieParDefaut(c.semaine) });
                    }}
                  >
                    {rendue ? <Coche taille={16} /> : <Croix taille={14} />}
                    <small>{rendue ? (rendues.mois.get(cle) === AVANT_CLOCKUP ? 'Avant' : MOIS_3[Number(rendues.mois.get(cle).slice(5, 7)) - 1]) : 'À rendre'}</small>
                  </button>
                </div>
              );
            })}
          </div>

          <section className="carte-reglages">
            <h2>
              Total {choisies.length > 1 ? `des ${choisies.length} semaines choisies` : choisies.length ? 'de la semaine choisie' : ''}
            </h2>
            {choisies.length ? (
              <div className="liste-compteurs">
                {lignes.map(([lib, v, heures]) => (
                  <div key={lib} className={v > 0 ? '' : 'nul'}>
                    <span>{lib}</span>
                    <b className={v > 0 ? 'acquis' : 'nul'}>{heures ? afficherDuree(v) : v}</b>
                  </div>
                ))}
              </div>
            ) : (
              <p className="aide">Touche au moins une semaine.</p>
            )}
          </section>
        </div>

        <div className="pied pied-export">
          <button type="button" className="bouton-principal bouton-afficher" disabled={!choisies.length || !pdf} onClick={() => setChoixAffichage(true)}>
            <Oeil /> Afficher
          </button>
          <p className="aide centre">Depuis la feuille affichée, tu peux l'imprimer, l'enregistrer ou l'envoyer.</p>
        </div>
      </main>

      <Visite id="export" etapes={VISITE_EXPORT} pret={!choixAffichage && !aAnnuler && !aMarquer} />

      {choixAffichage && (
        <Feuille onFermer={() => setChoixAffichage(false)} etiquette="Afficher" className="feuille-question" centree>
          <div className="entete-total">
            <div>
              <strong>Afficher</strong>
              <span>{choisies.length > 1 ? `Semaines ${choisies[0].semaine.numero} à ${derniere.numero}` : `Semaine ${derniere.numero}`}</span>
            </div>
          </div>
          <div className="choix-affichage">
            {CHOIX_AFFICHAGE.map((c) => (
              <button key={c.cle} type="button" className={c.cle === 'les-deux' ? 'principal' : ''} onClick={() => afficher(c)}>
                <strong>{c.titre}</strong>
                <span>{c.detail}</span>
              </button>
            ))}
          </div>
          <button type="button" className="bouton-gris" onClick={() => setChoixAffichage(false)}>
            Annuler
          </button>
        </Feuille>
      )}

      {aMarquer && (
        <Feuille onFermer={() => setAMarquer(null)} etiquette="Mois de paie" className="feuille-question" centree>
          <div className="entete-total">
            <div>
              <strong>Rendue pour quel mois de paie ?</strong>
              <span>
                Semaine {aMarquer.semaine.numero} · {libelleDates(aMarquer.semaine)}
              </span>
            </div>
          </div>
          <div className="choix-mois" role="radiogroup">
            {[-1, 0, 1].map((n) => {
              const m = moisVoisin(moisDePaieParDefaut(aMarquer.semaine), n);
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={m === aMarquer.mois}
                  className={m === aMarquer.mois ? 'actif' : ''}
                  onClick={() => setAMarquer({ ...aMarquer, mois: m })}
                >
                  {MOIS_PAIE[Number(m.slice(5, 7)) - 1]}
                  <small>{m.slice(0, 4)}</small>
                </button>
              );
            })}
          </div>
          <div className="deux-boutons">
            <button type="button" className="bouton-gris" onClick={() => setAMarquer(null)}>
              Annuler
            </button>
            <button
              type="button"
              className="bouton-principal"
              onClick={() => {
                marquerRendue(compte.id, cleSemaine(aMarquer.semaine), aMarquer.mois);
                setAMarquer(null);
              }}
            >
              Valider
            </button>
          </div>
        </Feuille>
      )}

      {aAnnuler && (
        <Feuille onFermer={() => setAAnnuler(null)} etiquette="Annuler le rendu" className="feuille-question" centree>
          <div className="entete-total">
            <div>
              <strong>Annuler le rendu ?</strong>
              <span>
                Semaine {aAnnuler.numero} · {libelleDates(aAnnuler)}
              </span>
            </div>
          </div>
          <p className="aide">La semaine ne sera plus marquée comme rendue.</p>
          <div className="deux-boutons">
            <button type="button" className="bouton-gris" onClick={() => setAAnnuler(null)}>
              Non
            </button>
            <button
              type="button"
              className="bouton-principal"
              onClick={() => {
                annulerRendue(compte.id, cleSemaine(aAnnuler));
                setAAnnuler(null);
              }}
            >
              Oui, annuler
            </button>
          </div>
        </Feuille>
      )}
    </div>
  );
}
