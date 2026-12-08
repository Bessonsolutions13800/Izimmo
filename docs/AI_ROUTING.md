# Routage IA (AI Router)

Code : `src/lib/assistant/router.ts` (pur), `service.ts` (base), `intents.ts`, `structured.ts`, `qualification.ts`, `providers.ts`.

## Ordre de traitement
1. **Détection d'intention** — expressions régulières sur texte normalisé (accents, ponctuation).
2. **Règles** — sujets confidentiels définis par le vendeur, négociation et demande d'humain (transmises au vendeur), demande de visite (qualification puis créneaux selon l'autonomie choisie).
3. **Réponses prédéfinies** — salutations, remerciements, procédure d'offre.
4. **Données structurées du bien** — modèles à variables (`La taxe foncière annuelle de ce bien est de [PROPERTY_TAX] €.`). Une donnée absente n'est jamais inventée : on passe à l'étape suivante.
5. **FAQ validée** — similarité trigramme + plein texte français sur les connaissances validées, publiques et non expirées (seuil 0,45).
6. **Cache exact** — réponses validées déjà servies, invalidées quand un champ dont elles dépendent change.
7. **Recherche sémantique** — pgvector, similarité cosinus ≥ 0,82.
8. **Modèle léger** puis 9. **modèle avancé** — uniquement si `AI_LLM_ENABLED=true` et une clé est fournie ; le modèle ne reçoit que les faits du bien, répond `JE_NE_SAIS_PAS` s'il ne peut pas conclure, et la question de l'acheteur est traitée comme donnée non fiable (protection contre l'injection de consignes).
10. **Intervention humaine** — question en attente + notification au vendeur ; sa réponse devient une connaissance validée.

## Mesure
Chaque message produit une ligne `AIRequestLog` (étape, intention, LLM oui/non, tokens, coût, latence). Le taux « sans LLM » est affiché au vendeur et à l'administrateur. Le test d'intégration `assistant de bout en bout` vérifie l'objectif de 90 % sur les questions simples du cahier des charges. Mesure sur la démonstration : 100 % sans LLM, 1 question sur 10 transmise au vendeur.

## Coûts
Pas d'IA illimitée : quotas par offre (`AIUsageQuota`, 150 réponses LLM/mois pour le vendeur par défaut), modèle léger par défaut, réponses de 300 tokens maximum.
