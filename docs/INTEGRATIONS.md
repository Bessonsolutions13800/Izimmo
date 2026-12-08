# Intégrations

Règle : documentation officielle, conditions d'accès, adaptateur, environnement de test identifié, variables d'environnement, contrat, tests d'erreurs et mode dégradé. Aucune clé, aucun partenariat inventés ; aucune dépense ni publication réelle sans validation.

| Intégration | État | Mode dégradé |
|---|---|---|
| DVF (data.gouv.fr, licence ouverte) | Script d'import `pnpm dvf:import` | Jeu de démonstration identifié comme non DVF |
| Anthropic (LLM) | Adaptateur `providers.ts`, désactivé | Routage déterministe + question au vendeur |
| Stripe | Modèle `Subscription` prêt, flag `stripe_billing` désactivé | Abonnements de démonstration sans encaissement |
| S3 | Variables prévues | Photos par URL https |
| SMTP / SMS / push | Notifications en base | Notifications dans l'application |
| Agenda externe (Google, Outlook) | Lot 2 | Agenda IZIMMO |
| WhatsApp Business, téléphonie | Lot 3, via API officielles | Messagerie IZIMMO |
| Portails, régies | Voir MULTIDIFFUSION.md et ADVERTISING.md | Export manuel |
