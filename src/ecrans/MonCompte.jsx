import { useMemo, useState } from 'react';
import { Feuille } from '../composants/Feuille.jsx';
import { CasesCode, NouveauCode } from '../composants/CasesCode.jsx';
import { Oeil } from '../composants/icones.jsx';
import { AVANT_CLOCKUP, MOIS_COURTS, MOIS_PAIE, ajouterJours, lundiDe, nombreSemaines, semaineDeCle } from '../calcul/dates.js';
import { calculerSemaine } from '../calcul/semaine.js';
import { afficherDuree } from '../calcul/temps.js';
import { anneeDuRecap, compterAbsences, lignesAnnee, sommeCompteurs } from '../export/recap.js';
import { usePdf } from '../export/chargementPdf.js';
import { ouvrirPourImprimer } from '../export/partage.js';
import { changerCode, changerQuestion, deconnecter, supprimerCompte } from '../compte/compte.js';
import { QUESTIONS_SECRETES, reponseValide } from '../compte/identifiants.js';
import { messageErreur } from '../compte/messages.js';

import { Visite } from '../composants/Visite.jsx';

const VISITE_COMPTE = [
  { cible: '.feuille-compte .choix-affichage button:nth-child(1)', titre: 'Totaux de l’année', texte: 'Tes heures sup, nuit, dimanche, repas et primes depuis janvier, à comparer avec ta fiche de paie.' },
  { cible: '.feuille-compte .choix-affichage button:nth-child(2)', titre: 'Périodes rendues', texte: 'Une carte par mois de paie : coche « Vérifié sur fiche de paie », revois le récapitulatif ou réimprime la feuille.' },
  { cible: '.feuille-compte .choix-affichage button:nth-child(3)', titre: 'Exporter l’année', texte: 'Un PDF avec toutes les semaines de l’année et une page de bilan.' },
  { cible: '.feuille-compte .liste-compte', titre: 'Code et question secrète', texte: 'Change ton code à 4 chiffres, ou la question qui sert si tu l’oublies.' },
  { cible: '.feuille-compte .bouton-secondaire', titre: 'Se déconnecter', texte: 'Pour laisser le téléphone à quelqu’un d’autre. Tes heures restent enregistrées.' },
];

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

/** En-tête des fenêtres : titre, sous-titre, croix. */
function Entete({ titre, sousTitre, onFermer }) {
  return (
    <div className="entete-total">
      <div>
        <strong>{titre}</strong>
        {sousTitre && <span>{sousTitre}</span>}
      </div>
      {onFermer && (
        <button type="button" className="bouton-rond" aria-label="Fermer" onClick={onFermer}>
          ✕
        </button>
      )}
    </div>
  );
}

/** Totaux de l'année en cours, de la semaine 1 à la semaine actuelle (jamais de récup). */
function TotauxAnnee({ compte, donnees, reglages, enCours, aujourdhui, onFermer }) {
  const debut = ajouterJours(lundiDe({ annee: enCours.annee, numero: 1 }), -1);
  const fin = ajouterJours(lundiDe(enCours), 6);
  const jours = donnees.useJours(compte.id, debut, fin);
  const t = useMemo(() => {
    const calculs = Array.from({ length: enCours.numero }, (_, i) =>
      calculerSemaine({ semaine: { annee: enCours.annee, numero: i + 1 }, jours, reglages, aujourdhui }),
    );
    return sommeCompteurs(calculs);
  }, [jours, reglages, enCours, aujourdhui]);
  const absences = reglages.congesDansBilan ? compterAbsences(jours, ajouterJours(debut, 1), fin) : null;
  const lignes = [
    ['HS 25 %', t.hs25, true],
    ['HS 50 %', t.hs50, true],
    ['Dim/Férié', t.dimFerie, true],
    ['Nuit', t.nuit, true],
    ['Repas', t.repas, false],
    ['Primes dép.', t.primes, false],
    ...(absences
      ? [
          ['Congés payés (jours)', absences.conges, false],
          ['Maladie (jours)', absences.maladie, false],
        ]
      : []),
  ];
  return (
    <Feuille onFermer={onFermer} etiquette={`Totaux ${enCours.annee}`} className="feuille-total" centree auDessus>
      <Entete titre={`Totaux ${enCours.annee}`} sousTitre={`Semaines 1 à ${enCours.numero}`} onFermer={onFermer} />
      <div className="liste-compteurs carte-liste">
        {lignes.map(([lib, v, heures]) => (
          <div key={lib} className={v > 0 ? '' : 'nul'}>
            <span>{lib}</span>
            <b className={v > 0 ? 'acquis' : 'nul'}>{heures ? afficherDuree(v) : v}</b>
          </div>
        ))}
      </div>
      <p className="aide">À comparer avec le cumul annuel de ta fiche de paie.</p>
    </Feuille>
  );
}

