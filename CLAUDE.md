# ClockUp — consignes pour Claude

Ce dossier contient tout ce qu'il faut pour coder **ClockUp**, une appli web installable (PWA) de pointage des heures pour une équipe de pose (BTP, Meurthe-et-Moselle).

## À lire en premier
1. `CAHIER_DES_CHARGES.md` : **la référence**. Toutes les règles de calcul et tous les écrans y sont décrits et validés. En cas de doute, c'est lui qui fait foi.
2. `maquette/` : les 16 écrans dessinés (voir `maquette/LISEZMOI.md`). Ils montrent la disposition, les textes, les couleurs et les tailles. Ils servent de modèle visuel, pas de code à réutiliser tel quel.
3. `reference/Heure_de_travail_Vierge.xlsx` : l'ancien tableau Excel que l'appli remplace (les bugs à ne pas reproduire sont listés dans le cahier des charges, section 11).

## Choix techniques déjà décidés
- **PWA** installable (manifeste avec `orientation: any`, service worker, fonctionnement hors ligne).
- **React 19 + Vite 8** (comme Collex), hébergement **Firebase Hosting** (comme Noisette et Collex).
- **Firebase, formule gratuite Spark uniquement (décidé le 18/11/2026)** : Authentication + Firestore (persistance hors ligne, règles par utilisateur). **Pas de Cloud Functions** : ni blocage vérifié par un serveur, ni notification programmée par le serveur (étape 5 à revoir).
- Connexion **nom + code à 4 chiffres**, question secrète. Sans serveur, chaque profil = 2 comptes Firebase cachés (e-mails `…@clockup.invalid`) : compte principal (mot de passe tiré du code) et compte de secours (tiré de la réponse). Firebase garde des empreintes hachées et salées. Blocage 5 min après 5 erreurs géré dans l'appli, plus la protection anti-rafale de Firebase. Détails : `src/compte/identifiants.js`, `src/compte/compte.js`, `firestore.rules`.
- Données rangées sous `societes/perso/utilisateurs/...` pour permettre plus tard un mode « société » sans migration.
- PDF générés dans le téléphone, partage par le menu natif (Web Share API avec fichier), téléchargement en secours.

