import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGLAGES_PAR_DEFAUT as R, fusionnerReglages } from '../src/donnees/reglages.js';
import { calculerSemaine, heuresSup, remplissageSemaineNormale, tempsPartiel, totalPeriode } from '../src/calcul/semaine.js';
import { joursDe, libelleDates, nombreSemaines, semaineDe, semaineVoisine, lundiDe, libelleJour } from '../src/calcul/dates.js';
import { joursFeries, nomFerie, paques } from '../src/calcul/feries.js';
import { controlerCreneaux, dureeCreneau, formaterDuree } from '../src/calcul/temps.js';

const h = (heures, minutes = 0) => heures * 60 + minutes;
const C = (debut, fin) => ({ debut, fin });
const NORMAL = [C('08:30', '12:30'), C('13:15', '18:00')];
const VENDREDI = [C('08:30', '12:30')];
const travail = (creneaux, extra = {}) => ({ type: 'travail', creneaux, repas: 0, primes: 0, note: '', ...extra });

/** Semaine habituelle (lun-jeu 8h45, ven 4h) avec des remplacements jour par jour (index 0 = lundi). */
function semaineType(semaine, remplacements = {}) {
  const dates = joursDe(semaine);
  const jours = {};
  dates.forEach((cle, i) => {
    if (i in remplacements) {
      if (remplacements[i]) jours[cle] = remplacements[i];
    } else if (i < 4) jours[cle] = travail(NORMAL);
    else if (i === 4) jours[cle] = travail(VENDREDI);
  });
  return jours;
}
const calcul = (semaine, jours, reglages = R, aujourdhui = '2030-01-01') => calculerSemaine({ semaine, jours, reglages, aujourdhui });

// ---------- Dates et semaines ISO ----------

test('semaines ISO : 2026 compte 53 semaines, du 29 déc. 2025 au 3 janv. 2027', () => {
  assert.equal(nombreSemaines(2026), 53);
  assert.equal(nombreSemaines(2025), 52);
  assert.equal(lundiDe({ annee: 2026, numero: 1 }), '2025-12-29');
  assert.deepEqual(joursDe({ annee: 2026, numero: 53 }).at(-1), '2027-01-03');
  assert.deepEqual(semaineDe('2025-12-31'), { annee: 2026, numero: 1 });
  assert.deepEqual(semaineDe('2027-01-03'), { annee: 2026, numero: 53 });
  assert.deepEqual(semaineDe('2026-11-18'), { annee: 2026, numero: 47 });
  assert.deepEqual(semaineVoisine({ annee: 2026, numero: 53 }, 1), { annee: 2027, numero: 1 });
  assert.deepEqual(semaineVoisine({ annee: 2026, numero: 1 }, -1), { annee: 2025, numero: 52 });
});

test('libellés des dates', () => {
  assert.equal(libelleDates({ annee: 2026, numero: 46 }), '9 – 15 novembre 2026');
  assert.equal(libelleDates({ annee: 2026, numero: 46 }, { court: true }), '9 – 15 nov.');
  assert.equal(libelleDates({ annee: 2026, numero: 44 }), '26 octobre – 1er novembre 2026');
  assert.equal(libelleDates({ annee: 2026, numero: 53 }), '28 décembre 2026 – 3 janvier 2027');
  assert.equal(libelleJour('2026-11-12'), 'Jeudi 12 novembre');
});

// ---------- Jours fériés ----------

test('jours fériés : Pâques et fêtes mobiles, régime Alsace-Moselle', () => {
  assert.equal(paques(2026), '2026-04-05');
  assert.equal(paques(2027), '2027-03-28');
  assert.equal(nomFerie('2026-04-06', 'national'), 'Lundi de Pâques');
  assert.equal(nomFerie('2026-05-14', 'national'), 'Ascension');
  assert.equal(nomFerie('2026-05-25', 'national'), 'Lundi de Pentecôte');
  assert.equal(nomFerie('2026-11-11', 'national'), 'Armistice');
  assert.equal(joursFeries(2026, 'national').size, 11);
  assert.equal(nomFerie('2026-04-03', 'national'), null);
  assert.equal(nomFerie('2026-04-03', 'alsace-moselle'), 'Vendredi saint');
  assert.equal(nomFerie('2026-12-26', 'alsace-moselle'), 'Saint-Étienne');
  assert.equal(joursFeries(2026, 'alsace-moselle').size, 13);
});

