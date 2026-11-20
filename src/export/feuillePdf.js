// Fabrication des PDF dans le téléphone (jsPDF, dessin vectoriel : texte net, fichier léger), A4 paysage, fond blanc.
// Feuille d'heures (modèle maquette/feuille_rh_modele.pdf), récapitulatif (maquette/recap_modele.pdf),
// export de l'année (semaines 4 par page + bilan annuel).
import { jsPDF } from 'jspdf';
import { MOIS, ajouterJours, libelleDates, lundiDe, numeroJour } from '../calcul/dates.js';
import { dureeCreneaux, heuresDecimales } from '../calcul/temps.js';
import { tempsPartiel } from '../calcul/semaine.js';
import { lignesAnnee, sommeCompteurs } from './recap.js';

const L = 297; // largeur A4 paysage (mm)
const ENCRE = '#111317';

function police(doc, taille, style = 'normal', couleur = ENCRE) {
  doc.setFont('helvetica', style);
  doc.setFontSize(taille);
  doc.setTextColor(couleur);
}

/** Coupe un texte trop long et ajoute « … ». */
function tronquer(doc, texte, largeurMax) {
  if (doc.getTextWidth(texte) <= largeurMax) return texte;
  let t = texte;
  while (t.length > 1 && doc.getTextWidth(`${t}…`) > largeurMax) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

const dateCourte = (cle) => `${cle.slice(8, 10)}/${cle.slice(5, 7)}/${cle.slice(0, 4)}`;
const jourTexte = (cle) => (numeroJour(cle) === 1 ? '1er' : String(numeroJour(cle)));

/** « Semaines 43 à 47 · du 19 octobre au 22 novembre 2026 » */
export function libellePeriode(semaines) {
  const premiere = semaines[0].semaine;
  const derniere = semaines.at(-1).semaine;
  const du = lundiDe(premiere);
  const au = ajouterJours(lundiDe(derniere), 6);
  const mois = (cle) => MOIS[Number(cle.slice(5, 7)) - 1];
  const annee = (cle) => cle.slice(0, 4);
  const debut = annee(du) === annee(au) ? `${jourTexte(du)} ${mois(du)}` : `${jourTexte(du)} ${mois(du)} ${annee(du)}`;
  const quoi =
    semaines.length === 1 ? `Semaine ${premiere.numero}` : `Semaines ${premiere.numero} à ${derniere.numero}`;
  return `${quoi} · du ${debut} au ${jourTexte(au)} ${mois(au)} ${annee(au)}`;
}

/** Nom du fichier : ClockUp_Nathaniel-Bernard_S43-S47_2026.pdf */
export function nomFichier(nom, semaines, suffixe = '') {
  const personne = nom
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const a = semaines[0].semaine;
  const b = semaines.at(-1).semaine;
  const s = (n) => `S${String(n).padStart(2, '0')}`;
  const periode = a.numero === b.numero && a.annee === b.annee ? s(a.numero) : `${s(a.numero)}-${s(b.numero)}`;
  const annee = a.annee === b.annee ? a.annee : `${a.annee}-${b.annee}`;
  return `ClockUp_${personne}_${periode}_${annee}${suffixe}.pdf`;
}

// ------------------------------------------------------------------ Page 1 : feuille RH

export { heuresDecimales }; // page 1 : toujours en heures décimales (décision du 19/11/2026)

// Couleurs et mesures du modèle maquette/feuille_rh_modele.pdf (mm).
const RH = {
  encre: '#0E2841', // cadre des semaines, titres
  gris: '#E8E8E8', // colonne « Semaine », congé payé / maladie
  vert1: '#EDF8E8', // en-têtes des jours (alternés)
  vert2: '#D6F0CC',
  ferie: '#DCE8F7', // zone des horaires d'un jour férié
  traitFort: '#9AA1A9',
  traitFin: '#D3D7DC',
  traitTresFin: '#EEF0F2',
  traitColonne: '#E4E7EA',
  totalBandeau: '#DCE7F3', // bloc Total : titre bleu clair
  totalFond: '#F5F9FD', // bloc Total : dessous bleu très pâle
  colonneGrise: '#F3F3F3', // mardi, jeudi, samedi
  totalBord: '#4B5058',
  valeurNulle: '#8A9099',
};
const NOMS_JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

// Mesures d'un bloc semaine (identiques sur toutes les pages)
const BORD_X = 8; // marges gauche/droite de la page
const L_SEMAINE = 16; // colonne « Semaine »
const L_TOTAL = 50; // bloc Total à droite
const ECART_TOTAL = 3;
const L_GRILLE = L - 2 * BORD_X - ECART_TOTAL - L_TOTAL; // tableau (colonne Semaine comprise)
const L_JOUR = (L_GRILLE - L_SEMAINE) / 7;
const H_ENTETE = 7.2;
const H_HORAIRE = 5.2;
const H_TOTAL = 7;
const H_EXTRA = 5.6;
const H_NOTE = 8; // 2 lignes de note au plus
const H_BLOC = H_ENTETE + 3 * H_HORAIRE + H_TOTAL + H_EXTRA + H_NOTE;
const ECART_SEMAINES = 3;
const PAR_PAGE = 4;

function trait(doc, couleur, epaisseur, x1, y1, x2, y2) {
  doc.setDrawColor(couleur);
  doc.setLineWidth(epaisseur);
  doc.line(x1, y1, x2, y2);
}

/** Minutes affichées comme total du jour (heures faites, ou heures habituelles comptées). */
function minutesDuJour(d) {
  const creneaux = d.type === 'travail' ? d.entree?.creneaux ?? [] : [];
  if (creneaux.length) return dureeCreneaux(creneaux);
  if (d.type === 'conge' || d.type === 'maladie') return d.habituel;
  if (d.ferie && d.jour <= 5) return d.habituel;
  return 0; // les heures d'un créneau de la veille ne s'affichent pas sur ce jour (elles comptent dans la semaine)
}

/** Une semaine : tableau (jours en colonnes) + bloc Total gris et blanc à droite. */
function blocSemaine(doc, calcul, x, y) {
  const xJours = x + L_SEMAINE;
  const yH = y + H_ENTETE; // haut des 3 lignes d'horaires
  const yTot = yH + 3 * H_HORAIRE;
  const yExt = yTot + H_TOTAL;
  const yNote = yExt + H_EXTRA;

  // Fonds, découpés aux coins arrondis du cadre
  doc.saveGraphicsState();
  doc.roundedRect(x, y, L_GRILLE, H_BLOC, 2, 2, null);
  doc.clip();
  doc.discardPath();
  doc.setFillColor(RH.gris);
  doc.rect(x, y, L_SEMAINE, H_BLOC, 'F');
  calcul.jours.forEach((d, i) => {
    const xj = xJours + i * L_JOUR;
    doc.setFillColor(i % 2 === 0 ? RH.vert1 : RH.vert2);
    doc.rect(xj, y, L_JOUR, H_ENTETE, 'F');
    if (i % 2 === 1) {
      doc.setFillColor(RH.colonneGrise);
      doc.rect(xj, y + H_ENTETE, L_JOUR, H_BLOC - H_ENTETE, 'F');
    }
    const sansHoraires = d.type === 'conge' || d.type === 'maladie' || (d.ferie && !(d.entree?.creneaux?.length));
    if (sansHoraires) {
      doc.setFillColor(d.ferie && d.type !== 'conge' && d.type !== 'maladie' ? RH.ferie : RH.gris);
      doc.rect(xj, yH, L_JOUR, 3 * H_HORAIRE, 'F');
    } else if (d.ferie) {
      doc.setFillColor(RH.ferie);
      doc.rect(xj, yH, L_JOUR, 3 * H_HORAIRE, 'F');
    }
  });
  doc.restoreGraphicsState();

  // Colonne « Semaine »
  police(doc, 5.5, 'normal', '#5B616B');
  doc.setCharSpace(0.25);
  doc.text('SEMAINE', x + L_SEMAINE / 2, y + H_BLOC / 2 - 6, { align: 'center' });
  doc.setCharSpace(0);
  police(doc, 18, 'bold', '#000000');
  doc.text(String(calcul.semaine.numero), x + L_SEMAINE / 2, y + H_BLOC / 2 + 1.2, { align: 'center' });
  police(doc, 6.4, 'normal', '#3D424A');
  const dates = doc.splitTextToSize(libelleDates(calcul.semaine, { court: true }), L_SEMAINE - 1.5);
  doc.text(dates.slice(0, 2), x + L_SEMAINE / 2, y + H_BLOC / 2 + 4.6, { align: 'center' });

  // Traits horizontaux
  trait(doc, RH.traitFort, 0.25, xJours, yH, x + L_GRILLE, yH);
  trait(doc, RH.traitTresFin, 0.15, xJours, yH + H_HORAIRE, x + L_GRILLE, yH + H_HORAIRE);
  trait(doc, RH.traitTresFin, 0.15, xJours, yH + 2 * H_HORAIRE, x + L_GRILLE, yH + 2 * H_HORAIRE);
  trait(doc, RH.traitFort, 0.25, xJours, yTot, x + L_GRILLE, yTot);
  trait(doc, RH.traitFort, 0.25, xJours, yExt, x + L_GRILLE, yExt);
  trait(doc, RH.traitFin, 0.15, xJours, yNote, x + L_GRILLE, yNote);

  calcul.jours.forEach((d, i) => {
    const xj = xJours + i * L_JOUR;
    const milieu = xj + L_JOUR / 2;
    const creneaux = d.type === 'travail' ? d.entree?.creneaux ?? [] : [];
    const etiquette =
      d.type === 'conge' ? 'Congé payé' : d.type === 'maladie' ? 'Maladie' : d.ferie && !creneaux.length ? `Férié · ${d.ferie}` : '';

    // Trait entre les jours (sur toute la hauteur)
    if (i > 0) trait(doc, RH.traitFort, 0.25, xj, y, xj, y + H_BLOC);

    // En-tête : nom du jour en gras + date
    const nomJour = NOMS_JOURS[d.jour - 1];
    const date = `${d.cle.slice(8, 10)}/${d.cle.slice(5, 7)}`;
    police(doc, 10.4, 'bold', '#000000');
    const lNom = doc.getTextWidth(nomJour);
    police(doc, 7.4, 'normal', '#000000');
    const lDate = doc.getTextWidth(date);
    const debut = milieu - (lNom + 1.2 + lDate) / 2;
    police(doc, 10.4, 'bold', '#000000');
    doc.text(nomJour, debut, y + 4.9);
    police(doc, 7.4, 'normal', '#000000');
    doc.text(date, debut + lNom + 1.2, y + 4.9);

    // 3 lignes d'horaires (début à gauche, fin à droite) — ou l'étiquette Férié / Congé payé / Maladie
    if (etiquette) {
      police(doc, 8.6, 'italic', '#000000');
      const lignes = doc.splitTextToSize(etiquette, L_JOUR - 3).slice(0, 2);
      doc.text(lignes, milieu, yH + (3 * H_HORAIRE) / 2 + 1 - (lignes.length - 1) * 1.6, { align: 'center' });
    } else {
      trait(doc, RH.traitColonne, 0.15, milieu, yH, milieu, yTot);
      if (d.ferie) {
        police(doc, 6, 'italic', '#000000');
        doc.text(`Férié · ${d.ferie}`, milieu, yTot - 0.8, { align: 'center' });
      }
      police(doc, 11, 'normal', '#000000');
      creneaux.slice(0, 3).forEach((c, k) => {
        const yy = yH + k * H_HORAIRE + H_HORAIRE / 2 + 1.4;
        doc.text(c.debut, xj + L_JOUR / 4, yy, { align: 'center' });
        doc.text(c.fin, xj + (3 * L_JOUR) / 4, yy, { align: 'center' });
      });
    }

    // Total du jour, en gras, centré
    const minutes = minutesDuJour(d);
    if (minutes > 0) {
      police(doc, 12, 'bold', '#000000');
      doc.text(heuresDecimales(minutes), milieu, yTot + H_TOTAL / 2 + 1.6, { align: 'center' });
    }

    // Case coupée en 3 : repas | dép. | nuit
    const tiers = L_JOUR / 3;
    trait(doc, RH.traitColonne, 0.15, xj + tiers, yExt, xj + tiers, yNote);
    trait(doc, RH.traitColonne, 0.15, xj + 2 * tiers, yExt, xj + 2 * tiers, yNote);
    const e = d.entree;
    const extras = [
      e?.repas ? `${e.repas} repas` : '',
      e?.primes ? `${e.primes} dép.` : '',
      d.nuit ? `${heuresDecimales(d.nuit)} nuit` : '',
    ];
    police(doc, 7.4, 'normal', '#000000');
    extras.forEach((t, k) => t && doc.text(t, xj + k * tiers + tiers / 2, yExt + H_EXTRA / 2 + 1, { align: 'center' }));

    // Note du jour : 2 lignes au plus, italique, petite taille
    const note = e?.note?.trim();
    if (note) {
      police(doc, 8, 'italic', '#000000');
      let lignes = doc.splitTextToSize(note, L_JOUR - 2);
      if (lignes.length > 2) lignes = [lignes[0], tronquer(doc, `${lignes[1]} ${lignes.slice(2).join(' ')}`, L_JOUR - 2)];
      const y0 = yNote + H_NOTE / 2 + 1.1 - (lignes.length - 1) * 1.6;
      doc.text(lignes, milieu, y0, { align: 'center', lineHeightFactor: 1.15 });
    }
  });

  // Cadre de la semaine et trait de la colonne « Semaine »
  trait(doc, RH.encre, 0.35, xJours, y, xJours, y + H_BLOC);
  doc.setDrawColor(RH.encre);
  doc.setLineWidth(0.45);
  doc.roundedRect(x, y, L_GRILLE, H_BLOC, 2, 2, 'S');

  blocTotal(doc, calcul, x + L_GRILLE + ECART_TOTAL, y);
}

/** Bloc « Total » de la semaine : bleu (titre #DCE7F3, dessous #F5F9FD), aligné en haut de la semaine. */
function blocTotal(doc, calcul, x, yBloc) {
  const t = calcul.totaux;
  const valeurs = [
    ['HS 25 %', t.hs25, false],
    ['Repas', t.repas, true],
    ['HS 50 %', t.hs50, false],
    ['Prime dép.', t.primes, true],
    ['Nuit', t.nuit, false],
    ['Récup', t.recup, false],
    ['Dim./Férié', t.dimFerie, false],
    ...(tempsPartiel(calcul.base) ? [['Compl.', t.complementaires, false]] : []),
  ];
  const lignes = Math.ceil(valeurs.length / 2);
  const hBandeau = 6.4;
  const h = hBandeau + 2.6 + lignes * 3.4;
  const y = yBloc; // aligné en haut de la semaine

  doc.saveGraphicsState();
  doc.roundedRect(x, y, L_TOTAL, h, 2, 2, null);
  doc.clip();
  doc.discardPath();
  doc.setFillColor(RH.totalFond);
  doc.rect(x, y, L_TOTAL, h, 'F');
  doc.setFillColor(RH.totalBandeau);
  doc.rect(x, y, L_TOTAL, hBandeau, 'F');
  doc.restoreGraphicsState();
  trait(doc, RH.totalBord, 0.25, x, y + hBandeau, x + L_TOTAL, y + hBandeau);
  doc.setDrawColor(RH.totalBord);
  doc.setLineWidth(0.35);
  doc.roundedRect(x, y, L_TOTAL, h, 2, 2, 'S');

  police(doc, 8, 'bold', '#000000');
  doc.text('Total', x + 2, y + 4.3);
  police(doc, 11.5, 'bold', '#000000');
  doc.text(`${heuresDecimales(t.total)} h`, x + L_TOTAL - 2, y + 4.6, { align: 'right' });

  const demi = (L_TOTAL - 4) / 2;
  valeurs.forEach(([lib, v, nombre], i) => {
    const cx = x + 2 + (i % 2) * (demi + 1.6);
    const cy = y + hBandeau + 3.6 + Math.floor(i / 2) * 3.4;
    const acquis = (v ?? 0) > 0;
    police(doc, 7.2, 'normal', '#2F3A45');
    doc.text(lib, cx, cy);
    const texte = v === null ? (calcul.statut === 'en-cours' ? 'en cours' : '—') : nombre ? String(v) : heuresDecimales(v);
    police(doc, 7.2, acquis ? 'bold' : 'normal', acquis ? '#111111' : RH.valeurNulle);
    doc.text(texte, cx + demi - 1.6, cy, { align: 'right' });
  });
}

/** Feuille RH : 4 semaines par page, empilées, toujours à la même taille (5e semaine en haut de la page suivante). */
function pagesFeuille(doc, { nom, entreprise, semaines, periode, exporteLe, premierePage, totalPages }) {
  for (let debut = 0, page = premierePage; debut < semaines.length; debut += PAR_PAGE, page++) {
    if (debut > 0) doc.addPage();
    const haut = enteteRh(doc, {
      nom,
      entreprise,
      droite: libellePeriode(periode),
      sousDroite: `Page ${page}${totalPages > 1 ? ` / ${totalPages}` : ''} · exportée le ${dateCourte(exporteLe)}`,
    });
    semaines
      .slice(debut, debut + PAR_PAGE)
      .forEach((calcul, i) => blocSemaine(doc, calcul, BORD_X, haut + i * (H_BLOC + ECART_SEMAINES)));
  }
}

/** En-tête de la feuille RH (modèle) : logo + entreprise si renseignés, titre, période à droite. */
function enteteRh(doc, { nom, entreprise, droite, sousDroite, titre = "Feuille d'heures" }) {
  const y0 = 6;
  let x = BORD_X;
  if (entreprise?.logo) {
    try {
      doc.addImage(entreprise.logo, BORD_X, y0, 9, 9, undefined, 'FAST');
      x += 12;
    } catch {
      /* logo illisible : ignoré */
    }
  }
  if (entreprise?.nom) {
    police(doc, 7.5, 'normal', '#5B616B');
    doc.text(entreprise.nom, x, y0 + 3);
  }
  police(doc, 13, 'bold', RH.encre);
  doc.text(`${titre} — ${nom}`, x, y0 + (entreprise?.nom ? 8 : 6.5));
  police(doc, 10, 'bold', RH.encre);
  doc.text(droite, L - BORD_X, y0 + 4.2, { align: 'right' });
  police(doc, 7, 'normal', '#5B616B');
  doc.text(sousDroite, L - BORD_X, y0 + 7.6, { align: 'right' });
  trait(doc, RH.encre, 0.5, BORD_X, y0 + 10, L - BORD_X, y0 + 10);
  return y0 + 12.5;
}

// ------------------------------------------------------------------ Page 2 : récapitulatif (modèle du 20/11/2026)

const COLONNES_COMPTEURS = [
  ['hs25', 'HS 25 %', true],
  ['hs50', 'HS 50 %', true],
  ['nuit', 'Nuit', true],
  ['dimFerie', 'Dim. / Férié', true],
  ['recup', 'Récup', true],
  ['repas', 'Repas', false],
  ['primes', 'Prime dép.', false],
];
// Partie « Année » : jamais de récup dans les totaux annuels (décision du 20/11/2026).
const COLONNES_ANNEE = COLONNES_COMPTEURS.filter(([k]) => k !== 'recup');
const L_TABLEAU = 200; // largeur des tableaux du récapitulatif
const H_TETE_TAB = 7.4;
const H_LIGNE_TAB = 7;

/**
 * Tableau du récapitulatif : en-têtes verts alternés, 1re colonne grise en gras,
 * une ligne sur deux en gris très clair, cadre bleu nuit arrondi.
 * colonnes : [[libellé, largeur], …] ; lignes : [[{ t, gras, gris, petit }, …], …]
 */
function tableauRecap(doc, x, y, colonnes, lignes) {
  const h = H_TETE_TAB + lignes.length * H_LIGNE_TAB;
  const xs = [];
  colonnes.reduce((cx, [, l]) => (xs.push(cx), cx + l), x);

  doc.saveGraphicsState();
  doc.roundedRect(x, y, L_TABLEAU, h, 2, 2, null);
  doc.clip();
  doc.discardPath();
  colonnes.forEach(([, l], i) => {
    doc.setFillColor(i === 0 ? RH.gris : i % 2 === 1 ? RH.vert1 : RH.vert2);
    doc.rect(xs[i], y, l, H_TETE_TAB, 'F');
  });
  lignes.forEach((_, k) => {
    const yl = y + H_TETE_TAB + k * H_LIGNE_TAB;
    if (k % 2 === 1) {
      doc.setFillColor(RH.colonneGrise);
      doc.rect(x, yl, L_TABLEAU, H_LIGNE_TAB, 'F');
    }
    doc.setFillColor(RH.gris);
    doc.rect(x, yl, colonnes[0][1], H_LIGNE_TAB, 'F');
  });
  doc.restoreGraphicsState();

  // Traits
  trait(doc, RH.traitFort, 0.25, x, y + H_TETE_TAB, x + L_TABLEAU, y + H_TETE_TAB);
  lignes.forEach((_, k) => {
    if (k > 0) {
      const yl = y + H_TETE_TAB + k * H_LIGNE_TAB;
      trait(doc, RH.traitFin, 0.15, x, yl, x + L_TABLEAU, yl);
    }
  });
  colonnes.forEach((_, i) => {
    if (i === 0) return;
    trait(doc, i === 1 ? RH.encre : RH.traitColonne, i === 1 ? 0.35 : 0.15, xs[i], i === 1 ? y + H_TETE_TAB : y + H_TETE_TAB, xs[i], y + h);
    trait(doc, RH.traitFort, 0.25, xs[i], y, xs[i], y + H_TETE_TAB);
  });

  // Textes
  colonnes.forEach(([lib, l], i) => {
    police(doc, 8, 'bold', '#000000');
    doc.text(lib, xs[i] + l / 2, y + H_TETE_TAB / 2 + 1.1, { align: 'center' });
  });
  lignes.forEach((cellules, k) => {
    const yl = y + H_TETE_TAB + k * H_LIGNE_TAB + H_LIGNE_TAB / 2 + 1.2;
    cellules.forEach((c, i) => {
      const [, l] = colonnes[i];
      if (i === 0) {
        police(doc, 9, 'bold', '#000000');
        doc.text(c.t, xs[i] + 2, yl);
      } else {
        police(doc, c.petit ? 7.6 : 9, c.gras ? 'bold' : 'normal', c.gris ? '#A3A7AE' : '#000000');
        doc.text(c.t, xs[i] + l / 2, yl, { align: 'center' });
      }
    });
  });

  doc.setDrawColor(RH.encre);
  doc.setLineWidth(0.45);
  doc.roundedRect(x, y, L_TABLEAU, h, 2, 2, 'S');
  return h;
}

/** Cellule d'un compteur : heures décimales ou nombre ; 0 en gris clair, valeur acquise en gras. */
const celluleCompteur = (v, heures) => ({ t: heures ? heuresDecimales(v) : String(v), gras: v > 0, gris: !(v > 0) });

/** Bloc Total bleu du récapitulatif (titre + sous-titre, 7 compteurs sur 2 colonnes). */
function blocTotalRecap(doc, x, y, largeur, titre, sousTitre, t, { avecRecup = true } = {}) {
  const hTitre = 10;
  const valeurs = [
    ['HS 25 %', t.hs25, true],
    ['Repas', t.repas, false],
    ['HS 50 %', t.hs50, true],
    ['Prime dép.', t.primes, false],
    ['Nuit', t.nuit, true],
    ['Récup', t.recup, true],
    ['Dim. / Férié', t.dimFerie, true],
  ].filter(([lib]) => avecRecup || lib !== 'Récup');
  const h = hTitre + 5 + Math.ceil(valeurs.length / 2) * 5.6;
  doc.saveGraphicsState();
  doc.roundedRect(x, y, largeur, h, 2, 2, null);
  doc.clip();
  doc.discardPath();
  doc.setFillColor(RH.totalFond);
  doc.rect(x, y, largeur, h, 'F');
  doc.setFillColor(RH.totalBandeau);
  doc.rect(x, y, largeur, hTitre, 'F');
  doc.restoreGraphicsState();
  trait(doc, RH.totalBord, 0.25, x, y + hTitre, x + largeur, y + hTitre);
  doc.setDrawColor(RH.totalBord);
  doc.setLineWidth(0.35);
  doc.roundedRect(x, y, largeur, h, 2, 2, 'S');

  police(doc, 10, 'bold', '#000000');
  doc.text(titre, x + 3, y + 4.6);
  police(doc, 7, 'normal', '#3D424A');
  doc.text(sousTitre, x + 3, y + 7.9);

  const demi = (largeur - 6 - 3) / 2;
  valeurs.forEach(([lib, v, heures], i) => {
    const cx = x + 3 + (i % 2) * (demi + 3);
    const cy = y + hTitre + 5.2 + Math.floor(i / 2) * 5.6;
    police(doc, 9, 'normal', '#000000');
    doc.text(lib, cx, cy);
    police(doc, 9, v > 0 ? 'bold' : 'normal', v > 0 ? '#000000' : '#A3A7AE');
    doc.text(heures ? heuresDecimales(v) : String(v), cx + demi, cy, { align: 'right' });
  });
  return h;
}

/** Titre de partie : « Période rendue  semaines 43 à 47 ». */
function titrePartie(doc, x, y, titre, detail) {
  police(doc, 10.5, 'bold', '#000000');
  doc.text(titre, x, y);
  const l = doc.getTextWidth(titre);
  police(doc, 8, 'normal', '#5B616B');
  doc.text(detail, x + l + 2, y);
}

/**
 * Récapitulatif (1 page) : « Période rendue » (une ligne par semaine) puis « Année » (une ligne par feuille rendue),
 * chaque partie avec son bloc Total bleu à droite. Aucun total d'heures, pas de case « Vérifié ».
 */
function pageRecap(doc, { nom, entreprise, semaines, exporteLe, annee }) {
  let y = enteteRh(doc, {
    nom,
    entreprise,
    titre: 'Récapitulatif',
    droite: libellePeriode(semaines),
    sousDroite: `Récapitulatif · exporté le ${dateCourte(exporteLe)}`,
  });
  const xTotal = BORD_X + L_TABLEAU + 4;
  const lTotal = L - BORD_X - xTotal;
  const premiere = semaines[0].semaine.numero;
  const derniere = semaines.at(-1).semaine.numero;
  const plage = semaines.length > 1 ? `semaines ${premiere} à ${derniere}` : `semaine ${premiere}`;

  // Partie 1 : période rendue
  y += 5;
  titrePartie(doc, BORD_X, y, 'Période rendue', plage);
  y += 2.2;
  const colonnesPeriode = [
    ['Semaine', 25],
    ['Dates', 30],
    ...COLONNES_COMPTEURS.map(([, lib]) => [lib, (L_TABLEAU - 55) / 7]),
  ];
  const hPeriode = tableauRecap(
    doc,
    BORD_X,
    y,
    colonnesPeriode,
    semaines.map((c) => [
      { t: `Semaine ${c.semaine.numero}` },
      { t: libelleDates(c.semaine, { court: true }), petit: true },
      ...COLONNES_COMPTEURS.map(([k, , heures]) => celluleCompteur(c.totaux[k] ?? 0, heures)),
    ]),
  );
  const hTotalPeriode = blocTotalRecap(doc, xTotal, y, lTotal, 'Total période', plage, sommeCompteurs(semaines));
  y += Math.max(hPeriode, hTotalPeriode) + 7;

  // Partie 2 : année
  const a = annee ?? lignesAnnee({ annee: semaines.at(-1).semaine.annee, derniere, calculs: semaines, periodes: [], choisies: semaines });
  const an = semaines.at(-1).semaine.annee;
  partieAnnee(doc, y, { a, an, derniere, detail: `de la semaine 1 à la semaine ${derniere} (dernière semaine rendue)` });
}

/** Partie « Année » : une ligne par feuille rendue (sans récup) + bloc bleu « Total année » à droite. */
function partieAnnee(doc, y, { a, an, derniere, detail, absences }) {
  const xTotal = BORD_X + L_TABLEAU + 4;
  const lTotal = L - BORD_X - xTotal;
  titrePartie(doc, BORD_X, y, `Année ${an}`, detail);
  y += 2.2;
  const colonnesAnnee = [
    ['Mois de paie', 25],
    ['Semaines', 22],
    ['Du … au', 25],
    ...COLONNES_ANNEE.map(([, lib]) => [lib, (L_TABLEAU - 72) / COLONNES_ANNEE.length]),
  ];
  const hAnnee = tableauRecap(
    doc,
    BORD_X,
    y,
    colonnesAnnee,
    a.lignes.map((l) => [
      { t: l.libelle },
      { t: l.semaines, petit: true },
      { t: `${l.du} – ${l.au}`, petit: true },
      ...COLONNES_ANNEE.map(([k, , heures]) => celluleCompteur(l.totaux[k] ?? 0, heures)),
    ]),
  );
  const hTotal = blocTotalRecap(doc, xTotal, y, lTotal, `Total année ${an}`, `semaines 1 à ${derniere}`, a.total, { avecRecup: false });
  if (absences) {
    // Réglage « Congés et maladie dans le bilan » : sous le bloc Total année.
    const pluriel = (n) => `${n} jour${n > 1 ? 's' : ''}`;
    police(doc, 9, 'normal', '#000000');
    doc.text(`Congés payés : ${pluriel(absences.conges)}`, xTotal + 3, y + hTotal + 5);
    doc.text(`Maladie : ${pluriel(absences.maladie)}`, xTotal + 3, y + hTotal + 10);
  }
  police(doc, 7, 'normal', '#5B616B');
  doc.text("Une ligne = une feuille rendue (même découpage que l'export).", BORD_X, y + hAnnee + 3.5);
}

// ------------------------------------------------------------------ Assemblage

/**
 * PDF de la période : page 1 (feuille RH) + page 2 (récapitulatif) si demandée.
 * @param semaines liste de résultats de calculerSemaine, dans l'ordre
 */
/**
 * PDF de la période : feuille d'heures (4 semaines par page) et/ou récapitulatif (1 page).
 * @param avecFeuille inclure la feuille d'heures (par défaut oui)
 * @param avecRecap   inclure le récapitulatif
 * @param annee       données de la partie « Année » du récapitulatif (voir lignesAnnee dans recap.js)
 */
export function pdfPeriode({ nom, entreprise, semaines, avecFeuille = true, avecRecap, exporteLe, annee }) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setProperties({ title: `ClockUp — ${nom} — ${libellePeriode(semaines)}`, creator: 'ClockUp' });
  if (avecFeuille) {
    const totalPages = Math.ceil(semaines.length / PAR_PAGE);
    pagesFeuille(doc, { nom, entreprise, semaines, periode: semaines, exporteLe, premierePage: 1, totalPages });
  }
  if (avecRecap) {
    if (avecFeuille) doc.addPage();
    pageRecap(doc, { nom, entreprise, semaines, exporteLe, annee });
  }
  return doc;
}

