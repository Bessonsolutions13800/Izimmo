/**
 * Étapes 3-4 du routeur : réponses prédéfinies et réponses calculées
 * à partir des données structurées du bien, via des modèles à variables.
 */
import type { Intent } from "./intents";

export type PropertyFacts = {
  type: string;
  city: string | null;
  publicArea: string | null;
  askingPrice: number | null;
  livingArea: number | null;
  landArea: number | null;
  rooms: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  propertyTax: number | null;
  monthlyCharges: number | null;
  hasGarage: boolean;
  parking: string | null;
  energyClass: string | null;
  ghgClass: string | null;
  energyCostMin: number | null;
  energyCostMax: number | null;
  hasFiber: boolean | null;
  hasPool: boolean;
  hasGarden: boolean;
  heating: string | null;
  yearBuilt: number | null;
  condition: string | null;
  worksDone: string | null;
  worksNeeded: string | null;
  orientation: string | null;
  isCondo: boolean;
  condoLots: number | null;
  condoProceedings: boolean | null;
  transformations: { label: string; budgetMin: number; budgetMax: number; constraints: string | null }[];
};

/** Champs du bien dont dépend chaque intention : sert à invalider le cache. */
export const INTENT_DEPENDENCIES: Partial<Record<Intent, string[]>> = {
  price: ["askingPrice"],
  area: ["livingArea"],
  land_area: ["landArea"],
  bedrooms: ["bedrooms"],
  rooms: ["rooms"],
  bathrooms: ["bathrooms"],
  property_tax: ["propertyTax"],
  charges: ["monthlyCharges", "isCondo"],
  garage: ["hasGarage", "parking"],
  parking: ["parking", "hasGarage"],
  dpe: ["energyClass"],
  ges: ["ghgClass"],
  energy_cost: ["energyCostMin", "energyCostMax"],
  fiber: ["hasFiber"],
  pool: ["hasPool"],
  garden: ["hasGarden", "landArea"],
  heating: ["heating"],
  year_built: ["yearBuilt"],
  condition: ["condition"],
  works: ["worksDone", "worksNeeded"],
  orientation: ["orientation"],
  condo: ["isCondo", "condoLots", "condoProceedings"],
  location: ["city"],
  potential: ["transformations"],
};

const eur = (v: number) => new Intl.NumberFormat("fr-FR").format(v) + " €";
const m2 = (v: number) => new Intl.NumberFormat("fr-FR").format(Math.round(v)) + " m²";

/** Remplit un modèle « La taxe foncière est de [PROPERTY_TAX] € ». */
export function fillTemplate(template: string, vars: Record<string, string | number>) {
  return template.replace(/\[([A-Z_]+)\]/g, (_, k: string) => String(vars[k] ?? `[${k}]`));
}

const CONDITION: Record<string, string> = {
  NEW: "neuf", EXCELLENT: "en excellent état", GOOD: "en bon état", TO_REFRESH: "à rafraîchir", TO_RENOVATE: "à rénover",
};

/**
 * Renvoie une réponse factuelle ou `null` si la donnée n'est pas renseignée
 * (le routeur passe alors à l'étape suivante, jamais d'invention).
 */
