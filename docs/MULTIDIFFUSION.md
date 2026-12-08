# Multidiffusion (lot 7)

Portails envisagés : Leboncoin Immobilier, Logic-Immo, SeLoger, Bien'ici, PAP, ParuVendu, Figaro Immobilier, Superimmo, Green-Acres. **Aucun accord à ce jour** : contrats, accès, formats et éligibilité particuliers/professionnels restent à vérifier portail par portail.

## Contrat d'adaptateur prévu
```ts
interface ListingChannelAdapter {
  validateListing(l): ValidationResult; mapListing(l): ChannelPayload;
  publishListing(p): ExternalRef; updateListing(ref, p): void; pauseListing(ref): void; deleteListing(ref): void;
  getPublicationStatus(ref): Status; importInquiries(since): Inquiry[]; getPerformanceMetrics(ref): Metrics;
}
```
Transports : REST, XML, JSON, CSV, (S)FTP autorisé, webhooks, prestataire agréé, export manuel. Aucun scraping. Jobs asynchrones (BullMQ) avec reprises et journaux. Statuts : non connecté, brouillon, attente, validation, publié, refusé, suspendu, expiré, retrait en cours, retiré, erreur. À la vente : suspension IZIMMO, demande de retrait sur chaque canal, confirmation, alerte en cas d'échec. Aucune statistique inventée.
