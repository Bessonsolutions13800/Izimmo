import Link from "next/link";
import { PageHeader, EmptyState } from "@/components/app/AppShell";
import { StatusChip } from "@/components/app/StatusChip";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export default async function BuyerVisits() {
  const user = await requireRole("BUYER");
  const visits = await db.visit.findMany({ where: { OR: [{ buyerId: user.id }, { buyerEmail: user.email }] }, include: { property: { include: { address: true, listing: true } } }, orderBy: { startsAt: "desc" } });
  return (
    <>
      <PageHeader title="Mes visites" />
      {!visits.length ? <EmptyState title="Aucune visite réservée.">Réservez depuis une annonce en discutant avec son assistant.</EmptyState> : (
        <ul className="grid gap-2">{visits.map((v) => (
          <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-mineral)] bg-white px-4 py-3">
            <span>{v.property.listing ? <Link href={`/annonce/${v.property.listing.slug}`} className="font-semibold underline-offset-4 hover:underline">{v.property.listing.title}</Link> : v.property.address?.city}<br /><span className="text-sm">{formatDateTime(v.startsAt)}</span></span>
            <StatusChip status={v.status} /></li>))}</ul>
      )}
    </>
  );
}