export function answerFromFacts(intent: Intent, p: PropertyFacts): string | null {
  switch (intent) {
    case "price":
      return p.askingPrice ? fillTemplate("Le prix demandé pour ce bien est de [PRICE].", { PRICE: eur(p.askingPrice) }) : null;
    case "area":
      return p.livingArea ? fillTemplate("La surface habitable est de [AREA].", { AREA: m2(p.livingArea) }) : null;
    case "land_area":
      return p.landArea ? `Le terrain fait ${m2(p.landArea)}.` : p.type === "APARTMENT" ? "Il s'agit d'un appartement, sans terrain privatif." : null;
    case "bedrooms":
      if (p.bedrooms == null) return null;
      return `Le bien compte ${p.bedrooms} chambre${p.bedrooms > 1 ? "s" : ""}.` +
        (p.transformations.some((t) => /chambre/i.test(t.label)) ? " Une chambre supplémentaire est envisageable, je peux vous en dire plus." : "");
    case "rooms":
      return p.rooms != null ? `Le bien compte ${p.rooms} pièce${p.rooms > 1 ? "s" : ""} au total.` : null;
    case "bathrooms":
      return p.bathrooms != null ? `Il y a ${p.bathrooms} salle${p.bathrooms > 1 ? "s" : ""} d'eau ou de bain.` : null;
    case "property_tax":
      return p.propertyTax != null ? fillTemplate("La taxe foncière annuelle de ce bien est de [PROPERTY_TAX] €.", { PROPERTY_TAX: new Intl.NumberFormat("fr-FR").format(p.propertyTax) }) : null;
    case "charges":
      if (!p.isCondo) return "Le bien n'est pas en copropriété : il n'y a pas de charges de copropriété.";
      return p.monthlyCharges != null ? `Les charges de copropriété s'élèvent à environ ${eur(p.monthlyCharges)} par mois.` : null;
    case "garage":
      return p.hasGarage ? "Oui, le bien dispose d'un garage." + (p.parking ? ` Stationnement : ${p.parking}.` : "") : p.parking ? `Il n'y a pas de garage, mais : ${p.parking}.` : "Non, le bien ne dispose pas de garage.";
    case "parking":
      return p.parking ? `Stationnement : ${p.parking}.` : p.hasGarage ? "Le bien dispose d'un garage." : null;
    case "dpe":
      return p.energyClass ? (p.energyClass === "NC" ? "Le DPE n'est pas encore disponible ou le bien n'y est pas soumis." : `Le DPE du bien est classé ${p.energyClass}.`) : null;
    case "ges":
      return p.ghgClass ? `L'étiquette climat (GES) est classée ${p.ghgClass}.` : null;
    case "energy_cost":
      return p.energyCostMin && p.energyCostMax ? `Selon le DPE, les dépenses annuelles d'énergie sont estimées entre ${eur(p.energyCostMin)} et ${eur(p.energyCostMax)} (prix de référence de l'année du diagnostic).` : null;
    case "fiber":
      return p.hasFiber == null ? null : p.hasFiber ? "Oui, la fibre est installée." : "Non, la fibre n'est pas raccordée à ce jour.";
    case "pool":
      return p.hasPool ? "Oui, le bien dispose d'une piscine." : "Non, il n'y a pas de piscine.";
    case "garden":
      return p.hasGarden ? `Oui, le bien dispose d'un jardin${p.landArea ? ` sur un terrain de ${m2(p.landArea)}` : ""}.` : "Non, le bien ne dispose pas de jardin privatif.";
    case "heating":
      return p.heating ? `Chauffage : ${p.heating}.` : null;
    case "year_built":
      return p.yearBuilt ? `Le bien a été construit en ${p.yearBuilt}.` : null;
    case "condition":
      return p.condition ? `Le vendeur indique que le bien est ${CONDITION[p.condition] ?? p.condition}.` : null;
    case "works": {
      const parts = [p.worksDone && `Travaux réalisés : ${p.worksDone}.`, p.worksNeeded && `Travaux à prévoir : ${p.worksNeeded}.`].filter(Boolean);
      return parts.length ? parts.join(" ") : null;
    }
    case "orientation":
      return p.orientation ? `Exposition : ${p.orientation}.` : null;
    case "condo":
      if (!p.isCondo) return "Le bien n'est pas situé en copropriété.";
      return `Le bien est en copropriété${p.condoLots ? ` (${p.condoLots} lots)` : ""}.` +
        (p.condoProceedings === false ? " Aucune procédure n'est en cours contre le syndicat." : "");
    case "location":
      return p.city ? `Le bien est situé à ${p.city}${p.publicArea ? `, secteur ${p.publicArea}` : ""}. L'adresse exacte est communiquée lors de la confirmation de visite.` : null;
    case "potential":
      if (!p.transformations.length) return null;
      return "Voici les transformations étudiées pour ce bien (budgets indicatifs, sans garantie avant étude par un professionnel) :\n" +
        p.transformations.map((t) => `• ${t.label} : ${eur(t.budgetMin)} à ${eur(t.budgetMax)}${t.constraints ? ` — ${t.constraints}` : ""}`).join("\n");
    default:
      return null;
  }
}

export const PREDEFINED: Partial<Record<Intent, string>> = {
  greeting: "Bonjour ! Posez-moi vos questions sur le bien : prix, surface, DPE, travaux, quartier… Je peux aussi vous proposer un créneau de visite.",
  thanks: "Avec plaisir. Je reste disponible si vous avez d'autres questions, ou pour organiser une visite.",
  make_offer_howto:
    "Pour déposer une offre, utilisez le bouton « Faire une offre » sur la fiche du bien après vous être connecté. Le vendeur la reçoit directement et vous répond lui-même : je ne peux ni accepter ni négocier une offre à sa place.",
  negotiation:
    "Je suis un assistant numérique : je ne peux pas négocier le prix ni m'engager pour le vendeur. Vous pouvez déposer une offre écrite, que le vendeur étudiera personnellement.",
  human: "Je transmets votre demande au vendeur, qui vous recontactera via la messagerie IZIMMO. Vous pouvez aussi réserver une visite pour le rencontrer.",
};
