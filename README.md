# ForestMap — WebGIS des parcelles forestières

**Application :** https://ibtissemriahi999-hash.github.io/test_map1/

ForestMap est une application cartographique statique (React, Vite, Leaflet) publiée avec GitHub Pages. Elle charge les données depuis `public/data/forest-data.json.gz.b64` et ne nécessite ni serveur API ni base de données pour consulter les données.

## Données intégrées

Les fichiers proviennent de l'archive fournie par l'équipe du projet : un classeur Excel et le Shapefile `Localisation1`.

- **Shapefile :** 187 géométries, système de coordonnées EPSG:4326, 56 codes distincts.
- **Excel – Feuil1 :** 58 enregistrements d'inventaire des parcelles.
- **Excel – Feuil2 :** 17 enregistrements décrivant les espèces et leur période de floraison.
- **Excel – Feuil3 :** 57 lignes conservées sous forme de données brutes, car la première ligne ne constitue pas un en-tête conventionnel.
- Les attributs du Shapefile sont conservés dans les propriétés des entités GeoJSON. Les trois feuilles Excel sont conservées dans le paquet de données.

## Jointure et contrôle qualité

La clé de jointure est `Localisation1.ID2` ↔ `Feuil1.ID parcelle`. La comparaison normalise les espaces, la casse et les caractères accentués, sans modifier les codes source affichés.

- 53 codes sont communs aux deux sources.
- Codes présents dans Excel mais absents du Shapefile : `A1P17`, `H11P53`, `H1P37`, `KHP22`, `ROP25`.
- Code présent dans le Shapefile mais absent de Feuil1 : `H2P37`.
- Les géométries multiples associées à un même code sont conservées et affichées.
- Les noms d'espèces sont rapprochés malgré les différences de forme entre les abréviations de Feuil2 (par exemple `E.`) et les noms complets de Feuil1. Les variantes repérées sont harmonisées pour le filtrage, sans réécrire les valeurs sources.
- Certaines valeurs de période de floraison ne sont pas des mois (par exemple une mention textuelle « Brockwayii ») ; elles ne génèrent donc aucun mois de floraison.

**Limite importante :** la colonne `Superficie` de Feuil1 est vide dans les 58 lignes. ForestMap n'affiche donc pas de surface cumulée calculée à partir de cette colonne. Les valeurs de superficie du Shapefile sont conservées comme attributs bruts, sans leur attribuer une unité non documentée.

## Fonctions de l'application

- Carte interactive des géométries réelles.
- Filtres combinables par espèce, mois de floraison, année de collecte, code de parcelle et région (recherche).
- Fiche d'information au clic sur une géométrie.
- Tableau de bord et indicateurs de contrôle qualité.
- Interface adaptée aux écrans mobiles.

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

## Arborescence utile

- `src/App.jsx` : application et logique des filtres.
- `src/styles.css` : interface.
- `public/data/forest-data.json.gz.b64` : paquet de données compressé contenant les géométries et les trois feuilles Excel.
- `public/data/README.md` : description des données intégrées.
- `database/schema.sql` et `backend/` : éléments préparatoires non utilisés par la version GitHub Pages.
