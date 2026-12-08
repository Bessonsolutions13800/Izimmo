# Architecture

## Pile technique (lot 1)
| Couche | Choix | Remarque |
|---|---|---|
| Application | Next.js 16 App Router, React 19, TypeScript strict | Rendu serveur, actions serveur, `proxy.ts` pour le contrôle d'accès optimiste |
| Style | Tailwind CSS 4 + design system maison (`src/app/globals.css`) | Polices auto-hébergées Bricolage Grotesque et Figtree |
| Animation | GSAP + ScrollTrigger | Chargés à la demande, désactivés si « réduire les animations » |
| Données | PostgreSQL 16, Prisma 7 (`@prisma/adapter-pg`) | Extensions pgvector, pg_trgm, btree_gist, unaccent |
| Tests | Vitest (unitaires, intégration), Playwright (E2E) | |

Prévu aux lots suivants (interfaces déjà posées quand c'est utile) : Redis + BullMQ (files de diffusion), S3 (médias et documents), Stripe (abonnements), MapLibre (carte), PostGIS (recherche géographique), Docker.

## Découpage
```
src/
  app/                  Routes (public, (auth), espace/*, annonce/[slug], biens, tarifs, (public)/[page])
    actions/            Actions serveur : auth, seller, public, admin — chaque action revérifie l'utilisateur
  components/           site/ (vitrine), home/ (sections immersives), app/ (espaces), listing/ (annonce)
  lib/
    auth/               Sessions opaques hachées en base, rôles multiples, contrôle de propriété
    assistant/          intents → structured → qualification → router → service (base + LLM)
    agenda/             Calcul des créneaux, réservation transactionnelle, fiche de préparation
    matching/           Moteur déterministe (pur) + recalcul en base
    property/           Estimation, génération d'annonce, requêtes
  content/              Contenus éditoriaux des pages publiques
prisma/                 Schéma, migrations (contraintes SQL manuelles), seed de démonstration
scripts/                Import DVF
tests/                  unit/, integration/, e2e/
```

## Principes
- **Logique pure séparée des accès base** : routeur, qualification, créneaux, matching et estimation sont des fonctions pures testées unitairement ; les services injectent la base.
- **Sécurité côté serveur** : `proxy.ts` ne fait qu'une redirection optimiste ; chaque page et action appelle `requireRole`/`getOwnedProperty`.
- **Multi-rôle** : `UserRole` (un utilisateur peut être vendeur et acheteur) ; la session porte le rôle actif.
- **Multi-tenant** : `Organization`/`OrganizationMember` posent l'isolation des agences (lot 4). Aujourd'hui, l'isolation se fait par propriétaire du bien.
- **Pas de Cache Components** : application très dynamique ; le cache se fait côté données (cache de réponses validées, index).

## Décisions
| Décision | Raison |
|---|---|
| Sessions opaques en base plutôt que JWT | Révocation immédiate, rôle actif modifiable, pas de secret à faire tourner |
| Embedding local (hashing trick, 256 dimensions) | Coût nul et déterministe ; interchangeable via l'abstraction fournisseurs |
| Contrainte d'exclusion GiST pour les visites | Seule garantie robuste contre les doubles réservations concurrentes |
| Pièce SVG pour l'animation au scroll | Angle de vue rigoureusement identique à chaque étape, sans photographies de tiers |
