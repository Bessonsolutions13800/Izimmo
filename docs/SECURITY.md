# Sécurité

## En place
- Mots de passe bcrypt (coût 12), 10 caractères minimum.
- Sessions : jeton aléatoire 256 bits en cookie `httpOnly`, `SameSite=Lax`, `Secure` en production ; seul son SHA-256 est stocké ; révocation à la déconnexion.
- Permissions vérifiées côté serveur dans chaque page et action ; un bien d'un autre utilisateur renvoie « introuvable » (pas de fuite d'existence). Testé en E2E.
- Limitation de débit : échecs de connexion (8 / 15 min par IP et e-mail), inscriptions, messages à l'assistant, réservations.
- Validation des entrées (Zod + bornes numériques), requêtes SQL paramétrées uniquement.
- Protection CSRF des actions serveur Next.js (vérification d'origine), en-têtes `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.
- JSON-LD échappé, aucune donnée utilisateur injectée en HTML brut.
- Adresse exacte, documents, coordonnées des acheteurs : jamais publiés.
- Injection de consignes : le LLM est désactivé par défaut ; activé, il ne reçoit que des faits et traite la question comme donnée non fiable.
- Clés API uniquement côté serveur. Journal d'audit des actions sensibles.

## À faire avant production
MFA administrateur, politique de sécurité du contenu (CSP), stockage S3 avec URL signées et analyse antivirus des fichiers, Redis pour la limitation de débit distribuée, sauvegardes et tests de restauration, rotation des secrets, analyse des dépendances en CI, tests d'intrusion.
