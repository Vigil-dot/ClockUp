import { formaterAttente } from './blocage.js';

/** Texte affiché pour une erreur de compte (ErreurCompte). */
export function messageErreur(e) {
  switch (e?.code) {
    case 'nom-invalide':
      return 'Écris ton prénom et ton nom (2 lettres au moins chacun).';
    case 'nom-inconnu':
      return 'Aucun profil à ce prénom et ce nom. Vérifie l’orthographe ou crée ton profil.';
    case 'nom-pris':
      return 'Ce prénom et ce nom sont déjà utilisés. Si c’est ton profil, connecte-toi. Sinon, ajoute ton 2e prénom.';
    case 'code-invalide':
      return 'Le code doit faire 4 chiffres.';
    case 'code-faux':
      return e.essaisRestants === 1
        ? 'Code incorrect. Attention : dernier essai avant blocage.'
        : `Code incorrect. Encore ${e.essaisRestants} essais.`;
    case 'reponse-invalide':
      return 'Choisis une question et écris ta réponse.';
    case 'reponse-fausse':
      return e.essaisRestants === 1
        ? 'Réponse incorrecte. Attention : dernier essai avant blocage.'
        : `Réponse incorrecte. Encore ${e.essaisRestants} essais.`;
    case 'bloque':
      return `Trop d’erreurs. Réessaie dans ${formaterAttente(e.resteMs)}.`;
    case 'trop-essais':
      return 'Trop d’essais. Patiente quelques minutes avant de réessayer.';
    case 'hors-ligne':
      return 'Pas de réseau. Il faut une connexion internet pour cette étape.';
    default:
      return 'Un problème est survenu. Réessaie dans un instant.';
  }
}
