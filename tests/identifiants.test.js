import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  codeValide,
  emailPrincipal,
  emailSecours,
  identifiantNom,
  identifiantProfil,
  lireEmail,
  motDePasseCode,
  motDePasseReponse,
  nettoyerNom,
  nomComplet,
  normaliserReponse,
  nouveauSuffixe,
  partieValide,
  profilValide,
} from '../src/compte/identifiants.js';

test('prénom + nom donnent un identifiant unique, sans accents ni majuscules', () => {
  assert.equal(identifiantProfil('Nathaniel', 'Bernard'), 'nathaniel-bernard');
  assert.equal(identifiantProfil('  nathaniel ', '  BERNARD '), 'nathaniel-bernard');
  assert.equal(identifiantProfil('Jérôme', 'Dupré'), 'jerome-dupre');
  assert.equal(identifiantProfil('Anne-Sophie', "L'Hôte"), 'anne-sophie-l-hote');
  assert.equal(identifiantNom('Jérôme D'), 'jerome-d');
  assert.equal(nettoyerNom('  Nathaniel   Jean '), 'Nathaniel Jean');
});

test('le nom complet est affiché tel quel, espaces nettoyés', () => {
  assert.equal(nomComplet(' Nathaniel ', 'Bernard  '), 'Nathaniel Bernard');
  assert.equal(nomComplet('Anne  Sophie', 'Martin'), 'Anne Sophie Martin');
});

test('homonymes : deux Nathaniel avec des noms différents sont deux profils', () => {
  assert.notEqual(identifiantProfil('Nathaniel', 'Bernard'), identifiantProfil('Nathaniel', 'Martin'));
  assert.equal(identifiantProfil('Nathaniel', 'Bernard'), identifiantProfil('nathaniel', 'bernard'));
});

test('validité du prénom, du nom et du code', () => {
  assert.ok(profilValide('Nathaniel', 'Bernard'));
  assert.ok(profilValide('Li', 'Ng'));
  assert.ok(!profilValide('Nathaniel', ''));
  assert.ok(!profilValide('', 'Bernard'));
  assert.ok(!profilValide('Nathaniel', 'B.'));
  assert.ok(!partieValide('12'));
  assert.ok(!partieValide('   '));
  assert.ok(codeValide('0420'));
  assert.ok(!codeValide('042'));
  assert.ok(!codeValide('04a0'));
  assert.ok(!codeValide(420));
});

test('la réponse secrète ignore majuscules, accents, espaces et ponctuation', () => {
  assert.equal(normaliserReponse('  Filou '), 'filou');
  assert.equal(normaliserReponse('Évian-les-Bains !'), 'evian les bains');
  assert.equal(motDePasseReponse('nathaniel-bernard', 'FILOU'), motDePasseReponse('nathaniel-bernard', ' filou'));
});

test('mots de passe envoyés à Firebase : au moins 6 caractères, propres à chaque nom', () => {
  assert.ok(motDePasseCode('nathaniel-bernard', '0000').length >= 6);
  assert.notEqual(motDePasseCode('nathaniel-bernard', '1234'), motDePasseCode('paul-d', '1234'));
});

test('les e-mails cachés se relisent (compte principal / de secours)', () => {
  const s = nouveauSuffixe();
  assert.match(s, /^[a-z0-9]{6}$/);
  assert.deepEqual(lireEmail(emailPrincipal('nathaniel-bernard', s)), { id: 'nathaniel-bernard', secours: false });
  assert.deepEqual(lireEmail(emailSecours('nathaniel-bernard', s)), { id: 'nathaniel-bernard', secours: true });
  // Un nom commençant par « secours » n'est pas confondu avec un compte de secours.
  assert.deepEqual(lireEmail(emailPrincipal('secours-x', s)), { id: 'secours-x', secours: false });
  assert.equal(lireEmail('quelquun@gmail.com'), null);
  assert.equal(lireEmail(null), null);
});
