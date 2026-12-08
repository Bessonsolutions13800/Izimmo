import "server-only";
import { db } from "@/lib/db";
import { FINANCING_LABEL, TIMELINE_LABEL } from "@/lib/assistant/qualification";
import type { Prisma } from "@/generated/prisma/client";

export type VisitPreparationContent = {
  buyer: { name: string; email: string; phone: string | null };
  when: string;
  budget: number | null;
  budgetVsPrice: string | null;
  financing: string | null;
  timeline: string | null;
  needsToSell: boolean | null;
  score: number | null;
  strengths: string[];
  blockers: string[];
  questionsAsked: { question: string; answer: string; stage: string | null }[];
  transformations: string[];
  documentsToPrepare: string[];
  recommendations: string[];
  declarativeNotice: string;
};

/** Fiche de préparation construite à partir des données structurées et de modèles — sans LLM. */
export async function buildVisitPreparation(visitId: string) {
  const visit = await db.visit.findUniqueOrThrow({
    where: { id: visitId },
    include: { property: { include: { transformations: true, documents: true } } },
  });
  const p = visit.property;
  const conversation = visit.conversationId
    ? await db.conversation.findUnique({ where: { id: visit.conversationId }, include: { messages: { orderBy: { createdAt: "asc" } }, qualification: true } })
    : null;
  const q = conversation?.qualification;

  const qa: VisitPreparationContent["questionsAsked"] = [];
  const msgs = conversation?.messages ?? [];
  for (let i = 0; i < msgs.length - 1; i++) {
    if (msgs[i].author === "visitor" && msgs[i + 1].author === "assistant" && msgs[i + 1].routeStage !== "qualification" && msgs[i].body.includes("?")) {
      qa.push({ question: msgs[i].body, answer: msgs[i + 1].body, stage: msgs[i + 1].routeStage });
    }
  }

  // Une question transmise au vendeur puis répondue n'est plus « sans réponse ».
  const answered = conversation
    ? await db.pendingQuestion.findMany({ where: { conversationId: conversation.id, status: "ANSWERED" } })
    : [];
  for (const item of qa) {
    const hit = answered.find((a) => a.question === item.question);
    if (item.stage === "human" && hit?.answer) { item.answer = `Réponse du vendeur : ${hit.answer}`; item.stage = "seller"; }
  }

  const strengths: string[] = [];
  const blockers: string[] = [];
  if (q?.budget && p.askingPrice) {
    if (q.budget >= p.askingPrice) strengths.push("Budget déclaré compatible avec le prix demandé");
    else blockers.push(`Budget déclaré inférieur de ${Math.round((1 - q.budget / p.askingPrice) * 100)} % au prix demandé`);
  }
  if (q?.financingStatus === "cash" || q?.financingStatus === "loan_approved") strengths.push("Financement déclaré avancé");
  if (q?.financingStatus === "not_started") blockers.push("Financement pas encore engagé");
  if (q?.needsToSell) blockers.push("Achat conditionné à la vente d'un autre bien");
  if (q?.timeline === "asap" || q?.timeline === "3_months") strengths.push("Projet à court terme");
  const unanswered = qa.filter((x) => x.stage === "human").map((x) => x.question);
  if (unanswered.length) blockers.push(`${unanswered.length} question(s) restée(s) sans réponse : à préparer`);

  const docs = ["Diagnostics techniques (DPE, électricité, gaz, amiante, plomb, termites selon le bien)", "Dernier avis de taxe foncière"];
  if (p.isCondo) docs.push("Règlement de copropriété, 3 derniers PV d'AG, montant des charges");
  if (p.worksDone) docs.push("Factures et garanties des travaux réalisés");
  if (p.transformations.length) docs.push("Éléments utiles aux projets de transformation (plans, règles d'urbanisme locales)");

  const recommendations = [
    "Aérer et éclairer toutes les pièces avant l'arrivée",
    "Préparer les réponses aux questions restées en suspens",
    "Rappeler que toute offre doit être faite par écrit via IZIMMO",
  ];
  if (q?.needsToSell) recommendations.push("Interroger l'acheteur sur l'avancement de sa propre vente");

  const content: VisitPreparationContent = {
    buyer: { name: visit.buyerName, email: visit.buyerEmail, phone: visit.buyerPhone },
    when: visit.startsAt.toISOString(),
    budget: q?.budget ?? null,
    budgetVsPrice: q?.budget && p.askingPrice ? `${Math.round((q.budget / p.askingPrice) * 100)} % du prix demandé` : null,
    financing: q?.financingStatus ? FINANCING_LABEL[q.financingStatus] : null,
    timeline: q?.timeline ? TIMELINE_LABEL[q.timeline] : null,
    needsToSell: q?.needsToSell ?? null,
    score: q?.score ?? null,
    strengths,
    blockers,
    questionsAsked: qa,
    transformations: p.transformations.map((t) => `${t.label} (${t.budgetMin.toLocaleString("fr-FR")} – ${t.budgetMax.toLocaleString("fr-FR")} €, indicatif)`),
    documentsToPrepare: docs,
    recommendations,
    declarativeNotice: "Les informations sur le budget et le financement sont déclaratives et n'ont pas été vérifiées.",
  };

  return db.visitPreparation.upsert({
    where: { visitId },
    create: { visitId, content: content as unknown as Prisma.InputJsonValue },
    update: { content: content as unknown as Prisma.InputJsonValue },
  });
}
