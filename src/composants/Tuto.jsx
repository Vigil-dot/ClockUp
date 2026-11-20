import { useState } from 'react';
import { Feuille } from './Feuille.jsx';
import { Icone } from './Logo.jsx';
import { installerDirect, systemeDetecte, tutoVu, useInstallationDirecte } from './installation.js';

const Partager = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v12" />
    <path d="M8 7l4-4 4 4" />
    <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  </svg>
);
const AjoutEcran = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="4" />
    <path d="M12 8v8M8 12h8" />
  </svg>
);
const TroisPoints = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="12" cy="5" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="12" cy="19" r="2" />
  </svg>
);

const ETAPES = {
  iphone: [
    ['Ouvre ce lien dans', <b key="b">Safari</b>],
    ['Touche le bouton', <b key="b"><Partager /> Partager</b>],
    ['Choisis', <b key="b"><AjoutEcran /> « Sur l’écran d’accueil »</b>],
    ['Ouvre l’appli depuis sa nouvelle', <b key="b"><Icone taille={18} /> icône</b>],
  ],
  android: [
    ['Ouvre ce lien dans', <b key="b">Chrome</b>],
    ['Touche le menu', <b key="b"><TroisPoints /> en haut à droite</b>],
    ['Choisis', <b key="b">« Installer l’application »</b>],
    ['Ouvre l’appli depuis sa nouvelle', <b key="b"><Icone taille={18} /> icône</b>],
  ],
};

/** Écran 8 : tuto d'installation (iPhone / Android, détecté automatiquement). */
export function Tuto({ onFermer }) {
  const [systeme, setSysteme] = useState(systemeDetecte);
  const direct = useInstallationDirecte();
  const fermer = (neplusAfficher) => {
    tutoVu({ neplusAfficher });
    onFermer();
  };
  return (
    <Feuille onFermer={() => fermer(false)} etiquette="Installer ClockUp" className="feuille-question feuille-tuto" centree>
      <div className="tuto-haut">
        <Icone taille={56} />
        <strong>Installe ClockUp sur ton téléphone</strong>
        <span>Elle s’ouvrira comme une vraie appli, en plein écran, même sans réseau.</span>
      </div>

      {systeme === 'android' && direct ? (
        <button
          type="button"
          className="bouton-principal"
          onClick={async () => {
            if (await installerDirect()) fermer(false);
          }}
        >
          Installer ClockUp
        </button>
      ) : null}

      <div className="segments segments-2" role="tablist" aria-label="Téléphone">
        {[
          ['iphone', 'iPhone'],
          ['android', 'Android'],
        ].map(([v, lib]) => (
          <button key={v} type="button" role="tab" aria-selected={systeme === v} className={systeme === v ? 'actif' : ''} onClick={() => setSysteme(v)}>
            {lib}
          </button>
        ))}
      </div>
      <p className="aide centre">Détecté automatiquement</p>

      <ol className="tuto-etapes">
        {ETAPES[systeme].map(([texte, quoi], i) => (
          <li key={i}>
            <span className="tuto-numero">{i + 1}</span>
            <span>
              {texte} {quoi}
            </span>
          </li>
        ))}
      </ol>

      <button type="button" className="bouton-principal" onClick={() => fermer(false)}>
        J’ai compris
      </button>
      <button type="button" className="lien-discret" onClick={() => fermer(true)}>
        Ne plus afficher
      </button>
    </Feuille>
  );
}
