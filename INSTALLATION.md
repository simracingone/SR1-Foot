# Installer SR1 Foot

SR1 Foot est une application Windows locale. Une connexion Internet est nécessaire uniquement lors de la première installation des composants techniques.

## Configuration conseillée

- Windows 10 ou Windows 11 en 64 bits ;
- environ 500 Mo d’espace libre ;
- une connexion Internet pour la première installation ;
- les droits d’écriture dans le dossier où se trouve l’application.

## Installation simple sous Windows

1. Sur la page GitHub du projet, cliquez sur **Code**, puis **Download ZIP**.
2. Décompressez entièrement le fichier ZIP dans un dossier, par exemple `Documents\SR1-Foot`.
3. Ouvrez le dossier décompressé.
4. Double-cliquez sur `installer.bat`.
5. Attendez le message **Installation terminée**.
6. Double-cliquez ensuite sur `demarrer.bat`.

Ne lancez pas l’application directement depuis l’archive ZIP : elle doit d’abord être décompressée.

## Utilisation sur une clé USB

1. Copiez le dossier complet de SR1 Foot sur la clé USB.
2. Lancez `installer.bat` depuis la clé.
3. Si Node.js n’est pas présent sur l’ordinateur, l’installateur place une version portable dans le dossier `runtime` de la clé.
4. Pour utiliser le logiciel, lancez `demarrer.bat`.

Après l’installation, conservez ensemble le code, `node_modules`, `runtime`, `data` et `img`. Les données restent sur le support utilisé.

## Installation avec Node.js déjà présent

Les utilisateurs habitués au terminal peuvent exécuter :

```powershell
npm install
npm start
```

Node.js 22 est recommandé.

## Résoudre un problème d’installation

- Vérifiez que le projet a été complètement décompressé.
- Vérifiez la connexion Internet.
- Fermez SR1 Foot avant de relancer l’installation.
- Relancez `installer.bat` : l’installation existante sera réparée.
- En cas d’échec, consultez `installation.log` dans le dossier du logiciel.

Les dossiers `node_modules`, `runtime` et `data` ne sont volontairement pas fournis dans le dépôt GitHub.

