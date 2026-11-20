import { useState } from 'react';
import { EnTete } from '../composants/EnTete.jsx';
import { ChoixCreneau } from '../composants/ChoixCreneau.jsx';
import { Deroule } from '../composants/icones.jsx';
import { HorairesHabituels } from '../composants/HorairesHabituels.jsx';
import { ChoixDeLHeure } from './semaine/SaisieJour.jsx';
import { useBalayageRetour } from '../composants/balayage.js';
import { reduireImage } from '../composants/logo.js';
import { fichierAgenda } from '../export/agenda.js';
import { telechargerFichier } from '../export/partage.js';
import { cleAujourdhui } from '../calcul/dates.js';
import { ouvrirTuto } from '../composants/installation.js';
import { Visite, revoirVisites } from '../composants/Visite.jsx';

const VISITE_PARAMETRES = [
  { cible: '.ecran-parametres .rubrique', titre: 'Les réglages', texte: 'Touche une ligne pour la dérouler : horaires et calculs, affichage, rappels, entreprise. Fermée, elle montre tes réglages actuels.' },
  { cible: '.ecran-parametres .bouton-tuto', titre: 'Revoir les tutos', texte: 'Réaffiche le tuto d’installation, ou ces explications sur chaque fenêtre.' },
];
import { afficherBase } from '../calcul/temps.js';
import { REGLAGES_PAR_DEFAUT } from '../donnees/reglages.js';

const CHOIX_HEURE = [
  { valeur: 'horloge', libelle: 'Horloge', aide: 'Cadran façon Android' },
  { valeur: 'roulettes', libelle: 'Roulettes', aide: 'Comme le réveil de l’iPhone' },
];

/** Boutons à choix unique (segments). */
function Segments({ etiquette, options, valeur, onChoisir, colonnes = options.length }) {
  return (
    <div className={`segments segments-${colonnes}`} role="radiogroup" aria-label={etiquette}>
      {options.map(([v, libelle]) => (
        <button key={v} type="button" role="radio" aria-checked={valeur === v} className={valeur === v ? 'actif' : ''} onClick={() => onChoisir(v)}>
          {libelle}
        </button>
      ))}
    </div>
  );
}

/** Rubrique repliable : une ligne qui se déroule au toucher. */
function Rubrique({ titre, resume, ouverte, onBasculer, children }) {
  return (
    <section className={`carte-reglages rubrique${ouverte ? ' ouverte' : ''}`}>
      <button type="button" className="rubrique-tete" aria-expanded={ouverte} onClick={onBasculer}>
        <span>
          <h2>{titre}</h2>
          {!ouverte && resume && <small>{resume}</small>}
        </span>
        <Deroule taille={20} />
      </button>
      {ouverte && children}
    </section>
  );
}

/** Ligne avec interrupteur. */
function Interrupteur({ titre, aide, actif, onChange }) {
  return (
    <label className="reglage ligne-interrupteur">
      <div className="reglage-titre">
        <strong>{titre}</strong>
        {aide && <span>{aide}</span>}
      </div>
      <input type="checkbox" checked={actif} onChange={(e) => onChange(e.target.checked)} />
      <span className="interrupteur" aria-hidden="true" />
    </label>
  );
}