/** Bouton « Afficher » de l'export de l'année : lit les jours de l'année choisie, puis ouvre le PDF. */
function AfficherAnnee({ compte, donnees, reglages, enCours, aujourdhui, rendues, annee, onFait }) {
  // Année en cours : semaines 1 à la semaine actuelle ; année passée : toutes ses semaines.
  const nb = annee === enCours.annee ? enCours.numero : nombreSemaines(annee);
  const debut = ajouterJours(lundiDe({ annee, numero: 1 }), -1);
  const fin = ajouterJours(lundiDe({ annee, numero: nb }), 6);
  const jours = donnees.useJours(compte.id, debut, fin);
  const pdf = usePdf();
  const pret = !jours.enAttente && Boolean(pdf);
  const afficher = () => {
    const semaines = Array.from({ length: nb }, (_, i) =>
      calculerSemaine({ semaine: { annee, numero: i + 1 }, jours, reglages, aujourdhui }),
    );
    const bilan = lignesAnnee({ annee, derniere: nb, calculs: semaines, periodes: rendues.lots, choisies: [] });
    const absences = reglages.congesDansBilan ? compterAbsences(jours, ajouterJours(debut, 1), fin) : null;
    const doc = pdf.pdfAnnee({ nom: compte.nom, entreprise: reglages.entreprise, semaines, bilan, exporteLe: aujourdhui, absences });
    ouvrirPourImprimer(doc.output('blob'), pdf.nomFichierAnnee(compte.nom, annee));
    onFait();
  };
  return (
    <button type="button" className="bouton-principal bouton-afficher" disabled={!pret} onClick={afficher}>
      <Oeil /> {pret ? 'Afficher' : 'Chargement…'}
    </button>
  );
}

/** Export de l'année : choix de l'année (en cours ou passée), puis PDF (semaines 4 par page + bilan annuel). */
function ExportAnnee(props) {
  const { enCours, onFermer } = props;
  const [annee, setAnnee] = useState(enCours.annee);
  const annees = [enCours.annee, enCours.annee - 1, enCours.annee - 2];
  return (
    <Feuille onFermer={onFermer} etiquette="Exporter l'année" className="feuille-question" centree auDessus>
      <Entete
        titre="Exporter l'année"
        sousTitre={`${annee === enCours.annee ? `Semaines 1 à ${enCours.numero}` : `Semaines 1 à ${nombreSemaines(annee)}`} + bilan annuel`}
        onFermer={onFermer}
      />
      <div className="bulles" role="radiogroup" aria-label="Année">
        {annees.map((a) => (
          <button key={a} type="button" role="radio" aria-checked={a === annee} className={a === annee ? 'actif' : ''} onClick={() => setAnnee(a)}>
            {a}
          </button>
        ))}
      </div>
      <p className="aide">Toutes les semaines, 4 par page, puis une page de bilan pour comparer avec ta fiche de paie.</p>
      <AfficherAnnee key={annee} {...props} annee={annee} onFait={onFermer} />
    </Feuille>
  );
}

/**
 * Périodes rendues : une carte par mois de paie (semaines, dates, aperçu des compteurs),
 * « À vérifier » / « Vérifiée », case « Vérifié sur fiche de paie », récapitulatif et réimpression.
 */