// ---------- Heures et contrôles ----------

test('durées, passage de minuit et format', () => {
  assert.equal(dureeCreneau(C('22:00', '02:00')), h(4));
  assert.equal(dureeCreneau(C('13:15', '18:00')), h(4, 45));
  assert.equal(formaterDuree(h(8, 45)), '8h45');
  assert.equal(formaterDuree(0), '0h00');
});

test('contrôle de saisie : fin avant début (minuit) et chevauchement', () => {
  assert.deepEqual(controlerCreneaux(NORMAL), []);
  assert.deepEqual(controlerCreneaux([C('22:00', '02:00')]), [{ type: 'minuit', creneaux: [1] }]);
  assert.deepEqual(controlerCreneaux([C('08:30', '13:30'), C('13:15', '18:00')]), [{ type: 'chevauchement', creneaux: [1, 2] }]);
  assert.deepEqual(controlerCreneaux([C('10:00', '10:00')]), [{ type: 'vide', creneaux: [1] }]);
});

// ---------- Heures sup ----------

test('semaine habituelle = 39h00, ni heures sup ni récup', () => {
  const s = { annee: 2026, numero: 47 };
  const r = calcul(s, semaineType(s));
  assert.equal(r.totaux.total, h(39));
  assert.deepEqual([r.totaux.hs25, r.totaux.hs50, r.totaux.recup], [0, 0, 0]);
});

test('contrat 39 h : HS 25 % de la 40e à la 43e heure, HS 50 % à partir de la 44e', () => {
  const hs = (total) => heuresSup(total, h(39));
  assert.deepEqual(hs(h(41, 30)), { complementaires: 0, hs25: h(2, 30), hs50: 0 });
  assert.deepEqual(hs(h(43)), { complementaires: 0, hs25: h(4), hs50: 0 });
  assert.deepEqual(hs(h(45, 15)), { complementaires: 0, hs25: h(4), hs50: h(2, 15) });
  // Semaine réelle : 2 jours jusqu'à 20h00 (+2h chacun) et un samedi matin (4h) → 47h00
  const s = { annee: 2026, numero: 47 };
  const long = travail([C('08:30', '12:30'), C('13:15', '20:00')]);
  const r = calcul(s, semaineType(s, { 0: long, 1: long, 5: travail([C('08:00', '12:00')]) }));
  assert.equal(r.totaux.total, h(47));
  assert.equal(r.totaux.hs25, h(4));
  assert.equal(r.totaux.hs50, h(4));
});

test('contrat 35 h : HS 25 % de 35 h à 43 h, HS 50 % au-delà (Code du travail)', () => {
  assert.deepEqual(heuresSup(h(45), h(35)), { complementaires: 0, hs25: h(8), hs50: h(2) });
  assert.deepEqual(heuresSup(h(38), h(35)), { complementaires: 0, hs25: h(3), hs50: 0 });
});

test('contrat 39 h : les heures structurelles de 35 h à 39 h ne sont pas affichées', () => {
  assert.deepEqual(heuresSup(h(39), h(39)), { complementaires: 0, hs25: 0, hs50: 0 });
  assert.deepEqual(heuresSup(h(37), h(39)), { complementaires: 0, hs25: 0, hs50: 0 });
});

test('contrat 20 h : heures complémentaires jusqu’à 35 h, puis HS 25 % et 50 %', () => {
  assert.deepEqual(heuresSup(h(38), h(20)), { complementaires: h(15), hs25: h(3), hs50: 0 });
  assert.deepEqual(heuresSup(h(46), h(20)), { complementaires: h(15), hs25: h(8), hs50: h(3) });
  assert.deepEqual(heuresSup(h(18), h(20)), { complementaires: 0, hs25: 0, hs50: 0 });
  assert.ok(tempsPartiel(h(20)));
  assert.ok(!tempsPartiel(h(35)));
  assert.ok(!tempsPartiel(h(39)));
});

