const MAP: Record<string, [string, string]> = {
  DRAFT: ["Brouillon", "chip-mineral"], READY: ["Prêt à publier", "chip-alerte"], PUBLISHED: ["Publié", ""], UNDER_OFFER: ["Sous offre", "chip-alerte"],
  SOLD: ["Vendu", "chip-mineral"], WITHDRAWN: ["Retiré", "chip-mineral"], PENDING_VALIDATION: ["À valider", "chip-alerte"], PAUSED: ["En pause", "chip-mineral"],
  REQUESTED: ["À confirmer", "chip-alerte"], CONFIRMED: ["Confirmée", ""], CANCELLED: ["Annulée", "chip-erreur"], DONE: ["Effectuée", "chip-mineral"], NO_SHOW: ["Non honorée", "chip-erreur"],
  SUBMITTED: ["Reçue", "chip-alerte"], SEEN: ["Lue", "chip-mineral"], COUNTERED: ["Contre-proposition", "chip-alerte"], ACCEPTED_BY_SELLER: ["Acceptée", ""], DECLINED: ["Refusée", "chip-erreur"], WITHDRAWN_OFFER: ["Retirée", "chip-mineral"],
};
export function StatusChip({ status }: { status: string }) {
  const [label, cls] = MAP[status] ?? [status, "chip-mineral"];
  return <span className={`chip ${cls}`}>{label}</span>;
}
