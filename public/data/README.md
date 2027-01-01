# Données ForestMap

Le fichier `forest-data.json.gz.b64` contient un objet JSON compressé en GZIP puis encodé en Base64 pour son stockage dans GitHub.

Après décodage et décompression, il contient :
- `meta` : métadonnées et effectifs ;
- `geojson` : FeatureCollection des 187 géométries ;
- `inventaire` : les 58 lignes de Feuil1 ;
- `especes` : les 17 lignes de Feuil2 ;
- `feuil3` : les 57 lignes brutes de Feuil3.

Projection du Shapefile source : EPSG:4326. Clé de rapprochement : propriété GeoJSON `code_parcelle` issue de `ID2`, comparée à `code_parcelle` issue de `ID parcelle` dans Feuil1.

La simplification géométrique est légère afin de réduire le poids du fichier pour le navigateur. Les attributs d'origine sont conservés. Les codes non appariés sont documentés dans le README principal.
