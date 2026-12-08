import { describe, expect, it } from "vitest";
import { detectIntent, extractAmount } from "@/lib/assistant/intents";
import { routeMessage, type RouterDeps } from "@/lib/assistant/router";
import { emptyWorkflow } from "@/lib/assistant/qualification";
import type { PropertyFacts } from "@/lib/assistant/structured";

const facts: PropertyFacts = {
  type: "HOUSE", city: "Istres", publicArea: "Entressen", askingPrice: 349000, livingArea: 120, landArea: 600, rooms: 5,
  bedrooms: 3, bathrooms: 1, propertyTax: 1450, monthlyCharges: null, hasGarage: true, parking: "2 places devant la maison",
  energyClass: "C", ghgClass: "B", energyCostMin: 1100, energyCostMax: 1550, hasFiber: true, hasPool: false, hasGarden: true,
  heating: "pompe à chaleur air/eau", yearBuilt: 1998, condition: "GOOD", worksDone: "toiture 2021", worksNeeded: null,
  orientation: "sud", isCondo: false, condoLots: null, condoProceedings: null,
  transformations: [{ label: "Garage transformé en chambre", budgetMin: 18000, budgetMax: 28000, constraints: "Déclaration préalable" }],
};
const config = { confidentialTopics: ["motif de la vente"], requireQualificationBeforeVisit: true, autonomy: "ANSWER_QUALIFY_BOOK" as const };
const noDeps: RouterDeps = { searchFaq: async () => null, getCached: async () => null, semanticSearch: async () => null };

const ask = (q: string, wf = emptyWorkflow(), deps = noDeps) => routeMessage(q, facts, config, wf, deps);

describe("détection d'intention", () => {
  it.each([
    ["Quel est le prix ?", "price"], ["Quelle est la surface ?", "area"], ["Combien y a-t-il de chambres ?", "bedrooms"],
    ["Quel est le montant de la taxe foncière ?", "property_tax"], ["Le bien possède-t-il un garage ?", "garage"],
    ["Quel est le DPE ?", "dpe"], ["La fibre est-elle installée ?", "fiber"], ["Puis-je visiter samedi ?", "book_visit"],
    ["Quels sont les créneaux disponibles ?", "slots"], ["Comment déposer une offre ?", "make_offer_howto"],
    ["Le prix est-il négociable ?", "negotiation"],
  ])("%s → %s", (q, intent) => expect(detectIntent(q).intent).toBe(intent));

  it("extrait les montants", () => {
    expect(extractAmount("350 000 €")).toBe(350000);
    expect(extractAmount("budget 380k")).toBe(380000);
    expect(extractAmount("1,2 M€")).toBe(1200000);
    expect(extractAmount("3 chambres")).toBeNull();
  });
});

describe("routeur sans LLM", () => {
  it("répond aux 10 questions simples du cahier des charges sans LLM", async () => {
    const qs = ["Quel est le prix ?", "Quelle est la surface ?", "Combien y a-t-il de chambres ?", "Quel est le montant de la taxe foncière ?",
      "Le bien possède-t-il un garage ?", "Quel est le DPE ?", "La fibre est-elle installée ?", "Puis-je visiter samedi ?",
      "Quels sont les créneaux disponibles ?", "Comment déposer une offre ?"];
    for (const q of qs) {
      const r = await ask(q);
      expect(r.usedLlm, q).toBe(false);
      expect(r.stage, q).not.toBe("human");
    }
  });

  it("utilise le modèle à variables pour la taxe foncière", async () => {
    expect((await ask("Quel est le montant de la taxe foncière ?")).answer).toBe("La taxe foncière annuelle de ce bien est de 1 450 €.".replace(" ", " ").replace(/1 450/, new Intl.NumberFormat("fr-FR").format(1450)));
  });

  it("refuse de négocier et alerte le vendeur", async () => {
    const r = await ask("Accepteriez-vous une offre à 320 000 € ?");
    expect(r.stage).toBe("rules");
    expect(r.action).toBe("handoff");
    expect(r.answer).toMatch(/ne peux pas négocier/);
  });

  it("protège les sujets confidentiels", async () => {
    const r = await ask("Quel est le motif de la vente ?");
    expect(r.answer).toMatch(/n'est pas communiquée/);
  });

  it("crée une question en attente quand aucune réponse fiable n'existe", async () => {
    const r = await ask("Les voisins sont-ils bruyants ?");
    expect(r.stage).toBe("human");
    expect(r.createPending).toBe(true);
    expect(r.usedLlm).toBe(false);
  });

  it("privilégie la FAQ validée avant le LLM", async () => {
    let llmCalled = false;
    const r = await ask("Les voisins sont-ils bruyants ?", emptyWorkflow(), {
      ...noDeps, searchFaq: async () => ({ answer: "Quartier très calme.", score: 0.8 }), llm: async () => { llmCalled = true; return "x"; },
    });
    expect(r.stage).toBe("faq");
    expect(llmCalled).toBe(false);
  });

  it("n'appelle le LLM qu'en dernier recours et accepte son refus", async () => {
    const r = await ask("Les voisins sont-ils bruyants ?", emptyWorkflow(), { ...noDeps, llm: async () => "JE_NE_SAIS_PAS" });
    expect(r.stage).toBe("human");
  });
});

describe("qualification", () => {
  it("qualifie puis propose les créneaux, sans reposer une question connue", async () => {
    let r = await ask("Je voudrais visiter, mon budget est de 360 000 €");
    expect(r.workflow.data.budget).toBe(360000);
    expect(r.answer).toMatch(/financement/); // le budget, déjà connu, n'est pas redemandé
    r = await ask("Accord de principe obtenu", r.workflow);
    expect(r.answer).toMatch(/délai/);
    r = await ask("Le DPE ?", r.workflow); // question en cours de route
    expect(r.answer).toMatch(/classé C/);
    expect(r.answer).toMatch(/Pour reprendre/);
    r = await ask("Sous 3 mois", r.workflow);
    r = await ask("Non", r.workflow);
    r = await ask("Je m'appelle Léa Martin", r.workflow);
    r = await ask("lea.martin@example.fr", r.workflow);
    expect(r.action).toBe("show_slots");
    expect(r.workflow.data).toMatchObject({ financingStatus: "loan_approved", timeline: "3_months", needsToSell: false, displayName: "Léa Martin" });
  });
});

describe("intentions ambiguës", () => {
  it("une question d'ambiance de quartier n'est pas une question de localisation", () => {
    expect(detectIntent("C'est calme comme quartier ?").intent).toBe("unknown");
    expect(detectIntent("Dans quel quartier se trouve la maison ?").intent).toBe("location");
  });
});
