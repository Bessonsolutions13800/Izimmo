import Link from "next/link";
import { PageHeader, EmptyState } from "@/components/app/AppShell";
import { ListingCard } from "@/components/listing/ListingCard";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function FavoritesPage() {
  const user = await requireRole("BUYER");
  const favs = await db.favorite.findMany({ where: { userId: user.id }, include: { property: { include: { address: true, listing: true, media: { take: 1, orderBy: { position: "asc" } } } } }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <PageHeader title="Favoris" />
      {!favs.length ? <EmptyState title="Aucun favori." action={<Link href="/biens" className="btn btn-primary">Parcourir les biens</Link>} /> : (
        <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{favs.map(({ property: p }) => p.listing && (
          <li key={p.id}><ListingCard d={{ slug: p.listing.slug, title: p.listing.title, city: p.address?.city ?? "", price: p.askingPrice, area: p.livingArea, bedrooms: p.bedrooms, image: p.media[0]?.url }} /></li>))}</ul>
      )}
    </>
  );
}
