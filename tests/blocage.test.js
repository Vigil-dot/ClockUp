import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DUREE_BLOCAGE, apresEchec, etatBlocage, formaterAttente } from '../src/compte/blocage.js';

test('5 codes erronés bloquent pendant 5 minutes', () => {
  let e;
  const t0 = 1_000_000;
  for (let i = 1; i <= 4; i++) {
    e = apresEchec(e, t0 + i);
    assert.equal(etatBlocage(e, t0 + i).bloque, false);
    assert.equal(etatBlocage(e, t0 + i).essaisRestants, 5 - i);
  }
  e = apresEchec(e, t0 + 5);
  assert.equal(etatBlocage(e, t0 + 5).bloque, true);
  assert.equal(etatBlocage(e, t0 + 5 + DUREE_BLOCAGE - 1).bloque, true);
  assert.equal(etatBlocage(e, t0 + 5 + DUREE_BLOCAGE).bloque, false);
});

test('après la fin du blocage, on repart avec 5 essais', () => {
  const t0 = 1_000_000;
  let e = { echecs: 5, bloqueJusqua: t0 };
  assert.equal(etatBlocage(e, t0 + 1).essaisRestants, 5);
  e = apresEchec(e, t0 + 1);
  assert.deepEqual(e, { echecs: 1, bloqueJusqua: 0 });
});

test('affichage du temps restant', () => {
  assert.equal(formaterAttente(DUREE_BLOCAGE), '5 min 00 s');
  assert.equal(formaterAttente(65_000), '1 min 05 s');
  assert.equal(formaterAttente(9_200), '10 s');
});
