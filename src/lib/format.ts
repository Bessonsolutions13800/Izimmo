const eur = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const num = new Intl.NumberFormat("fr-FR");

export const formatEur = (v: number | null | undefined) => (v == null ? "—" : eur.format(v));
export const formatNum = (v: number | null | undefined) => (v == null ? "—" : num.format(v));
export const formatArea = (v: number | null | undefined) => (v == null ? "—" : `${num.format(Math.round(v))} m²`);

export function formatDateTime(d: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris",
  }).format(d);
}
export function formatDate(d: Date) {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }).format(d);
}

export const PROPERTY_TYPE_LABEL: Record<string, string> = {
  HOUSE: "Maison", APARTMENT: "Appartement", LAND: "Terrain", LOFT: "Loft", VILLA: "Villa", OTHER: "Autre bien",
};
export const CONDITION_LABEL: Record<string, string> = {
  NEW: "Neuf", EXCELLENT: "Excellent état", GOOD: "Bon état", TO_REFRESH: "À rafraîchir", TO_RENOVATE: "À rénover",
};

export function slugify(input: string) {
  return input
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
    .slice(0, 80);
}
