import { PageHeader } from "@/components/app/AppShell";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export default async function SubscriptionPage() {
  const user = await requireRole("SELLER");
  const sub = await db.subscription.findFirst({ where: { userId: user.id }, include: { plan: true }, orderBy: { createdAt: "desc" } });
  const quotas = sub ? await db.aIUsageQuota.findMany({ where: { planKey: sub.plan.key } }) : [];
  const llmUsed = await db.aIRequestLog.count({ where: { usedLlm: true, createdAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) }, propertyId: { in: (await db.property.findMany({ where: { ownerId: user.id }, select: { id: true } })).map((p) => p.id) } } });
  const flag = await db.featureFlag.findUnique({ where: { key: "stripe_billing" } });
  return (
    <>
      <PageHeader title="Abonnement" />
      {sub ? (
        <div className="grid gap-8 lg:grid-cols-2">
          <section className="panel p-6">
            <p className="text-[var(--color-ardoise)]">{sub.plan.name}</p>
            <p className="font-[family-name:var(--font-display)] text-4xl text-[var(--color-foret)]">{(sub.plan.priceCents / 100).toLocaleString("fr-FR")} € {sub.plan.taxMode}<span className="text-lg"> par mois</span></p>
            <p className="mt-3">{sub.status === "TRIALING" ? "Période d'essai" : "Actif"} jusqu'au {formatDate(sub.currentPeriodEnd)}, {sub.plan.includedProperties} bien inclus.</p>
            <p className="mt-3 text-sm text-[var(--color-ardoise)]">Aucune commission IZIMMO sur le prix de vente.</p>
          </section>
          <section>
            <h2 className="mb-3 text-xl">Quotas du mois</h2>
            <ul className="space-y-3">
              {quotas.map((q) => {
                const used = q.feature === "llm_messages" ? llmUsed : 0;
                return (<li key={q.id}><div className="flex justify-between text-sm"><span>{q.feature === "llm_messages" ? "Réponses par IA générative" : "Simulations d'images"}</span><span className="tabular-nums">{used} / {q.monthlyMax}</span></div><div className="mt-1 h-2 rounded-full bg-[var(--color-mineral-2)]"><div className="h-2 rounded-full bg-[var(--color-sauge)]" style={{ width: `${(used / q.monthlyMax) * 100}%` }} /></div></li>);
              })}
            </ul>
          </section>
        </div>
      ) : <p className="notice">Aucun abonnement actif.</p>}
      {!flag?.enabled && <p className="notice mt-8 text-sm">Le paiement en ligne (Stripe) n'est pas encore activé sur cette instance : la gestion du moyen de paiement et des factures arrivera avec sa configuration.</p>}
    </>
  );
}