/** Nom du fichier de l'année : ClockUp_Nathaniel-Bernard_Annee-2026.pdf */
export function nomFichierAnnee(nom, annee) {
  return nomFichier(nom, [{ semaine: { annee, numero: 1 } }], '').replace(/_S01_\d+\.pdf$/, `_Annee-${annee}.pdf`);
}

/**
 * Export de l'année (étape 3b) : toutes les semaines, 4 par page (même mise en page que la feuille d'heures),
 * puis une page « Bilan annuel » au style de la partie « Année » du récapitulatif (sans récup).
 * @param semaines résultats de calculerSemaine des semaines 1 à N de l'année
 * @param bilan    résultat de lignesAnnee (recap.js)
 */
export function pdfAnnee({ nom, entreprise, semaines, bilan, exporteLe, absences }) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const an = semaines[0].semaine.annee;
  const derniere = semaines.at(-1).semaine.numero;
  doc.setProperties({ title: `ClockUp — ${nom} — Année ${an}`, creator: 'ClockUp' });
  const pagesSemaines = Math.ceil(semaines.length / PAR_PAGE);
  const totalPages = pagesSemaines + 1;
  pagesFeuille(doc, { nom, entreprise, semaines, periode: semaines, exporteLe, premierePage: 1, totalPages });
  doc.addPage();
  const y = enteteRh(doc, {
    nom,
    entreprise,
    titre: 'Bilan annuel',
    droite: libellePeriode(semaines),
    sousDroite: `Page ${totalPages} / ${totalPages} · exporté le ${dateCourte(exporteLe)}`,
  });
  partieAnnee(doc, y + 5, { a: bilan, an, derniere, detail: `semaines 1 à ${derniere}`, absences });
  return doc;
}

