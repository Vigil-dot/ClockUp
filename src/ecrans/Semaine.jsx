import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ajouterJours, cleAujourdhui, jourDeSemaine, joursDe, libelleDates, libelleJour, memeSemaine, semaineDe, semaineVoisine } from '../calcul/dates.js';

const jourAvec = (creneaux) => ({ type: 'travail', creneaux: creneaux.map((c) => ({ ...c })), repas: 0, primes: 0, note: '' });
import { calculerSemaine, couperAMinuit, creneauxHabituels, remplissageSemaineNormale } from '../calcul/semaine.js';
import { ChoixCreneau } from '../composants/ChoixCreneau.jsx';
import { reglerFormatDurees } from '../calcul/temps.js';
import { enregistrerJour, enregistrerReglages, lireJour, useDateProfil, useJours, useReglages } from '../donnees/jours.js';
import { annulerRendue, cleSemaine, marquerRendue, marquerSemainesAvant, marquerVerifiee, useRendues, useVerifications } from '../donnees/periodes.js';
import { Parametres } from './Parametres.jsx';
import { Export } from './Export.jsx';
import { MonCompte } from './MonCompte.jsx';

const FIRESTORE = { useJours, useReglages, useDateProfil, enregistrerJour, enregistrerReglages, lireJour, useRendues, marquerRendue, annulerRendue, useVerifications, marquerVerifiee, marquerSemainesAvant };
import { Avis } from '../composants/Avis.jsx';
import { Feuille } from '../composants/Feuille.jsx';
import { Croix } from '../composants/icones.jsx';
import { VueHorizontale, VueVerticale } from './semaine/Vues.jsx';
import { SaisieJour } from './semaine/SaisieJour.jsx';
import { ChoixSemaine } from './semaine/ChoixSemaine.jsx';
import { useAffichage } from './semaine/useOrientation.js';
import { DELAI_RAPPELS, feuilleARendre, joursOublies, rappelsPermis } from '../calcul/rappels.js';
import { Visite } from '../composants/Visite.jsx';
import { Assistant, assistantDemande } from '../composants/Assistant.jsx';

const VISITE_SEMAINE = [
  { cible: '.semaine-v .navigation-semaine', titre: 'Changer de semaine', texte: 'Flèches ‹ ›, ou balaie l’écran vers la gauche ou la droite. Touche « Semaine N » pour choisir une semaine dans la liste.' },
  { cible: '.semaine-v .boutons-haut', titre: 'Mon compte et Paramètres', texte: 'Le bonhomme : totaux de l’année, périodes rendues, export de l’année, code. La roue : horaires habituels, base, rappels, entreprise.' },
  { cible: '.semaine-v .bulle-normale', titre: 'Semaine normale', texte: 'Remplit d’un coup les jours vides de la semaine avec tes horaires habituels (sauf les fériés).' },
  { cible: '.semaine-v .bulle-export', titre: 'Ma feuille', texte: 'Choisis les semaines, affiche la feuille pour les RH ou le récapitulatif, et marque-les rendues.' },
  { cible: '.semaine-v .liste-jours > button.jour', titre: 'Un jour rempli', texte: 'Touche un jour pour ouvrir sa fiche. Appui long (une demi-seconde) : menu rapide — habituel, congé, maladie, copier, coller, effacer.' },
  { cible: '.semaine-v .jour-vide', titre: 'Un jour vide', texte: '« Ajouter horaire » pour saisir tes heures, « Détails » pour la fiche complète, « Auto » pour mettre tes horaires habituels.' },
  { cible: '.semaine-v .totaux-semaine', titre: 'Total semaine', texte: 'Touche pour voir le détail : heures sup 25 % et 50 %, nuit, dimanche et férié, repas, primes, récup.' },
];

