# Logement social

Tableau de bord React et Vite des délais d’attribution et des demandes en attente dans les 101 départements français.

```sh
npm ci
npm run dev
npm run build
```

Le build génère `dist/data/sne.json` à partir des fichiers de `data/`. Les cellules vides et les départements absents du fichier d’indicateurs produisent des valeurs JSON `null`.

## Sources

- [Portail officiel du SNE](https://www.data.logement.gouv.fr/statistiques/index.action), extraction du 27 mars 2026, mise à disposition le 9 avril 2026. Dans le moteur, sélectionner chaque région historique à tour de rôle, le mode « prendre en compte toutes les demandes » et le format Excel. Télécharger le rapport `Tab02-01_E` (« Évolution du stock sur les 4 derniers trimestres ») et le rapport `Tab04-01_C` (« Demandes satisfaites par ancienneté », hors associations). Dans les éditions du 31 mars 2026, relever les totaux départementaux de la colonne `T202504` pour le stock, puis les lignes « nombre de ménages logés » et « ancienneté moyenne en mois » pour les attributions de janvier à décembre 2025. Le portail présente parfois le millésime sous « 2026 » dans le nom du fichier, qui correspond à l’année d’édition.
- Le repère national de 19 mois est la valeur publiée sur la ligne « France » du même rapport `Tab04-01_C`. Les délais affichés reprennent la précision en mois entiers des classeurs. Cette extraction nationale remplace la série initiale de la DREAL PACA et le repère ANCOLS.
- [Découpage administratif 2025 de data.gouv.fr](https://www.data.gouv.fr/datasets/decoupage-administratif-1), fichiers départements et régions du COG. Périmètre des départements métropolitains et d’outre-mer. [Fiche de catalogue SNE](https://www.data.gouv.fr/datasets/demande-de-logement-social), mise à jour le 25 mai 2024.
- Carte issue des [contours des départements 2025 du Sandre](https://www.data.gouv.fr/datasets/departements-administratifs-au-1er-janvier-2025), ADMIN EXPRESS COG de l’IGN, sous Licence Ouverte 2.0. Les encarts utilisent des échelles indépendantes.

Pour mettre à jour la carte, télécharger et décompresser le GeoJSON du Sandre, puis générer les tracés avec ces deux commandes.

```sh
npx mapshaper Departement2025.geojson -filter-fields CdDepartement -simplify weighted interval=850m keep-shapes -o format=geojson precision=0.00001 contours.geojson
node scripts/build-map.mjs contours.geojson
```

Projet sous [Licence Ouverte 2.0](LICENSE).
