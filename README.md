# Un Noël pour Papa

Une carte de Noël interactive avec un village 3D créé dans Blender et un cœur qui s'élève d'un cadeau. Le site publié est prévu pour Safari sur iPhone.

La scène utilise Three.js r160, son chargeur glTF et ses passes officielles d'occlusion ambiante (SSAO) et de bloom, inclus dans `vendor/` avec leur licence. Si le modèle ou les effets ne sont pas disponibles, un décor simplifié est affiché ; si WebGL n'est pas disponible, le message d'amour reste visible. Les animations respectent le réglage de réduction des mouvements du navigateur.

Sur petit écran, la scène utilise une résolution adaptée aux écrans haute densité et un rendu allégé : le bloom est conservé, mais la passe SSAO est désactivée pour favoriser la fluidité.

La lanterne utilise un petit volume de lumière calculé par échantillonnage, et les matériaux brillants reflètent une capture statique du village. Les flocons sont animés et les ombres filtrées ; ces effets restent des approximations temps réel plutôt qu'un rendu photoréaliste hors ligne.

Les chalets procéduraux utilisent des textures photographiques projetées sur leurs faces. Le cadeau dispose d'un matériau de velours texturé et d'un ruban modélisé séparément pour conserver son animation. La forêt utilise trois variantes de sapins et des modèles simplifiés à l'arrière-plan ; sur petit écran, seul le sapin décoré conserve les modèles détaillés.

Le fichier source est `art/village.blend` ; le site charge `art/village.glb` ou `art/village-mobile.glb` selon la taille de l'écran. Le script `art/build_village.py` permet de les régénérer avec Blender 4.0 et son module d'export glTF :

```sh
blender -b --python art/build_village.py
```

Les sapins optimisés `art/pine_source.blend` et les textures sont inclus. Pour recréer les sapins, télécharger séparément le modèle glTF 1K [Fir Sapling](https://polyhaven.com/a/fir_sapling), puis exécuter `blender -b --python art/prepare_pine.py -- chemin/vers/fir_sapling_1k.gltf` avant de reconstruire le village.

Ressources sous licence CC0 via Poly Haven : « Fir Sapling » par Rico Cilliers et Rob Tuytel, [« Snow 02 »](https://polyhaven.com/a/snow_02) et [« Brown Planks 03 »](https://polyhaven.com/a/brown_planks_03) par Rob Tuytel, [« Weathered Plank Siding »](https://polyhaven.com/a/weathered_plank_siding) par Dimitrios Savva, et [« Velour Velvet »](https://polyhaven.com/a/velour_velvet) par Rico Cilliers et colormass.

Pour voir le décor Blender en local, servir le dossier avec `python3 -m http.server`, puis ouvrir l'adresse indiquée par le serveur. L'ouverture directe de `index.html` dans le navigateur affiche le décor simplifié, car les navigateurs peuvent bloquer le chargement du modèle local.

## Ouvrir sur iPhone

Pour ouvrir la surprise dans Safari sans transférer de fichiers :

1. Dans les paramètres du dépôt, ouvrir **Pages** et sélectionner **GitHub Actions** comme source de publication. GitHub Pages pour un dépôt privé nécessite une offre GitHub compatible.
2. Fusionner les modifications sur `main`, puis attendre la fin de l'action **Publier la surprise**. Si nécessaire, lancer cette action manuellement depuis l'onglet **Actions**.
3. Ouvrir sur l'iPhone l'URL affichée dans les paramètres **Pages** ou dans le résultat de l'action.

Le site publié peut être accessible publiquement même si le dépôt est privé. Seuls les fichiers nécessaires au site sont publiés.