# Modèle de données

Schéma : `prisma/schema.prisma`. Les noms suivent la section 30 du cahier des charges.

## Lot 1 (implémenté)
- **Utilisateurs** : User, UserRole (rôles multiples, éventuellement liés à une Organization), Session, Organization, OrganizationMember, SellerProfile, BuyerProfile, BuyerProject.
- **Immobilier** : Property, PropertyAddress (adresse exacte privée, `publicArea` publié), PropertyMedia (`isGenerated` pour signaler les images modifiées), PropertyDocument (toujours privé), PropertyValuation, DvfTransaction, PropertyListing (slug unique), PropertyTransformation, PropertyMatch (deux scores), Favorite, PurchaseOffer, Transaction, TransactionMilestone.
- **Assistant** : RealEstateAssistant, KnowledgeBase (une par bien + bases générales), KnowledgeEntry (statut, version, `dependsOn`, `embedding vector(256)`), KnowledgeVersion, PendingQuestion, ResponseTemplate, SemanticCache, Conversation (`workflow` = état de la machine de qualification), Message (`routeStage`, `usedLlm`), BuyerQualification (`verifiedFields`), AIRequestLog, AIUsageQuota.
- **Agenda** : Availability (récurrente, ponctuelle ou blocage), Visit, VisitPreparation, VisitFeedback.
- **Système** : SubscriptionPlan (prix administrables, TTC/HT), Subscription, FeatureFlag, Notification, ConsentRecord, AuditLog, RateLimitBucket.

## Contraintes SQL ajoutées à la main (migration `init`)
- `visit_no_overlap` : `EXCLUDE USING gist (propertyId =, tsrange(startsAt, endsAt) &&) WHERE status IN ('REQUESTED','CONFIRMED')`.
- `visit_valid_range` : fin postérieure au début.
- Index plein texte français et trigrammes sur les connaissances, index HNSW cosinus sur les embeddings.

## Lots suivants
PRO (RealEstateAgency, RealEstateMandate, AgencyBuyer, BuyerIntroduction, ProfessionalCollaboration, FeeAgreement…), Studio (PartnerCatalog, Product, DesignProject…), Leads (Partner, Lead, LeadPurchase, LeadDispute…), Diffusion (ListingChannel, ExternalListing, PublicationJob…), Publicité (AdvertisingCampaign, AdvertisingCreative…), Finance (PartnerWallet, Invoice, CreditNote…). Ils s'ajouteront par migrations successives sans modifier les tables existantes.
