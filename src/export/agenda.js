// Rappels ajoutés à l'agenda du téléphone (fichier .ics) : fonctionnent même appli fermée,
// sur iPhone comme sur Android, sans serveur (décision du 20/11/2026).
import { ajouterJours, jourDeSemaine } from '../calcul/dates.js';
import { creneauxHabituels } from '../calcul/semaine.js';

const JOURS_ICS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

const dateIcs = (cle, heure) => `${cle.replaceAll('-', '')}T${heure.replace(':', '')}00`;

function evenement({ uid, debut, regle, titre, texte }) {
  return [
    'BEGIN:VEVENT',
    `UID:${uid}@clockup`,
    `DTSTAMP:${debut}`,
    `DTSTART:${debut}`,
    'DURATION:PT5M',
    `RRULE:${regle}`,
    `SUMMARY:${titre}`,
    `DESCRIPTION:${texte}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${titre}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
  ];
}

/**
 * Contenu du fichier agenda : rappel de saisie les jours de travail habituels à l'heure choisie,
 * et rappel « feuille à rendre » chaque mois le jour choisi, à la même heure.
 */
export function fichierAgenda({ reglages, aujourdhui }) {
  const heure = reglages.rappelSaisie?.heure ?? '18:30';
  const lignes = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ClockUp//Rappels//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  if (reglages.rappelSaisie?.actif) {
    const jours = [1, 2, 3, 4, 5, 6, 7].filter((j) => creneauxHabituels(reglages, j).length);
    const liste = jours.length ? jours : [1, 2, 3, 4, 5];
    let premier = aujourdhui;
    while (!liste.includes(jourDeSemaine(premier))) premier = ajouterJours(premier, 1);
    lignes.push(
      ...evenement({
        uid: 'saisie',
        debut: dateIcs(premier, heure),
        regle: `FREQ=WEEKLY;BYDAY=${liste.map((j) => JOURS_ICS[j - 1]).join(',')}`,
        titre: 'ClockUp : saisis tes heures',
        texte: 'Pense à noter tes heures de la journée dans ClockUp.',
      }),
    );
  }
  if (reglages.rappelFeuille?.actif) {
    const jour = String(reglages.rappelFeuille.jour ?? 20).padStart(2, '0');
    let premier = `${aujourdhui.slice(0, 8)}${jour}`;
    if (premier < aujourdhui) premier = ajouterJours(`${aujourdhui.slice(0, 8)}28`, 7).slice(0, 8) + jour;
    lignes.push(
      ...evenement({
        uid: 'feuille',
        debut: dateIcs(premier, heure),
        regle: `FREQ=MONTHLY;BYMONTHDAY=${Number(jour)}`,
        titre: 'ClockUp : pense à rendre ta feuille',
        texte: 'Pense à exporter et rendre ta feuille (ClockUp > Ma feuille).',
      }),
    );
  }
  lignes.push('END:VCALENDAR');
  return lignes.join('\r\n');
}
