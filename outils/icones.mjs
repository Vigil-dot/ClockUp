// Génère les icônes PWA à partir du dessin de l'icône B « le cadran qui grimpe » (maquette, écran 13).
// Usage : npm run icones
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

const DESSIN = `
  <path d="M50 23A30 30 0 1 0 80 53" fill="none" stroke="#F28C4E" stroke-width="7" stroke-linecap="round"/>
  <path d="M80 39l-8 11h16z" fill="#F28C4E"/>
  <path d="M50 53V35" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>
  <path d="M50 53l11 7" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
  <circle cx="50" cy="53" r="4.5" fill="#F28C4E"/>`;

// Carré arrondi (icône normale) ou plein cadre avec marge (maskable : Android découpe lui-même la forme).
const svg = ({ arrondi, echelle }) => {
  const d = (100 - 100 * echelle) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect width="100" height="100" rx="${arrondi}" fill="#1C1F24"/>
    <g transform="translate(${d} ${d - 3 * echelle}) scale(${echelle})">${DESSIN}</g>
  </svg>`;
};

const sorties = [
  ['public/icons/icon-192.png', 192, { arrondi: 22, echelle: 1 }],
  ['public/icons/icon-512.png', 512, { arrondi: 22, echelle: 1 }],
  ['public/icons/icon-maskable-512.png', 512, { arrondi: 0, echelle: 0.78 }],
  ['public/icons/apple-touch-icon.png', 180, { arrondi: 0, echelle: 0.9 }],
  ['public/icons/favicon-32.png', 32, { arrondi: 22, echelle: 1.1 }],
];

for (const [fichier, taille, options] of sorties) {
  await sharp(Buffer.from(svg(options))).resize(taille, taille).png().toFile(fichier);
  console.log('✓', fichier);
}
writeFileSync('public/icons/icone.svg', svg({ arrondi: 22, echelle: 1 }));
console.log('✓ public/icons/icone.svg');
