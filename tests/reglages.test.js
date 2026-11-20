import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGLAGES_PAR_DEFAUT, fusionnerReglages } from '../src/donnees/reglages.js';

test('valeurs par défaut du cahier des charges', () => {
  const r = REGLAGES_PAR_DEFAUT;
  assert.equal(r.baseHebdo, 39 * 60);
  assert.deepEqual(r.nuit, { debut: '21:00', fin: '06:00' });
  assert.deepEqual(r.horaires[1], [{ debut: '08:30', fin: '12:30' }, { debut: '13:15', fin: '18:00' }]);
  assert.deepEqual(r.horaires[5], [{ debut: '08:30', fin: '12:30' }]);
  assert.deepEqual(r.horaires[6], []);
  assert.equal(r.rappelSaisie.heure, '18:30');
  assert.equal(r.rappelFeuille.jour, 20);
  assert.equal(r.congesDansBilan, false);
});

test("les réglages de l'utilisateur passent avant ceux de la société et de l'appli", () => {
  const societe = { baseHebdo: 35 * 60, nuit: { debut: '22:00' } };
  const utilisateur = { baseHebdo: 37 * 60, horaires: { 5: [] }, rappelSaisie: { actif: true } };
  const r = fusionnerReglages(REGLAGES_PAR_DEFAUT, societe, utilisateur);
  assert.equal(r.baseHebdo, 37 * 60);
  assert.deepEqual(r.nuit, { debut: '22:00', fin: '06:00' });
  assert.deepEqual(r.horaires[5], []);
  assert.deepEqual(r.horaires[1], REGLAGES_PAR_DEFAUT.horaires[1]);
  assert.deepEqual(r.rappelSaisie, { actif: true, heure: '18:30' });
});

test('un niveau absent est ignoré', () => {
  const r = fusionnerReglages(REGLAGES_PAR_DEFAUT, undefined, null);
  assert.deepEqual(r, { ...REGLAGES_PAR_DEFAUT });
});
