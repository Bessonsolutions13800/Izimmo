import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { ListingCard } from "@/components/listing/ListingCard";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Biens immobiliers à vendre entre particuliers", description: "Maisons et appartements vendus directement par leurs propriétaires, avec un assistant disponible 24 h/24 et le potentiel de chaque bien.", alternates: { canonical: "/biens" } };

type SP = { ville?: string; type?: string; budget?: string; chambres?: string; mode?: string };

export default async function SearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const budget = parseInt(sp.budget ?? "", 10) || undefined;
  const bedrooms = parseInt(sp.chambres ?? "", 10) || undefined;
  const potential = sp.mode === "potentiel";
  const where: Prisma.PropertyWhereInput = {
    status: "PUBLISHED",
    ...(sp.ville ? { address: { city: { contains: sp.ville.trim(), mode: "insensitive" } } } : {}),
    ...(sp.type ? { type: sp.type === "APARTMENT" ? "APARTMENT" : { in: ["HOUSE", "VILLA", "LOFT"] } } : {}),
    ...(budget ? { askingPrice: { lte: budget } } : {}),
  };
  const rows = await db.property.findMany({ where, include: { address: true, listing: true, media: { orderBy: { position: "asc" }, take: 1 }, transformations: true }, orderBy: { updatedAt: "desc" }, take: 60 });
  const results = rows
    .map((p) => {
      const extra = p.transformations.filter((t) => t.addsBedroom);
      const reachable = (p.bedrooms ?? 0) + (extra.length ? 1 : 0);
      const meetsNow = !bedrooms || (p.bedrooms ?? 0) >= bedrooms;
      const meetsPotential = !bedrooms || reachable >= bedrooms;
      return { p, meetsNow, meetsPotential, viaPotential: !meetsNow && meetsPotential ? extra[0] : undefined };
    })
    .filter((r) => (potential ? r.meetsPotential : r.meetsNow));

  return (
    <>
      <SiteHeader />
      <main className="wrap py-10">
        <h1 className="display-l">Biens à vendre</h1>
        <p className="lead mt-3">Vendus directement par leurs propriétaires. Recherchez un bien tel qu'il est, ou tel qu'il pourrait devenir.</p>
        <form className="panel mt-8 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr_auto] lg:items-end" role="search">
          <label className="field"><span>Ville</span><input className="input" name="ville" defaultValue={sp.ville} placeholder="Istres, Aix-en-Provence…" /></label>
          <label className="field"><span>Type</span><select className="input" name="type" defaultValue={sp.type ?? ""}><option value="">Tous</option><option value="HOUSE">Maison</option><option value="APARTMENT">Appartement</option></select></label>
          <label className="field"><span>Budget maximum</span><input className="input" name="budget" inputMode="numeric" defaultValue={sp.budget} placeholder="400000" /></label>
          <label className="field"><span>Chambres minimum</span><input className="input" name="chambres" type="number" min={0} max={10} defaultValue={sp.chambres} /></label>
          <button className="btn btn-primary">Rechercher</button>
          <fieldset className="flex flex-wrap gap-4 sm:col-span-2 lg:col-span-5">
            <legend className="sr-only">Mode de recherche</legend>
            <label className="flex items-center gap-2"><input type="radio" name="mode" value="actuel" defaultChecked={!potential} className="accent-[var(--color-foret)]" />Dans leur état actuel</label>
            <label className="flex items-center gap-2"><input type="radio" name="mode" value="potentiel" defaultChecked={potential} className="accent-[var(--color-foret)]" />Selon leur potentiel de transformation</label>
          </fieldset>
        </form>
        <p className="mt-8 text-[var(--color-ardoise)]" aria-live="polite">{results.length} bien{results.length > 1 ? "s" : ""}</p>
        {results.length ? (
          <ul className="mt-4 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {results.map(({ p, viaPotential }) => p.listing && (
              <li key={p.id}><ListingCard d={{ slug: p.listing.slug, title: p.listing.title, city: p.address?.city ?? "", price: p.askingPrice, area: p.livingArea, bedrooms: p.bedrooms, image: p.media[0]?.url, imageAlt: p.media[0]?.alt, potential: viaPotential ? `Possible : ${viaPotential.label.toLowerCase()}` : null }} /></li>
            ))}
          </ul>
        ) : (
          <div className="panel-quiet mt-4 p-8"><p className="font-[family-name:var(--font-display)] text-xl text-[var(--color-foret)]">Aucun bien ne correspond encore.</p><p className="mt-2 text-[var(--color-ardoise)]">Élargissez le budget ou le secteur, ou essayez la recherche selon le potentiel.</p></div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
