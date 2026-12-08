import Link from "next/link";
import { PageHeader, EmptyState } from "@/components/app/AppShell";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatEur } from "@/lib/format";

export default async function ProjectsPage() {
  const user = await requireRole("BUYER");
  const projects = await db.buyerProject.findMany({ where: { userId: user.id }, include: { _count: { select: { matches: true } } }, orderBy: { updatedAt: "desc" } });
  return (
    <>
      <PageHeader title="Mes projets" actions={<Link href="/espace/acheteur/projets/nouveau" className="btn btn-sm btn-primary">Nouveau projet</Link>} />
      {!projects.length ? <EmptyState title="Aucun projet." action={<Link href="/espace/acheteur/projets/nouveau" className="btn btn-primary">Créer mon projet</Link>} /> : (
        <ul className="grid gap-3">{projects.map((p) => (
          <li key={p.id}><Link href={`/espace/acheteur/projets/${p.id}`} className="panel flex flex-wrap items-center justify-between gap-3 p-5 hover:border-[var(--color-sauge)]">
            <span><span className="font-semibold">{p.name}</span><br /><span className="text-sm text-[var(--color-ardoise)]">{p.cities.join(", ") || "Tous secteurs"}, jusqu'à {formatEur(p.budgetMax)}, {p.minBedrooms ?? "—"} chambres</span></span>
            <span className="chip">{p._count.matches} biens compatibles</span></Link></li>))}</ul>
      )}
    </>
  );
}
