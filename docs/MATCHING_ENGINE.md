# Moteur de matching

Code : `src/lib/matching/engine.ts` (pur) et `service.ts` (recalcul en base).

## Deux scores
- **Compatibilité actuelle** : le bien tel qu'il est.
- **Compatibilité potentielle** : après la transformation la plus pertinente (ex. garage → chambre), si l'acheteur accepte des travaux, si le coût minimal tient dans son budget travaux et si prix + travaux ≤ budget + 5 %.

## Pondération (sur 100)
Budget 25 · localisation 25 · type 10 · surface 10 · chambres 20 · critères indispensables 10, plus un bonus plafonné à 5 pour les critères secondaires. Exclusions : hors secteur, type non recherché, prix > 115 % du budget.

## Exemple du cahier des charges
Projet : 4 chambres, 380 000 €, travaux jusqu'à 30 000 €. Maison 3 chambres à 349 000 € avec garage transformable (18 000 – 28 000 €) → 86 en l'état, 100 après transformation, avec explication, budget indicatif et contraintes (déclaration préalable).

## Recalcul
À la publication, au retrait, à toute modification d'un bien publié, à la création ou modification d'un projet acheteur. Aucun critère personnel (âge, origine, situation familiale…) n'entre dans le calcul. Aucun LLM.
