/**
 * Données de démonstration IZIMMO. Toutes les personnes, biens et transactions sont fictifs.
 * Les comparables d'estimation sont un jeu synthétique explicitement identifié comme tel :
 * en production, ils sont remplacés par l'import DVF officiel (scripts/import-dvf.ts).
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import { embed, toPgVector } from "../src/lib/assistant/embedding";
import { normalize } from "../src/lib/assistant/intents";
import { computeMatch } from "../src/lib/matching/engine";
import { generateListing } from "../src/lib/property/listing";
import { estimate, CONDITION_ADJUSTMENT } from "../src/lib/property/valuation";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const DEMO_PASSWORD = "Demo-izimmo-2026";
const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&q=80`;

// Générateur pseudo-aléatoire déterministe : le jeu de démonstration est reproductible.
let seed = 42;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);

async function reset() {
  const tables = await db.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  await db.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);
}

async function main() {
  // Au déploiement (SEED_DEMO=true), on ne recharge la démo que si la base est vide.
  if (process.argv.includes("--if-empty") && (await db.user.count()) > 0) {
    console.log("Base déjà initialisée : données de démonstration conservées.");
    return;
  }
  await reset();
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  // ── Offres et réglages administrables ──
  await db.subscriptionPlan.createMany({
    data: [
      { key: "buyer_free", name: "IZIMMO Acheteur", audience: "buyer", priceCents: 0, taxMode: "TTC", includedProperties: 0, aiSimulationsPerMonth: 5 },
      { key: "seller_monthly", name: "IZIMMO Vendeur", audience: "seller", priceCents: 900, taxMode: "TTC", includedProperties: 1, aiSimulationsPerMonth: 20 },
      { key: "pro_monthly", name: "IZIMMO PRO", audience: "pro", priceCents: 29900, taxMode: "HT", includedProperties: 200, aiSimulationsPerMonth: 300 },
    ],
  });
  await db.aIUsageQuota.createMany({
    data: [
      { planKey: "seller_monthly", feature: "llm_messages", monthlyMax: 150 },
      { planKey: "seller_monthly", feature: "image_simulations", monthlyMax: 20 },
      { planKey: "buyer_free", feature: "image_simulations", monthlyMax: 5 },
    ],
  });
  await db.featureFlag.createMany({
    data: [
      { key: "llm_fallback", enabled: false, description: "Repli sur un modèle IA génératif quand aucune réponse déterministe n'existe" },
      { key: "stripe_billing", enabled: false, description: "Paiement réel des abonnements (Stripe) — désactivé tant que le compte n'est pas configuré" },
      { key: "multidiffusion", enabled: false, description: "Connecteurs portails — aucun accord signé à ce jour" },
      { key: "ads", enabled: false, description: "Campagnes publicitaires — validation juridique requise" },
      { key: "partner_leads", enabled: false, description: "Vente de leads — validation juridique requise" },
    ],
  });
  await db.responseTemplate.createMany({
    data: [
      { intent: "property_tax", template: "La taxe foncière annuelle de ce bien est de [PROPERTY_TAX] €.", variables: ["PROPERTY_TAX"], dependsOn: ["propertyTax"] },
      { intent: "price", template: "Le prix demandé pour ce bien est de [PRICE].", variables: ["PRICE"], dependsOn: ["askingPrice"] },
      { intent: "area", template: "La surface habitable est de [AREA].", variables: ["AREA"], dependsOn: ["livingArea"] },
    ],
  });

  // ── Connaissances générales IZIMMO et immobilières validées ──
  const general = await db.knowledgeBase.create({ data: { scope: "IZIMMO_GENERAL", name: "Connaissances générales IZIMMO" } });
  const realEstate = await db.knowledgeBase.create({ data: { scope: "REAL_ESTATE", name: "Connaissances immobilières validées" } });
  const generalEntries: [string, string, string][] = [
    [general.id, "Qui êtes-vous, êtes-vous un agent immobilier ?", "Je suis un assistant numérique mis à disposition du vendeur par IZIMMO. Je ne suis pas un agent immobilier et je ne peux pas m'engager au nom du vendeur."],
    [general.id, "Y a-t-il des frais d'agence ?", "Non : ce bien est vendu directement par son propriétaire via IZIMMO, sans commission d'agence. Les frais de notaire restent à la charge de l'acheteur."],
    [realEstate.id, "À combien s'élèvent les frais de notaire ?", "Dans l'ancien, les frais d'acquisition représentent en général 7 à 8 % du prix. Le notaire vous communiquera le montant exact."],
    [realEstate.id, "Combien de temps dure une vente après le compromis ?", "Il faut compter en général environ trois mois entre l'avant-contrat et l'acte définitif, notamment pour l'obtention du prêt et les formalités du notaire."],
    [realEstate.id, "Quel est le délai de rétractation ?", "L'acheteur non professionnel d'un logement dispose d'un délai de rétractation de 10 jours après la notification de l'avant-contrat."],
  ];
  for (const [kb, q, a] of generalEntries) await addEntry(kb, q, a, null);

  // ── Comparables de démonstration (non DVF) ──
  const markets: { city: string; postalCode: string; type: "HOUSE" | "APARTMENT"; ppm: number }[] = [
    { city: "Istres", postalCode: "13800", type: "HOUSE", ppm: 3150 },
    { city: "Martigues", postalCode: "13500", type: "HOUSE", ppm: 3650 },
    { city: "Aix-en-Provence", postalCode: "13090", type: "HOUSE", ppm: 5400 },
    { city: "Salon-de-Provence", postalCode: "13300", type: "HOUSE", ppm: 3450 },
    { city: "Marseille", postalCode: "13008", type: "APARTMENT", ppm: 5100 },
  ];
  const dvf: Prisma.DvfTransactionCreateManyInput[] = [];
  for (const m of markets) {
    for (let i = 0; i < 18; i++) {
      const area = Math.round((m.type === "HOUSE" ? 85 : 45) + rand() * (m.type === "HOUSE" ? 90 : 50));
      const ppm = m.ppm * (0.85 + rand() * 0.3);
      dvf.push({
        source: "Jeu de démonstration IZIMMO (non issu de DVF)", mutationAt: new Date(2025, Math.floor(rand() * 12), 1 + Math.floor(rand() * 27)),
        price: Math.round((ppm * area) / 1000) * 1000, livingArea: area, rooms: Math.max(2, Math.round(area / 25)), type: m.type, postalCode: m.postalCode, city: m.city,
      });
    }
  }
  await db.dvfTransaction.createMany({ data: dvf });

  // ── Comptes de démonstration par rôle ──
  const mkUser = (email: string, firstName: string, lastName: string, roles: Prisma.UserRoleCreateWithoutUserInput[]) =>
    db.user.create({ data: { email, firstName, lastName, passwordHash, emailVerified: new Date(), roles: { create: roles } } });

  const seller = await mkUser("vendeur@demo.izimmo.fr", "Claire", "Dumas", [{ role: "SELLER" }, { role: "BUYER" }]);
  await db.sellerProfile.create({ data: { userId: seller.id, city: "Istres" } });
  const seller2 = await mkUser("vendeur2@demo.izimmo.fr", "Marc", "Olivier", [{ role: "SELLER" }]);
  const buyer = await mkUser("acheteur@demo.izimmo.fr", "Léa", "Martin", [{ role: "BUYER" }]);
  await db.buyerProfile.create({ data: { userId: buyer.id } });
  const admin = await mkUser("admin@demo.izimmo.fr", "Admin", "IZIMMO", [{ role: "ADMIN" }, { role: "SUPPORT" }]);
  const agency = await db.organization.create({ data: { kind: "AGENCY", name: "Agence Démo Provence", siret: "00000000000000" } });
  await mkUser("agent@demo.izimmo.fr", "Hugo", "Bernard", [{ role: "AGENT", organization: { connect: { id: agency.id } } }]);

  const sellerPlan = await db.subscriptionPlan.findUniqueOrThrow({ where: { key: "seller_monthly" } });
  for (const u of [seller, seller2]) {
    await db.subscription.create({ data: { userId: u.id, planId: sellerPlan.id, status: "ACTIVE", provider: "demo", currentPeriodEnd: new Date(Date.now() + 25 * 864e5) } });
  }
  for (const u of [seller, seller2, buyer, admin]) {
    await db.consentRecord.create({ data: { userId: u.id, purpose: "cgu", granted: true } });
  }

  // ── Biens ──
  type Demo = {
    owner: string; city: string; postalCode: string; publicArea: string; lat: number; lng: number; type: "HOUSE" | "APARTMENT" | "VILLA";
    data: Partial<Prisma.PropertyUncheckedCreateInput>; photos: [string, string][]; transformations?: Omit<Prisma.PropertyTransformationCreateManyInput, "propertyId">[];
    faq?: [string, string, string[]?][]; confidential?: string[];
  };
  const demos: Demo[] = [
    {
      owner: seller.id, city: "Istres", postalCode: "13800", publicArea: "Entressen", lat: 43.553, lng: 4.94, type: "HOUSE",
      data: {
        livingArea: 120, landArea: 600, rooms: 5, bedrooms: 3, bathrooms: 1, yearBuilt: 1998, condition: "GOOD", heating: "Pompe à chaleur air/eau (2020)",
        energyClass: "C", ghgClass: "B", energyCostMin: 1100, energyCostMax: 1550, propertyTax: 1450, hasGarage: true, hasGarden: true, hasFiber: true,
        parking: "Garage de 18 m² et 2 places devant la maison", orientation: "Sud", worksDone: "Toiture refaite en 2021, pompe à chaleur en 2020",
        equipment: ["Cuisine équipée", "Volets roulants électriques", "Arrosage automatique"], askingPrice: 349000,
      },
      photos: [["photo-1600566753190-17f0baa2a6c3", "Façade contemporaine en bois et béton"], ["photo-1600210492486-724fe5c67fb0", "Séjour lumineux"], ["photo-1484154218962-a197022b5858", "Cuisine équipée"], ["photo-1505693416388-ac5ce068fe85", "Chambre parentale"]],
      transformations: [
        { kind: "garage_to_bedroom", label: "Garage transformé en chambre", description: "Aménagement du garage de 18 m² en quatrième chambre avec fenêtre sur jardin.", budgetMin: 18000, budgetMax: 28000, addsBedroom: true, addsArea: 16, constraints: "Déclaration préalable de travaux ; vérifier le PLU pour le stationnement" },
        { kind: "open_kitchen", label: "Cuisine ouverte sur séjour", description: "Ouverture de la cloison entre cuisine et séjour.", budgetMin: 8000, budgetMax: 15000, constraints: "Vérifier si le mur est porteur (étude d'un professionnel)" },
      ],
      faq: [["Le quartier est-il calme ?", "Oui, la maison est dans une impasse résidentielle, sans passage.", []], ["Y a-t-il une école à proximité ?", "L'école primaire d'Entressen est à environ 600 m, accessible à pied.", []]],
      confidential: ["motif de la vente", "pourquoi vendez-vous"],
    },
    {
      owner: seller2.id, city: "Martigues", postalCode: "13500", publicArea: "Ferrières", lat: 43.405, lng: 5.049, type: "VILLA",
      data: {
        livingArea: 160, landArea: 900, rooms: 6, bedrooms: 4, bathrooms: 2, yearBuilt: 2012, condition: "EXCELLENT", heating: "Plancher chauffant, pompe à chaleur",
        energyClass: "B", ghgClass: "A", energyCostMin: 900, energyCostMax: 1300, propertyTax: 2300, hasGarage: true, hasPool: true, hasGarden: true, hasFiber: true,
        parking: "Garage double", orientation: "Sud-Ouest", equipment: ["Piscine 10 × 4", "Domotique", "Climatisation"], askingPrice: 649000,
      },
      photos: [["photo-1600596542815-ffad4c1539a9", "Villa contemporaine et piscine"], ["photo-1600607687939-ce8a6c25118c", "Séjour ouvert"], ["photo-1616594039964-ae9021a400a0", "Suite parentale"]],
      transformations: [{ kind: "pool_house", label: "Pool-house avec cuisine d'été", description: "Construction d'un pool-house de 20 m².", budgetMin: 25000, budgetMax: 45000, constraints: "Permis ou déclaration selon surface" }],
    },
    {
      owner: seller.id, city: "Aix-en-Provence", postalCode: "13090", publicArea: "Jas de Bouffan", lat: 43.527, lng: 5.42, type: "HOUSE",
      data: {
        livingArea: 140, landArea: 450, rooms: 6, bedrooms: 4, bathrooms: 2, yearBuilt: 2008, condition: "EXCELLENT", heating: "Pompe à chaleur",
        energyClass: "B", ghgClass: "A", energyCostMin: 1000, energyCostMax: 1400, propertyTax: 2600, hasGarden: true, hasFiber: true, hasPool: true,
        parking: "2 places privatives", orientation: "Sud", equipment: ["Piscine", "Double vitrage", "Cellier"], askingPrice: 789000,
      },
      photos: [["photo-1580587771525-78b9dba3b914", "Maison d'architecte et piscine"], ["photo-1502005229762-cf1b2da7c5d6", "Escalier suspendu"], ["photo-1586023492125-27b2c045efd7", "Coin salon"]],
    },
    {
      owner: seller2.id, city: "Salon-de-Provence", postalCode: "13300", publicArea: "Centre", lat: 43.64, lng: 5.097, type: "HOUSE",
      data: {
        livingArea: 105, landArea: 380, rooms: 4, bedrooms: 3, bathrooms: 1, yearBuilt: 1985, condition: "TO_REFRESH", heating: "Gaz de ville",
        energyClass: "D", ghgClass: "D", energyCostMin: 1600, energyCostMax: 2200, propertyTax: 1300, hasGarden: true, hasGarage: true, hasFiber: false,
        parking: "Garage", orientation: "Est", worksNeeded: "Rafraîchissement des peintures et de la salle de bain", equipment: ["Combles aménageables"], askingPrice: 335000,
      },
      photos: [["photo-1613490493576-7fde63acd811", "Maison et jardin"], ["photo-1600210492486-724fe5c67fb0", "Séjour"]],
      transformations: [{ kind: "attic", label: "Aménagement des combles en chambre", description: "Création d'une chambre et d'une salle d'eau sous les combles.", budgetMin: 30000, budgetMax: 45000, addsBedroom: true, addsArea: 25, constraints: "Vérifier la hauteur sous plafond et la charpente" }],
    },
    {
      owner: seller.id, city: "Marseille", postalCode: "13008", publicArea: "Périer", lat: 43.272, lng: 5.383, type: "APARTMENT",
      data: {
        livingArea: 72, rooms: 3, bedrooms: 2, bathrooms: 1, yearBuilt: 1970, condition: "GOOD", heating: "Individuel électrique",
        energyClass: "D", ghgClass: "B", energyCostMin: 1200, energyCostMax: 1700, propertyTax: 1100, monthlyCharges: 180, isCondo: true, condoLots: 42, condoProceedings: false,
        hasFiber: true, parking: "Place de parking en sous-sol", orientation: "Sud-Est", equipment: ["Balcon 8 m²", "Ascenseur", "Gardien"], askingPrice: 365000,
      },
      photos: [["photo-1600607687939-ce8a6c25118c", "Séjour avec balcon"], ["photo-1484154218962-a197022b5858", "Cuisine"]],
    },
  ];

  const propertyIds: string[] = [];
  for (const d of demos) {
    const property = await db.property.create({
      data: {
        ownerId: d.owner, type: d.type, status: "PUBLISHED", wizardStep: 6, ...d.data,
        address: { create: { postalCode: d.postalCode, city: d.city, publicArea: d.publicArea, latitude: d.lat, longitude: d.lng, street: "Adresse privée (démo)" } },
        media: { create: d.photos.map(([id, alt], i) => ({ url: img(id), alt, position: i })) },
        documents: { create: [{ kind: "dpe", name: "Diagnostic de performance énergétique.pdf" }, { kind: "taxe_fonciere", name: "Avis de taxe foncière.pdf" }] },
        transformations: d.transformations ? { createMany: { data: d.transformations } } : undefined,
        assistant: { create: { firstName: d.owner === seller.id ? "Camille" : "Louis", confidentialTopics: d.confidential ?? [] } },
        knowledgeBase: { create: { scope: "PROPERTY", name: "Connaissances du bien" } },
        availabilities: {
          create: [
            { weekday: 3, startMinute: 17 * 60, endMinute: 19 * 60 },
            { weekday: 6, startMinute: 9 * 60 + 30, endMinute: 12 * 60 + 30 },
            { weekday: 6, startMinute: 14 * 60, endMinute: 17 * 60 },
          ],
        },
      },
      include: { knowledgeBase: true },
    });
    propertyIds.push(property.id);
    for (const [q, a, deps] of d.faq ?? []) await addEntry(property.knowledgeBase!.id, q, a, d.owner, deps);

    const comps = (await db.dvfTransaction.findMany({ where: { postalCode: d.postalCode } })).map((c) => ({ ...c, rooms: c.rooms }));
    const v = estimate(d.data.livingArea as number, comps, CONDITION_ADJUSTMENT[d.data.condition as string] ?? 0);
    if (v) {
      await db.propertyValuation.create({
        data: {
          propertyId: property.id, low: v.low, median: v.median, high: v.high, pricePerSqm: v.pricePerSqm, comparablesCount: v.comparablesCount,
          confidence: v.confidence, dataSource: v.source, dataDate: v.dataDate, comparables: v.comparables as unknown as Prisma.InputJsonValue,
        },
      });
    }

    const gen = generateListing({ ...property, city: d.city, publicArea: d.publicArea, transformationsCount: d.transformations?.length ?? 0 });
    await db.propertyListing.create({
      data: {
        propertyId: property.id, slug: `${d.type === "APARTMENT" ? "appartement" : "maison"}-${d.city.toLowerCase().replace(/[^a-z]+/g, "-")}-${property.id.slice(-6)}`,
        status: "PUBLISHED", title: gen.title, description: gen.description, highlights: gen.highlights, validatedAt: new Date(), publishedAt: new Date(Date.now() - rand() * 20 * 864e5),
        views: Math.round(80 + rand() * 400),
      },
    });
  }

  // ── Projets acheteurs et matchings ──
  const projects = await Promise.all([
    db.buyerProject.create({ data: { userId: buyer.id, name: "Maison familiale Istres", budgetMax: 380000, budgetTotal: 410000, worksBudget: 30000, cities: ["Istres", "Salon-de-Provence"], types: ["HOUSE", "VILLA"], minArea: 100, minBedrooms: 4, mustHave: ["jardin"], niceToHave: ["garage"], acceptsWorks: true, financingStatus: "loan_approved", timeline: "3_months", needsToSell: false } }),
    db.buyerProject.create({ data: { userId: seller.id, name: "Pied-à-terre Marseille", budgetMax: 400000, cities: ["Marseille"], types: ["APARTMENT"], minArea: 60, minBedrooms: 2, acceptsWorks: false } }),
  ]);
  const props = await db.property.findMany({ where: { id: { in: propertyIds } }, include: { address: true, transformations: true } });
  for (const p of props) for (const q of projects) {
    const r = computeMatch({ price: p.askingPrice, city: p.address!.city, postalCode: p.address!.postalCode, type: p.type, livingArea: p.livingArea, bedrooms: p.bedrooms, equipment: p.equipment, hasGarage: p.hasGarage, hasGarden: p.hasGarden, hasPool: p.hasPool, transformations: p.transformations }, q);
    if (!r.excluded) {
      await db.propertyMatch.create({ data: { propertyId: p.id, buyerProjectId: q.id, scoreCurrent: r.scoreCurrent, scorePotential: r.scorePotential, explanation: { items: r.explanation, transformation: r.transformation ?? null } as Prisma.InputJsonValue } });
    }
  }
  await db.favorite.create({ data: { userId: buyer.id, propertyId: propertyIds[0] } });

  console.log(`✔ Données de démonstration créées — mot de passe commun : ${DEMO_PASSWORD}`);
}

async function addEntry(knowledgeBaseId: string, question: string, answer: string, validatedById: string | null, dependsOn: string[] = []) {
  const e = await db.knowledgeEntry.create({
    data: {
      knowledgeBaseId, question, answer, dependsOn, status: "VALIDATED", validatedAt: new Date(), validatedById, source: validatedById ? "seller" : "izimmo",
      keywords: normalize(question).split(" ").filter((w) => w.length > 3), versions: { create: { version: 1, answer } },
    },
  });
  await db.$executeRaw`UPDATE "KnowledgeEntry" SET embedding = ${toPgVector(embed(question))}::vector WHERE id = ${e.id}`;
}

main().then(() => db.$disconnect()).catch(async (e) => { console.error(e); await db.$disconnect(); process.exit(1); });
