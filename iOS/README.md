# SR1 Foot pour iPhone

Ce dossier contient la version iOS de SR1 Foot. Elle reprend la base mobile Capacitor pour préparer l’effectif et saisir les faits de match. Le projet natif conserve l’identifiant `fr.sr1foot.mobile`.

- `web/` contient l’interface et la logique des faits de match.
- `native/App/` contient le projet Xcode, les ressources et le Podfile.

## Préparation et compilation

Depuis le dossier `iOS`, installez les dépendances avec `npm ci`. Sur Windows, `npm run copy:ios` prépare les ressources du projet natif.

Sur un Mac avec Xcode et CocoaPods, exécutez `npm run sync:ios`, puis `npm run open:ios`. Sélectionnez votre équipe de signature et votre iPhone dans Xcode pour installer l’application. Le workflow `ios-free-unsigned` du fichier `codemagic.yaml` à la racine permet aussi de compiler un IPA à signer avant installation.

## Données du PC

Depuis SR1 Foot Windows, utilisez **Paramètres → Exporter pour le téléphone**. Copiez le fichier `.sr1mobile.json` sur l’iPhone, puis importez-le dans **Réglages → Préparation** dans SR1 Foot Mobile. Le projet source et le paquet compilé ne contiennent pas de données de club.
