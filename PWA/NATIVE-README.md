# SR1 Foot Mobile — application native

Le dossier `PWA` contient maintenant la version mobile qui sera emballée comme une vraie application iPhone avec Capacitor. L’utilisateur final n’aura pas besoin de Brave, Safari ou d’une adresse réseau.

## Compilation iPhone

La génération iOS nécessite macOS et Xcode, ou un service de compilation iOS dans le cloud. Après installation des dépendances :

```powershell
npm install
npx cap add ios
npx cap sync ios
npx cap open ios
```

Dans Xcode, le projet pourra être lancé sur un iPhone branché ou envoyé dans TestFlight. Un compte Apple Developer est nécessaire pour une distribution durable sur un appareil.

## Compilation gratuite avec Codemagic

Le fichier `../codemagic.yaml` décrit le workflow iOS. Un compte personnel Codemagic dispose d’un quota mensuel gratuit de compilation macOS. Il faut connecter le dépôt GitHub et associer le compte Apple Developer dans Codemagic avant de lancer le workflow.

## Fichiers mobiles

L’application conservera la préparation des équipes et joueurs localement. Les plugins Capacitor Filesystem et Share sont prévus pour importer le paquet `.sr1mobile.json` et partager la fiche `.sr1match.json` après le match.
