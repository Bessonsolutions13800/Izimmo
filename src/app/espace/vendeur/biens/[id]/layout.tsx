import Link from "next/link";
import { requireRole } from "@/lib/auth/session";
import { getOwnedProperty } from "@/lib/auth/permissions";
import { PROPERTY_TYPE_LABEL } from "@/lib/format";
import { StatusChip } from "@/components/app/StatusChip";
import { NavLink } from "@/components/app/NavLink";

export default async function PropertyLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireRole("SELLER");
  const p = await getOwnedProperty(user, id);
  const base = `/espace/vendeur/biens/${id}`;
  const tabs: [string, string][] = [[base, "Aperçu"], [`${base}/saisie`, "Informations"], [`${base}/assistant`, "Assistant"], [`${base}/connaissances`, "Connaissances"], [`${base}/agenda`, "Disponibilités"], [`${base}/conversations`, "Conversations"]];
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/espace/vendeur/biens" className="text-sm text-[var(--color-ardoise)] hover:underline">Mes biens</Link>
          <h1 className="display-m mt-1">{p.listing?.title ?? `${PROPERTY_TYPE_LABEL[p.type]}${p.address ? ` à ${p.address.city}` : ""}`}</h1>
        </div>
        <div className="flex items-center gap-3">
          <StatusChip status={p.status} />
          {p.listing?.status === "PUBLISHED" && <Link href={`/annonce/${p.listing.slug}`} className="btn btn-sm btn-ghost" target="_blank">Voir l'annonce publique</Link>}
        </div>
      </div>
      <nav aria-label="Sections du bien" className="mb-8 flex gap-1 overflow-x-auto border-b border-[var(--color-mineral)] pb-2">
        {tabs.map(([href, label]) => <NavLink key={href} href={href}>{label}</NavLink>)}
      </nav>
      {children}
    </>
  );
}
