# Un Noël pour Papa

Une carte de Noël interactive avec un village 3D et un cœur qui s'élève d'un cadeau. Ouvrir `index.html` dans un navigateur moderne ; aucune connexion Internet ni installation n'est nécessaire.

La scène utilise Three.js r160 et ses passes officielles d'occlusion ambiante (SSAO) et de bloom, incluses dans `vendor/` avec leur licence. Si les effets ne sont pas disponibles, la scène est affichée sans post-traitement ; si WebGL n'est pas disponible, le message d'amour reste visible. Les animations respectent le réglage de réduction des mouvements du navigateur.

Sur petit écran, la scène utilise une résolution adaptée aux écrans haute densité et un rendu allégé : le bloom est conservé, mais la passe SSAO est désactivée pour favoriser la fluidité.

## Ouvrir sur iPhone

Pour ouvrir la surprise dans Safari sans transférer de fichiers :

1. Dans les paramètres du dépôt, ouvrir **Pages** et sélectionner **GitHub Actions** comme source de publication. GitHub Pages pour un dépôt privé nécessite une offre GitHub compatible.
2. Fusionner les modifications sur `main`, puis attendre la fin de l'action **Publier la surprise**. Si nécessaire, lancer cette action manuellement depuis l'onglet **Actions**.
3. Ouvrir sur l'iPhone l'URL affichée dans les paramètres **Pages** ou dans le résultat de l'action.

Le site publié peut être accessible publiquement même si le dépôt est privé. Seuls les fichiers nécessaires au site sont publiés.