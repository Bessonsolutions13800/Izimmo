# IZIMMO

**Vendez mieux. Achetez autrement.** Plateforme immobilière intelligente pour le marché français : chaque vendeur dispose de son propre assistant immobilier numérique (9 € TTC/mois), les acheteurs recherchent gratuitement les biens selon leur état actuel ou leur potentiel de transformation.

Ce dépôt contient le **lot 1** de la feuille de route : socle technique, site vitrine immersif, espace vendeur complet, assistant à routage déterministe, matching, agenda et visites, espace acheteur et pilotage administrateur. Voir [docs/ROADMAP.md](docs/ROADMAP.md).

## Démarrage

```bash
pnpm install                      # génère aussi le client Prisma
cp .env.example .env              # puis renseigner DATABASE_URL
pnpm db:migrate                   # applique les migrations (extensions comprises)
pnpm db:seed                      # données et comptes de démonstration
pnpm dev                          # http://localhost:3000
```

PostgreSQL 16 avec les extensions `vector` (pgvector), `pg_trgm`, `btree_gist` et `unaccent` est requis.

## Comptes de démonstration

Mot de passe commun : `Demo-izimmo-2026`

| Rôle | E-mail |
|---|---|
| Vendeuse (et acheteuse) | vendeur@demo.izimmo.fr |
| Second vendeur | vendeur2@demo.izimmo.fr |
| Acheteuse | acheteur@demo.izimmo.fr |
| Agent immobilier | agent@demo.izimmo.fr |
| Administrateur | admin@demo.izimmo.fr |

Toutes les personnes, biens et transactions de démonstration sont fictifs. Les comparables d'estimation de démonstration sont synthétiques et identifiés comme tels ; `pnpm dvf:import` charge les vraies données DVF.

## Commandes

| Commande | Rôle |
|---|---|
| `pnpm typecheck` / `pnpm lint` | TypeScript strict, ESLint |
| `pnpm test` | Tests unitaires (routeur, qualification, créneaux, matching, estimation) |
| `pnpm test:integration` | Tests sur base réelle (double réservation simultanée, invalidation, objectif 90 % sans LLM) |
| `pnpm test:e2e` | Parcours Playwright (public, assistant, vendeur, permissions, responsive) |
| `pnpm dvf:import fichier.csv` | Import des Demandes de valeurs foncières |

## Documentation

[Architecture](docs/ARCHITECTURE.md) · [Modèle de données](docs/DATA_MODEL.md) · [Routage IA](docs/AI_ROUTING.md) · [Base de connaissances](docs/KNOWLEDGE_BASE.md) · [Matching](docs/MATCHING_ENGINE.md) · [Sécurité](docs/SECURITY.md) · [Conformité](docs/COMPLIANCE.md) · [Modèle économique](docs/BUSINESS_MODEL.md) · [Intégrations](docs/INTEGRATIONS.md) · [Multidiffusion](docs/MULTIDIFFUSION.md) · [Publicité](docs/ADVERTISING.md) · [Tests](docs/TESTING.md) · [Déploiement](docs/DEPLOYMENT.md) · [Feuille de route](docs/ROADMAP.md) · [Journal des modifications](CHANGELOG.md)
