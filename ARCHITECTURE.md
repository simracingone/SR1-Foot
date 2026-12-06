# Architecture de SR1 Foot

L’application reste entièrement locale. Les données sont enregistrées en JSON dans `data/` et les images dans `img/`.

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

## Modifier les postes

Les codes, libellés et catégories se trouvent uniquement dans `src/player-positions.js`. Les couleurs correspondantes se trouvent dans `src/player-positions.css`.

