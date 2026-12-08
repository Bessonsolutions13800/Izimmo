export function publicationMissing(p: { address: unknown; livingArea: number | null; askingPrice: number | null; rooms: number | null; energyClass: string | null; listing: unknown }) {
  const m: string[] = [];
  if (!p.address) m.push("l'adresse");
  if (!p.livingArea) m.push("la surface habitable");
  if (!p.rooms) m.push("le nombre de pièces");
  if (!p.askingPrice) m.push("le prix");
  if (!p.energyClass) m.push("la classe énergie (ou « non soumis »)");
  if (!p.listing) m.push("le texte de l'annonce");
  return m;
}

