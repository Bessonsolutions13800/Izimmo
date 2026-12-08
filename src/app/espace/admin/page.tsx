import { PageHeader, Stat } from "@/components/app/AppShell";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { routingStats } from "@/lib/assistant/service";
import { formatEur } from "@/lib/format";

export default async function AdminDashboard() {
  await requireRole("ADMIN");
  const [roles, statuses, conversations, visits, offers, matches, subs, routing, pending, llmTokens] = await Promise.all([
    db.userRole.groupBy({ by: ["role"], _count: { _all: true } }),
    db.property.groupBy({ by: ["status"], _count: { _all: true } }),
    db.conversation.count(), db.visit.count(), db.purchaseOffer.count(), db.propertyMatch.count(),
    db.subscription.findMany({ where: { status: { in: ["ACTIVE", "TRIALING"] } }, include: { plan: true } }),
    routingStats(), db.pendingQuestion.count({ where: { status: "OPEN" } }),
    db.aIRequestLog.aggregate({ _sum: { tokensIn: true, tokensOut: true, costMicroEur: true }, where: { usedLlm: true } }),
  ]);
  const count = (arr: { _count: { _all: number } }[], pred: (x: never) => boolean) => arr.filter(pred as never).reduce((s, x) => s + x._count._all, 0);
  const paying = subs.filter((s) => s.status === "ACTIVE");
  // MRR hors taxes : les prix vendeurs sont TTC (TVA 20 %), les prix PRO sont HT.
  const mrrHt = paying.reduce((s, x) => s + (x.plan.taxMode === "TTC" ? x.plan.priceCents / 1.2 : x.plan.priceCents), 0) / 100;
  return (
    <>
      <PageHeader title="Pilotage" subtitle="Indicateurs calculés en direct sur la base. Aucune donnée estimée." />
      <section className="grid grid-cols-2 gap-6 border-y border-[var(--color-mineral)] py-5 sm:grid-cols-4">
        <Stat label="Vendeurs" value={count(roles, (r: { role: string }) => r.role === "SELLER")} />
        <Stat label="Acheteurs" value={count(roles, (r: { role: string }) => r.role === "BUYER")} />
        <Stat label="Biens publiés" value={count(statuses, (s: { status: string }) => s.status === "PUBLISHED")} />
        <Stat label="Brouillons" value={count(statuses, (s: { status: string }) => s.status === "DRAFT")} />
        <Stat label="Conversations" value={conversations} /><Stat label="Matchings" value={matches} /><Stat label="Visites" value={visits} /><Stat label="Offres" value={offers} />
      </section>
      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <section className="panel p-6">
          <h2 className="text-xl">Revenus récurrents</h2>
          <p className="mt-3 font-[family-name:var(--font-display)] text-4xl text-[var(--color-foret)]">{formatEur(mrrHt)} <span className="text-lg">HT/mois</span></p>
          <p className="text-sm text-[var(--color-ardoise)]">{paying.length} abonnements payants, {subs.length - paying.length} en essai. ARR : {formatEur(mrrHt * 12)} HT.</p>
          <p className="mt-3 text-xs text-[var(--color-ardoise)]">Abonnements de démonstration : aucun paiement réel n'est encaissé tant que Stripe n'est pas activé.</p>
        </section>
        <section className="panel p-6">
          <h2 className="text-xl">Assistant et coûts IA</h2>
          <p className="mt-3 font-[family-name:var(--font-display)] text-4xl text-[var(--color-foret)]">{Math.round(routing.rateWithoutLlm * 100)} %</p>
          <p className="text-sm text-[var(--color-ardoise)]">des {routing.total} messages traités sans LLM génératif (objectif : 90 %). {Math.round(routing.answeredWithoutLlm * 100)} % résolus directement, {pending} questions en attente du vendeur.</p>
          <p className="mt-3 text-sm">Tokens consommés : {(llmTokens._sum.tokensIn ?? 0) + (llmTokens._sum.tokensOut ?? 0)}</p>
          <ul className="mt-3 flex flex-wrap gap-2">{Object.entries(routing.byStage).map(([k, v]) => <li key={k} className="chip chip-mineral">{k} {v}</li>)}</ul>
        </section>
      </div>
    </>
  );
}