## Style
- **Style de la maquette retenu** (18/11/2026) : fond sombre #1C1F24, orange #C2410C / #F28C4E, police Inter. Couleurs regroupées dans `src/style.css`.
- **Règle pour tous les écrans** (validée le 18/11/2026) : fond de page/fenêtre gris légèrement foncé `--fond-page` (#E8E8E3) et cases blanches avec un fin contour `--contour-case` (#D6D6D0). Fenêtres en pop-up **centrées, fond flouté**, avec titre et croix. Le choix de mise en page se fait en proposant plusieurs versions sur une page de comparaison (artifact) quand c'est un vrai choix visuel.
- Un aperçu « style Noisette » a été montré : https://claude.ai/artifact/CoeR6G4zeqLewEi5zf42e4 (non retenu pour l'instant).
- Les autres applis de l'utilisateur sont dans `~/Bureau/Noisette Budget/noisette-v3-multicomptes` et `~/Bureau/Mes-Collections/code` (lecture seule, ne rien y modifier).

## Commandes
- `npm run dev` (port 5176) ; en développement, `?apercu=connexion|inscription|code-oublie|accueil` affiche un écran sans Firebase.
- `npm test` (calculs, node:test) ; `npm run build` ; `npm run icones` (régénère les icônes PWA depuis le dessin B).
- Configuration Firebase dans `.env` (modèle : `.env.exemple`). Ne rien déployer sans accord explicite.

## Ordre de travail conseillé
1. Structure du projet, PWA, Firebase, connexion / création de profil.
2. Écran Semaine (vertical et horizontal), saisie d'un jour, roulettes, choix de la semaine, **règles de calcul** (avec des tests sur les exemples du cahier des charges).
3. Export : feuille RH (page 1), récapitulatif (page 2), export de l'année, envoi par le menu de partage.
4. Paramètres et Mon compte.
5. Notifications, tuto d'installation, icônes (icône B, « le cadran qui grimpe », décrite section 0).

## Règles de travail
- Parler en **français**, simplement : l'utilisateur n'est pas développeur professionnel.
- Tester les calculs sur les exemples chiffrés du cahier des charges (heures sup 25/50 %, fériés, dimanche, minuit, récup, semaines à cheval sur deux années).
- Ne pas ajouter de fonction non prévue sans la proposer d'abord.

## Étape en cours
- Étape 1 codée le 18/11/2026 : structure, PWA (manifeste, service worker, icônes B), Firebase (config, règles), connexion / créer mon profil / code oublié, écran d'accueil provisoire. 12 tests.
- 18/11/2026 : projet Firebase **`clockup-pointage`** créé (Spark, Firestore à Paris `europe-west9`, Auth e-mail/mot de passe activée, règles publiées, `.env` rempli). Parcours testés en vrai (création, connexion, mauvais code, code oublié, accès refusé aux données d'un autre), puis données et comptes de test supprimés.
- Piège connu : Firestore refuse de relire des données déjà lues avec un autre compte (après « Code oublié » ou changement de personne sur le téléphone). D'où `viderMemoireLocaleEtRedemarrer()` quand le compte connecté change (`clockup.dernierUid`).
- Connexion par **prénom + nom dans 2 cases** (identifiant `prenom-nom`, nom complet affiché partout ; cahier des charges mis à jour). Clavier numérique pour les cases du code. Ancien profil « nathaniel » supprimé.
- Étape 1 validée par l'utilisateur le 18/11/2026.
- **Étape 2 codée le 18/11/2026** : moteur de calcul `src/calcul/` (temps, dates ISO, fériés, semaine) avec 34 tests ; écran Semaine vertical/horizontal (`src/ecrans/Semaine.jsx`, `src/ecrans/semaine/`), saisie d'un jour, roulettes, choix de la semaine, « Semaine normale ». Jours enregistrés dans `…/jours/{AAAA-MM-JJ}` (jour vidé = document supprimé). Aperçu sans Firebase : `?apercu=semaine&jour=2026-11-15[&saisie=2026-11-12&roulette=fin|&fenetre=semaines|&affichage=horizontal]`.
- Décisions du 18/11/2026 (cahier des charges mis à jour) : HS selon le Code du travail (35→43 h = 25 %, > 43 h = 50 %, heures structurelles d'un contrat > 35 h non comptées, compteur « Heures complémentaires » si contrat < 35 h) ; « Semaine normale » ne remplit pas les fériés ; « Noté pour comptage » sous une durée non travaillée ; poubelle par créneau dans la fiche du jour (« Effacer la journée » retiré ensuite).
- 18/11/2026 : prime de déplacement = case à cocher (0/1 par jour). Choix de l'heure : **horloge façon Android par défaut** (`src/composants/Horloge.jsx`) ou roulettes, réglage `choixHeure` dans un premier écran Paramètres (`src/ecrans/Parametres.jsx`, essai immédiat au choix ; le reste des Paramètres à l'étape 4).
- **Écran Semaine (vertical), validé bloc par bloc le 18/11/2026** (règles dans le cahier des charges, section 4) :
  - en haut : 2 petites bulles « Semaine normale » (contour orange) et « Exporter » (orange plein) ; en bas : volet déroulant « Total semaine » (Récup en bas à droite) ;
  - cartes de jour de **même hauteur**, calculée pour tenir dans l'écran (`useHauteurJour`, min 76 px ; on accepte de défiler un peu sur petit écran) ; cadre gris foncé ; aujourd'hui = **petit rond orange sous la date** (pas de cadre orange) ;
  - date collée à gauche, puis 3 zones fixes **42 % créneaux | 40 % pastilles | 18 % total** séparées par des traits courts (absents sur les jours vides) ;
  - créneaux : étiquettes grises marquées (fin contour), 16 px gras, même taille pour 1-3 créneaux, **sans zéro devant mais calés comme s'il y était** (zéro invisible), tiret aéré et aligné sur tous les jours, départ à gauche / fin à droite ;
  - pastilles : **bandeau de couleur collé sous le bord haut** (un segment par pastille présente, valeurs dessous) ; 5 pastilles → on retire « veille » ; note du jour dessous, centrée en hauteur, mêmes caractères que les valeurs, sans icône ;
  - total du jour : chiffre gras noir (version A), « Noté pour comptage » si non travaillé.
  - en-tête sur une ligne : [‹ Semaine N ▾ ›] à gauche, [compte][paramètres] à droite, sans le nom ;
  - volet « Total semaine » : détail en **liste sobre 2 colonnes** (libellé | valeur), version E ;
  - note du jour : **50 caractères** (au lieu de 30), jusqu'à 3 lignes sur la carte.
  - « Total semaine » : un appui ouvre une **fenêtre centrée (fond flou) avec titre + croix** (liste sobre 2 colonnes) ;
  - vue horizontale reprise dans le même style (en-tête une ligne + bulles + compte/paramètres, colonnes au cadre foncé, étiquettes de créneaux, bandeau de pastilles, barre « Total » avec résumé des compteurs qui ouvre la même fenêtre).
- Fiche du jour : fenêtre **centrée, fond flouté** ; horloge/roulettes aussi centrées ; note saisie dans une **petite fenêtre en haut** (champ + Valider à droite, OK du clavier valide, majuscule automatique) ; pas de bouton « Effacer la journée » (poubelle par créneau).
- Pages de comparaison publiées (artifacts) pour les choix de style : créneaux, pastilles, pastilles au bord, total du jour.
- **Étape 3a codée le 18/11/2026** : PDF vectoriels avec **jsPDF** (`src/export/feuillePdf.js` : page 1 feuille RH, une colonne par semaine, 7 cartes de même hauteur, mode compact auto ; page 2 récapitulatif ; police Helvetica, thème clair) ; partage (`src/export/partage.js` : Web Share avec fichier, téléchargement en secours, « Imprimer » = ouverture du PDF) ; écran d'export (`src/ecrans/Export.jsx`, 8 dernières semaines, 6 au plus par feuille) ; « Marquer comme rendues ? » → `…/periodes/{auto}` (`src/donnees/periodes.js`) ; coche verte « Rendue » (en-tête, choix de semaine, export) ; confirmation avant de modifier une semaine rendue. 40 tests.
- 19/11/2026 : plus aucune mention « veille » (affichage seulement, calcul inchangé) ; jours vides = mêmes séparateurs + 3 bulles « Ajouter horaire » (fenêtre `src/composants/ChoixCreneau.jsx`, 2 créneaux pré-remplis) / « Détails » (fiche) / « Habituel » (remplit les horaires habituels) ; ( `SelecteurHorloge` / `SelecteurRoulettes` réutilisables). Aperçu : `&horaire=2026-11-19`.
- 19/11/2026 : durées affichées via `afficherDuree()` (`src/calcul/temps.js`) : **décimal par défaut** (8,75 ; total « 47 h »), réglage `formatHeures` ('decimal' | 'heures') dans Paramètres ; `reglerFormatDurees()` appelé dans `Semaine.jsx`. `formaterDuree()` (8h45) reste pour les tests et le mode « Heures ». Bouton « Auto » (ex-« Habituel ») ; fenêtre Ajouter horaire sans libellés de créneau.
- 19/11/2026 : créneau qui dépasse minuit **coupé à l'enregistrement** (`couperAMinuit()` dans `src/calcul/semaine.js`, testé ; `enregistrer()` dans `Semaine.jsx` lit le lendemain avec `lireJour()` avant d'écrire). Fin « 00:00 » = minuit, sans alerte. 45 tests.
- 19/11/2026 : « Auto » à la même taille que les autres bulles ; « Ajouter un horaire » s'ouvre avec 1 créneau 00:00 – 00:00 (Valider désactivé tant que fin = départ) ; fiche du jour : créneaux dans une seule case au style de cette fenêtre, et `ChoixCreneau` (titre « Horaires », max 3) remplace les anciennes fenêtres d'une seule heure.
- 19/11/2026 : fiche du jour refaite (`.fiche-simple`) au style de « Ajouter un horaire » : sans cases, date en petit, créneaux en cases Départ/Fin, Repas + Prime, « Info » ; plus de bandeau ni de total du jour ni de croix ; fenêtres d'horaires sans titre.
- 19/11/2026 : balayage gauche → semaine suivante, droite → précédente (`debutGeste` / `finGeste` dans `Semaine.jsx`, seuil 60 px, geste nettement horizontal) + animation `glisse-suivante` / `glisse-precedente`.
- 19/11/2026 : bouton « Exporter » renommé **« Ma feuille »** ; dans cet écran, **un seul bouton « Afficher »** (œil) qui ouvre le PDF (`ouvrirPourImprimer`), puis « Marquer comme rendues ? ». `partagerPdf` n'est plus utilisé.
- Attention : le partage de fichier (Web Share) n'existe qu'en **https** ; sur l'adresse de test http://192.168.1.28:5176, « Envoyer » télécharge le PDF.
- Reste étape 3b : export de l'année (PDF, 4 semaines par page + bilan). Export Excel/CSV abandonné (20/11/2026).
- Champ Chantier : **supprimé le 20/11/2026** (redondant avec Info).

## Nouvelle feuille RH (décision du 19/11/2026) — FAIT le 19/11/2026
La page 1 de l'export (feuille rendue aux RH) a un **nouveau visuel validé**, inspiré de l'Excel d'origine : voir `CAHIER_DES_CHARGES.md` section 8 « Page 1 » et le modèle exact `maquette/feuille_rh_modele.pdf` (code source `maquette/feuille_rh_modele.html`, généré par `maquette/feuille_rh_generateur.py`).
- `src/export/feuillePdf.js` (page 1, colonnes de cartes) doit être **refait pour reproduire ce modèle** : tableau par semaine (jours en colonnes), 4 semaines par page, 5e semaine sur une page 2 à la même taille, bloc Total gris et blanc à droite.
- Toutes les durées en **heures décimales sans zéros inutiles** (8,75 ; 4 ; 45 h), sauf les horaires (08:30).
- Fait le 19/11/2026 : `blocSemaine` / `blocTotal` / `pagesFeuille` dans `src/export/feuillePdf.js` (mesures du modèle : marges 8 mm, colonne Semaine 16 mm, bloc Total 50 mm, bloc semaine de hauteur fixe, 4 par page à 3 mm d'écart), `heuresDecimales()` testée. Police Helvetica (le modèle est en Inter). Ancien code des cartes et des variantes de style supprimé. La page 2 (récapitulatif) n'a pas changé.
- Les anciennes décisions du 18/11/2026 sur les cartes du jour de la feuille RH sont **remplacées**.

## Feuille d'heures retouchée + nouveau récapitulatif (décision du 20/11/2026) — FAIT le 20/11/2026
Modèles exacts : `maquette/feuille_rh_modele.pdf` (page 1, mis à jour) et `maquette/recap_modele.pdf` (page 2, nouveau). Codes source `.html` à côté, générés par `feuille_rh_generateur.py` et `recap_generateur.py` (données d'exemple : `exemple_donnees.py`). Détails : `CAHIER_DES_CHARGES.md` section 8.
- **Page 1 (feuille d'heures)**, dans `src/export/feuillePdf.js` :
  - mardi, jeudi et samedi en fond gris très clair **#F3F3F3** sur toute la colonne (les zones Férié / Congé gardent leur couleur) ;
  - bloc Total **aligné en haut** de la semaine (plus centré) ;
  - bloc Total en **bleu** : bandeau titre **#DCE7F3**, dessous **#F5F9FD** (au lieu de gris et blanc).
- **Page 2 (récapitulatif)** à **refaire entièrement**, 1 page A4 paysage :
  - en haut « Période rendue » : tableau des semaines (Semaine | Dates | 7 compteurs), sans colonne Total ni ligne Total ; à droite bloc bleu « Total période » ;
  - en bas « Année AAAA » : une ligne par période rendue (Mois de paie | Semaines | Du … au | 7 compteurs), de la semaine 1 à la dernière semaine exportée, lignes « Non rendues » si besoin, sans ligne Total ; à droite bloc bleu « Total année » ;
  - plus de case « Vérifié sur fiche de paie », plus aucun total d'heures ; une ligne sur deux en #F3F3F3.
  - Il faut lire toutes les périodes de l'année (`…/periodes`) et les jours de l'année pour calculer les lignes.
- **Bilan annuel** de l'export de l'année (étape 3b) : même style que la partie « Année » du récapitulatif.
- Fait le 20/11/2026 : page 1 retouchée (`blocSemaine`, `blocTotal` dans `src/export/feuillePdf.js`) ; récapitulatif refait (`pageRecap`, `tableauRecap`, `blocTotalRecap`) ; lignes de l'année calculées par `lignesAnnee()` dans `src/export/recap.js` (testé : périodes rendues, période en cours = dernière ligne, « Non rendues », mois de paie) ; `Export.jsx` lit les jours de l'année (`useJours` de la semaine 1 à la dernière semaine cochée) et reçoit `periodes`. `cleSemaine` est maintenant dans `src/calcul/dates.js`. 47 tests.

## Séance du 20/11/2026 (suite)
- « Ma feuille » : plus d'interrupteur récapitulatif ; « Afficher » → 3 choix (feuille / récap / les deux, `pdfPeriode({ avecFeuille, avecRecap })`) ; bouton **Rendue** à droite de chaque semaine (gris + croix rouge → vert + coche sans question ; vert → « Annuler le rendu ? ») ; plus de question après l'affichage.
- Semaines rendues : nouvelle collection **`…/rendues/{2026-43}` = { lot: date, rendueLe }** (`src/donnees/periodes.js` : `useRendues` → { set, lots }, `marquerRendue`, `annulerRendue`) ; les anciennes `…/periodes` sont reprises automatiquement puis effacées. Les « lots » (même jour) servent de feuilles pour la partie « Année » du récapitulatif.
- Mon compte (`src/ecrans/MonCompte.jsx`) : Totaux de l'année, Se déconnecter, **Supprimer mon compte** (`supprimerCompte()` dans `compte.js`, code vérifié, données + fiche `noms` + compte Firebase effacés ; le compte de secours reste orphelin, sans accès). Règle Firestore publiée : le propriétaire peut supprimer sa fiche `noms/{id}`.
- Balayage vers la droite = retour (`src/composants/balayage.js`, `useBalayageRetour`) sur Ma feuille, Paramètres, Créer mon profil, Code oublié. 48 tests.
- **Mois de paie** (20/11/2026) : un appui sur « À rendre » ouvre « Rendue pour quel mois de paie ? » (3 bulles, mois proposé par `moisDePaieParDefaut()` dans `dates.js` : dimanche ≤ 22 → ce mois, sinon le suivant) ; le bouton vert affiche le mois en 3 lettres + coche. Fiche `…/rendues/{2026-43} = { mois: 'AAAA-MM', rendueLe }` (le « lot » par jour est remplacé ; anciennes fiches sans mois → mois proposé). `regrouper()` → { set, mois, lots: [{ mois, semaines }] } ; le récapitulatif a une ligne par mois de paie. 49 tests.
- 20/11/2026 : dans Ma feuille, plus de case à cocher ni d'« HS » par ligne : une semaine choisie = ligne teintée orange clair (#FDF0E6, contour #F2B58C) ; textes « Touche les semaines à afficher » / « semaines choisies ».
- 20/11/2026 : « Choisir une semaine » (`src/ecrans/semaine/ChoixSemaine.jsx`) = **une ligne par semaine** : Semaine N (+ coche verte si rendue) et dates (ou « EN COURS ») | petites pastilles (repas, primes, nuit, D/F, mêmes logos et couleurs que les cartes) | total d'heures en gras. Lit les jours de toute l'année affichée. Les HS ne sont pas affichées (comme dans Ma feuille).
- 20/11/2026 : dans « Choisir une semaine », pastilles à **place fixe** (4 colonnes alignées : repas, primes, nuit, D/F ; logo au-dessus de la valeur) et **petite case œil** à droite qui ouvre la fenêtre « Total semaine » (`FenetreTotal`, exportée de `Vues.jsx`, ouverte `auDessus`). Icône `Oeil` déplacée dans `icones.jsx`.
- 20/11/2026 : « Choisir une semaine » : **5 pastilles de même taille, quasi collées** (36 px, 32 px sous 375 px de large), alignées en colonnes : repas, primes, nuit, D/F, puis **total d'heures dans une pastille grise** (logo horloge `Montre`) ; chiffres à la taille de « Semaine » (14 px). Plus de total en texte à droite.
- 20/11/2026 (remplace la ligne précédente) : « Choisir une semaine » = titre (colonne fixe) | **4 pastilles centrées collées à 1 px** (repas, primes, nuit, D/F, place fixe, logo au-dessus) | **pastille grise du total sur une ligne** (« 47 h », largeur fixe 62 px pour « 99,99 h ») | case œil.
- 20/11/2026 : « Choisir une semaine » **validé**. **Jamais de récup dans les totaux annuels** (Mon compte > Totaux de l'année, partie « Année » du récapitulatif : `COLONNES_ANNEE`, `blocTotalRecap(…, { avecRecup: false })` ; à respecter aussi pour le bilan de l'export de l'année). La récup reste par semaine et sur la période.

- 20/11/2026 : semaine entièrement vide (tous les jours `estVide`) → récup 0 (`calculerSemaine`, testé). 50 tests.
- **Étape 3b faite le 20/11/2026** : export de l'année dans Mon compte (`ExportAnnee` / `AfficherAnnee` dans `src/ecrans/MonCompte.jsx`) → `pdfAnnee()` + `nomFichierAnnee()` dans `feuillePdf.js` (semaines 4 par page via `pagesFeuille`, puis page « Bilan annuel » = `partieAnnee()`, partagée avec le récapitulatif). `useJours` renvoie un objet `enAttente` tant que rien n'est lu (bouton « Chargement… »). Pas d'Excel/CSV. 51 tests.

## Étape 4 — codée le 20/11/2026
- **Paramètres** (`src/ecrans/Parametres.jsx`) : horaires habituels par jour (`ChoixCreneau`, max 3, poubelle = repos), base − / + (30 min), heures de nuit (`ChoixCreneau` max 1, prop `libelles`), fériés, affichage semaine, choix de l'heure, format des heures, interrupteur Congés dans le bilan, entreprise (nom enregistré à la sortie du champ, logo réduit à 300 px en JPEG par `src/composants/logo.js`). **Pas de thème sombre** (abandonné le 20/11/2026).
- **Mon compte** (`src/ecrans/MonCompte.jsx`) : Totaux de l'année (+ congés/maladie si réglage, `compterAbsences` dans `recap.js`), Périodes rendues (`PeriodesRendues`, par mois de paie, vérification `…/verifications/{AAAA-MM}` via `useVerifications` / `marquerVerifiee` dans `periodes.js`), Exporter l'année (bilan avec congés/maladie si réglage), Changer mon code (`changerCode` : `updatePassword` après vérification de l'ancien code), Changer ma question secrète (`changerQuestion` : nouveau compte de secours créé dans une connexion à part `authSecondaire()` de `firebase.js`, le compte principal reste connecté ; l'ancien compte de secours reste orphelin), Se déconnecter, Supprimer (efface aussi `verifications`).
- Paramètres en **3 rubriques repliables** (`Rubrique` dans `Parametres.jsx` : une ligne avec résumé, une seule ouverte à la fois). **Champ Chantier supprimé partout** (redondant avec Info).
- Aperçu : `&fenetre=compte&vue=periodes|totaux|annee|code|question`, `&fenetre=parametres&vue=horaires|affichage|entreprise`.
- **À tester en vrai** (pas encore fait) : Changer mon code et Changer ma question secrète avec Firebase.

## Étape 5 — codée le 20/11/2026
- **Rappels sans serveur** (choix de l'utilisateur : « Agenda + appli ») : `src/calcul/rappels.js` (`joursOublies`, `feuilleARendre`, testés), `src/export/agenda.js` (`fichierAgenda` → .ics, 2 évènements répétés avec alarme, testé), rubrique « Rappels » dans `Parametres.jsx` (bouton « Ajouter à mon agenda »), bandeau `.rappels-bandeau` dans `Semaine.jsx` (lit les 7 derniers jours). `rappelSaisie` / `rappelFeuille` activés par défaut. Aperçu : `&heure=19:00`, `&fenetre=parametres&vue=rappels`.
- **Tuto d'installation** : `src/composants/installation.js` (détection iPhone/Android, `beforeinstallprompt` gardé dès `main.jsx`, `tutoAuLancement` : pas si installée, pas si « Ne plus afficher » en localStorage, une fois par ouverture), `src/composants/Tuto.jsx`, affiché depuis `App.jsx` au-dessus de tous les écrans ; « Revoir le tuto » dans les Paramètres (`ouvrirTuto`). Aperçu : `?apercu=connexion&tuto`.
- 20/11/2026 : **aucun rappel pendant la 1re semaine du profil** (`rappelsPermis` + `DELAI_RAPPELS` = 7 dans `rappels.js`, testé ; date lue dans `…/utilisateurs/{id}.creeLe` par `useDateProfil` de `jours.js`). Le fichier d'agenda commence aussi à cette date (prop `debutRappels` de `Parametres`). 56 tests.
- À tester en vrai : l'ajout à l'agenda (iPhone et Android, nécessite sans doute le https de Firebase Hosting) et l'installation.
- 53 tests.

## Tuto des boutons — fait le 20/11/2026 (choix A « pas à pas », page de comparaison https://claude.ai/artifact/HV4aTTUkYUrYnFEcBNTDSW)
- `src/composants/Visite.jsx` : `<Visite id etapes={[{ cible: sélecteur CSS, titre, texte }]} pret />` ; voile SVG percé d'un trou (masque), bulle dessous ou dessus ; une fois par fenêtre (localStorage `clockup.visites`), `revoirVisites()` ; attend la fermeture du tuto d'installation (`useTutoInstallOuvert` dans `installation.js`). Étapes sautées si la cible n'existe pas.
- Listes d'étapes : `VISITE_SEMAINE` (Semaine.jsx, vue verticale), `VISITE_FICHE` (SaisieJour.jsx), `VISITE_EXPORT` (Export.jsx), `VISITE_SEMAINES` (ChoixSemaine.jsx), `VISITE_PARAMETRES`, `VISITE_COMPTE`.
- Aperçu : désactivé sauf `&visite` (démarre alors sans délai pour les captures).

## Effets visuels — faits le 20/11/2026 (choix sur https://claude.ai/artifact/Hz4du18kDFkZjFaCWf6a2r)
Retenus : 1 appui élastique (tous les boutons), 2 jours en cascade, 5 fenêtres centrées à ressort, 8 chargement scintillant (`liste-jours.chargement` tant que `jours.enAttente`), 10 semaine qui pivote (remplace le petit glissement), ~~11 aujourd'hui qui brille~~ (retiré le 20/11/2026 : on garde le petit rond orange), 12 icônes animées (roue/bonhomme), 18 démarrage animé (écran `demarrage-anime` 1,3 s dans `App.jsx`, classes sur l'icône dans `Logo.jsx`), ~~19 onde au toucher~~ (retirée le 20/11/2026 ; `effets.js` ne garde que les icônes animées), 20 chiffres qui basculent (`Bascule` dans `Vues.jsx`, total semaine), 21 pastilles qui éclosent, 23 ombres colorées (jours remplis sans contour, ombre orangée, verte si la semaine est rendue). Non retenus : 3, 4, 6, 7, 9, 11, 13–17, 19, 22. Version de l'appli (`__APP_VERSION__`, tirée de `package.json` par `vite.config.js`) affichée sous « Paramètres » dans l'en-tête. **Bug corrigé** : un geste dans une fenêtre (cadran de la fiche du jour) changeait la semaine, car React transmet les gestes des fenêtres (portails) à l'écran : `debutGeste` (Semaine.jsx) et `useBalayageRetour` ignorent maintenant tout geste qui ne commence pas dans l'écran lui-même. CSS en fin de `style.css` (« Effets visuels »). Tout est coupé si le téléphone demande de réduire les animations. Aperçu : `&chargement`, `&demarrage`.
- 20/11/2026 : pastille dimanche/férié des cartes = **« D/F »** partout (avant « D » ou « F ») ; sur une carte fériée, fond #B9C9EE pour qu'elle ne se confonde plus avec le bleu de la carte. Démo : 11/11 travaillé (8:00–12:00).

## Assistant de démarrage — fait le 20/11/2026 (idée n° 8 des propositions de simplicité)
- `src/composants/Assistant.jsx` : fenêtre centrée en 4 étapes (contrat − / + et bulles 35/37/39 h ; horaires habituels ; fériés national / Alsace-Moselle ; « C'est prêt ! »), points d'étape, Précédent / Plus tard / Suivant / Commencer. Chaque réponse est enregistrée tout de suite.
- Ouvert sur l'écran Semaine juste après « Créer mon profil » (`demanderAssistant()` dans `Inscription.jsx`, drapeau localStorage `clockup.assistant`, effacé si la création échoue ou à la fermeture). Le tuto des boutons attend sa fermeture.
- `src/composants/HorairesHabituels.jsx` : liste des horaires habituels partagée entre Paramètres et assistant.
- Aperçu : `&assistant`.
- **Menu rapide — fait le 20/11/2026** (idée n° 4, version C choisie sur https://claude.ai/artifact/DR8cWNZPLg5h3rvxUZC5SX) : appui long 0,5 s sur un jour (vue verticale) → la carte se retourne en rangée d'actions Habituel · Congé · Maladie · Copier · (Coller) · Effacer · ✕. `useAppuiLong` + `ActionsJour` dans `Vues.jsx` ; `actions.rapide` / `executerRapide` dans `Semaine.jsx` (semaine rendue → confirmation habituelle ; Effacer → fenêtre de confirmation ; Habituel garde l'info du jour ; Coller passe par `enregistrer()` donc coupe à minuit). Petite vibration Android à l'ouverture. Aperçu : `&menu=2026-11-18`.
- **Semaines d'avant le profil = rendues** (20/11/2026) : au premier lancement d'un nouveau profil (même drapeau que l'assistant), `marquerSemainesAvant()` (`periodes.js`) écrit `…/rendues/{clé} = { mois: 'avant' }` pour `semainesAvant(enCours)` (`dates.js` : semaine 1 de l'année → semaine précédente, ou 8 semaines en arrière en début d'année ; testé). Repère `AVANT_CLOCKUP` : bouton « Avant » (coche verte) dans Ma feuille, une seule ligne « Avant ClockUp » dans la partie Année du récapitulatif (testé), exclu des Périodes rendues et du compteur « à vérifier ». Pas appliqué aux profils existants. 55 tests.

## Relecture et optimisation du code — 20/11/2026
- **Feuille de style** : 5 351 → 4 235 lignes (règles des 47 classes plus utilisées, réglages écrasés plus bas par la même règle, 3 animations mortes ; fusion des règles répétées quand l'ordre ne change rien). 47 sélecteurs restent définis plusieurs fois (fusion risquée). Poids : 78 → 62 Ko.
- **PDF chargé à part** : `src/export/chargementPdf.js` (`usePdf()`, `chargerPdf()`) ; jsPDF n'est plus dans le démarrage (1,42 Mo → 1,00 Mo, 437 → 302 Ko compressé). Préchargé 5 s après l'ouverture en production (`main.jsx`) pour être prêt et gardé hors ligne par le service worker. Boutons « Afficher » désactivés tant qu'il n'est pas chargé. **Ne jamais importer `feuillePdf.js` directement dans un écran** (sinon jsPDF revient dans le démarrage).
- Code mort retiré (imports, `partagerPdf`, `partageFichierPossible`, `enHeure`, `Montre`, `Crayon`, `nuitDesCreneaux`, constantes du PDF) ; aides communes : `semaineDeCle` (dates.js), `afficherTotal` / `afficherBase` (temps.js), `anneeDuRecap` (recap.js) ; `remplirHabituel` unique (garde l'info du jour) ; la visite guidée ne cherche ses boutons que quand elle est ouverte.
- Vérification : 31 écrans capturés avant / après (Firefox, animations réduites) : **aucun pixel différent** ; 55 tests OK.

## Publication — 20/11/2026
- **Publié sur Firebase Hosting : https://clockup-pointage.web.app** (version 0.1.0, puis **version 1.0** le 20/11/2026 avec le délai des rappels ; affichée « 1.0 » : `vite.config.js` retire le « .0 » final de `package.json` 1.0.0). Pour republier : `npm test && npm run build && firebase deploy --only hosting --project clockup-pointage` (toujours avec l'accord de l'utilisateur).
- Compte de l'utilisateur **réinitialisé** le même jour avec son accord (données, fiche `noms`, 3 comptes cachés effacés ; le projet ne contient plus aucun compte). Il recrée son profil dans l'appli publiée.

- **Bug corrigé et republié le 20/11/2026** : la création de profil restait bloquée (« ça tourne sans fin ») quand l'appli était ouverte à deux endroits (onglet du navigateur + icône installée) : Firestore partage alors sa copie locale entre les deux et l'écriture attendait l'autre fenêtre, connectée avec un autre compte. Désormais `creerProfil` et `changerCodeAvecReponse` font tout dans `connexionAPart()` (`firebase.js` : app Firebase séparée, compte et base en mémoire, accès direct au serveur), puis l'appli principale se connecte **une seule fois** avec le compte final ; `lireFiche` lit aussi par cette connexion. Parcours vérifié contre le vrai Firebase avec un profil de test (supprimé).
## Pour reprendre (mémo de fin de séance du 20/11/2026)
- Ouvrir le dossier `ClockUp` dans VS Code, lancer `npm run dev` (adresse : http://localhost:5176, ou http://192.168.1.28:5176 depuis le téléphone sur le même Wi-Fi), puis demander à Claude : « Lis CLAUDE.md et continue ».
- **Toutes les étapes sont codées, publiées et testées en vrai par l'utilisateur** (20/11/2026 : « tout fonctionne »). Les améliorations proposées non retenues (n° 1–3, 5–7, 9–18) ne sont pas à faire sauf nouvelle demande.
- Publié sur https://clockup-pointage.web.app le 20/11/2026. **Dossier sous Git** depuis le 20/11/2026 (branche `main`, 1er commit = version publiée 0.1.0). **Code source public sur GitHub depuis le 04/12/2026 : https://github.com/Vigil-dot/ClockUp** (compte `Vigil-dot`, outil `gh` installé dans `~/.local/bin`). Historique réécrit avant publication : e-mail remplacé par l'adresse anonyme GitHub, vrai nom retiré du tableau Excel de `reference/` (sauvegarde de l'ancien historique : `~/Bureau/ClockUp-sauvegarde-avant-github.bundle`). Ne jamais y mettre d'e-mail ou de donnée personnelle. Après un commit : `git push`. `.env` et `.claude/settings.local.json` sont exclus. Faire un commit quand l'utilisateur le demande ou après une version publiée.
