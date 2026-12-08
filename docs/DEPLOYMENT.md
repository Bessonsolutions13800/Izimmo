# Déploiement

## Prérequis
PostgreSQL 16 managé **avec pgvector** (Neon, Supabase, Scaleway, OVHcloud…) — les extensions `pg_trgm`, `btree_gist` et `unaccent` sont créées par la migration initiale.

## Vercel
1. Importer le dépôt, framework Next.js, commande d'installation `pnpm install`.
2. Variables : `DATABASE_URL`, `APP_URL`, `AUTH_SECRET` (+ facultatives, voir `.env.example`).
3. Commande de build : `pnpm vercel-build` (génère le client, applique les migrations, construit).
4. Démonstration : définir `SEED_DEMO=true` pour charger les comptes de démonstration au premier déploiement (uniquement si la base est vide). Ne jamais l'activer en production.
5. `vercel.json` fixe la région Paris (`cdg1`), proche d'une base Neon en Europe.

## Ailleurs (Docker, VPS)
`pnpm install && pnpm db:migrate && pnpm build && pnpm start`. Prévoir un reverse proxy HTTPS ; la limitation de débit en base fonctionne sur plusieurs instances.

## Avant la production
Voir SECURITY.md (« À faire avant production ») et COMPLIANCE.md (validations juridiques).
