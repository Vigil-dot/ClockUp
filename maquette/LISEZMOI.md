# Maquette ClockUp

Ces fichiers sont les écrans dessinés pendant la préparation du projet. Ils ont été faits dans l'outil de maquette de Claude : ils ne s'ouvrent pas seuls dans un navigateur (il leur manque le moteur d'affichage `support.js`), mais leur HTML et leurs styles sont lisibles et servent de **modèle visuel** pour coder l'appli.

Version en ligne (interactive) : https://claude.ai/artifact/A1hzqvTroGKgTNKCJA8kfR

| N° | Fichier | Écran |
|---|---|---|
| 1 | Main.dc.html | Semaine, affichage vertical |
| 2 | Saisie.dc.html | Saisie d'un jour (pop-up) |
| 3 | Roulettes.dc.html | Choix de l'heure à roulettes |
| 4 | Export.dc.html | Exporter / Imprimer / Envoyer |
| 5 | Feuille.dc.html | Feuille A4 paysage rendue aux RH (page 1) — **nouveau visuel du 19/11/2026**, voir aussi `feuille_rh_modele.pdf` |
| 6 | Recap.dc.html | Récapitulatif (page 2) — **ancien visuel, remplacé le 20/11/2026** : suivre `recap_modele.pdf` |
| 7 | MonCompte.dc.html | Mon compte (bilan annuel, périodes rendues) |
| 8 | Tuto.dc.html | Tuto d'installation |
| 9 | Connexion.dc.html | Connexion (pavé numérique) |
| 10 | Inscription.dc.html | Créer mon profil |
| 11 | Parametres.dc.html | Paramètres |
| 12 | SemaineH.dc.html | Semaine, affichage horizontal (téléphone tourné) |
| 13 | Logo.dc.html | 3 idées d'icône (la **B** est retenue) |
| 14 | AnneeApercu.dc.html | Export de l'année : structure du PDF |
| 15 | AnneeBilan.dc.html | Export de l'année : page de bilan annuel — **à aligner sur la partie « Année » de `recap_modele.pdf`** |
| 16 | ChoixSemaine.dc.html | Choisir une semaine (pop-up) |

Les fichiers 5, 6 et 15 contiennent dans leur script le calcul des totaux (heures sup, nuit, dimanche/férié, récup) appliqué à des semaines d'exemple : utile pour vérifier les règles.


## Feuille RH : modèle de référence (19/11/2026)
- `feuille_rh_modele.pdf` : le rendu exact attendu (5 semaines → 2 pages : 4 semaines sur la page 1, la 5e sur la page 2 à la même taille).
- `feuille_rh_modele.html` : le même modèle en HTML/CSS (mesures en mm), lisible pour reproduire les tailles, couleurs et traits.
- `feuille_rh_generateur.py` : script Python qui régénère le modèle à partir de semaines d'exemple.

## Modèles de référence mis à jour (20/11/2026)
- `feuille_rh_modele.pdf` / `.html` : feuille d'heures avec un jour sur deux en gris clair et bloc Total bleu aligné en haut.
- `recap_modele.pdf` / `.html` : **nouveau récapitulatif** (1 page) : période rendue + année par feuille rendue, blocs Total bleus.
- `feuille_rh_generateur.py`, `recap_generateur.py` : régénèrent les modèles ; ils lisent tous les deux `exemple_donnees.py` (à garder dans le même dossier).