function PeriodesRendues({ compte, donnees, reglages, aujourdhui, rendues, verifiees, onFermer }) {
  const lots = useMemo(() => [...rendues.lots].filter((l) => l.semaines.length && l.mois !== AVANT_CLOCKUP).sort((a, b) => (a.mois < b.mois ? 1 : -1)), [rendues.lots]);
  const toutes = lots.flatMap((l) => l.semaines).sort();
  // Jours lus : de la semaine 1 de la plus ancienne année (pour la partie « Année » du récapitulatif) à la dernière semaine rendue.
  const premiere = toutes.length ? semaineDeCle(toutes[0]) : { annee: 2000, numero: 1 };
  const derniere = toutes.length ? semaineDeCle(toutes.at(-1)) : premiere;
  const jours = donnees.useJours(
    compte.id,
    ajouterJours(lundiDe({ annee: premiere.annee, numero: 1 }), -1),
    ajouterJours(lundiDe(derniere), 6),
  );
  const pdf = usePdf();
  const pret = !jours.enAttente && Boolean(pdf);
  const calcul = (cle) => calculerSemaine({ semaine: semaineDeCle(cle), jours, reglages, aujourdhui });
  const aVerifier = lots.filter((l) => !verifiees.has(l.mois)).length;

  const ouvrir = (lot, { feuille, recap }) => {
    const semaines = lot.semaines.map(calcul);
    const annee = recap ? anneeDuRecap({ semaines, jours, reglages, aujourdhui, periodes: rendues.lots }) : undefined;
    const doc = pdf.pdfPeriode({
      nom: compte.nom,
      entreprise: reglages.entreprise,
      semaines,
      avecFeuille: feuille,
      avecRecap: recap,
      exporteLe: aujourdhui,
      annee,
    });
    ouvrirPourImprimer(doc.output('blob'), pdf.nomFichier(compte.nom, semaines, recap ? '_recap' : ''));
  };

  return (
    <Feuille onFermer={onFermer} etiquette="Périodes rendues" className="feuille-total feuille-periodes" centree auDessus>
      <Entete
        titre="Périodes rendues"
        sousTitre={lots.length ? (aVerifier ? `${aVerifier} à vérifier` : 'Toutes vérifiées') : 'Aucune pour l’instant'}
        onFermer={onFermer}
      />
      {!lots.length && <p className="aide">Marque tes semaines comme rendues dans « Ma feuille » : elles apparaîtront ici, par mois de paie.</p>}
      <div className="liste-periodes">
        {lots.map((lot) => {
          const verifiee = verifiees.has(lot.mois);
          const semaines = pret ? lot.semaines.map(calcul) : [];
          const t = sommeCompteurs(semaines);
          const a = semaineDeCle(lot.semaines[0]);
          const b = semaineDeCle(lot.semaines.at(-1));
          const date = (cle) => `${Number(cle.slice(8, 10))} ${MOIS_COURTS[Number(cle.slice(5, 7)) - 1]}`;
          const du = date(lundiDe(a));
          const au = date(ajouterJours(lundiDe(b), 6));
          return (
            <section key={lot.mois} className={`carte-periode${verifiee ? '' : ' a-verifier'}`}>
              <div className="carte-periode-haut">
                <div>
                  <strong>
                    {MOIS_PAIE[Number(lot.mois.slice(5, 7)) - 1]} {lot.mois.slice(0, 4)}
                  </strong>
                  <span>
                    {lot.semaines.length > 1 ? `Semaines ${a.numero} à ${b.numero}` : `Semaine ${a.numero}`} · {du} – {au}
                  </span>
                </div>
                <em className={verifiee ? 'badge-verifiee' : 'badge-a-verifier'}>{verifiee ? 'Vérifiée' : 'À vérifier'}</em>
              </div>
              <div className="apercu-periode">
                {[
                  ['HS 25 %', afficherDuree(t.hs25)],
                  ['HS 50 %', afficherDuree(t.hs50)],
                  ['Repas', t.repas],
                  ['Primes', t.primes],
                ].map(([lib, v]) => (
                  <span key={lib}>
                    <small>{lib}</small>
                    <b>{pret ? v : '…'}</b>
                  </span>
                ))}
              </div>
              <label className="case-verifiee">
                <input type="checkbox" checked={verifiee} onChange={(e) => donnees.marquerVerifiee(compte.id, lot.mois, e.target.checked)} />
                <span>Vérifié sur fiche de paie</span>
              </label>
              <div className="deux-boutons">
                <button type="button" className="bouton-secondaire" disabled={!pret} onClick={() => ouvrir(lot, { feuille: false, recap: true })}>
                  Voir le récapitulatif
                </button>
                <button type="button" className="bouton-secondaire" disabled={!pret} onClick={() => ouvrir(lot, { feuille: true, recap: false })}>
                  Réimprimer
                </button>
              </div>
            </section>
          );
        })}
      </div>
    </Feuille>
  );
}

