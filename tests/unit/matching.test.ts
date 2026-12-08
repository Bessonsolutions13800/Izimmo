import { describe, expect, it } from "vitest";
import { computeMatch } from "@/lib/matching/engine";
import { estimate } from "@/lib/property/valuation";

const house = {
  price: 349000, city: "Istres", postalCode: "13800", type: "HOUSE", livingArea: 120, bedrooms: 3, equipment: [], hasGarage: true, hasGarden: true, hasPool: false,
  transformations: [{ label: "Garage transformé en chambre", budgetMin: 18000, budgetMax: 28000, addsBedroom: true, addsArea: 16, constraints: "Déclaration préalable" }],
};
const project = { budgetMax: 380000, worksBudget: 30000, cities: ["Istres"], postalCodes: [], types: ["HOUSE"], minArea: 110, minBedrooms: 4, mustHave: ["jardin"], niceToHave: [], acceptsWorks: true };

describe("matching", () => {
  it("cas du cahier des charges : 3 chambres + garage transformable pour un projet 4 chambres", () => {
    const r = computeMatch(house, project);
    expect(r.scorePotential).toBeGreaterThan(r.scoreCurrent);
    expect(r.scorePotential).toBe(100);
    expect(r.transformation?.label).toMatch(/Garage/);
  });
  it("pas de potentiel si l'acheteur refuse les travaux", () => {
    const r = computeMatch(house, { ...project, acceptsWorks: false });
    expect(r.scorePotential).toBe(r.scoreCurrent);
  });
  it("exclut hors secteur ou très au-dessus du budget", () => {
    expect(computeMatch(house, { ...project, cities: ["Lyon"] }).excluded).toBe(true);
    expect(computeMatch(house, { ...project, budgetMax: 280000 }).excluded).toBe(true);
  });
});

describe("estimation", () => {
  const comps = [3000, 3100, 3200, 3300, 3400, 3500].map((ppm, i) => ({ price: ppm * 110, livingArea: 110, rooms: 5, mutationAt: new Date(2025, i, 1), city: "Istres", source: "demo" }));
  it("produit une fourchette ordonnée avec confiance", () => {
    const r = estimate(120, comps)!;
    expect(r.low).toBeLessThan(r.median);
    expect(r.median).toBeLessThan(r.high);
    expect(r.comparablesCount).toBe(6);
  });
  it("refuse d'estimer sans assez de comparables", () => {
    expect(estimate(120, comps.slice(0, 2))).toBeNull();
  });
});
