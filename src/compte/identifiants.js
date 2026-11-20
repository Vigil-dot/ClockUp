// Règles des identifiants de connexion (sans Firebase : testable avec « npm test »).
//
// Formule gratuite Firebase (pas de serveur) : chaque profil utilise deux comptes Firebase « cachés »,
// sans vrai e-mail :
//   - le compte principal, dont le mot de passe est tiré du code à 4 chiffres ;
//   - le compte de secours, dont le mot de passe est tiré de la réponse secrète.
// Firebase ne garde que des empreintes hachées et salées des mots de passe : le code et la réponse
// ne sont jamais stockés en clair, ni dans Firestore ni ailleurs.

export const DOMAINE = 'clockup.invalid'; // domaine réservé : aucun e-mail ne peut y être envoyé

export const QUESTIONS_SECRETES = [
  'Nom de ton premier animal ?',
  'Ville de naissance de ta mère ?',
  'Modèle de ta première voiture ?',
  'Nom de ton école primaire ?',
  "Prénom de ton meilleur ami d'enfance ?",
];

const sansAccents = (texte) => texte.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Prénom ou nom tel qu'affiché : espaces superflus retirés, 30 caractères au plus. */
export function nettoyerNom(texte) {
  return String(texte ?? '').replace(/\s+/g, ' ').trim().slice(0, 30);
}

/** Nom complet affiché partout (appli, feuilles, PDF) : « Nathaniel Bernard ». */
export function nomComplet(prenom, nom) {
  return `${nettoyerNom(prenom)} ${nettoyerNom(nom)}`.trim();
}

/** Identifiant unique tiré d'un texte : « Nathaniel Bernard » → « nathaniel-bernard ». */
export function identifiantNom(texte) {
  return sansAccents(nettoyerNom(texte))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Identifiant du profil à partir du prénom et du nom. */
export function identifiantProfil(prenom, nom) {
  return identifiantNom(`${nettoyerNom(prenom)} ${nettoyerNom(nom)}`);
}

/** Un prénom ou un nom doit contenir au moins 2 caractères utiles, dont une lettre. */
export function partieValide(texte) {
  const id = identifiantNom(texte);
  return id.length >= 2 && /[a-z]/.test(id);
}

export function profilValide(prenom, nom) {
  return partieValide(prenom) && partieValide(nom) && identifiantProfil(prenom, nom).length <= 60;
}

export function codeValide(code) {
  return /^\d{4}$/.test(String(code ?? ''));
}

/** Réponse secrète comparée sans tenir compte des majuscules, accents, espaces et ponctuation. */
export function normaliserReponse(reponse) {
  return sansAccents(String(reponse ?? ''))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function reponseValide(reponse) {
  return normaliserReponse(reponse).length >= 2;
}

// Mots de passe envoyés à Firebase (jamais enregistrés par l'appli). Firebase exige 6 caractères minimum.
export const motDePasseCode = (id, code) => `ClockUp|code|${id}|${code}`;
export const motDePasseReponse = (id, reponse) => `ClockUp|secours|${id}|${normaliserReponse(reponse)}`;

export const emailPrincipal = (id, suffixe) => `${id}.${suffixe}@${DOMAINE}`;
export const emailSecours = (id, suffixe) => `secours.${id}.${suffixe}@${DOMAINE}`;

/** Suffixe aléatoire : un nouveau compte principal est créé après chaque « Code oublié ». */
export function nouveauSuffixe() {
  const octets = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(octets, (o) => (o % 36).toString(36)).join('');
}

/** Retrouve l'identifiant du profil à partir de l'e-mail caché d'un compte Firebase. */
export function lireEmail(email) {
  const m = /^(secours\.)?([a-z0-9-]+)\.([a-z0-9]+)@(.+)$/.exec(String(email ?? '').toLowerCase());
  if (!m || m[4] !== DOMAINE) return null;
  return { id: m[2], secours: Boolean(m[1]) };
}
