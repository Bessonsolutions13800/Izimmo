import Image from "next/image";
import Link from "next/link";
import { PageHeader, EmptyState } from "@/components/app/AppShell";
import { requireRole } from "@/lib/auth/session";
import { sellerOverview } from "@/lib/property/queries";
import { formatArea, formatEur, PROPERTY_TYPE_LABEL } from "@/lib/format";
import { createDraftProperty } from "@/app/actions/seller";
import { StatusChip } from "@/components/app/StatusChip";

export default async function SellerProperties() {
  const user = await requireRole("SELLER");
  const { properties } = await sellerOverview(user.id);
  return (
    <>
      <PageHeader title="Mes biens" actions={<form action={createDraftProperty}><button className="btn btn-primary btn-sm">Ajouter un bien</button></form>} />
      {!properties.length ? (
        <EmptyState title="Aucun bien pour l'instant." action={<form action={createDraftProperty}><button className="btn btn-primary">Ajouter mon bien</button></form>}>Ajoutez votre bien pour obtenir une estimation et activer votre assistant.</EmptyState>
      ) : (
        <ul className="grid gap-4">
          {properties.map((p) => (
            <li key={p.id}>
              <Link href={`/espace/vendeur/biens/${p.id}`} className="panel flex flex-col gap-4 overflow-hidden transition hover:border-[var(--color-sauge)] sm:flex-row">
                <div className="relative aspect-[16/10] bg-[var(--color-mineral-2)] sm:aspect-auto sm:w-56 sm:shrink-0">
                  {p.media[0] ? <Image src={p.media[0].url} alt={p.media[0].alt ?? ""} fill sizes="224px" className="object-cover" /> : <span className="grid h-full place-items-center text-sm text-[var(--color-ardoise)]">Pas encore de photo</span>}
                </div>
                <div className="flex flex-1 flex-wrap items-start justify-between gap-4 p-5 sm:pl-0">
                  <div>
                    <p className="font-semibold">{p.listing?.title ?? `${PROPERTY_TYPE_LABEL[p.type]}${p.address ? ` à ${p.address.city}` : ""}`}</p>
                    <p className="text-[var(--color-ardoise)]">{formatArea(p.livingArea)}, {p.rooms ?? "—"} pièces, {formatEur(p.askingPrice)}</p>
                    <p className="mt-2 text-sm text-[var(--color-ardoise)]">{p._count.conversations} conversations, {p._count.matches} acheteurs compatibles, {p._count.favorites} favoris</p>
                  </div>
                  <StatusChip status={p.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
