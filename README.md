# ForestMap — WebGIS des parcelles forestières

**Application :** https://ibtissemriahi999-hash.github.io/test_map1/

ForestMap est une application cartographique statique (React, Vite, Leaflet) publiée avec GitHub Pages. Elle lit directement les fichiers sources déposés dans `public/data/`.

## Fichiers de données à déposer

Le chargement direct attend exactement ces deux fichiers :

1. `public/data/Localisation1.zip` : archive ZIP contenant le Shapefile complet de localisation. À l'intérieur du ZIP, conserver ensemble les fichiers de même nom, au minimum `.shp`, `.shx` et `.dbf`, avec le fichier `.prj` si disponible.
2. `public/data/inventaire.xlsx` : classeur Excel contenant les feuilles `Feuil1` (inventaire des parcelles) et `Feuil2` (espèces et périodes de floraison).

Les noms de fichiers et de feuilles doivent être respectés. Le fichier ZIP doit contenir le Shapefile directement, et non un autre dossier ZIP imbriqué.

## Fonctions

- Carte interactive des géométries réelles.
- Filtres combinables par espèce, mois de floraison, année de collecte, code de parcelle et région.
- Fiche d'information au clic sur une géométrie.
- Tableau de bord et indicateurs de contrôle qualité.

## Jointure et contrôle qualité

La clé de jointure est `Localisation1.ID2` ↔ `Feuil1.ID parcelle`. Les espaces, la casse et les accents sont normalisés pour la comparaison. Les géométries multiples d'un même code sont conservées. Les erreurs de saisie présentes dans les sources ne sont pas corrigées automatiquement.

La colonne `Superficie` de Feuil1 était vide dans le classeur précédemment examiné ; aucune surface calculée à partir de cette colonne n'est donc affichée.

## Développement local

Prérequis : Node.js 20.19+ ou 22.12+ et npm.

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Publication

Le workflow `.github/workflows/deploy.yml` construit le site et le publie sur GitHub Pages à chaque mise à jour de la branche `main`. Dans **Settings → Pages**, la source doit être réglée sur **GitHub Actions**.
