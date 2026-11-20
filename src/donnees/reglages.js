// Réglages en deux niveaux : valeurs par défaut (appli, puis futur niveau société),
// puis réglages de l'utilisateur, qui ont la priorité.

const c = (debut, fin) => ({ debut, fin });
const LUN_JEU = [c('08:30', '12:30'), c('13:15', '18:00')];

export const REGLAGES_PAR_DEFAUT = Object.freeze({
  // Horaires habituels, du lundi (1) au dimanche (7). Jusqu'à 3 créneaux par jour.
  horaires: { 1: LUN_JEU, 2: LUN_JEU, 3: LUN_JEU, 4: LUN_JEU, 5: [c('08:30', '12:30')], 6: [], 7: [] },
  baseHebdo: 39 * 60, // en minutes
  nuit: c('21:00', '06:00'), // plage légale par défaut (art. L3122-2)
  feries: 'national', // ou 'alsace-moselle'
  affichageSemaine: 'auto', // 'vertical' | 'horizontal'
  choixHeure: 'horloge', // cadran façon Android ; ou 'roulettes'
  formatHeures: 'decimal', // durées en heures décimales (8,75) ; ou 'heures' (8h45)
  congesDansBilan: false,
  // Rappels (sans serveur) : bandeau dans l'appli + rappels ajoutés à l'agenda du téléphone.
  rappelSaisie: { actif: true, heure: '18:30' },
  rappelFeuille: { actif: true, jour: 20 },
  entreprise: { nom: '', logo: null },
  tutoMasque: false,
});

const estObjet = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Fusion profonde : les niveaux suivants remplacent les précédents (les listes sont remplacées en bloc). */
export function fusionnerReglages(...niveaux) {
  const fusion = (a, b) => {
    if (!estObjet(a) || !estObjet(b)) return b === undefined ? a : b;
    const r = { ...a };
    for (const [k, v] of Object.entries(b)) r[k] = fusion(a[k], v);
    return r;
  };
  return niveaux.filter(estObjet).reduce(fusion, {});
}
