// Ouverture du PDF dans la visionneuse du téléphone (imprimer, enregistrer, envoyer), téléchargement en secours.

/** Téléchargement d'un fichier (PDF en secours, fichier agenda). */
export function telechargerFichier(blob, nomFichier) {
  const url = URL.createObjectURL(blob);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = nomFichier;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Ouvre le PDF dans la visionneuse du téléphone, d'où on peut l'imprimer ou l'enregistrer. */
export function ouvrirPourImprimer(blob, nomFichier) {
  const url = URL.createObjectURL(blob);
  const fenetre = window.open(url, '_blank');
  if (!fenetre) telechargerFichier(blob, nomFichier); // fenêtres bloquées : on télécharge
  setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
}

