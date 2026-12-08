/**
 * Moteur de matching déterministe — deux scores distincts :
 * compatibilité du bien actuel et compatibilité potentielle après transformation.
 * Aucun critère personnel ou discriminatoire : uniquement le projet immobilier.
 */
export type MatchProperty = {
  price: number | null; city: string | null; postalCode: string | null; type: string;
  livingArea: number | null; bedrooms: number | null; equipment: string[];
  hasGarage: boolean; hasGarden: boolean; hasPool: boolean;
  transformations: { label: string; budgetMin: number; budgetMax: number; addsBedroom: boolean; addsArea: number; constraints: string | null }[];
};
export type MatchProject = {
  budgetMax: number | null; worksBudget: number | null; cities: string[]; postalCodes: string[]; types: string[];
  minArea: number | null; minBedrooms: number | null; mustHave: string[]; niceToHave: string[]; acceptsWorks: boolean;
};
export type MatchExplanation = { label: string; ok: boolean; detail: string };
export type MatchResult = {
  scoreCurrent: number; scorePotential: number; excluded: boolean;
  explanation: MatchExplanation[]; transformation?: { label: string; budgetMin: number; budgetMax: number; constraints: string | null };
};

const FEATURE_KEYS: Record<string, (p: MatchProperty) => boolean> = {
  garage: (p) => p.hasGarage, jardin: (p) => p.hasGarden, piscine: (p) => p.hasPool,
};
const hasFeature = (p: MatchProperty, f: string) =>
  FEATURE_KEYS[f.toLowerCase()]?.(p) ?? p.equipment.some((e) => e.toLowerCase().includes(f.toLowerCase()));

const WEIGHTS = { budget: 25, location: 25, type: 10, area: 10, bedrooms: 20, mustHave: 10 };

export function computeMatch(p: MatchProperty, q: MatchProject): MatchResult {
  const ex: MatchExplanation[] = [];
  let score = 0, excluded = false;

  // Budget
  if (q.budgetMax && p.price) {
    const r = p.price / q.budgetMax;
    const pts = r <= 1 ? WEIGHTS.budget : r <= 1.05 ? WEIGHTS.budget * 0.6 : r <= 1.1 ? WEIGHTS.budget * 0.25 : 0;
    if (r > 1.15) excluded = true;
    score += pts;
    ex.push({ label: "Budget", ok: r <= 1, detail: r <= 1 ? "Dans le budget" : `${Math.round((r - 1) * 100)} % au-dessus du budget` });
  } else score += WEIGHTS.budget / 2;

  // Localisation
  const inCity = q.cities.length === 0 && q.postalCodes.length === 0
    || (p.city && q.cities.some((c) => c.toLowerCase() === p.city!.toLowerCase()))
    || (p.postalCode && q.postalCodes.some((c) => p.postalCode!.startsWith(c)));
  if (inCity) score += WEIGHTS.location; else excluded = true;
  ex.push({ label: "Localisation", ok: !!inCity, detail: inCity ? "Secteur recherché" : "Hors secteur" });

  // Type
  const typeOk = q.types.length === 0 || q.types.includes(p.type);
  if (typeOk) score += WEIGHTS.type; else excluded = true;

  // Surface
  if (q.minArea && p.livingArea) {
    const ok = p.livingArea >= q.minArea;
    score += ok ? WEIGHTS.area : p.livingArea >= q.minArea * 0.9 ? WEIGHTS.area / 2 : 0;
    ex.push({ label: "Surface", ok, detail: `${Math.round(p.livingArea)} m² pour ${q.minArea} m² souhaités` });
  } else score += WEIGHTS.area;

  // Équipements indispensables
  const missing = q.mustHave.filter((f) => !hasFeature(p, f));
  score += q.mustHave.length ? WEIGHTS.mustHave * (1 - missing.length / q.mustHave.length) : WEIGHTS.mustHave;
  if (q.mustHave.length) ex.push({ label: "Critères indispensables", ok: missing.length === 0, detail: missing.length ? `Manque : ${missing.join(", ")}` : "Tous présents" });

  // Chambres : actuel vs potentiel
  const base = score;
  let current = base, potential = base;
  let chosen: MatchResult["transformation"];
  if (q.minBedrooms && p.bedrooms != null) {
    if (p.bedrooms >= q.minBedrooms) {
      current += WEIGHTS.bedrooms; potential += WEIGHTS.bedrooms;
      ex.push({ label: "Chambres", ok: true, detail: `${p.bedrooms} chambres` });
    } else {
      const gap = q.minBedrooms - p.bedrooms;
      current += gap === 1 ? WEIGHTS.bedrooms * 0.2 : 0;
      const t = p.transformations.find((t) => t.addsBedroom);
      const worksOk = q.acceptsWorks && (!q.worksBudget || t && t.budgetMin <= q.worksBudget);
      const totalOk = !t || !q.budgetMax || !p.price || p.price + t.budgetMin <= q.budgetMax * 1.05;
      if (t && gap === 1 && worksOk && totalOk) {
        potential += WEIGHTS.bedrooms;
        chosen = { label: t.label, budgetMin: t.budgetMin, budgetMax: t.budgetMax, constraints: t.constraints };
        ex.push({ label: "Chambres", ok: false, detail: `${p.bedrooms} chambres aujourd'hui, ${q.minBedrooms} possibles : ${t.label.toLowerCase()}` });
      } else {
        potential = current;
        ex.push({ label: "Chambres", ok: false, detail: `${p.bedrooms} chambres pour ${q.minBedrooms} souhaitées` });
      }
    }
  } else { current += WEIGHTS.bedrooms; potential += WEIGHTS.bedrooms; }

  // Critères secondaires : bonus léger, plafonné.
  const bonus = Math.min(5, q.niceToHave.filter((f) => hasFeature(p, f)).length * 2);
  return {
    scoreCurrent: excluded ? 0 : Math.round(Math.min(100, current + bonus)),
    scorePotential: excluded ? 0 : Math.round(Math.min(100, Math.max(current, potential) + bonus)),
    excluded, explanation: ex, transformation: chosen,
  };
}
