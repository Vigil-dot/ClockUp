import { useState } from 'react';
import { Feuille } from './Feuille.jsx';
import { Icone } from './Logo.jsx';
import { HorairesHabituels } from './HorairesHabituels.jsx';
import { afficherBase } from '../calcul/temps.js';

// Assistant de démarrage (décision du 20/11/2026) : juste après la création du profil, 3 questions
// (contrat, horaires habituels, jours fériés) pour que tout soit bien réglé dès le premier jour.
// Chaque réponse est enregistrée tout de suite ; on peut tout changer plus tard dans les Paramètres.

const CLE = 'clockup.assistant';
/** À appeler après la création d'un profil : l'assistant s'ouvrira sur l'écran Semaine. */
export function demanderAssistant() {
  try {
    localStorage.setItem(CLE, '1');
  } catch {
    /* rien */
  }
}
export function assistantDemande() {
  try {
    return localStorage.getItem(CLE) === '1';
  } catch {
    return false;
  }
}
export function assistantFini() {
  try {
    localStorage.removeItem(CLE);
  } catch {
    /* rien */
  }
}

export function Assistant({ reglages, enregistrer, prenom, onFermer }) {
  const [etape, setEtape] = useState(0);
  const base = reglages.baseHebdo;
  const changerBase = (pas) => enregistrer({ baseHebdo: Math.min(48 * 60, Math.max(60, base + pas)) });
  const fermer = () => {
    assistantFini();
    onFermer();
  };

  const etapes = [
    {
      titre: 'Ton contrat',
      texte: 'Combien d’heures par semaine prévoit ton contrat ? Au-delà, l’appli compte des heures sup.',
      contenu: (
        <>
          <div className="compteur-base">
            <button type="button" aria-label="Diminuer d'une demi-heure" onClick={() => changerBase(-30)}>
              −
            </button>
            <b>{afficherBase(base)}</b>
            <button type="button" aria-label="Augmenter d'une demi-heure" onClick={() => changerBase(30)}>
              +
            </button>
          </div>
          <div className="bulles bulles-centre" role="radiogroup" aria-label="Contrats courants">
            {[35, 37, 39].map((h) => (
              <button key={h} type="button" role="radio" aria-checked={base === h * 60} className={base === h * 60 ? 'actif' : ''} onClick={() => enregistrer({ baseHebdo: h * 60 })}>
                {h} h
              </button>
            ))}
          </div>
        </>
      ),
    },
    {
      titre: 'Tes horaires habituels',
      texte: 'Touche un jour pour le changer, la poubelle pour un jour de repos. Ils servent pour « Auto », « Semaine normale », les fériés et les congés.',
      contenu: <HorairesHabituels reglages={reglages} enregistrer={enregistrer} auDessus />,
    },
    {
      titre: 'Les jours fériés',
      texte: 'L’Alsace et la Moselle (Bas-Rhin, Haut-Rhin, Moselle) ont 2 jours fériés en plus : le Vendredi saint et le 26 décembre.',
      contenu: (
        <div className="choix-affichage">
          {[
            ['national', 'National', 'Toute la France, sauf Alsace-Moselle'],
            ['alsace-moselle', 'Alsace-Moselle', '+ Vendredi saint et 26 décembre'],
          ].map(([v, titre, detail]) => (
            <button key={v} type="button" className={reglages.feries === v ? 'principal' : ''} aria-pressed={reglages.feries === v} onClick={() => enregistrer({ feries: v })}>
              <strong>{titre}</strong>
              <span>{detail}</span>
            </button>
          ))}
        </div>
      ),
    },
    {
      titre: 'C’est prêt !',
      texte: 'Tout est réglé. Tu pourras changer ces réglages quand tu veux dans les Paramètres (la roue en haut à droite).',
      contenu: (
        <div className="assistant-fin">
          <Icone taille={64} />
        </div>
      ),
    },
  ];
  const e = etapes[etape];
  const derniere = etape === etapes.length - 1;

  return (
    <Feuille onFermer={fermer} etiquette="Bienvenue dans ClockUp" className="feuille-question feuille-assistant" centree>
      <div className="assistant-haut">
        <span className="assistant-bonjour">{etape === 0 ? `Bienvenue${prenom ? ` ${prenom}` : ''} !` : `Étape ${etape + 1} sur ${etapes.length}`}</span>
        <div className="assistant-points" aria-hidden="true">
          {etapes.map((_, i) => (
            <i key={i} className={i === etape ? 'actif' : i < etape ? 'fait' : ''} />
          ))}
        </div>
      </div>
      <div className="assistant-corps" key={etape}>
        <strong>{e.titre}</strong>
        <p className="aide">{e.texte}</p>
        {e.contenu}
      </div>
      <div className="deux-boutons">
        {etape > 0 && !derniere ? (
          <button type="button" className="bouton-gris" onClick={() => setEtape(etape - 1)}>
            Précédent
          </button>
        ) : !derniere ? (
          <button type="button" className="bouton-gris" onClick={fermer}>
            Plus tard
          </button>
        ) : null}
        <button type="button" className="bouton-principal" onClick={() => (derniere ? fermer() : setEtape(etape + 1))}>
          {derniere ? 'Commencer' : 'Suivant'}
        </button>
      </div>
    </Feuille>
  );
}