/** Écran principal : la semaine (vertical ou horizontal), saisie d'un jour, choix de la semaine. */
export function Semaine({ compte, donnees = FIRESTORE, apercu = {} }) {
  const { useJours, useReglages, enregistrerJour, enregistrerReglages, lireJour, useRendues } = donnees;
  const reglages = useReglages(compte.id, apercu.reglages);
  reglerFormatDurees(reglages.formatHeures); // affichage des durées : 8,75 ou 8h45
  const [aujourdhui, setAujourdhui] = useState(() => apercu.aujourdhui ?? cleAujourdhui());
  const [semaine, setSemaine] = useState(() => semaineDe(apercu.aujourdhui ?? cleAujourdhui()));
  const [saisie, setSaisie] = useState(apercu.saisie ?? null); // date du jour en cours de saisie
  const [fenetre, setFenetre] = useState(apercu.fenetre ?? null); // 'semaines' | 'compte' | 'parametres' | 'export'
  const [aConfirmer, setAConfirmer] = useState(null); // { cle, action } : jour d'une semaine déjà rendue
  const [ajoutHoraire, setAjoutHoraire] = useState(apercu.horaire ?? null); // jour vide : fenêtre « Ajouter un horaire »
  const [aNormaliser, setANormaliser] = useState(null); // « Semaine normale » : jours à remplir, en attente de confirmation
  const [semainesOuvertes, setSemainesOuvertes] = useState(() => new Set()); // rendues, modification acceptée
  const [avis, setAvis] = useState('');
  const [copie, setCopie] = useState(null); // jour copié (menu rapide) : { cle, entree }
  const [aEffacer, setAEffacer] = useState(null); // jour à effacer, en attente de confirmation
  const [assistant, setAssistant] = useState(() => apercu.assistant || assistantDemande()); // assistant de démarrage (nouveau profil)
  const [sens, setSens] = useState(null); // 'suivante' | 'precedente' : petit glissement à l'arrivée
  const depart = useRef(null); // début du balayage horizontal
  const affichage = useAffichage(reglages.affichageSemaine);

  // Retour dans l'appli un autre jour : on se recale sur la semaine actuelle.
  // Le même jour (après un appel, par exemple), on reste sur la semaine consultée.
  const jourVu = useRef(aujourdhui);
  useEffect(() => {
    const retour = () => {
      if (document.visibilityState !== 'visible') return;
      const a = cleAujourdhui();
      if (a === jourVu.current) return;
      jourVu.current = a;
      setAujourdhui(a);
      setSemaine(semaineDe(a));
    };
    document.addEventListener('visibilitychange', retour);
    return () => document.removeEventListener('visibilitychange', retour);
  }, []);

  const dates = joursDe(semaine);
  // + le dimanche précédent : un créneau qui passe minuit déborde sur le lundi.
  const jours = useJours(compte.id, ajouterJours(dates[0], -1), dates[6]);
  const calcul = useMemo(() => calculerSemaine({ semaine, jours, reglages, aujourdhui }), [semaine, jours, reglages, aujourdhui]);
  const enCours = semaineDe(aujourdhui);
  const rendues = useRendues(compte.id); // { set, lots }
  const rendue = rendues.set.has(cleSemaine(semaine));

  // Rappels dans l'appli (sans serveur) : jours oubliés sur les 7 derniers jours, feuille à rendre.
  const joursRecents = useJours(compte.id, ajouterJours(aujourdhui, -7), aujourdhui);
  const [rappelsMasques, setRappelsMasques] = useState(() => new Set()); // 'oublis' | 'feuille', le temps de la séance
  const maintenant = new Date();
  const heure = `${String(maintenant.getHours()).padStart(2, '0')}:${String(maintenant.getMinutes()).padStart(2, '0')}`;
  const dateProfil = donnees.useDateProfil(compte.id);
  const permis = rappelsPermis(aujourdhui, dateProfil); // rien pendant la 1re semaine du profil
  const oublis = !permis || joursRecents.enAttente ? [] : joursOublies({ aujourdhui, heure: apercu.heure ?? heure, jours: joursRecents, reglages });
  const aRendre = permis && feuilleARendre({ aujourdhui, reglages, rendues: rendues.set });
  const masquer = (quoi) => setRappelsMasques((m) => new Set(m).add(quoi));

  const fermerAvis = useCallback(() => setAvis(''), []);

  // Nouveau profil (premier lancement) : les semaines d'avant comptent comme rendues.
  const premierLancement = useRef(assistant);
  useEffect(() => {
    if (premierLancement.current && !apercu.assistant) donnees.marquerSemainesAvant(compte.id, enCours);
    premierLancement.current = false;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Aperçu de développement : ouvrir directement la confirmation « Semaine normale ».
  useEffect(() => {
    if (apercu.normale) setANormaliser(remplissageSemaineNormale({ semaine, jours, reglages }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apercu.normale]);

  /**
   * Enregistre un jour. Un créneau qui dépasse minuit est coupé : la suite (00:00 → fin)
   * est ajoutée au lendemain, lu avant d'écrire pour ne rien effacer (il peut être dans la semaine suivante).
   */
  const enregistrer = async (cle, entree) => {
    const lendemain = ajouterJours(cle, 1);
    const coupe = entree && couperAMinuit(entree, jours[lendemain] ?? (await lireJour(compte.id, lendemain)));
    if (coupe) {
      enregistrerJour(compte.id, cle, coupe.jour);
      enregistrerJour(compte.id, lendemain, coupe.lendemain);
      setAvis('Créneau coupé à minuit : la suite est ajoutée au lendemain.');
    } else {
      enregistrerJour(compte.id, cle, entree);
    }
  };

  const nomJour = (cle) => libelleJour(cle).split(' ').slice(0, 2).join(' ');

  /** Remplit un jour avec ses horaires habituels (bouton « Auto », menu rapide) ; garde l'info du jour. */
  const remplirHabituel = (cle) => {
    const creneaux = creneauxHabituels(reglages, jourDeSemaine(cle));
    if (!creneaux.length) return false;
    enregistrerJour(compte.id, cle, { ...jourAvec(creneaux), note: jours[cle]?.note ?? '' });
    return true;
  };

  // Menu rapide (appui long sur un jour) : Habituel, Congé, Maladie, Copier, Coller, Effacer.
  const executerRapide = (cle, quoi) => {
    const e = jours[cle];
    if (quoi === 'habituel') {
      setAvis(remplirHabituel(cle) ? `${nomJour(cle)} : horaires habituels.` : `Pas d’horaires habituels le ${nomJour(cle).split(' ')[0].toLowerCase()}.`);
    } else if (quoi === 'conge' || quoi === 'maladie') {
      enregistrerJour(compte.id, cle, { type: quoi, note: e?.note ?? '' });
      setAvis(`${nomJour(cle)} : ${quoi === 'conge' ? 'congé payé' : 'maladie'}.`);
    } else if (quoi === 'coller' && copie) {
      enregistrer(cle, copie.entree);
      setAvis(`${nomJour(copie.cle)} collé sur ${nomJour(cle).toLowerCase()}.`);
    } else if (quoi === 'effacer') {
      setAEffacer(cle);
    }
  };

  const actions = {
    copie: Boolean(copie),
    rapide: (cle, quoi) => {
      if (quoi === 'copier') {
        const e = jours[cle];
        if (!e) return setAvis('Ce jour est vide : rien à copier.');
        const { majLe, ...entree } = e; // eslint-disable-line no-unused-vars
        setCopie({ cle, entree });
        return setAvis(`${nomJour(cle)} copié. Appui long sur un autre jour → Coller.`);
      }
      if (rendue && !semainesOuvertes.has(cleSemaine(semaine))) setAConfirmer({ cle, action: 'rapide', quoi });
      else executerRapide(cle, quoi);
    },
    precedente: () => {
      setSens('precedente');
      setSemaine((s) => semaineVoisine(s, -1));
    },
    suivante: () => {
      setSens('suivante');
      setSemaine((s) => semaineVoisine(s, 1));
    },
    choisir: () => setFenetre('semaines'),
    saisir: (cle) => {
      // Semaine déjà rendue : on demande confirmation avant de la modifier.
      if (rendue && !semainesOuvertes.has(cleSemaine(semaine))) setAConfirmer({ cle, action: 'saisie' });
      else setSaisie(cle);
    },
    ajouterHoraire: (cle) => {
      if (rendue && !semainesOuvertes.has(cleSemaine(semaine))) setAConfirmer({ cle, action: 'horaire' });
      else setAjoutHoraire(cle);
    },
    // « Habituel » : remplit le jour avec ses horaires habituels, en un appui.
    habituel: (cle) => {
      if (rendue && !semainesOuvertes.has(cleSemaine(semaine))) setAConfirmer({ cle, action: 'habituel' });
      else remplirHabituel(cle);
    },
    compte: () => setFenetre('compte'),
    parametres: () => setFenetre('parametres'),
    exporter: () => setFenetre('export'),
    // « Semaine normale » : on montre d'abord ce qui va être rempli, puis on demande confirmation.
    normale: () => {
      const a = remplissageSemaineNormale({ semaine, jours, reglages });
      if (!a.length) setAvis('Aucun jour vide à remplir.');
      else setANormaliser(a);
    },
  };

  if (fenetre === 'export') {
    return (
      <>
        <Export
          compte={compte}
          enCours={enCours}
          aujourdhui={aujourdhui}
          reglages={reglages}
          donnees={donnees}
          rendues={rendues}
          onRetour={() => setFenetre(null)}
          onAvis={setAvis}
        />
        <Avis texte={avis} onFin={fermerAvis} />
      </>
    );
  }

  if (fenetre === 'parametres') {
    return (
      <>
        <Parametres
          reglages={reglages}
          ouverteDepart={apercu.vue}
          debutRappels={dateProfil ? ajouterJours(dateProfil, DELAI_RAPPELS) : ''}
          enregistrer={(champs) => enregistrerReglages(compte.id, champs)}
          onRetour={() => setFenetre(null)}
          onAvis={setAvis}
        />
        <Avis texte={avis} onFin={fermerAvis} />
      </>
    );
  }

  // Balayage horizontal sur l'écran : vers la gauche → semaine suivante, vers la droite → précédente.
  // Seul un geste nettement horizontal compte (le défilement vertical n'est pas gêné).
  const debutGeste = (e) => {
    // Les fenêtres (fiche du jour, cadran…) sont dessinées ailleurs dans la page, mais React leur
    // transmet quand même ces gestes : on ignore tout geste qui ne commence pas sur l'écran lui-même.
    if (!e.currentTarget.contains(e.target)) {
      depart.current = null;
      return;
    }
    const t = e.touches[0];
    depart.current = { x: t.clientX, y: t.clientY };
  };
  const finGeste = (e) => {
    if (!depart.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - depart.current.x;
    const dy = t.clientY - depart.current.y;
    depart.current = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    if (dx < 0) actions.suivante();
    else actions.precedente();
  };

  return (
    <div className="ecran-semaine" onTouchStart={debutGeste} onTouchEnd={finGeste}>
      <div key={`${semaine.annee}-${semaine.numero}`} className={sens ? `glisse-${sens}` : ''}>
      {affichage === 'horizontal' ? (
        <VueHorizontale calcul={calcul} aujourdhui={aujourdhui} actions={actions} rendue={rendue} />
      ) : (
        <VueVerticale calcul={calcul} aujourdhui={aujourdhui} actions={actions} totalOuvert={apercu.totalOuvert} rendue={rendue} chargement={Boolean(jours.enAttente) || apercu.chargement} menuDepart={apercu.menu} />
      )}
      </div>

      <Visite id="semaine" etapes={VISITE_SEMAINE} pret={!assistant && !saisie && !fenetre && !ajoutHoraire && !aConfirmer && !aNormaliser && !aEffacer && affichage !== 'horizontal'} />

      {assistant && (
        <Assistant
          reglages={reglages}
          enregistrer={(champs) => enregistrerReglages(compte.id, champs)}
          prenom={compte.nom?.split(' ')[0]}
          onFermer={() => setAssistant(false)}
        />
      )}

      {!assistant && !saisie && !fenetre && !ajoutHoraire && (
        <div className="rappels-bandeau">
          {oublis.length > 0 && !rappelsMasques.has('oublis') && (
            <div className="rappel">
              <button
                type="button"
                className="rappel-texte"
                onClick={() => {
                  setSemaine(semaineDe(oublis[0]));
                  setSaisie(oublis[0]);
                }}
              >
                <b>Rien de saisi</b>
                <span>{oublis.map((c) => libelleJour(c).replace(/ (janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)$/, '')).join(', ')}</span>
              </button>
              <button type="button" className="rappel-fermer" aria-label="Masquer ce rappel" onClick={() => masquer('oublis')}>
                <Croix taille={16} />
              </button>
            </div>
          )}
          {aRendre && !rappelsMasques.has('feuille') && (
            <div className="rappel">
              <button type="button" className="rappel-texte" onClick={() => setFenetre('export')}>
                <b>Feuille à rendre le {reglages.rappelFeuille?.jour ?? 20}</b>
                <span>Ouvre « Ma feuille » pour l’afficher et la marquer rendue</span>
              </button>
              <button type="button" className="rappel-fermer" aria-label="Masquer ce rappel" onClick={() => masquer('feuille')}>
                <Croix taille={16} />
              </button>
            </div>
          )}
        </div>
      )}

      {saisie && (
        <SaisieJour
          key={saisie}
          cle={saisie}
          entree={jours[saisie] ?? null}
          reglages={reglages}
          rouletteDepart={apercu.roulette}
          noteDepart={apercu.note}
          onFermer={() => setSaisie(null)}
          onValider={(entree) => {
            enregistrer(saisie, entree);
            setSaisie(null);
          }}
        />
      )}

      {fenetre === 'semaines' && (
        <ChoixSemaine
          compte={compte}
          donnees={donnees}
          reglages={reglages}
          aujourdhui={aujourdhui}
          affichee={semaine}
          enCours={enCours}
          rendues={rendues.set}
          onFermer={() => setFenetre(null)}
          onChoisir={(s) => {
            if (!memeSemaine(s, semaine)) setSemaine(s);
            setFenetre(null);
          }}
        />
      )}

      {fenetre === 'compte' && (
        <MonCompte
          compte={compte}
          donnees={donnees}
          reglages={reglages}
          enCours={enCours}
          aujourdhui={aujourdhui}
          rendues={rendues}
          onAvis={setAvis}
          vueDepart={apercu.vue}
          onFermer={() => setFenetre(null)}
        />
      )}

      {ajoutHoraire && (
        <ChoixCreneau
          sousTitre={libelleJour(ajoutHoraire)}
          mode={reglages.choixHeure}
          onFermer={() => setAjoutHoraire(null)}
          onValider={(creneaux) => {
            enregistrer(ajoutHoraire, jourAvec(creneaux));
            setAjoutHoraire(null);
          }}
        />
      )}

      {aNormaliser && (
        <Feuille onFermer={() => setANormaliser(null)} etiquette="Semaine normale" className="feuille-question" centree>
          <div className="entete-total">
            <div>
              <strong>Semaine normale</strong>
              <span>
                Semaine {semaine.numero} · {libelleDates(semaine)}
              </span>
            </div>
          </div>
          <p className="aide">
            {aNormaliser.length > 1 ? `Ces ${aNormaliser.length} jours vides` : 'Ce jour vide'} {aNormaliser.length > 1 ? 'seront remplis' : 'sera rempli'} avec
            tes horaires habituels (repas et prime à 0) :
          </p>
          <ul className="liste-normale">
            {aNormaliser.map(({ cle, entree }) => (
              <li key={cle}>
                <span>{libelleJour(cle)}</span>
                <b>{entree.creneaux.map((c) => `${c.debut} – ${c.fin}`).join(' · ')}</b>
              </li>
            ))}
          </ul>
          {rendue && <p className="aide">Attention : cette semaine est déjà rendue.</p>}
          <div className="deux-boutons">
            <button type="button" className="bouton-gris" onClick={() => setANormaliser(null)}>
              Annuler
            </button>
            <button
              type="button"
              className="bouton-principal"
              onClick={() => {
                aNormaliser.forEach(({ cle, entree }) => enregistrerJour(compte.id, cle, entree));
                setAvis(`${aNormaliser.length} jour${aNormaliser.length > 1 ? 's' : ''} rempli${aNormaliser.length > 1 ? 's' : ''}.`);
                setANormaliser(null);
              }}
            >
              Remplir
            </button>
          </div>
        </Feuille>
      )}

      {aEffacer && (
        <Feuille onFermer={() => setAEffacer(null)} etiquette="Effacer le jour" className="feuille-question" centree>
          <div className="entete-total">
            <div>
              <strong>Effacer {libelleJour(aEffacer).toLowerCase().replace(/^\w/, (c) => c.toUpperCase())} ?</strong>
              <span>Horaires, repas, prime et info seront supprimés.</span>
            </div>
          </div>
          <div className="deux-boutons">
            <button type="button" className="bouton-gris" onClick={() => setAEffacer(null)}>
              Non
            </button>
            <button
              type="button"
              className="bouton-danger"
              onClick={() => {
                enregistrerJour(compte.id, aEffacer, null);
                setAvis(`${nomJour(aEffacer)} effacé.`);
                setAEffacer(null);
              }}
            >
              Effacer
            </button>
          </div>
        </Feuille>
      )}

      {aConfirmer && (
        <Feuille onFermer={() => setAConfirmer(null)} etiquette="Semaine déjà rendue" className="feuille-question" centree>
          <div className="entete-total">
            <div>
              <strong>Semaine déjà rendue</strong>
              <span>Semaine {semaine.numero} · {libelleDates(semaine)}</span>
            </div>
          </div>
          <p className="aide">Cette semaine a déjà été rendue. Tu veux quand même la modifier ?</p>
          <div className="deux-boutons">
            <button type="button" className="bouton-gris" onClick={() => setAConfirmer(null)}>
              Non
            </button>
            <button
              type="button"
              className="bouton-principal"
              onClick={() => {
                setSemainesOuvertes((s) => new Set(s).add(cleSemaine(semaine)));
                if (aConfirmer.action === 'horaire') setAjoutHoraire(aConfirmer.cle);
                else if (aConfirmer.action === 'habituel') remplirHabituel(aConfirmer.cle);
                else if (aConfirmer.action === 'rapide') executerRapide(aConfirmer.cle, aConfirmer.quoi);
                else setSaisie(aConfirmer.cle);
                setAConfirmer(null);
              }}
            >
              Oui, modifier
            </button>
          </div>
        </Feuille>
      )}

      <Avis texte={avis} onFin={fermerAvis} />
    </div>
  );
}
