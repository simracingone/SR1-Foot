# SR1 Foot — Gestion football

SR1 Foot est une application Windows locale destinée aux entraîneurs et responsables de club. Elle permet de gérer plusieurs clubs, plusieurs équipes, les saisons, les joueurs, les rencontres, les compositions et les statistiques.

SR1 Foot est gratuit. Téléchargez la dernière version dans [Releases sur GitHub](https://github.com/simracingone/SR1FOOT/releases/latest).

L’application est développée avec Electron, HTML, CSS et JavaScript. Elle fonctionne hors ligne après l’installation initiale et conserve les données sur l’ordinateur ou la clé USB de l’utilisateur.

## Démarrage rapide

1. Téléchargez puis décompressez l’archive Windows dans la release.
2. Double-cliquez sur `installer.bat`.
3. Lorsque l’installation est terminée, lancez `demarrer.bat`.

Consultez le [guide d’installation](INSTALLATION.md) pour les instructions détaillées et le [mode d’emploi](UTILISATION.md) pour apprendre à utiliser chaque module.

## Fonctionnalités principales

- Tableau de bord par équipe et par saison ;
- fiches clubs et gestion de plusieurs équipes par club ;
- effectif classé par postes de football, avec photos et statistiques manuelles ;
- calendrier des rencontres et chronologie des faits de match ;
- statistiques des joueurs et gardiens, forme récente et classements ;
- formations tactiques par glisser-déposer avec banc de touche ;
- équipe type calculée depuis les performances ;
- cartes joueurs avec notes par poste et export PNG ;
- Studio graphique pour les exports PDF et PNG ;
- tâches d’amélioration à noter depuis chaque module et à retrouver dans **Paramètres** ;
- transfert manuel des données et images entre deux installations.

## Version mobile téléphone/tablette

La version mobile est séparée de l’application PC et se limite à la préparation d’effectif et aux **faits de match** : choix de l’équipe, saisie tactile des événements, score, chronologie et export de la fiche. Elle ne remplace pas les modules PC de statistiques, classements, formations ou studio graphique.

Depuis SR1 Foot PC, ouvrez **Paramètres → Exporter pour le téléphone** pour créer un paquet `.sr1mobile.json`. La fiche `.sr1match.json` exportée après le match est destinée à être réimportée dans la rencontre PC correspondante. Le projet mobile est disponible dans la [version 1.3.0](https://github.com/simracingone/SR1FOOT/releases/tag/v1.3.0).

## Données privées

Au premier lancement, SR1 Foot crée localement les dossiers nécessaires. Les fiches, photos de joueurs, sauvegardes et données sportives restent sur votre appareil.

## Sauvegardes et installation manuelle

Le bouton **Centre activité** de la barre supérieure regroupe les informations importantes de l’application. Les notifications restent enregistrées uniquement sur l’appareil.

La sauvegarde manuelle se crée en un clic dans `sauvegarde/manuelles`. SR1 Foot choisit le nom, contrôle l’espace libre et affiche les anciennes copies dans un historique nettoyable. Un rappel est proposé après sept jours, mais aucune sauvegarde n’est créée sans action de l’utilisateur.

Les mises à jour se téléchargent manuellement depuis les [releases GitHub](https://github.com/simracingone/SR1FOOT/releases). Créez une sauvegarde locale avant de remplacer les fichiers du programme.

## Documentation technique

- [Architecture du projet](ARCHITECTURE.md)
- [Installation](INSTALLATION.md)
- [Mode d’emploi](UTILISATION.md)
- [Historique des versions](CHANGELOG.md)
- [CC0 1.0](LICENSE)

## Développement

```powershell
npm install
npm start
```

Node.js 22 est recommandé. Les dépendances ne sont jamais enregistrées dans Git.

## Droits

Le code et les créations originales du projet sont placés sous [CC0 1.0](LICENSE). Les composants tiers restent soumis à leurs propres licences.
