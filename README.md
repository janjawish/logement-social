# Logement social

Tableau de bord React et Vite des délais d’attribution et des demandes en attente par département.

```sh
npm ci
npm run dev
npm run build
```

Le build génère `dist/data/sne.json` à partir de `data/`. Le millésime est figé dans le dépôt et la génération fonctionne sans contacter les producteurs.

## Sources

- **Catalogue du ministère du Logement.** La [fiche SNE sur data.gouv.fr](https://www.data.gouv.fr/datasets/demande-de-logement-social), mise à jour le 25 mai 2024, pointe vers une ancienne URL. Le [portail statistique SNE](https://www.data.logement.gouv.fr/statistiques/resultat.action) propose des rapports communaux et intercommunaux avec un filtre régional. Son moteur affichait une mise à jour au 9 avril 2026.
- **Départements.** DGALN / DHUP, Infocentre SNE NUNIQUE univers complet, traitements [DREAL Provence-Alpes-Côte d’Azur](https://www.paca.developpement-durable.gouv.fr/bilan-2025-des-demandes-et-attributions-de-a16454.html). Page mise à jour le 19 octobre 2026. Le rapport date l’extraction du 20 février 2026. Le CSV reprend les totaux de l’ODS officiel, onglet « Demandes au 31 décembre 2025 », et les colonnes « Total » et « Tous modes » de l’onglet « Baux signés en 2025 ». Le stock est celui du premier choix géographique. Le délai local porte sur les baux signés, mutations comprises. Le périmètre couvre les six départements de la région.
- **Repère national.** [ANCOLS, tableau de bord 2025](https://www.ancols.fr/publications/statistiques-etudes/les-attributions-de-logements-sociaux1), tableau 1, ligne « Total », publié le 2 juin 2026. Le délai moyen publié pour les radiations pour attribution est de 599 jours, France hors Mayotte. Le build convertit les jours en mois sur la base de 365,2425 jours par an. L’interface soustrait ce repère du délai local avant d’arrondir l’écart à un dixième de mois.

La palette, la typographie Inter, la grille de cartes et le sélecteur natif adaptent les principes visuels de UI Vault. Déploiement Vercel avec le preset Vite et le dossier de sortie `dist`.

Projet sous [Licence Ouverte 2.0](LICENSE).