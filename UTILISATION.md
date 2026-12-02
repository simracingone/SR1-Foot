# Mode d’emploi de SR1 Foot

Ce guide est destiné aux entraîneurs et responsables de club, y compris sans connaissance informatique.

## 1. Démarrer l’application

Double-cliquez sur `demarrer.bat`. La page **Tableau de bord** s’ouvre et présente l’équipe actuellement chargée.

## 2. Créer un club et une équipe

Un **club** peut posséder plusieurs **équipes**.

1. Ouvrez **Clubs & équipes** et créez le club avec son nom, son logo, son stade et ses terrains.
2. Dans ce même module, utilisez **Ajouter une équipe** sur la fiche du club concerné.
3. Sélectionnez le club associé et indiquez la catégorie : vétérans, seniors, jeunes ou autre.
4. Utilisez les filtres par catégorie, niveau ou format pour retrouver rapidement une équipe.
5. Chargez l’équipe depuis sa vignette ou depuis les sélecteurs **Club** et **Équipe** dans la barre supérieure. Les joueurs, matchs, saisons et statistiques affichés suivront cette équipe.

## 3. Ajouter les joueurs

1. Ouvrez **Effectif joueurs**.
2. Cliquez sur **Nouveau joueur**.
3. Saisissez les informations utiles et choisissez le poste principal au format FIFA.
4. Ajoutez une photo verticale si vous en disposez.
5. Les statistiques connues peuvent être indiquées manuellement pour une saison déjà commencée.

Le pseudo est utilisé en priorité. S’il est vide, le prénom devient le nom affiché.

## 4. Enregistrer une rencontre

1. Ouvrez **Rencontres**, puis créez une rencontre.
2. Choisissez les clubs domicile et visiteur, la compétition, la date et l’heure.
3. Après le match, passez son état à **Joué** et saisissez le score.
4. Sélectionnez les participants.
5. Ajoutez les buteurs, passeurs, cartons et statistiques du gardien.

Les tableaux de statistiques sont recalculés à partir des participants et événements enregistrés.

## 5. Préparer une composition

1. Ouvrez **Formation & composition**.
2. Choisissez la rencontre et le dispositif tactique.
3. Glissez les joueurs sur les emplacements du terrain.
4. Placez les remplaçants sur le banc.
5. Indiquez le coach et désignez le capitaine : son rôle sera mis en évidence sur la composition.
6. Enregistrez la composition. Elle restera liée à la rencontre choisie.

## 6. Consulter les statistiques

Le module **Stats** rassemble les résultats, les statistiques individuelles, la forme récente et les classements du coach. Les statistiques manuelles d’une fiche joueur sont utilisées lorsqu’elles sont renseignées ; sinon SR1 Foot calcule les valeurs depuis les rencontres. Un joueur appartenant à plusieurs équipes possède des statistiques séparées selon l’équipe et la saison chargées.

## 7. Gérer le classement de l’équipe

1. Chargez l’équipe et la saison concernées.
2. Ouvrez **Classement**.
3. Ajoutez les clubs participant à la compétition.
4. Saisissez pour chaque club les matchs gagnés, nuls, perdus, les buts marqués et encaissés.
5. SR1 Foot calcule automatiquement les matchs joués, la différence de buts, les points et l’ordre du classement.

Le classement est une présentation manuelle indépendante des rencontres enregistrées. Il reste propre à l’équipe et à la saison actives.

## 8. Créer un PDF ou une image

Le **Studio graphique** propose plusieurs modèles : statistiques du club, résultats, joueurs, connexions, composition, équipe type et classement. Choisissez un modèle, contrôlez l’aperçu puis exportez-le. Chaque fichier reçoit automatiquement un nom daté afin d’éviter d’écraser un ancien document.

## 9. Changer de saison sans perdre l’historique

Créez ou chargez la saison depuis la gestion de l’équipe. Les données sont séparées par équipe et par saison. Ne supprimez pas les anciennes saisons si vous souhaitez conserver leur historique.

## 10. Faire une sauvegarde

1. Ouvrez **Paramètres**.
2. Cliquez sur **Exporter données + images**.
3. Choisissez un dossier sûr, idéalement un autre disque ou une clé USB.

Pour restaurer, utilisez **Importer un transfert**, puis choisissez **Fusionner** ou **Remplacer**. Effectuez une nouvelle sauvegarde avant une opération de remplacement.

## 11. Notifications et mises à jour

Le bouton **Centre activité** situé en haut de l’application affiche les sauvegardes, imports, créations de PDF ou PNG et informations de mise à jour. Le nombre rouge indique les messages non lus. Ces notifications restent uniquement sur l’appareil.

Pour rechercher une nouvelle version :

1. Ouvrez **Paramètres**.
2. Cliquez sur **Vérifier les mises à jour**.
3. Si une version existe, lisez les informations affichées.
4. Cliquez sur **Sauvegarder et ouvrir la mise à jour**.

SR1 Foot crée et vérifie obligatoirement deux sauvegardes complètes avant d’ouvrir la page GitHub officielle. Une copie est placée dans `sauvegarde` et l’autre dans `Documents\SR1 Foot\Sauvegardes mises à jour`. Si une sauvegarde échoue, l’accès à la mise à jour est bloqué. La vérification ne démarre jamais automatiquement et aucune donnée sportive n’est envoyée.

## Où sont enregistrées les données ?

- Données JSON : dossier `data` ;
- logos et photos : dossier `img` ;
- exports et sauvegardes : emplacement choisi au moment de la création.

SR1 Foot fonctionne localement et n’envoie pas automatiquement les données sur Internet.

