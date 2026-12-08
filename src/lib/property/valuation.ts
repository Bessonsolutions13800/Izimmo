/**
 * Estimation indicative à partir de mutations comparables (DVF).
 * Ce n'est jamais une expertise : la fourchette, la date des données et le niveau
 * de confiance sont toujours affichés, et le vendeur reste maître de son prix.
 */
export type Comparable = { price: number; livingArea: number; rooms: number | null; mutationAt: Date; city: string; source: string };

export type ValuationResult = {
  low: number; median: number; high: number; pricePerSqm: number;
  comparablesCount: number; confidence: "faible" | "moyenne" | "bonne";
  dataDate: Date; source: string; comparables: Comparable[];
};

const quantile = (sorted: number[], q: number) => {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
};

export function estimate(livingArea: number, comparables: Comparable[], adjustmentPct = 0): ValuationResult | null {
  // On écarte les surfaces très éloignées (±40 %) pour rester comparable.
  const pool = comparables.filter((c) => c.livingArea >= livingArea * 0.6 && c.livingArea <= livingArea * 1.4 && c.livingArea > 0);
  if (pool.length < 3) return null;
  const perSqm = pool.map((c) => c.price / c.livingArea).sort((a, b) => a - b);
  const factor = 1 + adjustmentPct / 100;
  const q1 = quantile(perSqm, 0.25) * factor, med = quantile(perSqm, 0.5) * factor, q3 = quantile(perSqm, 0.75) * factor;
  const round = (v: number) => Math.round(v / 1000) * 1000;
  const dispersion = (q3 - q1) / med;
  const confidence = pool.length >= 12 && dispersion < 0.25 ? "bonne" : pool.length >= 6 && dispersion < 0.4 ? "moyenne" : "faible";
  const dataDate = new Date(Math.max(...pool.map((c) => c.mutationAt.getTime())));
  return {
    low: round(q1 * livingArea), median: round(med * livingArea), high: round(q3 * livingArea), pricePerSqm: Math.round(med),
    comparablesCount: pool.length, confidence, dataDate, source: pool[0].source, comparables: pool.slice(0, 12),
  };
}

/** Ajustement d'état : appliqué de façon transparente et modérée. */
export const CONDITION_ADJUSTMENT: Record<string, number> = { NEW: 8, EXCELLENT: 5, GOOD: 0, TO_REFRESH: -7, TO_RENOVATE: -15 };
