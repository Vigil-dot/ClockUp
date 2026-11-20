import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { chargerPdf } from './export/chargementPdf.js';
import './composants/installation.js'; // garde tout de suite l'invitation « Installer » de Chrome
import './composants/effets.js'; // icônes animées
import './style.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Code des PDF : chargé en arrière-plan quelques secondes après l'ouverture (démarrage plus rapide),
// pour être prêt dans « Ma feuille » et gardé par le service worker pour le mode hors ligne.
if (import.meta.env.PROD) setTimeout(() => chargerPdf().catch(() => {}), 5000);

// Service worker : ouverture sans réseau et mises à jour automatiques (seulement dans la version publiée).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const avaitDejaUnServiceWorker = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.register('/sw.js').catch(() => {});
  // Nouvelle version installée : on recharge une fois pour l'utiliser.
  let recharge = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!avaitDejaUnServiceWorker || recharge) return;
    recharge = true;
    location.reload();
  });
}
