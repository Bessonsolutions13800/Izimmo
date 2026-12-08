import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { bookVisit, getAvailableSlots, SlotUnavailableError } from "@/lib/agenda/service";
import { invalidateForFields, handleVisitorMessage } from "@/lib/assistant/service";

const created: string[] = [];
afterAll(async () => { await db.visit.deleteMany({ where: { id: { in: created } } }); });

async function demoProperty() {
  return db.property.findFirstOrThrow({ where: { status: "PUBLISHED", askingPrice: 349000 } });
}

describe("réservation de visites (base réelle)", () => {
  it("empêche la double réservation, même en simultané", async () => {
    const p = await demoProperty();
    const [slot] = await getAvailableSlots(p.id, 21);
    expect(slot).toBeDefined();
    const attempt = (n: number) => bookVisit({ propertyId: p.id, startsAt: slot.startsAt, buyerName: `Test ${n}`, buyerEmail: `t${n}@example.fr` });
    const results = await Promise.allSettled([attempt(1), attempt(2), attempt(3)]);
    const ok = results.filter((r) => r.status === "fulfilled");
    const ko = results.filter((r) => r.status === "rejected");
    ok.forEach((r) => created.push((r as PromiseFulfilledResult<{ id: string }>).value.id));
    expect(ok).toHaveLength(1);
    ko.forEach((r) => expect((r as PromiseRejectedResult).reason).toBeInstanceOf(SlotUnavailableError));
    const after = await getAvailableSlots(p.id, 21);
    expect(after.some((s) => s.startsAt.getTime() === slot.startsAt.getTime())).toBe(false);
  });

  it("la contrainte PostgreSQL refuse un chevauchement inséré directement", async () => {
    const p = await demoProperty();
    const start = new Date("2030-01-05T09:00:00Z");
    const v = await db.visit.create({ data: { propertyId: p.id, startsAt: start, endsAt: new Date(start.getTime() + 45 * 60e3), buyerName: "A", buyerEmail: "a@example.fr", status: "CONFIRMED" } });
    created.push(v.id);
    await expect(db.visit.create({ data: { propertyId: p.id, startsAt: new Date(start.getTime() + 20 * 60e3), endsAt: new Date(start.getTime() + 65 * 60e3), buyerName: "B", buyerEmail: "b@example.fr" } })).rejects.toThrow();
  });
});

describe("invalidation des connaissances", () => {
  it("expire les réponses qui dépendent d'un champ modifié", async () => {
    const p = await demoProperty();
    const kb = await db.knowledgeBase.findUniqueOrThrow({ where: { propertyId: p.id } });
    const e = await db.knowledgeEntry.create({ data: { knowledgeBaseId: kb.id, question: "Le prix inclut-il le mobilier ?", answer: "Oui", dependsOn: ["askingPrice"] } });
    await db.semanticCache.create({ data: { propertyId: p.id, normalized: "test prix mobilier", answer: "Oui", source: "faq", dependsOn: ["askingPrice"] } });
    const r = await invalidateForFields(p.id, ["askingPrice"]);
    expect(r.knowledge).toBeGreaterThanOrEqual(1);
    expect(r.cache).toBeGreaterThanOrEqual(1);
    expect((await db.knowledgeEntry.findUniqueOrThrow({ where: { id: e.id } })).status).toBe("EXPIRED");
    await db.knowledgeEntry.delete({ where: { id: e.id } });
    await db.semanticCache.deleteMany({ where: { normalized: "test prix mobilier" } });
  });
});

describe("assistant de bout en bout", () => {
  it("répond aux questions simples sans LLM et journalise l'étape", async () => {
    const p = await demoProperty();
    const key = `test-${Date.now()}`;
    const qs = ["Quel est le prix ?", "Quelle est la surface ?", "Combien y a-t-il de chambres ?", "Quel est le montant de la taxe foncière ?", "Le bien possède-t-il un garage ?",
      "Quel est le DPE ?", "La fibre est-elle installée ?", "Comment déposer une offre ?", "Y a-t-il une école à proximité ?", "Quels sont les frais de notaire ?"];
    let noLlm = 0;
    for (const q of qs) {
      const r = await handleVisitorMessage({ propertyId: p.id, visitorKey: key, text: q });
      if (!r.usedLlm && r.stage !== "human") noLlm++;
    }
    expect(noLlm / qs.length).toBeGreaterThanOrEqual(0.9);
    await db.conversation.deleteMany({ where: { visitorKey: key } });
  });
});
