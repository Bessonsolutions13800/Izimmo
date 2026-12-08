import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { AssistantChat } from "@/components/listing/AssistantChat";
import { OfferForm } from "@/components/listing/OfferForm";
import { getPublicListing } from "@/lib/property/public";
import { loadConversation, submitOffer, toggleFavorite } from "@/app/actions/public";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { CONDITION_LABEL, formatArea, formatEur, PROPERTY_TYPE_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";
const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const l = await getPublicListing((await params).slug);
  if (!l) return { title: "Annonce introuvable", robots: { index: false } };
  const live = l.status === "PUBLISHED";
  const p = l.property;
  return {
    title: l.title,
    description: `${PROPERTY_TYPE_LABEL[p.type]} de ${formatArea(p.livingArea)} à ${p.address?.city}, ${formatEur(p.askingPrice)}. ${l.description.slice(0, 110)}…`,
    alternates: { canonical: `/annonce/${l.slug}` },
    robots: live ? undefined : { index: false, follow: true },
    openGraph: { title: l.title, images: p.media[0] ? [{ url: p.media[0].url, width: 1600, height: 1067 }] : undefined, type: "website" },
  };
}

export default async function ListingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const l = await getPublicListing(slug);
  if (!l) notFound();
  const p = l.property;
  const live = l.status === "PUBLISHED";
  const user = await getCurrentUser();
  const [history, isFav] = await Promise.all([
    live ? loadConversation(p.id) : Promise.resolve([]),
    user ? db.favorite.findUnique({ where: { userId_propertyId: { userId: user.id, propertyId: p.id } } }) : null,
  ]);
  if (live) await db.propertyListing.update({ where: { id: l.id }, data: { views: { increment: 1 } } });

  const facts: [string, string][] = [
    ["Surface habitable", formatArea(p.livingArea)], ["Terrain", p.landArea ? formatArea(p.landArea) : "—"], ["Pièces", String(p.rooms ?? "—")],
    ["Chambres", String(p.bedrooms ?? "—")], ["Salles d'eau", String(p.bathrooms ?? "—")], ["Construction", String(p.yearBuilt ?? "—")],
    ["État", p.condition ? CONDITION_LABEL[p.condition] : "—"], ["Chauffage", p.heating ?? "—"], ["Stationnement", p.parking ?? (p.hasGarage ? "Garage" : "—")],
    ["Exposition", p.orientation ?? "—"], ["Taxe foncière", p.propertyTax ? `${formatEur(p.propertyTax)}/an` : "—"], ["Fibre", p.hasFiber == null ? "—" : p.hasFiber ? "Oui" : "Non"],
  ];
  const jsonLd = {
    "@context": "https://schema.org", "@type": "RealEstateListing", name: l.title, url: `${APP_URL}/annonce/${l.slug}`, datePosted: l.publishedAt?.toISOString(),
    image: p.media.filter((m) => !m.isGenerated).map((m) => m.url), description: l.description.slice(0, 500),
    about: {
      "@type": p.type === "APARTMENT" ? "Apartment" : "SingleFamilyResidence", numberOfRooms: p.rooms, numberOfBedrooms: p.bedrooms,
      floorSize: p.livingArea ? { "@type": "QuantitativeValue", value: p.livingArea, unitCode: "MTK" } : undefined,
      address: { "@type": "PostalAddress", addressLocality: p.address?.city, postalCode: p.address?.postalCode, addressCountry: "FR" },
    },
    offers: p.askingPrice ? { "@type": "Offer", price: p.askingPrice, priceCurrency: "EUR", availability: live ? "https://schema.org/InStock" : "https://schema.org/SoldOut" } : undefined,
  };

  return (
    <>
      <SiteHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <main className="wrap py-8">
        {!live && <p className="notice mb-6" role="status">{l.status === "SOLD" ? "Ce bien a été vendu." : "Cette annonce n'est plus disponible."} <Link href="/biens" className="font-semibold underline">Voir les biens disponibles</Link></p>}
        <nav aria-label="Fil d'Ariane" className="mb-4 text-sm text-[var(--color-ardoise)]"><Link href="/biens" className="hover:underline">Biens à vendre</Link> / {p.address?.city}</nav>

        <div className="grid gap-2 md:grid-cols-[2fr_1fr] md:grid-rows-2">
          {p.media.slice(0, 3).map((m, i) => (
            <figure key={m.id} className={`relative overflow-hidden rounded-[var(--radius-photo)] bg-[var(--color-mineral-2)] ${i === 0 ? "aspect-[4/3] md:row-span-2 md:aspect-auto md:min-h-[520px]" : "hidden aspect-[4/3] md:block md:aspect-auto"}`}>
              <Image src={m.url} alt={m.alt ?? l.title} fill loading={i === 0 ? "eager" : "lazy"} sizes={i === 0 ? "(min-width:768px) 66vw, 100vw" : "33vw"} className="object-cover" />
              {m.isGenerated && <figcaption className="chip chip-alerte absolute left-3 top-3">Image modifiée, non contractuelle</figcaption>}
            </figure>
          ))}
          {!p.media.length && <div className="grid aspect-[16/9] place-items-center rounded-[var(--radius-photo)] bg-[var(--color-mineral-2)] text-[var(--color-ardoise)]">Photos bientôt disponibles</div>}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <article className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="display-m">{l.title}</h1>
                <p className="mt-2 text-[var(--color-ardoise)]">{p.address?.city}{p.address?.publicArea ? `, ${p.address.publicArea}` : ""}</p>
              </div>
              <div className="sm:text-right">
                <p className="font-[family-name:var(--font-display)] text-4xl font-semibold text-[var(--color-foret)]">{formatEur(p.askingPrice)}</p>
                {p.askingPrice && p.livingArea && <p className="text-sm text-[var(--color-ardoise)]">{formatEur(Math.round(p.askingPrice / p.livingArea))}/m², sans frais d'agence</p>}
              </div>
            </div>
            <ul className="mt-6 flex flex-wrap gap-2">{l.highlights.map((h) => <li key={h} className="chip chip-mineral">{h}</li>)}</ul>
            {live && (
              <div className="mt-6 flex flex-wrap gap-2">
                <a href="#assistant" className="btn btn-primary">Poser une question ou visiter</a>
                {user ? (
                  <form action={toggleFavorite.bind(null, p.id, l.slug)}><button className="btn btn-ghost" aria-pressed={!!isFav}>{isFav ? "Retirer des favoris" : "Ajouter aux favoris"}</button></form>
                ) : <Link href={`/connexion?next=/annonce/${l.slug}`} className="btn btn-ghost">Ajouter aux favoris</Link>}
              </div>
            )}

            <div className="mt-10 whitespace-pre-line text-[1.05rem] leading-relaxed">{l.description}</div>

            <h2 className="mt-12 mb-4 text-2xl">Caractéristiques</h2>
            <dl className="grid grid-cols-2 gap-x-8 border-t border-[var(--color-mineral)] sm:grid-cols-3">
              {facts.map(([k, v]) => <div key={k} className="border-b border-[var(--color-mineral-2)] py-3"><dt className="text-sm text-[var(--color-ardoise)]">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
            </dl>
            {p.equipment.length > 0 && <p className="mt-4"><span className="font-semibold">Équipements : </span>{p.equipment.join(", ")}</p>}

            <h2 className="mt-12 mb-4 text-2xl">Performance énergétique</h2>
            <div className="flex flex-wrap items-center gap-8">
              <div className="flex items-center gap-3"><span className={`energy energy-${p.energyClass ?? "NC"}`}>{p.energyClass === "NC" || !p.energyClass ? "–" : p.energyClass}</span><span>Classe énergie</span></div>
              <div className="flex items-center gap-3"><span className={`energy energy-${p.ghgClass ?? "NC"}`}>{p.ghgClass === "NC" || !p.ghgClass ? "–" : p.ghgClass}</span><span>Classe climat</span></div>
            </div>
            {p.energyCostMin && p.energyCostMax && <p className="mt-3 text-[var(--color-ardoise)]">Dépenses annuelles d'énergie estimées pour un usage standard : entre {formatEur(p.energyCostMin)} et {formatEur(p.energyCostMax)}.</p>}

            {p.transformations.length > 0 && (
              <>
                <h2 className="mt-12 mb-2 text-2xl">Potentiel du bien</h2>
                <p className="mb-4 text-[var(--color-ardoise)]">Pistes étudiées, avec budgets indicatifs. Rien ne remplace l'avis d'un professionnel ni les autorisations d'urbanisme.</p>
                <ul className="grid gap-3">{p.transformations.map((t) => (
                  <li key={t.id} className="panel p-5"><p className="font-semibold">{t.label}</p><p className="mt-1">{t.description}</p>
                    <p className="mt-2 text-sm"><span className="font-semibold text-[var(--color-foret)]">{formatEur(t.budgetMin)} à {formatEur(t.budgetMax)}</span>{t.constraints ? <span className="text-[var(--color-ardoise)]">. {t.constraints}</span> : null}</p></li>
                ))}</ul>
              </>
            )}

            {p.regulatoryNotes && <><h2 className="mt-12 mb-3 text-xl">Informations réglementaires</h2><p className="whitespace-pre-line text-sm text-[var(--color-ardoise)]">{p.regulatoryNotes}</p></>}
          </article>

          <aside className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-8 lg:sticky lg:top-6 lg:self-start">
            {live ? (
              <div id="assistant" className="scroll-mt-6">
                <AssistantChat propertyId={p.id} assistantName={p.assistant?.firstName ?? "Camille"} welcome={p.assistant?.welcomeMessage ?? "Bonjour !"} initial={history} />
              </div>
            ) : null}
            {live && (
              <details className="panel p-5">
                <summary className="cursor-pointer font-semibold">Faire une offre écrite</summary>
                <div className="mt-4">{user ? <OfferForm action={submitOffer.bind(null, p.id, l.slug)} askingPrice={p.askingPrice} /> : <p><Link className="font-semibold underline" href={`/connexion?next=/annonce/${l.slug}`}>Connectez-vous</Link> pour transmettre une offre au vendeur.</p>}</div>
              </details>
            )}
            <p className="text-xs text-[var(--color-ardoise)]">Vente entre particuliers via IZIMMO. L'assistant est un assistant numérique : il ne peut ni négocier, ni accepter d'offre au nom du vendeur.</p>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
