/** Contenus éditoriaux des pages publiques. Les pages légales sont des projets à faire valider par un juriste. */
export type Section = { title: string; body: string[] };
export type ContentPage = { title: string; description: string; lead: string; sections: Section[]; cta?: [string, string][]; draftLegal?: boolean };

export const PAGES: Record<string, ContentPage> = {
  vendre: {
    title: "Vendre son bien avec IZIMMO", description: "Vendez votre bien entre particuliers avec un assistant immobilier personnel, une estimation indicative et le suivi jusqu'au notaire, pour 9 € TTC par mois.",
    lead: "Vous gardez la main sur votre vente et votre prix. IZIMMO vous donne les outils d'un professionnel, sans commission sur le prix de vente.",
    sections: [
      { title: "Ce qui est inclus pour 9 € TTC par mois", body: ["Saisie guidée de votre bien, estimation indicative à partir des ventes comparables, proposition d'annonce que vous validez.", "Un assistant numérique qui répond aux acheteurs jour et nuit, qualifie leur projet et réserve les visites dans vos disponibilités.", "Une fiche de préparation avant chaque visite, la réception des offres écrites et le suivi de la vente jusqu'à la signature."] },
      { title: "Ce que l'assistant ne fera jamais", body: ["Il ne négocie pas, n'accepte aucune offre et ne signe rien à votre place. Il se présente toujours comme un assistant numérique.", "Quand il ne connaît pas la réponse, il vous pose la question. Votre réponse est enregistrée et réutilisée."] },
      { title: "Sans engagement", body: ["L'abonnement est mensuel et résiliable à tout moment. Aucune commission n'est prélevée sur le prix de vente."] },
    ],
    cta: [["/inscription?profil=vendeur", "Créer mon assistant immobilier"], ["/tarifs", "Voir les tarifs"]],
  },
  acheter: {
    title: "Acheter avec IZIMMO", description: "Recherchez des biens vendus entre particuliers, selon leur état actuel ou leur potentiel de transformation.",
    lead: "Décrivez votre projet une fois : IZIMMO vous propose les biens compatibles, y compris ceux qui le deviendraient après des travaux raisonnables.",
    sections: [
      { title: "Gratuit pour les acheteurs", body: ["Recherche, projet immobilier, matching, favoris, messagerie avec l'assistant de chaque bien et réservation de visites."] },
      { title: "Le potentiel, pas seulement l'existant", body: ["Une maison de trois chambres avec un garage transformable peut répondre à un projet de quatre chambres. IZIMMO vous l'indique avec un budget indicatif et les contraintes à vérifier."] },
    ],
    cta: [["/biens", "Trouver mon futur logement"], ["/inscription", "Créer mon compte"]],
  },
  pro: {
    title: "IZIMMO PRO pour les professionnels de l'immobilier", description: "CRM, mandats, portefeuille acheteurs, matching global et assistant multi-biens pour agents, agences et mandataires, 299 € HT par mois.",
    lead: "Pour les agents, agences, mandataires et réseaux : 299 € HT par mois.",
    sections: [
      { title: "Vos outils", body: ["CRM immobilier, gestion des mandats simples, exclusifs et semi-exclusifs, publication des biens clients, portefeuille acheteurs et matching global.", "Assistant immobilier professionnel multi-biens, agenda individuel et collectif, studio de valorisation, statistiques commerciales et gestion des collaborateurs."] },
      { title: "Collaborer sans rien imposer", body: ["Proposez vos acheteurs aux vendeurs particuliers et collaborez entre agences. Chaque mise en relation est autorisée explicitement ; aucun mandat n'est créé automatiquement."] },
      { title: "Accès vérifié", body: ["Les contacts privés sont accessibles après vérification de votre SIRET, de votre carte professionnelle et de votre assurance."] },
      { title: "Calendrier", body: ["IZIMMO PRO est en cours de développement (lot 4 de la feuille de route). Créez votre compte pour être prévenu de l'ouverture."] },
    ],
    cta: [["/contact", "Être recontacté"]],
  },
  partenaires: {
    title: "IZIMMO Partners", description: "Recevez des demandes qualifiées de vendeurs et d'acheteurs : diagnostics, financement, assurance, rénovation, déménagement.",
    lead: "Diagnostiqueurs, courtiers, banques, assureurs, artisans, architectes, déménageurs : recevez des demandes réelles, exprimées et consenties.",
    sections: [
      { title: "Des demandes, pas des fichiers", body: ["Un lead n'est proposé qu'après une demande explicite de l'utilisateur et son accord pour être mis en relation. Pas de démarchage à froid."] },
      { title: "Modèles de facturation", body: ["Au lead, au rendez-vous, par abonnement ou portefeuille prépayé, en exclusivité ou partagé. Les tarifs dépendent de la catégorie, du secteur et du niveau de qualification."] },
      { title: "Ouverture", body: ["Le module Partners ouvrira après validation juridique (lot 5 de la feuille de route)."] },
    ],
    cta: [["/contact", "Devenir partenaire"]],
  },
  studio: {
    title: "IZIMMO Studio", description: "Valorisation de photos, simulations de transformation et aménagement avec des produits réels, pour vendeurs et acheteurs.",
    lead: "Montrez ce que le bien peut devenir, sans jamais masquer ce qu'il est.",
    sections: [
      { title: "Valoriser", body: ["Luminosité, désencombrement, retrait du mobilier, home staging, couleurs et revêtements. Les photos originales sont toujours conservées et les images modifiées toujours signalées."] },
      { title: "Transformer", body: ["Garage en chambre, combles, cuisine ouverte, extension, terrasse, piscine : simulations accompagnées d'un budget indicatif et des contraintes techniques et administratives. Aucune garantie sans étude."] },
      { title: "Aménager", body: ["Composition d'une pièce avec des produits réels issus de catalogues autorisés, budget global et liste d'achats. Les enseignes ne sont citées qu'en cas d'accord signé."] },
      { title: "Calendrier", body: ["Le Studio est développé dans le lot 6 de la feuille de route."] },
    ],
  },
  multidiffusion: {
    title: "Multidiffusion IZIMMO", description: "Une fiche unique pour publier votre bien sur plusieurs canaux, via des accès contractuels uniquement.",
    lead: "Une fiche, plusieurs canaux : portails immobiliers, réseaux sociaux et régies publicitaires.",
    sections: [
      { title: "Uniquement des accès autorisés", body: ["Chaque portail est connecté par API, flux ou prestataire agréé, selon les contrats disponibles. Aucun scraping ni automatisation interdite."] },
      { title: "Synchronisation et retrait", body: ["Modification du prix, suspension, retrait : chaque changement est répercuté et chaque retrait est confirmé canal par canal."] },
      { title: "État actuel", body: ["Aucun accord n'est signé à ce jour avec un portail ou une régie. Le module est prévu au lot 7 de la feuille de route."] },
    ],
  },
  fonctionnement: {
    title: "Comment fonctionne IZIMMO", description: "De la première intention immobilière à la signature chez le notaire : le parcours IZIMMO pas à pas.",
    lead: "IZIMMO accompagne vendeurs et acheteurs de la première idée jusqu'à la remise des clés.",
    sections: [
      { title: "1. Le vendeur décrit son bien", body: ["Saisie guidée, estimation indicative, annonce proposée puis validée par le vendeur."] },
      { title: "2. L'assistant prend le relais", body: ["Il répond aux acheteurs à partir des données du bien et des réponses validées du vendeur, sans IA générative dans la grande majorité des cas."] },
      { title: "3. Les bons acheteurs se présentent", body: ["Le matching rapproche chaque bien des projets compatibles, en l'état ou après transformation."] },
      { title: "4. Visites et offres", body: ["Réservation sans double réservation, fiche de préparation, offres écrites et contre-propositions."] },
      { title: "5. Jusqu'au notaire", body: ["Avant-contrat, délai de rétractation, conditions suspensives, acte authentique."] },
    ],
  },
  faq: {
    title: "Questions fréquentes", description: "Tout savoir sur IZIMMO : abonnement vendeur, assistant numérique, estimation, visites et offres.",
    lead: "Les réponses aux questions que l'on nous pose le plus.",
    sections: [
      { title: "L'assistant est-il un agent immobilier ?", body: ["Non. C'est un assistant numérique mis à disposition du vendeur. Il n'est pas habilité à négocier, à accepter une offre ni à signer un mandat."] },
      { title: "L'estimation vaut-elle expertise ?", body: ["Non. C'est une fourchette indicative calculée à partir de ventes comparables, avec la date des données et un niveau de confiance. Le prix reste le choix du vendeur."] },
      { title: "IZIMMO prend-il une commission ?", body: ["Non. Le vendeur paie un abonnement de 9 € TTC par mois, sans commission sur le prix de vente."] },
      { title: "Mes données sont-elles partagées ?", body: ["L'adresse exacte et les documents restent privés. Vos coordonnées ne sont transmises au vendeur que lorsque vous réservez une visite."] },
      { title: "Les images modifiées sont-elles signalées ?", body: ["Oui, toujours. Les photos originales restent consultables."] },
    ],
  },
  guides: {
    title: "Guides immobiliers", description: "Guides pratiques pour vendre ou acheter un bien entre particuliers en France.",
    lead: "Des repères clairs pour vendre ou acheter entre particuliers.",
    sections: [
      { title: "Les diagnostics obligatoires", body: ["DPE, électricité, gaz, plomb, amiante, termites, état des risques : leur liste dépend de l'âge et de la situation du bien. Le dossier de diagnostic technique est annexé à l'avant-contrat."] },
      { title: "Fixer le bon prix", body: ["Comparez votre bien aux ventes récentes du secteur (données DVF), tenez compte de son état et de ses atouts. Un prix trop haut allonge la vente."] },
      { title: "Du compromis à l'acte", body: ["Après l'avant-contrat, l'acheteur dispose de 10 jours de rétractation. Il faut ensuite compter environ trois mois jusqu'à l'acte authentique."] },
    ],
    cta: [["/faq", "Questions fréquentes"]],
  },
  contact: {
    title: "Contact", description: "Contacter l'équipe IZIMMO.",
    lead: "Une question sur IZIMMO, un partenariat, une demande presse ?",
    sections: [{ title: "Nous écrire", body: [process.env.CONTACT_EMAIL ? `Écrivez-nous à ${process.env.CONTACT_EMAIL}.` : "Le formulaire de contact sera activé avec la configuration de l'envoi d'e-mails. En attendant, les utilisateurs connectés peuvent échanger avec le support depuis leur espace."] }],
  },
  "mentions-legales": {
    title: "Mentions légales", description: "Mentions légales du site IZIMMO.", draftLegal: true, lead: "Informations relatives à l'éditeur et à l'hébergeur du site.",
    sections: [
      { title: "Éditeur", body: ["Raison sociale, forme, capital, siège, RCS et SIRET : à compléter.", "Directeur de la publication : à compléter."] },
      { title: "Hébergement", body: ["Hébergeur, adresse et coordonnées : à compléter selon l'infrastructure retenue."] },
      { title: "Statut", body: ["IZIMMO est un éditeur de logiciel et de services de mise en relation autorisée. IZIMMO n'exerce pas l'activité d'intermédiaire immobilier au sens de la loi Hoguet."] },
    ],
  },
  "conditions-generales": {
    title: "Conditions générales", description: "Conditions générales d'utilisation et de vente d'IZIMMO.", draftLegal: true, lead: "Règles d'utilisation du service et conditions des abonnements.",
    sections: [
      { title: "Objet", body: ["Les présentes conditions encadrent l'accès à la plateforme IZIMMO et la souscription aux abonnements Vendeur et PRO."] },
      { title: "Abonnements", body: ["Vendeur : 9 € TTC par mois, sans engagement, sans commission sur le prix de vente. PRO : 299 € HT par mois. Les quotas inclus sont indiqués dans l'espace abonnement."] },
      { title: "Assistant numérique", body: ["L'assistant est un outil logiciel. Il ne représente pas le vendeur juridiquement et ne peut conclure aucun engagement."] },
      { title: "Estimations et simulations", body: ["Les estimations et simulations sont indicatives et ne constituent ni une expertise ni un engagement."] },
    ],
  },
  confidentialite: {
    title: "Politique de confidentialité", description: "Comment IZIMMO traite vos données personnelles.", draftLegal: true, lead: "Les données que nous traitons, pourquoi, et vos droits.",
    sections: [
      { title: "Données traitées", body: ["Compte (identité, e-mail), données des biens, conversations avec les assistants, projets d'achat déclaratifs, réservations de visites."] },
      { title: "Finalités et bases légales", body: ["Exécution du contrat (fonctionnement du service), consentement (communications commerciales, mises en relation partenaires), intérêt légitime (sécurité, prévention de la fraude)."] },
      { title: "Minimisation", body: ["Aucun critère personnel ou discriminatoire n'est utilisé dans le matching. Les informations financières sont déclaratives et ne sont jamais utilisées à des fins publicitaires."] },
      { title: "Vos droits", body: ["Accès, rectification, effacement, portabilité, opposition et retrait du consentement, depuis votre espace ou auprès du délégué à la protection des données (coordonnées à compléter). Réclamation possible auprès de la CNIL."] },
    ],
  },
  cookies: {
    title: "Gestion des cookies", description: "Les cookies utilisés par IZIMMO.", draftLegal: true, lead: "IZIMMO n'utilise à ce jour que des cookies strictement nécessaires.",
    sections: [
      { title: "Cookies nécessaires", body: ["izimmo_session : maintien de votre connexion (30 jours).", "izimmo_visitor : rattachement de votre conversation avec l'assistant d'un bien (6 mois)."] },
      { title: "Mesure d'audience et publicité", body: ["Aucun cookie de mesure d'audience ou publicitaire n'est déposé. Leur ajout éventuel sera soumis à votre consentement préalable."] },
    ],
  },
};
