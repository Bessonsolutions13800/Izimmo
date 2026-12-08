# Feuille de route

| Lot | Contenu | État |
|---|---|---|
| 1. Fondations | Architecture, données, auth multi-rôle, permissions, design system, vitrine immersive, pages publiques, SEO technique | ✅ Livré |
| 2. Immobilier | Espace vendeur, saisie guidée, estimation, annonce validée, publication, recherche (actuelle / potentiel), matching, agenda, visites, offres, espace acheteur | ✅ Livré (hors carte MapLibre, synchronisation d'agendas externes, messagerie libre vendeur ↔ acheteur, timeline notariale détaillée) |
| 3. Assistant | Routage déterministe, qualification, connaissances, invalidation, fiches de visite, mesure des coûts | ✅ Livré (hors questionnaire post-visite envoyé, relances, widget intégrable, canaux externes) |
| 4. PRO | Mandats, CRM, portefeuille acheteurs, propositions, collaboration, portail propriétaire | À faire |
| 5. Partners | Leads, consentements, distribution, portefeuille, facturation | À faire, validation juridique |
| 6. Studio | Avant/après réel, transformations, catalogues, aménagement, paniers, affiliation | À faire |
| 7. Diffusion et publicité | Connecteurs, exports, campagnes, attribution | À faire, accords requis |
| 8. Lancement | Stripe, S3, e-mails, MFA, CSP, SEO géographique, contenus juridiques validés | À faire |

## Décisions en attente de votre part
- Hébergeur et base PostgreSQL de production (pgvector requis).
- Compte Stripe, nom de domaine, adresse de contact.
- Fournisseur IA et budget mensuel si le repli LLM est activé.
- Conseil juridique (Hoguet, leads, RGPD) avant les lots 4 et 5.