test('contrat 41 h : HS 25 % de 41 h à 43 h, HS 50 % au-delà', () => {
  assert.deepEqual(heuresSup(h(45), h(41)), { complementaires: 0, hs25: h(2), hs50: h(2) });
});

// ---------- Jours particuliers ----------

test('lundi de Pâques travaillé 8h30-12h30 : 8h45 au total, 4h au compteur Dim. & Férié', () => {
  const s = { annee: 2026, numero: 15 }; // lundi 6 avril 2026
  const r = calcul(s, semaineType(s, { 0: travail(VENDREDI) }));
  assert.equal(r.jours[0].ferie, 'Lundi de Pâques');
  assert.equal(r.jours[0].compte, h(8, 45));
  assert.equal(r.totaux.dimFerie, h(4));
  assert.equal(r.totaux.total, h(39));
});

test('férié non travaillé en semaine : heures habituelles, pas de récup', () => {
  const s = { annee: 2026, numero: 46 }; // mercredi 11 novembre
  const r = calcul(s, semaineType(s, { 2: null }));
  assert.equal(r.jours[2].ferie, 'Armistice');
  assert.equal(r.jours[2].compte, h(8, 45));
  assert.equal(r.totaux.total, h(39));
  assert.equal(r.totaux.recup, 0);
  assert.equal(r.totaux.dimFerie, 0);
});

test('férié tombant un samedi : rien s’il n’est pas travaillé, heures faites comptées 2 fois sinon', () => {
  const s = { annee: 2026, numero: 33 }; // samedi 15 août 2026
  assert.equal(calcul(s, semaineType(s)).totaux.total, h(39));
  const r = calcul(s, semaineType(s, { 5: travail([C('08:00', '11:00')]) }));
  assert.equal(r.jours[5].ferie, 'Assomption');
  assert.equal(r.totaux.total, h(42));
  assert.equal(r.totaux.dimFerie, h(3));
  assert.equal(r.totaux.hs25, h(3));
});

test('dimanche travaillé, et dimanche férié travaillé compté une seule fois', () => {
  const s = { annee: 2026, numero: 44 }; // dimanche 1er novembre = Toussaint
  const r = calcul(s, semaineType(s, { 6: travail([C('08:00', '12:00')]) }));
  assert.equal(r.jours[6].ferie, 'Toussaint');
  assert.equal(r.totaux.total, h(43));
  assert.equal(r.totaux.dimFerie, h(4));
  const s2 = { annee: 2026, numero: 47 };
  const r2 = calcul(s2, semaineType(s2, { 6: travail([C('09:00', '11:30')]) }));
  assert.equal(r2.totaux.dimFerie, h(2, 30));
  assert.equal(r2.totaux.total, h(41, 30));
});

test('congé payé et maladie : heures habituelles du jour, pas de récup', () => {
  const s = { annee: 2026, numero: 47 };
  const r = calcul(s, semaineType(s, { 0: { type: 'conge' }, 4: { type: 'maladie' } }));
  assert.equal(r.jours[0].compte, h(8, 45));
  assert.equal(r.jours[4].compte, h(4));
  assert.equal(r.totaux.total, h(39));
  assert.equal(r.totaux.recup, 0);
});

// ---------- Minuit et nuit ----------

test('dimanche 22h → lundi 2h : 2h le dimanche (100 %, nuit) en semaine N, 2h le lundi (nuit) en semaine N+1', () => {
  const s = { annee: 2026, numero: 47 };
  const suivante = semaineVoisine(s, 1);
  const jours = { ...semaineType(s, { 6: travail([C('22:00', '02:00')]) }), ...semaineType(suivante) };
  const r = calcul(s, jours);
  assert.equal(r.jours[6].travail, h(2));
  assert.equal(r.totaux.dimFerie, h(2));
  assert.equal(r.totaux.nuit, h(2));
  assert.equal(r.totaux.total, h(41));
  const r2 = calcul(suivante, jours);
  assert.equal(r2.jours[0].travail, h(8, 45) + h(2));
  assert.equal(r2.totaux.nuit, h(2));
  assert.equal(r2.totaux.dimFerie, 0);
  assert.equal(r2.totaux.total, h(41));
});

