// Logo de l'entreprise : réduit sur le téléphone (environ 300 px) avant d'être enregistré avec les réglages.

const TAILLE = 300;

/** Lit une image choisie (galerie ou photo) et la renvoie réduite, en texte « data:image/… ». */
export function reduireImage(fichier) {
  return new Promise((resoudre, rejeter) => {
    const url = URL.createObjectURL(fichier);
    const img = new Image();
    img.onload = () => {
      const echelle = Math.min(1, TAILLE / Math.max(img.width, img.height));
      const toile = document.createElement('canvas');
      toile.width = Math.round(img.width * echelle);
      toile.height = Math.round(img.height * echelle);
      const ctx = toile.getContext('2d');
      ctx.fillStyle = '#fff'; // fond blanc (le PDF est imprimé sur papier blanc)
      ctx.fillRect(0, 0, toile.width, toile.height);
      ctx.drawImage(img, 0, 0, toile.width, toile.height);
      URL.revokeObjectURL(url);
      resoudre(toile.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rejeter(new Error('Image illisible'));
    };
    img.src = url;
  });
}
