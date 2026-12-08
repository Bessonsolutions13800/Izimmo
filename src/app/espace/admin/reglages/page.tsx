import { PageHeader } from "@/components/app/AppShell";
import { ActionForm } from "@/components/app/ActionForm";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { toggleFlag, updatePlan } from "@/app/actions/admin";

export default async function AdminSettings() {
  await requireRole("ADMIN");
  const [plans, flags] = await Promise.all([db.subscriptionPlan.findMany({ orderBy: { priceCents: "asc" } }), db.featureFlag.findMany({ orderBy: { key: "asc" } })]);
  return (
    <>
      <PageHeader title="Offres et fonctionnalités" />
      <section>
        <h2 className="mb-4 text-2xl">Offres</h2>
        <div className="grid gap-4 lg:grid-cols-3">
          {plans.map((p) => (
            <div key={p.id} className="panel p-5">
              <p className="font-semibold">{p.name}</p>
              <ActionForm action={updatePlan.bind(null, p.id)} submitLabel="Enregistrer" className="mt-3 grid gap-3">
                <label className="field"><span>Prix mensuel ({p.taxMode})</span><input className="input" name="price" defaultValue={(p.priceCents / 100).toString().replace(".", ",")} /></label>
                <label className="field"><span>Biens inclus</span><input className="input" name="includedProperties" type="number" min={0} defaultValue={p.includedProperties} /></label>
                <label className="field"><span>Simulations IA par mois</span><input className="input" name="aiSimulationsPerMonth" type="number" min={0} defaultValue={p.aiSimulationsPerMonth} /></label>
                <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={p.active} className="accent-[var(--color-foret)]" />Offre active</label>
              </ActionForm>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-12">
        <h2 className="mb-4 text-2xl">Fonctionnalités soumises à validation</h2>
        <ul className="divide-y divide-[var(--color-mineral-2)] border-y border-[var(--color-mineral-2)]">
          {flags.map((f) => (
            <li key={f.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span><span className="font-semibold">{f.key}</span><br /><span className="text-sm text-[var(--color-ardoise)]">{f.description}</span></span>
              <form action={toggleFlag.bind(null, f.key)}><button className={`btn btn-sm ${f.enabled ? "btn-primary" : "btn-ghost"}`} aria-pressed={f.enabled}>{f.enabled ? "Activée" : "Désactivée"}</button></form>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
