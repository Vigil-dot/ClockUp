import { useCallback, useEffect, useState } from 'react';
import { configure } from './firebase.js';
import { suivreCompte } from './compte/compte.js';
import { Icone } from './composants/Logo.jsx';
import { Connexion } from './ecrans/Connexion.jsx';
import { Inscription } from './ecrans/Inscription.jsx';
import { CodeOublie } from './ecrans/CodeOublie.jsx';
import { Semaine } from './ecrans/Semaine.jsx';
import { donneesDemo } from './donnees/demo.js';
import { Tuto } from './composants/Tuto.jsx';
import { noterTutoInstallOuvert, tutoAuLancement, useDemandeTuto } from './composants/installation.js';
import { desactiverVisites, visitesImmediates } from './composants/Visite.jsx';

// Aperçu de développement : pas de tuto des boutons, sauf avec « &visite ».
if (import.meta.env.DEV) {
  const p = new URLSearchParams(location.search);
  if (p.get('apercu') && !p.has('visite')) desactiverVisites();
  if (p.has('visite')) visitesImmediates();
}

export default function App() {
  const apercuTuto = import.meta.env.DEV && new URLSearchParams(location.search).has('tuto');
  const [tuto, setTuto] = useState(() => apercuTuto || (!(import.meta.env.DEV && new URLSearchParams(location.search).get('apercu')) && tutoAuLancement()));
  useDemandeTuto(useCallback(() => setTuto(true), []));
  useEffect(() => noterTutoInstallOuvert(Boolean(tuto)), [tuto]);
  // 18 « Démarrage animé » : le cadran s'anime une fois à l'ouverture de l'appli.
  const [demarrage, setDemarrage] = useState(() => !(import.meta.env.DEV && new URLSearchParams(location.search).get('apercu')) || new URLSearchParams(location.search).has('demarrage'));
  useEffect(() => {
    if (!demarrage) return undefined;
    const t = setTimeout(() => setDemarrage(false), 1300);
    return () => clearTimeout(t);
  }, [demarrage]);
  return (
    <>
      <Ecrans />
      {demarrage && (
        <div className="demarrage-anime" aria-hidden="true">
          <Icone taille={110} />
        </div>
      )}
      {tuto && <Tuto onFermer={() => setTuto(false)} />}
    </>
  );
}

function Ecrans() {
  const [compte, setCompte] = useState({ statut: configure ? 'chargement' : 'non-configure' });
  const [ecran, setEcran] = useState({ nom: 'connexion' });

  useEffect(() => (configure ? suivreCompte(setCompte) : undefined), []);

  // Après une déconnexion, on revient sur l'écran de connexion.
  useEffect(() => {
    if (compte.statut === 'deconnecte') setEcran((e) => (e.nom === 'connexion' ? e : { nom: 'connexion' }));
  }, [compte.statut]);

  const allerVers = (nom, personne) => setEcran({ nom, personne });

  // Développement seulement : « ?apercu=inscription » affiche un écran sans passer par Firebase.
  const apercu = import.meta.env.DEV && new URLSearchParams(location.search).get('apercu');
  if (apercu) document.documentElement.classList.add('apercu');
  if (apercu === 'connexion') return <Connexion allerVers={allerVers} />;
  if (apercu === 'inscription') return <Inscription allerVers={allerVers} />;
  if (apercu === 'semaine') {
    const p = new URLSearchParams(location.search);
    return (
      <Semaine
        compte={{ id: 'demo', nom: 'Nathaniel Bernard' }}
        donnees={donneesDemo}
        apercu={{
          aujourdhui: p.get('jour') ?? '2026-11-18',
          saisie: p.get('saisie'),
          fenetre: p.get('fenetre'),
          vue: p.get('vue'),
          heure: p.get('heure'),
          chargement: p.has('chargement'),
          assistant: p.has('assistant'),
          menu: p.get('menu'),
          totalOuvert: p.has('total'),
          note: p.has('note'),
          horaire: p.get('horaire'),
          normale: p.has('normale'),
          roulette: p.get('roulette') ? { index: 1, champ: p.get('roulette') } : null,
          reglages: p.get('affichage') ? { affichageSemaine: p.get('affichage') } : undefined,
        }}
      />
    );
  }
  if (apercu === 'code-oublie') return <CodeOublie allerVers={allerVers} personneDepart={{ prenom: 'Nathaniel', nom: 'Bernard' }} />;

  if (compte.statut === 'non-configure') return <NonConfigure />;
  if (compte.statut === 'chargement') {
    return (
      <div className="demarrage">
        <Icone taille={88} />
      </div>
    );
  }
  if (compte.statut === 'connecte') return <Semaine compte={compte} />;

  if (ecran.nom === 'inscription') return <Inscription allerVers={allerVers} />;
  if (ecran.nom === 'code-oublie') return <CodeOublie allerVers={allerVers} personneDepart={ecran.personne} />;
  return <Connexion allerVers={allerVers} />;
}

function NonConfigure() {
  return (
    <main className="ecran ecran-sombre" style={{ justifyContent: 'center' }}>
      <Icone taille={88} />
      <p className="texte-centre">
        Firebase n’est pas encore configuré.
        <br />
        Copie <code>.env.exemple</code> en <code>.env</code> et remplis-le avec la configuration du projet.
      </p>
    </main>
  );
}