test('veille de férié 22h → férié 3h : seules les heures du jour férié comptent à 100 %', () => {
  const s = { annee: 2026, numero: 46 }; // mardi 10 → mercredi 11 novembre
  const r = calcul(s, semaineType(s, { 1: travail([...NORMAL, C('22:00', '03:00')]), 2: null }));
  assert.equal(r.jours[2].dimFerie, h(3));
  assert.equal(r.totaux.dimFerie, h(3));
  assert.equal(r.totaux.nuit, h(5));
  // mardi : 8h45 + 2h ; mercredi férié : habituel 8h45 (les 3h faites ne s'ajoutent pas au total)
  assert.equal(r.totaux.total, h(41));
});

test('heures de nuit : plage légale 21h-6h, puis plage réglée', () => {
  const s = { annee: 2026, numero: 47 };
  const jours = semaineType(s, { 2: travail([...NORMAL, C('20:00', '23:00')]), 3: travail([C('05:00', '12:30'), C('13:15', '18:00')]) });
  assert.equal(calcul(s, jours).totaux.nuit, h(2) + h(1));
  const r = fusionnerReglages(R, { nuit: { debut: '22:00', fin: '05:00' } });
  assert.equal(calcul(s, jours, r).totaux.nuit, h(1));
  // la nuit ne change ni le total ni les heures sup
  assert.equal(calcul(s, jours).totaux.total, h(45, 30)); // 39h + 3h (mercredi) + 3h30 (jeudi)
});

// ---------- Récup ----------

test('récup : 35h faites = 4h, calculée seulement une fois la semaine terminée', () => {
  const s = { annee: 2026, numero: 47 }; // 16 - 22 novembre 2026
  const jours = semaineType(s, { 4: null });
  assert.equal(calcul(s, jours, R, '2026-11-23').totaux.recup, h(4));
  assert.equal(calcul(s, jours, R, '2026-11-22').totaux.recup, null);
  assert.equal(calcul(s, jours, R, '2026-11-22').statut, 'en-cours');
  assert.equal(calcul(s, jours, R, '2026-11-01').statut, 'a-venir');
});

// ---------- Repas, primes, période ----------

test('repas et primes du samedi sont bien comptés (bug de l’ancien Excel)', () => {
  const s = { annee: 2026, numero: 2 };
  const r = calcul(s, semaineType(s, { 0: travail(NORMAL, { repas: 1, primes: 1 }), 5: travail([C('08:00', '12:00')], { repas: 1, primes: 1 }) }));
  assert.equal(r.totaux.repas, 2);
  assert.equal(r.totaux.primes, 2);
});

test('total de période = somme des découpages de chaque semaine', () => {
  const s1 = { annee: 2026, numero: 47 };
  const s2 = semaineVoisine(s1, 1);
  const long = travail([C('08:30', '12:30'), C('13:15', '20:00')]);
  const a = calcul(s1, semaineType(s1, { 0: long, 1: long, 2: long })); // 45h → 4h + 2h
  const b = calcul(s2, semaineType(s2, { 4: null })); // 35h → récup 4h
  const p = totalPeriode([a, b]);
  assert.deepEqual([p.hs25, p.hs50, p.recup], [h(4), h(2), h(4)]);
});

test('semaine à cheval sur deux années (S53 2026) : 1er janvier 2027 férié, compte en 2026', () => {
  const s = { annee: 2026, numero: 53 };
  assert.equal(semaineDe('2027-01-01').annee, 2026);
  const r = calcul(s, semaineType(s, { 4: null }));
  assert.equal(r.jours[4].ferie, 'Jour de l’an');
  assert.equal(r.totaux.total, h(39));
});

// ---------- Semaine normale ----------

test('« Semaine normale » remplit seulement les jours vides, hors fériés et week-end', () => {
  const s = { annee: 2026, numero: 46 };
  const jours = { '2026-11-10': travail([C('07:00', '12:00')], { repas: 1 }) };
  const a = remplissageSemaineNormale({ semaine: s, jours, reglages: R });
  assert.deepEqual(a.map((x) => x.cle), ['2026-11-09', '2026-11-12', '2026-11-13']);
  assert.deepEqual(a[0].entree, travail(NORMAL));
  assert.deepEqual(a[2].entree.creneaux, VENDREDI);
});

