import Link from "next/link";
import { PageHeader, EmptyState, Stat } from "@/components/app/AppShell";
import { ListingCard } from "@/components/listing/ListingCard";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { StatusChip } from "@/components/app/StatusChip";

export default async function BuyerDashboard() {
  const user = await requireRole("BUYER");
  const [projects, favorites, visits, offers] = await Promise.all([
    db.buyerProject.findMany({ where: { userId: user.id, active: true }, include: { matches: { orderBy: { scorePotential: "desc" }, take: 6, include: { property: { include: { address: true, listing: true, media: { take: 1, orderBy: { position: "asc" } } } } } } } }),
    db.favorite.count({ where: { userId: user.id } }),
    db.visit.findMany({ where: { OR: [{ buyerId: user.id }, { buyerEmail: user.email }], startsAt: { gte: new Date() } }, include: { property: { include: { address: true, listing: true } } }, orderBy: { startsAt: "asc" } }),
    db.purchaseOffer.findMany({ where: { buyerId: user.id }, include: { property: { include: { address: true } } }, orderBy: { createdAt: "desc" } }),
  ]);
  const matchCount = projects.reduce((s, p) => s + p.matches.length, 0);
  return (
    <>
      <PageHeader title={`Bonjour ${user.firstName}`} actions={<Link href="/espace/acheteur/projets/nouveau" className="btn btn-sm btn-primary">Nouveau projet</Link>} />
      <section className="grid grid-cols-2 gap-6 border-y border-[var(--color-mineral)] py-5 sm:grid-cols-4">
        <Stat label="Projets" value={projects.length} /><Stat label="Biens compatibles" value={matchCount} /><Stat label="Favoris" value={favorites} /><Stat label="Visites à venir" value={visits.length} />
      </section>
      {!projects.length ? (
        <div className="mt-10"><EmptyState title="Décrivez votre projet." action={<Link href="/espace/acheteur/projets/nouveau" className="btn btn-primary">Créer mon projet</Link>}>IZIMMO vous propose les biens compatibles, y compris ceux qui le deviendraient après des travaux raisonnables.</EmptyState></div>
      ) : projects.map((pr) => (
        <section key={pr.id} className="mt-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><h2 className="text-2xl">{pr.name}</h2><Link href={`/espace/acheteur/projets/${pr.id}`} className="text-sm underline">Modifier le projet</Link></div>
          {pr.matches.length ? (
            <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {pr.matches.map((m) => {
                const ex = m.explanation as { transformation?: { label: string } | null };
                const p = m.property;
                return p.listing && <li key={m.id}><ListingCard d={{ slug: p.listing.slug, title: p.listing.title, city: p.address?.city ?? "", price: p.askingPrice, area: p.livingArea, bedrooms: p.bedrooms, image: p.media[0]?.url, score: { current: m.scoreCurrent, potential: m.scorePotential }, potential: ex.transformation ? `Avec : ${ex.transformation.label.toLowerCase()}` : null }} /></li>;
              })}
            </ul>
          ) : <p className="text-[var(--color-ardoise)]">Aucun bien compatible pour l'instant. Vous serez prévenu dès qu'une annonce correspond.</p>}
        </section>
      ))}
      {(visits.length > 0 || offers.length > 0) && (
        <section className="mt-12 grid gap-10 lg:grid-cols-2">
          <div><h2 className="mb-3 text-xl">Prochaines visites</h2><ul className="grid gap-2">{visits.map((v) => <li key={v.id} className="flex items-center justify-between rounded-xl border border-[var(--color-mineral)] bg-white px-4 py-3"><span>{v.property.address?.city}, {formatDateTime(v.startsAt)}</span><StatusChip status={v.status} /></li>)}</ul></div>
          <div><h2 className="mb-3 text-xl">Mes offres</h2><ul className="grid gap-2">{offers.map((o) => <li key={o.id} className="flex items-center justify-between rounded-xl border border-[var(--color-mineral)] bg-white px-4 py-3"><span>{o.property.address?.city}, {o.amount.toLocaleString("fr-FR")} €{o.counterAmount ? ` (contre-proposition : ${o.counterAmount.toLocaleString("fr-FR")} €)` : ""}</span><StatusChip status={o.status} /></li>)}</ul></div>
        </section>
      )}
    </>
  );
}
