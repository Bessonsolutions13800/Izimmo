import Link from "next/link";
import { PageHeader, EmptyState } from "@/components/app/AppShell";
import { StatusChip } from "@/components/app/StatusChip";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { nowMs } from "@/lib/time";
import type { Prisma } from "@/generated/prisma/client";

type VisitRow = Prisma.VisitGetPayload<{ include: { property: { include: { address: true } } } }>;

function List({ items }: { items: VisitRow[] }) {
  return (
    <ul className="grid gap-2">{items.map((v) => (
      <li key={v.id}><Link href={`/espace/vendeur/visites/${v.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-mineral)] bg-white px-4 py-3 hover:border-[var(--color-sauge)]">
        <span><span className="font-semibold">{v.buyerName}</span> <span className="text-[var(--color-ardoise)]">à {v.property.address?.city}</span><br /><span className="text-sm">{formatDateTime(v.startsAt)}</span></span>
        <StatusChip status={v.status} /></Link></li>))}</ul>
  );
}


export default async function VisitsPage() {
  const user = await requireRole("SELLER");
  const visits = await db.visit.findMany({ where: { property: { ownerId: user.id } }, include: { property: { include: { address: true } } }, orderBy: { startsAt: "desc" }, take: 100 });
  const now = nowMs();
  const upcoming = visits.filter((v) => v.startsAt.getTime() >= now).reverse(), past = visits.filter((v) => v.startsAt.getTime() < now);
  return (
    <>
      <PageHeader title="Visites" />
      {!visits.length ? <EmptyState title="Aucune visite réservée.">Les acheteurs réservent depuis l'annonce, dans les plages que vous avez ouvertes.</EmptyState> : (
        <div className="grid gap-10">
          <section><h2 className="mb-3 text-xl">À venir</h2>{upcoming.length ? <List items={upcoming} /> : <p className="text-[var(--color-ardoise)]">Aucune visite à venir.</p>}</section>
          {past.length > 0 && <section><h2 className="mb-3 text-xl">Passées</h2><List items={past} /></section>}
        </div>
      )}
    </>
  );
}
