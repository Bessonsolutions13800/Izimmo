import Link from "next/link";
import { PageHeader, Stat, EmptyState } from "@/components/app/AppShell";
import { requireRole } from "@/lib/auth/session";
import { sellerOverview, REQUIRED_DOCS } from "@/lib/property/queries";
import { routingStats } from "@/lib/assistant/service";
import { db } from "@/lib/db";
import { formatDateTime, formatEur } from "@/lib/format";
import { createDraftProperty } from "@/app/actions/seller";

export default async function SellerDashboard() {
  const user = await requireRole("SELLER");
  const o = await sellerOverview(user.id);
  const ids = o.properties.map((p) => p.id);
  const [routing, offers] = await Promise.all([
    ids.length ? Promise.all(ids.map((id) => routingStats(id))) : Promise.resolve([]),
    db.purchaseOffer.count({ where: { propertyId: { in: ids } } }),
  ]);
  const total = routing.reduce((s, r) => s + r.total, 0);
  const noLlm = routing.reduce((s, r) => s + r.withoutLlm, 0);
  const views = o.properties.reduce((s, p) => s + (p.listing?.views ?? 0), 0);
  const favorites = o.properties.reduce((s, p) => s + p._count.favorites, 0);
  const contacts = o.properties.reduce((s, p) => s + p._count.conversations, 0);
  const matches = o.properties.reduce((s, p) => s + p._count.matches, 0);
  const missingDocs = o.properties.filter((p) => p.status !== "DRAFT").flatMap((p) => REQUIRED_DOCS.filter(([k]) => !o.docs.some((d) => d.propertyId === p.id && d.kind === k)).map(([, label]) => ({ p, label })));
  const drafts = o.properties.filter((p) => p.status === "DRAFT");

  if (!o.properties.length) {
    return (
      <>
        <PageHeader title={`Bonjour ${user.firstName}`} />
        <EmptyState title="Commençons par votre bien." action={<form action={createDraftProperty}><button className="btn btn-primary">Ajouter mon bien</button></form>}>
          La saisie guidée prend une dizaine de minutes et s'enregistre à chaque étape. Votre assistant sera prêt dès la publication.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader title={`Bonjour ${user.firstName}`} subtitle="Où en est votre vente aujourd'hui." actions={<Link href="/espace/vendeur/biens" className="btn btn-ghost btn-sm">Mes biens</Link>} />
      <section className="grid grid-cols-2 gap-x-8 gap-y-6 border-y border-[var(--color-mineral)] py-6 sm:grid-cols-4">
        <Stat label="Consultations" value={views} />
        <Stat label="Favoris" value={favorites} />
        <Stat label="Contacts" value={contacts} />
        <Stat label="Acheteurs qualifiés" value={o.qualified} hint="Score de projet ≥ 60" />
        <Stat label="Matchings" value={matches} />
        <Stat label="Visites à venir" value={o.visitsUpcoming} />
        <Stat label="Visites effectuées" value={o.visitsDone} />
        <Stat label="Offres reçues" value={offers} />
      </section>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="mb-4 text-2xl">Actions prioritaires</h2>
          <ul className="divide-y divide-[var(--color-mineral-2)] border-y border-[var(--color-mineral-2)]">
            {o.toConfirm.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>Confirmer la visite de <strong>{v.buyerName}</strong>, {formatDateTime(v.startsAt)}</span>
                <Link href={`/espace/vendeur/visites/${v.id}`} className="btn btn-sm btn-primary">Ouvrir la fiche</Link>
              </li>
            ))}
            {o.pending.map((q) => (
              <li key={q.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>Un acheteur demande : « {q.question} »</span>
                <Link href="/espace/vendeur/questions" className="btn btn-sm btn-ghost">Répondre</Link>
              </li>
            ))}
            {drafts.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>Terminer la saisie de votre bien{p.address ? ` à ${p.address.city}` : ""} (étape {p.wizardStep} sur 6)</span>
                <Link href={`/espace/vendeur/biens/${p.id}/saisie?etape=${p.wizardStep}`} className="btn btn-sm btn-ghost">Reprendre</Link>
              </li>
            ))}
            {missingDocs.slice(0, 4).map(({ p, label }) => (
              <li key={p.id + label} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>Document manquant : {label}{p.address ? ` (${p.address.city})` : ""}</span>
                <Link href={`/espace/vendeur/biens/${p.id}/saisie?etape=5`} className="btn btn-sm btn-ghost">Ajouter</Link>
              </li>
            ))}
            {!o.toConfirm.length && !o.pending.length && !drafts.length && !missingDocs.length && <li className="py-4 text-[var(--color-ardoise)]">Rien d'urgent. Votre assistant s'occupe des acheteurs.</li>}
          </ul>
        </section>
        <aside className="space-y-6">
          <div className="panel p-6">
            <h2 className="text-xl">Votre assistant</h2>
            <p className="mt-2 text-[var(--color-ardoise)]">{total} message{total > 1 ? "s" : ""} traité{total > 1 ? "s" : ""}.</p>
            <p className="mt-4 font-[family-name:var(--font-display)] text-4xl text-[var(--color-foret)]">{total ? Math.round((noLlm / total) * 100) : 100} %</p>
            <p className="text-sm text-[var(--color-ardoise)]">des réponses produites sans IA générative (mesure réelle).</p>
          </div>
          <div className="panel p-6">
            <h2 className="text-xl">Vos annonces</h2>
            <ul className="mt-3 space-y-2">
              {o.properties.map((p) => (
                <li key={p.id} className="flex justify-between gap-3 text-[.95rem]">
                  <Link href={`/espace/vendeur/biens/${p.id}`} className="underline-offset-4 hover:underline">{p.address?.city ?? "Bien sans adresse"}</Link>
                  <span className="text-[var(--color-ardoise)]">{formatEur(p.askingPrice)}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