// ---------- Découpage à minuit (affichage lisible) ----------
import { couperAMinuit } from '../src/calcul/semaine.js';

test('créneau qui dépasse minuit : 22:00 → 00:00 le jour, 00:00 → 02:00 ajouté au lendemain', () => {
  const r = couperAMinuit(travail([C('22:00', '02:00')], { repas: 1 }), null);
  assert.deepEqual(r.jour.creneaux, [C('22:00', '00:00')]);
  assert.equal(r.jour.repas, 1);
  assert.deepEqual(r.lendemain.creneaux, [C('00:00', '02:00')]);
  assert.equal(r.lendemain.type, 'travail');
});

test('découpage : le lendemain déjà rempli garde ses horaires (la suite passe en premier)', () => {
  const r = couperAMinuit(travail([C('20:00', '01:30')]), travail(NORMAL, { repas: 1, note: 'Chantier' }));
  assert.deepEqual(r.lendemain.creneaux, [C('00:00', '01:30'), ...NORMAL]);
  assert.equal(r.lendemain.note, 'Chantier');
});

test('découpage : rien à couper, ou lendemain en congé / déjà 3 créneaux → pas de découpage', () => {
  assert.equal(couperAMinuit(travail(NORMAL), null), null);
  assert.equal(couperAMinuit(travail([C('22:00', '00:00')]), null), null);
  assert.equal(couperAMinuit(travail([C('22:00', '02:00')]), { type: 'conge' }), null);
  assert.equal(couperAMinuit(travail([C('22:00', '02:00')]), travail([...NORMAL, C('19:00', '20:00')])), null);
});

test('le calcul ne change pas après découpage (dimanche 22h → lundi 2h)', () => {
  const s = { annee: 2026, numero: 47 };
  const suivante = semaineVoisine(s, 1);
  const avant = { ...semaineType(s, { 6: travail([C('22:00', '02:00')]) }), ...semaineType(suivante) };
  const lundi = joursDe(suivante)[0];
  const r = couperAMinuit(avant[joursDe(s)[6]], avant[lundi]);
  const apres = { ...avant, [joursDe(s)[6]]: r.jour, [lundi]: r.lendemain };
  for (const sem of [s, suivante]) {
    assert.deepEqual(calcul(sem, apres).totaux, calcul(sem, avant).totaux);
  }
  assert.deepEqual(controlerCreneaux(r.jour.creneaux), []);
});

// ---------- Mois de paie proposé ----------
import { moisDePaieParDefaut, moisVoisin } from '../src/calcul/dates.js';

test('mois de paie proposé : feuille rendue vers le 22 (semaine finie au plus tard le 22 → ce mois, sinon le suivant)', () => {
  assert.equal(moisDePaieParDefaut({ annee: 2026, numero: 47 }), '2026-11'); // finit le 22/11
  assert.equal(moisDePaieParDefaut({ annee: 2026, numero: 48 }), '2026-12'); // finit le 29/11
  assert.equal(moisDePaieParDefaut({ annee: 2026, numero: 53 }), '2027-01'); // finit le 03/01/2027
  assert.equal(moisVoisin('2026-12', 1), '2027-01');
  assert.equal(moisVoisin('2026-01', -1), '2025-12');
});

test('semaine entièrement vide : pas de récup ; un seul jour saisi suffit pour la compter', async () => {
  const { calculerSemaine } = await import('../src/calcul/semaine.js');
  const { REGLAGES_PAR_DEFAUT } = await import('../src/donnees/reglages.js');
  const semaine = { annee: 2026, numero: 46 };
  const vide = calculerSemaine({ semaine, jours: {}, reglages: REGLAGES_PAR_DEFAUT, aujourdhui: '2026-12-01' });
  assert.equal(vide.totaux.recup, 0);
  const unJour = calculerSemaine({
    semaine,
    jours: { '2026-11-09': { creneaux: [{ debut: '08:00', fin: '12:00' }] } },
    reglages: REGLAGES_PAR_DEFAUT,
    aujourdhui: '2026-12-01',
  });
  // 4 h faites + le 11 novembre (férié) compté pour ses heures habituelles
  assert.equal(unJour.totaux.recup, REGLAGES_PAR_DEFAUT.baseHebdo - unJour.totaux.total);
  assert.ok(unJour.totaux.recup > 0);
});

