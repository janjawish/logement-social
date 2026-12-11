# Logement social

Tableau de bord React et Vite des délais d’attribution et des demandes en attente dans les 101 départements français pour 2024 et 2025.

Le mode de comparaison calcule les écarts en soustrayant 2024 de 2025. Le pourcentage de variation du stock est rapporté au stock 2024. Un écart nécessite les deux valeurs et un pourcentage nécessite aussi un stock 2024 supérieur à zéro.

Le bouton « Exporter en CSV » du mode comparaison télécharge les indicateurs des 101 départements au format UTF-8 avec séparateur point-virgule. Les valeurs manquantes sont indiquées par « Non disponible ».

```sh
npm ci
npm run dev
npm run build
```

Le build génère `dist/data/sne.json` à partir des fichiers de `data/`. Le dernier millésime est à la racine du JSON et les anciens se trouvent dans `archives`. Pour chaque année, les cellules vides et les départements absents du fichier d’indicateurs produisent des valeurs JSON `null`.

## Sources

- [Portail officiel du SNE](https://www.data.logement.gouv.fr/statistiques/index.action). Dans le moteur, sélectionner chaque région historique à tour de rôle, le mode « prendre en compte toutes les demandes » et le format Excel. Dans le rapport `Tab02-01_E` (« Évolution du stock sur les 4 derniers trimestres »), relever la colonne du dernier trimestre (`T202404` ou `T202504`). Dans le rapport `Tab04-01_C` (« Demandes satisfaites par ancienneté », hors associations), relever le nombre de ménages logés et l’ancienneté moyenne des attributions de janvier à décembre.
- Millésime 2024, extraction du 7 février 2025, éditions des 10 et 12 février 2025. Millésime 2025, extraction du 27 mars 2026, éditions du 31 mars 2026. Les noms des classeurs peuvent inclure l’année d’édition.
- Le repère national est repris à la ligne « France » du rapport `Tab04-01_C` pour chaque année. Les délais affichés reprennent les mois entiers des classeurs.
- [Découpage administratif 2025 de data.gouv.fr](https://www.data.gouv.fr/datasets/decoupage-administratif-1), fichiers départements et régions du COG. Périmètre des départements métropolitains et d’outre-mer. [Fiche de catalogue SNE](https://www.data.gouv.fr/datasets/demande-de-logement-social), mise à jour le 25 mai 2024.
- Carte issue des [contours des départements 2025 du Sandre](https://www.data.gouv.fr/datasets/departements-administratifs-au-1er-janvier-2025), ADMIN EXPRESS COG de l’IGN, sous Licence Ouverte 2.0. Les encarts utilisent des échelles indépendantes.

Pour mettre à jour la carte, télécharger et décompresser le GeoJSON du Sandre, puis générer les tracés avec ces deux commandes.

```sh
npx mapshaper Departement2025.geojson -filter-fields CdDepartement -simplify weighted interval=850m keep-shapes -o format=geojson precision=0.00001 contours.geojson
node scripts/build-map.mjs contours.geojson
```

Projet sous [Licence Ouverte 2.0](LICENSE).
