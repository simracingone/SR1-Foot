# SR1 Foot Mobile — PWA de test

Cette première version permet de tester l’interface mobile et la saisie de faits de match hors connexion. Les données de préparation sont stockées dans le navigateur (`localStorage`) après import du paquet PC.

## Préparation PC → iPhone

1. Dans SR1 Foot PC, ouvrir `Paramètres`.
2. Cliquer sur `Exporter pour le téléphone` dans le bloc de préparation mobile.
3. Enregistrer le fichier `.sr1mobile.json` dans les téléchargements.
4. Copier ce fichier sur l’iPhone avec Apple Devices/iTunes, iCloud Drive ou un autre transfert de fichiers.
5. Dans SR1 Foot Mobile, ouvrir `Réglages` → `Préparation` → sélectionner le fichier → `Importer les équipes et joueurs`.

Le paquet contient les clubs, toutes les équipes, tous les joueurs, les identifiants stables, les photos et les logos. Il est ensuite conservé localement sur l’iPhone pour fonctionner hors connexion.

## Tester simplement sur le PC

Depuis la racine du projet, double-cliquer sur `tester-pwa.bat`. Le serveur démarre et SR1 Foot Mobile s’ouvre automatiquement dans Brave. Le serveur publie la racine du projet afin que la PWA puisse charger `data/` et `img/`.

## Tester manuellement sur le PC

Depuis la racine du projet, lancer un serveur local :

```powershell
python -m http.server 4173 --directory .
```

Puis ouvrir [http://localhost:4173/PWA/](http://localhost:4173/PWA/) dans Brave. Utiliser `F12` puis le mode appareil pour simuler un téléphone.

## Tester sur un téléphone connecté au même Wi-Fi

Trouver l’adresse IP du PC avec `ipconfig`, puis ouvrir sur le téléphone :

```text
http://ADRESSE-IP-DU-PC:4173
```

Le navigateur proposera l’installation ou l’option « Ajouter à l’écran d’accueil ». Pour le premier test, le téléphone et le PC doivent être sur le même réseau.

## Application native iPhone

Pour une installation sans navigateur, le projet Capacitor se trouve dans `ios/` et la configuration Codemagic dans `../codemagic.yaml`. La compilation doit être effectuée sur un Mac avec Xcode ou par Codemagic. L’application native utilise uniquement la partie mobile des faits de match.
