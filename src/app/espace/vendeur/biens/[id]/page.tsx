import { requireRole } from "@/lib/auth/session";
import { getOwnedProperty } from "@/lib/auth/permissions";
import { db } from "@/lib/db";
import { runValuation, generateListingDraft, saveListing, publishListing, unpublishListing } from "@/app/actions/seller";
import { ActionForm } from "@/components/app/ActionForm";
import { formatDate, formatEur } from "@/lib/format";
import { publicationMissing } from "@/lib/property/publication";
import { Stat } from "@/components/app/AppShell";

type Comp = { price: number; livingArea: number; mutationAt: string; city: string };

export default async function PropertyOverview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireRole("SELLER");
  const p = await getOwnedProperty(user, id);
  const [valuation, matches, favorites, conversations, transformations] = await Promise.all([
    db.propertyValuation.findFirst({ where: { propertyId: id }, orderBy: { createdAt: "desc" } }),
    db.propertyMatch.findMany({ where: { propertyId: id }, orderBy: { scorePotential: "desc" } }),
    db.favorite.count({ where: { propertyId: id } }),
    db.conversation.count({ where: { propertyId: id } }),
    db.propertyTransformation.findMany({ where: { propertyId: id } }),
  ]);
  const missing = publicationMissing(p);
  const comps = (valuation?.comparables as unknown as Comp[] | null) ?? [];

  return (
    <div className="grid gap-12">
      <section className="grid grid-cols-2 gap-6 border-y border-[var(--color-mineral)] py-5 sm:grid-cols-4">
        <Stat label="Consultations" value={p.listing?.views ?? 0} />
        <Stat label="Favoris" value={favorites} />
        <Stat label="Conversations" value={conversations} />
        <Stat label="Acheteurs compatibles" value={matches.length} hint={matches.filter((m) => m.scorePotential > m.scoreCurrent).length + " grâce au potentiel"} />
      </section>

      {/* Estimation */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl">Estimation indicative</h2>
          <form action={runValuation.bind(null, id)}><button className="btn btn-sm btn-ghost" disabled={!p.address || !p.livingArea}>{valuation ? "Actualiser" : "Estimer mon bien"}</button></form>
        </div>
        {!p.address || !p.livingArea ? (
          <p className="notice">Renseignez l'adresse et la surface habitable pour obtenir une estimation.</p>
        ) : !valuation ? (
          <p className="text-[var(--color-ardoise)]">Lancez l'estimation pour comparer votre bien aux ventes récentes du secteur.</p>
        ) : valuation.median === 0 ? (
          <p className="notice">Pas assez de ventes comparables dans votre secteur ({valuation.comparablesCount} trouvée{valuation.comparablesCount > 1 ? "s" : ""}). Fixez votre prix avec l'appui d'un professionnel.</p>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
            <div>
              <p className="font-[family-name:var(--font-display)] text-4xl text-[var(--color-foret)]">{formatEur(valuation.low)} – {formatEur(valuation.high)}</p>
              <p className="mt-1 text-[var(--color-ardoise)]">Valeur médiane {formatEur(valuation.median)}, soit {formatEur(valuation.pricePerSqm)}/m²</p>
              <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-[.95rem]">
                <dt className="text-[var(--color-ardoise)]">Confiance</dt><dd>{valuation.confidence}</dd>
                <dt className="text-[var(--color-ardoise)]">Comparables</dt><dd>{valuation.comparablesCount} ventes</dd>
                <dt className="text-[var(--color-ardoise)]">Données</dt><dd>{valuation.dataSource}, jusqu'au {formatDate(valuation.dataDate)}</dd>
                <dt className="text-[var(--color-ardoise)]">Votre prix</dt><dd className="font-semibold">{formatEur(p.askingPrice)}</dd>
              </dl>
              <p className="mt-5 text-sm text-[var(--color-ardoise)]">Estimation algorithmique, et non expertise certifiée. Elle ne tient pas compte de toutes les spécificités de votre bien.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="table">
                <caption className="mb-2 text-left text-sm text-[var(--color-ardoise)]">Ventes comparables</caption>
                <thead><tr><th>Date</th><th>Surface</th><th>Prix</th><th>€/m²</th></tr></thead>
                <tbody>{comps.slice(0, 8).map((c, i) => <tr key={i}><td>{formatDate(new Date(c.mutationAt))}</td><td>{Math.round(c.livingArea)} m²</td><td>{formatEur(c.price)}</td><td>{formatEur(Math.round(c.price / c.livingArea))}</td></tr>)}</tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Annonce */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl">Annonce</h2>
          <form action={generateListingDraft.bind(null, id)}><button className="btn btn-sm btn-ghost" disabled={!p.address}>{p.listing ? "Régénérer une proposition" : "Générer une proposition"}</button></form>
        </div>
        {p.listing ? (
          <ActionForm action={saveListing.bind(null, id)} submitLabel="Enregistrer l'annonce">
            <label className="field"><span>Titre</span><input className="input" name="title" defaultValue={p.listing.title} maxLength={120} /></label>
            <label className="field"><span>Description</span><textarea className="input !min-h-56" name="description" defaultValue={p.listing.description} /></label>
            <label className="field"><span>Points forts</span><input className="input" name="highlights" defaultValue={p.listing.highlights.join(", ")} /><small>Séparés par des virgules.</small></label>
            {p.regulatoryNotes && <div className="notice whitespace-pre-line text-sm"><p className="mb-1 font-semibold">Mentions réglementaires ajoutées à l'annonce</p>{p.regulatoryNotes}</div>}
          </ActionForm>
        ) : <p className="text-[var(--color-ardoise)]">IZIMMO rédige une proposition à partir de vos informations. Vous la relisez et la modifiez avant toute publication.</p>}
      </section>

      {transformations.length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl">Potentiel présenté aux acheteurs</h2>
          <ul className="divide-y divide-[var(--color-mineral-2)] border-y border-[var(--color-mineral-2)]">
            {transformations.map((t) => <li key={t.id} className="py-3"><p className="font-semibold">{t.label} <span className="font-normal text-[var(--color-ardoise)]">{formatEur(t.budgetMin)} – {formatEur(t.budgetMax)}</span></p><p className="text-sm text-[var(--color-ardoise)]">{t.constraints}</p></li>)}
          </ul>
        </section>
      )}

      {/* Publication */}
      <section className="panel p-6">
        <h2 className="text-2xl">Publication</h2>
        {p.listing?.status === "PUBLISHED" ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p>Votre annonce est en ligne depuis le {formatDate(p.listing.publishedAt ?? new Date())}. Votre assistant répond aux acheteurs.</p>
            <form action={unpublishListing.bind(null, id)}><button className="btn btn-sm btn-ghost">Retirer l'annonce</button></form>
          </div>
        ) : missing.length ? (
          <p className="mt-3 text-[var(--color-ardoise)]">Il manque encore : {missing.join(", ")}.</p>
        ) : (
          <ActionForm action={publishListing.bind(null, id)} submitLabel="Publier l'annonce" pendingLabel="Publication…" className="mt-4 grid gap-4">
            <label className="flex gap-3"><input type="checkbox" name="certify" className="mt-1 h-5 w-5 accent-[var(--color-foret)]" /><span>Je certifie l'exactitude des informations et des photos, et je confirme que les images modifiées sont signalées.</span></label>
          </ActionForm>
        )}
      </section>
    </div>
  );
}