/** Changer mon code : code actuel, puis nouveau code (2 fois). */
function ChangerCode({ onFermer, onAvis }) {
  const [actuel, setActuel] = useState('');
  const [nouveau, setNouveau] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const valider = async () => {
    setEnCours(true);
    setErreur('');
    try {
      await changerCode({ code: actuel, nouveauCode: nouveau });
      onAvis('Ton code a été changé.');
      onFermer();
    } catch (e) {
      setErreur(messageErreur(e));
      setActuel('');
      setEnCours(false);
    }
  };
  return (
    <Feuille onFermer={onFermer} etiquette="Changer mon code" className="feuille-question" centree auDessus>
      <Entete titre="Changer mon code" onFermer={onFermer} />
      <div className="champ">
        <span className="champ-titre">Ton code actuel</span>
        <CasesCode valeur={actuel} onChange={setActuel} etiquette="Ton code actuel" autoFocus />
      </div>
      {actuel.length === 4 && <NouveauCode titre="Ton nouveau code" onChange={setNouveau} />}
      {erreur && (
        <p className="erreur" role="alert">
          {erreur}
        </p>
      )}
      <div className="deux-boutons">
        <button type="button" className="bouton-gris" onClick={onFermer}>
          Annuler
        </button>
        <button type="button" className="bouton-principal" disabled={actuel.length !== 4 || nouveau.length !== 4 || enCours} onClick={valider}>
          {enCours ? 'Un instant…' : 'Valider'}
        </button>
      </div>
    </Feuille>
  );
}

/** Changer ma question secrète : nouvelle question + réponse, puis le code pour confirmer. */
function ChangerQuestion({ onFermer, onAvis }) {
  const [question, setQuestion] = useState(QUESTIONS_SECRETES[0]);
  const [reponse, setReponse] = useState('');
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const valider = async () => {
    setEnCours(true);
    setErreur('');
    try {
      await changerQuestion({ code, question, reponse });
      onAvis('Ta question secrète a été changée.');
      onFermer();
    } catch (e) {
      setErreur(messageErreur(e));
      setCode('');
      setEnCours(false);
    }
  };
  return (
    <Feuille onFermer={onFermer} etiquette="Changer ma question secrète" className="feuille-question" centree auDessus>
      <Entete titre="Changer ma question secrète" sousTitre="Elle sert si tu oublies ton code" onFermer={onFermer} />
      <div className="champ">
        <label htmlFor="nq">Nouvelle question</label>
        <select id="nq" value={question} onChange={(e) => setQuestion(e.target.value)}>
          {QUESTIONS_SECRETES.map((q) => (
            <option key={q}>{q}</option>
          ))}
        </select>
        <label htmlFor="nr" style={{ marginTop: 6 }}>
          Ta réponse
        </label>
        <input id="nr" type="text" autoComplete="off" maxLength={60} value={reponse} onChange={(e) => setReponse(e.target.value)} />
      </div>
      <div className="champ">
        <span className="champ-titre">Ton code pour confirmer</span>
        <CasesCode valeur={code} onChange={setCode} etiquette="Ton code pour confirmer" />
      </div>
      {erreur && (
        <p className="erreur" role="alert">
          {erreur}
        </p>
      )}
      <div className="deux-boutons">
        <button type="button" className="bouton-gris" onClick={onFermer}>
          Annuler
        </button>
        <button type="button" className="bouton-principal" disabled={!reponseValide(reponse) || code.length !== 4 || enCours} onClick={valider}>
          {enCours ? 'Un instant…' : 'Valider'}
        </button>
      </div>
    </Feuille>
  );
}

