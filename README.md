# ForestMap — WebGIS des parcelles forestières

**Application web :** https://ibtissemriahi999-hash.github.io/test_map1/

> Le site est publié avec GitHub Pages. Après chaque modification poussée sur la branche `main`, le déploiement est relancé automatiquement via GitHub Actions. Le premier déploiement peut prendre quelques minutes.

## Prototype actuel
- Carte interactive Leaflet / React centrée sur le secteur de Gabès.
- Filtres combinables par espèce, mois de floraison, année et code de parcelle.
- Légende, fenêtre d'information par parcelle et tableau de bord statistique.
- Interface adaptée aux ordinateurs, tablettes et téléphones.

## Important — données de démonstration
Les polygones et attributs visibles actuellement sont **fictifs**. Ils servent uniquement à tester l'interface et ne représentent pas les parcelles forestières réelles. Vous pourrez ajouter vos fichiers Shapefile ultérieurement.

## Lancer le projet en local
Prérequis : Node.js 20.19+ ou 22.12+ et npm.

```bash
npm install
npm run dev
```

Pour générer le site :

```bash
npm run build
npm run preview
```

## Architecture prévue
- Frontend : React + Vite + React-Leaflet.
- Backend : Python + FastAPI (à développer).
- Base de données : PostgreSQL + PostGIS (schéma initial dans `database/schema.sql`).
- Rôles prévus : administrateur et consultant.
- Import futur : Shapefile (.shp, .shx, .dbf, .prj).

## Déploiement GitHub Pages
Le workflow `.github/workflows/deploy.yml` construit automatiquement le site et le publie sur GitHub Pages à chaque push sur `main`.

Si le premier déploiement ne démarre pas automatiquement :
1. Ouvrir **Settings → Pages** dans le dépôt.
2. Dans **Build and deployment → Source**, choisir **GitHub Actions**.
3. Ouvrir l'onglet **Actions** et vérifier le workflow *Deploy ForestMap to GitHub Pages*.

## Structure du dépôt
- `src/` : interface React.
- `backend/` : dépendances prévues pour l'API.
- `database/schema.sql` : première proposition de schéma spatial.
- `public/` : ressources statiques éventuelles.

## Cartographie
Les fonds OpenStreetMap sont fournis par les serveurs publics OSM. L'attribution est conservée sur la carte.
