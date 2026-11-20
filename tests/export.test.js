import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGLAGES_PAR_DEFAUT as R } from '../src/donnees/reglages.js';
import { calculerSemaine } from '../src/calcul/semaine.js';
import { semaineVoisine } from '../src/calcul/dates.js';
import { libellePeriode, nomFichier, pdfPeriode } from '../src/export/feuillePdf.js';

const semaines = (depart, n) => {
  const liste = [];
  let s = depart;
  for (let i = 0; i < n; i++) {
    liste.push(calculerSemaine({ semaine: s, jours: {}, reglages: R, aujourdhui: '2030-01-01' }));
    s = semaineVoisine(s, 1);
  }
  return liste;
};

test('nom du fichier PDF : ClockUp_Nathaniel-Bernard_S43-S47_2026.pdf', () => {
  assert.equal(nomFichier('Nathaniel Bernard', semaines({ annee: 2026, numero: 43 }, 5)), 'ClockUp_Nathaniel-Bernard_S43-S47_2026.pdf');
  assert.equal(nomFichier('Jérôme Dupré', semaines({ annee: 2026, numero: 46 }, 1)), 'ClockUp_Jerome-Dupre_S46_2026.pdf');
  assert.equal(nomFichier('Anne Martin', semaines({ annee: 2026, numero: 52 }, 3)), 'ClockUp_Anne-Martin_S52-S01_2026-2027.pdf'); // 2026 a 53 semaines
});

test('libellé de la période', () => {
  assert.equal(libellePeriode(semaines({ annee: 2026, numero: 43 }, 5)), 'Semaines 43 à 47 · du 19 octobre au 22 novembre 2026');
  assert.equal(libellePeriode(semaines({ annee: 2026, numero: 46 }, 1)), 'Semaine 46 · du 9 novembre au 15 novembre 2026');
  assert.equal(
    libellePeriode(semaines({ annee: 2026, numero: 53 }, 2)),
    'Semaines 53 à 1 · du 28 décembre 2026 au 10 janvier 2027',
  );
});

test('PDF : 4 semaines par page (format « 4 semaines »), plus le récapitulatif', () => {
  const base = (n) => ({ nom: 'Nathaniel Bernard', entreprise: {}, semaines: semaines({ annee: 2026, numero: 43 }, n), exporteLe: '2026-11-25' });
  assert.equal(pdfPeriode({ ...base(4), avecRecap: false }).getNumberOfPages(), 1);
  assert.equal(pdfPeriode({ ...base(4), avecRecap: true }).getNumberOfPages(), 2);
  assert.equal(pdfPeriode({ ...base(5), avecRecap: false }).getNumberOfPages(), 2);
  assert.equal(pdfPeriode({ ...base(5), avecRecap: true }).getNumberOfPages(), 3);
  assert.equal(pdfPeriode({ ...base(1), avecRecap: false }).getNumberOfPages(), 1);
});

test('feuille RH : heures décimales sans zéros inutiles (8,75 ; 4 ; 1,5)', async () => {
  const { heuresDecimales } = await import('../src/export/feuillePdf.js');
  assert.equal(heuresDecimales(525), '8,75');
  assert.equal(heuresDecimales(240), '4');
  assert.equal(heuresDecimales(90), '1,5');
  assert.equal(heuresDecimales(645), '10,75');
  assert.equal(heuresDecimales(2700), '45');
  assert.equal(heuresDecimales(70), '1,17');
});

test('récapitulatif : une ligne par feuille rendue, « Non rendues » à sa place, mois de paie = mois du dernier jour', async () => {
  const { lignesAnnee } = await import('../src/export/recap.js');
  const calculs = semaines({ annee: 2026, numero: 1 }, 47);
  const periodes = [{ semaines: ['2026-01', '2026-02', '2026-03'] }, { semaines: ['2026-04', '2026-05', '2026-06', '2026-07'] }, { semaines: ['2025-50'] }];
  const choisies = calculs.slice(42, 47); // semaines 43 à 47, en cours d'export
  const { lignes } = lignesAnnee({ annee: 2026, derniere: 47, calculs, periodes, choisies });
  assert.deepEqual(
    lignes.map((l) => [l.libelle, l.semaines]),
    [
      ['Janvier', 'S1 à S3'],
      ['Février', 'S4 à S7'],
      ['Non rendues', 'S8 à S42'],
      ['Novembre', 'S43 à S47'],
    ],
  );
  assert.equal(lignes[0].du, '29/12');
  assert.equal(lignes[3].au, '22/11');
});

test('récapitulatif : une ancienne période qui recoupe l’export en cours n’est pas comptée deux fois', async () => {
  const { lignesAnnee } = await import('../src/export/recap.js');
  const calculs = semaines({ annee: 2026, numero: 1 }, 47);
  const periodes = [{ semaines: ['2026-43', '2026-44', '2026-45', '2026-46', '2026-47'] }];
  const { lignes } = lignesAnnee({ annee: 2026, derniere: 47, calculs, periodes, choisies: calculs.slice(42, 47) });
  assert.deepEqual(lignes.map((l) => l.semaines), ['S1 à S42', 'S43 à S47']);
});

test('PDF : récapitulatif seul = 1 page', () => {
  const s = semaines({ annee: 2026, numero: 43 }, 5);
  const doc = pdfPeriode({ nom: 'Nathaniel Bernard', entreprise: {}, semaines: s, avecFeuille: false, avecRecap: true, exporteLe: '2026-11-25' });
  assert.equal(doc.getNumberOfPages(), 1);
});

test("export de l'année : semaines 4 par page + 1 page de bilan, nom du fichier", async () => {
  const { pdfAnnee, nomFichierAnnee } = await import('../src/export/feuillePdf.js');
  const { lignesAnnee } = await import('../src/export/recap.js');
  const semaines = Array.from({ length: 53 }, (_, i) =>
    calculerSemaine({ semaine: { annee: 2026, numero: i + 1 }, jours: {}, reglages: R, aujourdhui: '2027-02-01' }),
  );
  const bilan = lignesAnnee({ annee: 2026, derniere: 53, calculs: semaines, periodes: [{ mois: '2026-11', semaines: ['2026-43', '2026-44'] }], choisies: [] });
  assert.equal(bilan.lignes.length, 3); // Non rendues S1–S42, Novembre, Non rendues S45–S53
  assert.equal(bilan.total.recup, 0); // semaines vides : pas de récup
  const doc = pdfAnnee({ nom: 'Nathaniel Bernard', semaines, bilan, exporteLe: '2027-02-01' });
  assert.equal(doc.getNumberOfPages(), 15); // 14 pages de semaines + bilan
  assert.equal(nomFichierAnnee('Nathaniel Bernard', 2026), 'ClockUp_Nathaniel-Bernard_Annee-2026.pdf');
});

test("récapitulatif : les semaines d'avant ClockUp forment une seule ligne « Avant ClockUp »", async () => {
  const { lignesAnnee } = await import('../src/export/recap.js');
  const semaines = Array.from({ length: 47 }, (_, i) =>
    calculerSemaine({ semaine: { annee: 2026, numero: i + 1 }, jours: {}, reglages: R, aujourdhui: '2026-11-25' }),
  );
  const avant = Array.from({ length: 44 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`);
  const { lignes } = lignesAnnee({ annee: 2026, derniere: 47, calculs: semaines, periodes: [{ mois: 'avant', semaines: avant }], choisies: semaines.slice(44) });
  assert.deepEqual(lignes.map((l) => l.libelle), ['Avant ClockUp', 'Novembre']);
});
