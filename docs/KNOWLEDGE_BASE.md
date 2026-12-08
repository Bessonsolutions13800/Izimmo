# Base de connaissances

## Niveaux
| Niveau | Implémentation |
|---|---|
| Connaissances générales IZIMMO | `KnowledgeBase` scope `IZIMMO_GENERAL` |
| Connaissances immobilières validées | scope `REAL_ESTATE` |
| Connaissances du bien | une base indépendante par bien (scope `PROPERTY`) |
| FAQ personnalisée, cache validé | entrées du bien + `SemanticCache` |
| Vendeur, agence, partenaires | scopes `SELLER`, `AGENCY`, `PARTNER` prévus (lots 4-5) |

## Cycle d'enrichissement
1. L'assistant ne trouve pas de réponse fiable → `PendingQuestion` + notification.
2. Le vendeur répond (page « Questions des acheteurs » ou onglet Connaissances), choisit si la réponse est communicable.
3. La réponse devient une `KnowledgeEntry` **validée par un humain**, versionnée, indexée (plein texte + embedding).
4. L'acheteur qui avait posé la question reçoit la réponse dans sa conversation.
5. Les reformulations suivantes sont servies par la FAQ ou la recherche sémantique, sans LLM.

Une réponse générée par IA n'est jamais enregistrée comme connaissance validée.

## Invalidation
`invalidateForFields(propertyId, champs)` est appelé à chaque modification du bien : les entrées du cache et les connaissances qui déclarent ces champs dans `dependsOn` passent respectivement à `invalidatedAt` et `EXPIRED`. Le vendeur peut les revalider en un clic (« Toujours exacte »).
