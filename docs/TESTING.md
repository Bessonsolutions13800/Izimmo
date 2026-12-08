# Tests

| Suite | Commande | Contenu |
|---|---|---|
| Unitaires (31) | `pnpm test` | Intentions et extraction de montants, routeur (10 questions du cahier des charges sans LLM, négociation refusée, sujets confidentiels, question en attente, FAQ avant LLM, refus du LLM), machine de qualification (pas de question reposée, reprise après question incidente), créneaux (tampons, heure d'été, blocages), matching (exemple garage → chambre, exclusions), estimation |
| Intégration (4) | `pnpm test:integration` | Base réelle : 3 réservations simultanées du même créneau → 1 seule acceptée ; contrainte d'exclusion PostgreSQL ; invalidation cache/connaissances ; ≥ 90 % des questions simples sans LLM |
| E2E (13) | `pnpm test:e2e` | Pages publiques et 404, sitemap, JSON-LD et canonical, recherche selon le potentiel, conversation + qualification + réservation, création → estimation → annonce → publication par un nouveau vendeur, tableau de bord, accès sans session, cloisonnement acheteur/vendeur et vendeur/vendeur, message de connexion neutre, absence de débordement mobile |

Les E2E utilisent les données de démonstration (`pnpm db:seed`). Variables : `E2E_BASE_URL` (serveur déjà lancé), `CHROME_PATH` (navigateur local).

Derniers résultats : 31/31 unitaires, 4/4 intégration, 13/13 E2E, TypeScript et ESLint sans erreur.
