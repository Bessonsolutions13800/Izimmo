/**
 * Génération d'annonce par modèles (sans LLM). Le vendeur relit et valide avant publication.
 */
import { CONDITION_LABEL, PROPERTY_TYPE_LABEL } from "@/lib/format";

type Input = {
  type: string; city: string; publicArea?: string | null; livingArea: number | null; landArea: number | null;
  rooms: number | null; bedrooms: number | null; bathrooms: number | null; yearBuilt: number | null; condition: string | null;
  heating: string | null; energyClass: string | null; ghgClass: string | null; energyCostMin: number | null; energyCostMax: number | null;
  hasGarage: boolean; hasPool: boolean; hasGarden: boolean; hasFiber: boolean | null; orientation: string | null;
  equipment: string[]; worksDone: string | null; askingPrice: number | null; isCondo: boolean; condoLots: number | null;
  monthlyCharges: number | null; propertyTax: number | null; transformationsCount: number;
};

const n = (v: number) => new Intl.NumberFormat("fr-FR").format(Math.round(v));

export function generateListing(p: Input) {
  const typeLabel = PROPERTY_TYPE_LABEL[p.type] ?? "Bien";
  const title = [
    typeLabel,
    p.rooms ? `${p.rooms} pièces` : null,
    p.livingArea ? `${n(p.livingArea)} m²` : null,
    p.hasGarden && p.landArea ? `jardin ${n(p.landArea)} m²` : null,
    `— ${p.city}`,
  ].filter(Boolean).join(" ");

  const highlights: string[] = [];
  if (p.bedrooms) highlights.push(`${p.bedrooms} chambre${p.bedrooms > 1 ? "s" : ""}`);
  if (p.hasGarden) highlights.push("Jardin");
  if (p.hasPool) highlights.push("Piscine");
  if (p.hasGarage) highlights.push("Garage");
  if (p.hasFiber) highlights.push("Fibre installée");
  if (p.orientation) highlights.push(`Exposition ${p.orientation}`);
  if (p.energyClass && ["A", "B", "C"].includes(p.energyClass)) highlights.push(`DPE ${p.energyClass}`);
  if (p.transformationsCount) highlights.push("Potentiel de transformation");
  highlights.push(...p.equipment.slice(0, 4));

  const paras = [
    `À ${p.city}${p.publicArea ? `, secteur ${p.publicArea}` : ""}, ${typeLabel.toLowerCase()} de ${p.livingArea ? n(p.livingArea) + " m² habitables" : "belle surface"}` +
      `${p.landArea && p.hasGarden ? ` sur un terrain de ${n(p.landArea)} m²` : ""}${p.yearBuilt ? `, construit${p.type === "HOUSE" || p.type === "LOFT" ? "" : "e"} en ${p.yearBuilt}` : ""}.`,
    [p.rooms && `Le bien offre ${p.rooms} pièces`, p.bedrooms && `dont ${p.bedrooms} chambre${p.bedrooms > 1 ? "s" : ""}`, p.bathrooms && `et ${p.bathrooms} salle${p.bathrooms > 1 ? "s" : ""} d'eau`]
      .filter(Boolean).join(" ") + (p.rooms ? "." : ""),
    p.condition ? `État général : ${CONDITION_LABEL[p.condition]?.toLowerCase()}.${p.worksDone ? ` Travaux réalisés : ${p.worksDone}.` : ""}` : "",
    p.heating ? `Chauffage : ${p.heating}.` : "",
    p.transformationsCount ? "Le bien présente un potentiel de transformation : découvrez les simulations et budgets indicatifs dans la fiche." : "",
    "Posez vos questions à l'assistant numérique du bien et réservez votre visite en ligne.",
  ].filter((x) => x && x !== ".");

  const regulatory = [
    p.askingPrice ? `Prix : ${n(p.askingPrice)} € — vente entre particuliers, aucun honoraire d'agence.` : null,
    p.energyClass && p.energyClass !== "NC" ? `Classe énergie ${p.energyClass}${p.ghgClass ? `, classe climat ${p.ghgClass}` : ""}.` : "DPE en cours de réalisation.",
    p.energyCostMin && p.energyCostMax ? `Montant estimé des dépenses annuelles d'énergie pour un usage standard : entre ${n(p.energyCostMin)} € et ${n(p.energyCostMax)} €.` : null,
    p.isCondo ? `Bien en copropriété${p.condoLots ? ` de ${p.condoLots} lots` : ""}${p.monthlyCharges ? `, charges courantes ${n(p.monthlyCharges * 12)} €/an` : ""}.` : null,
    p.propertyTax ? `Taxe foncière : ${n(p.propertyTax)} €/an.` : null,
    "Les informations sur les risques auxquels ce bien est exposé sont disponibles sur le site Géorisques : www.georisques.gouv.fr",
  ].filter(Boolean) as string[];

  return { title, description: paras.join("\n\n"), highlights: [...new Set(highlights)].slice(0, 8), regulatory };
}
