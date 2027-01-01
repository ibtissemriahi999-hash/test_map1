# ForestMap — WebGIS des parcelles forestières

Prototype initial d'une plateforme WebGIS de consultation et de gestion des parcelles forestières.

## État actuel
- Interface React responsive.
- Carte interactive Leaflet / React-Leaflet.
- Filtres combinables par espèce, mois de floraison, année et code de parcelle.
- Légende dynamique, popup attributaire et indicateurs statistiques.
- Jeu de données **fictif de démonstration** localisé autour de Gabès. Il ne représente pas les parcelles réelles de l'utilisateur.

## Démarrer le frontend
Prérequis : Node.js 20.19+ ou 22.12+ et npm.

```bash
npm install
npm run dev
```

Pour produire la version de déploiement :

```bash
npm run build
npm run preview
```

## Architecture cible
- Frontend : React + Vite + React-Leaflet.
- Backend : Python + FastAPI (prévu, non encore implémenté).
- Base de données : PostgreSQL + PostGIS (schéma initial dans `database/schema.sql`).
- Rôles prévus : administrateur et consultant.

## Données réelles
Les polygones et attributs visibles dans cette première version sont uniquement des exemples fictifs. L'importation Shapefile, l'API, l'authentification et la persistance PostGIS restent à développer avant toute utilisation opérationnelle. Ne pas charger de données confidentielles dans le dépôt public.

## Structure
- `src/` : interface React.
- `backend/` : dépendances prévues pour l'API.
- `database/schema.sql` : première proposition de schéma spatial.

## Cartographie
Les fonds OpenStreetMap sont fournis par les serveurs publics OSM. Respecter leur politique d'utilisation et conserver l'attribution affichée sur la carte.
