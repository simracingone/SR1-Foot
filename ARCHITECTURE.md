# Architecture de SR1 Foot

L’application reste entièrement locale. Les données sont enregistrées en JSON dans `data/` et les images dans `img/`.

## Application mobile

Le dossier `PWA/` est une application séparée, conçue pour le téléphone et la tablette. Elle ne reprend pas toute l’interface PC : son périmètre est la préparation de l’effectif et la saisie des faits de match hors connexion.

- `PWA/app.js` : préparation des équipes et joueurs, écran de match direct, actions tactiles, chronologie et export de fiche ;
- `PWA/styles.css` : interface sombre inspirée du mode tablette ;
- `PWA/ios/` : projet natif iOS Capacitor ;
- `codemagic.yaml` : workflow de compilation iOS dans le cloud ;
- `.sr1mobile.json` : paquet PC → mobile avec identifiants et assets ;
- `.sr1match.json` : fiche mobile → PC avec événements et score.

L’application PC reste la source de référence. Le mobile reçoit les données de préparation et renvoie uniquement les faits de match, afin d’éviter les conflits sur les clubs, joueurs et statistiques générales.

## Modules principaux

- `src/renderer.js` : état général, navigation, formulaires communs et tableau de bord.
- `src/player-positions.js` : référentiel des postes FIFA, conversion des anciens postes et compatibilités.
- `src/team-model.js` : relation clubs, équipes et joueurs multi-équipes.
- `src/club-team-page.js` : gestion, recherche, tri et chargement des clubs et équipes.
- `src/club-team-page.css` : présentation du module et sélecteur supérieur.
- `src/teams.css` : présentation de la gestion des clubs et équipes.
- `src/player-positions.css` : couleurs, badges et présentation des postes.
- `src/export-names.js` : noms datés et uniques des PDF, PNG et sauvegardes.
- `src/formation-studio.js` : formations, terrain, banc, glisser-déposer et Studio graphique.
- `src/formation-design.css` : habillage du terrain, des compositions et des aperçus du Studio.
- `src/legal-brand.css` : identité SR1 Foot et présentation des informations légales.
- `src/best-team.js` : calcul de l’équipe type.
- `src/fut-cards.js` gère les notes FUT et l’export PNG.
- `src/match-events.js` et `src/match-events-ui.js` gèrent le catalogue, la chronologie et les statistiques issues des faits de match.
- `src/studio-stats.js` génère les affiches de statistiques au format portrait.
- `fdm.bat` ouvre la fenêtre tactile `src/fdm.html`. Elle partage le processus Electron et les collections de cette installation avec l’application principale.
- `src/match-live.js` applique les actions, le chronomètre, la feuille de match et l’annulation aux rencontres existantes. Le temps de jeu est calculé à partir des titulaires, des entrées, des sorties et du chronomètre arrêté.
- `src/fut-cards.css` : cartes Bronze, Argent, Or et Spéciale, formulaire de performance et mise en page.
- `src/stats-plus.js` : classements, connexions et forme des joueurs.
- `src/standings.js` : classement manuel et calculé pour chaque équipe et saison.
- `src/standings.css` : tableau de classement, séries de résultats et saisie compacte.
- `src/seasons.js` : saisons et archivage par équipe.
- `src/main.js` : accès local aux fichiers et fonctions Electron.
- `src/backup-ui.js` : interface des sauvegardes locales, rappels et nettoyage manuel.
- `src/backup-manager.css` : présentation du gestionnaire de sauvegardes.
- `src/notifications.js` : centre de notifications local de la bannière supérieure.

## Sauvegardes

- Toutes les modifications fonctionnelles continuent d’être écrites immédiatement dans les collections JSON de `data/`.
- Une sauvegarde manuelle est une copie complète en lecture seule des collections et images, créée dans `sauvegarde/manuelles`.
- Le nom, la date et l’emplacement sont gérés automatiquement ; l’espace disponible est contrôlé avant l’écriture.
- Le rappel hebdomadaire ne crée aucun fichier. La suppression d’une ancienne copie exige une confirmation de l’utilisateur.
- Aucun gestionnaire de mise à jour ni appel réseau GitHub n’est intégré à l’application.

## Séparation Club / Équipe

- Un **club** contient son identité : nom, logo, ville et stade.
- Une **équipe** référence un club par `clubId`.
- Joueurs, rencontres, compositions et saisons référencent une équipe par `teamId`.
- Deux équipes du même club partagent l’identité du club, mais jamais leurs statistiques ou leurs effectifs.
- `manualStatsByTeam` conserve le bilan de départ. Le calcul ajoute les statistiques des matchs de championnat joués avec un score. Si `manualStatsThroughByTeam` contient une date, les rencontres datées déjà couvertes sont exclues uniquement des compteurs renseignés par le coach.
- Les commandes de rencontre sont sérialisées dans le processus Electron. Les modifications portent sur la rencontre ou le fait concerné. Après l’écriture atomique du JSON, les autres fenêtres reçoivent la collection actualisée.

## Modifier les postes

Les codes, libellés et catégories se trouvent uniquement dans `src/player-positions.js`. Les couleurs correspondantes se trouvent dans `src/player-positions.css`.

