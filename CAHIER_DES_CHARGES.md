# Cahier des charges — ClockUp (appli de pointage)

**ClockUp** : appli **personnelle** pour que chaque poseur saisisse ses heures. Même style que mes deux autres applis.
Objectif principal : compter les **heures sup, les heures dimanche/férié, les heures de nuit, les paniers, les primes de déplacement et la récup**.

Modèles des feuilles imprimées (validés le 20/11/2026) : `maquette/feuille_rh_modele.pdf` (page 1) et `maquette/recap_modele.pdf` (page 2).

Maquette des écrans (16 écrans) : https://claude.ai/artifact/A1hzqvTroGKgTNKCJA8kfR (copie locale dans le dossier `maquette/`)

---

## 0. Format de l'appli
- **Nom : ClockUp** (écrit « Clock » + « Up », le « Up » mis en couleur dans le logo texte).
- **Icône choisie : B · « Le cadran qui grimpe »** (maquette : écran 13) :
  - carré arrondi à **fond sombre** (#1C1F24) ;
  - un **anneau orange** (#F28C4E) qui fait le tour du cadran et se termine par une **flèche vers le haut**, en haut à droite ;
  - deux **aiguilles blanches** (grande aiguille vers le haut, petite vers la droite) et un **point central orange**.
  - Symbolique : les heures qui s'additionnent (« clock up »).
  - Fichiers à préparer au codage : icônes PWA 192×192 et 512×512 (dont une version « maskable » avec marge), icône Apple 180×180, favicon (petite icône de l'onglet du navigateur).
- **Appli web installable (PWA)**, comme mes autres applis : une icône sur l'écran d'accueil, ouverture en plein écran sans barre de navigateur, fonctionnement hors ligne, mises à jour automatiques.
- Pas de passage par le Play Store ni par l'App Store : on partage simplement le lien.
- L'appli accepte les deux orientations du téléphone (debout et couché) : dans le manifeste PWA, `orientation` = `any`.

### Règle d'affichage des totaux (partout)
- **Aucune couleur particulière pour les HS 25 % et 50 %** : tous les compteurs (HS 25 %, HS 50 %, Dim/Férié, Nuit, Récup, Repas, Primes) ont la même importance visuelle.
- Valeur **nulle** (0h00, 0) : affichée en **gris clair** (contraste réduit).
- Valeur **acquise** (supérieure à 0) : affichée en **gras**, couleur normale.

### Effets visuels (décision du 20/11/2026)
Appui élastique sur les boutons, jours qui arrivent en cascade, semaine qui pivote quand on en change, fenêtres à ressort, chargement scintillant, icônes de l'en-tête animées, démarrage animé (le cadran se dessine, l'aiguille tourne, la flèche grimpe), chiffres du total qui basculent, pastilles qui éclosent, jours remplis sans contour sur une ombre orangée (verte si la semaine est rendue). Tout est coupé si le téléphone demande de réduire les animations.

### Menu rapide (décision du 20/11/2026, version C)
Appui long (une demi-seconde) sur un jour de l'écran Semaine (vue verticale) : la carte se retourne et montre une rangée de boutons — Habituel (horaires habituels), Congé, Maladie, Copier, Coller (après avoir copié un jour), Effacer (avec confirmation), ✕ pour fermer. Un message confirme chaque action. Sur une semaine déjà rendue, la confirmation habituelle est demandée. Un appui court ouvre toujours la fiche du jour.

### Assistant de démarrage (décision du 20/11/2026)
- À la première connexion d'un nouveau profil, **toutes les semaines d'avant sont marquées rendues** (de la semaine 1 de l'année jusqu'à la semaine précédente ; en début d'année, les 8 semaines d'avant). Elles portent la mention « Avant » dans Ma feuille et forment une seule ligne « Avant ClockUp » dans le récapitulatif ; elles n'apparaissent pas dans Mon compte > Périodes rendues.
Juste après la création du profil, une fenêtre « Bienvenue » pose 3 questions : le contrat (heures par semaine), les horaires habituels, les jours fériés (national ou Alsace-Moselle). Chaque réponse est enregistrée tout de suite ; « Plus tard » ferme l'assistant ; tout se change ensuite dans les Paramètres.

### Tuto des boutons sur chaque fenêtre (décision du 20/11/2026, version A « pas à pas »)
- La **première fois** qu'on ouvre une fenêtre sur ce téléphone, l'écran s'assombrit sauf un bouton, entouré d'orange ; une bulle explique à quoi il sert, avec « Suivant » (« Terminé » à la fin) et « Passer ». Compteur « 2 / 7 ».
- Fenêtres : Semaine (vue verticale), fiche du jour, Ma feuille, Choisir une semaine, Paramètres, Mon compte. Attend que le tuto d'installation soit fermé et qu'aucune autre fenêtre ne soit ouverte par-dessus.
- Paramètres > « Revoir les explications des boutons » : les réaffiche toutes.

### Tuto d'installation au premier lancement (maquette : écran 8)
- **Fait le 20/11/2026** : fenêtre centrée (`src/composants/Tuto.jsx`), bouton « Installer ClockUp » direct sur Android quand Chrome le propose, « J'ai compris » (revient au prochain lancement) / « Ne plus afficher » (mémorisé sur ce téléphone). « Revoir le tuto d'installation » en bas des Paramètres.
- À la première ouverture, une fenêtre « Installe ClockUp sur ton téléphone » explique en quelques étapes comment installer l'appli :
  - **iPhone (Safari)** : ouvrir dans Safari, bouton Partager, « Sur l'écran d'accueil », ouvrir depuis l'icône.
  - **Android (Chrome)** : bouton « Installer » direct si le navigateur le propose, sinon menu ⋮ puis « Installer l'application ».
- Onglets iPhone / Android, présélectionnés automatiquement selon le téléphone détecté.
- Le tuto parle **uniquement de l'installation** (pas de rappel sur la rotation de l'écran).
- Il ne s'affiche pas si l'appli est déjà ouverte depuis l'icône installée.
- Boutons « J'ai compris » et « Ne plus afficher ».

## 1. Utilisateurs et accès
- Pas de création de compte avec e-mail : **prénom + nom + code à 4 chiffres** choisi par l'utilisateur.
- Prénom et nom sont saisis dans **deux cases séparées** (décision du 18/11/2026, pour éviter les homonymes). Le couple prénom + nom doit être unique (sinon, ajouter un 2e prénom).
- Le **nom complet** (« Nathaniel Bernard ») est affiché partout : appli, feuilles, nom des fichiers PDF.
- Chacun gère uniquement sa propre feuille.
- **Pas de compte chef ni de notion de société** pour le moment.
- **Rester connecté** : une fois le code entré, l'appli s'ouvre directement les fois suivantes sur ce téléphone, jusqu'à une déconnexion volontaire.

### Connexion (maquette : écran 9)
- Logo texte « ClockUp » en haut (à associer à l'icône B).
- Cases « Prénom » et « Nom » côte à côte, 4 points pour le code, **pavé numérique** à gros boutons.
- Liens « Code oublié ? » et « Nouveau ? Créer mon profil ».

### Créer mon profil (maquette : écran 10)
- Prénom et nom, dans deux cases.
- Code à 4 chiffres en 4 cases, demandé 2 fois pour confirmer.
- Question secrète (liste au choix) + réponse.
- Message rassurant : code et réponse chiffrés, feuilles visibles seulement par l'utilisateur.

### Protection du code
- **Après 5 codes erronés**, la connexion à ce nom est bloquée pendant **5 minutes**.

### Code oublié
- Lien « Code oublié ? » : si la réponse à la question secrète est bonne, l'utilisateur choisit un nouveau code.
- En dernier recours, l'administrateur (moi) peut réinitialiser le code depuis la console Firebase (il ne peut pas le lire, seulement le remplacer).

### Sécurité (validé)
- Le code à 4 chiffres et la réponse secrète **ne sont jamais stockés en clair** : ils sont enregistrés sous forme chiffrée (hachage avec sel).
- **Règles de sécurité Firestore** : chaque utilisateur ne peut lire et écrire que ses propres données. Impossible de consulter les feuilles d'un autre, même en connaissant son nom.
- Le blocage après 5 erreurs est vérifié côté serveur, pas seulement dans l'appli.

## 2. Stockage
- Saisie possible **hors ligne** sur le téléphone.
- Synchronisation automatique sur **Firestore** dès que le réseau revient (persistance hors ligne native).
- Sur un nouveau téléphone, on se reconnecte avec le nom et le code et on retrouve toutes ses feuilles.
- Pas d'indicateur de synchronisation à l'écran.

### Préparé pour une évolution « société »
L'appli reste personnelle, mais la structure des données est pensée pour ajouter plus tard des sociétés **sans rien casser** :
- Les données sont rangées sous un identifiant de société par défaut (par exemple `societes/perso/utilisateurs/...`).
- Les réglages sont séparés en deux niveaux : **valeurs par défaut** (futur niveau société) et **réglages de l'utilisateur**, qui ont la priorité.
- Rien de tout cela n'apparaît à l'écran pour le moment.

## 3. Horaires habituels (pré-remplissage, par défaut)
| Jour | Matin | Après-midi | Total |
|---|---|---|---|
| Lundi à jeudi | 8h30 – 12h30 | 13h15 – 18h00 | 8h45 |
| Vendredi | 8h30 – 12h30 | — | 4h00 |
| Samedi, dimanche | — | — | 0 |
| **Semaine** | | | **39h00** |

Ces horaires sont modifiables dans les Paramètres (voir section 9).

## 4. Navigation
- **Ouverture de l'appli : toujours sur la semaine actuelle.**
  - À chaque lancement, l'écran Semaine affiche la **semaine en cours** (celle qui contient le jour d'aujourd'hui), jamais la dernière semaine consultée.
  - Même chose quand on revient dans l'appli après l'avoir laissée en arrière-plan **un autre jour** : elle se recale sur la semaine actuelle.
  - Si l'on revient le même jour (par exemple après un appel), l'appli reste sur la semaine qu'on était en train de consulter.
- **Sélecteur de semaine** : flèches précédente/suivante de part et d'autre du titre « Semaine N ».
- **Balayage vers la droite = retour** (décision du 20/11/2026) : sur toutes les pages avec un bouton retour (Ma feuille, Paramètres, Créer mon profil, Code oublié), glisser le doigt vers la droite revient à la page précédente. Sur l'écran Semaine, le balayage change de semaine.
- **Balayage** (décision du 19/11/2026) : sur l'écran Semaine, glisser le doigt vers la gauche affiche la semaine suivante, vers la droite la semaine précédente (vertical et horizontal), avec un petit glissement de l'écran.
- **Choisir une semaine directement** (maquette : écran 16) :
  - un appui sur le **titre « Semaine N »** (avec une petite flèche ▾ pour montrer qu'il est cliquable) ouvre une **fenêtre pop-up** ;
  - en haut, des **bulles pour choisir l'année** (par exemple 2025 · 2026 · 2027) ; l'année de la semaine affichée est présélectionnée ;
  - dessous, la **liste de toutes les semaines de l'année** (52 ou 53), en grille de **3 cases** par ligne ;
  - chaque case affiche **« S46 · 2026 »** en gros et les **jours concernés en plus petit** (« 9 – 15 nov. ») ;
  - repères dans les cases : la **semaine affichée** en foncé, la **semaine en cours** entourée d'orange avec la mention « EN COURS », les **semaines rendues** avec une petite coche verte ;
  - à l'ouverture, la liste défile automatiquement jusqu'à la semaine affichée ;
  - un appui sur une case ferme la fenêtre et affiche cette semaine ; une croix permet de fermer sans changer.
- Deux affichages de la semaine :
  - **vertical** (maquette : écran 1) : les jours empilés les uns sous les autres ;
  - **horizontal** (maquette : écran 12) : 7 colonnes côte à côte, avec la barre des totaux en bas.
- **Bascule automatique selon l'orientation** (réglage « Auto », par défaut) :
  - téléphone **debout** → affichage **vertical** ;
  - téléphone **tourné** → affichage **horizontal**, instantanément, sur la même semaine.
  - En revenant à la verticale, on retrouve l'affichage vertical. La semaine affichée ne change pas.
  - Si une fenêtre de saisie est ouverte au moment où on tourne le téléphone, elle reste ouverte et rien n'est perdu.
  - Ça ne marche que si le verrouillage de la rotation du téléphone est désactivé. **Aucun rappel n'est affiché dans l'appli à ce sujet.**
- Le réglage peut aussi forcer **toujours vertical** ou **toujours horizontal** (Paramètres > Affichage).
- Un jour non rempli n'affiche pas d'horaire : il garde **les mêmes séparateurs** que les autres jours et, dans la zone des créneaux, trois bulles grises (décisions du 19/11/2026) :
  - zone des créneaux : **« Ajouter horaire »** → fenêtre centrée qui s'ouvre avec **un seul créneau à 00:00 – 00:00** (Départ / Fin, sans libellé) et un bouton « + Ajouter un 2e créneau » ; Valider n'est possible que lorsque chaque créneau est réglé (fin ≠ départ) ; réglage au cadran ou aux roulettes ; à la validation, le jour est enregistré avec ces créneaux ;
  - zone du milieu : **« Détails »** → ouvre la fiche complète du jour ;
  - zone de droite : **« Auto »** → remplit le jour d'un coup avec ses horaires habituels (repas et prime à 0) ; absent les jours sans horaires habituels (samedi, dimanche).
- **Aucune mention des heures « de la veille »** n'apparaît dans l'appli ni sur la feuille RH (décision du 19/11/2026) ; le calcul à minuit (section 6) reste inchangé.
- Carte du jour (vue verticale, décisions du 18/11/2026) : 3 zones (créneaux 42 % | pastilles 40 % | total 18 %). Pastilles en **petit bandeau de couleur collé juste sous le bord haut** (un segment par pastille présente, valeurs dessous) ; la note du jour en bas du bloc. Avec 5 pastilles, celle des heures « de la veille » (après minuit) n'est pas affichée. La note du jour est sous la grille.
- Sur l'écran Semaine, les créneaux s'affichent **sans le zéro devant l'heure** (« 8:30–12:30 »), en étiquette grise bien nette (décision du 18/11/2026). La saisie reste en 24 h (00 à 23).
- Chaque jour rempli affiche ses créneaux, son total, ses repas et primes, et sa **note du jour** s'il y en a une (une ligne, en italique).
- Les **jours fériés** sont détectés automatiquement selon le régime choisi dans les Paramètres. Ils s'affichent avec une couleur légèrement différente et la mention « Férié ».
- Quand une durée est affichée pour un jour **non travaillé** (férié non travaillé, congé payé, maladie), la mention **« Noté pour comptage »** est écrite sous la durée.
- Bouton **« Semaine normale »** : un appui remplit tous les jours vides de la semaine avec les horaires habituels (repas et primes à 0). Les jours déjà saisis ne sont pas touchés. Il ne reste qu'à corriger les exceptions.
  - **Confirmation** (décision du 19/11/2026) : une fenêtre centrée liste les jours qui vont être remplis et leurs horaires, avec « Annuler » / « Remplir ». S'il n'y a aucun jour vide à remplir, un simple message le dit.
- Accès au **menu Paramètres** et à la fenêtre **Mon compte** depuis l'écran principal.

## 5. Saisie d'un jour (fenêtre pop-up)
Un clic sur le jour ouvre une fenêtre **pré-remplie** :
- **Type de jour** : Travaillé (par défaut) / Congé payé / Maladie.
- **Jusqu'à 3 créneaux** début/fin, pré-remplis avec les horaires habituels. Les créneaux qui passent minuit sont gérés (voir section 6).
- ~~Chantier~~ : **supprimé le 20/11/2026** (redondant avec « Info »).
- **Repas (panier)** : compteur, à 0 par défaut.
- **Prime de déplacement** : **case à cocher** (une prime par jour au plus), décochée par défaut (décision du 18/11/2026). Le total de la semaine compte le nombre de jours avec prime.
- **Note du jour** (facultative) :
  - **une seule ligne**, limitée à **50 caractères** (décision du 18/11/2026, au lieu de 30) : la saisie est bloquée au-delà ;
  - un compteur « 19 / 50 » s'affiche à côté du champ ;
  - la note apparaît sur l'affichage de la semaine et sur la feuille imprimée.

On corrige seulement ce qui change, puis on valide.

- Chaque créneau a une **poubelle** pour le retirer. Un jour sans créneau, ni repas, ni prime, ni note redevient vide une fois validé (pas de bouton « Effacer la journée », décision du 18/11/2026).
- Tout se fait dans la fiche du jour, rien sur l'écran Semaine.

- **Fiche du jour (refaite le 19/11/2026)** : même allure que la fenêtre « Ajouter un horaire » — fond blanc, **aucune case autour des éléments** ; de haut en bas : la **date en petit** (avec « Férié … » le cas échéant), le choix Travaillé / Congé payé / Maladie, les **cases Départ / Fin** des créneaux (00:00 – 00:00 pour un jour vide), le bouton « + Ajouter un horaire », les tuiles **Repas** et **Prime de déplacement**, puis **« Info »** (ex-« Note du jour »), et Annuler / Valider. Toucher une heure ouvre la fenêtre des horaires (tous les créneaux, 3 au plus). Plus de pré-remplissage avec les horaires habituels (bouton « Auto » sur la semaine). Les fenêtres n'ont plus de titre, seulement la date en petit.

### Choix d'une heure
- Un appui sur une heure (début ou fin) ouvre, selon le réglage **Paramètres > Affichage > Choix de l'heure** (décision du 18/11/2026) :
  - **Horloge** (par défaut) : cadran rond façon Android, en 24 h (anneau extérieur 1-12, anneau intérieur 13-23 et 00). On touche ou fait glisser sur l'heure, puis le cadran passe aux minutes ;
  - **Roulettes** : sélecteur à roulettes comme le réveil de l'iPhone, une roulette pour les heures, une pour les minutes.
- Au moment où l'on choisit une option dans les Paramètres, elle s'ouvre pour un **essai** (rien n'est enregistré à part le choix).
- Enchaînement : le choix de l'**heure de départ** (titre « Heure de départ ») ouvre directement, une fois validé, celui de l'**heure de fin**. « + Ajouter un créneau » ouvre directement le choix du départ, puis de la fin.
- Heures en format **24 h**, de 00 à 23.
- Minutes par **pas de 5 min** : 00, 05, 10… 55.
- La roulette s'ouvre positionnée sur l'heure actuelle du créneau. On ne tape jamais de chiffres au clavier.
- Boutons « Valider » et « Annuler ».

### Contrôle de saisie
À la validation, l'appli affiche un message d'alerte si :
- un créneau finit avant de commencer (sauf passage de minuit volontaire, à confirmer) ;
- deux créneaux se chevauchent (par exemple, la fin du matin après le début de l'après-midi).

Ces messages sont des alertes, pas des blocages : l'utilisateur peut corriger ou confirmer.

## 6. Règles de calcul

### Principe général
- Le **total de la semaine** sert au calcul des **HS 25 % / 50 %** et de la **récup**.
- **Deux compteurs à part** s'ajoutent sans modifier le total : les **heures de nuit** et les **heures dimanche/férié** (majoration 100 %). Ce sont des majorations supplémentaires.

### Travail à cheval sur minuit (validé)
- Un créneau qui passe minuit est **coupé à minuit** : chaque partie compte pour **son vrai jour calendaire**.
- **Exemple** : dimanche 22h → lundi 2h = **2 h le dimanche** (à 100 %, et 2 h de nuit) + **2 h le lundi** (heures normales, et 2 h de nuit).
- Même règle pour un jour férié : seules les heures faites pendant le jour férié comptent à 100 %.
- Conséquence : un créneau du dimanche soir qui finit le lundi répartit ses heures sur **deux semaines** (le dimanche dans la semaine N, le lundi dans la semaine N+1).
- Saisie : le créneau est saisi en une fois sur le jour de début ; l'appli fait elle-même la répartition.
- **Affichage (décision du 19/11/2026)** : à l'enregistrement, un créneau qui dépasse minuit est **coupé en deux** pour être lisible : le jour garde « 22:00 – 00:00 » et un créneau « 00:00 – 02:00 » est **ajouté au lendemain** (même s'il est dans la semaine suivante), en plus de ses horaires. Le calcul ne change pas. Pas de découpage si le lendemain est en congé / maladie ou a déjà 3 créneaux. Une fin à 00:00 signifie « jusqu'à minuit ».

### Total d'heures de la semaine
Somme de :
- les heures réellement travaillées du lundi au dimanche, **sauf les jours fériés en semaine** ;
- les **heures habituelles** des jours fériés en semaine (travaillés ou non), des congés payés et des jours de maladie.

### Jours particuliers
| Cas | Total semaine (→ HS 25/50 %) | Compteur Dim. & Férié |
|---|---|---|
| Férié non travaillé (lundi à vendredi) | + heures habituelles du jour | — |
| Férié travaillé (lundi à vendredi) | + heures habituelles du jour | + heures réellement faites |
| Férié non travaillé tombant un samedi ou un dimanche | rien | — |
| Férié travaillé tombant un samedi ou un dimanche | + heures faites | + heures faites |
| Dimanche travaillé | + heures faites | + heures faites |
| Dimanche férié travaillé | + heures faites | + heures faites (une seule fois) |
| Congé payé / Maladie | + heures habituelles du jour | — |

**Exemple** : le lundi de Pâques travaillé de 8h30 à 12h30 compte 8h45 dans le total de la semaine et 4h dans le compteur Dim. & Férié.

### Heures supplémentaires (calcul par semaine)
- Base : **39 h** (durée du contrat), réglable dans les Paramètres.
- Règle du Code du travail (décision du 18/11/2026) : de 0 à 35 h = pas de majoration, **de 35 h à 43 h = HS 25 %**, **au-delà de 43 h = HS 50 %**.
- On ne compte que les heures **au-delà du contrat** (non structurelles) : pour un contrat de 39 h, les 4 h de 35 h à 39 h sont structurelles (déjà payées) et ne sont pas affichées → HS 25 % de la 40e à la 43e heure, HS 50 % à partir de la 44e.
- Contrat de 35 h : HS 25 % de 35 h à 43 h (8 h maximum), HS 50 % au-delà.
- **Contrat de moins de 35 h** (ex. 20 h) : les heures entre le contrat et 35 h vont dans un compteur **« Heures complémentaires »** (sans majoration), affiché seulement dans ce cas ; puis HS 25 % et HS 50 % comme ci-dessus.
- Dans les jours, une seule ligne d'heures. Le découpage 25 % / 50 % apparaît seulement dans les totaux de la semaine et de la période.
- Le total de la période additionne les découpages de chaque semaine. On ne recalcule pas sur le cumul.
- Pas de suivi de contingent annuel d'heures sup.

### Heures de nuit
- **Compteur à part** : majoration supplémentaire sur des heures travaillées (normales ou HS). Il ne modifie ni le total de la semaine ni le calcul des HS.
- Plage par défaut : **21h – 6h** (plage légale par défaut, article L3122-2 du Code du travail). Elle est réglable dans les Paramètres.

### Récup
- Si le total de la semaine est **inférieur à la base** (39 h), la différence est comptée en récup (exemple : 35 h faites = 4 h de récup).
- La récup n'est calculée **qu'une fois la semaine terminée** (après le dimanche). Pour la semaine en cours, on affiche « en cours ».
- Les fériés en semaine, les congés payés et les jours de maladie comptent leurs heures habituelles, donc ils ne génèrent pas de récup.
- Le compteur sert seulement à l'information : récup prise sur la semaine et sur la période.
- **Semaine entièrement vide** (aucun jour saisi, même pas un congé ou une note) : **pas de récup** (décision du 20/11/2026). Un seul jour saisi suffit pour que la récup soit comptée.
- **Jamais de récup dans les totaux annuels** (décision du 20/11/2026) : Mon compte > Totaux de l'année, partie « Année » du récapitulatif (tableau et « Total année »), bilan de l'export de l'année. Les semaines vides d'avant l'utilisation de l'appli comptaient chacune 39 h de récup, ce qui donnait un total faux.

### Semaines à cheval sur deux années (validé)
- Une semaine qui chevauche le 31 décembre (par exemple du 28 décembre au 3 janvier) est rattachée à **l'année de son jeudi**, comme le numéro de semaine officiel (ISO).
- Elle compte **entièrement** dans le bilan de cette année-là, jamais en double, jamais oubliée.
- Une année compte donc 52 ou 53 semaines (2026 en compte 53 : du lundi 29 décembre 2025 au dimanche 3 janvier 2027).

## 7. Totaux affichés
**Par semaine et par période exportée :**
- Heures complémentaires (seulement pour un contrat de moins de 35 h)
- HS 25 %
- HS 50 %
- Heures dimanche & férié (100 %)
- Heures de nuit
- Récup
- Repas (paniers)
- Primes de déplacement

Pas de total d'heures travaillées sur la période : le salaire de base est toujours le même. Les feuilles sont rendues vers le 22, avec 4 ou 5 semaines selon le cas.

## 8. Export et impression

### Écran d'export (maquette : écran 4)
**Décisions du 20/11/2026 (priment sur le détail ci-dessous)** :
- Plus d'interrupteur « Ajouter la page récapitulatif ». Le bouton **« Afficher »** ouvre un choix en **3 boutons** : « Feuille d'heures », « Récapitulatif », « Les deux ».
- **Semaines rendues gérées dans la liste** : à droite de chaque semaine, un bouton **gris avec une petite croix rouge** (« À rendre ») ou **vert avec une coche** (avec le **mois de paie en 3 lettres**, ex. « NOV »). Un appui sur le gris ouvre une petite fenêtre centrée **« Rendue pour quel mois de paie ? »** (3 bulles : mois proposé, mois d'avant, mois d'après ; Annuler / Valider) ; un appui sur le vert ouvre une fenêtre « Annuler le rendu ? » (décision du 20/11/2026).
- **Mois proposé** : feuilles rendues vers le 22, donc une semaine qui finit au plus tard le 22 va dans le mois de son dimanche, sinon dans le mois suivant (ex. S47, finie le 22/11 → novembre ; S48, finie le 29/11 → décembre).
- **Plus de question « Marquer ces semaines comme rendues ? »** après l'affichage.
- Les semaines rendues pour un même mois de paie forment une même feuille (une ligne dans la partie « Année » du récapitulatif, libellée avec ce mois). Données : `…/rendues/{2026-43} = { mois: '2026-11', rendueLe }`.

- Bouton **« Ma feuille »** (nom choisi le 19/11/2026, ex-« Exporter / Imprimer ») depuis la semaine, puis on coche les semaines voulues.
- Interrupteur **« Ajouter la page récapitulatif »** (activé par défaut) : ajoute la page 2 au PDF.
- **Un seul bouton « Afficher »** avec un logo œil (décision du 19/11/2026, remplace « Imprimer » et « Envoyer ») : il ouvre la feuille PDF dans la visionneuse du téléphone, d'où l'on peut l'imprimer, l'enregistrer ou l'envoyer. Ensuite, l'appli demande « Marquer ces semaines comme rendues ? ».
- *(Ancienne version, remplacée)* - Deux boutons en bas :
  - **« Imprimer »** : ouvre l'impression du téléphone (ou l'enregistrement en PDF) ;
  - **« Envoyer »** : ouvre le **menu de partage du téléphone** avec le PDF déjà joint.

### Envoi par mail (validé : option 1, menu de partage)
- Le bouton « Envoyer » génère le PDF puis ouvre le menu de partage natif (Web Share API avec fichier).
- L'utilisateur choisit **Mail, Gmail, Outlook**, ou aussi WhatsApp, SMS, Fichiers…
- Le PDF est **déjà en pièce jointe** ; le mail part de **l'adresse de l'utilisateur**.
- L'appli ne remplit pas le destinataire : l'utilisateur le choisit (le téléphone le propose après le premier envoi).
- Nom du fichier PDF clair, par exemple : `ClockUp_Nathaniel-Bernard_S43-S47_2026.pdf`.
- Si le téléphone ne permet pas le partage de fichier (rare, vieux navigateur), l'appli propose de **télécharger le PDF** à la place.
- Pas d'envoi automatique depuis un serveur (option 2 écartée).

### Page 1 — Feuille de période (à rendre aux RH) — NOUVEAU VISUEL (décision du 19/11/2026)
**Ce visuel remplace entièrement l'ancien (colonnes de cartes, décisions du 18/11/2026 sur les cartes du jour, pastilles, mode compact).**
Modèle exact à reproduire : `maquette/feuille_rh_modele.pdf` (exemple de 5 semaines sur 2 pages, **version du 20/11/2026**) et son code source `maquette/feuille_rh_modele.html` (généré par `maquette/feuille_rh_generateur.py`, qui lit `maquette/exemple_donnees.py`). Mesures en mm, A4 paysage.

**Mise en page**
- **A4 paysage**, **4 semaines par page**, empilées de haut en bas, séparées par un petit espace (3 mm).
- **Période de 5 semaines** : page 1 = les 4 premières semaines, page 2 = la 5e semaine, **à exactement la même taille**, en haut de la page. Même en-tête sur chaque page, numérotée « Page 1 / 2 », « Page 2 / 2 ». Une période de 4 semaines ou moins tient sur 1 page (les semaines gardent toujours la même taille, elles ne s'étirent pas).
- En-tête de page : logo et nom de l'entreprise (si renseignés), « Feuille d'heures — Prénom Nom », à droite la période (« Semaines 43 à 47 · du … au … ») et « Page x / y · exportée le … ».
- Pas de légende, pas de pied de page, pas de case signature, **pas de total de la période** (il est sur la page 2 récapitulatif).

**Bloc d'une semaine : tableau inspiré de l'Excel d'origine**
- Cadre bleu nuit (#0E2841) aux coins arrondis autour de chaque semaine.
- **Colonne de gauche (16 mm)** : fond gris #E8E8E8, « SEMAINE » en petit, **numéro de semaine en noir, gras, 18 pt**, dates de la semaine en dessous. **Aucun nom de ligne** (pas de « Horaires », « Total heures », etc.) et **pas le nom de l'utilisateur** dans le tableau.
- **7 colonnes de jours de même largeur**, Lundi → Dimanche. En-tête : nom du jour en gras + date (« Lundi 26/10 »). Le dimanche s'écrit **« Dimanche »** (pas « Dim./Férié »). Fond des en-têtes : **deux verts clairs qui alternent** (#EDF8E8 et #D6F0CC).
- **Pas de ligne « Déb. / Fin »**.
- Lignes de chaque jour, de haut en bas (sans libellé) :
  1. **3 lignes d'horaires** : début à gauche, fin à droite (format 08:30) ;
  2. **total du jour** en gras, centré (fond blanc, pas de couleur) ;
  3. **une case coupée en 3** : à gauche « 1 repas », au milieu « 1 dép. » (prime de déplacement), à droite « 2 nuit » / « 2,5 nuit » (heures de nuit). Une sous-case reste vide s'il n'y a rien ;
  4. **la note du jour** (sur 2 lignes au plus, en italique, petite taille).
- **Tout le texte des jours est en noir.**
- **Jour férié** : seule la zone des 3 lignes d'horaires est colorée en **bleu clair (#DCE8F7)**, avec « Férié · Toussaint » écrit dedans (en noir, italique). Un **dimanche non férié n'est jamais coloré**, même travaillé.
- **Congé payé / maladie** : seule la zone des horaires est en **gris (#E8E8E8)**, avec « Congé payé » (ou « Maladie ») écrit dedans. Le reste de la colonne reste blanc.
- Traits : fins et gris clair à l'intérieur, plus marqués (#9AA1A9) entre les jours et sous la zone des horaires. Les cases « Férié » et « Congé payé » ont les mêmes traits que les autres jours (bug de trait corrigé).

**Bloc « Total » de la semaine (à droite du tableau, plus petit que lui, aligné en haut) — couleurs revues le 20/11/2026**
- **Aligné sur le haut** du tableau de la semaine (plus centré en hauteur).
- **Bleu léger** : bandeau titre bleu clair (**#DCE7F3**) « Total » + total des heures en noir, gras (« 45 h ») ; détail en dessous sur fond bleu très pâle, presque blanc (**#F5F9FD**) ; bordure gris foncé (#4B5058). *(Remplace le gris et blanc du 19/11.)*
- Détail sur 2 colonnes : HS 25 %, HS 50 %, Nuit, Dim./Férié | Repas, Prime dép., Récup.
- Valeurs à 0 en gris clair, valeurs acquises en gras.

**Un jour sur deux en gris clair (décision du 20/11/2026)**
- Pour mieux séparer les jours : **mardi, jeudi et samedi** ont un fond **gris très clair (#F3F3F3)** sur toute la hauteur de la colonne (horaires, total du jour, case repas/dép./nuit, note). Lundi, mercredi, vendredi et dimanche restent blancs.
- Les zones « Férié » (bleu clair) et « Congé payé / Maladie » (gris #E8E8E8) gardent leur couleur par-dessus.
- Le reste du tableau reste blanc : seuls les blocs Total à droite sont colorés (en bleu).

**Écriture des heures (décision du 19/11/2026)**
- Toutes les durées sont écrites **en heures décimales** : 8h45 → **8,75** ; 1h30 → **1,5** ; 10h45 → **10,75**.
- **Pas de zéros inutiles** : 4,00 → **4** ; 45,00 h → **45 h** ; 2,50 → **2,5**.
- **Seuls les horaires** (début / fin des créneaux) restent écrits en heures : 08:30, 13:15…

### Page 2 — Récapitulatif (pour vérifier la fiche de paie, pas destiné aux RH) — NOUVEAU VISUEL (décision du 20/11/2026) (maquette : écran 6)
**Ce visuel remplace entièrement l'ancien (7 grandes cases + tableau + case « Vérifié sur fiche de paie »).**
Modèle exact à reproduire : `maquette/recap_modele.pdf` et son code source `maquette/recap_modele.html` (généré par `maquette/recap_generateur.py`). Même style que la page 1 (feuille d'heures).

**Mise en page**
- **1 seule page A4 paysage.**
- En-tête comme la page 1 : logo et nom de l'entreprise (si renseignés), « Récapitulatif — Prénom Nom », à droite la période (« Semaines 43 à 47 · du … au … ») et « Récapitulatif · exporté le … ».
- **Aucune mention « Vérifié sur fiche de paie »** sur la feuille (ni case, ni date, ni « Écart constaté »). Le suivi « Vérifiée / À vérifier » reste dans l'appli (Mon compte > Périodes rendues).
- **Aucun nombre d'heures effectuées** : ni colonne « Total », ni total d'heures dans les blocs.
- Deux parties l'une sous l'autre. Dans chaque partie : **tableau à gauche** (largeur 200 mm) et **bloc Total bleu à droite**, **alignés en haut**.

**Partie 1 — « Période rendue » (semaines 43 à 47)**
- Tableau : une ligne par semaine de la période. Colonnes : Semaine (« Semaine 43 ») | Dates (« 19 – 25 oct. ») | HS 25 % | HS 50 % | Nuit | Dim. / Férié | Récup | Repas | Prime dép.
- **Pas de ligne « Total période »** dans le tableau : le total est dans le bloc à droite.
- Bloc à droite **« Total période · semaines 43 à 47 »** : les 7 compteurs sur 2 colonnes (HS 25 %, HS 50 %, Nuit, Dim. / Férié | Repas, Prime dép., Récup).

**Partie 2 — « Année 2026 · de la semaine 1 à la semaine 47 (dernière semaine rendue) »**
- Tableau : **une ligne par feuille rendue** (même découpage que les exports), pour pouvoir retrouver chaque feuille papier. Colonnes : **Mois de paie** (« Novembre ») | Semaines (« S43 à S47 ») | Du … au (« 19/10 – 22/11 ») | les 7 compteurs.
  - Mois de paie = le mois du **dernier jour** de la période (S43 à S47, finie le 22/11 → Novembre).
  - Les lignes viennent des semaines rendues, regroupées par mois de paie choisi (`…/rendues`). La période en cours d'export compte comme la dernière ligne, même si elle n'est pas encore marquée comme rendue.
  - Des semaines de l'année qui n'appartiennent à aucune période rendue sont regroupées dans une ligne « Non rendues » (à sa place dans l'ordre des semaines).
  - La ligne de la période en cours donne donc les mêmes chiffres que le bloc « Total période » du haut.
- **Pas de ligne « Total 2026 »** dans le tableau.
- Bloc à droite **« Total année 2026 · semaines 1 à 47 »** : les 7 compteurs, du 1er jour de la semaine 1 à la dernière semaine de la période exportée.
- Petite note sous le tableau : « Une ligne = une feuille rendue (même découpage que l'export). »

**Style (identique à la page 1)**
- Tableaux : cadre bleu nuit (#0E2841) arrondi, en-têtes en **deux verts qui alternent** (#EDF8E8 / #D6F0CC), colonne de gauche grise (#E8E8E8, texte gras), fond **blanc** avec **une ligne sur deux en gris très clair (#F3F3F3)**.
- Blocs Total : **titre bleu clair #DCE7F3**, dessous **bleu très pâle #F5F9FD**, bordure #4B5058.
- Heures en décimal sans zéros inutiles ; valeurs à 0 en gris clair (#A3A7AE), valeurs acquises en gras. Pas de couleur particulière pour les HS.

**Dans l'appli**
- Ce récapitulatif est aussi consultable dans l'appli (Mon compte > Périodes rendues > « Voir le récapitulatif »).
- Conseil : pour envoyer aux RH, désactiver « Ajouter la page récapitulatif » afin que le PDF ne contienne que la page 1.

### Après l'export
- Impression, enregistrement en PDF ou envoi, pour que chacun garde ses feuilles. On peut n'imprimer que la page 1 pour les RH.
- Après une impression **ou un envoi**, l'appli demande : **« Marquer ces semaines comme rendues ? »**. Seulement si on répond oui, les semaines affichent le **logo « Rendue »** et la période est enregistrée dans l'historique de Mon compte. Une impression ou un envoi annulé ne marque donc rien.
- Une semaine rendue reste modifiable, après un **message de confirmation**.
- Modifier une semaine d'une période déjà « Vérifiée » **ne change pas** son statut : il reste « Vérifiée » (décision validée).
- Les documents imprimés et les PDF sont toujours sur fond blanc.

### Export de l'année (PDF) (maquette : écrans 14 et 15)
- Bouton **« Exporter l'année »** (dans Mon compte) : on choisit **l'année en cours** ou **une année passée**.
- **Fait le 20/11/2026** : fenêtre centrée avec 3 bulles (année en cours et les 2 précédentes) et un bouton « Afficher » (œil, « Chargement… » tant que les jours ne sont pas lus). Année en cours : semaines 1 à la semaine actuelle ; année passée : toutes ses semaines. Le bilan a une ligne par mois de paie (semaines rendues) et des lignes « Non rendues ». Le nombre de jours de congés / maladie viendra avec le réglage correspondant (étape 4).
- Génère **un seul fichier PDF**, A4 paysage, par exemple `ClockUp_Nathaniel-Bernard_Annee-2026.pdf` :
  - **pages 1 à N** : toutes les semaines de l'année, **4 semaines par page**, avec exactement la même mise en page que la nouvelle feuille RH (page 1, visuel du 19/11/2026). Une année de 53 semaines donne 14 pages de semaines (la dernière en a 1) ;
  - **dernière page : bilan annuel**.
- **Page de bilan annuel** (mise à jour du 20/11/2026 : **même style que la partie 2 du récapitulatif**) :
  - même en-tête (nom, logo et nom de l'entreprise, « Semaines 1 à 53 » avec les dates, « Page 15 / 15 », date d'export) ;
  - à gauche, le tableau **une ligne par feuille rendue** (Mois de paie | Semaines | Du … au | HS 25 %, HS 50 %, Nuit, Dim. / Férié, Repas, Prime dép. — **pas de récup**), une ligne sur deux en gris très clair, **sans ligne Total** ; les semaines pas encore rendues sont regroupées dans une ligne « Non rendues » ;
  - à droite, aligné en haut, le bloc bleu **« Total année 2026 »** (6 compteurs, sans récup ni total d'heures) ;
  - si le réglage est activé : nombre de jours de congés payés et de maladie sous le bloc Total année ;
  - aucune mention « Vérifié sur fiche de paie ».
- Même choix **Imprimer / Envoyer** que pour la feuille de période.
- Cet export ne marque aucune semaine comme rendue.

### Export des données (Excel / CSV)
- **Abandonné** (décision du 20/11/2026) : le PDF suffit.

## 9. Menu Paramètres (maquette : écran 11)
**Fait le 20/11/2026 (étape 4)** : horaires habituels (une ligne par jour, appui → fenêtre des horaires, 3 créneaux au plus, poubelle = jour de repos), base hebdomadaire (− / + par demi-heure), heures de nuit (fenêtre Début / Fin + « Rétablir le réglage légal »), fériés, affichage de la semaine, choix de l'heure, affichage des heures, congés et maladie dans le bilan, nom et logo de l'entreprise. Les 3 rubriques (Horaires et calculs, Affichage, Entreprise) sont **des lignes qui se déroulent** au toucher (une seule ouverte à la fois, résumé des réglages sur la ligne fermée). Notifications et tuto : voir étape 5. **Pas de thème sombre** (abandonné le 20/11/2026).


### Horaires et calculs
- **Horaires habituels** : jour par jour, jusqu'à 3 créneaux, avec les mêmes roulettes que la saisie.
- **Base hebdomadaire** : 39 h par défaut (boutons − / +).
- **Plage des heures de nuit** : début et fin, avec les roulettes. Par défaut 21h – 6h (réglage légal). Bouton « Rétablir le réglage légal ».
- **Jours fériés** : régime national (par défaut) ou Alsace-Moselle (+ Vendredi saint et 26 décembre).

### Affichage
- **Affichage des heures** (décision du 19/11/2026) : **Décimal (8,75)** par défaut dans toute l'appli (totaux du jour et de la semaine « 47 h », heures sup, nuit, dimanche/férié, récup, export) / Heures (8h45). Les horaires restent écrits 08:30. La page 1 de la feuille RH est toujours en décimal.
- **Choix de l'heure** : **Horloge** (par défaut, cadran façon Android) / Roulettes. Choisir une option l'ouvre pour un essai.
- **Affichage de la semaine** : **Auto** (par défaut : vertical quand le téléphone est debout, horizontal quand on le tourne) / Toujours vertical / Toujours horizontal.
- **Jours de congés et maladie dans le bilan annuel** : activé / désactivé (**désactivé par défaut**).

### Notifications
**Décision du 20/11/2026 (sans serveur, formule gratuite)** : pas de vraies notifications envoyées par un serveur. À la place :
- rubrique **« Rappels »** dans les Paramètres (ligne qui se déroule) : Rappel de saisie (activé par défaut, heure 18:30 réglable) et Feuille à rendre (activé par défaut, jour du mois réglable, le 20) ;
- bouton **« Ajouter à mon agenda »** : fichier agenda (.ics) avec 2 rappels répétés (les jours de travail habituels à l'heure choisie ; chaque mois le jour choisi, même heure). Ils sonnent même appli fermée, sur iPhone et Android, mais aussi les jours déjà saisis. Après un changement d'heure ou de jour, il faut les ajouter à nouveau et supprimer les anciens dans l'agenda ;
- **bandeau dans l'appli** (au-dessus de « Total semaine », croix pour le masquer) : « Rien de saisi » avec les jours de travail habituels vides des 7 derniers jours (aujourd'hui compris après l'heure du rappel, sans fériés ni jours de repos) — un appui ouvre le premier jour oublié ; « Feuille à rendre le 20 » du 17 au 20 si la dernière semaine terminée n'est pas rendue — un appui ouvre « Ma feuille ».
Ancienne version (remplacée) :
- **Rappel de saisie** : activé / désactivé. À l'activation, l'appli demande l'autorisation des notifications au téléphone.
  - **Heure du rappel** : réglable avec les roulettes, **18h30 par défaut**.
  - Le rappel n'est envoyé que les jours où rien n'a été saisi.
- **Rappel « feuille à rendre »** : activé / désactivé.
  - **Jour du mois** : réglable, **le 20 par défaut**. Heure : la même que le rappel de saisie.
  - Message : « Pense à exporter et rendre ta feuille ».
- Note technique : sur iPhone, les notifications ne fonctionnent que si l'appli est installée sur l'écran d'accueil (iOS 16.4 ou plus). L'envoi programmé passe par Firebase Cloud Messaging et une fonction planifiée côté serveur.

### Entreprise (optionnel, imprimée en en-tête de la feuille)
- **Nom de l'entreprise**.
- **Logo de l'entreprise** : choisi depuis la galerie ou pris en photo. Il est réduit automatiquement sur le téléphone (environ 300 px, image légère) avant d'être enregistré dans Firestore avec les réglages. Boutons « Choisir » et « Supprimer ».

### Divers
- **Revoir le tuto d'installation**.

## 10. Fenêtre Mon compte (maquette : écran 7)
**Fait le 20/11/2026 (étape 4)** : Totaux de l'année (+ jours de congés / maladie si le réglage est activé), **Périodes rendues** (une carte par mois de paie : semaines, dates, HS 25 %, HS 50 %, repas, primes ; badge « À vérifier » / « Vérifiée », case « Vérifié sur fiche de paie » enregistrée dans `…/verifications/{AAAA-MM}`, boutons « Voir le récapitulatif » et « Réimprimer »), Exporter l'année, **Changer mon code** (code actuel puis nouveau code 2 fois), **Changer ma question secrète** (nouvelle question + réponse, puis le code pour confirmer), Se déconnecter, Supprimer mon compte. La date de rendu n'est pas affichée sur les cartes.

**Décisions du 20/11/2026** : Mon compte propose déjà **« Totaux de l'année »** (année en cours, semaines 1 à la semaine actuelle : HS 25 %, HS 50 %, Dim./Férié, Nuit, Repas, Primes) et **« Supprimer mon compte »** (le code à 4 chiffres est demandé pour valider ; toutes les données sont effacées et le nom redevient libre).


### Bilan annuel
- Choix de l'année (en cours par défaut).
- Cumul de l'année : HS 25 %, HS 50 %, heures dimanche & férié, heures de nuit, repas, primes de déplacement (sans couleur particulière pour les HS).
- Si activé dans les Paramètres : **nombre de jours de congés payés et de maladie** de l'année.
- Sert à comparer avec le cumul annuel de la fiche de paie.
- Accès direct à **« Exporter l'année »**.

### Périodes rendues
- Liste des périodes marquées comme rendues (semaines concernées, dates, date de rendu, aperçu HS 25 %, HS 50 %, repas, primes).
- Badge **« À vérifier »** (orange, carte entourée d'orange) ou **« Vérifiée »** (vert). Compteur « N à vérifier » en haut de la liste.
- Case **« Vérifié sur fiche de paie »** à cocher.
- Boutons **« Voir le récapitulatif »** (page 2) et **« Réimprimer »**.

### Compte
- Changer le code à 4 chiffres.
- Changer la question secrète.
- Se déconnecter.

## 11. Bugs relevés dans l'Excel actuel (à ne pas reproduire)
- Semaine 2 : la prime de déplacement du samedi n'est pas comptée dans le total.
- Onglet semaine 6 : la date de départ est en 2025 au lieu de 2026.
- Les jours fériés doivent être ajoutés à la main (note de la colonne P).
- La ligne « Petit-déjeuner » n'a pas lieu d'être et est supprimée.

## 12. À définir plus tard
- Style : reprendre celui de mes deux autres applis (code ou CSS à fournir).
- Hébergement (même solution que les autres applis).
- Évolution possible : sociétés, compte chef, compteurs personnalisables (renommer, ajouter ou masquer des primes).
