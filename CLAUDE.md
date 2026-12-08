# Consignes pour les agents travaillant sur IZIMMO

@AGENTS.md

## Contexte
- Plateforme immobilière française, interface et contenus en français, devise euro, heure de Paris.
- Next.js 16 (App Router) **sans Cache Components** (`cacheComponents: false`) : les pages lisent la base à chaque requête. Le middleware s'appelle `src/proxy.ts`. Les `params`/`searchParams` sont des Promises.
- Prisma 7 avec adaptateur `@prisma/adapter-pg`, client généré dans `src/generated/prisma` (non versionné, régénéré par `postinstall`).

## Règles impératives (cahier des charges)
- Ne jamais appeler un LLM par défaut : tout passe par `src/lib/assistant/router.ts` (ordre déterministe). Le repli LLM exige `AI_LLM_ENABLED=true` + clé API.
- Ne jamais transformer une réponse générée en connaissance validée. Seul un humain valide (`addKnowledgeEntry`).
- L'assistant ne négocie pas, n'accepte aucune offre, ne signe rien, et se présente comme assistant numérique.
- Aucun critère discriminatoire dans la qualification ou le matching.
- Aucun partenariat (portail, enseigne, régie) affiché comme officiel sans accord signé. Fonctions non validées derrière `FeatureFlag`.
- Permissions vérifiées côté serveur (`requireRole`, `getOwnedProperty`) dans chaque action et page ; renvoyer 404 plutôt que 403.
- Aucune statistique ou conversion inventée.

## Avant de déclarer une tâche terminée
`pnpm typecheck && pnpm lint && pnpm test && pnpm test:integration && pnpm test:e2e`, puis vérification visuelle (desktop et mobile) et mise à jour de `CHANGELOG.md` et `docs/ROADMAP.md`.