// ---------- Rappels (sans serveur) ----------
test('rappels : jours oubliés (jours habituels vides, sans fériés ni repos) et feuille à rendre', async () => {
  const { joursOublies, feuilleARendre } = await import('../src/calcul/rappels.js');
  const { REGLAGES_PAR_DEFAUT: R } = await import('../src/donnees/reglages.js');
  const plein = { type: 'travail', creneaux: [{ debut: '08:00', fin: '12:00' }] };
  // Vendredi 20/11/2026 à 19:00 : lundi 16 et mercredi 18 remplis ; le 11/11 est férié ; samedi et dimanche = repos.
  const jours = { '2026-11-16': plein, '2026-11-18': plein, '2026-11-13': plein, '2026-11-12': plein };
  assert.deepEqual(joursOublies({ aujourdhui: '2026-11-20', heure: '19:00', jours, reglages: R }), ['2026-11-17', '2026-11-19', '2026-11-20']);
  // Avant l'heure du rappel, aujourd'hui ne compte pas encore.
  assert.deepEqual(joursOublies({ aujourdhui: '2026-11-20', heure: '10:00', jours, reglages: R }), ['2026-11-17', '2026-11-19']);
  // Rappel désactivé : rien.
  assert.deepEqual(joursOublies({ aujourdhui: '2026-11-20', heure: '19:00', jours, reglages: { ...R, rappelSaisie: { actif: false } } }), []);
  // Feuille : du 17 au 20, si la dernière semaine finie (S46) n'est pas rendue.
  assert.equal(feuilleARendre({ aujourdhui: '2026-11-18', reglages: R, rendues: new Set() }), true);
  assert.equal(feuilleARendre({ aujourdhui: '2026-11-18', reglages: R, rendues: new Set(['2026-46']) }), false);
  assert.equal(feuilleARendre({ aujourdhui: '2026-11-10', reglages: R, rendues: new Set() }), false);
});

test('rappels : rien pendant la première semaine du profil', async () => {
  const { rappelsPermis } = await import('../src/calcul/rappels.js');
  assert.equal(rappelsPermis('2026-11-20', '2026-11-20'), false); // profil créé aujourd'hui
  assert.equal(rappelsPermis('2026-11-26', '2026-11-20'), false); // 6 jours après
  assert.equal(rappelsPermis('2026-11-27', '2026-11-20'), true); // une semaine après
  assert.equal(rappelsPermis('2026-11-20', ''), true); // date inconnue : rappels normaux
  assert.equal(rappelsPermis('2026-11-20', null), false); // pas encore lue : on attend
});

test('agenda : 2 rappels répétés (jours de travail habituels, et le 20 du mois)', async () => {
  const { fichierAgenda } = await import('../src/export/agenda.js');
  const { REGLAGES_PAR_DEFAUT: R } = await import('../src/donnees/reglages.js');
  const ics = fichierAgenda({ reglages: R, aujourdhui: '2026-11-21' });
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR/);
  assert.match(ics, /DTSTART:20261123T183000/); // lundi suivant (samedi = repos)
  assert.match(ics, /RRULE:FREQ=MONTHLY;BYMONTHDAY=20/);
  assert.match(ics, /DTSTART:20261220T183000/); // le 20 est passé : mois suivant
});

test("nouveau profil : semaines d'avant marquées rendues (semaine 1 → semaine précédente, ou 8 semaines en début d'année)", async () => {
  const { semainesAvant, cleSemaine } = await import('../src/calcul/dates.js');
  const s47 = semainesAvant({ annee: 2026, numero: 47 }).map(cleSemaine);
  assert.equal(s47.length, 46);
  assert.equal(s47[0], '2026-01');
  assert.equal(s47.at(-1), '2026-46');
  // Début janvier : on remonte 8 semaines, sur l'année d'avant.
  const s2 = semainesAvant({ annee: 2027, numero: 2 }).map(cleSemaine);
  assert.equal(s2.length, 8);
  assert.equal(s2[0], '2026-47');
  assert.equal(s2.at(-1), '2027-01');
});
