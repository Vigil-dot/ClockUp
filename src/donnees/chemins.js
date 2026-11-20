// Emplacements Firestore. Tout est rangé sous une société (« perso » pour l'instant) pour pouvoir
// ajouter plus tard un mode « société » sans déplacer les données.
//
//   noms/{id}                                    fiche de connexion (lisible sans être connecté)
//   societes/{societe}/reglages/defaut           valeurs par défaut (futur niveau société)
//   societes/{societe}/utilisateurs/{id}         profil de l'utilisateur
//     └ reglages/utilisateur                     réglages de l'utilisateur (prioritaires)
//     └ jours/{AAAA-MM-JJ}, periodes/{…}         (étapes suivantes)

export const SOCIETE_PAR_DEFAUT = 'perso';

export const cheminNom = (id) => `noms/${id}`;
export const cheminReglagesSociete = (societe = SOCIETE_PAR_DEFAUT) =>
  `societes/${societe}/reglages/defaut`;
export const cheminUtilisateur = (id, societe = SOCIETE_PAR_DEFAUT) =>
  `societes/${societe}/utilisateurs/${id}`;
export const cheminReglagesUtilisateur = (id, societe = SOCIETE_PAR_DEFAUT) =>
  `${cheminUtilisateur(id, societe)}/reglages/utilisateur`;
