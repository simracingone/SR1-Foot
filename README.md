# SR1 Foot — Gestion football

© 2026 Philippe Mourier. Tous droits réservés.

SR1 Foot est une application Windows locale destinée aux entraîneurs et responsables de club. Elle permet de gérer plusieurs clubs, plusieurs équipes, les saisons, les joueurs, les rencontres, les compositions et les statistiques.

L’application est développée avec Electron, HTML, CSS et JavaScript. Elle fonctionne hors ligne après l’installation initiale et conserve les données sur l’ordinateur ou la clé USB de l’utilisateur.

## Démarrage rapide

1. Téléchargez puis décompressez le projet.
2. Double-cliquez sur `installer.bat`.
3. Lorsque l’installation est terminée, lancez `demarrer.bat`.

Consultez le [guide d’installation](INSTALLATION.md) pour les instructions détaillées et le [mode d’emploi](UTILISATION.md) pour apprendre à utiliser chaque module.

## Fonctionnalités principales

- Tableau de bord par équipe et par saison ;
- fiches clubs et gestion de plusieurs équipes par club ;
- effectif classé par postes FIFA, avec photos et statistiques manuelles ;
- calendrier, participants, scores, buteurs, passeurs et cartons ;
- statistiques des joueurs et gardiens, forme récente et classements ;
- formations tactiques par glisser-déposer avec banc de touche ;
- équipe type calculée depuis les performances ;
- Studio graphique pour les exports PDF et PNG ;
- transfert manuel des données et images entre deux installations.

## Données privées

Le dépôt GitHub ne contient aucune fiche réelle, photo de joueur, sauvegarde ou donnée sportive. Au premier lancement, SR1 Foot crée localement les dossiers nécessaires. Ces informations ne sont pas envoyées automatiquement sur Internet.

## Notifications et mises à jour

Le bouton **Centre activité** de la barre supérieure regroupe les informations importantes de l’application. Les notifications restent enregistrées uniquement sur l’appareil.

La recherche d’une nouvelle version est strictement manuelle depuis **Paramètres**. SR1 Foot ne contacte jamais GitHub en arrière-plan et n’envoie aucune donnée sportive. Lorsqu’une version est disponible, l’application exige et vérifie deux sauvegardes complètes avant d’ouvrir la page officielle : une dans le dossier `sauvegarde` du logiciel et une dans `Documents/SR1 Foot/Sauvegardes mises à jour`. Aucun fichier du programme n’est remplacé automatiquement.

## Documentation technique

- [Architecture du projet](ARCHITECTURE.md)
- [Installation](INSTALLATION.md)
- [Mode d’emploi](UTILISATION.md)
- [Licence propriétaire](LICENSE)

## Développement

```powershell
npm install
npm start
```

Node.js 22 est recommandé. Les dépendances ne sont jamais enregistrées dans Git.

## Droits

Copyright © 2026 Philippe Mourier. Tous droits réservés. Consultez le fichier [LICENSE](LICENSE) avant toute copie, redistribution ou modification.