/** Suppression du compte : le code à 4 chiffres est demandé pour valider. */
function SuppressionCompte({ onFermer }) {
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const supprimer = async () => {
    setEnCours(true);
    setErreur('');
    try {
      await supprimerCompte({ code });
      // Le compte n'existe plus : l'appli revient d'elle-même à l'écran de connexion.
    } catch (e) {
      setErreur(messageErreur(e));
      setCode('');
      setEnCours(false);
    }
  };
  return (
    <Feuille onFermer={onFermer} etiquette="Supprimer mon compte" className="feuille-question" centree auDessus>
      <div className="entete-total">
        <div>
          <strong>Supprimer mon compte ?</strong>
          <span>Action définitive</span>
        </div>
      </div>
      <p className="aide">
        Toutes tes feuilles, tes semaines rendues et tes réglages seront effacés, sans retour possible. Tape ton code à 4 chiffres pour
        confirmer.
      </p>
      <div className="code-suppression">
        <CasesCode valeur={code} onChange={setCode} etiquette="Ton code à 4 chiffres" autoFocus />
      </div>
      {erreur && (
        <p className="erreur" role="alert">
          {erreur}
        </p>
      )}
      <div className="deux-boutons">
        <button type="button" className="bouton-gris" onClick={onFermer}>
          Annuler
        </button>
        <button type="button" className="bouton-danger" disabled={code.length !== 4 || enCours} onClick={supprimer}>
          {enCours ? 'Suppression…' : 'Supprimer'}
        </button>
      </div>
    </Feuille>
  );
}

/** Fenêtre Mon compte (écran 7). */
export function MonCompte({ compte, donnees, reglages, enCours, aujourdhui, rendues, onAvis, vueDepart = null, onFermer }) {
  const [vue, setVue] = useState(vueDepart); // 'totaux' | 'periodes' | 'annee' | 'code' | 'question' | 'supprimer'
  const verifiees = donnees.useVerifications(compte.id);
  const aVerifier = rendues.lots.filter((l) => l.semaines.length && l.mois !== AVANT_CLOCKUP && !verifiees.has(l.mois)).length;
  const fermerVue = () => setVue(null);
  const commun = { compte, donnees, reglages, enCours, aujourdhui, rendues, onFermer: fermerVue };
  return (
    <>
      <Feuille onFermer={onFermer} etiquette="Mon compte" className="feuille-question feuille-compte" centree>
        <Entete titre={compte.nom} sousTitre="Mon compte" onFermer={onFermer} />
        <div className="choix-affichage">
          <button type="button" onClick={() => setVue('totaux')}>
            <strong>Totaux de l'année {enCours.annee}</strong>
            <span>Heures sup, nuit, dimanche, repas, primes</span>
          </button>
          <button type="button" onClick={() => setVue('periodes')}>
            <strong>
              Périodes rendues
              {aVerifier > 0 && <em className="badge-a-verifier petit">{aVerifier} à vérifier</em>}
            </strong>
            <span>Vérifier sur la fiche de paie, revoir le récapitulatif</span>
          </button>
          <button type="button" onClick={() => setVue('annee')}>
            <strong>Exporter l'année</strong>
            <span>PDF de toutes les semaines + bilan annuel</span>
          </button>
        </div>
        <div className="liste-compte">
          <button type="button" onClick={() => setVue('code')}>
            Changer mon code
          </button>
          <button type="button" onClick={() => setVue('question')}>
            Changer ma question secrète
          </button>
        </div>
        <button type="button" className="bouton-secondaire" onClick={deconnecter}>
          Se déconnecter
        </button>
        <button type="button" className="lien-supprimer" onClick={() => setVue('supprimer')}>
          Supprimer mon compte
        </button>
      </Feuille>
      <Visite id="compte" etapes={VISITE_COMPTE} pret={!vue} />
      {vue === 'totaux' && <TotauxAnnee {...commun} />}
      {vue === 'periodes' && <PeriodesRendues {...commun} verifiees={verifiees} />}
      {vue === 'annee' && <ExportAnnee {...commun} />}
      {vue === 'code' && <ChangerCode onFermer={fermerVue} onAvis={onAvis} />}
      {vue === 'question' && <ChangerQuestion onFermer={fermerVue} onAvis={onAvis} />}
      {vue === 'supprimer' && <SuppressionCompte onFermer={fermerVue} />}
    </>
  );
}
