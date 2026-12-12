# Installer SR1 Foot

SR1 Foot est une application Windows locale. Une connexion Internet est nécessaire uniquement lors de la première installation des composants techniques.

## Configuration conseillée

- Windows 10 ou Windows 11 en 64 bits ;
- environ 500 Mo d’espace libre ;
- une connexion Internet pour la première installation ;
- les droits d’écriture dans le dossier où se trouve l’application.

## Installation simple sous Windows

1. Ouvrez les [releases GitHub](https://github.com/simracingone/SR1FOOT/releases) et choisissez la version souhaitée.
2. Téléchargez l’archive Windows `SR1FOOT-Windows-v1.3.2.zip` pour la version 1.3.2.
3. Décompressez entièrement le fichier ZIP dans un dossier, par exemple `Documents\SR1-Foot`.
4. Ouvrez le dossier décompressé.
5. Double-cliquez sur `installer.bat`.
6. Attendez le message **Installation terminée**.
7. Double-cliquez ensuite sur `demarrer.bat`.

Ne lancez pas l’application directement depuis l’archive ZIP : elle doit d’abord être décompressée.

## Utilisation sur une clé USB

1. Copiez le dossier complet de SR1 Foot sur la clé USB.
2. Lancez `installer.bat` depuis la clé.
3. Si Node.js n’est pas présent sur l’ordinateur, l’installateur place une version portable dans le dossier `runtime` de la clé.
4. Pour utiliser le logiciel, lancez `demarrer.bat`.

Après l’installation, conservez ensemble le code, `node_modules`, `runtime`, `data` et `img`. Les données restent sur le support utilisé.

Sur une tablette Windows, ouvrez `fdm.bat` depuis ce même dossier pour la saisie des faits de match. Les deux fenêtres partagent les données de l’installation.

## Installation avec Node.js déjà présent

Les utilisateurs habitués au terminal peuvent exécuter :

```powershell
npm install
npm start
```

Node.js 22 est recommandé.

## Version mobile iPhone/tablette

L’application mobile dédiée aux faits de match est distribuée séparément. Consultez le [projet mobile de la version 1.3.0](https://github.com/simracingone/SR1FOOT/tree/v1.3.0/PWA).

Pour préparer les données du téléphone, démarrez SR1 Foot PC, ouvrez **Paramètres**, puis utilisez **Exporter pour le téléphone**. Transférez le fichier `.sr1mobile.json` vers l’application mobile. La saisie du match fonctionne ensuite hors connexion.

## Résoudre un problème d’installation

- Vérifiez que le projet a été complètement décompressé.
- Vérifiez la connexion Internet.
- Fermez SR1 Foot avant de relancer l’installation.
- Relancez `installer.bat` : l’installation existante sera réparée.
- En cas d’échec, consultez `installation.log` dans le dossier du logiciel.

Les dossiers `node_modules`, `runtime` et `data` ne sont volontairement pas fournis dans le dépôt GitHub.

## Mettre SR1 Foot à jour

SR1 Foot ne vérifie pas les versions et ne se connecte pas à GitHub. La mise à jour est entièrement manuelle :

1. Dans **Paramètres**, créez une sauvegarde complète.
2. Fermez SR1 Foot.
3. Récupérez la version souhaitée dans les [releases GitHub](https://github.com/simracingone/SR1FOOT/releases).
4. Décompressez l’archive Windows dans un nouveau dossier, puis lancez `installer.bat` et `demarrer.bat` depuis ce dossier.
5. Dans **Paramètres**, utilisez **Importer un transfert** pour restaurer la sauvegarde. Contrôlez vos données avant d’utiliser la nouvelle installation.

L’utilisateur est responsable de ses fichiers et de leur restauration. Les données personnelles ne doivent jamais être ajoutées au dépôt GitHub.

