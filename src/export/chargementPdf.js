// Le code des PDF (jsPDF, environ 400 Ko) n'est chargé qu'au moment où l'on ouvre « Ma feuille »
// ou Mon compte, pas à l'ouverture de l'appli. Il est chargé à l'avance, à l'arrivée sur l'écran,
// pour que le PDF s'ouvre tout de suite au toucher (un PDF ouvert après une attente serait bloqué par le téléphone).
import { useEffect, useState } from 'react';

let module = null;
let promesse = null;

export function chargerPdf() {
  promesse ??= import('./feuillePdf.js').then((m) => (module = m));
  return promesse;
}

/** Module PDF ({ pdfPeriode, pdfAnnee, nomFichier, nomFichierAnnee }), ou null tant qu'il n'est pas chargé. */
export function usePdf() {
  const [m, setM] = useState(module);
  useEffect(() => {
    if (!m) chargerPdf().then(setM, () => {});
  }, [m]);
  return m;
}