/** Écran 11 : Paramètres. */
export function Parametres({ reglages, enregistrer, onRetour, onAvis, ouverteDepart = null, debutRappels = '' }) {
  const [essai, setEssai] = useState(null); // mode d'heure en cours d'essai
  const [nuitEditee, setNuitEditee] = useState(false);
  const [heureRappel, setHeureRappel] = useState(false);
  const [nomEntreprise, setNomEntreprise] = useState(reglages.entreprise?.nom ?? '');
  const balayage = useBalayageRetour(onRetour);
  const [ouverte, setOuverte] = useState(ouverteDepart); // 'horaires' | 'affichage' | 'entreprise'
  const basculer = (nom) => setOuverte((o) => (o === nom ? null : nom));

  const choisirHeure = (valeur) => {
    if (valeur !== reglages.choixHeure) enregistrer({ choixHeure: valeur });
    setEssai(valeur); // essai immédiat de l'option choisie
  };

  const base = reglages.baseHebdo;
  const changerBase = (pas) => enregistrer({ baseHebdo: Math.min(48 * 60, Math.max(60, base + pas)) });
  const nuitLegale = reglages.nuit.debut === '21:00' && reglages.nuit.fin === '06:00';

  const entreprise = { nom: '', logo: null, ...reglages.entreprise };
  const rappelSaisie = { actif: true, heure: '18:30', ...reglages.rappelSaisie };
  const rappelFeuille = { actif: true, jour: 20, ...reglages.rappelFeuille };
  const enregistrerNom = () => {
    const nom = nomEntreprise.trim().slice(0, 60);
    if (nom !== entreprise.nom) enregistrer({ entreprise: { ...entreprise, nom } });
  };
  const choisirLogo = async (e) => {
    const fichier = e.target.files?.[0];
    e.target.value = '';
    if (!fichier) return;
    try {
      const logo = await reduireImage(fichier);
      enregistrer({ entreprise: { ...entreprise, logo } });
    } catch {
      onAvis('Cette image ne peut pas être lue.');
    }
  };

  return (
    <div className="fond-clair" {...balayage}>
      <main className="ecran ecran-clair ecran-parametres">
        <EnTete titre="Paramètres" sousTitre={`Version ${__APP_VERSION__}`} onRetour={onRetour} />
        <div className="contenu">
          <Rubrique
            titre="Horaires et calculs"
            resume={`Base ${afficherBase(base)} · nuit ${reglages.nuit.debut}–${reglages.nuit.fin} · fériés ${reglages.feries === 'alsace-moselle' ? 'Alsace-Moselle' : 'national'}`}
            ouverte={ouverte === 'horaires'}
            onBasculer={() => basculer('horaires')}
          >
            <div className="reglage">
              <div className="reglage-titre">
                <strong>Horaires habituels</strong>
                <span>Utilisés par « Auto », « Semaine normale », les fériés et les congés</span>
              </div>
              <HorairesHabituels reglages={reglages} enregistrer={enregistrer} />
            </div>

            <div className="reglage">
              <div className="reglage-titre">
                <strong>Base hebdomadaire</strong>
                <span>Durée de ton contrat (au-delà : heures sup)</span>
              </div>
              <div className="compteur-base">
                <button type="button" aria-label="Diminuer d'une demi-heure" onClick={() => changerBase(-30)}>
                  −
                </button>
                <b>{afficherBase(base)}</b>
                <button type="button" aria-label="Augmenter d'une demi-heure" onClick={() => changerBase(30)}>
                  +
                </button>
              </div>
            </div>

            <div className="reglage">
              <div className="reglage-titre">
                <strong>Heures de nuit</strong>
                <span>Par défaut 21:00 – 06:00 (réglage légal)</span>
              </div>
              <button type="button" className="plage-nuit" onClick={() => setNuitEditee(true)}>
                <b>{reglages.nuit.debut}</b>
                <span>→</span>
                <b>{reglages.nuit.fin}</b>
              </button>
              {!nuitLegale && (
                <button type="button" className="lien-ajout" onClick={() => enregistrer({ nuit: REGLAGES_PAR_DEFAUT.nuit })}>
                  Rétablir le réglage légal
                </button>
              )}
            </div>

            <div className="reglage">
              <div className="reglage-titre">
                <strong>Jours fériés</strong>
                <span>Alsace-Moselle : + Vendredi saint et 26 décembre</span>
              </div>
              <Segments
                etiquette="Jours fériés"
                options={[
                  ['national', 'National'],
                  ['alsace-moselle', 'Alsace-Moselle'],
                ]}
                valeur={reglages.feries}
                onChoisir={(v) => enregistrer({ feries: v })}
              />
            </div>
          </Rubrique>

          <Rubrique
            titre="Affichage"
            resume={`Semaine ${{ auto: 'auto', vertical: 'verticale', horizontal: 'horizontale' }[reglages.affichageSemaine] ?? 'auto'} · ${reglages.choixHeure === 'roulettes' ? 'roulettes' : 'horloge'} · ${(reglages.formatHeures ?? 'decimal') === 'decimal' ? 'décimal' : 'heures'}`}
            ouverte={ouverte === 'affichage'}
            onBasculer={() => basculer('affichage')}
          >
            <div className="reglage">
              <div className="reglage-titre">
                <strong>Affichage de la semaine</strong>
                <span>Auto : verticale quand le téléphone est debout, horizontale quand tu le tournes</span>
              </div>
              <Segments
                etiquette="Affichage de la semaine"
                options={[
                  ['auto', 'Auto'],
                  ['vertical', 'Verticale'],
                  ['horizontal', 'Horizontale'],
                ]}
                valeur={reglages.affichageSemaine}
                onChoisir={(v) => enregistrer({ affichageSemaine: v })}
              />
            </div>
            <div className="reglage">
              <div className="reglage-titre">
                <strong>Choix de l’heure</strong>
                <span>Quand tu touches une heure dans la fiche du jour</span>
              </div>
              <Segments etiquette="Choix de l’heure" options={CHOIX_HEURE.map((c) => [c.valeur, c.libelle])} valeur={reglages.choixHeure} onChoisir={choisirHeure} />
              <button type="button" className="lien-ajout" onClick={() => setEssai(reglages.choixHeure)}>
                Essayer ({CHOIX_HEURE.find((c) => c.valeur === reglages.choixHeure)?.aide})
              </button>
            </div>
            <div className="reglage">
              <div className="reglage-titre">
                <strong>Affichage des heures</strong>
                <span>Totaux, heures sup, nuit… (les horaires restent en 08:30)</span>
              </div>
              <Segments
                etiquette="Affichage des heures"
                options={[
                  ['decimal', 'Décimal (8,75)'],
                  ['heures', 'Heures (8h45)'],
                ]}
                valeur={reglages.formatHeures ?? 'decimal'}
                onChoisir={(v) => enregistrer({ formatHeures: v })}
              />
            </div>
            <Interrupteur
              titre="Congés et maladie dans le bilan"
              aide="Nombre de jours dans les totaux et le bilan de l’année"
              actif={Boolean(reglages.congesDansBilan)}
              onChange={(v) => enregistrer({ congesDansBilan: v })}
            />
          </Rubrique>

          <Rubrique
            titre="Rappels"
            resume={
              [rappelSaisie.actif && `saisie ${rappelSaisie.heure}`, rappelFeuille.actif && `feuille le ${rappelFeuille.jour}`].filter(Boolean).join(' · ') ||
              'Aucun'
            }
            ouverte={ouverte === 'rappels'}
            onBasculer={() => basculer('rappels')}
          >
            <Interrupteur
              titre="Rappel de saisie"
              aide="Les jours de travail habituels, s’il manque des heures"
              actif={rappelSaisie.actif}
              onChange={(v) => enregistrer({ rappelSaisie: { ...rappelSaisie, actif: v } })}
            />
            {rappelSaisie.actif && (
              <div className="reglage reglage-ligne">
                <span>Heure du rappel</span>
                <button type="button" className="plage-nuit" onClick={() => setHeureRappel(true)}>
                  <b>{rappelSaisie.heure}</b>
                </button>
              </div>
            )}
            <Interrupteur
              titre="Feuille à rendre"
              aide="Chaque mois, pour penser à « Ma feuille »"
              actif={rappelFeuille.actif}
              onChange={(v) => enregistrer({ rappelFeuille: { ...rappelFeuille, actif: v } })}
            />
            {rappelFeuille.actif && (
              <div className="reglage reglage-ligne">
                <span>Jour du mois</span>
                <div className="compteur-base petit">
                  <button type="button" aria-label="Jour précédent" onClick={() => enregistrer({ rappelFeuille: { ...rappelFeuille, jour: Math.max(1, rappelFeuille.jour - 1) } })}>
                    −
                  </button>
                  <b>le {rappelFeuille.jour}</b>
                  <button type="button" aria-label="Jour suivant" onClick={() => enregistrer({ rappelFeuille: { ...rappelFeuille, jour: Math.min(28, rappelFeuille.jour + 1) } })}>
                    +
                  </button>
                </div>
              </div>
            )}
            <div className="reglage">
              <button
                type="button"
                className="bouton-principal"
                disabled={!rappelSaisie.actif && !rappelFeuille.actif}
                onClick={() => {
                  // Les rappels de l'agenda commencent eux aussi une semaine après la création du profil.
                  const a = cleAujourdhui();
                  const ics = fichierAgenda({ reglages, aujourdhui: debutRappels > a ? debutRappels : a });
                  telechargerFichier(new Blob([ics], { type: 'text/calendar' }), 'ClockUp_rappels.ics');
                }}
              >
                Ajouter à mon agenda
              </button>
              <p className="aide">
                Les rappels sonnent même appli fermée. Dans ClockUp, un bandeau signale aussi les jours oubliés et la feuille à rendre. Si tu
                changes l’heure ou le jour, ajoute-les à nouveau et supprime les anciens dans ton agenda.
              </p>
            </div>
          </Rubrique>

          <Rubrique
            titre="Entreprise (facultatif)"
            resume={entreprise.nom || (entreprise.logo ? 'Logo choisi' : 'Non renseignée')}
            ouverte={ouverte === 'entreprise'}
            onBasculer={() => basculer('entreprise')}
          >
            <div className="reglage">
              <div className="reglage-titre">
                <strong>Nom de l’entreprise</strong>
                <span>Imprimé en haut de la feuille d’heures</span>
              </div>
              <input
                className="champ-texte"
                type="text"
                maxLength={60}
                autoCapitalize="words"
                placeholder="Nom de l’entreprise"
                value={nomEntreprise}
                onChange={(e) => setNomEntreprise(e.target.value)}
                onBlur={enregistrerNom}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              />
            </div>
            <div className="reglage">
              <div className="reglage-titre">
                <strong>Logo</strong>
                <span>Depuis la galerie ou en photo</span>
              </div>
              <div className="ligne-logo">
                <span className="apercu-logo">{entreprise.logo ? <img src={entreprise.logo} alt="Logo de l’entreprise" /> : 'Aucun'}</span>
                <label className="bouton-secondaire bouton-fichier">
                  Choisir
                  <input type="file" accept="image/*" onChange={choisirLogo} />
                </label>
                {entreprise.logo && (
                  <button type="button" className="bouton-gris" onClick={() => enregistrer({ entreprise: { ...entreprise, logo: null } })}>
                    Supprimer
                  </button>
                )}
              </div>
            </div>
          </Rubrique>
          <div className="carte-reglages bouton-tuto">
            <button type="button" onClick={ouvrirTuto}>
              Revoir le tuto d’installation
            </button>
            <button
              type="button"
              onClick={() => {
                revoirVisites();
                onAvis('Les explications des boutons s’afficheront à nouveau sur chaque fenêtre.');
              }}
            >
              Revoir les explications des boutons
            </button>
          </div>
        </div>
      </main>

      <Visite id="parametres" etapes={VISITE_PARAMETRES} pret={!essai && !nuitEditee && !heureRappel} />

      {essai && (
        <ChoixDeLHeure
          mode={essai}
          titre="Essai"
          sousTitre="Choisis une heure pour tester"
          valeur="08:30"
          onFermer={() => setEssai(null)}
          onValider={(v) => {
            setEssai(null);
            onAvis(`Essai réussi : ${v}. Rien n’a été enregistré.`);
          }}
        />
      )}

      {heureRappel && (
        <ChoixDeLHeure
          mode={reglages.choixHeure}
          titre="Heure du rappel"
          sousTitre="Rappel de saisie"
          valeur={rappelSaisie.heure}
          onFermer={() => setHeureRappel(false)}
          onValider={(heure) => {
            enregistrer({ rappelSaisie: { ...rappelSaisie, heure } });
            setHeureRappel(false);
          }}
        />
      )}

      {nuitEditee && (
        <ChoixCreneau
          sousTitre="Heures de nuit"
          depart={[reglages.nuit]}
          max={1}
          libelles={['Début', 'Fin']}
          mode={reglages.choixHeure}
          onFermer={() => setNuitEditee(false)}
          onValider={([plage]) => {
            enregistrer({ nuit: plage });
            setNuitEditee(false);
          }}
        />
      )}
    </div>
  );
}
